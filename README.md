
# 📋 나만의 아이디어 보드 (Ultimate)

학교 현장과 팀 협업을 위해 제작된 **실시간 온라인 포스트잇 게시판(SaaS형 웹 애플리케이션)**입니다. 
복잡한 가입 절차 없이 선생님은 구글 계정으로, 학생들은 6자리 코드로 즉시 입장하여 서로의 아이디어를 실시간으로 나눌 수 있습니다. PC, 태블릿, 전자칠판 등 모든 스마트 기기에서 완벽하게 작동합니다.

## ✨ 주요 기능 (Key Features)

* **🔐 하이브리드 인증 시스템 (Hybrid Auth)**
  * **선생님 (호스트):** 구글 로그인(OAuth)을 통해 나만의 프라이빗 보드 목록을 생성하고 관리합니다.
  * **학생 / 게스트:** 회원가입 없이 6자리 '참여 코드'만 입력하여 다이렉트로 보드에 입장합니다.
* **👑 마스터 대시보드 (Master Admin Panel)**
  * 지정된 마스터 관리자는 서버에 생성된 모든 보드를 조회하고 강제 삭제할 수 있는 중앙 통제 권한을 가집니다.
* **🎨 3가지 레이아웃 지원**
  * `캔버스 (Canvas)`: 자유롭게 포스트잇을 드래그 앤 드롭하며 무한히 화면을 확장할 수 있습니다.
  * `담벼락 (Wall)`: 핀터레스트(Masonry) 스타일로 포스트잇이 빈틈없이 자동 정렬됩니다.
  * `컬럼 (Column)`: 패들렛 스타일처럼 주제(섹션)별로 단을 나누어 의견을 분류합니다.
* **🖼 보고 고르는 보드 설정**
  * 글 놓는 방식은 그림으로, 배경은 색 견본으로, 글꼴은 실제 글꼴로 보면서 고릅니다. 바꾸면 바로 저장되고 뒤쪽 보드에 나타납니다.
* **🔒 학생 참여 권한 (게시 잠금)**
  * 설정에서 `글쓰기` / `댓글·반응만` / `읽기만`을 바로 바꿀 수 있습니다. 방장은 잠근 뒤에도 쓸 수 있고, DB 규칙으로도 차단됩니다.
* **📑 보드 복제**
  * 보드 목록에서 섹션과 설정, 선생님이 쓴 글을 복사해 새 보드를 만듭니다. 학생 글·댓글·반응은 복사하지 않습니다.
* **▶ 슬라이드쇼**
  * 글을 한 장씩 크게 보여 줍니다. 방향키·버튼·옆으로 밀기로 넘기고, 보는 동안 올라온 글과 댓글도 바로 반영됩니다.
* **🫧 의견 모아 보기 (AI)**
  * 비슷한 글끼리 묶고 짧게 요약해 새 창에 지도로 보여 줍니다. 줄이면 묶음 이름과 요약, 키우면 학생이 쓴 원문이 보입니다. 묶음 이름을 고치거나 글을 다른 묶음으로 옮길 수 있습니다.
  * 방장만 쓸 수 있습니다. 설정의 `AI 연결`에 Claude API 키를 넣으면 자동으로 묶고, 키가 없으면 질문을 복사해 쓰던 AI 채팅에 붙여넣는 방법을 씁니다.
  * API 키는 데이터베이스가 아니라 방장의 브라우저에만 저장되며 로그아웃하면 지워집니다. AI에는 보드 제목·설명·섹션 이름과 글만 보내고 쓴 사람 이름과 댓글은 보내지 않습니다.
* **👆 완벽한 터치 호환 & 스마트 스크롤 엔진**
  * 태블릿 및 전자칠판의 터치 환경을 완벽 지원합니다.
  * 캔버스 모드에서 화면 가장자리로 포스트잇을 끌고 가면 자동으로 화면이 확장되는 **Edge-Panning 알고리즘**이 탑재되어 있습니다.
* **📄 스마트 PDF & 이미지 내보내기**
  * `이미지 캡처`: 전체 보드의 조감도를 고화질 JPEG(용량 최적화)로 내보냅니다.
  * `스마트 PDF`: A4 세로 크기에 맞춰 포스트잇을 핀터레스트 형식으로 정렬하고, 공간이 부족하면 **자동으로 다음 페이지로 넘겨주는(Pagination) 지능형 보고서 엔진**을 탑재했습니다.
* **💾 데이터 및 용량 관리**
  * 15일 보관 후 영구 삭제되는 **휴지통 기능**과 사진/파일만 일괄 삭제하는 **용량 정리 기능**으로 무료 서버 환경(1GB)에서도 평생 쾌적하게 사용할 수 있습니다.

