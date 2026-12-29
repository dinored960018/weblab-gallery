# 수상 사이트 기술 스택 — 2026-11-11 ~ 12-10

- **버전** v1 · **조사일** 2026-12-10 · 이번 주에 새로 만든 노트
- **대상** CSSDA WOTD 29 · Awwwards SOTD 29 · FWA 15 = 73건, 겹친 7곳을 빼면 **66곳**. 그중 **61곳을 직접 열어 쟀다**(5곳은 봇 차단 등, 아래 「읽지 못한 곳」)
- **방법** Playwright chromium(헤드리스) 1440×900, 로드 후 6초 대기 → 끝까지 스크롤
  - WebGL · WebGPU: 페이지가 실제로 요청한 그래픽 컨텍스트를 가로채 기록
  - 라이브러리: 스크립트 응답 본문에서 이름 검색 → 엄격한 기준으로 2차 검증(1차 값은 느슨해서 버림)
  - 새 CSS: 읽을 수 있는 시트 + CSS 응답 본문. 17곳은 교차 출처 시트라 응답 본문 검색으로 보완
- **원자료** [stack.json](../stack.json)(사이트별 측정값) · [stack-sites.json](../stack-sites.json)(수상 목록) · 출처는 [sources.md](../sources.md) 「수상 사이트」 표
- **한계** Webflow · Framer · Tailwind 기본 CSS 에서 온 기능도 섞여 있어, 디자이너가 직접 쓴 것과 다를 수 있다. Awwwards 목록은 WebFetch 요약을 거쳐 날짜를 원문과 대조하지 못했다(주소는 전부 실제로 열림)

---

## 한눈에 — 우리 아카이브와 비교

| 기술 | 이번 수상작 61곳 | 우리 아카이브 72건(9/22~11/11) |
|---|---|---|
| GSAP + ScrollTrigger | **46곳(75%)** | 1건(FORMAT 모작) |
| Lenis | **41곳(67%)** | 9건 |
| Three.js | **31곳(51%)** | 0건 |
| WebGL 컨텍스트 | **42곳(69%)** · WebGPU 요청 9곳 | 1건(BOC.STUDIO 모작) |
| SplitText | 23곳 | 0건 |
| `:has()` | 45곳 | 20건 |
| View Transitions | 22곳 | 10건 |
| 스크롤 기반 애니메이션(`animation-timeline`) | 10곳 | 3건 |
| 프레임워크 | Next 14 · Nuxt 9 · Webflow 9 · Astro 8 · React 4 · Framer 1 · Kirby 1 · 흔적 없음 15 | 없음(정적 HTML + build.mjs) |

수상작은 GSAP · Lenis · Three 를 기본으로 깔고, 우리는 같은 결과를 CSS · 바닐라 JS 로 다시 만들어 왔다(규격 4-2 「결과가 같으면 수단은 자유」). 이 차이는 의도한 것이다. 다만 **WebGL 비중이 69%** 라서, 「3D 주도 사이트 제외」 규칙 아래에서는 모작 후보가 줄어든다(아래 「모작 후보」).

## 집계 (읽은 61곳)

