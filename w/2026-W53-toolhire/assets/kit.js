// Back by Monday — the kit builder. Jobs in, one merged kit out. No server, no guessing: every number comes from data.mjs.
// Runs in the browser (window.BBM_DATA) and in node (globalThis.BBM_DATA) so the build and the tests use the same sums.
(function (root) {
  'use strict';
  var D = root.BBM_DATA, R = D.RULES;
  var TOOL = {}, JOB = {};
  D.TOOLS.forEach(function (t) { TOOL[t.id] = t; });
  D.JOBS.forEach(function (j) { JOB[j.id] = j; });

  function money(p) { return '£' + (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2)); }
  function clock(t) { var a = t.split(':'), h = +a[0], m = +a[1]; return h === 12 && !m ? 'noon' : (h % 12 || 12) + (m ? ':' + a[1] : '') + (h < 12 ? 'am' : 'pm'); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function hoursText(h) {
    if (h === null) return null;
    if (h < 1) return Math.round(h * 60) + ' minutes';
    var whole = Math.floor(h), half = h - whole >= 0.5;
    return (half ? whole + '½' : String(whole)) + (h === 1 ? ' hour' : ' hours');
  }
  function half(h) { return Math.round(h * 2) / 2; }
  function sizeText(job, n) { return n === null ? 'size not given' : n + (job.unit[0] === 'm²' ? '\u00a0m²' : ' ' + (n === 1 ? job.unit[0] : job.unit[1])); }

  function state0() { return { jobs: [{ id: 'shelf', n: 1 }], mode: 'usual', ways: {}, own: [], car: 'hatch', delivery: false, masks: false, off: [] }; }
  // Makes any saved or typed state safe: known jobs only, sizes inside the range we can speak for, no doubles.
  function norm(s) {
    var o = state0(); s = s || {};
    var seen = {};
    o.jobs = (Array.isArray(s.jobs) ? s.jobs : []).filter(function (j) { if (!j || !JOB[j.id] || seen[j.id]) return false; seen[j.id] = 1; return true; }).map(function (j) {
      var job = JOB[j.id], n = j.n === null || j.n === undefined || j.n === '' || isNaN(+j.n) ? null : Math.round(+j.n);
      if (n !== null) n = Math.max(job.min, Math.min(job.max, n));
      return { id: j.id, n: n };
    });
    o.mode = ['usual', 'cheap', 'fast', 'easy'].indexOf(s.mode) >= 0 ? s.mode : 'usual';
    o.ways = {};
    Object.keys(s.ways || {}).forEach(function (k) { if (JOB[k] && seen[k] && JOB[k].ways.some(function (w) { return w.id === s.ways[k]; })) o.ways[k] = s.ways[k]; });
    o.own = (s.own || []).filter(function (id, i, a) { return TOOL[id] && a.indexOf(id) === i; });
    o.car = R.cars[s.car] ? s.car : 'hatch';
    o.delivery = !!s.delivery; o.masks = !!s.masks;
    o.off = (s.off || []).filter(function (x, i, a) { return typeof x === 'string' && a.indexOf(x) === i; });
    return o;
  }

  function wayPrice(w) { return w.tools.reduce(function (a, id) { return a + TOOL[id].price; }, 0); }
  function wayHours(w, n) { return n === null ? null : half(w.base + w.per * n); }
  // Which way of doing a job, for a mode. Ties go to the first way listed (the usual kit).
  function pickWay(job, n, mode) {
    var ws = job.ways, size = n === null ? job.def : n, best = ws[0];
    if (mode === 'usual') return best;
    ws.forEach(function (w) {
      if (mode === 'cheap' && wayPrice(w) < wayPrice(best)) best = w;
      if (mode === 'fast' && half(w.base + w.per * size) < half(best.base + best.per * size)) best = w;
      if (mode === 'easy' && (w.ease > best.ease || (w.ease === best.ease && wayPrice(w) < wayPrice(best)))) best = w;
    });
    return best;
  }

  function plan(input) {
    var s = norm(input), jobs = [], lines = [], byTool = {}, buy = [], steps = [], alerts = [];
    s.jobs.forEach(function (j) {
      var job = JOB[j.id], w = s.ways[j.id] ? job.ways.filter(function (x) { return x.id === s.ways[j.id]; })[0] : pickWay(job, j.n, s.mode);
      var hours = wayHours(w, j.n);
      jobs.push({ id: job.id, job: job, n: j.n, way: w, hours: hours, size: sizeText(job, j.n) });
      w.tools.forEach(function (id) {
        if (!byTool[id]) { byTool[id] = { id: id, tool: TOOL[id], jobs: [], owned: s.own.indexOf(id) >= 0 }; lines.push(byTool[id]); }
        byTool[id].jobs.push(job.name);
      });
      (job.buy || []).forEach(function (b) {
        if (b.way && b.way !== w.id) return;
        if (j.n === null) { buy.push({ id: b.id, name: b.name, each: b.each, qty: null, price: b.price, cost: null, job: job.name, sum: 'needs the size of the job' }); return; }
        var packs = Math.ceil(j.n / b.per), qty = packs * (b.times || 1);
        buy.push({ id: b.id, name: b.name, each: b.each, qty: qty, price: b.price, cost: qty * b.price, job: job.name,
          sum: b.per >= 99 ? 'one does the job' : (b.per < 1 ? Math.round(1 / b.per) + ' a ' + job.unit[0] : '1 per ' + b.per + ' ' + job.unit[1]) + (b.times ? ', × ' + b.times + ' grits' : '') + ' → ' + qty });
      });
    });
    var hired = lines.filter(function (l) { return !l.owned; });
    var hire = hired.reduce(function (a, l) { return a + l.tool.price; }, 0);
    var depRaw = hired.reduce(function (a, l) { return a + l.tool.dep; }, 0), deposit = Math.min(depRaw, R.depositCap);
    var known = jobs.filter(function (j) { return j.hours !== null; }), unknown = jobs.length - known.length;
    var hours = jobs.length && !unknown ? known.reduce(function (a, j) { return a + j.hours; }, 0) : (known.length ? known.reduce(function (a, j) { return a + j.hours; }, 0) : null);
    var longest = hired.slice().sort(function (a, b) { return b.tool.cm - a.tool.cm; })[0] || null;
    var heaviest = hired.slice().sort(function (a, b) { return b.tool.kg - a.tool.kg; })[0] || null;
    var car = R.cars[s.car], fits = !longest || longest.tool.cm <= car.cm;
    var dusty = hired.filter(function (l) { return l.tool.dust; });
    if (s.masks && dusty.length) buy.push({ id: 'mask', name: R.mask.name, each: R.mask.each, qty: R.mask.qty, price: R.mask.price, cost: R.mask.qty * R.mask.price, job: 'Dust', sum: 'two: one to wear, one spare' });
    var buyCost = buy.reduce(function (a, b) { return a + (b.cost || 0); }, 0);
    var delivery = s.delivery ? R.delivery : 0;

    // alerts: what we would say across the counter. Each has a reason and, where there is one, a fix.
    function alert(id, head, why, fix) { alerts.push({ id: id, head: head, why: why, fix: fix || null, off: s.off.indexOf(id) >= 0 }); }
    if (!fits && !s.delivery) alert('car', 'The ' + longest.tool.name.toLowerCase() + ' won’t fit a ' + car.label.toLowerCase() + '.', 'It is ' + (longest.tool.cm / 100).toFixed(1) + ' m long. A ' + car.label.toLowerCase() + ' takes ' + (car.cm / 100).toFixed(1) + ' m with the seats down.', { label: 'Add delivery, ' + money(R.delivery), patch: { delivery: true } });
    if (heaviest && heaviest.tool.kg > R.liftKg && !s.delivery) alert('lift', 'The ' + heaviest.tool.name.toLowerCase() + ' needs two people.', 'It weighs ' + heaviest.tool.kg + ' kg. Bring someone on Friday, or we deliver and carry it in.', { label: 'Add delivery, ' + money(R.delivery), patch: { delivery: true } });
    if (hired.some(function (l) { return l.tool.two; })) alert('two', 'A ladder is a two-person job.', 'One up it, one standing on the bottom rung. Don’t go up alone.', null);
    if (dusty.length && !s.masks) alert('dust', 'You need a proper dust mask.', 'The ' + dusty[0].tool.name.toLowerCase() + ' makes fine dust. A paper mask doesn’t stop it. FFP3 does.', { label: 'Add two masks, ' + money(R.mask.qty * R.mask.price), patch: { masks: true } });
    if (hours !== null && hours > R.weekendHours) {
      var fastS = Object.assign({}, s, { mode: 'fast', ways: {} }), fh = quickHours(fastS), longJob = known.slice().sort(function (a, b) { return b.hours - a.hours; })[0];
      var fix = fh !== null && fh <= R.weekendHours && fh < hours ? { label: 'Use the fastest kit (' + hoursText(fh) + ')', patch: { mode: 'fast', ways: {} } } : (jobs.length > 1 ? { label: 'Leave “' + longJob.job.name + '” for another weekend', patch: { jobs: s.jobs.filter(function (j) { return j.id !== longJob.id; }) } } : null);
      alert('long', 'That’s more than a weekend.', 'About ' + hoursText(hours) + ' of work. A weekend is ' + R.weekendHours + ': eight on Saturday, eight on Sunday.', fix);
    }
    if (jobs.some(function (j) { return j.job.twoDay; })) alert('grout', 'Tiling takes both days.', 'Tiles go on Saturday. Grout goes on Sunday, once the adhesive has set.', null);
    if (jobs.some(function (j) { return j.job.outdoor; })) alert('rain', 'If it rains, the outdoor job moves.', 'Tell us by ' + R.rain + ', bring the kit back dry, and we move it to another weekend for nothing.', null);

    // the working, step by step, each with the rule it used
    if (jobs.length) {
      steps.push({ t: 'Read the jobs', d: jobs.map(function (j) { return j.job.name + (j.n === null ? ' (size not given)' : ', ' + j.size); }).join(' · '), rule: null });
      steps.push({ t: 'Tools for each job', d: jobs.map(function (j) { return j.job.name + ': ' + j.way.tools.map(function (id) { return TOOL[id].name.toLowerCase(); }).join(', '); }).join(' · '), rule: null });
      var shared = lines.filter(function (l) { return l.jobs.length > 1; });
      steps.push({ t: 'Merge the lists', d: shared.length ? shared.map(function (l) { return 'The ' + l.tool.name.toLowerCase() + ' is on ' + l.jobs.length + ' lists. Hired once.'; }).join(' ') : (jobs.length > 1 ? 'No tool is on two lists. Nothing to merge.' : 'One job, one list.'), rule: 'once' });
      if (s.own.length && lines.some(function (l) { return l.owned; })) steps.push({ t: 'Take off what you own', d: lines.filter(function (l) { return l.owned; }).map(function (l) { return l.tool.name; }).join(', ') + ': yours, so not on the bill.', rule: null });
      steps.push({ t: 'Add the weekend prices', d: hired.length ? hired.map(function (l) { return money(l.tool.price); }).join(' + ') + (hired.length > 1 ? ' = ' + money(hire) : '') : 'Nothing to hire.', rule: 'one-price' });
      steps.push({ t: 'Add the deposits', d: hired.length ? hired.map(function (l) { return money(l.tool.dep); }).join(' + ') + (hired.length > 1 ? ' = ' + money(depRaw) : '') + (depRaw > R.depositCap ? '. Capped at ' + money(R.depositCap) + '.' : '') : 'No deposit.', rule: 'deposit' });
      steps.push({ t: 'Count the hours', d: jobs.map(function (j) { return j.hours === null ? j.job.name + ': needs the size' : j.job.name + ': ' + j.way.base + ' + ' + j.way.per + ' × ' + j.n + ' = ' + hoursText(j.hours); }).join(' · ') + (hours !== null && jobs.length > 1 && !unknown ? ' · ' + hoursText(hours) + ' in all' : ''), rule: 'hours' });
      steps.push({ t: 'Check the car', d: !longest ? 'Nothing to carry.' : 'Longest: ' + longest.tool.name.toLowerCase() + ', ' + longest.tool.cm + ' cm. ' + car.label + ' takes ' + car.cm + ' cm. ' + (fits ? 'Fits.' : 'Doesn’t fit.') + ' Heaviest: ' + heaviest.tool.name.toLowerCase() + ', ' + heaviest.tool.kg + ' kg.', rule: 'car' });
    }

    var kit = hired.map(function (l, i) { return i === 0 ? l.tool.short.charAt(0).toUpperCase() + l.tool.short.slice(1) : l.tool.short; }).join(' · ');
    return {
      state: s, jobs: jobs, lines: lines, hired: hired, kit: kit || 'Nothing yet', hire: hire, deposit: deposit, depositRaw: depRaw,
      hours: hours, hoursKnown: !unknown, hoursText: hours === null ? null : hoursText(hours), buy: buy, buyCost: buyCost, delivery: delivery,
      due: hire + delivery, longest: longest, heaviest: heaviest, fits: fits || s.delivery, car: car, alerts: alerts, steps: steps,
      summary: jobs.length ? jobs.map(function (j) { return j.job.name; }).join(' + ') : 'No job yet',
    };
  }
  function quickHours(s) { var t = 0, ok = true; norm(s).jobs.forEach(function (j) { var w = pickWay(JOB[j.id], j.n, s.mode), h = wayHours(w, j.n); if (h === null) ok = false; else t += h; }); return ok ? t : null; }

  // Three ways to do the same jobs: least money, least time, most forgiving.
  function options(input) {
    var s = norm(input);
    return [['cheap', 'Cheapest', 'The least you can hire and still do it.'], ['fast', 'Fastest', 'The kit that gets you done soonest.'], ['easy', 'Easiest', 'The kit that forgives a first-timer.']].map(function (m) {
      var p = plan(Object.assign({}, s, { mode: m[0], ways: {} }));
      return { mode: m[0], label: m[1], say: m[2], plan: p, ways: p.jobs.map(function (j) { return { job: j.job.name, way: j.way.label, why: j.way.why }; }) };
    });
  }

  // ---- reading a sentence or a to-do list. Rules, not a language model: a word list and a number reader. ----
  var NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, 'a couple of': 2, 'couple of': 2, 'a few': null };
  function readNumber(text, job) {
    var m, area = job.unit[0] === 'm²', len = job.unit[0] === 'metre';
    if (area && (m = /(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)?\s*(?:x|by|×)\s*(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)?/i.exec(text))) return { n: Math.round(+m[1] * +m[2]), said: m[0].trim() };
    if (area && (m = /(\d+(?:\.\d+)?)\s*(?:m2|m²|sq\.? ?m(?:etres?)?|square met(?:re|er)s?|sqm)/i.exec(text))) return { n: Math.round(+m[1]), said: m[0].trim() };
    if (len && (m = /(\d+(?:\.\d+)?)\s*(?:m\b|metres?|meters?)/i.exec(text))) return { n: Math.round(+m[1]), said: m[0].trim() };
    if (!area && !len) {
      if ((m = /(\d+)\s+(?:\w+\s+){0,2}?(?:shel(?:f|ves)|walls?|brackets?|mirrors?|pictures?)/i.exec(text))) return { n: +m[1], said: m[0].trim() };
      var re = /\b(a couple of|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|an|a)\b\s+(?:\w+\s+){0,2}?(shel(?:f|ves)|walls?|brackets?|mirrors?|pictures?|curtain|tv|telly)/i;
      if ((m = re.exec(text))) return { n: NUM[m[1].toLowerCase()], said: m[0].trim() };
    } else {
      var w = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)\s+(?:square\s+)?(?:m\b|metres?|meters?)/i.exec(text);
      if (w) return { n: NUM[w[1].toLowerCase()], said: w[0].trim() };
    }
    return null;
  }
  function readLine(text) {
    var t = String(text).replace(/^\s*(?:[-*•·]|\d+[.)]|\[[ x]?\])\s*/i, '').trim();
    if (!t) return null;
    for (var i = 0; i < D.WORDS.length; i++) {
      var w = D.WORDS[i], m = w[1].exec(t);
      if (m) { var job = JOB[w[0]], num = readNumber(t, job); return { text: t, ok: true, job: job.id, name: job.name, n: num ? Math.max(job.min, Math.min(job.max, num.n)) : null, said: num ? num.said : null, clipped: num ? (num.n < job.min || num.n > job.max) : false, word: m[0] }; }
    }
    return { text: t, ok: false };
  }
  // One sentence: split on "and", commas, "then". A list: one job a line.
  function read(text, asList) {
    var parts = String(text || '').split(asList ? /\n+/ : /\n+|;|,|\.\s|\band then\b|\bthen\b|\band\b|\bplus\b|&/i).map(function (x) { return x.trim(); }).filter(Boolean);
    var rows = [], jobs = [], seen = {};
    parts.map(readLine).filter(Boolean).forEach(function (r) {
      var prev = rows[rows.length - 1];
      // "sand the hallway, 12 m2": a size on its own belongs to the job before it
      if (!r.ok && prev && prev.ok && prev.n === null) { var job = JOB[prev.job], num = readNumber(r.text, job); if (num && num.n !== null) { prev.n = Math.max(job.min, Math.min(job.max, num.n)); prev.said = num.said; prev.text += ', ' + r.text; return; } }
      rows.push(r);
    });
    rows.forEach(function (r) { if (!r.ok) return; if (seen[r.job]) { r.dup = true; return; } seen[r.job] = 1; jobs.push({ id: r.job, n: r.n }); });
    return { rows: rows, jobs: jobs, ok: jobs.length > 0, missed: rows.filter(function (r) { return !r.ok; }) };
  }

  // ---- the counter helper. It answers only from the tables in data.mjs and says where each answer is printed. ----
  // Machines whose name contains one of ours but isn't it. Better "not on our tables" than the wrong price.
  var NOT_OURS = /\b(?:cement|concrete|mortar) mixers?\b|\b(?:chain|mitre|table|band|tile|bread) ?saws?\b|\b(?:pillar|core) drills?\b|\bspirit levels?\b/;
  function findTool(q) { var hit = null; if (NOT_OURS.test(q)) return null; D.TOOLS.forEach(function (t) { var names = [t.name.toLowerCase(), t.short.toLowerCase(), t.id]; if (t.id === 'washer') names.push('jet wash', 'power washer'); if (t.id === 'sander') names.push('sander'); if (t.id === 'trimmer') names.push('hedge cutter'); if (t.id === 'ladder') names.push('ladder'); if (t.id === 'vac') names.push('vacuum', 'hoover'); if (t.id === 'level') names.push('laser'); names.forEach(function (n) { if (new RegExp('\\b' + n + 's?\\b').test(q) && (!hit || n.length > hit.len)) hit = { tool: t, len: n.length }; }); }); return hit && hit.tool; }
  function answer(text) {
    var q = String(text || '').toLowerCase().trim(), faq = {}, t = findTool(q);
    D.FAQ.forEach(function (f) { faq[f[0]] = f; });
    function fromFaq(id) { var f = faq[id]; return { ok: true, text: f[2], src: f[3], srcLabel: 'Asked at the counter: “' + f[1] + '”' }; }
    if (!q) return { ok: false, text: 'Ask about a tool, a price, the deposit, Monday morning, rain, or what a job needs.' };
    if (/\b(late|overdue|tuesday)\b/.test(q)) return fromFaq('late');
    if (/\b(rain(?:s|ed|ing|y)?|wet|weather)\b/.test(q)) return fromFaq('rain');
    if (/\b(deliver(?:s|y|ed|ing)?|drop it off|bring it to me)\b/.test(q)) return fromFaq('deliver');
    if (t && /\b(fit|car|boot|hatchback|estate|van)\b/.test(q)) return { ok: true, text: t.name + ': ' + t.cm + ' cm long, ' + t.kg + ' kg. ' + (t.cm <= R.cars.hatch.cm ? 'It fits a hatchback with the seats down.' : t.cm <= R.cars.estate.cm ? 'Too long for a hatchback. It fits an estate.' : 'Too long for a car. It needs roof bars, a van, or our delivery at ' + money(R.delivery) + '.') + (t.kg > R.liftKg ? ' Bring a second person to lift it.' : ''), src: 'tools/#t-' + t.id, srcLabel: 'The tools: ' + t.name };
    if (t && /\b(deposits?|hold)\b/.test(q)) return { ok: true, text: 'The deposit on the ' + t.name.toLowerCase() + ' is ' + money(t.dep) + '. It’s a hold on your card and comes off on Monday.', src: 'prices/#p-' + t.id, srcLabel: 'Weekend prices: ' + t.name };
    if (t && /\b(come with|include|included|in the box|bits|blade|batter)/.test(q)) return { ok: true, text: 'The ' + t.name.toLowerCase() + ' comes with: ' + t.with.toLowerCase() + '.', src: 'tools/#t-' + t.id, srcLabel: 'The tools: ' + t.name };
    if (t) return { ok: true, text: t.name + ': ' + money(t.price) + ' from Friday 3:00pm to Monday 9:00am. Deposit ' + money(t.dep) + '. Comes with: ' + t.with.toLowerCase() + '.', src: 'prices/#p-' + t.id, srcLabel: 'Weekend prices: ' + t.name };
    var r = read(q, false);
    if (r.ok) { var p = plan({ jobs: r.jobs }); return { ok: true, text: p.summary + ': ' + p.kit + '. ' + money(p.hire) + ' for the weekend, ' + money(p.deposit) + ' deposit' + (p.hoursKnown && p.hours !== null ? ', about ' + p.hoursText + ' of work' : '') + '.', src: 'by-the-job/', srcLabel: 'By the job', jobs: r.jobs }; }
    if (/\b(deposits?|hold on my card)\b/.test(q)) return fromFaq('deposit');
    if (/\b(back|returns?|returning|due|monday|drop it)\b/.test(q)) return fromFaq('when-back');
    if (/\b(open|opening|hours|shut|closed|saturday|sunday|friday|thursday)\b/.test(q)) return { ok: true, text: D.HOURS.filter(function (h) { return h[1]; }).map(function (h) { return h[0] + ' ' + clock(h[1]) + ' to ' + clock(h[2]); }).join('. ') + '. Tuesday, Wednesday and Sunday we’re shut.', src: 'find-us/#hours', srcLabel: 'Find us: opening hours' };
    if (/\b(where|address|find you|postcode|park|parking)\b/.test(q)) return { ok: true, text: D.SITE.addr.join(', ') + '. Pull into the yard. The orange door.', src: 'find-us/#where', srcLabel: 'Find us' };
    if (/\b(phone|call|ring|number|email)\b/.test(q)) return { ok: true, text: 'The counter is on ' + D.SITE.tel + ' when we’re open.', src: 'find-us/#where', srcLabel: 'Find us' };
    if (/\b(fit|car|boot|hatchback|van)\b/.test(q)) return fromFaq('car');
    if (/\b(id|bring|licence|license|need to bring)\b/.test(q)) return fromFaq('bring');
    if (/\b(breaks?|broke|broken|breakages?|damaged?|snaps?|snapped)\b/.test(q)) return fromFaq('break');
    if (/\b(clean(?:ed|ing)?|dirty|muddy)\b/.test(q)) return fromFaq('clean');
    if (/\b(cancel(?:led|ling|s)?|cancellation|refunds?)\b/.test(q)) return fromFaq('cancel');
    if (/\b(weekday|midweek|wednesday|tuesday|day rate|daily|hourly)\b/.test(q)) return fromFaq('weekday');
    if (/\b(never used|beginner|first time|show me|how do i use)\b/.test(q)) return fromFaq('show');
    if (/\b(sheets|discs|blades|sell|buy)\b/.test(q)) return fromFaq('buy');
    if (/\b(age|old enough|18)\b/.test(q)) return fromFaq('age');
    if (/\b(price|cost|how much|cheap)\b/.test(q)) return { ok: true, text: 'Every tool has one weekend price, from ' + money(Math.min.apply(null, D.TOOLS.map(function (x) { return x.price; }))) + ' to ' + money(Math.max.apply(null, D.TOOLS.map(function (x) { return x.price; }))) + '. Name the tool or the job and I’ll give you the figure.', src: 'prices/', srcLabel: 'Weekend prices' };
    return { ok: false, text: 'That isn’t on any of our tables, so I won’t guess. Ring the counter on ' + D.SITE.tel + '.', src: 'find-us/', srcLabel: 'Find us' };
  }

  // Next Friday on or after a date, as yyyy-mm-dd. Used by the booking page; the date always comes from the visitor's clock or their choice.
  function fridayOnOrAfter(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); while (x.getDay() !== 5) x.setDate(x.getDate() + 1); return x; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function lateFee(planned, days) { return planned.hired.reduce(function (a, l) { return a + Math.round(l.tool.price * R.latePct / 100) * days; }, 0); }

  root.BBM = { TOOL: TOOL, JOB: JOB, money: money, clock: clock, plural: plural, hoursText: hoursText, sizeText: sizeText, state0: state0, norm: norm, plan: plan, options: options, read: read, readLine: readLine, answer: answer, wayPrice: wayPrice, pickWay: pickWay, fridayOnOrAfter: fridayOnOrAfter, iso: iso, lateFee: lateFee };
})(typeof window !== 'undefined' ? window : globalThis);
