// 잘보이는집 — 기능 체험. 어느 페이지에서든 ?ax=1 … ?ax=10 을 붙이면 그 기능이 있는 페이지로 가서 예시 값으로 한 번 돌린다.
// 체험 중에는 아무것도 저장하지 않는다(site.js). 「체험 끝내기」를 누르면 손님이 적던 값이 돌아온다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const rel = document.body.dataset.rel || '', want = n === 10 ? 'faq' : 'lens', path = want + '/index.html';
  if (document.body.dataset.page !== want) { location.replace(rel + path + '?ax=' + n); return; }
  const { $, el } = JBJ, q = JBJ.q, by = '체험', E = (sph, cyl = 0, axis = null) => ({ sph, cyl, axis });
  const day = (m) => { const d = GL.kst(); return GL.ymd(new Date(d.getFullYear(), d.getMonth() - m, 1)); };
  const T = [
    ['문장으로 입력하기', () => { $('#q-text').value = '−4에 난시 0.75, 하루 9시간 모니터, 무테'; $('#q-say').click(); return [$('#q-read').parentElement, '문장에서 도수, 난시, 화면 시간, 테를 찾아 칸에 넣었습니다. 문장에 없는 난시 축은 비워 두었습니다.']; }],
    ['계산 순서 보기', () => { q.say('−5.5에 난시 없음, 뿔테'); return [$('#q-steps').parentElement, '도수, 굴절률, 두께, 가격을 차례로 계산하고 쓴 숫자를 적습니다.']; }],
    ['항목마다 이유 보기', () => { q.say('−4.5에 난시 2.25, 축 90, 무테'); return [$('#q-lines'), '가격이 붙은 이유를 항목마다 적었습니다. 「표 보기」를 누르면 근거가 된 표로 갑니다.']; }],
    ['예상 견적과 확정 견적', () => { q.change({ r: E(-2.5), same: true, rxDate: day(3), pd: 63 }, by); q.confirm(); return [$('.paper .st').parentElement, '확인할 것이 없어서 견적을 확정했습니다. 번호가 붙고 칸이 잠깁니다. 「견적 고치기」를 누르면 다시 풀립니다.', $('#q-total')]; }],
    ['빠진 것 알려 주기', () => { q.change({ same: false, r: E(-1), l: E(-4.5), frame: 'rimless', index: 1.56, rxDate: day(30) }, by); return [$('#q-warn'), '두 눈의 도수 차이, 2년이 넘은 처방전, 무테에 쓸 수 없는 1.56 렌즈를 찾았습니다.']; }],
    ['세 가지로 비교하기', () => { q.say('−5에 난시 0.5, 축 180, 금속테'); return [$('#q-opts'), '같은 도수로 가장 저렴한 렌즈, 가장 얇은 렌즈, 화면을 오래 볼 때 맞는 렌즈를 비교합니다.']; }],
    ['처방전 붙여넣기', () => { $('#q-rx-ex').click(); return [$('#rx'), '처방전 숫자를 칸에 넣었습니다. 처방전에 없는 왼쪽 난시와 축은 비워 두었습니다.']; }],
    ['바꾼 기록과 되돌리기', () => { q.change({ frame: 'semi' }, by); q.change({ blue: true }, by); q.change({ index: 1.74 }, by); q.undo(q.log()[1].id); return [$('#q-log').parentElement, '세 가지를 바꾼 뒤 블루라이트 차단만 되돌렸습니다. 나머지 둘은 그대로입니다.']; }],
    ['가공 의뢰서 만들기', () => { q.change({ same: false, r: E(-3, -.5, 170), l: E(-3.25, -.75), pd: 62 }, by); return [$('#slip-box'), '넣은 값을 가공실에 보내는 의뢰서로 옮겼습니다. 왼쪽 난시 축은 비어 있다고 적었습니다.']; }],
    ['질문에 답하기', () => { JBJ.ask('라식 수술도 합니까'); return [JBJ.ask('마이너스 4에 난시 0.75면 얼마입니까'), '표에서 찾아 답하고 근거가 된 표로 연결합니다. 하지 않는 일은 하지 않는다고 답합니다.']; }],
  ];
  const start = () => {
    if (q) q.reset(); const [name, run] = T[n - 1], [target, note, see] = run(), a = (href, text) => el('a', { href, text });
    const bar = el('div', { id: 'ax-bar', role: 'region', 'aria-label': '기능 체험' }, el('p', {}, el('b', { text: `${n}/10 ${name}` }), el('span', { text: note })), el('p', { class: 'how', text: 'AI 없이 표와 규칙으로 계산합니다' }), el('nav', { 'aria-label': '체험 넘기기' }, n > 1 ? a(rel + (n - 1 === 10 ? 'faq' : 'lens') + '/index.html?ax=' + (n - 1), '이전') : null, n < 10 ? a(rel + (n + 1 === 10 ? 'faq' : 'lens') + '/index.html?ax=' + (n + 1), '다음') : null, a(rel + path, '체험 끝내기')));
    document.body.append(bar); document.body.classList.add('ax'); dispatchEvent(new Event('resize')); target.classList.add('ax-point');
    const s = see || target, r = s.getBoundingClientRect(), room = innerHeight - bar.offsetHeight; scrollTo({ top: Math.max(0, scrollY + r.top - (r.height < room - 40 ? (room - r.height) / 2 : 20)), behavior: 'instant' });
    document.body.style.paddingBottom = bar.offsetHeight + 'px'; document.body.dataset.ax = 'done';
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', () => setTimeout(start, 60));
})();
