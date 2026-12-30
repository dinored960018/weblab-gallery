// Watching Paint Dry — what every page does: remember the colour and the room, repaint, dry the brush-outs,
// run the room bar, the header, the reveals and the helper. All sums come from calc.js. Nothing leaves the browser.
(function () {
  'use strict';
  const W = window.WPD, D = window.WPD_DATA, doc = document, root = doc.documentElement, body = doc.body;
  const REL = body.dataset.rel || '', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el) => (el || doc).querySelector(s), $$ = (s, el) => [...(el || doc).querySelectorAll(s)];
  const link = (p) => { const m = /^([^?#]*)(.*)$/.exec(p); return REL + (m[1].endsWith('.html') ? m[1] : m[1] + 'index.html') + m[2]; };
  const store = { get(k, d) { try { const v = localStorage.getItem('wpd.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('wpd.' + k, JSON.stringify(v)); } catch (e) { /* private mode: carry on without */ } } };
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const emit = (name, detail) => doc.dispatchEvent(new CustomEvent(name, { detail }));

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(text, undoLabel, undo) {
    const t = $('#toast'); if (!t) return;
    t.textContent = ''; t.append(el('span', '', text));
    if (undo) { const b = el('button', '', undoLabel || 'Undo'); b.type = 'button'; b.onclick = () => { t.classList.remove('is-on'); undo(); }; t.append(b); }
    t.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('is-on'), 5200);
  }

  /* ---------- the chosen colour ---------- */
  const paint = {
    no: (store.get('paint', {}) || {}).no || D.DEFAULT_COLOUR,
    get colour() { return W.colour(this.no) || W.colour(D.DEFAULT_COLOUR); },
    apply() {
      const c = this.colour, v = W.vars(c.hex);
      for (const k in v) root.style.setProperty(k, v[k]);
      store.set('paint', { no: c.no, vars: v });
      const fin = W.finish(room.get().finish) || W.finish('matt');
      $$('[data-paint-name]').forEach((n) => { n.textContent = c.name; });
      $$('[data-paint-no]').forEach((n) => { n.textContent = 'No. ' + c.no; });
      $$('[data-paint-sub]').forEach((n) => { n.textContent = 'No. ' + c.no + ' · ' + fin.name.toLowerCase(); });
      $$('[data-paint-line]').forEach((n) => { n.textContent = c.line; });
      $$('[data-colour-link]').forEach((n) => { n.href = link('colour/?c=' + c.no); });
      $$('[data-paint]').forEach((n) => n.setAttribute('aria-pressed', String(+n.dataset.paint === c.no)));
      emit('wpd:paint', { colour: c });
    },
    // Repaint the site. The new colour spreads from the point you touched.
    set(no, ev, quiet) {
      const next = W.colour(no); if (!next) return;
      const prev = this.no; if (prev === next.no) { if (!quiet) toast('Already painted ' + next.name + '.'); return; }
      const go = () => { this.no = next.no; this.apply(); };
      if (ev && ev.clientX != null) { root.style.setProperty('--wx', ev.clientX + 'px'); root.style.setProperty('--wy', ev.clientY + 'px'); }
      if (!calm && doc.startViewTransition && !quiet) doc.startViewTransition(go); else go();
      if (!quiet) toast('Painted the site ' + next.name + '.', 'Put it back', () => this.set(prev, null, true));
    },
  };

  /* ---------- the room ---------- */
  const room = {
    get() { return Object.assign(W.room0(), store.get('room', {})); },
    set(patch) { const r = Object.assign(this.get(), patch); store.set('room', r); emit('wpd:room', { room: r }); return r; },
  };
  const readNum = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n > 0 ? n : null; };
  function roomBars() {
    const forms = $$('[data-roombar]'); if (!forms.length) return;
    const draw = (skip) => {
      const r = room.get(), c = paint.colour, h = W.hero(r, c.no), al = W.alerts(Object.assign({}, r, { colour: c.no }));
      forms.forEach((f) => {
        $$('[data-room]', f).forEach((i) => { if (i !== skip) i.value = W.num(r[i.dataset.room]); });
        $$('[data-out-top]', f).forEach((n) => { n.textContent = h.top; });
        $$('[data-out-big]', f).forEach((n) => { n.textContent = h.big; });
        $$('[data-out-litres]', f).forEach((n) => { n.textContent = W.num(h.n.litres); });
        const box = $('[data-alert]', f); if (!box) return;
        // Rebuild only when the alert itself changes: a blur just before a press must not swap the button out from under the finger.
        const key = al.length ? al[0].id + JSON.stringify(al[0].fix) : ''; if (box.dataset.key === key) return; box.dataset.key = key;
        box.textContent = ''; box.hidden = !al.length; if (!al.length) return;
        const a = al[0], t = el('span'); t.append(el('b', '', a.t), doc.createTextNode(' ' + a.why)); box.append(t);
        a.fix.slice(0, 1).forEach(([label, patch]) => { const b = el('button', '', label); b.type = 'button'; b.onclick = () => { const before = room.get(); room.set(patch); toast('Fixed: ' + label.toLowerCase() + '.', 'Undo', () => room.set(before)); }; box.append(b); });
      });
    };
    forms.forEach((f) => {
      f.addEventListener('submit', (e) => e.preventDefault());
      $$('[data-room]', f).forEach((i) => {
        i.addEventListener('input', () => { const n = readNum(i.value); if (n == null) return; const k = i.dataset.room; room.set({ [k]: k === 'coats' ? Math.max(1, Math.min(4, Math.round(n))) : n }); });
        i.addEventListener('blur', () => draw());
        i.addEventListener('focus', () => i.select());
      });
    });
    let active = null;
    doc.addEventListener('focusin', (e) => { active = e.target; });
    doc.addEventListener('wpd:room', () => draw(doc.activeElement && doc.activeElement.matches('[data-room]') ? doc.activeElement : null));
    doc.addEventListener('wpd:paint', () => draw());
    draw();
  }

  /* ---------- brush-outs that dry ---------- */
  function brushOuts() {
    $$('[data-bo]').forEach((bo) => {
      const hours = +bo.dataset.hours || 2, range = $('[data-bo-range]', bo), ago = $('[data-bo-ago]', bo), left = $('[data-bo-left]', bo), state = $('[data-bo-state]', bo), shadeT = $('[data-bo-shade]', bo), again = $('[data-bo-again]', bo);
      let t = +bo.dataset.start || 0, held = false, last = 0;
      const draw = () => {
        const d = W.drying(paint.colour.hex, t, +bo.dataset.hours || hours);
        bo.style.setProperty('--f', (-12 + t * 130).toFixed(2) + '%');
        bo.style.setProperty('--gloss', String(Math.max(0, 1 - t * 1.05).toFixed(3)));
        bo.classList.toggle('is-dry', d.dry);
        if (range) { range.value = Math.round(t * 1000); range.style.setProperty('--v', (t * 100).toFixed(1) + '%'); range.setAttribute('aria-valuetext', d.dry ? 'Dry' : d.ago + ' since brushing, ' + d.left + ' to go'); }
        if (ago) ago.textContent = d.ago;
        if (left) left.textContent = d.dry ? 'Dry' : 'Dry in ' + d.left;
        if (state) state.textContent = d.dry ? 'Dry now' : t > 0.8 ? 'Nearly there' : 'Still wet';
        if (shadeT) shadeT.textContent = d.dry ? 'Same as the wall. Told you.' : t > 0.6 ? 'One shade lighter' : 'Two shades lighter';
        if (again) again.hidden = !d.dry;
        bo.dataset.t = t.toFixed(3);
      };
      bo._set = (v) => { t = Math.max(0, Math.min(1, v)); draw(); };
      bo._hours = (h) => { bo.dataset.hours = h; draw(); };
      if (range) { range.addEventListener('input', () => { held = true; bo._set(range.value / 1000); }); }
      if (again) again.addEventListener('click', () => { held = false; bo._set(0); });
      doc.addEventListener('wpd:paint', draw);
      // One second on the page is one minute on the wall.
      if (bo.hasAttribute('data-auto') && !calm) { const tick = (now) => { if (!held && t < 1 && now - last > 1000) { if (last) bo._set(t + 1 / (60 * hours)); last = now; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
      draw();
    });
  }

  /* ---------- header, menu, floating button ---------- */
  function chrome() {
    const hd = $('.hd'), dock = $('#dock'), burger = $('.burger'), menu = $('#menu');
    let lastY = scrollY, shown = false;
    const onScroll = () => {
      const y = scrollY, down = y > lastY + 2, up = y < lastY - 2;
      if (y < 140) { hd.classList.remove('is-stuck', 'is-shown'); shown = false; }
      else if (y > innerHeight * 0.8) { if (!hd.classList.contains('is-stuck')) { hd.classList.add('is-stuck'); void hd.offsetHeight; } if (up && !shown) { hd.classList.add('is-shown'); shown = true; } if (down && shown && !menuOpen()) { hd.classList.remove('is-shown'); shown = false; } }
      if (dock && !$('#helper:not([hidden])')) { if (down && y > 200) dock.classList.add('is-away'); else if (up || y < 200) dock.classList.remove('is-away'); }
      lastY = y;
    };
    const menuOpen = () => burger.getAttribute('aria-expanded') === 'true';
    addEventListener('scroll', onScroll, { passive: true });
    burger.addEventListener('click', () => { const open = !menuOpen(); burger.setAttribute('aria-expanded', String(open)); menu.hidden = !open; body.style.overflow = open ? 'hidden' : ''; hd.classList.toggle('is-menu', open); });
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (menuOpen()) burger.click(); const h = $('#helper'); if (h && !h.hidden) $('.helper-x').click(); } });
  }

  /* ---------- reveals and drift ---------- */
  function motion() {
    const targets = $$('.lt:not(.manual),.wd,[data-rise]');
    if (calm || !('IntersectionObserver' in window)) targets.forEach((n) => n.classList.add('is-in'));
    else { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }); targets.forEach((n) => io.observe(n)); }
    const drift = $$('[data-drift]'); if (calm || !drift.length) return;
    let queued = false;
    const run = () => { queued = false; const vh = innerHeight; drift.forEach((n) => { const r = n.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return; const k = +n.dataset.drift || 7, mid = (r.top + r.height / 2 - vh / 2) / vh; n.style.setProperty('--d', (-mid * k * 10).toFixed(1)); }); };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true }); run();
  }

  /* ---------- the helper ---------- */
  function helper() {
    const dock = $('#dock'); if (!dock) return;
    const fab = $('.fab', dock), panel = $('#helper'), log = $('.helper-log', panel), form = $('.helper-form', panel), input = $('#helper-q');
    const say = (text, cls) => { const m = el('div', 'msg ' + cls); m.append(el('p', '', text)); log.append(m); log.scrollTop = log.scrollHeight; return m; };
    const ask = (q) => {
      q = String(q).trim(); if (!q) return null;
      say(q, 'msg-q');
      const a = W.answer(q, { colour: paint.no }), m = say(a.t, 'msg-a' + (a.known ? '' : ' is-unsure'));
      if (a.links && a.links.length) { const s = el('p', 'msg-src'); a.links.forEach(([p, t]) => { const l = el('a', '', t); l.href = link(p); s.append(l); }); m.append(s); }
      if (a.go) { const g = el('a', 'msg-go', a.go[1]); g.href = link(a.go[0]); m.append(g); }
      log.scrollTop = log.scrollHeight; return m;
    };
    const open = (on) => { panel.hidden = !on; fab.hidden = on; fab.setAttribute('aria-expanded', String(on)); dock.classList.remove('is-away'); if (on) { if (!log.children.length) say('Ask me about colours, finishes, room sizes, drying, delivery or opening hours. I am a set of rules reading this site’s tables, not a person and not AI.', 'msg-a'); input.focus({ preventScroll: true }); } };
    fab.addEventListener('click', () => open(true));
    $('.helper-x', panel).addEventListener('click', () => { open(false); fab.focus(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); input.value = ''; });
    $$('.helper-try button', panel).forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
    window.WPDS.helper = { open, ask };
  }

  /* ---------- touch a colour ---------- */
  doc.addEventListener('click', (e) => { const b = e.target.closest('[data-paint]'); if (b && !b.hasAttribute('data-paint-quiet')) paint.set(+b.dataset.paint, e); });

  window.WPDS = { paint, room, toast, link, store, el, $, $$, calm, REL };
  paint.apply(); roomBars(); brushOuts(); chrome(); motion(); helper();
  doc.addEventListener('wpd:room', () => { const fin = W.finish(room.get().finish) || W.finish('matt'), c = paint.colour; $$('[data-paint-sub]').forEach((n) => { n.textContent = 'No. ' + c.no + ' · ' + fin.name.toLowerCase(); }); });
})();
