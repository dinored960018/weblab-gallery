// Watching Paint Dry — the one place sums are done.
// Litres, tins and prices (hero bar, calculator, helper, quote, brush-out slip) all come from quote()/need().
// The wet-to-dry colour shift (hero, drying scene, colour pages, finishes) all comes from shade().
// Runs in the browser and in Node (build.mjs, tests). Rule based: no network, no model, nothing guessed.
(function (G) {
  'use strict';
  const D = G.WPD_DATA, R = D.RULES;
  const CREAM = '#f8f0e2', INK = '#1d1a17';

  /* ---------- colour ---------- */
  const rgb = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const unlin = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const lum = (hex) => { const [r, g, b] = rgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function oklab(hex) {
    const [r, g, b] = rgb(hex).map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function fromOklab([L, a, b]) {
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return toHex([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(unlin));
  }
  // The wet-to-dry shift. t = 0 just brushed out, t = 1 dry. Wet paint reads lighter and a touch cleaner.
  function shade(hex, t) {
    t = Math.max(0, Math.min(1, t));
    const [L, a, b] = oklab(hex), k = 1 - t, up = Math.min(R.wetShift, 0.985 - L);
    return fromOklab([L + Math.max(0, up) * k, a * (1 + 0.05 * k), b * (1 + 0.05 * k)]);
  }
  const wet = (hex) => shade(hex, 0);
  // Text that sits on a painted wall: cream or ink, whichever reads. Falls back to white or black.
  function on(hex) { for (const c of [CREAM, INK, '#ffffff', '#000000']) if (contrast(c, hex) >= 4.5) return c; return lum(hex) > 0.18 ? '#000000' : '#ffffff'; }
  const depth = (hex) => { const L = oklab(hex)[0]; return L < R.deepBelow ? 'deep' : L < 0.74 ? 'mid' : 'light'; };
  function tone(hex) { const [, a, b] = oklab(hex), c = Math.hypot(a, b), h = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360; return c < 0.018 ? 'neutral' : (h < 115 || h > 340) ? 'warm' : 'cool'; }
  const chroma = (hex) => { const [, a, b] = oklab(hex); return Math.hypot(a, b); };
  const colour = (no) => D.COLOURS.find((c) => c.no === +no) || null;
  const finish = (id) => D.FINISHES.find((f) => f.id === id) || null;
  // CSS variables for one colour. Set on <html> for the chosen colour, or inline on a band.
  function vars(hex) {
    const o = on(hex), light = o === INK || o === '#000000';
    return { '--wall': hex, '--on': o, '--wet': wet(hex), '--pill': light ? INK : CREAM, '--pill-on': light ? CREAM : INK };
  }
  const varsStyle = (hex) => Object.entries(vars(hex)).map(([k, v]) => k + ':' + v).join(';');

  /* ---------- drying ---------- */
  const clock = (h) => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  // What a brush-out looks like t of the way to touch dry: its colour, how much gloss is left, how far the dry edge has crept.
  function drying(hex, t, hours) {
    t = Math.max(0, Math.min(1, t));
    return { t, colour: shade(hex, t), gloss: +(1 - t).toFixed(3), front: +(t * 100).toFixed(1), ago: clock(t * hours), left: clock((1 - t) * hours), dry: t >= 0.995 };
  }

  /* ---------- how much paint ---------- */
  const money = (v) => '£' + (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, '');
  const pounds = (v) => '£' + (Math.round(v * 100) / 100).toFixed(2);
  const num = (v) => String(+(+v).toFixed(2));
  const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const word = (n) => WORD[n] || String(n);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const plural = (n, s) => word(n) + ' ' + s + (n === 1 ? '' : 's');
  const litre = (v) => num(v) + ' L';
  const room0 = () => Object.assign({}, R.room);

  // Wall area of one room in m². The formula printed on the calculator page is this function.
  function area(r) {
    const walls = 2 * (r.l + r.w) * r.h, minus = r.doors * R.door + r.windows * R.window, ceil = r.ceiling ? r.l * r.w : 0;
    return { walls, minus, ceiling: ceil, net: Math.max(0, walls - minus) + ceil };
  }
  // Litres for one room: area × coats ÷ coverage, rounded up to the next 0.1 L.
  function litres(r) { const f = finish(r.finish) || finish('matt'); return Math.ceil(area(r).net * r.coats / f.cover * 10 - 1e-9) / 10; }
  // The cheapest set of tins that holds at least L litres. Same price: fewer tins wins.
  function tins(finishId, L) {
    const sizes = finish(finishId).tins.slice().sort((a, b) => b[0] - a[0]);
    let best = null;
    (function walk(i, left, picked, price, count) {
      if (left <= 1e-9) { if (!best || price < best.price - 1e-9 || (Math.abs(price - best.price) < 1e-9 && count < best.count)) best = { price, count, picked: picked.slice() }; return; }
      if (i >= sizes.length) return;
      const [size, cost] = sizes[i], max = Math.ceil(left / size - 1e-9);
      for (let n = max; n >= 0; n--) { picked[i] = n; walk(i + 1, left - n * size, picked, price + n * cost, count + n); }
      picked[i] = 0;
    })(0, L, [], 0, 0);
    const list = sizes.map(([size, cost], i) => ({ size, cost, n: best.picked[i] || 0 })).filter((t) => t.n);
    return { list, price: best.price, holds: list.reduce((s, t) => s + t.n * t.size, 0) };
  }
  // "One 5 L tin + one 1 L"
  function tinsText(list, lower) {
    if (!list.length) return lower ? 'no tins' : 'No tins';
    return list.map((t, i) => (i || lower ? word(t.n) : cap(word(t.n))) + ' ' + litre(t.size) + (i ? '' : ' tin' + (t.n === 1 ? '' : 's'))).join(' + ');
  }
  // Everything for one line of paint: a colour in a finish, across one or more rooms.
  function need(rooms, colourNo, finishId) {
    const f = finish(finishId), c = colour(colourNo), parts = rooms.map((r) => ({ room: r, area: area(r), litres: litres(Object.assign({}, r, { finish: finishId })) }));
    const L = Math.round(parts.reduce((s, p) => s + p.area.net * p.room.coats / f.cover, 0) * 1e6) / 1e6, total = Math.ceil(L * 10 - 1e-9) / 10;
    const t = tins(finishId, total), deep = c && depth(c.hex) === 'deep', extra = deep ? Math.round(t.price * R.deep * 100) / 100 : 0;
    return { colour: c, finish: f, parts, litres: total, tins: t.list, tinsText: tinsText(t.list), holds: t.holds, base: t.price, deep, extra, price: t.price + extra };
  }
  // The whole quote: rooms grouped by colour and finish, so two rooms in one colour share tins.
  function quote(rooms) {
    const groups = [];
    rooms.forEach((r) => { let g = groups.find((x) => x.colour === r.colour && x.finish === r.finish); if (!g) groups.push(g = { colour: r.colour, finish: r.finish, rooms: [] }); g.rooms.push(r); });
    const lines = groups.map((g) => need(g.rooms, g.colour, g.finish));
    return { lines, litres: Math.round(lines.reduce((s, l) => s + l.litres, 0) * 10) / 10, total: lines.reduce((s, l) => s + l.price, 0) };
  }
  // One room in the hero bar: "You need 5.7 litres" / "One 5 L tin + one 1 L · £71.50"
  function hero(room, colourNo) { const n = need([room], colourNo, room.finish || 'matt'); return { n, top: 'You need ' + num(n.litres) + ' litre' + (n.litres === 1 ? '' : 's'), big: n.tinsText + ' · ' + pounds(n.price) }; }
  // The arithmetic for one room, written out. Shown under [Why] on every quote line.
  function sum(r, finishId) {
    const a = area(r), f = finish(finishId || r.finish);
    let s = '2 × (' + num(r.l) + ' + ' + num(r.w) + ') × ' + num(r.h) + ' = ' + num(a.walls) + ' m²';
    if (a.minus) s += ', less ' + [r.doors && plural(r.doors, 'door'), r.windows && plural(r.windows, 'window')].filter(Boolean).join(' and ') + ' (' + num(a.minus) + ' m²)';
    if (a.ceiling) s += ', plus the ceiling (' + num(a.ceiling) + ' m²)';
    return s + ' = ' + num(a.net) + ' m². ' + cap(plural(r.coats, 'coat')) + ' at ' + f.cover + ' m² a litre = ' + num(a.net * r.coats / f.cover) + ' L.';
  }

  /* ---------- things worth a second look ---------- */
  const WET_ROOM = /bath|shower|kitchen|utility|wet room|loo|toilet|cloak/i;
  function alerts(r) {
    const out = [], c = colour(r.colour), f = finish(r.finish), a = area(r);
    const add = (id, level, t, why, fix) => out.push({ id, level, t, why, fix: fix || [] });
    const big = Math.max(r.l, r.w);
    if (big >= 100) add('unit', 'stop', num(big) + ' m is longer than the street.', 'That looks like centimetres or millimetres typed as metres.', [['Read it as ' + (big >= 1000 ? 'millimetres' : 'centimetres'), { l: +(r.l / (big >= 1000 ? 1000 : 100)).toFixed(2), w: +(r.w / (big >= 1000 ? 1000 : 100)).toFixed(2), h: r.h >= 100 ? +(r.h / (big >= 1000 ? 1000 : 100)).toFixed(2) : r.h }]]);
    else if (big > 9) add('feet', 'warn', 'A ' + num(r.l) + ' × ' + num(r.w) + ' m room is a village hall.', 'Rooms that size are usually feet typed as metres. ' + num(r.l) + ' ft is ' + num(r.l * 0.3048) + ' m.', [['Convert feet to metres', { l: +(r.l * 0.3048).toFixed(2), w: +(r.w * 0.3048).toFixed(2), h: r.h > 4 ? +(r.h * 0.3048).toFixed(2) : r.h }]]);
    if (big < 100 && r.h > 4 && !(big > 9 && r.h <= 12)) add('ceil', 'stop', 'A ' + num(r.h) + ' m ceiling?', r.h >= 20 && r.h < 40 ? 'That is a cathedral. A slipped decimal point is more likely.' : 'Most ceilings are between 2.3 and 3 m.', [['Make it ' + num(r.h >= 20 ? r.h / 10 : 2.4) + ' m', { h: +(r.h >= 20 ? r.h / 10 : 2.4).toFixed(2) }]]);
    if (r.h > 0 && r.h < 1.8) add('low', 'warn', 'A ' + num(r.h) + ' m ceiling is under head height.', 'Check the height. Most rooms are about 2.4 m.', [['Make it 2.4 m', { h: 2.4 }]]);
    if (a.walls > 0 && a.minus >= a.walls) add('holes', 'stop', 'The doors and windows are bigger than the walls.', 'There is nothing left to paint. Check how many you entered.', [['One door, one window', { doors: 1, windows: 1 }]]);
    if (r.coats === 1 && c && depth(c.hex) === 'deep') add('onecoat', 'warn', 'One coat of ' + c.name + ' will dry patchy.', 'Deep colours need two coats to dry to an even depth.', [['Make it two coats', { coats: 2 }]]);
    else if (r.coats === 1) add('onecoat', 'note', 'One coat rarely covers.', 'The first coat sinks in. The second one is the colour.', [['Make it two coats', { coats: 2 }]]);
    if (r.over === 'dark' && c && depth(c.hex) === 'light' && r.coats < 3) add('overdark', 'warn', 'A light colour over a dark wall needs three coats.', 'Two coats of ' + c.name + ' will let the old colour ghost through.', [['Make it three coats', { coats: 3 }]]);
    if (r.ceiling && (r.finish === 'gloss' || r.finish === 'satin')) add('shiny', 'warn', f.name + ' on a ceiling shows every roller mark.', 'Light rakes across a ceiling. Matt hides what gloss points at.', [['Switch to matt emulsion', { finish: 'matt' }], ['Leave the ceiling out', { ceiling: false }]]);
    if (r.finish === 'matt' && WET_ROOM.test(r.name || '')) add('wetroom', 'note', 'Matt emulsion marks in a ' + (r.name || 'wet room').toLowerCase() + '.', 'Steam and splashes leave tide lines on matt. Eggshell wipes clean.', [['Switch to eggshell', { finish: 'eggshell' }]]);
    if (r.finish === 'masonry' && r.name && !/out|exterior|garden|front|back wall|garage|shed/i.test(r.name)) add('masonry', 'note', 'Masonry paint is for outside walls.', 'Indoors it is rougher and dearer than you need.', [['Switch to matt emulsion', { finish: 'matt' }]]);
    return out;
  }

  /* ---------- reading what people type ---------- */
  const NUMW = { a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, double: 2, three: 3, four: 4, five: 5, six: 6, no: 0, zero: 0 };
  const ROOMS = ['living room', 'sitting room', 'front room', 'dining room', 'box room', 'spare room', 'utility room', 'wet room', 'shower room', 'bedroom', 'lounge', 'kitchen', 'bathroom', 'hallway', 'hall', 'landing', 'study', 'office', 'nursery', 'loft', 'porch', 'cloakroom', 'toilet', 'loo', 'conservatory', 'garage', 'snug', 'playroom', 'stairs', 'utility'];
  const FIN = [['matt', /\bmatt?e?\b|\bemulsion\b/i], ['eggshell', /\begg ?shell\b/i], ['satin', /\bsatin(?:wood)?\b/i], ['gloss', /\bgloss\b/i], ['masonry', /\bmasonry\b/i]];
  const metres = (v, unit) => { unit = (unit || '').toLowerCase(); if (/^(ft|feet|foot|')$/.test(unit)) return v * 0.3048; if (unit === 'cm') return v / 100; if (unit === 'mm') return v / 1000; return v; };
  const N = '(\\d+(?:\\.\\d+)?)', U = '\\s*(mm|cm|metres?|meters?|m\\b|ft|feet|foot|\')?';
  // One clause ("north-facing bedroom 4.2 by 3.6, 2.4 ceilings, two coats of matt") into a room and a list of what was read.
  function readClause(text) {
    let rest = ' ' + text + ' ';
    const got = [], room = {}, take = (re, fn) => { const m = re.exec(rest); if (!m) return null; rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length); if (fn) fn(m); return m; };
    // feet and inches first: 14ft 6 x 12'3
    const fi = "(\\d+(?:\\.\\d+)?)\\s*(?:ft|feet|foot|')\\s*(\\d+)?\\s*(?:in|inches|\")?";
    take(new RegExp(fi + '\\s*(?:x|×|by|\\*)\\s*' + fi + '(?:\\s*(?:x|×|by|\\*)\\s*' + fi + ')?', 'i'), (m) => {
      const v = (a, b) => +((+a + (+b || 0) / 12) * 0.3048).toFixed(2);
      room.l = v(m[1], m[2]); room.w = v(m[3], m[4]); if (m[5]) room.h = v(m[5], m[6]);
      got.push(['Size', num(room.l) + ' × ' + num(room.w) + ' m', 'from feet']);
    });
    if (room.l == null) take(new RegExp(N + U + '\\s*(?:x|×|by|\\*)\\s*' + N + U + '(?:\\s*(?:x|×|by|\\*)\\s*' + N + U + ')?', 'i'), (m) => {
      const u = m[2] || m[4] || m[6];
      room.l = +metres(+m[1], m[2] || u).toFixed(2); room.w = +metres(+m[3], m[4] || u).toFixed(2); if (m[5]) room.h = +metres(+m[5], m[6] || u).toFixed(2);
      got.push(['Size', num(room.l) + ' × ' + num(room.w) + ' m', u && !/^m/i.test(u) ? 'from ' + u : '']);
    });
    take(new RegExp('(?:ceilings?(?:\\s+(?:is|are|of|at|height))?\\s*' + N + U + ')|(?:' + N + U + '\\s*(?:ceilings?|high|tall|height))', 'i'), (m) => { room.h = +metres(+(m[1] || m[3]), m[2] || m[4]).toFixed(2); });
    if (room.h != null) got.push(['Ceiling', num(room.h) + ' m', '']);
    take(/\b(\d+|one|two|three|four|a|a single|a couple of)\s+coats?\b/i, (m) => { room.coats = /^\d+$/.test(m[1]) ? +m[1] : NUMW[m[1].replace(/^a (single|couple of)$/, '$1').split(' ')[0].toLowerCase()] || 1; got.push(['Coats', String(room.coats), '']); });
    take(/\b(\d+|no|one|two|three|four|five|six|a|a couple of)\s+doors?\b/i, (m) => { room.doors = /^\d+$/.test(m[1]) ? +m[1] : NUMW[m[1].split(' ')[1] || m[1].toLowerCase()] ?? 1; got.push(['Doors', String(room.doors), '']); });
    take(/\b(\d+|no|one|two|three|four|five|six|a|a couple of)\s+windows?\b/i, (m) => { room.windows = /^\d+$/.test(m[1]) ? +m[1] : NUMW[m[1].split(' ')[1] || m[1].toLowerCase()] ?? 1; got.push(['Windows', String(room.windows), '']); });
    take(/\b(?:and|plus|with|including|inc\.?)\s+(?:the\s+)?ceiling(?:\s+too)?\b|\bceiling\s+(?:too|as well|included)\b/i, () => { room.ceiling = true; got.push(['Ceiling', 'painted too', '']); });
    take(/\b(?:over|covering|currently|was)\s+(?:a\s+|an\s+|the\s+)?(?:very\s+)?(?:dark|navy|black|red|deep)\b(?:\s+(?:wall|colour|walls|paint))?/i, () => { room.over = 'dark'; got.push(['Going over', 'a dark wall', '']); });
    take(/\b(north|south|east|west)[\s-]*(?:facing|light)\b/i, (m) => { room.facing = m[1].toLowerCase(); got.push(['Light', m[1].toLowerCase() + '-facing', '']); });
    for (const [id, re] of FIN) if (take(re)) { room.finish = id; got.push(['Finish', finish(id).name, '']); break; }
    take(/\b(?:no\.?|number|#)\s*(\d{1,2})\b/i, (m) => { const c = colour(+m[1]); if (c) { room.colour = c.no; got.push(['Colour', 'No. ' + c.no + ' ' + c.name, '']); } });
    if (room.colour == null) for (const c of D.COLOURS) { const re = new RegExp('\\b' + c.name.replace(/[’']/g, "['’]?").replace(/\s+/g, '\\s+') + '\\b', 'i'); if (take(re)) { room.colour = c.no; got.push(['Colour', 'No. ' + c.no + ' ' + c.name, '']); break; } }
    const rm = take(new RegExp("\\b((?:the\\s+)?(?:(?:main|master|front|back|small|big|little|spare|kids'?|children's|guest|downstairs|upstairs|top|second|third)\\s+)?(?:" + ROOMS.join('|') + ')(?:\\s+\\d)?)\\b', 'i'));
    if (rm) { room.name = cap(rm[1].replace(/^the\s+/i, '').trim().toLowerCase()); got.unshift(['Room', room.name, '']); }
    const left = rest.replace(/[^a-z0-9.'’ -]/gi, ' ').split(/\s+/).filter((w) => w && !/^(a|an|the|of|in|is|are|it|its|it's|i|we|my|our|and|with|for|to|at|on|that|has|have|got|need|want|paint|painting|room|rooms|m|metres|meters|please|about|roughly|wide|long|high|by|x|walls?|ceilings?|colour|coats?|in|too|also|then|just|be|will|would|like|doing|do|facing|-|–)$/i.test(w) && !/^[-–.']+$/.test(w));
    return { room, got, left };
  }
  const CLAUSE = /\s*(?:;|\n|(?:\.\s+(?=[A-Z]))|,?\s+(?:and|then|plus)\s+(?=(?:the\s+|a\s+|an\s+|our\s+|my\s+)?(?:(?:main|master|front|back|small|big|little|spare|kids'?|guest|downstairs|upstairs)\s+)?(?:living room|sitting room|front room|dining room|box room|spare room|bedroom|lounge|kitchen|bathroom|hallway|hall|landing|study|office|nursery|loft|porch|cloakroom|toilet|loo)\b))\s*/i;
  // A sentence into rooms. Anything missing is filled from the defaults and marked as assumed.
  function parseSay(text, baseColour) {
    const clauses = String(text || '').split(CLAUSE).map((s) => s.trim()).filter(Boolean), rooms = [], notes = [], steps = [];
    clauses.forEach((cl) => {
      const { room, got, left } = readClause(cl);
      if (room.l == null) { notes.push({ text: cl, why: 'No length and width in this part, so it was not added.' }); return; }
      const full = Object.assign(room0(), { name: 'Room ' + (rooms.length + 1), colour: baseColour }, room), assumed = [];
      if (room.h == null) assumed.push('ceiling 2.4 m'); if (room.coats == null) assumed.push('two coats'); if (room.finish == null) assumed.push('matt emulsion'); if (room.doors == null && room.windows == null) assumed.push('one door, one window');
      rooms.push({ room: full, got, assumed, left, text: cl });
    });
    steps.push(['Split the sentence', clauses.length + ' part' + (clauses.length === 1 ? '' : 's')]);
    steps.push(['Read the measurements', rooms.length ? rooms.map((r) => r.room.name + ' ' + num(r.room.l) + ' × ' + num(r.room.w) + ' × ' + num(r.room.h) + ' m').join('; ') : 'none found']);
    const al = rooms.reduce((s, r) => s + alerts(r.room).length, 0);
    steps.push(['Check for slips', al ? al + ' thing' + (al === 1 ? '' : 's') + ' to look at' : 'nothing odd']);
    const q = quote(rooms.map((r) => r.room));
    steps.push(['Work out the litres', rooms.length ? num(q.litres) + ' L, ' + pounds(q.total) : 'nothing to add up']);
    return { rooms, notes, steps };
  }
  // A pasted list, one room per line. Lines without a length and width are flagged, never guessed.
  function parsePaste(text, baseColour) {
    return String(text || '').split(/\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const { room, got, left } = readClause(line.replace(/^[-*•\d.)\s]+(?=[A-Za-z])/, ''));
      if (room.l == null) return { line, ok: false, why: /\d/.test(line) ? 'One number is not a room. Give length and width.' : 'No measurements on this line.' };
      return { line, ok: true, room: Object.assign(room0(), { name: 'Room', colour: baseColour }, room), got, left };
    });
  }

  /* ---------- three for this room ---------- */
  const ROOM_FINISH = { kitchen: 'eggshell', bathroom: 'eggshell', hall: 'eggshell', bedroom: 'matt', living: 'matt' };
  // Three colours for a room, from the card. Rules only: light direction picks the undertone, mood picks the depth.
  function three(kind, facing, mood, room) {
    const fin = ROOM_FINISH[kind] || 'matt', wantWarm = facing === 'north' || facing === 'east';
    const pool = D.COLOURS.filter((c) => { const t = tone(c.hex); return wantWarm ? t !== 'cool' : t !== 'warm' || chroma(c.hex) < 0.05; });
    const byL = (c) => oklab(c.hex)[0];
    const pick = (lo, hi, score) => pool.filter((c) => byL(c) >= lo && byL(c) < hi).sort((a, b) => score(b) - score(a))[0];
    const near = (k) => (c) => -Math.abs(chroma(c.hex) - k);
    const sc = mood === 'bold' ? (c) => chroma(c.hex) : mood === 'cosy' ? near(0.08) : near(0.035);
    const picks = [[0.8, 1.01, 'The safe one'], [0.55, 0.8, 'The one in the middle'], [0.28, 0.55, 'The brave one']].map(([lo, hi, label]) => ({ label, c: pick(lo, hi, sc) || pool[0] }));
    const light = wantWarm ? cap(facing) + ' light is cool and flat, so every one of these has warmth in it.' : cap(facing) + ' light is warm, so these stay level instead of going yellow.';
    return picks.map(({ label, c }) => {
      const r = Object.assign({}, room, { finish: fin, colour: c.no }), n = need([r], c.no, fin), d = depth(c.hex);
      const why = [light, d === 'light' ? 'Light enough to forgive a small room.' : d === 'mid' ? 'Enough colour to notice, not enough to regret.' : 'Deep colours make a room feel smaller and better. They cost 12% more in pigment.', fin === 'eggshell' ? 'Eggshell, because this room gets wiped.' : 'Matt, because nothing here needs wiping.'];
      return { label, colour: c, finish: n.finish, need: n, why };
    });
  }

  /* ---------- the helper ---------- */
  const TEL = D.SITE.tel;
  const UNSURE = 'That is not in the shop’s tables, so I won’t guess. Ring ' + TEL + ' or ask at the counter.';
  function answer(text, ctx) {
    const q = String(text || '').trim(), s = q.toLowerCase(), cur = colour((ctx && ctx.colour) || D.DEFAULT_COLOUR);
    const A = (t, links, go) => ({ t, links: links || [], go: go || null, known: true });
    if (!q) return { t: 'Ask about a colour, a finish, a room size, drying times, delivery or opening hours.', links: [], known: false };
    if (/\b(are you|is this|is it)\b.*\b(ai|a robot|a bot|real|human|person|machine)\b|\bwho am i talking\b/.test(s)) return A('Neither a person nor artificial intelligence. I am a set of rules that looks things up in this shop’s tables. When something is not in them, I say so.', [['faq/#about-helper', 'About the helper']]);
    if (/\b(nursery|baby|pregnan|asthma|allerg|fumes?|voc|toxic|lead|safe|pets?|cat|dog|eczema)\b/.test(s) && !/\d\s*(x|by|×)\s*\d/.test(s)) return { t: 'Safety questions deserve the data sheet, not a guess from me. Ring ' + TEL + ' and we will read you the sheet for the exact tin.', links: [['visit/', 'Visit the shop']], known: false };
    // a room with measurements: do the sum
    const rd = readClause(q);
    if (rd.room.l != null) {
      const r = Object.assign(room0(), { colour: cur.no }, rd.room), c = colour(r.colour), n = need([r], r.colour, r.finish), al = alerts(Object.assign({ name: rd.room.name || '' }, r));
      let t = (rd.room.name ? 'A ' + rd.room.name.toLowerCase() : 'A room') + ' of ' + num(r.l) + ' × ' + num(r.w) + ' m with a ' + num(r.h) + ' m ceiling is ' + num(n.parts[0].area.net) + ' m² to paint' + (n.parts[0].area.minus ? ', less ' + [r.doors && plural(r.doors, 'door'), r.windows && plural(r.windows, 'window')].filter(Boolean).join(' and ') : '') + '. ' + cap(plural(r.coats, 'coat')) + ' of ' + n.finish.name.toLowerCase() + ' is ' + num(n.litres) + ' litres: ' + tinsText(n.tins, true) + ', ' + pounds(n.price) + ' in ' + c.name + '.';
      if (al.length) t += ' One thing first: ' + al[0].t + ' ' + al[0].why;
      return A(t, [['how-much/#formula', 'The sum'], ['finishes/#f-' + n.finish.id, n.finish.name + ' in the table']], ['how-much/', 'Open the calculator']);
    }
    const fin = (FIN.find(([, re]) => re.test(s)) || [])[0], f = fin && finish(fin);
    const named = D.COLOURS.find((c) => s.includes(c.name.toLowerCase().replace(/’/g, "'")) || s.includes(c.name.toLowerCase())) || ((/\b(?:no\.?|number|#)\s*(\d{1,2})\b/.exec(s) || [])[1] && colour(+/\b(?:no\.?|number|#)\s*(\d{1,2})\b/.exec(s)[1]));
    const tinLine = (x) => x.tins.map(([l, p]) => litre(l) + ' ' + pounds(p)).join(', ');
    if (/\b(brush[\s-]?outs?|samples?|testers?|sample pots?|swatch(?:es)?)\b/.test(s)) return A('A brush-out is two coats of the real mix on an A5 card, dried, ' + money(R.brushOut.price) + ' each, up to ' + word(R.brushOut.max) + ' an order. The ' + money(R.brushOut.price) + ' comes off your first tin of that colour. We don’t sell tester pots: wet paint in a pot tells you nothing.', [['brush-outs/#price', 'Brush-out price']], ['brush-outs/', 'Order a brush-out']);
    if (/\bmatch(?:ing|ed)?\b|\bcopy\b|\bsame colour as\b/.test(s)) return A('Bring anything flat and at least the size of a 10p: a chip of old paint, a tile, a cushion. We scan it, mix it, brush it out and compare when dry. ' + money(R.match.price) + ' a match, free if you buy ' + litre(R.match.freeFrom) + ' or more. In by ' + R.match.cutoff + ', ready the same day. Not from a phone screen.', [['matching/#need', 'What we need']], ['matching/', 'Colour matching']);
    if (/\b(deliver(?:y|ed)?|post(?:ed|age)?|courier|ship(?:ping)?|collect(?:ion)?|pick ?up|click and collect)\b/.test(s)) return A('Within ' + word(R.delivery.localMiles) + ' miles: ' + pounds(R.delivery.local) + ', free over ' + money(R.delivery.localFree) + '. Mainland courier: ' + pounds(R.delivery.courier) + ', free over ' + money(R.delivery.courierFree) + '. Collection is free. Order by ' + R.delivery.cutoff + ' and it is mixed, brushed out and dry for the next morning.', [['delivery/#prices', 'Delivery prices']], ['delivery/', 'Delivery and collection']);
    if (/\b(open|opening|hours|close|closing|shut|sunday|saturday|bank holiday|today|tomorrow)\b/.test(s)) return A(D.SITE.hours.map(([d, h]) => d + ' ' + h).join('. ') + '.', [['visit/#hours', 'Opening hours']], ['visit/', 'Visit the shop']);
    if (/\b(where|address|find you|park(?:ing)?|directions|postcode|located)\b/.test(s)) return A(D.SITE.addr.join(', ') + '. Two parking bays outside for loading, and the car park behind the bakery is free for an hour.', [['visit/#map', 'The map']], ['visit/', 'Visit the shop']);
    if (/\b(return|refund|money back|wrong colour|take it back|exchange)\b/.test(s)) return A('We keep a dry brush-out of every tin we mix. If your dry wall does not match it, we remix or refund. If it matches, a mixed tin is yours.', [['terms/#returns', 'Returns']]);
    if (/\b(deep|dark|darker|strong|bold)\b.*\b(colours?|shades?|paints?)\b.*\b(dear|dearer|cost|costs|more|price|pricier|expensive|extra)\b|\bpigment\b/.test(s)) return A('Yes, by ' + R.deep * 100 + '%. Deep colours carry more pigment, so a 5 L tin of matt at ' + pounds(finish('matt').tins[finish('matt').tins.length - 1][1]) + ' becomes ' + pounds(Math.round(finish('matt').tins[finish('matt').tins.length - 1][1] * (1 + R.deep) * 100) / 100) + '. The calculator adds it for you.', [['how-much/#formula', 'The sum']]);
    if (/\b(what|which)\s+colours?\s+(should|would|shall|do you|goes|go|suits?|works?)\b|\b(recommend|suggest)\b.*\bcolours?\b/.test(s) && !/\b(boat|car|bike|shed|fence|caravan)\b/.test(s)) return A('Choosing is yours, and I have no taste to lend. What I can do by rule: give the room and which way it faces, and the colour card puts three side by side.', [['colours/#three', 'Three for your room']], ['colours/#three', 'Pick three']);
    if (/\b(why|how come)\b.*\b(lighter|darker|different|change)\b|\bwet\b.*\b(lighter|darker|colour|look)\b|\b(dries?|dry)\s+(darker|lighter)\b|\btwo shades\b/.test(s)) return A('Wet paint is full of water, which scatters light. As it dries the pigment packs down and the colour deepens, about two shades for emulsion. That is why we brush out every mix and wait.', [['finishes/#drying', 'Wet against dry']]);
    if (/\b(dry|dries|drying|recoat|second coat|touch dry|how long|cure)\b/.test(s)) {
      if (f) return A(f.name + ': touch dry in ' + f.touch + ' hours, second coat after ' + f.recoat + ', fully hard in ' + f.hard + '.', [['finishes/#f-' + f.id, f.name + ' in the table']]);
      return A(D.FINISHES.map((x) => x.short + ' ' + x.touch + ' h touch dry, ' + x.recoat + ' h recoat').join('. ') + '.', [['finishes/#table', 'The finishes table']]);
    }
    if (/\b(cover(?:s|age)?|how far|square met|m2|m²|per litre)\b/.test(s)) {
      if (f) return A('A litre of ' + f.name.toLowerCase() + ' covers ' + f.cover + ' m² in one coat.', [['finishes/#f-' + f.id, f.name + ' in the table']]);
      return A(D.FINISHES.map((x) => x.short + ' ' + x.cover + ' m²').join(', ') + ' per litre, per coat.', [['finishes/#table', 'The finishes table']]);
    }
    if (/\b(which|what)\s+(finish|paint|sheen)\b|\b(bathroom|kitchen|ceiling|front door|skirting|woodwork|radiator|outside|exterior|render|hallway)\b/.test(s) && !named) {
      const pick = /bath|kitchen|hall|shower/.test(s) ? 'eggshell' : /ceiling|bedroom|living|lounge/.test(s) ? 'matt' : /skirting|woodwork|window frame|inside door|banister/.test(s) ? 'satin' : /front door|railing|gate/.test(s) ? 'gloss' : /outside|exterior|render|brick|pebbledash|masonry/.test(s) ? 'masonry' : null;
      if (pick) { const x = finish(pick); return A(x.name + '. ' + x.where + '. ' + x.say + ' Tins: ' + tinLine(x) + '.', [['finishes/#f-' + x.id, x.name + ' in the table']]); }
      if (/radiator/.test(s)) return { t: 'Radiator paint is not on our shelves or in my tables. ' + UNSURE, links: [], known: false };
    }
    if (named) {
      const d = depth(named.hex), tn = tone(named.hex), n = need([room0()], named.no, 'matt');
      return A('No. ' + named.no + ' ' + named.name + ' is a ' + d + ', ' + tn + ' ' + named.family.toLowerCase().replace(/s$/, '') + '. ' + named.line + ' A 4.2 × 3.6 m room takes ' + tinsText(n.tins, true) + ' of matt, ' + pounds(n.price) + (n.deep ? ' including 12% for the extra pigment' : '') + '.', [['colour/?c=' + named.no, 'No. ' + named.no + ' on the card']], ['colour/?c=' + named.no, 'See ' + named.name]);
    }
    if (/\b(price|prices|cost|costs|how much|pounds|£|cheap|dear|expensive)\b/.test(s)) {
      if (f) return A(f.name + ': ' + tinLine(f) + '. Deep colours are 12% more.', [['finishes/#f-' + f.id, f.name + ' in the table']]);
      if (/\b(room|wall|walls|paint do i)\b/.test(s)) return { t: 'Give me the length and width, for example “4.2 by 3.6, 2.4 ceilings”, and I will do the sum.', links: [['how-much/#formula', 'The sum']], known: false };
      return A('Matt emulsion: ' + tinLine(finish('matt')) + '. Eggshell: ' + tinLine(finish('eggshell')) + '. Deep colours are 12% more.', [['finishes/#table', 'The finishes table']]);
    }
    if (/\bhow many\s+colours?\b|\bwhat\s+colours\s+(do|have|are)\b|\bcolour card\b|\bcolours do you\b/.test(s)) return A('Forty-eight, in eight families of six, plus anything we match.', [['colours/', 'The colour card']], ['colours/', 'The colour card']);
    if (/\b(finish|finishes|sheen|matt|eggshell|satin|gloss|masonry)\b/.test(s)) { if (f) return A(f.name + '. ' + f.where + '. Not for: ' + f.avoid.toLowerCase() + ' ' + f.cover + ' m² a litre, touch dry in ' + f.touch + ' hours. Tins: ' + tinLine(f) + '.', [['finishes/#f-' + f.id, f.name + ' in the table']]); return A('Five: ' + D.FINISHES.map((x) => x.name.toLowerCase()).join(', ') + '.', [['finishes/#table', 'The finishes table']]); }
    if (/\b(roller|brush|brushes|tape|dust ?sheet|filler|tray|sandpaper|sundries|tools)\b/.test(s)) { const hit = D.SUNDRIES.find(([n]) => s.split(/\W+/).some((w) => w.length > 3 && n.toLowerCase().includes(w))); if (hit) return A(hit[0] + ': ' + (hit[2] ? pounds(hit[2]) : 'free') + '. ' + hit[1], [['delivery/#sundries', 'Tools and sundries']]); return A('Rollers, brushes, tape, dust sheets and filler are on the delivery page with prices.', [['delivery/#sundries', 'Tools and sundries']]); }
    if (/\b(phone|ring|call|email|contact|speak|talk to)\b/.test(s)) return A('Ring ' + TEL + ' or write to ' + D.SITE.mail + '. ' + D.SITE.hoursShort + '.', [['visit/#hours', 'Opening hours']]);
    return { t: UNSURE, links: [['faq/', 'Questions']], known: false };
  }

  G.WPD = { CREAM, INK, rgb, lum, contrast, oklab, shade, wet, on, depth, tone, chroma, colour, finish, vars, varsStyle, clock, drying, money, pounds, num, word, cap, plural, litre, room0, area, litres, tins, tinsText, need, quote, hero, sum, alerts, readClause, parseSay, parsePaste, three, answer, UNSURE };
})(typeof globalThis !== 'undefined' ? globalThis : window);
