// 한권공장 — 기능 보기. ?ax=1 … ?ax=10 을 붙이면 책장이나 빈 책 안의 그 자리를 열어 보기 값으로 한 번 돌린다. 저장하지 않는다.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const $ = (s) => document.querySelector(s), M = globalThis.MINE, S = globalThis.SHELF, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const line = (t) => { $('#s-line').value = t; $('#spec').requestSubmit(); };
  const T = [
    ['물어보기', '값을 묻는 한 줄에 표로 답했습니다.', null, async () => { S.info('mine'); await wait(50); $('#ask-q').value = 'A5 120쪽 무선 3부 내일까지'; $('#ask').requestSubmit(); return $('#ask-a'); }],
    ['한 줄을 규격으로', '읽은 것은 칸에 넣고 못 읽은 「금박」은 따로 적었습니다.', 'm-line', () => { line('B5 160쪽 무선 제본 3부 백색모조 금박'); return $('#s-read'); }],
    ['지금 하는 일 보이기', '보기 PDF를 열어 다섯 걸음을 차례로 적었습니다.', 'm-file', async () => { await M.load(PDFREAD.samplePdf('여름일기.pdf', 120, 148, 210)); return $('#steps'); }],
    ['값마다 나온 곳', '줄마다 그 값이 적힌 표로 갑니다.', 'm-quote', () => { M.change({ qty: 10 }, '보기'); return $('#q-lines'); }],
    ['임시 견적과 확정 견적', '확정하면 번호가 붙고 칸이 잠깁니다.', 'm-quote', () => { M.confirm(); return $('#q-no'); }],
    ['놓친 것 알림', '24쪽은 무선 제본으로 묶이지 않습니다. 고치는 단추가 붙습니다.', 'm-check', () => { M.change({ bind: 'musun' }, '보기'); M.change({ pages: 24 }, '보기'); return $('#warn'); }],
    ['세 가지 안', '같은 쪽수를 값, 펼침, 오래가기로 견주었습니다.', 'm-opt', () => { M.change({ qty: 3 }, '보기'); return $('#opts'); }],
    ['붙여 넣은 목록 읽기', '네 줄 가운데 쪽수가 없는 한 줄은 값을 짓지 않았습니다.', 'm-list', () => { $('#l-eg').click(); return $('#rows'); }],
    ['바꾼 기록과 되돌리기', '쪽수와 제본을 바꾸고 쪽수만 되돌렸습니다.', 'm-check', () => { M.change({ pages: 200 }, '보기'); M.change({ bind: 'yang' }, '보기'); M.undo(0); return $('#log'); }],
    ['작업 전표', '견적과 원고를 마친 주문을 다섯 담당의 전표로 옮겼습니다.', 'm-slip', async () => { M.change({ qty: 3 }, '보기'); M.confirm(); await M.load(PDFREAD.samplePdf('여름일기.pdf', 120, 154, 216)); M.order(); return $('#slip'); }],
  ];
  const [name, note, at, run] = T[n - 1];
  async function go() {
    const bar = document.createElement('aside'); bar.id = 'ax-bar'; bar.setAttribute('aria-label', '기능 보기');
    const a = (k, t) => { const x = document.createElement('a'); x.href = k ? 'index.html?ax=' + k : 'index.html'; x.textContent = t; return x; }, p = document.createElement('p'), b = document.createElement('b'), nav = document.createElement('nav'); nav.setAttribute('aria-label', '기능 넘기기');
    b.textContent = `${n}. ${name}`; p.append(b, ` ${note} AI 없이 표와 규칙으로 계산합니다.`); if (n > 1) nav.append(a(n - 1, '이전')); if (n < 10) nav.append(a(n + 1, '다음')); nav.append(a(0, '끝내기')); bar.append(p, nav); document.body.append(bar);
    const fit = () => document.documentElement.style.setProperty('--axh', bar.offsetHeight + 'px'); fit(); addEventListener('resize', fit);
    M.cover('여름 일기', '오세아'); if (at) await S.openMine(at);
    const t = await run(); if (!t) { document.body.dataset.ax = 'miss'; return; }
    t.classList.add('ax-point'); if (!t.closest('.bb-custom-wrapper')) t.closest('figure').scrollIntoView({ block: 'center' }); else t.scrollIntoView({ block: 'nearest' });
    document.body.dataset.ax = 'done';
  }
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
