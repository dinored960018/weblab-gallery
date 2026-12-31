/* frondaison — 움직임과 조작. 라이브러리 없음. 수치는 SPEC.md 의 원본 실측을 따른다. */
(() => {
  'use strict';
  const D = document, H = D.documentElement, W = window;
  const $ = (s, r = D) => r.querySelector(s);
  const $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const rm = matchMedia('(prefers-reduced-motion:reduce)');
  const mob = matchMedia('(max-width:768px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad2 = (n) => String(n).padStart(2, '0');
  const cur1 = (list, i) => list.forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));

  /* ── 낱말 감싸기와 줄 번호 (줄마다 70ms 늦게 올라온다) ── */
  const splitRoots = $$('.sl,[data-split]');
  // 띄어쓰기 없이 붙은 조각(l’ + 기울임 낱말)은 한 낱말로 묶어 줄이 갈라지지 않게 한다.
  const wrap = (node) => {
    if ([...node.children].some((c) => c.tagName === 'P')) { [...node.children].forEach(wrap); return; }
    const atoms = []; let cw = null;
    const eat = (n, em) => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 3) {
          for (const p of c.textContent.split(/([ \n\t]+)/)) {
            if (!p) continue;
            if (/^[ \n\t]+$/.test(p)) { cw = null; atoms.push(' '); continue; }
            let x = D.createTextNode(p);
            if (em) { const e = D.createElement('em'); e.append(x); x = e; }
            if (!cw) { cw = []; atoms.push(cw); }
            cw.push(x);
          }
        } else if (c.nodeType === 1 && c.tagName === 'EM') eat(c, true);
        else if (c.nodeType === 1) { cw = null; atoms.push(c); }
      }
    };
    eat(node, false);
    node.textContent = '';
    for (const a of atoms) {
      if (!Array.isArray(a)) { node.append(a); continue; }
      const w = D.createElement('span'), i = D.createElement('span');
      w.className = 'w'; i.append(...a); w.append(i); node.append(w);
    }
  };
  const lines = () => splitRoots.forEach((el) => {
    let top = null, l = -1;
    for (const w of $$('.w', el)) {
      const t = w.getBoundingClientRect().top + W.scrollY;
      if (top === null || Math.abs(t - top) > 6) { l++; top = t; }
      w.firstChild.style.setProperty('--l', l);
    }
  });
  splitRoots.forEach(wrap);
  lines();

  /* ── 화면에 들어오면 나타나기. 건너뛴(이미 위로 지나간) 것도 함께 켠다 ── */
  let pend = [];
  const check = () => {
    if (!pend.length) return;
    const lim = W.innerHeight * 0.95;
    pend = pend.filter((e) => {
      const r = e.getBoundingClientRect();
      if (r.top < lim && (r.width || r.height)) { e.classList.add('in'); return false; }
      return true;
    });
  };
  const reveal = () => { pend = $$('.sl,.fd,.im,.foot__wm'); check(); };

  /* ── 겹친 그림 묶음에서 한 장 바꾸기: 앞 장은 밑에 남기고 새 장이 걷히며 올라온다 ── */
  const swap = (set, to) => {
    const from = set.findIndex((e) => e.classList.contains('is-on'));
    if (from === to) return;
    const n = set[to];
    set.forEach((e) => e.classList.remove('is-prev'));
    n.style.transition = 'none'; void n.offsetWidth; n.style.transition = '';
    if (from >= 0) { set[from].classList.remove('is-on'); set[from].classList.add('is-prev'); }
    n.classList.add('is-on');
  };

  /* ── 스크롤 값 (원본의 부드러운 스크롤 대신, 따라가는 값만 보간한다) ── */
  const subs = [], meas = [];
  let sy = W.scrollY, raf = 0;
  const frame = () => {
    const y = W.scrollY;
    sy = rm.matches ? y : sy + (y - sy) * 0.16;
    if (Math.abs(y - sy) < 0.3) sy = y;
    subs.forEach((f) => f(sy, y));
    raf = sy !== y ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => { if (!raf) { meas.forEach((f) => f()); raf = requestAnimationFrame(frame); } };
  addEventListener('scroll', kick, { passive: true });

  /* ── 홈 히어로: 사진 테두리가 스크롤에 맞춰 열린다 (0→머리 높이 동안 inset 40px→0) ── */
  const hero = $('[data-hero]');
  const cnav = $('.cnav'), mbar = $('.mbar');
  // 푸터가 올라오면 모서리 내비를 치운다 (푸터에 같은 링크가 있다)
  const foot = $('.foot');
  let heroWait = false;
  const navState = () => {
    const f = foot && foot.getBoundingClientRect().top < W.innerHeight * 0.55;
    cnav.classList.toggle('cnav--wait', heroWait || !!f);
  };
  if (!hero) subs.push(navState);
  if (hero) {
    const clip = $('[data-clip]', hero), top = $('[data-top]', hero), st = $('[data-st]', hero), head = $('.hero__head', hero);
    const a = top.children[0], c = top.children[2];
    let hh = 647;
    meas.push(() => { hh = head.offsetHeight; });
    subs.push((y, real) => {
      if (mob.matches) {
        clip.style.clipPath = ''; a.style.transform = ''; c.style.transform = ''; st.style.transform = ''; top.style.transform = '';
      } else {
        const p = clamp(y / hh, 0, 1), k = 40 * (1 - p);
        clip.style.clipPath = `inset(${k.toFixed(2)}px)`;
        a.style.transform = `translateX(${k.toFixed(2)}px)`;
        c.style.transform = `translateX(${(-k).toFixed(2)}px)`;
        st.style.transform = `translateY(${(-40 * p).toFixed(2)}px)`;
        const t = clamp((y - (hh - 455)) / 455, 0, 1);
        top.style.transform = `translateY(${(70 - 120 * t).toFixed(2)}px)`;
      }
      heroWait = real < hh - 30; navState();
      mbar.classList.toggle('mbar--wait', real < hh - 68);
    });
  }

  /* ── 고정 2분할: 그림은 스크롤에 붙고, 글은 절반을 넘으면 시간으로 바뀐다 ── */
  $$('[data-pin]').forEach((pin) => {
    const sq = $$('[data-sq] .pin__im', pin), tall = $$('[data-tall] .pin__im', pin), tx = $$('.pin__tx', pin);
    const nums = $$('.pin__ctl [data-go]', pin), n = tx.length;
    let cur = 0, top = 0, vh = 1;
    const show = (i) => {
      if (i === cur) return;
      const o = tx[cur], nx = tx[i];
      o.classList.remove('is-on'); o.classList.add('is-out'); o.setAttribute('aria-hidden', 'true');
      setTimeout(() => o.classList.remove('is-out'), 600);
      nx.classList.remove('is-out'); nx.classList.add('is-on'); nx.removeAttribute('aria-hidden');
      tx.forEach((t, k) => $$('a', t).forEach((l) => (k === i ? l.removeAttribute('tabindex') : l.setAttribute('tabindex', '-1'))));
      cur1(nums, i); cur = i;
    };
    const scrub = (set, S, prog) => set.forEach((im, k) => {
      const pi = clamp(prog - (k - 1), 0, 1), po = clamp(prog - k, 0, 1);
      if (k) im.style.clipPath = `inset(${((1 - pi) * 100).toFixed(3)}% 0 0)`;
      const ty = k && pi < 1 ? (1 - pi) * S : -S * (1 - (1 - po) ** 2);
      im.firstElementChild.style.transform = `translateY(${ty.toFixed(2)}px)`;
    });
    meas.push(() => { top = pin.getBoundingClientRect().top + W.scrollY; vh = W.innerHeight; });
    subs.push((y) => {
      if (mob.matches) return;
      const prog = clamp((y - top) / vh, 0, n - 1);
      scrub(sq, 48, prog); scrub(tall, 135, prog);
      show(Math.min(n - 1, Math.floor(prog + 0.47)));
    });
    const go = (i) => { i = (i + n) % n; swap(sq, i); swap(tall, i); show(i); };
    const mode = () => [sq, tall].forEach((set) => set.forEach((im, k) => {
      im.style.clipPath = ''; im.firstElementChild.style.transform = '';
      im.classList.remove('is-prev'); im.classList.toggle('is-on', k === cur);
    }));
    mob.addEventListener('change', mode);
    $('.pin__ctl', pin).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      go(b.dataset.go ? +b.dataset.go : cur + +b.dataset.step);
    });
  });

  /* ── 안쪽 페이지 머리: 글줄 사이 작은 그림이 화면 전체로 자란다 ── */
  $$('[data-flip]').forEach((fl) => {
    const big = $('[data-big]', fl), ph = $('[data-ph]', fl), s = $('.flip__s', fl);
    let r = null, top = 0, dist = 1, end = null;
    meas.push(() => {
      big.style.width = big.style.height = big.style.transform = '';
      if (mob.matches) { r = null; return; }
      const a = ph.getBoundingClientRect(), b = s.getBoundingClientRect(), f = fl.getBoundingClientRect(), e = big.getBoundingClientRect();
      r = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
      end = { x: e.left - f.left, y: e.top - f.top, w: e.width, h: e.height };
      top = f.top + W.scrollY; dist = Math.max(1, fl.offsetHeight - W.innerHeight);
    });
    subs.push((y) => {
      if (!r) return;
      const p = clamp((y - top) / dist, 0, 1), L = (a, b) => a + (b - a) * p;
      big.style.width = L(r.w, end.w).toFixed(2) + 'px';
      big.style.height = L(r.h, end.h).toFixed(2) + 'px';
      big.style.transform = `translate(${L(r.x, end.x).toFixed(2)}px,${L(clamp(y - top, 0, dist) + r.y, end.y).toFixed(2)}px)`;
    });
  });

  /* ── 에이전시: 가운데 붙은 작은 그림이 항목마다 바뀐다 ── */
  const ex = $('[data-exp]');
  if (ex) {
    const its = $$('.exp__i', ex), ims = $$('.exp__st .pin__im', ex);
    subs.push(() => {
      if (mob.matches) return;
      const mid = W.innerHeight / 2;
      its.forEach((it, i) => { const b = it.getBoundingClientRect(); if (b.top <= mid && b.bottom > mid) swap(ims, i); });
    });
  }

  /* ── 에이전시: 낱말 띠 (왼쪽 절반 = 이전, 오른쪽 절반 = 다음) ── */
  const band = $('[data-band]');
  if (band) {
    const strip = $('[data-strip]', band), sets = $$('.band__b', band).map((b) => $$('.pin__im', b));
    const pairs = $$('.band__pair', strip), n = pairs.length, live = $('[data-live]', band), nums = $$('.band__ctl [data-go]', band);
    strip.append(pairs[0].cloneNode(true));
    let i = 0;
    const at = (k, jump) => {
      if (jump) strip.style.transition = 'none';
      strip.style.transform = `translateX(${-k * 100}vw)`;
      if (jump) { void strip.offsetWidth; strip.style.transition = ''; }
    };
    const go = (k) => {
      const to = (k + n) % n; if (to === i) return;
      if (i === n - 1 && to === 0) { at(n); setTimeout(() => { if (i === 0) at(0, true); }, 1250); }
      else if (i === 0 && to === n - 1) { at(n, true); at(to); }
      else at(to);
      i = to; sets.forEach((s) => swap(s, i)); cur1(nums, i);
      const w = $$('span', pairs[i]).map((x) => x.textContent); live.textContent = w.join(' et ');
    };
    band.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      go(b.dataset.go ? +b.dataset.go : i + +b.dataset.step);
    });
    const cur = $('.cur');
    if (cur) {
      band.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        cur.classList.add('is-on'); cur.classList.toggle('is-l', e.clientX < W.innerWidth / 2);
      });
      band.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    }
  }

  /* ── 그림 묶음 (01 02 03) ── */
  $$('[data-slides]').forEach((root) => {
    const set = $$('.pin__im', root), nums = $$('[data-go]', root); if (set.length < 2) return;
    let i = 0;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      i = ((b.dataset.go ? +b.dataset.go : i + +b.dataset.step) + set.length) % set.length;
      swap(set, i); cur1(nums, i);
    });
  });

  /* ── 분야 목록: 위쪽 기준선에 온 이름이 켜지고 오른쪽 설명이 바뀐다 ── */
  const dl = $('[data-dl]');
  if (dl) {
    const lis = $$('.dl__ul li', dl), hds = $$('.dl__hd', dl), ims = $$('.dl__ims .pin__im', dl);
    let c = 0;
    subs.push(() => {
      if (mob.matches) return;
      let b = 0, best = 1e9;
      lis.forEach((li, i) => { const r = li.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - 150); if (d < best) { best = d; b = i; } });
      if (b === c) return;
      lis[c].classList.remove('is-on'); lis[b].classList.add('is-on');
      hds[c].classList.remove('is-on'); hds[c].setAttribute('aria-hidden', 'true'); $('a', hds[c]).setAttribute('tabindex', '-1');
      hds[b].classList.add('is-on'); hds[b].removeAttribute('aria-hidden'); $('a', hds[b]).removeAttribute('tabindex');
      swap(ims, b); c = b;
    });
  }

  /* ── 브랜드 회전목마: 휠 한 번 = 한 칸, 끌기, 화살표 키, 옆 그림 누르기 ── */
  const mq = $('[data-mq]');
  let mqLay = null;
  if (mq) {
    const strip = $('[data-strip]', mq), its = $$('.mq__it', strip), rows = $$('[data-row]', mq), nEl = $('[data-n]', mq), N = its.length;
    const mod = (a) => ((a % N) + N) % N;
    let pos = 0, tgt = 0, cur = 0, lock = 0, drag = null, moved = false, loop = 0;
    const dims = () => {
      const vw = strip.clientWidth;
      if (mob.matches) { const w = Math.round(vw * 0.7); return { wc: w, ws: w, g: 12, x0: (vw - w) / 2 }; }
      const wc = Math.min(584, vw * 0.4056);
      return { wc, ws: wc * 240 / 584, g: 8, x0: (vw - wc) / 2 };
    };
    const lay = () => {
      const { wc, ws, g, x0 } = dims(), b = Math.floor(pos), f = pos - b, half = Math.floor(N / 2);
      let x = x0 - f * (ws + g);
      const put = (el, px, w) => { el.style.transform = `translateX(${px.toFixed(2)}px)`; el.style.width = w.toFixed(2) + 'px'; };
      const left = x;
      for (let k = 0; k <= half; k++) { const w = k === 0 ? ws + (wc - ws) * (1 - f) : k === 1 ? ws + (wc - ws) * f : ws; put(its[mod(b + k)], x, w); x += w + g; }
      x = left;
      for (let k = -1; k >= half + 1 - N; k--) { x -= ws + g; put(its[mod(b + k)], x, ws); }
    };
    mqLay = lay;
    const row = (i) => {
      if (i === cur) return;
      const o = rows[cur], nx = rows[i];
      rows.forEach((r) => r.classList.remove('is-out'));
      o.classList.remove('is-on'); o.classList.add('is-out'); o.setAttribute('aria-hidden', 'true'); $('a', o).setAttribute('tabindex', '-1');
      setTimeout(() => o.classList.remove('is-out'), 720);
      nx.classList.add('is-on'); nx.removeAttribute('aria-hidden'); $('a', nx).removeAttribute('tabindex');
      nEl.textContent = `${pad2(i + 1)} / ${pad2(N)}`; cur = i;
    };
    const tick = () => {
      const d = tgt - pos;
      pos = Math.abs(d) < 0.0015 || rm.matches ? tgt : pos + d * 0.1;
      lay();
      loop = pos !== tgt || drag ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (!loop) loop = requestAnimationFrame(tick); };
    const go = (d) => { tgt = Math.round(tgt) + d; row(mod(tgt)); run(); };
    mq.addEventListener('wheel', (e) => {
      if (mob.matches) return;
      e.preventDefault();
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = performance.now();
      if (Math.abs(d) < 4 || now < lock) return;
      lock = now + 850; go(d > 0 ? 1 : -1);
    }, { passive: false });
    strip.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, pos }; moved = false; });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, { ws, g } = dims();
      if (Math.abs(dx) > 6) { moved = true; strip.classList.add('is-drag'); }
      if (moved) { pos = tgt = drag.pos - dx / (ws + g); run(); }
    });
    const drop = () => { if (!drag) return; drag = null; strip.classList.remove('is-drag'); tgt = Math.round(tgt); row(mod(tgt)); run(); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    strip.addEventListener('dragstart', (e) => e.preventDefault());
    strip.addEventListener('click', (e) => {
      const a = e.target.closest('.mq__it'); if (!a) return;
      if (moved) { e.preventDefault(); moved = false; return; }
      let d = mod(+a.dataset.it - mod(Math.round(tgt))); if (d > N / 2) d -= N;
      if (d) { e.preventDefault(); go(d); }
    });
    $('.mq__ctl', mq).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.step); });
    addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
    lay();
  }

  /* ── 좁은 화면 메뉴 ── */
  const mb = $('.mbar__b'), menu = $('#menu');
  const setMenu = (o) => {
    menu.classList.toggle('is-open', o); menu.inert = !o;
    mb.setAttribute('aria-expanded', String(o)); mb.textContent = o ? 'Fermer' : 'Menu';
    H.style.overflow = o ? 'hidden' : '';
  };
  mb.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => {
    if (mb.getAttribute('aria-expanded') !== 'true') return;
    if (e.key === 'Escape') { setMenu(false); mb.focus(); return; }
    if (e.key !== 'Tab') return;
    const ls = $$('a', menu), last = ls[ls.length - 1];
    if (!e.shiftKey && D.activeElement === last) { e.preventDefault(); mb.focus(); }
    else if (e.shiftKey && D.activeElement === mb) { e.preventDefault(); last.focus(); }
  });
  mob.addEventListener('change', () => { if (!mob.matches) setMenu(false); });

  /* ── 페이지를 떠날 때 막 ── */
  D.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (href[0] === '#') {
      const t = D.getElementById(href.slice(1)); if (!t) return;
      e.preventDefault(); t.scrollIntoView({ behavior: rm.matches ? 'auto' : 'smooth', block: 'start' });
      if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true }); return;
    }
    if (/^(mailto:|tel:|https?:)/.test(href) || rm.matches) return;
    e.preventDefault(); H.classList.add('is-leaving');
    setTimeout(() => { location.href = a.href; }, 420);
  });
  addEventListener('pageshow', () => H.classList.remove('is-leaving'));

  // 나타나기 검사는 맨 뒤에 돈다: 자라는 그림처럼 스크립트가 자리를 잡아 준 뒤의 위치로 본다.
  subs.push(check);

  /* ── 시작: 프리로더(세션에 한 번) → 글자가 차례로 올라온다 ── */
  const start = () => {
    if (hero) { hero.classList.add('in'); $('.wm', hero).classList.add('in'); }
    reveal(); kick();
  };
  const pre = $('.pre');
  if (pre && H.classList.contains('is-pre')) {
    const out = $('[data-pre]', pre), t0 = performance.now(), dur = 1400;
    H.classList.add('was-pre');
    let done = false;
    const end = () => {
      if (done) return; done = true;
      out.textContent = '100\u00a0%';
      try { sessionStorage.setItem('fr-pre', '1'); } catch (e) { /* 저장소를 못 쓰면 다음에도 보여 줄 뿐이다 */ }
      pre.classList.add('is-done'); start();
      setTimeout(() => H.classList.remove('is-pre'), 520);
    };
    const tick = (t) => {
      const p = clamp((t - t0) / dur, 0, 1);
      out.textContent = Math.round(p * 100) + '\u00a0%';
      if (p < 1) requestAnimationFrame(tick); else end();
    };
    requestAnimationFrame(tick); setTimeout(end, dur + 400);
  } else start();

  let rt = 0;
  /* 다시 재면 자라는 그림의 인라인 값이 지워진다. 다음 프레임을 기다리지 않고 그 자리에서 다시 놓는다 (기다리는 프레임은 취소해 두 겹으로 돌지 않게) */
  const relayout = () => { lines(); if (mqLay) mqLay(); meas.forEach((f) => f()); if (raf) cancelAnimationFrame(raf); frame(); };
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 120); });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(relayout);
  addEventListener('load', relayout);
})();
