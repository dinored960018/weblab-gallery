// 잘보이는집 첫 화면: 질문을 하나씩 넘기고 끝에 접수표를 만든다. 계산은 calc.js(GL), 말은 data.js(GLD).
// 넘기는 차례와 시간은 Codrops 「Fullscreen Form Interface」를 따랐고 코드는 새로 썼다.
(function () {
  'use strict';
  const D = globalThis.GLD, G = globalThis.GL, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wrap = $('#wrap'), form = $('#form'), list = $('.fields'), li = $$('.fields > li'), dots = $$('#dots button'), num = $('#num'), bar = $('#bar'), err = $('#err');
  const still = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let cur = 0, busy = false, done = false, power = null, unknown = false, slot = null; // power 가 null 이면 숫자를 고르지 않은 것이고, unknown 은 「모르겠습니다」를 고른 것이다

  /* 질문 넘기기 */
  function problem() {
    const e = $('#blurry'), h = $('#hours-n');
    if (cur === 1 && !e.value.trim()) return '한 낱말만 적어 주십시오.';
    if (cur === 0 && $('#power').value.trim() && power == null) return '−8.00에서 +4.00 사이의 숫자로 적어 주십시오.';
    if (cur === 3 && !h.checkValidity()) return '0에서 16 사이의 숫자로 적어 주십시오.';
    return '';
  }
  const tell = (t) => { err.textContent = t; err.classList.toggle('on', !!t); };
  const after = (fn, ms) => (still.matches ? fn() : setTimeout(fn, ms));
  function go(to) {
    if (busy || done || to === cur) return;
    const t = to > cur ? problem() : ''; tell(t); if (t) return;
    if (to >= li.length) return finish();
    const way = to > cur ? 'next' : 'prev', a = li[cur], b = li[to];
    busy = true; cur = to; wrap.classList.toggle('photo', to === 0);
    list.classList.add(way + '-way'); a.classList.remove('cur'); a.classList.add('out'); b.classList.add('cur', 'in');
    dots.forEach((d, i) => { d.classList.toggle('on', i === to); if (i === to) { d.disabled = false; d.setAttribute('aria-current', 'step'); } else d.removeAttribute('aria-current'); });
    num.classList.remove('up', 'down'); void num.offsetWidth; $('.a', num).textContent = to + 1; num.classList.add(way === 'next' ? 'up' : 'down');
    if (way === 'next') bar.style.width = Math.max(parseFloat(bar.style.width) || 0, to * 100 / li.length) + '%';
    after(() => { list.classList.remove(way + '-way'); a.classList.remove('out'); b.classList.remove('in'); busy = false; focusOn(b); }, 760);
  }
  function focusOn(b) {
    const f = $('input:checked', b) || $('input, button', b);
    if (mouse.matches || !/^(text|number)$/.test(f.type)) f.focus({ preventScroll: true });
  }
  function finish(back) {
    busy = true; list.classList.add('next-way'); li[cur].classList.replace('cur', 'out');
    after(() => {
      busy = false; done = true; list.classList.remove('next-way'); li[cur].classList.remove('out');
      form.classList.remove('full'); form.classList.add('sheet'); wrap.classList.add('done'); wrap.classList.remove('photo'); $('#slip').hidden = false; $('meta[name=theme-color]').content = '#bfe0f2';
      paint(); wide(); save(); if (!back) { scrollTo(0, 0); $('#slip-h').focus({ preventScroll: true }); }
    }, back ? 0 : 620);
  }
  $('#next').addEventListener('click', () => go(cur + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  // 마우스나 손가락으로 고르면 바로 넘어간다. 화살표로 고를 때는 엔터를 기다린다
  $$('.pick input').forEach((x) => { let hand = false; x.addEventListener('pointerdown', () => { hand = true; }); x.addEventListener('click', () => { if (hand && !done) go(cur + 1); hand = false; }); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !$('#grid').hidden) return;
    if (e.target.closest('button, a') || !(wrap.contains(e.target) || (e.target === document.body && scrollY < innerHeight / 2))) return;
    e.preventDefault(); if (!done && !e.repeat) go(cur + 1);
  });

  /* 도수: 질문의 글자가 흐려졌다 또렷해진다 */
  const inp = $('#power'), slide = $('#slide'), qt = $('#q1 .qt'), look = $('#look img'), base = D.ASK.power;
  // 움직임을 줄인 설정에서는 늘 또렷하게 둔다
  const px = (v, k) => (done || still.matches || !v ? '' : `blur(${(Math.abs(v) * k).toFixed(2)}px)`);
  const blur = (v) => { qt.style.filter = px(v, parseFloat(getComputedStyle(qt).fontSize) * .024); look.style.filter = px(v, Math.max(1.5, innerWidth / 1440 * 2.6)); };
  function paint() {
    blur(power == null ? base : power); $('#unknown').hidden = unknown && done; $('#unknown').setAttribute('aria-pressed', unknown); inp.placeholder = unknown ? '모르겠습니다' : done ? '적지 않음' : hint;
    slide.classList.toggle('none', power == null && done); if (power == null) slide.value = done || still.matches ? 0 : base;
    slide.setAttribute('aria-valuetext', power == null ? (unknown ? '모르겠습니다' : '고르지 않음') : G.pw(power));
    $('#seen').textContent = power == null ? '가게에서 재어 드립니다.' : power > 0 ? D.ASK.near : D.ASK.seen.find((x) => -power <= x[0])[1];
    if (done) slip();
  }
  function parse(t) {
    const m = /^([+-]?)(\d{1,2}(?:\.\d{1,2})?)$/.exec(t.replace(/[\u2212\u2013\u2014]/g, '-').replace(/\s|D$/gi, '')); if (!m) return null;
    const v = G.q((m[1] === '-' ? -1 : 1) * +m[2]); if (!m[1] && v) return null;
    return v < D.RULE.sph[0] || v > D.RULE.sph[1] ? null : v || 0;
  }
  const hint = inp.placeholder;
  slide.addEventListener('input', () => { power = +slide.value; unknown = false; inp.value = G.pw(power); tell(''); paint(); });
  // 처음 자리에서 막대를 누르기만 해도 그 숫자를 고른 것으로 본다
  slide.addEventListener('click', () => { if (power == null) slide.dispatchEvent(new Event('input', { bubbles: true })); });
  inp.addEventListener('input', () => { power = parse(inp.value); if (inp.value.trim()) unknown = false; if (power != null) slide.value = power; paint(); });
  inp.addEventListener('change', () => { if (power != null) inp.value = G.pw(power); });
  $('#unknown').addEventListener('click', () => { power = null; unknown = true; inp.value = ''; tell(''); paint(); save(); if (done) inp.focus(); else go(cur + 1); });
  addEventListener('resize', () => { if (!done) blur(power == null ? base : power); });

  /* 오실 시간: 문 여는 다섯 날, 날마다 빈 시간 넷 */
  const grid = $('#grid'), tiles = $('#tiles'), box = $('#when'), W = '일월화수목금토';
  const tone = (h) => (h < 13 ? '#dff0f9' : h < 16 ? '#bfe0f2' : h < 18 ? '#93c3dc' : '#6fa5c2');
  const day = (s, short) => { const [y, m, d] = s.split('-').map(Number), w = W[new Date(y, m - 1, d).getDay()]; return short ? [`${m}월 `, `${d}일 (${w})`] : `${m}월 ${d}일 (${w})`; };
  function free() {
    const now = G.kst(), out = [];
    for (let i = 0; out.length < 5 && i < 21; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), f = G.slots(d, now).filter((x) => x.free); if (!f.length) continue; const n = Math.min(4, f.length); out.push([G.ymd(d), Array.from({ length: n }, (_, k) => f[n === 1 ? 0 : Math.round(k * (f.length - 1) / (n - 1))])]); }
    return out;
  }
  let from = box;
  function open(e) {
    from = e.currentTarget;
    tiles.replaceChildren();
    free().forEach(([d, s], c) => s.forEach((x, r) => {
      const b = document.createElement('button'), t = document.createElement('b'), l = document.createElement('span'), w = document.createElement('span'), [m, n] = day(d, true);
      b.type = 'button'; b.style.cssText = `--c:${tone(x.h)};--i:${r * 5 + c};grid-area:${r + 1}/${c + 1}`; b.dataset.c = c; b.dataset.r = r; t.textContent = x.t; w.className = 'wide'; w.textContent = m; l.append(w, n); b.append(t, l);
      b.setAttribute('aria-pressed', String(!!slot && slot.d === d && slot.t === x.t));
      b.addEventListener('click', () => { slot = { d, t: x.t, h: x.h }; shut(); chosen(); save(); });
      tiles.append(b);
    }));
    grid.hidden = false; document.body.style.overflow = 'hidden'; ($('[aria-pressed="true"]', tiles) || $('button', tiles)).focus();
  }
  const chosen = () => { $('i', box).textContent = slot.t; $('span', box).textContent = day(slot.d); box.style.setProperty('--c', tone(slot.h)); if (done) slip(); };
  function shut() { grid.hidden = true; document.body.style.overflow = ''; (from.hidden ? box : from).focus({ preventScroll: true }); }
  box.addEventListener('click', open); $('#memo-when').addEventListener('click', open); $('#grid-x').addEventListener('click', shut);
  grid.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return shut();
    const all = $$('button', grid), a = document.activeElement;
    if (e.key === 'Tab') { const end = e.shiftKey ? all[0] : all[all.length - 1]; if (a === end) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); } return; }
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!mv || !a.dataset.c) return;
    e.preventDefault(); const n = $(`[data-c="${+a.dataset.c + mv[0]}"][data-r="${+a.dataset.r + mv[1]}"]`, tiles); if (n) n.focus();
  });

  /* 접수표 */
  const val = (n) => (form.elements[n] && form.elements[n].value) || '';
  function sums() {
    const type = val('frame') || 'horn', T = D.FTYPE[type], fr = Math.min(...D.FRAMES.filter((f) => f.type === type && !f.kid).map((f) => f.price)), hrs = val('hours');
    const known = power != null && power !== 0, state = Object.assign(G.clone(D.DEFAULT), { r: { sph: known ? power : 0, cyl: 0, axis: null }, l: { sph: 0, cyl: 0, axis: null }, same: true, frame: type });
    const w = G.quote(state), lens = w.pick.x, fee = w.total - lens.price, work = fee ? ` + 가공비 ${G.won(fee)}` : '', base = val('frame') ? '' : ' 테를 고르지 않으셔서 뿔테로 계산했습니다.';
    const blue = hrs && +hrs >= D.RULE.screenHours ? ` 블루라이트 차단을 넣으시면 ${G.won(D.OPT.blue.price)} 더 듭니다.` : '';
    const out = { lead: w.lead };
    out.lens = known ? [`${lens.n.toFixed(2)} 렌즈 두 장`, `${['기본 렌즈입니다', '기본보다 한 단계 얇습니다', '기본보다 두 단계 얇습니다', '가장 얇습니다'][D.INDEX.indexOf(lens)]}. ${G.pw(power)}에 맞춘 렌즈입니다. 난시가 있으면 달라집니다.`] : ['검안하고 정합니다', power === 0 ? '검안해 보고 안경이 필요 없으면 말씀드립니다.' : '가게에서 도수를 재고 맞는 렌즈를 알려 드립니다.'];
    out.price = [`${G.won(w.total + fr)}부터`, `${known ? '' : '가장 저렴한 '}렌즈 ${G.won(lens.price)}${work} + ${T.name} ${G.won(fr)}부터. 검안비는 없습니다.${base}${known ? '' : ` 도수가 높으면 렌즈가 ${G.won(D.INDEX[3].price)}까지 올라갑니다.`}${blue}`];
    out.time = known ? [w.lead[0] ? `검안 30분, 안경은 ${w.lead[1]}` : '검안 30분, 안경은 그날 40분', w.lead[0] ? `${lens.n.toFixed(2)} 렌즈는 주문해서 받습니다.` : '가게에 있는 렌즈라 그날 나옵니다.'] : ['검안 30분', '가게에 있는 렌즈면 안경도 그날 40분이면 나옵니다.'];
    return out;
  }
  const put = (d, [a, t]) => { const b = document.createElement('b'), s = document.createElement('span'); b.textContent = a; s.textContent = t; d.replaceChildren(b, s); };
  // 예약 내용: 고른 시간에서 끝나는 때를 센다
  const clock = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  function memo() {
    if (!slot) return ['오실 시간을 골라 주십시오', '예약 없이 오셔도 됩니다.'];
    const m = Math.round(slot.h * 60), known = power != null && power !== 0, l = sums().lead;
    return [`${day(slot.d)} ${slot.t}`, `검안은 ${clock(m + 30)}쯤 끝납니다. ${known ? (l[0] ? `안경은 주문하고 ${l[1]} 걸립니다.` : `안경은 ${clock(m + 70)}쯤 나옵니다.`) : ''} ${val('wear') === 'never' ? '' : '쓰시던 안경을 가져오십시오.'}`.replace(/ +/g, ' ').trim()];
  }
  function slip() {
    const s = sums(); for (const k of ['lens', 'price', 'time']) put($('#s-' + k), s[k]);
    put($('#memo-t'), memo()); $('.who').hidden = $('.submit').hidden = $('#cal').hidden = !slot; $('#memo-when').textContent = slot ? '시간 바꾸기' : '시간 고르기';
    if (!$('#said').dataset.hot) $('#said').textContent = slot ? '가상의 가게라 예약이 접수되지는 않습니다.' : '';
    $('#clinic').hidden = !D.ASK.clinic.some((w) => val('blurry').includes(w));
  }
  const wide = () => { const h = $('#hours-n'), none = done && !val('hours'); h.placeholder = none ? '적지 않음' : '몇'; h.nextElementSibling.hidden = none; h.style.setProperty('--n', none ? 7 : val('hours') ? val('hours').length : 1.6); };
  form.addEventListener('input', () => { wide(); if (done) slip(); save(); });
  function text() {
    const s = sums(), pick = (n) => { const x = $(`[name=${n}]:checked`); return x ? $('b', x.nextElementSibling).textContent : '고르지 않음'; };
    return ['잘보이는집 검안 예약', memo()[0], val('who') && `성함: ${val('who')}`, D.SHOP.addr, `흐리게 보이는 것: ${val('blurry')}`, `안경: ${pick('wear')}`, `도수: ${power != null ? G.pw(power) : unknown ? '모르겠습니다' : '적지 않음'}`, `화면: ${val('hours') ? '하루 ' + val('hours') + '시간' : '적지 않음'}`, `테: ${pick('frame')}`, `예상 렌즈: ${s.lens[0]}`, `예상 가격: ${s.price[0]}`, `걸리는 시간: ${s.time[0]}`, '진단이 아니라 예상입니다.'].filter(Boolean).join('\n');
  }
  const say = (t) => { $('#said').dataset.hot = 1; $('#said').textContent = t; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!done || !slot) return; const t = text(); let ok = true;
    try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); $('.submit').focus(); }
    say(ok ? '복사했습니다. 가상의 가게라 예약이 접수되지는 않습니다.' : '복사하지 못했습니다. 화면을 캡처해 주십시오.');
  });
  // 달력 파일(.ics). 한국 시각을 세계시로 바꿔 적는다
  $('#cal').addEventListener('click', () => {
    if (!slot) return; const [y, mo, d] = slot.d.split('-').map(Number), z = (min) => new Date(Date.UTC(y, mo - 1, d, 0, slot.h * 60 - 540 + min)).toISOString().replace(/[-:]|\.\d+/g, '');
    const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//glasses//KO', 'BEGIN:VEVENT', `UID:${slot.d}-${slot.t.replace(':', '')}@glasses`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${z(0)}`, `DTEND:${z(30)}`, 'SUMMARY:잘보이는집 검안', `LOCATION:${D.SHOP.addr.replace(/,/g, '\\,')}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = 'jalboineunjip.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('달력 파일을 받았습니다. 열면 달력에 들어갑니다.');
  });
  /* 적던 값은 이 브라우저 창에만 남긴다. 다른 페이지에 다녀와도 그대로다 */
  const box2 = { get(k) { try { return JSON.parse(sessionStorage.getItem('jbj-' + k)); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem('jbj-' + k, JSON.stringify(v)); } catch { /* 저장을 막은 브라우저 */ } } };
  function save() { box2.set('home', { power, unknown, done, t: ['blurry', 'hours', 'who'].map((n) => form.elements[n].value), p: ['wear', 'frame'].map(val) }); if (slot) box2.set('slot', slot); }
  $('#to-lens').addEventListener('click', () => { const p = {}; if (power != null) Object.assign(p, { same: true, r: box2.get('quote') ? { sph: power } : { sph: power, cyl: null, axis: null } }); if (val('hours')) p.hours = +val('hours'); if (val('frame')) p.frame = val('frame'); box2.set('carry', { by: '접수표', patch: p }); });
  li[0].classList.add('cur');
  const was = box2.get('home'), s0 = box2.get('slot');
  if (s0 && G.slots(new Date(...s0.d.split('-').map((x, i) => x - (i === 1))), G.kst()).some((x) => x.t === s0.t && x.free)) { slot = s0; chosen(); }
  if (was) { ({ power, unknown } = was); if (power != null) { inp.value = G.pw(power); slide.value = power; } ['blurry', 'hours', 'who'].forEach((n, i) => { form.elements[n].value = was.t[i]; }); ['wear', 'frame'].forEach((n, i) => { const x = $(`#${n}-${was.p[i]}`); if (x) x.checked = true; }); }
  wide(); paint(); if (was && was.done) finish(true);
})();