- **프레임워크 · CMS** — Next 14(App Router 13) · Nuxt 9 · Webflow 9 · Astro 8 · React SPA 4 · Framer 1 · Kirby 1 · 흔적 없음 15(바닐라 · Vite 번들 · 정적으로 보임). **WordPress 0.** CMS: Sanity 6 · Prismic 2 · Payload 2 · Contentful · Storyblok · Strapi · DatoCMS 각 1
- **라이브러리** — GSAP 46 · ScrollTrigger 46 · Lenis 41 · Three 31 · SplitText 23 · R3F 6 · Lottie 5 · Barba · Swup · Rive · Embla 각 3 · Taxi · Swiper · OGL · Curtains 각 2 · PIXI · Spline · Locomotive 0
- **그래픽 · 영상** — WebGL 42/61(69%) · WebGPU 어댑터 요청 9 · `<video>` 있는 곳 29
- **새 CSS 출현** — `:has` 45 · `text-wrap` 36 · `color-mix` 31 · `view-transition` 22 · 앵커 18 · `animation-timeline` 10 · `@starting-style` 4 · `oklch` 3 · `@container` 2. 참고: `dvh/svh` 58 · `@property` 23 · `@layer` 11 · `subgrid` 8
- **글꼴(사이트 수)** — Inter Tight 5 · Inter 3 · PP Neue Montreal 3 · Geist Mono 3 · Helvetica 계열 3 · FK Grotesk · Sequel Sans · ABC Diatype · Instrument Serif · Manrope · Roboto Mono 각 2. 모노 · 픽셀체 쓴 곳 19 · 세리프 쓴 곳 16
- **그 밖** — 언어 en 56/61 · 내부 링크 5개 이상(멀티페이지) 38 · 한 화면 고정형(화면 수 1) 20

## 경향

1. **기본 조합은 GSAP + ScrollTrigger + Lenis.** GSAP 46곳 전부 ScrollTrigger 를 같이 썼고, Webflow 9곳은 전부 GSAP. SplitText 23곳은 GSAP 플러그인 무료화 뒤의 흐름으로 보인다(추정)
2. **3D 는 Three.js 하나로 모였다.** Three 31 대 OGL 2 · PIXI · Spline 0. React 계열 9곳 중 6곳이 R3F
3. **WebGPU 가 실전에 들어왔다.** 9곳이 어댑터를 요청했고, Griflan 은 「THIS SITE NEEDS WEBGPU」를 띄웠다. FunTech · Hyundai · Cyera 는 미지원 브라우저에 대체 화면을 보였다
4. **페이지 전환은 프레임워크 라우터에 맡긴다.** Barba · Swup · Taxi 합쳐 8곳, 나머지는 Next · Nuxt · Astro 라우터. `view-transition` 22곳도 같은 흐름
5. **`:has` · `text-wrap` · `color-mix` 는 이제 흔하다(51~74%).** 스크롤 기반 애니메이션은 10곳 — 브라우저 지원이 막 갖춰져서([platform.md](platform.md) 1번) 스크롤 연출은 아직 GSAP 이 맡는다
6. **한 화면짜리와 긴 스크롤로 갈린다.** 한 화면 고정형 20곳(대부분 포트폴리오 · 실험작), 브랜드 · 에이전시는 10~58화면
7. **어워드마다 결이 다르다.** CSSDA 는 포트폴리오 · WebGL 비중이 높고, Awwwards 는 제약 · 재단 · 건축 · 커피처럼 실제 업종의 Webflow · Nuxt 사이트가 많다
8. **WordPress 가 사라졌다(0곳).** 헤드리스 CMS(Sanity 가 가장 많음) + Next · Nuxt · Astro 가 그 자리를 차지했다

## 모작 후보 — 2D 주도 · 멀티페이지

| 순위 | 사이트 | 상 | 기술 | 구조 | 고른 이유 |
|---|---|---|---|---|---|
| 1 | **Q'in Saba** qinsaba.com/en | CSSDA WOTD 11-25 | Next · GSAP(SplitText) · Lenis · canvas 0 | journey · journal · story · contact, 3개 언어 | 세리프 디스플레이 + 사진 2단, 짧은 카피, 현실적인 콘텐츠 구조 |
| 2 | **PDA Architecture** pda.archi/en | Awwwards SOTD 12-05 | Nuxt · Sanity · GSAP(SplitText) · Lenis · WebGL 없음 | 내부 경로 23(projects · studio · team · news · 상세) | 목록 → 상세 전환 연습. 영상 히어로 + 그로테스크 한 서체. 앵커 · oklch · color-mix · VT 가 다 있다 |
| 3 | **Henrietta Said** henrietta.wearetattoodigital.com | Awwwards SOTD 11-13 | Webflow · GSAP(SplitText) · Lenis · WebGL 없음 | 제품 상세 4 + story · press · contact, 14경로 | 큰 디스플레이체 위로 컷아웃 이미지가 떠다니는 2D 패럴랙스 — 이미지와 CSS 로 재현 가능 |
| 예비 | Bulletproof · Two26 Studio | Awwwards SOTD | Webflow · Barba / Webflow · Lottie | 68경로 / 작업 상세 6+ | 영상 많음 / 스튜디오형 |

