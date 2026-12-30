// 사람정류장 — 견적 화면. 문장 읽기 · 단계 · 근거 · 초안 · 살펴볼 것 · 세 가지 안 · 붙여넣기 · 기록 · 넘기기
(() => {
  'use strict';
  const S = window.SJS;
  if (!S || document.body.dataset.page !== 'quote') return;
  const D = window.SJ, C = window.SJC, { Q, set, store, el, $, $$, reduce } = S;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const tripText = (q) => (q.trip === 'one' ? '편도' : q.nights ? `${q.nights}박 ${q.nights + 1}일` : '당일 왕복');
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const btn = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };

  // ── 9. 바꾼 기록: 값을 바꾸는 모든 길이 이 함수를 지난다
  let log = store.get('log', []), uid = 0;
  const SHOW = [['trip', '일정', tripText], ['date', '출발하는 날', (q) => C.dateText(q.date)], ['time', '출발 시각', (q) => C.timeS(q.time)], ['back', '돌아오는 시각', (q) => (q.back ? C.timeS(q.back) : '정하지 않음')],
    ['zone', '타는 곳 지역', (q) => C.Z[q.zone].name], ['from', '타는 곳', (q) => q.from || '적지 않음'], ['to', '가는 곳', (q) => C.P[q.to].name], ['n', '인원', (q) => q.n + '명'],
    ['kind', '차', (q) => (q.kind === 'auto' ? '인원에 맞춤' : C.F[q.kind].name)], ['stops', '타는 곳 추가', (q) => q.stops + '곳'], ['ok', '견적서', (q) => (q.ok ? '확인함' : '초안')]];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  S.change = (patch, label = '값 고침', who = '직접') => {
    const real = Object.keys(patch).some((k) => !same(Q[k], patch[k]));
    if (!real) return;
    const before = copy(Q);
    set('ok' in patch ? patch : { ...patch, ok: false });
    const keys = Object.keys(before).filter((k) => !same(before[k], Q[k]));
    if (!keys.length) return;
    const last = log[0], now = Date.now();
    if (last && !last.undone && last.label === label && now - last.at < 1500) { last.after = copy(Q); last.keys = [...new Set([...last.keys, ...keys])]; last.at = now; } else log.unshift({ id: `${now}-${(uid += 1)}`, at: now, label, who, before, after: copy(Q), keys });
    log = log.slice(0, 12); store.set('log', log); drawLog();
  };
  function drawLog() {
    const box = $('#q-log'); box.textContent = ''; $('#q-log-empty').hidden = log.length > 0;
    for (const e of log) {
      const ks = e.keys.includes('nights') && !e.keys.includes('trip') ? [...e.keys, 'trip'] : e.keys;
      const parts = SHOW.filter(([k]) => ks.includes(k) && (k !== 'ok' || ks.length === 1 || e.after.ok)).map(([, name, f]) => `${name} ${f(e.before)} → ${f(e.after)}`);
      if (!parts.length) continue;
      const li = el('li', e.undone ? 'is-undone' : ''), head = el('p', 'log-h');
      head.append(el('b', '', e.label), el('span', '', e.who));
      li.append(head, el('p', 'log-d', parts.join(', ')));
      if (e.undone) li.append(el('span', 'log-u', '되돌림')); else { const b = btn('btn btn-s', '되돌리기'); b.setAttribute('aria-label', `${e.label} 되돌리기`); b.addEventListener('click', () => { const back = {}; for (const k of e.keys) back[k] = e.before[k]; e.undone = true; store.set('log', log); set(back); drawLog(); $('#ql-h').parentNode.querySelector('.btn-s')?.focus(); }); li.append(b); }
      box.append(li);
    }
  }

  // ── 3. 단계: 하는 일을 차례로 보인다
  const steps = Object.fromEntries($$('#q-steps li').map((li) => [li.dataset.s, li]));
  let running = false, readNote = '';
  const stepText = (e, al) => ({ read: readNote, pick: `${e.f.name} ${e.count}대`, sum: C.won(e.total), check: al.length ? `${al.length}건` : '없음' });
  function fillSteps(e, al) { if (running) return; const t = stepText(e, al); for (const k of Object.keys(steps)) { steps[k].className = k === 'read' && !readNote ? '' : 'is-done'; $('b', steps[k]).textContent = t[k]; } }
  async function runSteps(after) {
    running = true;
    for (const k of Object.keys(steps)) { steps[k].className = ''; $('b', steps[k]).textContent = ''; }
    for (const k of Object.keys(steps)) {
      steps[k].className = 'is-now'; await wait(300);
      if (k === 'read' && after) after();
      const e = C.est(Q); $('b', steps[k]).textContent = stepText(e, C.alerts(Q))[k]; steps[k].className = 'is-done';
    }
    running = false;
    const e = C.est(Q); $('#q-live').textContent = `견적을 다시 셌습니다. ${e.f.name} ${e.count}대, ${C.won(e.total)}.`;
  }

  // ── 2. 문장으로 넣기. 읽은 것만 넣고, 못 읽은 것은 되묻는다
  let lastRead = null;
  const sayIn = $('#q-say');
  function drawChips() {
    const box = $('#q-chips'), ask = $('#q-ask'); box.textContent = ''; ask.textContent = '';
    const r = lastRead; if (!r) return;
    for (const h of r.hits) box.append(el('li', 'chip', h.label));
    for (const m of r.miss) { const li = el('li', 'chip chip-miss'); li.append(el('span', '', '읽지 못함'), document.createTextNode(m)); box.append(li); }
    const row = (text, list, fn) => { const w = el('div', 'ask-row'); w.append(el('p', '', text)); const c = el('div', 'chips'); for (const [label, patch] of list) { const b = btn('', label); b.addEventListener('click', () => { fn(patch); w.remove(); }); c.append(b); } w.append(c); ask.append(w); };
    if (!r.hits.length) { ask.append(el('p', 'ask-note', '읽은 것이 없습니다. 날, 시각, 타는 곳, 가는 곳, 인원을 넣어 적어 주십시오.')); return; }
    if (!('n' in r.q)) row('인원을 읽지 못했습니다. 몇 명이 탑니까?', [20, 28, 45, 80].map((n) => [n + '명', { n }]), (p) => { r.q.n = p.n; S.change(p, '되물음에 답함', '문장'); });
    if (!('to' in r.q)) row('가는 곳을 읽지 못했습니다. 어디로 갑니까?', ['gapyeong', 'daejeon', 'sokcho', 'gangneung', 'jeonju', 'busan'].map((id) => [C.P[id].name, { to: id }]), (p) => { r.q.to = p.to; S.change(p, '되물음에 답함', '문장'); });
    const kept = [!('date' in r.q) && '출발하는 날', !('time' in r.q) && '출발 시각'].filter(Boolean);
    if (kept.length) ask.append(el('p', 'ask-note', `문장에 없는 ${kept.join('과 ')}은 앞의 값 그대로 두었습니다.`));
    if (r.miss.length) ask.append(el('p', 'ask-note', '읽지 못한 말은 상담 요청서에 옮겨 적습니다.'));
  }
  async function readSay(text) {
    text = String(text || '').trim(); if (!text) { sayIn.focus(); return; }
    sayIn.value = text; store.set('say', text);
    const r = lastRead = C.parse(text); readNote = r.hits.length ? `${r.hits.length}가지 읽음` : '읽은 것 없음';
    await runSteps(() => { drawChips(); if (r.hits.length) S.change(r.q, '문장으로 넣기', '문장'); });
    draft();
  }
  $('#q-say-form').addEventListener('submit', (ev) => { ev.preventDefault(); readSay(sayIn.value); });
  for (const b of $$('[data-say]')) b.addEventListener('click', () => readSay(b.dataset.say));

  // ── 칸
  for (const b of $$('[data-trip]')) b.addEventListener('click', () => { const [trip, n] = b.dataset.trip.split('-'); S.change({ trip, nights: +n, ...(trip === 'one' || +n ? { back: '' } : {}) }, '일정'); });
  const NAMES = { date: '출발하는 날', time: '출발 시각', back: '돌아오는 시각', n: '인원', zone: '타는 곳 지역', from: '타는 곳', to: '가는 곳' };
  document.addEventListener('change', (ev) => { const k = ev.target.dataset.f; if (k && ev.target.tagName === 'SELECT') S.change({ [k]: ev.target.value }, NAMES[k]); if (k === 'back' && ev.target.value === '') S.change({ back: '' }, NAMES.back); });

  // ── 7. 세 가지 안
  function drawOptions(e) {
    const box = $('#q-options'), had = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.kind : null; box.textContent = '';
    for (const o of C.options(Q)) {
      const b = btn('opt'); b.dataset.kind = o.kind; b.setAttribute('aria-pressed', String(o.kind === e.kind));
      const tags = el('span', 'opt-tags'); for (const t of o.tags) tags.append(el('i', '', t));
      b.append(el('span', 'opt-n', `${o.name} ${o.count}대`), el('b', 'opt-t', C.won(o.total)), el('span', 'opt-p', `한 사람 ${C.won(o.per)}, ${o.empty ? '빈자리 ' + o.empty : '빈자리 없음'}`), tags, el('span', 'opt-w', o.why));
      b.addEventListener('click', () => S.change({ kind: o.kind === C.pick(Q.n).kind ? 'auto' : o.kind }, '차 고르기'));
      box.append(b);
    }
    if (had) $(`[data-kind="${had}"]`, box)?.focus();
  }

  // ── 6. 살펴볼 것
  const closed = new Set();
  function drawAlerts(al) {
    const box = $('#q-alerts'), had = document.activeElement && box.contains(document.activeElement); box.textContent = '';
    for (const id of [...closed]) if (!al.some((a) => a.id === id)) closed.delete(id);
    const list = al.filter((a) => !closed.has(a.id));
    $('#q-alert-n').textContent = list.length ? `${list.length}건` : '없음';
    if (!list.length) box.append(el('li', 'alert-none', '지금 값에서는 걸리는 것이 없습니다.'));
    for (const a of list) {
      const li = el('li', 'alert' + (a.hard ? ' is-hard' : '')); li.dataset.alert = a.id;
      const t = el('h3'); if (a.hard) t.append(el('span', 'badge badge-y', '먼저 고칠 것')); t.append(document.createTextNode(a.title)); li.append(t, el('p', '', a.why));
      const acts = el('p', 'alert-act'), f = a.fix;
      if (f.act === 'rule-peak') { const l = el('a', 'btn', f.label); l.href = '../price/#rule-peak'; acts.append(l); } else { const b = btn('btn', f.label); b.addEventListener('click', () => { if (f.patch) S.change(f.patch, `살펴볼 것: ${a.title}`, '알림'); else if (f.act === 'handoff') S.handoff(); else if (f.act === 'paste') { $('#q-paste').scrollIntoView({ block: 'center' }); $('#q-paste').focus(); } }); acts.append(b); }
      if (!a.hard) { const x = btn('btn btn-q', '그대로 두기'); x.setAttribute('aria-label', `${a.title} 그대로 두기`); x.addEventListener('click', () => { closed.add(a.id); S.render(); $('#qa-h').focus?.(); }); acts.append(x); }
      li.append(acts); box.append(li);
    }
    if (had) $('button, a', box)?.focus();
  }

  // ── 4 · 5. 견적서: 줄마다 근거, 확인 전에는 초안
  const ruleName = Object.fromEntries(D.RULES.map((r) => [r.id, r.name]));
  let stateNote = '';
  function drawSheet(e, al) {
    const box = $('#q-lines'); box.textContent = '';
    for (const l of e.lines) { const li = el('li'), a = el('a', '', `근거: ${ruleName[l.rule]}`); a.href = `../price/#rule-${l.rule}`; li.append(el('span', '', l.label), el('b', '', C.won(l.amount)), a); box.append(li); }
    $('#q-badge').textContent = Q.ok ? '확인함' : '초안'; $('#q-badge').classList.toggle('is-ok', !!Q.ok); $('#q-sheet').classList.toggle('is-ok', !!Q.ok);
    $('#q-ok').textContent = Q.ok ? '다시 초안으로' : '확인했습니다';
    const hard = al.filter((a) => a.hard).length;
    $('#q-state').textContent = stateNote || (Q.ok ? '확인했습니다. 값을 바꾸면 다시 초안이 됩니다.' : hard ? `먼저 고칠 것이 ${hard}건 있습니다.` : '초안입니다. 값을 살펴본 뒤 확인을 눌러 주십시오.');
    stateNote = '';
  }
  $('#q-ok').addEventListener('click', () => {
    if (Q.ok) { S.change({ ok: false }, '견적서 확인 취소'); return; }
    const hard = C.alerts(Q).filter((a) => a.hard);
    if (hard.length) { stateNote = `먼저 고칠 것 ${hard.length}건이 남아 확인하지 않았습니다. 살펴볼 것에서 고쳐 주십시오.`; S.render(); $('#q-alerts-box').scrollIntoView({ block: 'center' }); return; }
    S.change({ ok: true }, '견적서 확인');
  });

  // ── 8. 붙여넣어 읽기
  let rows = [];
  const zoneOf = (name) => D.ZONES.find((z) => z.keys.some((k) => name.includes(k)));
  function readPaste(text) {
    return String(text).split(/\n|;/).map((s) => s.trim()).filter(Boolean).map((raw) => {
      let m = raw.match(/^(.*?)[\s:,\-\t]*(\d{1,3})\s*(?:명|인|사람)?\s*$/), name = '', n = 0;
      if (m && m[1].trim()) { name = m[1].trim(); n = +m[2]; } else if ((m = raw.match(/^(\d{1,3})\s*(?:명|인|사람)\s*(.+)$/))) { name = m[2].trim(); n = +m[1]; }
      return name && n > 0 ? { name, n, ok: true } : { name: raw, n: '', ok: false };
    });
  }
  function drawPaste(note) {
    const out = $('#q-paste-out'); out.textContent = ''; if (!rows.length) { if (note) out.append(el('p', 'paste-note', note)); return; }
    const good = rows.filter((r) => +r.n > 0 && r.name.trim()), bad = rows.length - good.length, sum = good.reduce((a, r) => a + +r.n, 0);
    const t = el('table', 'tbl paste-t'), h = el('thead'), hr = el('tr'); for (const c of ['타는 곳', '인원', '지역', '']) { const th = el('th', '', c); th.scope = 'col'; hr.append(th); } h.append(hr); t.append(h);
    const tb = el('tbody');
    rows.forEach((r, i) => {
      const tr = el('tr', +r.n > 0 && r.name.trim() ? '' : 'is-bad'), z = zoneOf(r.name);
      const name = el('input'); name.type = 'text'; name.value = r.name; name.setAttribute('aria-label', `${i + 1}번째 타는 곳`); name.addEventListener('change', () => { r.name = name.value; drawPaste(); });
      const num = el('input'); num.type = 'number'; num.min = 1; num.max = 180; num.inputMode = 'numeric'; num.value = r.n; num.setAttribute('aria-label', `${i + 1}번째 인원`); num.addEventListener('change', () => { r.n = num.value; drawPaste(); });
      const x = btn('btn btn-s', '빼기'); x.setAttribute('aria-label', `${i + 1}번째 줄 빼기`); x.addEventListener('click', () => { rows.splice(i, 1); drawPaste(); });
      const c1 = el('td'), c2 = el('td'), c3 = el('td', '', +r.n > 0 ? (z ? z.name : '지역 모름') : '인원을 읽지 못함'), c4 = el('td'); c1.append(name); c2.append(num); c4.append(x); tr.append(c1, c2, c3, c4); tb.append(tr);
    });
    t.append(tb); const wrap = el('div', 'tbl-wrap'); wrap.append(t); out.append(wrap);
    out.append(el('p', 'paste-sum', `읽은 줄 ${good.length}, 읽지 못한 줄 ${bad}, 합계 ${sum}명`));
    if (bad) out.append(el('p', 'paste-note', '읽지 못한 줄은 인원을 직접 적거나 빼 주십시오. 빼지 않은 줄은 반영하지 않습니다.'));
    const ap = btn('go go-s', '견적에 반영'); ap.id = 'q-paste-apply';
    ap.addEventListener('click', () => {
      if (!good.length) return; const z = zoneOf(good[0].name);
      S.change({ n: sum, stops: good.length - 1, pickups: good.map((r) => ({ name: r.name, n: +r.n })), from: good[0].name, ...(z ? { zone: z.id } : {}) }, '타는 곳별 인원 붙여넣기', '붙여넣기');
      drawPaste(`반영했습니다. 타는 곳 ${good.length}곳, 합계 ${sum}명입니다. 곳마다 출발 20분 전에 도착합니다.`);
    });
    out.append(ap); if (note) out.append(el('p', 'paste-note', note));
  }
  const pasteRead = (text) => { if (text != null) $('#q-paste').value = text; rows = readPaste($('#q-paste').value); drawPaste(rows.length ? '' : '붙여 넣은 줄이 없습니다.'); };
  $('#q-paste-read').addEventListener('click', () => pasteRead());
  $('#q-paste').addEventListener('paste', () => setTimeout(() => pasteRead(), 0));

  // ── 10. 사람에게 넘기기: 지금까지의 값을 옮겨 적는다. 보내지 않는다
  const note = $('#h-note'); let dirty = false;
  note.addEventListener('input', () => { dirty = true; });
  function draft() {
    if (dirty) return;
    const e = C.est(Q), al = C.alerts(Q), h = store.get('handoff', null), asked = (h && h.chat) || [];
    const L = [`[견적 ${Q.ok ? '확인함' : '초안'}] ${C.dateText(Q.date)} ${Q.time} 출발, ${Q.from || e.zone.name}에서 ${e.place.name}까지 ${tripText(Q)}`, `${Q.n}명, ${e.f.name} ${e.count}대, 합계 ${C.won(e.total)} (통행료와 주차비 따로)`, `버스 도착 ${e.arrive}`];
    if (Q.pickups && Q.pickups.length > 1) L.push(`[타는 곳] ${Q.pickups.map((p) => `${p.name} ${p.n}명`).join(', ')}`);
    L.push(`[살펴볼 것] ${al.length ? al.map((a) => a.title).join(', ') : '없음'}`);
    if (lastRead && lastRead.miss.length) L.push(`[문장에서 읽지 못한 말] ${lastRead.miss.join(', ')}`);
    if (asked.length) L.push(`[물어본 것] ${asked.join(' / ')}`);
    note.value = L.join('\n');
  }
  S.handoff = () => { draft(); $('#handoff').scrollIntoView({ block: 'start' }); setTimeout(() => $('#h-name').focus({ preventScroll: true }), reduce ? 0 : 300); };
  for (const a of $$('a[href="#handoff"]')) a.addEventListener('click', (ev) => { ev.preventDefault(); S.handoff(); });
  $('#hand-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = $('#h-name'), tel = $('#h-tel'), bad = [];
    const check = (i, ok, msg) => { $('#' + i.id + '-e').textContent = ok ? '' : msg; i.setAttribute('aria-invalid', String(!ok)); if (!ok) bad.push(i); };
    check(name, name.value.trim().length >= 2, '이름을 두 글자 이상 적어 주십시오.');
    check(tel, /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(tel.value.trim()), '전화번호를 010-0000-0000 꼴로 적어 주십시오.');
    if (bad.length) { bad[0].focus(); return; }
    const done = $('#hand-done'); done.textContent = '';
    const pre = el('pre', '', `이름: ${name.value.trim()}\n전화: ${tel.value.trim()}\n통화하기 좋은 때: ${$('#h-when').value}\n\n${note.value}`);
    const again = btn('btn btn-w', '고쳐 쓰기'); again.addEventListener('click', () => { done.hidden = true; $('#hand-form').hidden = false; name.focus(); });
    done.append(el('h3', '', '전송되지 않았습니다.'), el('p', '', '사람정류장은 가상 브랜드라 받는 곳이 없습니다. 실제 서비스라면 아래 요청서가 배차 담당자에게 가고, 고른 시간에 전화를 드립니다.'), pre, again);
    $('#hand-form').hidden = true; done.hidden = false; done.focus();
  });

  // ── 그리기
  const stick = $('.q-stick');
  const fit = () => stick.style.setProperty('--top', Math.min(16, innerHeight - stick.offsetHeight - 16) + 'px');
  S.subs.push((e) => {
    const al = C.alerts(Q), set1 = (k, v) => { for (const o of $$(`[data-o="${k}"]`)) if (o.textContent !== v) o.textContent = v; };
    set1('dateFull', `${C.dateNum(Q.date)} ${C.dowName(Q.date)}`); const off = Q.trip === 'one' || Q.nights > 0; set1('backK', Q.trip === 'one' ? '편도는 없음' : Q.nights ? '돌아오는 날에 정함' : Q.back ? C.timeK(Q.back) : '정하지 않음');
    set1('route', `${Q.from || e.zone.name}에서 ${e.place.name}까지, ${tripText(Q)}`);
    for (const b of $$('[data-trip]')) b.setAttribute('aria-pressed', String(b.dataset.trip === `${Q.trip}-${Q.trip === 'one' ? 0 : Math.min(Q.nights, 2)}`));
    $('.fd-back').classList.toggle('is-off', off); $('#f-back').disabled = off;
    drawSheet(e, al); drawOptions(e); drawAlerts(al); fillSteps(e, al); draft(); fit();
  });
  addEventListener('resize', fit);
  drawLog();
  const u = new URLSearchParams(location.search), say0 = u.get('say');
  window.SJQ = { readSay, pasteRead, draft, runSteps };
  S.render();
  if (say0) readSay(say0); else if (store.get('say', '')) { sayIn.value = store.get('say', ''); }
  if (location.hash === '#handoff') S.handoff();
})();
