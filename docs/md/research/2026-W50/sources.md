# SOURCES — 2026-W50

이 주차 리서치의 **출처 원장**.

- **주차** 2026-W50 · **작성** 2026-12-10(목) · **원장 버전** v1
- 이번 주는 월요일 RESEARCH 가 아니라 사람이 목요일에 「새로 나온 사이트 · 기술 · 기술 스택 조사」를 지시해서 돌렸다. 모작 · 창작은 하지 않았다
- 노트: [platform](notes/platform.md) · [stack](notes/stack.md) · [motion](notes/motion.md) · [tools](notes/tools.md) · [type](notes/type.md) · [icons](notes/icons.md) · [voice](notes/voice.md)

| 노트 | 버전 | 조사일 | 재조사 시점 |
|---|---|---|---|
| [platform.md](notes/platform.md) — 웹 플랫폼 새 기능 | v1(신설) | 2026-12-10 | web.dev 11월 정리 발행 뒤 · Safari 27.3 정식 · Interop 2027 발표(2027-02-04) |
| [stack.md](notes/stack.md) — 수상 사이트 기술 스택 | v1(신설) | 2026-12-10 | 한 달 뒤(2027-01) 같은 방법으로 — `stack.json` 과 비교 |
| [motion.md](notes/motion.md) — 모션 라이브러리 | v3 | 2026-12-10 | GSAP 4 정식 · 다음 RESEARCH |
| [tools.md](notes/tools.md) — 프레임워크 · 그래픽 · AI 도구 | v1(신설) | 2026-12-10 | 3개월(2027-03) |
| [type.md](notes/type.md) — 폰트 | v3 | 2026-12-10 | CDN 404 나면 즉시 · 한글 새 글꼴 확인되면 |
| [icons.md](notes/icons.md) — 아이콘 | v3 | 2026-12-10 | 3개월(2027-03) |
| [voice.md](notes/voice.md) — 말투 | v3 | 2026-12-10 | 한국어 수상작이 표본에 들어올 때 |

`concepts.md` 는 규격 8절대로 사람과 대화해서 채운다 — 아직 비어 있다.

---

## 자동 수집

원재료 [raw.md](raw.md). `scripts/collect-research.mjs` 를 로컬에서 2026-12-10 01:16 UTC 에 실행. 실패 소스 7개.

| 소스 | 결과 | 조치 |
|---|---|---|
| Smashing Magazine · Frontend Focus · web.dev 피드 · Hacker News | 성공 | — |
| CSS-Tricks 피드 | 항목 0개 | 피드 구조가 바뀐 것으로 보임 — **소스 교체 필요**(W38~W40 에는 됐다) |
| GitHub 토픽 6개(webgl · css-animation · creative-coding · typography · shader · scroll-animation) | HTTP 401 | 이 환경에서 GitHub API 가 인증을 요구한다. 「새로 뜬 레포」 절이 비었다 |
| web.dev 피드 | 최신 글이 10-02 | 피드에 10월 정리(10-29 발행)가 안 들어와 있었다. 원문(`web-platform-10-2026.md.txt`)을 직접 읽었다 |

### npm 수치 검증

W40 에서 수집 기간에 평일 이틀이 0 으로 빠져 증가율이 부풀었던 일이 있어 이번에도 확인했다.

| 확인 | 결과 |
|---|---|
| `api.npmjs.org/downloads/range/2026-09-20:2026-12-09/<pkg>` (three · gsap · d3 · motion · embla-carousel · tailwindcss · lenis · framer-motion) | 전부 200. 0 인 날은 12-09(미집계) 하루뿐 |
| three 09-20~26 합 · 12-02~08 합 | 19,389,640 · 41,767,324 — W40 · W50 수집값과 정확히 같음 |

### 모작 대상 수집기

`scripts/collect-targets.mjs 14 12` 를 돌렸으나 **0건**. Awwwards 가 이 환경에서 502(「upstream request failed」)를 돌려줘 목록을 못 읽었다. 빈 `targets.md` · `targets.json` 은 지웠다. 수상작은 아래 「수상 사이트」 방법으로 따로 모았다.

---

## 웹 플랫폼 — [platform.md](notes/platform.md)

읽은 날짜는 모두 2026-12-10. 코드는 curl 실측.

