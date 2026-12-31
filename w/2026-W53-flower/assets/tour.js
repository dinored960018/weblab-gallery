// 꽃같은소리 — 기능 보기. ?ax=1 … ?ax=10 을 열면 사진 벽과 벌어진 칸 안에서 예시로 한 번 돌리고 그 자리에 테를 두른다. 손님이 적던 값에는 손대지 않는다
(() => {
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const U = globalThis.SHOPUI, { $, S, wall, li, line } = U, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ask = (t) => { line.value = t; U.ask(t); }, open = async (id) => { wall.show(li(id)); await wait(420); return wall.open.details; };
  const type = (d, t) => { const a = $('textarea', d); a.value = t; a.oninput(); }, press = (d, t) => [...d.querySelectorAll('button')].find((b) => b.textContent.startsWith(t)).click();
  const T = [
    ['한 줄로 찾기', '용도, 받는 분, 예산을 읽어 꽃과 카드 글을 함께 찾았습니다.', () => { ask('친구 생일, 4만 원 안에서'); return $('#answer'); }],
    ['받는 분에 맞는 말투', '친구에게 쓰던 글을 거래처에 쓰는 말로 바꿨습니다.', async () => { U.choose('sorry'); const d = await open('hh-07'); type(d, '먼저 연락 못 해서 미안해. 계속 마음에 걸렸어.'); press(d, '거래처'); return $('.card', d); }],
    ['피할 꽃과 까닭', '빨간 튤립에 조문 글을 적자 까닭과 대신할 꽃을 냈습니다.', async () => { const d = await open('hd-03'); type(d, '삼가 고인의 명복을 빕니다.'); return $('.tips', d); }],
    ['예산 안에서 세 가지', '4만 원 안에서 저렴한 것, 풍성한 것, 빠른 것을 골랐습니다.', () => { ask('축하, 4만 원'); U.view('three'); document.activeElement?.blur(); return wall.items.filter((l) => !l.hidden).map((l) => l.firstElementChild); }],
    ['받으실 시각 계산', '만드는 시간과 배달 시간을 더하고 10분 단위로 올렸습니다.', async () => { S.form = { how: 'far' }; await open('hh-10'); U.order(wall.open, true); press(wall.open.details, '계산 과정'); return $('.steps', wall.open.details); }],
    ['명단 붙여 넣기', '네 줄 가운데 셋을 읽었습니다. 전화번호가 없는 줄은 넣지 않습니다.', async () => { U.choose('thanks'); await open('hq-05'); U.roster(wall.open, true); press(wall.open.details, '예시 넣기'); return $('.rows', wall.open.details); }],
    ['카드 글 기록', '세 번 바꾼 글이 모두 남고, 누르시면 그 앞의 글로 돌아갑니다.', async () => { U.choose('birth'); const d = await open('hd-07'); press(d, '다른 글'); press(d, '부모님'); type(d, '생신 축하드려요. 이번엔 제가 미역국 끓일게요.'); press(d, '기록 '); return $('.hist', d); }],
    ['카드 글 살피기', '반말과 존댓말이 섞인 카드 글을 찾았습니다.', async () => { U.choose('hello'); const d = await open('wb-10'); type(d, '오랜만이야. 지나가다 생각나서 보냅니다.'); return $('.tips', d); }],
    ['가게에 물어보기', '찾는 칸에 물으시면 가게 안내에서 찾아 답합니다. 없는 내용은 없다고 합니다.', () => { ask('배달비는 얼마인가요'); return $('#answer'); }],
    ['플로리스트 작업지', '주문서가 꽃 대 수, 시작과 마감, 카드 글이 적힌 작업지로 바뀌었습니다.', async () => { U.choose('birth'); S.form = { name: '한지우', tel: '010-0000-2045', how: 'near', addr: '꽃말로5길 12, 302호' }; await open('hh-10'); U.order(wall.open, true); $('form', wall.open.details).requestSubmit(); return $('.sheet', wall.open.details); }],
  ];
  async function start() {
    const el = (t, x, o = {}) => Object.assign(document.createElement(t), { textContent: x, ...o }), [name, note, run] = T[n - 1], bar = el('aside', '', { id: 'ax-bar', ariaLabel: '기능 보기' }), nav = el('nav', '', { ariaLabel: '기능 넘기기' });
    if (n > 1) nav.append(el('a', '이전', { href: '?ax=' + (n - 1) })); if (n < 10) nav.append(el('a', '다음', { href: '?ax=' + (n + 1) })); nav.append(el('a', '끝내기', { href: './' }));
    bar.append(el('p', `${n} / 10 ${name}. ${note} AI 없이 표와 규칙으로 계산합니다.`), nav); document.body.append(bar); document.body.classList.add('ax'); document.documentElement.style.setProperty('--ax', bar.offsetHeight + 'px');
    await document.fonts?.ready; await wait(60); const all = [].concat(await run()); await wait(420); all.forEach((t) => t.classList.add('ax-point'));
    const r = all[0].getBoundingClientRect(), low = innerHeight - bar.offsetHeight - 44; if (r.bottom > low || r.top < 12) scrollTo({ top: Math.max(0, scrollY + (r.height > low - 24 ? r.top - 16 : r.bottom - low)), behavior: 'instant' });
    await wait(60); document.body.dataset.ax = 'done';
  }
  start();
})();
