# 웹 플랫폼 새 기능 — 2026-10 ~ 12

- **버전** v1 · **조사일** 2026-12-10 · 이 노트는 이번 주에 새로 만들었다(지난 노트는 W40 motion · type · icons · voice 4종뿐)
- **범위** W40(2026-10-02) 이후 안정판에 들어온 것: Chrome 155~159, Firefox 158~162, Safari 27.1 · 27.2, 그리고 Safari 27.3 beta(12-07)
- **방법** 릴리스 노트(chromestatus · MDN · WebKit 블로그 · Safari 27.3 노트 JSON) 원문과 webstatus.dev · web-features 월별 노트로 Baseline 상태를 맞춰 봤다. 출처 ID(S1~S21)는 [sources.md](../sources.md) 「웹 플랫폼」 표
- **표기** Baseline: **Newly** 세 엔진에 막 들어옴 · **Widely** 30개월 지남 · **일부** 한두 엔진

---

## 먼저 — 우리 작업에 큰 것 5개

| # | 무엇 | 지금 상태 | 모작 · 창작에서 |
|---|---|---|---|
| 1 | **스크롤 기반 애니메이션**(`animation-timeline: scroll()/view()`) | Firefox 159(10-27)에서 기본 켜짐 → **Newly**(2026-10-27) | 4-2절 표의 「ScrollTrigger 고정 시퀀스 → sticky + animation-timeline」 대체가 세 엔진에서 된다. 패럴랙스 · 진행 바 · 섹션 등장은 CSS 먼저, GSAP 은 원본 실측이 JS 일 때만 |
| 2 | **문서 간 View Transitions**(`@view-transition`, `pageswap`/`pagereveal`) | Firefox 162(12-08) 기본 켜짐. Chrome 126 · Safari 18.2 는 이미. webstatus 는 아직 「일부」 표기 | 정적 멀티페이지 모작의 barba · swup 페이지 전환을 CSS 로. W39~W46 에 VT 를 쓴 10건은 이제 Firefox 에서도 돈다 |
| 3 | **`random()`** | Chrome 156 · Firefox 161. Safari 는 자료끼리 어긋남(확인 못 함) | 흩뿌린 배치 · 회전 편차 · 지연 편차를 JS 없이. Safari 대체 값 필수 |
| 4 | **HTML-in-Canvas**(`<canvas content="drawable">`) | Chrome 157 만 | 「진짜 글자를 셰이더로 일그러뜨리는」 수상작 연출을 글자를 이미지로 굽지 않고. DOM 대체 화면 필수 |
| 5 | **Safari Adaptive Dark Mode** | Safari 27.3 **beta** | `color-scheme` 을 안 적은 밝은 페이지를 Safari 가 어둡게 뒤집는다. 끄려면 `color-scheme: light only`. 모작 · 창작 전 페이지에 `color-scheme` 을 적을지 규격에서 정할 것 |

---

## CSS

