/* The roll: pages are joined at their feet, the address follows, links run the loom */
const roll = $('#roll');
let current = H.dataset.page;
const onRoll = PAGES.some((p) => p.id === current);
const tpl = (id) => $(`template[data-for="${id}"]`);
/* one h1 to a document: pages that roll in, and every copy on the loom, carry an h2 instead */
function demote(v) { for (const h of $$('h1', v)) { const n = D.createElement('h2'); for (const a of h.attributes) n.setAttribute(a.name, a.value); n.append(...h.childNodes); h.replaceWith(n); } return v; }
const make = (id, main) => { const v = tpl(id).content.firstElementChild.cloneNode(true); if (!main) demote(v); return v; };
const views = () => $$(':scope>.view', roll);

/* headline fitting: shrink in steps while the line limit is exceeded */
function fit(root) {
  for (const n of $$('[data-fit]', root)) {
    const max = +n.dataset.fit; let f = 1; n.style.setProperty('--fit', 1);
    const lines = () => Math.round(n.clientHeight / parseFloat(getComputedStyle(n).lineHeight));
    while (n.clientHeight && lines() > max && f > .5) { f -= .02; n.style.setProperty('--fit', f.toFixed(2)); }
    const out = n.nextElementSibling; if (out?.matches('[data-readout]')) out.textContent = `${['', 'One line', 'Two lines', 'Three lines'][max]}: stopped at ${Math.round(parseFloat(getComputedStyle(n).fontSize))}px, ${Math.round(f * 100)}% of the full height.`;
  }
}

/* printing in */
const PLATE = ['var(--cyan)', 'var(--magenta)', 'var(--yellow)', 'var(--ink)'];
const HEDS = '.banner,.h1,.h2,.h3', TEXT = '.legs>p,.story>p:not(.label),.dek,.def dd,.corr p,.obit p,.teaser p,.desk__head .agate,.caption,.pull', BLOCK = '.slab.opener,.strip,.piece,.marks>i,.r-cut,.r-sec';
let queue = 0, plate = 0;
const Arrive = {
  list: new Set(),
  add(root) {
    if (still()) return; const line = vh() * .98;
    for (const n of $$(`${HEDS},${TEXT},${BLOCK}`, root)) { if (n.closest('.puzzle,.pie,.lastc,.contents,[data-wefted],.proof__s .scale__r,.fits,.bar,.rag,.pgrid') || n.closest('[data-unprinted]')) continue; if (n.getBoundingClientRect().top < line) continue; const rule = n.matches('hr'); n.setAttribute(rule ? 'data-rule' : 'data-unprinted', ''); this.list.add(n); }
    for (const c of $$('.ht', root)) if (c.getBoundingClientRect().top > line && !c.closest('.puzzle')) { c.setAttribute('data-apart', ''); }
  },
  show(n) { n.removeAttribute('data-unprinted'); n.removeAttribute('data-rule'); this.list.delete(n); },
  all(root = D) { for (const n of [...this.list]) if (root === D || root.contains(n)) this.show(n); for (const n of $$('[data-apart]', root)) n.removeAttribute('data-apart'); },
  play(n) {
    if (n.matches('hr')) { n.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 448, easing: EASE.slide }); this.show(n); n.style.transformOrigin = '0'; return; }
    if (n.matches(BLOCK)) { this.show(n); n.setAttribute('data-arr', ''); setTimeout(() => n.removeAttribute('data-arr'), 1300); return; }
    if (n.matches(HEDS)) { this.show(n); this.press(n); return; }
    this.stamp(n); this.show(n);
  },
  press(n) { const o = Math.max(2, parseFloat(getComputedStyle(n).fontSize) * .075), c = getComputedStyle(n), cy = c.getPropertyValue('--cyan'), ma = c.getPropertyValue('--magenta'), ink = c.color, no = 'rgba(0,0,0,0)';
    const k = (offset, col, a, b, d, easing) => ({ offset, color: col, webkitTextStrokeColor: col, textShadow: `${-d}px 0 ${a}, ${d}px 0 ${b}`, easing });
    n.animate([k(0, no, cy, no, o, 'steps(1)'), k(.24, no, cy, ma, o, 'steps(1)'), k(.48, ink, cy, ma, o, EASE.slide), k(1, ink, cy, ma, 0, 'linear')], { duration: 680, fill: 'backwards' }); },
  stamp(n) {
    if (n.dataset.stamping) return; n.dataset.stamping = 1; const w = D.createTreeWalker(n, 4), nodes = []; while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('svg')) nodes.push(w.currentNode);
    const spans = []; for (const t of nodes) { const f = D.createDocumentFragment(); for (const part of t.data.split(/(\s+)/)) { if (!part) continue; if (/^\s+$/.test(part)) f.append(part); else { const s = el('span', 'inking'); s.textContent = part; spans.push(s); f.append(s); } } t.replaceWith(f); }
    const tops = spans.map((s) => s.offsetTop), start = Math.max(0, Math.min(420, queue - now)); let ln = -1, last = -1e9, col = 0, end = 0;
    spans.forEach((s, i) => { if (Math.abs(tops[i] - last) > 6) { ln++; col = 0; last = tops[i]; } const at = Math.min(1100, start + ln * 64 + col++ * 24); end = Math.max(end, at); s.style.setProperty('--at', at + 'ms'); s.style.setProperty('--plate', PLATE[plate++ % 4]); });
    queue = now + start + 90;
    setTimeout(() => { for (const s of spans) s.replaceWith(...s.childNodes); n.normalize(); delete n.dataset.stamping; }, end + 580);
  },
  tick() {
    if (this.list.size) { const at = vh() * .9; for (const n of [...this.list]) { if (!n.isConnected) { this.list.delete(n); continue; } const r = n.getBoundingClientRect(); if (r.top > at) continue; if (r.bottom < 0 || H.dataset.loom) this.show(n); else this.play(n); } }
    for (const n of $$('.ht[data-apart]')) { const r = n.getBoundingClientRect(), k = clamp((r.top / vh() - .64) / .3); n.style.setProperty('--off', k.toFixed(3)); if (r.top < vh() * .64) n.removeAttribute('data-apart'); }
  },
};

