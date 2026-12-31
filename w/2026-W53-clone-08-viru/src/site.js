(() => {
const d = document, root = d.documentElement, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const wide = () => innerWidth >= 960;
const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }, del: (k) => { try { sessionStorage.removeItem(k); } catch {} } };
const keep = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const expo = 'cubic-bezier(.19,1,.22,1)', quint = 'cubic-bezier(.83,0,.17,1)', qart = 'cubic-bezier(.165,.84,.44,1)';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- texto partido en líneas ---------- */
function split(el) {
  if (!el._src) el._src = el.innerHTML;
  el.innerHTML = el._src;
  const words = [];
  const walk = (n, tags) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        for (const p of c.data.split(/(\s+)/)) if (p) words.push(/^\s+$/.test(p) ? { sp: 1 } : { t: p, tags });
      } else if (c.nodeName === 'BR') words.push({ br: 1 });
      else walk(c, [...tags, c.nodeName.toLowerCase() + (c.className ? ` class="${c.className}"` : '')]);
    }
  };
  walk(el, []);
  const wrap = (t, tags) => tags.reduceRight((h, g) => `<${g}>${h}</${g.split(' ')[0]}>`, t);
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  el.innerHTML = words.map((w) => w.br ? '<br>' : w.sp ? ' ' : wrap(`<span class="w">${esc(w.t)}</span>`, w.tags)).join('');
  const sp = $$('.w', el); let k = 0, top = null; const lines = []; let cur = null, gap = false, brk = true;
  for (const w of words) {
    if (w.br) { brk = true; continue; }
    if (w.sp) { gap = true; continue; }
    const r = sp[k++].getBoundingClientRect(), mid = r.top + r.height / 2;
    if (brk || top === null || (gap && mid - top > r.height * .45)) { cur = []; lines.push(cur); top = mid; brk = false; gap = false; }
    cur.push((gap ? ' ' : '') + wrap(esc(w.t), w.tags)); gap = false;
  }
  el.innerHTML = lines.map((l, i) => `<span class="lm"><span class="li" style="--i:${i}">${l.join('').replace(/<\/(strong|em)>( ?)<\1>/g, '$2')}</span></span>`).join(' ');
}
const texts = $$('[data-t]');
const splitAll = () => texts.forEach(split);

/* ---------- entrada en pantalla, con coordenadas para que un salto también la dispare ---------- */
const cuts = $$('.co,.ci,.cdi,.ms');
function seen() {
  const h = innerHeight;
  for (const c of cuts) if (!c._in) { const r = c.getBoundingClientRect(); if (r.top < h * .95 && (r.width || r.height)) { c._in = 1; c.classList.add('in'); } }
  if (!holdText) for (const t of texts) if (!t._on && !t.closest('[data-own]')) { if (t.getBoundingClientRect().top < h * .9 && t.offsetParent) { t._on = 1; t.classList.add('on'); } }
}
let holdText = true;

/* ---------- paralaje ---------- */
const px = $$('.px').map((w) => ({ w, i: $('img', w), s: +(w.dataset.s || 1) }));
function para() {
  if (calm) return;
  const h = innerHeight;
  for (const o of px) { const r = o.w.getBoundingClientRect(); if (r.bottom < -200 || r.top > h + 200) continue; const p = clamp((h - r.top) / (h + r.height), 0, 1); o.i.style.transform = `translate3d(0,${((p * 2 - 1) * Math.min(5 * o.s, 5)).toFixed(3)}%,0)`; }
}

/* ---------- pilas pegajosas ---------- */
const stacks = $$('[data-stack]').map((b) => ({ b, it: $$(':scope > .it2, :scope > .ti', b), list: b.dataset.stack === 'list' }));
function sizeStacks() {
  for (const s of stacks) {
    if (!wide()) { s.it.forEach((e) => { e.style.position = 'relative'; e.style.top = ''; }); s.off = 1; continue; }
    s.off = 0; s.step = s.list ? 140 : Math.ceil($('.rw', s.it[0]).offsetHeight + 1);
    const k = s.it.length; s.it.forEach((e) => { e.style.position = 'sticky'; });
    s.neg = -(s.it[0].offsetHeight - s.b.offsetHeight / k + s.step * k);
  }
}
function moveStacks() {
  for (const s of stacks) { if (s.off) continue; const r = s.b.getBoundingClientRect(); const p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    s.it.forEach((e, i) => { const t = s.step * (i + 1); e.style.top = (s.list ? (t / 2 + s.neg * p + s.step) / 2 : t + s.neg * p + (i === s.it.length - 1 ? s.step : 0)).toFixed(1) + 'px'; }); }
}

