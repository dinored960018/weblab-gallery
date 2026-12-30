// Watching Paint Dry — the inside pages: three for a room, one colour, the calculator, the slip, the drying picker.
// Every figure comes from calc.js. Nothing is sent anywhere; rooms, the quote and the slip live in this browser.
(function () {
  'use strict';
  const S = window.WPDS, W = window.WPD, D = window.WPD_DATA, doc = document;
  const $ = S.$, $$ = S.$$, el = S.el, store = S.store, link = S.link;
  const page = doc.body.dataset.page;
  const add = (parent, ...kids) => { parent.append(...kids); return parent; };
  const btn = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };
  const a = (cls, text, to) => { const n = el('a', cls, text); n.href = link(to); return n; };

  /* ---------- rooms shared by the calculator and the slip ---------- */
  let uid = Date.now() % 100000;
  const Rooms = {
    load() {
      let list = store.get('rooms', null); const base = S.room.get();
      if (!Array.isArray(list) || !list.length) list = [Object.assign({}, base, { id: 'r' + (uid++), name: 'Room 1', colour: null })];
      else Object.assign(list[0], { l: base.l, w: base.w, h: base.h, coats: base.coats });   // the home page bar and room one are the same room
      return list;
    },
    save(list) { store.set('rooms', list); const r = list[0]; if (r) S.room.set({ l: r.l, w: r.w, h: r.h, coats: r.coats, doors: r.doors, windows: r.windows, finish: r.finish, ceiling: r.ceiling, over: r.over }); },
    solid(list) { return list.map((r) => Object.assign({}, r, { colour: r.colour || S.paint.no })); },
    key(list) { return JSON.stringify(this.solid(list).map((r) => [r.name, r.l, r.w, r.h, r.coats, r.doors, r.windows, r.finish, r.colour, r.ceiling, r.over])); },
  };

  /* ---------- colours: three side by side ---------- */
  if (page === 'colours/') {
    const out = $('#three-out'), kind = $('#t-kind'), face = $('#t-face'), mood = $('#t-mood');
    const draw = () => {
      const picks = W.three(kind.value, face.value, mood.value, S.room.get());
      out.textContent = '';
      picks.forEach((p) => {
        const card = el('article', 'opt'), top = el('div', 'opt-top wall'), body = el('div', 'opt-body');
        top.style.cssText = W.varsStyle(p.colour.hex);
        add(top, el('span', 'opt-label', p.label), el('p', '', 'No. ' + p.colour.no + ' · ' + p.colour.family), el('h3', '', p.colour.name));
        const why = el('ul', 'opt-why'); p.why.forEach((t) => why.append(el('li', '', t)));
        const sum = el('p', 'opt-sum'); add(sum, el('b', '', W.pounds(p.need.price)), el('span', '', W.num(p.need.litres) + ' L of ' + p.finish.name.toLowerCase() + ' · ' + p.need.tinsText));
        const go = el('p', 'opt-go'), paintB = btn('pill pill-ink', 'Paint the site'); paintB.dataset.paint = p.colour.no;
        add(go, paintB, a('more', 'Watch it dry', 'colour/?c=' + p.colour.no));
        add(body, why, sum, go); add(card, top, body); out.append(card);
      });
      out.dataset.picks = picks.map((p) => p.colour.no).join(',');
    };
    [kind, face, mood].forEach((s) => s.addEventListener('change', draw));
    doc.addEventListener('wpd:room', draw); draw();
    window.WPDS.three = { set(k, f, m) { kind.value = k; face.value = f; mood.value = m; draw(); } };
  }

  /* ---------- one colour ---------- */
  if (page === 'colour/') {
    const no = +new URLSearchParams(location.search).get('c') || S.paint.no, c = W.colour(no) || S.paint.colour;
    const v = W.vars(c.hex); for (const k in v) doc.body.style.setProperty(k, v[k]);   // this page wears its own colour; the site keeps yours until you press the button
    doc.title = 'No. ' + c.no + ' ' + c.name + ' — Watching Paint Dry';
    const set = (sel, t) => $$(sel).forEach((n) => { n.textContent = t; });
    set('[data-c-no]', 'No. ' + c.no); set('[data-c-family]', c.family); set('[data-c-name]', c.name); set('[data-c-line]', c.line);
    set('[data-c-wet]', W.wet(c.hex)); set('[data-c-hex]', c.hex);
    const pb = $('[data-c-paint]'); pb.dataset.paint = c.no;
    doc.addEventListener('wpd:paint', () => { const m = W.vars(c.hex); for (const k in m) doc.body.style.setProperty(k, m[k]); });
    $('[data-c-slip]').addEventListener('click', () => { const cards = store.get('cards', []); if (!cards.includes(c.no) && cards.length < D.RULES.brushOut.max) { cards.push(c.no); store.set('cards', cards); } });
    const on = W.on(c.hex), dp = W.depth(c.hex), tn = W.tone(c.hex), facts = $('#c-facts');
    [['Family', c.family], ['Depth', { light: 'Light', mid: 'Mid', deep: 'Deep: carries ' + D.RULES.deep * 100 + '% more pigment' }[dp]], ['Undertone', { warm: 'Warm: kind to north and east light', cool: 'Cool: steady in south and west light', neutral: 'Neutral: goes either way' }[tn]], ['Goes on as', W.wet(c.hex)], ['Dries to', c.hex], ['Lettering on it', (on === W.INK ? 'Ink' : 'Cream') + ', ' + W.contrast(on, c.hex).toFixed(1) + ':1']].forEach(([k, t]) => add(facts, el('dt', '', k), el('dd', '', t)));
    const room = S.room.get(), tb = $('#c-prices tbody');
    set('[data-c-room]', W.num(room.l) + ' × ' + W.num(room.w) + ' m, ' + W.num(room.h) + ' m ceiling, ' + W.plural(room.coats, 'coat') + '.');
    D.FINISHES.forEach((f) => { const n = W.need([room], c.no, f.id), tr = el('tr'); const th = el('th', '', f.name); th.scope = 'row'; add(tr, th, el('td', '', W.num(n.litres) + ' L'), el('td', '', n.tinsText), el('td', 'num', W.pounds(n.price))); tb.append(tr); });
    const near = $('#c-near');
    D.COLOURS.filter((x) => x.family === c.family && x.no !== c.no).forEach((x) => { const n = a('chip', '', 'colour/?c=' + x.no); n.style.setProperty('--c', x.hex); n.textContent = ''; add(n, el('i'), el('b', '', String(x.no)), el('span', '', x.name)); near.append(n); });
    const bo = $('#c-bo'); if (bo && bo._set) bo._set(0);
  }

  /* ---------- finishes: pick a finish, watch it dry ---------- */
  if (page === 'finishes/') {
    const bo = $('#dry-bo'), facts = $('#dry-facts'), btns = $$('#dry-fin button');
    const pick = (id) => { const f = W.finish(id); btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fin === id))); if (bo._hours) bo._hours(f.touch); facts.textContent = f.name + ': touch dry in ' + f.touch + ' hours, second coat after ' + f.recoat + '. A litre covers ' + f.cover + ' m².'; };
    btns.forEach((b) => b.addEventListener('click', () => pick(b.dataset.fin)));
  }

  /* ---------- how much paint ---------- */
  if (page === 'how-much/') {
    let rooms = Rooms.load(), confirmed = store.get('quote', null);
    const log = [];
    const roomsBox = $('#rooms'), tpl = $('#room-tpl'), stepsBox = $('#steps');
    const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const clone = () => JSON.parse(JSON.stringify(rooms));

    // the log: every change, each with its own undo
    function record(text, undo) { log.unshift({ text, undo, at: now(), undone: false }); drawLog(); }
    function drawLog() {
      const list = $('#log-list'); list.textContent = ''; $('#log-n').textContent = String(log.filter((l) => !l.undone).length); $('#log-empty').hidden = log.length > 0;
      log.forEach((l) => { const li = el('li', l.undone ? 'is-undone' : ''), t = el('span'); add(t, el('time', '', l.at), doc.createTextNode(l.text)); const b = btn('', 'Undo'); b.setAttribute('aria-label', 'Undo: ' + l.text); b.onclick = () => { l.undo(); l.undone = true; commit(null, true); S.toast('Undone: ' + l.text); }; add(li, t, b); list.append(li); });
    }
    // patch one room, remembering only the fields that changed, so undoing an old line leaves newer work alone
    function patchRoom(id, patch, text) {
      const r = rooms.find((x) => x.id === id); if (!r) return;
      const before = {}; let changed = false;
      for (const k in patch) if (r[k] !== patch[k]) { before[k] = r[k]; changed = true; }
      if (!changed) return;
      Object.assign(r, patch);
      record(text, () => { const rr = rooms.find((x) => x.id === id); if (rr) Object.assign(rr, before); });
      commit(id);
    }
    function commit(skipId, redraw) {
      Rooms.save(rooms);
      if (confirmed && confirmed.key !== Rooms.key(rooms)) { confirmed = null; store.set('quote', null); S.toast('Numbers changed. The quote is a draft again.'); }
      if (redraw || !skipId) drawRooms(); else drawRoom(skipId, true);
      drawQuote(); drawLog();
    }

    const LABEL = { l: 'length', w: 'width', h: 'ceiling', coats: 'coats', doors: 'doors', windows: 'windows', finish: 'finish', colour: 'colour', ceiling: 'ceiling', over: 'old wall', name: 'name' };
    function drawRoom(id, keepFocus) {
      const r = rooms.find((x) => x.id === id), card = $('[data-id="' + id + '"]', roomsBox); if (!r || !card) return;
      const solid = Object.assign({}, r, { colour: r.colour || S.paint.no });
      $$('[data-k]', card).forEach((i) => { if (keepFocus && i === doc.activeElement) return; const k = i.dataset.k; if (k === 'ceiling') i.checked = !!r.ceiling; else if (k === 'overdark') i.checked = r.over === 'dark'; else if (k === 'colour') i.value = String(solid.colour); else if (k === 'name' || k === 'finish') i.value = r[k]; else i.value = W.num(r[k]); });
      const n = W.need([solid], solid.colour, solid.finish); $('[data-out]', card).textContent = W.num(n.parts[0].area.net) + ' m² · ' + W.num(n.litres) + ' L';
      const box = $('[data-alerts]', card); box.textContent = '';
      W.alerts(solid).forEach((al) => {
        const row = el('div', 'alert' + (al.level === 'note' ? ' alert-note' : '')), p = el('p'); add(p, el('b', '', al.t), doc.createTextNode(al.why)); row.append(p); row.dataset.alert = al.id;
        al.fix.forEach(([label, patch]) => { const b = btn('', label); b.onclick = () => patchRoom(id, patch, r.name + ': ' + label.toLowerCase()); row.append(b); });
        box.append(row);
      });
    }
    function drawRooms() {
      roomsBox.textContent = '';
      rooms.forEach((r) => {
        const card = tpl.content.firstElementChild.cloneNode(true); card.dataset.id = r.id; roomsBox.append(card);
        $$('[data-k]', card).forEach((i) => {
          const k = i.dataset.k, ev = i.tagName === 'SELECT' || i.type === 'checkbox' ? 'change' : 'input';
          i.addEventListener(ev, () => {
            let v;
            if (k === 'ceiling') v = { ceiling: i.checked };
            else if (k === 'overdark') v = { over: i.checked ? 'dark' : 'light' };
            else if (k === 'colour') v = { colour: +i.value };
            else if (k === 'name' || k === 'finish') v = { [k]: i.value };
            else { const n = parseFloat(String(i.value).replace(',', '.')); if (!isFinite(n) || n < 0) return; v = { [k]: /coats|doors|windows/.test(k) ? Math.round(n) : n }; if (k === 'coats' && v.coats < 1) return; }
            const key = Object.keys(v)[0];
            patchRoom(r.id, v, r.name + ': ' + LABEL[key] + ' → ' + (key === 'colour' ? W.colour(v.colour).name : key === 'finish' ? W.finish(v.finish).name.toLowerCase() : key === 'ceiling' ? (v.ceiling ? 'painted too' : 'left out') : v[key]));
          });
        });
        $('.room-x', card).addEventListener('click', () => { if (rooms.length === 1) { S.toast('The quote needs at least one room.'); return; } const i = rooms.findIndex((x) => x.id === r.id), gone = rooms.splice(i, 1)[0]; record('Removed ' + gone.name, () => { rooms.splice(Math.min(i, rooms.length), 0, gone); }); commit(null, true); });
        drawRoom(r.id);
      });
    }

    // the quote: one line per colour and finish, each with its working and where the numbers come from
    function drawQuote() {
      const solid = Rooms.solid(rooms), q = W.quote(solid), lines = $('#q-lines');
      const open = new Set($$('details[open]', lines).map((d) => d.dataset.key));
      $('#q-litres').textContent = W.num(q.litres); $('#q-total').textContent = W.pounds(q.total); lines.textContent = '';
      q.lines.forEach((ln) => {
        const li = el('li', 'line'), h = el('h3'), dot = el('i'); dot.style.setProperty('--c', ln.colour.hex); add(h, dot, doc.createTextNode('No. ' + ln.colour.no + ' ' + ln.colour.name + ' · ' + ln.finish.name));
        const out = el('p', 'line-out'); add(out, el('span', '', W.num(ln.litres) + ' L · ' + ln.tinsText), el('b', '', W.pounds(ln.price)));
        const det = el('details'), sm = el('summary', '', 'Why this much'), why = el('ol', 'why'); det.dataset.key = ln.colour.no + ln.finish.id; if (open.has(det.dataset.key)) det.open = true;
        const src = (text, from, to, label) => { const item = el('li'); add(item, doc.createTextNode(text), add(el('span'), doc.createTextNode(from + ' '), a('', label, to))); why.append(item); };
        ln.parts.forEach((p) => src(p.room.name + ': ' + W.sum(p.room, ln.finish.id), 'From your measurements and', 'how-much/#formula', 'the sum'));
        src(ln.finish.name + ' covers ' + ln.finish.cover + ' m² a litre, per coat.', 'From', 'finishes/#f-' + ln.finish.id, 'the finishes table');
        src(ln.tins.map((t) => t.n + ' × ' + W.litre(t.size) + ' at ' + W.pounds(t.cost)).join(' + ') + ' = ' + W.pounds(ln.base) + '. The cheapest set of tins that holds ' + W.num(ln.litres) + ' L.', 'Tin prices from', 'finishes/#f-' + ln.finish.id, 'the finishes table');
        if (ln.deep) src('Deep colour: + ' + D.RULES.deep * 100 + '% pigment, ' + W.pounds(ln.extra) + '.', 'From', 'how-much/#formula', 'the sum');
        add(det, sm, why); add(li, h, out, det); lines.append(li);
      });
      const st = $('#q-state'), note = $('#q-state-note'), cb = $('#q-confirm'), isOk = !!(confirmed && confirmed.key === Rooms.key(rooms));
      st.dataset.state = isOk ? 'confirmed' : 'draft'; st.textContent = isOk ? 'Confirmed' : 'Draft';
      note.textContent = isOk ? 'Checked by you at ' + confirmed.at : 'Not checked by you yet';
      $('.roll', cb).dataset.t = $('.roll span', cb).textContent = isOk ? 'Reopen as a draft' : 'These numbers are right';
      const blocked = solid.some((r) => W.alerts(r).some((x) => x.level === 'stop'));
      cb.disabled = !isOk && blocked; if (cb.disabled) note.textContent = 'Fix the flagged room first';
    }
    $('#q-confirm').addEventListener('click', () => {
      const isOk = !!(confirmed && confirmed.key === Rooms.key(rooms)), was = confirmed;
      confirmed = isOk ? null : { key: Rooms.key(rooms), at: now() }; store.set('quote', confirmed);
      record(isOk ? 'Reopened the quote as a draft' : 'Confirmed the quote', () => { confirmed = was; store.set('quote', was); });
      drawQuote();
    });
    $('#room-add').addEventListener('click', () => { const r = Object.assign(W.room0(), { id: 'r' + (uid++), name: 'Room ' + (rooms.length + 1), colour: null }); rooms.push(r); record('Added ' + r.name, () => { rooms = rooms.filter((x) => x.id !== r.id); }); commit(null, true); });

    // a sentence, read in the open: each step is shown as it is done
    function showSteps(res, text) {
      stepsBox.hidden = false; stepsBox.textContent = '';
      res.steps.forEach(([name, result], i) => {
        const li = el('li'); add(li, el('b', '', name), el('span', '', result));
        if (i === 1) { const bits = el('div', 'bits read-bits'); res.rooms.forEach((r) => { r.got.forEach(([k, v, extra]) => { const b = el('span', 'bit'); add(b, el('b', '', k + ' '), doc.createTextNode(v + (extra ? ' (' + extra + ')' : ''))); bits.append(b); }); r.assumed.forEach((t) => bits.append(el('span', 'bit bit-assumed', 'assumed: ' + t))); if (r.left.length) bits.append(el('span', 'bit bit-miss', 'not used: ' + r.left.join(' '))); }); res.notes.forEach((n) => bits.append(el('span', 'bit bit-miss', 'skipped “' + n.text + '”: ' + n.why))); li.append(bits); }
        stepsBox.append(li); setTimeout(() => li.classList.add('is-done'), S.calm ? 0 : 180 + i * 260);
      });
      stepsBox.dataset.done = String(res.rooms.length);
    }
    function readSentence(text) {
      const res = W.parseSay(text, S.paint.no); showSteps(res, text);
      if (!res.rooms.length) { S.toast('No length and width in that. Try “4.2 by 3.6”.'); return res; }
      const before = clone();
      rooms = res.rooms.map((r) => Object.assign({}, r.room, { id: 'r' + (uid++), colour: r.room.colour === S.paint.no && !r.got.some((g) => g[0] === 'Colour') ? null : r.room.colour }));
      record('Read a sentence: ' + W.plural(rooms.length, 'room'), () => { rooms = before; });
      commit(null, true); return res;
    }
    const sayIn = $('#say-in');
    $('#pane-say').addEventListener('submit', (e) => { e.preventDefault(); readSentence(sayIn.value || sayIn.placeholder); });
    $$('#say-try button').forEach((b) => b.addEventListener('click', () => { sayIn.value = b.textContent; readSentence(sayIn.value); }));

    // a pasted list: what was read, and what was not
    const pasteIn = $('#paste-in'), pasteOut = $('#paste-out');
    const SAMPLE = 'Lounge 5.1 x 4.2 x 2.6\nthe big room at the back\nBathroom 2.4 by 1.9 eggshell\nHall 12\nStudy 3000 x 2800 mm, one coat';
    function readPaste(text) {
      const res = W.parsePaste(text, S.paint.no), ok = res.filter((x) => x.ok); pasteOut.textContent = '';
      res.forEach((x) => { const li = el('li', x.ok ? '' : 'is-flag'), box = el('div'); add(box, el('q', '', x.line), el('span', '', x.ok ? 'Read as ' + (x.room.name !== 'Room' ? x.room.name + ', ' : '') + W.num(x.room.l) + ' × ' + W.num(x.room.w) + ' × ' + W.num(x.room.h) + ' m, ' + W.plural(x.room.coats, 'coat') + ' of ' + W.finish(x.room.finish).name.toLowerCase() : 'Not read. ' + x.why + ' Nothing was guessed.')); li.append(box); pasteOut.append(li); });
      if (res.length) { const li = el('li', 'read-go'), b = btn('pill pill-ink', ok.length ? 'Add the ' + W.plural(ok.length, 'room') + ' we could read' : 'Nothing readable to add'); b.disabled = !ok.length; b.id = 'paste-add';
        b.onclick = () => { const added = ok.map((x, i) => Object.assign({}, x.room, { id: 'r' + (uid++), name: x.room.name === 'Room' ? 'Room ' + (rooms.length + i + 1) : x.room.name, colour: x.got.some((g) => g[0] === 'Colour') ? x.room.colour : null })); rooms.push(...added); const ids = added.map((r) => r.id); record('Added ' + W.plural(added.length, 'room') + ' from a pasted list', () => { rooms = rooms.filter((r) => !ids.includes(r.id)); }); commit(null, true); b.disabled = true; b.textContent = 'Added'; };
        add(li, b, el('span', '', ok.length + ' read · ' + (res.length - ok.length) + ' flagged')); pasteOut.append(li); }
      pasteOut.dataset.read = ok.length; pasteOut.dataset.flagged = res.length - ok.length; return res;
    }
    $('#pane-paste').addEventListener('submit', (e) => { e.preventDefault(); readPaste(pasteIn.value); });
    $('#paste-try').addEventListener('click', () => { pasteIn.value = SAMPLE; readPaste(SAMPLE); });
    const tabs = $$('.tabs [role=tab]');
    const showTab = (id) => tabs.forEach((t) => { const on = t.id === id; t.setAttribute('aria-selected', String(on)); $('#' + t.getAttribute('aria-controls')).hidden = !on; });
    tabs.forEach((t) => t.addEventListener('click', () => showTab(t.id)));

    doc.addEventListener('wpd:paint', () => { drawRooms(); drawQuote(); });
    drawRooms(); drawQuote(); drawLog();
    window.WPDS.work = { readSentence, readPaste, showTab, SAMPLE, get rooms() { return rooms; }, patchRoom, log, setRooms(list) { rooms = list; commit(null, true); } };
  }

  /* ---------- brush-outs: the slip you hand over ---------- */
  if (page === 'brush-outs/') {
    const R = D.RULES.brushOut;
    let cards = store.get('cards', []).filter((n) => W.colour(n)).slice(0, R.max);
    const chips = $$('[data-pick]'), list = $('#slip-cards'), name = $('#slip-name');
    name.value = store.get('slipname', '');
    const how = () => ($('input[name=how]:checked') || {}).value || 'collect';
    function text() {
      const rooms = Rooms.solid(Rooms.load()), q = W.quote(rooms), conf = store.get('quote', null), ok = !!(conf && conf.key === Rooms.key(Rooms.load()));
      const lines = ['Watching Paint Dry: counter slip ' + $('#slip-no').textContent, name.value ? 'For: ' + name.value : null, '', 'Brush-outs to make:'];
      cards.forEach((n) => { const c = W.colour(n); lines.push('  No. ' + c.no + ' ' + c.name); }); if (!cards.length) lines.push('  none');
      lines.push('', 'Paint to mix after (' + (ok ? 'confirmed' : 'draft') + '):');
      q.lines.forEach((l) => lines.push('  No. ' + l.colour.no + ' ' + l.colour.name + ', ' + l.finish.name.toLowerCase() + ': ' + W.num(l.litres) + ' L, ' + l.tinsText + ', ' + W.pounds(l.price)));
      lines.push('  Rooms: ' + rooms.map((r) => r.name + ' ' + W.num(r.l) + ' × ' + W.num(r.w) + ' × ' + W.num(r.h) + ' m, ' + r.coats + ' coats').join('; '));
      lines.push('', how() === 'post' ? 'Post the cards.' : 'Will collect.', 'To pay: ' + $('#slip-total').textContent);
      return lines.filter((l) => l != null).join('\n');
    }
    function draw() {
      store.set('cards', cards);
      chips.forEach((b) => b.setAttribute('aria-pressed', String(cards.includes(+b.dataset.pick))));
      list.textContent = '';
      if (!cards.length) list.append(el('li', 'slip-empty', 'No colours yet. Pick from the card.'));
      cards.forEach((n) => { const c = W.colour(n), li = el('li'), dot = el('i'), x = btn('', 'Take off'); dot.style.setProperty('--c', c.hex); x.setAttribute('aria-label', 'Take ' + c.name + ' off the slip'); x.onclick = () => { cards = cards.filter((k) => k !== n); draw(); }; add(li, dot, doc.createTextNode('No. ' + c.no + ' ' + c.name), x); list.append(li); });
      const rooms = Rooms.load(), solid = Rooms.solid(rooms), q = W.quote(solid), conf = store.get('quote', null), ok = !!(conf && conf.key === Rooms.key(rooms)), paintBox = $('#slip-paint');
      paintBox.textContent = '';
      q.lines.forEach((l) => { const p = el('p'); add(p, el('b', '', 'No. ' + l.colour.no + ' ' + l.colour.name), doc.createTextNode(', ' + l.finish.name.toLowerCase() + ': ' + W.num(l.litres) + ' L, ' + l.tinsText + ', ' + W.pounds(l.price))); paintBox.append(p); });
      const st = el('p'); add(st, doc.createTextNode((ok ? 'Confirmed by you at ' + conf.at + '. ' : 'Still a draft. ')), a('', ok ? 'Change it' : 'Check the numbers', 'how-much/')); paintBox.append(st);
      const post = how() === 'post' && cards.length ? R.post : 0, total = cards.length * R.price + post;
      $('#slip-cards-sum').textContent = cards.length + ' × ' + W.pounds(R.price);
      $('#slip-post').textContent = how() === 'post' ? W.pounds(post) : 'Collecting';
      $('#slip-total').textContent = W.pounds(total);
      $('#slip-ready').textContent = 'Ready: ' + (how() === 'post' ? 'posted the next working day' : 'from 7.30 the next morning') + ', if the counter has this by ' + D.RULES.delivery.cutoff + '.';
      // the slip number is made from what is on it, so the same slip always reads the same
      let hsh = 7; const body = cards.join('.') + '|' + Rooms.key(rooms) + '|' + how(); for (let i = 0; i < body.length; i++) hsh = (hsh * 31 + body.charCodeAt(i)) % 1679616;
      $('#slip-no').textContent = 'WPD-' + hsh.toString(36).toUpperCase().padStart(4, '0');
    }
    chips.forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.pick; if (cards.includes(n)) cards = cards.filter((k) => k !== n); else if (cards.length >= R.max) { S.toast(W.cap(W.word(R.max)) + ' is the most in one order. Take one off first.'); return; } else cards.push(n); draw(); }));
    $$('input[name=how]').forEach((r) => r.addEventListener('change', draw));
    name.addEventListener('input', () => store.set('slipname', name.value));
    $('#slip-print').addEventListener('click', () => window.print());
    $('#slip-copy').addEventListener('click', () => { const t = text(), done = () => S.toast('Slip copied. Paste it anywhere.'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => S.toast('Copying was blocked. Use Print instead.')); else S.toast('Copying is not available here. Use Print instead.'); $('#slip').dataset.text = t; });
    draw();
    window.WPDS.slip = { text, set(list) { cards = list.slice(0, R.max); draw(); } };
  }
})();
