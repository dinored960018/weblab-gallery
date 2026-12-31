// Board Meeting — the board engine. One set of sums for the pages, the helper, the build and the tests.
// Rule based: every answer is read from the tables in data.mjs. Nothing is guessed.
(function (root) {
  'use strict';
  const D = root.BM_DATA, R = D.RULES, K = D.KINDS;
  const byId = {}; D.CHEESES.forEach((c) => { byId[c.id] = c; });
  const SOFT = { fresh: 1, bloomy: 1, washed: 1, blue: 1 };
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, a: 1, an: 1 };
  const NW = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty';
  const ORD = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];

  const round10 = (g) => Math.round(g / 10) * 10;
  const money = (p) => '£' + (p / 100).toFixed(2);
  const pounds = (p) => '£' + Math.round(p / 100);
  const num = (t) => (t in NUM ? NUM[t] : parseInt(t, 10));
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  const clock = (mins) => { const m = ((mins % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const toMins = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 1200; };

  // Pregnancy: how we read the NHS list. Hard cheese is fine, pasteurised or not. Pasteurised semi-hard is fine.
  // Fresh pasteurised cheese without a rind is fine. Soft cheese with a white or washed rind, and soft blue, are ones to skip.
  function pregOk(c) {
    if (c.kind === 'hard' || c.kind === 'aged') return true;
    if (c.kind === 'semi') return !c.raw;
    if (c.kind === 'fresh') return !c.raw;
    return false;
  }
  const isSoft = (c) => !!SOFT[c.kind];

  function state0() { return { n: 6, when: 'after', time: '20:00', k: 'auto', style: 'crowd', apologies: { pregnant: 0, veg: 0, noblue: false, nogoat: false }, swaps: {}, aob: { crackers: false, chutney: false, pears: false } }; }
  function norm(s) {
    const z = state0(); s = s || {};
    const n = Math.round(+s.n); z.n = n >= 1 ? Math.min(R.maxHeads, n) : (s.n === undefined ? z.n : 1);
    if (R.perHead[s.when]) z.when = s.when;
    if (/^\d{1,2}:\d{2}$/.test(s.time || '')) z.time = s.time.padStart(5, '0');
    if (s.k === 3 || s.k === 5 || s.k === 7) z.k = s.k; else if (/^[357]$/.test(String(s.k))) z.k = +s.k;
    if (s.style === 'cheapest' || s.style === 'bold') z.style = s.style;
    const a = s.apologies || {};
    z.apologies.pregnant = Math.max(0, Math.min(z.n, Math.round(+a.pregnant) || 0));
    z.apologies.veg = Math.max(0, Math.min(z.n, Math.round(+a.veg) || 0));
    z.apologies.noblue = !!a.noblue; z.apologies.nogoat = !!a.nogoat;
    Object.keys(s.swaps || {}).forEach((k) => { if (byId[k] && byId[s.swaps[k]]) z.swaps[k] = s.swaps[k]; });
    D.AOB.forEach((x) => { z.aob[x.id] = !!(s.aob && s.aob[x.id]); });
    return z;
  }

  function linePrice(c, grams) { return Math.round(grams * c.p / 100); }

  // Choose one cheese for a place on the agenda.
  function pick(slot, s, used) {
    const A = s.apologies;
    const ok = (c) => !used[c.id] && !(A.veg && c.rennet !== 'veg') && !(A.nogoat && c.milk === 'goat') && !(A.pregnant && isSoft(c) && c.raw) && !(A.noblue && c.kind === 'blue');
    let c = D.SLOTS[slot].map((id) => byId[id]).filter(ok), fallback = false;
    if (!c.length) { // nobody on the list fits: take the allowed cheese closest in strength to what this place expects
      fallback = true; const want = R.slotStrength[slot];
      const all = D.CHEESES.filter(ok).filter((x) => slot === 'blue' || x.kind !== 'blue'), fresh = all.filter((x) => (s._kinds || []).indexOf(x.kind) < 0);
      c = (fresh.length ? fresh : all).sort((x, y) => Math.abs(x.strength - want) - Math.abs(y.strength - want));
      c = c.slice(0, 1);
    }
    if (!c.length) return null;
    let chosen = c[0];
    if (s.style === 'bold') chosen = c[c.length - 1];
    if (s.style === 'cheapest') chosen = c.slice().sort((x, y) => linePrice(x, R.minCut[x.kind]) - linePrice(y, R.minCut[y.kind]))[0];
    used[chosen.id] = 1;
    return { cheese: chosen, slot: slot, fallback: fallback };
  }

  function plan(input) {
    const s = norm(input), A = s.apologies, ph = R.perHead[s.when], eat = s.n * ph.use;
    const auto = R.count.find((r) => s.n <= r.max).k, k = s.k === 'auto' ? (s.style === 'cheapest' ? 3 : auto) : s.k;
    let slots = R.templates[k].slice();
    const changes = []; // what the apologies did to the template
    if (A.noblue) { slots[slots.length - 1] = 'finish'; changes.push({ rule: 'noblue', text: 'No blue: the last place goes to the strongest hard cheese instead.' }); }
    let picks, need = Math.floor(k / 2) + 1, safe = 0;
    const run = () => { const used = {}; s._kinds = slots; picks = slots.map((sl) => pick(sl, s, used)).filter(Boolean); safe = picks.filter((p) => pregOk(p.cheese)).length; };
    run();
    if (A.pregnant) { // more than half the board must be cheese a pregnant guest can eat
      const order = [['washed', 'aged'], ['bloomy', 'semi'], ['fresh', 'semi']];
      for (let i = 0; i < order.length && safe < need; i++) {
        const at = slots.indexOf(order[i][0]); if (at < 0) continue;
        if (pregOk(picks[at].cheese)) continue;
        const was = K[picks[at].cheese.kind].label.toLowerCase(); slots[at] = order[i][1]; run();
        changes.push({ rule: 'pregnant', text: 'Pregnant guest: the ' + was + ' place goes to ' + picks[at].cheese.name + ', which she can eat.' });
      }
    }
    if (A.veg) changes.push({ rule: 'veg', text: 'Vegetarian at the table: every cheese uses vegetarian rennet.' });
    if (A.nogoat) changes.push({ rule: 'nogoat', text: 'No goat: goat’s milk cheeses are left off.' });

    // swaps the customer made by hand
    const onBoard = {}; picks.forEach((p) => { onBoard[p.cheese.id] = 1; });
    picks.forEach((p) => {
      const to = s.swaps[p.cheese.id];
      if (to && byId[to] && !onBoard[to]) { delete onBoard[p.cheese.id]; onBoard[to] = 1; p.auto = p.cheese; p.cheese = byId[to]; p.swapped = true; }
    });

    // agenda: mild to strong, blue last
    picks.forEach((p, i) => { p.i = i; });
    picks.sort((a, b) => ((a.cheese.kind === 'blue') - (b.cheese.kind === 'blue')) || (a.cheese.strength - b.cheese.strength) || (K[a.cheese.kind].slot - K[b.cheese.kind].slot) || (a.i - b.i));

    const sum = picks.reduce((t, p) => t + R.share[p.cheese.kind], 0), serve = toMins(s.time);
    let grams = 0, price = 0;
    const lines = picks.map((p, i) => {
      const c = p.cheese, w = R.share[c.kind], want = eat * w / sum, min = R.minCut[c.kind], g = Math.max(min, round10(want)), pr = linePrice(c, g), mins = R.minutes[c.kind];
      grams += g; price += pr;
      const why = [];
      why.push({ text: D.SLOT_WHY[p.swapped ? (c.kind === 'blue' ? 'blue' : c.kind) : p.slot] || D.SLOT_WHY[c.kind], rule: 'rule-order' });
      if (p.swapped) why.push({ text: 'Your swap, in place of ' + p.auto.name + '.', rule: '' });
      else if (p.fallback) why.push({ text: 'Nothing on our usual list fits the apologies, so this is the closest in strength.', rule: 'rule-apologies' });
      else if (s.style === 'bold') why.push({ text: 'The bolder choice for this place.', rule: '' });
      else if (s.style === 'cheapest') why.push({ text: 'The cheapest cheese that fits this place.', rule: '' });
      if (A.veg && c.rennet === 'veg') why.push({ text: 'Vegetarian rennet, as minuted.', rule: 'rule-apologies' });
      why.push({ text: Math.round(w / sum * 100) + '% of ' + eat + ' g is ' + Math.round(want) + ' g. ' + (g === min && round10(want) < min ? 'Our smallest ' + K[c.kind].label.toLowerCase() + ' cut is ' + min + ' g, so ' + min + ' g.' : 'Rounded to ' + g + ' g.'), rule: 'rule-cuts' });
      why.push({ text: 'Out of the fridge ' + mins + ' minutes before: ' + clock(serve - mins) + ' for ' + s.time + '.', rule: 'rule-minutes' });
      return { item: i + 1, id: c.id, cheese: c, slot: p.slot, swapped: !!p.swapped, autoId: p.auto ? p.auto.id : c.id, grams: g, want: Math.round(want), atMin: g === min && round10(want) < min, price: pr, minutes: mins, out: clock(serve - mins), skip: A.pregnant > 0 && !pregOk(c), why: why };
    });

    const aob = D.AOB.filter((x) => s.aob[x.id]).map((x) => { const q = Math.ceil(s.n / x.per); const u = q === 1 ? x.unit : x.units; return { id: x.id, name: x.name, qty: q, unit: u, label: x.id === 'pears' ? q + ' ' + u : q + ' ' + u + ' ' + x.name.toLowerCase(), price: q * x.p, why: x.why }; });
    const aobPrice = aob.reduce((t, x) => t + x.price, 0), left = Math.max(0, grams - eat);
    const first = lines.slice().sort((a, b) => b.minutes - a.minutes)[0];

    // alerts: things worth a second look, each with the reason and a one-press fix where there is one
    const alerts = [], unswap = (id) => { const sw = Object.assign({}, s.swaps); Object.keys(sw).forEach((f) => { if (sw[f] === id) delete sw[f]; }); return { swaps: sw }; };
    lines.forEach((l) => {
      const c = l.cheese, back = l.swapped ? byId[l.autoId] : null;
      if (A.pregnant && isSoft(c) && c.raw) alerts.push({ id: 'raw-' + c.id, level: 'warn', title: c.name + ' is soft and unpasteurised.', why: 'One of your guests is pregnant. The NHS list says to skip soft unpasteurised cheese.', fix: back ? { label: 'Put ' + back.name + ' back', patch: unswap(c.id) } : null, rule: 'rule-apologies' });
      if (A.veg && c.rennet !== 'veg') alerts.push({ id: 'veg-' + c.id, level: 'warn', title: c.name + ' is made with animal rennet.', why: 'You have a vegetarian at the table.', fix: back ? { label: 'Put ' + back.name + ' back', patch: unswap(c.id) } : null, rule: 'rule-apologies' });
      if (A.noblue && c.kind === 'blue') alerts.push({ id: 'blue-' + c.id, level: 'warn', title: c.name + ' is a blue.', why: 'The apologies say no blue.', fix: back ? { label: 'Put ' + back.name + ' back', patch: unswap(c.id) } : null, rule: 'rule-apologies' });
      if (A.nogoat && c.milk === 'goat') alerts.push({ id: 'goat-' + c.id, level: 'warn', title: c.name + ' is goat’s milk.', why: 'The apologies say no goat.', fix: back ? { label: 'Put ' + back.name + ' back', patch: unswap(c.id) } : null, rule: 'rule-apologies' });
    });
    const strong = lines.filter((l) => l.cheese.strength >= R.strongFrom);
    if (strong.length > lines.length / 2) {
      const sw = strong.filter((l) => l.swapped && byId[l.autoId].strength < R.strongFrom).pop();
      alerts.push({ id: 'strong', level: 'warn', title: ORD[strong.length - 1][0].toUpperCase() + ORD[strong.length - 1].slice(1) + ' of ' + ORD[lines.length - 1] + ' are strong.', why: 'More than half the board is strength ' + R.strongFrom + ' or over. The mild ones will be shouted down.', fix: sw ? { label: 'Put ' + byId[sw.autoId].name + ' back', patch: unswap(sw.id) } : null, rule: 'rule-order' });
    }
    if (s.n > R.talkHeads) alerts.push({ id: 'crowd', level: 'warn', title: s.n + ' is a lot of people.', why: 'Past ' + R.talkHeads + ' we cut whole cheeses, not wedges. Ring the shop and we will plan it with you.', fix: null, rule: 'rule-count' });
    if (grams >= eat * 2) {
      if (k > 3) { const small = plan(Object.assign({}, s, { k: 3, swaps: {} })); alerts.push({ id: 'leftover', level: 'note', title: grams + ' g for a table that eats about ' + eat + ' g.', why: plural(lines.length, 'cheese') + ' at our smallest cut. You will take about ' + left + ' g home.', fix: { label: 'Make it three cheeses, ' + small.grams + ' g', patch: { k: 3 } }, rule: 'rule-cuts' }); }
      else alerts.push({ id: 'leftover', level: 'note', title: 'About ' + left + ' g will be left over.', why: 'Three cheeses at our smallest cut is ' + grams + ' g. The table eats about ' + eat + ' g.', fix: null, rule: 'rule-cuts' });
    }

    // the working, step by step
    const steps = [
      { label: 'Attendees', text: plural(s.n, 'person', 'people') + ', ' + ph.short + '.', rule: 'rule-per-head' },
      { label: 'Appetite', text: s.n + ' × ' + ph.use + ' g = ' + eat + ' g. (' + ph.label + ': ' + ph.lo + ' to ' + ph.hi + ' g a head.)', rule: 'rule-per-head' },
      { label: 'How many', text: (s.k === 'auto' ? (s.style === 'cheapest' ? 'Cheapest board: three cheeses.' : R.count.find((r) => s.n <= r.max).who + ' people get ' + ORD[k - 1] + ' cheeses.') : 'You asked for ' + ORD[k - 1] + '.') + ' Always an odd number.', rule: 'rule-count' },
      { label: 'Agenda', text: lines.map((l) => l.cheese.name).join(' → ') + '. Mild to strong' + (lines[lines.length - 1].cheese.kind === 'blue' ? ', blue last.' : '.'), rule: 'rule-order' },
      { label: 'Apologies', text: changes.length ? changes.map((c) => c.text).join(' ') : 'None received.', rule: 'rule-apologies' },
      { label: 'Cuts', text: lines.map((l) => l.grams).join(' + ') + ' = ' + grams + ' g.' + (left ? ' About ' + left + ' g more than the table eats, because of our smallest cut.' : ''), rule: 'rule-cuts' },
      { label: 'Minutes', text: 'First out of the fridge: ' + first.cheese.name + ' at ' + first.out + ', for ' + s.time + '.', rule: 'rule-minutes' },
      { label: 'Price', text: lines.map((l) => money(l.price)).join(' + ') + ' = ' + money(price) + '.', rule: 'rule-price' },
    ];

    return { state: s, k: k, autoK: auto, eat: eat, perHead: ph, lines: lines, grams: grams, left: left, price: price, aob: aob, aobPrice: aobPrice, total: price + aobPrice, alerts: alerts, steps: steps, changes: changes, safe: lines.filter((l) => !l.skip).length,
      summary: plural(lines.length, 'cheese') + ' · ' + grams + ' g · ' + pounds(price) };
  }

  // Three boards for the same meeting: cheapest, crowd-pleaser, bold.
  function three(input) {
    const s = norm(input); s.swaps = {}; s.k = 'auto';
    return [
      { id: 'cheapest', name: 'Cheapest', why: 'Three cheeses, the least expensive that fits each place. Still covers the table.', plan: plan(Object.assign({}, s, { style: 'cheapest' })) },
      { id: 'crowd', name: 'Crowd-pleaser', why: 'The ones nobody argues with. This is the board we cut most.', plan: plan(Object.assign({}, s, { style: 'crowd' })) },
      { id: 'bold', name: 'Adventurous', why: 'The bolder cheese in every place where there is one.', plan: plan(Object.assign({}, s, { style: 'bold' })) },
    ];
  }

  /* ---------- reading a sentence ---------- */
  const N = '(\\d{1,2}|' + NW + ')';
  function readTime(t) {
    let m = new RegExp('\\bhalf (?:past )?(\\d{1,2}|' + NW + ')\\b').exec(t);
    if (m) { let h = num(m[1]); if (h >= 1 && h <= 11) h += 12; return { time: clock(h * 60 + 30), raw: m[0], guess: num(m[1]) <= 11 }; }
    m = /\b(?:at |for |by )?(\d{1,2})[:.](\d{2})\s*(am|pm)?\b/.exec(t);
    if (m && +m[1] < 24 && +m[2] < 60) { let h = +m[1]; const assumed = !m[3] && h >= 1 && h <= 11; if (m[3] === 'pm' && h < 12) h += 12; else if (assumed) h += 12; return { time: clock(h * 60 + +m[2]), raw: m[0], guess: assumed }; }
    m = /\b(?:at |for |by )?(\d{1,2})\s*(am|pm)\b/.exec(t);
    if (m && +m[1] >= 1 && +m[1] <= 12) { let h = +m[1] % 12; if (m[2] === 'pm') h += 12; return { time: clock(h * 60), raw: m[0], guess: false }; }
    m = new RegExp('\\b(?:at|by) (\\d{1,2}|' + NW + ')(?: o.?clock)?\\b').exec(t);
    if (m) { let h = num(m[1]); if (h >= 1 && h <= 11) return { time: clock((h + 12) * 60), raw: m[0], guess: true }; if (h >= 12 && h < 24) return { time: clock(h * 60), raw: m[0], guess: false }; }
    return null;
  }
  function readNotes(t) {
    const o = {}, used = [];
    let m = new RegExp('\\b(?:' + N + '\\s+(?:of (?:us|them)\\s+)?(?:is\\s+|are\\s+)?)?(pregnant|expecting)\\b').exec(t);
    if (m) { o.pregnant = m[1] ? num(m[1]) : 1; used.push(m[0]); }
    m = new RegExp('\\b(?:' + N + '\\s+(?:of (?:us|them)\\s+)?(?:is\\s+|are\\s+)?(?:a\\s+)?)?(vegetarians?|veggies?|veggy|veg rennet)\\b').exec(t);
    if (m) { o.veg = m[1] ? num(m[1]) : 1; used.push(m[0]); }
    m = /\b(?:no|not|without|skip|skips|hates?|minus|hold|avoid|avoids|doesn.?t (?:like|eat|do)|don.?t (?:like|eat|do)|can.?t (?:stand|eat|do)|won.?t (?:eat|touch)|nobody likes|allergic to)\s+(?:the |any |a )?blue(?: cheese)?\b/.exec(t);
    if (m) { o.noblue = true; used.push(m[0]); }
    m = /\b(?:no|not|without|skip|skips|hates?|minus|hold|avoid|avoids|doesn.?t (?:like|eat|do)|don.?t (?:like|eat|do)|can.?t (?:stand|eat|do)|won.?t (?:eat|touch)|nobody likes|allergic to)\s+(?:the |any )?goat(?:.?s)?(?: milk| cheese)?\b/.exec(t);
    if (m) { o.nogoat = true; used.push(m[0]); }
    return { notes: o, used: used };
  }
  const STOP = /^(?:a|an|and|are|at|be|board|but|cheese|cheeses|coming|could|for|guests?|have|having|hello|hi|i|im|i.m|is|it|its|like|me|meeting|my|need|of|on|one|our|over|people|please|round|some|that|the|there|theres|there.s|they|this|to|us|want|we|we.re|were|will|with|who|whos|who.s|would|you|your|so|just|in|all|them|she|he|her|him|them|do|does|can|a board|thanks|thank|pm|am|o.clock|dinner|supper|friends|adults|also|then|plus)$/;
  function parseSay(text) {
    const src = String(text || ''), t = ' ' + src.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ') + ' ';
    const patch = {}, chips = [], spans = [];
    const take = (raw) => { if (raw) spans.push(raw.trim()); };
    // apologies first, so "one pregnant" is not read as a head count
    const rn = readNotes(t); let rest = t; rn.used.forEach((u) => { rest = rest.replace(u, ' , '); take(u); });
    if (Object.keys(rn.notes).length) patch.apologies = rn.notes;
    if (rn.notes.pregnant) chips.push({ k: 'pregnant', label: 'Apologies', value: rn.notes.pregnant + ' pregnant' });
    if (rn.notes.veg) chips.push({ k: 'veg', label: 'Apologies', value: rn.notes.veg + ' vegetarian' });
    if (rn.notes.noblue) chips.push({ k: 'noblue', label: 'Apologies', value: 'no blue' });
    if (rn.notes.nogoat) chips.push({ k: 'nogoat', label: 'Apologies', value: 'no goat' });
    // when
    const W = [
      ['after', /\b(?:after (?:dinner|supper|the meal|pudding|dessert|mains?|we(?:'ve| have) eaten|eating)|to finish|cheese course|instead of (?:pudding|dessert))\b/],
      ['before', /\b(?:before (?:dinner|supper|the meal|we eat|eating|lunch)|(?:with|for|over) drinks|drinks party|aperitifs?|nibbles|canap\w+|as a starter)\b/],
      ['instead', /\b(?:instead of (?:dinner|supper|a meal|cooking)|(?:cheese )?(?:as|for|is) (?:the |our )?(?:dinner|supper|meal|main(?: event| course)?)|cheese (?:night|supper)|cheese and wine|no (?:other )?food)\b/],
    ];
    for (let i = 0; i < W.length; i++) { const m = W[i][1].exec(rest); if (m) { patch.when = W[i][0]; chips.push({ k: 'when', label: 'When', value: R.perHead[W[i][0]].label }); rest = rest.replace(m[0], ' , '); take(m[0]); break; } }
    // time
    const tm = readTime(rest);
    if (tm) { patch.time = tm.time; chips.push({ k: 'time', label: 'Served at', value: tm.time + (tm.guess ? ' (read as evening)' : '') }); rest = rest.replace(tm.raw, ' , '); take(tm.raw); }
    // head count
    let n = null, m;
    const H = [
      [/\bjust (?:me|one|myself)\b|\bon my own\b|\bfor one\b/, () => 1],
      [/\b(?:the )?two of us\b|\bme and my (?:wife|husband|partner|girlfriend|boyfriend|mum|dad|friend)\b|\ba couple\b|\bfor a couple\b/, () => 2],
      [new RegExp('\\bme (?:and|plus|\\+) ' + N + '(?: others?| friends?| more| guests?| people)?\\b'), (x) => num(x[1]) + 1],
      [/\bhalf a dozen\b/, () => 6], [/\ba dozen\b|\bdozen\b/, () => 12],
      [new RegExp('\\b' + N + '\\s+(?:of us|people|persons?|guests?|adults?|friends|heads|attendees|attending|coming|in total|altogether|round)\\b'), (x) => num(x[1])],
      [new RegExp('\\b(?:for|table of|party of|group of|we are|we\'re|there are|there(?:\'s| is| will be)|feeds?|serves?|attendees:?|attending:?)\\s+' + N + '\\b'), (x) => num(x[1])],
      [new RegExp('^\\s*' + N + '\\b(?!\\s*(?:pm|am|[:.]\\d))'), (x) => num(x[1])],
    ];
    for (let i = 0; i < H.length; i++) { m = H[i][0].exec(rest); if (m) { n = H[i][1](m); rest = rest.replace(m[0], ' , '); take(m[0]); break; } }
    const warn = [];
    if (n !== null && n >= 1) { if (n > R.maxHeads) { warn.push('We plan boards for up to ' + R.maxHeads + '. Read as ' + R.maxHeads + '.'); n = R.maxHeads; } patch.n = n; chips.unshift({ k: 'n', label: 'Attending', value: String(n) }); }
    else warn.push('No head count in that, so the number attending has not changed.');
    if (/\bvegans?\b/.test(rest)) { warn.push('Vegan: we sell nothing a vegan can eat except the crackers and pears. Not applied.'); rest = rest.replace(/\bvegans?\b/, ' , '); }
    if (/\b(?:kids?|child(?:ren)?|toddlers?|bab(?:y|ies))\b/.test(rest)) warn.push('Children: we have no rule for how much a child eats. Count them yourself.');
    // style
    m = /\b(?:cheap(?:est)?|budget|not too (?:dear|expensive|pricey)|on a budget)\b/.exec(rest); if (m) { patch.style = 'cheapest'; chips.push({ k: 'style', label: 'Board', value: 'Cheapest' }); rest = rest.replace(m[0], ' , '); take(m[0]); }
    m = /\b(?:adventurous|bold|something different|surprise (?:us|me)|strong ones?)\b/.exec(rest); if (m) { patch.style = 'bold'; chips.push({ k: 'style', label: 'Board', value: 'Adventurous' }); rest = rest.replace(m[0], ' , '); take(m[0]); }
    // what is left
    const unread = rest.split(/[,.;!?]| and | but /).map((x) => x.trim().split(' ').filter((w) => w && !STOP.test(w.replace(/[^a-z0-9']/g, ''))).join(' ')).filter((x) => x.replace(/[^a-z0-9]/g, '').length > 1);
    return { patch: patch, chips: chips, unread: unread, warn: warn, read: spans, ok: chips.length > 0 };
  }

  /* ---------- reading a pasted guest list ---------- */
  function parseGuests(text) {
    const rows = [];
    String(text || '').split(/\r?\n/).forEach((raw0) => {
      const raw = raw0.replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, '').trim(); if (!raw) return;
      const t = raw.toLowerCase().replace(/[’‘]/g, "'"), row = { raw: raw, ok: true, name: '', heads: 1, counted: true, notes: {}, why: '' };
      const nm = /^(?:vegan\s+)?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.]*(?:\s+(?:and|&|\+)\s+[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.]*|\s+[A-Z][A-Za-zÀ-ÿ'’.]*)*)/.exec(raw);
      row.name = nm ? nm[1].trim() : '';
      if (!row.name || /^(?:tbc|tbd|maybe|unknown|someone|plus|and)$/i.test(row.name)) { row.ok = false; row.counted = false; row.heads = 0; row.why = 'No name on this line. Not counted.'; rows.push(row); return; }
      if (/\b(?:can'?t (?:come|make it)|cannot (?:come|make it)|not coming|isn'?t coming|won'?t (?:be there|make it|come)|sends? (?:his |her |their )?apologies|declined|is away|no show|cancelled|canceled)\b/.test(t)) { row.counted = false; row.heads = 0; row.why = 'Not coming. Not counted.'; rows.push(row); return; }
      if (/\b(?:maybe|tbc|tbd|not sure|possibly|might)\b|\?/.test(t)) { row.ok = false; row.counted = false; row.heads = 0; row.why = 'Not sure they are coming. Not counted. Tick the box if they are.'; rows.push(row); return; }
      if (/\b(?:kids?|child(?:ren)?|toddlers?|bab(?:y|ies))\b/.test(t)) { row.ok = false; row.why = 'Children: we have no rule for how much a child eats. Counted as the adults only. Change the number if you want.'; }
      let m = /(?:\+|plus|and)\s*(\d|one|two|three|four)\b(?!\s*(?:kids?|child))/.exec(t);
      const pair = /^\S+\s+(?:and|&|\+)\s+[A-Za-z]/.test(row.name);
      if (pair) row.heads = 2; else if (m) row.heads = 1 + num(m[1]);
      m = /\b(?:x|×)\s*(\d)\b|\b(?:party|family|table|group) of (\d{1,2})\b/.exec(t); if (m) row.heads = +(m[1] || m[2]);
      const rn = readNotes(' ' + t + ' ').notes;
      if (rn.pregnant) row.notes.pregnant = 1; if (rn.veg) row.notes.veg = 1; if (rn.noblue) row.notes.noblue = true; if (rn.nogoat) row.notes.nogoat = true;
      if (/\bvegan\b/.test(t)) { row.counted = false; row.why = 'Vegan: no cheese for them here. Not counted for cheese.'; }
      if (!row.why) { const n = Object.keys(row.notes); row.why = n.length ? 'Read: ' + n.map((k) => ({ pregnant: 'pregnant', veg: 'vegetarian', noblue: 'no blue', nogoat: 'no goat' })[k]).join(', ') + '.' : 'Read.'; }
      rows.push(row);
    });
    return rows;
  }
  function guestsToPatch(rows) {
    const a = { pregnant: 0, veg: 0, noblue: false, nogoat: false }; let n = 0;
    rows.forEach((r) => { if (!r.counted) return; n += r.heads; if (r.notes.pregnant) a.pregnant += 1; if (r.notes.veg) a.veg += 1; if (r.notes.noblue) a.noblue = true; if (r.notes.nogoat) a.nogoat = true; });
    return { n: n, apologies: a };
  }

  /* ---------- the helper: answers only from the tables ---------- */
  function ask(q, cur) {
    const t = ' ' + String(q || '').toLowerCase().replace(/[’‘]/g, "'") + ' ';
    const src = (label, href) => ({ label: label, href: href }), kinds = (k) => K[k].label.toLowerCase();
    const cheese = D.CHEESES.find((c) => t.includes(c.name.toLowerCase()) || t.includes(c.name.toLowerCase().replace("'", '’')) || t.includes(c.id.replace('-', ' ')));
    if (cheese) {
      const c = cheese;
      return { text: c.name + ': ' + c.style.toLowerCase() + ', ' + c.milk + '’s milk, ' + (c.raw ? 'unpasteurised' : 'pasteurised') + ', ' + (c.rennet === 'veg' ? 'vegetarian rennet' : 'animal rennet') + '. Strength ' + c.strength + ' of 5. ' + money(c.p) + ' per 100 g. Out of the fridge ' + R.minutes[c.kind] + ' minutes before. ' + (pregOk(c) ? 'Fine in pregnancy, as we read the NHS list.' : 'One to skip in pregnancy, as we read the NHS list.'), sources: [src('The counter: ' + c.name, 'counter/#' + c.id)] };
    }
    if (/\b(pregnan|expecting)/.test(t)) return { text: 'Fine, as we read the NHS list: ' + D.CHEESES.filter(pregOk).map((c) => c.name).join(', ') + '. Ones to skip: soft cheeses with a white or washed rind, and soft blues. We are a cheese shop, not a midwife: check the NHS page.', sources: [src('Rule: apologies', 'how-much/#rule-apologies')] };
    if (/\b(vegetarian|veggie|rennet)\b/.test(t)) return { text: 'Vegetarian rennet: ' + D.CHEESES.filter((c) => c.rennet === 'veg').map((c) => c.name).join(', ') + '. Animal rennet: ' + D.CHEESES.filter((c) => c.rennet !== 'veg').map((c) => c.name).join(', ') + '.', sources: [src('The counter', 'counter/')] };
    if (/\b(unpasteuri[sz]ed|raw milk|raw)\b/.test(t)) return { text: 'Unpasteurised: ' + D.CHEESES.filter((c) => c.raw).map((c) => c.name).join(', ') + '. The rest are pasteurised.', sources: [src('The counter', 'counter/')] };
    if (/\b(fridge|take (?:it |them )?out|room temp|how long before|minutes|warm up|temperature)\b/.test(t)) return { text: 'Minutes out of the fridge before you eat: hard and aged ' + R.minutes.hard + ', white rind, washed and semi-hard ' + R.minutes.bloomy + ', blue ' + R.minutes.blue + ', fresh ' + R.minutes.fresh + '.', sources: [src('Table: minutes', 'keeping-it/#minutes')] };
    if (/\b(keep|keeps|store|storing|wrap|leftovers?|left over|freeze|freezing|cling ?film|last)\b/.test(t)) {
      if (/freez/.test(t)) return { text: 'Hard cheese for cooking, yes. Anything for a board, no: it comes back crumbly and wet.', sources: [src('Keeping it', 'keeping-it/#keep')] };
      return { text: 'After cutting, in the fridge: ' + D.KEEP.map((k) => kinds(k.kind) + ' ' + k.days).join(', ') + '. Waxed paper, not cling film. Blue goes in foil.', sources: [src('Table: keeping', 'keeping-it/#keep')] };
    }
    if (/\brinds?\b/.test(t)) return { text: D.RIND.map((r) => r[0].replace(/ \(.*\)/, '') + ': ' + r[1]).join(' '), sources: [src('Table: rinds', 'keeping-it/#rind')] };
    if (/\b(order|first|last|agenda|sequence)\b/.test(t) && !/\border (?:by|online|for)\b/.test(t)) return { text: 'Mild to strong: fresh, white rind, semi-hard, hard, aged, washed rind. Blue goes last, always.', sources: [src('Rule: the agenda', 'how-much/#rule-order')] };
    if (/\bhow many (?:cheeses|kinds|types)\b|\bodd\b|\bnumber of cheeses\b/.test(t)) return { text: 'Always an odd number. ' + R.count.map((r) => r.who + ' people: ' + r.k).join('. ') + '.', sources: [src('Rule: how many', 'how-much/#rule-count')] };
    if (/\b(smallest|minimum|small(?:er)? (?:piece|cut|wedge)|why (?:so much|more))\b/.test(t)) return { text: 'Smallest cut: 100 g, or 120 g for white rind and washed rind. Thinner pieces dry out or collapse.', sources: [src('Rule: cuts', 'how-much/#rule-cuts')] };
    if (/\b(open|opening|hours|close|closed|shut|monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)\b/.test(t)) return { text: D.HOURS.map((h) => h[0] + ' ' + (h[1] ? h[1][0] + ' to ' + h[1][1] : 'closed')).join(', ') + '.', sources: [src('Visit: hours', 'visit/#hours')] };
    if (/\b(where|address|find you|located|location|directions|postcode|parking|station)\b/.test(t)) return { text: D.SITE.addr.join(', ') + '. Five minutes from Peckham Rye station. No parking outside.', sources: [src('Visit', 'visit/#find')] };
    if (/\b(deliver|delivery|post|courier|ship|shipping|collect|collection|pick ?up)\b/.test(t)) return { text: D.DELIVERY.map((d) => d.name + ': ' + d.price + '. ' + d.detail).join(' '), sources: [src('Delivery', 'terms/#delivery')] };
    if (/\b(phone|call you|ring|telephone|email|contact)\b/.test(t)) return { text: 'Ring ' + D.SITE.tel + ' in opening hours.', sources: [src('Visit', 'visit/#find')] };
    if (/\b(crackers?|chutney|pears?|other business|aob|biscuits?)\b/.test(t)) return { text: D.AOB.map((x) => x.name + ' ' + money(x.p) + ' a ' + x.unit + '. ' + x.why).join(' '), sources: [src('Any other business', 'how-much/#aob')] };
    const said = parseSay(q);
    if (said.patch.n || said.patch.when || said.patch.apologies) {
      const p = plan(Object.assign({}, cur || state0(), said.patch, { apologies: Object.assign({}, (cur || state0()).apologies, said.patch.apologies || {}), swaps: {} }));
      return { text: plural(p.state.n, 'person', 'people') + ', ' + p.perHead.short + ': ' + p.lines.map((l) => l.cheese.name + ' ' + l.grams + ' g').join(', ') + '. ' + p.grams + ' g, ' + money(p.price) + '. The table eats about ' + p.eat + ' g.' + (said.patch.n ? '' : ' I kept the head count at ' + p.state.n + ': there was none in your question.'), sources: [src('Rule: per head', 'how-much/#rule-per-head'), src('Rule: cuts', 'how-much/#rule-cuts')], patch: said.patch, open: 'how-much/' };
    }
    if (/\bhow much\b|\bper head\b|\bper person\b|\bgrams?\b|\benough\b/.test(t)) return { text: 'Per head: after dinner ' + R.perHead.after.lo + ' to ' + R.perHead.after.hi + ' g, before dinner ' + R.perHead.before.lo + ' to ' + R.perHead.before.hi + ' g, instead of dinner ' + R.perHead.instead.lo + ' to ' + R.perHead.instead.hi + ' g. Tell me how many are coming and when.', sources: [src('Rule: per head', 'how-much/#rule-per-head')] };
    if (/\b(price|prices|cost|expensive|cheap)\b/.test(t)) return { text: 'From ' + money(Math.min.apply(null, D.CHEESES.map((c) => c.p))) + ' to ' + money(Math.max.apply(null, D.CHEESES.map((c) => c.p))) + ' per 100 g. Every price is on the counter page.', sources: [src('The counter', 'counter/')] };
    return { text: 'That is not in our tables, so I won’t guess. I can answer on how much per head, the order, minutes out of the fridge, keeping, rinds, pregnancy, rennet, opening hours and delivery. For anything else, ask at the counter.', sources: [], unknown: true };
  }

  // The slip the counter cuts from.
  function ticket(p, who) {
    const s = p.state, L = [];
    L.push('BOARD MEETING — CUTTING TICKET' + (who && who.ref ? '  ' + who.ref : ''));
    if (who && who.name) L.push('For: ' + who.name + (who.phone ? ' · ' + who.phone : ''));
    if (who && who.collect) L.push('Collect: ' + who.collect);
    L.push('Attending: ' + s.n + ' · ' + p.perHead.label + ' · served at ' + s.time);
    const a = []; if (s.apologies.pregnant) a.push(s.apologies.pregnant + ' pregnant'); if (s.apologies.veg) a.push(s.apologies.veg + ' vegetarian'); if (s.apologies.noblue) a.push('no blue'); if (s.apologies.nogoat) a.push('no goat');
    L.push('Apologies: ' + (a.length ? a.join(', ') : 'none'));
    L.push('');
    p.lines.forEach((l) => { L.push(l.item + '. ' + l.cheese.name + ' — ' + l.grams + ' g — ' + money(l.price) + ' — out at ' + l.out + (l.skip ? ' — LABEL: skip if pregnant' : '')); });
    p.aob.forEach((x) => { L.push('+ ' + x.label + ' — ' + money(x.price)); });
    L.push('');
    L.push('Total: ' + p.grams + ' g · ' + money(p.total));
    L.push('Wrap in agenda order. Number each piece. Put the minutes card on top.');
    return L.join('\n');
  }

  root.BM = { plan: plan, three: three, parseSay: parseSay, parseGuests: parseGuests, guestsToPatch: guestsToPatch, ask: ask, ticket: ticket, norm: norm, state0: state0, money: money, pounds: pounds, clock: clock, toMins: toMins, pregOk: pregOk, isSoft: isSoft, byId: byId, plural: plural, ORD: ORD };
})(typeof window !== 'undefined' ? window : globalThis);
