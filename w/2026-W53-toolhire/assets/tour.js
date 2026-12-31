// Back by Monday — the guided tour. ?ax=1 … ?ax=10 runs one feature for real, with example values, and says what ran.
// Your own kit is put back when you leave the page.
(function () {
  'use strict';
  var m = /[?&]ax=(\d+)/.exec(location.search); if (!m) return;
  var n = +m[1], S = window.BBS, BBM = window.BBM, $ = S.$, $$ = S.$$, doc = document, body = doc.body, page = body.dataset.page;
  var STOPS = [
    null,
    { page: 'faq/', name: 'Ask the counter', line: 'Asked two questions. The first is answered from the price list, with the link to the row. The second isn’t on any table, so it says so and gives the phone number.' },
    { page: 'home', name: 'One sentence becomes a kit', line: 'Typed “Put up three shelves and sand the hallway” and pressed Read it. Two jobs were read and the kits merged. The hallway has no size, so none was guessed.' },
    { page: 'by-the-job/', name: 'Show the working', line: 'Opened the working for three shelves and an 8 m² deck: the lists, the merge (the drill and the level are hired once), the prices, the deposits, the hours, the car.' },
    { page: 'by-the-job/', name: 'Why is this on my list?', line: 'Pressed “Why” on the combi drill. Which jobs need it, that it is hired once, its price and its share of the deposit, each with the rule it comes from.' },
    { page: 'book/', name: 'A quote until you confirm it', line: 'Confirmed a quote with an example name, then added a job. The ticket went back to “Provisional” by itself and the counter’s ticket was withdrawn.' },
    { page: 'by-the-job/', name: 'A second look, with the fix', line: 'A 20 m² floor and the gutters: the ladder won’t fit, the sander needs two people, the dust needs a mask. Pressed the mask fix; the other flags stayed.' },
    { page: 'by-the-job/', name: 'Three kits, side by side', line: 'Same two jobs, three kits from the same tables: the cheapest, the fastest, the easiest. Price and hours are worked out here for each.' },
    { page: 'by-the-job/', name: 'Paste the to-do list', line: 'Pasted five lines. Three jobs read, with sizes where they were written. “Bleed the radiators” isn’t a job we kit, and the second shelf line is a repeat: both marked.' },
    { page: 'by-the-job/', name: 'Changes, each one undoable', line: 'Made three changes (added the hedge, three shelves, an estate car), then undid only the middle one. The hedge and the estate stayed.' },
    { page: 'book/', name: 'A ticket for the counter', line: 'Pressed Confirm with nothing filled in: refused, with what is missing. Then chose a Friday and a name, and the counter’s ticket was written. Nothing is sent.' },
  ];
  var stop = STOPS[n]; if (!stop) return;
  function url(k) { var st = STOPS[k], rel = body.dataset.rel || ''; return (st.page === 'home' ? rel + 'index.html' : rel + st.page + 'index.html') + '?ax=' + k; }
  if (stop.page !== page) { location.replace(url(n)); return; }

  // keep the visitor's own kit safe
  var KEYS = [S.KEY, S.LOG, 'bbm.book'], saved = {};
  KEYS.forEach(function (k) { saved[k] = sessionStorage.getItem(k); });
  window.addEventListener('pagehide', function () { KEYS.forEach(function (k) { try { if (saved[k] === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, saved[k]); } catch (e) { /* nothing to restore into */ } }); });
  function fresh(extra) { S.write(S.LOG, []); S.write('bbm.book', null); S.replace(Object.assign(BBM.state0(), extra || {}), null); }
  function point(x, block) { if (!x) return; x.classList.add('ax-point'); x.scrollIntoView({ block: block || 'center', behavior: 'auto' }); }
  function fire(elm, type) { elm.dispatchEvent(new Event(type, { bubbles: true })); }

  var RUN = {
    1: function () { var log = $('[data-ask-log]'); S.say('How much is the floor sander?', log); S.say('Do you hire cement mixers?', log); point(log); },
    2: function () { fresh(); var f = $('#say .say-form'), i = $('input', f); i.value = 'Put up three shelves and sand the hallway'; f.requestSubmit(); point($('.say-out', f)); },
    3: function () { fresh({ jobs: [{ id: 'shelf', n: 3 }, { id: 'deck', n: 8 }] }); var d = $('#working'); d.open = true; point(d, 'start'); },
    4: function () { fresh({ jobs: [{ id: 'shelf', n: 3 }, { id: 'deck', n: 8 }] }); var b = $('[data-why="drill"]'); b.click(); point($('#why-drill').parentNode); },
    5: function () { fresh(); $('input[name="friday"]').checked = true; $('#bk-name').value = 'Example Customer'; $('#book-form').requestSubmit(); body.dataset.axFirst = $('.tk-status').textContent; S.set({ jobs: [{ id: 'shelf', n: 1 }, { id: 'hedge', n: 10 }] }, 'Added: Cut a hedge'); point($('#quote'), 'start'); },
    6: function () { fresh({ jobs: [{ id: 'floor', n: 20 }, { id: 'gutter', n: 12 }] }); body.dataset.axBefore = $$('[data-alert]').map(function (a) { return a.dataset.alert; }).join(','); var b = $('[data-alert="dust"] button'); if (b) b.click(); point($('#alerts'), 'start'); },
    7: function () { fresh({ jobs: [{ id: 'floor', n: 15 }, { id: 'hedge', n: 10 }] }); point($('#three'), 'start'); },
    8: function () { fresh({ jobs: [] }); var d = $('#paste'); d.open = true; $('[data-list-example]').click(); $('form', d).requestSubmit(); point(window.innerWidth < 700 ? $('.say-out', d) : d, 'start'); },
    9: function () { fresh(); var h = $('[data-job-on="hedge"]'); h.checked = true; fire(h, 'change'); var s = $('[data-n="shelf"]'); s.value = 3; fire(s, 'change'); var c = $('input[name="car"][value="estate"]'); c.checked = true; fire(c, 'change'); var undo = $$('[data-log] button')[1]; if (undo) undo.click(); point($('#log'), 'start'); },
    10: function () { fresh({ jobs: [{ id: 'floor', n: 15 }, { id: 'shelf', n: 2 }] }); $('#book-form').requestSubmit(); body.dataset.axRefused = $('#e-friday').textContent + ' | ' + $('#e-name').textContent; $('input[name="friday"]').checked = true; $('#bk-name').value = 'Example Customer'; $('#book-form').requestSubmit(); point($('#pick'), 'start'); },
  };

  function bar() {
    var a = doc.createElement('aside'); a.id = 'ax-bar'; a.setAttribute('aria-label', 'Guided tour');
    var num = S.el('span', 'ax-n', String(n)); num.appendChild(S.el('small', '', ' / 10')); a.appendChild(num);
    a.appendChild(S.el('b', '', stop.name)); a.appendChild(S.el('p', '', 'What just ran: ' + stop.line + ' Rule based, example values.'));
    var nav = doc.createElement('nav'); nav.setAttribute('aria-label', 'Tour steps');
    if (n > 1) { var p = S.el('a', '', 'Back'); p.href = url(n - 1); nav.appendChild(p); }
    if (n < 10) { var x = S.el('a', 'nx', 'Next'); x.href = url(n + 1); nav.appendChild(x); }
    var e = S.el('a', n === 10 ? 'nx' : '', 'End'); e.href = location.pathname; nav.appendChild(e);
    a.appendChild(nav); body.appendChild(a);
    var fit = function () { body.style.setProperty('--axh', a.offsetHeight + 'px'); }; fit(); window.addEventListener('resize', fit);
  }
  function start() { bar(); try { RUN[n](); } catch (err) { body.dataset.axError = String(err); } body.dataset.ax = 'done'; }
  if (doc.readyState === 'complete') setTimeout(start, 80); else window.addEventListener('load', function () { setTimeout(start, 80); });
})();
