// 잘보이는집 — 하위 페이지 공통: 작은 도구, 남겨 두는 값, 질문에 답하기
(function () {
  'use strict';
  const D = GLD, G = GL, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], rel = document.body.dataset.rel;
  const el = (tag, attr = {}, ...kids) => { const n = document.createElement(tag); for (const k in attr) { if (k === 'text') n.textContent = attr[k]; else if (k.startsWith('on')) n.addEventListener(k.slice(2), attr[k]); else if (attr[k] != null) n.setAttribute(k, attr[k]); } n.append(...kids.filter((x) => x != null)); return n; };
  const href = (p) => { const [a, h] = p.split('#'); return rel + (a ? a + 'index.html' : 'index.html') + (h ? '#' + h : ''); };
  // 손님이 적은 값은 이 브라우저 창에만 남는다. 체험(?ax=) 중에는 읽지도 쓰지도 않아서, 끝내면 적던 값이 그대로 돌아온다
  const demo = /[?&]ax=\d/.test(location.search);
  const store = { get(k) { if (demo) return null; try { return JSON.parse(sessionStorage.getItem('jbj-' + k)); } catch (e) { return null; } }, set(k, v) { if (demo) return; try { if (v == null) sessionStorage.removeItem('jbj-' + k); else sessionStorage.setItem('jbj-' + k, JSON.stringify(v)); } catch (e) { /* 저장을 막은 브라우저 */ } } };
  const copy = async (t, b) => { const o = b.textContent; let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { const a = el('textarea'); a.value = t; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); b.focus(); } b.textContent = ok ? '복사했습니다' : '복사하지 못했습니다'; setTimeout(() => { b.textContent = o; }, 1800); };
  const line = (r, k = '--p') => r.style.setProperty(k, (r.value - r.min) / (r.max - r.min) * 100 + '%');
  // 고리로 찾아온 자리를 잠깐 칠한다
  const hit = (n) => { if (!n) return; $$('.hit').forEach((x) => x.classList.remove('hit')); n.classList.add('hit'); setTimeout(() => n.classList.remove('hit'), 2600); };
  const land = () => { const id = decodeURIComponent(location.hash.slice(1)), n = id && document.getElementById(id); if (n && n.dataset.land !== undefined) hit(n); };
  addEventListener('hashchange', land); addEventListener('load', land);

  // 질문에 답하기: 표에 있는 것만 답한다
  const sq = (t) => t.toLowerCase().replace(/[\s?.,!·「」'"]/g, '');
  const EXTRA = [
    [['검안비', '검사비', '재는데얼마'], 'fee'], [['처방전만', '처방전받', '처방전주', '처방만'], 'rx'], [['다른데서산', '다른곳에서산', '테가있', '테는있', '인터넷에서산', '렌즈만', '쓰던테'], 'own'], [['예약없이', '그냥가도', '예약안하', '바로가도'], 'walk'],
    [['언제나와', '언제나옵', '얼마나걸', '며칠', '당일', '오늘받'], 'lead'], [['블루라이트', '청광'], 'blue'], [['압축', '굴절률이'], 'press'], [['어지러', '안맞으면', '다시맞', '잘못맞', '교환', '환불'], 'redo'], [['누진적응', '누진렌즈에적응', '누진이안맞', '누진이어지'], 'prog'], [['몇살', '아이도', '아이눈', '아이검', '유치원', '초등'], 'kid'], [['콘택트', '콘텍트', '소프트렌즈', '하드렌즈'], 'contact'], [['주차', '차를', '차가지고'], 'park'], [['결제', '카드', '주문하', '사이트에서', '온라인'], 'pay'],
  ];
  function answer(text) {
    const s = sq(text), rd = G.read(text), P = rd.patch, money = /(얼마|값|가격|비용|견적)/.test(s);
    if (P.r || P.l) {
      const st = Object.assign(G.clone(D.DEFAULT), P); for (const k of ['r', 'l']) st[k] = Object.assign({ sph: null, cyl: null, axis: null }, P[k] || (P.same ? P.r : {})); const w = G.quote(st);
      if (w) return { b: G.won(w.total), t: `${rd.chips.map((c) => c.join(' ')).join(', ')} 기준의 예상 가격입니다. ${w.lines.filter((l) => l.amount).map((l) => `${l.label} ${G.won(l.amount)}`).join(' + ')}. ${w.pick.why}${P.frame ? '' : ' 테는 뿔테로 계산했고 테 가격은 들어 있지 않습니다.'}`, a: ['lens/#r-index', '굴절률 표'], q: Object.assign({}, P, { r: st.r, l: st.l }) };
      return { t: '한쪽 눈의 도수가 없어 계산하지 못했습니다. 두 눈의 도수를 모두 적어 주십시오.', a: ['lens/#r-rx', '처방전 기준'] };
    }
    const faq = (id) => { const f = D.FAQ.find((x) => x[0] === id); return { t: f[2], a: [f[3], f[4]] }; };
    if (/(수술|라식|라섹|백내장|녹내장|충혈|아파|아프|통증|안과)/.test(s)) { const k = D.KB[D.KB.length - 1]; return { t: k[1], a: [k[2], k[3]] }; }
    const ex = D.FAQ.find((f) => sq(f[1]) === s); if (ex) return faq(ex[0]);
    for (const x of D.INDEX) if (s.includes(x.n.toFixed(2)) || (x.n === 1.6 && /1\.6\b/.test(text))) return { b: G.won(x.price), t: `${x.n.toFixed(2)} 렌즈 두 장 가격입니다. ${x.max > 50 ? '도수가 6.00을 넘을 때' : `도수가 ${x.max.toFixed(2)}까지일 때`} 씁니다.`, a: ['lens/#r-index', '굴절률 표'] };
    if (/(무테|반무테|뿔테|금속테)/.test(s) && money) { const t = Object.values(D.FTYPE).filter((x) => s.includes(x.name)).sort((a, b) => b.name.length - a.name.length)[0], fs = D.FRAMES.filter((f) => D.FTYPE[f.type] === t && !f.kid).map((f) => f.price), lo = Math.min(...fs), hi = Math.max(...fs); return { t: `${t.name}는 ${G.won(lo)}${lo === hi ? '' : '~' + G.won(hi)}입니다. ${t.work ? `렌즈 가공비가 ${G.won(t.work)} 더해집니다.` : '렌즈 가공비는 없습니다.'} 도수를 적어 주시면 렌즈 가격도 계산합니다.`, a: ['lens/#r-work', '가공비 표'] }; }
    let best = null; for (const [ws, id] of EXTRA) for (const w of ws) if (s.includes(w) && (!best || w.length > best.n)) best = { n: w.length, r: () => faq(id) };
    for (const [ws, t, a, l] of D.KB) for (const w of ws) if (s.includes(sq(w)) && (!best || sq(w).length > best.n)) best = { n: sq(w).length, r: () => ({ t, a: [a, l] }) };
    if (best) return best.r();
    const slot = /(빈자리|자리있|자리가있|자리비|비어있|비었|지금가|오늘가|내일가|오늘되|내일되)/.test(s) && G.nextSlot(); if (slot) return { t: `가장 빠른 시간은 ${slot.day} ${slot.t}입니다.`, a: ['exam/#book', '검안 예약'] };
    if (/(테|안경테)/.test(s) && money) { const p = D.FRAMES.map((f) => f.price); return { t: `안경테는 ${G.won(Math.min(...p))}부터 ${G.won(Math.max(...p))}까지 있습니다.`, a: ['frames/#fit', '안경테'] }; }
    if (money && /(안경|렌즈|전부|총)/.test(s)) return { t: '렌즈는 30,000원부터 170,000원까지입니다. 「−4.00에 난시 0.75, 무테」처럼 도수를 적어 주시면 계산합니다.', a: ['lens/#r-index', '굴절률 표'] };
    return { miss: true, t: '저희 표에 없는 질문이라 답하지 못합니다. 가게에 오셔서 물어봐 주십시오.', a: ['visit/#hours', '영업시간'] };
  }
  window.JBJ = { $, $$, el, rel, href, demo, store, copy, line, hit, answer };
})();
