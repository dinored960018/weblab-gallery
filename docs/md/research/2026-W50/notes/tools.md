# 프레임워크 · 그래픽 · AI 디자인 도구 새 버전 — 2026-10-02 ~ 12-10

- **버전** v1 · **조사일** 2026-12-10 · 이번 주에 새로 만든 노트(모션 라이브러리는 [motion.md](motion.md), 글꼴은 [type.md](type.md), 아이콘은 [icons.md](icons.md))
- **방법** npm registry `time` 필드로 버전 · 날짜 확정 → GitHub releases 페이지 · 공식 블로그 · 체인지로그 원문. `gh api` 는 이 세션에서 403 이라 github.com 페이지로 읽었다
- **출처** [sources.md](../sources.md) 「라이브러리」 표

---

## 3D · 그래픽

| 이름 | 새 버전 · 날짜 | 바뀐 것 | 우리 작업 |
|---|---|---|---|
| **three.js** | **r187**(10-30) | r177 에서 deprecated 된 코드 제거. WebGPURenderer 에 깊이 전용 render target · `ProxyNodeMaterial` · `compileAsync()` 병렬 컴파일, PMREM 은 큐브 render target. TSL 항목은 노트가 잘려 확인 못 함 | 옛 예제가 깨질 수 있다. 쓰면 importmap 을 `0.187.0` 으로 고정 |
| **PixiJS** | 8.22(10-01) · **8.23**(11-11) | `SmoothGraphics`(MSAA 없이 매끈한 선) · `DashLineShader` · Chrome 155+ HTML-in-Canvas · 3D 텍스처 · Tab 접근성 기본값 복구 | 2D 캔버스 선 품질 |
| dotLottie web | **0.83.2**(11-12) | 소리 반복 · iOS 음소거 수정(0.81 · 0.82 확인 못 함) | 소리 있는 Lottie |
| Babylon · Spline · Rive · R3F | 9.39 · 2.0.236 · 2.59 · 10.0.0-beta.1(12-05~09) | 버전 · 날짜만 확인, 노트 확인 못 함 | — |
| OGL · lottie-web | 변화 없음 | 1.0.11(2025-01) · 5.13.0(2025-05) | — |

## 프레임워크 · 빌드

| 이름 | 새 버전 · 날짜 | 바뀐 것 |
|---|---|---|
| Next.js | 16.4(10-06) · **16.5**(12-02) | Turbopack 콜드 컴파일 약 4.2배, `prefetch="navigation"`, 에이전트가 업그레이드 PR 을 여는 `next upgrade --ci`, 실험 Go Route Handler |
| React | 19.3.1(10-14) | 노트 확인 못 함. 19.3(View Transitions 등)은 09-09 로 기간 전 |
| Vite | **8.4**(11-26) | `server.fs.strict:'extended'`, CSS `url()` subpath import, 같은 프로젝트 dev 서버 중복 실행 차단 |
| Astro | **7.4**(10-15) | `--timings`, 실험 병렬 prerender |
| SvelteKit | **3.0** → 3.5.2(10-01~12-08) | 어댑터 API 변경, `#lib`, `sv` 1.0(공식 글 주소 404, 10월 소식 글로 확인) |
| Nuxt · Vue | 4.6(10-05) · **4.7**(11-23) · Vue 3.6.0-rc.18(12-04) | 4.6 Vue Vapor 지원, 4.7 실험 WebMCP. Vue 3.6 은 아직 RC |
| Tailwind CSS | 4.3.4(11-02) · 4.3.5(11-06) | `@tailwindcss/turbopack` + 버그 수정. 4.4 · v5 언급 없음 |
| 새로 뜬 프레임워크 | — | 확인 못 함 |

수상작 61곳에서 실제로 쓴 프레임워크는 Next 14 · Nuxt 9 · Webflow 9 · Astro 8 순이다([stack.md](stack.md)).

## AI 디자인 · 코딩 도구

| 이름 | 새 것 | 날짜 | 출처 종류 |
|---|---|---|---|
| Figma | Config India: MCP 파트너 20곳 추가, MCP 로 code layer 생성 · spec 편집, code layers · Specs 오픈 베타 | 10-15 | **제3자 기사** |
| Figma | Dev Mode 에서 Figma agent 가 코드 조각 · 에셋 링크 제공, Make 템플릿을 워크스페이스에 게시 | 11-19 · 11-30 | 공식 릴리스 노트 |
| Framer | Workspace Skills, MCP 로 현지화, Carousel Effect | 12-02~08 | 공식 업데이트 |
| Webflow | MCP 공유 라이브러리, Copilot 에서 Webflow MCP | 11-12 · 12-02 | 공식 업데이트 |
| v0 | Slack MCP | 10-19 | 체인지로그 |
| Lovable | WebMCP 도구 · Paper 디자인 커넥터 | 10-13 · 11-25 | 체인지로그 |

## 이번 기간의 경향

1. **디자인 도구가 MCP 로 모인다** — Figma 파트너 20곳, Framer · Webflow · v0 · Lovable 이 기간 안에 MCP 기능을 냈다
2. **브라우저 쪽 WebMCP 가 처음 나왔다** — Lovable(10-13), Nuxt 4.7 실험 기능
3. **프레임워크가 에이전트를 사용자로 본다** — `next upgrade --ci`, PixiJS 에이전트 스킬
4. **바닐라 JS 모션 기능이 늘었다** — Motion `animateLayout` · `drag`, anime.js 5 비주얼 에디터([motion.md](motion.md))
5. **접근성이 기본값으로 들어온다** — Locomotive reduced-motion 기본, Motion `inert`, PixiJS Tab 기본값

## 이번 주에 가져갈 것

- 우리 산출물은 정적 HTML 이라 프레임워크 새 버전의 직접 영향은 없다. 볼 것은 수상작 쪽 변화(WordPress 0, Next · Nuxt · Astro + 헤드리스 CMS)다
- 회사 사이트 · 플랫폼 작업에는 「디자인 시스템을 MCP 로 AI 에게 먹이는」 흐름(Figma · Framer · Webflow)과 Smashing 12-08 글 「How To Make Your Design System Documentation AI-Ready」([raw.md](../raw.md) §1)가 연결된다 — 회사 디자인 시스템 페이지의 `llms.txt` · 토큰 JSON 이 같은 방향이다
