// Back by Monday — on every page: the kit you are building (kept in this tab only), the job bar, the menu, words that drop in, the counter helper.
(function () {
  'use strict';
  var BBM = window.BBM, D = window.BBM_DATA, doc = document, body = doc.body, rel = body.dataset.rel || '';

  /* paper: the print sheet is attached here, so the screen styles are the only ones in the page source */
  (function () { var l = doc.createElement('link'); l.rel = 'stylesheet'; l.media = 'print'; l.href = rel + 'assets/print.css'; doc.head.appendChild(l); })();
  var KEY = 'bbm.state', LOG = 'bbm.log', subs = [];
  var $ = function (s, r) { return (r || doc).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var el = function (tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function link(p) { var m = /^([^?#]*)(.*)$/.exec(p); return rel + (m[1].slice(-5) === '.html' ? m[1] : m[1] + 'index.html') + m[2]; }

  /* ---- state: sessionStorage only. Nothing leaves the browser. ---- */
  function read(k, d) { try { var v = JSON.parse(sessionStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: the page still works, it just forgets */ } }
  var state = BBM.norm(read(KEY, null) || BBM.state0());
  function get() { return BBM.norm(state); }
  function set(patch, why) {
    var before = get(), next = BBM.norm(Object.assign({}, before, patch));
    if (JSON.stringify(next) === JSON.stringify(before)) return next;
    state = next; write(KEY, state);
    if (why) { // note the change, with exactly what it takes to undo this one change and nothing else
      var undo = {};
      Object.keys(next).forEach(function (k) { if (JSON.stringify(before[k]) !== JSON.stringify(next[k])) undo[k] = before[k]; });
      var log = read(LOG, []); log.push({ id: (log.length ? log[log.length - 1].id : 0) + 1, why: why, undo: undo, did: patch }); if (log.length > 30) log = log.slice(-30); write(LOG, log);
    }
    subs.forEach(function (f) { f(get(), why); });
    return next;
  }
  // Undo one entry. Jobs are undone job by job, so undoing "added the hedge" leaves a floor you added afterwards alone.
  function undo(id) {
    var log = read(LOG, []), i = log.findIndex(function (e) { return e.id === id; }); if (i < 0) return;
    var e = log[i], now = get(), patch = {}; log.splice(i, 1); write(LOG, log);
    Object.keys(e.undo).forEach(function (k) {
      if (k !== 'jobs') { patch[k] = e.undo[k]; return; }
      var was = e.undo.jobs, did = (e.did && e.did.jobs) || [], jobs = now.jobs.slice();
      did.forEach(function (j) { var old = was.filter(function (x) { return x.id === j.id; })[0], at = jobs.findIndex(function (x) { return x.id === j.id; }); if (at < 0) return; if (!old) jobs.splice(at, 1); else jobs[at] = old; });
      was.forEach(function (j) { if (!did.some(function (x) { return x.id === j.id; }) && !jobs.some(function (x) { return x.id === j.id; })) jobs.push(j); });
      patch.jobs = jobs;
    });
    state = BBM.norm(Object.assign({}, now, patch)); write(KEY, state);
    subs.forEach(function (f) { f(get(), null); });
  }
  function replace(s, why) { state = BBM.norm(s); write(KEY, state); subs.forEach(function (f) { f(get(), why); }); }
  var toastT;
  function toast(t) { var x = $('#toast'); if (!x) return; x.textContent = t; x.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { x.classList.remove('on'); }, 3200); }
  function bump(n, text) { if (n.textContent === text) return; n.textContent = text; if (!reduced) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); } }
  window.BBS = { get: get, set: set, undo: undo, replace: replace, on: function (f) { subs.push(f); }, toast: toast, link: link, el: el, $: $, $$: $$, read: read, write: write, LOG: LOG, KEY: KEY, reduced: reduced, bump: bump };

  /* ---- the job bar ---- */
  function paintBars(why) {
    var s = get(), p = BBM.plan(s), on = s.jobs.map(function (j) { return j.id; });
    $$('[data-bar]').forEach(function (bar) {
      $$('[data-job]', bar).forEach(function (b) { b.setAttribute('aria-pressed', String(on.indexOf(b.dataset.job) >= 0)); });
      var kit = $('[data-out="kit"]', bar), hire = $('[data-out="hire"]', bar);
      if (why === 'init') { kit.textContent = p.kit; hire.textContent = BBM.money(p.hire); } else { bump(kit, p.kit); bump(hire, BBM.money(p.hire)); }
    });
  }
  $$('[data-bar]').forEach(function (bar) {
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-job]'); if (!b) return;
      var job = BBM.JOB[b.dataset.job], cur = get().jobs.filter(function (j) { return j.id === job.id; })[0];
      set({ jobs: [{ id: job.id, n: cur ? cur.n : job.def }], ways: {} }, 'Job: ' + job.name);
    });
  });
  subs.push(function (s, why) { paintBars(why); });
  paintBars('init');

  /* ---- the bar that follows, and the menu ---- */
  // away from the front page the following bar is there from the start on narrow screens, because the header has no room for a menu button
  var sb = $('#sb'), menu = $('#menu'), burgers = $$('.burger'), early = !body.classList.contains('is-home');
  function onScroll() { var hp = $('#helper'), on = window.scrollY > 140 || !menu.hidden || (hp && !hp.hidden) || (early && window.innerWidth <= 1100); sb.classList.toggle('on', on); sb.toggleAttribute('inert', !on); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function shown(list) { return list.filter(function (b) { return b.offsetParent !== null && !b.closest('[inert]'); })[0] || list[0]; }
  function setMenu(open) { menu.hidden = !open; burgers.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Close' : 'Menu'; }); body.style.overflow = open ? 'hidden' : ''; onScroll(); if (open) { var a = $('a', menu); if (a) a.focus(); } }
  burgers.forEach(function (b) { b.addEventListener('click', function () { setMenu(menu.hidden); }); });
  doc.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!menu.hidden) { setMenu(false); shown(burgers).focus(); } var h = $('#helper'); if (h && !h.hidden) closeHelper(); });
  window.addEventListener('resize', function () { if (!menu.hidden && window.innerWidth > 1100) setMenu(false); onScroll(); });

  /* ---- words that drop in, things that arrive ---- */
  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.lt,.rv').forEach(function (x) { if (seen && !reduced) seen.observe(x); else x.classList.add('in'); });

  /* ---- the counter helper: rule based, answers from the tables ---- */
  var helper = $('#helper'), asks = $$('.ask,[data-ask-open]');
  function mark(open) { asks.forEach(function (b) { b.setAttribute('aria-expanded', String(open)); }); }
  function closeHelper() { helper.hidden = true; mark(false); onScroll(); var b = shown(asks); if (b) b.focus(); }
  // Writes one question and its answer into a log element. Used by the sheet and by the page of questions.
  function say(q, log) {
    var a = BBM.answer(q);
    log.appendChild(el('p', 'q', q));
    var box = el('div', 'a' + (a.ok ? '' : ' no')); box.appendChild(el('p', '', a.text));
    if (a.src) { var src = el('p', 'src'); src.appendChild(doc.createTextNode(a.ok ? 'Read from: ' : 'Try: ')); var l = el('a', '', a.srcLabel); l.href = link(a.src); src.appendChild(l); box.appendChild(src); }
    if (a.jobs) { var use = el('button', 'use', 'Put this kit on my list'); use.type = 'button'; use.addEventListener('click', function () { set({ jobs: a.jobs, ways: {} }, 'Counter: “' + q + '”'); toast('On your list.'); if (body.dataset.page !== 'by-the-job/') location.href = link('by-the-job/'); }); box.appendChild(use); }
    log.appendChild(box); log.scrollTop = log.scrollHeight;
    return a;
  }
  window.BBS.say = say;
  if (helper) {
    var hlog = $('.helper-log', helper);
    asks.forEach(function (b) { b.addEventListener('click', function () { var open = helper.hidden; helper.hidden = !open; mark(open); onScroll(); if (open) $('#helper-q').focus(); }); });
    $('.helper-x', helper).addEventListener('click', closeHelper);
    $('.helper-form', helper).addEventListener('submit', function (e) { e.preventDefault(); var i = $('#helper-q'), q = i.value.trim(); if (!q) { i.focus(); return; } say(q, hlog); i.value = ''; });
    $$('.helper-try button', helper).forEach(function (b) { b.addEventListener('click', function () { say(b.textContent, hlog); }); });
    window.BBS.ask = function (q) { helper.hidden = false; mark(true); onScroll(); return say(q, hlog); };
  }

  /* ---- one sentence → jobs and a kit (the front page and the builder share this) ---- */
  $$('[data-say]').forEach(function (form) {
    var input = $('input,textarea', form), out = $('[data-say-out]', form), list = form.dataset.say === 'list';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim(); out.textContent = '';
      if (!q) { out.appendChild(el('p', 'say-no', list ? 'Paste the list first. One job a line.' : 'Type the job first. For example: put up three shelves and sand the hallway, 12 m².')); input.focus(); return; }
      var r = BBM.read(q, list);
      var ul = el('ul', 'say-rows');
      r.rows.forEach(function (row) {
        var li = el('li', row.ok ? (row.dup ? 'dup' : 'ok') : 'no');
        li.appendChild(el('span', 'say-t', '“' + row.text + '”'));
        if (row.ok && !row.dup) { var job = BBM.JOB[row.job]; li.appendChild(el('b', '', job.name + (row.n === null ? '' : ', ' + BBM.sizeText(job, row.n)))); li.appendChild(el('small', '', row.n === null ? 'No size given. I haven’t guessed one: set it below.' : (row.clipped ? 'Outside what one weekend covers, so set to ' + BBM.sizeText(job, row.n) + '.' : 'Read “' + row.said + '”.'))); }
        else if (row.dup) li.appendChild(el('small', '', 'Same job as a line above. Counted once.'));
        else li.appendChild(el('small', '', 'Not a job I know. Left out.'));
        ul.appendChild(li);
      });
      out.appendChild(ul);
      if (r.ok) {
        var cur = get(), jobs = list || form.dataset.replace !== undefined ? r.jobs : r.jobs;
        set({ jobs: jobs, ways: {} }, (list ? 'List: ' : 'Sentence: ') + r.jobs.map(function (j) { return BBM.JOB[j.id].name; }).join(' + '));
        var p = BBM.plan(get()), sum = el('p', 'say-sum');
        sum.appendChild(el('b', '', p.kit + '. ')); sum.appendChild(doc.createTextNode(BBM.money(p.hire) + ' Friday to Monday, ' + BBM.money(p.deposit) + ' deposit' + (p.hoursKnown ? ', about ' + p.hoursText + ' of work.' : '. Hours need the missing size.')));
        out.appendChild(sum);
        if (form.dataset.go) { var a = el('a', 'btn or', 'See the working'); a.href = link(form.dataset.go); out.appendChild(a); }
        void cur;
      } else out.appendChild(el('p', 'say-no', 'No job in that I can price. Try the words on the wall: shelf, floor, hedge, tile, patio, wallpaper, deck, path, gutter.'));
      form.dispatchEvent(new CustomEvent('bbm:said', { detail: r, bubbles: true }));
    });
  });
})();
