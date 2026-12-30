// 한권공장 — 값 세는 곳. 첫 화면 띠, 부수 장면, 가격 쪽, 도우미, 전표가 모두 이 파일 하나로 센다.
// 식: 권당 제작비 = (쪽수 × 쪽당 값 × 판형 + 표지 × 판형 + 제본) × (1 − 부수 할인), 10원 단위 반올림
//     합계 = 권당 제작비 × 부수 + 준비비 3,000원 (+ 교정쇄 4,000원) · 배송비는 따로
(function (g) {
  'use strict';
  const D = g.HKD;
  const by = (list, id) => list.find((x) => x.id === id);
  const r10 = (n) => Math.round(n / 10) * 10;
  const won = (n) => n.toLocaleString('ko-KR') + '원';
  const KNUM = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 스무: 20, 서른: 30, 마흔: 40, 쉰: 50, 백: 100, 이백: 200, 삼백: 300 };

  function norm(s) {
    const o = Object.assign({}, D.DEFAULT, s || {});
    o.pages = Math.max(1, Math.round(+o.pages || 0)); o.qty = Math.max(1, Math.round(+o.qty || 0));
    for (const [k, list] of [['size', D.SIZES], ['bind', D.BINDS], ['paper', D.PAPERS], ['ink', D.INK], ['cover', D.COVERS], ['ship', D.SHIP]]) if (!by(list, o[k])) o[k] = D.DEFAULT[k];
    o.proof = !!o.proof;
    return o;
  }
  const tier = (qty) => D.TIERS.filter((t) => qty >= t.min).pop();
  const spine = (s) => Math.round((s.pages / 2) * by(D.PAPERS, s.paper).thick * 10) / 10;
  function lead(s) {
    const q = Math.min(s.qty, D.MAXQTY);
    return D.LEAD.find((l) => q <= l.max).days + by(D.BINDS, s.bind).plus + (s.proof ? D.PROOF.plus : 0);
  }
  const leadLabel = (d) => (d === 1 ? '내일 출고' : d === 2 ? '모레 출고' : d + '일 뒤 출고');

  // 값. lines 의 줄마다 어느 표에서 왔는지(src)를 붙인다
  function quote(spec) {
    const s = norm(spec), size = by(D.SIZES, s.size), bind = by(D.BINDS, s.bind), paper = by(D.PAPERS, s.paper), ink = by(D.INK, s.ink), cover = by(D.COVERS, s.cover), t = tier(s.qty);
    const per = ink.per + paper.per;
    const inner = s.pages * per * size.k, cov = (bind.cover + cover.add) * size.k, raw = inner + cov + bind.bind;
    const unit = r10(raw * (1 - t.off));
    const make = unit * s.qty, total = make + D.SETUP + (s.proof ? D.PROOF.price : 0);
    const ship = by(D.SHIP, s.ship), shipFee = ship.free && total >= ship.free ? 0 : ship.price;
    const days = lead(s);
    const lines = [
      { key: 'inner', label: '내지', detail: `${s.pages}쪽 × ${per}원 × 판형 ${size.k}`, amount: Math.round(inner), src: 't-inner', why: `${ink.name} 쪽당 ${ink.per}원${paper.per ? ` + ${paper.name} ${paper.per}원` : ''}, ${size.name} 판형 곱 ${size.k}` },
      { key: 'cover', label: '표지', detail: `${bind.short} 표지 ${won(bind.cover)}${cover.add ? ` + ${cover.name} ${won(cover.add)}` : ''} × 판형 ${size.k}`, amount: Math.round(cov), src: 't-bind', why: `${bind.name} 표지 한 벌 ${won(bind.cover)}, 표지 종이 ${cover.name}` },
      { key: 'bind', label: '제본', detail: bind.name, amount: bind.bind, src: 't-bind', why: `${bind.name} 묶는 값 ${won(bind.bind)}. 판형과 상관없이 같습니다` },
      { key: 'off', label: '부수 할인', detail: `${s.qty}부 · ${Math.round(t.off * 100)}%` + (unit !== Math.round(raw * (1 - t.off)) ? ' · 10원 단위 맞춤' : ''), amount: unit - Math.round(raw), src: 't-tier', why: `${t.min}부부터 제작비의 ${Math.round(t.off * 100)}%를 뺍니다. 10원 단위로 맞춥니다` },
      { key: 'unit', label: '권당 제작비', detail: '위 네 줄의 합', amount: unit, src: 't-formula', why: '(내지 + 표지 + 제본) × (1 − 부수 할인)', sum: true },
      { key: 'make', label: '제작비', detail: `${won(unit)} × ${s.qty}부`, amount: make, src: 't-formula', why: '권당 제작비 × 부수' },
      { key: 'setup', label: '준비비', detail: '주문 한 건', amount: D.SETUP, src: 't-extra', why: '파일 검수와 기계 준비. 부수와 상관없이 주문 한 건에 한 번입니다' },
    ];
    if (s.proof) lines.push({ key: 'proof', label: '교정쇄', detail: '한 부 먼저 받기', amount: D.PROOF.price, src: 't-extra', why: `본 인쇄와 같은 종이로 한 부. ${D.PROOF.plus}일이 더 걸립니다` });
    return { spec: s, lines, unit, total, perCopy: r10(total / s.qty), off: t.off, spine: spine(s), days, leadLabel: leadLabel(days), ship: { name: ship.name, fee: shipFee, src: 't-ship' }, grand: total + shipFee,
      label: `${size.name} · ${s.pages}쪽 · ${bind.name} · ${s.qty}부` };
  }

  // 놓친 것 찾기. 알림마다 까닭과 고치는 단추(patch)를 붙인다
  function check(spec, file) {
    const s = norm(spec), bind = by(D.BINDS, s.bind), out = [], sp = spine(s);
    const add = (id, msg, why, fixLabel, patch, src) => out.push({ id, msg, why, fix: fixLabel ? { label: fixLabel, patch } : null, src });
    if (s.pages % 2) add('odd', `쪽수가 홀수입니다(${s.pages}쪽).`, '종이는 앞뒤 두 쪽입니다. 마지막 장 뒷면이 백지로 남습니다.', `${s.pages + 1}쪽으로 맞추기`, { pages: s.pages + 1 }, ['paper/', 't-bind']);
    if (s.bind === 'jung') {
      if (s.pages > bind.max) add('jung-max', `중철은 ${bind.max}쪽까지입니다(지금 ${s.pages}쪽).`, '두꺼우면 가운데 장이 밀려 나오고 철심이 벌어집니다.', '무선 제본으로 바꾸기', { bind: 'musun' }, ['paper/', 't-bind']);
      else if (s.pages % 4) { const up = Math.ceil(s.pages / 4) * 4; add('jung-4', `중철은 쪽수가 4의 배수여야 합니다(지금 ${s.pages}쪽).`, '종이 한 장을 반으로 접으면 네 쪽이 됩니다.', `백지 ${up - s.pages}쪽을 넣어 ${up}쪽으로`, { pages: up }, ['paper/', 't-bind']); }
      else if (s.pages < bind.min) add('jung-min', `중철은 ${bind.min}쪽부터입니다.`, '종이 두 장은 있어야 철심이 섭니다.', `${bind.min}쪽으로 맞추기`, { pages: bind.min }, ['paper/', 't-bind']);
    }
    if (s.bind === 'musun' && sp < 2.5) {
      const ok = s.pages <= 48;
      add('thin', `책등이 ${sp}mm입니다. 무선 제본은 2.5mm부터 묶입니다.`, `${s.pages}쪽은 풀이 붙을 자리가 모자랍니다. 묶어도 낱장이 빠집니다.`, ok ? '중철로 바꾸기' : null, ok ? { bind: 'jung', pages: Math.ceil(s.pages / 4) * 4 } : null, ['paper/', 't-bind']);
    }
    if (s.bind === 'yang' && s.pages < bind.min) add('yang-min', `양장은 ${bind.min}쪽부터입니다(지금 ${s.pages}쪽).`, '속장이 얇으면 판지 표지가 속장을 붙잡지 못합니다.', sp >= 2.5 ? '무선 제본으로 바꾸기' : '중철로 바꾸기', sp >= 2.5 ? { bind: 'musun' } : { bind: 'jung', pages: Math.ceil(s.pages / 4) * 4 }, ['paper/', 't-bind']);
    if (s.bind === 'yang' && s.pages > bind.max) add('yang-max', `양장은 ${bind.max}쪽까지입니다.`, '그보다 두꺼우면 두 권으로 나눕니다.', `${bind.max}쪽으로 줄이기`, { pages: bind.max }, ['paper/', 't-bind']);
    if (s.bind === 'ring' && (s.pages < bind.min || s.pages > bind.max)) add('ring', `스프링 제본은 ${bind.min}~${bind.max}쪽입니다(지금 ${s.pages}쪽).`, '스프링 굵기가 그 사이만 있습니다.', s.pages > bind.max ? '무선 제본으로 바꾸기' : `${bind.min}쪽으로 맞추기`, s.pages > bind.max ? { bind: 'musun' } : { pages: bind.min }, ['paper/', 't-bind']);
    if (s.bind === 'musun' && s.pages > bind.max) add('musun-max', `무선 제본은 ${bind.max}쪽까지입니다.`, '그보다 두꺼우면 책등이 갈라집니다.', `${bind.max}쪽으로 줄이기`, { pages: bind.max }, ['paper/', 't-bind']);
    if (s.qty > D.MAXQTY) add('max', `한 번에 ${D.MAXQTY}부까지 받습니다(지금 ${s.qty}부).`, '그보다 많으면 오프셋 인쇄소가 더 쌉니다.', `${D.MAXQTY}부로 맞추기`, { qty: D.MAXQTY }, ['price/', 't-tier']);
    if (s.ink === 'color' && s.paper === 'mi80') add('color-paper', '미색모조 80g에 컬러를 찍으면 뒤가 비치고 색이 누렇게 뜹니다.', '얇고 미색이 도는 종이입니다.', '스노우 120g으로 바꾸기', { paper: 'snow120' }, ['paper/', 't-paper']);
    if (s.due && s.due < lead(s)) {
      const d = lead(s), alt = Object.assign({}, s, { bind: s.bind === 'yang' ? 'musun' : s.bind, proof: false });
      const can = lead(alt) <= s.due && (alt.bind !== s.bind || s.proof);
      add('due', `${s.due === 1 ? '내일' : s.due + '일 안'}까지는 어렵습니다. 이 조건은 ${leadLabel(d)}입니다.`, `${s.qty}부${s.bind === 'yang' ? ' · 양장 사흘' : ''}${s.proof ? ' · 교정쇄 이틀' : ''}을 더한 날수입니다.`, can ? (s.proof && alt.bind === s.bind ? '교정쇄 빼기' : '무선 제본으로 바꾸기') : null, can ? { bind: alt.bind, proof: false } : null, ['order/', 't-lead']);
    }
    if (file) {
      const F = D.FILE;
      if (file.bleed !== '' && file.bleed != null && +file.bleed < F.bleed) add('f-bleed', `도련이 ${+file.bleed}mm입니다. ${F.bleed}mm가 있어야 합니다.`, '재단은 0.5~1mm쯤 밀립니다. 여분이 없으면 책 가장자리에 흰 줄이 남습니다.', `도련 ${F.bleed}mm로 다시 내보내기로 표시`, { file: { bleed: F.bleed } }, ['files/', 'f-bleed']);
      if (file.dpi && +file.dpi < F.dpiLow) add('f-dpi', `사진 해상도가 ${+file.dpi}dpi입니다. ${F.dpiLow}dpi 아래는 흐릿하게 찍힙니다.`, `인쇄는 ${F.dpi}dpi가 기준입니다. 화면에서는 멀쩡해 보여도 종이에서는 뭉개집니다.`, '원본 사진으로 바꾸기로 표시', { file: { dpi: F.dpi } }, ['files/', 'f-dpi']);
      else if (file.dpi && +file.dpi < F.dpi && !file.dpiOk) add('f-dpi2', `사진 해상도가 ${+file.dpi}dpi입니다. 찍을 수는 있지만 ${F.dpi}dpi보다 무릅니다.`, '작은 글자가 들어간 그림이면 번져 보일 수 있습니다.', '이대로 찍기로 표시', { file: { dpiOk: true } }, ['files/', 'f-dpi']);
      // 교정쇄를 받기로 했으면 색은 종이에서 확인하므로 알리지 않는다
      if (file.color === 'RGB' && !s.proof) add('f-rgb', 'RGB 파일입니다. CMYK로 바꾸면 형광빛 초록과 파랑이 가라앉습니다.', '모니터는 빛으로, 인쇄는 잉크 네 가지로 색을 냅니다.', '교정쇄 한 부 먼저 받기', { proof: true }, ['files/', 'f-color']);
      if (file.pages && +file.pages !== s.pages) add('f-pages', `파일은 ${+file.pages}쪽인데 주문은 ${s.pages}쪽입니다.`, '쪽수가 다르면 값과 책등 두께가 달라집니다.', `주문을 ${+file.pages}쪽으로 맞추기`, { pages: +file.pages }, ['files/', 'f-check']);
    }
    return out;
  }

  // 문장 → 규격. 읽은 것은 chips, 읽지 못한 낱말은 unknown 으로 돌려준다(짐작하지 않는다)
  function read(text) {
    let rest = ' ' + String(text || '').replace(/[,，·\n\t]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const patch = {}, chips = [];
    const take = (re, fn) => { const m = rest.match(re); if (!m) return false; const r = fn(m); if (r === false) return false; rest = rest.replace(m[0], ' '); return true; };
    const chip = (k, label, raw) => chips.push({ k, label, raw: raw.trim() });
    for (const z of D.SIZES) for (const a of [z.name].concat(z.alias)) take(new RegExp('(^|[^A-Za-z0-9가-힣])' + a + '(?![0-9])', 'i'), (m) => { if (patch.size) return false; patch.size = z.id; chip('size', z.name + ' (' + z.mm + 'mm)', m[0]); });
    take(/(\d{1,4})\s*(쪽|페이지|p\b|P\b|page)/, (m) => { patch.pages = +m[1]; chip('pages', m[1] + '쪽', m[0]); });
    take(/(\d{1,5})\s*(부|권|개)(?![가-힣]*제본)/, (m) => { patch.qty = +m[1]; chip('qty', m[1] + '부', m[0]); });
    if (!patch.qty) take(/(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무|서른|마흔|쉰|백|이백|삼백)\s*(부|권)/, (m) => { patch.qty = KNUM[m[1]]; chip('qty', KNUM[m[1]] + '부', m[0]); });
    for (const b of D.BINDS) for (const a of b.alias) take(new RegExp(a + '(\\s*제본)?'), (m) => { if (patch.bind) return false; patch.bind = b.id; chip('bind', b.name, m[0]); });
    take(/(컬러|칼라|올컬러|풀컬러|색 인쇄)/, (m) => { patch.ink = 'color'; chip('ink', '컬러', m[0]); });
    take(/(흑백|먹 1도|1도)/, (m) => { patch.ink = 'bw'; chip('ink', '흑백', m[0]); });
    for (const c of D.COVERS) for (const a of c.alias) take(new RegExp(a + '(\\s*표지)?'), (m) => { if (patch.cover) return false; patch.cover = c.id; chip('cover', '표지 ' + c.name, m[0]); });
    for (const p of D.PAPERS) for (const a of [p.name].concat(p.alias).sort((x, y) => y.length - x.length)) take(new RegExp(a.replace(/\s/g, '\\s*') + '(\\s*\\d{2,3}\\s*g)?'), (m) => { if (patch.paper) return false; patch.paper = p.id; chip('paper', '내지 ' + p.name, m[0]); });
    take(/(교정쇄|교정지|샘플 먼저|시험 인쇄)/, (m) => { patch.proof = true; chip('proof', '교정쇄 한 부 먼저', m[0]); });
    take(/(방문 수령|직접 수령|찾으러|방문)/, (m) => { patch.ship = 'pickup'; chip('ship', '충무로 방문 수령', m[0]); });
    take(/(오늘|당일)\s*(까지|안에|중)?/, (m) => { patch.due = 0; chip('due', '오늘까지', m[0]); });
    take(/내일\s*(까지|안에|중)?/, (m) => { patch.due = 1; chip('due', '내일까지', m[0]); });
    take(/모레\s*(까지|안에)?/, (m) => { patch.due = 2; chip('due', '모레까지', m[0]); });
    take(/(\d{1,2})\s*일\s*(안에|안|내|뒤|후|까지)/, (m) => { patch.due = +m[1]; chip('due', m[1] + '일 안에', m[0]); });
    take(/(이번 주|금주)\s*(안에|까지|내)?/, (m) => { patch.due = 4; chip('due', '이번 주 안에(나흘로 봄)', m[0]); });
    const STOP = /^(제본|책|인쇄|으로|로|을|를|이|가|은|는|에|도|만|좀|요|주세요|해주세요|해|줘|찍어|찍고|찍을|싶어요|싶습니다|부탁|부탁드립니다|합니다|입니다|이고|하고|이랑|랑|와|과|그리고|한|것|거|걸로|로요|이요|표지|내지|종이|판형|크기|사이즈|쪽수|부수|견적|얼마|얼마예요|가격|값|내|주문|주문하면|주문할게요|해서|받고|받을|수|있나요|되나요|인가요|까지)$/;
    const unknown = rest.trim().split(' ').filter((w) => w && !STOP.test(w) && !/^[.!?~]+$/.test(w));
    return { patch, chips, unknown };
  }

  // 한 요청에 세 안. 값 · 날짜 · 오래가기 축으로 낸다
  function options(spec) {
    const s = norm(spec), outs = [];
    const mk = (id, name, why, patch) => { const sp = norm(Object.assign({}, s, patch)); const w = check(sp); outs.push({ id, name, why, patch, quote: quote(sp), warns: w.length }); };
    const thinOk = s.pages <= 48;
    mk('cheap', '가장 싸게', thinOk ? '철심 두 개로 묶는 중철이 가장 쌉니다. 종이는 기본 미색모조.' : '풀로 묶는 무선 제본에 기본 종이. 값이 가장 낮습니다.', { bind: thinOk ? 'jung' : 'musun', pages: thinOk ? Math.ceil(s.pages / 4) * 4 : s.pages, paper: s.ink === 'color' ? 'snow120' : 'mi80', cover: 'snow250', proof: false });
    const flat = s.pages >= 20 && s.pages <= 300;
    mk('flat', '펼쳐 놓고 볼 책', flat ? '스프링으로 엮어 180도로 펼쳐집니다. 뒤가 덜 비치는 도톰한 종이로.' : '이 쪽수는 스프링 굵기가 없습니다. 가운데까지 펼쳐지는 중철로 묶습니다.', { bind: flat ? 'ring' : 'jung', pages: flat ? s.pages : Math.min(48, Math.ceil(s.pages / 4) * 4), paper: s.ink === 'color' ? 'snow120' : 'baek100', cover: 'snow250' });
    mk('keep', '오래 두고 볼 책', s.pages >= 48 ? '실로 꿰매 판지 표지를 입히는 양장. 사흘이 더 걸립니다.' : '48쪽이 안 되어 양장은 못 합니다. 도톰한 종이에 중철로 묶습니다.', s.pages >= 48 ? { bind: 'yang', paper: s.ink === 'color' ? 'snow120' : 'baek100', cover: 'rende240' } : { bind: 'jung', pages: Math.ceil(s.pages / 4) * 4, paper: s.ink === 'color' ? 'snow120' : 'baek100', cover: 'rende240' });
    return outs;
  }

  // 붙여넣은 주문 목록 → 줄마다 규격. 판형 · 쪽수 · 부수 가운데 쪽수가 없으면 읽지 못한 줄로 둔다
  function paste(text) {
    return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const r = read(line), ok = !!r.patch.pages;
      const sizes = D.SIZES.flatMap((z) => [z.name].concat(z.alias)).join('|');
      let title = line.split(/[,:]/)[0].trim();
      if (/\d/.test(title) || title.length > 24) title = (line.match(new RegExp('^(.*?)\\s+(?=(' + sizes + ')|\\d)', 'i')) || [])[1] || '';
      title = title.replace(/^[「『"']|[」』"']$/g, '').trim();
      const clean = (w) => w.replace(/[:;「」『』"']/g, '');
      return { line, ok, title: ok ? title : '', patch: r.patch, chips: r.chips, unknown: r.unknown.map(clean).filter((w) => w && !(ok && title && title.includes(w))), why: ok ? '' : '쪽수를 찾지 못했습니다' };
    });
  }

  g.HK = { quote, check, read, options, paste, norm, won, spine, lead, leadLabel, tier, by, r10 };
})(globalThis);