| ID | URL | 코드 | 확인한 것 |
|---|---|---|---|
| S1 | https://webkit.org/blog/ | 200 | 가을 · 겨울 글 목록 |
| S2 | https://webkit.org/blog/18486/webkit-features-for-safari-27-1/ | 200 | 27.1(10-23), 폴더블 API 플래그 |
| S3 | https://webkit.org/blog/18541/introducing-adaptive-dark-mode/ | 200 | Adaptive Dark Mode, `light only` |
| S4 | https://chrome.dev/css-wrapped-2026 | 200 | 33개 기능과 Chrome 버전(WebFetch 요약) |
| S5 | https://web.dev/blog/web-platform-10-2026.md.txt | 200 | 10월 기능 · beta · Baseline(10-29 발행) |
| S6 | https://chromestatus.com/release-notes/155 | 200 | 10-06 기능 목록 |
| S7 | https://chromestatus.com/release-notes/156 | 200 | 10-20, `random()` · 한 축 스크롤 · `pair` |
| S8 | https://chromestatus.com/release-notes/157 | 200 | 11-03, HTML-in-Canvas 외 |
| S9 | https://chromestatus.com/release-notes/158 | 200 | 11-17, `<install>` · 미디어 의사 클래스 |
| S10 | https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/159 | 200 | 10-27, 스크롤 기반 애니메이션 기본 켜짐 |
| S11 | https://chromestatus.com/release-notes/159 | 200 | 12-08 예정 기능 |
| S12 | https://chromestatus.com/release-notes/160 | 200 | beta, `corner` · 캔버스 |
| S13 | https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/161 | 200 | 11-24, `random()` · Typed OM · `NavigationTransition.to` |
| S14 | https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/162 | 200 | 12-08, 문서 간 VT · `:heading` · `border-area` |
| S15 | https://webkit.org/blog/18515/webkit-features-for-safari-27-2/ | 200 | 27.2(10-26) |
| S16 | https://api.webstatus.dev/v1/features | 200 | Baseline 상태 · 버전(id `random` · `html-in-canvas` · `text-overflow-string` 은 404 → 이름 검색으로 확인) |
| S17 | https://web-platform-dx.github.io/web-features-explorer/release-notes/october-2026/ | 200 | 10월 Newly · Widely |
| S18 | https://web-platform-dx.github.io/web-features-explorer/release-notes/november-2026/ | 200 | 11월 Newly · Widely, 엔진별 신기능 |
| S19 | https://raw.githubusercontent.com/web-platform-tests/interop/main/2027/selection-process.md | 200 | Interop 2027 일정 |
| S20 | https://developer.apple.com/tutorials/data/documentation/safari-release-notes/safari-27_3-release-notes.json | 200 | Safari 27.3 beta(12-07) 새 기능 전체 |
| S21 | https://webkit.org/blog/18621/introducing-spatial-css-a-developer-preview/ | 200 | Spatial CSS(11-16) |
| — | https://frontendfoc.us/issues/770 · /768 · /767 | 200 | 770호(12-09) 원글 CSS Wrapped 2026 · Firefox 162. 768호(11-25) browser-2027 · Firefox 161. 767호(11-18) Chrome 158 |
| — | https://developer.chrome.com/blog/css-wrapped-2026 | 200 | 12-08 발행, 상세는 chrome.dev |
| — | https://raw.githubusercontent.com/luruke/browser-2027/main/README.md | 200 | 768호 원글 목차 |
| — | https://web.dev/blog/web-platform-09-2026.md.txt · /llms.txt · /interop-2027-proposals.md.txt | 200 | 9월분, 글 목록, Interop 제안 일정 |
| — | https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/158 · /160 | 200 | 158(10-13). 160(11-10)은 디자인 관련 거의 없음 |
| — | https://developer.chrome.com/release-notes | 200 | 「Chrome 155 부터 릴리스 노트는 Chrome Status」 안내 |
| ✕ | https://developer.chrome.com/release-notes/155 ~ /158 | 404 | chromestatus 로 옮겨짐 |
| ✕ | https://web.dev/blog/web-platform-11-2026 | 404 | 미발행 |
| ✕ | https://web.dev/blog/baseline-digest-sep-2026 · -oct- · -nov- | 404 | 추정 주소, 존재 확인 못 함 |
| ✕ | https://web.dev/blog/interop-2027 | 404 | 발표 글 없음 |
| ✕ | https://web-platform-dx.github.io/web-features-explorer/release-notes/december-2026/ | 404 | 아직 없음 |
| △ | https://wpt.fyi/interop-2027 | 200 | 빈 SPA 셸, 내용 없음 |
| ✕ | https://github.com/web-platform-tests/interop/blob/main/2027/selection-process.md | 403 | 이 세션의 GitHub 접근 제한 → S19 로 읽음 |

