// 잘보이는집 — 렌즈 값 세기. 표는 data.js(GLD) 하나뿐이고, 화면 · 도우미 · 시험이 모두 이 파일을 쓴다. DOM 을 만지지 않는다.
(function (root) {
  'use strict';
  const D = root.GLD, R = D.RULE;
  const won = (n) => n.toLocaleString('ko-KR') + '원';
  const pw = (v) => (v == null ? '—' : v === 0 ? '0.00' : (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2));
  const q = (v) => Math.round(v * 4) / 4;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const SIDE = { r: '오른쪽', l: '왼쪽' };
  const eyes = (s) => (s.same ? { r: s.r, l: s.r } : { r: s.r, l: s.l });
  // 가장 센 방향의 도수(부호 포함). 구면이 비었으면 null
  const strong = (e) => { if (e.sph == null) return null; const a = e.sph, b = e.sph + (e.cyl || 0); return Math.abs(b) > Math.abs(a) ? b : a; };
  const frameOf = (s) => D.FRAMES.find((f) => f.id === s.frameId) || null;
  const typeOf = (s) => D.FTYPE[s.frame];
  const width = (s) => { const f = frameOf(s); return f ? f.a : typeOf(s).d; };
  // 렌즈 단면: 가운데와 가장자리(mm). y² × |도수| ÷ (2000 × (굴절률 − 1))
  function cross(F, n, d, edgeMin) {
    if (Math.abs(F) < 0.25) return { mid: R.flat, edge: R.flat, sag: 0 };
    const y = d / 2, sag = y * y * Math.abs(F) / (2000 * (n - 1));
    return F < 0 ? { mid: R.center, edge: R.center + sag, sag } : { mid: edgeMin + sag, edge: edgeMin, sag };
  }
  const autoIndex = (F, type) => { const need = Math.abs(F), min = D.FTYPE[type].min; return D.INDEX.find((x) => need <= x.max && x.n >= min) || D.INDEX[D.INDEX.length - 1]; };
  const byN = (n) => D.INDEX.find((x) => x.n === n);
  function pick(s) {
    const e = eyes(s), r = strong(e.r), l = strong(e.l);
    if (r == null || l == null) return null;
    const side = Math.abs(l) > Math.abs(r) ? 'l' : 'r', F = side === 'l' ? l : r, a = autoIndex(F, s.frame), x = s.index === 'auto' ? a : byN(s.index), t = typeOf(s);
    const base = D.INDEX.find((i) => Math.abs(F) <= i.max);
    let why = `${s.same ? '' : SIDE[side] + ' 눈, '}가장 센 방향이 ${pw(F)}입니다. ${base.max > 50 ? '6.00을 넘으면' : base.max.toFixed(2) + '까지는'} ${base.n.toFixed(2)}입니다.`;
    if (a !== base) why += ` ${t.name}는 ${a.n.toFixed(2)}부터 씁니다.`;
    if (s.index !== 'auto' && x !== a) why = `손으로 고르셨습니다. 규칙대로면 ${a.n.toFixed(2)}입니다.`;
    return { side, F, auto: a, x, why };
  }
  function thick(s, n) { const p = pick(s); if (!p) return null; return cross(p.F, n || p.x.n, width(s), typeOf(s).edge); }
  const thickMax = (c) => Math.max(c.mid, c.edge);
  function lead(s) {
    const p = pick(s); if (!p) return null; const e = eyes(s), cyl = Math.max(Math.abs(e.r.cyl || 0), Math.abs(e.l.cyl || 0));
    if (cyl > R.cylOver || Math.abs(p.F) > R.strongOver || s.photo || s.prog) return R.lead[2];
    return p.x.stock ? R.lead[0] : R.lead[1];
  }
  function quote(s) {
    const p = pick(s); if (!p) return null; const e = eyes(s), t = typeOf(s), f = frameOf(s), L = [], cyl = Math.max(Math.abs(e.r.cyl || 0), Math.abs(e.l.cyl || 0));
    const add = (id, label, detail, amount, src, why) => L.push({ id, label, detail, amount, src, why });
    add('index', `렌즈 ${p.x.n.toFixed(2)} 두 장`, p.x.call, p.x.price, '#r-index', p.why);
    if (cyl > R.cylOver) add('cyl', '센 난시', `난시 −${cyl.toFixed(2)}`, R.cylFee, '#r-index', `난시가 ${R.cylOver.toFixed(2)}을 넘으면 주문 제작입니다.`);
    if (Math.abs(p.F) > R.strongOver) add('strong', '센 도수', `가장 센 방향 ${pw(p.F)}`, R.strongFee, '#r-index', `${R.strongOver.toFixed(2)}을 넘으면 주문 제작입니다.`);
    add('work', '가공', t.name, t.work, '#r-work', t.why ? t.why + '.' : '뿔테 · 금속테는 가공비를 받지 않습니다.');
    for (const k of ['blue', 'photo', 'prog']) if (s[k]) add(k, D.OPT[k].name, '옵션', D.OPT[k].price, '#r-opt', D.OPT[k].say.split('. ')[0].replace(/\.?$/, '.'));
    if (f) add('frame', f.name, `앞 폭 ${f.w}mm`, f.price, '../frames/index.html#fit', '안경테 쪽에서 고르신 테입니다.');
    add('exam', '검안', '30분', 0, '../exam/index.html#steps', '안경을 맞추지 않아도 받지 않습니다.');
    return { lines: L, total: L.reduce((a, x) => a + x.amount, 0), pick: p, thick: thick(s), lead: lead(s), frame: !!f };
  }
  function months(d, now) { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(d || ''); if (!m) return null; const a = new Date(+m[1], +m[2] - 1, +m[3]), n = now || new Date(); return (n.getFullYear() - a.getFullYear()) * 12 + n.getMonth() - a.getMonth() - (n.getDate() < a.getDate() ? 1 : 0); }
  // 놓친 것 찾기. stop 이 하나라도 있으면 확정하지 않는다
  function check(s, now) {
    const A = [], e = eyes(s), p = pick(s), t = typeOf(s);
    const add = (id, level, text, fix, link) => A.push({ id, level, text, fix, link });
    for (const k of s.same ? ['r'] : ['r', 'l']) {
      const who = s.same ? '' : SIDE[k] + ' 눈의 ';
      if (e[k].sph == null) add('sph-' + k, 'stop', `${who}구면 도수(SPH)가 비어 있습니다. 짐작해서 채우지 않습니다.`);
      if (e[k].cyl == null) add('cyl-' + k, 'stop', `${who}난시 도수(CYL)가 비어 있습니다. 없으면 0.00으로 넣어 주십시오.`, { label: '난시 없음으로', patch: { [k]: Object.assign({}, e[k], { cyl: 0, axis: null }) } });
      if (e[k].cyl && e[k].axis == null) add('axis-' + k, 'stop', `${who}난시 축(AXIS)이 비어 있습니다. 값은 셀 수 있지만 렌즈는 깎지 못합니다.`);
    }
    if (p && !s.same && Math.abs(strong(e.r) - strong(e.l)) >= R.anis) add('anis', 'stop', `두 눈의 도수가 ${Math.abs(strong(e.r) - strong(e.l)).toFixed(2)} 차이 납니다. 같이 쓰면 어지러울 수 있어 검안을 먼저 합니다.`, null, ['../exam/index.html#book', '검안 먼저 잡기']);
    const m = months(s.rxDate, now);
    if (m == null) add('date', 'stop', '처방전 날짜가 비어 있습니다. 날짜가 있어야 확정합니다.');
    else if (m < 0) add('date', 'stop', '처방전 날짜가 오늘보다 뒤입니다.');
    else if (m >= R.rxMonths) add('old', 'stop', `처방전이 ${Math.floor(m / 12)}년 ${m % 12 ? m % 12 + '개월 ' : ''}됐습니다. 2년이 넘으면 검안을 먼저 합니다.`, null, ['../exam/index.html#book', '검안 먼저 잡기']);
    if (s.prog && s.add == null) add('add', 'stop', '누진은 가입도(ADD)가 있어야 맞춥니다. 검안에서 40cm 거리로 잽니다.', { label: '누진 빼기', patch: { prog: false } }, ['../exam/index.html#book', '검안 먼저 잡기']);
    if (p) {
      if (p.x.n < t.min) add('thin-min', 'stop', `${t.name}에 ${p.x.n.toFixed(2)}은 쓰지 않습니다. ${t.why}. 얇고 잘 깨지지 않는 ${t.min.toFixed(2)}부터입니다.`, { label: `${p.auto.n.toFixed(2)}로 바꾸기`, patch: { index: 'auto' } });
      else if (s.frame === 'rimless' && thickMax(thick(s)) > 4) add('rim-edge', 'warn', `무테는 렌즈 옆이 그대로 보입니다. 지금 두께가 ${thickMax(thick(s)).toFixed(1)}mm입니다.`, { label: '뿔테로 가리기', patch: { frame: 'horn', frameId: '' } });
      if (s.index !== 'auto' && p.x.n > p.auto.n) { const g = thickMax(thick(s, p.auto.n)) - thickMax(thick(s)); if (g < R.thinGain) add('gain', 'warn', `${p.auto.n.toFixed(2)}보다 ${g.toFixed(1)}mm 얇아지고 ${won(p.x.price - p.auto.price)} 더 듭니다. 눈으로는 잘 모릅니다.`, { label: `${p.auto.n.toFixed(2)}로 내리기`, patch: { index: 'auto' } }); }
      if (s.index !== 'auto' && p.x.n < p.auto.n && p.x.n >= t.min) add('thick', 'warn', `규칙보다 두꺼운 렌즈입니다. 가장자리가 ${(thickMax(thick(s)) - thickMax(thick(s, p.auto.n))).toFixed(1)}mm 더 두껍습니다.`, { label: `${p.auto.n.toFixed(2)}로 올리기`, patch: { index: 'auto' } });
    }
    if (s.blue && s.hours != null && s.hours < R.screenHours) add('blue', 'warn', `화면을 하루 ${s.hours}시간 보시면 블루라이트 차단은 권하지 않습니다.`, { label: `빼고 ${won(D.OPT.blue.price)} 아끼기`, patch: { blue: false } });
    return A;
  }
  // 세 가지 안
  function options(s) {
    if (!pick(s)) return [];
    const mk = (id, name, say, patch) => { const n = Object.assign(clone(s), patch), w = quote(n); return { id, name, say, patch, total: w.total, n: w.pick.x.n, mm: thickMax(w.thick), lead: w.lead[1], type: typeOf(n).name }; };
    const min = typeOf(s).min;
    return [
      mk('cheap', '가장 싸게', `${typeOf(s).name}가 받는 가장 낮은 굴절률. 옵션은 모두 뺍니다.`, { index: min, blue: false, photo: false }),
      mk('thin', '가장 얇게', '가장 높은 굴절률. 옵션은 지금 그대로입니다.', { index: 1.74 }),
      mk('screen', '화면 오래 보는 눈', '규칙대로 고른 굴절률에 블루라이트 차단을 넣습니다.', { index: 'auto', blue: true }),
    ];
  }
  const norm = (t) => String(t).replace(/[\u2212\u2013\u2014\ufe63\uff0d]/g, '-').replace(/\uff0b/g, '+').replace(/마이너스\s*/g, '-').replace(/플러스\s*/g, '+').replace(/([+-])\s+(?=\d)/g, '$1').replace(/\uff0c/g, ',');
  const inR = (v, [a, b]) => v >= a && v <= b;
  // 한 문장 읽기. 숫자가 없으면 채우지 않는다. { patch, chips, unknown }
  function read(text) {
    let t = norm(text); const chips = [], unknown = [], patch = {}; const eat = (re) => { const m = re.exec(t); if (m) t = t.slice(0, m.index) + ' ■ ' + t.slice(m.index + m[0].length); return m; };
    const no = (w) => new RegExp(w + '[^,.]{0,6}?(빼|말고|없이|필요\\s*없|안\\s*넣)').test(t);
    let m;
    while ((m = eat(/시력[은이]?\s*(\d\.\d)/))) unknown.push(`시력 ${m[1]}(시력은 도수로 바꾸지 못합니다)`);
    if ((m = eat(/PD\s*[:=]?\s*(\d{2}(?:\.\d)?)/i)) || (m = eat(/동공\s*(?:사이\s*)?거리\s*(\d{2}(?:\.\d)?)/))) { patch.pd = +m[1]; chips.push(['동공 거리', m[1] + 'mm']); }
    if ((m = eat(/(?:ADD|가입도)\s*[:=]?\s*\+?(\d(?:\.\d+)?)/i))) { if (inR(+m[1], R.add)) { patch.add = q(+m[1]); chips.push(['가입도', '+' + q(+m[1]).toFixed(2)]); } else unknown.push('가입도 ' + m[1] + '(0.75~3.00 밖)'); }
    if ((m = eat(/(?:화면|모니터|컴퓨터|핸드폰|휴대폰|휴대전화|노트북)[^\d,.]{0,12}(\d{1,2})\s*시간/)) || (m = eat(/(\d{1,2})\s*시간[^,.]{0,12}(?:화면|모니터|컴퓨터|핸드폰|휴대폰|휴대전화|노트북)/)) || (m = eat(/하루\s*(\d{1,2})\s*시간/))) { patch.hours = Math.min(16, +m[1]); chips.push(['화면', '하루 ' + patch.hours + '시간']); }
    else if (/(화면|모니터|컴퓨터|노트북)[^,.]{0,10}(종일|온종일|오래|많이)|(종일|온종일|오래|많이)[^,.]{0,10}(화면|모니터|컴퓨터|노트북)/.test(t)) unknown.push('화면 시간(몇 시간인지 숫자로 적어 주십시오)');
    const cylOf = (seg) => { const c = /난시[가는은도]?\s*(?:가\s*)?-?\s*(\d(?:\.\d+)?)/.exec(seg) || /(\d(?:\.\d+)?)\s*(?:짜리\s*)?난시/.exec(seg); if (c) return [-q(+c[1]), c[0]]; if (/난시[^,.]{0,4}(없|0)/.test(seg)) return [0, '난시 없음']; return null; };
    const sphOf = (seg) => { let s = seg.replace(/난시[가는은도]?\s*-?\s*\d(\.\d+)?/, ' '); let c = /근시[가는은]?\s*-?\s*(\d{1,2}(?:\.\d+)?)/.exec(s); if (c) return -q(+c[1]); c = /원시[가는은]?\s*\+?\s*(\d{1,2}(?:\.\d+)?)/.exec(s); if (c) return q(+c[1]); c = /([+-])\s*(\d{1,2}(?:\.\d+)?)/.exec(s); if (c) return (c[1] === '-' ? -1 : 1) * q(+c[2]); return null; };
    const axOf = (seg) => { const c = /(?:축|AXIS)\s*[:=]?\s*(\d{1,3})/i.exec(seg) || /(\d{1,3})\s*도\s*(?:방향|축)/.exec(seg); return c && +c[1] >= 0 && +c[1] <= 180 ? +c[1] : null; };
    const eye = (seg, who, k) => {
      const e = {}, s = sphOf(seg), c = cylOf(seg), a = axOf(seg);
      if (s != null) { if (inR(s, R.sph)) { e.sph = s; chips.push([who + '구면', pw(s)]); } else unknown.push(`${who}도수 ${pw(s)}(표는 −8.00~+4.00)`); }
      else { const bare = /(?:도수|디옵터)\s*(\d(?:\.\d+)?)|(\d(?:\.\d+)?)\s*디옵터/.exec(seg); if (bare) unknown.push(`도수 ${bare[1] || bare[2]}(근시인지 원시인지 부호가 없습니다)`); }
      if (c) { if (inR(c[0], R.cyl)) { e.cyl = c[0]; chips.push([who + '난시', c[0] ? pw(c[0]) : '없음']); } else unknown.push(`${who}난시 ${pw(c[0])}(표는 −3.00까지)`); }
      else if (/난시/.test(seg)) unknown.push(who + '난시 도수(숫자로 적어 주십시오)');
      if (a != null) { e.axis = a; chips.push([who + '축', a + '°']); }
      if (Object.keys(e).length) patch[k] = e;
    };
    const ri = t.search(/오른(쪽|눈)|우안|\bR\b|\bOD\b/), li = t.search(/왼(쪽|눈)|좌안|\bL\b|\bOS\b/);
    if (ri >= 0 && li >= 0) { const a = Math.min(ri, li), b = Math.max(ri, li), first = ri < li ? 'r' : 'l'; eye(t.slice(a, b), SIDE[first] + ' ', first); eye(t.slice(b), SIDE[first === 'r' ? 'l' : 'r'] + ' ', first === 'r' ? 'l' : 'r'); patch.same = false; }
    else if (ri >= 0 || li >= 0) { const k = ri >= 0 ? 'r' : 'l'; eye(t, SIDE[k] + ' ', k); if (patch[k]) { patch.same = false; patch[k === 'r' ? 'l' : 'r'] = { sph: null, cyl: null, axis: null }; unknown.push(`${SIDE[k === 'r' ? 'l' : 'r']} 눈 도수`); } }
    else { eye(t, '', 'r'); if (patch.r) patch.same = true; }
    for (const [re, k] of [[/무테/, 'rimless'], [/반무테|하금테/, 'semi'], [/금속|메탈|철테|티타늄/, 'metal'], [/뿔테|플라스틱\s*테/, 'horn']]) if (re.test(t)) { patch.frame = k; }
    if (/반무테/.test(t)) patch.frame = 'semi';
    if (patch.frame) { chips.push(['테', D.FTYPE[patch.frame].name]); patch.frameId = ''; }
    if (/블루\s*라이트|청광/.test(t)) { patch.blue = !no('블루\\s*라이트'); chips.push(['블루라이트 차단', patch.blue ? '넣음' : '뺌']); }
    if (/변색/.test(t)) { patch.photo = !no('변색'); chips.push(['변색', patch.photo ? '넣음' : '뺌']); }
    if (/누진|다초점/.test(t)) { patch.prog = !no('(누진|다초점)'); chips.push(['누진', patch.prog ? '넣음' : '뺌']); }
    if ((m = /1\.(56|60|6|67|74)(?!\d)/.exec(t))) { patch.index = +('1.' + m[1]); chips.push(['굴절률', patch.index.toFixed(2)]); }
    else if (/(가장|제일|최대한)\s*얇/.test(t)) { patch.index = 1.74; chips.push(['굴절률', '1.74(가장 얇게)']); }
    for (const w of ['선글라스', '콘택트', '콘텍트', '프리즘', '도수\\s*수경', '편광']) { const x = new RegExp(w).exec(t); if (x) unknown.push(x[0] + '(표에 없습니다)'); }
    return { patch, chips, unknown };
  }
  // 처방전 숫자 붙여넣기. 빈칸은 빈칸으로 둔다. { patch, rows, notes }
  function rx(text) {
    const notes = [], out = { r: { sph: null, cyl: null, axis: null }, l: { sph: null, cyl: null, axis: null } }; let pd = null, add = null, date = ''; let t = norm(text);
    let m = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/.exec(t); if (m) { date = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; t = t.replace(m[0], ' '); }
    if ((m = /P\.?D\.?\s*[:=]?\s*(\d{2}(?:\.\d)?)/i.exec(t))) { pd = +m[1]; t = t.replace(m[0], ' '); }
    if ((m = /ADD\s*[:=]?\s*\+?(\d(?:\.\d+)?)/i.exec(t))) { add = inR(+m[1], R.add) ? q(+m[1]) : null; if (add == null) notes.push(`ADD ${m[1]}은 0.75~3.00 밖이라 넣지 않았습니다.`); t = t.replace(m[0], ' '); }
    const rs = t.search(/\bO\.?D\b|\bR\b|\bRE\b|오른|우안|우\s*[:\uff1a]/i), ls = t.search(/\bO\.?S\b|\bL\b|\bLE\b|왼|좌안|좌\s*[:\uff1a]/i);
    const seg = { r: rs < 0 ? '' : t.slice(rs, ls > rs ? ls : undefined), l: ls < 0 ? '' : t.slice(ls, rs > ls ? rs : undefined) };
    if (rs < 0 && ls < 0) notes.push('어느 쪽 눈인지 읽지 못했습니다. 줄 앞에 R 과 L 을 적어 주십시오.');
    for (const k of ['r', 'l']) {
      const s = seg[k]; if (!s) { if (rs >= 0 || ls >= 0) notes.push(`${SIDE[k]} 눈 줄이 없습니다. 빈칸으로 둡니다.`); continue; }
      const e = out[k], lab = (re) => { const x = re.exec(s); return x ? x[1] : null; };
      let S = lab(/(?:SPH|S)\s*[:=]?\s*([+-]?\d{1,2}(?:\.\d+)?|PL(?:ANO)?)/i), C = lab(/(?:CYL|C)\s*[:=]?\s*([+-]?\d(?:\.\d+)?)/i), A = lab(/(?:AXIS|AX|A|축|[x×*])\s*[:=]?\s*(\d{1,3})(?!\.)/i);
      if (S == null) { const nums = s.match(/[+-]\d{1,2}(?:\.\d+)?/g) || []; if (/\bPL(ANO)?\b/i.test(s)) { S = '0'; if (C == null && nums[0]) C = nums[0]; } else { S = nums[0] || null; if (C == null && nums[1]) C = nums[1]; } if (S == null && /\d\.\d/.test(s)) notes.push(`${SIDE[k]} 눈 숫자에 부호(+, −)가 없어 비워 두었습니다.`); }
      else if (/^\d/.test(S) && +S !== 0) { notes.push(`${SIDE[k]} 눈 구면 ${S}에 부호(+, −)가 없어 비워 두었습니다.`); S = null; }
      if (A == null && C != null) { const x = s.match(/(?:^|[\s/,@])(\d{1,3})\s*°?\s*$/m); if (x && +x[1] <= 180) A = x[1]; }
      let sph = S == null ? null : /PL/i.test(S) ? 0 : q(+S), cyl = C == null ? (/\bDS\b/i.test(s) ? 0 : null) : q(+C), ax = A == null || +A > 180 ? null : +A;
      if (C != null && /^\d/.test(C) && cyl) { cyl = -cyl; notes.push(`${SIDE[k]} 눈 난시 ${C}에 부호가 없어 −로 읽었습니다. 가게에서는 −로 적습니다.`); }
      else if (cyl > 0 && sph != null) { const os = sph; sph = q(sph + cyl); cyl = -cyl; ax = ax == null ? null : ax > 90 ? ax - 90 : ax + 90; notes.push(`${SIDE[k]} 눈은 + 난시로 적혀 있어 같은 도수의 − 표기로 옮겼습니다(${pw(os)} → ${pw(sph)}).`); }
      if (sph != null && !inR(sph, R.sph)) { notes.push(`${SIDE[k]} 눈 구면 ${pw(sph)}은 표(−8.00~+4.00) 밖이라 비워 두었습니다.`); sph = null; }
      if (cyl != null && !inR(cyl, R.cyl)) { notes.push(`${SIDE[k]} 눈 난시 ${pw(cyl)}는 표(−3.00까지) 밖이라 비워 두었습니다.`); cyl = null; ax = null; }
      e.sph = sph; e.cyl = cyl; e.axis = cyl ? ax : null;
    }
    return { patch: { r: out.r, l: out.l, same: false, pd, add, rxDate: date }, notes, got: [out.r.sph, out.l.sph].filter((v) => v != null).length };
  }
  // 도수에 따라 달라지는 첫 화면 말
  const blurSay = (p) => { const a = Math.abs(p); return D.BLUR.find((b) => a <= b[0]) || D.BLUR[D.BLUR.length - 1]; };
  // 예약 빈자리: 날짜로만 정하는 지어낸 표. 오늘 16:30 은 늘 비워 둔다
  const kst = (d) => new Date((d || new Date()).getTime() + ((d || new Date()).getTimezoneOffset() + 540) * 60000);
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const HOL = ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'];
  const closed = (d) => d.getDay() === 0 || HOL.includes(ymd(d).slice(5));
  function slots(day, now) {
    if (closed(day)) return []; const end = day.getDay() === 6 ? 17.5 : 19.5, isToday = ymd(day) === ymd(now), nowH = now.getHours() + now.getMinutes() / 60, out = []; const seed = day.getFullYear() * 372 + day.getMonth() * 31 + day.getDate();
    for (let h = 10.5, i = 0; h <= end; h += 0.5, i++) { const t = `${Math.floor(h)}:${h % 1 ? '30' : '00'}`, busy = isToday ? h < 16.5 || (h > 16.5 && (seed + i) % 3 !== 0) : (seed * 7 + i * i * 5 + i) % 5 < 2; out.push({ t, h, free: !busy && !(isToday && h <= nowH) }); }
    return out;
  }
  function nextSlot(now) { now = now || kst(); for (let i = 0; i < 10; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), s = slots(d, now).find((x) => x.free); if (s) return { d: ymd(d), t: s.t, day: i === 0 ? '오늘' : i === 1 ? '내일' : `${d.getMonth() + 1}월 ${d.getDate()}일` }; } return null; }
  root.GL = { D, won, pw, q, clone, SIDE, eyes, strong, cross, autoIndex, pick, thick, thickMax, lead, quote, months, check, options, read, rx, blurSay, kst, ymd, closed, slots, nextSlot, frameOf, typeOf, width };
})(typeof globalThis !== 'undefined' ? globalThis : window);
