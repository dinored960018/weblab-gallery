// 사람정류장 — 기능 시연. 주소 끝에 ?ax=1 ~ ?ax=10 을 붙이면 그 기능이 있는 화면으로 가서 한 번 돌려 보이고 자리를 표시한다.
(() => {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax');
  if (!(n >= 1 && n <= 10)) return;
  // [기능 이름, 페이지, 설명]
  const TOUR = [
    ['상주 도우미', '', '어느 화면에서나 물어보기를 열 수 있습니다. 방금 「40명 대전 얼마입니까」를 물었고, 표에서 찾아 답했습니다.'],
    ['말로 조건 넣기', 'quote/', '문장 한 줄을 날, 시각, 타는 곳, 가는 곳, 인원으로 나눠 넣었습니다. 읽지 못한 말은 따로 표시합니다.'],
    ['작업 단계 표시', 'quote/', '문장 읽기, 차 고르기, 요금 세기, 놓친 것 살피기를 차례로 보이고 단계마다 결과를 적습니다.'],
    ['근거 붙이기', 'quote/', '견적서의 줄마다 요금 기준 표의 어느 줄에서 나왔는지 링크를 붙였습니다.'],
    ['초안 만들기', 'quote/', '견적서는 초안으로 시작합니다. 확인을 누르면 확인함이 되고, 값을 바꾸면 다시 초안이 됩니다.'],
    ['이상 알림', 'quote/', '05:00 출발, 부산 당일 왕복, 60명을 넣었습니다. 걸리는 것과 고치는 단추가 같이 나옵니다.'],
    ['세 가지 안 비교', 'quote/', '같은 인원을 세 차종으로 태웠을 때의 대수, 금액, 빈자리를 나란히 놓았습니다.'],
    ['붙여넣어 읽기', 'quote/', '네 줄을 붙여 넣었습니다. 세 줄은 타는 곳과 인원으로 읽었고, 한 줄은 읽지 못했다고 표시했습니다.'],
    ['작업 기록 · 되돌리기', 'quote/', '값을 두 번 바꾸고 한 번을 되돌렸습니다. 줄마다 되돌릴 수 있습니다.'],
    ['사람에게 넘기기', 'quote/', '지금 견적 값을 요청서에 옮겨 적었습니다. 가상 브랜드라 보내지는 않습니다.'],
  ];
  const [name, page, note] = TOUR[n - 1];
  const root = document.currentScript.src.replace(/assets\/tour\.js.*$/, '');
  const here = document.body.dataset.page === 'home' ? '' : document.body.dataset.page + '/';
  if (here !== page) { location.replace(`${root}${page}?ax=${n}`); return; }
  // 앞서 넣은 값이 시연에 섞이지 않게 비운다
  try { for (const k of ['q', 'chat', 'log', 'say', 'dock', 'handoff']) sessionStorage.removeItem('sj-' + k); } catch { /* 저장이 막힌 브라우저 */ }
  document.documentElement.style.scrollBehavior = 'auto';
  document.body.dataset.ax = 'run';
  const $ = (s) => document.querySelector(s);
  const SAY = '다음 주 토요일 7시 40분 시청에서 강릉 28명 와이파이';
  const RUN = {
    1: async (S) => { S.openDock(); await S.ask('40명 대전 얼마입니까'); return '#dock'; },
    2: async (S, Q) => { await Q.readSay(SAY); return '#q-chips'; },
    3: async (S, Q) => { await Q.readSay('다음 주 금요일 8시 판교에서 대전 40명 당일 왕복'); return '#q-steps'; },
    4: async (S, Q) => { await Q.readSay(SAY); return '#q-lines'; },
    5: async () => '#q-sheet',
    6: async (S) => { S.change({ time: '05:00', to: 'busan', n: 60 }, '시연 값 넣기', '시연'); return '#q-alerts'; },
    7: async (S) => { S.change({ n: 40 }, '인원', '시연'); return '#q-options'; },
    8: async (S, Q) => { Q.pasteRead('시청역 12명\n잠실역 9명\n판교 7\n양재역 8번 출구'); return '#q-paste-out'; },
    9: async (S) => { S.change({ n: 45 }, '인원', '시연'); await new Promise((r) => setTimeout(r, 30)); S.change({ to: 'busan' }, '가는 곳', '시연'); $('#q-log .btn')?.click(); return '#q-log'; },
    10: async (S) => { S.handoff(); return '#hand-form'; },
  };
  const hit = (a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(), m = 12; return x.left < y.right + m && x.right > y.left - m && x.top < y.bottom + m && x.bottom > y.top - m; };
  addEventListener('load', async () => {
    const bar = document.createElement('aside'); bar.id = 'ax-bar'; bar.setAttribute('aria-label', '기능 시연');
    const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; bar.append(e); return e; };
    add('p', 'ax-n', `기능 시연 ${n} / 10`); add('b', '', name); add('p', '', note);
    const nav = add('nav', '', ''); nav.setAttribute('aria-label', '시연 넘기기');
    const link = (text, href) => { const a = document.createElement('a'); a.textContent = text; a.href = href; nav.append(a); };
    if (n > 1) link('이전', `${root}${TOUR[n - 2][1]}?ax=${n - 1}`);
    if (n < 10) link('다음', `${root}${TOUR[n][1]}?ax=${n + 1}`);
    link('시연 끝내기', root + page);
    document.body.append(bar);
    let t = null;
    try { t = $(await RUN[n](window.SJS, window.SJQ)); } catch (e) { console.error(e); }
    if (t) {
      t.classList.add('ax-point');
      // 막대가 표시한 자리를 가리지 않게: 가운데로 올리고, 겹치면 막대를 위로 보내고, 그래도 겹치면 화면을 내린다
      const fixed = getComputedStyle(t).position === 'fixed';
      if (!fixed) t.scrollIntoView({ block: 'center' });
      if (hit(bar, t)) bar.classList.add('is-top');
      if (!fixed && hit(bar, t)) scrollBy(0, t.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 24);
      if (!fixed && hit(bar, t)) { bar.classList.remove('is-top'); scrollBy(0, t.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 24); }
    }
    document.body.dataset.ax = 'done';
  });
})();
