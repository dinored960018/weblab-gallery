// 창문양복점 — 원단 세 가지 안: 방 · 창의 방향 · 바라는 것으로 원단 조합 셋을 고른다 (규칙 기반)
(function () {
  'use strict';
  const C = window.CWC, W = window.CWW, D = window.CW, { $, $$, el, url } = window.CWS;
  // 고를 수 있는 조합. wash 3 = 세탁기, 2 = 찬물 울 코스나 닦기, 1 = 드라이클리닝. warm 은 창가 찬 기운을 막는 정도
  const CAND = [
    { kind: 'set', fabric: 'bam', wash: 2, warm: 2 }, { kind: 'set', fabric: 'linen', wash: 2, warm: 1 }, { kind: 'set', fabric: 'cotton', wash: 3, warm: 1 },
    { kind: 'drape', fabric: 'bam', wash: 2, warm: 2 }, { kind: 'drape', fabric: 'velvet', wash: 1, warm: 3 }, { kind: 'drape', fabric: 'cotton', wash: 3, warm: 1 }, { kind: 'drape', fabric: 'linen', wash: 2, warm: 1 },
    { kind: 'roll', wash: 3, warm: 1 }, { kind: 'combi', wash: 3, warm: 1 }, { kind: 'wood', wash: 2, warm: 2 }, { kind: 'honey', wash: 2, warm: 3 },
  ];
  const DIR = { s: ['남향', 50, '낮 내내 볕이 드는 창이라 빛 가림 50% 이상인 것만 놓았습니다.'], w: ['서향', 70, '오후 볕이 낮고 깊게 드는 창이라 빛 가림 70% 이상인 것만 놓았습니다.'], e: ['동향', 60, '아침 볕이 일찍 드는 창이라 빛 가림 60% 이상인 것만 놓았습니다.'], n: ['북향', 0, '볕이 직접 들지 않는 창이라 빛 가림은 따지지 않았습니다.'] };
  function plans(room, dir, wants, w, h) {
    let need = DIR[dir][1]; const why = [DIR[dir][2]];
    if (wants.includes('dark')) { need = Math.max(need, 90); why.push('낮에도 어둡게 하려면 빛 가림 90% 이상이어야 합니다.'); }
    else if (room === '안방' && need < 60) { need = 60; why.push('안방이라 빛 가림을 60% 이상으로 올렸습니다.'); }
    let list = CAND.map((c) => { const win = C.norm({ room, w, h, kind: c.kind, fabric: c.fabric || c.kind, cordless: room === '아이방' && C.isBlind(c.kind) }); const f = C.F[C.isBlind(c.kind) ? c.kind : c.fabric]; return Object.assign({}, c, { win, block: f.block, days: f.days, washText: f.wash, sum: C.est(win).sum }); });
    if (room === '주방') { list = list.filter((c) => C.isBlind(c.kind) && c.kind !== 'wood'); why.push('주방은 물과 기름이 튀어서 닦아 낼 수 있는 블라인드만 놓았습니다.'); need = Math.min(need, 70); }
    if (room === '아이방') why.push('아이방 블라인드는 줄 없는 방식으로 셌습니다.');
    if (wants.includes('wash')) { list = list.filter((c) => c.wash >= 2); why.push('집에서 빨거나 닦을 수 있는 것만 남겼습니다.'); }
    let pool = list.filter((c) => c.block >= need);
    if (pool.length < 3) { pool = list.slice().sort((a, b) => b.block - a.block).slice(0, Math.max(3, pool.length)); why.push(`빛 가림 ${need}% 이상인 것이 셋이 안 되어 가장 가까운 것을 채웠습니다.`); }
    const warm = wants.includes('warm'); if (warm) why.push('찬 기운을 줄이는 것을 앞에 놓았습니다.');
    const take = (sort) => { const x = pool.slice().sort(sort)[0]; pool = pool.filter((c) => c !== x); return x; };
    const a = take((x, y) => (warm ? y.warm - x.warm : 0) || y.block - x.block || x.sum - y.sum);
    const b = take((x, y) => x.sum - y.sum);
    const c = take((x, y) => y.wash - x.wash || (warm ? y.warm - x.warm : 0) || x.sum - y.sum);
    const same = b && b.sum >= a.sum;
    return { need, why, list: [[warm ? '찬 기운과 가림 먼저' : same ? '가림과 값 먼저' : '가림 먼저', a, `빛 가림 ${a.block}%로 이 조건에서 가장 높습니다.${same ? ' 값도 가장 낮습니다.' : ''}`], [same ? '그다음 값' : '값 먼저', b, same ? '가 안 다음으로 값이 낮습니다.' : '조건을 채우는 것 가운데 값이 가장 낮습니다.'], ['손질 먼저', c, c && `${c.wash === 3 ? '남은 것 가운데 손질이 가장 쉽습니다. 세탁기로 빨거나 닦아 냅니다' : c.wash === 2 ? '집에서 손질할 수 있습니다' : '드라이클리닝을 맡겨야 합니다'}.`]].filter((x) => x[1]) };
  }
  const f = $('#tri-f'), out = $('#tri'), whyBox = $('#tri-why');
  function run() {
    const room = f.room.value, dir = f.dir.value, wants = $$('input[name=want]:checked', f).map((x) => x.value);
    const w = +$('#tri-w').value.replace(/\D/g, '') || 0, h = +$('#tri-h').value.replace(/\D/g, '') || 0;
    out.textContent = '';
    if (w < 300 || h < 300) { whyBox.textContent = '창 치수를 mm로 넣어 주십시오. 폭과 높이가 있어야 값을 셉니다.'; return; }
    const p = plans(room, dir, wants, w, h);
    whyBox.textContent = `${room} · ${DIR[dir][0]} · ${C.num(w)} × ${C.num(h)}mm. ${p.why.join(' ')}`;
    p.list.forEach(([k, c, reason], i) => {
      const win = c.win, main = C.isBlind(win.kind) ? win.kind : win.fabric, pic = el('div', { class: 'tri-pic' });
      pic.innerHTML = W.scene({ bw: 360, bh: 250, W: Math.min(9000, w), H: Math.min(4000, h), kind: win.kind, color: C.colorOf(main, win.color)[3], sheerColor: '#ffffff', open: C.isBlind(win.kind) ? 0.4 : 0.72, compact: true, fluid: true, id: 'tri' + i }).svg;
      out.append(el('li', {}, [el('p', { class: 'tri-k', text: `${'가나다'[i]} 안 · ${k}` }), pic, el('h3', { text: C.label(win) }), el('p', { class: 'tri-sum' }, [C.won(c.sum), el('small', { text: '달기 값 따로' })]),
        el('ul', {}, [el('li', { text: reason }), el('li', { text: `세탁: ${c.washText}` }), el('li', { text: `가봉 뒤 ${c.days}일에 만듭니다${win.cordless ? ' · 줄 없는 방식' : ''}` })]),
        el('a', { class: 'btn btn-ink', href: url('quote/?q=' + encodeURIComponent(C.enc([win]))), text: '이 안으로 견적' })]));
    });
  }
  f.addEventListener('change', run); f.addEventListener('input', (e) => { if (e.target.id === 'tri-w' || e.target.id === 'tri-h') run(); }); f.addEventListener('submit', (e) => e.preventDefault());
  run();
  window.CWF = { run(room, dir, wants, w, h) { f.room.value = room; f.dir.value = dir; $$('input[name=want]', f).forEach((x) => { x.checked = wants.includes(x.value); }); $('#tri-w').value = w; $('#tri-h').value = h; run(); } };
})();
