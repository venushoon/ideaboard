/* ─────────────────────────────────────────────
   🌟 1. 전역 안전장치 및 유틸리티 
───────────────────────────────────────────── */
window.escapeHtml  = str => str ? String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;') : '';

/* 🔒 DB에서 온 주소는 허용된 형식일 때만 화면에 씁니다 (아니면 빈 문자열).
   DB에서 온 값은 onclick="…" 같은 인라인 핸들러에 넣지 마세요. escapeHtml로도 막을 수 없습니다. */
window.safeImageUrl = u => {
    if (typeof u !== 'string') return '';
    return (/^data:image\/[\w.+-]+;base64,[A-Za-z0-9+\/=]+$/.test(u) || /^https:\/\/[^\s"'<>`]+$/i.test(u)) ? u : '';
};
window.safeFileUrl = u => {
    if (typeof u !== 'string') return '';
    return (/^data:[\w.+\-\/;=]*;base64,[A-Za-z0-9+\/=]*$/.test(u) || /^https:\/\/[^\s"'<>`]+$/i.test(u)) ? u : '';
};
window.applyMasonry = () => {}; 
window.updateCanvasSize = () => {}; 
window.renderPostsOrder = () => {}; 
window.currentLayout = 'canvas';

// 게스트 고유 식별자
let myDeviceId = localStorage.getItem('device_id');
if (!myDeviceId) {
    myDeviceId = 'guest_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now();
    localStorage.setItem('device_id', myDeviceId);
}

// 🌟 디바운싱: 화면 스크롤, 크기 조절 시 버벅임 방지
window.debouncedLayout = (() => {
    let timer = null;
    return () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (window.currentLayout === 'wall' || window.currentLayout === 'column') {
                if (typeof window.renderPostsOrder === 'function') window.renderPostsOrder();
            }
            if (window.currentLayout === 'wall' && typeof window.applyMasonry === 'function') window.applyMasonry();
            if (window.currentLayout === 'canvas' && typeof window.updateCanvasSize === 'function') window.updateCanvasSize();
        }, 150); 
    };
})();

/* ── 🌟 2. 커스텀 다이얼로그 (Native Alert/Confirm 완벽 대체) ── */
// opts.ok: 확인 버튼 이름, opts.danger: 되돌리기 어려운 일이면 빨간 버튼
window.customDialog = (type, title, message, { ok = '확인', danger = false } = {}) => {
    return new Promise((resolve) => {
        const overlay = document.getElementById('customDialog');
        const titleEl = document.getElementById('cdTitle');
        const msgEl = document.getElementById('cdMessage');
        const inputEl = document.getElementById('cdInput');
        const cancelBtn = document.getElementById('cdCancelBtn');
        const confirmBtn = document.getElementById('cdConfirmBtn');

        titleEl.innerHTML = title;
        msgEl.innerHTML = message;
        confirmBtn.textContent = ok;
        confirmBtn.classList.toggle('btn-danger', danger);

        inputEl.value = '';
        inputEl.style.display = type === 'prompt' ? 'block' : 'none';
        cancelBtn.style.display = type === 'alert' ? 'none' : 'block';

        overlay.style.display = 'flex';
        setTimeout(() => overlay.classList.add('active'), 10);

        setTimeout(() => (type === 'prompt' ? inputEl : danger ? cancelBtn : confirmBtn).focus(), 100);

        const cleanup = () => {
            overlay.classList.remove('active');
            setTimeout(() => overlay.style.display = 'none', 200);
            cancelBtn.onclick = null;
            confirmBtn.onclick = null;
        };

        cancelBtn.onclick = () => { cleanup(); resolve(null); };
        confirmBtn.onclick = () => {
            cleanup();
            if (type === 'prompt') resolve(inputEl.value);
            else resolve(true); 
        };
    });
};

/* ── 3. UI 공통 전역 함수 ── */
window.showToast = msg => { 
    const t = document.getElementById('toast'); 
    if(!t) return;
    t.textContent = msg; 
    t.classList.add('show'); 
    setTimeout(() => t.classList.remove('show'), 2500); 
};

document.querySelectorAll('.color-opt').forEach(opt => {
  opt.addEventListener('click', (e) => {
      document.querySelectorAll('.color-opt').forEach(el => el.classList.remove('active'));
      e.target.classList.add('active');
      window.paintNote();
  });
});

window.openModal = id => {
  const el = document.getElementById(id); el.style.display = 'flex';
  requestAnimationFrame(() => el.classList.add('active'));
};

window.closeModal = id => {
  const el = document.getElementById(id); el.classList.remove('active');
  setTimeout(() => { el.style.display = 'none'; }, 220);
};

window.closeBgClick = (e, id) => { if (e.target.id === id) window.closeModal(id); };
window.openSidebar = () => {
    if (typeof window.isBoardOwner === 'function' && !window.isBoardOwner()) { window.showToast('보드 설정은 방장만 변경할 수 있어요.'); return; }
    document.getElementById('sbOverlay').classList.add('active'); document.getElementById('adminSidebar').classList.add('open');
};
// 설정의 그림·색 고르기: 값은 숨겨 둔 <select>가 갖고, 고르면 그 select가 바뀐 것과 똑같이 저장됩니다
document.querySelectorAll('[data-pick]').forEach(group => {
    group.addEventListener('change', e => {
        const select = document.getElementById(group.dataset.pick);
        select.value = e.target.value;
        select.dispatchEvent(new Event('change'));
        window.syncPicks();
    });
});
window.syncPicks = () => {
    document.querySelectorAll('[data-pick]').forEach(group => {
        const value = document.getElementById(group.dataset.pick).value;
        group.querySelectorAll('input').forEach(input => { input.checked = input.value === value; });
        const hint = document.querySelector(`[data-hint-for="${group.dataset.pick}"]`);
        if (hint) hint.textContent = group.querySelector('input:checked')?.closest('label').dataset.hint || '';
    });
};
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !document.getElementById('adminSidebar').classList.contains('open')) return;
    if (document.getElementById('customDialog').style.display !== 'flex') window.closeSidebar();
});
window.closeSidebar = () => { document.getElementById('sbOverlay').classList.remove('active'); document.getElementById('adminSidebar').classList.remove('open'); };
// 글쓰기 창의 종이를 고른 색으로 바꿉니다
window.paintNote = () => {
    const color = document.querySelector('.color-opt.active')?.dataset.color || '#ffffff';
    document.getElementById('notePaper').style.backgroundColor = color;
};
window.openImageViewer = url => { document.getElementById('imageViewerImg').src = url; window.openModal('imageViewerModal'); };

window.copyShareUrl = () => { navigator.clipboard.writeText(window.location.href).then(() => window.showToast('보드 주소를 복사했어요.')); };

/* QR은 외부 서비스 없이 페이지 안에서 직접 생성합니다 (qrcode-generator) */
window.makeQR = (targetEl, cellSize) => {
    if (typeof window.qrcode !== 'function') return false;
    try {
        const qr = window.qrcode(0, 'M');
        qr.addData(window.location.href);
        qr.make();
        targetEl.innerHTML = qr.createSvgTag({ cellSize: cellSize || 6, margin: 4, scalable: true });
        return true;
    } catch (e) { console.error(e); return false; }
};

// 화면에 쓰는 아이콘 (index.html의 <symbol id="i-이름">)
window.icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// 참여 코드를 첫 화면의 입력 칸과 같은 여섯 장의 종이로 보여 줍니다
// 코드가 없는 예전 보드에서는 코드 자리와 안내를 숨깁니다
window.renderCodeTiles = (el, code) => {
    document.querySelectorAll('.if-code').forEach(part => { part.hidden = !code; });
    el.replaceChildren(...[...String(code || '')].map(ch => Object.assign(document.createElement('span'), { textContent: ch })));
};

window.showQR = () => {
    const box = document.getElementById('qrBox');
    const img = document.getElementById('qrImg');
    if (window.makeQR(box, 5)) {
        img.style.display = 'none';
    } else {
        // 라이브러리를 불러오지 못한 경우에만 외부 서비스로 대체합니다
        box.innerHTML = '';
        img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(window.location.href)}`;
        img.style.display = 'block';
    }
};

window.currentRoomCode = '';
window.openShareModal = async () => {
    document.getElementById('shareUrlText').textContent = window.location.href;
    window.showQR();
    window.renderCodeTiles(document.getElementById('shareRoomCode'), window.currentRoomCode);
    window.openModal('shareModal');
    if (!window.currentRoomCode && currentBoardId) {
        try {
            const snap = await get(ref(db, `board_meta/${currentBoardId}/roomCode`));
            if (snap.exists()) window.currentRoomCode = snap.val();
        } catch (e) { console.error(e); }
    }
    window.renderCodeTiles(document.getElementById('shareRoomCode'), window.currentRoomCode);
};

window.showQRPresent = () => {
    document.getElementById('qrPresentTitle').textContent = document.querySelector('.board-title-text')?.textContent || '아이디어보드';
    document.getElementById('qrPresentUrl').textContent = window.location.href;
    window.renderCodeTiles(document.getElementById('qrPresentCode'), window.currentRoomCode);
    const box = document.getElementById('qrPresentBox');
    if (!window.makeQR(box, 10)) {
        box.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=480x480&data=${encodeURIComponent(window.location.href)}" alt="QR Code" style="width:min(46vh,78vw); display:block;">`;
    }
    window.closeModal('shareModal');
    const el = document.getElementById('qrPresent');
    el.style.display = 'flex';
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
};

window.closeQRPresent = () => {
    const el = document.getElementById('qrPresent');
    if (el) el.style.display = 'none';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
};

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const el = document.getElementById('qrPresent');
        if (el && el.style.display !== 'none') window.closeQRPresent();
    }
});

/* ── 4-1. 이미지 캡처: 스크롤해야 보이는 부분까지 보드 전체를 저장 ── */
// 기기가 만들 수 있는 이미지 크기를 넘으면 빈 파일이 되므로 배율을 낮춥니다
const safeScale = (w, h) => {
    const maxArea = matchMedia('(pointer: coarse)').matches ? 16e6 : 100e6;
    return Math.min(1.5, 16000 / w, 16000 / h, Math.sqrt(maxArea / (w * h)));
};

// html2canvas는 object-fit을 지원하지 않아 세로 사진이 납작해집니다.
// 캡처용 복사본의 사진을 같은 크기의 배경 그림(cover)으로 바꿔 화면과 똑같이 나오게 합니다.
const swapPhotosForCapture = (root, heights) => {
    root.querySelectorAll('.post-img').forEach((img, i) => {
        const box = img.ownerDocument.createElement('div');
        box.className = 'post-img';
        box.style.height = `${heights[i]}px`;
        box.style.background = `url("${img.src}") center / cover no-repeat`;
        img.replaceWith(box);
    });
};
const photoHeights = root => [...root.querySelectorAll('.post-img')].map(img => img.offsetHeight);

window.downloadImage = async () => {
    window.showToast('이미지를 만들고 있어요…');
    try {
        const boardEl = document.getElementById('board');
        const layout = window.currentLayout;
        const fullW = boardEl.scrollWidth, fullH = boardEl.scrollHeight;
        const heights = photoHeights(boardEl);
        const options = {
            scale: 1.5,
            useCORS: true,
            backgroundColor: document.body.style.backgroundColor || '#f9fafb',
            // 화면은 그대로 두고, 캡처용 복사본만 전체 크기로 펼칩니다
            onclone: (doc, el) => {
                const style = doc.createElement('style');
                style.textContent = `
                    #board { overflow: visible !important; flex: none !important; }
                    #board .post-it { animation: none !important; transition: none !important; }
                    #board .comment-input, #board .column-add-post, #board .add-column-btn-wrap { display: none !important; }
                    #board .post-it:not(.has-comments) .comments-wrap { display: none !important; }
                    #board:not([data-layout="canvas"]) .comment-list { max-height: none !important; overflow: visible !important; }
                    #board[data-layout="column"] { width: max-content !important; min-width: 100vw; height: auto !important; min-height: 100vh; }
                    #board[data-layout="column"] .column-wrap { height: auto !important; }
                    #board[data-layout="column"] .column-body { flex: none !important; overflow: visible !important; }`;
                doc.head.appendChild(style);
                swapPhotosForCapture(el, heights);
                if (layout === 'canvas') {
                    el.style.setProperty('width', fullW + 'px', 'important');
                    el.style.setProperty('height', fullH + 'px', 'important');
                } else if (layout === 'wall') {
                    // 휴대폰에서 저장해도 한 줄로 길어지지 않게 넓게 펼치고, 글이 많으면 더 넓힙니다
                    let width = Math.max(el.clientWidth, 1280), height;
                    do {
                        el.style.setProperty('width', width + 'px', 'important');
                        height = layoutMasonry(el);
                        width += 304;
                    } while (height > 10000 && width < 6000);
                    el.style.setProperty('height', height + 'px', 'important');
                }
                options.scale = safeScale(el.offsetWidth, el.offsetHeight); // html2canvas는 onclone 뒤에 scale을 읽습니다
            }
        };
        const canvas = await html2canvas(boardEl, options);
        const url = canvas.toDataURL('image/jpeg', 0.8);
        if (!url.startsWith('data:image/jpeg')) throw new Error('board too large to capture');

        const link = document.createElement('a');
        link.download = `아이디어보드_${Date.now()}.jpg`;
        link.href = url;
        link.click();
        window.closeModal('shareModal');
    } catch(e) { console.error(e); window.showToast('이미지로 저장하지 못했어요. 다시 시도해 주세요.'); }
};

