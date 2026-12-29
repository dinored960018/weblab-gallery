# CSS / HTML 모션 라이브러리

- **버전** v3 · **조사일** 2026-12-10 · 이전 [W40 v2](../../2026-W40/notes/motion.md)
- **방법** [raw.md](../raw.md) §2 npm 주간 다운로드를 `api.npmjs.org/downloads/range` 일별 값으로 검증 + npm registry `time` 필드로 버전 · 날짜 확정 + 각 GitHub releases · CHANGELOG · 블로그 원문
- **출처** [sources.md](../sources.md) 「라이브러리」 표

---

## 먼저 — 이번 npm 표는 믿어도 된다

W40 에서는 수집 기간에 평일 이틀이 0 으로 빠져 증가율이 부풀었다. 이번에는 일별 값으로 다시 맞췄다.

- 2026-09-20 ~ 12-08 일별 값에 0 인 날은 **12-09 하루뿐**(오늘 기준 미집계). raw.md 수집 기간(12-02~08)에는 빈 날이 없다
- `three` 09-20~26 합 19,389,640 · 12-02~08 합 41,767,324 — W40 수집값 · 이번 수집값과 **정확히 같다**
- W40 때 0 이던 09-15 · 09-17 은 지금 API 에서는 값이 채워져 있다(npm 이 늦게 집계했다)

## 10주 변화 (W40 → W50, 주간 다운로드 배수)

| 배수 | 패키지 |
|---|---|
| **2.15** | `three` |
| 1.71 · 1.66 · 1.62 · 1.61 · 1.58 · 1.54 | `motion` · `pixi.js` · `lenis` · `d3` · `gsap` · `matter-js` |
| 1.50 · 1.46 · 1.45 · 1.34 | `@react-three/fiber` · `framer-motion` · `ogl` · `tailwindcss` |
| 1.30 · 1.30 · 1.24 · 1.18 · 1.16 | `split-type` · `lottie-web` · `swiper` · `locomotive-scroll` · `p5` |
| **0.76** | `embla-carousel` |

17개 중 16개가 올랐고 **중앙값이 1.46배**다. npm 전체가 오른 구간으로 보고, 중앙값에서 크게 벗어난 것만 읽는다.

일별 합으로 본 주별 흐름(백만, 09-20주 → 12-01주):

| 패키지 | 흐름 |
|---|---|
| three | 22.3 → 24.2 → 26.7 → 29.4 → 31.2 → 33.8 → 35.6 → 37.9 → 38.5 → 39.6 |
| gsap | 6.6 → 7.1 → 7.4 → 7.7 → 8.0 → 8.4 → 8.1 → 8.5 → 8.3 → 8.3 |
| embla-carousel | 42.6 → 39.8 → 40.3 → 38.0 → 30.5 → 28.5 → 29.2 → 31.3 → 30.1 → 28.6 |

- **three** — 계단 없이 매주 올랐다. r187(10-30) 앞뒤로 튀지 않으므로 릴리스 때문이 아니다. 독일 기사 두 건(mind-verse 10-15, t3n 11-01)이 AI 에이전트 · 바이브 코딩을 이유로 든다(r183 부터 `llms.txt`, 공식 예제 600개 중 230개가 WebGPU). **측정이 아니라 기사의 주장이다.** 그 기사의 「09-15~21 주 12,184,549」는 지금 API 합에서 0 으로 빠졌던 09-15 · 09-17 을 뺀 값과 같다 — W40 과 같은 집계 구멍으로 뽑은 숫자다
- **d3 · gsap** — 중앙값보다 15%p 안팎 높다. 이유 확인 못 함
- **embla-carousel** — 09-29주가 정점, 10-27주에 떨어진 뒤 그대로. 이유 확인 못 함

## 새 버전 (2026-10-02 이후)

