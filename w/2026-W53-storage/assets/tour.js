// 빈방 — 시연 주소. 어느 쪽에서든 ?ax=1 … ?ax=10 을 붙이면 그 기능이 있는 쪽으로 가서 보기 값으로 한 번 돌리고, 바뀐 자리를 표시한다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const { $, $$, rel, store } = BBS, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const SAMPLE = { duvet: 2, camp: 1, box: 6 };
  const base = (items, months) => { BBQ.fresh(); if (items) BBQ.change({ items, months: months || 1 }, '시연: 보기 짐'); };
  const T = [
    { page: 'home', path: './', name: '물어보기', run() { const box = BBS.ask('이불 두 채랑 캠핑 장비, 김치 한 통 석 달'); return [box, '물음 한 줄에서 받는 짐과 안 받는 짐을 가르고, 방 · 값 · 근거 표를 답했습니다. 표에서 찾는 규칙이며 AI가 쓰는 답이 아닙니다.']; } },
    { page: 'price', path: 'price/', name: '한 줄을 짐 목록으로', run() { BBQ.fresh(); $('#q-text').value = '겨울 이불 두 채랑 캠핑 장비, 상자 6개, 피아노를 여섯 달'; $('#q-say').requestSubmit(); return [$('#q-say'), '문장에서 짐 셋과 수량, 여섯 달을 읽어 칸을 채웠습니다. 짐 표에 없는 「피아노」는 넣지 않고 그렇다고 적었습니다. 낱말을 표와 맞춰 보는 규칙입니다.']; } },
    { page: 'price', path: 'price/', name: '셈하는 차례 보이기', async run() { BBQ.fresh(); BBQ.change({ items: { duvet: 2, camp: 1, box: 6, bike: 1 }, months: 3 }, '시연: 보기 짐'); await wait(1100); return [$('#q-steps-box'), '부피 더하기 → 채울 부피 → 방 고르기 → 긴 짐 → 값, 다섯 줄을 차례로 돌리며 줄마다 쓴 숫자를 보였습니다. 자전거 때문에 0.5평을 건너뛴 까닭도 셋째 줄에 나옵니다.']; } },
    { page: 'price', path: 'price/', name: '견적 줄마다 근거', run() { base(SAMPLE, 6); const a = $('#q-lines tbody tr[data-key=off] a'); a.closest('tr').classList.add('hit'); BBS.hit(document.getElementById(a.getAttribute('href').slice(1))); return [$('#q-lines'), '견적 석 줄마다 그 값이 나온 표로 가는 고리를 달았습니다. 「장기 투숙 할인표」를 누르면 여섯 달 줄이 밝혀집니다.']; } },
    { page: 'price', path: 'price/', name: '임시 견적 → 확정 견적', run() { base(SAMPLE, 6); BBQ.confirm(); return [$('#q-state'), '임시 견적을 확정했습니다. 번호가 붙고 칸이 잠기며 숙박부에 한 장이 생깁니다. 「다시 고치기」를 누르면 임시로 돌아갑니다. 이 브라우저에만 남습니다.']; } },
    { page: 'price', path: 'price/', name: '놓친 것 알림', run() { BBQ.fresh(); BBQ.change({ items: { duvet: 2, books: 3 }, months: 1 }, '시연: 보기 짐'); return [$('#q-alerts'), '이불과 책 상자가 지하 사물함에 배정되자 습기에 약하다고 알리고 「2층 0.5평으로 올리기」와 「그대로 두기」를 내놓았습니다. 22kg 책 상자는 바닥에 둔다는 것도 알립니다.']; } },
    { page: 'price', path: 'price/', name: '세 가지 안', run() { base(SAMPLE, 1); return [$('#q-opts-box'), '같은 짐을 가장 싸게 · 자주 꺼낼 짐 · 오래 둘 짐 세 안으로 나란히 냈습니다. 값은 모두 방 크기표와 할인표에서 나옵니다.']; } },
    { page: 'price', path: 'price/', name: '붙여넣은 목록 읽기', run() { BBQ.fresh(); $('#q-paste-ex').click(); return [$('#q-rows'), '여섯 줄을 붙여넣었습니다. 석 줄은 읽었고, 안 받는 짐 · 표에 없는 짐 · 한 줄에 둘인 줄은 짐작하지 않고 까닭을 적었습니다.']; } },
    { page: 'price', path: 'price/', name: '바꾼 기록과 되돌리기', run() { base(SAMPLE, 1); BBQ.change({ months: 12 }, '12달로'); BBQ.change({ mode: 'often' }, '「자주 꺼낼 짐」 안을 고름'); BBQ.undo(BBQ.logs()[0].id); return [$('#q-log'), '달수와 안을 바꾼 뒤 마지막 한 번을 되돌렸습니다. 기록마다 「이 앞으로 되돌리기」가 있습니다.']; } },
    { page: 'ledger', path: 'ledger/', name: '숙박부', run() { return [$('#slip-box'), '확정한 견적을 접수대가 보는 숙박부 한 장으로 옮겼습니다. 짐마다 바닥 · 선반 · 세워서 · 습기 주의를 규칙으로 붙이고, 신분 확인부터 퇴실까지 다섯 칸을 표시합니다.']; } },
  ];
  const t = T[n - 1];
  if (document.body.dataset.page !== t.page) { location.replace(rel + t.path + '?ax=' + n); return; }
  const link = (k, label) => { const a = document.createElement('a'); a.href = rel + T[k - 1].path + '?ax=' + k; a.textContent = label; return a; };
  async function start() {
    await wait(350);
    let target = null, note = '';
    try { [target, note] = await t.run(); } catch (e) { note = '이 기능을 돌리지 못했습니다.'; }
    const bar = document.createElement('div'); bar.id = 'ax-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '기능 시연');
    const b = document.createElement('b'); b.textContent = `${n} / 10 ${t.name}`; const p = document.createElement('p'); p.textContent = note;
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', '시연 넘기기'); if (n > 1) nav.append(link(n - 1, '이전')); if (n < 10) nav.append(link(n + 1, '다음'));
    const end = document.createElement('a'); end.href = rel + t.path; end.textContent = '끝내기'; nav.append(end); bar.append(b, p, nav);
    const host = $('#ask').open ? $('#ask') : document.body; host.append(bar); // 물어보기 창이 떠 있으면 그 위에 얹는다
    document.body.classList.add('ax'); document.body.style.setProperty('--axh', bar.offsetHeight + 'px');
    if (!target) { document.body.dataset.ax = 'miss'; return; }
    target.classList.add('ax-point');
    const inAsk = !!target.closest('.ask');
    if (inAsk) { const log = target.closest('.ask-log'); if (log) log.scrollTop = log.scrollHeight; }
    else {
      const d = target.closest('details'); if (d) d.open = true;
      const r = target.getBoundingClientRect(), room = innerHeight - bar.offsetHeight - 40;
      scrollTo({ top: Math.max(0, scrollY + r.top - (r.height < room ? (room - r.height) / 2 : 110)), behavior: 'instant' });
      await wait(150);
    }
    document.body.dataset.ax = 'done';
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
