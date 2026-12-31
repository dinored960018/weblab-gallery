// 잘보이는집 — 렌즈 가격 페이지: 칸, 문장, 처방전, 바꾼 기록, 견적 확정, 가공 의뢰서
(function () {
  'use strict';
  const { $, $$, el, store, hit, line, copy } = JBJ, G = GL, D = GLD, won = G.won, pw = G.pw;
  const old = store.get('quote') || {};
  let S = Object.assign(G.clone(D.DEFAULT), old.S || {}), log = old.log || [], nid = log.reduce((a, x) => Math.max(a, x.id), 0) + 1, state = old.state || 'draft', no = old.no || '';
  const keep = () => store.set('quote', { S, log, state, no, text: $('#q-text').value, rx: $('#q-rx').value });
  const LAB = { same: '두 눈', hours: '화면 시간', frame: '테', index: '굴절률', blue: '블루라이트 차단', photo: '변색', prog: '누진', add: '가입도', pd: '동공 거리', rxDate: '처방전 날짜', frameId: '고른 테' };
  const show = (k, v) => k === 'same' ? (v ? '같음' : '다름') : k === 'hours' ? v + '시간' : k === 'frame' ? D.FTYPE[v].name : k === 'index' ? (v === 'auto' ? '도수에 맞게' : (+v).toFixed(2)) : ['blue', 'photo', 'prog'].includes(k) ? (v ? '넣음' : '뺌') : k === 'add' ? pw(v) : k === 'pd' ? (v == null ? '비어 있음' : v + 'mm') : k === 'frameId' ? (v ? D.FRAMES.find((f) => f.id === v).name : '없음') : v || '비어 있음';
  const eyeT = (e) => (e.sph == null && e.cyl == null ? '비어 있음' : `${pw(e.sph)}${e.cyl == null ? ' / 난시 —' : e.cyl ? ` / ${pw(e.cyl)}${e.axis == null ? '' : ' × ' + e.axis}` : ''}`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const plain = (k) => ['r', 'l'].includes(k);
  // 바꾸기는 모두 여기를 지난다. 기록이 남고 하나씩 되돌린다
  function change(patch, by) {
    if (state === 'confirmed') return false; let n = 0;
    if (patch.frame && patch.frame !== S.frame && patch.frameId === undefined && S.frameId) patch = Object.assign({}, patch, { frameId: '' });
    for (const k in patch) { const v = plain(k) ? Object.assign(G.clone(S[k]), patch[k]) : patch[k]; if (same(S[k], v)) continue; const L = log[0]; if (L && !L.undone && L.k === k && L.by === by && by === '직접 입력' && Date.now() - L.at < 900) { L.to = G.clone(v); L.at = Date.now(); } else log.unshift({ id: nid++, k, from: G.clone(S[k]), to: G.clone(v), by, at: Date.now() }); S[k] = v; n++; }
    keep(); draw(); return n > 0;
  }
  function undo(id) { const L = log.find((x) => x.id === id); if (!L || L.undone || state === 'confirmed') return; S[L.k] = G.clone(L.from); L.undone = true; keep(); draw(); }
  const lensPath = (c) => { const X = 10, m = c.mid * X, e = c.edge * X, y = 45; if (e >= m) { const t = y - e / 2, s = e - m; return `M30 ${t}Q300 ${t + s * .56} 570 ${t}V${t + e}Q300 ${t + e - s * 1.44} 30 ${t + e}Z`; } const t = y - e / 2, s = m - e; return `M30 ${t}Q300 ${t - s * 1.44} 570 ${t}V${t + e}Q300 ${t + e + s * .56} 30 ${t + e}Z`; };
  const stops = () => G.check(S).filter((a) => a.level === 'stop');
  function draw() {
    const w = G.quote(S), A = G.check(S), lock = state === 'confirmed';
    // 칸
    for (const k of ['r', 'l']) { $(`#${k}-sph`).value = S[k].sph == null ? '' : S[k].sph; $(`#${k}-cyl`).value = S[k].cyl == null ? '' : S[k].cyl; const a = $(`#${k}-axis`); if (document.activeElement !== a) a.value = S[k].axis == null ? '' : S[k].axis; a.disabled = lock || !S[k].cyl; }
    $('[data-eye=l]').hidden = S.same; $('#r-eye').textContent = S.same ? '두 눈' : '오른쪽'; $('#q-same').checked = S.same;
    const sl = $('#q-sl'); sl.value = S.r.sph == null ? 0 : S.r.sph; line(sl); $('#q-slv').textContent = S.r.sph == null ? '비어 있음' : pw(S.r.sph); sl.setAttribute('aria-valuetext', S.r.sph == null ? '비어 있음' : pw(S.r.sph));
    if (document.activeElement !== $('#q-pd')) $('#q-pd').value = S.pd == null ? '' : S.pd; $('#q-add').value = S.add == null ? '' : S.add; if (document.activeElement !== $('#q-date')) $('#q-date').value = S.rxDate || '';
    $$('input[name=frame]').forEach((n) => { n.checked = n.value === S.frame; }); $$('input[name=index]').forEach((n) => { n.checked = n.value === String(S.index); }); $$('input[name=opt]').forEach((n) => { n.checked = !!S[n.value]; });
    const h = $('#q-h'); h.value = S.hours; line(h); $('#q-hv').textContent = S.hours + '시간';
    const f = G.frameOf(S); $('#q-fn').hidden = !f; $('#q-fn').replaceChildren(...(f ? [`고르신 테: ${f.name}, ${won(f.price)} `, el('button', { type: 'button', class: 'txt', text: '테 빼기', onclick: () => change({ frameId: '' }, '직접 입력') })] : []));
    $$('#q-form input,#q-form select,#q-form button').forEach((n) => { if (!/-axis$/.test(n.id)) n.disabled = lock; });
    // 단면
    if (w) { const c = w.thick, b = G.thick(S, 1.56); $('#q-n').textContent = w.pick.x.n.toFixed(2); $('#q-p').setAttribute('d', lensPath(c)); $('#q-g').setAttribute('d', w.pick.x.n > 1.56 ? lensPath(b) : ''); $('#q-mm').replaceChildren(c.edge >= c.mid ? `가장자리 약 ${c.edge.toFixed(1)}mm` : `가운데 약 ${c.mid.toFixed(1)}mm`, el('br'), w.pick.x.n > 1.56 ? `1.56 렌즈면 ${G.thickMax(b).toFixed(1)}mm (점선)` : '기본 렌즈'); } else { $('#q-n').textContent = ''; $('#q-p').setAttribute('d', ''); $('#q-g').setAttribute('d', ''); $('#q-mm').textContent = '구면 도수가 비어 있습니다'; }
    // 줄
    $('#q-lines tbody').replaceChildren(...(w ? w.lines : []).map((l) => el('tr', { 'data-id': l.id }, el('th', { scope: 'row' }, l.label, el('span', {}, l.why + ' ', el('a', { href: l.src, text: l.id === 'frame' ? '안경테 보기' : l.id === 'exam' ? '검안 보기' : '표 보기', 'aria-label': l.label + ' 근거 보기' }))), el('td', { text: l.amount ? won(l.amount) : '무료' }))));
    $('#q-total').textContent = w ? won(w.total) : ''; $('#q-lead').textContent = w ? `${lock ? '견적 번호 ' + no + '. ' : ''}${w.frame ? '테 포함 가격입니다.' : '테 가격은 따로입니다.'} 제작 시간은 ${w.lead[1]}입니다.` : '도수를 넣으시면 계산합니다.';
    $('#q-state').textContent = lock ? '확정 견적' : '예상 견적'; $('#q-card').dataset.state = state; $('#q-confirm').textContent = lock ? '견적 고치기' : '견적 확정';
    // 확인할 것
    $('#q-wh').hidden = !A.length; $('#q-warn').replaceChildren(...A.map((a) => el('li', { class: a.level, 'data-id': a.id }, el('span', { text: a.text + ' ' }), a.fix && !lock ? el('button', { type: 'button', class: 'txt', text: a.fix.label, onclick: () => change(a.fix.patch, '알림') }) : a.link ? el('a', { href: a.link[0], text: a.link[1] }) : null)));
    // 계산 순서
    const st = A.filter((a) => a.level === 'stop'), p = w && w.pick; const steps = [
      ['도수', w ? `두 눈 가운데 높은 쪽으로 계산합니다. 난시까지 더하면 ${pw(p.F)}입니다.` : '구면 도수가 비어 있어 계산하지 못합니다.', !!w],
      ['굴절률', w ? p.why : '도수를 넣으시면 정합니다.', !!w && !st.some((a) => a.id === 'thin-min')],
      ['두께', w ? `렌즈 폭 ${G.width(S)}mm에서 가장 두꺼운 곳이 약 ${G.thickMax(w.thick).toFixed(1)}mm입니다.` : '도수를 넣으시면 계산합니다.', !!w],
      ['가격', w ? ((v) => (v.length > 1 ? `${v.join(' + ')} = ${won(w.total)}입니다.` : `${v[0]}입니다.`))(w.lines.filter((l) => l.amount).map((l) => won(l.amount))) : '도수를 넣으시면 계산합니다.', !!w && !st.length, st.length && w ? ` 견적을 확정하려면 확인할 것이 ${st.length}가지 있습니다.` : '']];
    $('#q-steps').replaceChildren(...steps.map(([n, t, ok, x]) => el('li', { class: ok ? 'ok' : 'stop' }, el('b', { text: n }), el('span', { text: t + (x || '') }))));
    // 세 가지로 비교
    $('#q-opts').replaceChildren(...(w ? G.options(S) : []).map((o) => el('li', { 'data-id': o.id }, el('h3', { text: o.name }), el('p', { class: 'p', text: won(o.total) }), el('p', { text: `${o.n.toFixed(2)} 렌즈, 두께 약 ${o.mm.toFixed(1)}mm, 제작 ${o.lead}` }), el('p', { text: o.say }), el('button', { type: 'button', class: 'txt', text: '이 렌즈로 바꾸기', 'aria-label': `${o.name}: 이 렌즈로 바꾸기`, disabled: lock ? '' : null, onclick: () => change(o.patch, '비교') }))));
    if (!w) $('#q-opts').replaceChildren(el('li', { text: '도수를 넣으시면 세 가지를 비교합니다.' }));
    // 기록
    $('#q-log').replaceChildren(...(log.length ? log.map((L) => el('li', { class: L.undone ? 'undone' : null, 'data-id': L.id }, el('span', {}, el('b', { text: (plain(L.k) ? (L.k === 'r' && S.same ? '두 눈 도수' : G.SIDE[L.k] + ' 눈') : LAB[L.k]) + ' ' }), plain(L.k) ? `${eyeT(L.from)} → ${eyeT(L.to)}` : `${show(L.k, L.from)} → ${show(L.k, L.to)}`), el('i', { text: L.by }), L.undone ? el('i', { text: '되돌렸습니다' }) : el('button', { type: 'button', class: 'txt', text: '되돌리기', disabled: lock ? '' : null, onclick: () => undo(L.id) }))) : [el('li', { text: '아직 바꾸지 않았습니다.' })]));
    slip(w, st);
  }
  function rowsOf() { const e = G.eyes(S), b = '비어 있음'; return ['r', 'l'].map((k) => [G.SIDE[k], e[k].sph == null ? b : pw(e[k].sph), e[k].cyl == null ? b : pw(e[k].cyl), !e[k].cyl ? '해당 없음' : e[k].axis == null ? b : e[k].axis + '°']); }
  function facts(w) { const f = G.frameOf(S), t = G.typeOf(S); return [['굴절률', w ? w.pick.x.n.toFixed(2) : '비어 있음'], ['두께', w ? `가운데 ${w.thick.mid.toFixed(1)}mm, 가장자리 ${w.thick.edge.toFixed(1)}mm(예상)` : '비어 있음'], ['동공 거리', S.pd == null ? '비어 있음' : S.pd + 'mm'], ['가입도', S.prog ? (S.add == null ? '비어 있음' : pw(S.add)) : '해당 없음'], ['테', f ? `${f.name} ${f.a}-${f.dbl}` : `${t.name} (모델은 고르지 않음)`], ['가공', t.why ? t.why + '.' : '테에 끼웁니다.'], ['옵션', ['blue', 'photo', 'prog'].filter((k) => S[k]).map((k) => D.OPT[k].name).join(', ') || '없음'], ['제작 시간', w ? w.lead[1] : '비어 있음'], ['가격', w ? won(w.total) : '비어 있음']]; }
  function slip(w, st) {
    const b = $('#slip-box'), em = (t) => (t === '비어 있음' ? 'em' : null);
    b.replaceChildren(el('header', {}, el('h3', { text: '가공 의뢰서' }), el('p', { text: state === 'confirmed' ? `견적 번호 ${no}` : `예상 견적입니다. 확인할 것이 ${st.length}가지 있습니다.` })),
      el('table', {}, el('thead', {}, el('tr', {}, ...['눈', '구면(SPH)', '난시(CYL)', '축(AXIS)'].map((t) => el('th', { scope: 'col', text: t })))), el('tbody', {}, ...rowsOf().map((r) => el('tr', {}, el('th', { scope: 'row', text: r[0] }), ...r.slice(1).map((t) => el('td', { class: em(t), text: t })))))),
      el('dl', {}, ...facts(w).map(([k, v]) => el('div', {}, el('dt', { text: k }), el('dd', { class: em(v), text: v })))));
  }
  const slipText = () => { const w = G.quote(S); return [`가공 의뢰서 ${state === 'confirmed' ? no + ' 확정' : '예상 견적'}`, ...rowsOf().map((r) => `${r[0]}: SPH ${r[1]} / CYL ${r[2]} / AXIS ${r[3]}`), ...facts(w).map(([k, v]) => `${k}: ${v}`)].join('\n'); };
  // 칸
  const num = (v) => (v === '' ? null : +v);
  $('#q-sl').addEventListener('input', (e) => change({ r: { sph: +e.target.value } }, '직접 입력'));
  for (const k of ['r', 'l']) { $(`#${k}-sph`).addEventListener('change', (e) => change({ [k]: { sph: num(e.target.value) } }, '직접 입력')); $(`#${k}-cyl`).addEventListener('change', (e) => { const c = num(e.target.value); change({ [k]: c ? { cyl: c } : { cyl: c, axis: null } }, '직접 입력'); }); $(`#${k}-axis`).addEventListener('change', (e) => { const v = num(e.target.value); change({ [k]: { axis: v == null || v < 0 || v > 180 ? null : Math.round(v) } }, '직접 입력'); }); }
  $('#q-same').addEventListener('change', (e) => change(e.target.checked ? { same: true } : { same: false, l: G.clone(S.r) }, '직접 입력'));
  $('#q-pd').addEventListener('change', (e) => { const v = num(e.target.value); change({ pd: v == null || v < 50 || v > 75 ? null : v }, '직접 입력'); }); $('#q-add').addEventListener('change', (e) => change({ add: num(e.target.value) }, '직접 입력')); $('#q-date').addEventListener('change', (e) => change({ rxDate: e.target.value }, '직접 입력')); $('#q-h').addEventListener('input', (e) => change({ hours: +e.target.value }, '직접 입력'));
  $$('input[name=frame]').forEach((n) => n.addEventListener('change', () => change({ frame: n.value }, '직접 입력'))); $$('input[name=index]').forEach((n) => n.addEventListener('change', () => change({ index: n.value === 'auto' ? 'auto' : +n.value }, '직접 입력'))); $$('input[name=opt]').forEach((n) => n.addEventListener('change', () => change({ [n.value]: n.checked }, '직접 입력')));
  // 문장
  function say(t) { const o = $('#q-read'); if (!t.trim()) return; if (state === 'confirmed') { o.textContent = '확정한 견적입니다. 「견적 고치기」를 누른 뒤 적어 주십시오.'; return; } const r = G.read(t); change(r.patch, '문장'); keep(); o.replaceChildren(...r.chips.map(([a, b]) => el('span', {}, a + ' ', el('b', { text: b }))), ...r.unknown.map((u) => el('span', { class: 'un', text: u }))); if (!r.chips.length && !r.unknown.length) o.textContent = '도수를 찾지 못했습니다. 도수는 −4처럼 부호를 붙여 적어 주십시오.'; }
  $('#q-form').addEventListener('submit', (e) => e.preventDefault());
  $('#q-say').addEventListener('click', () => say($('#q-text').value)); $('#q-text').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); say(e.target.value); } });
  $('#q-text').addEventListener('input', keep); $('#q-rx').addEventListener('input', keep);
  // 처방전
  function paste(t) { const o = $('#q-rx-o'); if (!t.trim()) { o.textContent = '처방전 숫자를 적어 주십시오.'; return; } if (state === 'confirmed') { o.textContent = '확정한 견적입니다. 「견적 고치기」를 누른 뒤 옮겨 주십시오.'; return; } const r = G.rx(t), P = r.patch; if (P.pd == null) delete P.pd; if (P.add == null) delete P.add; if (!P.rxDate) delete P.rxDate; if (r.notes.some((n) => n.startsWith('어느 쪽'))) { o.replaceChildren(...r.notes.map((n) => el('span', { class: 'un', text: n }))); return; } change(P, '처방전'); keep(); const c = (k) => { const e = S[k]; return el('span', {}, G.SIDE[k] + ' ', el('b', { text: eyeT(e) })); }; const blank = []; for (const k of ['r', 'l']) { if (S[k].sph == null) blank.push(G.SIDE[k] + ' SPH'); if (S[k].cyl == null) blank.push(G.SIDE[k] + ' CYL'); else if (S[k].cyl && S[k].axis == null) blank.push(G.SIDE[k] + ' AXIS'); } o.replaceChildren(c('r'), c('l'), ...(P.pd ? [el('span', {}, 'PD ', el('b', { text: P.pd }))] : []), ...(P.rxDate ? [el('span', {}, '날짜 ', el('b', { text: P.rxDate }))] : []), ...(blank.length ? [el('span', {}, '비어 있는 칸 ', el('b', { text: blank.join(', ') }))] : []), ...r.notes.map((n) => el('span', { text: n }))); }
  const EX = 'OD  SPH −4.25  CYL −0.75  AXIS 175\nOS  SPH −4.75  CYL        AXIS\nPD 63';
  $('#q-rx-go').addEventListener('click', () => paste($('#q-rx').value)); $('#q-rx-ex').addEventListener('click', () => { $('#q-rx').value = EX; paste(EX); });
  // 확정
  function confirm() { if (state === 'confirmed') { state = 'draft'; no = ''; keep(); draw(); return true; } const st = stops(); if (st.length) { const n = $(`#q-warn li[data-id="${st[0].id}"]`); hit(n); n.scrollIntoView({ block: 'center' }); return false; } const d = G.kst(), q = G.quote(S); no = `JB-${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(q.total / 1000 + Math.round(Math.abs(q.pick.F) * 100)).padStart(4, '0')}`; state = 'confirmed'; keep(); draw(); return true; }
  $('#q-confirm').addEventListener('click', confirm);
  $('#slip-copy').addEventListener('click', (e) => copy(slipText(), e.currentTarget)); $('#slip-print').addEventListener('click', () => print());
  // 「표 보기」를 누르면 그 표를 칠한다
  $('#q-lines').addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) hit($(a.getAttribute('href'))); });
  if (old.text) $('#q-text').value = old.text; if (old.rx) $('#q-rx').value = old.rx;
  // 다른 화면에서 가져온 값: 접수표, 안경테, 질문
  const c = store.get('carry'); if (c) { store.set('carry', null); state = 'draft'; no = ''; change(c.patch, c.by); }
  // 견적 칸이 화면보다 길면 아래쪽이 보이게 붙인다
  const out = $('.out'), stick = () => { const bar = $('#ax-bar'); out.style.top = Math.min(24, innerHeight - (bar ? bar.offsetHeight + 16 : 0) - out.offsetHeight - 24) + 'px'; };
  new ResizeObserver(stick).observe(out); addEventListener('resize', stick);
  JBJ.q = { get: () => G.clone(S), change, undo, log: () => log, state: () => state, no: () => no, confirm, say, paste, slipText, reset() { S = G.clone(D.DEFAULT); log = []; state = 'draft'; no = ''; draw(); } };
  draw();
})();
