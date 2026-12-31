// 사람정류장 — 기능 시연. 주소 끝에 ?ax=1 ~ ?ax=10 을 붙이면 그 기능을 보기 값으로 한 번 돌리고 자리를 표시한다. 적어 둔 것은 건드리지 않는다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'), T = window.SJT; if (!(n >= 1 && n <= 10)) return;
  const { $, el, wait } = T, SAY = '다음 주 토요일 7시 40분 시청에서 강릉 28명 와이파이';
  const names = { '1-1': '박선영', '1-2': '이준호', '1-5': '최민아' };
  const RUN = [
    ['질문하기', '입력창에 「취소 수수료는 얼마입니까」를 입력했습니다. 안내에서 찾아 답하고 출처를 표시합니다.', async () => { await T.say('취소 수수료는 얼마입니까'); return '.say__out'; }],
    ['문장으로 일정 입력', '문장에서 날짜, 시각, 탑승지, 목적지, 인원을 찾아 예매 일정에 입력했습니다. 확인하지 못한 내용은 따로 표시합니다.', async () => { await T.say(SAY); return '.read'; }],
    ['진행 단계 표시', '문장 확인, 버스 고르기, 요금 계산, 확인을 차례로 진행하고 단계마다 결과를 표시합니다.', async () => { await T.say('다음 주 금요일 8시 판교에서 대전 40명 당일 왕복'); return '.steps'; }],
    ['항목별 요금 근거', '견적 항목마다 요금표의 해당 항목으로 가는 링크가 있습니다.', async () => { T.room.quote(); return '#q-lines'; }],
    ['초안과 확인', '견적은 초안으로 시작합니다. 확인을 눌렀고, 일정을 변경하면 다시 초안이 됩니다.', async () => { T.room.quote(); $('#q-ok').click(); return '.quote__top'; }],
    ['확인할 사항', '5:00 출발, 부산 당일 왕복, 60명을 입력했습니다. 사항마다 바로 수정하는 버튼이 있습니다.', async () => { T.change({ time: '05:00', to: 'busan', n: 60 }, '시연 일정', '시연'); T.room.quote('watch'); return '#q-watch'; }],
    ['차량별 요금 비교', '40명이 탈 때 차량별 대수, 요금, 빈자리입니다. 누르면 버스와 요금이 바뀝니다.', async () => { T.change({ n: 40 }, '인원', '시연'); T.plans(true); return '#plans'; }],
    ['탑승지 목록 붙여넣기', '네 줄을 붙여 넣었습니다. 세 줄은 탑승지와 인원으로 입력하고, 한 줄은 확인이 필요하다고 표시했습니다.', async () => { T.say('시청역 12명\n잠실역 9명\n판교 7\n양재역 8번 출구'); return '.stops'; }],
    ['변경 기록과 되돌리기', '인원과 목적지를 변경한 뒤 목적지를 되돌렸습니다.', async () => { T.change({ n: 45 }, '인원', '시연'); T.change({ to: 'busan' }, '목적지', '시연'); T.undo(T.log[0]); T.room.quote(); return '#q-logbox'; }],
    ['담당자 요청서', '일정, 요금, 탑승자 이름과 좌석을 요청서에 적었습니다. 실제로 보내지는 않습니다.', async () => { T.sample = false; T.names = { ...names }; T.room.quote('hand'); return '#hand'; }],
  ];
  const [name, note, run] = RUN[n - 1], bar = el('aside', 'axbar'), nav = el('nav'), root = location.pathname;
  bar.setAttribute('aria-label', '기능 시연'); nav.setAttribute('aria-label', '시연 넘기기');
  const link = (text, href) => { const a = el('a', '', text); a.href = href; nav.append(a); };
  if (n > 1) link('이전', `${root}?ax=${n - 1}`); if (n < 10) link('다음', `${root}?ax=${n + 1}`); link('끝내기', root);
  const p = el('p'); p.append(el('b', '', `${n}. ${name} `), note); bar.append(p, nav); document.body.prepend(bar); document.body.classList.add('has-ax');
  const fit = () => document.body.style.setProperty('--ax', bar.offsetHeight + 'px'); fit(); addEventListener('resize', fit);
  addEventListener('load', async () => {
    const t = $(await run()); if (!t) return; await wait(700);
    t.classList.add('ax-point'); t.scrollIntoView({ block: 'center' }); document.body.dataset.ax = 'done';
  });
})();