| 기능 | 무엇 | 지원 / Baseline | 날짜 | 쓸 곳 | 출처 |
|---|---|---|---|---|---|
| 스크롤 기반 애니메이션 | 스크롤 위치 · 보이는 정도로 애니메이션 진행 | C115 · S26 · F159 → **Newly** | 10-27 | 위 1번 | S5 S10 S16 |
| `random()` | 범위 · 단계 안 난수, `<random-key>` 로 값 공유 | C156 · F161, 일부 | 10-20 · 11-24 | 위 3번 | S7 S13 S20 |
| CSS 타입 연산 | 같은 타입끼리 나눠 단위 없는 수 | F158 로 **Newly** | 10-13 | 크기 비례 유체 값 | S5 |
| `margin-trim` | 가장자리 자식 margin 제거 | C155 · S16.4, 일부 | 10-06 | `:first/last-child` 보정 삭제 | S5 S6 S16 |
| `symbols()` · `text-decoration-skip-spaces` | 인라인 카운터 스타일 · 공백 밑줄 생략 | C155, 일부 | 10-06 | 목록 번호, 밑줄 타이포 | S5 S6 |
| `:navigation-source` | 이동을 시작한 링크 · 버튼 선택 | C156 만 | 10-20 | 누른 카드에서 시작하는 페이지 전환 | S5 S7 |
| `scroll-snap-type: pair` · 한 축 스크롤 컨테이너 | 2D 같은 요소 스냅 · 축마다 다른 sticky 기준 | C156(스냅은 C159) | 10-20 · 12-08 예정 | 2D 갤러리, 가로 스크롤 섹션 | S7 S11 |
| `text-overflow: "<문자열>"` · `text-decoration-inset` | 말줄임 대신 임의 문자열 · 밑줄 길이 · 위치 | C157 · S27.3 beta | 11-03 | 에디토리얼 타이포, 링크 밑줄 | S8 S20 |
| `position-visibility: anchor-valid/anchor-visible` | 앵커 상태 따라 붙은 요소 숨김 | C157 | 11-03 | 툴팁 · 팝오버 | S8 |
| 미디어 상태 의사 클래스(`:playing` `:paused` `:muted` …) | 영상 · 소리 재생 상태별 스타일 | C158 · F150 · S15.4 → **Newly**(11-19) | 11-17 | 히어로 영상 버튼의 JS 클래스 토글 삭제 | S9 S18 |
| `::highlight(*)` · `flow-start/end` | 모든 하이라이트 기본 스타일 · grid-lanes 정렬 | C158 | 11-17 | 글자 하이라이트 연출 | S9 |
| CSS Typed OM | 값을 타입 객체로 읽고 씀 | F161/162 → **Newly**(11월 목록) | 11-24 · 12-08 | JS 모션의 문자열 파싱 삭제 | S13 S14 S18 |
| `:heading()` · `background-clip: border-area` | 제목 요소 선택 · 테두리까지 배경 | F162(다른 엔진 확인 못 함) | 12-08 | 그라디언트 테두리 | S14 |
| `::field-content` · `fit-tolerance` | 선택된 option 글자 · grid-lanes(메이슨리) 허용 오차 | S27.2 | 10-26 | 커스텀 select, 메이슨리 갤러리 | S15 |
| Safari 27.3 beta 묶음 | `corner-shape` `@function` `if()` `attr()` `random-item()` `calc-mix()` `object-view-box` `shape-outside: shape()` `@supports at-rule()/named-feature()` | **beta 만** | 12-07 | 정식이 되면 Chrome 과 두 엔진 지원. 스쿼클 모서리 · 계산형 CSS | S20 |
| `corner` 단축 속성 | `border-radius` + `corner-shape` | C160 **beta**(정식 2027-01-05 예정) | — | 모서리 | S12 |
| 새로 **Widely** | 11월 `light-dark()` · `round()/mod()/rem()` · `:state()` · `text-wrap: balance` · `zoom`. 10월 `transform-box` · 블록 레이아웃 `align-content` | Widely | 10~11월 | 대체 코드 없이 쓴다 | S17 S18 |

## HTML

| 기능 | 무엇 | 지원 | 날짜 | 쓸 곳 | 출처 |
|---|---|---|---|---|---|
| `setHTML` · `appendHTML` · `streamHTML` … | `insertAdjacentHTML` 대체, 스트리밍 삽입 | C157 | 11-03 | 동적 마크업 | S8 S18 |
| `<install>` · `navigator.install()` | JS 없는 웹 앱 설치 버튼 | C158 | 11-17 | 해당 적음 | S9 |
| `popover=hint` · `<dialog closedby>` | 힌트 팝오버 · 닫는 방식 지정 | S27.3 **beta** | 12-07 | 메뉴 · 모달 JS 축소 | S20 |
| `headingoffset` · `headingreset` | 섹션 안 제목 단계를 자동으로 올림 | F162 · S27.3 beta | 12-08 | 부품 재사용 때 제목 단계 | S14 S20 |
| `blocking="render"` | 로드 전까지 렌더 보류 | F162(다른 엔진 확인 못 함) | 12-08 | 첫 화면 깜빡임 | S14 |

