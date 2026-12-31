// 창문양복점 — 셈. 금액을 세는 식은 이 파일 한 곳에만 있다. 빌드(node)와 브라우저가 같은 파일을 쓴다.
// 자료는 globalThis.CW (data.mjs → assets/data.js). 내보내는 것은 globalThis.CWC.
(function (g) {
  'use strict';
  const D = g.CW, R = D.RATE;
  const F = {}; D.FABRICS.forEach((f) => { F[f.id] = f; });
  const BLINDS = ['roll', 'combi', 'wood', 'honey'];
  const isBlind = (k) => BLINDS.indexOf(k) > -1;
  const num = (n) => Math.round(n).toLocaleString('ko-KR');
  const won = (n) => num(n) + '원';
  const mm = (n) => num(n) + 'mm';
  const meter = (v) => String(Math.round(v / 100) / 10);
  const kindName = (k) => (D.KINDS.find((x) => x[0] === k) || D.KINDS[0])[1];
  const colorOf = (fid, cid) => { const list = D.COLORS[fid] || []; return list.find((c) => c[0] === cid) || list[0]; };
  const clampInt = (v) => { const n = Math.round(+String(v == null ? '' : v).replace(/[^\d.]/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };

  // 창 하나의 값을 빠짐없이 채운다
  function norm(w) {
    const o = Object.assign({ room: '거실', w: 2400, h: 2300, kind: 'set', fabric: 'bam', color: null, sheer: 'chiffon', pleat: 'nabi', box: null, cordless: false, short: false, sheerOut: false, ok: [] }, w || {});
    o.w = clampInt(o.w); o.h = clampInt(o.h);
    if (!D.KINDS.some((k) => k[0] === o.kind)) o.kind = 'set';
    if (isBlind(o.kind)) o.fabric = o.kind;
    else if (o.kind === 'sheer') { if (!F[o.sheer] || F[o.sheer].group !== 'sheer') o.sheer = 'chiffon'; }
    else { if (!F[o.fabric] || F[o.fabric].group !== 'drape') o.fabric = 'bam'; if (!F[o.sheer] || F[o.sheer].group !== 'sheer') o.sheer = 'chiffon'; }
    const main = o.kind === 'sheer' ? o.sheer : o.fabric;
    o.color = colorOf(main, o.color)[0];
    if (o.room === '아이방' && isBlind(o.kind) && o.cordless == null) o.cordless = true;
    o.ok = Array.isArray(o.ok) ? o.ok : [];
    return o;
  }

  // 창 하나의 견적. lines: [이름, 설명, 금액, 근거 id]
  function est(win) {
    const w = norm(win), lines = [];
    if (!w.w || !w.h) return { w, lines, sum: 0, days: 0, missing: true };
    let days = 0;
    if (isBlind(w.kind)) {
      const f = F[w.kind], n = Math.ceil(w.w / f.maxW), each = Math.round(w.w / n);
      const area = Math.max(R.blindMin, Math.ceil(each * w.h / 1e5) / 10);
      const real = Math.ceil(each * w.h / 1e5) / 10;
      lines.push([f.name, `${n > 1 ? `${n}대 × ` : ''}${area}㎡ × ${won(f.perSqm)}`, Math.round(n * area * f.perSqm), n > 1 ? 'split' : 'blind']);
      if (w.cordless) lines.push(['줄 없는 방식', `${n}대 × ${won(R.cordless)}`, n * R.cordless, 'cordless']);
      days = f.days;
      const raw = lines.reduce((s, l) => s + l[2], 0);
      return { w, lines, raw, sum: Math.floor(raw / 1000) * 1000, days, n, each, area, real };
    }
    const makeW = Math.ceil((w.w + R.ease) / 100) * 100, makeH = Math.max(0, w.h - R.hemGap);
    const over = Math.max(0, Math.ceil((makeH - R.baseH) / R.stepH)), hf = 1 + over * R.stepPct / 100;
    const pf = w.pleat === 'flat' ? R.flat : 1;
    const tail = `${w.pleat === 'flat' ? ` × ${R.flat * 100}%(평주름)` : ''}${over ? ` × ${100 + over * R.stepPct}%(높이)` : ''}`;
    if (w.kind !== 'sheer') {
      const f = F[w.fabric];
      lines.push([w.kind === 'set' ? '겉커튼 원단' : '원단', `${meter(makeW)}m × ${won(f.perM)}${tail}`, Math.round(makeW / 1000 * f.perM * pf * hf), 'drape']);
      days = Math.max(days, f.days);
    }
    if (w.kind !== 'drape') {
      const f = F[w.sheer];
      lines.push([w.kind === 'set' ? '속커튼 원단' : '원단', `${meter(makeW)}m × ${won(f.perM)}${tail}`, Math.round(makeW / 1000 * f.perM * pf * hf), 'sheer']);
      days = Math.max(days, f.days);
    }
    const rows = w.kind === 'set' ? 2 : 1;
    if (w.box === 0) lines.push(['봉', `${meter(makeW)}m × ${rows > 1 ? `${rows}줄 × ` : ''}${won(R.rod)}`, Math.round(makeW / 1000 * rows * R.rod), 'rail']);
    else if (w.kind === 'set' && w.sheerOut) lines.push(['겉커튼 레일', `${meter(makeW)}m × ${won(R.rail)}`, Math.round(makeW / 1000 * R.rail), 'rail'], ['속커튼 봉', `${meter(makeW)}m × ${won(R.rod)}`, Math.round(makeW / 1000 * R.rod), 'rail']);
    else lines.push(['레일', `${meter(makeW)}m × ${rows > 1 ? `${rows}줄 × ` : ''}${won(R.rail)}`, Math.round(makeW / 1000 * rows * R.rail), 'rail']);
    const raw = lines.reduce((s, l) => s + l[2], 0);
    return { w, lines, raw, sum: Math.floor(raw / 1000) * 1000, days, makeW, makeH, over, rows };
  }

  // 한 창의 셈을 처음부터 끝까지 줄로 적는다. how: 식, sum: 금액(없으면 null), rule: 근거 id
  function bill(win) {
    const e = est(win), w = e.w, out = [], add = (name, how, sum, rule, total) => out.push({ name, how, sum, rule, total });
    if (e.missing) return out;
    if (isBlind(w.kind)) { const a = Math.round(e.each * w.h / 1e4) / 100; add('넓이', `${e.n > 1 ? '한 대 ' : ''}${e.each / 1000}m × ${w.h / 1000}m = ${a}㎡${a === e.area ? '' : `, ${e.area}㎡로 셈`}`, null, 'blind'); }
    else add('만드는 폭', `${num(w.w)} + ${R.ease} = ${num(w.w + R.ease)}mm${e.makeW === w.w + R.ease ? '' : `, ${meter(e.makeW)}m로 셈`}`, null, 'width');
    e.lines.forEach((l) => add(l[0], l[1], l[2], l[3]));
    if (!isBlind(w.kind)) add('주름과 봉제', '원단 값에 들어 있습니다', 0, 'pleat');
    if (e.raw !== e.sum) add('천 원 아래 버림', '', e.sum - e.raw, 'round');
    add('이 창의 값', '', e.sum, null, true);
    const t = total([w]); add('다는 값', t.fit ? '창 한 곳' : '50만 원 이상이라 받지 않습니다', t.fit, 'fit'); add('달아 드리는 값까지', '', t.sum, null, true);
    return out;
  }

  // 창 여러 곳의 합계
  function total(wins) {
    const rows = wins.map((x) => est(x)), sub = rows.reduce((s, r) => s + r.sum, 0), count = rows.filter((r) => !r.missing).length;
    const fitFree = sub >= R.fitFree, fit = fitFree ? 0 : count * R.fit;
    return { rows, sub, count, fit, fitFree, sum: sub + fit, days: rows.reduce((m, r) => Math.max(m, r.days), 0) };
  }

  // 값 표의 한 칸: 그 치수에 그 종류를 달 때의 값(다는 값은 빼고)
  const cell = (size, kind, fabric, sheer) => est({ w: size.w, h: size.h, kind, fabric: fabric || kind, sheer: sheer || 'chiffon' }).sum;
  const sizeOf = (w) => (w <= 1800 ? 'S' : w <= 3000 ? 'M' : w <= 4200 ? 'L' : 'LL');

  // 살펴볼 것. 치수와 다는 자리에서 놓치기 쉬운 것을 짚는다. fix 는 고치는 단추(바꿀 값)
  function check(win) {
    const w = norm(win), out = [], add = (id, level, t, why, fix) => { if (w.ok.indexOf(id) < 0) out.push({ id, level, t, why, fix: fix || [] }); };
    if (!w.w || !w.h) { add('empty', 'stop', '치수가 비어 있습니다', '폭과 높이를 mm로 넣어 주십시오.'); return out; }
    if (w.w < 400 && w.h < 400) add('unit', 'stop', 'cm로 적으신 듯합니다', `${w.w} × ${w.h}mm면 폭이 ${w.w / 10}cm입니다. 여기에는 mm로 적습니다.`, [[`${num(w.w * 10)} × ${num(w.h * 10)}mm로 고치기`, { w: w.w * 10, h: w.h * 10 }]]);
    else if (w.w < 400 || w.h < 400) add('unit1', 'stop', '한쪽 치수가 너무 작습니다', `${w.w < 400 ? '폭 ' + w.w : '높이 ' + w.h}mm입니다. cm로 적으셨다면 10배로 고칩니다.`, [['10배로 고치기', w.w < 400 ? { w: w.w * 10 } : { h: w.h * 10 }]]);
    if (w.h > 2700 && w.w < w.h && w.w <= 2700) add('swap', 'warn', '폭과 높이가 바뀐 듯합니다', `높이 ${mm(w.h)}는 아파트 천장(보통 2,300~2,400mm)보다 높습니다. 폭 ${mm(w.w)}와 자리가 바뀌었는지 봐 주십시오.`, [[`폭 ${num(w.h)}, 높이 ${num(w.w)}로 바꾸기`, { w: w.h, h: w.w }]]);
    if (!isBlind(w.kind)) {
      if (w.box > 0 && w.box < R.boxOne) add('box1', 'warn', `커튼 박스 깊이 ${w.box}mm에는 레일이 들어가지 않습니다`, `레일 한 줄에 ${R.boxOne}mm가 필요합니다. 박스 앞 벽에 봉을 달면 됩니다.`, [['봉으로 바꾸기', { box: 0 }]]);
      else if (w.kind === 'set' && w.box > 0 && w.box < R.boxTwo && !w.sheerOut) add('box2', 'warn', `커튼 박스 깊이 ${w.box}mm에는 레일 두 줄이 들어가지 않습니다`, `겉커튼과 속커튼을 같이 달려면 ${R.boxTwo}mm가 필요합니다.`, [['속커튼은 박스 앞 봉에 달기', { sheerOut: true }], ['겉커튼만 달기', { kind: 'drape' }]]);
      if (w.kind !== 'sheer' && w.box == null) add('boxq', 'note', '커튼 박스 깊이를 아직 모릅니다', '천장에 파인 홈의 깊이입니다. 모르시면 그대로 두십시오. 실측할 때 잽니다.');
      if (w.w > 6000) add('wide', 'note', `폭 ${mm(w.w)}는 세 장 이상으로 나눠 만듭니다`, '이음 자리는 실측할 때 창살 위치를 보고 정합니다.');
      if ((w.room === '욕실' || w.room === '주방') && w.ok.indexOf('wet') < 0) add('wet', 'warn', `${w.room} 창에는 원단 커튼을 권하지 않습니다`, '물과 기름이 튀면 원단에 얼룩이 남습니다. 닦아 낼 수 있는 롤스크린이 맞습니다.', [['롤스크린으로 바꾸기', { kind: 'roll', fabric: 'roll', color: 'jwi' }]]);
    } else {
      const f = F[w.kind], n = Math.ceil(w.w / f.maxW);
      if (n > 1) add('split', 'note', `${f.short} 한 대는 폭 ${mm(f.maxW)}까지입니다`, `폭 ${mm(w.w)}는 ${mm(Math.round(w.w / n))}짜리 ${n}대로 나눠 견적을 냈습니다. 대 사이에 10mm쯤 틈이 생깁니다.`, [['겉커튼 + 속커튼으로 바꾸기', { kind: 'set', fabric: 'bam', color: 'gam' }]]);
      if (w.room === '아이방' && !w.cordless) add('cord', 'warn', '아이방 블라인드에 줄이 있습니다', '늘어진 줄은 아이 목에 감길 수 있습니다. 줄 없는 방식은 손잡이를 잡고 올립니다.', [[`줄 없는 방식으로 바꾸기 (+${won(R.cordless)})`, { cordless: true }]]);
      if (w.kind === 'wood' && w.room === '욕실') add('wet', 'warn', '욕실 창에는 나무 블라인드를 권하지 않습니다', '습기에 나무 날이 휩니다.', [['롤스크린으로 바꾸기', { kind: 'roll', fabric: 'roll', color: 'jwi' }]]);
    }
    const e = est(w);
    if (e.over) add('tall', 'note', `높이 ${mm(w.h)}라 원단 값에 ${e.over * R.stepPct}%가 더해졌습니다`, `만드는 높이 ${mm(R.baseH)}까지가 기준 값입니다.`);
    return out;
  }

  // ── 문장 읽기
  const UNIT = { mm: 1, 밀리: 1, 밀리미터: 1, cm: 10, 센티: 10, 센치: 10, 센티미터: 10, m: 1000, 미터: 1000 };
  const toMm = (v, u) => { const n = parseFloat(v); if (!Number.isFinite(n)) return 0; if (u && UNIT[u]) return Math.round(n * UNIT[u]); return Math.round(n < 10 ? n * 1000 : n <= 600 ? n * 10 : n); };
  const ROOMW = [['거실', /거실|리빙|베란다|발코니/], ['안방', /안방|침실|큰\s?방/], ['아이방', /아이\s?방|애기\s?방|아기\s?방|애들\s?방|공부\s?방|자녀\s?방/], ['작은방', /작은\s?방|옷\s?방|드레스룸|손님\s?방/], ['서재', /서재|작업실|컴퓨터\s?방/], ['주방', /주방|부엌/], ['욕실', /욕실|화장실/]];
  const FABW = [['bam', /암막/], ['linen', /린넨|리넨/], ['velvet', /벨벳/], ['cotton', /면\s?커튼|캔버스|코튼|면으로/]];
  const COLW = [['gam', /감색|네이비|남색/], ['meok', /먹색|차콜|검정|검은/], ['jwi', /쥐색|회색|그레이/], ['gwiri', /귀리|베이지/], ['solip', /솔잎|초록|그린/], ['moshi', /모시|아이보리/], ['hwangto', /황토|머스터드|겨자/], ['cheongrok', /청록|틸/], ['palgang', /팥색|버건디|와인/], ['nakta', /낙타|카멜/], ['saengji', /생지|내추럴/], ['haneul', /하늘색|스카이/], ['byeokdol', /벽돌|테라코타/], ['huin', /흰색|하얀|화이트|흰\s/], ['hodu', /호두|월넛/], ['jajak', /자작/]];
  const UNITS = '(mm|cm|m|밀리미터|센티미터|밀리|센티|센치|미터)';
  const N = '(\\d+(?:\\.\\d+)?)';
  const RX = {
    pair: new RegExp(`${N}\\s*${UNITS}?\\s*(?:x|×|\\*|에|by)\\s*${N}\\s*${UNITS}?`, 'i'),
    wide: new RegExp(`(?:폭|가로|너비)\\s*(?:은|는|이|가)?\\s*${N}\\s*${UNITS}?`, 'i'),
    high: new RegExp(`(?:높이|세로|길이)\\s*(?:은|는|이|가)?\\s*${N}\\s*${UNITS}?`, 'i'),
    two: new RegExp(`${N}\\s*${UNITS}?[^\\d]{1,6}${N}\\s*${UNITS}?`, 'i'),
    box: new RegExp(`(?:커튼\\s?)?박스\\s*(?:깊이)?\\s*(?:은|는|가|이)?\\s*${N}\\s*${UNITS}?`, 'i'),
  };
  const STOP = /^(창문?|창에|창은|커튼|커튼을|커튼이랑|커튼으로|블라인드|블라인드로|견적|얼마|얼마예요|얼마입니까|얼마인가요|얼마죠|값|가격|금액|달고|달아|달려고|싶습니다|싶어요|주세요|주십시오|해\s?주세요|부탁합니다|부탁드립니다|입니다|이고|이며|하고|그리고|또|및|랑|이랑|에는|에|은|는|로|으로|짜리|하나|한\s?곳|두\s?곳|곳|개|좀|요|내\s?주세요|알려\s?주세요|맞춤|맞추고|주름|색|색으로|원단|종류|방|우리\s?집|집|합니다|할게요|있습니다|입니까|인가요|나요|되나요|됩니까|정도|쯤|약)$/;

  function readOne(seg) {
    let s = ' ' + seg + ' ';
    const o = {}, got = [];
    const take = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], ' '); } return m; };
    for (const [name, re] of ROOMW) if (take(re, () => { o.room = name; })) { got.push(['방', o.room]); break; }
    take(RX.box, (m) => { o.box = toMm(m[1], m[2]); got.push(['커튼 박스', mm(o.box)]); });
    if (take(/박스\s*(?:가|는|은)?\s*없/, () => { o.box = 0; })) got.push(['커튼 박스', '없음']);
    if (!take(RX.pair, (m) => { o.w = toMm(m[1], m[2] || m[4]); o.h = toMm(m[3], m[4] || m[2]); })) {
      take(RX.wide, (m) => { o.w = toMm(m[1], m[2]); });
      take(RX.high, (m) => { o.h = toMm(m[1], m[2]); });
      if (!o.w && !o.h) take(RX.two, (m) => { o.w = toMm(m[1], m[2] || m[4]); o.h = toMm(m[3], m[4] || m[2]); });
    }
    if (o.w) got.push(['폭', mm(o.w)]);
    if (o.h) got.push(['높이', mm(o.h)]);
    const sheer = take(/속\s?커튼|쉬폰|시폰|시어|레이스|망사/, () => {}), voile = /린넨\s?시어|리넨\s?시어/.test(seg);
    let fab = null; for (const [id, re] of FABW) if (take(re, () => { fab = id; })) break;
    const blind = take(/허니콤|허니컴/, () => { o.kind = 'honey'; }) || take(/콤비/, () => { o.kind = 'combi'; }) || take(/우드|원목|나무\s?블라인드/, () => { o.kind = 'wood'; }) || take(/롤\s?스크린|롤\s?블라인드/, () => { o.kind = 'roll'; });
    const drape = fab || take(/겉\s?커튼/, () => {});
    const curtainWord = /커튼/.test(s), blindWord = /블라인드/.test(s);
    if (!blind) {
      if (drape && sheer) o.kind = 'set'; else if (drape) o.kind = 'drape'; else if (sheer) o.kind = 'sheer';
      else if (blindWord) { o.kind = 'combi'; o.guess = '블라인드 종류를 적지 않으셔서 콤비 블라인드로 넣었습니다.'; }
      else if (curtainWord) { o.kind = 'set'; o.guess = '원단을 적지 않으셔서 암막 겉커튼과 쉬폰 속커튼으로 넣었습니다.'; }
    }
    if (fab) o.fabric = fab;
    if (voile) o.sheer = 'voile';
    if (o.kind) got.push(['다는 것', kindName(o.kind) + (fab ? ` (${F[fab].short})` : '')]);
    for (const [id, re] of COLW) if (take(re, () => { o.color = id; })) { const main = o.kind && isBlind(o.kind) ? o.kind : o.kind === 'sheer' ? (o.sheer || 'chiffon') : (o.fabric || 'bam'); const c = (D.COLORS[main] || []).find((x) => x[0] === id); if (c) got.push(['색', c[1]]); else { o.colorMiss = true; delete o.color; } break; }
    if (take(/평\s?주름|민자/, () => { o.pleat = 'flat'; })) got.push(['주름', '평주름']);
    else if (take(/나비\s?주름|나비/, () => { o.pleat = 'nabi'; })) got.push(['주름', '나비주름']);
    if (take(/줄\s?없는|무선|코드리스/, () => { o.cordless = true; })) got.push(['줄', '없는 방식']);
    const unknown = s.replace(/[.,!?~()"'·:;]/g, ' ').split(/\s+/).map((x) => x.replace(/(을|를|은|는|이|가|에|로|으로|도|만|이랑|랑|하고|입니다|이요|요|이고|이며)$/, '')).filter((x) => x.length > 1 && !STOP.test(x) && !/^\d+$/.test(x));
    if (o.colorMiss) unknown.push('이 원단에 없는 색');
    return { o, got, unknown };
  }

  // 문장을 창 목록으로 읽는다. wins: 읽은 창, unknown: 읽지 못한 말, ask: 되물을 것
  function read(text) {
    const src = String(text || '').replace(/[×X✕]/g, 'x').replace(/(\d),(\d{3})/g, '$1$2').trim();
    const wins = [], unknown = [], ask = [], chips = [];
    if (!src) return { wins, unknown, ask: ['문장을 적어 주십시오.'], chips };
    // 쉼표 · 줄 바꿈 · 「그리고」에서 나누고, 한 토막에 방 이름이 둘이면 둘째 방 앞에서 한 번 더 나눈다
    const segs = [];
    for (const part of src.split(/[,\n;/]|그리고|\.\s/)) {
      const p = part.trim(); if (!p) continue;
      const hits = []; for (const [, re] of ROOMW) { const m = new RegExp(re.source, 'g'); let x; while ((x = m.exec(p))) hits.push(x.index); }
      hits.sort((a, b) => a - b);
      if (hits.length > 1) { let prev = 0; for (let i = 1; i < hits.length; i++) { segs.push(p.slice(prev, hits[i])); prev = hits[i]; } segs.push(p.slice(prev)); } else segs.push(p);
    }
    let last = null;
    for (const seg of segs) {
      const r = readOne(seg), o = r.o, has = o.w || o.h || o.kind || o.room;
      if (!has) { if (last && (o.color || o.pleat || o.cordless || o.box != null)) Object.assign(last, o); else unknown.push(...(r.unknown.length ? r.unknown : [])); continue; }
      // 치수도 방도 없이 종류만 적힌 토막은 앞 창을 꾸미는 말로 본다
      if (last && !o.w && !o.h && !o.room) { Object.assign(last, o); chips[chips.length - 1].push(...r.got); unknown.push(...r.unknown); continue; }
      const name = o.room || `창 ${wins.length + 1}`;
      if (!o.w || !o.h) ask.push(`${name}: ${!o.w && !o.h ? '폭과 높이' : !o.w ? '폭' : '높이'}를 읽지 못했습니다. 숫자로 적어 주십시오.`);
      if (o.guess) ask.push(`${name}: ${o.guess}`);
      delete o.guess; delete o.colorMiss;
      wins.push(o); chips.push(r.got); unknown.push(...r.unknown); last = o;
    }
    return { wins: wins.map((x) => Object.assign({}, x)), unknown: [...new Set(unknown)], ask, chips };
  }

  // 붙여 넣은 메모를 줄마다 읽는다. ok: 치수 둘을 읽은 줄
  function paste(text) {
    return String(text || '').split(/\n/).map((x) => x.trim()).filter(Boolean).map((line) => {
      const r = readOne(line.replace(/[×X✕]/g, 'x').replace(/(\d),(\d{3})/g, '$1$2'));
      const name = r.o.room || (line.match(/^[^\d]{1,10}/) || [''])[0].trim().replace(/[:：\-]+$/, '').trim() || '';
      return { line, ok: !!(r.o.w && r.o.h), name, o: r.o };
    });
  }

  // ── 날짜
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const add = (d, n) => { const x = day(d); x.setDate(x.getDate() + n); return x; };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fromIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const dateText = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
  // 쉬는 날: 일요일과 날짜가 정해진 공휴일. 설 · 추석처럼 해마다 바뀌는 날은 세지 않는다(전화로 맞춘다)
  const HOLI = ['1-1', '3-1', '5-5', '6-6', '8-15', '10-3', '10-9', '12-25'];
  const closed = (x) => x.getDay() === 0 || HOLI.includes(`${x.getMonth() + 1}-${x.getDate()}`);
  const open = (d, dir) => { let x = day(d); while (closed(x)) x = add(x, dir || 1); return x; };
  // 실측한 날 → 달 수 있는 가장 빠른 날 (만드는 날수 뒤 다음 날, 일요일은 건너뜀)
  const hangDay = (visit, days) => open(add(visit, (days || 7) + 1), 1);
  // 실측 날짜 세 가지: 가장 빠른 날 · 토요일 · 입주일에 맞춘 마지막 날(입주일이 없으면 한 주 뒤)
  function visitDays(today, days, moveIn) {
    const first = open(add(today, 2), 1);
    let sat = first; while (sat.getDay() !== 6) sat = add(sat, 1);
    if (iso(sat) === iso(first)) sat = add(sat, 7);
    while (closed(sat)) sat = add(sat, 7);
    const out = [
      { id: 'fast', t: '가장 빠른 날', date: first, why: '신청한 날의 이틀 뒤부터 갑니다.' },
      { id: 'sat', t: '토요일', date: sat, why: '집에 계신 날에 원단을 같이 고릅니다.' },
    ];
    if (moveIn) {
      const lastDay = open(add(moveIn, -((days || 7) + 2)), -1);
      if (lastDay < first) out.push({ id: 'late', t: '입주일에 맞춘 날', date: first, late: true, why: `입주일까지 만드는 날수(${days || 7}일)가 모자랍니다. 가장 빠른 날에 가도 입주 뒤에 답니다.` });
      else out.push({ id: 'late', t: '입주일에 맞춘 날', date: lastDay, why: `이날까지 재야 입주 전날에 달 수 있습니다.` });
    } else { let wk = open(add(first, 7), 1); while (iso(wk) === iso(sat)) wk = open(add(wk, 2), 1); out.push({ id: 'week', t: '한 주 뒤', date: wk, why: '이사 날짜가 정해지지 않았을 때 여유를 두는 날입니다.' }); }
    out.forEach((o) => { o.hang = hangDay(o.date, days); o.iso = iso(o.date); });
    return out;
  }

  // ── 주소에 담기 (공유, 다른 쪽으로 넘기기)
  const enc = (wins) => wins.map((x) => { const w = norm(x); return [w.room, w.w, w.h, w.kind, w.fabric, w.color, w.sheer, w.pleat === 'flat' ? 'f' : 'n', w.box == null ? '' : w.box, w.cordless ? 1 : 0, w.short ? 1 : 0, w.sheerOut ? 1 : 0].join('~'); }).join('_');
  const dec = (s) => String(s || '').split('_').filter(Boolean).slice(0, 12).map((t) => { const a = t.split('~'); return norm({ room: a[0], w: a[1], h: a[2], kind: a[3], fabric: a[4], color: a[5], sheer: a[6], pleat: a[7] === 'f' ? 'flat' : 'nabi', box: a[8] === '' || a[8] == null ? null : +a[8], cordless: a[9] === '1', short: a[10] === '1', sheerOut: a[11] === '1' }); });

  const label = (x) => { const w = norm(x); if (isBlind(w.kind)) return `${F[w.kind].name} ${colorOf(w.kind, w.color)[1]}`; if (w.kind === 'sheer') return `${F[w.sheer].name} 속커튼 ${colorOf(w.sheer, w.color)[1]}`; return `${F[w.fabric].name} ${colorOf(w.fabric, w.color)[1]}${w.kind === 'set' ? '과 ' + F[w.sheer].name + ' 속커튼' : ''}`; };

  // ── 물어보기: 값 세는 규칙과 안내문에서 찾아 답한다. 못 찾으면 짐작하지 않는다
  const TOPICS = [
    [/(가봉|실측|방문).*(무료|돈|비용|얼마|공짜|유료)|(무료|공짜).*(가봉|실측)/, 0],
    [/가봉.*(얼마나|몇\s?분|시간)|(얼마나|몇\s?분).*걸.*가봉/, 1],
    [/직접\s?(잰|재|쟀)|셀프|내가\s?(잰|재)/, 2],
    [/지역|어디까지|출장|지방|경기|인천|부산/, 3],
    [/견적.*(달라|차이|바뀌)|실제\s?금액/, 4],
    [/달기|시공\s?(비|값)|설치\s?(비|값)/, 5],
    [/결제|카드|계약금|선금|언제\s?(내|냅)/, 6],
    [/며칠|기간|얼마나\s?걸|언제\s?(달|와|옵|됩)|제작/, 7],
    [/암막.*(빛|얼마나|률|가리|가려)|빛.*(새|가리|가려)/, 8],
    [/박스.*없|봉으로|봉\s?달/, 9],
    [/아이|아기|줄.*(위험|걱정|안전)|안전/, 10],
    [/세탁|빨래|빨아|빨\s?수|드라이/, 11],
    [/이사|이전|옮기/, 12],
    [/안\s?맞|다시\s?만들|재제작|치수.*틀/, 13],
    [/환불|취소|반품/, 14],
  ];
  // 받침에 따라 조사를 고른다: jo('블라인드', '은', '는') → 블라인드는
  const jo = (word, withFinal, without) => { const c = String(word).charCodeAt(String(word).length - 1); return word + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 === 0 ? without : withFinal); };
  function answer(q) {
    const text = String(q || '').trim();
    if (!text) return { t: '물음을 적어 주십시오.', links: [] };
    const r = read(text), w = r.wins.find((x) => x.w && x.h);
    if (w && /\d/.test(text)) {
      const e = est(w), n = norm(w), t = total([n]), a = check(n).filter((x) => x.level !== 'note');
      const said = D.ROOMS.some((x) => text.includes(typeof x === 'string' ? x : x[0])) || text.includes(n.room), rk = isBlind(n.kind) ? ['blind', '블라인드'] : n.kind === 'sheer' ? ['sheer', '속커튼 원단'] : ['drape', '겉커튼 원단'];
      return { t: `${said ? n.room : '창'} ${num(n.w)} × ${num(n.h)}mm에 ${jo(label(n) + (n.kind === 'drape' ? ' 겉커튼' : ''), '을', '를')} 달면 ${won(e.sum)}입니다. ${t.fit ? `다는 값 ${won(t.fit)}을 더하면 ${won(t.sum)}입니다.` : '합계가 50만 원 이상이라 다는 값은 받지 않습니다.'}${a.length ? ` 살펴볼 것이 ${a.length}가지 있습니다: ${a.map((x) => x.t).join(', ')}.` : ''}`, links: [['measure/#rule-' + rk[0], '값 세는 법: ' + rk[1]]], win: n };
    }
    const M = D.SIZES[1];
    if (/수선|a\/s|(^|[^a-z])as([^a-z]|$)|에이에스|고장|풀렸|빠졌|보증/i.test(text)) return { t: '단이 풀리거나 고리가 빠진 것은 단 날부터 2년 동안 무료로 고칩니다. 길이 줄이기는 한 장에 10,000원입니다.', links: [['care/#repair', '세탁과 수선: 수선 값']] };
    if (/재는\s?법|어떻게\s?재|어디.*재|재나요|재야|잽니까|치수.*(재|어디)/.test(text)) return { t: '커튼은 창틀 바깥 끝에서 끝까지의 폭과, 달 자리에서 바닥까지의 높이를 잽니다. 폭은 위, 가운데, 아래 세 군데를 재서 가장 큰 값을 적습니다.', links: [['measure/#curtain', '치수 재는 법: 커튼']] };
    for (const [re, i] of TOPICS) if (re.test(text)) { const f = D.FAQ[i]; return { t: f[2], links: [[f[3], f[4]]] }; }
    if (/가봉|실측/.test(text)) return { t: '재단사가 줄자와 견본책을 들고 가서 창을 잽니다. 무료이고 창 네 곳에 40분쯤 걸립니다. 재고 나서 맞추지 않으셔도 됩니다.', links: [['fitting/#gabong', '방문 실측']] };
    if (/주름/.test(text)) return { t: '나비주름은 원단을 2배로 써서 세 가닥씩 집어 박고, 평주름은 1.5배로 써서 고리 간격으로만 잡습니다. 평주름으로 바꾸면 원단 값이 나비주름의 80%입니다.', links: [['measure/#rule-pleat', '값 세는 법: 주름']] };
    if (/속커튼만|속커튼.*(따로|하나만|단독)/.test(text)) return { t: `네, 속커튼만 달 수 있습니다. 방 창(${num(M.w)} × ${num(M.h)})에 쉬폰이면 ${won(cell(M, 'sheer'))}입니다. 낮의 시선은 막지만 밤에 불을 켜면 안이 비칩니다.`, links: [['measure/#chart', '창 네 가지의 값']] };
    if (/견본|샘플|실물|만져/.test(text)) return { t: '실측할 때 재단사가 견본책을 들고 갑니다. 창가에 대 보고 고르시면 됩니다. 가게에 오셔도 견본책 열 권을 보실 수 있습니다.', links: [['about/#shop', '가게 소개']] };
    if (/욕실|화장실|습기|물이|물에|싱크|개수대/.test(text)) return { t: '물이 닿는 창에는 닦아 낼 수 있는 롤스크린이나 콤비 블라인드를 권합니다. 우드 블라인드는 습기에 날이 휘고, 커튼은 젖으면 얼룩이 남습니다.', links: [['care/#wash', '세탁과 수선: 세탁']] };
    if (/영업|몇\s?시|전화|연락|쉬는|휴무|일요일/.test(text)) return { t: `${D.SITE.hours}. 전화는 ${D.SITE.tel}입니다.`, links: [['about/#shop', '가게 소개: 여는 시각']] };
    // 원단 이름만 적고 값을 물으면 단가를 답한다
    const named = Object.keys(F).find((id) => text.includes(F[id].short) || text.includes(F[id].name));
    if (named && /얼마|가격|값|단가/.test(text)) {
      const f = F[named], bl = isBlind(named);
      return { t: bl ? `${jo(f.name, '은', '는')} 넓이 1㎡에 ${won(f.perSqm)}이고 한 대의 최소 넓이는 ${R.blindMin}㎡입니다. 방 창(${num(M.w)} × ${num(M.h)})이면 ${won(cell(M, named))}입니다. 폭과 높이를 적으시면 그 치수로 셉니다.` : `${jo(f.name, '은', '는')} 만드는 폭 1m에 ${won(f.perM)}입니다. 나비주름과 봉제가 들어 있는 값입니다. 폭과 높이를 적으시면 그 치수로 셉니다.`, links: [['measure/#rule-' + (bl ? 'blind' : 'drape'), '값 세는 법']] };
    }
    if (/얼마|가격|값|견적|비용/.test(text)) {
      const kind = (r.wins[0] && r.wins[0].kind) || 'set', L = D.SIZES[2], kn = kind === 'set' ? '겉커튼과 속커튼 한 벌' : kind === 'drape' ? '겉커튼' : kind === 'sheer' ? '속커튼' : kindName(kind);
      return { t: `치수가 있어야 값이 나옵니다. 폭과 높이를 같이 적어 주십시오(예: 거실 3600 x 2300 암막). 참고로 ${jo(kn, '은', '는')} 방 창(${num(M.w)} × ${num(M.h)}) ${won(cell(M, kind, r.wins[0] && r.wins[0].fabric))}, 거실 창(${num(L.w)} × ${num(L.h)}) ${won(cell(L, kind, r.wins[0] && r.wins[0].fabric))}입니다.`, links: [['measure/#chart', '창 네 가지의 값']] };
    }
    return { t: '안내문에서 찾지 못했습니다. 치수와 종류를 적어 값을 묻거나(예: 안방 2400 x 2300 콤비) 실측, 제작 기간, 세탁, 환불을 물어보실 수 있습니다. 그 밖의 일은 전화 ' + D.SITE.tel + '으로 물어 주십시오.', links: [['faq/', '자주 묻는 말']], miss: true };
  }

  // ── 이 창에 맞는 원단 셋: 창의 방향과 바라는 것으로 고른다 (규칙 기반). wash 3 = 세탁기나 닦기, 2 = 찬물 울 코스, 1 = 드라이클리닝
  const CAND = [['set', 'bam', 2, 2], ['set', 'linen', 2, 1], ['set', 'cotton', 3, 1], ['drape', 'bam', 2, 2], ['drape', 'velvet', 1, 3], ['drape', 'cotton', 3, 1], ['drape', 'linen', 2, 1], ['roll', 'roll', 3, 1], ['combi', 'combi', 3, 1], ['wood', 'wood', 2, 2], ['honey', 'honey', 2, 3]];
  const DIRS = { s: ['남향', 50], w: ['서향', 70], e: ['동향', 60], n: ['북향', 0] };
  function picks(o) {
    const w = clampInt(o.w), h = clampInt(o.h), wants = o.wants || [], why = [];
    let need = DIRS[o.dir][1];
    if (wants.includes('dark')) need = Math.max(need, 90); else if (o.room === '안방') need = Math.max(need, 60);
    if (need) why.push(`${o.room}, ${DIRS[o.dir][0]}이라 빛 가림 ${need}% 이상에서 골랐습니다.`); else why.push(`${o.room}, ${DIRS[o.dir][0]}이라 빛 가림은 따지지 않았습니다.`);
    let list = CAND.map(([kind, fabric, wash, warm]) => { const win = norm({ room: o.room, w, h, kind, fabric, color: null, cordless: o.room === '아이방' && isBlind(kind) }); return { win, wash, warm, block: F[fabric].block, days: F[fabric].days, sum: est(win).sum }; });
    if (o.room === '주방' || o.room === '욕실') { list = list.filter((c) => isBlind(c.win.kind) && c.win.kind !== 'wood'); need = Math.min(need, 60); why[0] = `${o.room}이라 닦아 낼 수 있는 블라인드에서 골랐습니다.`; }
    if (wants.includes('wash')) list = list.filter((c) => c.wash >= 2);
    let pool = list.filter((c) => c.block >= need);
    if (pool.length < 3) { pool = list.slice().sort((a, b) => b.block - a.block).slice(0, 3); why.push('맞는 것이 셋이 안 되어 가장 가까운 것을 채웠습니다.'); }
    const warm = wants.includes('warm'), take = (sort) => { const x = pool.slice().sort(sort)[0]; pool = pool.filter((c) => c !== x); return x; };
    const a = take((x, y) => (warm ? y.warm - x.warm : 0) || y.block - x.block || x.sum - y.sum), b = take((x, y) => x.sum - y.sum), c = take((x, y) => y.wash - x.wash || (warm ? y.warm - x.warm : 0) || x.sum - y.sum);
    const cheap = a.sum <= Math.min(b ? b.sum : Infinity, c ? c.sum : Infinity);
    const care = c && { 3: '세탁기로 빨거나 닦아 내는 것', 2: '집에서 찬물로 빨 수 있는 것', 1: '세탁소에 맡기는 것' }[c.wash];
    return { need, why: why.join(' '), list: [[(warm ? '찬 기운을 가장 잘 막는 것' : '빛을 가장 잘 가리는 것') + (cheap ? ', 값도 가장 낮음' : ''), a], [cheap ? '그다음으로 값이 낮은 것' : '값이 가장 낮은 것', b], [care, c]].filter((x) => x[1]) };
  }

  g.CWC = { F, R, BLINDS, isBlind, num, won, mm, meter, kindName, colorOf, norm, est, bill, total, cell, sizeOf, check, read, paste, toMm, DOW, add, iso, fromIso, dateText, open, hangDay, visitDays, enc, dec, label, answer, picks, DIRS, ROOMS: D.ROOMS, rule: (id) => D.RULES.find((r) => r[0] === id)[2] };
})(typeof globalThis !== 'undefined' ? globalThis : window);