// 담벼락 배치. 가장 아래 글의 끝 위치를 돌려줍니다
function layoutMasonry(board) {
    const colWidth = 280; const gap = 24; const hPadding = 32;
    const cols = Math.max(1, Math.floor((board.clientWidth - (hPadding * 2) + gap) / (colWidth + gap)));
    const totalWidth = cols * colWidth + (cols - 1) * gap;
    const offsetX = (board.clientWidth - totalWidth) / 2;
    const colHeights = Array(cols).fill(130);
    board.querySelectorAll('.post-it').forEach(post => {
        const minCol = colHeights.indexOf(Math.min(...colHeights));
        post.style.left = `${offsetX + minCol * (colWidth + gap)}px`;
        post.style.top = `${colHeights[minCol]}px`;
        colHeights[minCol] += post.offsetHeight + gap;
    });
    return Math.max(...colHeights);
}

/* ── 4-2. 스마트 PDF 엔진 ── */
const PDF_PAGE_W = 720;
const PDF_PAGE_H = 1018; // 720px 폭에서 A4 비율(297/210)에 맞는 높이

window.downloadPDF = async () => {
    const tWrap = document.getElementById('pdfTextWrap');
    const origText = tWrap.textContent; tWrap.textContent = '만드는 중…';
    let pdfContainer = null;

    try {
        window.showToast('PDF를 만들고 있어요…');
        const boardTitle = document.getElementById('boardTitleText').textContent;
        const posts = Array.from(document.querySelectorAll('.post-it'));
        if(posts.length === 0) { 
            await window.customDialog('alert', '저장할 글이 없어요', '글을 하나 이상 올린 뒤 다시 눌러 주세요.');
            return; 
        }

        pdfContainer = document.createElement('div');
        pdfContainer.style.cssText = 'position:absolute; top:0; left:0; z-index:-100; opacity:0; pointer-events:none; width:800px; padding:40px; background:white;';
        document.body.appendChild(pdfContainer);

        let page, leftCol, rightCol;
        const newPage = () => {
            page = createPdfVerticalPage(boardTitle);
            pdfContainer.appendChild(page);
            leftCol = page.querySelector('.col-left');
            rightCol = page.querySelector('.col-right');
        };
        const overflows = () => page.offsetHeight > PDF_PAGE_H;
        newPage();

        for (const post of posts) {
            const clone = post.cloneNode(true);
            clone.querySelector('.post-btns')?.remove();
            clone.querySelectorAll('.comment-input, .comment-del').forEach(el => el.remove());
            if (!clone.classList.contains('has-comments')) clone.querySelector('.comments-wrap')?.remove();
            clone.style.cssText = `position:relative; width:100%; margin-bottom:20px; animation:none; border:1px solid #eee; box-shadow:0 1px 3px rgba(0,0,0,0.05); background-color:${post.style.backgroundColor || '#ffffff'};`;
            const comments = clone.querySelector('.comment-list');
            if (comments) comments.style.cssText = 'max-height:none; overflow:visible;';

            if (rightCol.style.display === 'none') newPage(); // 앞쪽이 긴 글 전용 쪽이면 새 쪽에서 시작
            (leftCol.offsetHeight <= rightCol.offsetHeight ? leftCol : rightCol).appendChild(clone);
            // 사진 높이가 정해진 뒤에 재야 쪽 나눔이 맞습니다
            await Promise.all([...clone.querySelectorAll('img')].map(img => img.decode().catch(() => {})));

            if (overflows()) {
                clone.remove();
                if (page.querySelector('.post-it')) newPage();
                leftCol.appendChild(clone);
                if (overflows()) rightCol.style.display = 'none'; // 한 단에 안 들어가는 긴 글은 전체 폭으로
            }
        }

        swapPhotosForCapture(pdfContainer, photoHeights(pdfContainer));

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
        let pageCount = 0;
        for (const p of pdfContainer.querySelectorAll('.pdf-v-page')) {
            p.querySelector('.pdf-page-num').textContent = `Page ${pageCount + 1}`;
            const canvas = await html2canvas(p, { scale: safeScale(p.offsetWidth, p.offsetHeight), useCORS: true });
            for (const part of sliceForA4(canvas)) {
                if (pageCount > 0) doc.addPage();
                doc.addImage(part.toDataURL('image/jpeg', 0.75), 'JPEG', 0, 0, 210, 210 * part.height / part.width, undefined, 'FAST');
                pageCount++;
            }
        }

        doc.save(`[보관용]_${boardTitle}_${Date.now()}.pdf`);
        window.showToast('PDF로 저장했어요.');
        window.closeModal('shareModal');

    } catch(e) { 
        console.error(e); window.showToast('PDF로 저장하지 못했어요. 다시 시도해 주세요.');
    } finally { 
        tWrap.textContent = origText;
        if(pdfContainer && document.body.contains(pdfContainer)) {
            document.body.removeChild(pdfContainer);
        }
    }
};

// A4보다 긴 쪽을 여러 장으로 나눕니다. 글자가 잘리지 않게 줄 사이(위아래가 똑같은 행)를 찾아 자릅니다.
function sliceForA4(canvas) {
    const scale = canvas.width / PDF_PAGE_W;
    const maxH = Math.ceil(PDF_PAGE_H * scale);
    if (canvas.height <= maxH + 2) return [canvas];
    const ctx = canvas.getContext('2d');
    const parts = [];
    const topMargin = Math.round(28 * scale); // 이어지는 장의 위쪽 여백
    let y = 0;
    while (canvas.height - y > 40 * scale) { // 마지막 40px은 아래 여백
        const top = y > 0 ? topMargin : 0;
        let end = Math.min(y + maxH - top, canvas.height);
        if (end < canvas.height) {
            const look = Math.floor(120 * scale);
            const px = new Uint32Array(ctx.getImageData(0, end - look, canvas.width, look).data.buffer);
            const sameAsAbove = r => {
                const a = r * canvas.width;
                for (let i = 0; i < canvas.width; i++) if (px[a + i] !== px[a - canvas.width + i]) return false;
                return true;
            };
            for (let r = look - 1; r > 3; r--) {
                if (sameAsAbove(r) && sameAsAbove(r - 1) && sameAsAbove(r - 2)) { end = end - look + r; break; }
            }
        }
        const part = document.createElement('canvas');
        part.width = canvas.width; part.height = top + end - y;
        const pctx = part.getContext('2d');
        pctx.fillStyle = '#ffffff'; pctx.fillRect(0, 0, part.width, part.height);
        pctx.drawImage(canvas, 0, y, canvas.width, end - y, 0, top, canvas.width, end - y);
        parts.push(part);
        y = end;
    }
    return parts;
}

function createPdfVerticalPage(title) {
    const page = document.createElement('div');
    page.className = 'pdf-v-page';
    page.style.cssText = `width:${PDF_PAGE_W}px; min-height:${PDF_PAGE_H}px; background:white; margin-bottom:50px; padding:20px; font-family: Pretendard, sans-serif;`;
    page.innerHTML = `
        <div style="border-bottom:3px solid #333; padding-bottom:10px; margin-bottom:30px; display:flex; justify-content:space-between; align-items:center;">
            <h1 style="margin:0; font-size:24px; color:#111;">${window.escapeHtml(title)}</h1>
            <div style="text-align: right; color: #666;">
                <span class="pdf-page-num" style="font-weight:bold;"></span><br>
                <span style="font-size:12px;">${new Date().toLocaleString('ko-KR')}</span>
            </div>
        </div>
        <div style="display:flex; gap:24px; align-items:flex-start;">
            <div class="col-left" style="flex:1; min-width:0; display:flex; flex-direction:column;"></div>
            <div class="col-right" style="flex:1; min-width:0; display:flex; flex-direction:column;"></div>
        </div>
    `;
    return page;
}

/* ── 5. 파일 첨부 (base64로 변환해 Realtime Database에 함께 저장) ──
   Firebase Storage는 Blaze(유료) 요금제에서만 개설할 수 있어, 무료 Spark 요금제에서는
   첨부를 base64 data URL로 게시물 데이터에 직접 저장하는 방식을 사용합니다.
   이미지는 800px·JPEG 0.8로 압축되어 실제 저장 크기는 수백 KB 수준입니다. */
window.currentFileData = null;
window.writeMode = 'new'; // 'new' | 'edit' — 임시저장(드래프트) 동기화 여부 판단용
window.writeDraft = { content: '', linkUrl: '', color: '#ffffff', fileData: null };
window.MAX_POST_CHARS = 1000;

window.applyFilePreview = () => {
    const fd = window.currentFileData;
    const wrap = document.getElementById('filePreviewWrap');
    if (!fd) {
        wrap.style.display = 'none';
        document.getElementById('fileNameDisplay').textContent = '선택된 파일 없음';
        return;
    }
    document.getElementById('fileNameDisplay').textContent = fd.name;
    if (fd.isImage) {
        document.getElementById('filePreviewImg').src = fd.url;
        document.getElementById('filePreviewImg').style.display = 'block';
        document.getElementById('filePreviewFile').style.display = 'none';
    } else {
        document.getElementById('filePreviewImg').style.display = 'none';
        document.getElementById('filePreviewFile').textContent = fd.name;
        document.getElementById('filePreviewFile').style.display = 'block';
    }
    wrap.style.display = 'block';
};

const MAX_FILE_BYTES  = 2 * 1024 * 1024;   // 일반 파일 (저장되는 크기 기준)
const MAX_PHOTO_BYTES = 30 * 1024 * 1024;  // 사진 원본 (압축 전)

// 첨부를 준비하는 동안에는 게시를 막고, 그 사이 창을 새로 열거나 첨부를 지우면 늦게 끝난 결과는 버립니다.
window.attachBusy = false;
let attachSeq = 0;
window.cancelPendingAttachment = () => { attachSeq++; window.attachBusy = false; };

window.setAttachment = (data) => {
    window.currentFileData = data;
    if (window.writeMode !== 'edit') window.writeDraft.fileData = data;
    window.applyFilePreview();
    window.refreshSubmitState && window.refreshSubmitState();
};

// 사진을 가로 800px 이하 JPEG로 줄입니다. 읽을 수 없는 형식이면 예외를 던집니다.
window.compressImage = (file) => new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
        try {
            const MAX_WIDTH = 800;
            let width = img.width; let height = img.height;
            if (width > MAX_WIDTH) { height = Math.round((height * MAX_WIDTH) / width); width = MAX_WIDTH; }
            const canvas = document.createElement('canvas');
            canvas.width = width; canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, width, height); // JPEG는 투명색이 없어 비워 두면 검게 나옵니다
            ctx.drawImage(img, 0, 0, width, height);
            const url = canvas.toDataURL('image/jpeg', 0.8);
            if (!url.startsWith('data:image/jpeg')) throw new Error('image too large to convert');
            resolve(url);
        } catch (e) { reject(e); }
        finally { URL.revokeObjectURL(objectUrl); }
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('cannot decode image')); };
    img.src = objectUrl;
});

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
});

window.processFile = async (file) => {
    if(!file) return;
    const isImage = file.type.startsWith('image/');
    const fail = (title, msg) => window.customDialog('alert', title, msg);

    if (isImage && file.size > MAX_PHOTO_BYTES) { await fail('용량 초과', '사진은 30MB 이하만 첨부할 수 있어요.'); return; }
    if (!isImage && file.size > MAX_FILE_BYTES) { await fail('용량 초과', '사진이 아닌 파일은 2MB 이하만 첨부할 수 있어요.'); return; }

    const seq = ++attachSeq;
    window.attachBusy = true;
    window.refreshSubmitState();
    document.getElementById('fileNameDisplay').textContent = '첨부 준비 중…';

    let url = null;
    try { url = isImage ? await window.compressImage(file) : await readAsDataUrl(file); }
    catch (e) { console.error(e); }
    if (seq !== attachSeq) return;

    window.attachBusy = false;
    const tooLong = isImage && url && url.length > MAX_FILE_BYTES * 4 / 3;
    if (url && !tooLong) { window.setAttachment({ url, name: file.name, isImage }); return; }

    window.applyFilePreview(); // 이전 첨부 표시로 되돌림
    window.refreshSubmitState();
    if (tooLong) await fail('용량 초과', '사진이 너무 길거나 커서 줄여도 2MB를 넘어요.');
    else if (isImage) await fail('사진을 열 수 없어요', '이 기기에서 지원하지 않는 형식이에요.<br>JPG나 PNG로 바꿔서 다시 첨부해 주세요.');
    else await fail('파일을 읽지 못했어요', '파일을 다시 선택해 주세요.');
};

window.handleFileUpload = (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) window.processFile(file);
    event.target.value = '';
};

window.removeFile = () => {
    window.cancelPendingAttachment();
    window.currentFileData = null; document.getElementById('fileInput').value = '';
    if (window.writeMode !== 'edit') window.writeDraft.fileData = null;
    window.applyFilePreview();
    window.refreshSubmitState && window.refreshSubmitState();
};

/* ── 5-1. 글작성 편의: 글자수 카운터, 제출 버튼 상태, 붙여넣기·드래그 첨부, 임시저장 ── */
window.updateCharCount = () => {
    const input = document.getElementById('postInput');
    const counter = document.querySelector('.char-counter');
    const countEl = document.getElementById('charCount');
    if (!input || !countEl) return;
    countEl.textContent = input.value.length;
    if (counter) counter.classList.toggle('over', input.value.length > window.MAX_POST_CHARS);
};

window.refreshSubmitState = () => {
    const btn = document.getElementById('submitPostBtn');
    if (!btn || btn.dataset.busy === '1') return;
    const hasContent = document.getElementById('postInput').value.trim().length > 0;
    const hasLink = document.getElementById('linkUrlInput').value.trim().length > 0;
    btn.disabled = window.attachBusy || !(hasContent || hasLink || window.currentFileData);
};

