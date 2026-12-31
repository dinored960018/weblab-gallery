/*! 한권공장 책장. 틀: Codrops 「Book Preview with BookBlock」. 고쳐 쓴 것이고 받은 그대로가 아니다. 사용 조건은 about/LICENSE-template.txt
   bookshelf.js 와 BookBlock 의 동작을 라이브러리 없이 새로 적었다. (c) Codrops, https://tympanus.net/codrops/ */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wrap = $('#scroll-wrap'), narrow = matchMedia('(max-width:56em)'), still = matchMedia('(prefers-reduced-motion:reduce)');
  const SPEED = 700, SIDES = 0.8, FLIP = 0.4;
  const done = (...els) => Promise.allSettled(els.flatMap((el) => el.getAnimations({ subtree: true })).filter((a) => a.animationName).map((a) => a.finished));

  // 책장 넘기기. 넓은 화면은 두 쪽, 좁은 화면은 한 쪽씩
  class Pages {
    constructor(root) {
      this.root = root; this.box = $('.bb-bookblock', root); this.items = $$('.bb-item', root); this.sides = $$('.bb-custom-side', root);
      this.prevB = $('.bb-nav-prev', root); this.nextB = $('.bb-nav-next', root); this.say = $('[role=status].vh', root);
      this.at = 0; this.busy = false;
      this.prevB.onclick = () => this.go(-1); this.nextB.onclick = () => this.go(1);
      let x = null;
      this.box.addEventListener('pointerdown', (e) => { x = e.pointerType === 'mouse' || e.target.closest('input,textarea') ? null : e.clientX; });
      this.box.addEventListener('pointerup', (e) => { if (x !== null && Math.abs(e.clientX - x) > 50) this.go(e.clientX < x ? 1 : -1); x = null; });
      this.show();
    }
    step() { return narrow.matches ? 1 : 2; }
    end(d) { const n = narrow.matches ? this.at + d : (this.at >> 1 << 1) + 2 * d; return n < 0 || n >= this.sides.length ? null : n; }
    show() {
      this.items.forEach((it, i) => it.classList.toggle('on', i === this.at >> 1));
      this.sides.forEach((s, i) => s.classList.toggle('on', i === this.at));
      this.prevB.setAttribute('aria-disabled', this.end(-1) === null); this.nextB.setAttribute('aria-disabled', this.end(1) === null);
      const all = this.sides.length;
      this.say.textContent = narrow.matches ? `${all}쪽 가운데 ${this.at + 1}쪽` : `${all / 2}장 가운데 ${(this.at >> 1) + 1}장`;
    }
    face(side, cls) { // side 번째 쪽이 보이는 면
      const f = document.createElement('div'); f.className = 'bb-face ' + cls;
      if (side !== null) {
        const it = this.items[side >> 1].cloneNode(true); it.classList.add('on');
        $$('.bb-custom-side', it).forEach((s, i) => s.classList.toggle('on', i === side % 2));
        $$('[id]', it).forEach((e) => e.removeAttribute('id')); $$('[name]', it).forEach((e) => e.removeAttribute('name'));
        f.append(it); if (side % 2) f.classList.add('R');
      }
      const s = document.createElement('div'); s.className = 'bb-shade'; f.append(s);
      return f;
    }
    async go(d) {
      const to = this.end(d);
      if (this.busy || to === null) return;
      if (still.matches) { this.at = to; this.show(); return; }
      this.busy = true;
      const one = narrow.matches, a = one ? this.at : this.at >> 1 << 1, page = (c, ...f) => { const p = document.createElement('div'); p.className = 'bb-page ' + c; p.setAttribute('aria-hidden', 'true'); p.inert = true; p.append(...f); return p; };
      const lo = Math.min(a, to), hi = Math.max(a, to); // lo 가 앞, hi 가 뒤
      const under = this.face(one ? hi : hi + 1, ''), left = one ? null : this.face(lo, ''), front = this.face(one ? lo : lo + 1, ''), back = this.face(one ? null : hi, 'back');
      const leaf = page('m', front, back), made = [page('r', under), leaf]; if (left) made.push(page('l', left));
      const easing = 'ease-in-out', turn = ['rotateY(0deg)', 'rotateY(-180deg)'], sh = (f, k, delay) => f && f.lastChild.animate({ opacity: k }, { duration: SPEED / 2, delay, easing, fill: 'both' });
      this.box.append(...made);
      const next = d > 0;
      const main = leaf.animate({ transform: next ? turn : turn.slice().reverse() }, { duration: SPEED, easing, fill: 'both' });
      if (next) { sh(under, [SIDES, 0], 0); sh(front, [0, FLIP], 0); sh(back, [FLIP, 0], SPEED / 2); sh(left, [0, SIDES], SPEED / 2); }
      else { sh(left, [SIDES, 0], 0); sh(back, [0, FLIP], 0); sh(front, [FLIP, 0], SPEED / 2); sh(under, [0, SIDES], SPEED / 2); }
      this.at = to; this.show();
      await main.finished.catch(() => {});
      made.forEach((m) => m.remove()); this.busy = false;
    }
    first() { this.at = 0; this.show(); }
    // 어떤 자리(id)가 있는 쪽으로 간다. 바로 옆 장이면 넘기고 멀면 그 장을 편다
    to(id) {
      const node = document.getElementById(id), i = this.sides.findIndex((s) => s === node || s.contains(node)); if (i < 0) return false;
      const near = narrow.matches ? i - this.at : (i >> 1) - (this.at >> 1);
      if (Math.abs(near) === 1 && !this.busy) this.go(near); else { this.at = i; this.show(); }
      node.scrollIntoView({ block: 'nearest' }); return true;
    }
  }

  let open = null;
  class Book {
    constructor(fig) {
      this.fig = fig; this.id = $('.book', fig).dataset.book; this.big = $('#book-' + this.id); this.pages = new Pages(this.big);
      this.openB = $('[data-open]', fig); this.infoB = $('[data-details]', fig); this.closeB = $('.close-details', fig);
      this.openB.onclick = () => this.open(); $('.perspective', fig).onclick = () => this.open(); $('.bb-nav-close', this.big).onclick = () => this.close();
      if (this.infoB) {
        this.infoB.onclick = () => this.info(true); this.closeB.onclick = () => this.info(false);
        fig.addEventListener('click', (e) => { if (e.target === fig && fig.classList.contains('details-open')) this.info(false); });
        fig.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.info(false); });
        fig.addEventListener('focusout', (e) => { if (e.relatedTarget && !fig.contains(e.relatedTarget)) this.info(false, false); });
      }
    }
    info(on, back = true) {
      if (this.fig.classList.contains('details-open') === on) return;
      this.fig.classList.toggle('details-open', on); this.infoB.setAttribute('aria-expanded', on);
      if (on) ($('input', this.fig) || this.closeB).focus({ preventScroll: true }); else if (back) this.infoB.focus({ preventScroll: true });
    }
    async open(at) {
      if (open) return; open = this;
      this.fig.classList.remove('close'); this.big.classList.remove('hide'); this.big.hidden = false;
      this.pages.first(); if (at) this.pages.to(at);
      $$('img', this.big).forEach((i) => { i.loading = 'eager'; });
      this.fig.classList.add('open'); this.big.classList.add('show');
      document.documentElement.classList.add('reading'); wrap.inert = true;
      (this.id === 'mine' && !narrow.matches && (!at || at === 'm-start') ? $('#m-title') : this.big).focus({ preventScroll: true });
    }
    async close() {
      if (open !== this || this.big.classList.contains('hide')) return;
      this.fig.classList.replace('open', 'close'); this.big.classList.replace('show', 'hide');
      document.documentElement.classList.remove('reading'); wrap.inert = false;
      this.openB.focus({ preventScroll: true });
      await done(this.big, this.fig);
      this.big.hidden = true; this.big.classList.remove('hide'); this.fig.classList.remove('close'); this.pages.first(); open = null;
    }
  }
  // 안쪽 쪽: 책 한 권이 펼쳐진 채로 있다. 주소의 # 자리로 그 장을 편다
  const page = $('.bb-custom-wrapper.still');
  if (page) {
    if (document.body.dataset.page === 'price' && /[?&](size|pages|bind|qty|ax)=/.test(location.search) || /[?&]ax=/.test(location.search)) { location.replace('../index.html' + location.search + (/[?&]ax=/.test(location.search) ? '' : '#m-quote')); return; }
    if (location.hash === '#slip' || location.hash === '#opt' || location.hash === '#quote') { location.replace('../index.html#m-' + location.hash.slice(1)); return; }
    const pages = new Pages(page), jump = () => { const id = decodeURIComponent(location.hash.slice(1)); if (!id) pages.first(); else if (pages.to(id)) mark(document.getElementById(id)); };
    addEventListener('hashchange', jump); if (location.hash) jump();
    page.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) jump(); });
    narrow.addEventListener('change', () => pages.show());
    addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') pages.go(e.key === 'ArrowRight' ? 1 : -1); });
    return;
  }
  function mark(n) { $$('.at').forEach((x) => x.classList.remove('at')); (n.closest('table') || n).classList.add('at'); }

  const shelf = $$('#bookshelf > figure').map((f) => new Book(f)), mineBook = shelf.find((b) => b.id === 'mine');
  globalThis.SHELF = {
    info: (id) => shelf.find((b) => b.id === id).info(true),
    openMine: async (at) => { shelf.forEach((b) => b.infoB && b.info(false, false)); if (open === mineBook) mineBook.pages.to(at); else await mineBook.open(at); },
  };
  mineBook.big.addEventListener('click', (e) => { const b = e.target.closest('[data-to]'); if (b) mineBook.pages.to(b.dataset.to); });
  const byHash = () => { const id = location.hash.slice(1); if (id.startsWith('m-') && document.getElementById(id)) globalThis.SHELF.openMine(id); };
  addEventListener('hashchange', byHash); byHash();
  narrow.addEventListener('change', () => open && open.pages.show());

  addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); open.close(); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !(e.target.matches && e.target.matches('input,textarea'))) { e.preventDefault(); open.pages.go(e.key === 'ArrowRight' ? 1 : -1); }
    else if (e.key === 'Tab') {
      const f = $$('a[href],button,input,textarea', open.big).filter((x) => x.offsetParent && !x.disabled && !x.closest('.bb-page') && (x.type !== 'radio' || x.checked));
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    }
  });
})();
