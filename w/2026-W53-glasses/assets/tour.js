// 잘보이는집 — 시연 주소. 어느 쪽에서든 ?ax=1 … ?ax=10 을 붙이면 그 기능이 있는 쪽으로 가서 보기 값으로 한 번 돌리고, 바뀐 자리를 표시한다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const { $, el, rel } = JBJ, wait = (ms) => new Promise((r) => setTimeout(r, ms)), L = { page: 'lens', path: 'lens/index.html' };
  const day = (m) => { const d = GL.kst(); return GL.ymd(new Date(d.getFullYear(), d.getMonth() - m, 1)); };
  const T = [
    { ...L, name: '문장을 도수로', run() { $('#q-text').value = '−4에 난시 0.75, 하루 9시간 모니터, 무테'; $('#q-say').requestSubmit(); return [$('#q-say').parentElement, '한 문장에서 구면, 난시, 화면 시간, 테를 규칙으로 읽어 칸을 채웠습니다. 축은 문장에 없어서 비워 두었습니다.']; } },
    { ...L, name: '세는 차례 보이기', run() { JBJ.q.say('−5.5에 난시 없음, 뿔테'); return [$('#q-steps'), '도수 → 굴절률 → 두께 → 값. 네 단계마다 어떤 규칙과 숫자를 썼는지 적습니다. 걸린 단계는 멈춤으로 표시합니다.']; } },
    { ...L, name: '줄마다 까닭', run() { JBJ.q.say('−4.5에 난시 2.25, 축 90, 무테'); $('#q-lines tr[data-id=cyl]').classList.add('hit'); return [$('#q-lines'), '줄마다 값이 붙은 까닭과 「표 보기」가 있습니다. 노란 줄은 난시가 2.00을 넘어 붙은 값입니다.']; } },
    { ...L, name: '임시 견적 → 확정 견적', run() { JBJ.q.change({ r: { sph: -2.5, cyl: 0, axis: null }, same: true, rxDate: day(3), pd: 63 }, '시연'); JBJ.q.confirm(); return [$('#q-card'), `처방전 날짜가 들어와 막힌 것이 없어졌고, ${JBJ.q.no()}로 확정했습니다. 칸이 잠겼고 「다시 고치기」를 눌러야 풀립니다.`]; } },
    { ...L, name: '놓친 것 알림', run() { JBJ.q.change({ same: false, r: { sph: -1, cyl: 0, axis: null }, l: { sph: -4.5, cyl: 0, axis: null }, frame: 'rimless', index: 1.56, rxDate: day(30) }, '시연'); return [$('#q-warn'), '세 가지를 잡았습니다. 두 눈 도수 차이 3.50, 2년 넘은 처방전, 무테에 쓸 수 없는 1.56. 앞의 둘은 검안이 먼저라고 막습니다.']; } },
    { ...L, name: '세 가지 안', run() { JBJ.q.say('−5에 난시 0.5, 축 180, 금속테'); return [$('#q-opts'), '같은 눈으로 가장 싸게, 가장 얇게, 화면 오래 보는 눈 세 안을 냈습니다. 값과 두께, 나오는 날이 나란히 보입니다.']; } },
    { ...L, name: '처방전 붙여넣기', run() { $('#q-rx-ex').click(); return [$('#q-rx').parentElement, '숫자 세 줄을 칸으로 옮겼습니다. 왼쪽 난시와 축은 처방전에 없어서 빈칸으로 두고, 비어 있다고 알립니다.']; } },
    { ...L, name: '바꾼 기록과 되돌리기', run() { JBJ.q.change({ frame: 'semi' }, '시연'); JBJ.q.change({ blue: true }, '시연'); JBJ.q.change({ index: 1.74 }, '시연'); JBJ.q.undo(JBJ.q.log()[1].id); return [$('#q-log').parentElement, '세 가지를 바꾼 뒤 가운데 줄(블루라이트 차단)만 되돌렸습니다. 나머지 둘은 그대로입니다.']; } },
    { ...L, name: '가공 의뢰서', run() { JBJ.q.change({ same: false, r: { sph: -3, cyl: -0.5, axis: 170 }, l: { sph: -3.25, cyl: -0.75, axis: null }, pd: 62 }, '시연'); return [$('#slip-box'), '지금 값을 가공실 종이로 옮겼습니다. 왼쪽 축이 비어 있어 붉게 적고, 확정하지 않은 종이라고 적었습니다.']; } },
    { page: 'home', path: 'index.html', name: '물어보기', run() { JBJ.ask('시력 교정 수술도 합니까'); const p = JBJ.ask('마이너스 4에 난시 0.75면 얼마입니까'); return [p, '이 사이트의 표에서만 답합니다. 값은 줄마다 더해 보이고 근거 표로 잇습니다. 없는 것은 없다고 답합니다.']; } },
  ];
  const t = T[n - 1];
  if (document.body.dataset.page !== t.page) { location.replace(rel + t.path + '?ax=' + n); return; }
  const link = (k, label) => el('a', { href: rel + T[k - 1].path + '?ax=' + k, text: label });
  async function start() {
    await wait(350); if (JBJ.q) JBJ.q.reset(); let target = null, note = '';
    try { [target, note] = await t.run(); } catch (e) { console.error(e); note = '이 기능을 돌리지 못했습니다.'; }
    const bar = el('div', { id: 'ax-bar', role: 'region', 'aria-label': '기능 시연' }, el('b', { text: `${n} / 10 ${t.name}` }), el('p', { text: note + ' (규칙으로 셉니다)' }), el('nav', { 'aria-label': '시연 넘기기' }, n > 1 ? link(n - 1, '이전') : null, n < 10 ? link(n + 1, '다음') : null, el('a', { href: rel + t.path, text: '끝내기' }))); document.body.append(bar); document.body.classList.add('ax');
    if (!target) { document.body.dataset.ax = 'miss'; return; } target.classList.add('ax-point');
    if (!target.closest('.ask')) {
      const r = target.getBoundingClientRect(), room = innerHeight - bar.offsetHeight - 40; scrollTo({ top: Math.max(0, scrollY + r.top - (r.height < room ? (room - r.height) / 2 : 24)), behavior: 'instant' }); await wait(120);
      const a = target.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (a.bottom > b.top && a.top < b.bottom) { bar.classList.add('is-top'); const c = bar.getBoundingClientRect(); if (a.top < c.bottom + 12) scrollBy({ top: a.top - c.bottom - 16, behavior: 'instant' }); }
    } else { const a = document.querySelector('#ask').getBoundingClientRect(), b = bar.getBoundingClientRect(); if (a.bottom > b.top) document.querySelector('#ask').style.height = Math.max(260, b.top - a.top - 12) + 'px'; const g = document.querySelector('#ask-log'); g.scrollTop = g.scrollHeight; }
    document.body.dataset.ax = 'done';
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
