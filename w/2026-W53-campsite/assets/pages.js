// Pitch Black — the booking sheet, the field page, the sky, the kit list, arriving, the slip. Only what the page has.
(function () {
  'use strict';
  var PB = window.PB, UI = window.PBUI, D = PB.D, $ = UI.$, $$ = UI.$$, esc = UI.esc, link = UI.link, page = document.body.dataset.page;

  /* ---------- a map with its facts beside it ---------- */
  var map = $('#field-map') || $('#book-map'), facts = $('[data-facts]');
  if (map) {
    var m = /^#p-(\d+)$/.exec(location.hash), sel = m ? +m[1] : UI.get().pitch || 14;
    var draw = function () { map.dataset.sel = sel; $$('.pt', map).forEach(function (g) { g.setAttribute('aria-pressed', String(+g.dataset.n === sel)); }); facts.innerHTML = UI.factsHtml(sel, {}); };
    UI.on(function (s, why) { if (why !== 'load' && s.pitch && page === 'pitches/') sel = s.pitch; draw(); });
    map.addEventListener('pitch', function (e) { sel = e.detail; draw(); });
    var F = { all: function () { return true; }, dark: function (p, s) { return PB.lit(p, s).m >= 150; }, shelter: function (p) { return PB.GEO[p.n].shelter.word === 'Sheltered'; }, flat: function (p) { return PB.GEO[p.n].slope.pct < 1.5; }, loos: function (p) { return PB.GEO[p.n].loos <= 120; } }, cur = 'all';
    var filt = function () { var k = 0, s = UI.get(); $$('.pt', map).forEach(function (g) { var ok = F[cur](PB.P[g.dataset.n], s); if (ok) k++; g.classList.toggle('dim', !ok); }); $$('[data-row]').forEach(function (r) { r.hidden = !F[cur](PB.P[r.dataset.row], s); }); var h = $('[data-hint]'); if (h) h.textContent = cur === 'all' ? 'Lit tents are booked for ' + PB.label(s.i) + '.' : k + (k === 1 ? ' pitch' : ' pitches') + '. The table below shows the same ' + (k === 1 ? 'one' : k) + '.'; };
    $$('[data-f]').forEach(function (b) { b.addEventListener('click', function () { cur = b.dataset.f; $$('[data-f]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); filt(); }); });
    $$('[data-show]').forEach(function (b) { b.addEventListener('click', function () { sel = +b.dataset.show; draw(); $('#map').scrollIntoView({ behavior: UI.still ? 'auto' : 'smooth' }); }); });
    if (page === 'field/') UI.on(function (s) { $$('[data-row]').forEach(function (r) { var f = PB.facts(+r.dataset.row, s); $('[data-lit]', r).textContent = f.rows[0].v; $('[data-st]', r).textContent = f.status === 'free' ? 'Free' : f.status === 'taken' ? 'Taken' : 'Won’t fit'; }); filt(); });
  }

  /* ---------- the booking sheet ---------- */
  if (page === 'pitches/') {
    var LIM = { nights: [1, D.BOOK.maxNights], adults: [1, 6], kids: [0, 5], tots: [0, 4], dogs: [0, 4], wood: [0, D.BOOK.wood] }, where = function (id) { return /^sky-/.test(id) ? 'sky/#' + id : /^map-/.test(id) ? 'field/#' + id : 'pitches/#' + id; };
    UI.on(function (s) {
      var pl = PB.plan(s), conf = UI.status() === 'confirmed';
      Object.keys(LIM).forEach(function (k) { $('[data-v=' + k + ']').textContent = s[k]; $$('[data-step=' + k + ']').forEach(function (b) { b.disabled = +b.dataset.by < 0 ? s[k] <= LIM[k][0] : s[k] >= LIM[k][1]; }); });
      $$('[name=sleep]').forEach(function (r) { r.checked = r.value === s.sleep; }); $('[data-c=hookup]').checked = s.hookup; $('[data-c=stars]').checked = s.stars; $('[data-c=eta]').value = s.eta;
      var st = $('[data-status]'); st.textContent = conf ? 'Confirmed' : 'Provisional'; st.classList.toggle('ok', conf);
      $('[data-sheet-h]').textContent = (pl.pick ? 'Pitch ' + pl.pick.n + '. ' : pl.counts.free + ' of 40 free. ') + PB.cap(PB.word(s.nights)) + (s.nights === 1 ? ' night.' : ' nights.');
      $('[data-sheet-sky]').innerHTML = '<b>' + pl.nights[0].label + ' to ' + PB.label(pl.last) + '.</b> ' + esc(pl.nights[0].verdict) + (pl.nights.length > 1 ? ' <a href="' + link('sky/#n-' + PB.iso(s.i)) + '">Night by night</a>' : '');
      $('[data-alerts]').innerHTML = pl.alerts.map(function (a, k) { return '<div class="al" data-al="' + a.id + '"><span>' + esc(a.text) + ' <a href="' + link(where(a.why)) + '">Why</a></span>' + (a.fix ? '<button type="button" data-fix="' + k + '">' + esc(a.fix.label) + '</button>' : '') + '</div>'; }).join('');
      $('[data-lines]').innerHTML = '<ul>' + pl.price.lines.map(function (l) { return '<li data-line="' + l.id + '"><span>' + esc(l.what) + '</span><b>' + PB.gbp(l.sum) + '</b><small>' + l.count + '. ' + esc(l.rule) + ' <a href="#' + l.id + '">The rule</a></small></li>'; }).join('') + '</ul><p class="tot"><span>All in</span><b data-total>' + PB.gbp(pl.price.total) + '</b></p>';
      $('[data-mini]').innerHTML = (pl.pick ? 'Pitch ' + pl.pick.n : pl.counts.free + ' free') + ' · <b>' + PB.gbp(pl.price.total) + '</b>' + (pl.alerts.length ? ' · ' + PB.pl(pl.alerts.length, 'warning') : '');
      var c = $('[data-confirm]'); c.disabled = conf || pl.blocked || !s.pitch; c.textContent = conf ? 'Confirmed' : !s.pitch ? 'Pick a pitch first' : 'Confirm it';
      $('[data-steps]').innerHTML = pl.steps.map(function (x) { return '<li><b>' + x.t + '</b>' + esc(x.d) + ' <a href="' + link(where(x.src)) + '">Rule</a></li>'; }).join('');
      var L = UI.log(); $('[data-logn]').textContent = L.length ? '(' + L.length + ')' : ''; $('[data-log]').innerHTML = L.length ? L.slice().reverse().map(function (e) { return '<li' + (e.undone ? ' class="un"' : '') + '><span>' + e.text.map(esc).join('<br>') + ' <small>' + (e.by === 'you' ? '' : 'by ' + esc(e.by)) + '</small></span>' + (e.undone || e.by === 'undo' ? '' : '<button type="button" data-undo="' + e.id + '">Put back</button>') + '</li>'; }).join('') : '<li>Nothing yet.</li>';
      var T = PB.three(s); $('[data-three-lead]').textContent = T.length ? 'For ' + pl.party + ' in ' + D.SLEEP[s.sleep].name.toLowerCase() + ', from ' + PB.label(s.i) + '. All of them free.' : 'Nothing free for those nights. Try another date.';
      $('[data-three]').innerHTML = T.map(function (x) { var mine = s.pitch === x.p.n; return '<article data-k="' + x.k + '"><h3>' + x.name + '</h3><p class="n">' + x.p.n + '</p><p>' + esc(x.why) + ' ' + esc(x.p.line) + '</p><button type="button" class="pill ' + (mine ? 'on' : 'ink') + '" data-take="' + x.p.n + '">' + (mine ? 'Yours' : 'Take ' + x.p.n) + '</button></article>'; }).join('');
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step],[data-fix],[data-undo],[data-confirm]'); if (!b) return; var s = UI.get(), k;
      if ((k = b.dataset.step)) { var p = {}; p[k] = s[k] + +b.dataset.by; UI.set(p); }
      else if (b.dataset.fix) UI.set(PB.plan(s).alerts[+b.dataset.fix].fix.patch, 'a fix'); else if (b.dataset.undo) UI.undo(+b.dataset.undo); else if (UI.confirm()) UI.toast('Confirmed. The slip has it.');
    });
    document.addEventListener('change', function (e) { var t = e.target; if (t.name === 'sleep') UI.set({ sleep: t.value }); else if (t.dataset.c === 'eta') UI.set({ eta: t.value }); else if (t.dataset.c) { var p = {}; p[t.dataset.c] = t.checked; UI.set(p); } });
  }

  /* ---------- the sky ---------- */
  if (page === 'sky/') {
    // on a phone the season is long, so only one month starts open; a link to a night opens its month
    var months = $$('.month'), show = function () { var t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)), d = t && t.closest && t.closest('.month'); if (d) { d.open = true; t.scrollIntoView(); } };
    if (innerWidth <= 700) months.forEach(function (d, i) { d.open = !i; }); show(); addEventListener('hashchange', show);
    var h = /^#n-(\d{4}-\d\d-\d\d)$/.exec(location.hash); if (h && PB.night(PB.idx(h[1])) && PB.idx(h[1]) !== UI.get().i) { var hi = PB.idx(h[1]); UI.set({ i: hi, nights: PB.dow(hi) === 5 && UI.get().nights === 1 ? 2 : UI.get().nights }, 'the table'); }
    UI.on(function (s, why) {
      var n = PB.night(s.i), mon = PB.dt(s.i).getUTCMonth() + 1; $('[data-sky-v]').innerHTML = '<b data-sky-d>' + (s.i === PB.idx(D.SITE.today) ? 'Tonight' : PB.label(s.i)) + ': ' + PB.grade(n).toLowerCase() + '.</b> <span>' + esc(PB.verdict(n)) + '</span>';
      var W = 1328, len = n.rise + 1440 - n.set, X = function (m) { return ((((m - n.set) % 1440) + 1440) % 1440) / len * W; }, small = innerWidth < 700; if (small) W = 720; var xd = X(n.dark), xl = X(n.light), y = 0, H = small ? 170 : 150, fs = small ? 27 : 18;
      var ms = n.mr !== null ? X(n.mr) : 0, me = n.ms !== null ? X(n.ms) : W, up = n.mr !== null || n.ms !== null || n.mUp, seg = !up ? [] : n.mr !== null && n.ms !== null && ms > me ? [[0, me], [ms, W]] : [[ms, me]];
      var t = function (x, l1, l2, a) { return '<text x="' + Math.max(0, Math.min(W, x)).toFixed(0) + '" y="' + (H + fs * 1.5) + '" font-size="' + fs + '" text-anchor="' + a + '">' + l1 + '</text><text x="' + Math.max(0, Math.min(W, x)).toFixed(0) + '" y="' + (H + fs * 2.75) + '" font-size="' + fs + '" text-anchor="' + a + '" style="font-weight:500;fill:#cdd2da">' + l2 + '</text>'; };
      $('[data-band]').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + (H + fs * 3) + '" role="img" aria-label="Sunset ' + PB.hm(n.set) + ', dark from ' + PB.hm(n.dark) + ' to ' + PB.hm(n.light) + ', sunrise ' + PB.hm(n.rise) + '. ' + PB.moonLine(n) + '"><defs><linearGradient id="bg1"><stop offset="0" stop-color="#c9704a"/><stop offset=".3" stop-color="#54506f"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="bg2"><stop offset="0" stop-color="#000"/><stop offset=".6" stop-color="#4a5670"/><stop offset="1" stop-color="#e0a56a"/></linearGradient></defs><rect width="' + xd.toFixed(1) + '" height="' + H + '" fill="url(#bg1)"/><rect x="' + xd.toFixed(1) + '" width="' + (xl - xd).toFixed(1) + '" height="' + H + '" fill="#000"/><rect x="' + xl.toFixed(1) + '" width="' + (W - xl).toFixed(1) + '" height="' + H + '" fill="url(#bg2)"/>' + seg.map(function (g) { return '<rect x="' + g[0].toFixed(1) + '" y="22" width="' + Math.max(0, g[1] - g[0]).toFixed(1) + '" height="12" rx="6" fill="#e9e6dc" opacity="' + (0.35 + n.lit / 100 * 0.65).toFixed(2) + '"/>'; }).join('') + '<path d="M0 0V' + H + 'M' + xd.toFixed(1) + ' 0V' + H + 'M' + xl.toFixed(1) + ' 0V' + H + 'M' + W + ' 0V' + H + '" stroke="#f4f3f0" stroke-opacity=".4" fill="none"/>' + t(0, PB.hm(n.set), 'Sunset', 'start') + t(xd, PB.hm(n.dark), 'Dark', 'middle') + t(xl, PB.hm(n.light), 'Light', 'middle') + t(W, PB.hm(n.rise), 'Sunrise', 'end') + '</svg>';
      $$('[data-months]').forEach(function (l) { l.classList.toggle('off', l.dataset.months.split(',').map(Number).indexOf(mon) < 0); });
      var best = []; for (var i = Math.max(0, s.i); i < D.SKY.length - 2 && best.length < 5; i++) { if (PB.dow(i) !== 5 || !/Black|Dark/.test(PB.grade(PB.night(i)))) continue; var c = PB.plan(Object.assign({}, s, { i: i, nights: 2, pitch: null })).counts.free; if (c) best.push('<li><button type="button" data-up data-night="' + i + '">' + PB.moonSvg(PB.night(i), 24) + '<span><b>' + PB.label(i) + '</b>' + PB.grade(PB.night(i)) + '. ' + PB.moonLine(PB.night(i)) + '</span><span>' + c + ' free</span></button></li>'); }
      $('[data-best]').innerHTML = best.join('') || '<li>None left this season for what you’re sleeping in.</li>';
    });
    document.addEventListener('click', function (e) { if (e.target.closest('[data-up]')) $('#night').scrollIntoView({ behavior: UI.still ? 'auto' : 'smooth' }); });
  }

  /* ---------- the kit list ---------- */
  if (page === 'bring/') {
    var got = UI.load('kit', []); $$('[data-kit]').forEach(function (c) { c.checked = got.indexOf(c.dataset.kit) > -1; c.addEventListener('change', function () { got = $$('[data-kit]').filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.kit; }); UI.save('kit', got); }); });
    $('[data-example]').addEventListener('click', function () { $('#kit-in').value = 'tent, sleeping bags, white head torch\nfairy lights, 2 mugs, bluetooth speaker\nwalking boots, big jumper'; $('[data-kitform]').requestSubmit(); });
    $('[data-kitform]').addEventListener('submit', function (e) {
      e.preventDefault(); var v = $('#kit-in').value, r = PB.parseKit(v), o = $('[data-kitout]'), li = function (a, b, c) { return '<li' + (c ? ' class="' + c + '"' : '') + '><b>' + esc(a) + '</b>' + b + '</li>'; }; if (!r.rows.length) { o.innerHTML = '<p class="lead">There’s nothing in the box.</p>'; return; }
      var half = r.rows.filter(function (x) { return x.as === 'half'; }), other = r.rows.filter(function (x) { return x.as === 'other'; }), ok = r.rows.filter(function (x) { return x.as === 'got'; });
      o.innerHTML = (r.missing.length ? '<h3>Missing</h3><ul data-miss>' + r.missing.map(function (k) { return li(k.name, esc(k.why)); }).join('') + '</ul>' : '<h3>Nothing missing.</h3>') + (r.leave.length ? '<h3>Leave these</h3><ul data-leave>' + r.leave.map(function (x) { return li(x.raw, esc(x.note.replace('Leave it. ', '')) + ' <a href="' + link(x.href) + '">The rule</a>', 'bad'); }).join('') + '</ul>' : '') + (half.length ? '<h3>Nearly</h3><ul data-half>' + half.map(function (x) { return li(x.raw, esc(x.note)); }).join('') + '</ul>' : '') + (ok.length ? '<h3>Got</h3><p>' + ok.map(function (x) { return esc(x.raw); }).join(', ') + '</p>' : '') + (other.length ? '<h3>Not on our list</h3><p>' + other.map(function (x) { return esc(x.raw); }).join(', ') + '. Up to you.</p>' : '');
      $$('[data-kit]').forEach(function (c) { c.checked = r.rows.some(function (x) { return x.as === 'got' && x.id === c.dataset.kit; }); }); UI.save('kit', $$('[data-kit]').filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.kit; }));
    });
  }

  /* ---------- arriving ---------- */
  if (page === 'find-us/') {
    var r = $('#arr'), out = $('[data-arr]'), gate = PB.toMin(D.BOOK.gate); if (UI.get().eta) r.value = PB.toMin(UI.get().eta);
    var tell = function () {
      var t = +r.value, s = UI.get(), n = PB.night(s.i), p = s.pitch, a, b; $('[data-arr-t]').textContent = PB.hm(t); r.setAttribute('aria-valuetext', PB.hm(t)); $$('[data-out=sunset]').forEach(function (e) { e.textContent = PB.hm(n.set); });
      if (t < gate) { a = 'Drive in.'; b = t + 60 >= n.dark ? 'It’ll be dark by ' + PB.hm(n.dark) + ', so peg first and eat later.' : t >= n.set ? 'The sun’s gone. You have until ' + PB.hm(n.dark) + ' to pitch without a torch.' : 'You’ll have ' + PB.span(n.dark - t) + ' before it’s properly dark. The tent goes up in twenty.'; }
      else { a = 'Lay-by, then walk.'; b = 'The gate’s shut to engines. ' + D.WALK_M + ' metres on foot' + (p ? ', then ' + Math.round(Math.hypot(PB.P[p].x - D.FIELD.gate[0], PB.P[p].y - D.FIELD.gate[1])) + ' more to pitch ' + p : '') + '. ' + (t < n.set ? 'It’s still light.' : t < n.dark ? 'It’s dusk. Torch in your pocket, just in case.' : 'It’s properly dark. Torch down, red if you have it.'); }
      out.innerHTML = '<b>' + a + '</b>' + b + '<br><button type="button" class="pill" data-seteta>Put ' + PB.hm(t) + ' on my booking</button>';
    };
    r.addEventListener('input', tell); UI.on(tell); document.addEventListener('click', function (e) { if (e.target.closest('[data-seteta]')) { var v = PB.hm(+r.value); UI.set({ eta: v }); UI.toast(v + ' is on your booking.'); } });
  }

  /* ---------- the slip ---------- */
  if (page === 'slip/') {
    var info = UI.load('info', { name: '', reg: '' }), nm = $('#sl-name'), rg = $('#sl-reg'), rows = []; nm.value = info.name; rg.value = info.reg;
    var paint = function () { rows = PB.slip(PB.plan(UI.get()), info); $('[data-slip-rows]').innerHTML = rows.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join(''); $('[data-slip-status]').textContent = UI.status() === 'confirmed' ? 'Confirmed.' : 'Provisional. Confirm it on the booking sheet.'; };
    UI.on(paint); $('[data-slipform]').addEventListener('input', function () { info = { name: nm.value.trim(), reg: rg.value.trim().toUpperCase() }; UI.save('info', info); paint(); }); $('[data-slipform]').addEventListener('submit', function (e) { e.preventDefault(); });
    $('[data-copy]').addEventListener('click', function () { var t = 'Pitch Black, arrival slip\n' + rows.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { UI.toast('Copied.'); }, function () { UI.toast('Your browser said no. Select it by hand.'); }); else UI.toast('Your browser can’t copy. Select it by hand.'); });
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = link('').replace('index.html', '') + 'assets/print.css'; css.media = 'print'; document.head.appendChild(css); $('[data-print]').addEventListener('click', function () { window.print(); });
  }
})();
