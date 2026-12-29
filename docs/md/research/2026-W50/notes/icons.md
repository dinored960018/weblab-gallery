# 아이콘 라이브러리

- **버전** v3 · **조사일** 2026-12-10 · 이전 [W40 v2](../../2026-W40/notes/icons.md)
- **방법** npm registry 버전 · 날짜 + 각 GitHub releases 원문 + jsDelivr 응답
- **출처** [sources.md](../sources.md) 「라이브러리」 표

---

## 판세 — 새 세트 없음, 기존 세트만 늘었다

| 세트 | 버전(W40 → 지금) | 늘어난 것 | 라이선스 · CDN |
|---|---|---|---|
| **Tabler** | 3.49 → **3.56.0**(12-07) | 8번 배포, **695개** 추가. 3.50 부터 웹폰트를 `unicode-range` 조각으로 나눠 필요한 글리프만 받는다 | MIT · jsDelivr 200 |
| **Lucide** | 1.49 → **1.89.0**(12-08) | 11-28~12-08 사이만 약 47개. `square-split` → `square-axis` 로 이름이 합쳐짐(**옛 이름 깨짐**) | ISC · 200 |
| Material Symbols | 0.50.0(12-04) | 노트 없음 — 확인 못 함 | Apache-2.0 · GF 200 |
| Iconoir | 7.12.2(11-04) | 아이콘 추가 없음(배포 방식만) | MIT · 200 |
| Phosphor · Heroicons | 변화 없음 | 마지막 2025-03 · 2024-11 | MIT |

## 이번 주에 가져갈 것

- 규격상 아이콘은 직접 만든다(SVG · CSS 도형). 세트를 쓸 때는 Tabler(웹폰트 조각 배포)가 가장 가볍다
- Lucide 를 쓴 작업이 있으면 `square-split` 이름을 찾아 고친다 — `works/` · `studio/` 에서 세트를 불러 쓴 작업은 0건(2026-12-10 grep). Safeer 모작만 Lucide 모양을 직접 그렸고(`build.mjs` 17행) 라이브러리를 불러오지 않으므로 고칠 곳은 없다
