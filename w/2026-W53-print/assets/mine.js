// 한권공장 — 손님의 책 한 권. 빈 책에 적은 것을 이 기기에 두고 표지 · 부수 · 규격 · 견적 · 원고 · 주문과 다른 쪽까지 같은 값으로 채운다.
(function (g) {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = g.HKD, HK = g.HK, won = HK.won, by = HK.by, KEY = 'hangwon-book', q0 = new URLSearchParams(location.search), demo = q0.has('ax'), rel = document.body.dataset.rel || '';
  const el = (tag, txt, attr = {}) => { const n = document.createElement(tag); if (txt != null) n.textContent = txt; for (const k in attr) n.setAttribute(k, attr[k]); return n; };
  const fresh = () => ({ title: '', by: '', raw: '', auto: true, spec: { ...D.DEFAULT, due: 0 }, no: '', at: '', n: 0, file: null, order: '', log: [] });
  let st = fresh(); let read = null, listOut = null, reading = null;
  if (!demo) { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.spec) st = { ...fresh(), ...s, spec: { ...HK.norm(s.spec), due: s.spec.due || 0 } }; } catch { /* 저장된 것이 깨졌으면 새로 시작한다 */ } }
  const save = () => { if (!demo) try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* 저장이 막혀 있으면 이 화면에서만 쓴다 */ } };
  // 앞말의 받침에 맞춰 조사를 고른다. 숫자는 읽는 소리로 본다
  const josa = (w, pair) => { const c = w.replace(/[^가-힣0-9A-Za-z]+$/, '').slice(-1), n = c.charCodeAt(0) - 0xac00, end = n >= 0 && n < 11172 ? n % 28 : /[0136]/.test(c) ? (c === '1' ? 8 : 1) : /[78lr]/i.test(c) ? 8 : /[mn]/i.test(c) ? 1 : 0; return w + (pair === '으로' ? (end && end !== 8 ? '으로' : '로') : end ? pair[0] : pair[1]); };
  const plain = (x) => x.replace(/ · /g, ', '), name = () => (st.title ? `「${st.title}」` : '빈 책');
  const nth = (spec) => by(D.SIZES, spec.size), mm = (spec) => nth(spec).mm.split(' × ').map(Number);

  // 쪽수를 묶을 수 있는 수로 맞춘다. 제본을 직접 고르기 전에는 48쪽이 안 되면 중철로 둔다
  function setPages(raw) {
    const n = Math.min(600, Math.max(8, Math.round(+raw) || 0)); st.raw = String(raw);
    if (!st.auto) { st.spec.pages = n; return; }
    const jung = n < 48; st.spec.pages = jung ? Math.ceil(n / 4) * 4 : n + (n % 2); st.spec.bind = jung && st.spec.pages < 48 ? 'jung' : 'musun';
  }
  function why() {
    const raw = Math.round(+st.raw) || 0; if (st.raw === '') return '';
    if (raw < 8) return '8쪽부터 찍습니다.'; if (raw > 600) return '한 권에 600쪽까지 묶습니다.';
    return st.auto && st.spec.pages !== raw ? `${st.spec.pages}쪽으로 계산했습니다. ${st.spec.bind === 'jung' ? '중철은 4쪽씩 늘어납니다.' : '종이 한 장이 두 쪽입니다.'}` : '';
  }
  const LABEL = { size: ['판형', D.SIZES], bind: ['제본', D.BINDS], ink: ['인쇄', D.INK], paper: ['내지', D.PAPERS], cover: ['표지', D.COVERS], ship: ['받기', D.SHIP], pages: ['쪽수', '쪽'], qty: ['부수', '부'], proof: ['교정쇄', (v) => (v ? '받음' : '안 받음')], due: ['날짜', (v) => (v ? `${v}일 안` : '상관없음')] };
  const say = (k, v) => { const f = LABEL[k][1]; return typeof f === 'function' ? f(v) : Array.isArray(f) ? by(f, v).name : v + f; };
  // 바꾼 것을 적어 두고 다시 그린다. 확정한 견적은 [다시 고치기]를 눌러야 바뀐다
  function change(patch, how) {
    if (st.no) return false;
    const was = { ...st.spec }, next = { ...st.spec };
    for (const k in patch) if (k in LABEL) next[k] = patch[k];
    if ('bind' in patch) st.auto = false;
    st.spec = { ...HK.norm(next), due: next.due || 0 };
    if ('pages' in patch) { st.raw = String(patch.pages); setPages(patch.pages); }
    const diff = Object.keys(LABEL).filter((k) => st.spec[k] !== was[k]);
    if (diff.length) { st.log.push({ how, was: Object.fromEntries(diff.map((k) => [k, was[k]])), now: Object.fromEntries(diff.map((k) => [k, st.spec[k]])) }); st.log = st.log.slice(-12); }
    save(); draw(); return true;
  }
  function undo(e) { if (st.no) return; Object.assign(st.spec, e.was); if ('bind' in e.was) st.auto = false; if ('pages' in e.was) st.raw = ''; e.off = true; save(); draw(); }

  // 고른 원고와 주문을 견준다
  function found() {
    const f = st.file, s = st.spec, out = []; if (!f) return out;
    const add = (id, msg, reason, fix, src) => out.push({ id, msg, why: reason, fix, src });
    const size = f.trim || f.media, [w, h] = mm(s), near = (a, b, d) => Math.abs(a - b) <= d;
    let bleed = null;
    if (f.media) {
      if (f.trim && !near(f.trim[0], f.media[0], 0.3)) bleed = Math.round(((f.media[0] - f.trim[0]) / 2) * 10) / 10;
      const over = Math.round(((f.media[0] - w) / 2) * 10) / 10, overH = Math.round(((f.media[1] - h) / 2) * 10) / 10;
      const fits = near(size[0], w, 1.5) && near(size[1], h, 1.5), grown = over >= 0 && over <= 10 && near(over, overH, 1);
      if (!fits && !grown) {
        const to = D.SIZES.find((z) => { const [a, b] = z.mm.split(' × ').map(Number), o = (f.media[0] - a) / 2, p = (f.media[1] - b) / 2; return o >= -1 && o <= 5 && near(o, p, 1); });
        add('f-size', `파일은 ${f.media[0]} × ${f.media[1]}mm인데 주문은 ${nth(s).name}입니다.`, `${josa(nth(s).name, '은는')} ${nth(s).mm}mm입니다. 크기가 다르면 글자가 줄거나 여백이 남습니다.`, to && to.id !== s.size ? { label: `주문을 ${josa(to.name, '으로')} 맞추기`, patch: { size: to.id } } : null, ['files/', 'f-type']);
      } else bleed = bleed ?? Math.max(0, over);
    }
    HK.check({ ...s, due: 0 }, { pages: f.pages, bleed: f.image && bleed !== null ? bleed : null, color: s.ink === 'color' ? f.color : '' }).filter((x) => x.id.startsWith('f-')).forEach((x) => {
      if (x.id === 'f-pages') x.fix.label = `주문을 ${f.pages}쪽으로 맞추기`; else if (x.id === 'f-bleed') x.fix = null;
      out.push(x);
    });
    if (!f.font) add('f-font', '글꼴이 PDF에 담겨 있지 않습니다.', '다른 글꼴로 바뀌어 찍힐 수 있습니다. PDF로 저장할 때 글꼴 포함을 켜 주십시오.', null, ['files/', 'f-type']);
    return out;
  }
  const warnRow = (w) => {
    const li = el('li', null, { 'data-id': w.id }); li.append(el('b', w.msg), el('p', w.why)); const p = el('p', null, { class: 'acts' });
    const fix = w.fix || (w.id === 'due' ? { label: '날짜를 정하지 않기', patch: { due: 0 } } : null);
    if (fix) { const b = el('button', fix.label, { type: 'button', class: 'txt' }); b.onclick = () => { if (st.no) unlock(); change(fix.patch, '알림에서 고침'); }; p.append(b); }
    p.append(el('a', '규칙 보기', { href: `${rel}${w.src[0]}index.html#${w.src[1]}` })); li.append(p); return li;
  };

  // 확정 · 풀기 · 주문
  function confirm() {
    if (HK.check(st.spec).length) return false;
    const d = new Date(); st.n++; st.no = `HK-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(st.n).padStart(2, '0')}`; st.at = d.toISOString(); save(); draw(); return true;
  }
  function unlock() { st.no = ''; st.at = ''; st.order = ''; save(); draw(); }
  const todo = () => [['표지', st.title ? `${name()}${st.by ? ', ' + st.by : ''}` : '', '제목 적기', 'm-start'], ['견적', st.no ? `${st.no} ${won(HK.quote(st.spec).grand)}` : '', '견적 확정하기', 'm-quote'], ['원고', st.file ? `${st.file.name}, ${st.file.pages}쪽` : '', '원고 올리기', 'm-file'], ['검수', st.file && !found().length ? '걸린 곳 없음' : '', st.file ? '걸린 곳 보기' : '원고부터 올리기', st.file ? 'm-found' : 'm-file']];

  function draw() {
    const s = st.spec, q = HK.quote(s), warns = HK.check(s), size = nth(s);
    // 표지. 비어 있으면 자리를 알려 주는 글자를 둔다
    const t = st.title || '제목', longest = Math.max(1, ...t.split(/\s+/).map((w) => w.length)), k = Math.min(24, 76 / longest, 92 / Math.sqrt(t.length));
    $$('[data-mine]').forEach((c) => {
      c.dataset.mine = s.cover; const T = $('.t', c), B = $('.b', c);
      if (c.classList.contains('back')) { B.textContent = `${size.name}, ${s.pages}쪽, ${by(D.BINDS, s.bind).name}`; return; }
      c.classList.toggle('blank', !st.title); T.textContent = t; T.style.setProperty('--k', k.toFixed(1));
      B.replaceChildren(...[st.by || (st.title ? '' : '지은이'), st.title || st.by ? s.pages + '쪽' : ''].map((x) => el('span', x)));
    });
    $$('[data-my]').forEach((n) => { n.textContent = LINE[n.dataset.my](s, q, size); });
    $$('tr[data-tier]').forEach((r) => { const x = HK.quote({ ...s, qty: +r.dataset.tier }); r.cells[2].textContent = won(x.perCopy); r.cells[3].textContent = won(x.total); });
    if (!$('#mine')) return;

    $('#cap-t').textContent = st.title || '내 책도 여기서 만듭니다'; $('#cap-b').textContent = st.title ? `${st.by ? st.by + ', ' : ''}${s.pages}쪽 ${s.qty}부 ${won(q.total)}` : '제목을 적으면 표지와 값이 나옵니다';
    const f = $('#mine').elements;
    for (const [n, v] of [['title', st.title], ['by', st.by], ['pages', st.raw || String(s.pages)]]) if (f[n].value.trim() !== v) f[n].value = v;
    $('#m-title').style.setProperty('--q', Math.min(12, 76 / Math.max(1, st.title.length * 0.93)).toFixed(1));
    $('#m-lab').textContent = s.qty === 1 ? '한 권' : s.qty + '부'; $('#m-won').textContent = won(q.total);
    $('#m-spec').textContent = `${size.name}, ${s.pages}쪽, ${by(D.BINDS, s.bind).name}, ${q.leadLabel}`; $('#m-say').textContent = why();
    // 부수
    $$('[data-qty]').forEach((c) => { const n = +c.dataset.qty, x = HK.quote({ ...s, qty: n }), on = n === s.qty; $('button', c).setAttribute('aria-pressed', on); $('p', c).textContent = `모두 ${won(x.total)}, 한 권에 ${won(x.perCopy)}입니다. ${x.leadLabel}합니다.${on ? ' 이 부수로 정했습니다.' : ''}`; });
    // 규격
    $$('.pick input[type=radio]').forEach((i) => { i.checked = s[i.name] === i.value; });
    if (document.activeElement !== $('#s-qty') || +$('#s-qty').value !== s.qty) $('#s-qty').value = s.qty; $('#s-proof').checked = s.proof;
    $('#s-read').textContent = !read ? '' : !read.chips.length ? '읽은 것이 없습니다. 판형, 쪽수, 제본, 부수 가운데 하나는 적어 주십시오.' : `읽은 것: ${read.chips.map((c) => c.label).join(', ')}.${read.unknown.length ? ` 읽지 못한 말: ${read.unknown.join(', ')}.` : ''}`;
    // 세 가지 안
    const outs = HK.options(s), low = Math.min(...outs.map((o) => o.quote.total)); $('#o-for').textContent = `${size.name} ${s.pages}쪽 ${s.qty}부를 세 가지로 계산했습니다.`;
    $('#opts').replaceChildren(...outs.map((o) => { const li = el('li', null, { 'data-id': o.id }), b = el('button', '이 안으로 바꾸기', { type: 'button', class: 'txt' }), same = Object.keys(o.patch).every((x) => s[x] === o.patch[x]); b.onclick = () => change(o.patch, o.name); b.disabled = same || !!st.no; if (same) b.textContent = '지금 이 안입니다'; li.append(el('h4', o.name), el('p', o.why), el('p', `${won(o.quote.total)}, ${o.quote.leadLabel}.${o.quote.total === low ? ' 가장 쌉니다.' : ` ${won(o.quote.total - low)} 더 듭니다.`}`), b); return li; }));
    // 견적
    $('#q-no').textContent = st.no ? `확정 견적 ${st.no}. ${name()}의 값과 출고일을 이대로 둡니다.` : `임시 견적입니다. ${name()}, ${plain(q.label)}.`;
    const row = (l) => { const tr = el('tr', null, l.sum ? { class: 'sum', 'data-key': l.key } : { 'data-key': l.key }), th = el('th', l.label, { scope: 'row' }), td = el('td'); if (l.src) td.append(el('a', '표 보기', { href: `${l.at || 'price/'}index.html#${l.src}`, 'aria-label': `${l.label} 나온 표`, title: l.why || '' })); tr.append(th, el('td', l.detail), el('td', (l.amount < 0 ? '−' : '') + won(Math.abs(l.amount))), td); return tr; };
    $('#q-lines tbody').replaceChildren(...q.lines.map(row), row({ key: 'ship', label: q.ship.name === '택배' ? '택배' : '받기', detail: q.ship.name === '택배' ? (q.ship.fee ? '5만 원부터 무료' : '5만 원이 넘어 무료') : '충무로에서 받음', amount: q.ship.fee, src: 't-ship' }), row({ key: 'grand', label: '내실 돈', detail: `${q.leadLabel}, 책등 ${q.spine}mm`, amount: q.grand, sum: true, src: 't-lead', at: 'order/' }));
    $('#w-t').textContent = st.no ? '확정했습니다' : warns.length ? `걸린 곳 ${warns.length}` : '걸린 곳 없음';
    $('#warn').replaceChildren(...(warns.length ? warns.map(warnRow) : [el('li', st.no ? '칸을 잠갔습니다. 고치려면 [다시 고치기]를 누르십시오.' : '쪽수, 제본, 종이, 날짜를 규칙과 견주었습니다. AI를 쓰지 않습니다.')]));
    $('#q-ok').hidden = !!st.no; $('#q-ok').disabled = !!warns.length; $('#q-edit').hidden = $('#q-next').hidden = !st.no;
    const L = $('#log'); L.replaceChildren(...st.log.slice().reverse().map((e) => { const li = el('li', `${Object.keys(e.now).map((x) => `${LABEL[x][0]} ${say(x, e.was[x])}에서 ${say(x, e.now[x])}`).join(', ')} (${e.how}) `), b = el('button', e.off ? '되돌렸습니다' : '되돌리기', { type: 'button', class: 'txt' }); b.disabled = !!e.off || !!st.no; b.onclick = () => undo(e); li.append(b); return li; }));
    if (!st.log.length) L.append(el('li', '아직 바꾼 것이 없습니다.'));
    // 확정하면 잠근다
    $$('#mine input, #spec input, #spec button, [data-qty] button').forEach((n) => { n.disabled = !!st.no && !['title', 'by'].includes(n.name); });
    // 원고
    if (!reading) steps(st.file ? [['고른 파일', st.file.name], ['쪽수', st.file.pages + '쪽'], ['크기', st.file.media ? `${st.file.media[0]} × ${st.file.media[1]}mm` : '읽지 못함'], ['색', st.file.color || '표시 없음'], ['글꼴', st.file.font ? '담겨 있음' : '담겨 있지 않음']] : [['아직 고른 파일이 없습니다', `${st.title ? name() + ', ' : ''}${size.name} ${s.pages}쪽이면 한 쪽이 ${size.mm}mm입니다.`]]);
    const bad = found(); $('#f-t').textContent = !st.file ? '검수' : bad.length ? `고칠 곳 ${bad.length}` : '고칠 곳 없음';
    $('#found').replaceChildren(...(!st.file ? [el('li', '파일을 고르면 쪽수, 크기, 도련, 색, 글꼴을 주문과 견줍니다. AI가 아니라 정해 둔 규칙으로 봅니다.')] : [...bad.map(warnRow), el('li', `${st.file.image ? '사진 해상도는' : '그림을 찾지 못해 도련은 보지 않았습니다. 해상도도'} 여기서 재지 못합니다. 실제 가게라면 사람이 한 번 더 엽니다.`)]));
    // 주문
    const T2 = todo(); $('#todo').replaceChildren(...T2.map(([a, ok, label, to]) => { const li = el('li'); li.append(el('b', a), ' '); if (ok) li.append(el('span', ok)); else li.append(el('button', label, { type: 'button', class: 'txt', 'data-to': to })); return li; }));
    $('#o-go').disabled = T2.some((x) => !x[1]) || !!st.order; $('#o-say').textContent = st.order ? '주문을 전표에 옮겼습니다.' : T2.some((x) => !x[1]) ? '네 가지를 마치면 주문할 수 있습니다.' : '';
    slip(q);
    if (listOut) rows();
  }
  // 다른 쪽에 적는 한 줄
  const LINE = {
    price: (s, q) => `${name()} ${plain(q.label)}, ${won(q.total)}입니다.`,
    paper: (s, q) => `${josa(name(), '은는')} ${by(D.PAPERS, s.paper).name}에 ${by(D.BINDS, s.bind).name}입니다. 책등은 ${q.spine}mm입니다.`,
    files: (s, q, z) => { const [w, h] = mm(s); return `${josa(name(), '은는')} ${z.name}입니다. 도련까지 넣은 파일은 ${w + 6} × ${h + 6}mm입니다.`; },
    order: (s, q) => `${name()} ${s.qty}부는 파일이 확정되면 ${q.leadLabel}합니다.`,
    tier: (s, q, z) => `${name()}(${z.name} ${s.pages}쪽 ${by(D.BINDS, s.bind).name}) 기준`,
  };
  const steps = (list) => $('#steps').replaceChildren(...list.map(([a, b]) => { const li = el('li'); li.append(el('b', a), ' ', el('span', b)); return li; }));

  function slip(q) {
    const s = st.spec, sheets = Math.ceil(s.pages / 2) * s.qty, z = nth(s), cov = by(D.COVERS, s.cover).name;
    const jobs = [['검수', `${s.pages}쪽인지, 도련 ${D.FILE.bleed}mm와 글꼴이 있는지 봅니다.`], ['인쇄', `${by(D.INK, s.ink).name}, ${by(D.PAPERS, s.paper).name} ${sheets.toLocaleString('ko-KR')}장.${s.proof ? ' 교정쇄 한 부를 먼저 보냅니다.' : ''}`], ['제본', `${by(D.BINDS, s.bind).name}, 책등 ${q.spine}mm. 표지는 ${cov}.`], ['재단', `세 면을 ${D.FILE.bleed}mm씩 잘라 ${z.mm}mm로.`], ['포장', `${s.qty}부. ${q.ship.name === '택배' ? '택배로 보냅니다' : '충무로에서 드립니다'}. ${q.leadLabel}.`]];
    const head = [st.title || '제목 없음', st.by, st.no || '임시 견적', st.order ? '주문함' : '아직 주문 전'].filter(Boolean).join(', ');
    const ol = el('ol', null, { class: 'jobs' }); ol.append(...jobs.map(([a, b]) => { const li = el('li'); li.append(el('b', a), el('span', b), el('i', null, { role: 'img', 'aria-label': `${a} 확인 칸` })); return li; }));
    $('#slip').replaceChildren(el('p', head), el('p', `${plain(q.label)}, ${won(q.grand)}`), ol);
    slip.text = [`한권공장 작업 전표`, head, `${q.label}, ${won(q.grand)}`, ...jobs.map(([a, b], i) => `${i + 1}. ${a}: ${b}`)].join('\n');
  }

  // 붙여 넣은 목록
  function rows() {
    let sum = 0, ok = 0; const R = $('#rows');
    R.replaceChildren(...listOut.map((r) => {
      const li = el('li'); if (!r.ok) { li.className = 'no'; li.append(el('b', '읽지 못한 줄'), el('span', `「${r.line}」 ${r.why}.`)); return li; }
      const spec = HK.norm(r.patch), q = HK.quote(spec), w = HK.check(spec).length; ok++; sum += q.total;
      const b = el('button', '이 책으로 시작하기', { type: 'button', class: 'txt', 'data-to': 'm-start' }); b.addEventListener('click', () => start(r));
      li.append(el('b', r.title || '제목 없는 줄'), el('span', `${plain(q.label)}, ${won(q.total)}${w ? `, 걸린 곳 ${w}` : ''}${r.unknown.length ? `, 못 읽은 말 ${r.unknown.join(' ')}` : ''}`), b); return li;
    }));
    if (listOut.length) R.append(el('li', `읽은 ${ok}권을 모두 찍으면 ${won(sum)}입니다.`));
  }
  function start(r) { const n = st.n; st = { ...fresh(), n, title: (r.title || '').slice(0, 24), auto: !r.patch.bind }; read = null; st.spec = { ...HK.norm(r.patch), due: r.patch.due || 0 }; if (r.patch.pages) { st.raw = String(r.patch.pages); setPages(r.patch.pages); } save(); draw(); }

  // 물어보기. 가게 표에 있는 것만 답한다
  const flat = (x) => String(x).toLowerCase().replace(/\s+/g, '');
  function answer(text) {
    const r = HK.read(text), has = (k) => r.chips.some((c) => c.k === k), t = flat(text);
    if (has('pages') || r.chips.filter((c) => ['size', 'bind', 'qty', 'paper', 'ink'].includes(c.k)).length >= 2) {
      const spec = { ...HK.norm(r.patch), due: r.patch.due || 0 }, q = HK.quote(spec), w = HK.check(spec)[0];
      const base = [['size', nth(spec).name], ['pages', spec.pages + '쪽'], ['bind', by(D.BINDS, spec.bind).name], ['qty', spec.qty + '부']].filter(([k]) => !has(k)).map((x) => x[1]);
      return { a: `${plain(q.label)}는 ${won(q.total)}, ${q.leadLabel}입니다.${base.length ? ` 적지 않으신 것은 ${josa(base.join(', '), '으로')} 계산했습니다.` : ''}${w ? ` ${w.msg}` : ''}${r.unknown.length ? ` ${josa(`「${r.unknown.join(', ')}」`, '은는')} 표에 없어 값에 넣지 않았습니다.` : ''}`, patch: { ...r.patch } };
    }
    let best = null, top = 0;
    for (const f of D.FAQ) { const n = f.keys.reduce((s, k) => s + (t.includes(flat(k)) ? (k.length > 2 ? 2 : 1) : 0), 0); if (n > top) { top = n; best = f; } }
    if (best) return { a: best.a, src: best.src };
    const hit = (l) => l.find((x) => [x.name, ...x.alias].some((a) => t.includes(flat(a))));
    const b = hit(D.BINDS); if (b) return { a: `${b.what} ${b.rule}.`, src: ['paper/', 't-bind', '종이와 제본 · 제본표'] };
    const p = hit([...D.PAPERS, ...D.COVERS]); if (p) return { a: `${p.name}. ${p.feel}.`, src: ['paper/', 't-paper', '종이와 제본 · 종이표'] };
    const z = hit(D.SIZES); if (z) return { a: `${josa(z.name, '은는')} ${z.mm}mm입니다.`, src: ['paper/', 't-size', '종이와 제본 · 판형표'] };
    if (/가격|얼마|값|비용|견적/.test(text)) return { a: `A5 120쪽 한 권은 ${won(HK.quote({}).total)}입니다. 판형, 쪽수, 부수를 적으시면 바로 계산합니다.`, src: ['price/', 't-formula', '값 · 계산하는 식'] };
    return { a: '가게 표에 없는 물음입니다. 짐작해서 답하지 않겠습니다. 전화로 물어 주십시오.', miss: true };
  }

  if ($('#mine')) {
    if (['size', 'pages', 'bind', 'qty', 'ink', 'paper', 'cover', 'proof', 'ship', 'due'].some((k) => q0.has(k))) { // 옛 견적 주소로 들어온 규격
      const p = {}; for (const [k, v] of q0) if (k in LABEL) p[k] = ['pages', 'qty', 'due'].includes(k) ? +v || 0 : k === 'proof' ? v === '1' : v;
      if (st.no) unlock(); change(p, '주소에서 읽음');
    }
    $('#mine').addEventListener('input', (e) => { const t = e.target; if (t.name === 'title') st.title = t.value.trim(); else if (t.name === 'by') st.by = t.value.trim(); else if (st.no) return; else if (t.name === 'pages') setPages(t.value || 0); else st.spec.cover = t.value; save(); draw(); });
    $('#mine').addEventListener('submit', (e) => e.preventDefault());
    $$('[data-qty] button').forEach((b) => { b.onclick = () => change({ qty: +b.closest('[data-qty]').dataset.qty }, '부수 고름'); });
    $('#spec').addEventListener('change', (e) => { const t = e.target; if (t.type === 'radio') change({ [t.name]: t.value }, '직접 고름'); else if (t.id === 's-proof') change({ proof: t.checked }, '직접 고름'); else if (t.id === 's-qty') change({ qty: Math.min(999, Math.max(1, Math.round(+t.value) || 1)) }, '직접 고름'); });
    $('#spec').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#s-line').value.trim(); if (!v) return; read = HK.read(v); if (!read.chips.length) draw(); else change(read.patch, '한 줄에서 읽음'); draw(); });
    $('#q-ok').onclick = () => { if (confirm()) $('#q-next').focus({ preventScroll: true }); }; $('#q-edit').onclick = () => { unlock(); $('#q-ok').focus({ preventScroll: true }); };
    $('#f-in').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) load(f); });
    $('#o-go').onclick = () => { st.order = new Date().toISOString(); save(); draw(); };
    $('#slip-print').onclick = () => { document.body.classList.add('slip-out'); window.print(); document.body.classList.remove('slip-out'); };
    $('#slip-copy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(slip.text); } catch { ok = false; } $('#slip-say').textContent = ok ? '전표를 글로 복사했습니다.' : '이 브라우저에서는 복사가 막혀 있습니다. 글을 끌어서 복사해 주십시오.'; };
    $('#l-go').onclick = () => { listOut = HK.paste($('#l-in').value); rows(); };
    $('#l-eg').onclick = () => { $('#l-in').value = '시집, B6 88쪽 무선 12부\n악보 A4 64p 스프링 30권\n포스터 두 장도 같이요\n논문: 46배판 160쪽 3부 백색모조'; $('#l-go').click(); };
    $('#ask').addEventListener('submit', (e) => {
      e.preventDefault(); const v = $('#ask-q').value.trim(), out = $('#ask-a'); if (!v) return; const r = answer(v); out.replaceChildren(r.a, ' '); out.dataset.miss = r.miss ? 1 : '';
      if (r.src) out.append(el('a', '나온 표 보기', { href: `${r.src[0]}index.html#${r.src[1]}` }));
      if (r.patch) { const b = el('button', '이 규격으로 빈 책 적기', { type: 'button', class: 'txt' }); b.onclick = () => { if (st.no) unlock(); change(r.patch, '물어보기에서'); g.SHELF.openMine('m-start'); }; out.append(b); }
    });
  }
  async function load(file) {
    const list = []; reading = file; $('#f-t').textContent = '읽는 중'; $('#found').replaceChildren();
    const step = async (a, b) => { list.push([a, b]); steps(list); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); };
    try {
      const f = await g.PDFREAD.readPdf(file, step); st.file = f; st.order = ''; const n = found().length;
      await step('주문과 견주기', n ? `고칠 곳 ${n}` : '고칠 곳 없음'); save(); draw(); steps(list);
    } catch (e) { st.file = null; save(); draw(); steps([...list, ['멈춤', e.message]]); }
    reading = null;
  }
  draw();
  g.MINE = { get: () => JSON.parse(JSON.stringify(st)), change, undo: (i) => undo(st.log[i]), confirm, unlock, load, answer, found, cover(title, who) { st.title = title; st.by = who; draw(); }, order() { $('#o-go').click(); } };
})(globalThis);
