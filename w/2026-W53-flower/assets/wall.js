// 꽃같은소리 사진 벽. Codrops 「Thumbnail Grid with Expanding Preview」의 움직임을 jQuery 없이 다시 쓴 것이다. LICENSE-template.txt
// WALL(격자, { label, fill(p, li) }): 누른 사진의 줄 아래로 칸이 벌어지고, 같은 줄이면 내용과 화살표만, 다른 줄이면 칸이 옮겨 간다.
globalThis.WALL = (grid, { label, fill, change = () => {} }) => {
  const SPEED = 350, GAP = 10, MIN = 500, items = [...grid.children], still = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  let open = null, pos = new Map(), raf = 0;
  const thumb = (li) => li.firstElementChild, after = (f) => (still.matches ? f() : setTimeout(f, SPEED));
  function measure() { items.forEach((l) => { l.style.height = ''; }); pos = new Map([...grid.children].filter((l) => !l.hidden).map((l) => [l, { top: l.getBoundingClientRect().top + scrollY, h: thumb(l).offsetHeight }])); }
  function scrollToY(y) {
    cancelAnimationFrame(raf); y = Math.max(0, y); if (still.matches) return scrollTo(0, y);
    const a = scrollY, t0 = performance.now(), step = (t) => { const p = Math.min(1, (t - t0) / SPEED); scrollTo(0, a + (y - a) * (.5 - Math.cos(p * Math.PI) / 2)); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  }
  function make() {
    const full = el('div', { className: 'og-fullimg' }), details = el('div', { className: 'og-details' });
    const x = el('button', { type: 'button', className: 'og-close', ariaLabel: '닫기' }); x.onclick = () => hide(true);
    return { full, details, box: el('div', { className: 'og-expander', role: 'region', ariaLabel: label }, el('div', { className: 'og-inner' }, x, full, details)) };
  }
  function picture(p, id, alt) {
    const im = new Image(); p.pic = id; im.alt = alt; im.width = im.height = 1000; im.onload = () => { if (p.pic === id) p.full.replaceChildren(im); };
    p.full.replaceChildren(); if (getComputedStyle(p.full).display !== 'none') im.src = `${grid.dataset.root || ''}assets/img/${id}.webp`;
  }
  function need(p) { const i = p.box.firstElementChild, cs = getComputedStyle(i), d = p.details; d.style.height = 'auto'; d.style.alignSelf = 'flex-start'; const v = d.offsetHeight; d.style.height = d.style.alignSelf = ''; return v + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); }
  function setHeights(p) { const h = pos.get(p.li).h; p.h = Math.max(innerHeight - h - GAP, MIN, Math.ceil(need(p))); p.box.style.height = p.h + 'px'; p.li.style.height = h + GAP + p.h + 'px'; }
  // 내용이 바뀌어 칸이 모자라면 칸만 늘린다. top 을 주면 칸의 처음부터 보이게 옮긴다
  function fit(p, top) { p.box.scrollTop = 0; if (need(p) > p.h) setHeights(p); if (top) place(p); }
  function place(p) { const { top, h } = pos.get(p.li), all = h + GAP + p.h; scrollToY(all <= innerHeight ? top : p.h < innerHeight ? top + all - innerHeight : top + h + GAP); }
  const mark = (li, on) => { li.classList.toggle('og-expanded', on); thumb(li).setAttribute('aria-expanded', on); };
  function show(li) {
    const top = pos.get(li).top;
    if (open && pos.get(open.li).top === top) { // 같은 줄이면 벌어진 채로 내용과 화살표만 옮긴다
      const p = open, old = p.li; mark(old, false); for (const e of [old, li, p.box]) e.style.transition = 'none';
      old.style.height = ''; p.li = li; li.append(p.box); li.style.height = pos.get(li).h + GAP + p.h + 'px'; mark(li, true); fill(p, li); setHeights(p);
      void li.offsetHeight; for (const e of [old, li, p.box]) e.style.transition = ''; place(p); return change();
    }
    if (open) hide(false);
    const p = make(); p.li = li; open = p; li.style.height = pos.get(li).h + 'px'; li.append(p.box); fill(p, li); void li.offsetHeight; setHeights(p); place(p);
    thumb(li).setAttribute('aria-expanded', 'true'); after(() => { if (open === p) mark(p.li, true); }); change();
  }
  function hide(focus) {
    const p = open; if (!p) return; open = null; mark(p.li, false); p.box.style.height = 0; p.li.style.height = pos.get(p.li).h + 'px'; p.box.inert = true;
    after(() => { p.box.remove(); if (!open || open.li !== p.li) p.li.style.height = ''; }); if (focus) thumb(p.li).focus({ preventScroll: true }); change();
  }
  const drop = () => { if (!open) return; const p = open; open = null; mark(p.li, false); p.box.remove(); };
  grid.addEventListener('click', (e) => { const t = e.target.closest('.og-thumb'); if (!t) return; const li = t.parentElement; open?.li === li ? hide(false) : show(li); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) hide(true); });
  let w = innerWidth, tm; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(tm); tm = setTimeout(() => { const li = open?.li; drop(); measure(); if (li && !li.hidden && li.contains(document.activeElement)) show(li); }, 250); });
  measure(); document.fonts?.ready.then(() => { if (!open) measure(); });
  return { items, show, hide, drop, measure, fit, picture, after, get open() { return open; } };
};
