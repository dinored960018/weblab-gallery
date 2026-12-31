// Board Meeting — the guided tour. ?ax=1 … ?ax=10 runs one feature for real, with example values, and says what ran.
// Your own board is put back when you leave the page.
(function () {
  'use strict';
  var m = /[?&]ax=(\d+)/.exec(location.search); if (!m) return;
  var n = +m[1], S = window.BMS, BM = window.BM, $ = S.$, $$ = S.$$, doc = document, body = doc.body, page = body.dataset.page;
  var STOPS = [
    null,
    { page: 'faq/', name: 'Ask the counter', line: 'Asked two questions. The first is answered from the minutes table, with the link. The second isn’t in any table, so it says so.' },
    { page: 'home', name: 'One sentence becomes a board', line: 'Typed “Eight of us before dinner, one vegetarian” and pressed Read it. Head count, when and the apology were read; the board below changed.' },
    { page: 'how-much/', name: 'Show the working', line: 'Opened the working for six after dinner: 6 × 35 g, five cheeses, the order, the cuts, the first time out of the fridge, the price.' },
    { page: 'how-much/', name: 'Why this cheese', line: 'Pressed “Why this one?” on item three. Its place on the agenda, its share of the grams and its time out of the fridge, each linked to the rule.' },
    { page: 'how-much/', name: 'Draft until the motion is carried', line: 'Carried the motion with an example name, then added one guest. The sheet went back to “Draft agenda” by itself.' },
    { page: 'how-much/', name: 'A second look, with the fix', line: 'One guest is pregnant and Thistledown (soft, unpasteurised) was swapped in. The board flags it, says why, and offers “Put Quarry Bank back”.' },
    { page: 'boards/', name: 'Three boards, side by side', line: 'Same six people, three boards from the same tables: the cheapest, the one we cut most, and the bold one. Prices and grams are worked out here.' },
    { page: 'how-much/', name: 'Paste the guest list', line: 'Pasted seven lines. Seven heads counted, one vegetarian, one pregnant, no blue. “Marcus maybe” and “Lena can’t come” were left out and marked.' },
    { page: 'how-much/', name: 'Amendments, each one undoable', line: 'Made three changes (eight people, before dinner, crackers), then undid only the middle one. Eight people and the crackers stayed.' },
    { page: 'how-much/', name: 'A cutting ticket for the counter', line: 'Asked to collect at 19:30: refused, because the cheddar comes out at 18:30. Changed to 18:00 and the ticket printed. Nothing is sent.' },
  ];
  var stop = STOPS[n]; if (!stop) return;
  function url(k) { var st = STOPS[k], rel = body.dataset.rel || ''; return (st.page === 'home' ? rel + 'index.html' : rel + st.page + 'index.html') + '?ax=' + k; }
  if (stop.page !== page) { location.replace(url(n)); return; }

  // keep the visitor's own board safe
  var KEYS = [S.KEY, S.LOG, 'bm.carried'], saved = {};
  KEYS.forEach(function (k) { saved[k] = sessionStorage.getItem(k); });
  window.addEventListener('pagehide', function () { KEYS.forEach(function (k) { try { if (saved[k] === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, saved[k]); } catch (e) { /* nothing to restore into */ } }); });
  function fresh(extra) { S.write(S.LOG, []); S.write('bm.carried', null); S.replace(Object.assign(BM.state0(), extra || {}), null); }
  function point(x, block) { if (!x) return; x.classList.add('ax-point'); x.scrollIntoView({ block: block || 'center', behavior: 'auto' }); }
  function fire(elm, type) { elm.dispatchEvent(new Event(type, { bubbles: true })); }

  var RUN = {
    1: function () { S.ask('When do I take it out of the fridge?'); S.ask('What wine goes with it?'); point($('#helper'), 'nearest'); },
    2: function () { fresh(); var f = $('[data-say="home"]'), i = $('input', f); i.value = 'Eight of us before dinner, one vegetarian'; f.requestSubmit(); point($('.ap-board')); },
    3: function () { fresh(); var d = $('#working'); d.open = true; point(d); },
    4: function () { fresh(); var b = $('[data-why="quarry-bank"]'); b.click(); point(b.closest('.ln')); },
    5: function () { fresh(); $('[data-move]').click(); $('#t-name').value = 'Example Guest'; $('#t-phone').value = '020 7946 0123'; $('#t-collect').value = '18:00'; $('#ticket-form').requestSubmit(); $('[data-step="n"][data-by="1"]').click(); point($('.sheet-hd')); },
    6: function () { fresh({ apologies: { pregnant: 1, veg: 0, noblue: false, nogoat: false }, swaps: { 'quarry-bank': 'thistledown' } }); point($('[data-alerts]')); },
    7: function () { fresh(); point($('[data-tri]'), 'start'); },
    8: function () { fresh(); $('[data-guests-open]').click(); $('[data-guests-example]').click(); point($('[data-guests-out]')); },
    9: function () { fresh(); $('#f-n').value = 8; fire($('#f-n'), 'change'); var w = $('input[name="when"][value="before"]'); w.checked = true; fire(w, 'change'); var c = $('[data-aob-id="crackers"]'); c.checked = true; fire(c, 'change'); var undo = $$('[data-log] button')[1]; if (undo) undo.click(); point($('#log')); },
    10: function () { fresh(); $('[data-move]').click(); $('#t-name').value = 'Example Guest'; $('#t-phone').value = '020 7946 0123'; var c = $('#t-collect'); c.value = '19:30'; $('#ticket-form').requestSubmit(); var said = $('#t-collect-e').textContent; c.value = '18:00'; $('#ticket-form').requestSubmit(); body.dataset.axRefused = said; point($('#ticket')); },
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
  }
  function start() { try { RUN[n](); } catch (err) { body.dataset.axError = String(err); } bar(); body.dataset.ax = 'done'; }
  if (doc.readyState === 'complete') setTimeout(start, 60); else window.addEventListener('load', function () { setTimeout(start, 60); });
})();