## 라이브러리 · 도구 · 글꼴 · 아이콘 — [motion.md](notes/motion.md) · [tools.md](notes/tools.md) · [type.md](notes/type.md) · [icons.md](notes/icons.md)

WebFetch 의 「200」은 본문을 받아 읽었다는 뜻이다(도구가 응답 코드를 따로 보여 주지 않음). curl 로 받은 것은 실제 응답 코드.

| URL | 응답 | 확인한 것 |
|---|---|---|
| registry.npmjs.org/&lt;pkg&gt; 48개 · @fontsource/* 9개 | 200 | 버전 · 날짜 · 라이선스 |
| api.npmjs.org/downloads/range/… | 200 | 주별 합, 수집값과 일치 |
| registry.npmjs.org/gsap/-/gsap-{3.15.1,4.0.0-beta.5}.tgz | 200 | 파일 비교, LICENSE |
| github.com/{greensock/GSAP, motiondivision/motion}/releases | 200 | 릴리스 없음 |
| gsap.com/blog | 200 | 4.0 언급 없음 |
| raw.githubusercontent.com/motiondivision/motion/main/CHANGELOG.md | 200 | 14.x · 15.0 |
| github.com/…/releases: anime · lenis · locomotive-scroll · three.js · pixijs · dotlottie-web · d3 · tailwindcss · pretendard · lucide · tabler-icons · iconoir · material-symbols | 200 | 각 버전 내용 |
| nextjs.org/blog(+next-16-5) · react.dev/blog · vite.dev/blog(+announcing-vite8-4) · astro.build/blog · svelte.dev/blog(+whats-new-in-svelte-october-2026) · nuxt.com/blog | 200 | 릴리스 글 |
| svelte.dev/blog/sveltekit-3 | 404 | — |
| fonts.google.com/metadata/fonts · fonts.googleapis.com/css2(16개) | 200 | 새 글꼴, CDN |
| cdn.jsdelivr.net(12개 파일) | 200 | CDN 제공 |
| figma.com/release-notes · framer.com/updates · webflow.com/updates · v0.app/changelog · docs.lovable.dev/changelog · rive.app/blog · noonnu.cc | 200 | 각 항목 |
| cryptobriefing.com/figma-model-context-protocol-20-partners | 200 | Figma Config India(제3자 기사) |
| mind-verse.de/news/three-js-boom-… · t3n.de/news/three-js-ki-rekord-downloads-1767987 | 200 | three 급증 이유 주장(t3n 은 유료벽으로 일부만) |
| api.github.com(`gh api`) | 403 | 권한 없음 |

## 수상 사이트 — [stack.md](notes/stack.md) · [voice.md](notes/voice.md)

| URL | 응답 | 확인한 것 |
|---|---|---|
| https://www.cssdesignawards.com/wotd-award-winners 1 · 2쪽 + 상세 29개 | 200(Playwright) | WOTD 12/09~11/11 29개, 수상 사이트 링크(상세 페이지에는 제작사 링크와 수상 사이트 링크가 같이 있다 — 글자가 빈 쪽이 수상 사이트) |
| https://www.awwwards.com/websites/sites_of_the_day/ | Playwright 502 · WebFetch 성공 | SOTD 29개. 요약 모델을 거친 결과라 날짜를 원문과 대조하지 못했다. 주소는 전부 Playwright 로 열려 실재 확인 |
| https://thefwa.com (Playwright) | 200 | FWA 12/09~11/11 15개 |
| https://thefwa.com/awards/fwa-of-the-day · /awards/ | 404 | 목록 주소가 바뀜 |
| https://godly.website | 301 → recent.design | 날짜별 수상 목록이 없어 뺌 |
| 수상 사이트 61곳 | 200 | stack.md 표 전 항목 |
| 읽지 못한 5곳 | 403 · 429 · 403 · 502 · 미지원 화면 | stack.md 「읽지 못한 곳」. 두 번 시도, 우회하지 않음 |

## 한계

- 수상 사이트 측정은 헤드리스 Chromium 한 번. 봇 차단 · 미지원 화면 사이트는 실제와 다를 수 있다
- 「새 CSS 출현」은 문자열 검색이다. 프레임워크 · 빌더 기본 CSS 에서 온 것도 센다
- Awwwards 목록 날짜는 원문과 대조하지 못했다
- 한국어 수상작은 표본에 없다(언어 ko 0곳). 한국 국가 필터 목록은 Awwwards 가 막혀 못 봤다
- GitHub 새 레포 절은 401 로 비었다
