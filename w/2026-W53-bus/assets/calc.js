// 사람정류장 — 셈과 읽기. 브라우저(window.SJ 뒤에 싣는다)와 build.mjs 가 같이 쓴다. 바깥 호출 없음.
(function (g) {
  'use strict';
  const D = g.SJ, F = Object.fromEntries(D.FLEET.map((f) => [f.id, f])), P = Object.fromEntries(D.PLACES.map((p) => [p.id, p])), Z = Object.fromEntries(D.ZONES.map((z) => [z.id, z]));
  const DOW = '일월화수목금토', pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const day0 = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  // 다음 주 토요일(주는 월요일에 시작)
  const defDate = (now = new Date()) => { const d = day0(now); return ymd(addDays(d, -((d.getDay() + 6) % 7) + 12)); };
  const dateText = (s) => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`; };
  const dateNum = (s) => { const d = toDate(s); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
  const dowName = (s) => DOW[toDate(s).getDay()] + '요일';
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hm = (v) => { v = ((v % 1440) + 1440) % 1440; return pad(Math.floor(v / 60)) + ':' + pad(v % 60); };
  const shift = (t, d) => hm(mins(t) + d);
  const timeK = (t) => { const v = mins(t), h = Math.floor(v / 60); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${pad(v % 60)}`; };
  const timeS = (t) => { const v = mins(t); return `${Math.floor(v / 60)}:${pad(v % 60)}`; };
  // 받침에 따라 「로 · 으로」를 붙인다
  const ro = (w) => { const c = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (c === 0 || c === 8 ? '로' : '으로'); };
  const won = (n) => n.toLocaleString('ko-KR') + '원';
  const isHoliday = (s) => { const d = toDate(s); return d.getDay() === 0 || d.getDay() === 6 || D.HOLIDAYS.includes(s.slice(5)); };
  const isPeak = (s) => D.PEAK.includes(+s.slice(5, 7));

  // 인원 → 차종과 대수. 한 대에 다 타면 가장 작은 차, 넘으면 45인승 여러 대
  function pick(n, kind = 'auto') {
    let f, count;
    if (kind !== 'auto' && F[kind]) { f = F[kind]; count = Math.max(1, Math.ceil(n / f.seats)); } else { f = D.FLEET.find((x) => n <= x.seats); count = 1; if (!f) { f = F.big; count = Math.ceil(n / f.seats); } }
    return { kind: f.id, f, count, cap: f.seats * count, empty: f.seats * count - n };
  }
  const defaults = (now) => ({ trip: 'round', date: defDate(now), time: D.EX.time, back: '', nights: 0, zone: D.EX.zone, from: '', to: D.EX.to, n: D.EX.n, kind: 'auto', stops: 0, pickups: [], note: '', ok: false });

  // 견적. 줄마다 요금 기준 표의 어느 줄에서 나왔는지(rule)를 단다
  function est(q) {
    const p = pick(q.n, q.kind), f = p.f, c = p.count, place = P[q.to] || P[D.EX.to], zone = Z[q.zone] || Z.seoul, r100 = (v) => Math.round(v / 100) * 100;
    const one = q.trip === 'one', dist = one ? r100(place.km * f.rate * 1.5) : place.km * 2 * f.rate, core = (f.base + dist) * c, L = [];
    const x = c > 1 ? ` × ${c}대` : '';
    L.push({ rule: 'base', label: `기본 요금 ${f.name}${x}`, amount: f.base * c });
    L.push(one ? { rule: 'one', label: `편도 ${place.name} ${place.km}\u00a0km${x}`, amount: dist * c } : { rule: 'km', label: `거리 요금 ${place.name} 왕복 ${place.km * 2}\u00a0km${x}`, amount: dist * c });
    if (zone.add) L.push({ rule: 'zone', label: `출발 지역 ${zone.name}${x}`, amount: zone.add * c });
    if (isHoliday(q.date)) L.push({ rule: 'weekend', label: `주말 · 공휴일 10% (${dowName(q.date)})`, amount: r100(core * 0.1) });
    if (isPeak(q.date)) L.push({ rule: 'peak', label: `성수기 15% (${+q.date.slice(5, 7)}월)`, amount: r100(core * 0.15) });
    if (q.time < '06:00') L.push({ rule: 'early', label: `이른 출발 ${timeS(q.time)}${x}`, amount: 30000 * c });
    let over = 0;
    if (!one && !q.nights && q.back) { over = Math.max(0, Math.ceil((mins(q.back) - mins(q.time)) / 60 - 10)); if (over) L.push({ rule: 'over', label: `운행 시간 초과 ${over}시간${x}`, amount: 30000 * over * c }); }
    if (q.nights) L.push({ rule: 'night', label: `숙박 ${q.nights}박${x}`, amount: 120000 * q.nights * c });
    if (q.stops) L.push({ rule: 'stop', label: `타는 곳 추가 ${q.stops}곳${x}`, amount: 10000 * q.stops * c });
    return { ...p, place, zone, lines: L, total: L.reduce((a, b) => a + b.amount, 0), arrive: shift(q.time, -D.SITE.early), reach: shift(q.time, place.min), over };
  }
  // 평일 · 서울 출발 · 당일 왕복의 「부터」 값(만 원)
  const from10k = (kind, to) => Math.round((F[kind].base + P[to].km * 2 * F[kind].rate) / 10000);

  // 같은 인원을 태우는 세 가지 안
  function options(q) {
    const list = D.FLEET.map((f) => { const e = est({ ...q, kind: f.id }); return { kind: f.id, name: f.name, count: e.count, empty: e.empty, total: e.total, per: Math.round(e.total / q.n / 100) * 100, tags: [], why: '' }; });
    const min = (k) => list.reduce((a, b) => (b[k] < a[k] ? b : a));
    min('total').tags.push('가장 낮은 금액'); min('empty').tags.push('빈자리가 가장 적음');
    for (const o of list) {
      if (o.kind === 'lux') o.tags.push('자리가 가장 넓음');
      if (o.kind === 'mini' && o.count > 1) o.tags.push('좁은 길에 들어감');
      o.why = o.kind === 'lux' ? '한 줄에 세 자리, 앞뒤 96\u00a0cm입니다. 세 시간 넘는 길에 맞습니다.' : o.kind === 'mini' ? (o.count > 1 ? `${o.count}대로 나눠 탑니다. 타는 곳이 둘이거나 골목 안까지 들어가야 할 때 맞습니다.` : '폭 4\u00a0m 길까지 들어갑니다. 짐칸은 캐리어 10개입니다.') : (o.count > 1 ? `${o.count}대에 고르게 나눠 탑니다. 대마다 인솔자 한 분이 필요합니다.` : '한 사람당 금액이 가장 낮고 짐칸이 가장 큽니다.');
    }
    return list;
  }

  // 놓친 것 알림. fix.patch 는 그대로 견적 값에 덮어쓴다
  function alerts(q, now = new Date()) {
    const A = [], e = est(q), t0 = day0(now), d = toDate(q.date), left = Math.round((d - t0) / 864e5);
    if (left < 0) A.push({ id: 'past', hard: true, title: '지난 날짜', why: `${dateText(q.date)}은 이미 지났습니다.`, fix: { label: `다음 주 ${dowName(q.date)}로 바꾸기`, patch: { date: ymd(addDays(t0, ((d.getDay() - t0.getDay() + 7) % 7) + 7)) } } });
    else if (left < 2) A.push({ id: 'soon', hard: true, title: '출발까지 이틀이 안 남음', why: '온라인 견적은 출발 이틀 전까지 받습니다. 그 안쪽은 차고에 남은 차를 전화로 확인해야 합니다.', fix: { label: '상담 요청서 쓰기', act: 'handoff' } });
    if (q.kind !== 'auto' && e.empty >= e.f.seats && e.count > 1) A.push({ id: 'many', title: '차가 한 대 남음', why: `${q.n}명은 ${e.f.name} ${e.count - 1}대에 다 탑니다.`, fix: { label: '맞는 대수로 바꾸기', patch: { kind: 'auto' } } });
    if (q.kind !== 'auto' && pick(q.n).count === 1 && (e.count > 1 || e.empty > pick(q.n).empty + 10)) { const b = pick(q.n); A.push({ id: 'loose', title: `빈자리 ${e.empty}`, why: `${q.n}명은 ${b.f.name} ${b.count}대에 다 탑니다. 지금 고른 차는 자리가 ${e.empty}개 남습니다.`, fix: { label: `${ro(b.f.name)} 바꾸기`, patch: { kind: 'auto' } } }); }
    if (q.time < '06:00') A.push({ id: 'early', title: '이른 출발', why: `${timeS(q.time)} 출발이면 버스는 ${timeS(e.arrive)}에 도착합니다. 06:00 전 출발은 대당 30,000원이 붙습니다.`, fix: { label: '06:00 출발로 바꾸기', patch: { time: '06:00' } } });
    if (q.trip === 'round' && !q.nights && e.place.km * 2 > 600) A.push({ id: 'far', hard: true, title: '하루에 다녀오기 먼 거리', why: `${e.place.name} 왕복은 ${e.place.km * 2}\u00a0km입니다. 기사 한 명이 하루에 달릴 수 있는 거리는 600\u00a0km입니다.`, fix: { label: '1박 2일로 바꾸기', patch: { nights: 1, back: '' } } });
    if (q.trip === 'round' && !q.nights && q.back) {
      const need = mins(q.time) + e.place.min * 2 + 60;
      if (mins(q.back) < need) A.push({ id: 'back', hard: true, title: '돌아오는 시각이 너무 이름', why: `${e.place.name}까지 편도 ${e.place.min}분입니다. 한 시간만 머물러도 ${timeS(hm(need))}에 돌아옵니다.`, fix: { label: `${timeS(hm(need))}에 돌아오기`, patch: { back: hm(need) } } });
      else if (e.over) A.push({ id: 'over', title: `운행 시간 ${e.over}시간 초과`, why: `출발부터 돌아올 때까지 10시간을 넘기면 1시간마다 대당 30,000원이 붙습니다.`, fix: { label: `${timeS(shift(q.time, 600))}에 돌아오기`, patch: { back: shift(q.time, 600) } } });
    }
    if (e.count > 1) A.push({ id: 'lead', title: `인솔자 ${e.count}명`, why: `차가 ${e.count}대입니다. 대마다 명단을 든 인솔자 한 분을 정해 주십시오.`, fix: { label: '타는 곳별 인원 나누기', act: 'paste' } });
    if (isPeak(q.date)) A.push({ id: 'peak', title: '성수기', why: `${+q.date.slice(5, 7)}월은 차가 일찍 찹니다. 기본 요금과 거리 요금에 15%가 붙습니다.`, fix: { label: '요금 기준 보기', act: 'rule-peak' } });
    return A;
  }

  // 문장 읽기. 읽은 것은 hits, 못 읽은 낱말은 miss
  const KNUM = { 열: 10, 스무: 20, 스물: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60, 일흔: 70, 여든: 80, 아흔: 90 }, KONE = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9 };
  const STOP = /^(출발|출발해요|출발합니다|가요|갑니다|가려고|가려는데|가는데|버스|전세버스|대절|견적|부탁|부탁드립니다|드립니다|해주세요|해 주세요|주세요|좀|요|저희|우리|인원|인데요|입니다|이에요|예요|하고|그리고|에서|까지|으로|로|에|은|는|이|가|을|를|쯤|정도|약|총|모두|얼마|얼마예요|얼마인가요|인가요|되나요|알려|알려주세요|타고|타요|탑니다|갈|건데|가격|요금|비용|일정|예정|앞|역)$/;
  function parse(text, now = new Date()) {
    let s = ' ' + String(text).replace(/[,.!?~]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    const q = {}, hits = [], t0 = day0(now);
    const eat = (m) => { s = s.slice(0, m.index) + ' § ' + s.slice(m.index + m[0].length); };
    const hit = (k, label) => hits.push({ k, label });
    let m;
    if ((m = s.match(/(\d)\s*박\s*(?:\d\s*일)?/))) { q.nights = +m[1]; q.trip = 'round'; hit('nights', `${m[1]}박 ${+m[1] + 1}일`); eat(m); }
    else if ((m = s.match(/당일(치기)?/))) { q.nights = 0; hit('nights', '당일'); eat(m); }
    if ((m = s.match(/왕복|편도/))) { q.trip = m[0] === '편도' ? 'one' : 'round'; if (q.trip === 'one') q.nights = 0; hit('trip', m[0]); eat(m); }
    if ((m = s.match(/(45|28|25)\s*인승|우등|미니\s*버스|미니|대형/))) { q.kind = /45|대형/.test(m[0]) ? 'big' : /28|우등/.test(m[0]) ? 'lux' : 'mini'; hit('kind', F[q.kind].name); eat(m); }
    // 날
    if ((m = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)) || (m = s.match(/(\d{1,2})\/(\d{1,2})(?!\d)/))) { let d = new Date(t0.getFullYear(), +m[1] - 1, +m[2]); if (d < addDays(t0, -30)) d = new Date(t0.getFullYear() + 1, +m[1] - 1, +m[2]); q.date = ymd(d); eat(m); }
    else if ((m = s.match(/(다다음\s*주|다음\s*주|이번\s*주)?\s*([월화수목금토일])요일/))) { const w = '월화수목금토일'.indexOf(m[2]), mon = addDays(t0, -((t0.getDay() + 6) % 7)); let d; if (m[1]) d = addDays(mon, w + (/다다음/.test(m[1]) ? 14 : /다음/.test(m[1]) ? 7 : 0)); else { d = addDays(mon, w); if (d <= t0) d = addDays(d, 7); } q.date = ymd(d); eat(m); }
    else if ((m = s.match(/오늘|내일|모레/))) { q.date = ymd(addDays(t0, { 오늘: 0, 내일: 1, 모레: 2 }[m[0]])); eat(m); }
    if (q.date) hit('date', dateText(q.date));
    // 시각. 「복귀 · 돌아」가 붙은 것은 돌아오는 시각
    const T = /(오전|오후|아침|저녁|밤|새벽|낮)?\s*(\d{1,2})\s*(?:시\s*(반|(\d{1,2})\s*분)?|:(\d{2}))(?:\s*(?:에|쯤))?/;
    for (let i = 0; i < 2 && (m = s.match(T)); i++) {
      let h = +m[2]; const mi = m[3] === '반' ? 30 : +(m[4] || m[5] || 0);
      const near = s.slice(Math.max(0, m.index - 8), m.index + m[0].length + 8), mark = /복귀|돌아|귀경|해산/.test(near), isBack = (mark || q.time !== undefined) && q.back === undefined;
      if (/오후|저녁|밤/.test(m[1] || '') && h < 12) h += 12; else if (!m[1] && isBack && h < 12 && (q.time ? h * 60 + mi <= mins(q.time) : h <= 9)) h += 12;
      if (h > 23 || mi > 59) { eat(m); continue; }
      const v = pad(h) + ':' + pad(mi);
      if (isBack) { q.back = v; hit('back', `돌아오는 시각 ${timeK(v)}`); } else if (q.time === undefined) { q.time = v; hit('time', `출발 ${timeK(v)}`); }
      eat(m);
    }
    s = s.replace(/복귀|돌아오는|돌아와요|돌아옵니다|귀경/g, ' ');
    // 인원
    if ((m = s.match(/(\d{1,3})\s*(?:명|사람|인(?!승|천))/))) { q.n = +m[1]; eat(m); }
    else if ((m = s.match(/(열|스무|스물|서른|마흔|쉰|예순|일흔|여든|아흔)\s*(한|두|세|네|다섯|여섯|일곱|여덟|아홉)?\s*(?:명|사람)/))) { q.n = KNUM[m[1]] + (KONE[m[2]] || 0); eat(m); }
    if (q.n) hit('n', `${q.n}명`);
    // 가는 곳 · 타는 곳. 조사로 가르고, 조사가 없으면 목록으로 가른다
    const words = [];
    for (const p of D.PLACES) for (const w of [p.name, ...p.alias]) words.push({ w, place: p.id });
    for (const z of D.ZONES) for (const w of z.keys) { const o = words.find((x) => x.w === w); if (o) o.zone = z.id; else words.push({ w, zone: z.id }); }
    words.sort((a, b) => b.w.length - a.w.length);
    const found = [];
    for (const o of words) {
      const re = new RegExp(o.w.replace(/\s/g, '\\s*') + '(역|시청|터미널)?\\s*(\\d+번\\s*출구)?\\s*(에서|부터|출발|앞에서|앞|까지|으로|로(?=\\s)|행|가는|도착|에(?=\\s))?');
      if ((m = s.match(re))) { found.push({ ...o, raw: (o.w + (m[1] || '') + (m[2] ? ' ' + m[2] : '')).trim(), role: /에서|부터|출발|앞/.test(m[3] || '') ? 'from' : /까지|으로|로|행|가는|도착/.test(m[3] || '') ? 'to' : m[3] === '에' ? 'to' : '', at: m.index }); eat(m); }
    }
    found.sort((a, b) => a.at - b.at);
    const setFrom = (o) => { q.zone = o.zone; q.from = o.raw; hit('zone', `타는 곳 ${o.raw} (${Z[o.zone].name})`); }, setTo = (o) => { q.to = o.place; hit('to', `가는 곳 ${P[o.place].name}`); };
    const miss = [];
    const same = (o) => (o.zone && o.zone === q.zone) || (o.place && o.place === q.to);
    for (const o of found.filter((x) => x.role === 'from')) { if (o.zone && !q.zone) setFrom(o); else if (!same(o)) miss.push(o.raw); }
    for (const o of found.filter((x) => x.role === 'to')) { if (o.place && !q.to) setTo(o); else if (!same(o)) miss.push(o.raw + (o.place ? '' : ' (가는 곳 표에 없음)')); }
    for (const o of found.filter((x) => !x.role)) { if (o.place && !o.zone && !q.to) setTo(o); else if (o.zone && !o.place && !q.zone) setFrom(o); else if (o.place && !q.to && q.zone) setTo(o); else if (o.zone && !q.zone) setFrom(o); else if (o.place && !q.to) setTo(o); else if (!same(o)) miss.push(o.raw); }
    for (const w of s.split(/\s+/)) { const t = w.replace(/(에서|까지|으로|이요|인데요|입니다)$/, ''); if (t && t !== '§' && !STOP.test(t) && !STOP.test(w) && t.length > 1 && !/^\d+$/.test(t)) miss.push(t); }
    return { q, hits, miss };
  }

  // 위에서 본 좌석표. 앞이 오른쪽, 운전석은 위(차의 왼쪽), 타는 문은 아래(차의 오른쪽). 1 = 1cm
  const LAY = { big: { len: 1200, wid: 256, rows: 10, top: 2, bot: 2, back: 5, x0: 70, x1: 1000 }, lux: { len: 1200, wid: 256, rows: 8, top: 2, bot: 1, back: 4, x0: 70, x1: 1000 }, mini: { len: 720, wid: 216, rows: 5, top: 2, bot: 2, back: 4, x0: 60, x1: 560 } };
  function plan(kind, filled, idx = 0) {
    const L = LAY[kind], pad2 = 16, sw = kind === 'lux' ? 80 : 62, sh = kind === 'lux' ? 50 : kind === 'mini' ? 38 : 42, pitch = (L.x1 - L.x0) / (L.rows + 1), seats = [], bh = (L.wid - pad2 * 2 - (L.back - 1) * 5) / L.back;
    for (let r = L.rows - 1; r >= 0; r--) { const x = L.x0 + pitch * (L.rows - r) + (pitch - sw) / 2; for (let i = 0; i < L.top; i++) seats.push({ x, y: pad2 + i * (sh + 5), w: sw, h: sh, row: r }); for (let i = 0; i < L.bot; i++) seats.push({ x, y: L.wid - pad2 - sh - i * (sh + 5), w: sw, h: sh, row: r }); }
    for (let i = 0; i < L.back; i++) seats.push({ x: L.x0 - 10, y: pad2 + i * (bh + 5), w: pitch - 4, h: bh, row: L.rows });
    seats.sort((a, b) => a.row - b.row || a.y - b.y);
    const s = seats.map((t, i) => `<rect class="${i < filled ? 'on' : 'off'}" x="${t.x.toFixed(1)}" y="${t.y.toFixed(1)}" width="${t.w.toFixed(1)}" height="${t.h.toFixed(1)}" rx="9"/>`).join(''), fx = L.x1 + 30;
    return `<svg class="plan plan-${kind}" viewBox="-6 -6 ${L.len + 12} ${L.wid + 12}" role="img" aria-label="${F[kind].name} 좌석표${idx ? ' ' + idx + '호차' : ''}, 손님 ${filled}명"><path class="shell" d="M26 0H${L.len - 70}Q${L.len} 0 ${L.len} 70V${L.wid - 70}Q${L.len} ${L.wid} ${L.len - 70} ${L.wid}H26Q0 ${L.wid} 0 ${L.wid - 26}V26Q0 0 26 0Z"/><path class="door" d="M${fx + 10} ${L.wid}h${kind === 'mini' ? 70 : 86}"/><rect class="drv" x="${fx + 34}" y="${pad2 + 4}" width="${sw - 8}" height="${sh}" rx="9"/><circle class="wheel" cx="${fx + 100}" cy="${pad2 + 4 + sh / 2}" r="15"/>${s}</svg>`;
  }
  // 여러 대면 고르게 나눠 태운다
  const plans = (kind, count, n) => { let left = n; const each = Math.ceil(n / count); return Array.from({ length: count }, (_, i) => { const m = Math.min(left, each, F[kind].seats); left -= m; return plan(kind, m, count > 1 ? i + 1 : 0); }).join(''); };

  g.SJC = { F, P, Z, ro, plan, plans, pick, est, from10k, options, alerts, parse, defaults, defDate, dateText, dateNum, dowName, timeK, timeS, shift, mins, hm, won, isHoliday, isPeak };
})(globalThis);