/* ---------- cabecera: letras fuera al bajar, color según el fondo ---------- */
const hd = $('.hd'); let ly = 0;
const darkZones = $$('[data-dk]');
function head() {
  const y = scrollY; if (Math.abs(y - ly) > 4) { hd.classList.toggle('min', y > 200 && y > ly && hd.dataset.keep === undefined); ly = y; }
  const at = hd.offsetHeight / 2; let dk = false;
  for (const z of darkZones) { const r = z.getBoundingClientRect(); if (r.top <= at && r.bottom > at) dk = true; }
  hd.classList.toggle('ink', !dk || menuOpen);
}

/* ---------- desplazamiento suave (rueda) ---------- */
let tgt = 0, from = 0, t0 = 0, run = false;
function glide() {
  if (!run) return; const t = clamp((performance.now() - t0) / 1200, 0, 1), e = t === 1 ? 1 : 1.001 - 2 ** (-10 * t);
  scrollTo(0, from + (tgt - from) * e); if (t < 1) requestAnimationFrame(glide); else run = false;
}
if (!calm && fine) addEventListener('wheel', (e) => {
  if (e.ctrlKey || e.defaultPrevented || d.body.classList.contains('is-locked') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault(); if (!run) tgt = scrollY;
  tgt = clamp(tgt + e.deltaY * (e.deltaMode === 1 ? 32 : 1), 0, root.scrollHeight - innerHeight); from = scrollY; t0 = performance.now();
  if (!run) { run = true; requestAnimationFrame(glide); }
}, { passive: false });
addEventListener('keydown', () => { run = false; }); addEventListener('pointerdown', () => { run = false; });

/* ---------- foco dentro de capas ---------- */
const focusables = (c) => $$('a[href],button:not([disabled]),select,input', c).filter((e) => e.offsetParent !== null);
function trap(e, nodes) { if (e.key !== 'Tab') return; const f = nodes.flatMap(focusables); if (!f.length) return; const i = f.indexOf(d.activeElement);
  if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); } }

/* ---------- menú ---------- */
const mn = $('.mn'), mb = $('#menu-btn'), app = $('#app'); let menuOpen = false;
function menu(on) {
  menuOpen = on; mn.classList.toggle('on', on); mb.setAttribute('aria-expanded', on); d.body.classList.toggle('is-locked', on);
  const b = $('b', mb), l = on ? 'Cerrar' : 'Menú'; b.textContent = l; b.dataset.l = l;
  app.style.setProperty('--oy', scrollY + innerHeight / 2 + 'px'); app.classList.toggle('back', on); app.classList.toggle('fwd', !on); app.inert = on;
  if (on) { hd.classList.remove('min'); } head();
}
mb.addEventListener('click', () => menu(!menuOpen));

/* ---------- panel lateral ---------- */
let dl = null, back = null;
function openDl(id, by) { dl = $('#' + id); if (!dl) return; back = by; if (menuOpen) menu(false);
  dl.classList.add('on'); d.body.classList.add('is-locked'); app.inert = true; $('.pn', dl).scrollTop = 0; setTimeout(() => $('.x', dl).focus({ preventScroll: true }), 60); }
function closeDl() { if (!dl) return; dl.classList.remove('on'); d.body.classList.remove('is-locked'); app.inert = false; if (back) back.focus({ preventScroll: true }); dl = null; }
d.addEventListener('click', (e) => { const o = e.target.closest('[data-dl]'); if (o) { openDl(o.dataset.dl, o); return; } if (e.target.closest('.dl .x,.dl .ly')) closeDl(); });
d.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (dl) closeDl(); else if (menuOpen) { menu(false); mb.focus(); } }
  if (dl) trap(e, [dl]); else if (menuOpen) trap(e, [hd, mn]);
});

/* ---------- portada ampliable ---------- */
const h0 = $('.h0');
if (h0) {
  const c = $('.ct', h0), im = $$('.md img', h0); let k = 0, tm;
  c.addEventListener('click', () => { const on = !h0.classList.contains('wide'); h0.classList.toggle('wide', on); c.setAttribute('aria-pressed', on); c.setAttribute('aria-label', on ? 'Volver al texto de portada' : 'Ver la imagen completa'); });
  if (!calm) tm = setInterval(() => { if (d.hidden) return; const n = (k + 1) % im.length; if (!im[n].complete) return; im[k].classList.remove('on'); k = n; im[k].classList.add('on'); }, 6000);
}