## 읽지 못한 곳 (두 번 시도, 우회하지 않음)

| 사이트 | 이유 |
|---|---|
| ardor.cloud/retro-computer | 403 — Cloudflare 봇 확인 화면 |
| expedia.com/route66 | 429 — 「Bot or Not?」 |
| kissbranding.co.uk | 403 — NinjaFirewall |
| fratellisimonetti.com | 502 |
| secure-the-unknown.cyera.com | 200 이지만 「Your browser is not supported」 화면 |

부분 측정: Griflan · FunTech · Hyundai 는 헤드리스에서 대체 화면이 떠서 첫 화면 문구 · 높이가 실제와 다를 수 있다. Premotio 화면 수 ~56 은 요소 높이로 잰 추정.

---

## 표 — 수상작 61곳 + 못 읽은 5곳

범례: 상 C=CSSDA · A=Awwwards · F=FWA(「·」 뒤는 같은 사이트가 받은 다른 상의 날짜). ST=ScrollTrigger · Split=SplitText. GL=WebGL 컨텍스트 · GPU=WebGPU 어댑터 요청. VT=view-transition · anc=앵커 · a-tl=animation-timeline · @ss=@starting-style · @cq=@container · tw=text-wrap balance/pretty · cmix=color-mix. 화면=문서 높이÷900(「~」 내부 스크롤로 잰 추정, 1 은 한 화면 고정형이거나 잴 수 없음).

