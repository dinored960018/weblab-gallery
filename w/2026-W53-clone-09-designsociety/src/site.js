(() => {
  'use strict';
  const D = document, R = D.documentElement, B = D.body;
  const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const E = { p1io: (t) => (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), p4io: (t) => (t < .5 ? 16 * t ** 5 : 1 - (2 - 2 * t) ** 5 / 2) };
  const OUT5 = 'cubic-bezier(.23,1,.32,1)', EXPO = 'cubic-bezier(.16,1,.3,1)', P3 = 'cubic-bezier(.215,.61,.355,1)', IN3 = 'cubic-bezier(.55,.055,.675,.19)';
  // elastic.out(2, .6) 를 linear() 로 옮긴다
  const ELA = (() => { const a = [], s = .6 / (2 * Math.PI) * Math.asin(1 / 2); for (let i = 0; i <= 60; i++) { const t = i / 60; a.push(i ? (2 * 2 ** (-10 * t) * Math.sin((t - s) * 2 * Math.PI / .6) + 1).toFixed(3) : 0); } return `linear(${a.join(',')})`; })();
  let W = R.clientWidth, H = innerHeight;
  const loops = [], views = [];
  const pageTop = (el) => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };

  /* ── 부드러운 휠 (데스크톱만) ── */
  let cur = scrollY, tgt = cur, own = false, set = -1;
  const smooth = hover && !reduce;
  const maxY = () => R.scrollHeight - H;
  if (smooth) addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented) return; e.preventDefault(); if (locked()) return;
    if (!own) { cur = tgt = scrollY; own = true; }
    tgt = clamp(tgt + e.deltaY * (e.deltaMode === 1 ? 16 : 1), 0, maxY());
  }, { passive: false });
  addEventListener('scroll', () => { if (own && Math.abs(scrollY - set) > 3) own = false; }, { passive: true });
  // 스크롤 막대가 자리를 차지하는 화면에서는 overflow 를 건드리지 않고 입력만 막는다(옆으로 밀리지 않게)
  const locked = () => R.classList.contains('menu-on') || R.classList.contains('is-load');
  if (innerWidth > R.clientWidth) R.classList.add('sb');
  const stop = (e) => { if (locked() && !e.ctrlKey) e.preventDefault(); };
  if (!smooth) addEventListener('wheel', stop, { passive: false });
  addEventListener('touchmove', stop, { passive: false });
  addEventListener('keydown', (e) => { if (locked() && ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '].includes(e.key) && !e.target.closest('a,button')) e.preventDefault(); });
  const goTo = (y) => { y = clamp(y, 0, maxY()); if (smooth) { cur = own ? cur : scrollY; own = true; tgt = y; } else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); };

  /* ── 한 박자 ── */
  let last = 0, dirty = true, seenY = -1;
  const tick = (now) => {
    const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
    if (own) { cur = lerp(cur, tgt, 1 - Math.exp(-3 * dt * 1.6)); if (Math.abs(tgt - cur) < .4) { cur = tgt; own = false; } set = Math.round(cur); scrollTo(0, cur); }
    const y = scrollY;
    if (dirty || y !== seenY) { dirty = false; seenY = y; for (const v of views) v(y); }
    for (const f of loops) f(dt, now);
    requestAnimationFrame(tick);
  };
  // 보이는지: 스크롤 좌표로 본다. 위로 지나간 것도 '들어옴'으로 친다(건너뛰기 대비)
  const seen = (el, ratio, on, off) => { let is = false; views.push(() => { const t = el.getBoundingClientRect().top < H * ratio || (seenY > 0 && seenY >= maxY() - 2 && el.getBoundingClientRect().top < H); if (t !== is) { is = t; if (t) on(); else if (off) off(); } }); };

  /* ── 글줄 나누기 ── */
  const split = (el) => {
    if (el._src == null) el._src = el.innerHTML; const segs = el._src.split(/<br\s*\/?>/i); el.classList.remove('rdy');
    el.innerHTML = segs.map((s) => `<span data-seg style="display:block">${s.trim().split(/ +/).map((w) => `<span style="display:inline-block">${w}</span>`).join(' ')}</span>`).join('');
    const lines = []; $$('[data-seg]', el).forEach((s) => { let top = null, cur; [...s.children].forEach((w) => { if (top === null || Math.abs(w.offsetTop - top) > 4) { top = w.offsetTop; cur = []; lines.push(cur); } cur.push(w.textContent); }); });
    el.innerHTML = lines.map((l) => `<span class="ln"><span class="ln__i"></span></span>`).join(' ');
    const out = $$('.ln__i', el); out.forEach((o, i) => { o.textContent = lines[i].join(' '); }); el.classList.add('rdy'); return out;
  };
  const splitters = [];
  const prep = (el, mode) => {
    const hid = mode === 't' ? 'translateY(135%) rotate(5deg)' : 'translateY(135%)'; let lines, done = false;
    const go = () => { if (done) return; done = true; lines.forEach((l, i) => { l.style.transform = ''; l.animate([{ transform: hid }, { transform: 'none' }], { duration: mode === 't' ? 1400 : 1000, delay: i * (mode === 't' ? 100 : 90), easing: mode === 't' ? OUT5 : EXPO, fill: 'backwards' }); }); };
    const re = () => { lines = split(el); if (!done) lines.forEach((l) => { l.style.transform = hid; }); };
    re(); splitters.push(re); return { go, reset: () => { done = false; }, lines: () => lines, show: () => { done = true; lines.forEach((l) => { l.style.transform = ''; }); } };
  };

  /* ── 글자 뒤섞기 ── */
  const POOL = 'ABCDEFGHIKLMNOPRSTUVXZ0123456789/#[]';
  const scr = (el, ms) => {
    const src = el._scr || (el._scr = el.textContent); if (reduce) return; const id = el._sid = (el._sid || 0) + 1; const t0 = performance.now(); let lastN = -1;
    const f = (n) => { if (el._sid !== id) return; const p = (n - t0) / ms; if (p >= 1) { el.textContent = src; return; } const k = Math.floor((n - t0) / 45); if (k !== lastN) { lastN = k; const cut = Math.floor(p * src.length); el.textContent = [...src].map((c, i) => (i < cut || c === ' ' || c === '\u00a0' ? c : POOL[Math.random() * POOL.length | 0])).join(''); } requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  $$('a[data-scr]').forEach((a) => { a.setAttribute('aria-label', a.textContent.replace(/[[\]]/g, '')); if (hover) { a.addEventListener('mouseenter', () => scr(a, 1200)); a.addEventListener('mouseleave', () => scr(a, 1000)); } });

  /* ── 차림표 ── */
  const drop = $('#menu'), tog = $('.nav__t'); drop.inert = true;
  const menu = (on, back) => { R.classList.toggle('menu-on', on); tog.setAttribute('aria-expanded', on); drop.inert = !on; $('#main').inert = on; const f = $('.foot'); if (f) f.inert = on; if (on) { own = false; $$('.nav__l a').forEach((a, i) => setTimeout(() => scr(a, 700), 450 + i * 40)); } else if (back) tog.focus(); };
  tog.addEventListener('click', () => menu(!R.classList.contains('menu-on')));
  $('.shade').addEventListener('click', () => menu(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && R.classList.contains('menu-on')) menu(false, true); });

  /* ── 화소 넘김 ── */
  const pxT = $('.px-t');
  const wipe = (cover) => new Promise((done) => {
    const cols = 12, rows = Math.ceil(H / (W / cols)), c = D.createElement('canvas'); c.width = cols; c.height = rows; c.style.height = rows * W / cols + 'px'; pxT.replaceChildren(c); pxT.classList.add('on');
    const x = c.getContext('2d'); const st = Array.from({ length: cols * rows }, (_, i) => (i % cols) / (cols - 1) * .27 + Math.random() * .18); const t0 = performance.now();
    const f = (n) => { const t = (n - t0) / 1000; x.clearRect(0, 0, cols, rows); x.fillStyle = '#350AFF'; st.forEach((s, i) => { const a = clamp((t - s) / .15); x.globalAlpha = cover ? a : 1 - a; x.fillRect(i % cols, i / cols | 0, 1, 1); }); if (t < .62) requestAnimationFrame(f); else { if (!cover) { pxT.classList.remove('on'); pxT.replaceChildren(); } done(); } };
    f(t0);
  });
  const file = (p) => p.split('/').pop() || 'index.html';
  addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const u = new URL(a.href, location.href); if (u.protocol !== location.protocol || u.host !== location.host || !/\.html$/.test(u.pathname)) return;
    if (file(u.pathname) === file(location.pathname) && !R.classList.contains('is-404')) { e.preventDefault(); menu(false); if (u.hash) { history.replaceState(null, '', u.hash); jump(u.hash); } else goTo(0); return; }
    if (reduce) return; e.preventDefault(); await wipe(true); try { sessionStorage.setItem('br-go', '1'); } catch (_) { /* 저장소가 막혀도 이동은 한다 */ } location.href = a.href;
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { pxT.classList.remove('on'); pxT.replaceChildren(); menu(false); } });
  const jump = (h) => { const el = D.getElementById(h.slice(1)); if (!el) return; if (el.classList.contains('ev__c')) { evPick && evPick($$('.ev__c').indexOf(el), true); goTo(pageTop($('.evs')) - 40); } else goTo(el.id === 'prochaine' ? 0 : pageTop(el) - 20); };

  /* ── 끌어 옮기기 ── */
  let zTop = 5;
  $$('[data-drag]').forEach((el) => {
    let x = 0, y = 0, sx, sy, on = false, mv = false, rot = 0, lim, lx = 0; const box = el.closest('.about__s,.foot__m,.ct');
    const put = (mx = 0, my = 0) => { el.style.transform = `translate(${x + mx}px,${y + my}px) rotate(${rot}deg) scale(${mv ? 1.05 : 1})`; };
    el.addEventListener('dragstart', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => { if (e.button) return; on = true; mv = false; sx = e.clientX - x; sy = e.clientY - y; lx = e.clientX; const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(); lim = [x + b.left - r.left, x + b.right - r.right, y + b.top - r.top, y + b.bottom - r.bottom]; });
    addEventListener('pointermove', (e) => {
      if (!on) return; const nx = e.clientX - sx, ny = e.clientY - sy; if (!mv && Math.hypot(nx - x, ny - y) < 8) return;
      if (!mv) { mv = true; el.classList.add('drag'); el.style.zIndex = ++zTop; el.style.transition = 'filter .25s'; try { el.setPointerCapture(e.pointerId); } catch (_) { /* 이미 놓은 손 */ } }
      x = clamp(nx, lim[0], lim[1]); y = clamp(ny, lim[2], lim[3]); rot = lerp(rot, clamp((e.clientX - lx) * .8, -14, 14), .35); lx = e.clientX; put();
    });
    const up = () => { if (!on) return; on = false; if (mv) { const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); }; el.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', stop, true), 60); } mv = false; rot = 0; el.classList.remove('drag'); el.style.transition = 'transform .25s ' + P3 + ',filter .25s'; put(); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    if (hover && !reduce) { el.addEventListener('mousemove', (e) => { if (on) return; const r = el.getBoundingClientRect(); el.style.transition = 'transform .3s ' + P3 + ',filter .25s'; put((e.clientX - r.left - r.width / 2) / r.width * 10, (e.clientY - r.top - r.height / 2) / r.height * 10); }); el.addEventListener('mouseleave', () => { if (!on) put(); }); }
  });
  if (hover && !reduce) $$('[data-deform]').forEach((el) => {
    const box = el.closest('.foot__l div') || el;
    box.addEventListener('mousemove', (e) => { const r = box.getBoundingClientRect(), o = (e.clientX - r.left - r.width / 2) / (r.width / 2), i = (e.clientY - r.top - r.height / 2) / (r.height / 2); el.style.transition = 'transform .1s ease-out'; el.style.transform = `perspective(1000px) scale(1.05) rotateX(${-15 * i}deg) rotateY(${15 * o}deg) skew(${5 * o}deg,${5 * i}deg)`; });
    box.addEventListener('mouseleave', () => { el.style.transition = 'transform .6s cubic-bezier(.25,1,.5,1)'; el.style.transform = 'perspective(1000px)'; });
  });

  /* ── 흐르는 띠 ── */
  const flow = (box, g, speed, live) => {
    let w = 0, x = 0; const fit = () => { $$(':scope > [data-clone]', box).forEach((c) => c.remove()); w = g.getBoundingClientRect().width; if (!w) return; for (let n = Math.ceil(W / w) + 1; n > 0; n--) { const c = g.cloneNode(true); c.dataset.clone = ''; c.setAttribute('aria-hidden', 'true'); box.append(c); } };
    fit(); refits.push(fit); if (reduce) return;
    loops.push((dt) => { if (!w) return; const r = box.getBoundingClientRect(); if (r.bottom < -100 || r.top > H + 100) return; x = (x + speed() * dt) % w; for (const c of box.children) c.style.transform = `translate3d(${-x}px,0,0)`; });
  };
  const refits = [];
  $$('[data-mq]').forEach((m) => flow(m, m.firstElementChild, () => 75));
  $$('[data-strip]').forEach((m) => { m.style.display = 'flex'; flow(m, m.firstElementChild, () => W * (W > 1024 ? .02 : .1)); });

  /* ── 첫 화면 ── */
  const hero = $('.hero'); let heroGo = () => {};
  if (hero) {
    const lines = $$('.ln__i', hero), caps = $$('.hero__c', hero);
    heroGo = () => { lines.forEach((l, i) => { l.style.opacity = 1; if (!reduce) l.animate([{ transform: 'translateY(135%) rotate(4deg)' }, { transform: 'none' }], { duration: 1400, delay: i * 100, easing: OUT5, fill: 'backwards' }); }); caps.forEach((c) => { c.style.opacity = 1; scr(c, 1200); }); };
    if (hover && !reduce) {
      const parts = [0, 1, 2].map((i) => $$('.em .o' + i, hero)), amp = [3, 1.5, .7];
      addEventListener('mousemove', (e) => { if (scrollY > H) return; const dx = clamp((e.clientX - W / 2) / (W / 2), -1, 1), dy = clamp((e.clientY - H / 2) / (H / 2), -1, 1); parts.forEach((p, i) => p.forEach((n) => { n.style.transform = `translate(${dx * amp[i]}px,${dy * amp[i]}px)`; })); }, { passive: true });
      const src = JSON.parse(hero.dataset.trail); let run = 0, px = null, py = 0, k = 0, warm = false;
      hero.addEventListener('pointermove', (e) => {
        if (!warm) { warm = true; src.forEach((s) => { new Image().src = s; }); }
        if (px === null) { px = e.clientX; py = e.clientY; return; } const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; run += Math.abs(dx) + Math.abs(dy); if (run < W / 8) return; run = 0;
        const m = new Image(); m.className = 'trail'; m.alt = ''; m.src = src[k++ % src.length]; hero.append(m); const s = W * .1, r0 = 20 * (Math.random() - .5), r1 = 20 * (Math.random() - .5), x = e.clientX - s / 2 + s * .8 * (Math.random() - .5), y = e.clientY - hero.getBoundingClientRect().top - s / 2;
        m.animate([{ transform: `translate(${x}px,${y}px) rotate(${r0}deg)` }, { transform: `translate(${x + 4 * dx}px,${y + 4 * dy}px) rotate(${r1}deg)` }], { duration: 1500, easing: OUT5, fill: 'forwards' });
        m.animate([{ scale: 1.3 }, { scale: 1 }], { duration: 600, easing: ELA }); m.animate([{ scale: 1 }, { scale: .5 }], { duration: 300, delay: 1600, easing: 'cubic-bezier(.6,-.28,.735,.045)', fill: 'forwards' }).onfinish = () => m.remove();
      });
    }
  }

  /* ── 소개: 낱말이 오른쪽 끝에서 하나씩 ── */
  const wd = $('[data-words]');
  if (wd && !reduce) {
    const sec = wd.closest('.about'); wd.innerHTML = wd.textContent.split(/ +/).map((w) => `<span>${w}</span>`).join(' '); const ws = $$('span', wd), T = .5 + .02 * (ws.length - 1), was = [];
    views.push((y) => { const top = pageTop(sec), p = clamp((y - top) / (sec.offsetHeight - H)) * T; if (y < top - H * 1.2) return; ws.forEach((w, i) => { const v = 1 - E.p4io(clamp((p - i * .02) / .5)); if (was[i] !== v) { was[i] = v; w.style.transform = v ? `translate3d(${v * W}px,0,0)` : 'none'; } }); });
  }

  /* ── 회차 ── */
  let evPick = null; const evs = $('[data-ev]');
  if (evs) {
    const bs = $$('.ev__b', evs), cs = $$('.ev__c', evs), pb = $('[data-pause]', evs); const ts = cs.map((c) => { const t = prep($('[data-t]', c), 't'); t.show(); return t; });
    let at = 0, bar = null, tok = 0, started = false, paused = reduce, vis = false;
    const sync = () => { if (bar) { if (paused || !vis) bar.pause(); else bar.play(); } pb.textContent = paused ? '[Lecture]' : '[Pause]'; pb.setAttribute('aria-pressed', paused); };
    const run = () => { if (bar) bar.cancel(); if (reduce) return; const i = at; bar = $('i', bs[i]).animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 6000 }); bar.onfinish = () => pick((i + 1) % bs.length); sync(); };
    const inn = (c, i) => { if (reduce) return; const an = (e, k, o) => e && e.animate(k, { fill: 'backwards', ...o }); $$('.bdg span', c).forEach((b, j) => an(b, [{ transform: 'translateY(120%) rotate(10deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, delay: j * 100, easing: OUT5 })); $$('.ln__i', c).forEach((l, j) => an(l, [{ transform: 'translateY(135%) rotate(5deg)' }, { transform: 'none' }], { duration: 1400, delay: 100 + j * 100, easing: OUT5 })); an($('.txt', c), [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 400, easing: P3 }); an($('.btn', c), [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 600, easing: P3 }); };
    const pick = async (i, now) => {
      if (i === at && started) return; const id = ++tok, old = cs[at]; at = i; started = true; if (bar) { bar.onfinish = null; bar.cancel(); bar = null; }
      bs.forEach((b, j) => { b.classList.toggle('is-on', j === i); b.setAttribute('aria-pressed', j === i); });
      if (!reduce && !now && old !== cs[i]) { $$('.ln__i', old).forEach((l) => l.animate([{ transform: 'none' }, { transform: 'translateY(-135%) rotate(-2deg)' }], { duration: 600, easing: IN3, fill: 'forwards' })); [$('.txt', old), $('.btn', old), $('.bdg', old)].forEach((e) => e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-20px)', opacity: 0 }], { duration: 500, delay: 100, easing: IN3, fill: 'forwards' })); await wait(620); if (tok !== id) return; }
      cs.forEach((c, j) => { c.getAnimations({ subtree: true }).forEach((a) => a.effect.target.closest('.ink') || a.cancel()); c.classList.toggle('is-on', j === i); }); inn(cs[i], i); run();
    };
    evPick = pick; bs.forEach((b, i) => b.addEventListener('click', () => pick(i)));
    pb.addEventListener('click', () => { paused = !paused; sync(); });
    if (reduce) pb.hidden = true;
    const c0 = cs[0]; if (!reduce) c0.style.opacity = 0;
    seen($('.ev__w', evs), .85, () => { cs.forEach((c) => { c.style.opacity = ''; }); if (!started) { started = true; inn(cs[at], at); setTimeout(run, 1500); } });
    views.push(() => { const r = evs.getBoundingClientRect(), v = r.bottom > 0 && r.top < H; if (v !== vis) { vis = v; sync(); } });
  }

  /* ── 다섯 사람 ── */
  const team = $('[data-team]');
  if (team) {
    const cards = $$('.tc', team); let x = 0, span = 1, on = false, px = 0, py = 0, vel = 0, rot = 0, tx = 0, moved = 0;
    const fit = () => { span = cards[5].offsetLeft - cards[0].offsetLeft; }; fit(); refits.push(fit);
    team.addEventListener('pointerdown', (e) => { on = true; px = e.clientX; py = e.clientY; moved = 0; });
    addEventListener('pointermove', (e) => { if (!on) return; const d = e.clientX - px; px = e.clientX; moved += Math.abs(d); if (moved > 6) team.classList.add('drag'); tx += d; vel = d; });
    const up = () => { on = false; team.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    loops.push((dt) => {
      const r = team.getBoundingClientRect(); if (r.bottom < -50 || r.top > H + 50) return; if (!reduce) tx -= 100 * dt; x = lerp(x, tx, 1 - Math.exp(-9 * dt)); if (!on) vel = 0; rot = lerp(rot, clamp(vel * .12, -6, 6), 1 - Math.exp(-6 * dt)); vel *= .8;
      if (x < -span) { x += span; tx += span; } else if (x > 0) { x -= span; tx -= span; }
      team.style.transform = `translate3d(${x}px,0,0)`; const rr = Math.abs(rot) < .02 ? 0 : rot; if (rr !== team._r) { team._r = rr; cards.forEach((c) => { c.style.transform = rr ? `rotate(${rr}deg)` : ''; }); }
    });
    cards.forEach((c) => {
      const p = $('[data-px]', c), g = $('.tc__g', c); let is = false, id = 0;
      const swap = (v) => { if (v === is) return; is = v; const me = ++id; if (reduce) { p.classList.toggle('on', v); return; } const cv = D.createElement('canvas'); cv.width = cv.height = 8; g.replaceChildren(cv); const q = cv.getContext('2d'); q.fillStyle = '#350AFF'; const mix = () => { const a = [...Array(64).keys()]; for (let i = 63; i; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; const A = mix(), Z = mix(), t0 = performance.now(); let a = 0, z = 0;
        const f = (n) => { if (me !== id) return; const t = (n - t0) / 400; while (a < 64 && a < t * 64) { q.fillRect(A[a] % 8, A[a] / 8 | 0, 1, 1); a++; } if (t >= 1) { p.classList.toggle('on', v); while (z < 64 && z < (t - 1) * 64) { q.clearRect(Z[z] % 8, Z[z] / 8 | 0, 1, 1); z++; } } if (t < 2.05) requestAnimationFrame(f); else g.replaceChildren(); }; requestAnimationFrame(f); };
      if (hover) { p.addEventListener('mouseenter', () => swap(true)); p.addEventListener('mouseleave', () => swap(false)); } else p.addEventListener('click', () => { if (moved < 8) swap(!is); });
    });
  }

  /* ── 회차 쪽: 화소 덮기 · 따라다니는 사진 ── */
  $$('[data-cover]').forEach((sec) => {
    const box = $('.ph__x', sec); if (reduce) return; const cv = D.createElement('canvas'), q = cv.getContext('2d'); box.append(cv); let cols, rows = 6, ord = [], p = 0, want = 0, drawn = -1;
    const fit = () => { cols = W <= 478 ? 6 : W <= 991 ? 10 : 16; cv.width = cols; cv.height = rows; box.style.height = W / cols * rows + 'px'; const pr = Array.from({ length: cols * rows }, (_, i) => [i, 50 * (rows - 1 - (i / cols | 0)) + 300 * Math.random() + 30 * Math.sin(.3 * (i % cols))]).sort((a, b) => a[1] - b[1]); ord = pr.map((v) => v[0]); drawn = -1; }; fit(); refits.push(fit);
    views.push((y) => { want = clamp((y - (pageTop(sec) + sec.offsetHeight - H)) / H); });
    loops.push((dt) => { p = Math.abs(want - p) < .0005 ? want : lerp(p, want, 1 - Math.exp(-9 * dt)); if (p === drawn) return; drawn = p; q.clearRect(0, 0, cols, rows); q.fillStyle = '#ebedf5'; ord.forEach((i, k) => { const a = clamp((p * 1.5 - k / ord.length * 1.4) / .1); if (a) { q.globalAlpha = a; q.fillRect(i % cols, i / cols | 0, 1, 1); } }); });
  });
  const reg = $('[data-follow]');
  if (reg && hover) {
    const fo = D.createElement('div'); fo.className = 'fo'; fo.setAttribute('aria-hidden', 'true'); fo.innerHTML = `<div class="fo__i"></div><span class="fo__l">${reg.dataset.follow}</span>`; B.append(fo); const inn = fo.firstChild; let x = 0, y = 0, tx = 0, ty = 0, prev = null, live = false;
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    loops.push((dt) => { if (Math.abs(tx - x) + Math.abs(ty - y) < .1) return; const k = 1 - Math.exp(-7 * dt); x = lerp(x, tx, k); y = lerp(y, ty, k); fo.style.transform = `translate3d(${x}px,${y}px,0)`; });
    $$('.rw', reg).forEach((r, i) => r.addEventListener('mouseenter', () => {
      if (W < 992) return; const down = prev === null || i > prev, first = prev === null; prev = i; fo.classList.add('on'); if (first) { x = tx; y = ty; }
      const im = $('img', r).cloneNode(); im.loading = 'eager'; [...inn.children].forEach((o) => { o.animate([{ transform: 'none' }, { transform: `translateY(${down ? -100 : 100}%)` }], { duration: reduce ? 1 : 500, easing: 'cubic-bezier(.455,.03,.515,.955)', fill: 'forwards' }).onfinish = () => o.remove(); });
      inn.append(im); if (!first) im.animate([{ transform: `translateY(${down ? 100 : -100}%)` }, { transform: 'none' }], { duration: reduce ? 1 : 500, easing: 'cubic-bezier(.455,.03,.515,.955)' });
    }));
    reg.addEventListener('mouseleave', () => { fo.classList.remove('on'); prev = null; });
  }

  /* ── 클럽 쪽: 사진 더미가 날아간다 ── */
  const fly = $('[data-fly]');
  if (fly && !reduce) {
    const ims = $$('img', fly), r = ims.map((_, i) => 40 * (((i * 7 + 3) % 16) / 15 - .5)), T = .1 * (ims.length - 1) + 1.001; let vis = [];
    views.push((y) => { const top = pageTop(fly), t = clamp((y - top) / (fly.offsetHeight - H)) * T; if (y < top - H * 1.5 || y > top + fly.offsetHeight + H) return;
      ims.forEach((m, i) => { const l = t - .1 * i, on = l > .001; if (on !== vis[i]) { vis[i] = on; m.style.visibility = on ? 'visible' : 'hidden'; if (on) m.animate([{ scale: .9 }, { scale: 1 }], { duration: 500, easing: ELA }); } if (!on) return; const a = E.p1io(clamp(l)), b = clamp((l - .4) / .6) ** 2; m.style.transform = `translate3d(${.01 * r[i] * W * b}px,${-2 * H * b}px,${-W * a}px) rotate(${r[i] * a}deg)`; }); });
  }
  $$('[data-fx=pix]').forEach((el) => {
    if (reduce) return; const cv = D.createElement('canvas'); el.append(cv); const q = cv.getContext('2d'); let c, w; const paint = () => { c = cv.width = Math.max(1, Math.ceil(el.clientWidth / 20)); w = cv.height = Math.max(1, Math.ceil(el.clientHeight / 20)); q.fillStyle = '#350AFF'; q.fillRect(0, 0, c, w); }; paint(); let done = false; refits.push(() => { if (!done) paint(); });
    seen(el, .8, () => { if (done) return; done = true; const st = Array.from({ length: c * w }, (_, i) => i % c * .04 + Math.random() * .2), t0 = performance.now(); const f = (n) => { const t = (n - t0) / 1000; q.clearRect(0, 0, c, w); q.fillStyle = '#350AFF'; st.forEach((s, i) => { q.globalAlpha = 1 - clamp((t - s) / .2); q.fillRect(i % c, i / c | 0, 1, 1); }); if (t < c * .04 + .42) requestAnimationFrame(f); else cv.remove(); }; requestAnimationFrame(f); });
  });

  /* ── 바닥글: 위에서 밀려 내려온다 ── */
  const foot = $('[data-foot]');
  if (foot && !reduce) { const inn = $('.foot__in', foot), dk = $('.foot__d', foot); views.push((y) => { const p = clamp((y + H - pageTop(foot)) / Math.min(H, foot.offsetHeight)); const e = p * p; inn.style.transform = `translate3d(0,${-55 * (1 - e)}%,0)`; dk.style.opacity = .3 * (1 - e); }); }

  /* ── 주소 베끼기 ── */
  const snack = $('.snack'); let sT;
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); } catch (_) { const t = D.createElement('textarea'); t.value = b.dataset.copy; t.style.cssText = 'position:fixed;opacity:0'; B.append(t); t.select(); try { D.execCommand('copy'); } catch (_e) { /* 화면의 주소를 직접 고르면 된다 */ } t.remove(); b.focus({ preventScroll: true }); }
    snack.textContent = snack.dataset.snack; snack.classList.add('on'); clearTimeout(sT); sT = setTimeout(() => { snack.classList.remove('on'); }, 2200);
  }));
  const title = D.title; addEventListener('blur', () => { D.title = B.dataset.away; }); addEventListener('focus', () => { D.title = title; });

  /* ── 시작 ── */
  const start = () => {
    $$('[data-fx=swipe]').forEach((el) => { if (!reduce) seen(el, el.closest('.foot,.about') ? 1 : .8, () => { el.classList.remove('off'); el.classList.add('in'); }, () => { el.classList.remove('in'); el.classList.add('off'); }); });
    $$('[data-fx=mark]').forEach((el, i) => { el.style.setProperty('--d', (i % 5) * .1 + 's'); seen(el, .95, () => el.classList.add('in')); });
    if (!reduce) { $$('[data-fx=lines]').forEach((el) => { const s = prep(el, 'l'); seen(el, .8, s.go); }); $$('.ph [data-t],.nope').forEach((el) => { const s = prep(el, 't'); seen(el, .85, s.go); });
      $$('.ph').forEach((ph) => { $$('.bdg span', ph).forEach((b, j) => b.animate([{ transform: 'translateY(120%) rotate(10deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, delay: j * 100, easing: OUT5, fill: 'backwards' })); $$('.ph__r > *', ph).forEach((b, j) => b.animate([{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 400 + j * 200, easing: P3, fill: 'backwards' })); });
    }
    heroGo(); dirty = true;
  };
  const boot = async () => {
    try { await Promise.race([D.fonts.ready, wait(900)]); } catch (_) { /* 글꼴 없이도 연다 */ }
    refits.forEach((f) => f()); splitters.forEach((f) => f()); requestAnimationFrame(tick);
    if (location.hash) { const h = location.hash; const el = D.getElementById(h.slice(1)); if (el) { if (el.classList.contains('ev__c')) { evPick($$('.ev__c').indexOf(el), true); scrollTo(0, pageTop($('.evs')) - 40); } else scrollTo(0, h === '#prochaine' ? 0 : pageTop(el) - 20); } }
    if (R.classList.contains('is-load')) {
      const l = $('.load'); void l.offsetWidth; l.classList.add('run', 't1'); setTimeout(() => l.classList.add('t2'), 1380); await wait(3000); l.classList.add('out'); R.classList.remove('is-load'); try { sessionStorage.setItem('br-seen', '1'); } catch (_) { /* 다음에도 보인다 */ } start(); await wait(1050); l.classList.remove('run', 't1', 't2', 'out');
    } else { if (R.classList.contains('is-enter')) { const p = wipe(false); R.classList.add('go'); start(); await p; R.classList.remove('is-enter', 'go'); } else start(); }
  };
  let rz; addEventListener('resize', () => { const w = W; W = R.clientWidth; H = innerHeight; dirty = true; if (w === W) return; clearTimeout(rz); rz = setTimeout(() => { refits.forEach((f) => f()); splitters.forEach((f) => f()); dirty = true; }, 120); });
  addEventListener('load', () => { dirty = true; });
  boot();
})();
