(function () {
  var d = document, root = d.documentElement, body = d.body;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ARROW = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 9 9 1M2.5 1H9v6.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';

  /* rolling labels: every letter twice, the copy rolls in from below on hover */
  $$('[data-rl]').forEach(function (el) {
    var t = el.textContent, out = '<span class="vh">' + t + '</span><span class="rl" aria-hidden="true">';
    for (var i = 0; i < t.length; i++) { var ch = t[i] === ' ' ? '\u00a0' : t[i].replace('&', '&amp;').replace('<', '&lt;'); out += '<span class="rl-c" style="--i:' + i + '"><i>' + ch + '</i><i>' + ch + '</i></span>'; }
    el.innerHTML = out + '</span>';
  });

  /* header: tone under the bar, small logo after the hero words leave, mobile menu */
  var hd = $('.hd'), hero = $('.hero'), toneEls = $$('[data-tone]').filter(function (e) { return e !== hd; });
  var menuBtn = $('.hd-menu'), mnav = $('#mnav');
  function setMenu(open) {
    mnav.classList.toggle('open', open); hd.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); menuBtn.textContent = open ? 'Close' : 'Menu';
    $$('a', mnav).forEach(function (a) { a.tabIndex = open ? 0 : -1; });
    body.style.overflow = open ? 'hidden' : '';
    if (open) $('a', mnav).focus(); 
  }
  if (menuBtn) {
    setMenu(false); body.style.overflow = '';
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });
    mnav.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return; var a = $$('a', mnav), last = a[a.length - 1];
      if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); menuBtn.focus(); }
    });
    matchMedia('(min-width: 810px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* scroll-linked pieces */
  var bigs = $$('.big').map(function (el) { return { el: el, w: $$('.w', el) }; });
  var frames = $$('.frame[data-px],.frame[data-round]'), pimgs = $$('.pimg'), pcs = $$('.pc'), phil = $('.phil'), ft = $('.ft');
  var tun = $('.tun'), tunO = $$('.tun-o'), tunW = $$('.tun-t i'), tunWin = $('.tun-win');
  var blocks = $$('main > *').filter(function (e) { return e.classList.contains('on-light') || e.classList.contains('on-dark'); });
  var cta = $('.dh-cta'), dh = $('.dh'), heroM = $('.hero-media');
  var vh = innerHeight, vw = innerWidth, ticking = false;
  var ease3 = function (t) { return 1 - Math.pow(1 - t, 3); };

  var mixCur = null, mixFrom = 0, mixTo = 0, mixT0 = 0, mixRaf = 0;
  function setMix(v) { mixCur = v; root.style.setProperty('--mix', v.toFixed(3)); }
  function mixStep(now) { var k = clamp((now - mixT0) / 500, 0, 1); setMix(mixFrom + (mixTo - mixFrom) * k * k * (3 - 2 * k)); mixRaf = k < 1 ? requestAnimationFrame(mixStep) : 0; }

  function update() {
    ticking = false; var y = scrollY, i, r;
    /* header tone */
    if (hero) { hd.classList.toggle('logo-off', y < vh * 0.42); if (!reduce && y < vh * 1.2) { var hp = clamp(y / vh, 0, 1); heroM.style.transform = 'scale(' + (1 + hp * 0.03) + ')'; hero.style.opacity = 1 - hp * 0.8; } }
    /* page colour: flips between ink and cream when a block of the other tone arrives, then runs 500ms on its own
       (measured: a timed change, not tied to the scroll position). Most blocks trigger as they enter at the bottom;
       the sentence after the tunnel waits until it is half way up. */
    var mix = mixTo;
    if (blocks.length) {
      var tgt = blocks[0].classList.contains('on-light') ? 1 : 0;
      for (i = 0; i < blocks.length; i++) {
        r = blocks[i].getBoundingClientRect(); if (r.top > (blocks[i].hasAttribute('data-late') ? vh * 0.55 : vh * 0.98)) break;
        tgt = blocks[i].classList.contains('on-light') ? 1 : 0;
      }
      if (mixCur === null || reduce) { mixTo = tgt; setMix(tgt); }
      else if (tgt !== mixTo) { mixFrom = mixCur; mixTo = tgt; mixT0 = performance.now(); if (!mixRaf) mixRaf = requestAnimationFrame(mixStep); }
      mix = mixTo;
    }
    /* header tone: pictures and the footer keep it cream, page blocks follow the page colour */
    var tone = 'dark', under = null;
    for (i = 0; i < toneEls.length; i++) { r = toneEls[i].getBoundingClientRect(); if (r.top <= 50 && r.bottom > 50) under = toneEls[i]; }
    if (under && blocks.indexOf(under) > -1 && !under.classList.contains('hero')) tone = mix > 0.5 ? 'light' : 'dark';
    if (hd.getAttribute('data-tone') !== tone) hd.setAttribute('data-tone', tone);
    if (reduce) return;
    /* word by word reveal */
    bigs.forEach(function (b) {
      r = b.el.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return;
      /* measured on the original: 8% lit with the block's top at 33% of the screen, half lit at the top edge, done when its bottom reaches 55% */
      var p = clamp((vh * 0.4 - r.top) / Math.max(120, r.height - vh * 0.15), 0, 1) * (b.w.length + 7);
      for (var j = 0; j < b.w.length; j++) b.w[j].style.opacity = clamp(0.2 + (p - j) * 0.8 / 7, 0.2, 1).toFixed(2);
    });
    /* image drift inside frames */
    frames.forEach(function (f) { r = f.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return; f.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(3)); if (f.hasAttribute('data-round')) f.style.setProperty('--rd', (1 - clamp((vh - r.top) / (vh * 0.8), 0, 1)).toFixed(3)); });
    pimgs.forEach(function (f) {
      r = f.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return;
      f.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(3));
      f.style.setProperty('--in', (1 - clamp((vh - r.top) / (vh * 0.7), 0, 1)).toFixed(3));
    });
    /* staggered cards settle as the row rises */
    if (phil && vw >= 810) { r = phil.getBoundingClientRect(); if (r.top < vh + 300 && r.bottom > -100) { var pp = 1 - clamp((vh - r.top) / (vh * 0.75), 0, 1); pcs.forEach(function (c, n) { c.style.setProperty('--o', (n * 100 * pp).toFixed(1)); }); } }
    if (ft) { r = ft.getBoundingClientRect(); if (r.top < vh + 50) ft.style.setProperty('--fp', clamp((vh - r.top) / (vh * 0.6), 0, 1).toFixed(3)); }
    if (cta) { r = ft.getBoundingClientRect(); cta.classList.toggle('off', r.top < vh - 40); }
    if (tun) tunnel();
  }
  /* tunnel: objects fly from far to near, words rise one by one, a window outline grows */
  function tunnel() {
    var r = tun.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return;
    var p = clamp(-r.top / (r.height - vh), 0, 1), i;
    for (i = 0; i < tunO.length; i++) {
      var o = tunO[i], a = 0.02 + i * 0.068, t = (p - a) / 0.44;
      if (t <= 0 || t >= 1) { if (o.style.opacity !== '0') o.style.opacity = '0'; continue; }
      var s = 1 / (5 - 4.72 * t), x = +o.dataset.x * s, yy = +o.dataset.y * s;
      o.style.opacity = (clamp(t * 1.7 + 0.08, 0, 1) * clamp((1 - t) / 0.06, 0, 1)).toFixed(3);
      o.style.transform = 'translate3d(' + x.toFixed(2) + 'vw,' + yy.toFixed(2) + 'vh,0) scale(' + s.toFixed(4) + ') rotate(' + (+o.dataset.r * (1 + t)).toFixed(2) + 'deg)';
    }
    for (i = 0; i < tunW.length; i++) {
      var tin = ease3(clamp((p - 0.03 - i * 0.035) / 0.1, 0, 1)), tout = clamp((p - 0.86 - i * 0.015) / 0.07, 0, 1);
      tunW[i].style.setProperty('--ty', (115 * (1 - tin) - 115 * tout * tout).toFixed(2));
    }
    tunWin.style.setProperty('--wo', (clamp((p - 0.18) / 0.25, 0, 1) * 0.13 * clamp((0.97 - p) / 0.07, 0, 1)).toFixed(3));
    tunWin.style.setProperty('--ws', (0.25 + Math.pow(clamp((p - 0.15) / 0.85, 0, 1), 3) * 7).toFixed(3));
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function () { vh = innerHeight; vw = innerWidth; req(); });
  update();

  /* home intro: letters fade in at the centre, the two words part, the picture opens between them */
  (function () {
    if (!root.classList.contains('intro')) return;
    var w1 = $('.hero-w1'), w2 = $('.hero-w2'), bs = $$('.hero-w b');
    var done = function () { root.classList.remove('intro'); };
    if (!w1 || !w1.animate) return done();
    /* measure only after the display face has arrived, or the two words are placed by the fallback's widths */
    var started = false, start = function () { if (started) return; started = true; run(); };
    if (d.fonts && d.fonts.load) d.fonts.load('400 100px Marcellus').then(start, start); setTimeout(start, 1400);
    function run() {
    var r1 = w1.getBoundingClientRect(), r2 = w2.getBoundingClientRect(), gap = r1.height * 0.25;
    var cy1 = vh / 2 - (r1.top + r1.height / 2), cy2 = vh / 2 - (r2.top + r2.height / 2);
    var x0 = (vw - r1.width - gap - r2.width) / 2, cx1 = x0 - r1.left, cx2 = x0 + r1.width + gap - r2.left;
    var E = 'cubic-bezier(.52,0,0,1)', O = 'cubic-bezier(.12,.23,.5,1)', T = 4300;
    bs.forEach(function (b, n) { b.animate([{ opacity: 0, filter: 'blur(1px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 1000, delay: 400 + n * 30 + (n > 3 ? 80 : 0), easing: E, fill: 'both' }); });
    var kf = function (cx, cy) { return [
      { transform: 'translate(' + cx + 'px,' + cy + 'px)', offset: 0, easing: E },
      { transform: 'translate(' + cx + 'px,' + cy + 'px)', offset: 1900 / T, easing: E },
      { transform: 'translate(0,' + cy + 'px)', offset: 3200 / T, easing: O },
      { transform: 'translate(0,0)', offset: 1 }]; };
    w1.animate(kf(cx1, cy1), { duration: T, fill: 'both' }); w2.animate(kf(cx2, cy2), { duration: T, fill: 'both' });
    var px = Math.max(0, (vw - Math.min(vw * 0.3, 430)) / 2), py = Math.max(0, (vh - Math.min(vh * 0.2, 170)) / 2);
    var m = heroM.animate([
      { opacity: 0, clipPath: 'inset(' + py + 'px ' + px + 'px round 200px)', offset: 0 },
      { opacity: 0, clipPath: 'inset(' + py + 'px ' + px + 'px round 200px)', offset: 2900 / T, easing: 'linear' },
      { opacity: 1, clipPath: 'inset(' + py + 'px ' + px + 'px round 200px)', offset: 3300 / T, easing: O },
      { opacity: 1, clipPath: 'inset(0px 0px round 0px)', offset: 1 }], { duration: T, fill: 'both' });
    setTimeout(function () { root.classList.remove('intro'); bs.forEach(function (b) { b.style.opacity = 1; b.style.filter = 'none'; }); heroM.style.opacity = 1; }, 3700);
    m.onfinish = function () { [w1, w2, heroM].concat(bs).forEach(function (e) { e.getAnimations().forEach(function (a) { a.cancel(); }); }); update(); };
    }
  })();

  /* review ticker: drifts, can be dragged, arrow keys step one card */
  $$('.tk').forEach(function (tk) {
    var track = $('.tk-track', tk), half = 0, x = 0, v = 0, down = false, lx = 0, moved = 0, hover = false, last = 0;
    var measure = function () { half = track.scrollWidth / 2; }; measure(); addEventListener('resize', measure);
    var set = function () { if (half) { x = ((x % half) - half) % half; } track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)'; };
    tk.addEventListener('pointerdown', function (e) { down = true; lx = e.clientX; moved = 0; v = 0; tk.classList.add('drag'); tk.setPointerCapture(e.pointerId); });
    tk.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - lx; lx = e.clientX; x += dx; v = dx; moved += Math.abs(dx); set(); });
    var up = function () { down = false; tk.classList.remove('drag'); };
    tk.addEventListener('pointerup', up); tk.addEventListener('pointercancel', up);
    tk.addEventListener('mouseenter', function () { hover = true; }); tk.addEventListener('mouseleave', function () { hover = false; });
    tk.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); x += (e.key === 'ArrowRight' ? -1 : 1) * ($('.rc', tk).offsetWidth + 12); set(); tk.dataset.x = Math.round(x); } });
    var step = function (now) {
      var dt = Math.min(50, now - (last || now)); last = now;
      if (!down) { if (Math.abs(v) > 0.2) { x += v; v *= 0.94; } else if (!reduce && !hover && d.activeElement !== tk) x -= dt * 0.03; set(); }
      tk.dataset.x = Math.round(x); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  /* cursor follower: a soft disc over links, a label over apartment cards and the ticker */
  (function () {
    var cur = $('.cur'); if (!cur || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var lab = $('.cur-label span', cur), cx = -99, cy = -99, tx = -99, ty = -99, on = false;
    d.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY; if (!on) { on = true; cx = tx; cy = ty; loop(); }
      var t = e.target.closest ? e.target.closest('[data-cur],a,button') : null, l = t && t.getAttribute('data-cur');
      cur.classList.toggle('is-label', !!l); cur.classList.toggle('is-link', !!t && !l);
      if (l && lab.textContent !== l) lab.textContent = l;
    }, { passive: true });
    d.addEventListener('pointerleave', function () { cur.classList.remove('is-label', 'is-link'); });
    function loop() { cx += (tx - cx) * (reduce ? 1 : 0.22); cy += (ty - cy) * (reduce ? 1 : 0.22); cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; requestAnimationFrame(loop); }
  })();

  /* directions dialog on apartment pages */
  $$('[data-dlg]').forEach(function (b) {
    var dlg = d.getElementById(b.getAttribute('data-dlg')); if (!dlg || !dlg.showModal) return;
    b.addEventListener('click', function () { dlg.showModal(); b.setAttribute('aria-expanded', 'true'); });
    dlg.addEventListener('close', function () { b.setAttribute('aria-expanded', 'false'); b.focus(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    $$('[data-close]', dlg).forEach(function (c) { c.addEventListener('click', function () { dlg.close(); }); });
    var cp = $('[data-copy]', dlg), note = $('.dlg-note', dlg);
    if (cp) cp.addEventListener('click', function () {
      var txt = cp.getAttribute('data-copy'), ok = function () { note.textContent = 'Address copied.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { note.textContent = txt; }); else note.textContent = txt;
    });
  });

  /* booking page: date range, guests, search. Nothing leaves the page. */
  (function () {
    var form = $('.bk-form'); if (!form) return;
    var fA = $('#f-arr'), fD = $('#f-dep'), fG = $('#f-gst'), popC = $('#pop-cal'), popG = $('#pop-gst'), msg = $('.bk-msg'), rows = $$('.bk-row');
    var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var st = { a: null, b: null, m: 0, ad: 2, ch: 0, searched: false };
    var fmt = function (x) { return x.getDate() + ' ' + MN[x.getMonth()].slice(0, 3) + ' ' + x.getFullYear(); };
    var nights = function () { return st.a && st.b ? Math.round((st.b - st.a) / 864e5) : 0; };
    function month(off) {
      var first = new Date(today.getFullYear(), today.getMonth() + off, 1), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      var h = '<div><h3>' + MN[first.getMonth()] + ' ' + first.getFullYear() + '</h3><div class="cal-g" role="group" aria-label="' + MN[first.getMonth()] + ' ' + first.getFullYear() + '">';
      ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(function (w) { h += '<span aria-hidden="true">' + w + '</span>'; });
      for (var e = 0; e < (first.getDay() + 6) % 7; e++) h += '<span></span>';
      for (var day = 1; day <= n; day++) {
        var dt = new Date(first.getFullYear(), first.getMonth(), day), c = '';
        if (st.a && +dt === +st.a || st.b && +dt === +st.b) c = 'sel'; else if (st.a && st.b && dt > st.a && dt < st.b) c = 'in';
        h += '<button type="button" data-t="' + (+dt) + '"' + (c ? ' class="' + c + '"' : '') + (dt < today ? ' disabled' : '') + ' aria-label="' + fmt(dt) + '"' + (c === 'sel' ? ' aria-pressed="true"' : '') + '>' + day + '</button>';
      }
      return h + '</div></div>';
    }
    function draw() {
      $('.cal-m', popC).innerHTML = month(st.m) + month(st.m + 1);
      $('[data-prev]', popC).disabled = st.m <= 0; $('[data-next]', popC).disabled = st.m >= 16;
      $('.cal-hint', popC).textContent = !st.a ? 'Choose your arrival' : !st.b ? 'Choose your departure' : nights() + (nights() === 1 ? ' night' : ' nights');
      $('span', fA).textContent = st.a ? fmt(st.a) : 'Add date'; $('span', fD).textContent = st.b ? fmt(st.b) : 'Add date';
      fA.classList.toggle('set', !!st.a); fD.classList.toggle('set', !!st.b);
      var g = st.ad + ' adult' + (st.ad > 1 ? 's' : '') + (st.ch ? ', ' + st.ch + (st.ch > 1 ? ' children' : ' child') : '');
      $('span', fG).textContent = g;
      $('#o-ad').textContent = st.ad; $('#o-ch').textContent = st.ch;
      $('[data-s="ad-"]').disabled = st.ad <= 1; $('[data-s="ad+"]').disabled = st.ad + st.ch >= 6;
      $('[data-s="ch-"]').disabled = st.ch <= 0; $('[data-s="ch+"]').disabled = st.ad + st.ch >= 6;
    }
    function open(pop, from) {
      [popC, popG].forEach(function (p) { p.hidden = p !== pop; });
      [fA, fD, fG].forEach(function (f) { f.setAttribute('aria-expanded', f === from ? 'true' : 'false'); });
      if (pop) { pop._from = from; var f = $('button:not([disabled])', pop === popC ? $('.cal-g', pop) : pop); if (f) f.focus(); }
    }
    [fA, fD].forEach(function (f) { f.addEventListener('click', function () { open(f.getAttribute('aria-expanded') === 'true' ? null : popC, f); }); });
    fG.addEventListener('click', function () { open(fG.getAttribute('aria-expanded') === 'true' ? null : popG, fG); });
    popC.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-prev')) { st.m--; draw(); $('[data-next]', popC).focus(); return; }
      if (b.hasAttribute('data-next')) { st.m++; draw(); b.focus(); return; }
      if (b.hasAttribute('data-clear')) { st.a = st.b = null; draw(); return; }
      if (!b.dataset.t) return; var dt = new Date(+b.dataset.t);
      if (!st.a || st.b || dt <= st.a) { st.a = dt; st.b = null; draw(); var again = $('[data-t="' + (+dt) + '"]', popC); if (again) again.focus(); }
      else { st.b = dt; draw(); open(null); fG.focus(); say('', false); if (st.searched) search(); }
    });
    popG.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return; var k = b.dataset.s;
      if (k === 'ad+') st.ad++; if (k === 'ad-') st.ad--; if (k === 'ch+') st.ch++; if (k === 'ch-') st.ch--; draw();
      if (b.disabled) { var o = $('[data-s]:not([disabled])', popG); if (o) o.focus(); }
    });
    d.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var p = !popC.hidden ? popC : !popG.hidden ? popG : null; if (p) { var f = p._from; open(null); if (f) f.focus(); } });
    d.addEventListener('pointerdown', function (e) { if (!e.target.closest('.bk-form')) open(null); });
    function say(t, err) { msg.textContent = t; msg.classList.toggle('err', !!err); }
    function search() {
      open(null);
      if (!st.a || !st.b) { say(!st.a ? 'Choose an arrival and a departure date first.' : 'Choose a departure date as well.', true); fA.focus(); return false; }
      var n = nights(), g = st.ad + st.ch;
      if (n < 2) { say('Stays start at two nights. Pick a later departure.', true); fD.focus(); return false; }
      st.searched = true; var fit = 0;
      rows.forEach(function (r) {
        var max = +r.dataset.max, rate = +r.dataset.rate, ok = g <= max, note = $('.bk-act small', r), price = $('.bk-price', r), btn = $('.bk-act button', r);
        r.classList.toggle('no', !ok); price.hidden = !ok;
        if (ok) { fit++; price.textContent = '\u20ac\u2009' + (n * rate + st.ad * n * 2).toLocaleString('en-GB'); note.textContent = n + ' nights, ' + g + (g > 1 ? ' guests' : ' guest') + ', city tax included'; btn.querySelector('.vh').textContent = 'Hold these dates'; relabel(btn, 'Hold these dates'); }
        else { note.textContent = 'Sleeps ' + max + '. Too small for a party of ' + g + '.'; relabel(btn, 'Check dates'); }
        btn.disabled = !ok;
      });
      say(fit + ' of ' + rows.length + ' apartments fit ' + fmt(st.a) + ' to ' + fmt(st.b) + '.', false);
      return true;
    }
    function relabel(btn, t) {
      var sp = $('[data-rl]', btn); if ($('.vh', sp).textContent === t && sp.dataset.done === t) return; sp.dataset.done = t;
      var out = '<span class="vh">' + t + '</span><span class="rl" aria-hidden="true">';
      for (var i = 0; i < t.length; i++) { var ch = t[i] === ' ' ? '\u00a0' : t[i]; out += '<span class="rl-c" style="--i:' + i + '"><i>' + ch + '</i><i>' + ch + '</i></span>'; }
      sp.innerHTML = out + '</span>';
    }
    $$('[data-search]').forEach(function (b) { b.addEventListener('click', search); });
    rows.forEach(function (r) {
      $('.bk-act button', r).addEventListener('click', function () {
        if (!st.searched || !st.a || !st.b) { if (!search()) form.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
        var note = $('.bk-act small', r); note.textContent = 'Dates kept on this device only. Nothing has been sent; write to ' + form.dataset.mail + ' to confirm.';
        r.classList.add('hit'); note.setAttribute('role', 'status');
      });
    });
    var want = new URLSearchParams(location.search).get('apartment');
    if (want) rows.forEach(function (r) { if (r.id === want) { r.classList.add('hit'); setTimeout(function () { r.scrollIntoView({ block: 'center' }); }, 60); } });
    draw();
  })();
})();