/* ---------- pestañas ---------- */
$$('.tb').forEach((tb) => {
  const bs = $$('[role=tab]', tb), ps = $$('[role=tabpanel]', tb), box = $('.ps', tb); let cur = 0;
  const fit = () => { box.style.height = ps[cur].offsetHeight + 'px'; };
  const go = (i, f) => { if (i === cur) return; const a = $('[data-t]', ps[cur]), b = $('[data-t]', ps[i]);
    ps[cur].classList.remove('is'); a.classList.add('out'); setTimeout(() => { if (cur !== ps.indexOf(a.closest('[role=tabpanel]'))) a.classList.remove('on', 'out'); }, 760);
    cur = i; ps[i].classList.add('is'); b.classList.remove('out', 'on'); void b.offsetWidth; setTimeout(() => b.classList.add('on'), calm ? 0 : 250);
    bs.forEach((x, n) => { x.setAttribute('aria-selected', n === i); x.tabIndex = n === i ? 0 : -1; }); fit();
    const s = $('.bs', tb); if (s.scrollWidth > s.clientWidth) s.scrollTo({ left: bs[i].offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' }); if (f) bs[i].focus({ preventScroll: true }); };
  bs.forEach((b, i) => { b.addEventListener('click', () => go(i)); b.addEventListener('keydown', (e) => { const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: bs.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); go((n + bs.length) % bs.length, true); }); });
  tb._fit = fit;
  tb._see = () => { const t = $('[data-t]', ps[cur]); if (!t._first && t.getBoundingClientRect().top < innerHeight * .9) { t._first = 1; t.classList.add('on'); } };
});

/* ---------- acordeones ---------- */
$$('.al').forEach((al) => {
  const el = $$('.el', al), im = $$('.im > .ms', al), mp = $$('.vm path[data-k]', al);
  const set = (i) => el.forEach((e, n) => { const on = n === i; e.classList.toggle('op', on); $('button', e).setAttribute('aria-expanded', on); if (on) { im.forEach((m, k) => { if (k === n && !m.classList.contains('is')) { m.classList.add('is'); m.classList.remove('in'); m._in = 0; requestAnimationFrame(() => requestAnimationFrame(seen)); } else if (k !== n) m.classList.remove('is'); }); mp.forEach((m) => m.classList.toggle('is', +m.dataset.k === n)); } });
  el.forEach((e, i) => $('button', e).addEventListener('click', () => set(e.classList.contains('op') ? -1 : i)));
});

/* ---------- carruseles ---------- */
$$('[data-car]').forEach((box) => {
  const ul = $('ul.rail', box), base = $$(':scope > li', ul), n = base.length, ds = $$('.ds > div', box), bg = $$('.bgs img', box), num = $('.nm b', box), hs = $$('.hs > *', box);
  base.forEach((l, i) => { l.dataset.i = i; }); for (let r = 0; r < 2; r++) base.forEach((l) => { const c = l.cloneNode(true); c.setAttribute('aria-hidden', 'true'); cuts.push(...$$('.ms', c)); $$('[data-t]', c).forEach((x) => x.removeAttribute('data-t')); ul.append(c); });
  const all = $$(':scope > li', ul); let pos = n, busy = false;
  all.slice(n, 2 * n).forEach((l) => l.removeAttribute('aria-hidden')); all.slice(0, n).forEach((l) => l.setAttribute('aria-hidden', 'true'));
  const put = (anim) => { ul.style.transition = anim && !calm ? '' : 'none'; const w = all[0].offsetWidth; ul.style.transform = `translate3d(${innerWidth / 2 - w * (pos + .5)}px,0,0)`; if (!anim) void ul.offsetWidth; };
  const show = (i, first) => { all.forEach((l) => l.classList.toggle('is', +l.dataset.i === i)); num.textContent = String(i + 1).padStart(2, '0');
    hs.forEach((h, k) => { h.classList.toggle('is', k === i); if (k === i) h.removeAttribute('aria-hidden'); else h.setAttribute('aria-hidden', 'true'); });
    ds.forEach((x, k) => { const t = $('[data-t]', x); if (k === i) { x.classList.add('is'); x.removeAttribute('aria-hidden'); x.inert = false; t.classList.remove('out', 'on'); void t.offsetWidth; if (!first) setTimeout(() => t.classList.add('on'), calm ? 0 : 300); } else { if (x.classList.contains('is')) { t.classList.add('out'); } x.classList.remove('is'); x.setAttribute('aria-hidden', 'true'); x.inert = true; } });
    bg.forEach((m, k) => { m.classList.toggle('pv', m.classList.contains('is') && k !== i); m.classList.toggle('is', k === i); }); };
  const go = (s) => { if (busy) return; busy = true; pos += s; put(true); show(((pos % n) + n) % n); setTimeout(() => { if (pos < n || pos >= 2 * n) { pos = n + ((pos % n) + n) % n; put(false); } busy = false; }, calm ? 20 : 820); };
  const [a, b] = $$('.ar button', box); a.addEventListener('click', () => go(-1)); b.addEventListener('click', () => go(1));
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); });
  let x0 = null, y0; box.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; }); addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); });
  box.addEventListener('touchend', (e) => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); }, { passive: true });
  box._put = () => put(false); box._see = () => { const t = $('.ds > .is [data-t]', box); if (!t._first && t.getBoundingClientRect().top < innerHeight * .9) { t._first = 1; t.classList.add('on'); } }; show(0, true); put(false);
});

