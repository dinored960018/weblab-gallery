// 꽃같은소리 첫 화면. 용도와 한 줄로 꽃다발을 고르고, 벌어진 칸에서 카드 글을 고쳐 주문서까지 간다. AI 없이 data.mjs 의 표와 규칙으로만 답한다.
(() => {
  const { SHOP, WHO, SAY, BOUQUETS, ASK } = globalThis.KK, $ = (s, r = document) => r.querySelector(s), grid = $('#og-grid'), HOW = SHOP.how;
  const demo = /[?&]ax=([1-9]|10)(&|$)/.test(location.search), KEY = 'kkot';
  const won = (n) => n.toLocaleString('ko-KR') + '원', by = (id) => BOUQUETS.find((b) => b.id === id), num = (n, c) => `${n} ${c}${/안개꽃|스타티스|가지|블루|왁스|솔리다고|유칼립|금어초/.test(n) ? '대' : '송이'}`, has = (b) => b.stem.map(([n, c]) => num(n, c)).join(', ');
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids.filter((k) => k != null)); return e; };
  const btn = (text, f, className = 'txt') => { const b = el('button', { type: 'button', className, textContent: text }); b.onclick = f; return b; };

  // ── 손님이 적던 값. 이 탭에만 남고, 기능 보기(?ax=)는 여기에 쓰지 않는다
  let S = { line: '', kind: '', who: '', max: 0, col: '', flower: '', no: [], view: '', typed: {}, log: {}, open: '', step: '', form: {}, list: '' };
  if (!demo) try { S = { ...S, ...JSON.parse(sessionStorage.getItem(KEY) || '{}') }; } catch { /* 깨진 값은 버린다 */ }
  const save = () => { if (!demo) try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장이 막힌 브라우저 */ } };

  // ── 언제 받을 수 있나 (서울 시각)
  const seoul = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d).map((x) => [x.type, +x.value])); return { ...p, wd: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(), m: p.hour * 60 + p.minute }; };
  const hm = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  const nextOpen = (n, from = 0) => { let k = from || (n.wd !== SHOP.off && n.hour < SHOP.cut ? 0 : 1); while ((n.wd + k) % 7 === SHOP.off) k++; return k; };
  const dayName = (n, k) => { const d = new Date(Date.UTC(n.year, n.month - 1, n.day + k)); return `${k === 0 ? '오늘' : `${k === 1 ? '내일 ' : ''}${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${'일월화수목금토'[d.getUTCDay()]})`}`; };
  const waits = (b, n = seoul()) => b.from && (n.month < b.from || n.month > b.from + 1);
  // 계산한 차례를 그대로 돌려준다. 화면의 「계산 과정」이 이것을 적는다
  function plan(b, how = 'pick') {
    const n = seoul(), h = HOW[how]; if (waits(b, n)) return { wait: true, at: `${b.from}월, 꽃이 들어오는 날`, steps: [[`${b.flower} 들어오는 때`, `${b.from}월`], ['알려 드리는 법', '들어오는 날 전화']], slots: [] };
    const k = nextOpen(n), t0 = k ? SHOP.open * 60 : Math.max(n.m, SHOP.open * 60), raw = t0 + b.min + h.go, t = Math.ceil(raw / 10) * 10, day = dayName(n, k);
    const steps = [['지금', `${dayName(n, 0)} ${hm(n.m)}`], ['만들기 시작', `${day} ${hm(t0)}`], ['꽃다발 만드는 시간', `${b.min}분`], ...(h.go ? [['배달 가는 시간', `${h.go}분`]] : []), ['10분 단위로 올림', `${day} ${hm(t)}`]];
    const slots = [[k, t]]; for (let m = Math.ceil((t + 1) / 30) * 30; m <= h.last; m += 30) slots.push([k, m]);
    const k2 = nextOpen(n, k + 1); for (let m = Math.ceil((SHOP.open * 60 + b.min + h.go) / 30) * 30; m <= h.last; m += 30) slots.push([k2, m]);
    const why = k ? (n.wd === SHOP.off ? '일요일은 쉬는 날이라' : '당일 주문이 마감되어') + ' 다음 영업일로 넘깁니다.' : n.m < SHOP.open * 60 ? '아직 문을 열기 전이라 9시부터 셉니다.' : '';
    return { at: `${day} ${hm(t)}`, steps, slots: slots.map(([d, m]) => `${dayName(n, d)} ${hm(m)}`), why };
  }
  { const n = seoul(), k = nextOpen(n); $('#cut').textContent = k ? `지금 주문하시면 ${dayName(n, k)}에 만듭니다` : '당일 주문 오후 6시 마감'; }

  // ── 카드 글: 표에서 고르고, 받는 분에 맞춰 말투를 바꾼다
  const forms = (k, i) => SAY[k].t[i][0].split('|');
  function sentence(k, i, who) {
    const pool = SAY[k].t, n = pool.length, tone = who ? WHO[who][1] : -1;
    for (let j = 0; j < n; j++) { const q = (i + j) % n, only = pool[q][2], v = forms(k, q); if (who && only && only !== who) continue; const t = v[tone < 0 ? pool[q][1] : tone]; if (t) return t; }
    const v = forms(k, i); return v[pool[i][1]]; // 조문처럼 말투가 하나뿐이면 그대로 둔다
  }
  const pool = (k, who) => [...new Set(SAY[k].t.map((_, i) => sentence(k, i, who)))];
  const seat = (text) => { for (const k in SAY) for (let i = 0; i < SAY[k].t.length; i++) if (forms(k, i).includes(text)) return [k, i]; return null; };
  // 손님이 직접 적은 글: 문장 끝을 표에서 찾아 바꾸고, 표에 없는 끝은 그대로 두고 알린다
  const END = [['미안해', '죄송해요', '죄송합니다'], ['고마워', '고마워요', '감사합니다'], ['축하해', '축하드려요', '축하드립니다'], ['사랑해', '사랑해요', '사랑합니다'], ['좋아해', '좋아해요', '좋아합니다'], ['건강해', '건강하세요', '건강하십시오'], ['부탁해', '부탁드려요', '부탁드립니다'], ['쉬어', '쉬세요', '쉬십시오'], ['할게', '할게요', '하겠습니다'], ['갈게', '갈게요', '가겠습니다'], ['살게', '살게요', '사겠습니다'], ['들를게', '들를게요', '들르겠습니다'], ['줄게', '드릴게요', '드리겠습니다'], ['줘', '주세요', '주십시오'], ['보자', '봬요', '뵙겠습니다'], ['먹자', '먹어요', '드시지요'], ['지내지', '지내시죠', '지내십니까'], ['있어', '있어요', '있습니다'], ['없어', '없어요', '없습니다'], ['보내', '보내요', '보냅니다'], ['처음이야', '처음이에요', '처음입니다'], ['이야', '이에요', '입니다']];
  const past = (w) => /[가-힣]어$/.test(w) && (w.charCodeAt(w.length - 2) - 0xac00) % 28 === 20; // ㅆ 받침 + 어
  function convert(text, tone) {
    const left = [], out = text.replace(/[^.?!\n]+/g, (s) => {
      const t = s.trimEnd(), tail = s.slice(t.length); if (!t.trim()) return s;
      const row = END.find((r) => r.some((e) => t.endsWith(e))); let v = t;
      if (row) { const e = row.filter((x) => t.endsWith(x)).sort((a, b) => b.length - a.length)[0]; v = t.slice(0, -e.length) + row[tone]; }
      else { const base = t.replace(/습니다$/, '어').replace(/요$/, ''); if (past(base)) v = [base, base + '요', base.slice(0, -1) + '습니다'][tone]; else if (!/[요다까오]$/.test(t) === (tone === 0)) v = t; else left.push(t.trim()); }
      if (tone) v = v.replace(/(^|\s)내가(?=\s)/g, '$1제가').replace(/(^|\s)나는(?=\s)/g, '$1저는').replace(/(^|\s)나랑(?=\s)/g, '$1저랑').replace(/(^|\s)내(?=\s)/g, '$1제'); else v = v.replace(/(^|\s)제가(?=\s)/g, '$1내가').replace(/(^|\s)저는(?=\s)/g, '$1나는').replace(/(^|\s)저랑(?=\s)/g, '$1나랑');
      return v + tail;
    });
    return { out, left };
  }
  const levelOf = (s) => (/(니다|니까|시오|시지요)$/.test(s) ? 2 : /[요죠]$/.test(s) ? 1 : 0);
  const levels = (t) => [...new Set((t.match(/[^.?!\n]+/g) || []).map((s) => s.trim()).filter((s) => s.length > 3).map(levelOf))];
  const kindOf = (t) => (/명복|고인|조의|부의|위로드/.test(t) ? 'mourn' : /수술|퇴원|입원|병원|쾌유|병실/.test(t) ? 'sick' : /합격|개업|승진|졸업|취업|결혼 ?을? 축하/.test(t) ? 'congrats' : /생일|생신/.test(t) ? 'birth' : '');

  // ── 피할 꽃과 까닭
  function avoid(b, k) {
    if (k === 'mourn') return b.col === '하양' ? '' : /빨강|버건디/.test(b.col) ? '붉은 꽃은 조문에 쓰지 않습니다.' : '조문에는 색이 화려한 꽃을 피합니다.';
    if (k === 'sick') return b.smell ? `${b.flower}은 향이 강해 병실에서 피합니다.` : /빨강|버건디/.test(b.col) ? '붉은 꽃은 피가 떠올라 병문안에 피하는 분이 많습니다.' : b.id === 'md-05' ? '흰 국화는 장례에 쓰는 꽃이라 병문안에는 피합니다.' : '';
    return k && b.id === 'md-05' ? `흰 국화는 장례에 쓰는 꽃이라 ${SAY[k].name}에는 피합니다.` : '';
  }
  const SAFE = { mourn: 'md-05', sick: 'hj-04' };

  // ── 벌어진 칸
  const kindNow = (b) => (S.kind && b.when.some(([w]) => w === S.kind) ? S.kind : S.view === 'avoid' && S.kind ? S.kind : b.when[0][0]);
  const baseText = (b) => { const k = kindNow(b), w = b.when.find(([x]) => x === k); return sentence(k, w ? w[1] : 0, S.who); };
  const key = (b) => S.kind + '|' + b.id, textOf = (b) => S.typed[key(b)] ?? baseText(b);
  const cap = (t) => { const s = t.length <= 19 ? t : (t.match(/^.*?[.?!](?=\s|$)/) || [t])[0]; return [s, t.slice(s.length)]; };
  const caption = (li) => { const e = $('.say', li), [a, z] = cap(textOf(by(li.dataset.id)).trim()); e.replaceChildren(a || ' ', el('i', { textContent: z })); };

  const wall = WALL(grid, { label: '고른 꽃다발', fill: (p, li) => { p.b = by(li.dataset.id); wall.picture(p, p.b.id, p.b.name + ' 사진'); p.step = ''; S.open = p.b.id; S.step = ''; bouquet(p); }, change: () => { if (!wall.open) S.open = S.step = ''; save(); } });
  const li = (id) => wall.items.find((l) => l.dataset.id === id);

  function write(p, text, what) { // 카드 글을 바꾸고 기록한다
    const b = p.b, before = textOf(b); if (text === before) return; const log = (S.log[key(b)] ||= []);
    if (what === '직접 고침' && log.at(-1)?.what === what && !log.at(-1).done) log.at(-1).after = text; else log.push({ what, before, after: text });
    if (log.length > 6) log.shift(); S.typed[key(b)] = text; caption(p.li); save();
  }
  function bouquet(p, focus) {
    const b = p.b, area = el('textarea', { value: textOf(b), maxLength: 60, rows: 2, spellcheck: false, id: 'card' }), left = el('span'), tips = el('div', { className: 'tips' }), hist = el('div', { className: 'hist' }), ready = el('div', { className: 'ready' });
    const note = el('p', { className: 'note', role: 'status' }), pl = plan(b); p.step = S.step = '';
    const sync = (t) => { area.value = t; draw(); }, k = () => kindOf(area.value) || kindNow(b);
    function draw() {
      left.textContent = `${area.value.length} / 60자`; const out = []; tips.replaceChildren();
      const why = avoid(b, k()); if (why) { const s = SAFE[k()] || b.when[0][0] && 'hh-10'; out.push(el('p', {}, why + ' ', btn(`${by(s).name} 보기`, () => move(s, area.value)))); }
      const t = area.value.trim(), lv = levels(t);
      if (k() === 'mourn' && /축하|호상|행복|파이팅|ㅋ|ㅎ|!/.test(t)) { const w = t.match(/축하|호상|행복|파이팅|ㅋ+|ㅎ+|!/)[0]; out.push(el('p', {}, `조문 카드에는 「${w}」 같은 표현을 쓰지 않습니다. `, btn('조문 글로 바꾸기', () => { write(p, sentence('mourn', 0, ''), '조문 글로 바꿈'); sync(textOf(b)); }))); }
      else if (k() === 'sick' && /마지막|영원히|하늘나라|죽/.test(t)) out.push(el('p', {}, `병문안 카드에서 「${t.match(/마지막|영원히|하늘나라|죽/)[0]}」 같은 말은 빼시는 것이 좋습니다.`));
      if (lv.includes(0) && lv.length > 1) out.push(el('p', {}, '반말과 존댓말이 섞였습니다. ', btn('존댓말로 맞추기', () => { write(p, convert(area.value, lv.includes(2) ? 2 : 1).out, '존댓말로 맞춤'); sync(textOf(b)); })));
      if (/\p{Extended_Pictographic}/u.test(t)) out.push(el('p', {}, '이모지는 손으로 옮겨 적지 못합니다. ', btn('이모지 빼기', () => { write(p, area.value.replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, '').trim(), '이모지 뺌'); sync(textOf(b)); })));
      tips.append(...out.slice(0, 2)); history(); if (wall.open === p) wall.fit(p);
    }
    let all = false;
    function history() {
      const log = S.log[key(b)] || []; hist.replaceChildren(); if (!log.length) return;
      const row = (r, i) => el('li', {}, el('q', { textContent: r.before || '빈 카드' }), el('span', { textContent: `에서 ${r.what}` }), btn('되돌리기', () => { const back = r.before; log.splice(i); if (log.length) log.at(-1).done = true; S.typed[key(b)] = back; caption(p.li); save(); sync(back); note.textContent = '바꾸기 전 글로 되돌렸습니다.'; area.focus({ preventScroll: true }); }));
      const show = all ? log.map((r, i) => [r, i]).reverse() : [[log.at(-1), log.length - 1]]; hist.append(el('ol', { ariaLabel: '카드 글 바꾼 기록' }, ...show.map(([r, i]) => row(r, i))));
      if (log.length > 1) { const t = btn(all ? '기록 접기' : `기록 ${log.length}개 모두 보기`, () => { all = !all; draw(); $('.more', hist)?.focus(); }); t.classList.add('more'); hist.append(t); }
    }
    area.oninput = () => { write(p, area.value, '직접 고침'); draw(); };
    const who = el('div', { className: 'who', role: 'group', ariaLabel: '받는 분' }, el('span', { textContent: '받는 분' }), ...Object.entries(WHO).map(([w, [n]]) => { const x = btn(n, () => setWho(w), 'opt'); x.dataset.who = w; x.ariaPressed = String(S.who === w); return x; }));
    function setWho(w) {
      const t = area.value, at = seat(t), tone = WHO[w][1]; S.who = w; who.querySelectorAll('button').forEach((x) => { x.ariaPressed = String(x.dataset.who === w); }); note.textContent = '';
      let next = t; if (at?.[0] === 'love' && !/love|friend/.test(w)) note.textContent = '고백 글은 연인과 친구에게 쓰는 말로만 준비했습니다.';
      else if (at) { next = sentence(at[0], at[1], w); if (at[0] === 'mourn') note.textContent = '조문 글은 받는 분이 누구든 같은 말로 적습니다.'; }
      else { const c = convert(t, tone); next = c.out; if (c.left.length) note.textContent = `「${c.left[0]}」 부분은 바꾸지 못했습니다. 직접 고쳐 주십시오.`; }
      write(p, next, `${WHO[w][0]}${WHO[w][2]} 쓰는 말로 바꿈`); wall.items.forEach((l) => { if (!l.hidden && l !== p.li) caption(l); }); save(); sync(next);
    }
    const other = btn('다른 글 보기', () => { const q = kindOf(area.value) || kindNow(b), all_ = pool(q, S.who); write(p, all_[(all_.indexOf(area.value) + 1) % all_.length], '다른 글로 바꿈'); sync(textOf(b)); });
    const steps = btn('계산 과정', () => { const on = steps.ariaExpanded !== 'true'; steps.ariaExpanded = String(on); $('.steps', ready)?.remove(); if (on) ready.append(stepList(pl)); wall.fit(p); }); steps.ariaExpanded = 'false'; steps.className += ' calc';
    ready.append(el('p', {}, pl.wait ? `${b.flower}은 ${b.from}월에 들어옵니다. 미리 주문하시면 들어오는 날 전화드립니다. ` : `지금 주문하시면 ${pl.at}부터 픽업하실 수 있습니다. `, steps));
    p.details.replaceChildren(el('h2', { textContent: b.name }), el('p', { textContent: has(b) }), el('p', { className: 'price', textContent: won(b.price) }), ready,
      el('label', { className: 'card' }, el('span', { textContent: '카드 글 (고쳐 쓰셔도 됩니다)' }), area), el('div', { className: 'line' }, left, other), who, note, tips, hist, el('div', { className: 'acts' }, btn('이 꽃다발 주문하기', () => order(p), 'go'), btn('여러 분께 보내기', () => roster(p))));
    draw(); if (focus) $(focus, p.details)?.focus({ preventScroll: true });
  }
  const stepList = (pl) => el('div', { className: 'steps' }, el('ol', {}, ...pl.steps.map(([a, v]) => el('li', {}, el('span', { textContent: a }), el('b', { textContent: v })))), pl.why ? el('p', { textContent: pl.why }) : null);
  const cardOf = (b) => el('div', { className: 'card' }, el('span', { textContent: '카드 글' }), el('q', { textContent: textOf(b) || '빈 카드' }));
  function move(id, text) { // 다른 꽃다발로 옮기되 적던 카드 글을 가져간다
    const l = li(id); if (l.hidden) { const k = kindOf(text); choose(by(id).when.some(([w]) => w === k) ? k : ''); } if (text) S.typed[key(by(id))] = text; caption(l); wall.show(l); wall.after(() => $('textarea', l)?.focus({ preventScroll: true }));
  }

  // ── 주문서
  const field = (f, t, name, type, ac) => { const i = el('input', { type, name, autocomplete: ac, value: S.form[name] || '' }); i.oninput = () => { S.form[name] = i.value; save(); }; return el('label', {}, t, i); };
  function order(p, quiet) {
    const b = p.b, F = S.form, f = el('form', { noValidate: true }), err = el('p', { className: 'err', role: 'alert' }), sum = el('p', { className: 'price' }), when = el('select', { name: 'at' }), addr = field(f, '받는 곳 주소', 'addr', 'text', 'street-address'), calc = el('div', { className: 'ready' });
    p.step = S.step = 'order'; F.how ||= 'pick';
    const pick = el('div', { className: 'picks', role: 'radiogroup', ariaLabel: '받는 방법' }, ...Object.entries(HOW).map(([v, h]) => { const r = el('input', { type: 'radio', name: 'how', value: v, checked: F.how === v }); r.onchange = () => { F.how = v; F.at = ''; times(); save(); }; return el('label', { className: 'pick' }, r, h.name + (h.fee ? ` ${won(h.fee)}` : '')); }));
    let on = false; const tog = btn('계산 과정', () => { on = !on; times(); }); tog.classList.add('calc');
    function times() {
      const pl = plan(b, F.how); when.replaceChildren(...(pl.wait ? [pl.at] : pl.slots).map((s, i) => el('option', { value: s, textContent: i || pl.wait ? s : `가장 빨리 ${s}` }))); if (pl.slots.includes(F.at)) when.value = F.at; F.at = when.value;
      sum.textContent = won(b.price + HOW[F.how].fee); addr.hidden = F.how === 'pick'; tog.ariaExpanded = String(on); calc.replaceChildren(tog, ...(on ? [stepList(pl)] : [])); if (wall.open === p) wall.fit(p);
    }
    when.onchange = () => { F.at = when.value; save(); }; times();
    f.append(el('div', { className: 'two' }, field(f, '주문하시는 분', 'name', 'text', 'name'), field(f, '전화번호', 'tel', 'tel', 'tel')), pick, addr, el('div', { className: 'two at' }, el('label', {}, '받으실 시각', when), calc), err, el('div', { className: 'acts' }, el('button', { className: 'go', textContent: '주문하기' }), btn('꽃다발로 돌아가기', () => { bouquet(p, '.go'); wall.fit(p); })));
    f.onsubmit = (e) => {
      e.preventDefault(); const bad = (n, t) => { err.textContent = t; wall.fit(p); f.elements[n].focus(); };
      if (!(F.name || '').trim()) return bad('name', '이름을 적어 주십시오.'); if ((F.tel || '').replace(/\D/g, '').length < 9) return bad('tel', '전화번호를 확인해 주십시오.'); if (F.how !== 'pick' && !(F.addr || '').trim()) return bad('addr', '받는 곳 주소를 적어 주십시오.');
      done(p, [{ name: F.name.trim(), tel: F.tel.trim(), how: F.how, addr: F.how === 'pick' ? '' : F.addr.trim(), card: textOf(b) }]);
    };
    p.details.replaceChildren(el('h2', { textContent: '주문서' }), el('p', { textContent: b.name }), sum, cardOf(b), f); wall.fit(p, true); if (!quiet) wall.after(() => { f.elements.name.focus({ preventScroll: true }); p.box.scrollTop = 0; }); save();
  }

  // ── 여러 분께 보내기: 붙여 넣은 명단을 한 줄씩 읽는다
  const REL = [['parent', /엄마|어머니|아빠|아버지|부모|장모|장인|시어머니|시아버지|할머니|할아버지/], ['teacher', /선생님|교수|원장|코치/], ['work', /거래처|사장|대표|이사님|부장|과장|차장|팀장|대리/], ['love', /아내|남편|여자 ?친구|남자 ?친구|여친|남친/], ['friend', /친구|동생|동기|언니|오빠|누나|형/]];
  const relOf = (t) => (REL.find(([, re]) => re.test(t)) || [''])[0];
  function readList(b, text) {
    const at = seat(textOf(b)) || [kindNow(b), 0];
    return text.split('\n').map((raw) => raw.trim()).filter(Boolean).map((raw) => {
      const tel = (raw.match(/0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}/) || [''])[0], rest = raw.replace(tel, ' '), rel = relOf(rest), how = /1 ?km|1킬로/i.test(rest) ? 'near' : /배달|2 ?km|2킬로/i.test(rest) ? 'far' : 'pick';
      const word = rest.split(/[,\t/·|]+|\s{2,}/).map((s) => s.trim()).filter((s) => s && !/km|킬로|배달|픽업/i.test(s)), name = word.find((s) => /^[가-힣]{2,4}$/.test(s) && !REL.some(([, re]) => re.test(s))) || word.find((s) => /^[가-힣]{2,4}(?= )/.test(s))?.split(' ')[0] || (rel && word[0]) || '';
      const own = seat(textOf(b)) ? sentence(at[0], at[1], rel || S.who) : convert(textOf(b), rel ? WHO[rel][1] : S.who ? WHO[S.who][1] : levels(textOf(b))[0] || 0).out;
      const bad = !name ? '이름을 읽지 못했습니다.' : !tel ? '전화번호가 없습니다.' : ''; return { raw, name, tel, how, rel, card: own, bad };
    });
  }
  function roster(p, quiet) {
    const b = p.b, area = el('textarea', { className: 'list', value: S.list, rows: 4, spellcheck: false, id: 'list' }), out = el('div', { className: 'rows' }), sum = el('p', { className: 'price', role: 'status' }), go = btn('이대로 주문하기', () => { const ok = readList(b, S.list).filter((r) => !r.bad); if (ok.length) done(p, ok); }, 'go');
    p.step = S.step = 'list';
    const draw = () => {
      const rows = readList(b, S.list), ok = rows.filter((r) => !r.bad), total = ok.reduce((a, r) => a + b.price + HOW[r.how].fee, 0); go.disabled = !ok.length;
      out.replaceChildren(...(rows.length ? [el('table', {}, el('caption', { textContent: '읽은 명단' }), el('tbody', {}, ...rows.map((r) => el('tr', { className: r.bad ? 'bad' : '' }, el('th', { scope: 'row', textContent: r.name || r.raw.slice(0, 12) }), r.bad ? el('td', { textContent: `${r.bad} 이 줄은 주문에 넣지 않습니다.` }) : el('td', {}, el('span', { textContent: `${r.rel ? WHO[r.rel][0] + ' · ' : ''}${HOW[r.how].name}` }), el('q', { textContent: r.card }))))))] : []));
      sum.textContent = rows.length ? `${ok.length}분께 ${won(total)}` : '한 분에 한 줄씩 붙여 넣으시면 됩니다.'; if (wall.open === p) wall.fit(p);
    };
    area.oninput = () => { S.list = area.value; save(); draw(); };
    const eg = btn('예시 넣기', () => { S.list = area.value = '김하늘, 친구, 010-0000-1204\n박영자, 어머니, 010-0000-3351, 배달 1km\n이정호, 거래처, 010-0000-7720, 배달 2km\n최윤서, 동생'; save(); draw(); });
    p.details.replaceChildren(el('h2', { textContent: '여러 분께 보내기' }), el('p', { textContent: `${b.name} ${won(b.price)}씩. 이름, 관계, 전화번호, 받는 방법을 한 줄에 적어 주십시오.` }), el('label', { className: 'card' }, el('span', { textContent: '명단' }), area), el('div', { className: 'line' }, el('span'), eg), out, sum, el('div', { className: 'acts' }, go, btn('꽃다발로 돌아가기', () => { bouquet(p, '.go'); wall.fit(p); })));
    draw(); wall.fit(p, true); if (!quiet) wall.after(() => area.focus({ preventScroll: true })); save();
  }

  // ── 주문서가 완성된 뒤: 플로리스트 작업지
  function done(p, rows) {
    const b = p.b, F = S.form, n = rows.length, one = rows[0], total = rows.reduce((a, r) => a + b.price + HOW[r.how].fee, 0), at = n === 1 ? F.at || plan(b, one.how).at : '', h = el('h2', { textContent: '주문서가 완성됐습니다', tabIndex: -1 }); p.step = S.step = '';
    const start = at.match(/^(.*) (\d+):(\d+)$/), begin = start ? `${start[1]} ${hm(+start[2] * 60 + +start[3] - b.min - HOW[one.how].go)}` : '';
    const row = (a, v) => el('tr', {}, el('th', { scope: 'row', textContent: a }), el('td', {}, ...[].concat(v))), warn = avoid(b, kindOf(one.card) || '');
    const sheet = el('table', { className: 'sheet' }, el('caption', { textContent: '플로리스트 작업지' }), el('tbody', {}, row('꽃', b.stem.map(([a, c]) => num(a, c * n)).join(', ')), row('포장', b.wrap + (n > 1 ? `, ${n}다발` : '')), ...(n === 1 ? [begin ? row('시작', begin) : null, row('마감', at), row('받는 방법', HOW[one.how].name + (one.addr ? `, ${one.addr}` : '')), row('손님', `${one.name} ${one.tel}`), row('카드', el('q', { textContent: one.card || '빈 카드' }))] : rows.map((r) => row(r.name, [`${HOW[r.how].name}, ${r.tel}`, el('q', { textContent: r.card || '빈 카드' })]))).filter(Boolean), ...(warn ? [row('확인', warn + ' 손님께 전화로 여쭙니다.')] : [])));
    const said = el('p', { className: 'note', role: 'status' }), text = () => ['플로리스트 작업지', b.name, ...[...sheet.rows].map((r) => `${r.cells[0].textContent}: ${[...r.cells[1].childNodes].map((x) => x.textContent).join(' / ')}`)].join('\n');
    const copy = btn('글로 복사', async () => { try { await navigator.clipboard.writeText(text()); said.textContent = '작업지를 복사했습니다.'; } catch { said.textContent = '복사하지 못했습니다. 인쇄를 눌러 주십시오.'; } });
    p.details.replaceChildren(h, el('p', { textContent: `${b.name}${n > 1 ? ` · ${n}분` : at ? ` · ${at}` : ''}` }), el('p', { className: 'price', textContent: won(total) }), el('p', { textContent: '가상의 가게라 실제 주문은 접수되지 않습니다.' }), sheet, el('div', { className: 'acts' }, btn('작업지 인쇄', () => print(), 'go'), copy, btn('꽃다발로 돌아가기', () => { bouquet(p, '.go'); wall.fit(p); })), said);
    wall.fit(p, true); h.focus({ preventScroll: true }); save();
  }

  // ── 사진 벽을 추린다
  const say = $('#answer'), line = $('#line');
  const fits = (b) => (!S.kind || b.when.some(([w]) => w === S.kind)) && (!S.max || b.price <= S.max) && (!S.col || b.col === S.col) && (!S.flower || b.stem.some(([n]) => n.includes(S.flower))) && !S.no.some((x) => b.col === x || b.stem.some(([n]) => n.includes(x)));
  function three(list) { // 예산 안에서 셋: 가장 저렴한 것, 송이가 가장 많은 것, 가장 빨리 되는 것
    const got = [], n = (b) => b.stem.reduce((a, [, c]) => a + c, 0), take = (f, why) => { const b = list.filter((x) => !got.some((g) => g[0] === x)).sort(f)[0]; if (b) got.push([b, why(b)]); };
    take((a, b) => a.price - b.price, () => '가장 저렴합니다'); take((a, b) => n(b) - n(a), (b) => `가장 풍성합니다, ${n(b)}대`); take((a, b) => a.min - b.min || b.price - a.price, (b) => `가장 빨리 준비됩니다, ${b.min}분`); return got;
  }
  function draw(text) {
    wall.drop(); S.open = S.step = ''; const fit = BOUQUETS.filter((b) => fits(b) && !(S.view !== 'avoid' && avoid(b, S.kind))), out = S.kind ? BOUQUETS.filter((b) => avoid(b, S.kind)) : [];
    const why = new Map(S.view === 'three' ? three(fit) : S.view === 'avoid' ? out.map((b) => [b, avoid(b, S.kind)]) : fit.map((b) => [b, '']));
    grid.classList.toggle('told', !!S.view); grid.classList.toggle('no', S.view === 'avoid'); wall.items.forEach((l) => { const b = by(l.dataset.id); l.hidden = !why.has(b); $('.why', l).textContent = why.get(b) || ''; caption(l); });
    document.querySelectorAll('.when button').forEach((x) => { x.ariaPressed = String(x.dataset.k === S.kind); });
    const bits = [S.kind && SAY[S.kind].name, S.who && WHO[S.who][0], S.max && `${won(S.max)} 이하`, S.col, S.flower, ...S.no.map((x) => `${x} 빼고`)].filter(Boolean), parts = [];
    if (text) parts.push(...[].concat(text));
    else if (S.view === 'three') parts.push(`${bits.join(', ')}에서 세 가지를 골랐습니다. `, btn('모두 보기', () => view('')));
    else if (S.view === 'avoid') parts.push(`${SAY[S.kind].name}에 피하는 꽃과 까닭입니다. `, btn(`${SAY[S.kind].name}에 맞는 꽃 보기`, () => view('')));
    else {
      if (S.line) parts.push(fit.length ? `${bits.join(', ')}에 맞는 꽃다발이 ${fit.length}가지 있습니다. ` : `${bits.join(', ')}에 맞는 꽃다발이 없습니다. `);
      if (S.kind === 'mourn') parts.push('색이 화려한 꽃은 뺐습니다. '); if (S.kind === 'sick') parts.push('꽃을 받지 않는 병동이 있으니 병원에 먼저 확인해 주십시오. ');
      if (S.kind === 'mourn' || S.kind === 'sick') parts.push(btn('피할 꽃과 까닭', () => view('avoid'))); if (S.max && fit.length > 3) parts.push(btn('세 가지만 비교하기', () => view('three')));
    }
    if (S.line || S.view) parts.push(btn('처음으로', reset)); say.replaceChildren(...parts); wall.measure(); save();
  }
  const view = (v) => { S.view = v; draw(); say.querySelector('button')?.focus({ preventScroll: true }); };
  const clear = () => Object.assign(S, { kind: '', who: '', max: 0, col: '', flower: '', no: [], view: '', line: '' });
  function choose(k) { clear(); S.kind = k; line.value = ''; draw(); }
  function reset() { choose(''); line.focus({ preventScroll: true }); }
  $('.when').addEventListener('click', (e) => { const t = e.target.closest('button'); if (t) choose(t.dataset.k); });

  // ── 한 줄 읽기: 용도, 받는 분, 예산, 색, 꽃. 물음이면 답 표에서 찾는다
  const KIND = [['mourn', /조문|장례|상가집|빈소|부고|돌아가/], ['sick', /문병|병문안|입원|수술|퇴원|아프|다쳤|다치/], ['sorry', /사과|미안|싸웠|싸워|잘못|화났|화나|까먹|깜빡|잊어|늦었/], ['birth', /생일|생신|환갑|칠순/], ['love', /고백|프러포즈|청혼|기념일|주년|백일/], ['congrats', /축하|합격|졸업|개업|승진|취업|결혼|입학|출산/], ['thanks', /감사|고마|어버이날|스승의 ?날/], ['hello', /안부|오랜만|그냥|이사/]];
  const COL = [['빨강', /빨간|빨강|붉은/], ['핑크', /핑크|분홍/], ['하양', /하얀|흰|하양|화이트/], ['노랑', /노란|노랑/], ['보라', /보라/], ['오렌지', /오렌지|주황/], ['버건디', /버건디|와인색/], ['크림', /크림|베이지/]], FLOWER = ['장미', '튤립', '해바라기', '국화', '소국', '카네이션', '작약', '라넌큘러스', '거베라', '리시안셔스', '안개꽃'];
  function read(t) {
    const no = [], drop = t.replace(/(\S+?)(은|는|이|가|을|를)?\s?(말고|빼고|싫어\S*|제외)/g, (m, w) => { const c = COL.find(([, re]) => re.test(w)); const f = FLOWER.find((x) => w.includes(x)); if (c) no.push(c[0]); if (f) no.push(f); return c || f ? ' ' : m; });
    const man = drop.match(/(\d+(?:\.\d+)?)\s?만\s?(\d)?천?/), num = drop.match(/(\d{2,3}),?(\d{3})\s?원?/); const max = man ? man[1] * 10000 + (man[2] || 0) * 1000 : num ? +(num[1] + num[2]) : 0;
    const flower = FLOWER.find((x) => drop.includes(x)) || ''; let kind = (KIND.find(([, re]) => re.test(drop)) || [''])[0];
    return { kind, who: relOf(drop), max, col: (COL.find(([, re]) => re.test(drop)) || [''])[0], flower, no };
  }
  function ask(t) {
    t = t.trim(); if (!t) { line.focus(); return; } const r = read(t), any = r.kind || r.who || r.max || r.col || r.flower || r.no.length, q = /[?]|나요|까요?$|인가|얼마|언제|어디|몇 ?시|되나|돼요|하나요|있어요|주세요$/.test(t), hit = ASK.find(([re]) => new RegExp(re).test(t));
    if (hit && (q || !any)) { clear(); S.line = t; draw([hit[1] + ' ', el('a', { href: hit[2][0], textContent: hit[2][1] }), ' ']); return; }
    if (!any || (q && !r.kind && !r.flower && !r.max && !r.col)) { clear(); S.line = t; draw([`가게 안내에 없는 내용입니다. ${SHOP.tel}로 전화 주시면 답해 드립니다. `]); return; }
    clear(); Object.assign(S, r, { line: t }); draw();
    const odd = S.kind && (S.col || S.flower) && !grid.querySelector('li:not([hidden])') && BOUQUETS.find((b) => (!S.col || b.col === S.col) && (!S.flower || b.stem.some(([n]) => n.includes(S.flower))) && avoid(b, S.kind));
    if (odd) { S.col = S.flower = ''; draw([avoid(odd, S.kind) + ' 대신 맞는 꽃을 보여 드립니다. ', btn('피할 꽃과 까닭', () => view('avoid'))]); } // 고른 꽃이 피할 꽃이면 까닭을 먼저 적는다
  }
  $('#ask').addEventListener('submit', (e) => { e.preventDefault(); ask(line.value); });

  // ── 적던 자리로 돌아온다
  if (!demo && (S.line || S.kind || S.view || S.open || Object.keys(S.typed).length)) {
    const back = () => { const { open, step } = S; line.value = S.line; const kept = S.line && !S.kind && !S.max && !S.col && !S.flower && !S.no.length && !S.who; if (kept) ask(S.line); else draw();
    const l = open && li(open); if (l && !l.hidden) { wall.show(l); if (step === 'order') order(wall.open, true); if (step === 'list') roster(wall.open, true); } };
    (document.fonts?.ready || Promise.resolve()).then(back); // 글꼴이 다 온 뒤에 자리를 잰다
  }
  globalThis.SHOPUI = { S, wall, li, by, ask, line, choose, view, order, roster, done, plan, convert, readList, read, sentence, $ };
})();