/* scrolling quickly pulls the plates out of register */
let lastY = scrollY, slip = 0;
const slipTick = () => {
  const y = scrollY, dy = y - lastY; lastY = y; speed = lerp(speed, dy, .3); const want = still() ? 0 : clamp(dy * .09, -5, 5); const was = slip; slip = lerp(slip, want, .22); if (Math.abs(slip) < .04 && !want) slip = 0; if (slip === was) return;
  for (const n of slipping) { const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { if (n.dataset.slip !== undefined) n.removeAttribute('data-slip'); continue; } n.toggleAttribute('data-slip', slip !== 0); n.style.setProperty('--slip', slip.toFixed(2)); }
};
let slipping = [], speed = 0;

const Roll = {
  mount(v) {
    if (v.mounted) return; v.mounted = true; for (const n of $$('[data-today]', v)) n.textContent = DATE; $$('.bill,.piece,.mini__word', v).forEach((n) => n.setAttribute('translate', 'no'));
    fit(v); Halftone.add(v); for (const f of mounts) f(v); Arrive.add(v); slipping = $$('.banner,.h1,.h2,.h3,.bill,.folio__name,canvas[data-ht]', roll);
  },
  index: (id) => PAGES.findIndex((p) => p.id === id),
  grow() {
    if (!onRoll || H.dataset.loom === 'turn') return; const vs = views(), last = vs[vs.length - 1], r = last.getBoundingClientRect(); if (r.bottom > innerHeight * 2.2) return; const next = PAGES[this.index(last.dataset.view) + 1]; if (!next) return; const v = make(next.id); roll.append(v); this.mount(v);
  },
  back() { /* pull the roll back past its head: the page before is joined on above */
    const first = views()[0], p = PAGES[this.index(first?.dataset.view) - 1]; if (!p || !onRoll) return false; const v = make(p.id); roll.prepend(v); this.mount(v); Arrive.all(v); const y = first.querySelector(':scope>.margin').getBoundingClientRect().top + scrollY; scrollTo(0, y); lastY = scrollY; return true;
  },
  here() { if (!onRoll) return; const mid = vh() * .5; let on = null; for (const v of views()) if ((v.querySelector(':scope>.margin') || v).getBoundingClientRect().top <= mid) on = v; on ||= views()[0]; if (on && on.dataset.view !== current) this.set(on.dataset.view); },
  set(id, push) {
    current = id; const p = [...PAGES, ...DATA.extra].find((x) => x.id === id); D.title = p.title; H.dataset.page = id; try { history[push ? 'pushState' : 'replaceState']({ id }, '', p.file); } catch { /* file:// keeps its address */ }
    for (const a of $$('.contents__list a')) a.toggleAttribute('aria-current', a.dataset.id === id), a.dataset.id === id && a.setAttribute('aria-current', 'page');
    $('[data-slugpatch]').className = `patch patch--solid patch--${p.patch}`; const n = $('[data-slugname]'); n.children[0].textContent = p.no; n.children[2].textContent = p.name;
  },
  show(id, push) { for (const v of views()) Halftone.drop(v); Arrive.list.clear(); dispatchEvent(new Event('clear')); const v = make(id, true); roll.replaceChildren(v); this.set(id, push); scrollTo(0, 0); lastY = 0; this.mount(v); return v; },
  read() {
    const v = views().find((x) => x.dataset.view === current) || views()[0]; if (!v) return; const r = v.getBoundingClientRect(), k = clamp(-r.top / Math.max(1, r.height - vh())); const fold = $('.fold', v), say = this.say || (fold ? (fold.getBoundingClientRect().top > vh() * .5 ? 'Still rolled' : 'Let down') : `${Math.round(k * 100)}% read`);
    const w = $('[data-where]'); if (w.textContent !== say) w.textContent = say; $('.slug__scale').style.setProperty('--read', k.toFixed(3));
  },
};
let nextBack = 0;
const wantBack = () => { if (scrollY <= 0 && now > nextBack && !H.dataset.loom && !Contents.open) { nextBack = now + 700; Roll.back(); } };
addEventListener('wheel', (e) => { if (e.deltaY < -4) wantBack(); }, { passive: true });
{ let y0 = 0; addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true }); addEventListener('touchmove', (e) => { if (e.touches[0].clientY - y0 > 60) wantBack(); }, { passive: true }); }

