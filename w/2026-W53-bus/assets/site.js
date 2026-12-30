// 사람정류장 — 모든 페이지의 동작. 값은 sessionStorage 에만 두고 어디로도 보내지 않는다.
(() => {
  'use strict';
  const D = window.SJ, C = window.SJC, { SITE, FLEET, FAQ, RULES } = D;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rel = document.body.dataset.rel || '', page = document.body.dataset.page;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k, d) { try { return JSON.parse(sessionStorage.getItem('sj-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { sessionStorage.setItem('sj-' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } } };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ── 견적 값(모든 페이지가 같이 쓴다)
  const Q = { ...C.defaults(), ...store.get('q', {}) };
  const subs = [];
  let seq = 0, fareKind = 'big';
  function set(patch, silent) { Object.assign(Q, patch); Q.n = Math.max(1, Math.min(180, Math.round(+Q.n) || 1)); store.set('q', Q); if (!silent) render(); }
  function swapBus(box, kind) {
    const put = () => { box.dataset.kind = kind; box.innerHTML = $(`template[data-bus="${kind}"]`).innerHTML.replaceAll('@@', 'n' + (seq += 1)); box.classList.remove('is-out'); };
    if (reduce || !box.dataset.kind) { put(); return; }
    // 앞 차가 나가고 새 차가 들어와 선다
    box.dataset.kind = kind; box.classList.remove('is-in'); box.classList.add('is-out');
    setTimeout(() => { put(); box.classList.add('is-in'); bind(box); }, 430);
  }
  function bind(root = document) {
    const e = C.est(Q), f = e.f;
    const V = { n: Q.n, kind: f.name, kindcount: `${f.name} ${e.count}대`, emptyText: e.empty ? `빈자리 ${e.empty}` : '빈자리 없음', len: f.len, layout: f.layout, trunk: f.trunk,
      arrive: e.arrive, arriveS: C.timeS(e.arrive), depart: Q.time, timeK: C.timeK(Q.time), date: C.dateText(Q.date), dateNum: C.dateNum(Q.date), dow: C.dowName(Q.date), early: SITE.early,
      to: e.place.name, total: C.won(e.total), fareKind: C.F[fareKind].name };
    for (const o of $$('[data-o]', root)) { const v = V[o.dataset.o]; if (v !== undefined && o.textContent !== String(v)) o.textContent = v; }
    for (const o of $$('[data-tl]', root)) o.textContent = C.shift(Q.time, +o.dataset.tl);
    for (const o of $$('[data-fare-of]', root)) o.textContent = C.from10k(fareKind, o.dataset.fareOf);
    return e;
  }
  function render() {
    const e = C.est(Q);
    for (const box of $$('[data-busview]')) if (!box.dataset.fixed && box.dataset.kind !== e.kind) swapBus(box, e.kind);
    bind();
    for (const box of $$('[data-plan]')) { if (box.dataset.fixed) continue; const key = `${e.kind}-${e.count}-${Q.n}`; if (box.dataset.key !== key) { box.dataset.key = key; box.dataset.count = e.count; box.innerHTML = C.plans(e.kind, e.count, Q.n); } }
    for (const b of $$('[data-chip]')) b.setAttribute('aria-pressed', String(+b.dataset.chip === Q.n));
    for (const b of $$('[data-fare]')) b.setAttribute('aria-pressed', String(b.dataset.fare === fareKind));
    for (const i of $$('[data-f]')) { const k = i.dataset.f; if (document.activeElement !== i && String(i.value) !== String(Q[k])) i.value = Q[k]; if (k === 'n') i.style.width = `calc(${String(i.value).length || 1}ch + 3px)`; }
    for (const fn of subs) fn(e);
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-step],[data-chip],[data-fare]');
    if (!b) return;
    if (b.dataset.fare) { fareKind = b.dataset.fare; render(); return; }
    api.change({ n: b.dataset.step ? Q.n + +b.dataset.step : +b.dataset.chip, ok: false }, '인원');
  });
  document.addEventListener('input', (ev) => { const k = ev.target.dataset.f; if (!k || ev.target.value === '') return; api.change({ [k]: k === 'n' || k === 'nights' ? +ev.target.value : ev.target.value, ok: false }, ev.target.getAttribute('aria-label') || k); });
  document.addEventListener('change', (ev) => { if (ev.target.dataset.f === 'n') { set({}); } });
  // 날 · 시각 칸은 눌렀을 때 고르는 창을 바로 연다
  for (const c of $$('.pick')) c.addEventListener('click', () => { const i = $('input', c); try { i.showPicker(); } catch { i.focus(); } });
  for (const f of $$('form[data-quick]')) f.addEventListener('submit', () => store.set('q', Q));
  // 문장 칸은 Enter 로 보낸다(Shift+Enter 는 줄 바꿈, 한글을 조합하는 중에는 보내지 않는다)
  for (const t of $$('.say-form textarea')) t.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); t.form.requestSubmit(); } });

  // ── 메뉴
  const burger = $('.burger');
  if (burger) {
    const nav = (open) => { document.body.classList.toggle('is-nav', open); burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); };
    burger.addEventListener('click', () => nav(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && document.body.classList.contains('is-nav')) { nav(false); burger.focus(); } });
    addEventListener('resize', () => { if (innerWidth >= 1200) nav(false); });
  }

  // ── 자주 묻는 질문
  for (const b of $$('.faq button')) b.addEventListener('click', () => { const open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); $('#' + b.getAttribute('aria-controls')).hidden = !open; });
  const openHash = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); if (!t) return; const b = $('.faq-q', t); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); for (const x of $$('.is-hit')) x.classList.remove('is-hit'); t.classList.add('is-hit'); };
  addEventListener('hashchange', openHash); openHash();

  // ── 물어보기: 사이트 안의 표와 규칙으로만 답한다
  const dock = $('#dock'), log = $('#dock-log'), dq = $('#dock-q');
  let chat = store.get('chat', []), opener = null;
  const QUICK = ['40명 대전 얼마입니까', '정말 20분 전에 옵니까', '통행료는 들어 있습니까', '취소하면 얼마를 냅니까', '여러 곳에서 타도 됩니까', '상담 요청'];
  const ruleRef = (id) => ['price', 'rule-' + id, RULES.find((r) => r.id === id).name];
  function answer(text) {
    const t = text.trim();
    if (/상담|전화\s*(주|해|부탁|연결)|직원|담당자\s*(와|랑|연결)|사람(과|이랑|한테|에게)/.test(t)) return { text: '상담 요청서에 지금 견적 값과 이 대화를 옮겨 적겠습니다. 전송은 하지 않습니다.', acts: [['handoff', '상담 요청서 쓰기']], refs: [['guide', 'step-1', '예약 순서']] };
    const r = C.parse(t), has = (k) => k in r.q, asksPrice = /얼마|요금|가격|견적|비용|금액/.test(t);
    const best = FAQ.map((f) => [f.keys.filter((k) => t.replace(/\s/g, '').includes(k.replace(/\s/g, ''))).length, f]).sort((a, b) => b[0] - a[0])[0];
    if ((has('n') || has('to') || has('kind')) && (asksPrice || has('to') || best[0] === 0)) {
      const q = { ...Q, ...r.q }; if (!has('kind')) q.kind = 'auto'; if (!has('nights') && has('trip')) q.nights = 0;
      const e = C.est(q), trip = q.trip === 'one' ? '편도' : q.nights ? `${q.nights}박 ${q.nights + 1}일` : '당일 왕복';
      const used = [!has('n') && `인원 ${q.n}명`, !has('to') && `가는 곳 ${e.place.name}`, !has('date') && C.dateText(q.date), !has('time') && `출발 ${C.timeS(q.time)}`].filter(Boolean);
      let s = `<b>${e.f.name} ${e.count}대</b>입니다. ${e.place.name} ${trip}은 <b>${C.won(e.total)}</b>이고, 버스는 ${C.dateText(q.date)} <b>${e.arrive}</b>에 타는 곳에 도착합니다.`;
      if (used.length) s += ` 문장에 없는 값은 지금 견적 값으로 셌습니다(${used.join(', ')}).`;
      const miss = r.miss.filter((w) => !/얼마|요금|가격|견적|비용|금액|인가요|입니까|될까요|되나요|주세요|주십시오|알려|궁금/.test(w));
      if (miss.length) s += ` 「${miss.join(', ')}」은 읽지 못했습니다.`;
      return { text: s, html: true, acts: [['apply', '이 조건을 견적에 넣기', r.q]], refs: e.lines.slice(0, 4).map((l) => ruleRef(l.rule)) };
    }
    if (best[0] > 0) return { text: best[1].a, refs: [best[1].ref] };
    if (/차량|차종|버스 종류|몇 인승/.test(t)) return { text: '25인승 미니, 28인승 우등, 45인승 대형 세 가지입니다. 46명부터는 45인승 여러 대로 나눕니다.', refs: [['fleet', 'compare', '차량 비교 표']] };
    return { text: '표에서 찾지 못했습니다. 짐작해서 답하지 않습니다. 아래에서 고르시거나, 인원과 가는 곳을 넣어 다시 적어 주십시오.', chips: QUICK.slice(0, 4) };
  }
  const href = ([p, id]) => `${rel}${p}/#${id}`;
  function draw(m) {
    const b = el('div', 'msg msg-' + m.who);
    if (m.html) b.innerHTML = m.text; else b.textContent = m.text;
    if (m.refs && m.refs.length) { const w = el('p', 'msg-refs'); for (const r of m.refs) { const a = el('a', '', r[2]); a.href = href(r); w.append(a); } b.append(w); }
    const acts = [...(m.acts || []).map((a) => ({ act: a[0], label: a[1], data: a[2] })), ...(m.chips || []).map((c) => ({ act: 'ask', label: c, data: c }))];
    if (acts.length) { const w = el('p', 'msg-acts'); for (const a of acts) { const btn = el('button', '', a.label); btn.type = 'button'; btn.dataset.act = a.act; btn.addEventListener('click', () => act(a)); w.append(btn); } b.append(w); }
    log.append(b); log.scrollTop = log.scrollHeight; return b;
  }
  function act(a) {
    if (a.act === 'ask') return ask(a.data);
    if (a.act === 'apply') { api.change({ ...a.data, ok: false }, '도우미가 넣은 조건', '도우미'); store.set('say', null); if (page !== 'quote') location.href = `${rel}quote/`; else { closeDock(); $('#q-sheet')?.scrollIntoView({ block: 'start' }); } return; }
    if (a.act === 'handoff') { store.set('handoff', { chat: chat.filter((m) => m.who === 'q').map((m) => m.text).slice(-6) }); if (page !== 'quote') location.href = `${rel}quote/#handoff`; else { closeDock(); api.handoff && api.handoff(); } }
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  async function ask(text) {
    if (!text.trim()) return;
    chat.push({ who: 'q', text }); draw({ who: 'q', text }); dq.value = '';
    // 하는 일을 차례로 보인다
    const st = el('ol', 'steps'); st.setAttribute('aria-label', '답을 만드는 단계');
    const names = ['질문 읽기', '표에서 찾기', '답 적기'].map((n) => { const li = el('li', '', n); st.append(li); return li; });
    log.append(st); log.scrollTop = log.scrollHeight;
    for (const li of names) { li.className = 'is-now'; await wait(260); li.className = 'is-done'; }
    const a = { who: 'a', ...answer(text) };
    chat.push(a); store.set('chat', chat.slice(-30)); draw(a);
  }
  function openDock(from) {
    opener = from || document.activeElement; dock.hidden = false; requestAnimationFrame(() => dock.classList.add('is-open'));
    store.set('dock', true); document.body.classList.add('is-dock'); setTimeout(() => dq.focus(), reduce ? 0 : 60);
  }
  function closeDock() {
    dock.classList.remove('is-open'); document.body.classList.remove('is-dock'); store.set('dock', false);
    setTimeout(() => { dock.hidden = true; }, reduce ? 0 : 400);
    if (opener && document.contains(opener) && opener.offsetParent !== null) opener.focus(); else $('.dock-btn').focus();
  }
  if (dock) {
    for (const m of chat) draw(m);
    if (!chat.length) draw({ who: 'a', text: '인원과 가는 곳을 적으면 차종과 금액을 바로 셉니다. 요금 기준, 취소, 타는 곳도 물어보실 수 있습니다.' });
    for (const qn of QUICK) { const b = el('button', '', qn); b.type = 'button'; b.addEventListener('click', () => ask(qn)); $('#dock-quick').append(b); }
    for (const b of $$('[data-dock]')) b.addEventListener('click', () => (dock.classList.contains('is-open') ? closeDock() : openDock(b)));
    $('#dock-x').addEventListener('click', closeDock);
    $('#dock-form').addEventListener('submit', (ev) => { ev.preventDefault(); ask(dq.value); });
    dock.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); closeDock(); } });
    // 뜬 단추는 첫 화면을 지난 뒤에만 보인다(첫 화면의 버스와 단추를 가리지 않게)
    // 아래로 읽어 내려가는 동안에는 단추가 표의 숫자를 가리지 않게 내려 둔다. 위로 올리거나 맨 끝에 닿으면 다시 올라온다
    const fb = $('.dock-btn'); let lastY = scrollY;
    const onScroll = () => { const y = scrollY, end = document.documentElement.scrollHeight - innerHeight; fb.hidden = y < 500; if (y > lastY + 4 && y < end - 8) fb.classList.add('is-low'); else if (y < lastY - 4 || y >= end - 8) fb.classList.remove('is-low'); lastY = y; };
    fb.addEventListener('focus', () => fb.classList.remove('is-low'));
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
    if (store.get('dock', false) && innerWidth >= 700) { dock.hidden = false; dock.classList.add('is-open'); }
  }

  // ── 등장: 한 가지 움직임만 쓴다
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
    for (const s of $$('main > .sec > .in > *, main > .sec-sub > .in > *')) { if (s.getBoundingClientRect().top > innerHeight) { s.classList.add('rv'); io.observe(s); } }
  }

  // 다른 스크립트(견적 화면 · 시연)가 쓰는 창구. change 는 견적 화면이 기록을 남기려고 덮어쓴다
  const api = window.SJS = { Q, set, render, bind, subs, store, ask, openDock, closeDock, el, $, $$, rel, reduce, change: (patch) => set(patch), handoff: null };
  const u = new URLSearchParams(location.search);
  if (page === 'quote' && u.get('to') && C.P[u.get('to')]) set({ to: u.get('to'), ok: false }, true);
  if (page === 'quote' && u.get('kind') && C.F[u.get('kind')]) set({ kind: u.get('kind'), ok: false }, true);
  render();
  document.documentElement.classList.add('is-ready');
})();
