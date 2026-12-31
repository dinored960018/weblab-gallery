// Back by Monday — the pages after the front page: the kit builder, the booking, the counter questions, the tool filters, today's hours.
(function () {
  'use strict';
  var S = window.BBS, BBM = window.BBM, D = window.BBM_DATA, R = D.RULES, $ = S.$, $$ = S.$$, el = S.el, doc = document, page = doc.body.dataset.page;
  var money = BBM.money;
  function a(text, to, cls) { var x = el('a', cls || '', text); x.href = S.link(to); return x; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function row(dl, k, v, cls) { var d = el('div', cls || ''); d.appendChild(el('dt', '', k)); d.appendChild(el('dd', '', v)); dl.appendChild(d); return d; }

  /* ---- the ticket: one drawing, used by the builder (with controls) and the booking page (read only) ---- */
  function drawTicket(box, p, o) {
    clear(box);
    box.appendChild(el('h2', 'tk-h', p.summary));
    box.appendChild(el('p', 'tk-status' + (o.confirmed ? ' ok' : ''), o.status));
    if (!p.jobs.length) { box.appendChild(el('p', 'tk-empty', 'No job yet. Tick one, or type it.')); return; }
    box.appendChild(el('p', 'tk-sizes', p.jobs.map(function (j) { return j.job.name + ': ' + j.size; }).join(' · ')));
    var ul = el('ul', 'tk-lines');
    p.lines.forEach(function (l) {
      var li = el('li', l.owned ? 'own' : ''), line = el('div', 'tk-line');
      var name = el('span', 'tk-name'); name.appendChild(el('b', '', l.tool.name)); name.appendChild(el('small', '', 'for ' + l.jobs.join(' and ')));
      line.appendChild(name); line.appendChild(el('span', 'num', l.owned ? 'Yours' : money(l.tool.price)));
      if (o.why) { var b = el('button', 'tk-whyb', 'Why'); b.type = 'button'; b.dataset.why = l.id; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'why-' + l.id); line.appendChild(b); }
      li.appendChild(line);
      if (o.why) {
        var w = el('ul', 'tk-why'); w.id = 'why-' + l.id; w.hidden = true;
        var add = function (text, rule, label) { var x = el('li', '', text + ' '); if (rule) x.appendChild(a(label, 'prices/#rule-' + rule)); w.appendChild(x); };
        add('On the list because ' + l.jobs.map(function (n) { return '“' + n + '”'; }).join(' and ') + ' need' + (l.jobs.length > 1 ? '' : 's') + ' it.', null);
        if (l.jobs.length > 1) add('It is on ' + l.jobs.length + ' job lists and hired once.', 'once', 'Rule 2');
        if (l.owned) add('You said you own one, so it is not on the bill.', null);
        else { add(money(l.tool.price) + ' is its one weekend price.', 'one-price', 'Rule 1'); add(money(l.tool.dep) + ' of the deposit hold is for this tool.', 'deposit', 'Rule 3'); }
        add(l.tool.cm + ' cm long, ' + l.tool.kg + ' kg.' + (l.tool.cm > p.car.cm ? ' Longer than your ' + p.car.label.toLowerCase() + ' takes.' : ' Fits your ' + p.car.label.toLowerCase() + '.'), 'car', 'Rule 5');
        li.appendChild(w);
      }
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (p.buy.length) {
      box.appendChild(el('h3', 'tk-sub', 'To buy at the counter, sale or return'));
      var bu = el('ul', 'tk-buy');
      p.buy.forEach(function (b) { var li = el('li'); li.appendChild(el('b', '', (b.qty === null ? '? × ' : b.qty + ' × ') + b.name)); li.appendChild(el('small', '', b.job + ': ' + b.sum)); li.appendChild(el('span', '', b.cost === null ? 'needs the size' : money(b.cost))); bu.appendChild(li); });
      box.appendChild(bu);
    }
    if (o.controls) { var lab = el('label', 'tk-del'), cb = el('input'); cb.type = 'checkbox'; cb.checked = p.state.delivery; cb.dataset.delivery = '1'; lab.appendChild(cb); lab.appendChild(el('span', '', 'Deliver it Friday, collect it Monday: ' + money(R.delivery))); box.appendChild(lab); }
    var dl = el('dl', 'tk-tot');
    row(dl, 'Hire, Fri–Mon', money(p.hire), 'big');
    if (p.delivery) row(dl, 'Delivery and collection', money(p.delivery));
    row(dl, 'Deposit hold, back Monday', money(p.deposit) + (p.depositRaw > p.deposit ? ' (capped)' : ''));
    if (p.buy.length) row(dl, 'Sheets and bits, if you open them', p.buy.some(function (b) { return b.cost === null; }) ? money(p.buyCost) + ' + the ones that need a size' : money(p.buyCost));
    row(dl, 'The work', p.hours === null ? 'Needs the size of the job' : (p.hoursKnown ? 'About ' + p.hoursText + ' of a ' + R.weekendHours + '-hour weekend' : 'At least ' + p.hoursText + '. One job has no size yet'));
    row(dl, 'The car', !p.hired.length ? 'Nothing to carry' : p.state.delivery ? 'We deliver it' : (p.fits ? 'Fits a ' + p.car.label.toLowerCase() : 'Doesn’t fit a ' + p.car.label.toLowerCase()), p.fits ? '' : 'bad');
    box.appendChild(dl);
    if (o.cta) { var go = a('Book this weekend →', 'book/', 'btn or'); box.appendChild(go); }
  }

  /* =================== by the job =================== */
  if (page === 'by-the-job/') (function () {
    var ticket = $('[data-ticket]'), alertsBox = $('[data-alerts]'), tri = $('[data-tri]'), working = $('[data-working]'), logBox = $('[data-log]'), own = $('[data-own]'), openWhy = {};
    function jobsWith(id, n) { var s = S.get(), jobs = s.jobs.slice(), i = jobs.findIndex(function (j) { return j.id === id; }); if (n === undefined) { if (i >= 0) jobs.splice(i, 1); } else if (i >= 0) jobs[i] = { id: id, n: n }; else jobs.push({ id: id, n: n }); return jobs; }
    function paint() {
      var s = S.get(), p = BBM.plan(s);
      // the form mirrors the state
      D.JOBS.forEach(function (job) {
        var j = s.jobs.filter(function (x) { return x.id === job.id; })[0], r = $('[data-job-row="' + job.id + '"]');
        $('[data-job-on]', r).checked = !!j; r.classList.toggle('on', !!j); $('.bj-size', r).hidden = !j;
        var n = $('[data-n]', r); if (doc.activeElement !== n) n.value = j && j.n !== null ? j.n : '';
        n.classList.toggle('need', !!j && j.n === null);
        var w = $('[data-way]', r); if (w && j) w.value = p.jobs.filter(function (x) { return x.id === job.id; })[0].way.id;
      });
      $$('input[name="car"]').forEach(function (c) { c.checked = c.value === s.car; });
      clear(own);
      if (!p.lines.length) own.appendChild(el('span', 'small', 'Pick a job first.'));
      p.lines.forEach(function (l) { var lab = el('label'), cb = el('input'); cb.type = 'checkbox'; cb.checked = l.owned; cb.dataset.own = l.id; lab.appendChild(cb); lab.appendChild(el('span', '', 'I have a ' + l.tool.name.toLowerCase())); own.appendChild(lab); });

      drawTicket(ticket, p, { status: 'Provisional quote · not booked', why: true, controls: true, cta: p.hired.length > 0 });
      Object.keys(openWhy).forEach(function (id) { var b = $('[data-why="' + id + '"]', ticket); if (b && openWhy[id]) { b.setAttribute('aria-expanded', 'true'); $('#why-' + id).hidden = false; } });

      // a second look: what we would say across the counter, each with its reason and, where there is one, the fix
      clear(alertsBox);
      if (!p.alerts.length) alertsBox.appendChild(el('p', 'al-none', p.jobs.length ? 'Nothing to flag. It fits the car, one person can carry it, and it fits the weekend.' : 'Pick a job and we check the car, the lifting and the hours.'));
      p.alerts.forEach(function (al) {
        var d = el('div', 'al'); d.dataset.alert = al.id; d.appendChild(el('h3', '', al.head)); d.appendChild(el('p', '', al.why));
        if (al.fix) { var b = el('button', 'btn', al.fix.label); b.type = 'button'; b.addEventListener('click', function () { S.set(al.fix.patch, 'Fix: ' + al.fix.label); }); d.appendChild(b); }
        alertsBox.appendChild(d);
      });

      // three ways
      clear(tri);
      if (!p.jobs.length) tri.appendChild(el('p', 'small', 'Pick a job to compare kits.'));
      else {
        var opts = BBM.options(s), same = opts.every(function (o) { return o.plan.kit === opts[0].plan.kit; });
        opts.forEach(function (o) {
          var c = el('article', 'tri-c'), chosen = p.jobs.every(function (j, i) { return o.plan.jobs[i].way.id === j.way.id; });
          c.dataset.mode = o.mode; if (chosen) c.classList.add('cur');
          c.appendChild(el('h3', '', o.label)); c.appendChild(el('p', 'tri-say', o.say));
          var big = el('p', 'tri-big'); big.appendChild(el('b', 'num', money(o.plan.hire))); big.appendChild(el('span', '', o.plan.hoursKnown && o.plan.hours !== null ? 'about ' + o.plan.hoursText : 'hours need a size')); c.appendChild(big);
          c.appendChild(el('p', 'tri-kit', o.plan.kit));
          var ul = el('ul', 'tri-why'); o.ways.forEach(function (w) { var li = el('li'); li.appendChild(el('b', '', w.job + ': ' + w.way + '. ')); li.appendChild(doc.createTextNode(w.why)); ul.appendChild(li); }); c.appendChild(ul);
          var b = el('button', 'btn' + (chosen ? ' line' : ''), chosen ? 'This is your kit' : 'Use this kit'); b.type = 'button'; b.disabled = chosen; b.addEventListener('click', function () { S.set({ mode: o.mode, ways: {} }, 'Kit: ' + o.label.toLowerCase()); }); c.appendChild(b);
          tri.appendChild(c);
        });
        if (same) tri.appendChild(el('p', 'tri-same', 'These jobs have one sensible kit, so all three are the same. That is the table talking, not a mistake.'));
      }

      // the working
      clear(working);
      if (!p.steps.length) working.appendChild(el('li', '', 'Nothing to work out yet.'));
      p.steps.forEach(function (st) { var li = el('li'); li.appendChild(el('b', '', st.t)); li.appendChild(el('span', '', st.d)); if (st.rule) { var n = D.RULE_TEXT.findIndex(function (r) { return r[0] === st.rule; }); li.appendChild(a('Rule ' + (n + 1) + ': ' + D.RULE_TEXT[n][1], 'prices/#rule-' + st.rule, 'small')); } working.appendChild(li); });

      // the log
      clear(logBox);
      var log = S.read(S.LOG, []);
      if (!log.length) logBox.appendChild(el('li', 'log-none', 'No changes yet.'));
      log.slice().reverse().forEach(function (e) { var li = el('li'); li.appendChild(el('span', '', e.why)); var b = el('button', '', 'Undo'); b.type = 'button'; b.setAttribute('aria-label', 'Undo: ' + e.why); b.addEventListener('click', function () { S.undo(e.id); S.toast('Undone: ' + e.why); }); li.appendChild(b); logBox.appendChild(li); });
    }
    doc.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.jobOn) { var job = BBM.JOB[t.dataset.jobOn]; if (t.checked) S.set({ jobs: jobsWith(job.id, job.def) }, 'Added: ' + job.name + ', ' + BBM.sizeText(job, job.def) + ' (the usual size)'); else S.set({ jobs: jobsWith(job.id) }, 'Removed: ' + job.name); }
      else if (t.dataset.n) { var j2 = BBM.JOB[t.dataset.n], v = t.value.trim() === '' ? null : Math.round(+t.value); if (v !== null && isNaN(v)) v = null; var nn = v === null ? null : Math.max(j2.min, Math.min(j2.max, v)); S.set({ jobs: jobsWith(j2.id, nn) }, j2.name + ': ' + BBM.sizeText(j2, nn)); if (v !== null && nn !== v) S.toast('One weekend covers ' + j2.min + ' to ' + j2.max + ' ' + j2.unit[1] + '. Set to ' + nn + '.'); }
      else if (t.dataset.way) { var ways = Object.assign({}, S.get().ways); ways[t.dataset.way] = t.value; S.set({ ways: ways }, BBM.JOB[t.dataset.way].name + ': ' + t.options[t.selectedIndex].text.toLowerCase()); }
      else if (t.name === 'car') S.set({ car: t.value, delivery: false }, 'Car: ' + R.cars[t.value].label.toLowerCase());
      else if (t.dataset.own) { var o = S.get().own.filter(function (x) { return x !== t.dataset.own; }); if (t.checked) o.push(t.dataset.own); S.set({ own: o }, (t.checked ? 'Own: ' : 'Don’t own: ') + BBM.TOOL[t.dataset.own].name.toLowerCase()); }
      else if (t.dataset.delivery) S.set({ delivery: t.checked }, t.checked ? 'Delivery added' : 'Delivery removed');
    });
    doc.addEventListener('click', function (e) {
      var st = e.target.closest('[data-step]');
      if (st) { var job = BBM.JOB[st.dataset.step], cur = S.get().jobs.filter(function (j) { return j.id === job.id; })[0], base = cur && cur.n !== null ? cur.n : (+st.dataset.by > 0 ? job.min - 1 : job.min + 1), n = Math.max(job.min, Math.min(job.max, base + +st.dataset.by)); S.set({ jobs: jobsWith(job.id, n) }, job.name + ': ' + BBM.sizeText(job, n)); return; }
      var w = e.target.closest('[data-why]');
      if (w) { var box = $('#why-' + w.dataset.why), open = box.hidden; box.hidden = !open; w.setAttribute('aria-expanded', String(open)); openWhy[w.dataset.why] = open; return; }
      if (e.target.closest('[data-list-example]')) { $('#bj-list').value = '- sand the lounge floor, 4 x 5 m\n- two shelves in the alcove\n- sort the gutters, about 12 m\n- bleed the radiators\n- shelves in the hall too'; $('#bj-list').focus(); }
    });
    S.on(paint); paint();
  })();

  /* =================== book =================== */
  if (page === 'book/') (function () {
    var BK = 'bbm.book', form = $('#book-form'), fr = $('[data-fridays]'), quote = $('[data-quote]'), pick = $('[data-pick]');
    var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function nice(d) { return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
    function plus(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
    // A Friday is on offer until 3:00pm the Thursday before it.
    var now = new Date(), first = BBM.fridayOnOrAfter(now), cutoff = plus(first, -1); cutoff.setHours(15, 0, 0, 0); if (now >= cutoff) first = plus(first, 7);
    for (var i = 0; i < 4; i++) { var f = plus(first, i * 7), lab = el('label'), rb = el('input'); rb.type = 'radio'; rb.name = 'friday'; rb.value = BBM.iso(f); lab.appendChild(rb); var sp = el('span'); sp.appendChild(el('b', '', nice(f))); sp.appendChild(el('small', '', 'back ' + nice(plus(f, 3)))); lab.appendChild(sp); fr.appendChild(lab); }
    function sig() { return JSON.stringify(S.get()); }
    function saved() { return S.read(BK, null); }
    function paint() {
      var p = BBM.plan(S.get()), b = saved(), ok = !!b && b.sig === sig() && p.hired.length > 0;
      if (b) { $$('input[name="friday"]').forEach(function (r) { if (r.value === b.friday) r.checked = true; }); if (!$('#bk-name').value) $('#bk-name').value = b.name || ''; }
      var stale = !!b && !ok;
      drawTicket(quote, p, { status: ok ? 'Confirmed on this screen · ' + b.ref : (stale ? 'Provisional again · the kit changed after you confirmed' : 'Provisional quote · not booked'), confirmed: ok });
      if (ok) { var d = b.friday.split('-'), fd = new Date(+d[0], +d[1] - 1, +d[2]); var dl = $('.tk-tot', quote); row(dl, 'Pick up', nice(fd) + ', from 3:00pm'); row(dl, 'Back by', nice(plus(fd, 3)) + ', 9:00am'); row(dl, 'Name', b.name); }
      clear(pick);
      if (!ok) { pick.appendChild(el('p', 'small', stale ? 'The ticket was for a different kit, so it has been withdrawn. Confirm again and it is rewritten.' : 'Confirm the quote and the ticket is written here.')); return; }
      var d2 = b.friday.split('-'), fri = new Date(+d2[0], +d2[1] - 1, +d2[2]);
      var head = el('div', 'pick-h'); head.appendChild(el('b', 'num', b.ref)); head.appendChild(el('span', '', b.name + (b.tel ? ' · ' + b.tel : ''))); head.appendChild(el('span', '', 'Out ' + nice(fri) + ' 3:00pm · back ' + nice(plus(fri, 3)) + ' 9:00am')); pick.appendChild(head);
      var cols = el('div', 'pick-cols');
      var c1 = el('div'); c1.appendChild(el('h3', '', 'Off the wall')); var u1 = el('ul', 'pick-list');
      p.hired.forEach(function (l) { var li = el('li'); li.appendChild(el('b', '', l.tool.name)); li.appendChild(el('span', '', 'Check in the case: ' + l.tool.with.toLowerCase())); u1.appendChild(li); }); c1.appendChild(u1);
      var c2 = el('div'); c2.appendChild(el('h3', '', 'In the bag')); var u2 = el('ul', 'pick-list');
      if (!p.buy.length) u2.appendChild(el('li', '', 'Nothing to add.'));
      p.buy.forEach(function (x) { var li = el('li'); li.appendChild(el('b', '', x.qty === null ? x.name : x.qty + ' × ' + x.name)); li.appendChild(el('span', '', x.qty === null ? 'No size given for “' + x.job + '”. Ask, then count them out.' : 'Sale or return. ' + x.job + '.')); u2.appendChild(li); }); c2.appendChild(u2);
      var c3 = el('div'); c3.appendChild(el('h3', '', 'Say before they leave')); var u3 = el('ul', 'pick-list');
      p.alerts.forEach(function (al) { var li = el('li'); li.appendChild(el('b', '', al.head)); li.appendChild(el('span', '', al.why)); u3.appendChild(li); });
      p.jobs.forEach(function (j) { var li = el('li'); li.appendChild(el('b', '', j.job.name)); li.appendChild(el('span', '', j.job.forget.join(' '))); u3.appendChild(li); }); c3.appendChild(u3);
      cols.appendChild(c1); cols.appendChild(c2); cols.appendChild(c3); pick.appendChild(cols);
      var foot = el('dl', 'pick-f'); row(foot, 'Take today', money(p.due)); row(foot, 'Hold on the card', money(p.deposit)); row(foot, p.state.delivery ? 'Deliver' : 'Loads into', p.state.delivery ? 'Van run, Friday afternoon' : p.car.label + (p.heaviest && p.heaviest.tool.kg > R.liftKg ? ' · two to lift' : '')); pick.appendChild(foot);
      var pr = el('button', 'btn', 'Print the ticket'); pr.type = 'button'; pr.addEventListener('click', function () { window.print(); }); pick.appendChild(pr);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var p = BBM.plan(S.get()), fri = $('input[name="friday"]:checked'), name = $('#bk-name').value.trim(), ef = $('#e-friday'), en = $('#e-name'), bad = null;
      ef.textContent = ''; en.textContent = '';
      if (!p.hired.length) { ef.textContent = 'There is nothing on the list to book. Pick a job first.'; bad = fr; }
      if (!fri) { ef.textContent = ef.textContent || 'Choose a Friday. We won’t pick one for you.'; bad = bad || $('input[name="friday"]'); }
      if (!name) { en.textContent = 'Whose card is the deposit on? Type the name.'; bad = bad || $('#bk-name'); }
      $('#bk-name').setAttribute('aria-invalid', String(!name));
      if (bad) { if (bad.focus) bad.focus(); return; }
      var d = fri.value.split('-');
      S.write(BK, { friday: fri.value, name: name, tel: $('#bk-tel').value.trim(), sig: sig(), ref: 'BM-' + d[1] + d[2] + '-' + String(p.hire / 100).replace('.', '') + p.hired.length });
      paint(); S.toast('Confirmed on this screen. Nothing was sent.');
    });
    S.on(paint); paint();
  })();

  /* =================== questions =================== */
  if (page === 'faq/') (function () {
    var form = $('[data-ask-form]'), log = $('[data-ask-log]'), input = $('#ask-q');
    form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value.trim(); if (!q) { input.focus(); return; } S.say(q, log); input.value = ''; });
    $$('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { S.say(b.dataset.ask, log); }); });
  })();

  /* =================== the tools =================== */
  if (page === 'tools/') (function () {
    var rows = $$('.tl-row'), count = $('[data-count]'), none = $('.tl-none'), btns = $$('[data-filter]');
    var TEST = { all: function () { return true; }, hatch: function (r) { return +r.dataset.cm <= R.cars.hatch.cm; }, solo: function (r) { return +r.dataset.kg <= R.liftKg; }, cordless: function (r) { return r.dataset.power === 'free'; } };
    btns.forEach(function (b) { b.addEventListener('click', function () { btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); var n = 0; rows.forEach(function (r) { var ok = TEST[b.dataset.filter](r); r.hidden = !ok; if (ok) n++; }); count.textContent = n; none.hidden = n > 0; }); });
  })();

  /* =================== find us: today, by the visitor's own clock =================== */
  if (page === 'find-us/') (function () {
    var now = new Date(), d = now.getDay(), tr = $('tr[data-day="' + d + '"]'), out = $('[data-now]'); if (!tr) return;
    tr.classList.add('today');
    var h = D.HOURS[(d + 6) % 7], hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2), open = h[1] && hm >= h[1] && hm < h[2];
    out.textContent = 'By your device’s clock it’s ' + h[0] + ', ' + BBM.clock(hm) + '. ' + (open ? 'We’re open till ' + BBM.clock(h[2]) + '.' : h[1] && hm < h[1] ? 'We open at ' + BBM.clock(h[1]) + '.' : 'We’re shut now.'); out.hidden = false;
  })();
})();
