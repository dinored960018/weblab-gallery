// 한권공장 — 가격 쪽의 견적서와 주문 쪽의 작업 전표. 값과 알림은 price.js 의 표 · 규칙에서만 온다.
(function () {
  'use strict';
  const { $, $$, RM, rel, el } = HKS, D = HKD, won = HK.won, by = HK.by;
  const KEY = 'hangwon-quote';
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 저장이 막힌 기기 */ } }, del() { try { localStorage.removeItem(KEY); } catch (e) { /* 같음 */ } } };
  const dueName = (v) => (!v ? '상관없음' : v === 1 ? '내일' : v === 2 ? '모레' : v + '일 안');
  const F = { size: ['판형', (v) => by(D.SIZES, v).name], pages: ['쪽수', (v) => v + '쪽'], bind: ['제본', (v) => by(D.BINDS, v).name], qty: ['부수', (v) => v + '부'], ink: ['인쇄', (v) => by(D.INK, v).name], paper: ['내지', (v) => by(D.PAPERS, v).name], cover: ['표지', (v) => by(D.COVERS, v).name], ship: ['받는 방법', (v) => by(D.SHIP, v).name], due: ['받고 싶은 날', dueName], proof: ['교정쇄', (v) => (v ? '받기' : '안 받기')] };
  const signed = (n) => (n < 0 ? '−' + won(-n) : won(n));

  if ($('#quote')) pricePage();
  if ($('#slip-box')) slipPage();

  function pricePage() {
    const box = $('#quote'), form = $('#q-form'), steps = $('#q-steps'), warnBox = $('#q-warn'), tbody = $('#q-lines tbody'), logBox = $('#q-log');
    const qs = new URLSearchParams(location.search), init = {};
    for (const k of Object.keys(F)) if (qs.has(k)) init[k] = k === 'pages' || k === 'qty' || k === 'due' ? +qs.get(k) : k === 'proof' ? qs.get(k) === '1' : qs.get(k);
    let spec = HK.norm(init); spec.qty = Math.min(999, Math.max(1, Math.round(+init.qty || spec.qty))); spec.due = init.due || 0;
    let log = [], seq = 0, status = 'draft', read = null, stepRun = 0;

    function change(patch, why) {
      if (status !== 'draft') return;
      const before = {}, after = {};
      for (const k of Object.keys(patch)) { if (!(k in F)) continue; const v = k === 'due' ? patch[k] || 0 : patch[k]; if (spec[k] !== v) { before[k] = spec[k]; after[k] = v; } }
      if (!Object.keys(after).length) { render(); return; }
      Object.assign(spec, after); spec = Object.assign(HK.norm(spec), { due: spec.due || 0, qty: Math.min(999, spec.qty) });
      log.push({ id: ++seq, why, before, after, off: false }); render();
    }
    function undo(id) { const e = log.find((x) => x.id === id); if (!e || e.off || status !== 'draft') return; Object.assign(spec, e.before); e.off = true; render(); }

    function render() {
      const q = HK.quote(spec), warns = HK.check(spec);
      HKS.roll($('#q-per'), q.perCopy.toLocaleString('ko-KR')); $('#q-head').textContent = `${q.label} · ${q.leadLabel}`;
      // 고르는 칸을 지금 값에 맞춘다
      $$('input[type=radio]', form).forEach((i) => { i.checked = String(i.name === 'due' ? spec.due || '' : spec[i.name]) === i.value; });
      $('#q-pages').value = spec.pages; $('#q-qty').value = spec.qty; form.elements.proof.checked = spec.proof;
      // 지금 하는 일 네 단계
      const st = [
        ['규격 읽기', read ? `낱말 ${read.chips.length}개 읽음` + (read.unknown.length ? ` · ${read.unknown.length}개 못 읽음` : '') : '고른 값 열 칸', read && read.unknown.length ? 'stop' : 'ok'],
        ['규칙 대조', warns.length ? `${warns.length}곳 걸림` : '걸린 곳 없음', warns.length ? 'stop' : 'ok'],
        ['값 세기', `${q.lines.length}줄 · ${won(q.total)}`, 'ok'],
        ['출고일 세기', q.leadLabel, warns.some((w) => w.id === 'due') ? 'stop' : 'ok'],
      ];
      steps.textContent = ''; const run = ++stepRun;
      st.forEach(([name, note, cls], i) => { const li = el('li', '', name); li.append(el('small', '', note)); steps.append(li); const on = () => { if (run === stepRun) li.classList.add(cls); }; if (RM) on(); else setTimeout(on, 120 + i * 160); });
      // 놓친 것
      warnBox.textContent = '';
      warns.forEach((w) => { const li = el('li'); li.dataset.id = w.id; li.append(el('b', '', w.msg), el('p', '', w.why)); const row = el('div'); if (w.fix) { const b = el('button', '', w.fix.label); b.type = 'button'; b.addEventListener('click', () => change(w.fix.patch, '알림에서 고침')); row.append(b); } const a = el('a', '', '근거 표 보기'); a.href = rel + w.src[0] + 'index.html#' + w.src[1]; row.append(a); li.append(row); warnBox.append(li); });
      if (!warns.length) warnBox.append(el('li', 'ok', '규칙에 견줘 걸린 곳이 없습니다.'));
      // 줄마다 근거
      tbody.textContent = '';
      q.lines.forEach((l) => { const tr = el('tr', l.sum ? 'sum' : ''); tr.dataset.key = l.key; const th = el('th', '', l.label); th.scope = 'row'; const a = el('a', '', '표 보기'); a.href = '#' + l.src; a.title = l.why; a.setAttribute('aria-label', `${l.label} 근거 표 보기`); a.addEventListener('click', () => { $$('tr.hit', tbody).forEach((x) => x.classList.remove('hit')); tr.classList.add('hit'); }); const td = el('td'); td.append(a); tr.append(th, el('td', '', l.detail), el('td', '', l.key === 'off' ? signed(l.amount) : won(l.amount)), td); tbody.append(tr); });
      $('#q-total').textContent = won(q.total); $('#q-shipname').textContent = q.ship.name; $('#q-shipfee').textContent = q.ship.fee ? won(q.ship.fee) : spec.ship === 'parcel' ? '무료' : '없음';
      $('#q-grand').textContent = won(q.grand); $('#q-lead').textContent = q.leadLabel; $('#q-spine').textContent = q.spine + 'mm';
      // 바꾼 기록
      logBox.textContent = ''; $('#q-log-0').hidden = !!log.length;
      log.slice().reverse().forEach((e) => { const li = el('li', e.off ? 'off' : ''); li.append(el('span', '', Object.keys(e.after).map((k) => `${F[k][0]} ${F[k][1](e.before[k])} → ${F[k][1](e.after[k])}`).join(', ') + ` (${e.why})`)); const b = el('button', '', e.off ? '되돌렸습니다' : '되돌리기'); b.type = 'button'; b.disabled = e.off || status !== 'draft'; b.addEventListener('click', () => undo(e.id)); li.append(b); logBox.append(li); });
      box.dataset.total = q.total; box.dataset.warns = warns.length;
      return { q, warns };
    }

    function setStatus(next, saved) {
      status = next; const conf = next === 'confirmed'; $('#q-state').dataset.state = next; box.classList.toggle('locked', conf);
      $$('input, button, textarea', $('.qz-in', box)).forEach((n) => (n.disabled = conf));
      $('#q-badge').textContent = conf ? '확정 견적' : '임시 견적'; $('#q-no').textContent = conf ? `${saved.no} · 값과 출고일을 이대로 붙잡아 두었습니다.` : '아직 확정하지 않았습니다. 고칠 수 있습니다.';
      $('#q-confirm').hidden = conf; $('#q-slip').hidden = !conf; $('#q-edit').hidden = !conf; render();
    }
    $('#q-confirm').addEventListener('click', () => {
      const { q, warns } = render();
      if (warns.length) { $('#q-no').textContent = `걸린 곳 ${warns.length}곳을 먼저 고쳐 주십시오. 고치기 전에는 확정하지 않습니다.`; warnBox.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); return; }
      const d = new Date(), no = 'HK-' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(((store.get() || {}).n || 0) + 1).padStart(2, '0');
      const saved = { no, n: ((store.get() || {}).n || 0) + 1, spec, total: q.total, at: d.toISOString() }; store.set(saved); setStatus('confirmed', saved);
    });
    $('#q-edit').addEventListener('click', () => setStatus('draft'));

    form.addEventListener('change', (e) => { const t = e.target; if (t.type === 'radio') change({ [t.name]: t.name === 'due' ? +t.value || 0 : t.value }, '직접 고름'); else if (t.name === 'proof') change({ proof: t.checked }, '직접 고름'); else if (t.id === 'q-pages') change({ pages: Math.max(1, Math.round(+t.value || 1)) }, '직접 고름'); else if (t.id === 'q-qty') change({ qty: Math.min(999, Math.max(1, Math.round(+t.value || 1))) }, '직접 고름'); });
    form.addEventListener('submit', (e) => e.preventDefault());

    // 한 줄 문장 → 규격
    $('#q-say').addEventListener('submit', (e) => {
      e.preventDefault(); const text = $('#q-text').value.trim(), out = $('#q-read'); out.textContent = ''; if (!text) return;
      read = HK.read(text);
      if (!read.chips.length) { out.append('읽은 것이 없습니다. 판형, 쪽수, 제본, 부수 가운데 하나는 적어 주십시오.'); read = null; render(); return; }
      read.chips.forEach((c) => out.append(el('span', '', c.label)));
      read.unknown.forEach((w) => out.append(el('span', 'no', `읽지 못함: ${w}`)));
      change(read.patch, '문장으로 읽음');
    });

    // 붙여넣은 목록
    const rows = $('#q-rows');
    function readList() {
      const list = HK.paste($('#q-list').value); rows.textContent = ''; let sum = 0, ok = 0;
      list.forEach((r) => {
        const li = el('li', r.ok ? '' : 'no');
        if (r.ok) { const s = HK.norm(r.patch), q = HK.quote(s), w = HK.check(s).length; ok++; sum += q.total; li.append(el('b', '', r.title || '제목 없는 줄'), el('span', '', `${q.label} · ${won(q.total)} · ${q.leadLabel}` + (w ? ` · 걸린 곳 ${w}` : '') + (r.unknown.length ? ` · 못 읽은 말: ${r.unknown.join(', ')}` : ''))); const b = el('button', '', '이 줄로 견적'); b.type = 'button'; b.addEventListener('click', () => { read = null; $('#q-read').textContent = ''; change(Object.assign({}, D.DEFAULT, { due: 0 }, r.patch), `붙여넣은 목록 「${r.title || '제목 없는 줄'}」`); $('.qz-out').scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); }); li.append(b); }
        else li.append(el('b', '', '읽지 못한 줄'), el('span', '', `「${r.line}」 ${r.why}. 짐작해서 넣지 않았습니다.`));
        rows.append(li);
      });
      if (list.length) rows.append(el('li', 'sum', `읽은 ${ok}줄 합계 ${won(sum)}` + (list.length - ok ? ` · 읽지 못한 ${list.length - ok}줄` : '')));
    }
    $('#q-paste-go').addEventListener('click', readList);
    $('#q-paste-ex').addEventListener('click', () => { $('#q-list').value = '시집, B6 88쪽 무선 12부\n악보 A4 64p 스프링 30권\n포스터 두 장도 같이요\n논문: 46배판 160쪽 3부 백색모조\n「월간 옥상」 B5 32쪽 중철 40부 컬러 금박'; readList(); });

    HKS.q = { change, undo, get: () => Object.assign({}, spec), log: () => log, status: () => status };
    render();
  }

  // 작업 전표: 확정한 견적을 공장 안에서 넘기는 종이
  function slipPage() {
    const box = $('#slip-box'), saved = store.get(), eg = !saved || !saved.spec;
    const spec = HK.norm(eg ? { qty: 3 } : saved.spec), q = HK.quote(spec), z = by(D.SIZES, spec.size), warns = HK.check(spec);
    const h = el('h3', '', '작업 전표'); h.append(el('span', '', eg ? '보기 주문 · 확정한 견적이 없습니다' : `${saved.no} · ${new Date(saved.at).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })} 확정`));
    const dl = el('dl');
    [['규격', q.label], ['내지', `${by(D.INK, spec.ink).name} · ${by(D.PAPERS, spec.paper).name}`], ['표지', by(D.COVERS, spec.cover).name], ['책등', q.spine + 'mm'], ['합계', won(q.total)], ['받는 방법', q.ship.name + (q.ship.fee ? ` ${won(q.ship.fee)}` : '')], ['출고', q.leadLabel], ['교정쇄', spec.proof ? '한 부 먼저' : '없음']].forEach(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); });
    const ol = el('ol'), sheets = Math.ceil(spec.pages / 2) * spec.qty;
    const jobs = [
      ['검수', `PDF가 ${spec.pages}쪽인지, 도련 ${D.FILE.bleed}mm와 글꼴이 들어 있는지 엽니다. 걸리면 손님께 돌려보내고 여기서 멈춥니다.`],
      ['인쇄', `${by(D.INK, spec.ink).name} · ${by(D.PAPERS, spec.paper).name} · ${spec.pages}쪽 × ${spec.qty}부 = 내지 ${sheets.toLocaleString('ko-KR')}장.` + (spec.proof ? ' 교정쇄 한 부를 먼저 찍어 보냅니다.' : '')],
      ['제본', `${by(D.BINDS, spec.bind).name}. 책등 ${q.spine}mm에 맞춰 표지(${by(D.COVERS, spec.cover).name})를 접습니다.`],
      ['재단', `세 면을 ${D.FILE.bleed}mm씩 자릅니다. 완성 크기 ${z.mm}mm.`],
      ['포장 · 출고', `${spec.qty}부를 세어 담습니다. ${q.ship.name} · ${q.leadLabel}.`],
    ];
    jobs.forEach(([who, what]) => { const li = el('li'); const chk = el('i'); chk.setAttribute('aria-label', '확인 서명 칸'); chk.setAttribute('role', 'img'); li.append(el('b', '', who), el('p', '', what), chk); ol.append(li); });
    box.append(h, dl, ol);
    if (warns.length) box.append(el('p', 'slip-w', `검수에서 볼 것: ${warns.map((w) => w.msg).join(' ')}`));
    $('#slip-print').addEventListener('click', () => window.print());
    $('#slip-copy').addEventListener('click', () => {
      const text = [`한권공장 작업 전표 (${eg ? '보기 주문' : saved.no})`, ...Array.from(dl.children).map((d) => `${d.children[0].textContent}: ${d.children[1].textContent}`), '', ...jobs.map(([a, b], i) => `${i + 1}. ${a}: ${b}`)].join('\n');
      let ta = $('#slip-text'); if (!ta) { ta = el('textarea'); ta.id = 'slip-text'; ta.readOnly = true; ta.rows = 9; ta.setAttribute('aria-label', '전표 글'); ta.className = 'slip-ta'; $('#slip-note').before(ta); }
      ta.value = text; ta.focus(); ta.select();
      const done = (ok) => ($('#slip-note').textContent = ok ? '전표 글을 복사했습니다. 이 화면 밖으로 보내진 것은 없습니다.' : '위 칸의 글을 골라 두었습니다. 복사해서 쓰십시오. 이 화면 밖으로 보내진 것은 없습니다.');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false)); else done(false);
    });
  }
})();
