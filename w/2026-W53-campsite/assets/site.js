// Pitch Black — on every page: the booking kept in this tab, the bar, the calendar, the map, the helper.
(function () {
  'use strict';
  var PB = window.PB, D = PB.D, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rel = document.body.dataset.rel, still = document.documentElement.classList.contains('still');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function link(p) { var m = /^([^?#]*)(.*)$/.exec(p); return rel + (/\.html$/.test(m[1]) ? m[1] : m[1] + 'index.html') + m[2]; }
  function load(k, d) { try { var v = sessionStorage.getItem('pb.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { sessionStorage.setItem('pb.' + k, JSON.stringify(v)); } catch (e) { /* private window: the page still works, it just forgets */ } }

  /* ---------- the booking: one state, one log ---------- */
  var state = PB.norm(load('state', null)), log = load('log', []), status = load('status', 'provisional'), subs = [];
  var NAMES = { i: 'Arriving', nights: 'Nights', sleep: 'Sleeping in', adults: 'Adults', kids: 'Children', tots: 'Under fives', dogs: 'Dogs', hookup: 'Hook-up', wood: 'Firewood', pitch: 'Pitch', eta: 'Turning up', want: 'Somewhere', stars: 'Here for the stars' };
  function show(k, v) { return k === 'i' ? PB.label(v) : k === 'sleep' ? D.SLEEP[v].short : typeof v === 'boolean' ? (v ? 'yes' : 'no') : v === null || v === '' ? 'none' : k === 'want' ? PB.WANT[v].toLowerCase() : k === 'pitch' ? 'pitch ' + v : String(v); }
  function emit(why) { subs.forEach(function (f) { f(state, why); }); }
  function set(patch, by) {
    var next = PB.norm(Object.assign({}, state, patch)), ch = Object.keys(NAMES).filter(function (k) { return next[k] !== state[k]; }); if (!ch.length) return false;
    var before = {}, after = {}; ch.forEach(function (k) { before[k] = state[k]; after[k] = next[k]; });
    log.push({ id: (log.length ? log[log.length - 1].id : 0) + 1, by: by || 'you', before: before, after: after, text: ch.map(function (k) { return NAMES[k] + ': ' + show(k, before[k]) + ' to ' + show(k, after[k]); }) });
    if (log.length > 40) log.shift();
    var was = status; state = next; status = 'provisional'; save('state', state); save('log', log); save('status', status);
    if (was === 'confirmed') toast('Changed, so it’s provisional again.');
    emit(by || 'you'); return true;
  }
  function undo(id) { var e = log.filter(function (x) { return x.id === id; })[0]; if (!e || e.undone) return; if (set(e.before, 'undo')) { e.undone = true; save('log', log); emit('undo'); toast('Put back.'); } else { e.undone = true; save('log', log); emit('undo'); } }
  function confirm() { if (PB.plan(state).blocked || !state.pitch) return false; status = 'confirmed'; save('status', status); emit('confirm'); return true; }
  function reset() { state = PB.state0(); log = []; status = 'provisional'; save('state', state); save('log', log); save('status', status); emit('reset'); }
  var UI = window.PBUI = { get: function () { return state; }, log: function () { return log; }, status: function () { return status; }, set: set, undo: undo, confirm: confirm, reset: reset, on: function (f) { subs.push(f); f(state, 'load'); }, load: load, save: save, link: link, esc: esc, toast: toast, still: still, $: $, $$: $$ };

  var tt; function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 2600); }

  /* ---------- anything on the page that quotes the booking ---------- */
  function partyKey(s) { var hit = D.PARTY.filter(function (p) { return Object.keys(p[2]).every(function (k) { return s[k] === p[2][k]; }); })[0]; return hit ? hit[0] : 'own'; }
  UI.on(function (s, why) {
    var pl = PB.plan(s), n = pl.nights[0].n, ml = PB.moonLine(n);
    var out = { date: PB.label(s.i), freeLabel: pl.freeLabel, summary: pl.summary, noteLabel: s.i === PB.idx(D.SITE.today) ? 'Tonight' : PB.label(s.i), noteDark: PB.hm(n.dark), noteA: 'Properly dark from then.', noteMoon: ml.replace(/\.$/, ''), noteFree: pl.counts.free + ' of 40 pitches left' + (s.sleep === 'small' ? '' : ' for a ' + D.SLEEP[s.sleep].short), rise: PB.hm(n.rise), lit14: PB.lit(PB.P[14], s).m };
    $$('[data-out]').forEach(function (e) { var v = out[e.dataset.out]; if (v !== undefined && e.textContent !== String(v)) e.textContent = v; });
    $$('[data-bar]').forEach(function (b) {
      if (why !== 'load') { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
      var a = $('[data-in=nights]', b); if (a) a.value = String(s.nights);
      var p = $('[data-in=party]', b); if (p) { var k = partyKey(s), own = $('option[value=own]', p); if (k === 'own') { if (!own) { own = document.createElement('option'); own.value = 'own'; p.appendChild(own); } own.textContent = 'a ' + D.SLEEP[s.sleep].short + ', ' + pl.party; } else if (own) own.remove(); p.value = k; }
    });
    $$('[data-night]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.night === s.i)); });
    paintMaps(s, pl);
  });
  $$('[data-bar]').forEach(function (b) {
    b.addEventListener('submit', function (e) { e.preventDefault(); location.href = link('pitches/'); });
    b.addEventListener('change', function (e) { var t = e.target; if (t.dataset.in === 'nights') set({ nights: +t.value }); if (t.dataset.in === 'party') { var p = D.PARTY.filter(function (x) { return x[0] === t.value; })[0]; if (p) { var pt = Object.assign({}, p[2]); if (state.pitch && !PB.fits(PB.P[state.pitch], pt.sleep)) pt.pitch = null; set(pt); } } });
  });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-night]'); if (b) { var i = +b.dataset.night, n = PB.dow(i) === 5 && state.nights === 1 ? 2 : state.nights; if (set({ i: i, nights: n })) toast(PB.label(i) + '. ' + PB.verdict(PB.night(i)).split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')); } });

  /* ---------- the calendar: every night with its moon and how many pitches are left ---------- */
  var cal = $('#cal'), calBtn = null, calM = 5;
  function drawCal() {
    var first = new Date(Date.UTC(2026, calM, 1)), pad = (first.getUTCDay() + 6) % 7, days = new Date(Date.UTC(2026, calM + 1, 0)).getUTCDate(), h = '';
    for (var k = 0; k < pad; k++) h += '<i></i>';
    for (var d = 1; d <= days; d++) { var i = PB.idx('2026-' + ('0' + (calM + 1)).slice(-2) + '-' + ('0' + d).slice(-2)), ok = i >= 0 && i < D.SKY.length; if (!ok) { h += '<button type="button" disabled>' + d + '</button>'; continue; } var nn = PB.dow(i) === 5 ? Math.max(2, state.nights) : state.nights, fr = PB.plan(Object.assign({}, state, { i: i, nights: nn, pitch: null })).counts.free; h += '<button type="button" data-day="' + i + '" aria-pressed="' + (i === state.i) + '" aria-label="' + PB.label(i) + ', ' + PB.grade(PB.night(i)) + ', ' + fr + ' pitches free">' + d + PB.moonSvg(PB.night(i), 20) + '<small>' + fr + '</small></button>'; }
    cal.innerHTML = '<header><button type="button" data-m="-1" aria-label="Month before"' + (calM <= 5 ? ' disabled' : '') + '>‹</button><b>' + PB.MON[calM] + ' 2026</b><button type="button" data-m="1" aria-label="Month after"' + (calM >= 9 ? ' disabled' : '') + '>›</button></header><div class="g">' + ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + h + '</div><p>The moon that night, and pitches left for ' + (state.sleep === 'van' ? 'a van' : 'your tent') + ' if you come then for ' + PB.pl(state.nights, 'night') + '.</p>';
  }
  function openCal(btn) { calBtn = btn; calM = PB.dt(state.i).getUTCMonth(); drawCal(); cal.hidden = false; btn.setAttribute('aria-expanded', 'true'); var r = btn.getBoundingClientRect(), h = cal.offsetHeight, w = cal.offsetWidth, up = r.top > h + 24; cal.style.left = Math.max(12, Math.min(r.left - 20, document.documentElement.clientWidth - w - 12)) + 'px'; cal.style.top = (scrollY + (up ? r.top - h - 30 : r.bottom + 14)) + 'px'; var over = r.bottom + 14 + h + 12 - innerHeight; if (!up && over > 0) scrollBy({ top: Math.min(over, Math.max(0, r.top - 12)), behavior: 'instant' }); var c = $('[aria-pressed=true]', cal) || $('[data-day]', cal); if (c) c.focus({ preventScroll: true }); }
  function closeCal(back) { if (cal.hidden) return; cal.hidden = true; if (calBtn) { calBtn.setAttribute('aria-expanded', 'false'); if (back) calBtn.focus({ preventScroll: true }); } }
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-cal]'); if (c) { if (cal.hidden) openCal(c); else closeCal(true); return; }
    var m = e.target.closest('[data-m]'); if (m && cal.contains(m)) { calM += +m.dataset.m; drawCal(); var f = $('[data-m="' + m.dataset.m + '"]', cal); (f.disabled ? $('[data-day]', cal) : f).focus({ preventScroll: true }); return; }
    var d = e.target.closest('[data-day]'); if (d && cal.contains(d)) { var i = +d.dataset.day; set({ i: i, nights: PB.dow(i) === 5 && state.nights === 1 ? 2 : state.nights }); closeCal(true); return; }
    if (!cal.hidden && !cal.contains(e.target)) closeCal(false);
  });
  cal.addEventListener('keydown', function (e) { var k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], a = document.activeElement; if (!k || !a.dataset.day) return; e.preventDefault(); var i = +a.dataset.day + k; if (i < 0 || i >= D.SKY.length) return; var mo = PB.dt(i).getUTCMonth(); if (mo !== calM) { calM = mo; drawCal(); } var t = $('[data-day="' + i + '"]', cal); if (t) t.focus({ preventScroll: true }); });

  /* ---------- maps ---------- */
  function paintMaps(s, pl) { var free = {}; pl.free.forEach(function (p) { free[p.n] = 1; }); $$('[data-map]').forEach(function (m) { $$('.pt', m).forEach(function (g) { var n = +g.dataset.n, st = !PB.isFree(n, s) ? 'booked' : free[n] ? 'free' : 'nofit'; g.classList.remove('is-booked', 'is-free', 'is-nofit'); g.classList.add('is-' + st); if (m.dataset.still === undefined) { g.setAttribute('aria-label', 'Pitch ' + n + ', ' + { booked: 'taken', free: 'free', nofit: 'free, but not for what you sleep in' }[st]); g.setAttribute('aria-pressed', String(n === (m.dataset.sel ? +m.dataset.sel : s.pitch))); } }); }); }
  // upright on phones, so a pitch is big enough for a thumb
  var tall = matchMedia('(max-width:700px)');
  function turn() { $$('[data-map] svg').forEach(function (v) { var up = tall.matches; v.setAttribute('viewBox', up ? '0 -2 240 350' : '-8 -2 346 240'); $('.world', v).setAttribute('transform', up ? 'translate(238 8) rotate(90)' : ''); $$('.gl', v).forEach(function (g) { g.setAttribute('transform', up ? 'rotate(-90)' : ''); }); }); }
  turn(); tall.addEventListener('change', turn);
  $$('[data-map]:not([data-still])').forEach(function (m) {
    function pick(g) { m.dispatchEvent(new CustomEvent('pitch', { detail: +g.dataset.n, bubbles: true })); }
    m.addEventListener('click', function (e) { var g = e.target.closest('.pt'); if (g) pick(g); });
    m.addEventListener('keydown', function (e) { var g = e.target.closest('.pt'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g); } });
  });
  UI.factsHtml = function (n, opts) {
    var f = PB.facts(n, state), o = opts || {}, mine = state.pitch === n;
    return (o.note ? '<p class="swap">' + esc(o.note) + '</p>' : '') + '<h3>Pitch ' + n + '</h3><p class="ln1">' + esc(f.p.line) + ' <span class="st">' + (f.status === 'taken' ? 'Taken those nights.' : f.status === 'nofit' ? 'Won’t take ' + D.SLEEP[state.sleep].name.toLowerCase() + '.' : 'Free.') + '</span></p><dl>' + f.rows.map(function (r) { return '<div><dt><a href="' + link('field/#' + r.id) + '">' + r.k + '</a></dt><dd><b>' + r.v + '</b><span>' + esc(r.d) + '</span></dd></div>'; }).join('') + '</dl>' + (f.status === 'free' ? '<p class="sum"><b>' + PB.gbp(PB.price(state).total) + '</b> for ' + PB.pl(state.nights, 'night') + ', ' + PB.plan(state).party + '</p>' : '') + '<div class="act">' + (f.status === 'free' ? '<button type="button" class="pill" data-take="' + n + '">' + (mine ? 'It’s yours. Carry on' : 'Take pitch ' + n) + '</button>' : '') + (o.more ? '<a class="pill line" href="' + link('field/') + '">The whole field</a>' : '') + '</div>';
  };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-take]'); if (!t) return; set({ pitch: +t.dataset.take }); if (document.body.dataset.page === 'pitches/') { toast('Pitch ' + t.dataset.take + ' is on your sheet.'); } else location.href = link('pitches/'); });

  /* ---------- one sentence ---------- */
  UI.applySay = function (text) { var r = PB.parseSay(text); if (r.ok) { var p = Object.assign({}, r.patch); if (p.sleep && state.pitch && !PB.fits(PB.P[state.pitch], p.sleep)) p.pitch = null; set(p, 'your sentence'); } return r; };
  UI.sayHtml = function (r) { return (r.got.length ? '<ul>' + r.got.map(function (g) { return '<li>' + g.k + ' <b>' + esc(g.v) + '</b></li>'; }).join('') + '</ul>' : '<p>I couldn’t find a date, a number of people or a tent in that.</p>') + (r.warn.length ? '<p>' + r.warn.map(esc).join(' ') + '</p>' : '') + (r.missing.length && r.got.length ? '<p>You didn’t say ' + r.missing.join(' or ') + ', so I left that as it was.</p>' : ''); };
  $$('[data-say]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); var i = $('input', f), r = UI.applySay(i.value), p = PB.plan(state); $('[data-say-out]', f).innerHTML = UI.sayHtml(r) + (r.ok ? '<p><b>' + p.summary + ', ' + PB.gbp(p.price.total) + ' all in.</b></p>' : ''); }); });

  /* ---------- menu and helper ---------- */
  var menu = $('#menu'), bur = $('.burger');
  bur.addEventListener('click', function () { var o = menu.hidden; menu.hidden = !o; bur.setAttribute('aria-expanded', String(o)); bur.textContent = o ? 'Close' : 'Menu'; });
  var hp = $('#helper'), ask = $('.ask'), hlog = $('.helper-log'), back = null;
  function openHelper() { back = document.activeElement; hp.hidden = false; ask.setAttribute('aria-expanded', 'true'); $('#helper-q').focus({ preventScroll: true }); }
  function closeHelper() { hp.hidden = true; ask.setAttribute('aria-expanded', 'false'); if (back && back.focus) back.focus({ preventScroll: true }); }
  UI.ask = function (q) { if (hp.hidden) openHelper(); var a = PB.ask(q, state); hlog.insertAdjacentHTML('beforeend', '<p class="q">' + esc(q) + '</p><div class="a">' + esc(a.text) + (a.sources.length ? '<br>' + a.sources.map(function (s) { return '<a href="' + link(s[0]) + '">' + esc(s[1]) + '</a>'; }).join('') : '') + '</div>'); hlog.scrollTop = hlog.scrollHeight; return a; };
  ask.addEventListener('click', function () { if (hp.hidden) openHelper(); else closeHelper(); }); $('[data-helper-x]').addEventListener('click', closeHelper);
  $$('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.ask) UI.ask(b.dataset.ask); else openHelper(); }); });
  $('.helper-try').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) UI.ask(b.textContent); });
  $('.helper-form').addEventListener('submit', function (e) { e.preventDefault(); var i = $('#helper-q'); if (i.value.trim()) { UI.ask(i.value.trim()); i.value = ''; } });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!cal.hidden) closeCal(true); else if (!hp.hidden) closeHelper(); else if (!menu.hidden) bur.click(); });
})();
