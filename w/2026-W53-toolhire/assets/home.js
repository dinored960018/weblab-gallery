// Back by Monday — the front page. The wall that holds still while the jobs change on it, the weekend clock, the bars that grow.
(function () {
  'use strict';
  var S = window.BBS, BBM = window.BBM, D = window.BBM_DATA, $ = S.$, $$ = S.$$, doc = document, reduced = S.reduced;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* hero: the drill arrives once the page is there */
  var hero = $('.hero'); requestAnimationFrame(function () { hero.classList.add('go-in'); });

  /* the wall */
  var wall = $('#wall'), cover = $('.wall-cover', wall), wjs = $$('.wj', wall), chips = $$('[data-wall]', wall), N = wjs.length, cur = -1, pinned = false;
  function canPin() { return !reduced && window.innerHeight >= (window.innerWidth <= 900 ? 700 : 640) && window.innerWidth >= 340; }
  /* the rack: each tool is one picture. The kit comes down to its tags, everything else hangs along the top. */
  var pin = $('.wall-pin', wall), rack = $$('[data-rack]', wall), hooks = $$('.rack i', wall), W0 = 300;
  function hang() {
    if (!pinned || cur < 0) return;
    var strip = window.innerWidth > 900 && window.innerHeight >= 800; wall.classList.toggle('strip', strip);
    var o = pin.getBoundingClientRect(), pad = parseFloat(getComputedStyle($('.wall-board', wall)).paddingLeft), step = (o.width - pad * 2) / rack.length;
    rack.forEach(function (im, k) {
      var ar = im.getAttribute('height') / im.getAttribute('width'), slot = $('[data-slot="' + im.dataset.rack + '"]', wjs[cur]), s, x, y;
      im.style.width = W0 + 'px';
      var hw = Math.min(step - 14, 78 / ar), hx = pad + step * (k + 0.5), hy = 146;
      if (slot) { var b = slot.getBoundingClientRect(); s = b.width / W0; x = b.left - o.left; y = b.top - o.top; }
      else { s = hw / W0; x = hx - hw / 2; y = strip ? hy + 6 : -140; }
      im.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
      im.style.opacity = slot || strip ? 1 : 0; im.style.transitionDelay = slot ? '.06s' : '0s';
      hooks[k].style.transform = 'translate(' + hx.toFixed(1) + 'px,' + hy + 'px)'; hooks[k].style.opacity = strip ? 1 : 0;
    });
  }
  $$('[data-slot],[data-rack]', wall).forEach(function (im) { if (!im.complete || !im.naturalWidth) im.addEventListener('load', hang); });
  function show(i) {
    if (i === cur) return; cur = i;
    wjs.forEach(function (w, k) { w.classList.toggle('on', k === i || !pinned); w.toggleAttribute('inert', pinned && k !== i); });
    chips.forEach(function (c, k) { if (k === i) { c.setAttribute('aria-current', 'true'); var row = c.parentNode; row.scrollLeft = c.offsetLeft - row.offsetLeft - (row.clientWidth - c.offsetWidth) / 2; } else c.removeAttribute('aria-current'); });
    hang();
  }
  function aimHole() { // the hole opens from the o of "hole"
    var w = $('.hole-w', cover).getBoundingClientRect(), c = cover.getBoundingClientRect();
    cover.style.setProperty('--hx', (w.left - c.left + w.width * 0.34) + 'px'); cover.style.setProperty('--hy', (w.top - c.top + w.height * 0.5) + 'px');
  }
  function setPin() {
    var want = canPin(); if (want === pinned) { if (pinned) aimHole(); return; }
    pinned = want; wall.classList.toggle('pinned', pinned); cur = -1;
    if (pinned) { aimHole(); show(0); } else { wall.classList.remove('open'); cover.style.removeProperty('--r'); wjs.forEach(function (w) { w.classList.add('on'); w.removeAttribute('inert'); }); }
  }
  function wallAt(i) { return wall.getBoundingClientRect().top + window.scrollY + (0.9 + i * 0.8 + 0.06) * window.innerHeight; }
  chips.forEach(function (c) { c.addEventListener('click', function () { window.scrollTo({ top: wallAt(+c.dataset.wall), behavior: 'auto' }); }); });
  $$('[data-hire]').forEach(function (a) { a.addEventListener('click', function () { var job = BBM.JOB[a.dataset.hire]; S.set({ jobs: [{ id: job.id, n: job.def }], ways: {} }, 'Job: ' + job.name); }); });

  /* the weekend clock */
  var days = $('.days'), dayEls = $$('.day', days), hoursEl = $('[data-hours]'), clock = $('.clock'), left = dayEls.map(function (d) { return +d.dataset.left; });
  /* the boot */
  var fit = $('.fit'), bars = $('.fit-bars'), fitPhoto = $('.fit-photo');

  var ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight, y = window.scrollY;
    if (pinned) {
      var r = wall.getBoundingClientRect(), into = -r.top, cp = clamp(into / (0.9 * vh), 0, 1);
      var far = Math.hypot(window.innerWidth, vh);
      cover.style.setProperty('--r', (cp * cp * far).toFixed(1));
      wall.classList.toggle('open', cp >= 1);
      show(clamp(Math.floor((into - 0.9 * vh) / (0.8 * vh)), 0, N - 1));
    }
    var dr = days.getBoundingClientRect();
    if (dr.bottom > -vh && dr.top < vh * 2) {
      var t = clamp((vh * 0.5 - dr.top - 44) / dayEls[0].offsetHeight - 0.5, 0, N), i = clamp(Math.floor(t), 0, left.length - 1), f = clamp(t - i, 0, 1);
      var h = i >= left.length - 1 ? left[left.length - 1] : left[i] + (left[i + 1] - left[i]) * f;
      hoursEl.textContent = Math.round(h); clock.style.setProperty('--cp', (1 - h / 66).toFixed(3));
      if (!reduced) dayEls.forEach(function (d) { var b = d.getBoundingClientRect(); if (b.bottom < -50 || b.top > vh + 50) return; d.style.setProperty('--p', clamp((vh - b.top) / (vh + b.height), 0, 1).toFixed(3)); });
    }
    if (!reduced) {
      var fr = fit.getBoundingClientRect();
      if (fr.bottom > 0 && fr.top < vh) { var p = clamp((vh - fr.top) / (vh * 0.9), 0, 1); bars.style.setProperty('--g', clamp(p * 1.5 - 0.25, 0, 1).toFixed(3)); fitPhoto.style.setProperty('--p', p.toFixed(3)); }
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { setPin(); frame(); hang(); });
  setPin(); frame();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (pinned) { aimHole(); hang(); } });

  /* late: the example is your kit */
  function paintLate() {
    var p = BBM.plan(S.get()); if (!p.hired.length) return;
    $('[data-late-kit]').textContent = p.kit;
    $('[data-late-sum]').textContent = p.hired.map(function (l) { return BBM.money(Math.round(l.tool.price * D.RULES.latePct / 100)); }).join(' + ') + ' = ';
    $('[data-late-fee]').textContent = BBM.money(BBM.lateFee(p, 1));
  }
  S.on(paintLate); paintLate();

  /* say the job: the examples fill the box and read it */
  $$('[data-fill]').forEach(function (b) { b.addEventListener('click', function () { var f = b.closest('form'), i = $('input', f); i.value = b.dataset.fill; f.requestSubmit(); }); });
})();
