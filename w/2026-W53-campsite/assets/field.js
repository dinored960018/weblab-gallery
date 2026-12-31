// Pitch Black — the rules, worked in the open. Dates, sky, which pitch fits, what it costs, what to say.
// Reads window.PB_DATA (built from data.mjs). Runs in the browser and in Node; touches no page.
(function (root) {
  'use strict';
  var D = root.PB_DATA, S = D.SITE, DAY = 864e5, T0 = Date.parse(S.first + 'T00:00:00Z');
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  function word(n) { return WORDS[n] || String(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function pl(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function gbp(n) { return '£' + n; }

  /* ---------- dates: a night is an index into the table; 0 is the first night on sale ---------- */
  function idx(iso) { return Math.round((Date.parse(iso + 'T00:00:00Z') - T0) / DAY); }
  function iso(i) { return new Date(T0 + i * DAY).toISOString().slice(0, 10); }
  function dt(i) { return new Date(T0 + i * DAY); }
  function dow(i) { return dt(i).getUTCDay(); }
  function label(i, long) { var d = dt(i); return DOW[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + (long === false ? MON[d.getUTCMonth()].slice(0, 3) : MON[d.getUTCMonth()]); }
  function hm(m) { if (m === null || m === undefined) return ''; m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
  function span(m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + ' h ' : '') + r + ' min'; }
  function toMin(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }

  /* ---------- the sky, one night at a time ---------- */
  function night(i) { return D.SKY[i] || null; }
  function phase(n) {
    var a = n.age; if (a < 12 || a > 348) return 'New moon'; if (a < 78) return 'Waxing crescent'; if (a < 102) return 'First quarter'; if (a < 168) return 'Waxing gibbous'; if (a <= 192) return 'Full moon'; if (a < 258) return 'Waning gibbous'; if (a < 282) return 'Last quarter'; return 'Waning crescent';
  }
  function grade(n) {
    var share = (n.lit < 25 ? n.len : n.clear) / n.len;
    if (share >= 0.9) return n.deep === null ? 'Dark' : 'Black';
    return share >= 0.5 ? 'Dark' : share >= 0.2 ? 'Half-lit' : 'Moonlit';
  }
  // what the moon does while it is dark, in one short sentence
  function moonLine(n) {
    if (n.clear === n.len) return n.mr !== null && after(n.mr, n) > after(n.light, n) ? 'No moon while it’s dark.' : 'No moon all night.';
    if (n.clear === 0) return n.lit >= 60 ? 'Moon’s up all night.' : 'Moon’s up while it’s dark.';
    if (!n.mUp && n.mr !== null) return 'No moon till ' + hm(n.mr) + '.';
    if (n.mUp && n.ms !== null) return 'Moon’s gone by ' + hm(n.ms) + '.';
    return 'Moon comes and goes.';
  }
  function after(m, n) { return ((m - n.set) % 1440 + 1440) % 1440; } // minutes since sunset, so 02:00 sorts after 23:00
  function verdict(n) {
    var g = grade(n), t = 'Dark by ' + hm(n.dark) + '. ' + moonLine(n) + ' ';
    if (g === 'Black') return t + (n.clear < n.len ? 'It’s a sliver. Ignore it.' : 'Bring a blanket and lie down.');
    if (g === 'Dark') return t + (n.deep === null ? 'Midsummer, so the north stays grey.' : n.mUp ? 'Stay up for the second half.' : 'Best before then.');
    if (g === 'Half-lit') return t + (n.mUp ? 'Set an alarm.' : 'Look up early.');
    return t + (n.lit >= 60 ? 'You can read a map by it. Bring nothing fancy.' : 'Soft light, fewer stars.');
  }

  // the moon as it looks from here: how much is lit, and on which side
  function moonSvg(n, r, cls) {
    r = r || 40; var k = n.lit / 100, s = r - 1, rx = Math.abs(1 - 2 * k) * s, right = !!n.wax;
    return '<svg class="' + (cls || 'moon') + '" viewBox="' + [-r, -r, 2 * r, 2 * r].join(' ') + '" aria-hidden="true"><circle r="' + s + '" class="m0"/>' + (n.lit < 1 ? '' : n.lit > 99 ? '<circle r="' + s + '" class="m1"/>' : '<path d="M0 ' + -s + 'A' + s + ' ' + s + ' 0 0 ' + (right ? 1 : 0) + ' 0 ' + s + 'A' + rx.toFixed(2) + ' ' + s + ' 0 0 ' + ((k > 0.5) === right ? 1 : 0) + ' 0 ' + -s + 'Z" class="m1"/>') + '</svg>';
  }

  /* ---------- the ground: everything about a pitch comes from where it is ---------- */
  var F = D.FIELD, P = {}; D.PITCHES.forEach(function (p) { P[p.n] = p; });
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function height(x, y) { return 2.7 * Math.sin((x - 30) / 104) + 1.4 * Math.cos((y - 40) / 58) + 0.5 * Math.sin((x + y) / 31); }
  function slope(p) {
    var h = 3, gx = (height(p.x + h, p.y) - height(p.x - h, p.y)) / (2 * h), gy = (height(p.x, p.y + h) - height(p.x, p.y - h)) / (2 * h), s = Math.hypot(gx, gy) * 100;
    if (p.kind === 'H') s = Math.min(s, 1); // the gravel was laid level
    return { pct: Math.round(s * 10) / 10, up: bearing(Math.atan2(gx, -gy) * 180 / Math.PI), word: s < 1.5 ? 'Flat' : s < 3 ? 'Gentle' : s < 4.5 ? 'You’ll notice' : 'You’ll slide' };
  }
  var POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function bearing(d) { return POINTS[Math.round((((d % 360) + 360) % 360) / 45) % 8]; }
  // walk into the wind from the pitch until something stops it
  function shelter(p) {
    var a = F.windFrom * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), best = null;
    F.hedges.forEach(function (h) {
      for (var i = 0; i < h.pts.length - 1; i++) {
        var x1 = h.pts[i][0], y1 = h.pts[i][1], ex = h.pts[i + 1][0] - x1, ey = h.pts[i + 1][1] - y1, k = dx * ey - dy * ex; if (Math.abs(k) < 1e-9) continue;
        var t = ((x1 - p.x) * ey - (y1 - p.y) * ex) / k, u = ((x1 - p.x) * dy - (y1 - p.y) * dx) / k;
        if (t > 0 && u >= 0 && u <= 1) { var r = t / h.h; if (!best || r < best.ratio) best = { ratio: r, m: Math.round(t), name: h.name, h: h.h }; }
      }
    });
    var w = !best || best.ratio > 20 ? 'Open' : best.ratio > 10 ? 'Some shelter' : 'Sheltered';
    return { word: w, ratio: best ? best.ratio : 99, m: best ? best.m : null, by: best ? best.name : null, h: best ? best.h : null };
  }
  var GEO = {}; D.PITCHES.forEach(function (p) {
    var at = [p.x, p.y], taps = F.taps.map(function (t) { return { t: t, m: Math.round(dist(at, t.at)) }; }).sort(function (a, b) { return a.m - b.m; });
    var lights = F.lights.map(function (l) { return { name: l.name, m: dist(at, l.at) }; }).sort(function (a, b) { return a.m - b.m; }), sh = shelter(p);
    GEO[p.n] = { loos: Math.round(dist(at, F.lights[0].at)), tap: taps[0].m, tapName: taps[0].t.name, light: lights[0], slope: slope(p), shelter: sh, door: p.kind === 'H' ? { deg: 0, name: 'north' } : sh.word === 'Sheltered' ? { deg: 90, name: 'east' } : { deg: 45, name: 'north-east' } };
  });
  function mins(m) { return Math.max(1, Math.round(m / 60)); }
  // the sunrise against the door, on the first morning
  function sunrise(p, i) {
    var n = night(i), g = GEO[p.n], off = Math.abs(((n.az - g.door.deg + 540) % 360) - 180);
    return { t: hm(n.rise), az: n.az, off: off, line: off <= 25 ? 'Straight in at ' + hm(n.rise) + '.' : off <= 60 ? 'On the side of the tent at ' + hm(n.rise) + '.' : 'Behind you at ' + hm(n.rise) + '. Sleep in.' };
  }

  /* ---------- the booking ---------- */
  function state0() { return { i: 0, nights: 2, sleep: 'small', adults: 2, kids: 0, tots: 0, dogs: 0, hookup: false, wood: 0, pitch: null, eta: '', want: '', stars: false }; }
  function int(v, lo, hi, d) { v = Math.round(+v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function norm(s) {
    var o = Object.assign(state0(), s || {});
    o.i = int(o.i, 0, D.SKY.length - 1, 0); o.nights = int(o.nights, 1, Math.min(D.BOOK.maxNights, D.SKY.length - o.i), 1);
    if (!D.SLEEP[o.sleep]) o.sleep = 'small';
    o.adults = int(o.adults, 1, 6, 2); o.kids = int(o.kids, 0, 5, 0); o.tots = int(o.tots, 0, 4, 0); o.dogs = int(o.dogs, 0, 4, 0); o.wood = int(o.wood, 0, D.BOOK.wood, 0);
    o.hookup = !!o.hookup; o.stars = !!o.stars; o.pitch = P[o.pitch] ? +o.pitch : null; if (toMin(o.eta) === null) o.eta = ''; if (['dark', 'loos', 'shelter'].indexOf(o.want) < 0) o.want = '';
    return o;
  }
  function list(s) { var a = []; for (var k = 0; k < s.nights; k++) a.push(s.i + k); return a; }
  function taken(n, i) { return D.TAKEN[n - 1].charAt(i) === '1'; }
  function isFree(n, s) { return !list(s).some(function (i) { return taken(n, i); }); }
  function fits(p, sleep) { return D.SLEEP[sleep].takes.indexOf(p.kind) > -1; }
  function heads(s) { return s.adults + s.kids + s.tots; }
  // nearest lit thing on those nights: a fixed light, or somebody else's tent
  function lit(p, s) {
    var g = GEO[p.n], best = { m: g.light.m, name: g.light.name };
    D.PITCHES.forEach(function (q) { if (q.n !== p.n && !isFree(q.n, s)) { var m = dist([p.x, p.y], [q.x, q.y]); if (m < best.m) best = { m: m, name: 'Pitch ' + q.n }; } });
    return { m: Math.floor(best.m / 10) * 10, raw: best.m, name: best.name };
  }
  function party(s) { return [pl(s.adults, 'adult'), s.kids ? pl(s.kids, 'child', 'children') : '', s.tots ? pl(s.tots, 'under five', 'under fives') : '', s.dogs ? pl(s.dogs, 'dog') : ''].filter(Boolean).join(', '); }
  function price(s) {
    var sl = D.SLEEP[s.sleep], n = s.nights, L = [], by = {}; D.PRICES.forEach(function (p) { by[p.id] = p; });
    function add(id, what, count, sum) { L.push({ id: id, what: what, sum: sum, rule: by[id].rule, count: count }); }
    add(sl.rule, cap(sl.short) + ', ' + pl(n, 'night'), gbp(sl.price) + ' × ' + n, sl.price * n);
    function per(id, one, many, k) { if (k > 0) add(id, pl(k, one, many), gbp(by[id].cost) + ' × ' + k + ' × ' + pl(n, 'night'), by[id].cost * k * n); }
    per('price-adult', 'extra adult', 'extra adults', s.adults - 2); per('price-child', 'child', 'children', s.kids); per('price-dog', 'dog', 'dogs', s.dogs);
    if (s.hookup && s.sleep === 'van') add('price-hookup', 'Electric hook-up', gbp(by['price-hookup'].cost) + ' × ' + pl(n, 'night'), by['price-hookup'].cost * n);
    if (s.wood) add('price-wood', pl(s.wood, 'net') + ' of firewood', gbp(by['price-wood'].cost) + ' × ' + s.wood, by['price-wood'].cost * s.wood);
    return { lines: L, total: L.reduce(function (a, l) { return a + l.sum; }, 0), nightly: sl.price };
  }
  function weekend(s) { return dow(s.i) === 5 && s.nights === 2; }
  function rank(s, how) {
    var ok = D.PITCHES.filter(function (p) { return fits(p, s.sleep) && isFree(p.n, s); });
    var key = { dark: function (p) { return -lit(p, s).raw; }, loos: function (p) { return GEO[p.n].loos; }, shelter: function (p) { return GEO[p.n].shelter.ratio; } }[how || 'dark'];
    return ok.sort(function (a, b) { return key(a) - key(b) || a.n - b.n; });
  }
  var WANT = { dark: 'The darkest', loos: 'Nearest the loos', shelter: 'Out of the wind' };
  function three(s) {
    var used = {};
    return ['dark', 'loos', 'shelter'].map(function (k) {
      var p = rank(s, k).filter(function (q) { return !used[q.n]; })[0]; if (!p) return null; used[p.n] = 1; var g = GEO[p.n], l = lit(p, s);
      var why = k === 'dark' ? l.m + ' metres to the nearest light, which is ' + low(l.name) + '.' : k === 'loos' ? g.loos + ' metres to the loos. ' + pl(mins(g.loos), 'minute') + ' in wellies.' : cap(g.shelter.by) + ' stands ' + g.shelter.m + ' metres upwind and ' + g.shelter.h + ' metres high.';
      return { k: k, name: WANT[k], p: p, why: why, lit: l, g: g };
    }).filter(Boolean);
  }
  function low(n) { return n.indexOf('Pitch') === 0 ? 'the tent on ' + n.toLowerCase() : n.charAt(0).toLowerCase() + n.slice(1); }
  function starry(s) { // the next night from this one that grades Dark or Black and has room, looking three weeks ahead
    for (var k = 1; k <= 21; k++) { var t = Object.assign({}, s, { i: s.i + k, pitch: null }); if (t.i + t.nights > D.SKY.length) return null; if (/Black|Dark/.test(grade(night(t.i))) && !(dow(t.i) === 5 && t.nights === 1) && rank(t).length) return t.i; }
    return null;
  }

  function plan(raw) {
    var s = norm(raw), fit = D.PITCHES.filter(function (p) { return fits(p, s.sleep); }), free = fit.filter(function (p) { return isFree(p.n, s); }), pr = price(s), sl = D.SLEEP[s.sleep], A = [];
    var pick = s.pitch ? P[s.pitch] : null, okPick = pick && fits(pick, s.sleep) && isFree(pick.n, s), nights = list(s).map(function (i) { return { i: i, n: night(i), label: label(i), grade: grade(night(i)), verdict: verdict(night(i)) }; });
    var stop = 0; function al(id, text, why, fix) { A.push({ id: id, text: text, why: why, fix: fix || null }); if (/^(grass|size|gone|heads|friday|none|dogs)$/.test(id)) stop++; }
    if (pick && !fits(pick, s.sleep)) {
      var alt = rank(s, 'dark')[0];
      if (s.sleep === 'van') al('grass', 'Pitch ' + pick.n + ' is grass. A campervan needs gravel.', 'rule-fit', alt ? { label: 'Move to pitch ' + alt.n, patch: { pitch: alt.n } } : null);
      else al('size', 'Pitch ' + pick.n + (pick.kind === 'H' ? ' is gravel. Pegs bend in it.' : ' is ' + D.KIND[pick.kind].size + '. A big tent won’t go in.'), 'rule-fit', alt ? { label: 'Move to pitch ' + alt.n, patch: { pitch: alt.n } } : null);
    } else if (pick && !okPick) { var a2 = rank(s, s.want || 'dark')[0]; al('gone', 'Pitch ' + pick.n + ' is taken on ' + list(s).filter(function (i) { return taken(pick.n, i); }).map(function (i) { return label(i); }).join(' and ') + '.', 'rule-free', a2 ? { label: 'Take pitch ' + a2.n, patch: { pitch: a2.n } } : null); }
    if (heads(s) > sl.max) al('heads', cap(word(heads(s))) + ' won’t fit. We allow ' + word(sl.max) + ' to ' + (s.sleep === 'van' ? 'a van' : 'a ' + sl.short) + '.', 'rule-heads', s.sleep === 'small' && heads(s) <= 6 ? { label: 'Bring a big tent instead', patch: { sleep: 'big', pitch: null } } : null);
    if (dow(s.i) === 5 && s.nights === 1) al('friday', 'Friday comes with Saturday.', 'rule-friday', { label: 'Make it two nights', patch: { nights: 2 } });
    if (s.dogs > D.BOOK.dogs) al('dogs', 'Two dogs at most.', 'price-dog', { label: 'Bring two', patch: { dogs: 2 } });
    if (!free.length) al('none', 'Nothing left for a ' + sl.short + ' on those nights.', 'rule-free');
    if (s.eta) { var e = toMin(s.eta); if (e >= toMin(D.BOOK.gate) || e < 360) al('late', 'The gate is shut to engines at ' + D.BOOK.gate + '. You’d be walking the last ' + D.WALK_M + ' metres.', 'rule-gate', { label: 'Aim for 20:00', patch: { eta: '20:00' } }); else if (e < toMin(D.BOOK.inFrom)) al('early', 'The pitch is yours from ' + D.BOOK.inFrom + '. Before that someone may still be folding a tent on it.', 'rule-gate', { label: 'Aim for 14:00', patch: { eta: '14:00' } }); }
    var bright = nights.filter(function (x) { return x.grade === 'Moonlit' || x.grade === 'Half-lit'; });
    if (s.stars && bright.length) { var nx = starry(s); al('moon', 'You asked for stars. ' + cap(bright.length === nights.length ? (nights.length === 1 ? 'that night has' : 'those nights have') : word(bright.length) + ' of those nights ' + (bright.length === 1 ? 'has' : 'have')) + ' a moon in the way.', 'sky-grade', nx !== null ? { label: 'Try ' + label(nx), patch: { i: nx, pitch: null } } : null); }
    if (s.hookup && s.sleep !== 'van') al('cable', 'Hook-ups are on the gravel only, so we’ve left it off the price.', 'price-hookup', { label: 'Go without', patch: { hookup: false } });
    var booked = D.PITCHES.filter(function (p) { return fits(p, s.sleep) && !isFree(p.n, s); }).length;
    var when = list(s), freeLab = weekend(s) ? 'Free that weekend' : s.nights === 1 ? 'Free that night' : 'Free those nights';
    var steps = [
      { t: 'Your nights', d: label(s.i) + (s.nights > 1 ? ' to ' + label(s.i + s.nights) : '') + '. ' + cap(word(s.nights)) + (s.nights === 1 ? ' night.' : ' nights.'), src: 'rule-friday' },
      { t: 'What fits', d: fit.length + ' of 40 pitches take ' + (s.sleep === 'van' ? 'a campervan' : 'a ' + sl.short) + '.', src: 'rule-fit' },
      { t: 'What’s free', d: 'Of those ' + fit.length + ', ' + booked + (booked === 1 ? ' is' : ' are') + ' taken. ' + free.length + ' left.', src: 'rule-free' },
      { t: 'The sky', d: nights[0].grade + ' on the first night. ' + 'Dark by ' + hm(nights[0].n.dark) + '.', src: 'sky-grade' },
      { t: 'The price', d: pr.lines.map(function (l) { return gbp(l.sum); }).join(' + ') + (pr.lines.length > 1 ? ' = ' + gbp(pr.total) : '') + '.', src: pr.lines[0].id },
    ];
    return { state: s, nights: nights, fit: fit, free: free, counts: { fit: fit.length, free: free.length }, price: pr, pick: pick, okPick: !!okPick, alerts: A, blocked: stop > 0, freeLabel: freeLab, summary: free.length + ' of 40 pitches · ' + gbp(pr.nightly) + ' a night', steps: steps, last: s.i + s.nights, party: party(s) };
  }
  // what it's like on that pitch, on those nights
  function facts(n, raw) {
    var s = norm(raw), p = P[n], g = GEO[n], l = lit(p, s), su = sunrise(p, s.i), f = !isFree(n, s) ? 'taken' : fits(p, s.sleep) ? 'free' : 'nofit';
    return { p: p, status: f, kind: D.KIND[p.kind], rows: [
      { k: 'Nearest lit thing', v: l.m + ' m', d: cap(low(l.name)), id: 'map-lit' }, { k: 'Loos', v: g.loos + ' m', d: pl(mins(g.loos), 'minute'), id: 'map-walk' }, { k: 'Water', v: g.tap + ' m', d: cap(g.tapName), id: 'map-walk' },
      { k: 'Slope', v: g.slope.pct + '%', d: g.slope.word + (g.slope.pct >= 1.5 ? '. Head to the ' + g.slope.up : ''), id: 'map-slope' }, { k: 'Wind', v: g.shelter.word, d: g.shelter.word === 'Open' ? 'Nothing upwind that helps' : cap(g.shelter.by) + ', ' + g.shelter.m + ' m upwind', id: 'map-wind' }, { k: 'Door', v: cap(g.door.name), d: 'Sun: ' + su.line.charAt(0).toLowerCase() + su.line.slice(1), id: 'map-door' }], lit: l, g: g, sun: su };
  }

  /* ---------- one sentence ---------- */
  function num(w) { if (!w) return null; w = w.toLowerCase(); if (/^\d+$/.test(w)) return +w; var i = WORDS.indexOf(w); return i > 0 ? i : w === 'a' || w === 'an' ? 1 : null; }
  var NUM = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)', NUMA = '(\\d+|an?|one|two|three|four|five|six)';
  function findDate(t) { // returns {i, weekend, out} or null
    var today = idx(S.today), m, mon = '(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)';
    function mo(x) { x = x.slice(0, 3); for (var i = 0; i < 12; i++) if (MON[i].toLowerCase().slice(0, 3) === x) return i; }
    function mk(d, k) { var x = Date.UTC(2026, k, d); if (new Date(x).getUTCMonth() !== k) return null; return Math.round((x - T0) / DAY); }
    if ((m = new RegExp('(first|second|third|fourth|last) weekend (?:of|in) ' + mon).exec(t))) { var k = mo(m[2]), sats = []; for (var d = 1; d <= 31; d++) { var x = new Date(Date.UTC(2026, k, d)); if (x.getUTCMonth() === k && x.getUTCDay() === 6) sats.push(d); } var w = { first: 0, second: 1, third: 2, fourth: 3, last: sats.length - 1 }[m[1]]; return { i: mk(sats[w], k) - 1, weekend: true, text: m[0] }; }
    if ((m = new RegExp('(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ' + mon + '\\b').exec(t))) return wrap(mk(+m[1], mo(m[2])), m[0]);
    if ((m = new RegExp('\\b' + mon + ' (\\d{1,2})(?:st|nd|rd|th)?\\b').exec(t))) return wrap(mk(+m[2], mo(m[1])), m[0]);
    if (/\btonight\b|\btoday\b/.test(t)) return { i: today, text: 'tonight' };
    if (/\btomorrow\b/.test(t)) return { i: today + 1, text: 'tomorrow' };
    if ((m = /\b(this|next) weekend\b/.exec(t))) { var f = today; while (dow(f) !== 5) f++; return { i: m[1] === 'next' ? f + 7 : f, weekend: true, text: m[0] }; }
    if ((m = /\b(?:(this|next|on) )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(t))) { var want = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(m[2]), g = today; while (dow(g) !== want) g++; if (m[1] === 'next' && g === today) g += 7; return { i: g, text: m[0] }; }
    return null;
    function wrap(i, text) { return i === null ? { i: null, text: text } : { i: i, text: text }; }
  }
  function parseSay(text) {
    var t = ' ' + String(text || '').toLowerCase().replace(/[’']/g, '’').replace(/[,.;!?]/g, ' , ').replace(/\s+/g, ' ') + ' ', patch = {}, got = [], warn = [], m;
    var d = findDate(t);
    if (d) { if (d.i === null || d.i < 0 || d.i >= D.SKY.length) warn.push('“' + d.text.trim() + '” isn’t in the table. We’re selling ' + label(0) + ' to ' + label(D.SKY.length - 1) + '.'); else { patch.i = d.i; got.push({ k: 'Arriving', v: label(d.i) }); if (d.weekend) patch.nights = 2; } }
    if ((m = new RegExp(NUMA + ' nights?\\b').exec(t))) { var n = num(m[1]); if (n > D.BOOK.maxNights) warn.push('Seven nights is the most we sell in one go.'); else patch.nights = n; } else if (/\ba week\b/.test(t)) patch.nights = 7; else if (/\bweekend\b/.test(t) && !patch.nights) patch.nights = 2;
    if (patch.nights) got.push({ k: 'Nights', v: String(patch.nights) });
    // people
    var kids = null, tots = null, ad = null, dogs = null;
    if ((m = new RegExp(NUMA + ' (?:kids?|child(?:ren)?|teenagers?)\\b').exec(t))) kids = num(m[1]); else if (/\b(kids|children)\b/.test(t)) warn.push('How many children? I’ve left them out until you say.');
    if ((m = new RegExp(NUMA + ' (?:toddlers?|bab(?:y|ies)|under ?-?fives?)\\b').exec(t))) tots = num(m[1]);
    if ((m = new RegExp(NUMA + ' (?:small |big |old )?dogs?\\b').exec(t))) dogs = num(m[1]); else if (/\b(the|my|our) dog\b/.test(t)) dogs = 1;
    if ((m = new RegExp(NUM + ' (?:adults?|grown ?-?ups?)\\b').exec(t))) ad = num(m[1]);
    else if ((m = new RegExp(NUM + ' of us\\b').exec(t)) || (m = new RegExp('(?:for|we’re|there are) ' + NUM + '(?= (?:people|,|in|and|with|$)| $)').exec(t)) || (m = new RegExp(NUM + ' people\\b').exec(t)) || (m = new RegExp('family of ' + NUM).exec(t))) {
      ad = num(m[1]); if (kids && /of us|family|people/.test(m[0])) { ad = Math.max(1, ad - kids - (tots || 0)); }
      else if (/family/.test(m[0])) warn.push('Counted as ' + pl(ad, 'adult') + '. Say how many are children and the price drops.');
    } else if (/\b(couple|me and my (wife|husband|partner|mate|friend|sister|brother)|both of us|the two of us)\b/.test(t)) ad = 2; else if (/\b(just me|on my own|by myself|solo)\b/.test(t)) ad = 1;
    if (ad !== null) { if (ad > 6) warn.push('Six people is the most on one pitch. Book two.'); patch.adults = Math.min(ad, 6); got.push({ k: 'Adults', v: String(patch.adults) }); }
    if (kids) { patch.kids = kids; got.push({ k: 'Children', v: String(kids) }); } if (tots) { patch.tots = tots; got.push({ k: 'Under fives', v: String(tots) }); } if (dogs) { patch.dogs = dogs; got.push({ k: 'Dogs', v: String(dogs) }); }
    // what they sleep in
    if (/\b(camper ?van|campervan|van|motorhome)\b/.test(t)) patch.sleep = 'van'; else if ((m = /\b(\d+|two|three|four|five|six|eight)[ -]?(?:person|man|berth)\b/.exec(t))) patch.sleep = num(m[1]) > 3 ? 'big' : 'small'; else if (/\b(big|large|family|bell) tent\b/.test(t)) patch.sleep = 'big'; else if (/\b(small|little|tiny|one|two)? ?tent\b/.test(t)) patch.sleep = 'small';
    if (/\bcaravan\b/.test(t)) warn.push('We don’t take caravans. The lane has a bend.');
    if (patch.sleep) got.push({ k: 'Sleeping in', v: cap(D.SLEEP[patch.sleep].short) });
    // wishes
    if (/\b(quiet|dark|darkest|darker|away from|far from|remote|private|alone)\b/.test(t)) patch.want = 'dark'; else if (/\b(near|close to|by) the (loos?|toilets?)\b/.test(t)) patch.want = 'loos'; else if (/\b(shelter|sheltered|out of the wind|windy)\b/.test(t)) patch.want = 'shelter';
    if (patch.want) got.push({ k: 'Somewhere', v: { dark: 'dark and quiet', loos: 'near the loos', shelter: 'out of the wind' }[patch.want] });
    if (/\b(stars?|stargaz\w*|milky way|meteors?|perseids?|no moon)\b/.test(t)) { patch.stars = true; got.push({ k: 'For', v: 'the stars' }); }
    if ((m = new RegExp(NUMA + ' (?:nets?|bags?) of (?:fire ?wood|wood|logs)').exec(t))) patch.wood = num(m[1]); else if (/\bfirewood\b/.test(t)) patch.wood = 1; if (patch.wood) got.push({ k: 'Firewood', v: pl(patch.wood, 'net') });
    if (/\bhook ?-?up\b|\belectric/.test(t)) { patch.hookup = true; got.push({ k: 'Hook-up', v: 'yes' }); }
    if ((m = /\b(?:arriv\w*|there|get in|turn(?:ing)? up)(?: at| about| around| by)* (\d{1,2})(?:[:.](\d{2}))? ?(am|pm)?\b/.exec(t))) { var h = +m[1]; if (m[3] === 'pm' && h < 12) h += 12; if (!m[3] && h < 12 && h > 0) h += 12; if (h < 24) { patch.eta = hm(h * 60 + +(m[2] || 0)); got.push({ k: 'Turning up', v: patch.eta }); } }
    return { ok: got.length > 0, patch: patch, got: got, warn: warn, missing: [patch.i === undefined ? 'a date' : '', patch.adults === undefined ? 'how many of you' : '', !patch.sleep ? 'what you’re sleeping in' : ''].filter(Boolean) };
  }

  /* ---------- a packing list ---------- */
  function has(line, w) { return new RegExp('(^|[^a-z])' + w.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '(s|es)?($|[^a-z])').test(line); }
  function longest(line, words) { return words.reduce(function (b, w) { return has(line, w) && w.length > b ? w.length : b; }, 0); }
  function parseKit(text) {
    var rows = String(text || '').split(/[\n,;]+/).map(function (x) { return x.replace(/^[\s\-*•·\d.)\]]+/, '').trim(); }).filter(Boolean).map(function (raw) {
      var l = raw.toLowerCase(), hit = null, bad = null, hb = 0, bb = 0;
      D.KIT.forEach(function (k) { var n = longest(l, k.words); if (n > hb) { hb = n; hit = k; } }); D.LEAVE.forEach(function (k) { var n = longest(l, k.words); if (n > bb) { bb = n; bad = k; } });
      if (bad && bb >= hb) return { raw: raw, as: 'leave', id: bad.id, note: 'Leave it. ' + bad.why, href: bad.rule };
      if (hit) { if (hit.ok && !hit.ok.some(function (o) { return l.indexOf(o) > -1; })) return { raw: raw, as: 'half', id: hit.id, note: hit.partial }; return { raw: raw, as: 'got', id: hit.id, note: hit.name }; }
      return { raw: raw, as: 'other', id: null, note: 'Not on our list. Up to you.' };
    });
    var got = {}; rows.forEach(function (r) { if (r.as === 'got' || r.as === 'half') got[r.id] = 1; });
    return { rows: rows, missing: D.KIT.filter(function (k) { return k.need === 'must' && !got[k.id]; }), nice: D.KIT.filter(function (k) { return k.need === 'nice' && !got[k.id]; }), leave: rows.filter(function (r) { return r.as === 'leave'; }) };
  }

  /* ---------- questions, answered from the tables or not at all ---------- */
  function ask(q, raw) {
    var t = ' ' + String(q || '').toLowerCase().replace(/[’']/g, '’').replace(/[,.;!?]/g, ' ').replace(/\s+/g, ' ') + ' ', m, s = norm(raw);
    function R(text, src) { return { text: text, sources: src || [], unknown: false }; }
    if (!t.trim()) return { text: 'Ask me something. A date, a pitch number, a price.', sources: [], unknown: true };
    if ((m = /\bpitch (?:number )?(\d{1,3})\b/.exec(t))) {
      if (!P[m[1]]) return R('There’s no pitch ' + m[1] + '. They stop at 40.', [['field/', 'The field']]);
      var f = facts(+m[1], s), r = f.rows;
      return R('Pitch ' + m[1] + '. ' + f.p.line + ' ' + f.kind.name + ', ' + f.kind.size + '. ' + r[0].v + ' to the nearest light, ' + r[1].v + ' to the loos, ' + r[2].v + ' to water. ' + (f.status === 'taken' ? 'Taken' : f.status === 'nofit' ? 'Free, but it won’t take ' + D.SLEEP[s.sleep].name.toLowerCase() : 'Free') + ' for ' + label(s.i) + '.', [['field/#p-' + m[1], 'Pitch ' + m[1] + ' on the list']]);
    }
    var sky = /\b(moon|dark|sky|stars?|sunset|sunrise|twilight|milky|perseids?|meteors?|eclipse)\b/.test(t), d = findDate(t);
    if (/\beclipse\b/.test(t)) return R('Wednesday 12 August. ' + D.ECLIPSE.pct + '% of the sun goes at ' + D.ECLIPSE.peak + ', low in the west. Proper eclipse glasses, please. Then the Perseids, with no moon.', [['sky/#eclipse', 'The eclipse']]);
    if (/\bperseids?\b/.test(t) && !d) d = { i: idx('2026-08-12'), text: '12 august' };
    if (sky && d && d.i !== null && d.i >= 0 && d.i < D.SKY.length) { var n = night(d.i); return R(label(d.i) + ': ' + grade(n).toLowerCase() + '. Sunset ' + hm(n.set) + '. ' + verdict(n), [['sky/#n-' + iso(d.i), label(d.i) + ' in the table'], ['sky/#rules', 'How we grade it']]); }
    if (d && (d.i === null || d.i < 0 || d.i >= D.SKY.length)) return { text: 'That date isn’t in the table. It runs from ' + label(0) + ' to ' + label(D.SKY.length - 1) + '.', sources: [['sky/#table', 'The table']], unknown: true };
    if (/\b(how much|cost|price|prices|cheap|charge)\b/.test(t)) {
      var ps = parseSay(q); if (ps.patch.adults || ps.patch.sleep) { var st = norm(Object.assign(state0(), { nights: 1 }, ps.patch)), pr = price(st); return R(cap(D.SLEEP[st.sleep].short) + ', ' + party(st) + ', ' + pl(st.nights, 'night') + ': ' + gbp(pr.total) + '. ' + (pr.lines.length > 1 ? pr.lines.map(function (l) { return l.what + ' ' + gbp(l.sum); }).join('. ') + '.' : ''), [['pitches/#' + pr.lines[0].id, 'The price list']]); }
      var hit = D.PRICES.filter(function (p) { return p.what.toLowerCase().split(/[ ,]+/).some(function (w) { return w.length > 2 && has(t, w); }); })[0];
      if (hit) return R(hit.what + ': ' + gbp(hit.cost) + ' ' + hit.per + '. ' + hit.rule, [['pitches/#' + hit.id, 'The price list']]);
      return R('£24 a night for a small tent, £30 for a big one, £32 for a campervan. That’s with two adults.', [['pitches/#prices', 'The price list']]);
    }
    if (/\b(bring|pack|need)\b/.test(t)) {
      var k = D.LEAVE.filter(function (x) { return longest(t, x.words); })[0]; if (k) return R('No ' + k.name.toLowerCase() + ', please. ' + k.why, [[k.rule, 'The rule']]);
      var kk = D.KIT.filter(function (x) { return longest(t, x.words); })[0]; if (kk) return R(kk.name + '. ' + kk.why, [['bring/#k-' + kk.id, 'What to bring']]);
      if (/\bwhat\b/.test(t)) return R('A red torch, one more jumper than you think, a hat and something to lie on. The rest is ordinary camping.', [['bring/', 'What to bring']]);
    }
    var best = null, bs = 0; D.FAQ.forEach(function (x) { var c = 0; x.words.forEach(function (w) { if (has(t, w)) c += w.length; }); if (c > bs) { bs = c; best = x; } });
    if (best) return R(best.a, [best.src]);
    if (d && d.i !== null) { var nn = night(d.i); return R(label(d.i) + ': ' + verdict(nn) + ' ' + plan(Object.assign({}, state0(), { i: d.i, nights: dow(d.i) === 5 ? 2 : 1 })).counts.free + ' small-tent pitches free.', [['sky/#n-' + iso(d.i), 'That night in the table']]); }
    return { text: 'That isn’t in our tables, so I won’t guess. Ring the warden on ' + S.tel + '.', sources: [['find-us/#ring', 'Ring us']], unknown: true };
  }

  function slip(pl0, info) {
    var s = pl0.state, p = pl0.pick, f = p ? facts(p.n, s) : null, late = pl0.alerts.some(function (a) { return a.id === 'late'; });
    return [['Pitch', p ? String(p.n) + ' (' + D.KIND[p.kind].name.toLowerCase() + ')' : 'not picked yet'], ['Name', info.name || 'not given'], ['Arriving', label(s.i) + (s.eta ? ', about ' + s.eta : ', time not given')], ['Leaving', label(pl0.last) + ', by ' + D.BOOK.out], ['Sleeping in', D.SLEEP[s.sleep].name.replace(/^A /, '').replace(/^./, function (c) { return c.toUpperCase(); })], ['Who', pl0.party], ['Car', info.reg || 'not given'], ['Firewood', s.wood ? pl(s.wood, 'net') : 'none'], ['Hook-up', s.hookup && s.sleep === 'van' ? 'yes' : 'no'], ['At the gate', late ? 'Walking in. Leave a red lamp on the pitch.' : 'Driving in before ' + D.BOOK.gate + '.'], ['First night', 'Dark by ' + hm(pl0.nights[0].n.dark) + '. ' + moonLine(pl0.nights[0].n)], ['Nearest light', f ? f.rows[0].v + ', ' + low(f.lit.name) : 'depends on the pitch'], ['To pay', gbp(pl0.price.total)]];
  }

  root.PB = { D: D, P: P, GEO: GEO, idx: idx, iso: iso, dow: dow, dt: dt, label: label, hm: hm, toMin: toMin, span: span, night: night, phase: phase, grade: grade, moonLine: moonLine, moonSvg: moonSvg, verdict: verdict, height: height, state0: state0, norm: norm, taken: taken, isFree: isFree, fits: fits, lit: lit, low: low, price: price, plan: plan, facts: facts, rank: rank, three: three, WANT: WANT, party: party, parseSay: parseSay, findDate: findDate, parseKit: parseKit, ask: ask, slip: slip, word: word, cap: cap, pl: pl, gbp: gbp, MON: MON, DOW: DOW };
})(typeof window !== 'undefined' ? window : globalThis);
