// Board Meeting — home page: the scenes that move with the scroll, and the apologies board.
(function () {
  'use strict';
  var BM = window.BM, D = window.BM_DATA, S = window.BMS, $ = S.$, $$ = S.$$, el = S.el, doc = document, rel = doc.body.dataset.rel || '';
  var reduced = S.reduced, vh = window.innerHeight;

  /* ---- scroll: pinned scenes report how far through they are; pictures drift ---- */
  var pins = $$('[data-pin]'), pars = $$('[data-par]'), ticking = false;
  var att = $('#attendees'), min = $('#minutes'), clockB = $('[data-clock]'), leftB = $('[data-left]'), hh = $('.clock .hh'), mh = $('.clock .mh'), minPic = $('.min-pic img');
  var from = +min.dataset.from, to = +min.dataset.to, rows = $$('.min-list li');
  function progress(sec) { var r = sec.getBoundingClientRect(), span = r.height - vh; return span <= 0 ? 0 : Math.max(0, Math.min(1, -r.top / span)); }
  function frame() {
    ticking = false;
    var pa = progress(att), stage = pa < 0.3 ? '3' : pa < 0.68 ? '5' : '7';
    if (att.dataset.stage !== stage) { att.dataset.stage = stage; $$('.att-s', att).forEach(function (x) { x.toggleAttribute('aria-hidden', !x.classList.contains('s' + stage)); }); }
    var pm = progress(min), now = Math.round((from + (to - from) * Math.min(1, pm / 0.9)) / 5) * 5, t = BM.clock(now);
    if (clockB.textContent !== t) {
      clockB.textContent = t; var left = to - now;
      leftB.textContent = left > 0 ? left + ' minutes to go.' : 'Everything’s at room temperature. Sit down.';
      hh.style.transform = 'rotate(' + ((now % 720) / 720 * 360) + 'deg)'; mh.style.transform = 'rotate(' + ((now % 60) / 60 * 360) + 'deg)';
      rows.forEach(function (li) { li.classList.toggle('out', now >= +li.dataset.at); });
      if (minPic) minPic.style.setProperty('--lit', (0.5 + 0.45 * (now - from) / (to - from)).toFixed(2));
    }
    if (!reduced) pars.forEach(function (p) {
      var r = p.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      var mid = (r.top + r.height / 2 - vh / 2) / vh, k = +p.dataset.par, rot = p.dataset.rot ? ' rotate(' + (+p.dataset.rot * mid).toFixed(2) + 'deg)' : '';
      p.style.transform = 'translate3d(0,' + (mid * k * vh).toFixed(1) + 'px,0)' + rot;
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { vh = window.innerHeight; onScroll(); });
  hh.style.transform = 'rotate(' + ((from % 720) / 720 * 360) + 'deg)'; mh.style.transform = 'rotate(' + ((from % 60) / 60 * 360) + 'deg)';
  frame();

  /* ---- apologies: a table of six, changed by who can't eat what ---- */
  var row = $('[data-ap-row]'), why = $('[data-ap-why]'), sum = $('[data-ap-sum]'), who = $('[data-ap-who]'), togs = $$('[data-ap]');
  var local = { n: 6, when: 'after', apologies: { pregnant: 0, veg: 0, noblue: false, nogoat: false } };
  function pic(c) { var i = doc.createElement('img'); i.src = rel + 'assets/img/c-' + c.id + '.webp'; i.alt = c.name + ', ' + c.style.toLowerCase(); i.loading = 'lazy'; return i; }
  function paint() {
    var p = BM.plan(local), old = $$('li', row).map(function (li) { return li.dataset.id; });
    row.textContent = '';
    p.lines.forEach(function (l) {
      var li = el('li', l.skip ? 'is-skip' : ''); li.dataset.id = l.id;
      var sp = el('span', 'ap-pic'); sp.appendChild(pic(l.cheese)); li.appendChild(sp);
      li.appendChild(el('b', '', l.cheese.name)); li.appendChild(el('span', '', D.KINDS[l.cheese.kind].label + (l.skip ? ' · skip if pregnant' : '')));
      if (old.length && old.indexOf(l.id) < 0 && !reduced) li.classList.add('new');
      row.appendChild(li);
    });
    sum.textContent = p.summary;
    var W = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
    who.textContent = (W[p.state.n - 1] || BM.plural(p.state.n, 'person', 'people')) + ', ' + p.perHead.short;
    var t = p.changes.map(function (c) { return c.text; });
    if (p.state.apologies.pregnant) t.push(p.safe + ' of ' + p.lines.length + ' are fine for her. The others are marked.');
    why.textContent = t.length ? t.join(' ') : 'No apologies received.';
    togs.forEach(function (b) { var k = b.dataset.ap, v = p.state.apologies[k]; b.setAttribute('aria-pressed', String(!!v)); });
  }
  togs.forEach(function (b) { b.addEventListener('click', function () { var k = b.dataset.ap, a = local.apologies; a[k] = k === 'noblue' ? !a[k] : (a[k] ? 0 : 1); paint(); }); });
  $('.ap').addEventListener('bm:said', function (e) { var r = e.detail; if (!r.ok) return; var s = S.get(); local = { n: s.n, when: s.when, apologies: s.apologies }; paint(); });
  row.dataset.ready = '1';
  $$('li', row).forEach(function (li, i) { li.dataset.id = BM.plan(local).lines[i].id; });
  $('.ap-board .pill').addEventListener('click', function () { S.set({ n: local.n, when: local.when, apologies: local.apologies, swaps: {} }, 'Apologies from the front page'); });

  /* ---- is the shop open? read from the hours table, by this device's clock ---- */
  var open = $('[data-open]');
  if (open) {
    var now = new Date(), day = (now.getDay() + 6) % 7, h = D.HOURS[day], mins = now.getHours() * 60 + now.getMinutes();
    var m = function (t) { var x = t.split(':'); return +x[0] * 60 + +x[1]; };
    var txt = !h[1] ? 'Closed today. ' + h[0] + ': adjourned.' : mins < m(h[1][0]) ? 'Opens today at ' + h[1][0] + '.' : mins < m(h[1][1]) ? 'Open now, till ' + h[1][1] + '.' : 'Closed for today.';
    open.textContent = txt + ' ' + D.SITE.addr.join(', ') + '.';
  }
})();
