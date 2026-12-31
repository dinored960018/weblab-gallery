// 사람정류장 — 예매 줄과 한 줄 칸. 일정 · 이름 · 바꾼 기록을 한곳에 두고 버스 안(seat.js)과 견적(quote.js)이 같이 쓴다.
// 값은 이 탭의 sessionStorage 에만 두고 어디로도 보내지 않는다.
(function () {
  'use strict';
  const D = window.SJ, C = window.SJC;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
  const demo = /[?&]ax=\d/.test(location.search); // 시연은 적어 둔 것을 건드리지 않는다
  const store = {
    get(k, d) { if (demo) return d; try { return JSON.parse(sessionStorage.getItem('sj-' + k)) ?? d; } catch { return d; } },
    set(k, v) { if (demo) return; try { sessionStorage.setItem('sj-' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } },
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms)), copy = (o) => JSON.parse(JSON.stringify(o));
  const SAMPLE = { '1-1': '박선영', '1-2': '이준호', '1-5': '최민아', '1-6': '정다은', '1-12': '한지우', '1-19': '오세진' };

  const Q = { ...C.defaults(new Date()), ...store.get('q', {}) }, subs = [];
  const T = window.SJT = { Q, store, $, $$, el, btn, calm, wait, demo, subs, names: store.get('names', null) || { ...SAMPLE }, sample: !store.get('names', null), log: store.get('log', []), asked: [], miss: [] };
  T.tripText = (q = Q) => (q.trip === 'one' ? '편도' : q.nights ? `${q.nights}박 ${q.nights + 1}일` : '당일 왕복');
  T.est = () => C.est(Q);
  T.saveNames = () => { if (!T.sample) store.set('names', T.names); };

  // ── 바꾼 기록: 일정을 바꾸는 모든 길이 change 를 지난다
  const SHOW = [['trip', '일정', T.tripText], ['date', '출발일', (q) => C.dateText(q.date)], ['time', '출발 시각', (q) => C.timeS(q.time)], ['back', '복귀 시각', (q) => (q.back ? C.timeS(q.back) : '정하지 않음')],
    ['zone', '탑승지 지역', (q) => C.Z[q.zone].name], ['from', '탑승지', (q) => q.from || '입력 안 함'], ['to', '목적지', (q) => C.P[q.to].name], ['n', '인원', (q) => q.n + '명'],
    ['kind', '버스', (q) => (q.kind === 'auto' ? '인원에 맞춰 자동' : C.F[q.kind].name)], ['stops', '탑승지 추가', (q) => q.stops + '곳'], ['ok', '견적', (q) => (q.ok ? '확인함' : '초안')]];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const clean = (p) => { if ('n' in p) p.n = Math.max(1, Math.min(180, Math.round(+p.n) || 1)); if (p.trip === 'one' || p.nights) p.back = ''; if ('zone' in p && !('from' in p)) p.from = ''; return p; };
  T.change = (patch, label = '내용 수정', who = '직접') => {
    patch = clean({ ...patch });
    if (!Object.keys(patch).some((k) => !same(Q[k], patch[k]))) { render(); return; }
    const before = copy(Q); Object.assign(Q, 'ok' in patch ? patch : { ...patch, ok: false }); store.set('q', Q);
    const keys = Object.keys(Q).filter((k) => !same(before[k], Q[k])), last = T.log[0], now = Date.now();
    if (last && !last.undone && last.label === label && now - last.at < 1500) { last.after = copy(Q); last.keys = [...new Set([...last.keys, ...keys])]; last.at = now; } else T.log.unshift({ at: now, label, who, before, after: copy(Q), keys });
    T.log = T.log.slice(0, 12); store.set('log', T.log); render();
  };
  T.undo = (e) => { for (const k of e.keys) Q[k] = copy(e.before)[k]; e.undone = true; store.set('q', Q); store.set('log', T.log); render(); };
  T.logText = (e) => { const ks = e.keys.includes('nights') ? [...e.keys, 'trip'] : e.keys; return SHOW.filter(([k]) => ks.includes(k) && (k !== 'ok' || ks.length === 1)).map(([, name, f]) => `${name} ${f(e.before)} → ${f(e.after)}`).join(', '); };

  // ── 예매 줄
  function put(sel, v, text) { if (![...sel.options].some((o) => o.value === v)) { const o = el('option', '', text); o.value = v; sel.append(o); } sel.value = v; }
  function render() {
    const e = C.est(Q), al = C.alerts(Q), F = (k) => $(`[data-f="${k}"]`);
    const V = { date: C.dateText(Q.date), time: C.timeS(Q.time), arrive: C.timeS(e.arrive), zoneFrom: e.zone.name.replace(/ · .*/, '') + '에서', to: e.place.name, trip: T.tripText(), reach: C.timeS(e.reach), empty: e.empty ? `빈자리 ${e.empty}` : '빈자리 없음', bus: e.f.name + (e.count > 1 ? ` ${e.count}대` : ''), total: C.won(e.total) };
    for (const o of $$('[data-o]')) { const v = V[o.dataset.o]; if (v !== undefined && o.textContent !== v) o.textContent = v; }
    const d = F('date'); if (d.value !== Q.date) d.value = Q.date;
    put(F('time'), Q.time, C.timeK(Q.time)); put(F('zone'), Q.zone); put(F('to'), Q.to); put(F('trip'), `${Q.trip}-${Q.trip === 'one' ? 0 : Q.nights}`, T.tripText());
    const n = F('n'); if (document.activeElement !== n || +n.value !== Q.n) n.value = Q.n; n.style.width = `${String(Q.n).length + .3}ch`;
    $('#watch').hidden = !al.length; $('#watch').textContent = `확인할 사항 ${al.length}건`; $('#watch-none').hidden = !!al.length;
    drawPlans(e); for (const fn of subs) fn(e, al);
  }
  T.render = render;
  const NAMES = { date: '출발일', time: '출발 시각', zone: '탑승지 지역', to: '목적지', trip: '일정', n: '인원' };
  $('.trip').addEventListener('change', (ev) => {
    const k = ev.target.dataset.f, v = ev.target.value; if (!k || !v) { render(); return; }
    if (k === 'n' && +v === Q.n) return; // 적는 동안 이미 넣었다. 다시 그리면 막 누른 단추가 사라진다
    if (k === 'trip') { const [trip, nights] = v.split('-'); T.change({ trip, nights: +nights }, NAMES[k]); } else T.change({ [k]: k === 'n' ? +v : v }, NAMES[k]);
  });
  $('.trip').addEventListener('input', (ev) => { if (ev.target.dataset.f === 'n' && +ev.target.value > 0) T.change({ n: +ev.target.value }, NAMES.n); });
  $('.trip').addEventListener('submit', (ev) => ev.preventDefault());
  for (const b of $$('[data-step]')) b.addEventListener('click', () => T.change({ n: Q.n + +b.dataset.step }, NAMES.n));
  $('[data-f="date"]').addEventListener('click', (ev) => { try { ev.target.showPicker(); } catch { /* 자판으로 적는다 */ } });
  $('[data-f="date"]').min = C.dayText(new Date());

  // ── 같은 인원을 태우는 세 가지 안
  const plans = $('#plans'), bus = $('#bus');
  T.plans = (open) => { plans.hidden = !open; bus.setAttribute('aria-expanded', String(open)); };
  function drawPlans(e) {
    const had = plans.contains(document.activeElement) && document.activeElement.dataset.kind; plans.replaceChildren();
    for (const o of C.options(Q)) {
      const b = btn('plans__b', null, () => { T.change({ kind: o.kind === C.pick(Q.n).kind ? 'auto' : o.kind }, '버스 고르기'); T.plans(false); bus.focus(); });
      b.dataset.kind = o.kind; b.setAttribute('aria-pressed', String(o.kind === e.kind));
      b.append(el('b', '', `${o.name} ${o.count}대`), el('b', 'plans__p', C.won(o.total)), el('span', '', `1인 ${C.won(o.per)}, ${o.empty ? `빈자리 ${o.empty}` : '빈자리 없음'}`), el('span', 'plans__t', o.tags[0] || ''));
      plans.append(b);
    }
    if (had) $(`[data-kind="${had}"]`, plans)?.focus();
  }
  bus.addEventListener('click', () => T.plans(plans.hidden));
  document.addEventListener('click', (ev) => { if (!plans.hidden && !ev.target.closest('.trip__cell--bus')) T.plans(false); });

  // ── 한 줄 칸: 물음이면 답하고, 여러 줄이면 타는 곳별 인원으로 읽고, 나머지는 일정으로 읽는다
  const say = $('#say'), out = $('.say__out'), outBody = $('.say__body');
  const show = (...nodes) => { out.hidden = false; outBody.replaceChildren(...nodes); return outBody; };
  T.closeSay = () => { out.hidden = true; };
  $('#say-x').addEventListener('click', () => { T.closeSay(); say.focus(); });
  document.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape') return; if (!plans.hidden) { T.plans(false); bus.focus(); } else if (!out.hidden && ev.target.closest('.say')) { T.closeSay(); say.focus(); } });
  say.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); say.form.requestSubmit(); } });
  say.addEventListener('paste', () => setTimeout(() => { if (/\n/.test(say.value.trim())) T.say(say.value); }, 0));
  say.form.addEventListener('submit', (ev) => { ev.preventDefault(); if (say.value.trim()) T.say(say.value); else say.focus(); });
  T.say = (text) => { text = String(text).trim(); say.value = text; if (text.split('\n').filter((x) => x.trim()).length > 1) return T.paste(text); return /[?？]|(까|나요|가요|는지|될까|되나)\s*[.]?$|얼마|상담|어떻게/.test(text) ? T.ask(text) : T.read(text); };

  // 하는 일을 차례로 보인다. work 는 [이름, 결과를 돌려주는 함수]
  async function steps(work) {
    const ol = el('ol', 'steps'), li = work.map(([n]) => { const x = el('li', '', n); x.append(el('b')); ol.append(x); return x; }); show(ol);
    for (let i = 0; i < work.length; i++) { li[i].className = 'is-now'; await wait(280); const r = work[i][1](); li[i].className = 'is-done'; $('b', li[i]).textContent = r || ''; }
    return ol;
  }
  T.read = async (text) => {
    const r = C.parse(text); T.miss = r.miss; let e = T.est();
    const ol = await steps([['문장 확인', () => { if (r.hits.length) T.change(r.q, '문장으로 입력', '입력창'); e = T.est(); return r.hits.length ? `${r.hits.length}가지` : '확인한 내용 없음'; }], ['버스 고르기', () => `${e.f.name} ${e.count}대`], ['요금 계산', () => C.won(e.total)], ['확인', () => { const n = C.alerts(Q).length; return n ? `${n}건` : '문제 없음'; }]]);
    const L = el('dl', 'read'); const row = (k, v) => L.append(el('dt', '', k), el('dd', '', v));
    if (r.hits.length) row('확인한 내용', r.hits.map((h) => h.label).join(', ')); if (r.miss.length) row('확인하지 못한 내용', `${r.miss.join(', ')}. 요청서에 함께 적습니다.`);
    const kept = [!('date' in r.q) && '날짜', !('time' in r.q) && '시각', !('to' in r.q) && '목적지', !('n' in r.q) && '인원'].filter(Boolean);
    if (!r.hits.length) row('입력 예', '「다음 주 금요일 8시 판교에서 대전 40명」처럼 입력해 주십시오.'); else if (kept.length) row('바뀌지 않은 내용', `${kept.join(', ')}. 입력한 문장에 없어서 이전 내용을 유지했습니다.`);
    outBody.append(L); T.render();
  };
  const refLink = ([p, id, t]) => { const a = el('a', '', t); a.href = `${p}/#${id}`; return a; };
  T.refLink = refLink;
  function answer(t) {
    if (/상담|전화\s*(주|해|부탁|연결)|직원|담당자|사람(과|이랑|한테|에게)/.test(t)) return { text: '현재 일정과 질문을 요청서에 적어 드립니다. 실제로 전송되지는 않습니다.', act: ['요청서 작성', () => { T.closeSay(); T.room.quote('hand'); }], refs: [['guide', 'step-1', '예약 순서']] };
    const r = C.parse(t), has = (k) => k in r.q, flat = t.replace(/\s/g, ''), best = D.FAQ.map((f) => [f.keys.filter((k) => flat.includes(k.replace(/\s/g, ''))).length, f]).sort((a, b) => b[0] - a[0])[0];
    if ((has('n') || has('to') || has('kind')) && (/얼마|요금|가격|견적|비용|금액/.test(t) || has('to') || best[0] === 0)) {
      const q = { ...Q, ...r.q }; if (!has('kind')) q.kind = 'auto'; if (!has('nights') && has('trip')) q.nights = 0; const e = C.est(q);
      const used = [!has('n') && `${q.n}명`, !has('to') && e.place.name, !has('date') && C.dateText(q.date), !has('time') && `${C.timeS(q.time)} 출발`].filter(Boolean);
      return { text: `${e.f.name} ${e.count}대, ${e.place.name} ${T.tripText(q)} ${C.won(e.total)}입니다.${used.length ? ` 입력하지 않은 항목은 현재 일정으로 계산했습니다(${used.join(', ')}).` : ''}`, act: ['이 조건으로 변경', () => { T.change({ kind: 'auto', ...r.q }, '답변에서 입력', '입력창'); T.closeSay(); }], refs: e.lines.slice(0, 4).map((l) => ['price', 'rule-' + l.rule, D.RULES.find((x) => x.id === l.rule).name]) };
    }
    if (best[0] > 0) return { text: best[1].a, refs: [best[1].ref] };
    return { text: '요금표와 이용 안내에서 찾지 못했습니다. 전화로 문의하시거나 다른 표현으로 입력해 주십시오.', refs: [['guide', 'faq', '자주 묻는 질문']] };
  }
  T.ask = async (text) => {
    T.asked = [...T.asked, text].slice(-6); let a;
    await steps([['질문 확인', () => ''], ['안내에서 찾기', () => { a = answer(text); return ''; }], ['답변', () => '']]);
    const p = el('p', 'say__a', a.text), refs = el('p', 'say__refs', '출처 '); a.refs.forEach((x, i) => refs.append(i ? ', ' : '', refLink(x)));
    outBody.append(p); if (a.act) outBody.append(btn('txt', a.act[0], a.act[1])); outBody.append(refs); T.subs.forEach((fn) => fn(T.est(), C.alerts(Q)));
  };

  // ── 붙여 넣은 타는 곳별 인원
  const zoneOf = (name) => D.ZONES.find((z) => z.keys.some((k) => name.includes(k)));
  T.paste = (text) => {
    const rows = text.split(/\n|;/).map((s) => s.trim()).filter(Boolean).map((raw) => {
      let m = raw.match(/^(.*?)[\s:,\-\t]*(\d{1,3})\s*(?:명|인|사람)?\s*$/); if (m && m[1].trim()) return { name: m[1].trim(), n: +m[2] };
      m = raw.match(/^(\d{1,3})\s*(?:명|인|사람)\s*(.+)$/); return m ? { name: m[2].trim(), n: +m[1] } : { name: raw, n: '' };
    });
    const draw = (note) => {
      const good = rows.filter((r) => +r.n > 0 && r.name.trim()), sum = good.reduce((a, r) => a + +r.n, 0), ul = el('ul', 'stops');
      rows.forEach((r, i) => {
        const li = el('li', +r.n > 0 ? '' : 'is-bad'), a = el('input'), b = el('input'), z = zoneOf(r.name);
        a.type = 'text'; a.value = r.name; a.setAttribute('aria-label', `${i + 1}번째 탑승지`); a.addEventListener('change', () => { r.name = a.value; draw(); });
        b.type = 'number'; b.min = 1; b.max = 180; b.value = r.n; b.setAttribute('aria-label', `${i + 1}번째 인원`); b.addEventListener('change', () => { r.n = b.value; draw(); });
        const x = btn('txt', '삭제', () => { rows.splice(i, 1); draw(); }); x.setAttribute('aria-label', `${i + 1}번째 줄 삭제`);
        li.append(a, b, el('span', '', +r.n > 0 ? (z ? z.name : '지역 확인 필요') : '인원 확인 필요'), x); ul.append(li);
      });
      show(ul, el('p', '', `확인한 줄 ${good.length}, 확인하지 못한 줄 ${rows.length - good.length}, 합계 ${sum}명${rows.length > good.length ? '. 확인하지 못한 줄은 입력하지 않습니다.' : ''}`));
      if (good.length) { const b = btn('txt', '일정에 입력', () => { const z = zoneOf(good[0].name); T.change({ n: sum, stops: good.length - 1, pickups: good.map((r) => ({ name: r.name, n: +r.n })), ...(z ? { zone: z.id } : {}), from: good[0].name }, '탑승지별 인원 입력', '입력창'); draw(`입력했습니다. 탑승지 ${good.length}곳, 총 ${sum}명입니다. 탑승지마다 출발 20분 전에 도착합니다.`); }); b.id = 'paste-apply'; outBody.append(b); }
      if (note) outBody.append(el('p', '', note));
    };
    draw();
  };

  // 옛 견적 주소가 들고 오는 값
  const u = new URLSearchParams(location.search), first = {};
  if (C.P[u.get('to')]) first.to = u.get('to'); if (C.F[u.get('kind')]) first.kind = u.get('kind');
  if (u.get('say')) Object.assign(first, C.parse(u.get('say')).q);
  T.start = () => { if (Object.keys(first).length) T.change(first, '링크로 받은 일정', '주소'); else render(); };
})();