## JS · API

| 기능 | 무엇 | 지원 | 날짜 | 쓸 곳 | 출처 |
|---|---|---|---|---|---|
| 문서 간 View Transitions | 같은 출처 페이지 이동 애니메이션 | F162 기본 켜짐, C126 · S18.2 | 12-08 | 위 2번 | S14 S16 |
| HTML-in-Canvas | DOM 을 2D · WebGL · WebGPU 캔버스에 그림 | C157 만 | 11-03 | 위 4번 | S4 S8 S18 |
| Navigation API `NavigationTransition.to` · precommit | 진행 중 이동의 목적지 · 커밋 전 가로채기 | `to` F161 · S27.3 beta, precommit S27.3 beta | 11-24 | 목적지별 전환 분기 | S13 S20 |
| 텍스트 모듈 `import … with {type:"text"}` | 파일을 문자열로 import | C155 · Firefox · S27.3 beta | 10-06 | 셰이더 · SVG 문자열 | S5 S20 |
| JPEG XL | 새 이미지 형식 | C155 · F158(Baseline 아님) | 10월 | 고화질 사진(아직 대체 필요) | S5 |
| Safari 가속 시간 기반 애니메이션 | transform · opacity · filter · offset 가속 | S27.3 beta | 12-07 | Safari 모션 성능 | S20 |
| 확장 Canvas TextMetrics · Canvas2D 톤 매핑 | 글리프 단위 렌더 · HDR | C160 beta | — | 캔버스 타이포 | S12 |
| Overscroll Areas | 스크롤 끝 영역을 스와이프로 | C157 오리진 트라이얼 | — | 실험만 | S8 |
| 폴더블 API · Spatial CSS | 접힘 감지 · visionOS 3D 배치 | S27.1 플래그 · visionOS 27.3 플래그 | 10-23 · 11-16 | 해당 적음 | S2 S21 |

---

## 확인 못 한 것

- web.dev 「New to the web platform in November 2026」 — 404, 글 목록에도 없음(미발행)
- Baseline 월간 정리 9 · 10 · 11월호 — 추정 주소 3개 모두 404, 글 목록은 8월호까지
- **Interop 2027** — 선정 영역 미발표. 선정 절차 문서상 범위 공개 2027-02-04, 대시보드 2027-02-11
- Chrome 159 — chromestatus 「12-08 예정」 표기만 봤고 실제 배포는 확인 못 함
- `random()` 의 Safari 지원 — web.dev 위젯(Safari 26.2)과 webstatus(없음)가 다름
- 앵커 포지셔닝 — webstatus 가 「C157 · S27 새로 지원, Firefox 없음」으로 표기. 데이터 정의 변경으로 보이나 확인 못 함
- CSS Typed OM 의 Firefox 출시 버전 — MDN 161 노트와 162 노트가 다르게 적음
- CSS Wrapped 2026 의 33개 — 버전 없는 항목이 많고 대부분 이번 기간 전 기능이라 표에서 뺐다
- Safari 27.3 정식 출시일

## 규격에 올릴 것 (사람이 정한다)

1. PROTOCOL 4-2 「라이브러리를 그대로 써야 하는가」 표에 스크롤 기반 애니메이션 · 문서 간 VT 가 세 엔진에서 된다는 것을 적을지
2. 모작 · 창작 전 페이지에 `color-scheme` 을 적는 규칙(Adaptive Dark Mode 대비) — 원본이 안 적었으면 `light only` 로 둘지
3. `verify-site.mjs` 에 Firefox 확인을 넣을지 — 이제 VT · 스크롤 기반 애니메이션이 Firefox 에서도 도니 Chromium 한 곳만 보는 검사로는 모자람
