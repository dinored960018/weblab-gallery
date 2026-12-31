// 잘보이는집 — 모든 쪽 공통: 초점 맞추기, 머리말, 메뉴, 물어보기
(function () {
  'use strict';
  const D = GLD, G = GL, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], rel = document.body.dataset.rel;
  const mo = document.documentElement.classList.contains('mo'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const el = (tag, attr = {}, ...kids) => { const n = document.createElement(tag); for (const k in attr) { if (k === 'text') n.textContent = attr[k]; else if (k.startsWith('on')) n.addEventListener(k.slice(2), attr[k]); else if (attr[k] != null) n.setAttribute(k, attr[k]); } n.append(...kids.filter((x) => x != null)); return n; };
  const href = (p) => { const [a, h] = p.split('#'); return rel + (a ? a + 'index.html' : 'index.html') + (h ? '#' + h : ''); };
  const store = { get(k) { try { return JSON.parse(sessionStorage.getItem('jbj-' + k)); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem('jbj-' + k, JSON.stringify(v)); } catch (e) { /* 저장을 막은 브라우저 */ } } };

  // 초점: 화면 아래에서는 흐리고 가운데에 오면 또렷하다. 멈춰 있으면 보이는 것은 모두 또렷해진다
  const fos = mo ? $$('.fo, .par, .end h2').map((n) => ({ n, max: Math.min(16, Math.max(4, parseFloat(getComputedStyle(n).fontSize) * (+n.dataset.b || .11))) })) : [];
  const frames = []; let last = scrollY, idle;
  const put = (o, f) => { if (o.f === f) return; o.f = f; o.n.style.setProperty('--f', f.toFixed(3)); o.n.style.setProperty('--fb', (f * o.max).toFixed(1) + 'px'); o.n.classList.toggle('in', f === 0); };
  function focus(still) {
    const vh = innerHeight, left = document.documentElement.scrollHeight - vh - scrollY;
    for (const o of fos) {
      const r = o.n.getBoundingClientRect(); if (r.top > vh * 1.15) { put(o, 1); continue; } if (r.bottom < -200) { put(o, 0); continue; }
      const mid = r.height > vh * .8 ? r.top + vh * .3 : r.top + r.height / 2;
      put(o, still || left < 60 || scrollY < 4 && still !== false ? 0 : clamp(Math.min((mid - vh * .55) / (vh * .4), left / (vh * .5))));
    }
  }
  // 머리말: 내리면 숨고 올리면 나온다. 바닥 색을 따라간다
  const hd = $('#hd'), grounds = $$('[data-ground]'), first = hd.dataset.on || '';
  function head() {
    const y = scrollY; if (Math.abs(y - last) > 6) { hd.classList.toggle('up', y > last && y > 90 && $('#mn').hidden); last = y; }
    hd.classList.toggle('solid', y > 8 && $('#mn').hidden);
    let g = ''; for (const s of grounds) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) g = s.dataset.ground; }
    if (!grounds.length) g = first; if (g === 'rg') g = 'paper'; const f = $('.ft').getBoundingClientRect(); if (f.top <= 40) g = 'ink'; if (!$('#mn').hidden) g = 'ink'; hd.dataset.on = g;
  }
  let tick = false;
  function run() { tick = false; focus(); head(); for (const f of frames) f(); }
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(run); } clearTimeout(idle); idle = setTimeout(() => focus(true), 420); };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  const prog = (s) => { const r = s.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

  // 메뉴
  const mb = $('#mb'), mn = $('#mn');
  const menu = (on) => { mn.hidden = !on; mb.setAttribute('aria-expanded', on); mb.textContent = on ? '닫기' : '메뉴'; document.body.classList.toggle('mn-on', on); hd.classList.remove('up'); head(); if (on) $('a', mn).focus({ preventScroll: true }); };
  mb.addEventListener('click', () => menu(mn.hidden)); mn.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  addEventListener('resize', () => { if (innerWidth > 1080 && !mn.hidden) menu(false); });

  // 자리로 가면 잠깐 칠한다
  const hit = (n) => { if (!n) return; $$('.hit').forEach((x) => x.classList.remove('hit')); n.classList.add('hit'); setTimeout(() => n.classList.remove('hit'), 2600); };
  const land = () => { const id = decodeURIComponent(location.hash.slice(1)); const n = id && document.getElementById(id); if (n && n.dataset.land !== undefined) hit(n); };
  addEventListener('hashchange', land); addEventListener('load', land);

  // 물어보기: 표에 있는 것만 답한다
  const ask = $('#ask'), log = $('#ask-log'), aq = $('#ask-q'), ao = $('#ask-open');
  const open = (on) => { ask.hidden = !on; ao.setAttribute('aria-expanded', on); if (on) aq.focus({ preventScroll: true }); else ao.focus({ preventScroll: true }); };
  ao.addEventListener('click', () => open(true)); $('#ask-x').addEventListener('click', () => open(false));
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!ask.hidden) open(false); else if (!mn.hidden) { menu(false); mb.focus(); } });
  const sq = (t) => t.toLowerCase().replace(/[\s?.,!·「」'"]/g, '');
  const EXTRA = [
    [['검안비', '검사비', '재는데얼마', '재는값'], 'fee'], [['처방전만', '처방전받', '처방전주', '처방만'], 'rx'], [['다른데서산', '다른곳에서산', '테가있', '테는있', '인터넷에서산', '렌즈만', '쓰던테'], 'own'], [['예약없이', '그냥가도', '예약안하', '바로가도'], 'walk'],
    [['언제나와', '언제나옵', '얼마나걸', '며칠', '당일', '오늘받'], 'lead'], [['블루라이트', '청광'], 'blue'], [['압축', '굴절률이'], 'press'], [['어지러', '안맞으면', '다시맞', '잘못맞', '교환', '환불'], 'redo'], [['누진적응', '누진렌즈에적응', '누진이안맞', '누진이어지'], 'prog'], [['몇살', '아이도', '아이눈', '아이검', '유치원', '초등'], 'kid'], [['콘택트', '콘텍트', '소프트렌즈', '하드렌즈'], 'contact'], [['주차', '차를', '차가지고'], 'park'], [['결제', '카드', '주문하', '사이트에서', '온라인'], 'pay'],
  ];
  function answer(text) {
    const s = sq(text), rd = G.read(text), P = rd.patch, money = /(얼마|값|가격|비용|견적)/.test(s);
    if (P.r || P.l) {
      const st = Object.assign(G.clone(D.DEFAULT), P); for (const k of ['r', 'l']) st[k] = Object.assign({ sph: null, cyl: 0, axis: null }, P[k] || (P.same ? P.r : { sph: null })); const w = G.quote(st);
      if (w) return { b: G.won(w.total), t: ` ${rd.chips.map((c) => c.join(' ')).join(', ')} 기준 임시 값입니다. ${w.lines.filter((l) => l.amount).map((l) => `${l.label} ${G.won(l.amount)}`).join(' + ')}. ${w.pick.why}${P.frame ? '' : ' 테는 뿔테로 셌고 테 값은 빠져 있습니다.'}`, a: ['lens/#r-index', '굴절률 표'], q: st };
      return { t: '한쪽 눈 도수가 비어 있어 값을 세지 못했습니다. 두 눈을 다 적어 주십시오.', a: ['lens/', '렌즈 값'] };
    }
    const faq = (id) => { const f = D.FAQ.find((x) => x[0] === id); return { t: f[2], a: [f[3], f[4]] }; };
    if (/(수술|라식|라섹|백내장|녹내장|충혈|아파|아프|통증|안과)/.test(s)) { const k = D.KB[D.KB.length - 1]; return { t: k[1], a: [k[2], k[3]] }; }
    const ex = D.FAQ.find((f) => sq(f[1]) === s); if (ex) return faq(ex[0]);
    for (const x of D.INDEX) if (s.includes(x.n.toFixed(2)) || (x.n === 1.6 && /1\.?6(?!7)/.test(s) && /1\.6\b/.test(text))) return { b: G.won(x.price), t: ` ${x.n.toFixed(2)} 두 장 값입니다. ${x.max > 50 ? '도수가 6.00을 넘을 때' : `가장 센 방향이 ${x.max.toFixed(2)}까지일 때`} 씁니다.`, a: ['lens/#r-index', '굴절률 표'] };
    if (/(무테|반무테|뿔테|금속테)/.test(s) && money) { const list = Object.values(D.FTYPE).filter((t) => s.includes(t.name)).sort((a, b) => b.name.length - a.name.length)[0]; const fs = D.FRAMES.filter((f) => D.FTYPE[f.type] === list).map((f) => f.price); return { t: `${list.name}는 테가 ${G.won(Math.min(...fs))}${Math.min(...fs) === Math.max(...fs) ? '' : '~' + G.won(Math.max(...fs))}, 렌즈 가공비가 ${list.work ? G.won(list.work) : '없'}${list.work ? '입니다' : '습니다'}. 렌즈 값은 도수를 적어 주시면 셉니다.`, a: ['lens/#r-work', '가공비 표'] }; }
    let best = null; for (const [ws, id] of EXTRA) for (const w of ws) if (s.includes(w) && (!best || w.length > best.n)) best = { n: w.length, r: () => faq(id) };
    for (const [ws, t, a, l] of D.KB) for (const w of ws) if (s.includes(sq(w)) && (!best || sq(w).length > best.n)) best = { n: sq(w).length, r: () => ({ t, a: [a, l] }) };
    if (best) return best.r();
    const slot = /(빈자리|자리있|자리가있|자리비|비어있|비었|지금가|오늘가|내일가|오늘되|내일되)/.test(s) && G.nextSlot(); if (slot) return { t: `가장 빠른 자리는 ${slot.day} ${slot.t}입니다.`, a: ['exam/#book', '검안 예약'] };
    if (/(테|안경테)/.test(s) && money) { const p = D.FRAMES.map((f) => f.price); return { t: `테는 ${G.won(Math.min(...p))}부터 ${G.won(Math.max(...p))}까지 있습니다.`, a: ['frames/', '안경테'] }; }
    if (money && /(안경|렌즈|전부|총)/.test(s)) return { t: '도수를 적어 주시면 셉니다. 예: −4.00에 난시 0.75, 무테. 렌즈는 30,000원부터 170,000원까지입니다.', a: ['lens/#r-index', '굴절률 표'] };
    return { miss: true, t: `이 사이트의 표에 없는 물음입니다. 짐작해서 답하지 않습니다. 가게 전화는 ${D.SHOP.tel}인데 지어낸 번호라 걸리지 않습니다.`, a: ['faq/', '자주 묻는 말'] };
  }
  function say(text) {
    text = text.trim(); if (!text) return null; const r = answer(text); log.append(el('p', { class: 'ask-q', text })); const p = el('p', { class: 'ask-a' }); if (r.miss) p.dataset.miss = '1'; if (r.b) p.append(el('b', { text: r.b })); p.append(r.t);
    if (r.q) p.append(el('a', { href: href('lens/'), text: '이 값으로 렌즈 값 열기', onclick: () => store.set('quote', r.q) })); p.append(el('a', { href: href(r.a[0]), text: '근거: ' + r.a[1], 'data-src': '1' })); log.append(p); log.scrollTop = log.scrollHeight; return p;
  }
  $('#ask-f').addEventListener('submit', (e) => { e.preventDefault(); if (say(aq.value)) aq.value = ''; }); $$('.ask-chips button').forEach((b) => b.addEventListener('click', () => say(b.textContent)));

  // 빈자리 · 앞 화면에서 고른 시간
  const nx = G.nextSlot(); for (const [a, b] of [['#slot', '#slot-go'], ['#slot2', '#slot-go2']]) { const n = $(a); if (n && nx) { n.textContent = `${nx.day} ${nx.t} 비어 있음`; $(b).addEventListener('click', () => store.set('slot', { d: nx.d, t: nx.t })); } }
  window.JBJ = { $, $$, el, rel, href, mo, clamp, prog, frames, run, focus, hit, store, ask: (t) => { if (ask.hidden) open(true); return say(t); }, answer };
  // 처음: 첫 화면 안의 글은 흐렸다가 초점이 맞는다
  focus(false); head(); requestAnimationFrame(() => requestAnimationFrame(() => { focus(true); run(); }));
})();
