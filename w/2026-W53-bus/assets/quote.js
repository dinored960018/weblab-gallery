// 사람정류장 — 오른쪽 칸의 견적. 예매 줄의 값과 적은 이름을 그대로 받아 줄마다 나온 곳을 붙이고, 초안 → 확인 → 요청서로 끝낸다. 보내지는 않는다.
(function () {
  'use strict';
  const D = window.SJ, C = window.SJC, T = window.SJT, { Q, $, el, btn } = T;
  const rule = Object.fromEntries(D.RULES.map((r) => [r.id, r.name])), closed = new Set(), note = $('#h-note');
  let dirty = false, msg = '';

  // 적은 이름을 버스 · 자리 차례로 늘어놓는다. 예시 이름은 견적에 넣지 않는다
  function seated(e) {
    if (T.sample) return [];
    const by = {}; for (const [k, v] of Object.entries(T.names)) { const [b, n] = k.split('-').map(Number); (by[b] ||= []).push([n, v]); }
    return Object.keys(by).map((b) => (e.count > 1 ? `${b}호차 ` : '') + by[b].sort((x, y) => x[0] - y[0]).map(([n, v]) => `${n}번 ${v}`).join(', '));
  }

  function draw(e, al) {
    const trip = $('#q-trip'), names = seated(e), row = (k, v) => trip.append(el('dt', '', k), el('dd', '', v));
    trip.replaceChildren();
    row('언제', `${C.dateText(Q.date)} ${C.timeS(Q.time)} 출발${Q.back ? `, ${C.timeS(Q.back)} 복귀` : ''}`);
    row('탑승지', Q.pickups && Q.pickups.length > 1 ? Q.pickups.map((p) => `${p.name} ${p.n}명`).join(', ') : `${Q.from ? `${Q.from} (${e.zone.name})` : e.zone.name}, 버스는 ${C.timeS(e.arrive)}에 도착`);
    row('목적지', `${e.place.name}, ${T.tripText()}`);
    row('버스', `${Q.n}명, ${e.f.name} ${e.count}대`);
    row('좌석', names.length ? names.join(' / ') : '입력한 이름이 없습니다. 나중에 보내셔도 됩니다.');

    const box = $('#q-lines'); box.replaceChildren();
    for (const l of e.lines) { const li = el('li'), a = T.refLink(['price', 'rule-' + l.rule, `요금표: ${rule[l.rule]}`]); li.append(el('span', '', l.label), el('b', '', C.won(l.amount)), a); box.append(li); }

    // 살펴볼 것
    const list = $('#q-alerts'), had = list.contains(document.activeElement); list.replaceChildren();
    for (const id of [...closed]) if (!al.some((a) => a.id === id)) closed.delete(id);
    const open = al.filter((a) => !closed.has(a.id)); $('#q-watch').hidden = !open.length;
    for (const a of open) {
      const li = el('li'); li.dataset.alert = a.id; const f = a.fix, p = el('p', 'quote__act');
      li.append(el('b', '', a.title + (a.hard ? ' (수정 필요)' : '')), el('p', '', a.why));
      if (f.act === 'rule-peak') p.append(T.refLink(['price', 'rule-peak', f.label]));
      else p.append(btn('txt', f.label, () => { if (f.patch) T.change(f.patch, a.title, '확인할 사항'); else if (f.act === 'handoff') $('#h-name').focus(); else if (f.act === 'paste') { const s = $('#say'); s.placeholder = '한 줄에 한 곳씩, 예) 시청역 12명'; s.focus(); } }));
      if (!a.hard) { const x = btn('txt', '이대로 진행', () => { closed.add(a.id); T.render(); $('#quote-h').focus({ preventScroll: true }); }); x.setAttribute('aria-label', `${a.title} 이대로 진행`); p.append(x); }
      li.append(p); list.append(li);
    }
    if (had) (list.querySelector('button, a') || $('#quote-h')).focus({ preventScroll: true });

    // 초안 · 확인
    const hard = al.filter((a) => a.hard).length;
    $('#q-state').textContent = Q.ok ? '확인함' : '초안'; $('#q-ok').textContent = Q.ok ? '견적 수정' : '확인했습니다';
    $('#q-note').textContent = msg || (Q.ok ? '일정을 변경하면 다시 초안이 됩니다.' : hard ? `수정이 필요한 사항이 ${hard}건 있습니다.` : '견적 내용이 맞으면 눌러 주십시오. 예약이 확정되지는 않습니다.'); msg = '';

    // 바꾼 기록
    const log = $('#q-log'), hadLog = log.contains(document.activeElement); log.replaceChildren(); $('#q-logbox').hidden = !T.log.length;
    for (const x of T.log) { const li = el('li', x.undone ? 'is-undone' : ''); li.append(el('b', '', `${x.label} (${x.who})`), el('span', '', T.logText(x))); if (x.undone) li.append(el('i', '', '되돌림')); else { const b = btn('txt', '되돌리기', () => T.undo(x)); b.setAttribute('aria-label', `${x.label} 되돌리기`); li.append(b); } log.append(li); }
    if (hadLog) (log.querySelector('button') || $('#quote-h')).focus({ preventScroll: true });

    // 요청서. 손으로 고친 뒤에는 덮어쓰지 않는다
    if (!dirty) {
      const L = [`${C.dateText(Q.date)} ${C.timeS(Q.time)} 출발, ${Q.from || e.zone.name}에서 ${e.place.name}, ${T.tripText()}`, `${Q.n}명, ${e.f.name} ${e.count}대, 합계 ${C.won(e.total)} (${Q.ok ? '확인함' : '초안'})`, `버스 도착 ${C.timeS(e.arrive)}`];
      if (Q.pickups && Q.pickups.length > 1) L.push(`탑승지: ${Q.pickups.map((p) => `${p.name} ${p.n}명`).join(', ')}`);
      if (names.length) L.push(`좌석: ${names.join(' / ')}`);
      if (al.length) L.push(`확인할 사항: ${al.map((a) => a.title).join(', ')}`);
      if (T.miss.length) L.push(`확인하지 못한 내용: ${T.miss.join(', ')}`);
      if (T.asked.length) L.push(`질문: ${T.asked.join(' / ')}`);
      note.value = L.join('\n');
    }
  }
  T.subs.push(draw);

  $('#q-ok').addEventListener('click', () => {
    if (Q.ok) { T.change({ ok: false }, '견적 수정'); return; }
    const hard = C.alerts(Q).filter((a) => a.hard);
    if (hard.length) { msg = `수정이 필요한 사항이 ${hard.length}건 남아 확인할 수 없습니다.`; T.render(); $('#q-watch').scrollIntoView({ block: 'nearest' }); return; }
    T.change({ ok: true }, '견적 확인');
  });
  note.addEventListener('input', () => { dirty = true; });
  $('#hand').addEventListener('submit', (ev) => {
    ev.preventDefault(); const name = $('#h-name'), tel = $('#h-tel'), bad = [];
    const check = (i, ok, m) => { $(`#${i.id}-e`).textContent = ok ? '' : m; i.setAttribute('aria-invalid', String(!ok)); if (!ok) bad.push(i); };
    check(name, name.value.trim().length >= 2, '이름을 두 글자 이상 입력해 주십시오.');
    check(tel, /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(tel.value.trim()), '010-0000-0000 형식으로 입력해 주십시오.');
    if (bad.length) { bad[0].focus(); return; }
    const done = $('#hand-done');
    done.replaceChildren(el('h3', '', '요청서를 만들었습니다'), el('p', '', '사람정류장은 가상 브랜드라 실제로 보내지 않습니다. 실제 서비스라면 배차 담당자가 요청서를 받고 전화를 드립니다.'), el('pre', '', `${name.value.trim()}, ${tel.value.trim()}\n${note.value}`), btn('txt', '요청서 수정', () => { done.hidden = true; $('#hand').hidden = false; name.focus(); }));
    $('#hand').hidden = true; done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'nearest' });
  });
  T.render();
})();
