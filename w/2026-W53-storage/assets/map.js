// 빈방 — 지도와 목록. 층 · 핀 · 설명 칸의 움직이는 차례는 Codrops 「Interactive 3D Mall Map」(MIT)의 main.js 를 라이브러리 없이 다시 쓴 것이다.
// 그 위에 얹은 것: 찾기 칸에서 짐과 물음 읽기, 맡길 짐 셈, 설명 칸 안에서 방 잡기.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const D = globalThis.BBD, B = globalThis.BB, { won, ko, mo, josa } = B;
  const nb = (s) => s.replace(/ · /g, '\u00a0· ');
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (v === false || v == null) continue; if (k === 'text') e.textContent = nb(v); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } for (const c of kids.flat()) if (c != null && c !== false) e.append(typeof c === 'string' ? nb(c) : c); return e; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 65.625em), (max-height: 40.625em)');
  const mall = $('.mall'), main = $('.main'), levelsEl = $('.levels'), levels = $$('.level'), around = $('.surroundings');
  const nav = $('.mallnav'), up = $('.mallnav__button--up'), down = $('.mallnav__button--down'), all = $('.mallnav__button--all-levels');
  const content = $('.content'), closeBtn = $('.content__button'), pins = $$('.pin'), key = $('.key');
  const ul = $('.list'), rows = $$('.list__item'), none = $('.list__none'), form = $('.search'), input = $('.search__input'), sortBtn = $('#sort'), say = $('.say'), goods = $('.goods');
  const ORDER = D.ROOMS.map((r) => r.id), typeOf = (no) => ORDER.find((id) => D.UNITS[id].some((u) => u.no === no)), rowOf = (type) => rows.find((r) => r.dataset.type === type), levelOf = (type) => +rowOf(type).dataset.level;
  let selected = 0, expanded = false, moving = false, open = null, back = null, big = false, found = null;

  // 이 브라우저에만 남긴다. 시연(?ax=)은 아무것도 남기지 않는다
  const demo = /[?&]ax=\d/.test(location.search);
  const store = (area, k, v) => { if (demo) return null; try { const s = globalThis[area]; if (v === undefined) return JSON.parse(s.getItem(k)); if (v === null) s.removeItem(k); else s.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } return null; };
  const fresh = () => ({ items: {}, months: 1, lock: true, mode: 'cheap', min: null, ack: [] });
  let st = Object.assign(fresh(), store('sessionStorage', 'bb-goods')), logs = store('sessionStorage', 'bb-log') || [], hold = store('localStorage', 'bb-hold'), notes = [];
  const saveGoods = () => { store('sessionStorage', 'bb-goods', st); store('sessionStorage', 'bb-log', logs); };
  const count = () => Object.keys(st.items).length;
  const nameOf = (id, q) => { const it = B.byId(id); return `${it.name} ${q}${it.unit}`; };
  const quoteFor = (type) => { const q = B.quote({ ...st, min: type }); return q.ok && q.room.id === type ? q : null; };

  // 전환이 끝나면 부른다. 움직임 줄이기에서는 바로, 전환이 끊겨도 1.8초 안에는 부른다
  const onEnd = (node, fn) => {
    if (calm.matches) return fn();
    let done = false; const run = () => { if (done) return; done = true; node.removeEventListener('transitionend', on); fn(); };
    const on = (e) => { if (e.target === node && e.propertyName === 'transform') run(); };
    node.addEventListener('transitionend', on); setTimeout(run, 1800);
  };
  const item = (no) => $(`.content__item[data-space="${no}"]`), pin = (no) => $(`.pin[data-space="${no}"]`), space = (no) => $(`.map__space[data-space="${no}"]`);
  const src = (s, text) => el('a', { href: s[0] + '#' + s[1], text });

  // ── 찾기 칸 읽기: 짐 · 못 넣는 것 · 층과 평수 · 물음 차례로 본다. 표에 없으면 없다고 한다
  function faqOf(text) {
    const flat = text.replace(/\s+/g, ''), words = text.split(/[\s,.?!]+/).filter(Boolean); let best = null, score = 0;
    for (const f of D.FAQ) { let s = 0; for (const k of f.k) { const kk = k.replace(/\s+/g, ''); if (kk.length === 1 ? words.some((w) => w.startsWith(kk) && w.length <= 3) : flat.includes(kk)) s += Math.max(2, kk.length); } if (s > score) { score = s; best = f; } }
    if (score < 4 && /주소|어디|위치|찾아가|오시는|약도|주차/.test(flat)) return { a: `${D.SHOP.addr}입니다. 건물 앞에 30분까지 차를 댈 수 있습니다.`, src: ['visit/', 'map', '오시는 길'] };
    if (score < 4 && /전화|연락처|메일/.test(flat)) return { a: `접수대 ${D.SHOP.tel}, ${D.SHOP.desk}입니다.`, src: ['visit/', 'tel', '연락처'] };
    if (score < 4 && /얼마|값|가격|요금|비용/.test(flat)) return { a: `한 달 ${ko(D.ROOMS[0].price)}부터 ${ko(D.ROOMS.at(-1).price)}까지입니다. 짐을 적으시면 맞는 방을 골라 드립니다.`, src: ['price/', 't-rooms', '요금'] };
    return best;
  }
  function read(text) {
    const t = text.trim().replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, ''); if (!t) return null;
    const p = B.parse(t), ids = Object.keys(p.items), out = { lines: [], types: null, goods: null, months: p.months, unknown: p.unknown };
    for (const b of p.banned) out.lines.push([`${josa(b.word, '은', '는')} 넣으실 수 없습니다. ${b.ban.why}`, src(['guide/', 'ban-' + b.ban.id], '못 넣는 것')]);
    if (ids.length) {
      const q = B.quote({ items: p.items, months: p.months || 1 }); out.goods = p.items;
      out.types = q.ok ? ORDER.filter((id) => { const r = B.quote({ items: p.items, min: id }); return r.ok && r.room.id === id; }) : [];
      if (q.ok) out.lines.push([`${ids.map((id) => nameOf(id, p.items[id])).join(', ')}. ${q.room.name} 방에 들어갑니다.`]);
      else { const a = B.alerts({ items: p.items, months: 1 })[0]; out.lines.push([`${a.t} ${a.d}`, src(a.src, '요금')]); }
      const f = /까|나요|되요|돼요|\?/.test(t) && faqOf(t); if (f) out.lines.push([f.a, src(f.src, f.src[2])]);
      return out;
    }
    if (p.banned.length) return out;
    const words = t.toLowerCase().split(/\s+/);
    const plain = rows.filter((li) => { const hay = li.dataset.words.toLowerCase(), tight = hay.replace(/ /g, ''); return words.every((w) => hay.includes(w) || tight.includes(w)); });
    if (plain.length) { out.types = plain.map((li) => li.dataset.type); return out; }
    const f = faqOf(t); if (f) { out.lines.push([f.a, src(f.src, f.src[2])]); return out; }
    if (p.months) { out.lines.push([`${mo(p.months)} 맡기시면 방값에서 ${B.stay(p.months).off}%를 뺍니다. 맡길 짐도 적어 주십시오.`, src(['price/', 't-stay'], '할인표')]); return out; }
    out.types = []; out.lines.push([`「${t}」에 맞는 것을 찾지 못했습니다. 짐 이름이나 층, 평수로 적어 주십시오.`]);
    return out;
  }

  // ── 맡길 짐 바꾸기. 바꿀 때마다 기록이 남고, 기록마다 그 앞으로 돌아갈 수 있다
  function change(patch, label) {
    const prev = JSON.stringify(st); Object.assign(st, patch); if (JSON.stringify(st) === prev) return;
    if (!count()) st = Object.assign(fresh());
    logs = count() ? [{ label, prev }, ...logs].slice(0, 6) : []; saveGoods(); draw();
  }
  function undo(i) { st = JSON.parse(logs[i].prev); logs = logs.slice(i + 1); notes = []; saveGoods(); draw(); }
  function addGoods(items, months, label) { const patch = { items: { ...st.items, ...items }, ack: [], min: null }; if (months) patch.months = Math.min(12, months); change(patch, label); }
  function commit() {
    const r = read(input.value); if (!r) return; if (!r.goods) { found = r; draw(); return; }
    notes = r.lines.slice(0, -1).map((l) => l[0]).filter((l) => l.includes('없습니다.') && !l.includes('들어갑니다'));
    if (r.unknown.length) notes.push(`${r.unknown.map((u) => `「${u.replace(/(.{2,})(을|를|이랑|랑|하고|도)$/, '$1')}」`).join(' ')} 짐 표에 없어 넣지 않았습니다.`);
    input.value = ''; found = null; addGoods(r.goods, r.months, `${Object.entries(r.goods).map(([id, q]) => nameOf(id, q)).join(', ')} 넣음`);
  }
  // 여러 줄을 붙여 넣으면 줄마다 읽는다. 못 읽은 줄은 까닭을 적는다
  function paste(text) {
    const lines = B.parseLines(text), add = {}; for (const l of lines) if (l.ok) add[l.id] = Math.min(99, (add[l.id] || 0) + l.q);
    notes = lines.filter((l) => !l.ok).map((l) => (l.why === 'ban' ? `「${l.line}」 못 넣는 것입니다. ${l.ban.ban.why}` : l.why === 'many' ? `「${l.line}」 한 줄에 짐이 둘입니다. 나눠 적어 주십시오.` : `「${l.line}」 짐 표에 없습니다.`));
    const n = lines.filter((l) => l.ok).length; input.value = ''; found = null;
    if (n) addGoods(add, null, `붙여 넣은 ${lines.length}줄 가운데 ${n}줄 넣음`); else { found = { lines: notes.map((t) => [t]), types: null }; draw(); }
  }

  const monthPick = (v, on) => el('select', { 'aria-label': '맡기는 달수', onchange: (e) => on(+e.target.value) }, Array.from({ length: 12 }, (_, i) => { const off = B.stay(i + 1).off; return el('option', { value: i + 1, selected: i + 1 === v, text: `${mo(i + 1)}${off ? ` (${off}% 할인)` : ''}` }); }));
  function drawGoods() {
    goods.hidden = !count(); goods.replaceChildren(); if (!count()) return;
    const step = (id, d) => () => { const n = Math.min(99, st.items[id] + d), items = { ...st.items }; if (n > 0) items[id] = n; else delete items[id]; change({ items }, n > 0 ? `${B.byId(id).name} ${n}${josa(B.byId(id).unit, '으로', '로')}` : `${B.byId(id).name} 뺌`); const b = $(`[data-id="${id}"] button[data-d="${d}"]`, goods) || input; b.focus({ preventScroll: true }); };
    goods.append(el('h2', { text: '맡길 짐' }),
      el('ul', { class: 'goods__list' }, Object.entries(st.items).map(([id, q]) => el('li', { 'data-id': id }, el('span', { text: B.byId(id).name }), el('button', { type: 'button', 'data-d': -1, 'aria-label': `${B.byId(id).name} 하나 빼기`, onclick: step(id, -1), text: '−' }), el('output', { text: `${q}${B.byId(id).unit}` }), el('button', { type: 'button', 'data-d': 1, 'aria-label': `${B.byId(id).name} 하나 더하기`, onclick: step(id, 1), text: '+' })))),
      el('p', { class: 'goods__months' }, monthPick(st.months, (m) => change({ months: m, mode: st.mode === 'long' ? 'cheap' : st.mode }, `${mo(m)}로`)), ' 맡깁니다'));
    for (const n of notes) goods.append(el('p', { class: 'goods__note', text: n }));
    const al = el('div', { class: 'goods__alerts' });
    for (const a of B.alerts(st)) al.append(el('p', { 'data-id': a.id }, a.t + ' ' + a.d, a.fix ? a.fix.map((f) => [' ', el('button', { type: 'button', class: 'text', text: f.label, onclick: () => (f.k === 'min' ? change({ min: f.v }, '2층 방으로') : change({ ack: [...st.ack, f.v] }, '지하에 두기로')) })]).flat() : null));
    if (al.children.length) goods.append(al);
    // 같은 짐을 세 가지로 셈한다
    const opts = B.options(st.items, st.months);
    if (B.quote(st).ok) goods.append(el('h2', { text: ['', '셈', '두 가지 셈', '세 가지 셈'][opts.length] }), el('ul', { class: 'goods__opts' }, opts.map((o) => el('li', {}, el('button', { type: 'button', 'data-mode': o.mode, 'aria-pressed': String(st.mode === o.mode && st.months === o.months), onclick: () => { change({ mode: o.mode, months: o.months }, `「${o.name}」로`); goLevel(levelOf(o.q.room.id)); toMap(); } }, el('b', { text: `월 ${won(o.q.monthly)}` }), el('span', { text: `${o.name} · ${o.q.room.name} · ${mo(o.months)}` }), el('span', { class: 'list__fit', text: o.why }))))));
    if (logs.length) goods.append(el('ol', { class: 'goods__log', 'aria-label': '바꾼 기록' }, logs.slice(0, 3).map((l, i) => el('li', {}, el('span', { text: l.label }), ' ', el('button', { type: 'button', class: 'text', text: '되돌리기', 'aria-label': `되돌리기: ${l.label}`, onclick: () => undo(i) })))));
    goods.append(el('p', { class: 'goods__end' }, el('button', { type: 'button', class: 'text', text: '짐 모두 비우기', onclick: () => { notes = []; change({ items: {} }, ''); input.focus({ preventScroll: true }); } })));
  }

  // ── 목록: 층으로 거르기 + 찾기 + 맡길 짐이 들어가는 방 + 차례
  const freeOf = (type) => B.vacant(type).map((u) => u.no).filter((no) => !hold || hold.unit !== no);
  function drawList() {
    say.hidden = !found || !found.lines.length; say.replaceChildren();
    if (!say.hidden) {
      for (const [t, a] of found.lines) say.append(el('p', {}, t, a ? [' ', a] : null));
      if (found.goods) say.append(el('p', {}, el('button', { type: 'button', class: 'text', text: '이 짐으로 셈하기', onclick: commit })));
    }
    const fit = found && found.types ? found.types : count() ? ORDER.filter(quoteFor) : ORDER;
    const sorted = [...rows].sort((a, b) => (big ? b.dataset.size - a.dataset.size : a.dataset.size - b.dataset.size)); let shown = 0;
    for (const li of sorted) {
      ul.append(li); const type = li.dataset.type, f = freeOf(type), mine = hold && typeOf(hold.unit) === type;
      li.hidden = !((!selected || +li.dataset.level === selected) && fit.includes(type)); if (!li.hidden) shown++;
      $('.list__free', li).textContent = nb([f.length ? `${f.join(' · ')}호, ${['', '한', '두', '세', '네'][f.length]} 칸 비었습니다` : '', mine ? `${hold.unit}호를 잡으셨습니다` : ''].filter(Boolean).join('. '));
    }
    none.hidden = shown > 0;
    none.textContent = shown ? '' : selected === 2 ? '1층에는 방이 없습니다. 접수대와 손수레가 있습니다.' : selected && fit.length ? `이 층에는 맞는 빈방이 없습니다. ${B.room(fit[0]).floor}에 있습니다.` : count() && !found ? '짐이 다 들어가는 방이 없습니다.' : found && found.lines.length ? '' : '맞는 빈방이 없습니다.';
    for (const p of pins) { const no = p.dataset.space, off = !fit.includes(p.dataset.type), mine = !!hold && hold.unit === no; p.classList.toggle('pin--off', off); p.classList.toggle('pin--mine', mine); $('b', p).textContent = mine ? '내 방' : B.man(B.room(p.dataset.type).price); space(no).classList.toggle('map__space--off', off); space(no).classList.toggle('map__space--mine', mine); }
  }
  function draw() { drawGoods(); drawList(); if (open) panel(open); }

  function setNav() {
    down.disabled = !!open || selected === 1; up.disabled = !!open || selected === levels.length;
    nav.classList.toggle('mallnav--hidden', !selected); nav.inert = !selected; key.classList.toggle('key--hidden', !!open);
  }
  const setInert = () => levels.forEach((l, i) => { l.inert = !!selected && selected !== i + 1; $('.level__name', l).tabIndex = selected ? -1 : 0; });
  const showPins = (l, on) => { const p = $('.level__pins', l); p.classList.toggle('level__pins--active', on); p.inert = !on; };
  const setSelected = (n) => { levels.forEach((l, i) => { l.classList.toggle('level--below', !!n && i + 1 < n); l.classList.toggle('level--above', !!n && i + 1 > n); l.style.setProperty('--far', n ? Math.abs(i + 1 - n) : 0); }); levelsEl.classList.toggle('levels--selected', !!n); };

  // ── 층 하나 열기
  function showLevel(n) {
    if (expanded || selected) return;
    const lv = levels[n - 1], byKey = $('.level__name', lv).matches(':focus-visible'); selected = n; setNav(); setInert(); setSelected(n);
    lv.classList.add('level--current');
    onEnd(lv, () => { if (selected !== n) return; levelsEl.classList.add('levels--open'); showPins(lv, true); expanded = true; if (byKey && !open) ($('.pin', lv) || all).focus({ preventScroll: true }); });
    around.classList.add('surroundings--hidden'); drawList();
  }
  function showAll() {
    if (moving || !selected) return;
    if (open) closeContent();
    const lv = levels[selected - 1], had = nav.contains(document.activeElement) || lv.contains(document.activeElement);
    expanded = false; lv.classList.remove('level--current'); levelsEl.classList.remove('levels--open'); showPins(lv, false);
    selected = 0; setSelected(0); setNav(); setInert(); around.classList.remove('surroundings--hidden'); drawList();
    if (had) $('.level__name', lv).focus({ preventScroll: true });
  }
  function navigate(n) {
    if (moving || !expanded || open || n === selected || n < 1 || n > levels.length) return;
    moving = true; const cur = levels[selected - 1], next = levels[n - 1], out = n > selected ? 'level--moveOutDown' : 'level--moveOutUp';
    showPins(cur, false); selected = n; setNav(); setInert();
    cur.classList.add(out); next.classList.add('level--current');
    onEnd(cur, () => { cur.classList.remove(out, 'level--current'); setSelected(n); showPins(next, true); moving = false; });
    drawList();
  }
  function goLevel(n) { if (open) closeContent(); if (selected) navigate(n); else showLevel(n); }
  const toMap = () => { if (small.matches) scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' }); };

  // ── 설명 칸 안: 방 설명 → 날짜 → 확인
  let stepNow = 'info', draft = null;
  const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const korDay = (s) => { const [, m, d] = s.split('-').map(Number); return `${m}월 ${d}일`; };
  function panel(no) {
    const box = item(no), type = box.dataset.type, r = B.room(type), text = $('.content__text', box), sum = $('.sum', box), mine = hold && hold.unit === no;
    $('.content__desc', box).hidden = !!mine; $('.slip', box)?.remove(); $('.take', text)?.remove(); $('.take-form', text)?.remove(); $('.fit', text)?.remove();
    const plain = $$('p', text); plain.forEach((p) => { p.hidden = stepNow === 'date'; });
    if (mine) { sum.hidden = true; sum.before(slip(hold)); return; }
    const q = quoteFor(type);
    if (count()) text.prepend(el('p', { class: 'fit', text: q ? `맡길 짐이 방의 ${q.pick.pct}%를 채웁니다.` : '맡길 짐이 이 방에는 다 들어가지 않습니다.' }));
    if (stepNow === 'date') text.append(dateForm(no, r)); else text.append(el('button', { type: 'button', class: 'take', text: '방 잡기', onclick: () => { stepNow = 'date'; panel(no); $('input[type=date]', box).focus({ preventScroll: true }); } }));
    drawSum(sum, type, q);
  }
  // 셈: 줄마다 어디서 나온 값인지 고리를 달고, 짐이 있으면 방을 고른 차례도 적는다
  function drawSum(sum, type, q) {
    sum.hidden = !q || (!count() && stepNow !== 'date'); sum.replaceChildren(); if (sum.hidden) return;
    sum.append(el('table', { class: 'sum__lines' }, el('caption', { text: `${mo(q.months)} 셈` }), el('tbody', {}, q.lines.map((l) => el('tr', { 'data-key': l.key }, el('th', { scope: 'row', text: l.label }), el('td', { text: l.calc }), el('td', { text: (l.amount < 0 ? '−' : '') + won(Math.abs(l.amount)) }), el('td', {}, src(l.src, l.rule))))), el('tfoot', {}, el('tr', {}, el('th', { scope: 'row', colspan: 2, text: '모두' }), el('td', { text: won(q.total) }), el('td')))));
    if (!count()) return;
    const s = q.pick.sum, own = B.quote(st), long = [...s.rows].sort((a, b) => b.it.long - a.it.long)[0].it;
    const tried = own.pick.tried.map((t) => (t.why === 'vol' ? `${t.r.name}에는 ${B.m3(t.cap)}까지 들어가 모자랍니다.` : t.why === 'long' ? `${t.r.name} 방바닥은 ${josa(t.it.name, '이', '가')} 눕기에 짧습니다.` : `${t.r.name}은 지하라 뺐습니다.`));
    sum.append(el('div', { class: 'sum__steps' }, el('p', { text: '방을 고른 셈' }), el('ol', {}, [
      `짐 부피는 ${B.m3(s.vol)}입니다.`, `방 부피의 ${Math.round(q.pick.fill * 100)}%까지 넣습니다.`, `${[...tried, `${own.room.name}에 들어갑니다.`].join(' ')}`, `가장 긴 짐은 ${long.name} ${long.long.toFixed(1)}m입니다.`, `${won(q.room.price)} × ${q.months}달에서 ${q.stay.off}%를 빼고 자물쇠 ${won(q.lines[2].amount)}을 더합니다.`].map((t) => el('li', { text: t })))));
  }
  function dateForm(no, r) {
    const today = day(new Date()); draft = draft && draft.no === no ? draft : { no, date: today };
    const q = quoteFor(r.id) || B.quote({ items: {}, months: st.months, lock: st.lock, min: r.id });
    const set = (patch) => { if (count()) change(patch, patch.months ? `${mo(patch.months)}로` : '자물쇠 바꿈'); else { Object.assign(st, patch); saveGoods(); panel(no); } };
    return el('form', { class: 'take-form', onsubmit: (e) => { e.preventDefault(); confirm(no, r); } },
      hold ? el('p', { text: `잡아 두신 ${hold.unit}호는 취소됩니다.` }) : null,
      el('label', {}, '넣는 날', el('input', { type: 'date', required: true, min: today, value: draft.date, onchange: (e) => { draft.date = e.target.value; } })),
      el('label', {}, '맡기는 달수', monthPick(st.months, (m) => { set({ months: m, mode: st.mode === 'long' ? 'cheap' : st.mode }); $('select', item(no)).focus({ preventScroll: true }); })),
      el('label', { class: 'take-form__check' }, el('input', { type: 'checkbox', checked: !st.lock, onchange: (e) => { set({ lock: !e.target.checked }); $('.take-form__check input', item(no)).focus({ preventScroll: true }); } }), '자물쇠를 가져갑니다'),
      el('p', { class: 'take-form__sum', text: `첫 달에 ${won(q.first)}을 냅니다.` }),
      el('p', {}, el('button', { type: 'submit', class: 'take', text: '확인' }), el('button', { type: 'button', class: 'text', text: '그만두기', onclick: () => { stepNow = 'info'; panel(no); $('.take', item(no)).focus({ preventScroll: true }); } })));
  }
  function confirm(no, r) {
    if (!draft.date) return; const d = new Date(), ymd = day(d).slice(2).replace(/-/g, ''), last = store('localStorage', 'bb-seq'), n = last && last.d === ymd ? last.n + 1 : 1; store('localStorage', 'bb-seq', { d: ymd, n });
    hold = { no: `BB-${ymd}-${String(n).padStart(2, '0')}`, unit: no, date: draft.date, items: quoteFor(r.id) ? st.items : {}, months: st.months, lock: st.lock, mode: st.mode };
    store('localStorage', 'bb-hold', hold); stepNow = 'info'; draft = null; draw(); $('.slip', item(no)).focus({ preventScroll: true }); item(no).scrollTop = 0;
  }
  // 접수표: 접수대가 보는 한 장. 짐마다 둘 자리를 규칙으로 붙인다
  function slip(h) {
    const type = typeOf(h.unit), r = B.room(type), q = B.quote({ items: h.items, months: h.months, lock: h.lock, mode: h.mode, min: type }), s = q.pick.sum;
    const where = (it) => [it.kg > D.HEAVY || (!it.stand && it.long >= 1) ? '바닥' : '선반', it.stand ? (it.long >= 1 ? '세워서' : '') : '눕혀서', it.humid && !r.humid ? '습기 주의' : ''].filter(Boolean).join(', ');
    return el('div', { class: 'slip', tabindex: '-1' },
      el('p', { class: 'slip__say', text: `${h.unit}호를 잡았습니다. ${korDay(h.date)}에 접수대로 오십시오.` }),
      el('dl', {}, [['접수 번호', h.no], ['넣는 날', korDay(h.date)], ['맡기는 달수', mo(h.months)], ['첫 달', won(q.first)], ...(h.months > 1 ? [[`${mo(h.months)} 모두`, won(q.total)]] : []), ['가져오실 것', h.lock ? '신분증' : '신분증, 자물쇠']].map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { text: b })))),
      s.n ? el('table', { class: 'sum__lines' }, el('caption', { text: '짐과 둘 자리' }), el('tbody', {}, s.rows.map((x) => el('tr', {}, el('th', { scope: 'row', text: x.it.name }), el('td', { text: `${x.q}${x.it.unit}` }), el('td', { text: `${x.kg}kg` }), el('td', { text: where(x.it) }))))) : null,
      el('p', { text: '이 브라우저에만 저장됩니다.' }),
      el('p', {}, el('button', { type: 'button', class: 'text', text: '접수표 인쇄', onclick: () => print() }), el('button', { type: 'button', class: 'text', text: '방 취소하기', onclick: () => { const no = h.unit; hold = null; store('localStorage', 'bb-hold', null); draw(); $('.take', item(no)).focus({ preventScroll: true }); } })));
  }

  // ── 방 하나 열기
  function mark(no, on) {
    item(no).classList.toggle('content__item--current', on); item(no).inert = !on;
    pin(no).classList.toggle('pin--active', on); rowOf(typeOf(no)).classList.toggle('list__item--active', on); space(no).classList.toggle('map__space--selected', on);
  }
  function openContent(no, from) {
    $$('.content__item--hover').forEach((e) => e.classList.remove('content__item--hover'));
    if (open) mark(open, false);
    const first = !open; open = no; back = from; stepNow = 'info'; panel(no); mark(no, true);
    if (first) { closeBtn.classList.remove('content__button--hidden'); mall.classList.add('mall--content-open'); document.body.classList.add('is-open'); setNav(); onEnd(item(no), () => { if (open) content.classList.add('content--open'); }); }
    item(no).scrollTop = 0; item(no).focus({ preventScroll: true });
  }
  function closeContent() {
    if (!open) return;
    content.classList.remove('content--open'); const no = open; mark(no, false); open = null; stepNow = 'info';
    closeBtn.classList.add('content__button--hidden'); mall.classList.remove('mall--content-open'); document.body.classList.remove('is-open'); setNav();
    const to = back && back.offsetParent && !back.closest('[inert]') ? back : pin(no); if (!to.closest('[inert]')) to.focus({ preventScroll: true });
  }
  // 목록 한 줄: 그 층을 열고 핀을 보인다. 빈 칸이 하나뿐이면 그 방까지 연다
  function pickRow(type, from) {
    const units = B.vacant(type), n = levelOf(type); toMap();
    if (selected && selected !== n) return goLevel(n); showLevel(n);
    if (units.length === 1) openContent(units[0].no, from);
  }

  levels.forEach((l, i) => l.addEventListener('click', () => showLevel(i + 1)));
  all.addEventListener('click', showAll); up.addEventListener('click', () => navigate(selected + 1)); down.addEventListener('click', () => navigate(selected - 1));
  for (const p of pins) {
    const it = item(p.dataset.space), hover = (on) => () => { if (!open) it.classList.toggle('content__item--hover', on); };
    p.addEventListener('mouseenter', hover(true)); p.addEventListener('mouseleave', hover(false)); p.addEventListener('focus', hover(true)); p.addEventListener('blur', hover(false));
    p.addEventListener('click', (e) => { e.stopPropagation(); toMap(); openContent(p.dataset.space, p); });
  }
  closeBtn.addEventListener('click', closeContent);
  for (const li of rows) $('.list__link', li).addEventListener('click', (e) => pickRow(li.dataset.type, e.currentTarget));
  $('.open-search').addEventListener('click', () => { input.focus({ preventScroll: true }); form.scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' }); });
  input.addEventListener('input', () => { found = read(input.value); drawList(); });
  input.addEventListener('paste', (e) => { const t = e.clipboardData.getData('text'); if (/\S\s*\n\s*\S/.test(t)) { e.preventDefault(); paste(t); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); commit(); });
  sortBtn.addEventListener('click', () => { big = !big; $('span', sortBtn).textContent = big ? '큰 방부터' : '작은 방부터'; sortBtn.setAttribute('aria-label', big ? '지금 큰 방부터 보입니다. 누르면 작은 방부터 보입니다' : '지금 작은 방부터 보입니다. 누르면 큰 방부터 보입니다'); drawList(); });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (open) closeContent(); else if (expanded) showAll(); });

  draw();
  // 다른 쪽에서 넘어온 것: ?q=찾는 말, #r03 = 그 크기의 층, #204 = 그 방
  const q = new URLSearchParams(location.search).get('q'); if (q) { input.value = q; found = read(q); drawList(); }
  const go = () => { const h = location.hash.slice(1); if (ORDER.includes(h)) { scrollTo(0, 0); if (selected !== levelOf(h)) goLevel(levelOf(h)); } else if (typeOf(h) && pin(h)) { showLevel(levelOf(typeOf(h))); openContent(h, null); } };
  addEventListener('hashchange', go); go();
  globalThis.BBM = { $, input, goods, say, set(items, months) { st = fresh(); logs = []; notes = []; change({ items, months }, '보기 짐 넣음'); }, change, undo, commit, paste, showLevel, openContent, take(no) { stepNow = 'date'; panel(no); }, confirm(no) { $('.take-form', item(no)).requestSubmit(); }, item };
})();
