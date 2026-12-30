// 창문양복점 — 방문 가봉(실측) 예약: 견적을 묶어 재단사에게 넘길 쪽지를 만든다. 아무것도 보내지 않는다
(function () {
  'use strict';
  const C = window.CWC, D = window.CW, { $, $$, el, url, store } = window.CWS;
  const f = $('#fit-f'), note = $('#fit-note'), daysBox = $('#fit-days'), move = $('#fit-move');
  let wins = [], tot = null, opts = [];
  function load() {
    const q = store.get('cw.q'); wins = ((q && q.wins) || []).map(C.norm).filter((w) => w.w && w.h); tot = C.total(wins);
    const box = $('#fit-q'); box.textContent = '';
    if (!wins.length) { box.append(el('p', {}, ['견적에 넣은 창이 아직 없습니다. 창 없이도 예약할 수 있고, ', el('a', { href: url('quote/'), text: '견적을 먼저 내면' }), ' 쪽지에 같이 들어갑니다.'])); return; }
    box.append(el('p', {}, [el('b', { text: `견적에 넣은 창 ${wins.length}곳 · 초안 합계 ${C.won(tot.sum)}` })]), el('ul', {}, wins.map((w, i) => el('li', {}, [el('span', { text: `${w.room} ${C.num(w.w)} × ${C.num(w.h)}mm · ${C.label(w)}` }), el('b', { text: C.won(tot.rows[i].sum) })]))));
  }
  function days() {
    const today = new Date(), mv = C.fromIso(move.value), cur = (f.day && f.day.value) || 'fast';
    opts = C.gabongDays(today, tot.days || 7, mv && mv > today ? mv : null);
    daysBox.textContent = '';
    opts.forEach((o) => daysBox.append(el('label', {}, [el('input', { type: 'radio', name: 'day', value: o.id, checked: o.id === cur || (o.id !== 'fast' && !opts.some((x) => x.id === cur) && o === opts[0]) }), el('span', {}, [el('i', { text: o.t }), el('b', { text: C.dateText(o.date) }), el('small', { text: `달기는 ${C.dateText(o.hang)}부터` }), el('small', { text: o.why })])])));
    if (!$('input[name=day]:checked', f)) $('input[name=day]', f).checked = true;
  }
  move.min = C.iso(C.add(new Date(), 3));
  move.addEventListener('change', days);
  const rules = {
    'fit-name': (v) => (v.trim().length >= 2 ? '' : '이름을 두 글자 이상 적어 주십시오.'),
    'fit-tel': (v) => (/^0\d{1,2}[- ]?\d{3,4}[- ]?\d{4}$/.test(v.trim()) ? '' : '전화번호를 010-0000-0000 꼴로 적어 주십시오.'),
    'fit-town': (v) => (v === '' ? '동네를 골라 주십시오.' : v === 'x' ? `${D.SITE.area} 밖은 방문하지 못합니다. 직접 잰 치수로 만들어 택배로 보내 드리니 전화(${D.SITE.tel})로 물어 주십시오.` : ''),
  };
  function check(id) { const n = $('#' + id), e = $('#' + id + '-e'), t = rules[id](n.value); e.textContent = t; n.setAttribute('aria-invalid', String(!!t)); return !t; }
  Object.keys(rules).forEach((id) => $('#' + id).addEventListener('blur', () => { if ($('#' + id).value || $('#' + id).getAttribute('aria-invalid')) check(id); }));
  function memo() {
    const o = opts.find((x) => x.id === f.day.value) || opts[0], time = f.time.value, mv = C.fromIso(move.value);
    const see = [];
    wins.forEach((w, i) => { C.check(w).forEach((a) => see.push(`${i + 1}번 ${w.room}: ${a.t}`)); });
    if (!wins.length) see.push('창 수와 치수를 모릅니다. 가서 처음부터 잽니다.');
    if (o.late) see.push('입주일까지 만드는 날수가 모자랍니다. 달 날짜를 전화로 먼저 맞춥니다.');
    const kv = (k, v) => el('div', {}, [el('dt', { text: k }), el('dd', { text: v })]);
    const head = el('div', { class: 'memo-head', id: 'memo-head' }, [
      el('p', { class: 'memo-stat', text: '보내지 않았습니다. 가상의 가게라 이 쪽지는 이 화면에만 있습니다.' }),
      el('dl', {}, [kv('이름', $('#fit-name').value.trim()), kv('전화', $('#fit-tel').value.trim()), kv('동네', $('#fit-town').value), kv('가봉', `${C.dateText(o.date)} ${time}`), kv('달기', `${C.dateText(o.hang)}부터`), mv && kv('입주일', C.dateText(mv)), kv('가져갈 것', [...new Set(wins.map((w) => C.label(w).split(' ')[0]))].join(', ') ? `견본책 (${[...new Set(wins.map((w) => C.isBlind(w.kind) ? C.F[w.kind].short : C.F[w.kind === 'sheer' ? w.sheer : w.fabric].short))].join(', ')})` : '견본책 열 권')]),
    ]);
    const body = el('div', { class: 'memo' }, [head,
      wins.length && el('h3', { text: `창 ${wins.length}곳 · 초안 합계 ${C.won(tot.sum)}` }), wins.length && el('ul', {}, wins.map((w, i) => el('li', { text: `${i + 1}. ${w.room} ${C.num(w.w)} × ${C.num(w.h)}mm · ${C.label(w)} · ${C.won(tot.rows[i].sum)}` }))),
      el('h3', { text: '재단사가 가서 볼 것' }), el('ul', {}, see.length ? see.map((t) => el('li', { text: t })) : [el('li', { text: '견적에서 짚인 것이 없습니다. 치수를 다시 재서 확정합니다.' })]),
      $('#fit-memo').value.trim() && el('h3', { text: '남긴 말' }), $('#fit-memo').value.trim() && el('p', { text: $('#fit-memo').value.trim() }),
    ]);
    const copy = el('button', { type: 'button', class: 'btn btn-line', text: '쪽지 글 복사', onclick: async () => { try { await navigator.clipboard.writeText(body.innerText); copy.textContent = '복사했습니다'; } catch (e) { copy.textContent = '복사가 막혀 있습니다'; } } });
    body.append(el('div', { class: 'say-b' }, [copy, el('a', { class: 'btn btn-ink', href: 'tel:' + D.SITE.tel, text: `전화로 넘기기 ${D.SITE.tel}` })]));
    note.textContent = ''; const h = el('h2', { text: '넘길 쪽지', tabindex: '-1' }); note.append(h, body); h.focus({ preventScroll: true });
    if (innerWidth <= 1100) note.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  f.addEventListener('submit', (e) => { e.preventDefault(); const bad = Object.keys(rules).filter((id) => !check(id)); if (bad.length) { $('#' + bad[0]).focus(); return; } memo(); });
  load(); days();
  window.CWG = { fill(v) { load(); days(); $('#fit-name').value = v.name; $('#fit-tel').value = v.tel; $('#fit-town').value = v.town; f.requestSubmit(); } };
})();
