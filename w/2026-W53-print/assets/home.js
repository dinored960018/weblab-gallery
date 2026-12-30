// 한권공장 — 첫 쪽의 장면들. 값은 전부 price.js(HK.quote)에서 온다.
(function () {
  'use strict';
  const { $, $$, RM, rel, clamp } = HKS, D = HKD, won = HK.won;
  const wide = matchMedia('(min-width:1024px)');
  const num = (n) => n.toLocaleString('ko-KR');

  // 1 — 첫 화면 띠
  (function hero() {
    let qty = 1; const out = $('#hero-qty'); if (!out) return;
    const draw = () => {
      const s = { qty }, q = HK.quote(s);
      out.textContent = qty; $('#hero-price').textContent = won(q.total);
      $('#hero-note').textContent = `무선 제본 · ${q.leadLabel}` + (qty > 1 ? ` · 권당 ${won(q.perCopy)}` : '');
      $('#hero-ed').textContent = `1 / ${qty}`;
      const go = $('#hero-go'); go.href = HKS.priceUrl(HK.norm(s)); go.textContent = qty === 1 ? '이대로 한 권 찍기' : `이대로 ${qty}부 찍기`;
    };
    HKS.stepper(out, { min: 1, max: D.MAXQTY, get: () => qty, set: (v) => { qty = v; draw(); } });
    $('#hero-bar').addEventListener('submit', (e) => e.preventDefault());
  })();

  // 2 — 부수 장면: 책이 부수만큼 늘어선다
  (function lot() {
    const sec = $('#lot'); if (!sec) return;
    const cv = $('#lot-cv'), ctx = cv.getContext('2d'), out = $('#lot-qty'), lines = $$('.lot-l', sec), jumps = $$('[data-lot]', sec), bar = $('.lot-bar', sec), say = $('.lot-say', sec);
    const LN = Math.log(D.MAXQTY), A = .06, B = .86;
    const nFor = (p) => (p <= A ? 1 : p >= A + B ? D.MAXQTY : Math.max(1, Math.round(Math.exp(((p - A) / B) * LN))));
    const pFor = (n) => (n <= 1 ? 0 : A + (B * Math.log(n)) / LN + .004);
    let n = 1, forced = 0, W = 0, H = 0, dpr = 1, books = [], raf = 0, mips = null;
    // 그림자를 미리 구워 둔 책 그림(크기별)
    const img = new Image(); img.src = rel + 'assets/img/book.webp';
    img.onload = () => {
      const bw = 653, bh = 1202, sx = 54, sy = 62, full = document.createElement('canvas'); full.width = bw + sx; full.height = bh + sy;
      const sh = document.createElement('canvas'); sh.width = bw; sh.height = bh; const sc = sh.getContext('2d');
      sc.drawImage(img, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#16268f'; sc.fillRect(0, 0, bw, bh);
      const fc = full.getContext('2d'); fc.drawImage(sh, sx, sy); fc.drawImage(img, 0, 0);
      mips = [full]; let prev = full;
      for (let i = 0; i < 4; i++) { const c = document.createElement('canvas'); c.width = Math.ceil(prev.width / 2); c.height = Math.ceil(prev.height / 2); c.getContext('2d').drawImage(prev, 0, 0, c.width, c.height); mips.push(c); prev = c; }
      size(); go();
    };
    function size() {
      const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); place(true);
    }
    // 책을 놓을 칸: 넓은 화면은 오른쪽 절반, 좁은 화면은 문장 아래
    function region() {
      const pad = parseFloat(getComputedStyle(sec).getPropertyValue('--pad')) || 20, barTop = bar.getBoundingClientRect().top - cv.getBoundingClientRect().top;
      if (W >= 1024) return { x: W * .5, y: 96, w: W * .5 - pad - 40, h: barTop - 96 - 44 };
      const top = say.getBoundingClientRect().bottom - cv.getBoundingClientRect().top + 14;
      return { x: pad, y: top, w: W - pad * 2 - 14, h: barTop - top - 30 };
    }
    function place(snap) {
      if (!W) return;
      const R = region(), ar = 653 / 1202, ox = .62, oy = .8; let best = null;
      for (let rows = 1; rows <= 14; rows++) {
        const cols = Math.ceil(n / rows), h = Math.min(R.h / (rows * oy + (1 - oy)), (R.w / (cols * ox + (1 - ox))) / ar);
        if (!best || h > best.h) best = { rows, cols, h };
      }
      const { rows, cols, h } = best, w = h * ar, tw = w * (cols * ox + (1 - ox)), th = h * (rows * oy + (1 - oy));
      const x0 = R.x + (R.w - tw) / (W >= 1024 ? 1 : 2), y0 = R.y + (R.h - th) / 2;
      const first = books[0];
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), c = i % cols, t = { x: x0 + c * w * ox + (r % 2 ? w * ox * .5 * (cols > 1 ? 1 : 0) * 0 : 0), y: y0 + r * h * oy, h };
        if (!books[i]) books[i] = first ? { x: first.x, y: first.y, h: first.h, a: 0 } : { x: t.x, y: t.y + 40, h: t.h, a: 0 };
        books[i].t = t; if (snap) Object.assign(books[i], t, { a: 1 });
      }
      books.length = n;
    }
    function drawBooks() {
      raf = 0; if (!mips) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      let moving = false; const k = RM ? 1 : .16;
      for (let i = books.length - 1; i >= 0; i--) {
        const b = books[i], t = b.t; b.x += (t.x - b.x) * k; b.y += (t.y - b.y) * k; b.h += (t.h - b.h) * k; b.a += (1 - b.a) * (RM ? 1 : .2);
        if (Math.abs(t.x - b.x) + Math.abs(t.y - b.y) + Math.abs(t.h - b.h) > .4 || b.a < .98) moving = true; else { b.x = t.x; b.y = t.y; b.h = t.h; b.a = 1; }
        const s = b.h / 1202; let m = 0; while (m < mips.length - 1 && s * dpr < 1 / (2 << m)) m++;
        const mp = mips[m]; ctx.globalAlpha = b.a; ctx.drawImage(mp, b.x, b.y, 707 * s, 1264 * s);
      }
      ctx.globalAlpha = 1;
      if (moving) go();
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(drawBooks); };
    function set(v) {
      v = clamp(Math.round(v), 1, D.MAXQTY); if (v === n) return; n = v; place(false); go();
      const q = HK.quote({ qty: n });
      out.textContent = n; HKS.roll($('#lot-per'), won(q.perCopy)); $('#lot-total').textContent = won(q.total);
      $('#lot-note').textContent = `${q.leadLabel} · ` + (q.off ? `부수 할인 ${Math.round(q.off * 100)}%` : '부수 할인 없음');
      cv.setAttribute('aria-label', `빈 책 ${n}권이 늘어선 모습`);
      const at = n >= 300 ? 300 : n >= 100 ? 100 : n >= 10 ? 10 : 1;
      lines.forEach((l) => l.classList.toggle('on', +l.dataset.at === at));
      jumps.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.lot === n));
    }
    // 단추로 바꾸면 스크롤 자리도 그 부수에 맞춘다
    function jump(v) {
      v = clamp(v, 1, D.MAXQTY); forced = v; set(v);
      const span = sec.offsetHeight - innerHeight; if (span <= 0 || RM) return;
      scrollTo({ top: sec.getBoundingClientRect().top + scrollY + pFor(v) * span, behavior: 'instant' });
    }
    ['wheel', 'touchmove', 'keydown'].forEach((ev) => addEventListener(ev, (e) => { if (ev !== 'keydown' || /^(Arrow|Page|Home|End| )/.test(e.key)) forced = 0; }, { passive: true }));
    HKS.stepper(out, { min: 1, max: D.MAXQTY, get: () => n, set: jump });
    jumps.forEach((b) => b.addEventListener('click', () => jump(+b.dataset.lot)));
    HKS.onFrame(() => { if (RM || forced) return; const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; set(nFor(HKS.prog(sec))); });
    addEventListener('resize', () => { size(); go(); });
  })();

  // 3 — 글자가 한 자씩 찬다
  (function fill() {
    const sec = $('.say'); if (!sec) return;
    const all = [];
    $$('[data-fill]', sec).forEach((p) => { const text = p.textContent; p.setAttribute('aria-label', text); p.textContent = ''; for (const ch of text) { const i = document.createElement('i'); i.textContent = ch === ' ' ? '\u00a0' : ch; i.setAttribute('aria-hidden', 'true'); p.append(i); all.push(i); } });
    if (RM) return;
    HKS.onFrame(() => { const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const p = clamp((innerHeight * .55 - r.top) / (r.height - innerHeight * .9), 0, 1), k = Math.ceil(p * (all.length + 1)); all.forEach((i, j) => i.classList.toggle('on', j < k)); });
  })();

  // 4 — 만들 수 있는 책: 내릴 때마다 한 권씩 바뀐다
  (function kinds() {
    const sec = $('#kinds'); if (!sec) return;
    const items = $$('.kind', sec), nav = $$('[data-kind]', sec); let cur = 0;
    const show = (i) => { if (i === cur) return; cur = i; items.forEach((k, j) => k.classList.toggle('on', j === i)); nav.forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); };
    nav.forEach((b, i) => b.addEventListener('click', () => { const span = sec.offsetHeight - innerHeight; scrollTo({ top: sec.getBoundingClientRect().top + scrollY + ((i + .5) / items.length) * span, behavior: 'instant' }); }));
    if (RM) return;
    HKS.onFrame(() => { const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; show(Math.min(items.length - 1, Math.floor(HKS.prog(sec) * items.length))); });
  })();

  // 5 — 가까운 사진이 들어오며 제 크기가 된다
  (function shots() {
    const list = $$('.shot'); if (!list.length || RM) return;
    HKS.onFrame(() => list.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) s.style.setProperty('--in', clamp(1 - r.top / innerHeight, 0, 1).toFixed(3)); }));
  })();

  // 6 — 인쇄 길: 세로로 내리면 가로로 흐른다
  (function press() {
    const sec = $('#press'); if (!sec) return;
    const track = $('#press-track'), dot = $('#press-dot'), idx = $('#press-i'), line = $('.press-line', sec), sts = $$('.st', sec);
    HKS.onFrame(() => {
      const pin = !RM && wide.matches; sec.classList.toggle('pinned', pin);
      if (!pin) { track.style.removeProperty('--tx'); return; }
      const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      const p = HKS.prog(sec), last = sts[sts.length - 1], max = last.offsetLeft + last.offsetWidth - innerWidth + 56;
      const pb = $('.press-bar', sec); if (pb) pb.style.setProperty('--bx', (p * pb.offsetWidth / 2).toFixed(1));
      track.style.setProperty('--tx', (-p * max).toFixed(1)); dot.style.setProperty('--x', (p * (line.offsetWidth - 12)).toFixed(1));
      idx.textContent = '0' + (1 + Math.min(5, Math.round(p * 5)));
      sts.forEach((st) => { const b = st.getBoundingClientRect(); st.classList.toggle('on', b.left < innerWidth * .8 && b.right > innerWidth * .3); });
    });
  })();

  // 7 — 가격: 네 가지를 바꾸면 큰 숫자가 바뀐다
  (function price() {
    const bar = $('#pz-bar'); if (!bar) return;
    const s = { size: D.DEFAULT.size, pages: D.DEFAULT.pages, bind: D.DEFAULT.bind, qty: 1 }, per = $('#pz-per'), warn = $('#pz-warn');
    let shown = '';
    function draw() {
      const q = HK.quote(s), text = num(q.perCopy);
      HKS.roll(per, text);
      $('#pz-pages').textContent = s.pages; $('#pz-qty').textContent = s.qty; $('#pz-total').textContent = '합계 ' + won(q.total);
      $('#pz-note').textContent = `${q.label} · ${q.leadLabel} · 책등 ${q.spine}mm`;
      $('#pz-go').href = HKS.priceUrl(HK.norm(s));
      $$('input[name=pz-size]', bar).forEach((i) => (i.checked = i.value === s.size)); $$('input[name=pz-bind]', bar).forEach((i) => (i.checked = i.value === s.bind));
      const w = HK.check(s)[0]; warn.hidden = !w; warn.textContent = '';
      if (w) { warn.append(w.msg + ' ' + w.why); if (w.fix) { const b = document.createElement('button'); b.type = 'button'; b.textContent = w.fix.label; b.addEventListener('click', () => { Object.assign(s, w.fix.patch); draw(); }); warn.append(b); } }
    }
    bar.addEventListener('change', (e) => { if (e.target.name === 'pz-size') s.size = e.target.value; if (e.target.name === 'pz-bind') s.bind = e.target.value; draw(); });
    bar.addEventListener('submit', (e) => e.preventDefault());
    HKS.stepper($('#pz-pages'), { min: 8, max: 600, step: () => (s.bind === 'jung' ? 4 : 8), get: () => s.pages, set: (v) => { s.pages = v; draw(); } });
    HKS.stepper($('#pz-qty'), { min: 1, max: D.MAXQTY, get: () => s.qty, set: (v) => { s.qty = v; draw(); } });
    HKS.pz = { set(p) { Object.assign(s, p); draw(); }, get: () => Object.assign({}, s) };
    draw();
  })();

  // 9 — 재단 전 / 재단 후
  (function cut() {
    const v = $('#fp-v'); if (!v) return;
    const btns = $$('[data-cut]');
    btns.forEach((b) => b.addEventListener('click', () => { const on = b.dataset.cut === '1'; v.classList.toggle('cut', on); btns.forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  })();
})();
