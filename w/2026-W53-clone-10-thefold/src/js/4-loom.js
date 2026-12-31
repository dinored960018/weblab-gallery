/* The loom: every scene in the dark. A length of cloth comes down a back wall, runs over a deck and hangs in front.
   Planes are plain elements in CSS 3D; what hangs on them is cloned from the live page. */
const P3 = 1300, RAD = 46;
const stockroom = el('div', 'stockroom'); stockroom.setAttribute('aria-hidden', 'true'); stockroom.inert = true; D.body.append(stockroom);
const copyOf = (node) => { const n = node.cloneNode(true), a = $$('canvas', node), b = $$('canvas', n); a.forEach((c, i) => { if (!c.width || !c.height) return; b[i].width = c.width; b[i].height = c.height; b[i].getContext('2d').drawImage(c, 0, 0); }); for (const x of $$('[id]', n)) x.removeAttribute('id'); n.removeAttribute('id'); for (const x of $$('.inking', n)) x.className = ''; for (const x of $$('.endkeys,.snip,.pair,.note', n)) x.remove(); return demote(n); };
const Loom = {
  stage: null, kind: '',
  open(kind) {
    this.clear(); const s = el('div', `loom loom--${kind}`); s.setAttribute('aria-hidden', 'true'); s.inert = true; const cam = el('div', 'loom__cam'); s.append(cam, el('div', 'loom__glow')); D.body.insertBefore(s, slug); this.stage = { s, cam, glow: s.lastChild, W: vw(), H: vh() }; this.kind = kind; H.dataset.loom = kind; return this.stage;
  },
  clear() { if (this.stage) this.stage.s.remove(); this.stage = null; this.kind = ''; delete H.dataset.loom; delete H.dataset.intro; Roll.say = ''; },
  /* e gives either the eye (x y z) or what it looks at (tx ty tz) and how far off it stands (d) */
  cam(e) { const { cam, W, H: h } = this.stage; if (e.d) { const a = (e.rx || 0) * rad, b = (e.ry || 0) * rad; e = { ...e, x: e.tx - e.d * Math.cos(a) * Math.sin(b), y: e.ty + e.d * Math.sin(a), z: e.tz + e.d * Math.cos(a) * Math.cos(b) }; } cam.style.transform = `translate3d(${W / 2}px,${h / 2}px,${P3}px) rotateZ(${e.rz || 0}deg) rotateX(${e.rx || 0}deg) rotateY(${e.ry || 0}deg) translate3d(${-e.x}px,${-e.y}px,${-e.z}px)`; },
  flat(y = 0, z = 0) { const { W, H: h } = this.stage; return { x: W / 2, y: y + h / 2, z: P3 + z, rx: 0, ry: 0, rz: 0 }; },
  near(y = 0, z = 0) { const { W, H: h } = this.stage; return { tx: W / 2, ty: y + h / 2, tz: z, d: P3, rx: 0, ry: 0, rz: 0 }; },
  mix(a, b, t) { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; },
  plane(h, tf, origin = '0 0') { const p = el('div', 'loom__plane'), st = el('div', 'loom__strip'), dk = el('div', 'loom__dark'); p.append(st, dk); Object.assign(p.style, { height: h + 'px', width: this.stage.W + 'px', transform: tf, transformOrigin: origin }); this.stage.cam.append(p); return { p, st, dk, h }; },
  bar(w, h, x, y, z, cls = 'loom__roll') { const b = el('div', cls); Object.assign(b.style, { width: w + 'px', height: h + 'px', left: 0, transform: `translate3d(${x}px,${y}px,${z}px)` }); this.stage.cam.append(b); return b; },
  /* back wall, roller, deck, roller, front */
  path({ front, deck, back }) {
    const { W } = this.stage, R = RAD, o = { L: deck, bends: [] }; const warp = this.bar(W, back, 0, -2 * R - back * 1.55, -R - deck * .55, 'loom__warp');
    o.back = this.plane(back, `translate3d(0,${-2 * R - back}px,${-2 * R - deck}px)`); o.deck = this.plane(deck, `translate3d(0,${-R - deck}px,${-R}px) rotateX(90deg)`, '0 100%'); o.front = this.plane(front, 'none');
    const arc = R * Math.PI / 2 / 4 + 1.5; for (let i = 0; i < 4; i++) { const a = (i + .5) * 22.5; const add = (y, z, r, shade, off) => { const b = el('div', 'loom__bend'), st = el('div', 'loom__strip'); b.append(st); o.bends.push({ p: b, st, h: arc, off }); Object.assign(b.style, { height: arc + 'px', width: W + 'px', transform: `translate3d(0,${y - arc / 2}px,${z}px) rotateX(${r}deg)` }); const dk = el('div', 'loom__dark'); dk.style.opacity = `calc(1 - ${shade.toFixed(2)}*var(--lit,1))`; b.append(dk); this.stage.cam.append(b); /* close up, Chrome drops the far side of a long thin tilted layer: short lengths lie under it */ for (let k = 0; k < 6; k++) { const u = el('div', 'loom__bend loom__bend--under'); Object.assign(u.style, { height: arc + 'px', width: W / 6 + 1 + 'px', left: k * W / 6 + 'px', transform: `translate3d(0,${y - arc / 2}px,${z - .8}px) rotateX(${r}deg)` }); u.append(dk.cloneNode()); this.stage.cam.append(u); } };
      add(-R * Math.sin(a * rad), -R + R * Math.cos(a * rad), a, .72 + .28 * Math.cos((a - 40) * rad), (i + 1) * (arc - 1.5)); add(-2 * R + R * Math.cos((90 - a) * rad) * 1, -2 * R - deck + R * (1 - Math.sin((90 - a) * rad)), a, .5 + .3 * (a / 90), deck + (8 - i) * (arc - 1.5)); }
    const wide = W * 1.14; for (const x of [-W * .07, W * 1.002]) this.bar(W * .068, R * 1.9, x, -R * .98, -R * 1.9); this.bar(wide, R * 1.3, -W * .07, -2 * R - R * .7, -R - deck + 4);
    if (W > 767) for (const x of [-W * .11, W * 1.075]) { this.bar(W * .035, 2600, x, -1500, -R * 2, 'loom__post'); this.bar(W * .035, 2600, x, -1700, -deck, 'loom__post'); }
    o.warp = warp; o.deck.dk.style.background = 'linear-gradient(#000c,#0000 70%)'; o.deck.dk.style.opacity = 1; o.back.dk.style.opacity = .55; return o;
  },
  /* a page drawn off stage, with its pictures printed, cut to L */
  stock(id, L, joined) {
    const v = make(id); stockroom.style.width = vw() + 'px'; stockroom.append(v); for (const n of $$('[data-today]', v)) n.textContent = DATE; fit(v); if (id === 'puzzles') for (const f of mounts) f(v); for (const c of $$('canvas[data-ht]', v)) { c.ht = { t: c.dataset.ht === 'bolt' ? .3 : .5 }; if (c.offsetTop < L * 1.5) Halftone.paint(c); }
    const cut = el('div', 'loom__cut'); cut.style.height = L + 'px'; const smear = this.smear(v, L); this.trim(v, 0, L); if (joined) { cut.append(el('i')); cut.firstChild.hidden = true; } cut.append(v); v.style.position = 'relative'; return { cut, smear, head: joined ? $(':scope>.cutline', v).offsetHeight : 0 };
  },
  trim(v, a, b) { const t = v.getBoundingClientRect().top; for (const n of $$('.sheet>*,.band>*', v)) { const r = n.getBoundingClientRect(); if (r.top - t > b + 40) n.remove(); } },
  /* what is on screen now, as a sheet L high */
  shot(L, from = 0) { const cut = el('div', 'loom__cut'); cut.style.height = L + 'px'; for (const v of views()) { const r = v.getBoundingClientRect(); if (r.bottom < from || r.top > from + L) continue; Halftone.force(v); const c = copyOf(v), box = el('div', 'loom__in'); if (v.previousElementSibling) { box.append(el('i')); box.firstChild.hidden = true; } box.append(c); const run = $(':scope>.run', v); box.style.transform = `translateY(${r.top - from + (run ? run.offsetHeight : 0)}px)`; cut.append(box); } return cut; },
  /* an open shutter: the page averaged along its run */
  smear(v, L) {
    const c = D.createElement('canvas'), W = vw(), g = (c.width = 360, c.height = 64, c.getContext('2d')), t = v.getBoundingClientRect(), k = 360 / W; g.fillStyle = css('--paper'); g.fillRect(0, 0, 360, 64); const ink = css('--ink');
    for (const n of $$('p,.bill,.h1,.h2,.h3,.slab,canvas,.bx__bar,.patch,.numeral,.mast,dt', v)) { const r = n.getBoundingClientRect(), y = r.top - t.top; if (!r.width || y > L) continue; g.globalAlpha = n.matches('.slab,.bx__bar') ? .8 : n.matches('canvas') ? .42 : n.matches('.patch') ? .8 : n.matches('p') ? .28 : .45; const pc = n.matches('.patch') && ['c', 'm', 'y'].find((x) => n.classList.contains('patch--' + x)); g.fillStyle = pc ? css({ c: '--cyan', m: '--magenta', y: '--yellow' }[pc]) : ink; const h = Math.max(2, r.height / L * 64);
      if (n.matches('.slab,canvas,.patch,.bx__bar')) g.fillRect((r.left - t.left) * k, y / L * 64, r.width * k, h); else { const rr = rng(Math.round(r.left + r.top)); for (let x = r.left - t.left; x < r.right - t.left; x += W / 90) if (rr() > .35) g.fillRect(x * k, y / L * 64, W / 130 * k, h); } }
    g.globalAlpha = 1; const s = D.createElement('canvas'); s.width = 360; s.height = 5; const sg = s.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(c, 0, 0, 360, 5); const o = D.createElement('canvas'); o.width = 360; o.height = 1; const og = o.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(s, 0, 0, 360, 1); sg.globalAlpha = .72; sg.drawImage(o, 0, 0, 360, 5); c.height = 64; const g2 = c.getContext('2d'); g2.imageSmoothingEnabled = true; g2.drawImage(s, 0, 0, 360, 64); c.className = 'loom__smear'; return c;
  },
  smearOf(c) { const n = D.createElement('canvas'); n.width = c.width; n.height = c.height; n.className = 'loom__smear'; n.getContext('2d').drawImage(c, 0, 0); return n; },

  /* the opening: 3.6 s */
  async intro() {
    H.dataset.intro = ''; this.open('intro'); H.dataset.intro = ''; const { W, H: h, s } = this.stage; await D.fonts.ready; if (this.kind !== 'intro') return; const L = Math.ceil(h * 1.45), { cut, smear } = this.stock('bolt', L), pt = this.path({ front: L, deck: Math.min(L, h * 1.4), back: h * 1.3 }), sm = [];
    for (const pl of [pt.front, pt.deck, pt.back]) for (let i = 0; i < 2; i++) { const n = copyOf(cut); n.style.position = 'relative'; const m = this.smearOf(smear); n.append(m); sm.push(m); pl.st.append(n); }
    stockroom.replaceChildren(); const S = 9, total = S * L; let done; const end = () => { done = true; };
    const skip = (e) => { if (e.type !== 'keydown' || ['Escape', ' ', 'ArrowDown', 'PageDown', 'Enter'].includes(e.key)) end(); }; const evs = ['wheel', 'touchmove', 'keydown', 'pointerdown']; evs.forEach((t) => addEventListener(t, skip, { passive: true }));
    const A = { x: W * .5, y: -RAD - h * .2, z: 470, rx: -6, ry: -6, rz: 3 }, B = { x: W * .5, y: -h * .2, z: P3 * .95, rx: -24, ry: -4, rz: 1 }, C = this.flat(); let last = 0;
    const run = tween(3600, (k) => {
      if (!this.stage) return; const v = k < .5 ? 1 : 1 - smooth((k - .5) / .46), gone = k < .5 ? k : .5 + (k - .5) - .46 * (((x) => x * x * x - x * x * x * x / 2)(clamp((k - .5) / .46))); const full = .5 + .46 / 2; const c = Math.max(0, (1 - Math.min(gone, full) / full)) * total; last = c;
      const put = (pl, y) => { pl.st.style.transform = `translate3d(0,${-(((y % L) + L) % L)}px,0)`; }; put(pt.front, c); put(pt.deck, c - RAD * 1.57 - pt.deck.h); put(pt.back, c - RAD * 3.14 - pt.deck.h - pt.back.h);
      const bl = clamp(v * 1.25 - .15); for (const m of sm) m.style.opacity = bl.toFixed(3);
      const a = smooth((k - .4) / .28), b = smooth((k - .55) / .4), dr = Math.sin(k * 9) * (1 - b); const e = this.mix(this.mix({ ...A, z: A.z - k * 120, ry: A.ry + k * 6 }, B, a), C, b); e.rz += dr * .5; e.y += dr * 6; this.cam(e);
      pt.front.dk.style.opacity = lerp(.42, 0, b); this.stage.cam.style.setProperty('--lit', lerp(.55, 1, b).toFixed(2)); this.stage.glow.style.opacity = 1 - b; s.style.opacity = clamp(k / .05); Roll.say = k < .5 ? (innerWidth < 1024 ? 'Loom at speed' : 'Loom at speed, 900 picks a minute') : k < .9 ? (Math.round(v * 90) ? `Easing off, ${Math.round(v * 90) * 10} picks a minute` : 'Almost at rest') : 'Still rolled'; Roll.read(); if (done) run.stop();
    });
    await run; evs.forEach((t) => removeEventListener(t, skip)); if (this.kind === 'intro') this.clear(); lastY = scrollY;
  },

  /* page change by link, 1.3 s */
  async turn(id) {
    const { W, H: h } = this.open('turn'), L = Math.ceil(h * 1.4), from = this.shot(L), { cut, smear } = this.stock(id, L), pt = this.path({ front: L, deck: h, back: h }); this.stage.s.classList.add('loom--turn');
    const gap = () => { const n = el('div', 'loom__cut'); n.style.height = L + 'px'; const m = this.smearOf(smear); m.style.opacity = 1; n.append(m); return n; }; const g1 = this.smearOf(smear), g2 = this.smearOf(smear); cut.append(g1); from.append(g2); pt.front.st.append(cut, gap(), gap(), from); pt.deck.st.append(gap(), gap()); pt.back.st.append(gap()); for (const b of pt.bends) b.st.append(gap()); stockroom.replaceChildren(); this.cam(this.near());
    const B = { tx: W * .5, ty: h * .34, tz: 0, d: P3 * 1.34, rx: -12, ry: 11, rz: -1.5 }; let swapped = false;
    await tween(1300, (k) => { if (!this.stage) return; const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, o = Math.sin(Math.PI * clamp(k)) ** .8; this.cam(this.mix(this.near(), B, o)); pt.front.st.style.transform = `translate3d(0,${-(1 - e) * 3 * L}px,0)`; pt.deck.st.style.transform = `translate3d(0,${-(1 - e) * 3 * L % L}px,0)`; g2.style.opacity = clamp(k * 5 - .6); g1.style.opacity = clamp((.84 - k) * 5); pt.front.dk.style.opacity = o * .28; this.stage.glow.style.opacity = o * .8; Roll.say = 'Loom running'; Roll.read(); if (!swapped && k > .5) { swapped = true; const keepStage = this.stage, kd = this.kind; Roll.show(id, true); this.stage = keepStage; this.kind = kd; H.dataset.loom = 'turn'; } });
    if (!swapped) Roll.show(id, true); if (this.kind === 'turn') this.clear();
  },

  /* letting down the front page */
  fold: { d: 0, v: null },
  foldTick(dt) {
    const v = views().find((x) => x.dataset.view === 'bolt'), f = v && $('.fold', v); if (!f || still()) { if (this.kind === 'fold') this.clear(); return; } if (this.kind && this.kind !== 'fold') return;
    const y = f.getBoundingClientRect().top, h = vh(), x = clamp((h - y) / h), F = this.fold; if (this.kind !== 'fold') { if (x <= .002 || x >= .998) { F.d = Math.round(x); return; } F.d = F.d > .5 ? 1 : 0; this.foldOpen(v, f); }
    F.d += (x - F.d) * (1 - Math.exp(-dt * (x < .02 || x > .98 ? 34 : 13))); if ((x <= .002 || x >= .998 || y < -h * .2 || y > h * 1.2) && Math.abs(F.d - x) < .004) { this.clear(); F.d = Math.round(x); return; } const d = F.d, W = this.stage.W, o = Math.sin(Math.PI * d), asp = Math.min(1.6, W / h), s = smooth((d - .07) / .68), th = -180 * .985 * (1 - s);
    const lowT = `rotateX(${th}deg)`; F.low.p.style.transform = lowT; F.lowBack.style.transform = `rotateX(${th}deg) translateZ(-.6px)`; F.low.dk.style.opacity = clamp(.65 * (1 - s) + .1 * o); F.top.dk.style.opacity = .16 * o; const idle = Math.sin(now / 1700) * .7 * o;
    const e = this.near(-y); e.d = P3 * (1 + (.16 + .12 * asp) * o); e.ty += -h * .06 * o; e.ry = 26 * o + idle; e.rx = -9 * o; e.rz = 2 * o; this.cam(e); this.stage.glow.style.opacity = o * .6; Roll.say = d < .5 ? 'Still rolled' : 'Let down';
  },
  foldOpen(v, f) { const { H: h, W } = this.open('fold'), F = this.fold, y = f.getBoundingClientRect().top, top = Math.ceil(h * 1.15), low = Math.ceil(h * 1.45); Halftone.force(v); F.top = this.plane(top, `translate3d(0,${-top}px,0)`); F.top.st.append(this.shot(top, y - top)); const back = el('div', 'loom__plane'); Object.assign(back.style, { height: low + 'px', width: W + 'px', transformOrigin: '0 0', background: 'var(--shade)' }); this.stage.cam.append(back); F.lowBack = back; F.low = this.plane(low, 'none'); F.low.p.style.backfaceVisibility = 'hidden'; F.low.st.append(this.shot(low, y)); this.bar(W * 1.14, RAD * 1.6, -W * .07, -top - RAD * .8, -RAD * 2); },

  /* two long runs between pages, driven by the scroll */
  runNow: null,
  runTick() {
    let r = null; if (!still()) for (const n of $$('.run', roll)) { const b = n.getBoundingClientRect(); if (b.height && b.top < vh() - 1 && b.bottom > 1) { r = n; break; } }
    if (!r) { if (this.kind === 'run') this.clear(); return; } if (this.kind && this.kind !== 'run') return; const b = r.getBoundingClientRect(), h = vh(), t = clamp((h - b.top) / (b.height + h)); if (this.kind !== 'run' || this.runNow !== r) this.runOpen(r);
    const O = this.run, W = this.stage.W, long = r.dataset.run === 'line', D0 = O.deck.h, a = this.near(-2 * RAD - h, -2 * RAD - D0), z = this.near(), m = .4 * t + .6 * smooth(t), o = Math.sin(Math.PI * m), e = this.mix(a, z, m); const sway = long ? Math.sin(m * Math.PI * 2) : o;
    e.d = P3 * (1 + (long ? .3 : .24) * o); e.rx = -(long ? 20 : 23) * o; e.ry = (long ? 20 : -19) * sway; e.rz = (long ? 2 : -2) * sway; this.cam(e); this.stage.glow.style.opacity = o; O.back.dk.style.opacity = clamp(m * 1.6) * .6; O.front.dk.style.opacity = .5 * (1 - smooth(m)); Roll.say = long && t > .5 ? 'Nearly at the edge' : 'On the loom';
  },
  runOpen(r) { const { H: h } = this.open('run'); this.runNow = r; const long = r.dataset.run === 'line', v = r.parentElement, pv = v.previousElementSibling, L = Math.ceil(h * 1.35), O = this.run = this.path({ front: L, deck: h * (long ? 2.6 : 1.5), back: L }), vb = pv.getBoundingClientRect().bottom, m = $(':scope>.margin', v); O.back.st.append(this.shot(L, vb - L)); O.front.st.append(this.shot(L, m.getBoundingClientRect().top)); const cut = $(':scope>.cutline', v); const n = el('div', 'loom__name', `<b>Calamanco</b>`.repeat(long ? 5 : 3)); n.style.height = O.deck.h + 'px'; O.deck.st.append(n); if (cut) O.deck.p.append(el('div')); if (long) for (const z of [.33, .66]) this.bar(this.stage.W * 1.14, RAD * 1.2, -this.stage.W * .07, -RAD * .7, -RAD - O.deck.h * z); },

  /* the loom view: the whole paper hanging in the shed */
  async view() {
    if (this.kind === 'view') { this.leave(); return; } if (this.kind) this.clear(); Contents.set(false); const at = Math.max(0, Roll.index(current)); const { W, H: h, s } = this.open('view'), S = Math.ceil(h * 1.5), O = this.path({ front: S, deck: h * 1.3, back: h * 1.2 }), N = PAGES.length, store = []; Roll.say = 'On the loom'; H.dataset.hold = '';
    const smallW = W < 768; const get = (i) => { i = ((i % N) + N) % N; if (!store[i]) { store[i] = this.stock(PAGES[i].id, S, true); } return store[i]; }; const maps = new Map();
    const fill = (pl, y0) => { const m = maps.get(pl) || maps.set(pl, new Map()).get(pl), a = Math.floor(y0 / S), b = Math.floor((y0 + pl.h - 1) / S); for (const [i, n] of m) if (i < a || i > b) { n.remove(); m.delete(i); } for (let i = a; i <= b; i++) if (!m.has(i)) { const n = copyOf(get(i).cut); n.style.cssText += `;position:absolute;left:0;width:100%;top:${i * S}px`; n.append(Object.assign(el('div'), { style: 'position:absolute;inset:auto 0 0;border-top:1px dashed var(--ink)' })); pl.st.append(n); m.set(i, n); } pl.st.style.transform = `translate3d(0,${-y0}px,0)`; };
    const ui = el('div', 'lv agate', `<div class="lv__h"><b>Loom view</b><span>Pull the cloth up or down. The page nearest you opens with a tap.</span></div><button type="button" class="lv__c">Close <span aria-hidden="true">×</span></button><div class="lv__f"><button type="button" class="lv__p" aria-label="Page before"><span class="hand" aria-hidden="true">☜</span></button><button type="button" class="lv__go"></button><button type="button" class="lv__n" aria-label="Page after"><span class="hand" aria-hidden="true">☞</span></button></div>`); ui.setAttribute('role', 'dialog'); ui.setAttribute('aria-label', 'Loom view'); D.body.insertBefore(ui, slug);
    const head = get(at).head; let c = at * S, want = c, vel = 0, drag = null, open = 0, alive = true; const idx = () => ((Math.round(c / S) % N) + N) % N, go = $('.lv__go', ui); const label = () => { const p = PAGES[idx()], t = `Read ${p.no.toLowerCase()} · ${p.name}`; if (go.dataset.t !== t) { go.dataset.t = t; go.innerHTML = `Read ${p.no.toLowerCase()} · <b>${p.name}</b>`; } };
    const E = { tx: W * .5, ty: h * .36, tz: 0, d: P3 * (smallW ? 1.55 : 1.42), rx: -19, ry: smallW ? 9 : 16, rz: 4 };
    const tick = (dt) => { if (!drag) { c += (want - c) * (1 - Math.exp(-dt * 6)); } else c = want; const y = c + (1 - open) * head; fill(O.front, y); fill(O.deck, y - RAD * 1.57 - O.deck.h); fill(O.back, y - RAD * 3.14 - O.deck.h - O.back.h); for (const b of O.bends) fill(b, y - b.off); this.cam(this.mix(this.near(), { ...E, ry: E.ry + Math.sin(now / 2600) * .6 }, open)); this.stage.glow.style.opacity = open * .7; O.front.dk.style.opacity = open * .12; label(); };
    this.viewTick = tick; tick(0); ticks.add(tick); this.shut = (keepView) => { if (!alive) return; alive = false; ticks.delete(tick); removeEventListener('keydown', key); ui.remove(); stockroom.replaceChildren(); delete H.dataset.hold; if (!keepView) this.clear(); };
    const read = async () => { const p = PAGES[idx()]; want = Math.round(c / S) * S; ui.remove(); await tween(620, (k) => { open = 1 - smooth(k); }); if (p.id !== current || !onRoll) Roll.show(p.id, true); else scrollTo(0, views().find((v) => v.dataset.view === p.id).querySelector('.margin').getBoundingClientRect().top + scrollY); this.shut(); $('[data-loomview]', slug.children[1]).focus({ preventScroll: true }); };
    this.leave = async () => { if (!alive) return; ui.remove(); s.style.transition = 'opacity .22s'; s.style.opacity = 0; await wait(220); this.shut(); $('[data-loomview]', slug.children[1]).focus({ preventScroll: true }); };
    const step = (n) => { want = (Math.round(want / S) + n) * S; }; const key = (e) => { if (e.key === 'Escape') this.leave(); else if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); step(1); } else if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); step(-1); } }; addEventListener('keydown', key);
    $('.lv__c', ui).onclick = () => this.leave(); $('.lv__p', ui).onclick = () => step(-1); $('.lv__n', ui).onclick = () => step(1); go.onclick = read; ui.addEventListener('wheel', (e) => { e.preventDefault(); want += e.deltaY; clearTimeout(vel); vel = setTimeout(() => { want = Math.round(want / S) * S; }, 260); }, { passive: false });
    ui.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { y: e.clientY, c, m: 0, t: now }; ui.setPointerCapture(e.pointerId); }); ui.addEventListener('pointermove', (e) => { if (!drag) return; const d = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.abs(d)); drag.v = d - (drag.p || 0); drag.p = d; want = drag.c - d * 1.5; }); const up = () => { if (!drag) return; const g = drag; drag = null; if (g.m < 6) read(); else want = Math.round((want - (g.v || 0) * 14) / S) * S; }; ui.addEventListener('pointerup', up); ui.addEventListener('pointercancel', up);
    if (still()) open = 1; else await tween(900, (k) => { open = smooth(k); }); $('.lv__go', ui)?.focus({ preventScroll: true });
  },
  leave() {},

  /* end of the cloth: idle at the bottom, the camera retreats and the last strip swings */
  end: { u: 0, idle: 0, on: false, force: false },
  endTick(dt) {
    const v = views().find((x) => x.dataset.view === 'selvedge'), last = v && $('[data-last]', v), E = this.end; if (!last || (this.kind && this.kind !== 'end')) return; const y = last.getBoundingClientRect().top, foot = y <= vh() - innerHeight + 2 + 36 && scrollY > 10; if (still()) { H.toggleAttribute('data-hung', foot); $('[data-endkeys]', last).inert = !foot; if (this.kind === 'end') this.clear(); return; }
    if (!foot || Math.abs(speed) > 1.5) E.idle = 0; else E.idle += dt; if (!foot) E.shut = false; const go = foot && !E.shut && E.idle > 1.1; E.u = go ? Math.min(1, E.u + dt * .62) : Math.max(0, E.u - dt * 1.9); const keys = $('[data-endkeys]', last);
    if (E.u <= 0) { if (this.kind === 'end') { this.clear(); H.removeAttribute('data-hung'); keys.inert = true; } return; } if (this.kind !== 'end') { const { H: h, W } = this.open('end'), half = Math.round(h / 2), sh = this.shot(h, 0); E.a = this.plane(half, 'none'); E.a.st.append(sh); E.bb = el('div', 'loom__plane'); Object.assign(E.bb.style, { height: h - half + 'px', width: W + 'px', background: 'var(--shade)', transformOrigin: '0 0' }); this.stage.cam.append(E.bb); E.b = this.plane(h - half, 'none'); E.b.p.style.backfaceVisibility = 'hidden'; const s2 = copyOf(sh); E.b.st.append(s2); s2.style.transform = `translateY(${-half}px)`; this.bar(W * 1.14, RAD, -W * .07, -RAD * .7, -8); this.bar(5, 1600, W * .1, -1620, -20, 'loom__post'); this.bar(5, 1600, W * .9, -1620, -20, 'loom__post'); E.half = half; }
    const u = smooth(E.u), h = this.stage.H, W = this.stage.W, f = -168 * smooth((E.u - .3) / .7), sw = Math.sin(now / 1500) * 3 * u; E.b.p.style.transform = `translate3d(0,${E.half}px,0) rotateX(${f}deg)`; E.bb.style.transform = `translate3d(0,${E.half}px,0) rotateX(${f}deg) translateZ(-.6px)`; E.b.dk.style.opacity = clamp(-f / 168) * .6; this.cam({ tx: W * .5, ty: h * lerp(.5, .36, u), tz: 0, d: P3 * lerp(1, W < 768 ? 1.9 : 2.1, u), rx: -6 * u, ry: 17 * u + sw, rz: 0 }); this.stage.glow.style.opacity = u; Roll.say = 'The end of the cloth'; const hung = E.u > .86; H.toggleAttribute('data-hung', hung); keys.inert = !hung;
  },
};
D.addEventListener('click', async (e) => {
  const t = e.target; if (t.closest?.('[data-loomview]')) { Loom.view(); return; }
  if (t.closest?.('[data-open]')) { Loom.end.shut = true; if (still()) scrollBy(0, -vh()); return; }
  if (t.closest?.('[data-throw]')) { if (!still() && Loom.stage) { const c = Loom.stage.cam; H.removeAttribute('data-hung'); Loom.kind = 'thrown'; c.style.transition = 'transform .7s cubic-bezier(.4,0,.8,.6),opacity .2s .5s'; c.style.transform += ' translate3d(40vw,60vh,-900px) rotateZ(38deg) rotateX(50deg) scale(.12)'; c.style.opacity = 0; await wait(660); } location.href = '404.html'; }
});
addEventListener('clear', () => { Loom.end.u = 0; Loom.end.idle = 0; Loom.end.shut = false; H.removeAttribute('data-hung'); });
addEventListener('refit', () => { if (['fold', 'run', 'end'].includes(Loom.kind)) Loom.clear(); });
ticks.add((dt) => { if (H.dataset.intro !== undefined || ['turn', 'view', 'intro', 'thrown'].includes(Loom.kind)) return; Loom.foldTick(dt); Loom.runTick(); Loom.endTick(dt); });
