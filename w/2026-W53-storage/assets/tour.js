// 빈방 — 시연 주소. ?ax=1 … ?ax=10 을 열면 그 기능을 보기 값으로 한 번 돌리고, 지도와 목록 안에서 바뀐 자리를 표시한다. 저장은 하지 않는다.
(() => {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!(n >= 1 && n <= 10) || n % 1) return;
  const M = globalThis.BBM, { $ } = M, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const SET = { duvet: 2, camp: 1, box: 6 };
  const type = (t) => { M.input.value = t; M.input.dispatchEvent(new Event('input')); };
  const room = async (level, no) => { M.showLevel(level); M.openContent(no, null); await wait(900); return M.item(no); };
  const T = [
    ['물어보기', '찾기 칸에 물음을 적으면 요금과 이용 안내에서 찾아 답합니다. 정해 둔 표에서 찾으며 AI가 쓰는 답이 아닙니다.', () => { type('김치랑 자전거 넣을 수 있습니까'); return M.say; }],
    ['한 줄을 짐 목록으로', '한 줄로 적은 글에서 짐 셋과 여섯 달을 읽었습니다. 표에 없는 피아노는 넣지 않았습니다.', () => { type('겨울 이불 두 채랑 캠핑 장비, 상자 6개, 피아노를 여섯 달'); M.commit(); return $('.goods__list'); }],
    ['방을 고른 셈', '자전거가 길어서 0.5평을 지나 1평을 골랐습니다. 셈한 차례를 방 설명 칸에 적습니다.', async () => { M.set({ ...SET, bike: 1 }, 3); return $('.sum__steps', await room(4, '305')); }],
    ['줄마다 나온 곳', '셈한 줄마다 그 값이 적힌 요금표로 가는 고리가 있습니다.', async () => { M.set(SET, 6); return $('.sum__lines', await room(3, '204')); }],
    ['방 잡기', '설명 칸 안에서 날짜를 고르고 확인을 누르면 접수 번호가 나오고 지도에 내 방으로 표시됩니다.', async () => { M.set(SET, 6); const it = await room(3, '204'); M.take('204'); await wait(500); M.confirm('204'); return $('.slip__say', it); }],
    ['놓친 것 알림', '이불과 책이 지하 방으로 정해지자 습기를 알리고 2층 방으로 바꾸는 단추를 냈습니다.', () => { M.set({ duvet: 2, books: 3 }, 1); return $('.goods__alerts'); }],
    ['세 가지 셈', '같은 짐을 세 가지로 셈했습니다. 누르면 그 방이 있는 층이 열립니다.', () => { M.set({ ...SET, box: 18 }, 1); return $('.goods__opts'); }],
    ['붙여 넣은 목록 읽기', '여섯 줄을 찾기 칸에 붙여 넣었습니다. 세 줄은 넣고, 못 넣은 세 줄에는 까닭을 적었습니다.', () => { M.paste('이불 2채\n상자 10개\n자전거\n김치 3통\n피아노 한 대\n책상이랑 의자'); return M.goods; }],
    ['되돌리기', '달수와 셈을 바꾼 뒤 마지막 한 번을 되돌렸습니다. 바꾼 것마다 되돌리기가 있습니다.', () => { M.set(SET, 1); M.change({ months: 6 }, '여섯 달로'); M.change({ mode: 'often' }, '「자주 꺼낼 때」로'); M.undo(0); return $('.goods__log'); }],
    ['접수표', '방을 잡으면 접수대가 보는 표가 나옵니다. 짐마다 선반에 둘지 바닥에 둘지 적습니다.', async () => { M.set({ ...SET, bike: 1, books: 2 }, 6); const it = await room(4, '305'); M.take('305'); M.confirm('305'); await wait(200); return $('.slip', it); }],
  ];
  async function start() {
    const [name, note, run] = T[n - 1], bar = document.createElement('div'); bar.id = 'ax-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '기능 시연');
    const b = document.createElement('b'), p = document.createElement('p'), nav = document.createElement('nav'); b.textContent = `${n} / 10 ${name}`; p.textContent = note; nav.setAttribute('aria-label', '시연 넘기기');
    const link = (href, text) => { const a = document.createElement('a'); a.href = href; a.textContent = text; nav.append(a); };
    if (n > 1) link('?ax=' + (n - 1), '이전'); if (n < 10) link('?ax=' + (n + 1), '다음'); link('./', '끝내기'); bar.append(b, p, nav); document.body.append(bar);
    document.documentElement.style.setProperty('--ax', bar.offsetHeight + 'px'); document.body.classList.add('ax'); await wait(300);
    const t = await run(); t.classList.add('ax-point'); const box = t.closest('.content__item');
    if (box) { const r = t.getBoundingClientRect(), o = box.getBoundingClientRect(); if (r.top < o.top || o.bottom - r.top < Math.min(r.height, 200)) box.scrollTop += r.top - o.top - 70; }
    else { const r = t.getBoundingClientRect(), room = innerHeight - bar.offsetHeight; if (r.bottom > room - 10 || r.top < 70) scrollTo({ top: scrollY + r.top - 84, behavior: 'instant' }); }
    await wait(150); document.body.dataset.ax = 'done';
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
