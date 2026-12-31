// 창문양복점 — 방문 실측 예약. 주문서에 담은 창을 이어 받아 재단사에게 넘길 쪽지를 만든다. 아무것도 보내지 않는다
(function () {
  'use strict';
  const C = globalThis.CWC, D = globalThis.CW, O = globalThis.CWO, { $, $$, mk, S } = O, f = $('[data-book]'), note = $('#note'), move = $('#b-move'), daysBox = $('[data-days]');
  let opts = [];
  const line = (w) => `${w.room} ${C.num(w.w)} × ${C.num(w.h)}mm, ${O.title(w)}${O.extras(w) ? ' (' + O.extras(w) + ')' : ''}`;
  const wins = () => S.wins.filter((w) => w.w && w.h);
  const edit = (t) => mk('button', { type: 'button', className: 'txt', textContent: t, on: () => { O.openCart(); if (!S.wins.length) $('[data-cart-write]').open = true; } });
  function order() {
    const ws = wins(), t = C.total(ws), box = $('[data-order]');
    if (!ws.length) { box.replaceChildren(mk('p', {}, ['담은 창이 없습니다. 창 없이도 예약하실 수 있습니다. ', edit('치수 적어 넣기')])); return; }
    box.replaceChildren(mk('ul', {}, ws.map((w, i) => mk('li', {}, [mk('span', { textContent: line(w) }), mk('b', { textContent: C.won(t.rows[i].sum) })]))),
      mk('dl', {}, [[t.fitFree ? '다는 값, 50만 원 이상이라 받지 않습니다' : `다는 값, ${t.count}곳`, t.fit], ['합계', t.sum]].map(([k, v]) => mk('div', {}, [mk('dt', { textContent: k }), mk('dd', { textContent: C.won(v) })]))),
      mk('p', {}, [S.ok ? '확인한 주문서입니다. ' : '초안입니다. ', edit('주문서 고치기')]));
  }
  function days() {
    const mv = C.fromIso(move.value), today = new Date(), cur = f.elements.day ? f.elements.day.value : 'fast', need = C.total(wins()).days || 7;
    opts = C.visitDays(today, need, mv && mv > today ? mv : null);
    const on = (opts.find((o) => o.id === cur) || opts[0]).id;
    daysBox.replaceChildren(...opts.map((o) => mk('label', { className: 'rd' }, [mk('input', { type: 'radio', name: 'day', value: o.id, checked: o.id === on }), mk('span', {}, [mk('b', { textContent: `${C.dateText(o.date)}, ${o.t}` }), mk('span', { textContent: o.late ? o.why : `${C.dateText(o.hang)}부터 달 수 있습니다. ${o.id === 'late' ? o.why : ''}` })])])));
  }
  const rules = {
    'b-name': (v) => (v.trim().length >= 2 ? '' : '이름을 두 글자 이상 적어 주십시오.'),
    'b-tel': (v) => (/^0\d{1,2}[- ]?\d{3,4}[- ]?\d{4}$/.test(v.trim()) ? '' : '전화번호를 010-0000-0000처럼 적어 주십시오.'),
    'b-town': (v) => (v === '' ? '동네를 골라 주십시오.' : v === 'x' ? `방문 지역은 ${D.SITE.area}입니다. 그 밖의 지역은 직접 잰 치수로 만들어 택배로 보냅니다. 전화 ${D.SITE.tel}로 물어 주십시오.` : ''),
  };
  const check = (id) => { const n = $('#' + id), t = rules[id](n.value); $('#' + id + '-e').textContent = t; if (t) n.setAttribute('aria-invalid', 'true'); else n.removeAttribute('aria-invalid'); return !t; };
  // 틀린 칸은 고치는 동안 바로 풀어 준다. 칸을 떠날 때 줄이 생기거나 없어지면 단추 자리가 밀려 눌리지 않는다
  Object.keys(rules).forEach((id) => { const n = $('#' + id); n.addEventListener('input', () => { if (n.hasAttribute('aria-invalid') || n.value === 'x') check(id); }); });
  function memo() {
    const ws = wins(), t = C.total(ws), o = opts.find((x) => x.id === f.elements.day.value) || opts[0], mv = C.fromIso(move.value), left = $('#b-memo').value.trim();
    const see = ws.flatMap((w) => C.check(w).map((a) => (a.t.startsWith(w.room) ? a.t : `${w.room}: ${a.t}`))); if (!ws.length) see.push('창 수와 치수를 모릅니다. 가서 처음부터 잽니다.'); if (o.late) see.push('입주일까지 만드는 날수가 모자랍니다. 달 날짜를 전화로 먼저 맞춥니다.');
    const books = [...new Set(ws.map((w) => C.F[C.isBlind(w.kind) ? w.kind : w.kind === 'sheer' ? w.sheer : w.fabric].short))].join(', ');
    const body = mk('div', {}, [mk('dl', { className: 'prs' }, [['이름', $('#b-name').value.trim()], ['전화', $('#b-tel').value.trim()], ['동네', $('#b-town').value], ['실측', `${C.dateText(o.date)} ${f.elements.time.value}`], ['달기', `${C.dateText(o.hang)}부터`], mv && ['입주일', C.dateText(mv)], ['가져갈 견본책', books || '열 권 모두'], ws.length && [`창 ${ws.length}곳`, ws.map((w, i) => mk('p', { textContent: `${line(w)}, ${C.won(t.rows[i].sum)}` }))], ws.length && ['합계', `${C.won(t.sum)} (${S.ok ? '확인한 주문서' : '초안'})`], ['가서 볼 것', see.length ? see.join('. ') + '.' : '짚은 것이 없습니다. 치수를 다시 재서 확정합니다.'], left && ['남긴 말', left]].filter(Boolean).map(([k, v]) => mk('div', {}, [mk('dt', { textContent: k }), mk('dd', {}, v)])))]);
    const copy = mk('button', { type: 'button', className: 'txt', textContent: '쪽지 글 복사', on: async () => { try { await navigator.clipboard.writeText($$('dl > div', body).map((d) => `${d.children[0].textContent}: ${[...d.children[1].childNodes].map((x) => x.textContent).join(' / ')}`).join('\n')); copy.textContent = '복사했습니다'; } catch (e) { copy.textContent = '복사가 막혀 있습니다'; } } });
    $('[data-note]').replaceChildren(body, mk('p', {}, ['아직 보내지 않았습니다. 이 쪽지로 전화해 주시면 예약됩니다. ', mk('a', { href: 'tel:' + D.SITE.tel, textContent: `전화 ${D.SITE.tel}` }), ' ', copy]));
    note.hidden = false; note.focus({ preventScroll: true }); note.scrollIntoView({ block: 'start' });
  }
  f.addEventListener('submit', (e) => { e.preventDefault(); const bad = Object.keys(rules).filter((id) => !check(id)); if (bad.length) { $('#' + bad[0]).focus(); return; } memo(); });
  move.min = C.iso(C.add(new Date(), 3)); move.addEventListener('change', days);
  document.addEventListener('cw:order', () => { order(); days(); if (!note.hidden) note.hidden = true; });
  order(); days();
})();