(() => {
    const postInputEl = document.getElementById('postInput');
    const linkInputEl = document.getElementById('linkUrlInput');
    const writeModalEl = document.getElementById('writeModal');
    if (!postInputEl || !writeModalEl) return;

    postInputEl.addEventListener('input', () => {
        window.updateCharCount();
        window.refreshSubmitState();
        if (window.writeMode !== 'edit') window.writeDraft.content = postInputEl.value;
    });
    postInputEl.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); window.submitPost(); }
    });
    postInputEl.addEventListener('paste', (e) => {
        const item = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => i.type.startsWith('image/'));
        if (item) { e.preventDefault(); window.processFile(item.getAsFile()); }
    });
    if (linkInputEl) linkInputEl.addEventListener('input', () => {
        window.refreshSubmitState();
        if (window.writeMode !== 'edit') window.writeDraft.linkUrl = linkInputEl.value;
    });
    document.querySelectorAll('.color-opt').forEach(opt => {
        opt.addEventListener('click', () => { if (window.writeMode !== 'edit') window.writeDraft.color = opt.dataset.color; });
    });

    const modalContent = writeModalEl.querySelector('.modal-content');
    writeModalEl.addEventListener('dragover', (e) => { e.preventDefault(); modalContent.classList.add('drag-over'); });
    writeModalEl.addEventListener('dragleave', (e) => { if (e.target === writeModalEl) modalContent.classList.remove('drag-over'); });
    writeModalEl.addEventListener('drop', (e) => {
        e.preventDefault(); modalContent.classList.remove('drag-over');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) window.processFile(file);
    });
})();

window.getYoutubeId = function(url) {
    const regExp = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regExp);
    return (match && match[1]) ? match[1] : null;
};

// ─────────────────────────────────────────────
// 6. Firebase 연동 및 하이브리드 로그인/마스터 관리 로직
// ─────────────────────────────────────────────
import { initializeApp }    from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, set, update, push, remove, get, onChildAdded, onChildChanged, onChildRemoved, query, orderByChild, equalTo, limitToFirst } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { readAi, saveAi, forgetAi, checkKey } from "./ai.js?v=20261224-2";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

/* 🔥 주의: 선생님의 Firebase 설정값으로 변경해주세요! */
const firebaseConfig = {
  apiKey: "AIzaSyASO0pcnIdlNIFnj_wh8OemymWW66jMH_I",
  authDomain: "learner-board.firebaseapp.com",
  databaseURL: "https://learner-board-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "learner-board",
  storageBucket: "learner-board.firebasestorage.app",
  messagingSenderId: "939037333266",
  appId: "1:939037333266:web:3974c5de34925c20cc05cb"
};

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);
const auth = getAuth(app); 

let currentUserUid = null;
const MASTER_ADMIN_EMAIL = "kimsh1126@gmail.com"; 

let myName = '';
let likedPosts = {};
try {
    myName = localStorage.getItem('learner_name') || '';
    likedPosts = JSON.parse(localStorage.getItem('liked_posts') || '{}');
} catch(e) {}

const hashParams = new URLSearchParams(window.location.hash.substring(1));
let currentBoardId = hashParams.get('board') || new URLSearchParams(window.location.search).get('board');

window.signInWithGoogle = () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    signInWithPopup(auth, provider).catch(async error => { 
        console.error(error); 
        await window.customDialog('alert', '로그인하지 못했어요', window.escapeHtml(error.message));
    });
};

window.logout = () => {
    forgetAi(); // 여럿이 쓰는 컴퓨터에 AI 키가 남지 않게 합니다
    signOut(auth).then(() => { window.location.hash = ''; window.location.reload(); });
};

window.withdrawAccount = async () => {
    if(!currentUserUid) return;
    
    const isConfirm = await window.customDialog('confirm', '서비스 탈퇴', '선생님이 만든 보드와 그 안의 글이 모두 지워져요. 되돌릴 수 없어요.', { ok: '탈퇴하기', danger: true });
    if(!isConfirm) return;

    window.showToast('보드를 지우고 있어요…');
    try {
        const snap = await get(query(ref(db, 'board_meta'), orderByChild('ownerUid'), equalTo(currentUserUid)));
        const allBoards = snap.val() || {};
        const myBoards = Object.keys(allBoards);

        for (const boardId of myBoards) {
            const roomCode = allBoards[boardId].roomCode;
            if(roomCode) await remove(ref(db, `room_codes/${roomCode}`));
            await remove(ref(db, `boards/${boardId}`));
            await remove(ref(db, `board_meta/${boardId}`));
        }
        
        window.showToast('탈퇴했어요.');
        setTimeout(() => window.logout(), 1500);
    } catch(e) {
        window.showToast('지우지 못했어요. 다시 시도해 주세요.');
    }
};

// 참여 코드 입력: 실제 입력칸은 투명하고, 친 글자를 여섯 장의 종이에 나눠 보여 줍니다
(() => {
    const input = document.getElementById('roomCodeInput');
    const slots = [...document.getElementById('codeSlots').children];
    const paint = () => {
        const code = input.value.toUpperCase();
        const focused = document.activeElement === input;
        slots.forEach((slot, i) => {
            slot.textContent = code[i] || '';
            slot.classList.toggle('filled', !!code[i]);
            slot.classList.toggle('next', focused && i === Math.min(code.length, slots.length - 1));
        });
    };
    // 커서가 보이지 않으므로 늘 맨 끝에 둡니다
    ['focus', 'click'].forEach(type => input.addEventListener(type, () => input.setSelectionRange(input.value.length, input.value.length)));
    ['input', 'focus', 'blur'].forEach(type => input.addEventListener(type, paint));
    paint();
})();
document.fonts?.addEventListener('loadingdone', () => window.debouncedLayout());

window.enterWithCode = async () => {
    const code = document.getElementById('roomCodeInput').value.trim().toUpperCase();
    if(code.length < 4) { await window.customDialog('alert', '참여 코드를 끝까지 적어 주세요', '선생님이 알려 준 영어와 숫자를 모두 넣어 주세요.'); return; }
    try {
        const snap = await get(ref(db, `room_codes/${code}`));
        if(snap.exists()) { window.location.hash = `board=${snap.val()}`; window.location.reload(); } 
        else {
            await window.customDialog('alert', '맞는 보드가 없어요', '참여 코드를 다시 확인해 주세요.');
            // 여섯 칸이 차 있으면 새 글자가 들어가지 않으므로 비우고 바로 다시 치게 합니다
            const input = document.getElementById('roomCodeInput');
            input.value = ''; input.dispatchEvent(new Event('input')); input.focus();
        }
    } catch (e) { window.showToast('연결하지 못했어요. 다시 시도해 주세요.'); }
};

window.openMasterAdmin = async () => {
    window.openModal('adminModal');
    const listEl = document.getElementById('adminBoardList');
    listEl.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">불러오는 중…</td></tr>';

    try {
        const snap = await get(ref(db, 'board_meta'));
        const data = snap.val() || {};
        const boards = Object.keys(data).map(k => ({ id: k, ...data[k] })).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

        if(boards.length === 0) { listEl.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px;">생성된 보드가 없습니다.</td></tr>'; return; }

        let html = '';
        boards.forEach(b => {
            const title = window.escapeHtml(b.title || '이름 없음');
            const code = window.escapeHtml(b.roomCode || '없음');
            const owner = b.ownerUid ? (window.escapeHtml(String(b.ownerUid).substring(0, 8)) + '...') : '알 수 없음';
            const isDeleted = b.deletedAt ? '<span class="admin-owner">(휴지통)</span>' : '';
            
            html += `
                <tr>
                    <td><a href="#board=${encodeURIComponent(b.id).replace(/'/g, '%27')}" class="admin-board-link"><strong>${title}</strong></a> ${isDeleted}</td>
                    <td><span class="admin-code">${code}</span></td>
                    <td class="admin-owner">${owner}</td>
                    <td><button class="btn-admin-del">강제 삭제</button></td>
                </tr>
            `;
        });
        listEl.innerHTML = html;
        // 행 순서 = boards 순서. 보드 값은 HTML이 아니라 여기서 직접 넘깁니다.
        listEl.querySelectorAll('tr').forEach((tr, i) => {
            tr.querySelector('.admin-board-link').onclick = () => { window.closeModal('adminModal'); setTimeout(() => window.location.reload(), 50); };
            tr.querySelector('.btn-admin-del').onclick = () => window.forceDeleteBoard(boards[i].id, boards[i].roomCode);
        });
    } catch(e) { listEl.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 20px; ">보드 목록을 불러오지 못했어요. 창을 닫고 다시 열어 주세요.</td></tr>'; }
};

window.forceDeleteBoard = async (boardId, roomCode) => {
    const isConfirm = await window.customDialog('confirm', '강제 삭제', '이 보드를 서버에서 지워요. 되돌릴 수 없어요.', { ok: '강제 삭제', danger: true });
    if(isConfirm) {
        try {
            if(roomCode && roomCode !== '없음') await remove(ref(db, `room_codes/${roomCode}`));
            await remove(ref(db, `boards/${boardId}`));
            await remove(ref(db, `board_meta/${boardId}`));
            window.showToast('보드를 지웠어요.'); window.openMasterAdmin();
        } catch(e) { window.showToast('지우지 못했어요. 다시 시도해 주세요.'); }
    }
};

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserUid = user.uid;

        if (!user.isAnonymous) {
            // 선생님 (구글 로그인)
            myName = user.displayName || "선생님";
            try { localStorage.setItem('learner_name', myName); } catch(e) {}
            document.getElementById('userDisplayName').textContent = myName;
            document.getElementById('withdrawBtn').style.display = 'block';

            if (user.email === MASTER_ADMIN_EMAIL) {
                const adminBtn = document.getElementById('adminBtn');
                if (adminBtn) adminBtn.style.display = 'block';
            }
        } else {
            // 게스트 (익명 인증)
            document.getElementById('withdrawBtn').style.display = 'none';
        }

        if (currentBoardId) {
            openBoard(user);
        } else if (!user.isAnonymous) {
            initLobbyApp();
        } else {
            document.getElementById('loginView').style.display = 'flex';
        }
    } else {
        document.getElementById('withdrawBtn').style.display = 'none';
        if (currentBoardId) {
            // 참여 코드로 들어온 게스트 → 최소한의 인증(uid) 확보
            signInAnonymously(auth).catch(() => window.showToast('접속하지 못했어요. 새로고침해 주세요.'));
            // 성공하면 이 콜백이 user가 채워진 채로 다시 호출됨
        } else {
            document.getElementById('loginView').style.display = 'flex';
            document.getElementById('lobbyView').style.display = 'none';
            document.getElementById('appView').style.display = 'none';
        }
    }
});