/* ---------- filtros ---------- */
$$('[data-filter]').forEach((sec) => {
  const bs = $$('[data-f]', sec), it = $$('[data-c]', sec), say = $('[role=status]', sec);
  const set = (f, push) => { if (!bs.some((b) => b.dataset.f === f)) f = 'todos'; let n = 0;
    bs.forEach((b) => { const on = b.dataset.f === f; b.setAttribute('aria-pressed', on); const s = $('sup', b); if (s) s.hidden = !on; });
    it.forEach((i) => { const v = f === 'todos' || i.dataset.c === f; i.classList.toggle('v', v); if (v) { n++; const m = $('.ms', i); if (m && push) { m.classList.remove('in'); m._in = 0; } } });
    say.textContent = `${n} resultados`; if (push) { try { history.replaceState(null, '', f === 'todos' ? location.pathname : '?f=' + f); } catch {} requestAnimationFrame(() => requestAnimationFrame(tick)); } };
  bs.forEach((b) => b.addEventListener('click', () => set(b.dataset.f, true)));
  set(new URLSearchParams(location.search).get('f') || 'todos', false);
});

/* ---------- cookies ---------- */
const ck = $('.ck');
if (ck && !keep.get('tz-cookies')) setTimeout(() => ck.classList.add('on'), calm ? 0 : 3200);
$$('[data-ck]').forEach((b) => b.addEventListener('click', () => { keep.set('tz-cookies', b.dataset.ck); ck.classList.remove('on'); }));
$$('[data-ckopen]').forEach((b) => b.addEventListener('click', () => { ck.classList.add('on'); $('button', ck).focus(); }));

/* ---------- cursor ---------- */
if (fine && !calm) { const c = d.createElement('div'); c.className = 'cur'; c.setAttribute('aria-hidden', 'true'); d.body.append(c); let x = 0, y = 0, tx = 0, ty = 0, on = false;
  const f = () => { x += (tx - x) * .14; y += (ty - y) * .14; c.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; if (Math.abs(tx - x) + Math.abs(ty - y) > .2) requestAnimationFrame(f); else on = false; };
  addEventListener('pointermove', (e) => { if (!c.classList.contains('on')) { x = e.clientX; y = e.clientY; c.classList.add('on'); } tx = e.clientX; ty = e.clientY; if (!on) { on = true; requestAnimationFrame(f); } }, { passive: true }); }

/* ---------- cortina ---------- */
const shapes = () => `<div class="c"><svg viewBox="0 0 100 500" aria-hidden="true">${window.TZ_SHAPES}</svg></div>`;
function curtain(bg, fg, bottom) { const v = d.createElement('div'); v.className = 'vl'; v.setAttribute('aria-hidden', 'true'); v.style.setProperty('--vb', bg); v.style.setProperty('--vc', fg);
  v.innerHTML = `<i></i><i></i><i></i><i></i><div class="a"><span>( Cargando )</span></div>${shapes()}<div class="z"><span>${bottom}</span></div>`; d.body.append(v); return v; }