| 날짜 | 이름 | 상 | 주소 | 업종 | FW/CMS | 모션·그래픽 | WebGL | 새 CSS | 글꼴 | 화면 |
|---|---|---|---|---|---|---|---|---|---|---|
| 12-09 | Griflan Labs | A | labs.griflan.com | 스튜디오 실험실 | Nuxt+DatoCMS | GSAP(ST) | GPU | tw | Roboto Mono | ~3.7 |
| 12-09 | Emblematica Agency | C | emblematica.agency | 에이전시 | (불명) | — | — | a-tl | Inter Tight | 52.8 |
| 12-09 | Neue Academy | F | theneue.academy | 교육 | (불명) | Lenis | GL | VT :has tw cmix | Neue Desk | 16.2 |
| 12-08 | Continuance | A | continuance.ai | 소설 프로모 | Next+Payload | GSAP(ST·Split), Three, R3F, Lottie | GL | :has | Roboto Mono | 1 |
| 12-08 | Dirty Hands | C | dirtyhands.space | 도예 스튜디오 | (불명) | GSAP(ST), Lenis | GL | VT anc | CoFo Cinema | 12.5 |
| 12-07 | unanim.studio ©26 | C | unanim.studio | 에이전시 | Nuxt | GSAP(ST), Lenis | GL | a-tl VT :has | Saans | 7.1 |
| 12-06 | Monet 100 | A | 100yearsmonet.com | 문화 기념 | (불명) | GSAP(ST), Three | GL | a-tl VT anc :has tw | Quelia | 20 |
| 12-06 | Ardor Retro Computer | C | ardor.cloud/retro-computer | SaaS 캠페인 | 읽지 못함(403 Just a moment...) ||||||
| 12-06 | DISC | F | discarchive.art | 콘셉트 아카이브 | React | GSAP(ST), Three, R3F | GL | VT :has tw cmix | Switzer | 1 |
| 12-05 | PDA Architecture | A | pda.archi/en | 건축사무소 | Nuxt+Sanity | GSAP(ST·Split), Lenis | — | VT anc oklch cmix | SequelSans | ~11.3 |
| 12-05 | OTTO | C | ottoobjects.com | 오브제 제품 | (불명) | GSAP(ST), Lenis, OGL | GL | a-tl :has tw | OTF APR15 | 18.3 |
| 12-04 | Route 66 - Centennia | C·F11/13 | expedia.com/route66 | 여행 캠페인 | 읽지 못함(429 Bot or Not?) ||||||
| 12-03 | Kiss Branding | A | kissbranding.co.uk | 브랜딩 에이전시 | 읽지 못함(403 NinjaFirewall 403 Forb) ||||||
| 12-03 | Premotio | C·A12/07 | premotio.com | SaaS 제품 | Nuxt | GSAP(ST), Lenis, Three | GL | @cq :has | Inter Variable | ~56.4 |
| 12-03 | Katia Smet | F | katiasmet.com | 개인 포트폴리오 | Astro | — | GL+GPU | a-tl VT tw cmix | PP Editorial New | 1 |
| 12-02 | Autopilot | C | launch.joinautopilot.com | 핀테크 런치 | Webflow | GSAP(ST·Split), Lenis, Three, Taxi | GL | @ss anc :has tw cmix | Fkgrotesk | 21.6 |
| 12-02 | Unhued | F | unhued.4wide.jp/en | 웹 게임 | Astro | Three | GL+GPU | — | Noto Serif JP | 1 |
| 12-01 | Daddy Yankee | A | daddyyankee.com | 아티스트 | Webflow | GSAP(ST·Split), Lenis | GL | anc :has tw cmix | ABC Diatype Compressed | 45.2 |
| 12-01 | Shutabug | C | shutabug.com | 아트 프린트 커머스 | Next | GSAP(ST), Three, R3F | GL | a-tl VT :has tw cmix | kalice | 1.1 |
| 11-30 | Interactive 3D Locke | C | garuda2026.offwg.com | 스포츠 굿즈 캠페인 | (불명) | GSAP(ST·Split), Lenis, Three | GL+GPU | VT anc tw | Archivo Black | 17.2 |
| 11-29 | Arc's Portfolio | A | arcmarumo.com | 사진가 포트폴리오 | Next+Sanity | — | GL | VT :has | mono | 1 |
| 11-29 | Carnilove | C | carnilove.ashfall.studio | 펫푸드 | Astro+Contentful | GSAP(ST·Split), Lenis, Three, Taxi, Embla | GL | cmix | TTBluescreens | 9.5 |
| 11-28 | Where Opportunity Ta | A | opportunity.waltonfamily… | 재단 리포트 | Next | GSAP(ST·Split), Lenis, Lottie | — | @cq cmix | Serrif | 43.7 |
| 11-28 | Snowflake | C | crystallize.prism-on.tokyo | 인터랙티브 실험 | Next | GSAP(ST), Three | GL | tw | Public Sans | 1 |
| 11-27 | Prägen Hätlen | A | pragenhatlen.com | 시계 브랜드 | React | GSAP(ST·Split), Lenis | — | tw | Manrope | 18.5 |
| 11-27 | Sadok Cervantes | C | sadok.mx | 개인 포트폴리오 | Astro | GSAP(ST), Three | GL | a-tl @ss :has tw oklch | Handjet | 1 |
| 11-27 | Đạt Đỗ | F | datdo.info | 개인 포트폴리오 | (불명) | Lenis, Three | GL | VT anc :has tw cmix | ABC Areal | ~5.1 |
| 11-26 | Huxley Saga | A | huxleysaga.com | SF IP/코믹스 | Nuxt+Storyblok | GSAP(ST), Lenis, Three | GL | a-tl VT anc tw | NB Architekt Light | 12.1 |
| 11-26 | Orchestrated | C·F11/11 | orchestrated.nl | 모션 포트폴리오 | Next | GSAP(ST·Split), Lenis, Howler, Tone | GL | :has tw cmix | Metro Sans | 9.3 |
| 11-26 | 2xA Studio | F | 2xa.studio | 스튜디오 | Kirby | GSAP(ST), Lenis, Three, Swup | GL | VT anc :has | HelveticaProRoman | 9.7 |
| 11-25 | Polpharma Biologics | A | polpharmabiologics.com | 제약 | Webflow | GSAP(ST·Split), Lenis, Barba, Swiper, Curtains, Unicorn | GL | anc :has tw | Seasonsans | 29 |
| 11-25 | Q'in Saba Italy Trav | C | qinsaba.com/en | 여행사 | Next | GSAP(ST·Split), Lenis | — | :has tw cmix | mollie | 15.4 |
| 11-25 | HUMO | F | drinkhumo.it | 음료 | Next | GSAP(ST), Lenis, Three | GL | @ss :has tw cmix | snPro | 12.7 |
| 11-24 | Two26 Studio | A | two26.studio | 디자인 스튜디오 | Webflow | GSAP(ST·Split), Lenis, Lottie | — | anc | Mdnichrometest | ~14.6 |
| 11-24 | Quynh | C | quynh.moe | 개인 포트폴리오 | React | GSAP(ST), Lenis, Lottie | GL | VT @ss :has tw cmix | Helvetica Now Display | 1 |
| 11-24 | The Last Reviews | F | thelastreviews-amnisite.com/en | 인권 캠페인 | Astro | Lenis, OGL, Embla | GL | a-tl :has tw cmix | PT Serif | 2.5 |
| 11-23 | La boite à slides | A | laboiteaslides.fr | PPT 에이전시 | Nuxt+Strapi | GSAP(ST·Split), Lenis, Three | GL | :has | vInter | 40.2 |
| 11-23 | Ethiack | C | ethiack.com | 보안 SaaS | Nuxt+Sanity | GSAP(ST), Lenis, Three, Swup, Rive, Embla, Motion | GL | :has tw | fk-grotesk-light | 20.4 |
| 11-23 | A DAY | F | aday.daikifujita.com | 인터랙티브 단편 | (불명) | Three | GL+GPU | :has | Inter Tight | 1 |
| 11-22 | Ingrassia Daniel | C | ingrassiadaniel.it | 개인 포트폴리오 | Next | Lenis, Three | GL | tw cmix | Inter Tight | 11.8 |
| 11-22 | Michael Bay Studio | F | michaelbay.studio | 영화감독 | Webflow | GSAP(ST·Split) | — | anc tw cmix | Hitmarkercondensed | 14.1 |
| 11-21 | Night Drive Racing G | A | threejspunk.com | 웹 게임 | (불명) | GSAP(ST), Three | GL+GPU | :has tw cmix | Orbitron | 1 |
| 11-21 | Fratelli Simonetti | C | fratellisimonetti.com | 제품(가죽) | 읽지 못함(502 ) ||||||
| 11-20 | 197 Historias Ilustr | A | 197historiasilustradas.com | 기록 아카이브 | Next+Prismic | GSAP(ST·Split), Lenis, Three, R3F | — | VT :has cmix | font | 1 |
| 11-20 | Garcy.studio | C·A12/04 | garcy.studio | 브랜딩 스튜디오 | (불명) | Lottie | — | :has tw cmix | Restart Soft | ~4.3 |
| 11-19 | Carter Ogunsola | A | carterogunsola.com | 개인 포트폴리오 | Astro | GSAP(ST), Lenis, Three | GL | VT :has tw cmix | Oracle | ~2.2 |
| 11-19 | Chande Bootcamp 2026 | C·A11/30 | chandebootcamp.com | 디자인 행사 | (불명) | GSAP(ST·Split), Lenis, Three, Barba | GL | :has | Phudu | 17.3 |
| 11-18 | PSP Production | A | productionportugal.com | 영상 제작사 | Webflow | GSAP(ST·Split), Lenis | — | VT anc :has tw | Neue Haas Grotesk Display Pro | 8.7 |
| 11-18 | Surya Aditya | C | surya-aditya.com | 개인 포트폴리오 | (불명) | — | GL+GPU | :has tw | p | ~4.6 |
| 11-17 | Sweet Tape | A | sweet-tape.com | 테이프 제조 | Next+Payload | GSAP(ST), Lenis, Three, Matter | GL | :has tw cmix | Nothing You Could Do | 15.7 |
| 11-17 | Casa Momo | C·A12/02 | casamomo.at | 숙박 | Framer | Lenis | — | VT anc :has | Lay Grotesk Regular | 21.5 |
| 11-17 | Your Perfect Partner | F | hyundaiksa.com/… | 자동차 퀴즈 | Next | GSAP(ST·Split·Smoother), Three, R3F, Curtains | GL+GPU | a-tl :has oklch cmix | hyundaiBold | 1 |
| 11-16 | Bulletproof | A | wearebulletproof.com | 브랜딩 에이전시 | Webflow | GSAP(ST·Split), Lenis, Barba | — | anc :has cmix | Sequel Sans Book | 7.7 |
| 11-16 | Patmos | C | patmos.studio | 에이전시 | Astro+Sanity | GSAP(ST), Lenis, Three, Swup | — | :has tw cmix | Patmos Serif | 1 |
| 11-15 | SANTAL | A | santalarch.com | 건축 스튜디오 | Nuxt | GSAP(ST·Split), Lenis, Three, Swiper | GL | VT anc :has cmix | Helvetica | 46.3 |
| 11-15 | Gianluca Boccia | C | gianlucaboccia.me | 개인 포트폴리오 | (불명) | GSAP(ST), Rive | GL | VT :has tw cmix | — | 58 |
| 11-14 | Preymaker | A | preymaker.com | 영상 스튜디오 | Next+Sanity | GSAP(ST·Split), Lenis | — | :has | NewGrotesk | ~14.4 |
| 11-14 | Artemii Lebedev | C·A11/22 | artemiilebedev.com | 개인 포트폴리오 | Webflow | GSAP(ST), Lenis, Three | — | anc :has | Fragment Mono | 1 |
| 11-14 | Incredible Space | F | incredible-space.com | 인터랙티브 실험 | (불명) | — | — | tw cmix | Notes Serif home | 1 |
| 11-13 | Delta Cafés | A | deltacafes.com/en | 커피 브랜드 | Nuxt+Sanity | GSAP(ST), Lenis, Rive | GL | :has | trade-gothic | 12.4 |
| 11-13 | Henrietta Said | C | henrietta.wearetattoodigital.com | 스낵 브랜드 | Webflow | GSAP(ST·Split), Lenis | — | VT anc :has | Thedodgerinky | 21.9 |
| 11-12 | AUGE Experience | A | auge-xp.com | 디지털 스튜디오 | Next+Prismic | GSAP(ST·Split) | GL | :has tw cmix | ppNeueMontreal | 1 |
| 11-12 | Experience FunTech | C | experience2026.funtech.inc | 에이전시 캠페인 | (불명) | Lenis, Three | GL+GPU | :has cmix | proxima-nova | 1 |
| 11-12 | Dominik Fojcik | F | fojcikdominik.com | 개인 포트폴리오 | Astro | Lenis, Three | — | VT :has tw cmix | OffBit | ~18.1 |
| 11-11 | Cyera AI Guardian | A | secure-the-unknown.cyera.com | 보안 캠페인 | 읽지 못함(200 미지원 브라우저 화면) ||||||
| 11-11 | Yaas Energy! | C | yaas-energy.com | 음료 | React | GSAP(ST), Lenis, Three, R3F | GL | :has tw | Soledago | 22.3 |