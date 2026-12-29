// 정오도시락 — 날짜 · 마감 · 금액 · 문장 읽기 규칙. build.mjs 와 화면이 같은 파일을 쓴다.
(function (g) {
  'use strict';
  const D = g.JO;
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const M = Object.fromEntries(D.MENUS.map((m) => [m.id, m]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const won = (n) => num(n) + '원';
  const pad = (n) => String(n).padStart(2, '0');
  const hm = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const T = (iso) => new Date(iso + 'T00:00:00Z');
  const iso = (d) => d.toISOString().slice(0, 10);
  const add = (s, n) => { const d = T(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const dow = (s) => T(s).getUTCDay();
  const md = (s) => `${+s.slice(5, 7)}월 ${+s.slice(8)}일 (${WD[dow(s)]})`;
  const today = D.NOW.date, nowMin = D.NOW.hour * 60 + D.NOW.min;
  const closed = (s) => (D.HOLIDAYS[s] ? D.HOLIDAYS[s] : dow(s) === 0 ? '일요일' : '');
  const back = (s, n) => { let d = s; while (n > 0) { d = add(d, -1); if (!closed(d)) n--; } return d; };
  const lead = (m, qty) => Math.max(m.lead, qty >= 100 ? 3 : 0);
  // 배달일과 준비 일수로 마감일을 구한다
  const deadline = (date, n) => back(date, n);
  const passed = (dl) => dl < today || (dl === today && nowMin >= D.CUT * 60);
  const canDeliver = (date, n) => !closed(date) && date > today && !passed(deadline(date, n));
  const firstDay = (n) => { let d = add(today, 1); while (!canDeliver(d, n)) d = add(d, 1); return d; };
  const LAST = add(today, 60);
  const zoneOf = (gu) => D.ZONES.find((z) => z.gu.includes(gu)) || null;
  // 뺄 재료가 들어 있는지. 생선은 표시 대상 19가지에 없어 also 에 따로 적는다
  const has = (m, a) => m.al.includes(a) || (m.also || []).includes(a);
  const fee = (id) => D.FEES.find((f) => f.id === id).price;
  const blank = () => ({ items: {}, date: '', time: 0, gu: '', avoid: [], budget: 0, stairs: false, reuse: false, label: false, regular: false, swaps: [], confirmed: false });
  const entries = (o) => Object.entries(o.items).filter(([id, q]) => M[id] && q > 0).map(([id, q]) => ({ m: M[id], q }));

  function quote(o) {
    const it = entries(o), qty = it.reduce((s, x) => s + x.q, 0), food = it.reduce((s, x) => s + x.q * x.m.price, 0);
    const rows = it.map((x) => ({ t: `${x.m.name} ${num(x.q)}개`, v: x.m.price * x.q, ref: ['menu/' + x.m.id, 'spec'] }));
    const rate = Math.max(o.regular ? 7 : 0, qty >= 100 ? 5 : 0), off = Math.round(food * rate / 100);
    if (off) rows.push({ t: `할인 ${rate}% (${rate === 7 ? '정기 납품' : '100개 이상'})`, v: -off, ref: ['guide', rate === 7 ? 'fee-regular' : 'fee-bulk'] });
    const z = zoneOf(o.gu);
    if (z && qty) { const f = z.free && food - off >= z.free ? 0 : z.fee; rows.push({ t: `배달비 ${o.gu}${f ? '' : ` (${num(z.free / 10000)}만 원 이상)`}`, v: f, ref: ['delivery', 'zone-' + z.id] }); }
    if (qty && o.time && o.time < 540) rows.push({ t: '이른 배달', v: fee('early'), ref: ['guide', 'fee-early'] });
    if (qty && o.date && dow(o.date) === 6) rows.push({ t: '토요일 배달', v: fee('sat'), ref: ['guide', 'fee-sat'] });
    if (qty && o.stairs) rows.push({ t: '계단 운반', v: fee('stairs'), ref: ['guide', 'fee-stairs'] });
    const rq = it.filter((x) => x.m.group !== 'cater' && !x.m.reuse).reduce((s, x) => s + x.q, 0);
    if (rq && o.reuse) rows.push({ t: `다회용기 ${num(rq)}개`, v: rq * fee('reuse'), ref: ['guide', 'fee-reuse'] });
    if (qty && o.label) rows.push({ t: `이름 스티커 ${num(qty)}개`, v: qty * fee('label'), ref: ['guide', 'fee-label'] });
    const n = it.length ? Math.max(...it.map((x) => x.m.lead), qty >= 100 ? 3 : 0) : 1;
    return { rows, qty, food, off, total: rows.reduce((s, r) => s + r.v, 0), lead: n, deadline: o.date ? deadline(o.date, n) : '' };
  }

  // 이상 알림. fix: [버튼, 바꿀 값]
  function alerts(o) {
    const q = quote(o), out = [], it = entries(o);
    if (o.date) {
      if (closed(o.date)) { let d = o.date; do d = add(d, 1); while (!canDeliver(d, q.lead)); out.push({ id: 'closed', t: `휴무일: ${md(o.date)}`, why: `이유: ${closed(o.date)}`, fix: [`${md(d)} 적용`, { date: d }], ref: ['guide', 'deadline'] }); }
      else if (!canDeliver(o.date, q.lead)) { const d = firstDay(q.lead); out.push({ id: 'late', t: '주문 마감이 지났습니다', why: `마감: ${md(q.deadline)} 15:00 (${q.lead}영업일 전)`, fix: [`${md(d)} 적용`, { date: d }], ref: ['guide', 'deadline'] }); }
    }
    for (const x of it) if (x.q < x.m.min) out.push({ id: 'min-' + x.m.id, t: `최소 수량 미달: ${x.m.name}`, why: `지금 ${x.q}개 · 최소 ${x.m.min}개`, fix: [`${x.m.min}개 적용`, { items: { ...o.items, [x.m.id]: x.m.min } }], ref: ['menu/' + x.m.id, 'spec'] });
    const z = zoneOf(o.gu);
    if (z && o.time && (o.time < z.from || o.time > z.to)) { const t = o.time < z.from ? z.from : z.to; out.push({ id: 'time', t: `배달 시각 밖: ${o.gu} ${hm(o.time)}`, why: `배달 시각: ${hm(z.from)}~${hm(z.to)}`, fix: [`${hm(t)} 적용`, { time: t }], ref: ['delivery', 'zone-' + z.id] }); }
    for (const x of it) {
      const hit = o.avoid.filter((a) => has(x.m, a));
      if (!hit.length) continue;
      const items = { ...o.items };
      delete items[x.m.id];
      const alt = D.MENUS.filter((m) => m.group === x.m.group && !o.avoid.some((a) => has(m, a)) && x.q >= m.min && !items[m.id]).sort((a, b) => Math.abs(a.price - x.m.price) - Math.abs(b.price - x.m.price))[0];
      if (alt) items[alt.id] = x.q;
      out.push({ id: 'al-' + x.m.id, t: `뺄 재료 포함: ${x.m.name}`, why: `들어 있는 재료: ${hit.join(' · ')}`, fix: [alt ? `${alt.name} ${x.q}개로 교체` : '이 메뉴 빼기', { items }], ref: ['allergy', 'row-' + x.m.id] });
    }
    const sw = (o.swaps || []).reduce((n, x) => n + x.qty, 0);
    if (sw > 3) out.push({ id: 'swap', t: '재료를 뺄 수 있는 수를 넘었습니다', why: `지금 ${sw}개 · 한 주문에 3개까지`, fix: ['재료 빼기 요청 지우기', { swaps: [] }], ref: ['guide', 'faq'] });
    if (o.budget && q.qty) { const per = q.food / q.qty; if (per > o.budget) out.push({ id: 'budget', t: '1인 예산을 넘었습니다', why: `지금 1인 ${won(per)} · 예산 ${won(o.budget)}`, fix: ['예산 지우기', { budget: 0 }], ref: null }); }
    return out;
  }

  const SEA = ['고등어', '게', '새우', '오징어', '조개류', '생선'];
  const KW = [[SEA, /해산물|어패류|해물/], [['생선', '고등어'], /생선|연어|장어|(^|\s)회(\s|$)/], [['게', '새우'], /갑각/], [['땅콩', '호두', '잣'], /견과/], ['돼지고기', /돼지|제육|(^|\s)햄/], ['닭고기', /닭|치킨/], ['쇠고기', /소고기|쇠고기/], ['새우', /새우/], ['알류', /달걀|계란|알류/], ['우유', /우유|유제품|치즈|유당/], ['밀', /밀가루|글루텐|(^|\s)밀(\s|·|,|$)/], ['대두', /대두|(^|[^땅])콩/], ['토마토', /토마토/], ['땅콩', /땅콩/], ['호두', /호두/], ['잣', /(^|\s)잣/], ['메밀', /메밀/], ['고등어', /고등어/], ['게', /(^|\s)게(\s|,|$)/], ['오징어', /오징어/], ['조개류', /조개|굴|전복|홍합/], ['복숭아', /복숭아/]];
  const inKW = (seg) => [...new Set(KW.filter(([, re]) => re.test(' ' + seg + ' ')).flatMap(([k]) => k))];
  const NAME = { jeyuk: /제육/, dakdari: /닭다리/, dwaeji: /돼지구이|나무\s*도시락|나무\s*상자/, yubu: /유부/, bibim: /비빔밥/, katsu: /치킨가스\s*덮밥|덮밥.*치킨/, jangeo: /장어/, yeoneo: /연어/, sandwich: /샌드위치/, fruit: /과일/, finger: /한입|버거|브루스케타|핑거/, buffet: /뷔페/ };
  const menuIn = (t) => { const x = t.replace(/\s/g, ''); return D.MENUS.find((m) => x.includes(m.name.replace(/\s/g, ''))) || D.MENUS.find((m) => NAME[m.id].test(t)); };
  /* 한글로 쓴 수 → 숫자: 「서른명」「열두 시」「이만 원」「백 명」 */
  const TEN = { 열: 10, 스물: 20, 스무: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60, 일흔: 70, 여든: 80, 아흔: 90 }, ONE = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9 }, SINO = '일이삼사오육칠팔구';
  const korNum = (t) => t
    .replace(/정오/g, ' 12시 ')
    .replace(/(^|\s)(백)?\s?(열|스물|스무|서른|마흔|쉰|예순|일흔|여든|아흔)?\s?(하나|한|둘|두|셋|세|넷|네|다섯|여섯|일곱|여덟|아홉)?\s*(명|분|개|인분|시)(?=[\s,은는이가을를에정반쯤용]|$)/g, (m, sp, h, a, b, u) => (h || a || b ? `${sp}${(h ? 100 : 0) + (TEN[a] || 0) + (ONE[b] || 0)}${u}` : m))
    .replace(/(^|\s)([일이삼사오육칠팔구])?(백)?([일이삼사오육칠팔구])?(십)?\s*(명|인분|개)(?=[\s,은는이가을를에정쯤용]|$)/g, (m, sp, a, h, b, t, u) => (h || t ? `${sp}${h ? (a ? SINO.indexOf(a) + 1 : 1) * 100 + (t ? (b ? SINO.indexOf(b) + 1 : 1) * 10 : 0) : (a ? SINO.indexOf(a) + 1 : 1) * 10}${u}` : m))
    .replace(/(^|\s)([일이삼사오육칠팔구])만(?=\s*[\d일이삼사오육칠팔구천원])/g, (m, sp, a) => `${sp}${SINO.indexOf(a) + 1}만`)
    .replace(/(^|\s)만(?=\s*([\d일이삼사오육칠팔구]\s*천)?\s*원)/g, (m, sp) => `${sp}1만`)
    .replace(/(\d만\s*)([일이삼사오육칠팔구])(?=\s*천)/g, (m, a, b) => a + (SINO.indexOf(b) + 1));
  // 문장 → 조건. 읽지 못한 뺄 재료(unk)와 구역 밖 지역(out)은 추천하기 전에 되묻는다
  function parse(text) {
    let s = ' ' + korNum(' ' + String(text || '').trim()) + ' ';
    const n = { chips: [], miss: [], avoid: [], unk: [] };
    const take = (re, f) => { const m = s.match(re); if (m && f(m) !== false) { s = s.replace(m[0], ' '); return true; } return false; };
    /* 채식 · 맵기 */
    take(/(?:채식|비건|베지테리언)[가-힣]*\s*(\d+)?\s*(명|분|개|인분)?\s*(포함)?/, (m) => { n.veg = m[1] ? +m[1] : -1; });
    take(/(?:안\s*매운|맵지\s*않은|안\s*맵게|덜\s*매운)\s*(거|것|걸로|메뉴)?/, () => { n.mild = true; }) || take(/(?:매운|맵고?)\s*(거|것|음식|메뉴)?\s*(은|는|을|를)?\s*(빼고|빼|제외|없이|말고|못\s*먹)[가-힣]*/, () => { n.mild = true; });
    /* 뺄 재료: 「돼지고기 새우 빼고」 */
    for (let k = 0; k < 3; k++) {
      const m = s.match(/(빼고|빼|제외|없이|없는|말고|알레르기|알러지|못\s*먹)[가-힣]*/);
      if (!m) break;
      const words = s.slice(0, m.index).trim().split(/[\s·]+|,(?!\d{3})/).filter(Boolean), got = [];
      while (words.length && got.length < 8) { const w = words.at(-1); if (inKW(w.replace(/(은|는|을|를|이랑|랑|하고|과|와|이|가)$/, '')).length || /^(이랑|하고|및|고기|류|들어간|거|것|음식|재료)$/.test(w)) got.unshift(words.pop()); else break; }
      const hit = inKW(got.join(' ').replace(/(은|는|을|를|이랑|랑|하고|과|와)(?=\s|$)/g, ' '));
      let end = m.index + m[0].length;
      if (hit.length) n.avoid = [...new Set([...n.avoid, ...hit])];
      else { const post = s.slice(end).match(/^\s*[:은는이가]?\s*([가-힣]+)/), ph = post && inKW(post[1]); if (ph && ph.length) { n.avoid = [...new Set([...n.avoid, ...ph])]; end += post[0].length; } else { const w = words.pop(); n.unk.push(w && !/\d/.test(w) ? w.replace(/(은|는|을|를|이|가)$/, '') : '재료 이름 없음'); } }
      s = ' ' + words.join(' ') + ' ' + s.slice(end) + ' ';
    }
    take(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/, (m) => { const y = +m[1] >= 12 ? 2026 : 2027; n.date = `${y}-${pad(m[1])}-${pad(m[2])}`; }) ||
      take(/(\d{1,2})\/(\d{1,2})/, (m) => { const y = +m[1] >= 12 ? 2026 : 2027; n.date = `${y}-${pad(m[1])}-${pad(m[2])}`; }) ||
      take(/모레|내일|오늘/, (m) => { n.date = add(today, { 오늘: 0, 내일: 1, 모레: 2 }[m[0]]); }) ||
      take(/(다음\s*주|이번\s*주)?\s*([월화수목금토일])요일/, (m) => { const w = WD.indexOf(m[2]); let d = add(today, 1); if (m[1] && /다음/.test(m[1])) { d = add(today, 8 - dow(today)); } while (dow(d) !== w) d = add(d, 1); n.date = d; });
    if (n.date && isNaN(T(n.date))) delete n.date;
    take(/(오전|오후|아침|점심|저녁|낮)?\s*(\d{1,2})\s*(?:시\s*(반|\d{1,2}\s*분)?|:\s*(\d{2}))\s*(정각)?/, (m) => { let h = +m[2]; const mi = m[3] === '반' ? 30 : parseInt(m[3] || m[4] || 0, 10); if (/오후|저녁/.test(m[1] || '') && h < 12) h += 12; else if (!m[1] && h >= 1 && h <= 6) h += 12; else if (/점심|낮/.test(m[1] || '') && h < 6) h += 12; if (h > 23 || mi > 59) return false; n.time = h * 60 + mi; }) ||
      take(/점심/, () => { n.time = 720; }) || take(/아침/, () => { n.time = 480; }) || take(/저녁/, () => { n.time = 1080; });
    /* 인원이 여럿 적혀 있으면 가장 큰 수를 전체로 본다: 「3명 포함 20명」 */
    const CNT = /(\d[\d,]*)\s*(명|인분|인(?!당)|개|분)\s*(포함)?/g, cnt = [...s.matchAll(CNT)].filter((m) => !(m[1] === '1' && m[2] === '인')).map((m) => +m[1].replace(/,/g, ''));
    if (cnt.length) { n.qty = Math.max(...cnt); s = s.replace(CNT, (m, a, u) => (a === '1' && u === '인' ? m : ' ')); }
    take(/(?:1인|인당|1인당|한\s*사람)?\s*(\d+(?:\.\d+)?)\s*만\s*(\d)?\s*천?\s*원?\s*(대|이하|이내|안쪽|아래|밑|안|까지|정도|미만)?(으로|에서|로)?/, (m) => { const b = +m[1] * 10000 + (m[2] ? +m[2] * 1000 : 0); n.budget = m[3] === '대' ? b + 9900 : b; }) ||
      take(/(?:1인|인당)?\s*(\d{1,3}),?(\d{3})\s*원\s*(이하|이내|안쪽|아래|밑|안|까지|정도|미만)?(으로|에서|로)?/, (m) => { n.budget = +(m[1] + m[2]); }) ||
      take(/(\d)\s*천\s*원/, (m) => { n.budget = +m[1] * 1000; });
    const mn = menuIn(s); if (mn) n.menu = mn.id;
    for (const gu of D.ZONES.flatMap((z) => z.gu)) { const b = gu.replace(/[구시]$/, ''); const re = new RegExp(b.length > 1 ? `(^|\\s)${b}(?:구|시)?(?:청|역)?(?:에서|으로|로|에)?(?=[\\s,·]|$)` : `(^|\\s)${gu}`); if (take(re, () => { n.gu = gu; })) break; }
    if (!n.gu) for (const [gu, names] of Object.entries(D.PLACES)) { const w = names.find((x) => take(new RegExp(`(^|\\s)${x}(?:역|동|로|사거리|입구)?(?:\\d+번\\s*출구)?(?:에서|으로|로|에|쪽)?(?=[\\s,·]|$)`), () => { n.gu = gu; })); if (w) break; }
    if (!n.gu) for (const x of D.OUTSIDE) if (take(new RegExp(`(^|\\s)${x}(?:시|역|동)?(?:에서|으로|로|에|쪽)?(?=[\\s,·]|$)`), () => { n.out = x; })) break;
    take(/회의|미팅|워크숍|워크샵|세미나|교육/, () => { n.use = 'meeting'; }) || take(/행사|파티|송년회|신년회|개업|체육대회/, () => { n.use = 'event'; }) || take(/현장|공사|촬영|야근/, () => { n.use = 'site'; });
    take(/도시락/, () => { n.group = 'box'; }) || take(/덮밥|비빔밥|샐러드|볼(?=\s)/, () => { n.group = 'bowl'; }) || take(/샌드위치|간식|다과|과일/, () => { n.group = 'snack'; }) || take(/뷔페|케이터링|핑거푸드|한입/, () => { n.group = 'cater'; });
    n.miss = s.split(/[\s,·.?!]+/).map((w) => w.replace(/^(에서|에|으로|로|을|를|은|는|이|가|쯤|정도|까지|짜리|용|있음|있는데|있는|이고|하고|주세요|부탁|부탁해요|필요|필요해요|필요합니다|배달|주문|안으로|안에|재료|포함|정각|걸로|거)+$/, '')).filter((w) => w && !/^(배달|주문|추천|추천해|좀|해줘|해주세요|주세요|원|인당|1인|구|시|고|메뉴|사람|있|있어요|포함|전체|총|정각)$/.test(w));
    n.chips = chipsOf(n);
    return n;
  }
  function chipsOf(n) {
    const c = [];
    if (n.date) c.push(['date', md(n.date)]);
    if (n.time) c.push(['time', hm(n.time)]);
    if (n.gu) c.push(['gu', n.gu]);
    if (n.qty) c.push(['qty', num(n.qty) + '명']);
    if (n.use) c.push(['use', D.USES[n.use]]);
    if (n.group) c.push(['group', D.GROUPS[n.group]]);
    if (n.budget) c.push(['budget', `1인 ${won(n.budget)} 이하`]);
    if (n.avoid && n.avoid.length) c.push(['avoid', `${n.avoid.length >= SEA.length && SEA.every((x) => n.avoid.includes(x)) ? ['해산물', ...n.avoid.filter((x) => !SEA.includes(x))].join(' · ') : n.avoid.join(' · ')} 제외`]);
    if (n.mild) c.push(['mild', '매운 메뉴 제외']);
    if (n.veg) c.push(['veg', n.veg > 0 ? `채식 ${n.veg}명` : '채식']);
    return c;
  }
  // 채식 안내. 재료 빼기는 한 주문에 3개까지라 그 이상은 사람이 답한다
  const vegNote = (n) => !n.veg ? '' : n.veg > 0 && n.veg <= 3 ? `채식 ${n.veg}명: 나물 비빔밥에서 달걀과 김치를 빼면 채식입니다. 비빔밥은 10개부터입니다.` : '채식 3명까지는 나물 비빔밥에서 달걀과 김치를 빼 드립니다. 더 많으면 상담 요청서로 알려 주세요.';
  // 추천하기 전에 되물을 것. 알레르기와 배달 구역은 짐작하지 않는다
  function askBack(n) {
    if (n.unk && n.unk.length) return { k: 'unk', t: n.unk[0] === '재료 이름 없음' ? '빼야 할 재료가 무엇인가요?' : `「${n.unk[0]}」은(는) 재료 이름으로 읽지 못했습니다.`, why: '알레르기는 짐작하지 않습니다. 빼야 할 재료를 골라 주세요.', avoid: ['새우', '돼지고기', '알류', '우유', '밀', '생선'] };
    if (n.out) return { k: 'out', t: `${n.out}: 배달 구역 밖입니다.`, why: '서울 25개 구와 성남 · 하남 · 구리까지 갑니다. 성동구 조리장에서 직접 받으시면 배달비가 없습니다.' };
    return null;
  }
  // 조건 → 서로 다른 세 가지 안
  function options(n) {
    const qty = n.qty || 20;
    const base = { ...blank(), date: n.date || '', time: n.time || 720, gu: n.gu || '', avoid: n.avoid || [], budget: n.budget || 0 };
    let list = D.MENUS.filter((m) => qty >= m.min && !base.avoid.some((a) => has(m, a)) && (!n.mild || !m.spicy) && (!n.group || m.group === n.group) && (n.group || m.group !== 'snack') && (!n.use || m.use.includes(n.use)) && (!n.budget || m.price <= n.budget));
    // 고른 날에 배달할 수 없으면 다음으로 가능한 날로 옮긴다
    let moved = null;
    if (base.date) {
      const ok = list.filter((m) => canDeliver(base.date, lead(m, qty)));
      if (ok.length) list = ok;
      else if (list.length) {
        let d = base.date > today ? base.date : add(today, 1);
        while (!list.some((m) => canDeliver(d, lead(m, qty)))) d = add(d, 1);
        moved = { from: base.date, to: d, why: closed(base.date) ? `휴무 (${closed(base.date)})` : '주문 마감 지남' };
        base.date = d;
        list = list.filter((m) => canDeliver(d, lead(m, qty)));
      }
    }
    const mk = (m, label, why) => { const o = { ...base, date: base.date || firstDay(lead(m, qty)), items: { [m.id]: qty } }; const q = quote(o); return { id: m.id, label, why, order: o, total: q.total, per: Math.round(q.total / qty), deadline: q.deadline, qty }; };
    const out = [], used = new Set();
    const pick = (arr, label, why) => { const i = arr.findIndex((x) => !used.has(x.id)); if (i < 0) return; const m = arr[i]; used.add(m.id); out.push(mk(m, i ? `남은 메뉴 중 ${label}` : label, why(m))); };
    if (n.menu) pick(list.filter((m) => m.id === n.menu), '말씀하신 메뉴', (m) => `1개 ${won(m.price)}`);
    if (n.veg) pick(list.filter((m) => m.veg), '채식으로 바꿀 수 있음', () => '달걀과 김치를 빼면 채식');
    pick([...list].sort((a, b) => a.price - b.price), '가장 낮은 금액', (m) => `1개 ${won(m.price)}`);
    if (n.budget) pick([...list].sort((a, b) => b.price - a.price), '예산에 가장 가까움', (m) => `예산보다 1인 ${won(n.budget - m.price)} 낮음`);
    else pick([...list].sort((a, b) => a.kcal - b.kcal), '열량이 가장 낮음', (m) => `${m.kcal}kcal`);
    if (!base.avoid.length) pick([...list].sort((a, b) => b.kcal - a.kcal), '가장 든든함', (m) => `${m.kcal}kcal · ${m.g}g`);
    pick([...list].sort((a, b) => a.al.length - b.al.length || a.price - b.price), '알레르기 항목이 가장 적음', (m) => m.al.length ? `${m.al.length}가지: ${m.al.join(' · ')}` : '표시 대상 없음');
    out.length = Math.min(out.length, 3);
    out.moved = moved;
    return out;
  }
  // 맞는 메뉴가 없을 때 하나만 빼면 되는 조건을 찾는다
  function relax(n) {
    const names = { budget: '예산', group: '메뉴 종류', use: '용도', avoid: '뺄 재료', mild: '맵기' };
    return Object.keys(names).filter((k) => (k === 'avoid' ? (n.avoid || []).length : n[k])).map((k) => { const c = { ...n, [k]: k === 'avoid' ? [] : undefined }; return { k, name: names[k], n: options(c).length }; }).filter((x) => x.n);
  }
  // 붙여넣은 명단 읽기
  function roster(text) {
    const rows = [], miss = [];
    String(text || '').split(/\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => {
      if (/합계|총계|총\s*\d|날짜|제목/.test(l)) { miss.push([l, '합계나 제목 줄']); return; }
      const inner = (l.match(/\(([^)]*)\)/) || [])[1] || '';
      const main = l.replace(/\([^)]*\)/g, ' ').replace(/[\t|,:/]+/g, ' ');
      const m = main.match(/^(.*?\S)\s+(\d{1,4})\s*(?:명|개|인)?(?=\s|$)(.*)$/) || main.match(/^(.*?\D)(\d{1,4})\s*(?:명|개|인)?()\s*$/);
      if (!m || !m[1].trim()) { miss.push([l, m ? '부서 이름 없음' : '수량 없음']); return; }
      const note = (inner + ' ' + m[3]).trim();
      const hit = inKW(note);
      const menu = D.MENUS.find((x) => x.name.split(' ').some((w) => w.length > 1 && !/도시락|덮밥/.test(w) && note.includes(w)));
      rows.push({ team: m[1].replace(/[-*•\d.]+$/, '').trim() || m[1].trim(), qty: +m[2], avoid: /빼|제외|알레르기|못/.test(note) ? hit : [], out: +((note.match(/(\d+)/) || [])[1] || 1), menu: menu && !/빼|제외/.test(note) ? menu.id : '', note });
    });
    return { rows, miss };
  }
  g.JOC = { has,  M, WD, esc, num, won, hm, pad, add, dow, md, today, nowMin, closed, back, lead, deadline, passed, canDeliver, firstDay, LAST, zoneOf, fee, blank, entries, quote, alerts, parse, chipsOf, options, relax, roster, askBack, vegNote, menuIn };
})(typeof window !== 'undefined' ? window : globalThis);
