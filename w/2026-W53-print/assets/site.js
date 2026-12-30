// 한권공장 — 모든 쪽이 같이 쓰는 것: 머리, 메뉴, 등장, 스크롤 묶음, 물어보기(규칙 기반 안내)
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rel = document.body.dataset.rel || '';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const S = window.HKS = { $, $$, RM, rel, clamp, el, ticks: [], onFrame(fn) { this.ticks.push(fn); }, prog(node) { const r = node.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span, 0, 1) : (r.top < innerHeight * .5 ? 1 : 0); } };

  // 머리: 내리면 숨고 올리면 나온다. 바탕은 아래 장면의 색을 따른다
  const hd = $('#hd'), grounds = $$('main [data-ground], footer[data-ground]');
  let lastY = scrollY, queued = false;
  function frame() {
    queued = false;
    const y = scrollY;
    if (!S.menuOpen) {
      if (y > lastY + 6 && y > 160) hd.classList.add('up'); else if (y < lastY - 6 || y < 160) hd.classList.remove('up');
    }
    lastY = y;
    let g = null;
    for (const s of grounds) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) g = s.dataset.ground; }
    if (g && hd.dataset.ground !== g) hd.dataset.ground = g;
    if (!RM) for (const p of par) { const r = p.getBoundingClientRect(), c = r.top - (p._py || 0) + r.height / 2; if (c > -innerHeight && c < innerHeight * 2) { p._py = Math.round((c - innerHeight / 2) * -(+p.dataset.p || .07)); p.style.setProperty('--py', p._py); } }
    for (const fn of S.ticks) fn(y);
  }
  const par = $$('[data-p]');
  S.kick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', S.kick, { passive: true }); addEventListener('resize', S.kick);
  hd.addEventListener('focusin', () => hd.classList.remove('up'));
  document.addEventListener('DOMContentLoaded', S.kick); setTimeout(S.kick, 60);

  // 메뉴
  const mbtn = $('#menu-open'), mnav = $('#mnav');
  function menu(open) { S.menuOpen = open; mnav.hidden = !open; mbtn.setAttribute('aria-expanded', open); mbtn.textContent = open ? '닫기' : '메뉴'; if (open) { hd.classList.remove('up'); hd.dataset.ground = 'paper'; } else S.kick(); }
  mbtn.addEventListener('click', () => menu(mnav.hidden));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!mnav.hidden) { menu(false); mbtn.focus(); } else if (!ask.hidden) askOpen(false); } });
  matchMedia('(min-width:1024px)').addEventListener('change', (e) => { if (e.matches && !mnav.hidden) menu(false); });

  // 등장
  const rv = $$('[data-rv], .ft');
  if (RM || !('IntersectionObserver' in window)) rv.forEach((n) => n.classList.add('in'));
  else { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); rv.forEach((n) => io.observe(n)); }

  // 누르고 있으면 계속 올라가는 ± 단추
  S.stepper = function (out, opt) {
    const group = out.closest('.step'), btns = $$('button', group);
    const move = (dir) => { const v = clamp(opt.get() + dir * (opt.step ? opt.step() : 1), opt.min, opt.max); if (v !== opt.get()) opt.set(v); };
    btns.forEach((b) => {
      const dir = +b.dataset.step; let t = 0, held = false;
      const stop = () => { clearTimeout(t); clearInterval(t); };
      b.addEventListener('pointerdown', () => { held = false; stop(); t = setTimeout(() => { held = true; let n = 0; t = setInterval(() => { move(dir * (++n > 25 ? 5 : 1)); }, 70); }, 450); });
      ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((ev) => b.addEventListener(ev, stop));
      b.addEventListener('click', (e) => { if (held) { held = false; e.preventDefault(); return; } move(dir); });
    });
  };
  // 숫자 칸 옆의 − + 단추
  document.addEventListener('click', (e) => { const b = e.target.closest('button[data-n]'); if (!b) return; const i = document.getElementById(b.dataset.n); if (!i || i.disabled) return; const st = +i.step || 1, v = clamp((+i.value || 0) + st * +b.dataset.d, +i.min, +i.max); if (v !== +i.value) { i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); } });
  // 주소의 #자리로 왔으면 그 표를 잠깐 칠한다
  S.hit = (node) => { if (!node) return; if (node.tagName === 'DETAILS') node.open = true; node.classList.remove('hit'); void node.offsetWidth; node.classList.add('hit'); };
  const hashHit = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id && /^(t-|f-|r-|q-|k-)/.test(id)) S.hit(document.getElementById(id)); };
  addEventListener('hashchange', hashHit); addEventListener('load', hashHit);
  // 바뀐 자리의 글자만 굴린다
  S.roll = function (node, text) { node.style.setProperty('--d', String(text).length);
    const old = Array.from(node.children), chars = Array.from(text), off = chars.length - old.length;
    if (!old.length || RM) { node.textContent = ''; chars.forEach((ch) => { const d = el('i', '', ch); node.append(d); }); return; }
    const next = chars.map((ch, i) => { const o = old[i - off]; return o && o.textContent === ch ? o : el('i', '', ch); });
    node.replaceChildren(...next);
  };
  S.priceUrl = (s, hash) => rel + 'price/index.html?' + ['size', 'pages', 'bind', 'qty', 'ink', 'paper', 'cover', 'proof', 'ship', 'due'].filter((k) => s[k] != null && s[k] !== false && s[k] !== HKD.DEFAULT[k]).map((k) => k + '=' + encodeURIComponent(s[k] === true ? 1 : s[k])).join('&') + (hash || '');

  // 물어보기. 표와 규칙으로만 답한다. 맞는 줄이 없으면 모른다고 답한다
  const ask = $('#ask'), log = $('#ask-log'), abtns = $$('#ask-open, [data-ask]');
  const flat = (s) => String(s).toLowerCase().replace(/\s+/g, '');
  function answer(text) {
    const D = HKD, r = HK.read(text), has = (k) => r.chips.some((c) => c.k === k);
    if (has('pages') || (r.chips.filter((c) => ['size', 'bind', 'qty', 'paper', 'ink'].includes(c.k)).length >= 2)) {
      const spec = HK.norm(r.patch); if (r.patch.due != null) spec.due = r.patch.due;
      const q = HK.quote(spec), warn = HK.check(spec)[0];
      const guessed = [['size', '판형 ' + HK.by(D.SIZES, spec.size).name], ['pages', spec.pages + '쪽'], ['bind', HK.by(D.BINDS, spec.bind).name], ['qty', spec.qty + '부']].filter(([k]) => !has(k)).map((x) => x[1]);
      let a = `${q.label}는 ${HK.won(q.total)}입니다(권당 ${HK.won(q.perCopy)}). ${q.leadLabel}이고 책등은 ${q.spine}mm입니다.`;
      if (guessed.length) a += ` 말씀하지 않은 것은 기본값(${guessed.join(', ')})으로 셌습니다.`;
      if (warn) a += ` 다만 ${warn.msg}`;
      if (r.unknown.length) a += ` 「${r.unknown.join(', ')}」는 표에 없는 말이라 값에 넣지 않았습니다.`;
      return { a, src: [S.priceUrl(spec, '#t-formula'), '가격 · 값 세는 식에 이 규격 넣어 보기'] };
    }
    const t = flat(text); let best = null, score = 0;
    for (const f of D.FAQ) { const n = f.keys.reduce((s, k) => s + (t.includes(flat(k)) ? (k.length > 2 ? 2 : 1) : 0), 0); if (n > score) { score = n; best = f; } }
    if (best) return { a: best.a, src: [rel + best.src[0] + 'index.html#' + best.src[1], best.src[2]] };
    for (const b of D.BINDS) if (b.alias.some((a) => t.includes(flat(a)))) return { a: `${b.name}: ${b.what} 쪽수는 ${b.rule}.`, src: [rel + 'paper/index.html#t-bind', '종이와 제본 · 제본표'] };
    for (const p of D.PAPERS.concat(D.COVERS)) if (p.alias.some((a) => t.includes(flat(a)))) return { a: `${p.name}: ${p.feel}.`, src: [rel + 'paper/index.html#t-paper', '종이와 제본 · 종이표'] };
    for (const z of D.SIZES) if ([z.name].concat(z.alias).some((a) => t.includes(flat(a)))) return { a: `${z.name}는 ${z.mm}mm입니다. ${z.use}에 씁니다.`, src: [rel + 'paper/index.html#t-size', '종이와 제본 · 판형표'] };
    if (/가격|얼마|값|비용|견적/.test(text)) return { a: `판형 · 쪽수 · 제본 · 부수를 알려 주시면 바로 셉니다. 기본 규격(A5 120쪽 무선 제본 1부)은 ${HK.won(HK.quote({}).total)}입니다.`, src: [rel + 'price/index.html#t-formula', '가격 · 값 세는 식'] };
    return { a: '표에 없는 물음입니다. 짐작해서 답하지 않겠습니다. 자주 묻는 말에서 찾아보시거나 전화로 물어 주십시오.', src: [rel + 'faq/index.html', '자주 묻는 말'], miss: true };
  }
  S.answer = answer;
  function say(who, text, src) {
    const row = el('div', 'ask-m ask-' + who); row.append(el('p', '', text));
    if (src) { const a = el('a', 'ask-src', '근거: ' + src[1]); a.href = src[0]; row.append(a); }
    log.append(row); log.scrollTop = log.scrollHeight; return row;
  }
  function askQ(text) { text = text.trim(); if (!text) return; say('me', text); const r = answer(text); const row = say('shop', r.a, r.src); if (r.miss) row.dataset.miss = '1'; return r; }
  S.ask = (text) => { askOpen(true); return askQ(text); };
  function askOpen(open) {
    ask.hidden = !open; abtns.forEach((b) => b.setAttribute('aria-expanded', open));
    if (open) { if (!mnav.hidden) menu(false); hd.classList.remove('up'); if (!log.children.length) say('shop', '판형, 쪽수, 제본, 부수를 한 줄로 적으시면 값과 출고일을 셉니다. 도련이나 배송비처럼 궁금한 낱말만 적으셔도 됩니다.'); $('#ask-q').focus({ preventScroll: true }); } else if (document.activeElement && ask.contains(document.activeElement)) $('#ask-open').focus();
  }
  abtns.forEach((b) => b.addEventListener('click', () => askOpen(ask.hidden)));
  $('#ask-close').addEventListener('click', () => askOpen(false));
  $('#ask-f').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#ask-q'); askQ(i.value); i.value = ''; });
  ['한 권만 주문해도 됩니까?', 'A5 120쪽 무선 3부 내일까지', '도련이 뭡니까?', '배송비'].forEach((q) => { const b = el('button', '', q); b.type = 'button'; b.addEventListener('click', () => askQ(q)); $('#ask-chips').append(b); });
})();
