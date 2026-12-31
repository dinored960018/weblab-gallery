// 빈방 — 값 쪽. 짐을 고르거나 적으면 calc.js 의 규칙으로 방과 값을 센다.
(function () {
  'use strict';
  const { $, $$, el, store, rel, reduced, josa } = BBS, D = BBD, B = BB;
  const fresh = () => ({ items: {}, months: 1, lock: true, mode: 'cheap', min: null, ack: [], status: 'draft', no: null, unit: null, name: '', date: '' });
  let st = Object.assign(fresh(), store.get('bb-q', {}));
  let logs = store.get('bb-q-log', []);
  let banned = [];
  let seq = logs.reduce((m, l) => Math.max(m, l.id), 0);
  const save = () => { store.set('bb-q', st); store.set('bb-q-log', logs); };
  const fixed = () => st.status === 'fixed';
  const nameOf = (id, q) => { const it = B.byId(id); return `${it.name} ${q}${it.unit}`; };

  // 바꾸면 기록에 남긴다. 되돌리기는 그 기록 바로 앞 모습으로 간다
  function change(patch, label) {
    if (fixed()) return false;
    const prev = JSON.stringify(st);
    Object.assign(st, typeof patch === 'function' ? patch(st) : patch);
    if (st.min && !D.ROOMS.some((r) => r.id === st.min)) st.min = null;
    if (JSON.stringify(st) === prev) return false;
    logs.unshift({ id: ++seq, label, prev }); logs = logs.slice(0, 12);
    save(); paint(true); return true;
  }
  function undo(id) { const i = logs.findIndex((l) => l.id === id); if (i < 0 || fixed()) return; st = JSON.parse(logs[i].prev); logs = logs.slice(i + 1); banned = []; save(); paint(true); }
  const setItem = (id, n) => (s) => { const items = { ...s.items }; if (n > 0) items[id] = Math.min(99, n); else delete items[id]; return { items }; };

  // ── 그리기 ──
  let runTimer = [];
  function paint(run) {
    const q = B.quote(st), s = q.pick.sum, has = s.n > 0, lockOn = fixed();
    document.body.classList.toggle('is-locked', lockOn);
    // 고르는 칸
    for (const li of $$('.q-it')) { const n = st.items[li.dataset.id] || 0; $('.stp-n', li).textContent = n; li.classList.toggle('has', n > 0); }
    for (const g of $$('.q-gn')) { const n = D.ITEMS.filter((i) => i.group === g.dataset.g).reduce((a, i) => a + (st.items[i.id] || 0), 0); g.textContent = n ? `${n}개 고름` : ''; }
    for (const b of $$('[data-m]')) b.setAttribute('aria-pressed', String(+b.dataset.m === st.months));
    $('#q-months').value = st.months; $('#q-lock').checked = !st.lock;
    for (const n of $$('#q-in input, #q-in button, #q-in textarea, #hold input')) n.disabled = lockOn;
    // 방 카드
    const state = $('#q-state'); state.classList.toggle('is-fixed', lockOn); state.replaceChildren(el('b', { text: lockOn ? `확정 견적 ${st.no}` : '임시 견적' }), el('span', { text: lockOn ? '칸이 잠겼습니다. 고치려면 「다시 고치기」를 누르십시오' : '짐을 바꾸면 바로 다시 셉니다' }));
    const won = $('#q-won');
    if (!has) { $('#q-no').textContent = `빈방 ${B.vacantAll()}개`; $('#q-size').textContent = '빈방'; $('#q-fit').textContent = '짐을 골라 주십시오.'; $('#q-bar').style.width = '0%'; won.replaceChildren(); }
    else if (!q.ok) { $('#q-no').textContent = '맞는 방이 없습니다'; $('#q-size').textContent = '없음'; $('#q-fit').textContent = `짐 ${B.m3(s.vol)} · ${s.n}개 · ${s.kg}kg`; $('#q-bar').style.width = '100%'; won.replaceChildren(); }
    else {
      const r = q.room, vac = B.vacant(r.id), unit = vac.find((u) => u.no === st.unit) || vac[0];
      $('#q-no').textContent = unit ? `${unit.no}호 · ${r.floor} ${r.kind}` : `${r.floor} ${r.kind} · 지금은 만실`;
      $('#q-size').textContent = r.name;
      $('#q-fit').textContent = `짐 ${B.m3(s.vol)} · 방의 ${q.pick.pct}%가 찹니다`;
      $('#q-bar').style.width = Math.min(100, q.pick.pct) + '%';
      won.replaceChildren(document.createTextNode(`월 ${B.won(q.monthly)}`), el('small', { text: q.months > 1 ? `${q.months}달 모두 ${B.won(q.total)} · 첫 달 ${B.won(q.first)}` : `첫 달 ${B.won(q.first)}${st.lock ? '(자물쇠 포함)' : ''}` }));
    }
    $('#q-mini-r').textContent = !has ? '빈방' : q.ok ? q.room.name : '없음';
    $('#q-mini-t').textContent = !has ? '짐을 골라 주십시오' : q.ok ? `방의 ${q.pick.pct}% · 월 ${B.won(q.monthly)}` : '2평에도 들지 않습니다';
    // 알림
    const al = $('#q-alerts'); al.replaceChildren();
    for (const a of B.alerts(st, banned)) {
      const box = el('div', { class: 'al al-' + a.level, dataset: { id: a.id } }, el('b', { text: a.t }), el('p', {}, a.d + ' ', el('a', { href: a.src[0] === 'price/' ? '#' + a.src[1] : rel + a.src[0] + '#' + a.src[1], text: '근거 보기' })));
      if (a.fix && !lockOn) box.append(el('p', { class: 'al-fix' }, a.fix.map((f) => el('button', { type: 'button', text: f.label, onclick: () => (f.k === 'min' ? change({ min: f.v }, '습기 때문에 2층 방으로 올림') : change((x) => ({ ack: [...x.ack, f.v] }), '사물함에 그대로 두기로 함')) }))));
      al.append(box);
    }
    // 셈하는 차례
    const steps = $('#q-steps'); runTimer.forEach(clearTimeout); runTimer = [];
    const rows = [];
    if (has) {
      const fillPct = Math.round(q.pick.fill * 100), longest = s.rows.slice().sort((a, b) => b.it.long - a.it.long)[0].it;
      rows.push(['짐 부피를 더합니다', `${s.rows.map((x) => `${x.it.name} ${x.q} × ${x.it.vol.toFixed(2)}`).join(' + ')} = ${B.m3(s.vol)}`]);
      rows.push(['채울 수 있는 부피를 정합니다', `방 부피의 ${fillPct}%${st.mode === 'often' ? '(자주 꺼낼 짐)' : ''}${st.mode === 'long' ? ' · 지상층만' : ''}${st.min ? ` · ${B.room(st.min).name}부터` : ''}`]);
      const tried = q.pick.tried.map((t) => (t.why === 'vol' ? `${t.r.name} ${B.m3(t.cap)}에는 안 듭니다` : t.why === 'long' ? `${t.r.name}은 ${t.it.name}보다 짧습니다` : `${t.r.name}은 지하라 뺐습니다`));
      rows.push(['가장 작은 방을 고릅니다', q.ok ? [...tried, `${q.room.name} ${B.m3(q.pick.cap)}에 듭니다`].join(' → ') : [...tried, '맞는 방이 없습니다'].join(' → ')]);
      rows.push(['긴 짐을 봅니다', `가장 긴 짐은 ${longest.name} ${longest.long.toFixed(1)}m(${longest.stand ? '세워 둡니다' : '눕혀 둡니다'})${q.ok ? ` · ${q.room.name} 바닥의 긴 변 ${Math.max(q.room.w, q.room.d).toFixed(1)}m, 높이 ${q.room.h.toFixed(1)}m` : ''}`]);
      rows.push(['값을 셉니다', q.ok ? `${B.won(q.room.price)} × ${q.months}달 − ${q.stay.off}% + 자물쇠 ${B.won(q.lines[2].amount)} = ${B.won(q.total)}` : '방이 없어 세지 않았습니다']);
    }
    steps.replaceChildren(...(rows.length ? rows.map(([a, b], i) => el('li', { class: run && !reduced ? 'wait' : '' }, el('b', { text: String(i + 1) }), el('span', { text: a }), el('strong', { text: b }))) : [el('li', {}, el('b', { text: '·' }), el('span', { text: '짐을 고르면 다섯 줄로 셈을 보여 드립니다.' }))]));
    steps.dataset.done = run && !reduced && rows.length ? '0' : '1';
    if (run && !reduced) [...steps.children].forEach((li, i) => { runTimer.push(setTimeout(() => { li.className = 'run'; }, i * 130)); runTimer.push(setTimeout(() => { li.className = ''; if (i === rows.length - 1) steps.dataset.done = '1'; }, i * 130 + 260)); });
    // 견적 줄
    const tb = $('#q-lines tbody'), tf = $('#q-lines tfoot');
    if (!q.ok || !has) { tb.replaceChildren(el('tr', {}, el('td', { colspan: '4', text: has ? '맞는 방이 없어 견적을 내지 않았습니다.' : '짐을 고르면 줄마다 근거를 달아 견적을 냅니다.' }))); tf.replaceChildren(); }
    else {
      tb.replaceChildren(...q.lines.map((l) => el('tr', { dataset: { key: l.key } }, el('th', { scope: 'row', text: l.label }), el('td', { text: l.calc }), el('td', { class: 'num', text: (l.amount < 0 ? '−' : '') + B.won(Math.abs(l.amount)) }), el('td', {}, el('a', { href: l.src[0] === 'price/' ? '#' + l.src[1] : rel + l.src[0] + '#' + l.src[1], text: l.rule })))));
      tf.replaceChildren(el('tr', {}, el('th', { scope: 'row', colspan: '2', text: `${q.months}달 모두` }), el('td', { class: 'num', id: 'q-total', text: B.won(q.total) }), el('td')), el('tr', {}, el('th', { scope: 'row', colspan: '2', text: '방값 한 달 평균' }), el('td', { class: 'num', text: B.won(q.monthly) }), el('td')));
    }
    // 세 가지 안
    const ob = $('#q-opts');
    if (!has) ob.replaceChildren(el('p', { class: 'op-none', text: '짐을 고르면 같은 짐을 세 가지로 견줘 드립니다.' }));
    else ob.replaceChildren(...B.options(st.items, st.months).map((o) => {
      const cur = st.mode === o.mode && st.months === o.months, ok = o.q.ok;
      return el('div', { class: 'op' + (cur ? ' is-on' : ''), dataset: { mode: o.mode } }, el('h4', { text: o.name }), el('p', { class: 'op-room', text: ok ? o.q.room.name : '없음' }), el('p', { class: 'op-won', text: ok ? `월 ${B.won(o.q.monthly)} · ${o.months}달` : '맞는 방이 없습니다' }), el('p', { class: 'op-why', text: o.why + (ok ? ` 방의 ${o.q.pick.pct}%가 찹니다.` : '') }),
        el('button', { type: 'button', class: 'btn btn-line-p', disabled: cur || !ok || lockOn, text: cur ? '지금 이 안입니다' : '이 안으로 셈하기', onclick: () => change({ mode: o.mode, months: o.months }, `「${o.name}」 안을 고름`) }));
    }));
    // 방 잡기
    $('#q-confirm').hidden = lockOn; $('#q-confirm').disabled = !q.ok || !has; $('#q-edit').hidden = !lockOn; $('#q-ledger').hidden = !lockOn;
    if (lockOn) { $('#q-name').value = st.name; $('#q-date').value = st.date; }
    $('#q-hold-note').textContent = lockOn ? `${st.no} · ${st.unit ? st.unit + '호를 잡아 두었습니다.' : '빈방이 나면 잡습니다.'} 숙박부에 한 장이 생겼습니다. 이 브라우저에만 남습니다.` : '확정하면 번호가 붙고 칸이 잠깁니다. 이 브라우저에만 남고 어디로도 보내지 않습니다.';
    // 바꾼 기록
    const lg = $('#q-log');
    lg.replaceChildren(...(logs.length ? logs.map((l) => el('li', { dataset: { id: l.id } }, el('span', { text: l.label }), lockOn ? null : el('button', { type: 'button', text: '이 앞으로 되돌리기', onclick: () => undo(l.id) }))) : [el('li', { class: 'q-log-0', text: '아직 바꾼 것이 없습니다.' })]));
    $('#q-reset').disabled = lockOn;
  }

  // ── 확정 ──
  function confirmQ() {
    const q = B.quote(st); if (!q.ok || !q.pick.sum.n || fixed()) return false;
    const d = new Date(), ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const c = store.lget('bb-seq', { d: '', n: 0 }); const n = c.d === ymd ? c.n + 1 : 1; store.lset('bb-seq', { d: ymd, n });
    const prev = JSON.stringify(st), vac = B.vacant(q.room.id), unit = vac.find((u) => u.no === st.unit) || vac[0];
    st.status = 'fixed'; st.no = `BB-${ymd}-${String(n).padStart(2, '0')}`; st.unit = unit ? unit.no : null; st.name = $('#q-name').value.trim().slice(0, 20); st.date = $('#q-date').value;
    logs.unshift({ id: ++seq, label: `견적 확정 ${st.no}`, prev }); logs = logs.slice(0, 12);
    const led = store.lget('bb-ledger', []).filter((x) => x.no !== st.no);
    led.unshift({ no: st.no, at: d.toISOString(), name: st.name, date: st.date, items: st.items, months: st.months, mode: st.mode, lock: st.lock, min: st.min, unit: st.unit, done: [] });
    store.lset('bb-ledger', led.slice(0, 5)); save(); paint(false); return true;
  }
  function editQ() { if (!fixed()) return; store.lset('bb-ledger', store.lget('bb-ledger', []).filter((x) => x.no !== st.no)); st.status = 'draft'; st.no = null; save(); paint(false); }
  function reset() { if (fixed()) return; banned = []; $('#q-read').textContent = '짐 이름과 수, 달수를 읽습니다. 표에 없는 말은 넣지 않고 알려 드립니다.'; change(() => Object.assign(fresh()), '전부 비움'); }

  // ── 한 줄로 적기 ──
  function say(text) {
    const p = B.parse(text), out = $('#q-read'); banned = p.banned;
    const ids = Object.keys(p.items); out.replaceChildren();
    if (!ids.length && !p.months) { out.append(document.createTextNode(p.banned.length ? '받는 짐을 읽지 못했습니다. 아래 알림을 봐 주십시오.' : '읽은 짐이 없습니다. 짐 표에 있는 이름으로 적어 주십시오.')); paint(false); return p; }
    out.append(document.createTextNode('읽은 것'), ...ids.map((id) => el('b', { text: nameOf(id, p.items[id]) })));
    if (p.months) out.append(el('b', { text: `${p.months}달` }));
    if (p.unknown.length) out.append(document.createTextNode('넣지 않은 말'), ...p.unknown.map((u) => el('em', { text: u })));
    const patch = { ack: [], min: null }; if (ids.length) patch.items = p.items; if (p.months) patch.months = Math.min(36, p.months);
    if (!change(patch, `한 줄 읽기: ${text.slice(0, 30)}`)) paint(false);
    return p;
  }
  // ── 목록 붙여넣기 ──
  const WHY = { many: '한 줄에 짐이 둘 이상입니다. 줄을 나눠 주십시오.', none: '짐 표에 없습니다. 짐작해서 넣지 않았습니다.' };
  function readPaste() {
    const rows = B.parseLines($('#q-paste').value), box = $('#q-rows'); box.replaceChildren(); if (!rows.length) return rows;
    const ok = rows.filter((r) => r.ok);
    box.append(el('ul', { class: 'pr' }, rows.map((r) => el('li', { class: r.ok ? 'ok' : 'bad' }, el('b', { text: r.line }), el('span', { text: r.ok ? nameOf(r.id, r.q) : r.why === 'ban' ? `안 받는 짐입니다(${r.ban.ban.name}).` : r.why === 'extra' ? `「${r.extra}」${josa(r.extra, '을', '를')} 읽지 못했습니다. 짐작해서 넣지 않았습니다.` : WHY[r.why] })))));
    box.append(el('p', { class: 'q-btns' }, el('button', { type: 'button', class: 'btn btn-ink', id: 'q-paste-add', disabled: !ok.length || fixed(), text: `읽은 ${ok.length}줄 넣기`, onclick: () => change((s) => { const items = { ...s.items }; for (const r of ok) items[r.id] = Math.min(99, (items[r.id] || 0) + r.q); return { items }; }, `목록에서 ${ok.length}줄 넣음`) })));
    return rows;
  }

  // ── 손잡이 ──
  $('#q-in').addEventListener('click', (e) => {
    const b = e.target.closest('.stp-b'); if (b) { const id = b.closest('.q-it').dataset.id, n = (st.items[id] || 0) + +b.dataset.d; if (n < 0) return; change(setItem(id, n), `${B.byId(id).name} ${n}${B.byId(id).unit}${josa(B.byId(id).unit, '으로', '로')}`); return; }
    const m = e.target.closest('[data-m]'); if (m) change({ months: +m.dataset.m }, `${m.dataset.m}달로`);
  });
  $('#q-months').addEventListener('change', (e) => { const v = Math.max(1, Math.min(36, Math.round(+e.target.value) || 1)); e.target.value = v; change({ months: v }, `${v}달로`); });
  $('#q-lock').addEventListener('change', (e) => change({ lock: !e.target.checked }, e.target.checked ? '자물쇠를 가져오기로' : '자물쇠를 사기로'));
  $('#q-say').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#q-text').value.trim(); if (t) say(t); });
  $('#q-paste-read').addEventListener('click', readPaste);
  $('#q-paste-ex').addEventListener('click', () => { $('#q-paste-box').open = true; $('#q-paste').value = ['이불 2채', '상자 10개', '자전거', '김치 3통', '피아노 한 대', '책상이랑 의자'].join('\n'); readPaste(); });
  $('#hold').addEventListener('submit', (e) => { e.preventDefault(); confirmQ(); });
  $('#q-edit').addEventListener('click', editQ);
  $('#q-reset').addEventListener('click', reset);
  // 같은 쪽 안의 근거 고리는 표가 접혀 있으면 펴 준다
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = document.getElementById(a.getAttribute('href').slice(1)); const d = t && t.closest('details'); if (d) d.open = true; });

  // 첫 화면 · 물어보기 · 호수판에서 넘어온 짐
  const pick = store.get('bb-pick', null);
  if (pick) {
    try { sessionStorage.removeItem('bb-pick'); } catch (e) { /* 저장이 막힌 브라우저 */ }
    if (fixed()) { st = fresh(); logs = []; }
    const patch = { ack: [] }; if (pick.items) patch.items = pick.items; if (pick.months) patch.months = pick.months; if (pick.min) { patch.min = pick.min; patch.unit = pick.unit || null; }
    Object.assign(st, patch); logs.unshift({ id: ++seq, label: `${pick.from}에서 가져옴`, prev: JSON.stringify(fresh()) }); save();
  }
  const today = new Date(); $('#q-date').min = today.toISOString().slice(0, 10); if (!st.date) $('#q-date').value = today.toISOString().slice(0, 10);
  paint(false);
  for (const d of $$('.q-g')) if ($$('.q-it.has', d).length) d.open = true; // 고른 짐이 든 무리는 펴 둔다

  globalThis.BBQ = { state: () => st, change, undo, logs: () => logs, status: () => st.status, confirm: confirmQ, edit: editQ, reset, say, readPaste, fresh: () => { st = fresh(); logs = []; banned = []; save(); paint(false); } };
})();
