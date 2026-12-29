# 폰트 구조

- **버전** v3 · **조사일** 2026-12-10 · 이전 [W40 v2](../../2026-W40/notes/type.md)
- **방법** Google Fonts 메타데이터(`fonts.google.com/metadata/fonts`)의 `dateAdded` 로 기간 안 추가분을 골라, `fonts.googleapis.com/css2` 실제 응답과 Fontsource npm 라이선스를 확인 + Pretendard GitHub releases · jsDelivr
- **출처** [sources.md](../sources.md) 「라이브러리」 표

---

## CDN 응답 — 전부 정상

| 확인 | 결과 |
|---|---|
| Google Fonts css2(새 글꼴 포함 16개 요청) | 전부 200 |
| Pretendard jsDelivr | 200 |

## 변동 — 새 라틴 글꼴 (Google Fonts, 2026-09-28 ~ 11-10 추가)

전부 OFL-1.1, Google Fonts CDN 200.

| 글꼴 | 추가일 | 축 | 쓸 곳 |
|---|---|---|---|
| Clarity City · Kripa · Libre Caslon Condensed · Isometra | 09-28 | wght(Isometra 는 고정) | 좁은 세리프 제목(Libre Caslon Condensed) |
| Xmind | 10-20 | wght | — |
| **Redaction**(7종) | 10-28 | 고정 | 같은 뼈대를 7단계로 깎은 세리프. 에디토리얼 · 기록형 창작 |
| **Tiny5 Duo** | 10-28 | BLED · JITT · ROND · wdth 50~200 · wght | 축 5개 픽셀 글꼴. 가변 축 애니메이션 창작(W40 Quoin & Slug 의 다음 실험) |
| Agrave Pro · Firjar | 11-10 | wght / wdth + wght | — |

## 변동 없음 — 한글

| 확인 | 결과 |
|---|---|
| Google Fonts 한국어 38종 | 기간 안 새로 추가 0. Noto Sans KR · Noto Serif KR 두 종만 10-01 갱신 |
| Pretendard | 최신 v1.3.9(2023-11-05). 새 버전 없음 |
| 빗썸고딕 공개(10-08 보도) | 검색 요약만 봄 — **확인 못 함** |
| 눈누 새 목록 | 첫 화면에 유료 마켓만 보임 — **확인 못 함** |

## 수상작에서 실제로 쓰인 글꼴

[stack.md](stack.md) 「글꼴」 참조 — 최근 수상 사이트에서 로드된 글꼴을 직접 재서 모았다.

## 이번 주에 가져갈 것

- 한글 창작은 지금 체계(Pretendard · Paperlogy · 본고딕/본명조)를 그대로 둔다. 새로 나온 한글 무료 글꼴은 확인된 것이 없다
- 영문 창작 다음 후보: Redaction(세리프 7종) · Tiny5 Duo(가변 축 5개)
