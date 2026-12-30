// 한권공장 — 시연 주소. 어느 쪽에서든 ?ax=1 … ?ax=10 을 붙이면 그 기능이 있는 쪽으로 가서 보기 값으로 한 번 돌리고, 바뀐 자리를 표시한다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const { $, $$, rel } = HKS, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const T = [
    { page: 'home', path: 'index.html', name: '물어보기', run() { HKS.ask('A5 120쪽 무선 3부 내일까지'); return [$$('.ask-shop').pop(), '물음 한 줄에 값 · 출고일 · 근거 표를 답했습니다. 표에 없는 물음에는 모른다고 답합니다.']; } },
    { page: 'price', path: 'price/index.html', name: '문장을 규격으로', run() { $('#q-text').value = 'B5 160쪽 무선 제본 3부 백색모조 금박'; $('#q-say').requestSubmit(); return [$('#q-say'), '문장에서 판형 · 쪽수 · 제본 · 부수 · 종이를 읽어 칸을 채웠습니다. 「금박」은 표에 없어 읽지 못했다고 표시했습니다.']; } },
    { page: 'price', path: 'price/index.html', name: '지금 하는 일 보이기', async run() { $('#q-text').value = '국판 24쪽 떡제본 한 권'; $('#q-say').requestSubmit(); await wait(800); return [$('#q-steps'), '읽기 → 규칙 대조 → 값 세기 → 출고일 세기. 네 단계가 차례로 켜지고, 규칙에 걸린 단계는 붉게 멈춥니다.']; } },
    { page: 'price', path: 'price/index.html', name: '견적 줄마다 근거', run() { const a = $('#q-lines tbody tr[data-key=off] a'); a.closest('tr').classList.add('hit'); HKS.hit($('#t-tier')); return [$('#q-lines'), '줄마다 「표 보기」가 그 값이 나온 표로 갑니다. 지금은 부수 할인 줄과 아래 부수 할인표를 칠했습니다.']; } },
    { page: 'price', path: 'price/index.html', name: '임시 견적 → 확정 견적', run() { if (HKS.q.status() === 'draft') $('#q-confirm').click(); return [$('#q-state'), '임시 견적을 확정했습니다. 번호가 붙고 칸이 잠깁니다. 「다시 고치기」를 눌러야 임시로 돌아갑니다.']; } },
    { page: 'home', path: 'index.html', name: '놓친 것 알림', run() { HKS.pz.set({ pages: 24, bind: 'musun' }); return [$('#pz-warn'), '24쪽을 무선 제본으로 고르면 책등이 1.3mm라 묶이지 않는다고 알리고, 「중철로 바꾸기」 단추를 붙였습니다.']; } },
    { page: 'paper', path: 'paper/index.html', name: '세 가지 안', run() { HKS.opt.set({ pages: 120, qty: 3 }); return [$('#opt-l'), '120쪽 3부를 가장 싸게 · 펼쳐 놓고 볼 책 · 오래 두고 볼 책 세 안으로 나란히 냈습니다. 값과 출고일이 다릅니다.']; } },
    { page: 'price', path: 'price/index.html', name: '붙여넣은 목록 읽기', run() { $('#q-paste-ex').click(); return [$('#q-rows'), '다섯 줄을 붙여넣었습니다. 네 줄은 규격과 값을 읽었고, 쪽수가 없는 한 줄은 짐작하지 않고 읽지 못했다고 표시했습니다.']; } },
    { page: 'price', path: 'price/index.html', name: '바꾼 기록과 되돌리기', run() { HKS.q.change({ pages: 200 }, '시연'); HKS.q.change({ bind: 'yang' }, '시연'); HKS.q.undo(HKS.q.log()[0].id); return [$('.q-log'), '쪽수와 제본을 바꾼 뒤 쪽수 줄만 되돌렸습니다. 제본은 양장 그대로입니다.']; } },
    { page: 'order', path: 'order/index.html', name: '작업 전표', run() { return [$('#slip-box'), '확정한 견적을 검수 → 인쇄 → 제본 → 재단 → 출고 담당이 차례로 확인하는 전표로 옮겼습니다.']; } },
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
    const end = document.createElement('a'); end.href = rel + t.path; end.textContent = '끝내기'; nav.append(end); bar.append(b, p, nav); document.body.append(bar);
    document.body.classList.add('ax'); document.body.style.setProperty('--axh', bar.offsetHeight + 'px');
    if (!target) { document.body.dataset.ax = 'miss'; return; }
    target.classList.add('ax-point');
    const fixed = !!target.closest('.ask');
    if (fixed) { const log = target.closest('.ask-log'); if (log) log.scrollTop = log.scrollHeight; }
    if (!fixed) {
      // 막대가 결과를 가리지 않게 자리를 잡는다
      const r = target.getBoundingClientRect(), room = innerHeight - bar.offsetHeight - 40;
      scrollTo({ top: Math.max(0, scrollY + r.top - (r.height < room ? (room - r.height) / 2 : 24)), behavior: 'instant' });
      await wait(120);
      const r2 = target.getBoundingClientRect(), br = bar.getBoundingClientRect();
      if (r2.bottom > br.top && r2.top < br.bottom) { bar.classList.add('is-top'); const b2 = bar.getBoundingClientRect(); if (r2.top < b2.bottom + 12) scrollBy({ top: r2.top - b2.bottom - 16, behavior: 'instant' }); }
    }
    document.body.dataset.ax = 'done';
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