<br>

## 🛠 기술 스택 (Tech Stack)

* **Frontend:** HTML5, CSS3 (Vanilla), JavaScript (ES6+ Module)
* **Backend (BaaS):** Firebase Realtime Database (실시간 동기화), Firebase Authentication (구글 로그인)
* **Libraries:** * `html2canvas`, `jspdf` (이미지 및 PDF 변환)
  * `mobile-drag-drop` (터치 기기 드래그 앤 드롭 폴리필)

<br>

## 🚀 설치 및 시작하기 (Getting Started)

이 프로젝트는 별도의 Node.js 서버나 빌드 과정 없이, 순수 정적 파일(Static Files)로 구성되어 있어 GitHub Pages 등을 통해 즉시 무료로 배포할 수 있습니다.

### 1. Firebase 설정
1. [Firebase Console](https://console.firebase.google.com/)에서 새 프로젝트를 생성합니다.
2. **Realtime Database**를 생성하고, 보안 규칙(Rules)에 이 저장소의 [`database.rules.json`](database.rules.json) 내용을 그대로 붙여넣어 게시합니다.
   > ⚠️ `.read: true, .write: true` 같은 전면 개방 규칙은 절대 사용하지 마세요. 참여 코드 목록이 통째로 열람되고 누구나 모든 보드를 지울 수 있게 됩니다. 규칙 파일에는 ① 참여 코드는 정확한 코드 하나만 조회 가능(목록 열거 차단), ② 게시물은 작성자 본인과 방장만 수정·삭제, ③ 보드 설정은 방장만 변경 같은 권한이 들어 있습니다.
   > 규칙 파일 안의 마스터 이메일은 본인의 구글 이메일로 바꾸세요.
3. 첨부파일은 별도 Storage 없이 **Realtime Database에 base64로 함께 저장**됩니다. (Firebase Storage는 Blaze 유료 요금제에서만 개설할 수 있기 때문입니다) 나중에 Blaze로 전환해 Storage를 쓰려면 [`storage.rules`](storage.rules)를 게시하세요.
4. **Authentication (인증)** 설정에서 `Google`과 `익명(Anonymous)` 제공업체를 모두 사용 설정(Enable)합니다. (학생 입장에 익명 인증이 필요합니다)
5. **Authentication -> Settings -> 승인된 도메인**에 배포할 사이트 주소(예: `your-username.github.io`)를 추가합니다.
6. Firebase CLI가 있다면 `firebase deploy --only database` 명령으로 규칙 파일을 그대로 배포할 수도 있습니다. (`firebase.json` 포함)

### 2. 소스 코드 연결
`app.js` 파일을 열고, 상단의 `firebaseConfig` 객체와 마스터 관리자 이메일을 본인의 프로젝트 정보로 변경합니다.

```javascript
// app.js 내부
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// 마스터 권한을 가질 선생님의 구글 이메일 입력
const MASTER_ADMIN_EMAIL = "teacher@gmail.com"; 
```

### 3. 배포
`index.html`, `style.css`, `app.js`, `ai.js`, `opinions.html`, `opinions.css`, `opinions.js`, `favicon.svg` 파일을 동일한 폴더에 넣고 웹 서버(GitHub Pages, Vercel 등)에 업로드하면 즉시 사용할 수 있습니다. 파일을 고쳐 다시 올릴 때는 `index.html`, `opinions.html`, `app.js`, `opinions.js`에 있는 `?v=` 값을 모두 같은 새 값으로 바꿔 주세요.

<br>

## 📁 폴더 구조 (File Structure)

```text
📦 Idea-Board-Ultimate
 ┣ 📜 index.html          # 앱의 전체 뼈대 및 모달/뷰 UI 구조
 ┣ 📜 style.css           # 반응형 디자인, 테마, 애니메이션 스타일
 ┣ 📜 app.js              # Firebase 연동, 드래그/스크롤 알고리즘, PDF 엔진 등 핵심 비즈니스 로직
 ┣ 📜 ai.js               # AI 연결(키 보관·요청)과 답 정리
 ┣ 📜 opinions.html/.css/.js # 의견 모아 보기 새 창 (묶음 지도, 확대·축소, 고치기)
 ┣ 📜 database.rules.json # Realtime Database 보안 규칙 (콘솔에 게시하거나 CLI로 배포)
 ┣ 📜 storage.rules       # Firebase Storage 보안 규칙 (Blaze 전환 시 사용, 현재는 미사용)
 ┗ 📜 firebase.json       # 규칙 파일 배포 설정
```

<br>

## 📝 라이선스 (License)
This project is for educational and personal use. Feel free to use, modify, and distribute.
```
