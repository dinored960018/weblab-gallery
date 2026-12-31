// 잘보이는집 — 렌즈 값 쪽: 칸 · 문장 · 처방전 · 기록 · 확정 · 가공 의뢰서
(function () {
  'use strict';
  const { $, $$, el, store, hit } = JBJ, G = GL, D = GLD, won = G.won, pw = G.pw;
  let S = Object.assign(G.clone(D.DEFAULT), store.get('quote') || {}), log = [], nid = 1, state = 'draft', no = '', touched = false;
  const LAB = { same: '두 눈', hours: '화면 시간', frame: '테', index: '굴절률', blue: '블루라이트 차단', photo: '변색', prog: '누진', add: '가입도', pd: '동공 거리', rxDate: '처방전 날짜', frameId: '고른 테' };
  const show = (k, v) => k === 'same' ? (v ? '같음' : '따로') : k === 'hours' ? v + '시간' : k === 'frame' ? D.FTYPE[v].name : k === 'index' ? (v === 'auto' ? '규칙대로' : (+v).toFixed(2)) : ['blue', 'photo', 'prog'].includes(k) ? (v ? '넣음' : '뺌') : k === 'add' ? pw(v) : k === 'pd' ? (v == null ? '비어 있음' : v + 'mm') : k === 'frameId' ? (v ? D.FRAMES.find((f) => f.id === v).name : '없음') : v || '비어 있음';
  const eyeT = (e) => (e.sph == null && e.cyl == null ? '비어 있음' : `${pw(e.sph)}${e.cyl == null ? ' / 난시 —' : e.cyl ? ` / ${pw(e.cyl)}${e.axis == null ? '' : ' × ' + e.axis}` : ''}`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const plain = (k) => ['r', 'l'].includes(k);
  // 바꾸기는 모두 여기를 지난다. 기록이 남고 하나씩 되돌린다
  function change(patch, by) {
    if (state === 'confirmed') return false; let n = 0;
    if (patch.frame && patch.frame !== S.frame && patch.frameId === undefined && S.frameId) patch = Object.assign({}, patch, { frameId: '' });
    for (const k in patch) { const v = plain(k) ? Object.assign(G.clone(S[k]), patch[k]) : patch[k]; if (same(S[k], v)) continue; const L = log[0]; if (L && !L.undone && L.k === k && L.by === by && by === '직접' && Date.now() - L.at < 900) { L.to = G.clone(v); L.at = Date.now(); } else log.unshift({ id: nid++, k, from: G.clone(S[k]), to: G.clone(v), by, at: Date.now() }); S[k] = v; n++; }
    touched = true; store.set('quote', S); draw(); return n > 0;
  }
  function undo(id) { const L = log.find((x) => x.id === id); if (!L || L.undone || state === 'confirmed') return; S[L.k] = G.clone(L.from); L.undone = true; store.set('quote', S); draw(); }
  const lensPath = (c) => { const X = 10, m = c.mid * X, e = c.edge * X, y = 45; if (e >= m) { const t = y - e / 2, s = e - m; return `M30 ${t}Q300 ${t + s * .56} 570 ${t}V${t + e}Q300 ${t + e - s * 1.44} 30 ${t + e}Z`; } const t = y - e / 2, s = m - e; return `M30 ${t}Q300 ${t - s * 1.44} 570 ${t}V${t + e}Q300 ${t + e + s * .56} 30 ${t + e}Z`; };
  const stops = () => G.check(S).filter((a) => a.level === 'stop');
  function draw() {
    const w = G.quote(S), A = G.check(S), lock = state === 'confirmed';
    // 칸
    for (const k of ['r', 'l']) { $(`#${k}-sph`).value = S[k].sph == null ? '' : S[k].sph; $(`#${k}-cyl`).value = S[k].cyl == null ? '' : S[k].cyl; const a = $(`#${k}-axis`); if (document.activeElement !== a) a.value = S[k].axis == null ? '' : S[k].axis; a.disabled = lock || !S[k].cyl; }
    $('[data-eye=l]').hidden = S.same; $('[data-eye=l]').style.display = S.same ? 'none' : ''; $('[data-eye=r]>b').textContent = S.same ? '두 눈' : '오른쪽'; $('#q-same').checked = S.same;
    const sl = $('#q-sl'); sl.value = S.r.sph == null ? 0 : S.r.sph; sl.style.setProperty('--p', (+sl.value + 8) / 12 * 100 + '%'); $('#q-slv').textContent = pw(S.r.sph); sl.setAttribute('aria-valuetext', S.r.sph == null ? '비어 있음' : pw(S.r.sph));
    if (document.activeElement !== $('#q-pd')) $('#q-pd').value = S.pd == null ? '' : S.pd; $('#q-add').value = S.add == null ? '' : S.add; if (document.activeElement !== $('#q-date')) $('#q-date').value = S.rxDate || '';
    $$('input[name=frame]').forEach((n) => { n.checked = n.value === S.frame; }); $$('input[name=index]').forEach((n) => { n.checked = n.value === String(S.index); }); $$('input[name=opt]').forEach((n) => { n.checked = !!S[n.value]; });
    const h = $('#q-h'); h.value = S.hours; h.style.setProperty('--p', S.hours / 16 * 100 + '%'); $('#q-hv').textContent = S.hours + '시간';
    const f = G.frameOf(S); $('#q-fn').replaceChildren(...(f ? [`고른 테: ${f.name}, 렌즈 폭 ${f.a}mm. `, el('button', { type: 'button', class: 'btn o', text: '테 빼기', onclick: () => change({ frameId: '' }, '직접') })] : []));
    $$('#q-form input,#q-form select,#q-form button').forEach((n) => { if (!/-axis$/.test(n.id)) n.disabled = lock; });
    // 단면
    if (w) { const c = w.thick, b = G.thick(S, 1.56); $('#q-n').textContent = w.pick.x.n.toFixed(2); $('#q-p').setAttribute('d', lensPath(c)); $('#q-g').setAttribute('d', w.pick.x.n > 1.56 ? lensPath(b) : ''); $('#q-mm').replaceChildren(c.edge >= c.mid ? `가장자리 약 ${c.edge.toFixed(1)}mm` : `가운데 약 ${c.mid.toFixed(1)}mm`, el('br'), w.pick.x.n > 1.56 ? `1.56이면 ${G.thickMax(b).toFixed(1)}mm(점선)` : '가장 낮은 굴절률'); } else { $('#q-n').textContent = '—'; $('#q-p').setAttribute('d', ''); $('#q-g').setAttribute('d', ''); $('#q-mm').textContent = '구면 도수가 비어 있습니다'; }
    // 줄
    $('#q-lines tbody').replaceChildren(...(w ? w.lines : []).map((l) => el('tr', { 'data-id': l.id }, el('th', { scope: 'row', text: l.label }), el('td', {}, l.why + ' ', el('a', { href: l.src, text: l.src.startsWith('#') ? '표 보기' : '근거 보기' })), el('td', { class: 'n', text: won(l.amount) }))));
    $('#q-total').textContent = w ? won(w.total) : '—'; $('#q-lead').textContent = w ? `${lock ? no + ' · ' : ''}${w.frame ? '테 포함' : '테 값 별도'} · ${w.lead[1]}` : '도수를 넣으면 셉니다';
    $('#q-state').textContent = lock ? '확정 견적' : '임시 견적'; $('#q-card').dataset.state = state; $('#q-confirm').textContent = lock ? '다시 고치기' : '확정하기';
    // 놓친 것: 처음 들어왔을 때는 날짜 하나만 조용히
    $('#q-warn').replaceChildren(...A.map((a) => el('li', { class: a.level, 'data-id': a.id }, el('span', { text: a.text }), a.fix && !lock ? el('button', { type: 'button', text: a.fix.label, onclick: () => change(a.fix.patch, '알림') }) : a.link ? el('a', { href: a.link[0], text: a.link[1] }) : null)));
    // 세는 차례
    const st = A.filter((a) => a.level === 'stop'), p = w && w.pick; const steps = [
      ['도수 고르기', w ? `두 눈의 가장 센 방향을 봅니다. ${pw(p.F)}입니다.` : '구면이 비어 여기서 멈춥니다.', !!w],
      ['굴절률 고르기', w ? p.why : '도수가 있어야 고릅니다.', !!w && !st.some((a) => a.id === 'thin-min')],
      ['두께 재기', w ? `렌즈 폭 ${G.width(S)}mm로 ${G.thickMax(w.thick).toFixed(1)}mm가 나옵니다.` : '굴절률이 있어야 잽니다.', !!w],
      ['값 더하기', w ? ((v) => (v.length > 1 ? `${v.join(' + ')} = ${won(w.total)}입니다.` : `한 줄뿐이라 ${won(w.total)}입니다.`))(w.lines.filter((l) => l.amount).map((l) => won(l.amount))) : '세지 못했습니다.', !!w && !st.length, st.length && w ? ` 확정까지 남은 것 ${st.length}가지.` : '']];
    $('#q-steps').replaceChildren(...steps.map(([n, t, ok, x]) => el('li', { class: ok ? 'ok' : 'stop' }, el('b', { text: n }), t + (x || ''))));
    // 세 안
    $('#q-opts').replaceChildren(...(w ? G.options(S) : []).map((o) => el('li', { 'data-id': o.id }, el('h3', { text: o.name }), el('p', { class: 'p', text: won(o.total) }), el('p', { text: `${o.n.toFixed(2)} · ${o.mm.toFixed(1)}mm · ${o.lead}` }), el('p', { text: o.say }), el('button', { type: 'button', class: 'btn', text: '이 안으로', disabled: lock ? '' : null, onclick: () => change(o.patch, '세 안') }))));
    if (!w) $('#q-opts').replaceChildren(el('li', { text: '도수를 넣으면 세 안을 나란히 냅니다.' }));
    // 기록
    $('#q-log').replaceChildren(...(log.length ? log.map((L) => el('li', { class: L.undone ? 'undone' : null, 'data-id': L.id }, el('span', {}, el('b', { text: (plain(L.k) ? (L.k === 'r' && S.same ? '두 눈 도수' : G.SIDE[L.k] + ' 눈') : LAB[L.k]) + ' ' }), plain(L.k) ? `${eyeT(L.from)} → ${eyeT(L.to)}` : `${show(L.k, L.from)} → ${show(L.k, L.to)}`), el('i', { text: L.by }), L.undone ? el('i', { text: '되돌림' }) : el('button', { type: 'button', text: '되돌리기', disabled: lock ? '' : null, onclick: () => undo(L.id) }))) : [el('li', { text: '아직 바꾸지 않았습니다.' })]));
    slip(w, st);
  }
  function rowsOf() { const e = G.eyes(S), b = '비어 있음'; return ['r', 'l'].map((k) => [G.SIDE[k], e[k].sph == null ? b : pw(e[k].sph), e[k].cyl == null ? b : pw(e[k].cyl), !e[k].cyl ? '해당 없음' : e[k].axis == null ? b : e[k].axis + '°']); }
  function facts(w) { const f = G.frameOf(S), t = G.typeOf(S); return [['굴절률', w ? w.pick.x.n.toFixed(2) : '비어 있음'], ['두께', w ? `가운데 ${w.thick.mid.toFixed(1)}mm, 가장자리 ${w.thick.edge.toFixed(1)}mm(어림)` : '비어 있음'], ['동공 거리', S.pd == null ? '비어 있음' : S.pd + 'mm'], ['가입도', S.prog ? (S.add == null ? '비어 있음' : pw(S.add)) : '해당 없음'], ['테', f ? `${f.name} ${f.a}-${f.dbl}` : `${t.name}(고르지 않음)`], ['가공', t.why || '테 홈에 끼움'], ['옵션', ['blue', 'photo', 'prog'].filter((k) => S[k]).map((k) => D.OPT[k].name).join(', ') || '없음'], ['나오는 때', w ? w.lead[1] : '비어 있음'], ['값', w ? won(w.total) : '비어 있음']]; }
  function slip(w, st) {
    const b = $('#slip-box'), em = (t) => (t === '비어 있음' ? 'em' : null);
    b.replaceChildren(el('header', {}, el('h3', { text: '가공 의뢰서' }), el('p', { text: state === 'confirmed' ? `${no} 확정` : `임시 — 확정까지 남은 것 ${st.length}가지` })),
      el('table', {}, el('thead', {}, el('tr', {}, ...['눈', 'SPH', 'CYL', 'AXIS'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, ...rowsOf().map((r) => el('tr', {}, el('th', { scope: 'row', text: r[0] }), ...r.slice(1).map((t) => el('td', { class: em(t), text: t })))))),
      el('table', { style: 'margin-top:14px' }, el('tbody', {}, ...facts(w).map(([k, v]) => el('tr', {}, el('th', { scope: 'row', text: k }), el('td', { class: em(v), text: v }))))),
      el('ol', {}, ...['검안 확인', '렌즈 깎기', '테에 끼우기', '써 보고 조정'].map((t, i) => el('li', { text: `${i + 1}. ${t}` }))));
  }
  const slipText = () => { const w = G.quote(S); return [`가공 의뢰서 ${state === 'confirmed' ? no + ' 확정' : '임시'}`, ...rowsOf().map((r) => `${r[0]}: SPH ${r[1]} / CYL ${r[2]} / AXIS ${r[3]}`), ...facts(w).map(([k, v]) => `${k}: ${v}`)].join('\n'); };
  // 칸
  const num = (v) => (v === '' ? null : +v);
  $('#q-sl').addEventListener('input', (e) => change({ r: { sph: +e.target.value } }, '직접'));
  for (const k of ['r', 'l']) { $(`#${k}-sph`).addEventListener('change', (e) => change({ [k]: { sph: num(e.target.value) } }, '직접')); $(`#${k}-cyl`).addEventListener('change', (e) => { const c = num(e.target.value); change({ [k]: c ? { cyl: c } : { cyl: c, axis: null } }, '직접'); }); $(`#${k}-axis`).addEventListener('change', (e) => { const v = num(e.target.value); change({ [k]: { axis: v == null || v < 0 || v > 180 ? null : Math.round(v) } }, '직접'); }); }
  $('#q-same').addEventListener('change', (e) => change(e.target.checked ? { same: true } : { same: false, l: G.clone(S.r) }, '직접'));
  $('#q-pd').addEventListener('change', (e) => { const v = num(e.target.value); change({ pd: v == null || v < 50 || v > 75 ? null : v }, '직접'); }); $('#q-add').addEventListener('change', (e) => change({ add: num(e.target.value) }, '직접')); $('#q-date').addEventListener('change', (e) => change({ rxDate: e.target.value }, '직접')); $('#q-h').addEventListener('input', (e) => change({ hours: +e.target.value }, '직접'));
  $$('input[name=frame]').forEach((n) => n.addEventListener('change', () => change({ frame: n.value }, '직접'))); $$('input[name=index]').forEach((n) => n.addEventListener('change', () => change({ index: n.value === 'auto' ? 'auto' : +n.value }, '직접'))); $$('input[name=opt]').forEach((n) => n.addEventListener('change', () => change({ [n.value]: n.checked }, '직접')));
  // 문장
  function say(t) { const o = $('#q-read'); if (!t.trim()) return; if (state === 'confirmed') { o.textContent = '확정한 견적입니다. 「다시 고치기」를 누른 뒤 적어 주십시오.'; return; } const r = G.read(t); change(r.patch, '문장'); o.replaceChildren(...r.chips.map(([a, b]) => el('span', {}, a + ' ', el('b', { text: b }))), ...r.unknown.map((u) => el('span', { class: 'un', text: u }))); if (!r.chips.length && !r.unknown.length) o.textContent = '읽을 수 있는 말이 없습니다. 도수는 −4처럼 부호를 붙여 적어 주십시오.'; }
  $('#q-say').addEventListener('submit', (e) => { e.preventDefault(); say($('#q-text').value); });
  // 처방전
  function paste(t) { const o = $('#q-rx-o'); if (!t.trim()) { o.textContent = '붙여 넣은 숫자가 없습니다.'; return; } if (state === 'confirmed') { o.textContent = '확정한 견적입니다. 「다시 고치기」를 누른 뒤 옮겨 주십시오.'; return; } const r = G.rx(t), P = r.patch; if (P.pd == null) delete P.pd; if (P.add == null) delete P.add; if (!P.rxDate) delete P.rxDate; if (r.notes.some((n) => n.startsWith('어느 쪽'))) { o.replaceChildren(...r.notes.map((n) => el('span', { class: 'un', text: n }))); return; } change(P, '처방전'); const c = (k) => { const e = S[k]; return el('span', {}, G.SIDE[k] + ' ', el('b', { text: eyeT(e) })); }; const blank = []; for (const k of ['r', 'l']) { if (S[k].sph == null) blank.push(G.SIDE[k] + ' SPH'); if (S[k].cyl == null) blank.push(G.SIDE[k] + ' CYL'); else if (S[k].cyl && S[k].axis == null) blank.push(G.SIDE[k] + ' AXIS'); } o.replaceChildren(c('r'), c('l'), ...(P.pd ? [el('span', {}, 'PD ', el('b', { text: P.pd }))] : []), ...(P.rxDate ? [el('span', {}, '날짜 ', el('b', { text: P.rxDate }))] : []), ...(blank.length ? [el('span', {}, '빈칸 그대로 ', el('b', { text: blank.join(', ') }))] : []), ...r.notes.map((n) => el('span', { text: n }))); }
  const EX = 'OD  SPH −4.25  CYL −0.75  AXIS 175\nOS  SPH −4.75  CYL        AXIS\nPD 63';
  $('#q-rx-go').addEventListener('click', () => paste($('#q-rx').value)); $('#q-rx-ex').addEventListener('click', () => { $('#q-rx').value = EX; paste(EX); });
  // 확정
  function confirm() { if (state === 'confirmed') { state = 'draft'; no = ''; draw(); return true; } const st = stops(); if (st.length) { const n = $(`#q-warn li[data-id="${st[0].id}"]`); hit(n); n.scrollIntoView({ block: 'center', behavior: JBJ.mo ? 'smooth' : 'auto' }); return false; } const d = G.kst(), q = G.quote(S); no = `JB-${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(q.total / 1000 + Math.round(Math.abs(q.pick.F) * 100)).padStart(4, '0')}`; state = 'confirmed'; draw(); return true; }
  $('#q-confirm').addEventListener('click', confirm);
  $('#slip-copy').addEventListener('click', async (e) => { const b = e.currentTarget, o = b.textContent; try { await navigator.clipboard.writeText(slipText()); b.textContent = '복사했습니다'; } catch (x) { b.textContent = '복사가 막혀 있습니다'; } setTimeout(() => { b.textContent = o; }, 1800); }); $('#slip-print').addEventListener('click', () => print());
  // 근거로 가면 그 표를 칠한다
  $('#q-lines').addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) hit($(a.getAttribute('href'))); });
  JBJ.q = { get: () => G.clone(S), change, undo, log: () => log, state: () => state, no: () => no, confirm, say, paste, slipText, reset() { S = G.clone(D.DEFAULT); log = []; state = 'draft'; no = ''; draw(); } };
  draw();
})();
