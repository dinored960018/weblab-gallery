(() => {
  'use strict';
  const D = document, H = D.documentElement, B = D.body, $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, wide = matchMedia('(min-width:768px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const p3io = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, p4o = (t) => 1 - Math.pow(1 - t, 4), p4io = (t) => t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2;
  const sine = (t) => -(Math.cos(Math.PI * t) - 1) / 2, quadO = (t) => 1 - (1 - t) * (1 - t), expoO = (t) => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t), p2o = (t) => 1 - Math.pow(1 - t, 3);
  let vw = innerWidth, vh = innerHeight, y = scrollY;
  const run = (ms, fn, done) => { if (RM || ms <= 0) { fn(1); done && done(); return () => {}; } let t0 = 0, on = true; const f = (t) => { if (!on) return; t0 = t0 || t; const k = clamp((t - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(f); else done && done(); }; requestAnimationFrame(f); return () => { on = false; }; };

  /* ── 부드러운 휠 (보간 .1). 손가락 · 글쇠 · 스크롤 막대는 건드리지 않는다 ── */
  let goal = y, moving = false, self = -1;
  const locked = () => H.classList.contains('lock');
  const glide = () => { const c = scrollY, d = goal - c; if (Math.abs(d) < .6 || locked()) { moving = false; if (!locked()) scrollTo(0, goal); return; } self = c + d * .1; if (Math.abs(self - c) < .5) self = c + Math.sign(d) * .5; scrollTo(0, self); requestAnimationFrame(glide); };
  const go = (to) => { goal = clamp(to, 0, H.scrollHeight - vh); if (!moving) { moving = true; requestAnimationFrame(glide); } };
  if (!RM && !matchMedia('(pointer:coarse)').matches) addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented) return; if (locked()) { e.preventDefault(); return; }
    if (e.target.closest('.pill ul') && $('.pill ul').scrollHeight > $('.pill ul').clientHeight) return; if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); if (!moving) goal = scrollY; snapOff(); go(goal + e.deltaY * (e.deltaMode === 1 ? 32 : 1));
  }, { passive: false });
  let snapStop = null, at = 0; const snapOff = () => { if (snapStop) { snapStop(); snapStop = null; } };
  const slideTo = (to, ms, ez) => { snapOff(); moving = false; const a = scrollY; at = a; snapStop = run(ms, (k) => { if (Math.abs(scrollY - at) > 4) { snapOff(); return; } scrollTo(0, mix(a, to, ez(k))); at = scrollY; }, () => { snapStop = null; goal = to; }); };

  /* ── 글 나누기: 줄 · 낱말 · 글자 ── */
  const raw = new Map();
  const split = (el) => {
    if (!raw.has(el)) raw.set(el, el.innerHTML); else el.innerHTML = raw.get(el);
    const kind = el.dataset.r; const words = []; const walk = (n) => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = D.createDocumentFragment(); for (const w of c.textContent.split(/(\s+)/)) { if (!w) continue; if (/^\s+$/.test(w)) { f.append(' '); continue; } const s = D.createElement('span'); s.textContent = w; s.style.display = 'inline-block'; f.append(s); words.push(s); } c.replaceWith(f); } else if (c.nodeType === 1 && !c.matches('svg,.slot,br')) walk(c); else if (c.nodeType === 1 && c.matches('svg')) words.push(c); } };
    walk(el);
    if (kind === 'lines') {
      const L = []; for (const w of words) { const q = w.getBoundingClientRect(), t = q.top + q.height / 2; const l = L[L.length - 1]; if (l && Math.abs(l.t - t) < parseFloat(getComputedStyle(el).fontSize) * .45) l.w.push(w); else L.push({ t, w: [w] }); }
      const html = L.map((l, i) => `<span class="lm"><span class="ln" style="--i:${i}">${l.w.map((w) => w.nodeName === 'svg' ? w.outerHTML : w.textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join(' ')}</span></span>`).join(' '); el.innerHTML = html;
    } else {
      let i = 0; for (const w of words) { const parts = kind === 'chars' && w.nodeName !== 'svg' ? [...w.textContent] : [null]; const f = D.createDocumentFragment(); for (const c of parts) { const m = D.createElement('span'); m.className = 'wm'; const s = D.createElement('span'); s.className = 'wd'; s.style.setProperty('--i', i++); if (c === null) s.append(w.nodeName === 'svg' ? w.cloneNode(true) : w.textContent); else s.textContent = c; m.append(s); f.append(m); } w.replaceWith(f); }
    }
    el.classList.add('split');
  };

  /* ── 등장: 스크롤 좌표로 잰다. 건너뛰어 내려가도 위의 것은 모두 켜진다 ── */
  let R = []; const OFF = { rule: .2, lines: .2, words: .3, chars: .3, img: .4, fade: .2 };
  const measure = () => { R = $$('[data-r]:not(.in)').map((el) => { const b = (el.dataset.r === 'fade' && el.closest('.ph,.full') || el).getBoundingClientRect(), top = b.top + scrollY; return { el, at: Math.min(top - vh * (1 - +(el.dataset.o || OFF[el.dataset.r])), H.scrollHeight - vh - 2) }; }); };
  const reveal = () => { if (H.classList.contains('hold')) return; R = R.filter((r) => { if (y < r.at) return true; r.el.classList.add('in'); return false; }); };

  /* ── 첫 화면: 사진 한 장을 여덟 겹으로 오려 캔버스에 따로 움직인다 ── */
  const hero = $('.hero'); let draw = () => {}, heroScroll = () => {};
  if (hero) {
    const cv = $('canvas', hero), cx = cv.getContext('2d'), scene = $('.hero__scene', hero), L = JSON.parse(cv.dataset.layers), [A, C] = JSON.parse(cv.dataset.to), names = $$('.nm', hero), nav = $('.hero__mid', hero), year = $('.hero__year', hero);
    let imgs = [], dpr = 1, prog = 0;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); };
    draw = () => {
      if (!imgs.length) return; const W = cv.width, HH = cv.height, ratio = L.W / L.H, w = Math.max(1.02 * W, 1.06 * HH * ratio), h = w / ratio, n = imgs.length; cx.clearRect(0, 0, W, HH);
      for (let i = n - 1; i >= 0; i--) {
        const t = 1 - i / (n - 1), q = prog * .7, tx = mix(A[0], C[0], t) * q / 100 * w, ty = mix(A[1], C[1], t) * q / 100 * h, s = 1 + (mix(A[2], C[2], t) - 1) * q, b = L.box[i], k = w * s / L.W;
        cx.drawImage(imgs[i], W / 2 + tx - w * s / 2 + b[0] * k, HH / 2 + ty - h * s / 2 + b[1] * k, (b[2] - b[0]) * k, (b[3] - b[1]) * k);
      }
      cx.fillStyle = `rgba(0,0,0,${.3 * (1 - prog / 1.5)})`; cx.fillRect(0, 0, W, HH);
    };
    heroScroll = () => {
      if (y > hero.offsetHeight) return; const p = RM ? 0 : clamp(y / (1.5 * vh)) * 1.5; if (Math.abs(p - prog) > 1e-4) { prog = p; draw(); }
      const k = clamp(p / .45); names[0].style.transform = `translateX(${-110 * k}%)`; names[1].style.transform = `translateX(${110 * k}%)`; nav.style.opacity = year.style.opacity = 1 - k; nav.style.visibility = k >= 1 ? 'hidden' : '';
    };
    const intro = () => {
      size(); draw(); hero.classList.add('go'); const rule = $('.rule', nav), items = $$('.nav>*', nav).filter((e) => e.offsetParent), chars = $$('.nm .c>span', hero);
      const skip = RM || scrollY > 10 || H.classList.contains('arrive') || location.hash; if (skip) { rule.classList.add('in'); H.classList.remove('hold'); reveal(); return; }
      H.classList.add('lock'); scene.style.clipPath = 'inset(48% 46%)'; chars.forEach((c) => { c.style.transform = 'translateX(1.05em)'; }); items.forEach((e) => { e.style.opacity = 0; }); year.style.opacity = 0;
      const mag = (t) => 1 - Math.pow(1 - t, 3.2); let half = false, free = false;
      run(3600, (k) => {
        const t = k * 3.6, a = p4o(clamp(t)), b = p4io(clamp((t - 1) / 2));
        cv.style.transform = `scale(${mix(mix(1.4, 1.2, a), 1, b)})`; scene.style.clipPath = t < 1 ? `inset(${mix(100, 48, a)}% ${mix(100, 46, a)}%)`.replace(/100%/g, '50%') : `inset(${mix(48, 0, b)}% ${mix(46, 0, b)}%)`;
        chars.forEach((c, i) => { c.style.transform = `translateX(${1.05 * (1 - p4io(clamp((t - 1 - i * .01) / 2)))}em)`; });
        if (t > 2 && !half) { half = true; rule.classList.add('in'); }
        items.forEach((e, i) => { const q = mag(clamp((t - 2 - i * .15) / .6)); e.style.opacity = q; e.style.transform = `translateX(${50 * (1 - q)}%)`; }); year.style.opacity = clamp(t - 2);
        if (t > 2.4 && !free) { free = true; H.classList.remove('lock', 'hold'); goal = scrollY; reveal(); }
      }, () => { scene.style.clipPath = ''; cv.style.transform = ''; [...chars, ...items].forEach((e) => { e.style.transform = ''; e.style.opacity = ''; }); year.style.opacity = ''; });
    };
    H.classList.add('hold');
    Promise.all(L.src.map((s) => { const im = new Image(); im.src = s; return im.decode().catch(() => {}).then(() => im); })).then((r) => { imgs = r; return D.fonts.ready; }).then(intro);
    addEventListener('resize', () => { size(); draw(); });
  }

  /* ── 연표 ── */
  const tl = $('.tl'), items = tl ? $$('.ti', tl).map((el, i) => ({ el, im: $('.ti__im', el), cut: $('.ti__cut', el), img: $('img', el), yr: $$('.yr', tl)[i], p: -1 })) : [];
  const line = tl && $('.tl__run', tl), tip = tl && $('.tl__tip', tl);
  const timeline = () => {
    if (!tl) return; const r = tl.getBoundingClientRect(); if (r.top > vh * 1.2 || r.bottom < -vh * .4) { if (r.bottom < 0) items.forEach((i) => { if (i.p !== 1) set(i, 1); i.yr.classList.add('on'); i.el.classList.remove('on'); i.el.classList.add('seen'); }); return; }
    const g = clamp((vh / 2 - r.top) / r.height); line.style.height = g * r.height + 'px'; tip.style.transform = `rotate(${45 + 2610 * g}deg)`;
    for (const i of items) {
      if (!wide.matches) { if (i.p !== -1) { i.p = -1; i.cut.style.clipPath = i.img.style.transform = ''; } const e = i.el.getBoundingClientRect(), on = e.top <= vh / 2 && e.bottom > vh / 2; i.el.classList.toggle('on', on); if (on || e.bottom <= vh / 2) i.el.classList.add('seen'); continue; }
      const b = i.im.getBoundingClientRect(), h = i.im.offsetHeight, top = b.top + (b.height - h) / 2; set(i, sine(clamp((vh - top) / (vh / 2 + h / 2)))); const c = i.yr.getBoundingClientRect(); i.yr.classList.toggle('on', c.top + c.height / 2 <= vh / 2 + 1);
    }
  };
  const set = (i, p) => { if (!wide.matches) return; if (RM) p = 1; if (Math.abs(p - i.p) < 5e-4) return; i.p = p; i.cut.style.clipPath = `inset(0 0 ${(1 - p) * 100}% 0)`; i.img.style.transform = `translateY(${-30 * (1 - p)}%)`; };

  /* ── 어긋난 속도 ── */
  const par = $$('[data-v]').map((el) => ({ el, box: el.closest('[data-box]') || el.parentElement, v: +el.dataset.v, s: el.dataset.s || '' }));
  const parallax = () => { if (RM) return; for (const p of par) { if (!wide.matches && p.v === -.2) { p.el.style.transform = ''; continue; } const b = p.box.getBoundingClientRect(); if (b.bottom < -vh * .3 || b.top > vh * 1.3) continue; const k = clamp((vh - b.top) / (vh + b.height)) * 2 - 1; p.el.style.transform = `translate3d(0,${(k * -p.v * vh).toFixed(2)}px,0) ${p.s}`; } };

  /* ── 작품 쪽: 첫 사진이 제목 속 자리로 줄어든다 ── */
  const targ = $('.ph0__t'), slot = $('.slot'), hcr = $('.ph0 .cred'); let F = null;
  const flipSize = () => { if (!targ) return; targ.style.cssText = ''; slot.style.width = ''; const h = $('.ph0').getBoundingClientRect(), s = slot.getBoundingClientRect(); F = { w: h.width, h: h.height, sx: s.left - h.left, sy: s.top - h.top, sw: s.width, sh: s.height, end: Math.max(1, s.top + scrollY + s.height / 2 - .35 * vh) }; };
  const flip = () => { if (!F) return; const k = quadO(clamp(y / F.end)); if (y <= 0) { targ.style.cssText = ''; slot.style.width = '0px'; } else { targ.style.cssText = `inset:auto;left:${mix(0, F.sx, k)}px;top:${mix(0, F.sy, k)}px;width:${mix(F.w, F.sw, k)}px;height:${mix(F.h, F.sh, k)}px`; slot.style.width = F.sw * k + 'px'; } if (hcr) hcr.style.opacity = y > 0 ? 0 : ''; };

  /* ── 붙잡아 두고 넘기는 사진 셋 ── */
  let touching = false; addEventListener('touchstart', () => { touching = true; snapOff(); }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { touching = false; }, { passive: true });
  const st = $('.stack'), sl = st ? $$('.sl', st) : []; let idle = 0;
  const stack = () => {
    if (!st || sl.length < 2) return; const b = st.getBoundingClientRect(), n = sl.length, span = st.offsetHeight - $('.stack__v').offsetHeight, t = clamp(-b.top / span) * (n - 1); if (b.top > vh || b.bottom < 0) { if (st.dataset.k === String(t)) return; } st.dataset.k = t;
    sl.forEach((e, i) => { const out = quadO(clamp(t - i)), inn = quadO(clamp(t - (i - 1))), m = $('.sl__m', e), im = $('img', e), c = $('.sl__c', e), k = $('.sl__k', e), end = i === n - 1; e.style.visibility = (i > 0 && inn <= 0) || (!end && out >= 1) ? 'hidden' : '';
      if (wide.matches) { m.style.clipPath = ''; e.style.clipPath = !end && out > 0 ? `inset(0 0 ${out * 100}% 0)` : ''; e.style.transform = i && inn < 1 ? `translateY(${15 * (1 - inn)}%)` : ''; im.style.transform = !end ? `translateY(${-15 * out}%)` : ''; k.style.opacity = i ? .9 * (1 - inn) : 0; c.style.transform = i ? `translateY(${-100 * (1 - inn)}%)` : ''; }
      else { e.style.clipPath = e.style.transform = ''; im.style.transform = `translateY(${-11.5 + (i ? 11.5 * (1 - inn) : 0) - (end ? 0 : 11.5 * out)}%)`; m.style.clipPath = !end && out > 0 ? `inset(0 0 ${out * 100}% 0)` : ''; c.style.transform = !end ? `translateY(${100 * out}%)` : ''; } });
    clearTimeout(idle); if (!RM && !touching && t > .01 && t < n - 1.01 && Math.abs(t - Math.round(t)) > .004 && !snapStop) idle = setTimeout(() => { if (!moving && !locked()) slideTo(scrollY + st.getBoundingClientRect().top + Math.round(t) * span / (n - 1), 800, (k) => 1 - Math.pow(1 - k, 4)); }, 180);
  };

  /* ── 꼬리말: 벽돌이 이름 속에서 아래로 흐른다 ── */
  const foot = $('.foot'), brick = $$('.foot image'); let bk = 1;
  const footer = () => { if (!foot) return; const b = foot.getBoundingClientRect(); B.classList.toggle('foot-in', B.classList.contains('proj') && b.top < vh * .5); if (brick.length && b.top < vh) { const k = RM ? 1 : clamp((vh - b.top) / b.height); if (Math.abs(k - bk) > 1e-4) { bk = k; brick.forEach((i) => i.setAttribute('y', -i.dataset.h * (1 - k))); } } };

  /* ── 작품 쪽 머리 · 알약 ── */
  const head = $('.phead'), pill = $('.pill'); let last = y, acc = 0;
  const header = () => { if (head) { head.classList.toggle('dark', head.dataset.dark === '1' || y > .02 * vh); const max = H.scrollHeight - vh; head.classList.toggle('hide', max > vh && y / max >= .08 && !head.contains(D.activeElement)); }
    if (pill) { const d = y - last; if (d) { acc = Math.sign(d) === Math.sign(acc) ? acc + d : d; const past = $('#hero').getBoundingClientRect().bottom < 0; if (acc <= -16 && past) pill.classList.add('show'); else if (acc >= 16 || !past) { pill.classList.remove('show'); pillSet(false); } } last = y; } };
  let pk = 0, pstop = null, pOpen = false;
  const pillDraw = (k) => { const b = $('.pill__b', pill), nav = $('nav', pill), rem = parseFloat(getComputedStyle(H).fontSize), W = Math.min(23.25 * rem, vw - 2 * rem), h = 2.5 * rem, e = expoO(clamp(k / .8)), x = $('.pill__x', pill), li = $$('li', pill); nav.style.width = W + 'px'; const Hh = nav.offsetHeight + h;
    b.style.width = mix(11.75 * rem, W, e) + 'px'; b.style.height = mix(h, Hh, e) + 'px'; $('.pill__l span', pill).style.transform = `translateX(${110 * e}%)`; x.style.transform = `translateX(${-(W / 2 - 1.75 * rem) * e}px)`; const [i1, i2] = x.children, d = .125 * 1.5 * rem; i1.style.transform = `translateY(${d * e}px) rotate(${45 * e}deg)`; i2.style.transform = `translateY(${-d * e}px) rotate(${-45 * e}deg)`; const f = expoO(clamp((k - .1) / .7)); li.forEach((l, i) => { l.style.transform = `translateX(${-(6 + 10 * i) * rem * (1 - f)}px)`; }); };
  const pillSet = (o) => { if (!pill || o === pOpen) return; pOpen = o; $('button', pill).setAttribute('aria-expanded', o); if (o) pill.classList.add('open'); pstop && pstop(); const a = pk, b = o ? .8 : 0, ms = Math.abs(b - a) * 1000 / (o ? 1 : 1.35); pstop = run(ms, (k) => { pk = mix(a, b, k); pillDraw(pk); }, () => { if (!pOpen) pill.classList.remove('open'); }); };
  if (pill) { pillDraw(0); $('button', pill).addEventListener('click', () => pillSet(!pOpen)); D.addEventListener('pointerdown', (e) => { if (!pill.contains(e.target)) pillSet(false); }); D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pOpen) { pillSet(false); $('button', pill).focus(); } }); addEventListener('resize', () => pillDraw(pk)); }

  /* ── 전화기 메뉴 ── */
  const menu = $('.menu'); let mstop = null, opener = null;
  const menuDraw = (li, f, ky, off) => { li.forEach((a, i) => { const k = ky(i); a.style.transform = `translateY(${off * (1 - k)}px)`; a.style.opacity = k; }); };
  const openMenu = (btn) => { opener = btn; H.classList.add('lock'); menu.style.visibility = 'visible'; mstop && mstop(); $$('body>*').forEach((e) => { if (e !== menu && e.tagName !== 'SCRIPT') e.inert = true; }); btn.setAttribute('aria-expanded', 'true'); const li = $$('li a', menu), f = $('.menu__f', menu); $('.menu__t button', menu).focus({ preventScroll: true });
    mstop = run(1700, (k) => { const t = k * 1.7; menu.style.clipPath = `inset(0 0 ${(1 - p3io(clamp(t))) * 100}% 0)`; menuDraw(li, f, (i) => p2o(clamp(t - .4 - i * .15)), 80); const q = p3io(clamp((t - .9) / .6)); f.style.opacity = q; f.style.transform = `translateY(${40 * (1 - q)}px)`; }); };
  const shutMenu = (then) => { mstop && mstop(); const li = $$('li a', menu), f = $('.menu__f', menu); mstop = run(700, (k) => { const t = k * .7; menuDraw(li, f, (i) => 1 - clamp((t - i * .05) / .2), -80); f.style.opacity = 1 - clamp(t / .2); menu.style.clipPath = `inset(0 0 ${p2o(clamp((t - .3) / .4)) * 100}% 0)`; }, () => { menu.style.visibility = ''; H.classList.remove('lock'); $$('body>*').forEach((e) => { e.inert = false; }); if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.focus({ preventScroll: true }); } then && then(); }); };
  if (menu) { $$('[data-menu]').forEach((b) => b.addEventListener('click', () => openMenu(b))); $('.menu__t button', menu).addEventListener('click', () => shutMenu()); D.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.style.visibility === 'visible') shutMenu(); }); wide.addEventListener('change', () => { if (wide.matches && menu.style.visibility === 'visible') shutMenu(); }); }

  /* ── 영상 ── */
  const film = $('.film'); if (film) { const v = $('video', film); $('.film__btn', film).addEventListener('click', () => { film.classList.add('play'); v.controls = true; v.currentTime = 0; const p = v.play(); p && p.catch(() => {}); v.focus({ preventScroll: true }); }); v.addEventListener('ended', () => { film.classList.remove('play'); v.controls = false; $('.film__btn', film).focus({ preventScroll: true }); }); }

  /* ── 쪽 넘김 ── */
  const veil = $('.veil'), main = $('main'); const store = (k, v) => { try { v === undefined ? 0 : sessionStorage.setItem(k, v); return sessionStorage.getItem(k); } catch (e) { return null; } };
  const leave = (href, src) => { H.classList.add('lock'); veil.style.visibility = 'visible'; const d = $('.veil__d'), im = $('.veil__i'), i = $('img', im); if (src) i.src = src; else i.hidden = true; const go2 = () => { store('cz-in', src ? '2' : '1'); location.href = href; }; const main2 = [main, foot && !main.contains(foot) ? foot : null].filter(Boolean);
    const start = () => run(src ? 800 : 600, (k) => { const e = p3io(k); d.style.opacity = src ? .7 * clamp(k * 800 / 600) : k; if (src) { main2.forEach((m) => { m.style.transform = `translateY(${-100 * e}px)`; }); im.style.clipPath = `inset(${(1 - e) * 100}% 0 0 0)`; } }, go2); if (src) i.decode().catch(() => {}).then(start); else start(); };
  D.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target) return; const u = new URL(a.href, location.href); if (u.protocol === 'mailto:' || u.origin !== location.origin && location.protocol !== 'file:') return;
    if (u.pathname === location.pathname) { const t = u.hash ? $(u.hash) : B; if (!t) return; e.preventDefault(); const jump = () => { const to = u.hash ? t.getBoundingClientRect().top + scrollY : 0; if (RM) scrollTo(0, to); else slideTo(clamp(to, 0, H.scrollHeight - vh), 1200, (k) => 1 - Math.pow(1 - k, 4)); if (u.hash) { history.replaceState(null, '', u.hash); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }; menu && menu.style.visibility === 'visible' ? shutMenu(jump) : jump(); return; }
    if (RM) return; e.preventDefault(); leave(u.href, a.dataset.hero); });
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  if (H.classList.contains('arrive')) { const im = $('.ph0__t img'), ok = () => { requestAnimationFrame(() => requestAnimationFrame(() => { H.classList.add('shown'); setTimeout(() => H.classList.remove('arrive', 'shown'), 650); })); }; Promise.race([im ? im.decode().catch(() => {}) : 0, new Promise((r) => setTimeout(r, 1500))]).then(ok); }

  /* ── 한 틀 ── */
  const frame = () => { y = scrollY; reveal(); heroScroll(); timeline(); parallax(); flip(); stack(); footer(); header(); };
  let tick = false; addEventListener('scroll', () => { if (!moving && !snapStop) goal = scrollY; else if (snapStop && Math.abs(scrollY - at) > 4) { snapOff(); goal = scrollY; } else if (moving && Math.abs(scrollY - self) > 3) { moving = false; goal = scrollY; } if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; frame(); }); } }, { passive: true });
  const layout = () => { vw = innerWidth; vh = innerHeight; $$('[data-r=lines],[data-r=words],[data-r=chars]').forEach(split); $$('.ti').forEach((t) => t.style.setProperty('--ih', $('.ti__im', t).offsetHeight + 'px')); flipSize(); measure(); frame(); };
  let lw = innerWidth; addEventListener('resize', () => { vh = innerHeight; if (innerWidth !== lw) { lw = innerWidth; layout(); } else { flipSize(); measure(); frame(); } });
  const begin = () => { layout(); if (location.hash && $(location.hash)) { const t = $(location.hash); scrollTo(0, t.getBoundingClientRect().top + scrollY); y = goal = scrollY; frame(); } H.classList.add('ready'); };
  D.fonts.load('550 20px "Instrument Sans"').catch(() => {}).then(() => D.fonts.ready).then(begin); addEventListener('load', () => { measure(); frame(); });
})();
