// Board Meeting — on every page: the board you are building (kept in this tab only), the yellow bar, the menu, words that rise, the helper.
(function () {
  'use strict';
  var BM = window.BM, D = window.BM_DATA, doc = document, body = doc.body, rel = body.dataset.rel || '';

  /* paper: the print sheet is attached here, so the screen styles are the only ones in the page source */
  (function () { var l = doc.createElement('link'); l.rel = 'stylesheet'; l.media = 'print'; l.href = rel + 'assets/print.css'; doc.head.appendChild(l); })();
  var KEY = 'bm.state', LOG = 'bm.log', subs = [];
  var $ = function (s, r) { return (r || doc).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var el = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function link(p) { var m = /^([^?#]*)(.*)$/.exec(p); return rel + (m[1].slice(-5) === '.html' ? m[1] : m[1] + 'index.html') + m[2]; }

  /* ---- state: sessionStorage only. Nothing leaves the browser. ---- */
  function read(k, d) { try { var v = JSON.parse(sessionStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: the page still works, it just forgets */ } }
  var state = BM.norm(read(KEY, null) || BM.state0());
  function get() { return BM.norm(state); }
  function set(patch, why) {
    var before = get(), next = Object.assign({}, before, patch);
    if (patch.apologies) next.apologies = Object.assign({}, before.apologies, patch.apologies);
    if (patch.aob) next.aob = Object.assign({}, before.aob, patch.aob);
    next = BM.norm(next);
    if (JSON.stringify(next) === JSON.stringify(before)) return next;
    state = next; write(KEY, state);
    if (why) { // minute the change, with exactly what it takes to undo this one change and nothing else
      var undo = {};
      ['n', 'when', 'time', 'k', 'style'].forEach(function (k) { if (before[k] !== next[k]) undo[k] = before[k]; });
      ['apologies', 'aob'].forEach(function (g) { Object.keys(next[g]).forEach(function (k) { if (before[g][k] !== next[g][k]) { undo[g] = undo[g] || {}; undo[g][k] = before[g][k]; } }); });
      if (JSON.stringify(before.swaps) !== JSON.stringify(next.swaps)) undo.swaps = before.swaps;
      var log = read(LOG, []); log.push({ id: (log.length ? log[log.length - 1].id : 0) + 1, why: why, undo: undo }); if (log.length > 30) log = log.slice(-30); write(LOG, log);
    }
    subs.forEach(function (f) { f(get(), why); });
    return next;
  }
  function undo(id) { var log = read(LOG, []), i = log.findIndex(function (e) { return e.id === id; }); if (i < 0) return; var e = log[i]; log.splice(i, 1); write(LOG, log); var u = e.undo; if (JSON.stringify(u) === '{}') { subs.forEach(function (f) { f(get(), null); }); return; } var same = JSON.stringify(BM.norm(Object.assign({}, get(), u, { apologies: Object.assign({}, get().apologies, u.apologies || {}), aob: Object.assign({}, get().aob, u.aob || {}) }))) === JSON.stringify(get()); if (same) subs.forEach(function (f) { f(get(), null); }); else set(u, null); }
  function replace(s, why) { state = BM.norm(s); write(KEY, state); subs.forEach(function (f) { f(get(), why); }); }
  var toastT;
  function toast(t) { var x = $('#toast'); if (!x) return; x.textContent = t; x.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { x.classList.remove('on'); }, 3200); }
  window.BMS = { get: get, set: set, undo: undo, replace: replace, on: function (f) { subs.push(f); }, toast: toast, link: link, el: el, $: $, $$: $$, read: read, write: write, LOG: LOG, KEY: KEY, reduced: reduced };

  /* ---- the yellow bar ---- */
  function paintBars(why) {
    var s = get(), p = BM.plan(s);
    $$('[data-bar]').forEach(function (bar) {
      var n = $('[data-out="n"]', bar), sum = $('[data-out="summary"]', bar), w = $('[data-when]', bar);
      if (n.textContent !== String(s.n)) { n.textContent = s.n; if (why !== 'init' && !reduced) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); } }
      if (sum.textContent !== p.summary) { sum.textContent = p.summary; if (why !== 'init' && !reduced) { sum.classList.remove('bump'); void sum.offsetWidth; sum.classList.add('bump'); } }
      w.value = s.when; var ms = $('.meas', bar); if (!ms) { ms = el('span', 'meas'); ms.setAttribute('aria-hidden', 'true'); w.parentNode.appendChild(ms); } ms.textContent = w.options[w.selectedIndex].text; w.style.width = Math.ceil(ms.getBoundingClientRect().width + 30) + 'px';
      $('[data-n="-1"]', bar).disabled = s.n <= 1; $('[data-n="1"]', bar).disabled = s.n >= D.RULES.maxHeads;
    });
  }
  $$('[data-bar]').forEach(function (bar) {
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; var n = get().n + +b.dataset.n; set({ n: n, swaps: {} }, 'Attending: ' + get().n + ' → ' + Math.max(1, Math.min(D.RULES.maxHeads, n))); });
    $('[data-when]', bar).addEventListener('change', function (e) { set({ when: e.target.value, swaps: {} }, 'When: ' + D.RULES.perHead[e.target.value].label); });
    bar.addEventListener('submit', function (e) { e.preventDefault(); location.href = bar.getAttribute('action'); });
  });
  subs.push(function (s, why) { paintBars(why); });
  paintBars('init');
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { paintBars('init'); });

  /* ---- the bar that follows, and the menu ---- */
  // on a phone the top header has no room for a menu button, so on every page but the home page the following bar is there from the start
  var sb = $('#sb'), menu = $('#menu'), burgers = $$('.burger'), early = !body.classList.contains('is-home');
  if (early) body.classList.add('sb-early');
  function onScroll() { var hp = doc.getElementById('helper'), on = window.scrollY > 140 || !menu.hidden || (hp && !hp.hidden) || (early && window.innerWidth <= 700); sb.classList.toggle('on', on); sb.toggleAttribute('inert', !on); body.classList.toggle('scrolled', window.scrollY > 140); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function shown(list) { return list.filter(function (b) { return b.offsetParent !== null && !b.closest('[inert]'); })[0] || list[0]; }
  function setMenu(open) { menu.hidden = !open; burgers.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Close' : 'Menu'; }); body.style.overflow = open ? 'hidden' : ''; onScroll(); if (open) { var a = $('a', menu); if (a) a.focus(); } }
  burgers.forEach(function (b) { b.addEventListener('click', function () { setMenu(menu.hidden); }); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!menu.hidden) { setMenu(false); shown(burgers).focus(); } var h = $('#helper'); if (h && !h.hidden) { closeHelper(); } } });
  window.addEventListener('resize', function () { if (!menu.hidden && window.innerWidth > 1100) setMenu(false); onScroll(); });

  /* ---- words that rise, things that arrive ---- */
  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }); }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.lt,.rv').forEach(function (x) { if (seen && !reduced) seen.observe(x); else x.classList.add('in'); });

  /* ---- the helper: rule based, answers from the tables ---- */
  var helper = $('#helper'), fabs = $$('.ask');
  function mark(open) { fabs.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); }); }
  function closeHelper() { helper.hidden = true; mark(false); onScroll(); shown(fabs).focus(); }
  function say(q) {
    var log = $('.helper-log', helper), a = BM.ask(q, get());
    log.appendChild(el('p', 'q', q));
    var box = el('div', 'a'); box.appendChild(el('p', '', a.text));
    if (a.sources && a.sources.length) { var src = el('p', 'src'); src.appendChild(el('span', '', 'From:')); a.sources.forEach(function (s) { var l = el('a', '', s.label); l.href = link(s.href); src.appendChild(l); }); box.appendChild(src); }
    if (a.patch) { var use = el('button', 'use', 'Put this on my board'); use.type = 'button'; use.addEventListener('click', function () { set(Object.assign({ swaps: {} }, a.patch), 'Helper: “' + q + '”'); toast('On your board.'); if (body.dataset.page !== 'how-much/') location.href = link('how-much/'); }); box.appendChild(use); }
    log.appendChild(box); log.scrollTop = log.scrollHeight;
    return a;
  }
  if (helper) {
    fabs.forEach(function (b) { b.addEventListener('click', function () { var open = helper.hidden; helper.hidden = !open; mark(open); onScroll(); if (open) $('#helper-q').focus(); }); });
    $('.helper-x', helper).addEventListener('click', closeHelper);
    $('.helper-form', helper).addEventListener('submit', function (e) { e.preventDefault(); var i = $('#helper-q'), q = i.value.trim(); if (!q) { i.focus(); return; } say(q); i.value = ''; });
    $$('.helper-try button', helper).forEach(function (b) { b.addEventListener('click', function () { say(b.textContent); }); });
    window.BMS.ask = function (q) { helper.hidden = false; mark(true); onScroll(); return say(q); };
    window.BMS.openHelper = function () { helper.hidden = false; mark(true); onScroll(); $('#helper-q').focus(); };
  }

  /* ---- one sentence → the board (home page and the builder share this) ---- */
  $$('[data-say]').forEach(function (form) {
    var input = $('input', form), out = $('[data-say-out]', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim(); out.textContent = '';
      if (!q) { out.textContent = 'Type who’s coming first. For example: six of us after dinner, no blue.'; input.focus(); return; }
      var r = BM.parseSay(q);
      if (r.ok) set(Object.assign({ swaps: {} }, r.patch), 'Sentence: “' + q + '”');
      out.appendChild(el('b', '', r.ok ? 'Read: ' : 'Nothing I can use in that. '));
      out.appendChild(doc.createTextNode(r.chips.map(function (c) { return c.label + ' ' + c.value; }).join(' · ') + (r.chips.length ? '. ' : '')));
      r.warn.forEach(function (w) { out.appendChild(doc.createTextNode(w + ' ')); });
      if (r.unread.length) out.appendChild(doc.createTextNode('Not read: “' + r.unread.join('”, “') + '”. '));
      form.dispatchEvent(new CustomEvent('bm:said', { detail: r, bubbles: true }));
    });
  });
})();
