// 정오도시락 — 기능 시연. 주소 끝에 ?ax=1~10 을 붙이면 그 기능을 예시 값으로 실행해 보여 준다.
// 사람이 눌러야 할 것을 대신 눌러 줄 뿐이고, 기능은 site.js 그대로다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax');
  const TOUR = [
    ['상주 도우미', '', '오른쪽 패널을 열고 「마포 배달비」를 물었습니다. 페이지를 옮겨도 대화가 남습니다.'],
    ['말로 조건 넣기', '', '문장을 넣었습니다. 읽은 조건이 칩으로 나오고, 인원과 날짜는 칩에서 고칩니다.'],
    ['작업 단계 표시', '', '조건 읽기 → 메뉴 대조 → 배달 구역 확인 → 금액 계산. 지금 하는 일을 차례로 보입니다.'],
    ['근거 링크', '', '답 아래 「근거」를 누르면 배달 구역 표의 그 줄로 가서 색으로 표시합니다.'],
    ['초안 만들기', 'order', '안 하나를 주문서에 넣었습니다. 사람이 확인하기 전까지 「초안」입니다.'],
    ['이상 알림', 'order', '10개보다 적은 수량과 이른 배달 시각을 넣었습니다. 이유와 고치는 단추가 나옵니다.'],
    ['세 가지 안 비교', '', '빠른 견적 네 칸만으로 세 가지 안을 냈습니다. 안마다 고른 이유가 붙습니다.'],
    ['붙여넣어 읽기', 'order', '부서별 명단을 붙여넣었습니다. 읽은 줄과 못 읽은 줄을 나눠 보입니다.'],
    ['작업 기록 · 되돌리기', 'order', '바뀐 항목이 차례로 남습니다. 항목마다 되돌릴 수 있습니다.'],
    ['사람에게 넘기기', 'order', '주문 내용을 요약한 상담 요청서를 열었습니다. 전송은 하지 않습니다.'],
  ];
  if (!(n >= 1 && n <= TOUR.length)) return;
  const rel = document.body.dataset.rel, page = document.body.dataset.page;
  const url = (k) => `${rel}${TOUR[k - 1][1] ? TOUR[k - 1][1] + '/' : ''}index.html?ax=${k}`;
  const [name, at, note] = TOUR[n - 1];
  if ((at || 'home') !== page) { location.replace(url(n)); return; }
  // 앞 시연의 상태가 섞이지 않게 비운다 (site.js 보다 먼저 실행된다)
  try { ['order', 'log', 'hidden', 'chat', 'dock', 'handoff'].forEach((k) => sessionStorage.removeItem('jo-' + k)); } catch { /* 저장이 막힌 브라우저 */ }

  const $ = (s) => document.querySelector(s);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (s, ms = 6000) => { for (let t = 0; t < ms; t += 100) { const e = $(s); if (e) return e; await wait(100); } return null; };
  const show = (s) => { const e = $(s); if (e) e.scrollIntoView({ block: 'start' }); };
  const point = (e) => { if (e) e.classList.add('ax-point'); };
  const pick = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('input', { bubbles: true })); };
  const sayRun = async (t) => { const f = $('.say form'); $('.say input[type=text]').value = t; f.requestSubmit(); return until('.say [data-opt]'); };
  const ask = async (t) => { $('[data-dock]').click(); await wait(600); $('#dock-q').value = t; $('#dock-form').requestSubmit(); return until('#dock-log .msg-a'); };
  const EX = '목요일 정오 강남역 40명 만원대 돼지고기 빼고';

  const RUN = {
    1: async () => { point(await ask('마포 배달비')); },
    2: async () => { show('#find'); await sayRun(EX); point($('.say-chips')); },
    3: async () => { show('#find'); const f = $('.say form'); $('.say input[type=text]').value = '1월 4일 점심 회의 25명 해산물 알레르기'; f.requestSubmit(); await until('.say .steps li'); point($('.say .steps')); },
    4: async () => { await ask('마포 배달비'); point(await until('#dock-log .a-refs a')); },
    5: async () => { (await sayRun(EX)).click(); await wait(300); show('#items'); point($('#sum-state')); },
    6: async () => { (await sayRun(EX)).click(); await wait(300); const q = $('#items input[type=number]'); if (q) { q.value = 5; q.dispatchEvent(new Event('change', { bubbles: true })); } pick('#o-time', '420'); await wait(300); show('#alerts'); point($('#alerts')); },
    7: async () => { pick('#k-gu', '강남구'); pick('#k-qty', '40'); $('#quick button').click(); await until('.say [data-opt]'); show('#find'); point($('.say .opts')); },
    8: async () => { show('#paste'); $('#paste-ex').click(); $('#paste-read').click(); point($('#paste-out')); },
    9: async () => { (await sayRun(EX)).click(); await wait(300); const s = $('#o-stairs'); if (s) s.click(); pick('#o-time', '690'); await wait(300); const d = $('#log').closest('details') || $('#log'); if ('open' in d) d.open = true; show('#sum'); point($('#log')); },
    10: async () => { (await sayRun(EX)).click(); await wait(300); $('#h-open').click(); await wait(300); show('#handoff'); point($('#h-form')); },
  };

  addEventListener('load', async () => {
    const bar = document.createElement('aside');
    bar.id = 'ax-bar'; bar.setAttribute('aria-label', '기능 시연');
    bar.innerHTML = `<p class="ax-k">기능 시연 <b>${n}</b> / ${TOUR.length}</p><p class="ax-n">${name}</p><p class="ax-d">${note}</p><p class="ax-go">${n > 1 ? `<a href="${url(n - 1)}">이전</a>` : ''}${n < TOUR.length ? `<a class="ax-next" href="${url(n + 1)}">다음: ${TOUR[n][0]}</a>` : `<a class="ax-next" href="${url(1)}">처음부터</a>`}<a href="${location.pathname.split('/').pop() || 'index.html'}">끝내기</a></p>`;
    document.body.append(bar);
    document.body.classList.add('is-tour');
    await wait(250);
    try { await RUN[n](); } catch (e) { console.error('시연 ' + n, e); }
    const q = $('.ax-point'); if (q) { const r = q.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight * 0.55) q.scrollIntoView({ block: 'center' }); }
    document.body.dataset.ax = 'done';
  });
})();
