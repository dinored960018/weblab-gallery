/* helpers shared by every file */
const D = document, H = D.documentElement;
const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rad = Math.PI / 180, DATA = JSON.parse($('#data').textContent), PAGES = DATA.pages;
const el = (tag, cls = '', html = '') => { const n = D.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
const still = () => H.dataset.motion === 'off';
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
const css = (name) => getComputedStyle(H).getPropertyValue(name).trim();
const vw = () => H.clientWidth, slugH = () => 36, vh = () => innerHeight - slugH();
const fine = matchMedia('(hover:hover) and (pointer:fine)');
const EASE = { settle: 'cubic-bezier(.2,.9,.25,1.08)', slide: 'cubic-bezier(.3,0,.1,1)', lift: 'cubic-bezier(.4,0,.6,1)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ticks = new Set();
let now = performance.now();
(function loop(t) { const dt = Math.min(.05, (t - now) / 1000 || .016); now = t; for (const f of [...ticks]) f(dt, t); requestAnimationFrame(loop); })(now);
/* run f(0..1) for ms, resolve at the end; stop() ends it early */
function tween(ms, f) { let stop; const p = new Promise((res) => { const t0 = now; const step = (dt, t) => { const k = clamp((t - t0) / ms); f(k); if (k === 1) { ticks.delete(step); res(true); } }; stop = () => { ticks.delete(step); res(false); }; ticks.add(step); }); p.stop = stop; return p; }
const today = new Date();
const DATE = `${today.toLocaleDateString('en-GB', { weekday: 'long' })} ${today.getDate()} ${today.toLocaleDateString('en-GB', { month: 'long' })} ${today.getFullYear()}`;
const seedOf = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* a finger or a mouse: tap(node, fn) without firing after a drag */
const mounts = [];

/* the bar at the foot */
const slug = $('.slug'), contents = $('[data-contents]'), cBtn = $('[data-contents-btn]');
const Contents = {
  get open() { return contents.hasAttribute('data-open'); },
  set(v) { contents.toggleAttribute('data-open', v); contents.inert = !v; cBtn.setAttribute('aria-expanded', v); const s = $('.contents__sheet'); s.toggleAttribute('data-scrolls', s.scrollHeight > s.clientHeight + 1); },
};
cBtn.addEventListener('click', () => Contents.set(!Contents.open));
D.addEventListener('pointerdown', (e) => { if (Contents.open && !contents.contains(e.target) && !cBtn.contains(e.target)) Contents.set(false); });
D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Contents.open) { Contents.set(false); cBtn.focus(); } });
slug.addEventListener('focusout', (e) => { if (Contents.open && e.relatedTarget && !slug.contains(e.relatedTarget)) Contents.set(false); });
/* the sheet can be pulled down by its body */
{ let y0 = null, s = $('.contents__sheet');
  s.addEventListener('touchstart', (e) => { y0 = s.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  s.addEventListener('touchend', (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) Contents.set(false); }); }
function paintSwitches() {
  const night = H.dataset.edition === 'night', off = still();
  for (const b of $$('[data-sw=edition]')) { b.setAttribute('aria-pressed', night); b.setAttribute('aria-label', night ? 'Night edition' : 'Day edition'); $('b', b).textContent = night ? 'Night' : 'Day'; }
  for (const b of $$('[data-sw=motion]')) { b.setAttribute('aria-pressed', !off); $('b', b).textContent = off ? 'off' : 'on'; }
}
paintSwitches();
D.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-sw]'); if (!b) return;
  if (b.dataset.sw === 'edition') { H.dataset.edition = H.dataset.edition === 'night' ? 'day' : 'night'; keep('cal-edition', H.dataset.edition); dispatchEvent(new Event('edition')); }
  else { if (still()) delete H.dataset.motion; else H.dataset.motion = 'off'; keep('cal-motion', still() ? 'off' : 'on'); dispatchEvent(new Event('motion')); }
  paintSwitches();
});
