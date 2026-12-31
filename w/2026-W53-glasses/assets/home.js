// 잘보이는집 — 홈 장면
(function () {
  'use strict';
  const { $, $$, mo, clamp, prog, frames, run } = JBJ, G = GL, D = GLD;
  // 첫 화면: 「보」와 「고」 글자 자리에서 안경 자리를 잡는다
  const hero = $('#hero'), gl = $('#gl'), sh = $('.sharp'), H1 = $('.hole1'), H2 = $('.hole2');
  function place() {
    const o = hero.getBoundingClientRect(), a = $('#c1').getBoundingClientRect(), b = $('#c2').getBoundingClientRect(), t = sh.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - o.left, x2 = b.left + b.width / 2 - o.left, y = a.top + a.height / 2 + a.height * .02 - o.top, s = (x2 - x1) / 604, gx = x1 - 276 * s, gy = y - 253 * s, tx = t.left - o.left, ty = t.top - o.top;
    gl.style.left = gx + 'px'; gl.style.top = gy + 'px'; gl.style.width = 1140 * s + 'px';
    const v = { '--r1': 221 * s, '--r2': 211 * s, '--m1x': x1 - tx, '--m1y': gy + 257 * s - ty, '--m2x': x2 - tx, '--m2y': gy + 249 * s - ty }; for (const k in v) sh.style.setProperty(k, v[k] + 'px');
    const h = (e, cx, cy, r) => { e.style.left = cx + 'px'; e.style.top = cy + 'px'; e.style.width = e.style.height = 2 * r + 'px'; }; h(H1, x1, gy + 257 * s, 221 * s); h(H2, x2, gy + 249 * s, 211 * s); hero.classList.add('ok');
  }
  document.fonts.ready.then(place); addEventListener('resize', place);
  const pw = $('#pw'), blur = $('.blur');
  function power() { const v = +pw.value, s = G.blurSay(v); blur.style.setProperty('--bl', (v * 1.28).toFixed(2)); pw.style.setProperty('--p', v / 6 * 100 + '%'); $('#pw-v').textContent = v ? G.pw(-v) : '0.00'; pw.setAttribute('aria-valuetext', v ? '마이너스 ' + v.toFixed(2) : '0.00'); const b = document.createElement('b'), n = document.createElement('span'); b.textContent = s[1]; n.textContent = s[2]; $('#say').replaceChildren(b, n); }
  pw.addEventListener('input', power); power();

  if (mo) {
    // 시력표: 한 줄씩 또렷해진다
    const cs = $('#chart'), rows = $$('#big li'), ptr = $('#ptr');
    frames.push(() => { const k = Math.min(rows.length, Math.floor(prog(cs) * (rows.length + .6)) + 1); rows.forEach((r, i) => r.classList.toggle('off', i >= k)); const a = rows[k - 1]; ptr.style.transform = `translateY(${a.offsetTop + a.offsetParent.offsetTop + a.offsetHeight / 2 - 4}px)`; });
    // 밤길: 렌즈가 지나간다
    const st = $('#street'), pin = $('.pin', st), lens = $('#st-s'), rim = $('#rim'); let hand = null;
    pin.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = pin.getBoundingClientRect(); hand = [e.clientX - r.left, e.clientY - r.top]; run(); }); pin.addEventListener('pointerleave', () => { hand = null; run(); });
    frames.push(() => { const r = st.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; const k = prog(st), w = innerWidth, h = innerHeight, m = w < 701; const g = clamp((k - .72) / .24), e = g * g * (3 - 2 * g), R0 = Math.min(w, h) * (m ? .32 : .29);
      const p = clamp(k / .72), x = hand && g === 0 ? hand[0] : w * (m ? .2 + .5 * p : .84 - .34 * p), y = hand && g === 0 ? hand[1] : h * (m ? .34 : .42 + .12 * Math.sin(p * 5)), R = R0 + e * Math.hypot(w, h) * 1.02;
      for (const n of [lens, rim]) { n.style.setProperty('--x', x.toFixed(1) + 'px'); n.style.setProperty('--y', y.toFixed(1) + 'px'); n.style.setProperty('--r', R.toFixed(1) + 'px'); } });
    // 검안 30분
    const ex = $('#exam'), li = $$('#ex li'), tick = $$('.ex-line span'), N = li.length, mins = D.STEPS.map((s) => s[0]);
    frames.push(() => { const k = prog(ex) * N, i = Math.min(N - 1, Math.floor(k)), f = clamp((k - i - .55) / .45); const m = Math.round(mins[i] + (i < N - 1 ? (mins[i + 1] - mins[i]) * f : 0)); $('#ex-min').textContent = m; $('#ex-bar').style.setProperty('--k', m / 30); li.forEach((n, j) => n.classList.toggle('on', j === i)); tick.forEach((n, j) => n.classList.toggle('on', j === i)); });
  }
  // 렌즈 단면: 1mm 를 20칸으로. 전화기에서는 가운데부터 가장자리까지 절반만 크게 그린다
  const S = 20, path = (n) => { const c = G.cross(-6, n, 54, 1), W = 540, e = c.edge * S, m = c.mid * S, top = 130 - e / 2; const sag = e - m; return { c, d: `M${600 - W} ${top}Q600 ${top + sag * 2 * .28} ${600 + W} ${top}V${top + e}Q600 ${top + e - sag * 2 * .72 - 0} ${600 - W} ${top + e}Z`, dim: `M${600 + W + 14} ${top}h30M${600 + W + 14} ${top + e}h30M${600 + W + 29} ${top}v${e}` }; };
  const vb = () => $('#th-s').setAttribute('viewBox', innerWidth < 701 ? '596 0 604 260' : '0 0 1200 260'); vb(); addEventListener('resize', vb);
  const tl = $$('#th-t li'); let cur = -1; $('#th-g').setAttribute('d', path(1.56).d);
  function thin(i) { if (i === cur) return; cur = i; const x = D.INDEX[i], p = path(x.n); $('#th-n').textContent = x.n.toFixed(2); $('#th-mm').textContent = p.c.edge.toFixed(1); $('#th-say').textContent = `${x.call} · ${G.won(x.price)}`; $('#th-p').setAttribute('d', p.d); $('#th-d').setAttribute('d', p.dim); tl.forEach((n, j) => n.classList.toggle('on', j === i)); }
  thin(0); if (mo) frames.push(() => thin(Math.min(3, Math.floor(prog($('#thin')) * 4)))); else tl.forEach((n, i) => { n.tabIndex = 0; n.setAttribute('role', 'button'); n.addEventListener('click', () => thin(i)); n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); thin(i); } }); });

  // 적록
  const RG = { r: ['지금 안경이 조금 약한 편입니다.', '빨강 쪽이 더 또렷하면 도수를 올려 볼 자리입니다.'], g: ['지금 안경이 조금 센 편입니다.', '초록 쪽이 더 또렷하면 도수를 내려 볼 자리입니다.'], e: ['도수가 잘 맞는 편입니다.', '둘이 똑같이 보이는 자리가 저희가 찾는 자리입니다.'] };
  $$('[data-rg]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.rg; $('#rg').dataset.pick = k; $$('[data-rg]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const o = $('#rg-out'); o.children[0].textContent = RG[k][0]; o.children[1].textContent = RG[k][1] + ' 화면 색에 따라 달라지는 어림이고, 도수는 검안에서 정합니다.'; }));
  // 난시 방사선: 진한 줄의 시 × 30 = 축
  const ds = $('#dl-s'), dl = (h) => { const o = $('#dl-o'); $$('.ray').forEach((r) => r.setAttribute('aria-pressed', r.dataset.h === String(h))); $('#dl-e').setAttribute('aria-pressed', h === 'all'); ds.dataset.pick = h; if (h === 'all') { o.children[0].textContent = '난시가 거의 없는 편입니다.'; o.children[1].textContent = '한쪽 눈씩 따로 보셨습니까. 어림이고, 정확한 것은 검안에서 봅니다.'; } else { o.children[0].textContent = `난시 축은 ${h * 30}° 근처입니다.`; o.children[1].textContent = `${h}시 줄이라 ${h} × 30입니다. 어림이고, 도수와 축은 검안에서 정합니다.`; } };
  $$('.ray').forEach((r) => { r.addEventListener('click', () => dl(r.dataset.h)); r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dl(r.dataset.h); } }); }); $('#dl-e').addEventListener('click', () => dl('all'));
  // 사진은 천천히
  if (mo) frames.push(() => { for (const p of $$('.par')) { const r = p.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; p.style.setProperty('--py', (-10.7 * clamp((innerHeight - r.top) / (innerHeight + r.height))).toFixed(2) + '%'); } });
  run();
})();