| 이름 | 버전 · 날짜 | 바뀐 것 | 우리 작업 |
|---|---|---|---|
| **GSAP** | 3.15.1(11-04) · **4.0.0-beta.5**(11-30, `beta` 태그) | 3.15.1 노트 확인 못 함(GitHub releases 비어 있음, 블로그 최신 04-13). 4 beta 묶음을 3.15.1 과 파일 비교: `ScrollEffect` `Spring` `Layout` `LiveValue` `ThreePlugin` `WAAPIPlugin` `ScrollNormalizer` `Diagnostics` `css-free` 생김, `CSSRulePlugin` `EaselPlugin` 빠짐. 라이선스 「Standard No Charge」 그대로 | **파일 이름으로만 확인.** 모작은 3.15.1 고정, 4 beta 는 실험만 |
| **Motion** | 14.0.0(10-02) → **15.0.2**(12-08) | 14.1 `animateLayout`(바닐라 레이아웃 애니메이션), 14.3 stagger `grid`, 14.4 바닐라 `drag`, 14.11 `pinch`. 15.0 SVG `cx`·`r` 를 style 로, adaptive acceleration, `AnimatePresence` 가 나가는 요소에 `inert`. 15.0.0 날짜는 CHANGELOG 11-18 · npm 12-04 로 다름 | 바닐라 모작의 FLIP · 끌기를 직접 안 짜도 된다 |
| **anime.js** | **5.0.0**(12-01) · 5.0.1(12-08) | 브라우저에서 타임라인을 만지면 코드에 저장하는 **비주얼 에디터**, spring `stretch()`, oklch 읽는 `utils.parseColor()`, `engine.update(timestamp)`. duration 읽기 전용 등 깨지는 변경 많음. MIT | 창작 타임라인 조정. v4 코드는 못 옮긴다 |
| **Lenis** | **1.3.30**(10-15~12-01) · 2.0.0-dev.8 | `allowNestedScroll:'smooth'`, `autoRaf` 가 쉴 때 루프 정지, `lock()`/`unlock()`, `reset()` 공개. 2.0 내용 확인 못 함 | 멈춘 동안 CPU 절약 |
| **Locomotive Scroll** | **5.1.2**(11-13~12-02) | reduced-motion **기본 존중**(패럴랙스 끔), `scroll-margin`·`scroll-padding` 반영, Lenis 1.3.27 내장 | 접근성 처리를 덜 해도 된다 |
| Theatre · Barba · SplitType · Swup | 변화 없음 | 0.7.2(2024-05) · 2.10.3(2024-08) · 0.3.4(2023-10) · 4.10.0(2026-09-03) | — |

## 브라우저 쪽에서 바뀐 것 — 라이브러리보다 크다

[platform.md](platform.md) 참조. 요약:

- 스크롤 기반 애니메이션(`animation-timeline`)이 Firefox 159 로 **Newly** — ScrollTrigger `scrub` 의 상당수를 CSS 로
- 문서 간 View Transitions 가 Firefox 162 에서 켜짐 — barba · swup 자리를 CSS 로
- 모작 37건 중 원본이 Lenis 17 · GSAP · ScrollTrigger 8 · barba 계열을 썼다(아카이브 집계). 이 대체가 이제 세 엔진에서 된다

## 이번 주에 가져갈 것

1. 모작에서 원본이 ScrollTrigger `scrub` · barba 를 쓰면 먼저 CSS(스크롤 기반 애니메이션 · 문서 간 VT)로 재현하고, 값이 안 맞을 때만 라이브러리. SPEC 에 어느 쪽을 썼는지 적는다(4-2절 그대로)
2. GSAP 은 3.15.1 로 고정. 4 beta 의 `Layout` · `Spring` 은 정식이 나오면 다시 본다
3. Lenis 를 쓰는 모작은 1.3.30 으로 올려 `autoRaf` 정지 동작을 받는다

## 경계할 것

- **GSAP 4 기능은 파일 이름만 봤다.** 문서가 나오기 전에는 SPEC · REVIEW 에 기능 설명으로 적지 않는다
- three 급증 이유(AI 에이전트)는 기사 주장이다. 노트 밖으로 옮길 때 「주장」으로 적는다
- 증가율은 npm 전체 상승분(중앙값 1.46배)을 빼고 읽는다
