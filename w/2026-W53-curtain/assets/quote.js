// 창문양복점 — 견적: 말로 적기 · 메모 붙여넣기 · 창 목록 · 살펴볼 것 · 견적서 초안 · 기록과 되돌리기
(function () {
  'use strict';
  const C = window.CWC, W = window.CWW, D = window.CW, { $, $$, el, url, reduce, store, alerts } = window.CWS;
  const KEY = 'cw.q';
  const S = Object.assign({ wins: [], ok: false, log: [] }, store.get(KEY) || {});
  S.wins = (S.wins || []).map(C.norm);
  const save = () => store.set(KEY, S);
  const msg = (t) => { $('#slip-msg').textContent = t || ''; };
  const hhmm = (t) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce || window.CWFAST ? 0 : ms));

  // 한 일을 적고 바꾼다. 되돌리면 이 일을 하기 전의 창 목록으로 돌아간다
  function commit(what, fn) {
    const snap = JSON.stringify(S.wins);
    fn(); S.wins = S.wins.map(C.norm); S.ok = false;
    S.log.push({ t: Date.now(), what, snap }); if (S.log.length > 30) S.log.shift();
    save(); render();
  }
  function undo(i) {
    const e = S.log[i]; if (!e) return;
    S.wins = JSON.parse(e.snap).map(C.norm); S.log = S.log.slice(0, i); S.ok = false; save(); render();
    msg(`‘${e.what}’ 앞으로 되돌렸습니다.`);
  }

  // ── 창 목록
  const opt = (v, t, cur) => el('option', { value: v, text: t, selected: v === cur });
  const field = (label, id, node, cls) => el('div', { class: cls || '' }, [el('label', { for: id, text: label }), node]);
  function card(w, i) {
    const blind = C.isBlind(w.kind), e = C.est(w), id = (k) => `w${i}-${k}`;
    const set = (what, patch) => commit(what, () => { Object.assign(S.wins[i], patch); });
    const name = `${i + 1}. ${w.room}`;
    const numIn = (k, label, ph) => { const n = el('input', { id: id(k), inputmode: 'numeric', maxlength: 5, value: k === 'box' ? (w.box == null ? '' : String(w.box)) : (w[k] || ''), placeholder: ph || '' }); n.addEventListener('change', () => { const raw = n.value.replace(/\D/g, ''), v = raw === '' ? (k === 'box' ? null : 0) : +raw; if (v === w[k]) return; set(`${name}: ${label} ${v == null ? '비움' : C.num(v) + 'mm'}`, { [k]: v, ok: [] }); }); return n; };
    const sel = (k, label, list, cur) => { const n = el('select', { id: id(k) }, list.map(([v, t]) => opt(v, t, cur))); n.addEventListener('change', () => { const t = list.find((x) => x[0] === n.value)[1], patch = { [k]: n.value, ok: [] }; if (k === 'kind' && C.isBlind(n.value)) patch.fabric = n.value; if (k === 'kind' && !C.isBlind(n.value) && C.isBlind(w.kind)) patch.fabric = 'bam'; if (k === 'kind' || k === 'fabric' || (k === 'sheer' && w.kind === 'sheer')) patch.color = null; set(`${name}: ${label} ${t}`, patch); }); return n; };
    const fabs = (g) => D.FABRICS.filter((f) => f.group === g).map((f) => [f.id, f.name]);
    const f = el('div', { class: 'wn-f' }, [
      field('방', id('room'), sel('room', '방', D.ROOMS.map((r) => [r, r]), w.room)),
      field('폭 (mm)', id('w'), numIn('w', '폭')), field('높이 (mm)', id('h'), numIn('h', '높이')),
      field('다는 것', id('kind'), sel('kind', '다는 것', D.KINDS, w.kind)),
      !blind && w.kind !== 'sheer' && field('겉커튼 원단', id('fabric'), sel('fabric', '겉커튼', fabs('drape'), w.fabric)),
      !blind && w.kind !== 'drape' && field('속커튼 원단', id('sheer'), sel('sheer', '속커튼', fabs('sheer'), w.sheer)),
      !blind && field('주름', id('pleat'), sel('pleat', '주름', [['nabi', '나비주름'], ['flat', '평주름']], w.pleat)),
      !blind && field('커튼 박스 깊이', id('box'), numIn('box', '커튼 박스 깊이', '모르면 비움')),
    ]);
    if (blind) { const ck = el('input', { type: 'checkbox', id: id('cordless'), checked: w.cordless }); ck.addEventListener('change', () => set(`${name}: 줄 ${ck.checked ? '없는' : '있는'} 방식`, { cordless: ck.checked, ok: [] })); f.append(el('div', { class: 'ck' }, [ck, el('label', { for: id('cordless'), text: '줄 없는 방식' })])); }
    const main = blind ? w.kind : w.kind === 'sheer' ? w.sheer : w.fabric, cur = C.colorOf(main, w.color);
    const col = el('div', { class: 'wn-col', role: 'group', 'aria-label': `${name} 색` }, [el('span', { text: '색' }), ...D.COLORS[main].map((c) => { const dot = el('i'); dot.style.background = c[3]; return el('button', { type: 'button', 'aria-pressed': String(c[0] === cur[0]), 'aria-label': c[1], title: c[1], 'data-k': id('c-' + c[0]), onclick: () => set(`${name}: 색 ${c[1]}`, { color: c[0] }) }, [dot]); }), el('em', { text: `${cur[1]} (${cur[2]})` })]);
    const pic = el('div', { class: 'wn-pic' });
    if (w.w && w.h) pic.innerHTML = W.scene({ bw: 200, bh: 190, W: Math.min(9000, Math.max(300, w.w)), H: Math.min(4000, Math.max(300, w.h)), kind: w.kind, color: cur[3], sheerColor: C.colorOf(w.sheer)[3], open: blind ? 0.4 : 0.72, compact: true, short: w.short, fluid: true, id: 'q' + i }).svg;
    const al = C.check(w);
    const body = el('div', { class: 'wn-bd' }, [
      el('div', { class: 'wn-top' }, [el('h3', { text: `${name} ${w.w && w.h ? `${C.num(w.w)} × ${C.num(w.h)}mm` : ''}` }), el('b', { text: e.missing ? '치수 없음' : C.won(e.sum) })]), f, col,
      al.length && alerts(al, (patch, a) => set(`${name}: ${a.fix.find((x) => x[1] === patch)[0]}`, Object.assign({ ok: [] }, patch)), (aid) => { commit(`${name}: ‘${al.find((a) => a.id === aid).t}’ 확인하고 그대로 둠`, () => { S.wins[i].ok = [...S.wins[i].ok, aid]; }); }),
      el('button', { type: 'button', class: 'wn-del', text: '이 창 지우기', 'data-k': id('del'), onclick: () => commit(`${name} 지움`, () => { S.wins.splice(i, 1); }) }),
    ]);
    return el('li', { class: 'wn', id: 'wn-' + i }, [pic, body]);
  }

  // ── 견적서
  function slip() {
    const body = $('#slip-body'), t = C.total(S.wins), stamp = $('#stamp');
    body.textContent = ''; $('#slip-b').hidden = !S.wins.length;
    stamp.textContent = S.ok ? '확인함' : '초안'; stamp.classList.toggle('ok', S.ok);
    const today = new Date();
    $('#slip-meta').textContent = `${D.SITE.name} · ${today.getFullYear()}년 ${C.dateText(today)} · ${S.ok ? '확인한 초안' : '가봉 전 초안'}`;
    if (!S.wins.length) { body.append(el('p', { class: 'slip-empty', text: '창을 넣으면 여기에 견적서가 만들어집니다.' })); return; }
    t.rows.forEach((r, i) => {
      const w = r.w, box = el('div', { class: 'sl-w' }, [el('h3', {}, [el('span', { text: `${i + 1}. ${w.room} ${w.w && w.h ? `${C.num(w.w)} × ${C.num(w.h)}mm` : ''}` }), el('b', { text: r.missing ? '치수 없음' : C.won(r.sum) })])]);
      const ul = el('ul');
      r.lines.forEach((l, j) => {
        const rule = D.RULES.find((x) => x[0] === l[3]), wid = `why-${i}-${j}`;
        const why = el('p', { class: 'why', id: wid, hidden: true }, [rule[2] + ' ', el('a', { href: url('price/#rule-' + rule[0]), text: `치수표: ${rule[1]}` })]);
        const btn = el('button', { type: 'button', class: 'why-b', text: '근거', 'aria-expanded': 'false', 'aria-controls': wid, 'data-k': wid, onclick: () => { why.hidden = !why.hidden; btn.setAttribute('aria-expanded', String(!why.hidden)); } });
        ul.append(el('li', { class: 'sl-l' }, [el('div', {}, [el('span', {}, [l[0], el('small', { text: l[1] })]), el('b', { text: C.won(l[2]) })]), btn, why]));
      });
      box.append(ul); body.append(box);
    });
    const warn = S.wins.reduce((n, w) => n + C.check(w).filter((a) => a.level !== 'note').length, 0);
    const fitRule = D.RULES.find((x) => x[0] === 'fit');
    body.append(el('dl', { class: 'sl-t' }, [
      el('div', {}, [el('dt', {}, [`창 ${t.count}곳`, el('small', { text: '창마다 천 원 아래는 버립니다' })]), el('dd', { text: C.won(t.sub) })]),
      el('div', {}, [el('dt', {}, ['달기(시공)', el('small', { text: t.fitFree ? '합계 50만 원 이상이라 받지 않습니다' : `창 한 곳 ${C.won(D.RATE.fit)}` })]), el('dd', { text: C.won(t.fit) })]),
      el('div', {}, [el('dt', {}, ['방문 가봉(실측)']), el('dd', { text: '무료' })]),
      el('div', { class: 'sum' }, [el('dt', {}, ['합계', el('small', { text: t.days ? `가봉 뒤 ${t.days}일에 만들고 그다음 날부터 답니다` : '' })]), el('dd', { text: C.won(t.sum) })]),
    ]));
    if (warn) body.append(el('p', { class: 'sl-warn', text: `살펴볼 것이 ${warn}가지 남아 있습니다. 창 목록의 노란 띠를 봐 주십시오.` }));
    $('#q-go').href = url('fitting/');
  }
  function logList() {
    const box = $('#log'), ol = $('#log-list'); box.hidden = !S.log.length; ol.textContent = '';
    S.log.map((e, i) => [e, i]).reverse().forEach(([e, i]) => ol.append(el('li', {}, [el('span', {}, [el('i', { text: hhmm(e.t) }), e.what]), el('button', { type: 'button', text: '되돌리기', 'aria-label': `‘${e.what}’ 앞으로 되돌리기`, 'data-k': 'undo-' + i, onclick: () => undo(i) })])));
  }
  function render() {
    const a = document.activeElement, keep = a && (a.id || a.dataset.k), list = $('#wins');
    list.textContent = ''; S.wins.forEach((w, i) => list.append(card(w, i)));
    $('#wins-empty').hidden = !!S.wins.length;
    slip(); logList();
    const side = $('.qt-out'); side.classList.toggle('is-fit', side.offsetHeight < innerHeight - $('#hd').offsetHeight - 40);
    if (keep) { const n = document.getElementById(keep) || document.querySelector(`[data-k="${keep}"]`); if (n && n !== a) n.focus({ preventScroll: true }); }
  }

  // ── 말로 적기. 단계마다 실제로 한 일을 적는다
  const STEPS = ['문장 나누기', '치수 읽기', '살펴보기', '값 세기'];
  async function readSay(text) {
    const box = $('#say-steps'), out = $('#say-out'); box.hidden = false; out.hidden = true; out.textContent = ''; box.textContent = '';
    const lis = STEPS.map((t) => { const li = el('li', {}, [el('b', { text: t }), el('span', { text: '기다림' })]); box.append(li); return li; });
    const step = async (i, fn) => { lis[i].className = 'on'; lis[i].lastChild.textContent = '하는 중'; await wait(260); const t = fn(); lis[i].className = 'done'; lis[i].lastChild.textContent = t; };
    let r, wins = [], warn = 0, tot = null;
    await step(0, () => { r = C.read(text); return r.wins.length ? `창 ${r.wins.length}곳으로 나눔` : '창을 찾지 못함'; });
    await step(1, () => { const n = r.wins.filter((w) => w.w && w.h).length; return `폭과 높이 ${n}쌍${r.wins.length - n ? `, ${r.wins.length - n}곳은 비어 있음` : ''}`; });
    await step(2, () => { wins = r.wins.map(C.norm); warn = wins.reduce((n, w) => n + C.check(w).filter((a) => a.level !== 'note').length, 0); return warn ? `짚을 것 ${warn}가지` : '짚을 것 없음'; });
    await step(3, () => { tot = C.total(wins); return tot.count ? `합계 ${C.won(tot.sum)}` : '셀 창이 없음'; });
    out.hidden = false;
    if (!r.wins.length) { out.append(el('p', { class: 'miss' }, [el('b', { text: '창을 읽지 못했습니다.' }), '방 이름이나 치수를 적어 주십시오. 예: 거실 3600 x 2300 암막'])); return r; }
    r.chips.forEach((c, i) => out.append(el('p', { class: 'chips' }, [el('b', { text: `창 ${i + 1}` }), ...c.map(([k, v]) => el('span', {}, [el('i', { text: k }), v]))])));
    r.ask.forEach((t) => out.append(el('p', { class: 'miss', text: t })));
    if (r.unknown.length) out.append(el('p', { class: 'miss' }, [el('b', { text: '읽지 못한 말' }), r.unknown.join(', '), '. 견적에는 넣지 않았습니다.']));
    commit(`말로 적어 창 ${r.wins.length}곳 넣음`, () => { S.wins.push(...wins); });
    return r;
  }
  $('#say-f').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#say').value.trim(); if (!t) { $('#say').focus(); return; } readSay(t); });
  $$('#say-eg button').forEach((b) => b.addEventListener('click', () => { $('#say').value = b.textContent; readSay(b.textContent); }));

  // ── 메모 붙여넣기
  function readPaste(text) {
    const out = $('#paste-out'), rows = C.paste(text), ok = rows.filter((r) => r.ok); out.hidden = false; out.textContent = '';
    if (!rows.length) { out.append(el('p', { class: 'miss', text: '붙여 넣은 글이 없습니다.' })); return rows; }
    const tb = el('tbody');
    rows.forEach((r) => { const o = r.o, got = [r.name, o.w && `폭 ${C.mm(o.w)}`, o.h && `높이 ${C.mm(o.h)}`, o.kind && C.kindName(o.kind)].filter(Boolean).join(' · '); tb.append(el('tr', { class: r.ok ? '' : 'no' }, [el('td', { text: r.line }), el('td', { text: got || '읽은 값 없음' }), el('td', { text: r.ok ? '읽음' : (o.w || o.h ? '치수가 하나뿐임' : '치수 없음') })])); });
    out.append(el('table', { class: 'tbl' }, [el('caption', { class: 'vh', text: '붙여 넣은 메모를 줄마다 읽은 결과' }), el('thead', {}, [el('tr', {}, ['적힌 줄', '읽은 값', '상태'].map((t) => el('th', { scope: 'col', text: t })))]), tb]));
    const bar = el('div', { class: 'say-b' }, [el('span', { text: `${rows.length}줄 가운데 ${ok.length}줄을 읽었습니다.${rows.length - ok.length ? ` ${rows.length - ok.length}줄은 넣지 않습니다.` : ''}` })]);
    if (ok.length) bar.prepend(el('button', { type: 'button', class: 'btn btn-ink', id: 'paste-add', text: `읽은 ${ok.length}줄을 창 목록에 넣기`, onclick: (ev) => { commit(`메모에서 창 ${ok.length}곳 넣음`, () => { S.wins.push(...ok.map((r, i) => C.norm(Object.assign({ room: r.name && D.ROOMS.includes(r.name) ? r.name : '거실' }, r.o)))); }); ev.target.disabled = true; ev.target.textContent = '창 목록에 넣었습니다'; } }));
    out.append(bar); return rows;
  }
  $('#paste-f').addEventListener('submit', (e) => { e.preventDefault(); readPaste($('#paste').value); });

  // 탭
  const tabs = $$('.tabs [role=tab]');
  function tab(id) { tabs.forEach((t) => { const on = t.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; }); }
  tabs.forEach((t, i) => { t.addEventListener('click', () => tab(t.id)); t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; tab(n.id); n.focus(); } }); });

  $('#win-add').addEventListener('click', () => commit('창 더함', () => { S.wins.push(C.norm({ room: D.ROOMS[Math.min(S.wins.length, D.ROOMS.length - 1)], w: 2400, h: 2300 })); }));
  $('#q-ok').addEventListener('click', () => {
    if (!S.wins.length) { msg('창을 먼저 넣어 주십시오.'); return; }
    // 살펴볼 것이 남아 있으면 확인으로 넘기지 않는다. 고치거나 [이대로 둡니다]를 눌러야 한다
    const bad = S.wins.map((w, i) => [i, C.check(w).filter((a) => a.level !== 'note')]).filter((x) => x[1].length);
    if (bad.length) { msg(`아직 확인하지 않았습니다. ${bad.map(([i, a]) => `${i + 1}번 창: ${a[0].t}`).join(', ')}. 고치거나 [이대로 둡니다]를 눌러 주십시오.`); const al = $('#wins .al'); if (al) al.scrollIntoView({ block: 'center', behavior: window.CWS.reduce ? 'auto' : 'smooth' }); return; }
    S.ok = true; save(); slip(); msg('초안을 확인했습니다. 금액은 가봉(방문 실측)에서 잰 치수로 확정합니다. 내용을 고치면 다시 초안이 됩니다.');
  });
  $('#q-print').addEventListener('click', () => window.print());
  $('#q-copy').addEventListener('click', async () => {
    const link = location.origin + location.pathname + '?q=' + encodeURIComponent(C.enc(S.wins));
    try { await navigator.clipboard.writeText(link); msg('이 견적을 여는 주소를 복사했습니다.'); } catch (e) { msg('복사가 막혀 있습니다. 주소: ' + link); }
  });

  // 주소에 담긴 창을 불러온다 (첫 화면 · 원단 세 가지 안 · 공유 주소)
  const qs = new URLSearchParams(location.search);
  if (qs.get('q')) { const wins = C.dec(qs.get('q')); if (wins.length) { S.log.push({ t: Date.now(), what: `주소에 담긴 창 ${wins.length}곳을 불러옴`, snap: JSON.stringify(S.wins) }); S.wins = wins; S.ok = false; save(); } history.replaceState(null, '', location.pathname + (qs.get('ax') ? '?ax=' + qs.get('ax') : '')); }
  else if (qs.get('w') && qs.get('h')) { S.wins = [C.norm({ room: '거실', w: qs.get('w'), h: qs.get('h') })]; save(); }
  render();
  window.CWQ = { S, readSay, readPaste, tab, commit, render, set(wins) { S.wins = wins.map(C.norm); S.ok = false; S.log = []; save(); render(); } };
})();
