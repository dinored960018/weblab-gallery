// 빈방 — 셈. 짐 부피를 더해 방을 고르고 값을 센다. 지도와 목록, 요금 쪽을 만드는 build.mjs 가 이 한 곳을 같이 쓴다.
// 규칙(화면에도 같은 말로 적는다)
//  1. 짐 부피를 더한다.
//  2. 방 부피의 70%를 「채울 수 있는 부피」로 본다. 자주 꺼낼 짐이면 50%.
//  3. 짐이 그 안에 들어가는 가장 작은 방을 고른다.
//  4. 세울 수 있는 짐은 방 높이, 세울 수 없는 짐은 바닥의 긴 변보다 짧아야 한다. 길면 한 칸 큰 방.
//  5. 방값 × 달수 − 달수 할인 + 자물쇠.
(function (G) {
  'use strict';
  const D = G.BBD;
  const byId = (id) => D.ITEMS.find((i) => i.id === id);
  const room = (id) => D.ROOMS.find((r) => r.id === id);
  const c = (n) => Math.round(n * 100); // 0.01㎥ 단위 정수
  const won = (n) => n.toLocaleString('ko-KR') + '원';
  const ko = (v) => { const m = Math.floor(v / 10000), k = Math.floor((v % 10000) / 1000); return (m ? m + '만' : '') + (k ? (m ? ' ' : '') + k + '천' : '') + '원'; }; // 3만 9천원
  const mo = (n) => ['', '한', '두', '석', '넉', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'][n] + ' 달';
  const man = (v) => (v / 10000).toFixed(1).replace(/\.0$/, '') + '만'; // 핀에 적는 3.9만
  const josa = (w, a, b) => { const x = w.charCodeAt(w.length - 1); if (x < 0xac00 || x > 0xd7a3) return w + (/[013678]$/.test(w) ? a : b); return w + ((x - 0xac00) % 28 ? a : b); }; // 받침 있으면 a
  const m3 = (cc) => (cc / 100).toFixed(2) + '㎥';
  const capOf = (r, fill) => Math.floor(r.w * r.d * r.h * fill * 100 + 1e-6);

  // list: { id: 수량 }
  function sum(list) {
    let vol = 0, kg = 0, n = 0; const rows = [];
    for (const [id, q] of Object.entries(list || {})) {
      const it = byId(id); if (!it || !(q > 0)) continue;
      vol += c(it.vol) * q; kg += it.kg * q; n += q; rows.push({ it, q, vol: c(it.vol) * q, kg: it.kg * q });
    }
    return { vol, kg, n, rows };
  }

  // 방 고르기. opt: { fill, ground(지상층만), min(방 id, 이 방부터) }
  function pick(list, opt) {
    opt = opt || {}; const fill = opt.fill || D.FILL; const s = sum(list);
    const tried = []; let start = 0;
    if (opt.min) start = Math.max(0, D.ROOMS.findIndex((r) => r.id === opt.min));
    for (let i = start; i < D.ROOMS.length; i++) {
      const r = D.ROOMS[i], cap = capOf(r, fill);
      if (opt.ground && !r.humid) { tried.push({ r, why: 'ground' }); continue; }
      if (s.vol > cap) { tried.push({ r, why: 'vol', cap }); continue; }
      const floorLong = Math.max(r.w, r.d);
      const long = s.rows.find(({ it }) => (it.stand ? it.long > Math.max(r.h, floorLong) : it.long > floorLong));
      if (long) { tried.push({ r, why: 'long', it: long.it, floorLong }); continue; }
      return { room: r, cap, used: s.vol, pct: s.vol ? Math.max(1, Math.round(s.vol / cap * 100)) : 0, tried, sum: s, fill };
    }
    return { room: null, tried, sum: s, used: s.vol, fill };
  }

  const stay = (months) => D.STAY.slice().reverse().find((t) => months >= t.min) || D.STAY[0];

  // 견적 줄. st: { items, months, lock(자물쇠 필요), mode: cheap|often|long, min }
  function quote(st) {
    const mode = st.mode || 'cheap';
    const p = pick(st.items, { fill: mode === 'often' ? D.FILL_OFTEN : D.FILL, ground: mode === 'long', min: st.min });
    if (!p.room) return { pick: p, lines: [], ok: false };
    const months = Math.max(1, Math.min(36, st.months || 1)), t = stay(months), r = p.room;
    const base = r.price * months, off = Math.round(base * t.off / 100), lock = st.lock === false ? 0 : D.LOCK;
    const lines = [
      { key: 'room', label: `${r.name} 방값`, calc: `${won(r.price)} × ${months}달`, amount: base, rule: '방값', src: ['price/', 'row-' + r.id] },
      { key: 'off', label: `달수 할인 ${t.off}%`, calc: t.off ? t.name : '석 달부터 뺍니다', amount: -off, rule: '할인표', src: ['price/', 'stay-' + t.min] },
      { key: 'lock', label: '자물쇠', calc: lock ? '첫 달에 한 번' : '가져가십니다', amount: lock, rule: '그 밖의 값', src: ['price/', 'etc-lock'] },
    ];
    const monthly = Math.round((base - off) / months);
    return { pick: p, lines, ok: true, months, stay: t, monthly, total: base - off + lock, first: monthly + lock, room: r };
  }

  // 놓친 것 알림. 고칠 수 있는 것은 fix 를 단다
  function alerts(st) {
    const out = [], q = quote(st), s = q.pick.sum;
    if (!s.n) return out;
    if (!q.ok) {
      const last = D.ROOMS[D.ROOMS.length - 1];
      const longFail = q.pick.tried.find((t) => t.r.id === last.id && t.why === 'long');
      out.push(longFail
        ? { id: 'toolong', t: `${josa(longFail.it.name, '이', '가')} 너무 깁니다.`, d: `길이가 ${longFail.it.long}m라 가장 큰 2평 방에도 들어가지 않습니다.`, src: ['price/', 'row-r20'] }
        : { id: 'over', t: '2평 방에도 다 들어가지 않습니다.', d: `짐이 ${m3(s.vol)}인데 2평 방에는 ${m3(capOf(last, q.pick.fill))}까지 넣습니다. 짐을 줄이시거나 방을 두 칸 빌리셔야 합니다.`, src: ['price/', 'row-r20'] });
      return out;
    }
    const r = q.room;
    const bump = q.pick.tried.filter((t) => t.why === 'long').pop();
    if (bump) out.push({ id: 'long', t: `${bump.it.name} 때문에 ${r.name}으로 골랐습니다.`, d: `${josa(bump.it.name, '은', '는')} ${bump.it.long}m인데 ${bump.r.name} 방 바닥은 ${bump.floorLong}m입니다.`, src: ['price/', 'row-' + r.id] });
    const humid = s.rows.filter((x) => x.it.humid);
    if (humid.length && !r.humid && !(st.ack || []).includes('humid')) {
      const up = D.ROOMS.find((x) => x.humid);
      out.push({ id: 'humid', t: `${josa(humid.map((x) => x.it.name).join(' · '), '은', '는')} 습기에 약합니다.`, d: '지하에는 제습기만 돌립니다. 2층부터는 습도를 45~55%로 맞춥니다.', fix: [{ k: 'min', v: up.id, label: `2층 방으로 바꾸기(한 달 ${ko(up.price - r.price)} 더)` }, { k: 'ack', v: 'humid', label: '지하에 두기' }], src: ['price/', 'row-r03'] });
    }
    const heavy = s.rows.filter((x) => x.it.kg > D.HEAVY);
    if (heavy.length) out.push({ id: 'heavy', t: `${josa(heavy.map((x) => x.it.name).join(' · '), '은', '는')} 바닥에 둡니다.`, d: `한 개가 ${D.HEAVY}kg을 넘으면 선반에 올리지 않습니다.`, src: ['guide/', 'pack-heavy'] });
    if (s.rows.some((x) => x.it.id === 'fridge' || x.it.id === 'washer')) out.push({ id: 'power', t: '방 안에는 콘센트가 없습니다.', d: '냉장고와 세탁기는 비우고 말려서 문을 열어 둡니다.', src: ['guide/', 'pack-dry'] });
    return out;
  }

  // 세 가지 안
  function options(items, months) {
    const mk = (mode, m, name, why) => { const q = quote({ items, months: m, mode }); return { mode, months: m, name, why, q }; };
    const all = [
      mk('cheap', months || 1, '가장 싸게', '방의 70%까지 채웁니다.'),
      mk('often', months || 1, '자주 꺼낼 때', '방의 절반만 채워 드나들 자리를 남깁니다.'),
      mk('long', Math.max(12, months || 1), '오래 둘 때', '습도를 맞추는 2층부터 고르고 열두 달로 셈합니다.'),
    ].filter((o) => o.q.ok);
    // 방과 값이 같으면 한 줄만 둔다. 짐이 방의 절반이 안 되면 앞의 두 가지가 같다
    const [x, y] = all;
    if (x && y && x.mode === 'cheap' && y.mode === 'often' && x.q.room.id === y.q.room.id) { x.why = '방의 절반도 안 차서 자주 꺼내기에도 넉넉합니다.'; all.splice(1, 1); }
    return all;
  }

  // ── 문장 읽기 ──────────────────────────────────────────
  const NUM = { 하나: 1, 둘: 2, 셋: 3, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열두: 12, 열: 10, 스무: 20, 한: 1, 두: 2, 세: 3, 석: 3, 네: 4, 넉: 4, 반: 0 };
  const NUMRE = '(\\d+|하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열두|열|스무|한|두|세|석|네|넉)';
  const COUNTER = '(개|채|대|벌|장|짝|박스|상자|통|그루|켤레|권)';
  const num = (s) => (/^\d+$/.test(s) ? +s : NUM[s] || 1);
  const reOf = (w) => w.split(' ').map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s?');
  const STOP = /^(그리고|이랑|랑|하고|과|와|및|좀|정도|쯤|약|동안|맡길게요|맡기려고요|맡기고|맡길|맡기려고|맡겨요|맡깁니다|맡길래요|싶어요|싶습니다|보관|보관할|넣을|넣고|넣어요|넣을게요|있어요|있습니다|합니다|해요|할게요|할래요|입니다|이요|요|주세요|됩니까|되나요|얼마|얼마예요|얼마입니까|방|짐|것|거|들|전부|다|우리|집|제|저|내|한번|견적|알려|주십시오|묵을|묵습니다|입실|오늘|내일|이번|다음|주|달|개월)$/;
  const JOSA = /(이랑|하고|랑|과|와|도|을|를|은|는|이|가|요|만|에|로|으로|까지)$/;

  function parse(text) {
    const src = String(text || ''); const used = new Array(src.length).fill(false);
    const mark = (a, b) => { for (let i = a; i < b; i++) used[i] = true; };
    const free = (a, b) => { for (let i = a; i < b; i++) if (used[i]) return false; return true; };
    const out = { items: {}, months: null, banned: [], unknown: [], read: [] };
    // 달수
    let m;
    const mre = new RegExp(NUMRE + '\\s?(달|개월)|(반\\s?년)|(일\\s?년|1\\s?년|한\\s?해)', 'g');
    while ((m = mre.exec(src))) { out.months = m[3] ? 6 : m[4] ? 12 : num(m[1]); mark(m.index, m.index + m[0].length); out.read.push({ k: 'months', word: m[0], v: out.months }); }
    // 안 받는 손님
    const qty = new RegExp('^\\s?' + NUMRE + '\\s?' + COUNTER);
    for (const ban of D.BAN) for (const w of ban.say) {
      const re = w.length === 1 ? new RegExp('(^|[\\s,])' + w + '(?=(이랑|하고|랑|과|와|도|을|를|은|는|이|가)?($|[\\s,.]))', 'g') : new RegExp(reOf(w), 'g');
      while ((m = re.exec(src))) { const a = m.index + (w.length === 1 ? m[1].length : 0), b = a + (w.length === 1 ? 1 : m[0].length); if (!free(a, b)) continue; mark(a, b); out.banned.push({ word: src.slice(a, b), ban }); const qm = qty.exec(src.slice(b)); if (qm && free(b, b + qm[0].length)) mark(b, b + qm[0].length); }
    }
    // 짐. 긴 말부터 찾고, 글에 나온 차례로 수를 붙인다
    const hits = [];
    const words = []; for (const it of D.ITEMS) for (const w of it.say) words.push([w, it]);
    words.sort((x, y) => y[0].replace(/ /g, '').length - x[0].replace(/ /g, '').length);
    for (const [w, it] of words) { const re = new RegExp(reOf(w), 'g'); while ((m = re.exec(src))) { if (!free(m.index, m.index + m[0].length)) continue; mark(m.index, m.index + m[0].length); hits.push({ a: m.index, b: m.index + m[0].length, it, word: m[0] }); } }
    hits.sort((x, y) => x.a - y.a);
    const after = new RegExp('^\\s?' + NUMRE + '\\s?' + COUNTER + '?(?!의|\\s?(달|개월))');
    const before = new RegExp('(\\d+)\\s?' + COUNTER + '?의?\\s?$');
    for (const h of hits) {
      let q = null; const rest = src.slice(h.b), am = after.exec(rest);
      if (am && free(h.b, h.b + am[0].length) && (/\d/.test(am[1]) || am[2] || /^(하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉)$/.test(am[1]))) { q = num(am[1]); mark(h.b, h.b + am[0].length); }
      else { const bm = before.exec(src.slice(0, h.a)); if (bm && free(bm.index, h.a)) { q = num(bm[1]); mark(bm.index, h.a); } }
      const id = h.it.id;
      if (q === null) { if (!out.items[id]) out.items[id] = 1; } else out.items[id] = Math.min(99, (out.read.some((r) => r.id === id && r.explicit) ? out.items[id] : 0) + q);
      out.read.push({ k: 'item', id, word: h.word, v: out.items[id], explicit: q !== null });
    }
    // 남은 말
    let buf = ''; const left = [];
    for (let i = 0; i <= src.length; i++) { if (i < src.length && !used[i] && !/[\s,.·、!?~]/.test(src[i])) buf += src[i]; else { if (buf) left.push(buf); buf = ''; } }
    const junk = new RegExp('^(' + NUMRE + ')?' + COUNTER + '?$');
    for (let w of left) { if (/^\d+$/.test(w)) { out.unknown.push(w); continue; } if (STOP.test(w) || junk.test(w)) continue; const w2 = w.replace(JOSA, ''); if (!w2 || STOP.test(w2) || junk.test(w2)) continue; out.unknown.push(w); }
    return out;
  }

  // 붙여넣은 목록: 줄마다 읽는다
  function parseLines(text) {
    return String(text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean).map((line) => {
      const p = parse(line); const ids = Object.keys(p.items);
      if (p.banned.length) return { line, ok: false, why: 'ban', ban: p.banned[0] };
      if (ids.length === 1 && !p.unknown.length) return { line, ok: true, id: ids[0], q: p.items[ids[0]] };
      if (ids.length > 1) return { line, ok: false, why: 'many' };
      if (ids.length === 1) return { line, ok: false, why: 'extra', extra: p.unknown.join(' ') };
      return { line, ok: false, why: 'none' };
    });
  }

  const vacant = (rid) => D.UNITS[rid].filter((u) => u.v);
  const vacantAll = () => D.ROOMS.reduce((n, r) => n + vacant(r.id).length, 0);

  G.BB = { byId, room, sum, pick, quote, alerts, options, parse, parseLines, stay, capOf, won, ko, mo, man, josa, m3, vacant, vacantAll };
})(globalThis);