const anim = (e, k, o) => e.animate(k, { fill: 'both', easing: expo, ...o });
function openLines(v, delay) { $$(':scope > i', v).forEach((l, i) => anim(l, [{ transform: 'none' }, { transform: 'translateX(101%)' }], { duration: 1200, delay: delay + i * 100, easing: quint }));
  anim($('.a span', v), [{ transform: 'none' }, { transform: 'translateY(-300%)' }], { duration: 1150, delay }); anim($('.z span', v), [{ transform: 'none' }, { transform: 'translateY(300%)' }], { duration: 1150, delay });
  anim($('.c', v), [{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(1rem)' }], { duration: 1000, delay }); setTimeout(() => v.remove(), delay + 1600); }
function heroIn(delay, first) {
  const m = $('.h0 .md,.h1 .md,.nf .md'); if (m) anim(m, [{ scale: 1.5, filter: first ? 'brightness(.75)' : 'brightness(3)' }, { scale: 1, filter: getComputedStyle(m).filter }], { duration: 2000, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  if (h0 && wide()) { $$('.sh i', h0).forEach((i, k) => anim(i, [{ width: '100vw' }, { width: getComputedStyle(i).width }], { duration: 1250, delay: delay + k * 200, fill: 'backwards' })); anim($('.ct', h0), [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 1250, delay: delay + 750, fill: 'backwards' }); }
}
const leaving = store.get('tz-go'); store.del('tz-go');
const still = calm || new URLSearchParams(location.search).has('quieto');
let wait = 0;
if (still) wait = 0;
else if (leaving) { const [bg, fg, name] = leaving.split('|'); const v = curtain(bg, fg, `( ${name} )`); openLines(v, 150); heroIn(250, false); wait = 750; }
else if (!store.get('tz-in')) { const v = curtain('var(--ink)', 'var(--bg-page)', '( <b style="font-weight:400">0</b> )'), n = $('.z b', v), s = performance.now();
  anim($('.a span', v), [{ transform: 'translateY(-300%)' }, { transform: 'none' }], { duration: 1150 }); anim($('.z span', v), [{ transform: 'translateY(300%)' }, { transform: 'none' }], { duration: 1150 }); anim($('.c', v), [{ opacity: 0 }, { opacity: 1 }], { duration: 1150, delay: 350 });
  const cnt = () => { const t = clamp((performance.now() - s - 250) / 1650, 0, 1), e = t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; n.textContent = Math.round(e * 100); if (t < 1) requestAnimationFrame(cnt); }; cnt();
  setTimeout(() => openLines(v, 0), 1950); heroIn(2100, true); wait = 2500; }
store.set('tz-in', '1'); root.classList.remove('pre');

d.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || still) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin || !/^(https?|file):$/.test(u.protocol)) return;
  if (u.pathname === location.pathname && u.search === location.search && u.hash) { if (menuOpen) menu(false); return; }
  e.preventDefault(); const [bg, fg] = (window.TZ_COL[u.pathname.split('/').pop() || 'index.html'] || ['var(--sky)', 'var(--ink)', '']), name = (window.TZ_COL[u.pathname.split('/').pop() || 'index.html'] || [0, 0, 'Página'])[2];
  store.set('tz-go', `${bg}|${fg}|${name}`); const v = curtain(bg, fg, `( ${name} )`);
  $$(':scope > i', v).forEach((l, i) => anim(l, [{ transform: 'translateX(-101%)' }, { transform: 'none' }], { duration: 900, delay: i * 80, easing: quint })); for (const s of ['.a span', '.z span']) anim($(s, v), [{ transform: `translateY(${s[1] === 'a' ? -300 : 300}%)` }, { transform: 'none' }], { duration: 900, delay: 250 }); anim($('.c', v), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 350 });
  setTimeout(() => { location.href = a.href; }, 1180);
});
addEventListener('pageshow', (e) => { if (e.persisted) $$('.vl').forEach((v) => v.remove()); });

/* ---------- arranque ---------- */
function tick() { head(); moveStacks(); seen(); para(); if (!holdText) { $$('.tb').forEach((t) => t._see()); $$('[data-car]').forEach((c) => c._see()); } }
let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; tick(); }); } }, { passive: true });
let lw = innerWidth; const fit = () => { sizeStacks(); $$('.tb').forEach((t) => t._fit()); $$('[data-car]').forEach((c) => c._put()); tick(); };
addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; splitAll(); } fit(); });
const boot = () => { splitAll(); fit(); setTimeout(() => { holdText = false; tick(); }, wait); };
(d.fonts && d.fonts.ready ? Promise.race([d.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).then(boot);
addEventListener('load', fit);
})();
