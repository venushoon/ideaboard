/* ─────────────────────────────────────────────
   의견 모아 보기 창
   - 글은 이 창을 연 보드 창(window.opener.opinionHost)에서 받아, 바뀌면 바로 반영합니다.
   - AI와 학생이 쓴 글은 모두 textContent로만 화면에 넣습니다.
───────────────────────────────────────────── */
import { readAi, readResult, saveResult, prepare, chatPrompt, parseChatAnswer, askAi } from './ai.js?v=20261224-1';

const $ = id => document.getElementById(id);
const make = (tag, cls = '', props = {}, ...children) => {
    const el = Object.assign(document.createElement(tag), props);
    if (cls) el.className = cls;
    el.append(...children);
    return el;
};
const icon = name => { const s = document.createElement('span'); s.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`; return s.firstChild; };
let toastTimer = null;
const toast = text => { $('toast').textContent = text; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2500); };

const boardId = new URLSearchParams(location.hash.slice(1)).get('board') || '';
const SNAP = `opinions_board_${boardId}`, STARTED = `opinions_started_${boardId}`, ASKED = `opinions_asked_${boardId}`;
const session = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* 새로고침 때만 필요합니다 */ } } };

let uid = '', raw = '', board = null, result = null, byId = new Map();

/* ── 보드 창에서 글 받기 ── */
function host() {
    try { const h = window.opener && !window.opener.closed && window.opener.opinionHost; return h && h.boardId === boardId ? h : null; }
    catch (e) { return null; }
}
function pull() {
    const h = host();
    const next = h ? h.read() : raw || session.get(SNAP);
    if (h) uid = h.uid;
    if (!next || next === raw) return false;
    raw = next;
    board = JSON.parse(raw);
    if (h) session.set(SNAP, JSON.stringify({ ...board, uid }));
    else uid = board.uid || '';
    byId = new Map(board.posts.map(p => [p.id, p]));
    return true;
}

/* ── 지도 그리기 ── */
const MEMO_W = 240, GAP = 14, PAD = 22, GROUP_GAP = 34;
const view = { x: 0, y: 0, k: 1, fitted: true, w: 1, h: 1 };
let boxes = [];

// 지운 글은 빼고, 어느 묶음에도 없는 글은 따로 보여 줍니다
function currentGroups() {
    const used = new Set();
    const groups = result.groups.map((g, index) => ({ index, title: g.title, summary: g.summary, posts: g.ids.filter(id => byId.has(id)).map(id => { used.add(id); return byId.get(id); }) }))
        .filter(g => g.posts.length).sort((a, b) => b.posts.length - a.posts.length);
    const rest = board.posts.filter(p => !used.has(p.id));
    const texts = rest.filter(p => p.text), others = rest.filter(p => !p.text);
    if (texts.length) groups.push({ index: -1, title: '아직 묶이지 않은 글', summary: '', posts: texts });
    if (others.length) groups.push({ index: -1, title: '글 없이 올린 사진·파일·링크', summary: '', posts: others });
    return groups;
}

function memoEl(p) {
    const el = make('button', 'op-memo', { type: 'button', onclick: () => openPost(p.id) });
    el.style.backgroundColor = p.color;
    const src = !p.text && p.image ? host()?.image(p.id) : '';
    if (src) el.append(make('img', '', { src, alt: '올린 사진' }));
    if (p.text) el.append(make('span', 'op-memo-text', { textContent: p.text }));
    const tag = p.text ? (p.image ? '사진 있음' : '') : src ? '' : p.image ? '사진' : p.file ? '파일' : p.link ? '링크' : '빈 글';
    if (tag) el.append(make('span', 'op-memo-tag', { textContent: tag }));
    return el;
}

function groupEl(g) {
    const el = make('section', `op-group${g.index < 0 ? ' loose' : ''}`);
    const count = make('span', 'n', { textContent: `${g.posts.length}개` });
    const title = make('button', 'op-group-title', { type: 'button', disabled: g.index < 0, title: g.index < 0 ? '' : '이름과 요약 고치기', onclick: () => openGroup(g.index) }, g.title, count);
    const head = make('div', 'op-group-head', {}, title);
    if (g.summary) head.append(make('p', 'op-group-sum', { textContent: g.summary }));
    const memos = g.posts.map(memoEl);
    const label = make('button', 'op-label', { type: 'button', title: '가까이 보기' }, make('b', '', { textContent: g.title }), make('span', '', { textContent: `${g.posts.length}개` }));
    if (g.summary) label.append(make('em', '', { textContent: g.summary }));
    el.append(...memos, head, label);
    return { el, head, memos, label };
}

// 글이 많은 묶음은 넓게, 빈자리가 적은 쪽으로 쌓습니다
function layoutGroup(box) {
    const n = box.memos.length;
    const cols = Math.min(7, Math.max(1, Math.round(Math.sqrt(n * 1.15))));
    box.w = Math.max(cols * (MEMO_W + GAP) - GAP + PAD * 2, 330);
    box.el.style.width = `${box.w}px`;
    const memoW = (box.w - PAD * 2 - (cols - 1) * GAP) / cols;
    box.memos.forEach(m => { m.style.width = `${memoW}px`; });
    const ys = Array(cols).fill(box.head.offsetHeight + 16);
    box.memos.forEach(m => {
        const c = ys.indexOf(Math.min(...ys));
        m.style.left = `${PAD + c * (memoW + GAP)}px`; m.style.top = `${ys[c]}px`;
        ys[c] += m.offsetHeight + GAP;
    });
    box.h = Math.max(...ys) - GAP + PAD;
    box.el.style.height = `${box.h}px`;
}

function pack(list, width) {
    const placed = [];
    let W = 0, H = 0;
    for (const b of list) {
        let best = null;
        for (const x of [0, ...placed.map(p => p.x + p.w + GROUP_GAP)]) {
            if (x > 0 && x + b.w > width) continue;
            const y = Math.max(0, ...placed.filter(p => p.x < x + b.w + GROUP_GAP && x < p.x + p.w + GROUP_GAP).map(p => p.y + p.h + GROUP_GAP));
            if (!best || y < best.y || (y === best.y && x < best.x)) best = { x, y };
        }
        placed.push({ ...best, w: b.w, h: b.h });
        W = Math.max(W, best.x + b.w); H = Math.max(H, best.y + b.h);
    }
    return { placed, W, H };
}

function draw() {
    if (!result || !board) return;
    $('opTitle').textContent = board.title;
    $('opOverview').textContent = result.overview;
    const loose = board.posts.filter(p => p.text && !result.groups.some(g => g.ids.includes(p.id))).length;
    $('opNote').textContent = `AI가 묶은 초안이에요. 글이나 묶음 이름을 누르면 고칠 수 있어요.${loose ? ` 아직 묶이지 않은 글이 ${loose}개 있어요.` : ''}${host() ? '' : ' 보드 창이 닫혀 새 글은 나타나지 않아요.'}`;
    $('againBtn').hidden = $('zoomBar').hidden = false;

    boxes = currentGroups().map(groupEl);
    $('world').replaceChildren(...boxes.map(b => b.el));
    arrange();
}

function arrange() {
    if (!boxes.length) return;
    boxes.forEach(layoutGroup);
    const { clientWidth: vw, clientHeight: vh } = $('stage');
    const widest = Math.max(...boxes.map(b => b.w)), total = boxes.reduce((s, b) => s + b.w + GROUP_GAP, 0);
    let best = null;
    for (let i = 0; i <= 24; i++) {
        const plan = pack(boxes, widest + (total - widest) * (i / 24) ** 2);
        plan.k = Math.min(vw / plan.W, vh / plan.H);
        if (!best || plan.k > best.k * 1.001) best = plan;
    }
    boxes.forEach((b, i) => { Object.assign(b, best.placed[i]); b.el.style.left = `${b.x}px`; b.el.style.top = `${b.y}px`; });
    view.w = best.W; view.h = best.H;
    if (view.fitted) fit(); else apply();
}

/* ── 확대·축소·이동 ── */
const FAR = 0.6; // 이보다 작으면 글자를 읽기 어려워 묶음 이름만 보여 줍니다
const minK = () => Math.min(0.5, fitK()) * 0.7, MAX_K = 3;
const fitK = () => { const s = $('stage'); return Math.min((s.clientWidth - 48) / view.w, (s.clientHeight - 48 - 74) / view.h, 1.15); };
let labelTimer = null;

function apply() {
    const s = $('stage');
    // 지도가 화면 밖으로 완전히 사라지지 않게 합니다
    const keep = 90;
    view.x = Math.min(s.clientWidth - keep, Math.max(keep - view.w * view.k, view.x));
    view.y = Math.min(s.clientHeight - keep, Math.max(keep - view.h * view.k, view.y));
    $('world').style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
    s.classList.toggle('far', view.k < FAR);
    clearTimeout(labelTimer); labelTimer = setTimeout(fitLabels, 60);
}

// 묶음 이름은 확대 정도와 상관없이 화면에서 읽히는 크기로 맞춥니다
function fitLabels() {
    if (view.k >= FAR) return;
    boxes.forEach(({ label, w, h }) => {
        const [name, count, sum] = label.children;
        label.style.width = `${w * view.k}px`; label.style.height = `${h * view.k}px`;
        label.style.transform = `scale(${1 / view.k})`;
        const over = () => label.scrollHeight > label.clientHeight + 1 || label.scrollWidth > label.clientWidth + 1;
        const tryFit = sizes => sizes.some(size => { name.style.fontSize = `${size}px`; return !over(); });
        count.style.display = '';
        if (sum) sum.style.display = '';
        if (sum && tryFit([32, 27, 23, 20])) return;
        if (sum) sum.style.display = 'none';
        if (tryFit([32, 27, 23, 20, 17, 15, 13])) return;
        count.style.display = 'none';
        tryFit([15, 13, 11]);
    });
}

function fit() {
    const s = $('stage');
    view.k = fitK();
    view.x = (s.clientWidth - view.w * view.k) / 2;
    view.y = Math.max(24, (s.clientHeight - 74 - view.h * view.k) / 2);
    view.fitted = true;
    apply(); fitLabels();
}
function zoomAt(factor, cx, cy) {
    const k = Math.min(MAX_K, Math.max(minK(), view.k * factor));
    view.x = cx - (cx - view.x) * (k / view.k); view.y = cy - (cy - view.y) * (k / view.k);
    view.k = k; view.fitted = false; apply();
}
const zoomCenter = factor => zoomAt(factor, $('stage').clientWidth / 2, $('stage').clientHeight / 2);
function zoomToBox({ x, y, w, h }) {
    const s = $('stage');
    const k = Math.min(1.3, Math.max(FAR + 0.15, Math.min((s.clientWidth - 40) / w, (s.clientHeight - 110) / h)));
    view.k = k; view.fitted = false;
    view.x = w * k < s.clientWidth ? (s.clientWidth - w * k) / 2 - x * k : 20 - x * k;
    view.y = h * k < s.clientHeight - 90 ? (s.clientHeight - 74 - h * k) / 2 - y * k : 20 - y * k;
    apply();
}

const stage = $('stage'), pointers = new Map();
let moved = false;
const at = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (!pointers.size) moved = false;
    pointers.set(e.pointerId, { ...at(e), sx: e.clientX, sy: e.clientY });
});
window.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const now = at(e);
    if (!moved && pointers.size === 1 && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6) return;
    if (!moved) { moved = true; stage.classList.add('panning'); }
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
        const before = Math.hypot(p.x - other.x, p.y - other.y) || 1, after = Math.hypot(now.x - other.x, now.y - other.y) || 1;
        view.x += (now.x - p.x) / 2; view.y += (now.y - p.y) / 2;
        zoomAt(after / before, (now.x + other.x) / 2, (now.y + other.y) / 2);
    } else {
        view.x += now.x - p.x; view.y += now.y - p.y; view.fitted = false; apply();
    }
    Object.assign(p, now);
});
const drop = e => { pointers.delete(e.pointerId); if (!pointers.size) stage.classList.remove('panning'); };
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
// 끌거나 벌린 뒤에 따라오는 클릭은 누른 것으로 보지 않습니다
stage.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
stage.addEventListener('click', e => {
    const box = boxes.find(b => b.label.contains(e.target));
    if (box) zoomToBox(box);
});
stage.addEventListener('dragstart', e => e.preventDefault());
stage.addEventListener('wheel', e => {
    e.preventDefault();
    if (!boxes.length) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : 1), p = at(e);
    zoomAt(Math.exp(-Math.max(-240, Math.min(240, dy)) * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
}, { passive: false });
// Mac Safari 트랙패드 벌리기 (iPad는 위의 두 손가락 처리로 충분합니다)
let gestureScale = 1;
stage.addEventListener('gesturestart', e => { e.preventDefault(); gestureScale = 1; });
stage.addEventListener('gesturechange', e => { e.preventDefault(); if (pointers.size) return; const p = at(e); zoomAt(e.scale / gestureScale, p.x, p.y); gestureScale = e.scale; });
// Tab으로 옮겨 갈 때 브라우저가 지도를 밀어 버리지 않게 하고, 고른 것을 화면 안으로 데려옵니다
stage.addEventListener('scroll', () => { stage.scrollLeft = 0; stage.scrollTop = 0; });
stage.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    const r = e.target.getBoundingClientRect(), s = stage.getBoundingClientRect();
    if (r.left >= s.left && r.right <= s.right && r.top >= s.top && r.bottom <= s.bottom) return;
    view.x += (s.left + s.right - r.left - r.right) / 2; view.y += (s.top + s.bottom - r.top - r.bottom) / 2; view.fitted = false; apply();
});
$('zoomIn').onclick = () => zoomCenter(1.35);
$('zoomOut').onclick = () => zoomCenter(1 / 1.35);
$('zoomFit').onclick = fit;
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('panel').hidden) closePanel(); return; }
    if (!$('start').hidden || e.target.matches('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') zoomCenter(1.35);
    else if (e.key === '-') zoomCenter(1 / 1.35);
    else if (e.key === '0') fit();
    else if (e.key.startsWith('Arrow')) {
        view.x += { ArrowLeft: 90, ArrowRight: -90 }[e.key] || 0; view.y += { ArrowUp: 90, ArrowDown: -90 }[e.key] || 0; view.fitted = false; apply();
    } else return;
    e.preventDefault();
});
window.addEventListener('resize', () => { if (view.fitted) arrange(); else apply(); });
document.fonts?.addEventListener('loadingdone', () => arrange());

/* ── 고치기: 글을 다른 묶음으로 옮기기, 묶음 이름·요약 바꾸기 ── */
let panelPost = null;
function closePanel() { $('panel').hidden = true; panelPost = null; }
function showPanel(title, ...content) {
    const close = make('button', 'modal-close', { type: 'button', title: '닫기 (Esc)', onclick: closePanel }, icon('x'));
    close.setAttribute('aria-label', '닫기');
    $('panel').replaceChildren(make('div', 'op-panel-head', {}, make('h2', '', { textContent: title }), close), ...content);
    $('panel').hidden = false;
    $('panel').scrollTop = 0;
}
function commit() { result.groups = result.groups.filter(g => g.ids.some(id => byId.has(id))); saveResult(boardId, result); draw(); }

function openPost(id) {
    const p = byId.get(id);
    if (!p) return;
    const full = make('div', 'op-full');
    full.style.backgroundColor = p.color;
    const src = p.image ? host()?.image(id) : '';
    if (src) full.append(make('img', '', { src, alt: '올린 사진' }));
    if (p.text) full.append(make('p', '', { textContent: p.text }));
    if (!full.childNodes.length) full.append(make('p', '', { textContent: p.file ? '파일만 올린 글이에요. 보드에서 열어 볼 수 있어요.' : p.link ? '링크만 올린 글이에요. 보드에서 열어 볼 수 있어요.' : '내용이 없는 글이에요.' }));

    const now = result.groups.findIndex(g => g.ids.includes(id));
    const select = make('select', 'sb-input', { id: 'moveTo' });
    if (now < 0) select.append(new Option('묶음을 골라 주세요', '-1'));
    result.groups.forEach((g, i) => select.append(new Option(g.title, String(i))));
    if (now < 0 || result.groups[now].ids.length > 1) select.append(new Option('+ 새 묶음 만들기', 'new'));
    select.value = String(now);
    select.onchange = () => {
        if (select.value === '-1') return;
        const target = select.value === 'new' ? { title: '새 묶음', summary: '', ids: [] } : result.groups[Number(select.value)];
        const isNew = select.value === 'new';
        result.groups.forEach(g => { g.ids = g.ids.filter(x => x !== id); });
        target.ids.push(id);
        if (isNew) result.groups.push(target);
        commit();
        if (isNew) openGroup(result.groups.indexOf(target));
        else { closePanel(); toast(`‘${target.title}’ 묶음으로 옮겼어요.`); }
    };
    showPanel('글 보기', full, make('div', '', {}, make('label', '', { htmlFor: 'moveTo', textContent: '묶음' }), select));
    panelPost = id;
}

function openGroup(index) {
    const g = result.groups[index];
    if (!g) return;
    const title = make('input', 'sb-input', { id: 'gTitle', type: 'text', maxLength: 60, value: g.title });
    const sum = make('textarea', 'sb-input', { id: 'gSum', maxLength: 400, value: g.summary });
    const done = make('button', 'btn btn-submit', { type: 'button', textContent: '저장', onclick: () => {
        g.title = title.value.trim() || '이름 없는 묶음'; g.summary = sum.value.trim();
        closePanel(); commit();
    } });
    title.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) done.click(); };
    showPanel('묶음 고치기',
        make('div', '', {}, make('label', '', { htmlFor: 'gTitle', textContent: '이름' }), title),
        make('div', '', {}, make('label', '', { htmlFor: 'gSum', textContent: '요약' }), sum), done);
    title.focus(); title.select();
}

/* ── 묶기 전·묶는 중·오류 화면 ── */
let stop = null, onKeyReady = null, needMore = false;
const button = (text, cls, onclick) => make('button', `btn ${cls}`, { type: 'button', textContent: text, onclick });
const para = textContent => make('p', '', { textContent });
function card(title, content, buttons) {
    onKeyReady = null; needMore = false;
    $('startCard').replaceChildren(make('h2', '', { id: 'startTitle', textContent: title }), ...content, ...(buttons.length ? [make('div', 'btn-wrap', {}, ...buttons)] : []));
    $('start').hidden = false;
}
const closeCard = () => { onKeyReady = null; needMore = false; $('start').hidden = true; };
const cancelButton = () => (result ? [button('닫기', 'btn-cancel', closeCard)] : []);
const textCount = () => board.posts.filter(p => p.text).length;

function show(next) {
    result = next;
    saveResult(boardId, result);
    closePanel(); closeCard();
    view.fitted = true;
    draw();
}

function offer() {
    if (textCount() < 2) { card('글이 더 필요해요', [para('글이 두 개 이상 모이면 비슷한 의견끼리 묶어 볼 수 있어요.')], cancelButton()); needMore = true; return; }
    const connected = !!readAi(uid).key;
    const again = result ? '다시 묶으면 직접 고친 이름과 옮긴 글은 사라져요.' : '';
    if (connected) {
        card(result ? '다시 묶을까요?' : `글 ${textCount()}개를 묶어 볼까요?`, [para(`비슷한 의견끼리 묶고 짧게 요약해요. ${again}`)],
            [...cancelButton(), button('직접 붙여넣기', 'btn-cancel', pasteMode), button('AI로 묶기', 'btn-submit', run)]);
        return;
    }
    card('AI를 연결해 주세요', [
        para('보드 창의 설정 → AI 연결에 키를 넣으면, 이 창에서 바로 묶을 수 있어요.'),
        para(`키가 없어도 쓰고 있는 Claude나 Gemini 채팅에 질문을 붙여넣어 묶을 수 있어요. ${again}`)
    ], [...cancelButton(), button('채팅에 붙여넣어 묶기', 'btn-submit', pasteMode)]);
    onKeyReady = offer; // 키를 넣으면 이 화면이 바로 바뀝니다
}

async function run() {
    const { key, model } = readAi(uid);
    if (!key) { offer(); return; }
    const sent = prepare(board);
    session.set(STARTED, '1'); // 새로고침해도 저절로 다시 요청해 요금이 두 번 나오지 않게 합니다
    stop = new AbortController();
    const clock = para('');
    const started = Date.now();
    const tick = () => { clock.textContent = `보통 1분 안에 끝나요. ${Math.round((Date.now() - started) / 1000)}초 지났어요.`; };
    tick();
    card(`글 ${sent.ids.length}개를 읽고 있어요`, [clock, make('div', 'op-bar')], [button('멈추기', 'btn-cancel', () => stop.abort())]);
    const timer = setInterval(tick, 1000);
    try { show(await askAi({ key, model, ...sent, signal: stop.signal })); }
    catch (e) {
        if (e.cancelled) { if (result) closeCard(); else offer(); return; }
        card('묶지 못했어요', [para(e.message)], [...cancelButton(), button('직접 붙여넣기', 'btn-cancel', pasteMode), button('다시 시도', 'btn-submit', run)]);
    } finally { clearInterval(timer); }
}

// 키 없이 쓰기: 질문을 복사해 쓰던 AI 채팅에 넣고, 답을 붙여넣습니다
function pasteMode() {
    const sent = prepare(board);
    const link = (href, textContent) => make('a', '', { href, textContent, target: '_blank', rel: 'noopener' });
    const question = chatPrompt(sent.data);
    // 답의 번호(p1…)는 복사할 때의 글 순서를 따릅니다. 그 사이 글이 늘거나 창을 새로고침해도 어긋나지 않게 순서를 남겨 둡니다.
    const askedIds = () => { try { return JSON.parse(session.get(ASKED)) || sent.ids; } catch (e) { return sent.ids; } };
    const copy = button('질문 복사', 'btn-cancel', async () => {
        session.set(ASKED, JSON.stringify(sent.ids));
        try { await navigator.clipboard.writeText(question); toast('질문을 복사했어요.'); }
        catch (e) {
            // 복사가 막힌 브라우저에서는 직접 고를 수 있게 보여 줍니다
            const box = make('textarea', 'sb-input', { value: question, readOnly: true });
            copy.replaceWith(box); box.focus(); box.select(); toast('글을 모두 골라 두었어요. 복사해 주세요.');
        }
    });
    const answer = make('textarea', 'sb-input', { placeholder: '{"overview": …' });
    answer.setAttribute('aria-label', 'AI의 답');
    const error = make('p', 'op-error', { hidden: true });
    error.setAttribute('role', 'alert');
    card('채팅에 붙여넣어 묶기', [
        make('ol', '', {},
            make('li', '', {}, '보드의 글이 담긴 질문을 복사해요.', make('br'), copy),
            make('li', '', {}, link('https://claude.ai/new', 'Claude'), ' 또는 ', link('https://gemini.google.com/app', 'Gemini'), ' 채팅에 붙여넣고 답을 받아요.'),
            make('li', '', {}, '받은 답을 모두 복사해 여기에 붙여넣어요.', answer)),
        error
    ], [button('뒤로', 'btn-cancel', offer), button('결과 보기', 'btn-submit', () => {
        try { show(parseChatAnswer(answer.value, askedIds())); } catch (e) { error.textContent = e.message; error.hidden = false; }
    })]);
}

$('againBtn').onclick = offer;

/* ── 시작 ── */
let wasConnected = false;
function begin() {
    document.title = `의견 모아 보기 — ${board.title}`;
    $('opTitle').textContent = board.title;
    result = readResult(boardId);
    if (result && result.groups?.some(g => g.ids.some(id => byId.has(id)))) { draw(); }
    else {
        result = null;
        if (readAi(uid).key && textCount() >= 2 && !session.get(STARTED)) run(); else offer();
    }
    wasConnected = !!host();
    setInterval(() => {
        if (pointers.size) return; // 끌거나 벌리는 중에는 다시 그리지 않습니다
        const connected = !!host();
        if (pull() || connected !== wasConnected) {
            wasConnected = connected;
            draw();
            if (panelPost && !byId.has(panelPost)) { closePanel(); toast('보고 있던 글이 지워졌어요.'); }
        }
        if ((onKeyReady && readAi(uid).key) || (needMore && textCount() >= 2)) offer();
    }, 1500);
}

(function waitForBoard(tries) {
    if (pull()) { begin(); return; }
    if (tries > 0) { setTimeout(waitForBoard, 250, tries - 1); return; }
    card('보드에서 열어 주세요', [para('보드 화면 위쪽의 ‘의견 모아 보기’를 누르면 이 창이 열려요.')], []);
})(20);