// ── 로비 앱 ──
function initLobbyApp() {
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('appView').style.display  = 'none';
    document.getElementById('lobbyView').style.display = 'flex';

    let myBoardIds = [];

    window.openStorageManager = () => {
        document.getElementById('storageText').innerHTML = '첨부파일이 얼마나 쌓였는지 확인해 보세요.';
        document.getElementById('calcBtn').style.display = 'flex';
        document.getElementById('cleanBtn').style.display = 'none';
        window.openModal('storageModal');
    };

    window.calculateStorage = async () => {
        const btn = document.getElementById('calcBtn'); const txt = document.getElementById('storageText');
        btn.textContent = '확인하는 중…'; btn.disabled = true;

        try {
            let totalBytes = 0; let fileCount = 0;

            for (const boardId of myBoardIds) {
                const snap = await get(ref(db, `boards/${boardId}`)); const board = snap.val() || {};
                if(board.posts) {
                    Object.values(board.posts).forEach(post => {
                        if(post.fileData && post.fileData.url) { totalBytes += post.fileData.url.length; fileCount++; }
                    });
                }
            }

            const mb = (totalBytes / (1024 * 1024)).toFixed(2);
            txt.innerHTML = `첨부파일 <b>${fileCount}개</b>가 <b>${mb}MB</b>를 쓰고 있어요.`;
            btn.style.display = 'none';
            if(fileCount > 0) document.getElementById('cleanBtn').style.display = 'flex';
        } catch(e) { txt.textContent = '확인하지 못했어요. 다시 시도해 주세요.'; }
        finally { btn.disabled = false; btn.textContent = '사용량 확인하기'; }
    };

    window.cleanUpFiles = async () => {
        const isConfirm = await window.customDialog('confirm', '첨부파일 지우기', '모든 보드의 사진과 첨부파일을 지워요. 되돌릴 수 없어요. 글과 댓글은 그대로 남아요.', { ok: '지우기', danger: true });
        if(!isConfirm) return;
        window.showToast('첨부파일을 지우고 있어요…');
        try {
            const updates = {};
            for (const boardId of myBoardIds) {
                const snap = await get(ref(db, `boards/${boardId}`)); const board = snap.val() || {};
                if(board.posts) {
                    Object.keys(board.posts).forEach(postId => {
                        if(board.posts[postId].fileData) updates[`boards/${boardId}/posts/${postId}/fileData`] = null;
                    });
                }
            }
            if(Object.keys(updates).length > 0) { await update(ref(db), updates); window.showToast('첨부파일을 지웠어요.'); window.closeModal('storageModal'); }
            else { await window.customDialog('alert', '지울 첨부파일이 없어요', ''); }
        } catch(e) { window.showToast('지우지 못했어요. 다시 시도해 주세요.'); }
    };

    window.deleteBoard = async (boardId, e) => {
        e.stopPropagation();
        const isConfirm = await window.customDialog('confirm', '휴지통으로 옮길까요?', '15일 동안은 되살릴 수 있고, 그 뒤에는 완전히 지워져요.', { ok: '옮기기' });
        if (isConfirm) {
            update(ref(db, `board_meta/${boardId}`), { deletedAt: Date.now() }); window.showToast('휴지통으로 옮겼어요.');
        }
    };

    window.restoreBoard = async (boardId, e) => {
        e.stopPropagation();
        update(ref(db, `board_meta/${boardId}`), { deletedAt: null }); window.showToast('보드를 되살렸어요.');
    };

    window.hardDeleteBoard = async (boardId, e) => {
        e.stopPropagation();
        const isConfirm = await window.customDialog('confirm', '완전히 지울까요?', '보드와 그 안의 글이 모두 지워져요. 되돌릴 수 없어요.', { ok: '완전히 지우기', danger: true });
        if (isConfirm) {
            try {
                const metaSnap = await get(ref(db, `board_meta/${boardId}`));
                const roomCode = metaSnap.val()?.roomCode;

                if(roomCode) await remove(ref(db, `room_codes/${roomCode}`));
                await remove(ref(db, `boards/${boardId}`));
                await remove(ref(db, `board_meta/${boardId}`));
                
                window.showToast('완전히 지웠어요.');
            } catch (err) {
                window.showToast('지우지 못했어요. 다시 시도해 주세요.');
            }
        }
    };

    onValue(query(ref(db, 'board_meta'), orderByChild('ownerUid'), equalTo(currentUserUid)), snap => {
        const data  = snap.val() || {}; 
        const grid  = document.getElementById('boardGrid');
        const trashGrid = document.getElementById('trashGrid');
        const trashSection = document.getElementById('trashSection');
        
        grid.innerHTML = ''; trashGrid.innerHTML = '';
        let hasTrash = false; const now = Date.now();
        
        const myBoards = Object.keys(data)
            .map(k => ({ id: k, ...data[k] }))
            .filter(b => b.ownerUid === currentUserUid)
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        myBoardIds = myBoards.map(b => b.id);

        myBoards.forEach(b => {
          if (b.deletedAt) {
              if (now - b.deletedAt > 15 * 24 * 60 * 60 * 1000) {
                  if (b.roomCode) remove(ref(db, `room_codes/${b.roomCode}`));
                  remove(ref(db, `boards/${b.id}`)); remove(ref(db, `board_meta/${b.id}`)); return;
              }
              hasTrash = true;
              const card = document.createElement('div'); card.className = 'board-card trash-card';
              card.innerHTML = `
                <div class="board-info"><h3 class="board-name">${window.escapeHtml(b.title || b.id)}</h3><p class="board-date">옮긴 날 ${new Date(b.deletedAt).toLocaleDateString()}</p></div>
                <div class="trash-actions"><button class="btn-restore">되살리기</button><button class="btn-hard-del">완전히 지우기</button></div>
              `;
              card.querySelector('.btn-restore').onclick = e => window.restoreBoard(b.id, e);
              card.querySelector('.btn-hard-del').onclick = e => window.hardDeleteBoard(b.id, e);
              trashGrid.appendChild(card);
          } else {
              const card = document.createElement('div'); card.className = 'board-card';
              const thumbUrl = window.safeImageUrl(b.thumb);
              const thumb = thumbUrl ? `<img src="${thumbUrl}" class="board-thumb" alt="">` : `<div class="board-thumb-empty"></div>`;
              const date = b.updatedAt ? `${new Date(b.updatedAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })}에 씀` : '';
              card.innerHTML = `
                ${thumb}
                <div class="board-info"><h3 class="board-name">${window.escapeHtml(b.title || b.id)}</h3><p class="board-date">${date}</p></div>
                <div class="board-actions">
                  <button class="board-copy-btn" title="섹션과 설정을 복사해 새 보드 만들기">${window.icon('copy')}복제</button>
                  <button class="board-delete-btn" title="휴지통으로 옮기기" aria-label="휴지통으로 옮기기">${window.icon('trash')}</button>
                </div>
              `;
              card.querySelector('.board-copy-btn').onclick = e => { e.stopPropagation(); window.openCopyBoard(b.id, b.title || ''); };
              card.querySelector('.board-delete-btn').onclick = e => window.deleteBoard(b.id, e);
              card.tabIndex = 0; card.setAttribute('role', 'link');
              card.onkeydown = e => { if (e.key === 'Enter' && e.target === card) card.click(); };
              card.onclick = () => { window.location.hash = `board=${b.id}`; window.location.reload(); };
              grid.appendChild(card);
          }
        });
        if (!grid.children.length) grid.innerHTML = '<p class="board-empty">아직 보드가 없어요.<br>[새 보드 만들기]를 눌러 첫 보드를 열어 보세요.</p>';
        trashSection.style.display = hasTrash ? 'block' : 'none';
    });

    // 새 보드를 만들고 id를 돌려줍니다. content: { settings, columns, posts } (모두 생략 가능)
    async function makeBoard(title, content = {}) {
        const newBoardId = push(ref(db, 'boards')).key;
        let roomCode;
        do { roomCode = Math.random().toString(36).substring(2, 8).toUpperCase(); }
        while ((await get(ref(db, `room_codes/${roomCode}`))).exists());

        // DB 규칙이 방장을 board_meta로 확인하므로 반드시 먼저 만듭니다
        await set(ref(db, `board_meta/${newBoardId}`), { title, ownerUid: currentUserUid, roomCode, updatedAt: Date.now() });
        try {
            // 중간에 창을 닫아도 참여 코드는 통하도록 내용보다 먼저 등록합니다
            await set(ref(db, `room_codes/${roomCode}`), newBoardId);
            await set(ref(db, `boards/${newBoardId}/settings`), { ...content.settings, title });
            if (content.columns) await set(ref(db, `boards/${newBoardId}/columns`), content.columns);
            // 사진이 많으면 한 번에 쓸 수 있는 크기를 넘으므로 글은 하나씩 저장합니다
            for (const [id, p] of Object.entries(content.posts || {})) await set(ref(db, `boards/${newBoardId}/posts/${id}`), p);
        } catch (e) {
            // 만들다 만 보드가 목록에 남지 않게 지웁니다 (코드 삭제 권한은 board_meta로 확인하므로 board_meta는 마지막)
            await remove(ref(db, `room_codes/${roomCode}`)).catch(() => {});
            await remove(ref(db, `boards/${newBoardId}`)).catch(() => {});
            await remove(ref(db, `board_meta/${newBoardId}`)).catch(() => {});
            throw e;
        }
        return newBoardId;
    }

    window.createBoardFromLobby = async () => {
        const name = await window.customDialog('prompt', '새 보드 만들기', '보드 이름을 적어 주세요.', { ok: '만들기' });
        if (!name || !name.trim()) return;
        try {
            const newBoardId = await makeBoard(name.trim());
            window.location.hash = `board=${newBoardId}`; window.location.reload();
        } catch (e) { console.error(e); window.showToast('보드를 만들지 못했어요. 다시 시도해 주세요.'); }
    };

    /* ── 보드 복제: 섹션·설정과 (선택하면) 내가 쓴 글만. 학생 글·댓글·반응은 복사하지 않습니다 ── */
    let copySourceId = null;
    let isCopying = false;
    window.closeCopyBoard = () => {
        if (isCopying) { window.showToast('복제가 끝날 때까지 잠시만 기다려 주세요.'); return; }
        window.closeModal('copyBoardModal');
    };
    window.addEventListener('beforeunload', e => { if (isCopying) e.preventDefault(); });
    window.openCopyBoard = (boardId, title) => {
        copySourceId = boardId;
        document.getElementById('copyBoardTitle').value = `${title} (복사본)`.trim();
        document.getElementById('copyMyPosts').checked = true;
        window.openModal('copyBoardModal');
        setTimeout(() => document.getElementById('copyBoardTitle').select(), 100);
    };

    const copyColumns = (columns) => Object.fromEntries(Object.entries(columns || {}).map(([id, c]) =>
        [id, { title: String(c.title || '').slice(0, 500), order: Number(c.order) || 0, createdBy: currentUserUid }]));

    // 예전 글에는 지금 DB 규칙에 맞지 않는 값이 있을 수 있어, 필요한 항목만 골라 다듬습니다
    const copyMyPosts = (posts) => Object.fromEntries(Object.entries(posts || {})
        .filter(([, p]) => p.authorUid === currentUserUid)
        .map(([id, p]) => {
            const f = p.fileData;
            const url = f ? (f.isImage ? window.safeImageUrl(f.url) : window.safeFileUrl(f.url)) : '';
            return [id, {
                content: String(p.content || '').slice(0, 2000),
                linkUrl: /^https?:\/\//i.test(p.linkUrl) ? String(p.linkUrl).slice(0, 2000) : '',
                color: /^#[0-9a-f]{3,8}$/i.test(p.color) ? p.color : '#ffffff',
                fileData: url ? { url, name: String(f.name || '첨부파일').slice(0, 500), isImage: !!f.isImage } : null,
                author: String(p.author || '선생님').slice(0, 100),
                authorUid: currentUserUid,
                x: Number(p.x) || 80, y: Number(p.y) || 80,
                columnId: p.columnId ? String(p.columnId) : null,
                createdAt: Number(p.createdAt) || Date.now()
            }];
        }));

    window.copyBoard = async () => {
        const btn = document.getElementById('copyBoardBtn');
        const title = document.getElementById('copyBoardTitle').value.trim();
        if (isCopying) return;
        if (!title) { window.showToast('새 보드의 이름을 입력해 주세요.'); return; }

        isCopying = true; btn.disabled = true; btn.textContent = '복제 중…';
        try {
            const from = `boards/${copySourceId}`;
            const read = async path => (await get(ref(db, `${from}/${path}`))).val();
            const [settings, columns, posts] = await Promise.all([
                read('settings'), read('columns'), document.getElementById('copyMyPosts').checked ? read('posts') : null
            ]);
            // 잠근 보드를 복제해도 새 보드는 글쓰기 가능으로 시작합니다
            await makeBoard(title, { settings: { ...settings, access: 'write' }, columns: copyColumns(columns), posts: copyMyPosts(posts) });
            window.closeModal('copyBoardModal');
            window.showToast('보드를 복제했어요. 참여 코드는 새로 만들어졌어요.');
        } catch (e) {
            console.error(e);
            window.showToast('복제하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
        } finally { isCopying = false; btn.disabled = false; btn.textContent = '복제하기'; }
    };
}

// ── 보드 열기: 있는 보드인지, 휴지통에 있지 않은지 먼저 확인 ──
async function leaveBoard(title, message) {
    await window.customDialog('alert', title, message);
    window.location.href = window.location.href.split('?')[0].split('#')[0];
}

// get()은 연결이 늦으면 실패할 수 있어, 연결될 때까지 기다리는 onValue로 한 번만 읽습니다
const readOnce = (target) => new Promise((resolve, reject) => onValue(target, resolve, reject, { onlyOnce: true }));

async function openBoard(user) {
    const slowNotice = setTimeout(() => window.showToast('보드에 연결하고 있어요. 잠시만 기다려 주세요.'), 4000);
    let meta;
    try {
        meta = (await readOnce(ref(db, `board_meta/${currentBoardId}`))).val();
        // 예전 보드는 board_meta가 없을 수 있으므로 내용까지 없을 때만 없는 보드로 봅니다
        if (!meta && !(await readOnce(query(ref(db, `boards/${currentBoardId}`), limitToFirst(1)))).exists()) {
            await leaveBoard('보드를 찾을 수 없어요', '주소가 잘못되었거나 삭제된 보드예요.');
            return;
        }
    } catch (e) {
        console.error(e);
        await window.customDialog('alert', '보드를 열지 못했어요', '인터넷 연결을 확인하고 [확인]을 누르면 다시 시도해요.');
        window.location.reload();
        return;
    } finally { clearTimeout(slowNotice); }
    const canOpenTrash = meta?.ownerUid === user.uid || user.email === MASTER_ADMIN_EMAIL;
    if (meta?.deletedAt && !canOpenTrash) {
        await leaveBoard('닫힌 보드예요', '선생님이 이 보드를 휴지통으로 옮겼어요.');
        return;
    }
    initBoardApp(meta, canOpenTrash);
    if (meta?.deletedAt) window.showToast('휴지통에 있는 보드예요. 학생은 들어올 수 없어요.');
}

// ── 보드 앱 ──
function initBoardApp(boardMeta, canOpenTrash) {
  document.getElementById('loginView').style.display = 'none';
  document.getElementById('lobbyView').style.display = 'none';
  document.getElementById('appView').style.display   = 'flex';

  const boardRef    = ref(db, `boards/${currentBoardId}/posts`);
  const settingsRef = ref(db, `boards/${currentBoardId}/settings`);
  const columnsRef  = ref(db, `boards/${currentBoardId}/columns`);
  const metaRef     = ref(db, `board_meta/${currentBoardId}`);

  let isAnonMode     = false;
  let boardAccess    = null;   // 'write' 글쓰기 | 'comment' 댓글·반응만 | 'read' 읽기 전용 (방장은 항상 가능)
  let reactionType   = 'like'; 
  let currentColId   = null;
  let currentEditId  = null;
  let isSubmitting   = false;
  let lastOwnPostId  = null;

  let allPostsData   = {};
  let localColumnsData = {};
  let localPosts     = {};     
  let localColEls    = {};     

  window.applyMasonry = () => {
      if (window.currentLayout !== 'wall') return;
      const board = document.getElementById('board');
      if (!board.querySelector('.post-it')) return;
      const bottom = layoutMasonry(board);

      let spacer = document.getElementById('masonry-spacer');
      if (!spacer) {
          spacer = document.createElement('div'); spacer.id = 'masonry-spacer';
          // 높이가 0이면 브라우저가 스크롤 길이에 넣지 않아 맨 아래 여백이 사라집니다
          spacer.style.position = 'absolute'; spacer.style.width = '1px'; spacer.style.height = '1px'; spacer.style.visibility = 'hidden';
          board.appendChild(spacer);
      }
      spacer.style.top = `${bottom + 140}px`;
  };

  window.updateCanvasSize = () => {
      if (window.currentLayout !== 'canvas') {
          const spacer = document.getElementById('canvas-spacer'); if (spacer) spacer.style.display = 'none'; return;
      }
      let maxX = window.innerWidth; let maxY = window.innerHeight;
      Object.keys(allPostsData).forEach(id => {
          const p = allPostsData[id];
          if (p.x && p.x + 350 > maxX) maxX = p.x + 350;
          if (p.y && p.y + 350 > maxY) maxY = p.y + 350;
      });
      if (dragState.el) {
          const dragX = parseFloat(dragState.el.style.left) || 0; const dragY = parseFloat(dragState.el.style.top) || 0;
          if (dragX + 350 > maxX) maxX = dragX + 350; if (dragY + 350 > maxY) maxY = dragY + 350;
      }
      const board = document.getElementById('board');
      let spacer = document.getElementById('canvas-spacer');
      if (!spacer) {
          spacer = document.createElement('div'); spacer.id = 'canvas-spacer';
          spacer.style.position = 'absolute'; spacer.style.width = '1px'; spacer.style.height = '1px'; spacer.style.visibility = 'hidden';
          board.appendChild(spacer);
      }
      spacer.style.display = 'block'; spacer.style.left = maxX + 'px'; spacer.style.top = maxY + 'px';
  };

  window.addEventListener('resize', () => window.debouncedLayout());

  function ensureName () {
    if (myName) return; 
    window.openModal('nameModal'); 
    setTimeout(() => document.getElementById('nameInput').focus(), 100);
  }
  window.confirmName = () => {
    const v = document.getElementById('nameInput').value.trim();
    if (!v) return; myName = v.slice(0, 12);
    try { localStorage.setItem('learner_name', myName); } catch(e) {}
    window.closeModal('nameModal');
  };
  ensureName();

  const currentBoardMeta = boardMeta || {};
  const touchBoard = () => { if (boardMeta) update(metaRef, { updatedAt: Date.now() }).catch(e => console.warn(e)); };
  touchBoard();

  // 보고 있는 동안 휴지통으로 옮겨지면 참여자를 내보냅니다
  if (!canOpenTrash) {
      let leaving = false;
      onValue(ref(db, `board_meta/${currentBoardId}/deletedAt`), snap => {
          if (!snap.exists() || leaving) return;
          leaving = true;
          leaveBoard('닫힌 보드예요', '선생님이 이 보드를 휴지통으로 옮겼어요.');
      });
  }

  function isBoardOwner() {
      return !!(currentUserUid && currentBoardMeta.ownerUid && currentUserUid === currentBoardMeta.ownerUid);
  }
  window.isBoardOwner = isBoardOwner;

  // 참여 권한. 화면 표시용이며 실제 차단은 database.rules.json이 합니다.
  const canWrite   = () => isBoardOwner() || boardAccess === 'write';
  const canComment = () => isBoardOwner() || boardAccess !== 'read';
  const ACCESS_LABEL = { comment: ['comment', '댓글·반응만 가능'], read: ['eye', '읽기 전용'] };

  function applyAccess(next) {
      if (next === boardAccess) return;
      const first = boardAccess === null;
      boardAccess = next;
      document.body.classList.toggle('no-write', !canWrite());
      document.body.classList.toggle('no-comment', !canComment());

      const label = ACCESS_LABEL[next];
      const chip = document.getElementById('accessChip');
      chip.style.display = label ? '' : 'none';
      chip.title = label ? label[1] : '';
      chip.querySelector('.access-icon').innerHTML = label ? window.icon(label[0]) : '';
      chip.querySelector('.access-text').textContent = label ? label[1] : '';

      Object.keys(localPosts).forEach(id => {
          const p = allPostsData[id]; if (!p) return;
          localPosts[id].querySelector('.post-btns').style.display = canManagePost(p) ? '' : 'none';
          renderComments(localPosts[id], id, p);
      });
      renderColumns();

      if (isBoardOwner()) return;
      if (label) window.showToast(`지금은 ${label[1]}${next === 'read' ? '이에요.' : '해요.'}`);
      else if (!first) window.showToast('이제 글을 쓸 수 있어요.');
  }

  // 게시물 관리 권한: 작성자 본인 또는 방장. authorUid가 없는 예전 게시물은 방장만.
  function canManagePost(p) {
      if (!p || !canWrite()) return false;
      return p.authorUid ? (p.authorUid === currentUserUid || isBoardOwner()) : isBoardOwner();
  }

  document.getElementById('displayRoomCode').textContent = currentBoardMeta.roomCode || '—';
  // 방장이 아니면 설정 진입점 숨기기
  document.querySelector('.board-header-info').classList.toggle('can-edit', isBoardOwner());
  if (!isBoardOwner()) {
      document.querySelectorAll('.nav-icon-btn, .owner-only').forEach(btn => btn.style.display = 'none');
  }

  const DARK_BACKGROUNDS = ['#111827', '#1f5143'];

  onValue(settingsRef, snap => {
    const s = snap.val() || {};
    const bTitle = s.title || currentBoardMeta.title || '아이디어보드';
    document.getElementById('boardTitleText').textContent = bTitle;
    
    if(document.activeElement.id !== 'sbTitleInput') document.getElementById('sbTitleInput').value = bTitle;
    // 예전에는 안내 문구가 설명으로 함께 저장되었으므로 빈 값으로 봅니다
    const bDesc = !s.description || s.description === '설명이 없습니다.' ? '' : String(s.description);
    const descEl = document.getElementById('boardDescLine');
    descEl.textContent = bDesc; descEl.title = bDesc; descEl.style.display = bDesc ? '' : 'none';
    if(document.activeElement.id !== 'sbDescInput') document.getElementById('sbDescInput').value = bDesc;
    
    if (isBoardOwner()) update(metaRef, { title: bTitle });

    document.body.classList.toggle('hide-comments', s.commentsEnabled === false);
    document.body.classList.toggle('hide-reactions', s.reactionType === 'none');
    document.body.classList.toggle('post-order-top', s.postOrder === 'top');

    document.getElementById('anonToggle').checked = s.isAnonymous || false;
    document.getElementById('commentToggle').checked = s.commentsEnabled !== false;
    
    reactionType = s.reactionType || 'like';
    document.getElementById('reactionSelect').value = reactionType;
    document.getElementById('postOrderSelect').value = s.postOrder || 'bottom';
    
    const font = s.font || "'Pretendard', sans-serif";
    document.body.style.fontFamily = font;
    document.getElementById('fontSelect').value = font;

    isAnonMode = s.isAnonymous || false;
    refreshAllAuthors();

    const bg = s.bgColor || '#f9fafb';
    document.body.style.backgroundColor = bg;
    document.getElementById('bgSelect').value = bg;
    document.body.classList.toggle('is-dark', DARK_BACKGROUNDS.includes(bg));

    const access = ACCESS_LABEL[s.access] ? s.access : 'write';
    document.getElementById('accessSelect').value = access;
    applyAccess(access);

    const newLayout = s.layout || 'canvas';
    const layoutChanged = window.currentLayout !== newLayout;
    window.currentLayout = newLayout; 
    
    document.getElementById('board').setAttribute('data-layout', window.currentLayout);
    document.getElementById('layoutSelect').value = window.currentLayout;

    document.querySelectorAll('.post-it').forEach(el => { el.draggable = window.currentLayout !== 'canvas' && canWrite(); });
    updateAllReactionsIcon();
    window.syncPicks();

    if(layoutChanged) {
        // 앞 형식에서 쓰던 스크롤 영역 표시를 지우고 글을 새 형식 자리로 바로 옮깁니다
        document.getElementById('masonry-spacer')?.remove(); document.getElementById('canvas-spacer')?.remove();
        renderColumns(); window.renderPostsOrder();
    }
    window.debouncedLayout(); // 댓글·반응·글꼴·권한이 바뀌면 글 높이도 달라집니다
    refreshSlide();
  });

  onValue(columnsRef, snap => {
    localColumnsData = snap.val() || {}; renderColumns(); window.debouncedLayout(); refreshSlide();
  });

  onChildAdded(boardRef, snap => {
      const id = snap.key;
      const p = snap.val();
      allPostsData[id] = p;
      let el = localPosts[id];
      if (!el) {
          el = createPostEl(id, p);
          localPosts[id] = el;
          placePost(el, p.columnId);
      }
      updatePostEl(el, id, p);
      if (id === lastOwnPostId) markOwnPost(el);
      window.debouncedLayout();
      refreshSlide();
  });

  onChildChanged(boardRef, snap => {
      const id = snap.key;
      const p = snap.val();
      allPostsData[id] = p;
      const el = localPosts[id];
      if (el) {
          updatePostEl(el, id, p);
          if (window.currentLayout === 'column') placePost(el, p.columnId);
      }
      window.debouncedLayout();
      refreshSlide();
  });

  onChildRemoved(boardRef, snap => {
      const id = snap.key;
      delete allPostsData[id];
      if (localPosts[id]) {
          localPosts[id].remove();
          delete localPosts[id];
      }
      window.debouncedLayout();
      refreshSlide();
  });

  function getReactionIcon(type) { return type === 'thumb' ? '👍' : type === 'star' ? '⭐' : '❤️'; }

  function updateAllReactionsIcon() {
      Object.keys(localPosts).forEach(id => {
          const iconEl = localPosts[id].querySelector('.like-icon'); if(iconEl) iconEl.textContent = getReactionIcon(reactionType);
          const btn = localPosts[id].querySelector('.like-btn'); if(btn) btn.setAttribute('data-type', reactionType);
      });
  }

  function createPostEl (id, p) {
    const el = document.createElement('div'); el.className = 'post-it'; el.id = id;
    el.innerHTML = `
      <div class="post-top">
        <div class="post-author-row">
          <span class="post-author"></span>
        </div>
        <div class="post-btns" data-html2canvas-ignore>
          <button class="post-btn edit" title="수정" aria-label="수정">${window.icon('pencil')}</button>
          <button class="post-btn del" title="삭제" aria-label="삭제">${window.icon('x')}</button>
        </div>
      </div>
      <div class="post-body-content"></div>
      <div class="post-foot">
        <button class="like-btn" data-id="${window.escapeHtml(id)}" data-type="${window.escapeHtml(reactionType)}">
            <span class="like-icon">${getReactionIcon(reactionType)}</span>
            <span class="like-count">0</span>
        </button>
      </div>
      <div class="comments-wrap">
        <div class="comment-list"></div>
        <input class="comment-input" type="text" placeholder="댓글 달기…" maxlength="200">
      </div>`;

    el.querySelector('.del').onclick = async e => {
        e.stopPropagation();
        if (!canManagePost(allPostsData[id])) { window.showToast('본인 글만 삭제할 수 있어요.'); return; }
        const isConfirm = await window.customDialog('confirm', '포스트잇을 지울까요?', '되돌릴 수 없어요.', { ok: '지우기', danger: true });
        if(isConfirm) remove(ref(db, `boards/${currentBoardId}/posts/${id}`));
    };
    el.querySelector('.edit').onclick = e => {
        e.stopPropagation();
        if (!canManagePost(allPostsData[id])) { window.showToast('본인 글만 수정할 수 있어요.'); return; }
        window.editPost(id);
    };
    el.querySelector('.like-btn').onclick = e => { e.stopPropagation(); window.toggleLike(id); };
    
    el.querySelector('.comment-input').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
          e.preventDefault();
          if (e.isComposing || e.keyCode === 229) return; 
          const text = e.target.value.trim();
          if (text && canComment()) { e.target.value = ''; window.addComment(id, text, e.target); }
      }
    });
    
    if(typeof MobileDragDrop !== 'undefined') {
        el.addEventListener('touchstart', function(e) {}, {passive: true});
    }

    el.draggable = window.currentLayout !== 'canvas' && canWrite();
    el.addEventListener('dragstart', (e) => handleDragStart(e, id));
    el.addEventListener('dragend', handleDragEnd);
    el.addEventListener('dragover', (e) => e.preventDefault());
    el.addEventListener('drop', (e) => handleDropOnWall(e, id)); 
    
    el.addEventListener('pointerdown', e => {
        if(window.currentLayout !== 'canvas' || !canWrite()) return;
        if (e.pointerType === 'touch') holdToDrag(e, id, el); else startFreeDrag(e, id, el);
    });
    // 포스트잇을 옮기는 동안에만 화면 스크롤을 막습니다
    el.addEventListener('touchmove', e => { if (dragState.id && e.cancelable) e.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', e => { if (dragState.id) e.preventDefault(); });
    return el;
  }

  function updatePostEl (el, id, p) {
    el.style.backgroundColor = p.color || '#ffffff';
    renderAuthor(el, p);
    const btns = el.querySelector('.post-btns');
    if (btns) btns.style.display = canManagePost(p) ? '' : 'none';
    let html = '';
    const imgUrl  = p.fileData && p.fileData.isImage  ? window.safeImageUrl(p.fileData.url) : '';
    const fileUrl = p.fileData && !p.fileData.isImage ? window.safeFileUrl(p.fileData.url)  : '';
    if (imgUrl) html += `<img src="${imgUrl}" class="post-img" alt="첨부이미지">`;
    if (fileUrl) html += `<a href="${fileUrl}" download="${window.escapeHtml(p.fileData.name)}" class="post-file">${window.escapeHtml(p.fileData.name)}</a>`;

    const linkUrl = typeof p.linkUrl === 'string' && /^https?:\/\//i.test(p.linkUrl) ? p.linkUrl : '';
    const ytId = linkUrl ? window.getYoutubeId(linkUrl) : null;
    if (ytId) html += `<div class="yt-thumb-wrap"><img src="https://img.youtube.com/vi/${ytId}/hqdefault.jpg" class="yt-thumb"><div class="yt-play-icon">▶</div></div>`;
    else if (linkUrl) html += `<a href="${window.escapeHtml(linkUrl)}" target="_blank" rel="noopener" class="post-link">링크 열기</a>`;

    html += `<div class="post-text">${window.escapeHtml(p.content || '')}</div>`;
    const bodyEl = el.querySelector('.post-body-content');
    bodyEl.innerHTML = html;
    if (imgUrl) {
        const imgEl = bodyEl.querySelector('.post-img');
        imgEl.onload  = () => window.debouncedLayout();
        imgEl.onclick = () => window.openImageViewer(imgUrl);
    }
    if (ytId) bodyEl.querySelector('.yt-thumb-wrap').onclick = () => window.open(linkUrl, '_blank', 'noopener');

    let likeCount = 0;
    let hasLiked = false;
    const uid = currentUserUid || myDeviceId;
    
    if (p.likes) {
        if (typeof p.likes === 'object') {
            likeCount = Object.keys(p.likes).length;
            hasLiked = !!p.likes[uid];
        } else {
            likeCount = Number(p.likes);
            hasLiked = !!likedPosts[id]; 
        }
    }

    const likeBtn = el.querySelector('.like-btn');
    likeBtn.classList.toggle('liked', hasLiked);
    el.querySelector('.like-count').textContent = likeCount;

    renderComments(el, id, p);

    if (window.currentLayout === 'canvas' && (!dragState.id || dragState.id !== id)) {
      el.style.left = (p.x || 80) + 'px'; el.style.top  = (p.y || 80) + 'px';
    }
  }

  function renderColumns () {
    const board  = document.getElementById('board');
    if (window.currentLayout !== 'column') {
      // 섹션을 지우기 전에 글을 먼저 꺼내야 글이 함께 사라지지 않습니다
      Object.values(localPosts).forEach(el => moveTo(board, el));
      Object.values(localColEls).forEach(el => el.remove());
      localColEls = {}; document.getElementById('addColBtnWrap')?.remove(); return;
    }

    let addWrap = document.getElementById('addColBtnWrap');
    if (!addWrap) {
      addWrap = document.createElement('div'); addWrap.id = 'addColBtnWrap'; addWrap.className = 'add-column-btn-wrap';
      addWrap.innerHTML = `<button class="add-col-btn" onclick="window.addColumn()">${window.icon('plus')}섹션 추가</button>`;
      board.appendChild(addWrap);
    }

    Object.entries(localColumnsData).sort((a,b)=>a[1].order - b[1].order).forEach(([cid, data]) => {
      const canManageCol = isBoardOwner() || (canWrite() && data.createdBy === currentUserUid);
      if (localColEls[cid]) {
        const inp = localColEls[cid].querySelector('.column-title-input');
        if (document.activeElement !== inp) inp.value = data.title || '';
        inp.disabled = !canManageCol;
        const delBtn = localColEls[cid].querySelector('.column-del-btn');
        if (delBtn) delBtn.style.display = canManageCol ? '' : 'none';
        return;
      }
      const wrap = document.createElement('div');
      wrap.className = 'column-wrap'; wrap.id = `col-${cid}`;

      wrap.innerHTML = `
        <div class="column-head">
          <input class="column-title-input" value="${window.escapeHtml(data.title||'')}" placeholder="섹션 이름" ${canManageCol ? '' : 'disabled'}>
          <button class="column-del-btn" data-html2canvas-ignore title="섹션 삭제" aria-label="섹션 삭제" ${canManageCol ? '' : 'style="display:none;"'}>${window.icon('x')}</button>
        </div>
        <button class="column-add-post">${window.icon('plus')}포스트잇 추가</button>
        <div class="column-body" id="colbody-${window.escapeHtml(cid)}"></div>`;
      wrap.querySelector('.column-title-input').onchange = e => window.renameColumn(cid, e.target.value);
      wrap.querySelector('.column-del-btn').onclick = () => window.deleteColumn(cid);
      wrap.querySelector('.column-add-post').onclick = () => window.openWriteModal(cid);
      
      wrap.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
      wrap.addEventListener('drop', e => {
          e.preventDefault();
          const postId = e.dataTransfer.getData('text/plain');
          if(canWrite() && postId && allPostsData[postId] && allPostsData[postId].columnId !== cid) {
              update(ref(db, `boards/${currentBoardId}/posts/${postId}`), { columnId: cid });
          }
          document.querySelectorAll('.post-it').forEach(el => el.classList.remove('is-dragging-node'));
      });
      
      board.insertBefore(wrap, addWrap); localColEls[cid] = wrap;
    });

    Object.keys(localColEls).forEach(cid => {
      if (localColumnsData[cid]) return;
      localColEls[cid].querySelectorAll('.post-it').forEach(el => placePost(el, null));
      localColEls[cid].remove(); delete localColEls[cid];
    });
  }

  // 요소를 옮기면 브라우저가 안에 있던 입력 칸의 포커스를 풀어 버립니다(키보드 닫힘·한글 조합 끊김).
  // 순서가 이미 맞으면 건드리지 않고, 바꿔야 할 때도 입력 중인 글은 두고 나머지만 옮깁니다.
  function applyOrder(container, current, sorted) {
      if (current.every((el, i) => el === sorted[i])) return;
      const pinned = sorted.find(el => el.contains(document.activeElement));
      let beforePinned = !!pinned;
      sorted.forEach(el => {
          if (el === pinned) { beforePinned = false; return; }
          if (beforePinned) container.insertBefore(el, pinned); else container.appendChild(el);
      });
  }

  // 다른 섹션으로 옮겨야 할 때는 옮긴 뒤 포커스를 되돌립니다.
  function moveTo(target, el) {
      if (el.parentElement === target) return;
      const active = el.contains(document.activeElement) ? document.activeElement : null;
      target.appendChild(el);
      if (active) active.focus({ preventScroll: true });
  }

  function sortByCreatedAt(posts, order) {
      return [...posts].sort((a, b) => {
          const ta = allPostsData[a.id]?.createdAt || 0;
          const tb = allPostsData[b.id]?.createdAt || 0;
          return order === 'top' ? tb - ta : ta - tb;
      });
  }

  window.renderPostsOrder = function() {
    if(window.currentLayout === 'canvas') {
        Object.keys(localPosts).forEach(id => {
            const p = allPostsData[id];
            const el = localPosts[id];
            moveTo(document.getElementById('board'), el);
            el.style.position = 'absolute'; el.style.left = (p.x || 80) + 'px'; el.style.top = (p.y || 80) + 'px'; el.style.transform = '';
        });
        return;
    }

    const order = document.getElementById('postOrderSelect').value;
    const board = document.getElementById('board');
    
    if (window.currentLayout === 'wall') {
        const posts = Array.from(board.querySelectorAll('.post-it'));
        applyOrder(board, posts, sortByCreatedAt(posts, order));
        return; 
    }

    const parentContainers = Object.values(localColEls).map(c => c.querySelector('.column-body'));
    
    Object.keys(localPosts).forEach(id => {
        const p = allPostsData[id]; if(!p) return;
        const el = localPosts[id];
        if (!dragState.id || dragState.id !== id) placePost(el, p.columnId);
    });

    parentContainers.forEach(container => {
        if(!container) return;
        const posts = Array.from(container.querySelectorAll('.post-it'));
        applyOrder(container, posts, sortByCreatedAt(posts, order));
    });
  };

  // 섹션이 없거나 지워진 글은 첫 번째 섹션에 둡니다 (섹션이 하나도 없으면 보드에 바로)
  function sortedColumnIds () {
    return Object.entries(localColumnsData).sort((a, b) => (a[1].order || 0) - (b[1].order || 0)).map(([cid]) => cid);
  }
  function placedColumnId (colId) { return localColumnsData[colId] ? colId : sortedColumnIds()[0]; }

  function placePost (el, colId) {
    let target = document.getElementById('board');
    if (window.currentLayout === 'column') target = document.getElementById(`colbody-${placedColumnId(colId)}`) || target;
    moveTo(target, el);
  }

  function renderAuthor (el, p) {
    el.querySelector('.post-author').textContent   = isAnonMode ? '익명' : String(p.author || '?');
  }

  function renderComments (el, id, p) {
    const list = el.querySelector('.comment-list');
    let cHtml = '';
    if (p.comments) {
      Object.entries(p.comments).sort((a,b) => (a[1].timestamp || 0) - (b[1].timestamp || 0)).forEach(([cid, c]) => {
        const name = isAnonMode ? '익명' : window.escapeHtml(c.author || '?');
        const canDelComment = isBoardOwner() || (canComment() && !!c.authorUid && c.authorUid === currentUserUid);
        const delBtn = canDelComment ? `<button class="comment-del" data-html2canvas-ignore title="댓글 삭제" aria-label="댓글 삭제" data-cid="${window.escapeHtml(cid)}">✕</button>` : '';
        cHtml += `<div class="comment-item"><span class="c-author">${name}</span><span class="c-text">${window.escapeHtml(c.text)}</span>${delBtn}</div>`;
      });
    }
    list.innerHTML = cHtml;
    el.classList.toggle('has-comments', !!cHtml);
    list.querySelectorAll('.comment-del').forEach(btn => { btn.onclick = () => window.deleteComment(id, btn.dataset.cid); });
    list.scrollTop = list.scrollHeight;
  }

  function refreshAllAuthors () {
    Object.keys(localPosts).forEach(id => {
      const p = allPostsData[id]; if (!p) return;
      renderAuthor(localPosts[id], p); renderComments(localPosts[id], id, p);
    });
  }

  /* ── 슬라이드쇼: 글을 한 장씩 크게 보기. 이름·반응·댓글은 보드에 그려진 것을 그대로 가져와 익명 설정을 따릅니다 ── */
  const slide = { open: false, id: null, index: 0, shown: '' };
  const slideEl = document.getElementById('slideshow');
  const slideMain = document.getElementById('slideMain');

  // 화면에 보이는 순서: 컬럼은 섹션별로, 나머지는 게시물 순서대로
  function slideIds() {
      const order = window.currentLayout === 'canvas' ? 'bottom' : document.getElementById('postOrderSelect').value;
      const ids = sortByCreatedAt(Object.values(localPosts), order).map(el => el.id);
      if (window.currentLayout !== 'column') return ids;
      const sections = sortedColumnIds();
      const rank = id => Math.max(0, sections.indexOf(allPostsData[id].columnId)); // 섹션이 없는 글은 첫 섹션
      return ids.sort((a, b) => rank(a) - rank(b));
  }

  function renderSlideMain(p) {
      slideMain.replaceChildren();
      slideMain.scrollTop = 0;
      const add = (parent, tag, cls, props = {}) => {
          const el = Object.assign(document.createElement(tag), props);
          el.className = cls; parent.appendChild(el); return el;
      };
      const linkUrl = typeof p.linkUrl === 'string' && /^https?:\/\//i.test(p.linkUrl) ? p.linkUrl : '';
      const ytId = linkUrl ? window.getYoutubeId(linkUrl) : null;
      const file = p.fileData || {};
      const imgUrl = file.isImage ? window.safeImageUrl(file.url) : '';
      const fileUrl = !file.isImage ? window.safeFileUrl(file.url) : '';

      if (imgUrl || ytId) {
          const media = add(slideMain, 'div', 'slide-media');
          if (imgUrl) add(media, 'img', 'slide-img', { src: imgUrl, alt: '첨부 이미지' });
          if (ytId) {
              const play = add(media, 'button', 'slide-video', { type: 'button', title: '영상 재생' });
              add(play, 'img', '', { src: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`, alt: '' });
              add(play, 'span', 'yt-play-icon', { textContent: '▶' });
              play.onclick = () => {
                  const frame = add(media, 'iframe', 'slide-frame', { src: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`, allow: 'autoplay; encrypted-media; fullscreen', title: '영상' });
                  play.replaceWith(frame);
              };
          }
      }
      if (p.content || linkUrl || fileUrl) {
          const body = add(slideMain, 'div', 'slide-body');
          if (p.content) add(body, 'div', 'slide-text', { textContent: String(p.content) });
          if (linkUrl) add(body, 'a', 'slide-link', { href: linkUrl, target: '_blank', rel: 'noopener', textContent: ytId ? '유튜브에서 보기' : '링크 열기' });
          if (fileUrl) add(body, 'a', 'slide-link', { href: fileUrl, download: String(file.name || '첨부파일'), textContent: `${file.name || '첨부파일'}` });
      }
      slideMain.classList.toggle('has-both', slideMain.children.length === 2);
      fitSlideText();
  }

  // 화면에 들어가는 가장 큰 글자 크기를 고릅니다. 가장 작은 크기로도 넘치면 스크롤합니다.
  function fitSlideText() {
      const body = slideMain.querySelector('.slide-body');
      if (!slide.open || !body) return;
      for (const size of [72, 60, 50, 42, 36, 30, 26, 22]) {
          body.style.fontSize = `${size}px`;
          body.classList.toggle('is-long', size <= 30); // 긴 글은 왼쪽 정렬이 읽기 쉽습니다
          if (body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1) break;
      }
  }

  function refreshSlide() {
      if (!slide.open) return;
      const ids = slideIds();
      if (ids.length === 0) { window.closeSlideshow(); window.showToast('보여 줄 글이 없어요.'); return; }
      // 보던 글이 지워지면 그 자리의 다음 글을 보여 줍니다
      const at = ids.indexOf(slide.id);
      slide.index = at >= 0 ? at : Math.min(slide.index, ids.length - 1);
      slide.id = ids[slide.index];

      const p = allPostsData[slide.id], el = localPosts[slide.id];
      const section = window.currentLayout === 'column' ? localColumnsData[placedColumnId(p.columnId)] : null;
      document.getElementById('slideSection').textContent = section ? String(section.title || '') : '';
      document.getElementById('slideAuthor').textContent = el.querySelector('.post-author').textContent;
      document.getElementById('slideCount').textContent = `${slide.index + 1} / ${ids.length}`;
      document.getElementById('slidePrev').disabled = slide.index === 0;
      document.getElementById('slideNext').disabled = slide.index === ids.length - 1;
      document.getElementById('slideLikes').textContent = `${el.querySelector('.like-icon').textContent} ${el.querySelector('.like-count').textContent}`;

      const comments = document.getElementById('slideComments');
      const items = [...el.querySelectorAll('.comment-item')].map(item => {
          const copy = item.cloneNode(true);
          copy.querySelector('.comment-del')?.remove();
          return copy;
      });
      comments.replaceChildren(...items);
      comments.style.display = items.length ? '' : 'none';

      slideEl.style.backgroundColor = '#ffffff';
      slideEl.style.backgroundColor = p.color || '#ffffff';
      // 댓글·반응만 바뀌었을 때는 본문을 다시 그리지 않습니다 (영상 재생·스크롤 유지)
      const shown = JSON.stringify([slide.id, p.content, p.linkUrl, p.fileData]);
      if (shown !== slide.shown) { slide.shown = shown; renderSlideMain(p); } else fitSlideText();
  }

  window.openSlideshow = () => {
      window.closeModal('shareModal');
      if (Object.keys(localPosts).length === 0) { window.showToast('보여 줄 글이 없어요.'); return; }
      Object.assign(slide, { open: true, id: null, index: 0, shown: '' });
      slideEl.style.display = 'flex';
      refreshSlide();
      slideEl.focus();
      enterSlideFullscreen();
  };

  // 전체화면이 안 되는 기기에서도 화면을 덮는 창으로 그대로 쓸 수 있습니다
  async function enterSlideFullscreen() {
      // iPad·iPhone은 아래로 쓸어내리면 전체화면이 풀려, 긴 글을 넘겨 보다 닫힐 수 있어 쓰지 않습니다
      const isApple = /iPad|iPhone/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
      if (isApple || !document.documentElement.requestFullscreen) return;
      try {
          // 문서 전체를 전체화면으로 해야 안내 창과 알림도 함께 보입니다
          await document.documentElement.requestFullscreen();
          slide.full = true;
          if (!slide.open) leaveSlideFullscreen(); // 전환되는 사이에 닫은 경우
      } catch { /* 전체화면 없이 계속 */ }
  }

  function leaveSlideFullscreen() {
      if (!slide.full) return;
      slide.full = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  window.closeSlideshow = () => {
      if (!slide.open) return;
      slide.open = false; slide.shown = '';
      slideEl.style.display = 'none';
      slideMain.replaceChildren(); // 재생 중인 영상 정지
      leaveSlideFullscreen();
  };

  window.moveSlide = step => {
      const ids = slideIds();
      const next = slide.index + step;
      if (!slide.open || next < 0 || next >= ids.length) return;
      slide.index = next; slide.id = ids[next];
      refreshSlide();
  };

  document.addEventListener('keydown', e => {
      if (!slide.open || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.getElementById('customDialog').style.display === 'flex') return;
      if (e.key === ' ' && e.target.closest?.('button, a')) return; // 버튼 누르기와 겹치지 않게
      const step = { ArrowRight: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (step) { e.preventDefault(); window.moveSlide(step); }
      else if (e.key === 'Escape') window.closeSlideshow();
  });
  // 전체화면에서 Esc를 누르면 브라우저가 먼저 전체화면만 풀므로 함께 닫습니다
  document.addEventListener('fullscreenchange', () => {
      // 영상만 전체화면으로 봤다가 나온 경우에는 닫지 않습니다
      if (!document.fullscreenElement && slide.full) window.closeSlideshow();
  });
  window.addEventListener('resize', fitSlideText);

  // 터치: 옆으로 밀어 넘기기
  let swipe = null;
  slideEl.addEventListener('pointerdown', e => { swipe = e.pointerType === 'touch' && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
  slideEl.addEventListener('pointerup', e => {
      if (!swipe || !e.isPrimary) return;
      const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) window.moveSlide(dx < 0 ? 1 : -1);
  });
  slideEl.addEventListener('pointercancel', () => { swipe = null; });

  /* ── 의견 모아 보기: 새 창(opinions.html)이 이 창에서 글을 받아 갑니다. AI 호출은 새 창에서 합니다 ── */
  window.opinionHost = {
      boardId: currentBoardId,
      uid: currentUserUid,
      // 바뀌었는지 비교하기 쉽게 글자열로 줍니다. 이름은 본문에서 가리는 데만 쓰고 화면이나 AI에 넘기지 않습니다.
      read: () => JSON.stringify({
          title: document.getElementById('boardTitleText').textContent,
          description: document.getElementById('sbDescInput').value,
          names: [...new Set(Object.values(allPostsData).map(p => String(p.author || '')))].sort(),
          posts: slideIds().map(id => {
              const p = allPostsData[id];
              const section = window.currentLayout === 'column' ? localColumnsData[placedColumnId(p.columnId)] : null;
              return {
                  id, text: String(p.content || '').trim(), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#ffffff',
                  section: section ? String(section.title || '') : '',
                  image: !!(p.fileData?.isImage && window.safeImageUrl(p.fileData.url)), file: !!p.fileData, link: !!p.linkUrl
              };
          })
      }),
      image: id => window.safeImageUrl(allPostsData[id]?.fileData?.url)
  };

  window.openOpinions = () => {
      if (!isBoardOwner()) return;
      window.closeModal('shareModal');
      if (Object.keys(localPosts).length === 0) { window.showToast('아직 모아 볼 글이 없어요.'); return; }
      const w = Math.min(1400, screen.availWidth), h = Math.min(900, screen.availHeight);
      const win = window.open(`opinions.html#board=${encodeURIComponent(currentBoardId)}`, `opinions_${currentBoardId}`, `width=${w},height=${h}`);
      if (win) win.focus();
      else window.customDialog('alert', '새 창이 막혔어요', '주소창 옆의 팝업 차단 표시를 눌러 이 사이트의 팝업을 허용해 주세요.');
  };

  (function initAiSettings() {
      if (!isBoardOwner()) { document.getElementById('aiSettings').remove(); return; }
      const $ = id => document.getElementById(id);
      const HINTS = { best: '글 30개에 한 번 100원 안팎이에요. (어림값)', light: '글 30개에 한 번 몇 원이에요. 묶음이 조금 거칠 수 있어요. (어림값)' };
      const showError = text => { $('aiError').textContent = text; $('aiError').hidden = !text; };
      const paint = () => {
          const { key, model } = readAi(currentUserUid);
          $('aiKeyForm').hidden = !!key;
          $('aiConnected').hidden = $('aiModelWrap').hidden = !key;
          $('aiKeyTail').textContent = key ? `····${key.slice(-4)}` : '';
          document.querySelectorAll('#aiModel input').forEach(input => { input.checked = input.value === model; });
          $('aiModelHint').textContent = HINTS[model] || '';
      };
      $('aiKeyForm').onsubmit = async e => {
          e.preventDefault();
          const key = $('aiKeyInput').value.trim();
          if (!key) { showError('API 키를 붙여넣어 주세요.'); return; }
          showError('');
          $('aiConnectBtn').disabled = true; $('aiConnectBtn').textContent = '확인 중…';
          try {
              await checkKey(key);
              saveAi(currentUserUid, { key });
              $('aiKeyInput').value = '';
              window.showToast('AI를 연결했어요.');
          } catch (err) { showError(err.message); }
          $('aiConnectBtn').disabled = false; $('aiConnectBtn').textContent = '연결';
          paint();
      };
      $('aiDisconnectBtn').onclick = () => { saveAi(currentUserUid, { key: '' }); paint(); window.showToast('이 브라우저에서 키를 지웠어요.'); };
      $('aiModel').onchange = e => { saveAi(currentUserUid, { model: e.target.value }); paint(); };
      paint();
  })();

  window.updateSettings = () => {
      // 목록에 없는 예전 값이면 select가 비므로, 빈 값으로 덮어쓰지 않게 뺍니다
      const picked = Object.entries({
          access: 'accessSelect', layout: 'layoutSelect', postOrder: 'postOrderSelect',
          reactionType: 'reactionSelect', bgColor: 'bgSelect', font: 'fontSelect'
      }).map(([key, id]) => [key, document.getElementById(id).value]).filter(([, value]) => value);
      update(settingsRef, {
          ...Object.fromEntries(picked),
          title: document.getElementById('sbTitleInput').value,
          description: document.getElementById('sbDescInput').value,
          isAnonymous: document.getElementById('anonToggle').checked,
          commentsEnabled: document.getElementById('commentToggle').checked
      });
  }

  /* ── CRUD ── */
  window.openWriteModal = async (colId = null) => {
    if (!canWrite()) { window.showToast('지금은 글을 쓸 수 없어요.'); return; }
    if (!myName) {
        myName = await window.customDialog('prompt', '이름을 알려 주세요', '글과 댓글에 이 이름이 함께 보여요.');
        if(myName && myName.trim()) {
            myName = myName.trim().slice(0, 12);
            try { localStorage.setItem('learner_name', myName); } catch(e) {}
        } else {
            myName = ''; return; // 취소시 중단
        }
    }
    window.cancelPendingAttachment();
    currentColId  = colId; currentEditId = null; window.writeMode = 'new';
    document.getElementById('fileInput').value = '';
    // 임시저장(드래프트) 복원: 실수로 창을 닫아도 쓰던 글이 유지됩니다
    document.getElementById('postInput').value    = window.writeDraft.content || '';
    document.getElementById('linkUrlInput').value = window.writeDraft.linkUrl || '';
    window.currentFileData = window.writeDraft.fileData || null;
    window.applyFilePreview();
    document.getElementById('writeModalTitle').textContent = '어떤 아이디어를 나눌까요?';
    document.querySelectorAll('.color-opt').forEach(d => d.classList.toggle('active', d.dataset.color === (window.writeDraft.color || '#ffffff')));
    document.getElementById('submitPostBtn').textContent = '게시하기';
    window.paintNote();
    window.updateCharCount(); window.refreshSubmitState();
    window.openModal('writeModal');
    setTimeout(() => document.getElementById('postInput').focus(), 80);
  };

  window.editPost = id => {
    currentEditId = id; const p = allPostsData[id]; if (!p) return;
    window.cancelPendingAttachment();
    window.writeMode = 'edit';
    document.getElementById('fileInput').value = '';
    document.getElementById('postInput').value    = p.content || '';
    window.currentFileData = p.fileData || null;
    window.applyFilePreview();
    document.getElementById('linkUrlInput').value = p.linkUrl  || '';
    document.getElementById('writeModalTitle').textContent = '글 고치기';
    document.querySelectorAll('.color-opt').forEach(d => { d.classList.toggle('active', d.dataset.color === p.color); });
    document.getElementById('submitPostBtn').textContent = '저장하기';
    window.paintNote();
    window.updateCharCount(); window.refreshSubmitState();
    window.openModal('writeModal');
  };

  window.submitPost = async () => {
    if (isSubmitting) return; // 중복 제출 방지
    if (!canWrite()) { window.showToast('선생님이 글쓰기를 잠갔어요. 쓰던 글은 이 창에 남아 있어요.'); return; }
    if (window.attachBusy) { window.showToast('첨부를 준비하고 있어요. 잠시만 기다려 주세요.'); return; }
    if (!myName) {
        myName = await window.customDialog('prompt', '이름을 알려 주세요', '글과 댓글에 이 이름이 함께 보여요.');
        if(myName && myName.trim()) {
            myName = myName.trim().slice(0, 12);
            try { localStorage.setItem('learner_name', myName); } catch(e) {}
        } else {
            myName = ''; return;
        }
    }
    const content  = document.getElementById('postInput').value.trim();
    let   linkUrl  = document.getElementById('linkUrlInput').value.trim();
    const fileData = window.currentFileData;
    if (!content && !fileData && !linkUrl) { window.showToast('내용, 첨부파일 또는 링크를 입력해 주세요.'); return; }
    if (content.length > window.MAX_POST_CHARS) { window.showToast(`내용은 ${window.MAX_POST_CHARS}자까지 입력할 수 있어요.`); return; }
    if (linkUrl && !/^https?:\/\//i.test(linkUrl)) {
        if (/^[\w가-힣-]+(\.[\w가-힣-]+)+/.test(linkUrl)) linkUrl = 'https://' + linkUrl; // 도메인만 입력한 경우 자동 보정
        else { window.showToast('링크 형식을 확인해 주세요.'); return; }
    }

    const color = document.querySelector('.color-opt.active')?.dataset.color || '#ffffff';
    const submitBtn = document.getElementById('submitPostBtn');
    const origBtnText = submitBtn ? submitBtn.textContent : '';

    isSubmitting = true;
    if (submitBtn) { submitBtn.dataset.busy = '1'; submitBtn.disabled = true; submitBtn.textContent = currentEditId ? '저장 중…' : '게시 중…'; }

    try {
      if (currentEditId) {
        await update(ref(db, `boards/${currentBoardId}/posts/${currentEditId}`), { content, fileData: fileData, linkUrl, color });
      } else {
        const rand = (v, r) => v + (Math.random() * r * 2 - r);
        // 캔버스: 글이 쌓일수록 계단식으로 조금씩 어긋나게 배치해 겹침을 줄입니다
        const cascade = (Object.keys(allPostsData).length % 8) * 28;
        const boardEl = document.getElementById('board');
        const newRef = await push(boardRef, {
          content, fileData: fileData, linkUrl, color,
          author:    myName,
          authorUid: currentUserUid,
          // 지금 보고 있는 위치에 놓고, 좁은 화면에서 왼쪽 밖(음수 좌표)으로 나가지 않게 합니다
          x:         boardEl.scrollLeft + Math.max(16, rand(window.innerWidth  / 2 - 137 + cascade - 112, 12)),
          y:         boardEl.scrollTop  + Math.max(16, rand(window.innerHeight / 2 - 80 + cascade - 112,  12)),
          columnId:  currentColId || null,
          createdAt: Date.now()
        });
        lastOwnPostId = newRef.key;
        window.writeDraft = { content: '', linkUrl: '', color: '#ffffff', fileData: null }; // 게시 성공 시 임시저장 비우기
      }
      touchBoard();
      window.closeModal('writeModal');
      if (lastOwnPostId && localPosts[lastOwnPostId]) markOwnPost(localPosts[lastOwnPostId]);
    } catch (e) {
      console.error(e);
      window.showToast('게시에 실패했어요. 연결을 확인하고 다시 시도해 주세요.'); // 모달을 닫지 않아 작성 내용이 유지됩니다
    } finally {
      isSubmitting = false;
      if (submitBtn) { submitBtn.dataset.busy = ''; submitBtn.textContent = origBtnText; window.refreshSubmitState(); }
    }
  };

  function markOwnPost(el) {
      if (!el) return;
      el.classList.remove('just-posted');
      void el.offsetWidth; // 애니메이션 재시작용
      el.classList.add('just-posted');
      if (window.currentLayout !== 'canvas') {
          setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      }
      setTimeout(() => el.classList.remove('just-posted'), 2600);
  }

  window.deletePost = async id => {
      if (!canManagePost(allPostsData[id])) { window.showToast('본인 글만 삭제할 수 있어요.'); return; }
      const isConfirm = await window.customDialog('confirm', '포스트잇을 지울까요?', '되돌릴 수 없어요.', { ok: '지우기', danger: true });
      if(isConfirm) remove(ref(db, `boards/${currentBoardId}/posts/${id}`));
  };
  
  window.toggleLike = async id => {
    const p = allPostsData[id];
    if (!p) return;
    if (!canComment()) { window.showToast('지금은 읽기 전용이에요.'); return; }
    const uid = currentUserUid || myDeviceId;

    if (typeof p.likes === 'number') {
        // 구형 숫자 카운터 형식: 이 기기의 기록(localStorage)으로 토글합니다
        try {
            if (likedPosts[id]) {
                await update(ref(db, `boards/${currentBoardId}/posts/${id}`), { likes: Math.max(0, p.likes - 1) });
                delete likedPosts[id];
                window.showToast('반응을 취소했어요.');
            } else {
                await update(ref(db, `boards/${currentBoardId}/posts/${id}`), { likes: p.likes + 1 });
                likedPosts[id] = true;
                animateLikeBtn(id);
            }
            try { localStorage.setItem('liked_posts', JSON.stringify(likedPosts)); } catch(e){}
        } catch (e) { console.error(e); window.showToast('반응 처리에 실패했어요.'); }
    } else {
        const likeRef = ref(db, `boards/${currentBoardId}/posts/${id}/likes/${uid}`);
        try {
            const snap = await get(likeRef);
            if (snap.exists()) {
                await remove(likeRef); // 다시 누르면 반응 취소
                window.showToast('반응을 취소했어요.');
            } else {
                await set(likeRef, true);
                animateLikeBtn(id);
            }
        } catch (e) { console.error(e); window.showToast('반응 처리에 실패했어요.'); }
    }
  };
  
  function animateLikeBtn(id) {
    const el = localPosts[id];
    if(el) {
        const btn = el.querySelector('.like-btn');
        btn.classList.add('liked');
        const icon = btn.querySelector('.like-icon');
        icon.style.transform = 'scale(1.6)'; 
        setTimeout(() => icon.style.transform = '', 200);
    }
  }
  
  window.addComment = (id, text, inputEl) => { push(ref(db, `boards/${currentBoardId}/posts/${id}/comments`), { author: myName, authorUid: currentUserUid, text, timestamp: Date.now() }); };

  window.deleteComment = (postId, commentId) => { remove(ref(db, `boards/${currentBoardId}/posts/${postId}/comments/${commentId}`)); };

  window.addColumn = async () => {
      if (!canWrite()) { window.showToast('지금은 글을 쓸 수 없어요.'); return; }
      const t = await window.customDialog('prompt', '섹션 추가', '섹션 이름을 적어 주세요.', { ok: '추가하기' });
      if (t && t.trim()) push(columnsRef, { title: t.trim(), order: Date.now(), createdBy: currentUserUid });
  };
  window.renameColumn = (cid, v) => update(ref(db, `boards/${currentBoardId}/columns/${cid}`), { title: v });
  window.deleteColumn = async cid => { 
      const isConfirm = await window.customDialog('confirm', '섹션을 지울까요?', '안에 있는 글은 첫 번째 섹션으로 옮겨져요.', { ok: '지우기', danger: true });
      if (isConfirm) remove(ref(db, `boards/${currentBoardId}/columns/${cid}`)); 
  };
  window.clearBoard = async () => { 
      const isConfirm = await window.customDialog('confirm', '글을 모두 지울까요?', '이 보드의 글과 댓글이 전부 지워져요. 되돌릴 수 없어요.', { ok: '모두 지우기', danger: true });
      if (isConfirm) { remove(boardRef); window.closeSidebar(); window.showToast('글을 모두 지웠어요.'); }
  };
  
  window.exitToLobby = async () => {
    const btn = document.querySelector('.nav-back'); btn.disabled = true; btn.querySelector('span').textContent = '나가는 중';
    try {
      if (window.location.protocol !== 'file:') {
          const boardEl = document.getElementById('board');
          const canvasPromise = html2canvas(boardEl, {
              scale: 0.3, useCORS: true, backgroundColor: document.body.style.backgroundColor || '#f9fafb',
              y: 100, height: Math.max(200, boardEl.clientHeight - 100), // 제목이 놓이는 빈 윗부분은 뺍니다
              onclone: doc => {
                  // 복사본에서 등장 효과가 다시 재생되어 글이 흐리게 찍히는 것을 막습니다
                  const style = doc.createElement('style');
                  style.textContent = '#board .post-it { animation: none !important; } #board .column-add-post, #board .add-column-btn-wrap, #board .comment-input, #board .post-it:not(.has-comments) .comments-wrap { display: none !important; }';
                  doc.head.appendChild(style);
              }
          });
          const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500));
          const canvas = await Promise.race([canvasPromise, timeoutPromise]);
          await update(metaRef, { thumb: canvas.toDataURL('image/jpeg', 0.5), updatedAt: Date.now() });
      } else {
          await update(metaRef, { updatedAt: Date.now() }); 
      }
    } catch(e) { console.warn("썸네일 캡처 우회:", e); }
    window.location.href = window.location.href.split('?')[0].split('#')[0];
  };

  const dragState = { id: null, offsetX: 0, offsetY: 0, el: null, pointerId: null };
  const ptrPos = { x: 0, y: 0 }; 

  function updateDragElementPosition() {
      if (!dragState.el) return;
      const boardEl = document.getElementById('board');
      
      const x = ptrPos.x - dragState.offsetX - boardEl.getBoundingClientRect().left + boardEl.scrollLeft;
      const y = ptrPos.y - dragState.offsetY - boardEl.getBoundingClientRect().top + boardEl.scrollTop;
      
      dragState.el.style.left = x + 'px';
      dragState.el.style.top  = y + 'px';
      window.debouncedLayout(); 
  }

  function autoScrollLoop() {
      if (!dragState.id) return;
      
      const EDGE = 100; 
      const SPEED = 15; 
      let isScrolling = false;

      const boardEl = document.getElementById('board');
      const boardRect = boardEl.getBoundingClientRect();

      if (ptrPos.x > boardRect.right - EDGE) { boardEl.scrollLeft += SPEED; isScrolling = true; }
      else if (ptrPos.x < boardRect.left + EDGE) { boardEl.scrollLeft -= SPEED; isScrolling = true; }

      if (ptrPos.y > boardRect.bottom - EDGE) { boardEl.scrollTop += SPEED; isScrolling = true; }
      else if (ptrPos.y < boardRect.top + EDGE) { boardEl.scrollTop -= SPEED; isScrolling = true; }

      if (isScrolling) {
          updateDragElementPosition();
      }
      
      requestAnimationFrame(autoScrollLoop);
  }

  // 터치: 손가락으로 밀면 화면 스크롤, 잠깐 누르고 있으면 포스트잇 이동 (담벼락·컬럼과 같은 200ms)
  function holdToDrag (e, id, el) {
    if (!e.isPrimary) return;
    const cancel = () => {
        clearTimeout(timer);
        document.removeEventListener('pointermove', onHoldMove);
        document.removeEventListener('pointerup', cancel);
        document.removeEventListener('pointercancel', cancel);
    };
    const onHoldMove = m => { if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 8) cancel(); };
    const timer = setTimeout(() => { cancel(); startFreeDrag(e, id, el); }, 200);
    document.addEventListener('pointermove', onHoldMove);
    document.addEventListener('pointerup', cancel);
    document.addEventListener('pointercancel', cancel);
  }

  function startFreeDrag (e, id, el) {
    if (window.currentLayout !== 'canvas' || !canWrite()) return; 
    if (e.target.closest('.del, .edit, .like-btn, .comment-input, .post-link, .post-img, .post-file, .yt-thumb-wrap, a, button')) return;

    dragState.id = id; 
    dragState.el = el;
    dragState.pointerId = e.pointerId; 

    const rect = el.getBoundingClientRect();
    dragState.offsetX = e.clientX - rect.left;
    dragState.offsetY = e.clientY - rect.top;

    ptrPos.x = e.clientX;
    ptrPos.y = e.clientY;

    el.style.zIndex = '9999';
    el.classList.add('dragging');
    document.body.classList.add('is-dragging');

    try { el.setPointerCapture(dragState.pointerId); } catch(e){}

    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp, { once: true });
    document.addEventListener('pointercancel', onUp, { once: true });

    requestAnimationFrame(autoScrollLoop);
  }
  
  function onMove (e) {
    if (!dragState.id) return; e.preventDefault();
    ptrPos.x = e.clientX;
    ptrPos.y = e.clientY;
    updateDragElementPosition();
  }
  
  function onUp (e) {
    if (!dragState.id) return;
    const el = dragState.el;
    
    const finalX = parseFloat(el.style.left) || 80;
    const finalY = parseFloat(el.style.top) || 80;
    if (canWrite()) update(ref(db, `boards/${currentBoardId}/posts/${dragState.id}`), { x: finalX, y: finalY });
    else {
        const p = allPostsData[dragState.id] || {};
        el.style.left = (p.x || 80) + 'px'; el.style.top = (p.y || 80) + 'px';
    }

    try { el.releasePointerCapture(e.pointerId); } catch(e){}
    
    el.classList.remove('dragging');
    el.style.zIndex = '';
    document.body.classList.remove('is-dragging');
    
    dragState.id = null; dragState.el = null;
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointercancel', onUp);
  }

  function handleDragStart(e, id) {
      if(window.currentLayout === 'canvas') { e.preventDefault(); return; }
      if (e.target.closest('.del, .edit, .like-btn, .comment-input, .post-link, .post-img, .post-file, .yt-thumb-wrap, a, button')) { e.preventDefault(); return; }
      
      e.dataTransfer.setData('text/plain', id);
      e.dataTransfer.effectAllowed = 'move';
      setTimeout(() => { if(localPosts[id]) localPosts[id].classList.add('is-dragging-node'); }, 0); 
  }
  
  function handleDragEnd(e) {
      document.querySelectorAll('.post-it').forEach(el => el.classList.remove('is-dragging-node'));
  }
  
  function handleDropOnWall(e, targetId) {
      e.preventDefault(); e.stopPropagation();
      
      const draggedId = e.dataTransfer.getData('text/plain');
      if(!draggedId || draggedId === targetId || !canWrite()) return;

      const targetPost = allPostsData[targetId];
      if(!targetPost) return;

      const targetEl = e.currentTarget;
      const rect = targetEl.getBoundingClientRect();
      const isBottomHalf = (e.clientY - rect.top) > (rect.height / 2);

      const order = document.getElementById('postOrderSelect').value;
      let newTime = targetPost.createdAt;
      const offset = 0.001; 

      if (order === 'top') {
          newTime += isBottomHalf ? -offset : offset;
      } else {
          newTime += isBottomHalf ? offset : -offset;
      }

      let updates = { createdAt: newTime };

      if(window.currentLayout === 'column') {
         const colWrap = targetEl.closest('.column-wrap');
         if (colWrap) {
             updates.columnId = colWrap.id.replace('col-', '');
         }
      }

      update(ref(db, `boards/${currentBoardId}/posts/${draggedId}`), updates);
      document.querySelectorAll('.post-it').forEach(el => el.classList.remove('is-dragging-node'));
  }
}