// 사람정류장 홈 — 버스 안과 자리 배치도.
// Codrops SeatPreview(https://github.com/codrops/SeatPreview)의 js/main.js 를 버스 안으로 옮겨 다시 썼다. 조건은 about/LICENSE-template.txt.
// 카메라 식(방을 옮기고 돌리는 순서, 앞줄일수록 더 돌리는 셈)은 원본을 따르고, 방의 치수와 줄은 차마다 새로 짠다.
(function () {
  'use strict';
  const C = window.SJC, T = window.SJT, { Q, $, $$, calm } = T;
  // 차 안 치수(px). 앞뒤 간격(pitch)은 data.mjs 의 앞뒤 80 · 96 · 74cm 비율을 따른다
  const CABIN = {
    big: { rows: 10, left: 2, right: 2, back: 5, seat: 250, pitch: 240 },
    lux: { rows: 8, left: 2, right: 1, back: 4, seat: 320, pitch: 288 },
    mini: { rows: 5, left: 2, right: 2, back: 4, seat: 250, pitch: 222 },
  };
  const ROOM = { x: 1400, y: 1080 }, SEAT_H = 540, SIDE = 60, FRONT = 940, REAR = 560, PERSPECTIVE = 2000, EYE = 150, LOOKUP = 1.2;
  const FIT = { x: 1920, y: 1000 }; // 원본 방의 크기. 첫 화면 카드가 원본과 같은 비율로 서게 한다
  const TILT = { x: 20, y: 38 };
  const body = document.body, band = $('.band'), container = $('.container'), room = $('.cube'), cabin = $('.cabin'), side = $('.side'), plan = $('.plan'), quote = $('.quote'), rowsMini = $('.rows--mini'), trip = $('.trip'),
    screen = $('.screen'), coach = $('.shot--coach'), road = Object.assign(new Image(), { className: 'shot shot--road', alt: '' }), intro = $('.intro'), seatsCtrl = $('.action--seats'), tiltCtrl = $('.action--lookaround'),
    who = $('#who'), whoNo = $('.who__no'), whoState = $('.who__state'), nos = $('.plan__no'), small = matchMedia('(max-width: 50em), (max-height: 38em)');
  let kind = '', busNo = 1, count = 1, driver, seats = [], depth = 3000, tilt = false, frame = 0, inside = false, cur = null, fit = .75, view = null;

  const el = (tag, cls, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); return e; };
  const lineEq = (y2, y1, x2, x1, v) => { const m = (y2 - y1) / (x2 - x1); return m * v + y1 - m * x1; };
  const overview = () => ({ x: 0, y: ROOM.y / 3.5, z: 0, rx: -13, ry: 0 });
  // 첫 화면. 카드 가운데가 위 메뉴와 아래 예매 줄 사이의 한가운데에 온다
  const poster = () => ({ x: 0, y: small.matches ? 90 : 90 - (trip.offsetHeight + 40 - 64) / 2 / (1.176 * fit), z: depth - 1700, rx: 0, ry: 0 });

  // ── 버스 안과 자리 배치도를 같은 목록에서 만든다
  function layout(k) {
    const c = CABIN[k], list = []; let no = 0;
    const aisle = ROOM.x - SIDE * 2 - c.seat * (c.left + c.right);
    for (let r = 0; r < c.rows; r++) {
      for (let i = 0; i < c.left; i++) list.push({ no: ++no, r, col: i + 1, x: SIDE + i * c.seat, w: c.seat, win: i === 0 });
      for (let i = 0; i < c.right; i++) list.push({ no: ++no, r, col: c.left + 2 + i, x: SIDE + c.left * c.seat + aisle + i * c.seat, w: c.seat, win: i === c.right - 1 });
    }
    const bw = (ROOM.x - SIDE * 2) / c.back;
    for (let i = 0; i < c.back; i++) list.push({ no: ++no, r: c.rows, col: 0, x: SIDE + i * bw, w: bw, win: i === 0 || i === c.back - 1 });
    return { c, list };
  }
  function build(k) {
    const { c, list } = layout(k);
    depth = FRONT + c.rows * c.pitch + REAR;
    room.style.setProperty('--z', depth + 'px');
    cabin.replaceChildren();
    const L = el('div', 'cube__side cube__side--left dress'), R = el('div', 'cube__side cube__side--right dress'), T = el('div', 'cube__side cube__side--top dress'), B = el('div', 'cube__side cube__side--bottom dress');
    const door = el('i', 'door'); R.append(door);
    const dash = el('div', 'dash dress'), drv = el('div', 'seat seat--driver dress');
    const dc = el('b', 'cover'), dl = el('span'); dl.textContent = '기사'; dc.append(dl); drv.append(dc); driver = { r: -1, z: 90 - depth, big: drv, label: dl };
    cabin.append(L, R, T, B, dash, drv);
    rowsMini.replaceChildren(); rowsMini.dataset.kind = k;
    const lines = [];
    seats = list.map((s) => {
      const z = -(depth - FRONT - s.r * c.pitch);
      const big = el('div', `seat dress ${s.w > 285 ? 'seat--wide' : ''}`, { width: s.w + 'px', transform: `translate3d(${s.x}px, 0, ${z}px)` });
      const cover = el('b', 'cover'), label = el('span'); cover.append(label); big.append(cover); cabin.append(big);
      if (!lines[s.r]) { lines[s.r] = el('div', 'row' + (s.r === c.rows ? ' row--back' : '')); rowsMini.append(lines[s.r]); }
      const b = el('button', 'row__seat'); b.type = 'button'; b.textContent = s.no; b.tabIndex = -1; if (s.col) b.style.gridColumn = s.col; lines[s.r].append(b);
      return { ...s, z, cx: s.x + s.w / 2, big, cover, label, b };
    });
    seats[0].b.tabIndex = 0;
  }
  // 앞 유리의 길은 첫 화면이 다 뜬 뒤에 받는다
  addEventListener('load', () => { road.src = 'assets/img/road.jpg'; coach.after(road); });
  const id = (s) => `${busNo}-${s.no}`;
  // 버스가 바뀌어 없어진 자리의 이름은 앞쪽 빈자리로 옮긴다
  function reseat() {
    const cap = C.F[kind].seats, N = T.names, out = Object.keys(N).filter((k) => { const [b, n] = k.split('-').map(Number); return b > count || n > cap; });
    if (!out.length) return;
    const free = []; for (let b = 1; b <= count; b++) for (let n = 1; n <= cap; n++) if (!N[`${b}-${n}`]) free.push(`${b}-${n}`);
    for (const k of out) { const v = N[k]; delete N[k]; if (free.length) N[free.shift()] = v; }
    T.saveNames();
  }
  // 일정이 바뀌면 버스를 맞춘다
  function sync(e) {
    const change = e.kind !== kind || e.count !== count;
    if (change) {
      const rebuild = e.kind !== kind; kind = e.kind; count = e.count; busNo = Math.min(busNo, count); reseat();
      if (rebuild) { stopTilt(); cur = null; build(kind); view = inside ? overview() : poster(); room.style.transition = 'none'; apply(view); requestAnimationFrame(() => legible()); }
      nos.hidden = count < 2; nos.replaceChildren();
      for (let i = 1; i <= count && count > 1; i++) nos.append(T.btn('', `${i}호차`, () => { busNo = i; cur = null; nosPaint(); paint(); if (inside) move(overview(), 600, 'ease'); }));
      nosPaint();
    }
    $('.plan__title').textContent = `${e.f.name} 좌석 배치`; paint(e);
  }
  function nosPaint() { [...nos.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === busNo))); }
  function paint(e = T.est()) {
    const N = T.names;
    for (const s of seats) {
      const on = cur === s, name = N[id(s)] || '';
      s.b.classList.toggle('row__seat--selected', on); s.b.classList.toggle('row__seat--named', !on && !!name);
      s.big.classList.toggle('is-picked', on); s.big.classList.toggle('is-named', !on && !!name);
      s.b.setAttribute('aria-pressed', String(on));
      s.b.setAttribute('aria-label', `${s.no}번 자리, ${s.win ? '창가' : '통로'}, ${name || '빈자리'}`);
      s.label.textContent = name || s.no; s.cover.classList.toggle('is-name', !!name);
    }
    who.disabled = !cur; whoNo.textContent = cur ? cur.no : ''; if (document.activeElement !== who || !cur) who.value = cur ? N[id(cur)] || '' : '';
    who.placeholder = cur ? '이름' : '자리를 먼저 선택해 주십시오';
    const n = Object.keys(N).length;
    whoState.textContent = T.sample ? '표시된 이름은 예시입니다. 이름을 입력하면 지워집니다.' : n > Q.n ? `${Q.n}명보다 ${n - Q.n}명 많습니다. 인원을 수정해 주십시오.` : n === Q.n ? `${Q.n}명 모두 입력했습니다.` : `${Q.n}명 중 ${n}명을 입력했습니다.`;
  }

  // ── 카메라
  function apply(t) { room.style.transform = `translate3d(0,0,${PERSPECTIVE}px) rotate3d(1,0,0,${t.rx}deg) rotate3d(0,1,0,${t.ry}deg) translate3d(${t.x}px, ${t.y}px, ${t.z}px)`; }
  function move(t, ms, ease, done) {
    view = t;
    if (calm.matches) { container.classList.add('container--faded'); setTimeout(() => { room.style.transition = 'none'; apply(t); legible(); container.classList.remove('container--faded'); done && done(); }, 300); return; }
    legible(t); room.style.transition = `transform ${ms}ms ${ease}`; apply(t);
    clearTimeout(move.t); move.t = setTimeout(() => { room.style.transition = 'none'; legible(); done && done(); }, ms + 40);
  }
  // 앞사람 의자나 화면 끝에 잘려 반쪽만 보일 글자는 감춘다. to 를 주면 그 자리에 가 있을 때를 미리 잰다
  function legible(to) {
    if (!inside) return;
    const old = room.style.transform, B = band.getBoundingClientRect(); let from = null;
    if (to) { from = getComputedStyle(room).transform; room.style.transition = 'none'; apply(to); }
    const R = small.matches ? { l: B.left, r: B.right, t: B.top, b: B.bottom } : { l: 0, r: innerWidth - side.offsetWidth, t: 64, b: trip.getBoundingClientRect().top - 12 };
    const M = [...seats, driver].map((s) => ({ s, t: s.label.getBoundingClientRect(), c: s.big.getBoundingClientRect() }));
    const near = to ? to.z : view.z;
    for (const m of M) {
      const t = m.t; let ok = t.left > R.l && t.right < R.r && t.top > R.t && t.bottom < R.b && t.width > 0 && t.width < innerWidth;
      if (ok) for (const o of M) if (o.s.r > m.s.r && o.s.z + near < 0 && o.c.left + 6 < t.right && o.c.right - 6 > t.left && o.c.top < t.bottom + t.height * .1) { ok = false; break; }
      m.s.label.classList.toggle('is-cut', !ok);
    }
    if (to) { room.style.transform = from === 'none' ? old : from; void room.offsetWidth; }
  }
  function scale() {
    const w = innerWidth, h = innerHeight;
    // 넓은 화면은 원본의 셈, 좁은 화면은 카드가 띠를 꽉 채운다. 첫 화면은 예매 줄을 가리지 않는 크기까지만 키운다
    fit = small.matches ? band.clientWidth / (1280 * PERSPECTIVE / 1700) : inside ? Math.min(w / FIT.x, h / FIT.y) : Math.min(w / FIT.x, (h - 64 - trip.offsetHeight - 72) / 847);
    container.style.setProperty('--fit', fit);
    side.style.setProperty('--bar', trip.offsetHeight + 'px'); body.style.setProperty('--bar', trip.offsetHeight + 40 + 'px');
  }
  // 멈춰 있는 첫 화면 카드는 변환 없이 놓는다. 3D 층에 있으면 글자와 사진이 한 번 그린 뒤 늘고 줄어 흐려진다.
  // 같은 자리와 크기를 재서 화소에 맞춰 놓고, 카메라가 움직이기 바로 앞에 3D 층으로 돌려놓는다
  function rest() {
    body.classList.remove('is-rest'); const r = screen.getBoundingClientRect(), b = container.parentElement.getBoundingClientRect(), w = Math.round(r.width);
    const set = (k, v) => container.style.setProperty(k, v);
    set('--rest-x', Math.round(r.left - b.left) + 'px'); set('--rest-y', Math.round(r.top - b.top) + 'px'); set('--rest-k', w / screen.offsetWidth);
    body.classList.add('is-rest');
  }
  function leaveRest() { if (body.classList.contains('is-rest')) { body.classList.remove('is-rest'); void room.offsetWidth; } }
  function toSeat(s) {
    stopTilt();
    const tx = ROOM.x / 2 - s.cx, ty = SEAT_H + EYE - ROOM.y / 2, tz = -s.z + 84,
      cy = screen.offsetTop + screen.offsetHeight / 2,
      rx = Math.atan2(ROOM.y / 2 - ty - cy, Math.hypot(tx, depth - tz)) * 180 / Math.PI + LOOKUP, // LOOKUP: 앞 의자가 아래 3분의 1을 넘지 않게 조금 올려다본다
      near = depth - FRONT, far = near - CABIN[kind].rows * CABIN[kind].pitch,
      ry = lineEq(lineEq(0, 16, 0, ROOM.x / 2, tx), lineEq(0, 44, 0, ROOM.x / 2, tx), far, near, -s.z);
    move({ x: tx, y: ty, z: tz, rx, ry }, 1000, 'cubic-bezier(.7,0,.3,1)');
  }
  function enter(after) {
    if (inside) { after && after(); return; }
    leaveRest(); inside = true; body.classList.add('is-inside'); T.plans(false);
    intro.classList.remove('intro--shown'); if (!small.matches) intro.inert = true;
    side.classList.add('side--shown'); coach.classList.remove('is-on'); road.classList.add('is-on'); scale();
    if (!small.matches && quote.hidden) seats[0].b.focus({ preventScroll: true });
    move(overview(), 1500, 'ease', () => { tiltCtrl.classList.add('action--shown'); tiltCtrl.inert = false; after && after(); });
  }
  // 오른쪽 칸은 자리와 견적을 번갈아 보인다
  const top = (e) => { if (small.matches) e.scrollIntoView({ behavior: calm.matches || T.demo ? 'auto' : 'smooth', block: 'start' }); };
  T.room = {
    enter, seat: (no) => { const s = seats.find((x) => x.no === no); if (s) pick(s); }, inside: () => inside,
    quote(where) {
      plan.hidden = true; quote.hidden = false; body.classList.add('is-quote'); enter(); T.render();
      const t = where === 'hand' ? $('#hand') : where === 'watch' ? $('#q-watch') : null;
      if (t) t.scrollIntoView({ block: 'start' }); else { side.scrollTop = 0; top(side); }
      setTimeout(legible, 420);
      (where === 'hand' ? $('#h-name') : $('#quote-h')).focus({ preventScroll: true });
    },
    plan() { quote.hidden = true; plan.hidden = false; body.classList.remove('is-quote'); side.scrollTop = 0; top(side); setTimeout(legible, 420); $('.plan .action--buy').focus({ preventScroll: true }); },
  };
  $('.plan .action--buy').addEventListener('click', () => T.room.quote());
  $('#q-back').addEventListener('click', () => T.room.plan());
  $('#watch').addEventListener('click', () => T.room.quote('watch'));

  // ── 자리 고르기
  function tabSeat(s) { for (const x of seats) x.b.tabIndex = x === s ? 0 : -1; }
  function pick(s) {
    tabSeat(s);
    if (cur === s) { cur = null; paint(); stopTilt(); move(overview(), 1000, 'cubic-bezier(.7,0,.3,1)'); return; }
    cur = s; paint(); who.value = T.names[id(s)] || '';
    if (inside) toSeat(s); else enter(() => toSeat(s));
  }
  rowsMini.addEventListener('click', (ev) => { const s = seats.find((x) => x.b === ev.target); if (s) pick(s); });
  rowsMini.addEventListener('keydown', (ev) => {
    const s = seats.find((x) => x.b === ev.target), i = seats.indexOf(s); if (!s) return;
    let n = null;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { n = seats[i + (ev.key === 'ArrowLeft' ? -1 : 1)]; if (n && n.r !== s.r) n = null; }
    else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { const row = seats.filter((x) => x.r === s.r + (ev.key === 'ArrowUp' ? -1 : 1)); n = row.sort((a, b) => Math.abs(a.cx - s.cx) - Math.abs(b.cx - s.cx))[0]; }
    else return;
    ev.preventDefault(); if (n) { tabSeat(n); n.b.focus(); }
  });
  who.addEventListener('input', () => {
    if (!cur) return; const v = who.value.trim(), k = id(cur);
    if (T.sample) { T.sample = false; T.names = {}; } // 예시 이름은 첫 이름을 적을 때 지운다
    if (v) T.names[k] = v; else delete T.names[k];
    T.saveNames(); T.render(); legible();
  });
  // 엔터를 누르면 다음 빈자리로 옮겨 앉는다
  $('.who').addEventListener('submit', (ev) => { ev.preventDefault(); if (!cur || !T.names[id(cur)]) return; const i = seats.indexOf(cur), n = [...seats.slice(i + 1), ...seats.slice(0, i)].find((s) => !T.names[id(s)]); if (n) { pick(n); who.focus(); } });

  // ── 둘러보기: 마우스(손가락)를 따라 고개를 돌린다
  function stopTilt() { tilt = false; tiltCtrl.setAttribute('aria-pressed', 'false'); }
  tiltCtrl.addEventListener('click', () => { tilt = !tilt; tiltCtrl.setAttribute('aria-pressed', String(tilt)); if (!tilt) move(view, 400, 'ease'); });
  document.addEventListener('pointermove', (ev) => {
    if (!tilt || frame) return; const x = ev.clientX, y = ev.clientY;
    frame = requestAnimationFrame(() => { frame = 0; if (!tilt) return; const r = band.getBoundingClientRect(), px = Math.max(-1, Math.min(1, 2 * (x - r.left) / r.width - 1)), py = Math.max(-1, Math.min(1, 2 * (y - r.top) / r.height - 1)); room.style.transition = 'none'; apply({ ...view, rx: view.rx - TILT.x * py, ry: view.ry + TILT.y * px }); legible(); });
  });
  document.addEventListener('keydown', (ev) => { // 둘러보기가 켜져 있으면 화살표로도 돌린다
    if (!tilt || document.activeElement !== tiltCtrl) return; const d = { ArrowLeft: [0, -8], ArrowRight: [0, 8], ArrowUp: [5, 0], ArrowDown: [-5, 0] }[ev.key]; if (!d) return;
    ev.preventDefault(); keyTilt.x = Math.max(-TILT.x, Math.min(TILT.x, keyTilt.x + d[0])); keyTilt.y = Math.max(-TILT.y, Math.min(TILT.y, keyTilt.y + d[1])); apply({ ...view, rx: view.rx + keyTilt.x, ry: view.ry + keyTilt.y }); legible();
  });
  const keyTilt = { x: 0, y: 0 };

  // 좁은 화면에서는 이름 칸과 단추 칸을 사진 밖 아래로 내려 글자를 제 크기로 읽게 한다
  function place() {
    if (small.matches) { band.after(intro); intro.inert = false; } else { screen.append(intro); intro.inert = inside; }
    scale();
  }
  seatsCtrl.addEventListener('click', () => { enter(); if (small.matches) side.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); });
  function refit() { scale(); view = inside && cur ? view : inside ? overview() : poster(); room.style.transition = 'none'; apply(view); legible(); if (!inside) rest(); }
  small.addEventListener('change', () => { place(); refit(); });
  let rf = 0; window.addEventListener('resize', () => { cancelAnimationFrame(rf); rf = requestAnimationFrame(refit); });

  T.subs.push(sync); T.start(); place();
  view = poster(); apply(view); rest();
  document.fonts.ready.then(() => { if (!inside) refit(); });
  const show = () => body.classList.remove('loading');
  coach.decode().catch(() => {}).then(show); setTimeout(show, 2500);
  if (/[?&]step=quote/.test(location.search) || location.hash === '#handoff') T.room.quote(location.hash === '#handoff' ? 'hand' : ''); // 옛 견적 주소
})();
