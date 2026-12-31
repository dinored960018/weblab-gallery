// 빈방 — 첫 화면: 띠의 짐 고르기와 장면 넘기기.
(function () {
  'use strict';
  const { $, $$, store, reduced } = BBS, D = BBD, B = BB;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ── 첫 화면 띠: 짐을 고르면 방과 값이 바뀐다 ──
  const chips = $$('.chip'), tag = $('#h-tag');
  let lastRoom = null;
  function picked() { const items = {}; for (const c of chips) if (c.getAttribute('aria-pressed') === 'true') for (const [id, q] of Object.entries(D.QUICK.find((x) => x.id === c.dataset.q).items)) items[id] = (items[id] || 0) + q; return items; }
  function paint() {
    const items = picked(), n = Object.keys(items).length;
    const q = n ? B.quote({ items, months: 1 }) : null, r = q && q.ok ? q.room : D.ROOMS[0], v = B.vacant(r.id);
    $('#h-say').textContent = !n ? '짐을 골라 주십시오' : `${r.name}${BBS.josa(r.name, '이면', '면')} 됩니다 · ${v.length ? '오늘 입실' : '지금은 만실'}`;
    $('#h-price').textContent = !n ? `빈방 ${B.vacantAll()}개` : `월 ${B.won(q.monthly)}`;
    $('#h-no').textContent = (v[0] ? v[0].no : D.UNITS[r.id][0].no) + '호'; $('#h-size').textContent = r.name; $('#h-vac').textContent = v.length ? '● 비어 있음' : '● 만실';
    if (lastRoom && lastRoom !== r.id && !reduced) { tag.classList.remove('bump'); void tag.offsetWidth; tag.classList.add('bump'); }
    lastRoom = r.id;
  }
  for (const c of chips) c.addEventListener('click', () => { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); paint(); });
  $('#h-go').addEventListener('click', () => { const items = picked(); if (Object.keys(items).length) store.set('bb-pick', { items, months: 1, from: '첫 화면' }); });
  paint();

  // ── 장면 ──
  if (reduced) return; // 움직임을 줄이라는 설정이면 장면을 붙잡지 않고 차례로 다 보인다
  document.documentElement.classList.add('js-scenes');
  const wide = matchMedia('(min-width: 701px)');
  const set = (node, k, v) => { if (node.__v === undefined) node.__v = {}; if (node.__v[k] !== v) { node.__v[k] = v; node.style.setProperty(k, v); } };
  const on = (list, i) => list.forEach((n, k) => n.classList.toggle('is-on', k === i));
  // 붙잡힌 구간에서 0~1. early 를 주면 화면에 들어오기 시작할 때부터 센다
  function prog(sec, early) { const r = sec.getBoundingClientRect(), vh = innerHeight, lead = (early || 0) * vh, total = r.height - vh + lead; return total > 0 ? clamp((lead - r.top) / total, 0, 1) : 0; }

  const fill = $('#fill'), fbox = $('.fill-box', fill), its = $$('.it', fill), fsteps = $$('.fs', fill), fdots = $$('.fill-dots i', fill);
  const START = [0.02, 0.2, 0.42, 0.64], SWITCH = [0.27, 0.49, 0.71], BOX = [0.68, 0.8, 0.92, 1.04]; // 짐이 먼저 들어오고, 다 놓이면 글과 상자가 바뀐다
  const hall = $('#hall'), hallPh = $('.hall-ph', hall), lamps = $$('.hb-row li.v', hall);
  const film = $('#how'), track = $('#film-track'), filmN = $('#film-n'), filmImgs = $$('.film-ph img', film), filmCells = $$('.film-cell', film);
  const ban = $('#ban'), bns = $$('.bn', ban), bidx = $$('.ban-idx i', ban);
  const gain = $('#gain'), gainPh = $('#gain-ph');
  const come = $('#come'), comePh = $('.come-ph', come);
  const end = $('#end'), endArt = $('.end-art', end);

  function frame() {
    ticking = false;
    // 2. 짐이 든다
    let p = prog(fill, 0.5);
    const per = {}; // 단계마다 몇 번째 짐인지
    for (const it of its) { const s = +it.dataset.s, k = per[s] = (per[s] || 0) + 1; set(it, '--p', clamp((p - START[s] - (k - 1) * 0.018) / 0.07, 0, 1).toFixed(3)); }
    const stage = SWITCH.filter((t) => p >= t).length; on(fsteps, stage); on(fdots, stage); set(fbox, '--bs', BOX[stage]);
    // 3. 호수판에 불이 켜진다
    p = prog(hall, 0.6); set(hallPh, '--z', (1.14 - 0.14 * p).toFixed(3));
    const lit = Math.round(clamp(p / 0.55, 0, 1) * lamps.length); lamps.forEach((l, i) => l.classList.toggle('lit', i < lit));
    // 5. 맡기는 법이 옆으로 넘어간다
    if (wide.matches) { p = prog(film); const x = p * (filmImgs.length - 1); set(track, '--x', x.toFixed(3)); filmN.textContent = String(Math.round(x) + 1); filmCells.forEach((c, i) => set(c, '--sx', ((x - i) * 3).toFixed(2))); }
    // 6. 안 받는 손님에 줄을 긋는다
    p = prog(ban); const bi = Math.min(bns.length - 1, Math.floor(p * bns.length)), k = p * bns.length - bi;
    on(bns, bi); bidx.forEach((n, i) => { n.classList.toggle('is-on', i === bi); n.classList.toggle('is-done', i < bi); });
    bns.forEach((n, i) => set(n, '--k', i < bi ? '1' : i === bi ? clamp((k - 0.15) / 0.5, 0, 1).toFixed(3) : '0'));
    // 7. 방문이 열린다
    p = prog(gain, 0.3); const o = 1 - clamp(p / 0.8, 0, 1), m = wide.matches;
    set(gainPh, '--ct', (m ? 16 : 12) * o + '%'); set(gainPh, '--cr', (m ? 9 : 8) * o + '%'); set(gainPh, '--cb', (m ? 16 : 44) * o + '%'); set(gainPh, '--cl', (m ? 54 : 8) * o + '%'); set(gainPh, '--gz', (1 + 0.12 * o).toFixed(3));
    // 8 · 9. 골목 사진과 상자가 스크롤만큼 움직인다
    const cr = come.getBoundingClientRect(); set(comePh, '--cy', clamp((cr.top / innerHeight) * 5, -5, 5).toFixed(2));
    const er = end.getBoundingClientRect(), ep = clamp(1 - er.top / innerHeight, 0, 1); set(endArt, '--es', (0.86 + 0.14 * ep).toFixed(3)); set(endArt, '--er', ((1 - ep) * -5).toFixed(2));
  }
  let ticking = false;
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
})();
