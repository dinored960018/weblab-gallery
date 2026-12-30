// 창문양복점 — 첫 화면의 창: 치수를 넣으면 비율이 바뀌고, 끌면 커튼이 열리고 닫힌다
(function () {
  'use strict';
  const C = window.CWC, W = window.CWW, D = window.CW, { $, $$, el, url, reduce } = window.CWS;
  const room = $('#room'), holder = $('#room-svg'), tagW = $('#tag-w'), tagH = $('#tag-h'), pull = $('#pull');
  const inW = $('#mz-w'), inH = $('#mz-h'), sum = $('#mz-sum'), what = $('#mz-what'), msg = $('#mz-msg');
  const st = { w: 2400, h: 2300, fabric: 'bam', color: 'gam', open: reduce ? 0.72 : 0.04 };
  let L = null, raf = 0;
  const hex = () => C.colorOf(st.fabric, st.color)[3];
  function draw() {
    raf = 0;
    const bw = room.clientWidth, bh = room.clientHeight; if (!bw || !bh) return;
    const compact = bw < 560;
    const r = W.scene({ bw, bh, W: Math.min(9000, Math.max(300, st.w)), H: Math.min(4000, Math.max(300, st.h)), kind: 'set', color: hex(), sheerColor: '#ffffff', open: st.open, compact, tapes: true, noFloor: true, id: 'hero' });
    L = r.L; holder.innerHTML = r.svg; room.classList.toggle('is-compact', compact);
    room.style.setProperty('--floor', L.floorH + 'px');
    tagW.style.left = L.tagW.cx + 'px'; tagW.style.top = L.tagW.bottom + 'px';
    tagH.style.left = L.tagH.left + 'px';
    // 낮은 창에서는 세로로 선 꼬리표가 창보다 길다. 바닥선을 넘지 않게 위로 올린다
    tagH.style.top = Math.min(L.tagH.cy, L.floorY - 10 - tagH.offsetHeight / 2) + 'px';
    pull.style.left = L.inR + 'px'; pull.style.top = (L.y + L.h * 0.56) + 'px';
    const pct = Math.round(st.open * 100); pull.setAttribute('aria-valuenow', pct); pull.setAttribute('aria-valuetext', pct + '% 열림');
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function price() {
    const win = { room: '거실', w: st.w, h: st.h, kind: 'set', fabric: st.fabric, color: st.color, ok: ['boxq', 'tall'] };
    tagW.querySelector('b').textContent = C.num(st.w); tagH.querySelector('b').textContent = C.num(st.h);
    const al = C.check(win).filter((a) => a.level !== 'note')[0];
    msg.hidden = !al; msg.textContent = '';
    if (al) { msg.append(al.t + '. '); al.fix.slice(0, 1).forEach(([t, patch]) => msg.append(el('button', { type: 'button', class: 'btn btn-s btn-line', text: t, onclick: () => { if (patch.w) inW.value = patch.w; if (patch.h) inH.value = patch.h; read(); } }))); }
    const e = C.est(win);
    what.textContent = `${C.F[st.fabric].name} 겉커튼과 속커튼 한 벌`; sum.textContent = e.missing ? '치수를 넣어 주십시오' : C.won(e.sum);
    $('#pick-n').textContent = `${C.F[st.fabric].name} · ${C.colorOf(st.fabric, st.color)[1]}`;
  }
  function read() { st.w = +inW.value.replace(/\D/g, '') || 0; st.h = +inH.value.replace(/\D/g, '') || 0; price(); if (st.w >= 300 && st.h >= 300) ask(); }
  [inW, inH].forEach((i) => i.addEventListener('input', read));
  $('#mz').addEventListener('submit', (e) => { e.preventDefault(); if (!st.w || !st.h) { (st.w ? inH : inW).focus(); return; } location.href = url('quote/?q=' + encodeURIComponent(C.enc([{ room: '거실', w: st.w, h: st.h, kind: 'set', fabric: st.fabric, color: st.color }]))); });

  // 원단과 색
  function colors() {
    const box = $('#pick-c'); box.textContent = '';
    D.COLORS[st.fabric].forEach((c) => { const i = el('i'); i.style.background = c[3]; box.append(el('button', { type: 'button', 'data-c': c[0], 'aria-pressed': String(c[0] === st.color), 'aria-label': c[1], title: c[1], onclick: () => { st.color = c[0]; colors(); price(); ask(); } }, [i])); });
  }
  $$('#pick .pick-f button').forEach((b) => b.addEventListener('click', () => { st.fabric = b.dataset.f; st.color = D.COLORS[st.fabric][0][0]; $$('#pick .pick-f button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); colors(); price(); ask(); }));

  // 끌어서 여닫기. 가운데 쪽으로 끌면 닫히고 바깥으로 끌면 열린다
  let drag = null;
  const setOpen = (v) => { st.open = Math.max(0, Math.min(1, v)); room.classList.add('is-used'); ask(); };
  room.addEventListener('pointerdown', (e) => { if (!L || e.button > 0) return; const box = room.getBoundingClientRect(), x = e.clientX - box.left, mid = (L.span0 + L.span1) / 2; drag = { x: e.clientX, open: st.open, dir: x >= mid ? 1 : -1, range: Math.max(40, (L.span1 - L.span0) / 2 * 0.8), moved: false }; });
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 4) return; drag.moved = true; setOpen(drag.open + dx * drag.dir / drag.range); });
  let dragged = 0;
  addEventListener('pointerup', () => { if (drag && drag.moved) dragged = Date.now(); drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  pull.addEventListener('keydown', (e) => { const k = { ArrowLeft: -0.08, ArrowDown: -0.08, ArrowRight: 0.08, ArrowUp: 0.08 }[e.key]; if (k) { e.preventDefault(); setOpen(st.open + k); } else if (e.key === 'Home') { e.preventDefault(); setOpen(0); } else if (e.key === 'End') { e.preventDefault(); setOpen(1); } });
  // 끌고 난 뒤 손을 떼며 생기는 click 은 여닫기로 치지 않는다
  pull.addEventListener('click', () => { if (Date.now() - dragged < 400) return; setOpen(st.open > 0.4 ? 0 : 0.8); });

  new ResizeObserver(ask).observe(room);
  price(); draw();
  // 여는 움직임: 닫힌 커튼이 한 번 열린다
  if (!reduce) { const t0 = performance.now(), from = st.open, to = 0.72, dur = 1300; const step = (t) => { if (room.classList.contains('is-used')) return; const p = Math.min(1, (t - t0 - 250) / dur); if (p > 0) { st.open = from + (to - from) * (1 - Math.pow(1 - p, 3)); draw(); } if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  // 주소에 치수가 있으면 그 치수로 연다 (?w=3600&h=1400)
  const qs = new URLSearchParams(location.search); if (+qs.get('w') && +qs.get('h')) { inW.value = +qs.get('w'); inH.value = +qs.get('h'); read(); }
  window.CWH = { set(w, h) { inW.value = w; inH.value = h; read(); st.open = 0.72; draw(); } };
})();
