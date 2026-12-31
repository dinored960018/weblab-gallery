// Board Meeting — the working parts of every page but the home page: the board builder, the counter, three boards, eat-by, hours, questions.
(function () {
  'use strict';
  var BM = window.BM, D = window.BM_DATA, S = window.BMS, $ = S.$, $$ = S.$$, el = S.el, doc = document, rel = doc.body.dataset.rel || '';
  var R = D.RULES, K = D.KINDS, DAYS = D.HOURS.map(function (h) { return h[0]; });
  var mins = function (t) { var x = t.split(':'); return +x[0] * 60 + +x[1]; };
  function pic(c) { var i = doc.createElement('img'); i.src = rel + 'assets/img/c-' + c.id + '.webp'; i.alt = c.name + ', ' + c.style.toLowerCase(); i.loading = 'lazy'; return i; }
  function whoLine(p) { return BM.plural(p.state.n, 'person', 'people') + ', ' + p.perHead.short; }
  function go(path) { location.href = S.link(path); }

  /* =============== the board builder =============== */
  var sheet = $('#sheet');
  if (sheet) (function () {
    var ctl = $('#controls'), linesEl = $('[data-lines]'), alertsEl = $('[data-alerts]'), stepsEl = $('[data-steps]'), logEl = $('[data-log]');
    var fN = $('#f-n'), fTime = $('#f-time'), errN = $('[data-err="n"]'), openWhy = {}, CAR = 'bm.carried', lastIds = null;
    var form = $('#ticket-form'), ticket = $('#ticket'), moveBtn = $('[data-move]');
    function ref(s) { var t = JSON.stringify(s), h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return 'No. ' + String(h).padStart(4, '0'); }

    function paint(s, why) {
      var p = BM.plan(s), a = s.apologies;
      // controls mirror the state
      if (doc.activeElement !== fN) fN.value = s.n;
      fTime.value = s.time;
      $$('input[name="when"]', ctl).forEach(function (r) { r.checked = r.value === s.when; });
      $$('input[name="k"]', ctl).forEach(function (r) { r.checked = r.value === String(s.k); });
      $$('input[name="style"]', ctl).forEach(function (r) { r.checked = r.value === s.style; });
      $('[data-v="pregnant"]', ctl).textContent = a.pregnant; $('[data-v="veg"]', ctl).textContent = a.veg;
      $$('[data-chk]', ctl).forEach(function (c) { c.checked = !!a[c.dataset.chk]; });
      $$('[data-step]', ctl).forEach(function (b) { var k = b.dataset.step, v = k === 'n' ? s.n : a[k], by = +b.dataset.by; b.disabled = by < 0 ? v <= (k === 'n' ? 1 : 0) : v >= (k === 'n' ? R.maxHeads : s.n); });
      // header
      $('[data-sum]').textContent = p.lines.length + ' cheeses · ' + p.grams + ' g · ' + BM.money(p.price);
      $('[data-eat]').textContent = 'The table eats about ' + p.eat + ' g. ' + whoLine(p) + '.';
      // alerts
      alertsEl.textContent = '';
      p.alerts.forEach(function (al) {
        var box = el('div', 'al ' + al.level); box.dataset.alert = al.id;
        box.appendChild(el('b', '', al.title)); var t = el('p', '', al.why + ' '); var l = el('a', '', 'The rule'); l.href = '#' + al.rule; t.appendChild(l); box.appendChild(t);
        if (al.fix) { var b = el('button', '', al.fix.label); b.type = 'button'; b.addEventListener('click', function () { S.set(al.fix.patch, 'Fix: ' + al.fix.label); }); box.appendChild(b); }
        alertsEl.appendChild(box);
      });
      // lines
      var ids = p.lines.map(function (l) { return l.id; }), onBoard = {}; ids.forEach(function (i) { onBoard[i] = 1; });
      linesEl.textContent = '';
      p.lines.forEach(function (l) {
        var c = l.cheese, li = el('li', 'ln'); li.dataset.id = c.id;
        if (lastIds && lastIds.indexOf(c.id) < 0 && !S.reduced) li.classList.add('new');
        li.appendChild(el('span', 'ln-n', String(l.item)));
        var pc = el('span', 'ln-pic'); pc.appendChild(pic(c)); li.appendChild(pc);
        var m = el('div', 'ln-main'); m.appendChild(el('b', '', c.name)); m.appendChild(el('span', '', c.style + ' · ' + c.milk + '’s milk · strength ' + c.strength));
        if (l.skip) m.appendChild(el('span', 'flag', 'Skip if pregnant'));
        li.appendChild(m);
        var n = el('div', 'ln-nums'); n.appendChild(el('b', '', l.grams + ' g')); n.appendChild(el('span', '', BM.money(l.price))); n.appendChild(el('span', '', 'out at ' + l.out)); li.appendChild(n);
        var act = el('div', 'ln-act'), wb = el('button', '', 'Why this one?'); wb.type = 'button'; wb.dataset.why = c.id; wb.setAttribute('aria-expanded', String(!!openWhy[c.id])); wb.setAttribute('aria-controls', 'why-' + c.id);
        var sel = el('select'); sel.dataset.swap = l.autoId; sel.setAttribute('aria-label', 'Swap ' + c.name + ' for another cheese');
        sel.appendChild(new Option('Swap for…', ''));
        if (l.swapped) sel.appendChild(new Option('Back to ' + BM.byId[l.autoId].name, '__back'));
        D.CHEESES.forEach(function (x) { if (!onBoard[x.id] && x.id !== l.autoId) sel.appendChild(new Option(x.name + ' · ' + K[x.kind].label.toLowerCase() + ' · ' + BM.money(x.p) + '/100 g', x.id)); });
        sel.addEventListener('change', function () {
          var sw = Object.assign({}, S.get().swaps);
          if (sel.value === '__back') { delete sw[l.autoId]; S.set({ swaps: sw }, 'Swap undone: ' + BM.byId[l.autoId].name + ' is back'); }
          else if (sel.value) { sw[l.autoId] = sel.value; S.set({ swaps: sw }, 'Swap: ' + c.name + ' → ' + BM.byId[sel.value].name); }
        });
        act.appendChild(wb); act.appendChild(sel); li.appendChild(act);
        var why = el('ul', 'ln-why'); why.id = 'why-' + c.id; why.hidden = !openWhy[c.id];
        l.why.forEach(function (w) { var x = el('li', '', w.text + ' '); if (w.rule) { var a2 = el('a', '', 'Rule'); a2.href = '#' + w.rule; x.appendChild(a2); } why.appendChild(x); });
        li.appendChild(why);
        wb.addEventListener('click', function () { openWhy[c.id] = !openWhy[c.id]; why.hidden = !openWhy[c.id]; wb.setAttribute('aria-expanded', String(!!openWhy[c.id])); });
        linesEl.appendChild(li);
      });
      lastIds = ids;
      // any other business
      D.AOB.forEach(function (x) { var q = Math.ceil(s.n / x.per), cb = $('[data-aob-id="' + x.id + '"]'); cb.checked = !!s.aob[x.id]; $('[data-aob-line="' + x.id + '"]').textContent = x.why + ' For ' + s.n + ': ' + q + ' ' + (q === 1 ? x.unit : x.units) + ', ' + BM.money(q * x.p) + '.'; });
      $('[data-total]').textContent = BM.money(p.total);
      $('[data-total-note]').textContent = p.grams + ' g of cheese' + (p.aob.length ? ' + ' + p.aob.map(function (x) { return x.label; }).join(', ') : '');
      // the working
      stepsEl.textContent = '';
      p.steps.forEach(function (st) { var li = el('li'); li.appendChild(el('b', '', st.label)); var t = el('span', '', st.text + ' '); var l2 = el('a', '', 'Rule'); l2.href = '#' + st.rule; t.appendChild(l2); li.appendChild(t); stepsEl.appendChild(li); });
      // amendments
      var log = S.read(S.LOG, []); logEl.textContent = ''; $('[data-log-empty]').hidden = log.length > 0;
      log.slice().reverse().forEach(function (e) { var li = el('li'); li.appendChild(el('span', '', String(e.id).padStart(2, '0'))); li.appendChild(el('span', '', e.why)); var b = el('button', '', 'Undo'); b.type = 'button'; b.setAttribute('aria-label', 'Undo: ' + e.why); b.addEventListener('click', function () { S.undo(e.id); S.toast('Undone: ' + e.why); }); li.appendChild(b); logEl.appendChild(li); });
      // draft or carried
      var car = S.read(CAR, null), chip = $('[data-status-chip]'), same = car && JSON.stringify(car.state) === JSON.stringify(s);
      if (car && !same) { S.write(CAR, null); car = null; S.toast('Amended. The motion needs carrying again.'); }
      sheet.dataset.status = car ? 'carried' : 'draft';
      chip.firstChild.textContent = car ? 'Motion carried' : 'Draft agenda';
      chip.lastChild.textContent = car ? car.who.ref + ' · for ' + car.who.name + ', collecting at ' + car.who.collect + '. Change anything and it goes back to draft.' : 'Nothing is ordered until the motion is carried.';
      moveBtn.hidden = !!car || !form.hidden; ticket.hidden = !car;
      if (car) { $('[data-ticket]').textContent = BM.ticket(p, car.who); $('[data-ticket-line]').textContent = 'That’s the order placed, or it would be if we were real. This is the slip the counter cuts from.'; }
    }
    S.on(paint); paint(S.get(), 'init');

    // controls
    function setN(v, why) { if (!(v >= 1 && v <= R.maxHeads) || v !== Math.round(v)) { errN.textContent = 'A whole number from 1 to ' + R.maxHeads + '. Not changed.'; errN.classList.add('bad'); fN.setAttribute('aria-invalid', 'true'); return; } errN.textContent = '1 to ' + R.maxHeads; errN.classList.remove('bad'); fN.removeAttribute('aria-invalid'); S.set({ n: v }, why || 'Attending: ' + S.get().n + ' → ' + v); }
    fN.addEventListener('change', function () { setN(+fN.value); if (fN.getAttribute('aria-invalid')) return; fN.value = S.get().n; });
    fN.addEventListener('input', function () { var v = +fN.value; if (fN.value !== '' && v >= 1 && v <= R.maxHeads && v === Math.round(v)) setN(v); });
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'); if (!b) return; var k = b.dataset.step, s = S.get(), by = +b.dataset.by;
      if (k === 'n') { setN(s.n + by); fN.value = S.get().n; } else { var o = {}; o[k] = s.apologies[k] + by; S.set({ apologies: o }, (k === 'veg' ? 'Vegetarian' : 'Pregnant') + ': ' + s.apologies[k] + ' → ' + Math.max(0, s.apologies[k] + by)); }
    });
    ctl.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'when') S.set({ when: t.value }, 'When: ' + R.perHead[t.value].label);
      else if (t.name === 'k') S.set({ k: t.value === 'auto' ? 'auto' : +t.value }, 'Cheeses: ' + (t.value === 'auto' ? 'we decide' : t.value));
      else if (t.name === 'style') S.set({ style: t.value, swaps: {} }, 'Board: ' + t.nextElementSibling.textContent);
      else if (t.dataset.chk) { var o = {}; o[t.dataset.chk] = t.checked; S.set({ apologies: o }, (t.dataset.chk === 'noblue' ? 'No blue' : 'No goat') + ': ' + (t.checked ? 'on' : 'off')); }
      else if (t === fTime && /^\d\d:\d\d$/.test(t.value)) S.set({ time: t.value }, 'Called to order at ' + t.value);
    });
    ctl.addEventListener('submit', function (e) { e.preventDefault(); });
    $('[data-reset]').addEventListener('click', function () { S.write(S.LOG, []); S.write(CAR, null); S.replace(BM.state0(), null); S.toast('Back to six, after dinner.'); });
    $('[data-aob]').addEventListener('change', function (e) { var id = e.target.dataset.aobId; if (!id) return; var o = {}; o[id] = e.target.checked; S.set({ aob: o }, (e.target.checked ? 'Added: ' : 'Removed: ') + D.AOB.filter(function (x) { return x.id === id; })[0].name.toLowerCase()); });

    // guest list
    var gOpen = $('[data-guests-open]'), gBox = $('#guests'), gText = $('#guests-t'), gOut = $('[data-guests-out]'), gRows = $('[data-guests-rows]'), gSum = $('[data-guests-sum]'), rows = [];
    gOpen.addEventListener('click', function () { gBox.hidden = !gBox.hidden; gOpen.setAttribute('aria-expanded', String(!gBox.hidden)); if (!gBox.hidden) gText.focus(); });
    $('[data-guests-example]').addEventListener('click', function () { gText.value = 'Anna and Tom\nPriya, vegetarian\nSam +1\nJo (pregnant)\nMarcus maybe\nLena can’t come\nDev, no blue'; readList(); });
    function sumList() {
      var p = BM.guestsToPatch(rows), a = p.apologies, bits = [p.n + ' attending'];
      if (a.pregnant) bits.push(a.pregnant + ' pregnant'); if (a.veg) bits.push(a.veg + ' vegetarian'); if (a.noblue) bits.push('no blue'); if (a.nogoat) bits.push('no goat');
      var out = rows.filter(function (r) { return !r.counted; }).length;
      gSum.textContent = bits.join(' · ') + (out ? '. ' + out + ' line' + (out === 1 ? '' : 's') + ' left out.' : '.');
      $('[data-guests-use]').disabled = p.n < 1;
      return p;
    }
    function readList() {
      rows = BM.parseGuests(gText.value); gRows.textContent = '';
      if (!rows.length) { gOut.hidden = true; S.toast('Paste at least one line first.'); gText.focus(); return; }
      rows.forEach(function (r, i) {
        var tr = el('tr', (r.ok ? '' : 'flag') + (r.counted ? '' : ' off')), td;
        td = el('td'); var cb = el('input'); cb.type = 'checkbox'; cb.checked = r.counted; cb.setAttribute('aria-label', 'Count ' + (r.name || 'this line')); td.appendChild(cb); tr.appendChild(td);
        tr.appendChild(el('td', '', r.raw));
        td = el('td'); var nb = el('input'); nb.type = 'number'; nb.min = 0; nb.max = 12; nb.value = r.heads; nb.setAttribute('aria-label', 'Heads for ' + (r.name || 'this line')); td.appendChild(nb); tr.appendChild(td);
        tr.appendChild(el('td', '', r.why));
        cb.addEventListener('change', function () { r.counted = cb.checked; if (r.counted && r.heads < 1) { r.heads = 1; nb.value = 1; } tr.classList.toggle('off', !r.counted); sumList(); });
        nb.addEventListener('input', function () { var v = Math.max(0, Math.min(12, Math.round(+nb.value) || 0)); r.heads = v; sumList(); });
        gRows.appendChild(tr);
      });
      gOut.hidden = false; sumList();
    }
    $('[data-guests-read]').addEventListener('click', readList);
    $('[data-guests-use]').addEventListener('click', function () { var p = sumList(); if (p.n < 1) return; S.set({ n: p.n, apologies: p.apologies, swaps: {} }, 'Guest list: ' + p.n + ' attending'); S.toast('Board rebuilt for ' + p.n + '.'); sheet.scrollIntoView({ behavior: S.reduced ? 'auto' : 'smooth', block: 'start' }); });

    // motion carried: a ticket for the counter. Nothing is sent.
    var tN = $('#t-name'), tP = $('#t-phone'), tC = $('#t-collect');
    function bad(input, msg) { var e = $('#' + input.id + '-e'); e.textContent = msg || ''; if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); return !msg; }
    function check() {
      var p = BM.plan(S.get()), first = Math.min.apply(null, p.lines.map(function (l) { return BM.toMins(p.state.time) - l.minutes; })), ok = true, firstBad = null;
      var name = tN.value.trim(), ph = tP.value.replace(/[\s()-]/g, '');
      if (!bad(tN, name.length < 2 ? 'A name, so we know whose board it is.' : '')) { ok = false; firstBad = firstBad || tN; }
      if (!bad(tP, !ph ? 'A number, in case we run out of something.' : !/^(?:\+44|0)\d{9,10}$/.test(ph) ? 'That doesn’t look like a UK number. 11 digits, starting 0.' : '')) { ok = false; firstBad = firstBad || tP; }
      var c = tC.value, cm = c ? BM.toMins(c) : null;
      if (!bad(tC, !c ? 'A time to collect.' : cm > first ? 'Too late. Your first cheese comes out of the fridge at ' + BM.clock(first) + '. Collect before then.' : '')) { ok = false; firstBad = firstBad || tC; }
      if (firstBad) firstBad.focus();
      return ok ? { name: name, phone: tP.value.trim(), collect: c } : null;
    }
    moveBtn.addEventListener('click', function () { form.hidden = false; moveBtn.hidden = true; var p = BM.plan(S.get()), first = Math.min.apply(null, p.lines.map(function (l) { return BM.toMins(p.state.time) - l.minutes; })); if (!tC.value) tC.value = BM.clock(first - 30); tN.focus(); });
    $('[data-move-cancel]').addEventListener('click', function () { form.hidden = true; moveBtn.hidden = false; moveBtn.focus(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); var who = check(); if (!who) return; var s = S.get(); who.ref = ref(s); S.write(CAR, { state: s, who: who }); form.hidden = true; paint(s, null); S.toast('Motion carried.'); ticket.scrollIntoView({ behavior: S.reduced ? 'auto' : 'smooth', block: 'center' }); $('#ticket-h').setAttribute('tabindex', '-1'); $('#ticket-h').focus({ preventScroll: true }); });
    $('[data-reopen]').addEventListener('click', function () { S.write(CAR, null); paint(S.get(), null); S.toast('Meeting reopened. Back to a draft.'); moveBtn.focus(); });
    $('[data-print]').addEventListener('click', function () { window.print(); });
    $('[data-copy]').addEventListener('click', function () { var t = $('[data-ticket]').textContent; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { S.toast('Ticket copied.'); }, function () { S.toast('Couldn’t copy. Select the ticket and copy it by hand.'); }); else S.toast('Couldn’t copy. Select the ticket and copy it by hand.'); });
    sheet.addEventListener('bm:said', function () {});
  })();

  /* =============== the counter =============== */
  var grid = $('[data-grid]');
  if (grid) (function () {
    var cards = $$('.ch', grid), boxes = $$('[data-f]'), count = $('[data-count]'), none = $('[data-none]'), dlg = $('#cheese'), cur = null, opener = null;
    function apply() {
      var on = {}; boxes.forEach(function (b) { if (b.checked) (on[b.dataset.f] = on[b.dataset.f] || []).push(b.value); });
      var n = 0;
      cards.forEach(function (c) {
        var ok = ['milk', 'texture', 'strength'].every(function (k) { return !on[k] || on[k].indexOf(c.dataset[k]) >= 0; }) && (on.flag || []).every(function (f) { return c.dataset[f] === '1'; });
        c.hidden = !ok; if (ok) n++;
      });
      count.textContent = n + ' of ' + cards.length + ' cheeses';
      var any = Object.keys(on).length > 0; $$('[data-clear]').forEach(function (b) { if (b.classList.contains('linkish')) b.hidden = !any; });
      none.hidden = n > 0;
    }
    boxes.forEach(function (b) { b.addEventListener('change', apply); });
    $$('[data-clear]').forEach(function (b) { b.addEventListener('click', function () { boxes.forEach(function (x) { x.checked = false; }); apply(); boxes[0].focus(); }); });
    $('#filters').addEventListener('submit', function (e) { e.preventDefault(); });
    function target(c, p) { // which line would this cheese replace
      var l = p.lines.filter(function (x) { return x.cheese.kind === c.kind; })[0];
      if (!l) l = p.lines.filter(function (x) { return (D.SLOTS[x.slot] || []).indexOf(c.id) >= 0; })[0];
      if (!l) { var pool = p.lines.filter(function (x) { return (x.cheese.kind === 'blue') === (c.kind === 'blue'); }); if (!pool.length) pool = p.lines; l = pool.slice().sort(function (a, b) { return Math.abs(a.cheese.strength - c.strength) - Math.abs(b.cheese.strength - c.strength); })[0]; }
      return l;
    }
    function boardLine(c) { var p = BM.plan(S.get()), on = p.lines.filter(function (l) { return l.id === c.id; })[0]; var add = $('[data-add]', dlg); add.disabled = !!on; return on ? 'On your board: item ' + BM.ORD[on.item - 1] + ', ' + on.grams + ' g, ' + BM.money(on.price) + '.' : 'Not on your board. It would take ' + target(c, p).cheese.name + '’s place.'; }
    function open(id, from) {
      var c = BM.byId[id]; if (!c) return; cur = c; opener = from || null;
      var d = function (k) { return $('[data-d="' + k + '"]', dlg); };
      d('pic').textContent = ''; d('pic').appendChild(pic(c));
      d('kind').textContent = K[c.kind].label + ' · ' + c.style; d('name').textContent = c.name; d('note').textContent = c.note;
      var keep = D.KEEP.filter(function (k) { return k.kind === c.kind; })[0], facts = [['Milk', c.milk[0].toUpperCase() + c.milk.slice(1) + (c.raw ? ', unpasteurised' : ', pasteurised')], ['Rennet', c.rennet === 'veg' ? 'Vegetarian' : 'Animal'], ['Made in', c.from], ['Age', c.age], ['Strength', c.strength + ' of 5'], ['Price', BM.money(c.p) + ' per 100 g'], ['Smallest cut', R.minCut[c.kind] + ' g, ' + BM.money(Math.round(R.minCut[c.kind] * c.p / 100))], ['Out of the fridge', R.minutes[c.kind] + ' minutes before'], ['Keeps', keep.days], ['In pregnancy', BM.pregOk(c) ? 'Fine, as we read the NHS list' : 'One to skip, as we read the NHS list']];
      var dl = d('facts'); dl.textContent = ''; facts.forEach(function (f) { dl.appendChild(el('dt', '', f[0])); dl.appendChild(el('dd', '', f[1])); });
      d('board').textContent = boardLine(c);
      if (!dlg.open) dlg.showModal();
    }
    grid.addEventListener('click', function (e) { var b = e.target.closest('.ch-open'); if (b) open(b.closest('.ch').dataset.id, b); });
    $('[data-close]', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (opener) opener.focus(); if (location.hash) history.replaceState(null, '', location.pathname + location.search); });
    $('[data-add]', dlg).addEventListener('click', function () {
      var s = S.get(), p = BM.plan(s), l = target(cur, p), sw = Object.assign({}, s.swaps); sw[l.autoId] = cur.id;
      S.set({ swaps: sw }, 'Swap: ' + l.cheese.name + ' → ' + cur.name);
      var p2 = BM.plan(S.get()), warn = p2.alerts.filter(function (a) { return a.id.indexOf(cur.id) >= 0 || a.id === 'strong'; })[0];
      $('[data-d="board"]', dlg).textContent = boardLine(cur) + ' ' + l.cheese.name + ' came off.' + (warn ? ' Heads up: ' + warn.title + ' ' + warn.why : '');
      S.toast(cur.name + ' is on your board.');
    });
    function fromHash() { var id = location.hash.slice(1); if (id && BM.byId[id]) open(id, $('#' + id + ' .ch-open')); }
    window.addEventListener('hashchange', fromHash); fromHash();
    window.BMS.openCheese = open;
  })();

  /* =============== three boards for your meeting =============== */
  var tri = $('[data-tri]');
  if (tri) (function () {
    function mini(p, box) { box.textContent = ''; var ol = el('ol', 'mini'); p.lines.forEach(function (l) { var li = el('li'); li.appendChild(pic(l.cheese)); var sp = el('span'); sp.appendChild(el('b', '', l.cheese.name)); sp.appendChild(doc.createTextNode(l.grams + ' g')); li.appendChild(sp); ol.appendChild(li); }); box.appendChild(ol); }
    function paint() {
      var s = S.get(), three = BM.three(s);
      $('[data-yours-who]').textContent = whoLine(three[1].plan).replace(/^./, function (c) { return c.toUpperCase(); }) + (function (a) { var b = []; if (a.pregnant) b.push(a.pregnant + ' pregnant'); if (a.veg) b.push(a.veg + ' vegetarian'); if (a.noblue) b.push('no blue'); if (a.nogoat) b.push('no goat'); return b.length ? ' · ' + b.join(', ') : ''; })(s.apologies);
      three.forEach(function (b) { var card = $('[data-style="' + b.id + '"]', tri); $('[data-t="price"]', card).textContent = BM.money(b.plan.price); $('[data-t="sum"]', card).textContent = b.plan.lines.length + ' cheeses · ' + b.plan.grams + ' g'; mini(b.plan, $('[data-t="mini"]', card)); });
    }
    paint(); S.on(paint);
    tri.addEventListener('click', function (e) { var b = e.target.closest('[data-take]'); if (!b) return; S.set({ style: b.dataset.take, k: 'auto', swaps: {} }, 'Board: ' + $('h3', b.closest('.tri-c')).textContent); go('how-much/#sheet'); });
    $$('[data-start]').forEach(function (b) { b.addEventListener('click', function () { var st = JSON.parse(b.dataset.start), z = BM.state0(); z.n = st.n; z.when = st.when; if (st.apologies) Object.assign(z.apologies, st.apologies); S.replace(z, null); S.write(S.LOG, [{ id: 1, why: 'Started from: ' + $('h3', b.closest('.std-c')).textContent, undo: {} }]); go('how-much/#sheet'); }); });
  })();

  /* =============== keeping it: good till when =============== */
  var eb = $('[data-eb]');
  if (eb) (function () {
    var kind = $('#eb-kind'), date = $('#eb-date'), out = $('[data-eb-out]');
    function days(str) { var m = /(\d+)(?: to (\d+))? (day|week)/.exec(str); return +(m[2] || m[1]) * (m[3] === 'week' ? 7 : 1); }
    function fmt(d) { return DAYS[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]; }
    function run() {
      out.classList.remove('bad');
      if (!date.value) { out.textContent = 'Pick the day we cut it.'; return; }
      var d = new Date(date.value + 'T12:00:00'), today = new Date(); today.setHours(12, 0, 0, 0);
      if (isNaN(d)) { out.textContent = 'That isn’t a date.'; out.classList.add('bad'); return; }
      if (d > today) { out.textContent = 'That’s in the future. We haven’t cut it yet.'; out.classList.add('bad'); return; }
      var k = D.KEEP.filter(function (x) { return x.kind === kind.value; })[0], till = new Date(d); till.setDate(till.getDate() + days(k.days));
      var left = Math.round((till - today) / 864e5);
      if (left < 0) { out.textContent = 'Past our date (' + fmt(till) + '). Look for this before you eat it: ' + k.sign; out.classList.add('bad'); }
      else out.textContent = 'Good till ' + fmt(till) + (left === 0 ? ', which is today' : ', ' + left + ' day' + (left === 1 ? '' : 's') + ' from now') + '. ' + K[k.kind].label + ' keeps ' + k.days + '. ' + k.wrap;
    }
    kind.addEventListener('change', run); date.addEventListener('input', run); eb.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  })();

  /* =============== visit: open now, and when to collect =============== */
  var openNow = $('[data-open-now]');
  if (openNow) (function () {
    var now = new Date(), day = (now.getDay() + 6) % 7, h = D.HOURS[day], m = now.getHours() * 60 + now.getMinutes();
    openNow.textContent = !h[1] ? 'It’s ' + h[0] + '. We’re closed.' : m < mins(h[1][0]) ? 'Opens today at ' + h[1][0] + '.' : m < mins(h[1][1]) ? 'Open now, till ' + h[1][1] + '.' : 'Closed for today. ' + (function () { for (var i = 1; i < 8; i++) { var n = D.HOURS[(day + i) % 7]; if (n[1]) return 'Back ' + (i === 1 ? 'tomorrow' : 'on ' + n[0]) + ' at ' + n[1][0] + '.'; } })();
    var tr = $('tr[data-day="' + day + '"]'); if (tr) tr.classList.add('today');
    var cf = $('[data-collect]'), ct = $('#col-time'), cd = $('#col-day'), out = $('[data-collect-out]'); cd.value = day;
    function run() {
      out.classList.remove('bad');
      if (!/^\d\d:\d\d$/.test(ct.value)) { out.textContent = 'Give us a time first.'; out.classList.add('bad'); return; }
      var d = +cd.value, hrs = D.HOURS[d][1], latest = BM.toMins(ct.value) - 90;
      function prev() { for (var i = 1; i < 8; i++) { var j = (d - i + 7) % 7; if (D.HOURS[j][1]) return D.HOURS[j][0] + ' before ' + D.HOURS[j][1][1]; } }
      if (!hrs) { out.textContent = 'We’re closed on ' + DAYS[d] + 's. Collect ' + prev() + ' and keep it wrapped in the fridge.'; return; }
      var open = mins(hrs[0]), close = mins(hrs[1]), until = Math.min(close, latest);
      if (until < open + 1) { out.textContent = 'We open at ' + hrs[0] + ' on ' + DAYS[d] + 's, too late for ' + ct.value + '. Collect ' + prev() + '.'; return; }
      var hm = function (x) { return BM.clock(x).replace(/^0/, ''); };
      out.textContent = 'Collect on ' + DAYS[d] + ' between ' + hrs[0] + ' and ' + hm(until) + '. Order by ' + hm(Math.max(open, until - 120)) + ' at the latest: we cut it when you ask, and that takes two hours.';
    }
    ct.addEventListener('input', run); cd.addEventListener('change', run); cf.addEventListener('submit', function (e) { e.preventDefault(); run(); }); run();
  })();

  /* =============== questions =============== */
  var fq = $('[data-fq]');
  if (fq) (function () {
    var items = $$('li', fq), q = $('#fq-q'), count = $('[data-fq-count]'), none = $('[data-fq-none]');
    fq.addEventListener('click', function (e) { var b = e.target.closest('button[aria-controls]'); if (!b) return; var open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); doc.getElementById(b.getAttribute('aria-controls')).hidden = !open; });
    function run() { var words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), n = 0; items.forEach(function (li) { var t = li.textContent.toLowerCase(), ok = words.every(function (w) { return t.indexOf(w) >= 0; }); li.hidden = !ok; if (ok) n++; }); count.textContent = n + ' of ' + items.length + ' questions'; none.hidden = n > 0; }
    q.addEventListener('input', run); $('.fq-find').addEventListener('submit', function (e) { e.preventDefault(); run(); });
    $('[data-ask-open]').addEventListener('click', function () { var v = q.value.trim(); if (v) S.ask(v); else S.openHelper(); });
  })();
})();
