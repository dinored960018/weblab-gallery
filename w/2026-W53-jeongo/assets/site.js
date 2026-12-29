// 정오도시락 — 화면 동작
(function () {
  'use strict';
  const D = window.JO, C = window.JOC, A = window.JOA;
  const { esc, won, num, md, hm, M } = C;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rel = document.body.dataset.rel, page = document.body.dataset.page;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mem = {};
  const store = {
    get(k, d) { try { const v = sessionStorage.getItem('jo-' + k); return v ? JSON.parse(v) : d; } catch { return mem[k] ?? d; } },
    set(k, v) { mem[k] = v; try { sessionStorage.setItem('jo-' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저에서는 이 화면에서만 유지 */ } },
  };
  const go = (p, h) => A.link(rel, p, h);

  /* ── 주문서 초안 + 작업 기록 ── */
  let order = { ...C.blank(), ...store.get('order', {}) };
  let log = store.get('log', []);
  let hidden = store.get('hidden', []);
  const read = (o, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
  function write(o, path, v) { const ks = path.split('.'), last = ks.pop(); const t = ks.reduce((x, k) => x[k], o); if (v === undefined) delete t[last]; else t[last] = v; }
  const label = (path, v) => {
    if (path.startsWith('items.')) return `${M[path.slice(6)].name} ${v ? num(v) + '개' : '빼기'}`;
    return { date: () => `배달일 ${v ? md(v) : '비움'}`, time: () => `도착 시각 ${v ? hm(v) : '비움'}`, gu: () => `배달지 ${v || '비움'}`, avoid: () => `뺄 재료 ${v.length ? v.join(' · ') : '없음'}`, budget: () => `1인 예산 ${v ? won(v) : '없음'}`, stairs: () => `계단 운반 ${v ? '넣기' : '빼기'}`, reuse: () => `다회용기 ${v ? '넣기' : '빼기'}`, label: () => `이름 스티커 ${v ? '넣기' : '빼기'}`, regular: () => `정기 납품 ${v ? '넣기' : '빼기'}`, swaps: () => (v.length ? `재료 빼기 요청 ${v.map((x) => `${x.avoid.join(' · ')} ${x.qty}개`).join(', ')}` : '재료 빼기 요청 없음') }[path]();
  };
  // patch 를 항목별로 나눠 적용한다. 바뀐 항목마다 되돌리기가 하나씩 생긴다
  function change(patch, from) {
    const flat = {};
    for (const [k, v] of Object.entries(patch)) {
      if (k === 'items') { for (const id of new Set([...Object.keys(order.items), ...Object.keys(v)])) flat['items.' + id] = v[id] || undefined; } else flat[k] = v;
    }
    let n = 0;
    for (const [p, v] of Object.entries(flat)) {
      const prev = read(order, p);
      if (JSON.stringify(prev) === JSON.stringify(v)) continue;
      write(order, p, v);
      const top = log[log.length - 1];
      if (top && top.p === p && !top.undone && from === '직접' && top.from === '직접') { top.v = v; top.t = label(p, v); } else log.push({ id: (log.at(-1)?.id || 0) + 1, p, prev, v, t: label(p, v), from });
      n++;
    }
    if (n) { order.confirmed = false; hidden = []; log = log.slice(-30); save(); }
    return n;
  }
  function undo(id) { const e = log.find((x) => x.id === id); if (!e || e.undone) return; write(order, e.p, e.prev === null ? undefined : e.prev); e.undone = true; order.confirmed = false; hidden = []; save(); say(`되돌렸습니다: ${e.t}`); }
  function save() { store.set('order', order); store.set('log', log); store.set('hidden', hidden); paint(); }
  const say = (t) => { const l = $('#live'); l.textContent = ''; requestAnimationFrame(() => { l.textContent = t; }); };
  let toastT;
  function toast(t, href) { const b = $('#toast'); b.innerHTML = `<span>${esc(t)}</span>${href ? `<a href="${href}">초안 보기</a>` : ''}`; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { b.hidden = true; }, 4500); say(t); }

  function paint() {
    const q = C.quote(order);
    $$('[data-count]').forEach((e) => { e.textContent = q.qty ? `${num(q.qty)}개` : ''; e.hidden = !q.qty; });
    if (page === 'order') paintOrder(q);
  }

  /* ── 머리: 아래로 내리면 숨김, 모바일 메뉴 ── */
  const hdr = $('.hdr-wrap');
  let y0 = scrollY;
  if (page === 'home') { const f = () => document.body.classList.toggle('at-top', scrollY < 220); addEventListener('scroll', f, { passive: true }); f(); }
  addEventListener('scroll', () => { const y = scrollY; if (!document.body.classList.contains('nav-open')) hdr.classList.toggle('is-hidden', y > 190 && y > y0 && !hdr.contains(document.activeElement)); if (Math.abs(y - y0) > 2) y0 = y; const bar = $('.buybar'); if (bar) { const on = $('.d-info').getBoundingClientRect().bottom < 80; bar.classList.toggle('is-on', on); bar.inert = !on; document.body.classList.toggle('has-bar', on); } }, { passive: true });
  const burger = $('.burger'), nav = $('#nav');
  const setNav = (on, focus) => { document.body.classList.toggle('nav-open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? '메뉴 닫기' : '메뉴 열기'); if (on) $('a', nav).focus(); else if (focus) burger.focus(); };
  burger.addEventListener('click', () => setNav(burger.getAttribute('aria-expanded') !== 'true', true));
  addEventListener('resize', () => { if (innerWidth > 1099 && document.body.classList.contains('nav-open')) setNav(false); });
  nav.addEventListener('keydown', (e) => { if (e.key === 'Tab' && document.body.classList.contains('nav-open')) { const f = $$('a', nav); if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); burger.focus(); } } });
  document.addEventListener('click', (e) => { if (document.body.classList.contains('nav-open') && !nav.contains(e.target) && !burger.contains(e.target)) setNav(false); });

  /* ── 근거 줄로 이동 ── */
  function cite() { const id = decodeURIComponent(location.hash.slice(1)); if (!id) return; const t = document.getElementById(id); if (!t) return; if (!t.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) t.tabIndex = -1; t.focus({ preventScroll: true }); t.scrollIntoView({ block: t.tagName === 'SECTION' ? 'start' : 'center', behavior: still.matches ? 'auto' : 'smooth' }); }
  addEventListener('hashchange', cite);
  if (location.hash && !['#main', '#handoff'].includes(location.hash)) setTimeout(cite, 80);

  /* ── 도우미 [조각: twks 오른쪽 연락 패널] ── */
  const dock = $('#dock'), openers = $$('[data-dock]'), body = $('#dock-log'), form = $('#dock-form'), inp = $('#dock-q');
  let chat = store.get('chat', []), lastOpener = null, busy = false;
  const QUICK = { home: ['내일 배달 마감', '목요일 12시 강남 40명', '배달비', '새우 없는 메뉴'], order: ['추가 요금', '취소하면 환불', '1월 2일 배달 마감', '상담 요청'], delivery: ['마포 배달비', '성남 배달비', '이른 배달 추가 요금'], allergy: ['돼지고기 없는 메뉴', '비빔밥에 새우 있나요', '우유 없는 메뉴'], event: ['뷔페 60명 얼마', '뷔페 마감', '뷔페 취소하면 환불'], site: ['정기 납품 할인', '닭다리 도시락 60개', '다회용기'] };
  const quick = QUICK[page] || QUICK.home;
  $('#dock-quick').innerHTML = quick.map((t) => `<button type="button" class="chip-btn">${esc(t)}</button>`).join('');
  const msg = (m) => m.q ? `<div class="msg msg-q"><p>${esc(m.q)}</p></div>` : `<div class="msg msg-a">${m.steps && m.steps.length ? `<p class="a-done">확인: ${m.steps.map(esc).join(' → ')}</p>` : ''}${m.html}${m.refs.length ? `<p class="a-refs"><span>근거</span>${m.refs.map((r) => `<a href="${esc(rebase(r.href))}">${esc(r.t)}</a>`).join('')}</p>` : ''}${m.acts.length ? `<div class="a-acts">${m.acts.map(([k, t, v]) => `<button type="button" class="btn btn-s" data-act="${k}"${v ? ` data-v="${esc(v)}"` : ''}>${esc(t)}</button>`).join('')}</div>` : ''}</div>`;
  const rebase = (h) => rel + h.replace(/^(\.\.\/)+/, '');
  function paintChat() { body.innerHTML = chat.map(msg).join(''); body.hidden = !chat.length; body.scrollTop = body.scrollHeight; }
  function setDock(on, focusBack = true) {
    dock.classList.toggle('is-open', on); dock.inert = !on; openers.forEach((b) => b.setAttribute('aria-expanded', on)); store.set('dock', on);
    document.body.classList.toggle('dock-open', on);
    if (on) { paintChat(); setTimeout(() => inp.focus({ preventScroll: true }), still.matches ? 0 : 60); } else if (focusBack && lastOpener) lastOpener.focus();
  }
  openers.forEach((b) => b.addEventListener('click', () => { lastOpener = b; setDock(!dock.classList.contains('is-open')); }));
  $('#dock-close').addEventListener('click', () => { lastOpener = lastOpener || $('.dock-open-btn'); setDock(false); });
  $('#dock-clear').addEventListener('click', () => { chat = []; store.set('chat', chat); paintChat(); say('대화를 지웠습니다'); inp.focus(); });
  $('#dock-scrim').addEventListener('click', () => setDock(false));
  async function runSteps(box, steps) { box.hidden = false; for (let i = 0; i < steps.length; i++) { box.innerHTML = steps.map((s, k) => `<li class="${k < i ? 'is-done' : k === i ? 'is-now' : ''}">${esc(s)}</li>`).join(''); await new Promise((r) => setTimeout(r, still.matches ? 20 : 260)); } box.innerHTML = steps.map((s) => `<li class="is-done">${esc(s)}</li>`).join(''); }
  async function ask(t) {
    if (!t.trim() || busy) return;
    const a = A.answer(t, { rel: '' });
    busy = true; chat.push({ q: t.trim() }); paintChat(); inp.value = '';
    if (a.steps.length) { const ol = document.createElement('ol'); ol.className = 'steps'; body.append(ol); body.scrollTop = body.scrollHeight; await runSteps(ol, a.steps); }
    chat.push(a); chat = chat.slice(-24); store.set('chat', chat); busy = false; paintChat();
    const last = body.lastElementChild; body.scrollTop = Math.max(0, last.offsetTop - 90);
    say(last.textContent.slice(0, 220));
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(inp.value); });
  $('#dock-quick').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'ask') { ask(b.dataset.v); return; }
    if (b.dataset.act === 'handoff') { store.set('handoff', 1); if (page === 'order') { setDock(false, false); openHandoff(); } else location.href = go('order', 'handoff'); return; }
    const n = change(JSON.parse(b.dataset.v), '도우미');
    toast(n ? `주문서 초안: ${n}개 항목 변경` : '이미 같은 내용입니다', page === 'order' ? '' : go('order'));
  });
  body.addEventListener('click', (e) => { if (e.target.closest('a') && innerWidth < 768) setDock(false, false); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (document.body.classList.contains('nav-open')) setNav(false, true); else if (dock.classList.contains('is-open')) setDock(false); });
  if (store.get('dock', false) && innerWidth >= 1280) { dock.style.transition = 'none'; setDock(true); setTimeout(() => { dock.style.transition = ''; }, 100); if (document.activeElement === inp) inp.blur(); } else dock.inert = true;

  /* ── 말로 조건 넣기 → 칩 → 세 가지 안 ── */
  $$('.say').forEach((box) => {
    const f = $('form', box), ta = $('input[type=text]', box), chips = $('.say-chips', box), steps = $('.steps', box), out = $('.say-out', box);
    let n = null;
    const chipHtml = () => n.chips.map(([k, v]) => `<span class="chip">${k === 'qty' ? `<label>인원 <input type="number" min="1" max="999" value="${n.qty}" data-edit="qty"></label>` : k === 'date' ? `<label>배달일 <input type="date" min="${C.add(C.today, 1)}" max="${C.LAST}" value="${n.date}" data-edit="date"></label>` : esc(v)}<button type="button" data-del="${k}" aria-label="${esc(v)} 지우기">×</button></span>`).join('') + n.miss.map((w) => `<span class="chip chip-miss">못 읽음: ${esc(w)}</span>`).join('');
    async function run(quiet) {
      n.chips = C.chipsOf(n);
      chips.innerHTML = chipHtml(); chips.hidden = false;
      out.innerHTML = '';
      if (!quiet) await runSteps(steps, ['조건 읽기', '메뉴 대조', '배달 구역 확인', '금액 계산']);
      const back = C.askBack(n);
      if (back) { out.innerHTML = `<p class="warn-line">${esc(back.t)}</p><p>${esc(back.why)}</p>${back.k === 'unk' ? `<div class="chips ask-al">${back.avoid.map((a) => `<button type="button" class="chip-btn" data-avoid="${a}">${a}</button>`).join('')}<button type="button" class="chip-btn" data-avoid="">뺄 재료 없음</button></div>` : `<div class="row-btns"><a class="btn btn-s" href="${go('delivery', 'zones')}">배달 구역 보기</a></div>`}`; say(back.t); return; }
      const opts = C.options(n);
      if (!opts.length) { const rx = C.relax(n); out.innerHTML = `<p class="warn-line">조건에 맞는 메뉴가 없습니다.</p><div class="row-btns">${rx.map((r) => `<button type="button" class="btn btn-s" data-relax="${r.k}">${r.name} 조건 빼기 (${r.n}가지)</button>`).join('')}</div>`; say('조건에 맞는 메뉴가 없습니다'); return; }
      const mv = opts.moved ? `<p class="warn-line">${md(opts.moved.from)}: ${esc(opts.moved.why)}. ${md(opts.moved.to)} 기준으로 찾았습니다.</p>` : '';
      out.innerHTML = `${mv}${n.veg ? `<p class="veg-line">${esc(C.vegNote(n))}</p>` : ''}<ul class="opts">${opts.map((o, i) => `<li><img src="${rel}assets/img/${M[o.id].cut ? `cut-${o.id}.webp` : `${o.id}.jpg`}"${M[o.id].cut ? ' class="is-cut"' : ''} alt="" width="240" height="240"><div><span class="o-lab">${esc(o.label)}</span><h3>${esc(M[o.id].name)}</h3><p>${esc(o.why)}</p><dl><div><dt>합계</dt><dd>${won(o.total)}${o.order.gu ? '' : ' (배달비 별도)'}</dd></div><div><dt>배달</dt><dd>${md(o.order.date)} ${hm(o.order.time)} ${o.order.gu}</dd></div><div><dt>마감</dt><dd>${md(o.deadline)} 15:00</dd></div></dl><button type="button" class="btn" data-opt="${i}">초안에 넣기</button></div></li>`).join('')}</ul>`;
      box._opts = opts; say(`${opts.length}가지 안을 찾았습니다`);
    }
    f.addEventListener('submit', (e) => { e.preventDefault(); const t = ta.value.trim(); if (!t) { ta.focus(); say('조건을 적어 주세요'); $('.say-err', box).hidden = false; return; } $('.say-err', box).hidden = true; n = C.parse(t); if (!n.chips.length && !C.askBack(n)) { chips.hidden = true; steps.hidden = true; out.innerHTML = '<p class="warn-line">읽은 조건이 없습니다. 날짜 · 인원 · 배달지 · 뺄 재료를 적어 주세요.</p>'; return; } run(); });
    box._run = (x) => { n = x; ta.value = ''; run(); };
    $$('[data-say]', box).forEach((b) => b.addEventListener('click', () => { ta.value = b.dataset.say; f.requestSubmit(); }));
    chips.addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (!b) return; const k = b.dataset.del; if (k === 'avoid') n.avoid = []; else delete n[k]; run(true); ta.focus(); });
    chips.addEventListener('change', (e) => { const k = e.target.dataset.edit; if (!k || !e.target.value) return; n[k] = k === 'qty' ? Math.max(1, +e.target.value) : e.target.value; run(true); });
    out.addEventListener('click', (e) => {
      const av = e.target.closest('[data-avoid]'); if (av) { n.unk = []; if (av.dataset.avoid) n.avoid = [...new Set([...n.avoid, av.dataset.avoid])]; run(true); return; }
      const r = e.target.closest('[data-relax]'); if (r) { if (r.dataset.relax === 'avoid') n.avoid = []; else delete n[r.dataset.relax]; run(true); return; }
      const b = e.target.closest('[data-opt]'); if (!b) return;
      const o = box._opts[+b.dataset.opt].order;
      change({ items: o.items, date: o.date, time: o.time, ...(o.gu ? { gu: o.gu } : {}), avoid: o.avoid, budget: o.budget }, '세 가지 안');
      toast('주문서 초안에 넣었습니다', page === 'order' ? '' : go('order'));
      if (page === 'order') $('#items').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
    });
  });

  /* ── 빠른 견적: 네 칸 → 세 가지 안 ── */
  const qk = $('#quick');
  if (qk) qk.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = Math.min(999, Math.max(10, Math.round(+$('#k-qty').value) || 10)); $('#k-qty').value = q;
    const n = { chips: [], miss: [], avoid: [], unk: [], date: $('#k-date').value || C.firstDay(1), time: +$('#k-time').value, qty: q };
    if ($('#k-gu').value) n.gu = $('#k-gu').value;
    $('#find').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); $('#find .say')._run(n);
  });

  /* ── 상황별 추천 탭 ── */
  const tl = $$('.scenes [role=tab]');
  const pickTab = (i, focus) => { tl.forEach((b, k) => { const on = k === i; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = !on; }); if (focus) tl[i].focus(); };
  tl.forEach((b, i) => { b.addEventListener('click', () => pickTab(i)); b.addEventListener('keydown', (e) => { const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tl.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); pickTab((k + tl.length) % tl.length, true); }); });

  /* ── 메뉴 고르기 ── */
  const list = $('#menu-list');
  if (list) {
    const tabs = $$('[data-group]'), uses = $$('[data-use]'), als = $$('[data-al]');
    let group = new URLSearchParams(location.search).get('group') || 'all', use = new URLSearchParams(location.search).get('use') || '', out = new Set(order.avoid);
    const draw = () => {
      let n = 0;
      $$('.card', list).forEach((c) => { const m = M[c.dataset.id]; const ok = (group === 'all' || m.group === group) && (!use || m.use.includes(use)) && ![...out].some((a) => C.has(m, a)); c.hidden = !ok; n += ok; });
      tabs.forEach((b) => { const on = b.dataset.group === group; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
      uses.forEach((b) => b.setAttribute('aria-pressed', b.dataset.use === use));
      als.forEach((b) => b.setAttribute('aria-pressed', out.has(b.dataset.al)));
      $('#menu-count').textContent = `${n}가지${out.size ? ` · ${[...out].join(' · ')} 제외` : ''}`;
      $('#menu-empty').hidden = n > 0; $('#menu-reset').hidden = group === 'all' && !use && !out.size;
    };
    tabs.forEach((b, i) => { b.addEventListener('click', () => { group = b.dataset.group; draw(); }); b.addEventListener('keydown', (e) => { const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); const t = tabs[(k + tabs.length) % tabs.length]; group = t.dataset.group; draw(); t.focus(); }); });
    uses.forEach((b) => b.addEventListener('click', () => { use = use === b.dataset.use ? '' : b.dataset.use; draw(); }));
    als.forEach((b) => b.addEventListener('click', () => { const a = b.dataset.al; out.has(a) ? out.delete(a) : out.add(a); draw(); }));
    $$('.menu-reset').forEach((b) => b.addEventListener('click', () => { group = 'all'; use = ''; out = new Set(); draw(); tabs[0].focus(); }));
    draw();
  }

  /* ── 수량 칸 ── */
  document.addEventListener('click', (e) => { const b = e.target.closest('.qty button'); if (!b) return; const i = $('input', b.parentElement); const min = +i.min || 0, st = +i.step || 1; const from = +i.value || 0; let v = from + (+b.dataset.d) * st; if (page === 'order' && +b.dataset.d > 0 && from === 0) v = +i.dataset.first; if (page === 'order' && +b.dataset.d < 0 && from <= +i.dataset.first) v = 0; i.value = Math.min(999, Math.max(min, v)); i.dispatchEvent(new Event('change', { bubbles: true })); });

  /* ── 메뉴 상세 ── */
  const det = $('.d-info');
  if (det) {
    const m = M[det.dataset.id], qs = $$('.d-qty input');
    const sync = (v) => { v = Math.min(999, Math.max(m.min, Math.round(+v) || m.min)); qs.forEach((i) => { i.value = v; }); const q = C.quote({ ...C.blank(), items: { [m.id]: v } }); $$('.d-total').forEach((e) => { e.textContent = won(q.total); }); $('.d-off').textContent = q.off ? `100개 이상 5% 할인 적용 (-${won(q.off)})` : `${won(m.price)} × ${num(v)}개`; const L = C.lead(m, v); $('.d-dl').textContent = `가장 빠른 배달 ${md(C.firstDay(L))} · 마감 ${md(C.deadline(C.firstDay(L), L))} 15:00`; return v; };
    qs.forEach((i) => i.addEventListener('change', () => sync(i.value)));
    sync(order.items[m.id] || m.min);
    $$('.d-add').forEach((b) => b.addEventListener('click', () => { const v = sync(qs[0].value); change({ ['items.' + m.id]: v }, '메뉴 상세'); toast(`주문서 초안: ${m.name} ${num(v)}개`, go('order')); }));
    const links = $$('.d-tabs a'), secs = links.map((a) => $(a.getAttribute('href')));
    const cur = () => { let k = 0; secs.forEach((x, i) => { if (x.getBoundingClientRect().top < 300) k = i; }); links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
    addEventListener('scroll', cur, { passive: true }); cur();
  }

  /* ── 자주 묻는 질문 [조각: Safeer] ── */
  $$('.faq button').forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); const p = document.getElementById(b.getAttribute('aria-controls')); p.classList.toggle('is-open', on); p.inert = !on; }));
  $$('.faq .faq-a').forEach((p) => { p.inert = !p.classList.contains('is-open'); });

  /* ── 배달비 계산 ── */
  const zf = $('#zone-form');
  if (zf) {
    const gu = $('#z-gu'), sum = $('#z-sum'), out = $('#z-out');
    if (order.gu) gu.value = order.gu;
    const f = () => { const z = C.zoneOf(gu.value); $$('[id^=zone-][data-z]').forEach((r) => r.classList.toggle('is-on', !!z && r.dataset.z === z.id)); if (!z) { out.innerHTML = '<p>구나 시를 고르면 배달비와 시각이 나옵니다.</p>'; return; } const v = +sum.value * 10000, free = z.free && v >= z.free; out.innerHTML = `<dl class="kv"><div><dt>배달비</dt><dd class="big">${free ? '0원' : won(z.fee)}</dd></div><div><dt>무료 배달까지</dt><dd>${!z.free ? '무료 배달 없음' : free ? '채움' : won(z.free - v) + ' 남음'}</dd></div><div><dt>배달 시각</dt><dd>${hm(z.from)}~${hm(z.to)}</dd></div></dl><button type="button" class="btn" id="z-add">${esc(gu.value)} 초안에 넣기</button>`; $('#z-add').onclick = () => { change({ gu: gu.value }, '배달 구역'); toast(`주문서 초안: 배달지 ${gu.value}`, go('order')); }; };
    gu.addEventListener('change', f); sum.addEventListener('input', () => { $('#z-sum-v').textContent = `${num(+sum.value)}만 원`; f(); }); f();
  }

  /* ── 알레르기 표 ── */
  const at = $('#al-pick');
  if (at) {
    const sel = new Set(order.avoid);
    const f = () => { let n = 0; $$('#table tbody tr').forEach((r) => { const hit = [...sel].some((a) => C.has(M[r.dataset.id], a)); r.classList.toggle('is-out', hit); $('.al-state', r).textContent = sel.size ? (hit ? '포함' : '없음') : ''; n += !hit; }); $$('#table [data-col]').forEach((c) => c.classList.toggle('is-col', sel.has(c.dataset.col))); $$('button', at).forEach((b) => b.setAttribute('aria-pressed', sel.has(b.textContent))); $('#al-out').textContent = sel.size ? `${[...sel].join(' · ')} 없는 메뉴 ${n}가지` : '항목을 누르면 해당 메뉴를 표시합니다.'; $('#al-add').hidden = !sel.size; };
    at.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.textContent; sel.has(a) ? sel.delete(a) : sel.add(a); f(); });
    $('#al-add').addEventListener('click', () => { change({ avoid: [...sel] }, '알레르기 표'); toast(`주문서 초안: ${[...sel].join(' · ')} 제외`, go('order')); });
    f();
  }

  /* ── 주문 견적 ── */
  let calM = null;
  function paintOrder(q) {
    $$('#items .qty input').forEach((i) => { if (document.activeElement !== i) i.value = order.items[i.dataset.id] || 0; i.closest('li').classList.toggle('is-on', !!order.items[i.dataset.id]); });
    $('#o-time').value = order.time || ''; $('#o-gu').value = order.gu || '';
    $$('#o-avoid button').forEach((b) => b.setAttribute('aria-pressed', order.avoid.includes(b.textContent)));
    ['stairs', 'reuse', 'label', 'regular'].forEach((k) => { $('#o-' + k).checked = !!order[k]; });
    paintCal(q);
    const al = C.alerts(order).filter((a) => !hidden.includes(a.id)), all = C.alerts(order);
    const st = $('#sum-state'); st.textContent = order.confirmed ? '확인함' : '초안'; st.classList.toggle('is-ok', !!order.confirmed);
    $('#sum-when').innerHTML = `<div><dt>배달</dt><dd>${order.date ? md(order.date) : '날짜 선택'} ${order.time ? hm(order.time) : ''}</dd></div><div><dt>배달지</dt><dd>${order.gu || '구 선택'}</dd></div><div><dt>주문 마감</dt><dd>${q.deadline && !C.closed(order.date) ? `<a href="${go('guide', 'dl-' + q.lead)}">${md(q.deadline)} 15:00</a>` : '-'}</dd></div>`;
    $('#sum-rows').innerHTML = q.rows.length ? q.rows.map((r) => `<div><dt><a href="${go(...r.ref)}">${esc(r.t)}</a></dt><dd>${r.v < 0 ? '-' + won(-r.v) : won(r.v)}</dd></div>`).join('') : '<p class="muted">메뉴를 고르면 금액이 나옵니다.</p>';
    $('#sum-total').textContent = won(q.total); $('#sum-per').textContent = q.qty ? `1개당 ${won(q.total / q.qty)} · 부가세 포함` : '부가세 포함';
    $('#alerts').innerHTML = al.map((a, i) => `<li><b>${esc(a.t)}</b><span>${esc(a.why)}${a.ref ? ` · <a href="${go(...a.ref)}">근거</a>` : ''}</span><div><button type="button" class="btn btn-s" data-fix="${i}">${esc(a.fix[0])}</button><button type="button" class="link-btn" data-hide="${a.id}">닫기</button></div></li>`).join('');
    $('#alerts')._l = al; $('#alert-n').textContent = all.length ? `확인할 것 ${all.length}개` : ''; $('#alert-n').hidden = !all.length;
    $('#log').innerHTML = log.length ? [...log].reverse().map((e) => `<li class="${e.undone ? 'is-undone' : ''}"><span>${esc(e.t)}<small>${esc(e.from)}</small></span>${e.undone ? '<em>되돌림</em>' : `<button type="button" class="link-btn" data-undo="${e.id}" aria-label="${esc(e.t)} 되돌리기">되돌리기</button>`}</li>`).join('') : '<li class="muted">아직 바꾼 항목이 없습니다.</li>';
    $('#log-n').textContent = log.length; if (!order.confirmed) $('#ok-out').hidden = true;
    $('#m-total').textContent = won(q.total); $('#m-state').textContent = all.length ? `확인할 것 ${all.length}개` : order.confirmed ? '확인함' : '초안';
  }
  function paintCal(q) {
    if (!calM) calM = (order.date || C.today).slice(0, 7);
    const cal = $('#cal'), had = document.activeElement && cal.contains(document.activeElement) ? document.activeElement.dataset.d : null;
    const months = [0, 1].map((k) => { let [y, m] = calM.split('-').map(Number); m += k; if (m > 12) { m -= 12; y++; } return `${y}-${C.pad(m)}`; });
    const pick = order.date || C.firstDay(q.lead);
    cal.innerHTML = months.map((ym) => { const [y, m] = ym.split('-').map(Number); const first = `${ym}-01`, n = new Date(Date.UTC(y, m, 0)).getUTCDate(); let h = '<span></span>'.repeat(C.dow(first)); for (let d = 1; d <= n; d++) { const s = `${ym}-${C.pad(d)}`, cl = C.closed(s), ok = C.canDeliver(s, q.lead) && s <= C.LAST; const why = s <= C.today ? '지난 날' : cl ? '휴무' : !ok ? '마감' : ''; h += `<button type="button" data-d="${s}" ${ok ? '' : 'aria-disabled="true"'} ${s === order.date ? 'aria-pressed="true"' : ''} tabindex="${s === (had || pick) ? 0 : -1}" aria-label="${md(s)}${why ? ' ' + why : ' 배달 가능'}">${d}${cl && s > C.today && C.dow(s) ? '<i>휴무</i>' : ''}</button>`; } return `<div class="cal-m"><h3>${y}년 ${m}월</h3><div class="cal-w" aria-hidden="true">${C.WD.map((w) => `<span>${w}</span>`).join('')}</div><div class="cal-d">${h}</div></div>`; }).join('');
    if (!$('[tabindex="0"]', cal)) { const f = $('button:not([aria-disabled])', cal); if (f) f.tabIndex = 0; }
    if (had) $(`[data-d="${had}"]`, cal)?.focus();
    $('#cal-prev').disabled = calM <= C.today.slice(0, 7); $('#cal-next').disabled = months[1] >= C.LAST.slice(0, 7);
    $('#cal-note').textContent = `지금 고른 메뉴의 마감: ${q.lead}영업일 전 15:00. 가장 빠른 배달 ${md(C.firstDay(q.lead))}`;
  }
  const shift = (k) => { let [y, m] = calM.split('-').map(Number); m += k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } calM = `${y}-${C.pad(m)}`; paint(); };
  function openHandoff() {
    const q = C.quote(order), al = C.alerts(order);
    const L = [`배달: ${order.date ? md(order.date) : '미정'} ${order.time ? hm(order.time) : '시각 미정'} · ${order.gu || '배달지 미정'}`, ...(C.entries(order).length ? C.entries(order).map((x) => `메뉴: ${x.m.name} ${num(x.q)}개`) : ['메뉴: 미정']), `뺄 재료: ${order.avoid.join(' · ') || '없음'}`];
    if (order.swaps.length) L.push(`따로 만들 것: ${order.swaps.map((s) => `${s.team} ${s.avoid.join(' · ')} 제외 ${s.qty}개`).join(', ')}`);
    L.push(`예상 금액: ${won(q.total)}`);
    if (al.length) L.push(`확인할 것: ${al.map((a) => a.t).join(' / ')}`);
    $('#h-sum').value = L.join('\n'); store.set('handoff', 0);
    $('#h-out').hidden = true;
    $('#handoff').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); $('#h-name').focus({ preventScroll: true });
  }
  if (page === 'order') {
    $('#items').addEventListener('change', (e) => { const i = e.target; if (!i.dataset.id) return; const v = Math.min(999, Math.max(0, Math.round(+i.value) || 0)); i.value = v; change({ ['items.' + i.dataset.id]: v || undefined }, '직접'); });
    $('#o-time').addEventListener('change', (e) => change({ time: +e.target.value || 0 }, '직접'));
    $('#o-gu').addEventListener('change', (e) => change({ gu: e.target.value }, '직접'));
    $('#o-avoid').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.textContent; change({ avoid: order.avoid.includes(a) ? order.avoid.filter((x) => x !== a) : [...order.avoid, a] }, '직접'); });
    ['stairs', 'reuse', 'label', 'regular'].forEach((k) => $('#o-' + k).addEventListener('change', (e) => change({ [k]: e.target.checked }, '직접')));
    $('#cal').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.getAttribute('aria-disabled')) { say(b.getAttribute('aria-label')); $('#cal-note').textContent = b.getAttribute('aria-label') + ': 고를 수 없습니다.'; return; } change({ date: b.dataset.d }, '직접'); });
    $('#cal').addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], b = e.target.closest('[data-d]'); if (!k || !b) return; e.preventDefault(); const d = C.add(b.dataset.d, k); let t = $(`[data-d="${d}"]`); if (!t && d > C.today && d <= C.LAST) { shift(k > 0 ? 1 : -1); t = $(`[data-d="${d}"]`); } if (t) { $$('#cal [tabindex="0"]').forEach((x) => { x.tabIndex = -1; }); t.tabIndex = 0; t.focus(); } });
    $('#cal-prev').addEventListener('click', () => shift(-1)); $('#cal-next').addEventListener('click', () => shift(1));
    $('#alerts').addEventListener('click', (e) => { const f = e.target.closest('[data-fix]'), h = e.target.closest('[data-hide]'); if (f) { const a = $('#alerts')._l[+f.dataset.fix]; change(a.fix[1], '알림에서 고침'); if (a.fix[1].date) calM = a.fix[1].date.slice(0, 7); paint(); say(`고쳤습니다: ${a.fix[0]}`); $('#sum-h').focus({ preventScroll: true }); } if (h) { hidden.push(h.dataset.hide); save(); $('#sum-h').focus({ preventScroll: true }); } });
    $('#log').addEventListener('click', (e) => { const b = e.target.closest('[data-undo]'); if (b) { undo(+b.dataset.undo); $('#log-sum').focus(); } });
    $('#o-reset').addEventListener('click', () => { const b = C.blank(); delete b.confirmed; change(b, '모두 지우기'); say('초안을 비웠습니다. 작업 기록에서 항목마다 되돌릴 수 있습니다.'); });
    $('#o-ok').addEventListener('click', () => { const need = []; if (!C.entries(order).length) need.push('메뉴'); if (!order.date) need.push('배달일'); if (!order.time) need.push('도착 시각'); if (!order.gu) need.push('배달지'); const al = C.alerts(order).filter((a) => a.id !== 'budget'); const o = $('#ok-out'); o.hidden = false; if (need.length) { o.className = 'form-note is-err'; o.textContent = `빠진 항목: ${need.join(' · ')}`; return; } if (al.length) { hidden = []; save(); o.className = 'form-note is-err'; o.textContent = `먼저 고칠 것: ${al.map((a) => a.t).join(' / ')}`; return; } order.confirmed = true; save(); o.className = 'form-note'; o.textContent = '초안을 확인했습니다. 이 화면은 주문을 전송하거나 결제하지 않습니다.'; });
    /* 명단 붙여넣기 */
    let R = null;
    const pt = $('#paste-t'), po = $('#paste-out');
    const drawR = () => {
      const sum = R.rows.reduce((s, r) => s + (+r.qty || 0), 0);
      po.innerHTML = `<p class="read-line">읽은 줄 ${R.rows.length}개 · 못 읽은 줄 ${R.miss.length}개 · 합계 ${num(sum)}개</p>${R.rows.length ? `<div class="tw"><table class="tbl tbl-edit"><caption class="sr">읽은 명단</caption><thead><tr><th scope="col">부서</th><th scope="col">수량</th><th scope="col">메뉴</th><th scope="col">재료 빼기</th><th scope="col"><span class="sr">줄 지우기</span></th></tr></thead><tbody>${R.rows.map((r, i) => `<tr><td><input value="${esc(r.team)}" data-r="${i}" data-k="team" aria-label="${i + 1}번째 줄 부서"></td><td><input type="number" min="1" max="999" value="${r.qty}" data-r="${i}" data-k="qty" aria-label="${esc(r.team)} 수량"></td><td><select data-r="${i}" data-k="menu" aria-label="${esc(r.team)} 메뉴"><option value="">기본 메뉴</option>${D.MENUS.map((m) => `<option value="${m.id}"${m.id === r.menu ? ' selected' : ''}>${m.name}</option>`).join('')}</select></td><td>${r.avoid.length ? `${esc(r.avoid.join(' · '))} ${r.out}개` : '-'}</td><td><button type="button" class="link-btn" data-rm="${i}" aria-label="${esc(r.team)} 줄 지우기">지우기</button></td></tr>`).join('')}</tbody></table></div>` : ''}${R.miss.length ? `<ul class="miss">${R.miss.map(([l, w]) => `<li><s>${esc(l)}</s> <span>${esc(w)}</span></li>`).join('')}</ul>` : ''}${R.rows.length ? `<div class="paste-go"><label for="paste-base">기본 메뉴</label><select id="paste-base">${D.MENUS.map((m) => `<option value="${m.id}"${(C.entries(order)[0]?.m.id || 'jeyuk') === m.id ? ' selected' : ''}>${m.name}</option>`).join('')}</select><button type="button" class="btn" id="paste-add">수량에 넣기</button></div>` : ''}`;
    };
    $('#paste-read').addEventListener('click', () => { if (!pt.value.trim()) { po.innerHTML = '<p class="warn-line">명단을 붙여넣어 주세요.</p>'; pt.focus(); return; } R = C.roster(pt.value); drawR(); say(`읽은 줄 ${R.rows.length}개, 못 읽은 줄 ${R.miss.length}개`); });
    $('#paste-ex').addEventListener('click', () => { pt.value = '12월 31일 점심\n기획팀 12명\n개발팀 18명 (돼지고기 제외 2)\n디자인팀 10 비빔밥\n총무 담당 확인'; $('#paste-read').click(); });
    po.addEventListener('change', (e) => { const t = e.target; if (t.dataset.r === undefined) return; R.rows[+t.dataset.r][t.dataset.k] = t.dataset.k === 'qty' ? Math.max(1, +t.value || 1) : t.value; const s = R.rows.reduce((a, r) => a + r.qty, 0); $('.read-line', po).textContent = `읽은 줄 ${R.rows.length}개 · 못 읽은 줄 ${R.miss.length}개 · 합계 ${num(s)}개`; });
    po.addEventListener('click', (e) => { const rm = e.target.closest('[data-rm]'); if (rm) { R.rows.splice(+rm.dataset.rm, 1); drawR(); return; } if (e.target.id !== 'paste-add') return; const base = $('#paste-base').value, items = {}; R.rows.forEach((r) => { const id = r.menu || base; items[id] = Math.min(999, (items[id] || 0) + r.qty); }); const swaps = R.rows.filter((r) => r.avoid.length).map((r) => ({ team: r.team, avoid: r.avoid, qty: r.out })); change({ items, swaps }, '명단 붙여넣기'); toast(`주문서 초안: 명단 ${R.rows.length}줄 반영`); });
    /* 상담 요청서 */
    $('#h-open').addEventListener('click', openHandoff);
    $('#sum-hand').addEventListener('click', openHandoff);
    $('#h-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const chk = [['h-name', (v) => v.trim().length >= 2, '이름을 두 글자 이상 적어 주세요.'], ['h-tel', (v) => /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.trim()), '전화번호를 010-0000-0000 모양으로 적어 주세요.'], ['h-sum', (v) => v.trim().length >= 10, '요청 내용을 열 글자 이상 적어 주세요.']];
      let bad = null;
      chk.forEach(([id, ok, t]) => { const i = $('#' + id), er = $('#' + id + '-e'), good = ok(i.value); i.setAttribute('aria-invalid', !good); er.textContent = good ? '' : t; er.hidden = good; if (!good && !bad) bad = i; });
      if (bad) { bad.focus(); return; }
      const o = $('#h-out'); o.hidden = false; o.innerHTML = `<h3 tabindex="-1">요청서 확인</h3><pre>${esc(`이름: ${$('#h-name').value}\n연락처: ${$('#h-tel').value}\n${$('#h-sum').value}`)}</pre><p>전송되지 않았습니다. 내용을 복사해 ${esc(D.SITE.mail)} (가상 주소)로 보내는 화면까지만 있습니다.</p><button type="button" class="btn btn-s" id="h-copy">내용 복사</button>`;
      $('h3', o).focus(); $('#h-copy').onclick = async () => { const t = $('pre', o).textContent; try { await navigator.clipboard.writeText(t); toast('복사했습니다'); } catch { const r = document.createRange(); r.selectNodeContents($('pre', o)); getSelection().removeAllRanges(); getSelection().addRange(r); toast('내용을 선택했습니다. Ctrl+C로 복사하세요'); } };
    });
    if (store.get('handoff', 0) || location.hash === '#handoff') setTimeout(openHandoff, 120);
  }
  paint();
})();