/* links */
const pageOf = (a) => { try { const u = new URL(a.href, location.href); const f = u.pathname.split('/').pop() || 'index.html'; if (u.origin !== location.origin && location.protocol !== 'file:') return null; return PAGES.find((p) => p.file === f) && !u.search ? { p: PAGES.find((p) => p.file === f), hash: u.hash } : null; } catch { return null; } };
D.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = e.target.closest?.('a[href]'); if (!a || a.hasAttribute('data-plain')) return;
  if (a.hasAttribute('data-unroll')) { e.preventDefault(); unroll(a.closest('.view')); return; }
  if (a.getAttribute('href').startsWith('#')) return; const to = pageOf(a); if (!to || location.protocol === 'file:' || H.dataset.loom === 'turn') { return; }
  e.preventDefault(); Contents.set(false); if (to.p.id === current && !to.hash) { scrollTo({ top: views().find((v) => v.dataset.view === current).offsetTop, behavior: still() ? 'auto' : 'smooth' }); return; }
  turnTo(to.p.id, to.hash);
});
function unroll(v) { const f = $('.fold', v), y = f.getBoundingClientRect().top + scrollY + 1; if (still()) { scrollTo(0, y); return; } const y0 = scrollY; let on = true; const stop = () => { on = false; }; addEventListener('wheel', stop, { once: true, passive: true }); addEventListener('touchstart', stop, { once: true, passive: true }); tween(Math.min(2600, 700 + Math.abs(y - y0) * 1.4), (k) => { if (on) scrollTo(0, lerp(y0, y, smooth(k))); }); }
async function turnTo(id, hash) { if (!still()) await Loom.turn(id); else Roll.show(id, true); if (hash) $(hash)?.scrollIntoView(); }
try { history.scrollRestoration = 'manual'; } catch { /* old browser */ }
addEventListener('popstate', (e) => { const id = e.state?.id; if (id && tpl(id)) Roll.show(id); else if (!location.hash) location.reload(); });

addEventListener('motion', () => { if (still()) { Arrive.all(); Loom.clear(); for (const n of slipping) n.removeAttribute('data-slip'); } });
{ let w = vw(), id; addEventListener('resize', () => { clearTimeout(id); id = setTimeout(() => { if (vw() !== w) { w = vw(); fit(roll); dispatchEvent(new Event('refit')); } }, 120); }); }
ticks.add(() => { slipTick(); if (H.dataset.loom === 'turn' || H.dataset.intro) return; Roll.grow(); Roll.here(); Roll.read(); Arrive.tick(); });
