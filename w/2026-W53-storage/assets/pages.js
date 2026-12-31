// 빈방 — 아랫쪽 쪽들의 손잡이(호수판 · 짐 적어 보기 · 지금 면회 · 묻는 말 찾기 · 숙박부).
(function () {
  'use strict';
  const { $, $$, el, store, rel, josa } = BBS, D = BBD, B = BB;
  const page = document.body.dataset.page;

  // ── 방 크기: 호수판 ──
  if (page === 'rooms') {
    const ub = $('#ub'), sayP = $('#ub-say'), go = $('#ub-go'); let picked = null;
    for (const b of $$('.seg-b[data-f]')) b.addEventListener('click', () => { $$('.seg-b[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); ub.classList.toggle('only-v', b.dataset.f === 'vac'); });
    ub.addEventListener('click', (e) => {
      const u = e.target.closest('.ub-u.v'); if (!u) return;
      $$('.ub-u.v', ub).forEach((x) => x.setAttribute('aria-pressed', String(x === u)));
      const r = B.room(u.dataset.room); picked = { min: r.id, unit: u.dataset.no, from: `호수판 ${u.dataset.no}호` };
      sayP.textContent = `${u.dataset.no}호 · ${r.name} ${r.kind} · ${r.floor} · 월 ${B.won(r.price)}`; go.hidden = false;
    });
    go.addEventListener('click', () => { if (picked) store.set('bb-pick', picked); });
  }

  // ── 맡기는 법: 챙길 것 ──
  if (page === 'how') {
    const saved = store.lget('bb-bring', {});
    for (const c of $$('#bring-list input')) { c.checked = !!saved[c.dataset.k]; c.addEventListener('change', () => { saved[c.dataset.k] = c.checked; store.lset('bb-bring', saved); }); }
  }

  // ── 안 받는 짐: 적어 보기 ──
  if (page === 'no') {
    const out = $('#nc-out');
    const check = (text) => {
      const p = B.parse(text); out.replaceChildren();
      for (const b of p.banned) out.append(el('li', { class: 'no' }, el('b', { text: b.word }), el('span', {}, `받지 않습니다. ${b.ban.name}: ${b.ban.why} `, el('a', { href: '#ban-' + b.ban.id, text: '까닭 보기' }))));
      for (const [id, q] of Object.entries(p.items)) { const it = B.byId(id); out.append(el('li', { class: 'yes' }, el('b', { text: `${it.name} ${q}${it.unit}` }), el('span', { text: `받습니다. ${it.note ? it.note + '. ' : ''}한 ${it.unit}에 ${it.vol.toFixed(2)}㎥로 셉니다.` }))); }
      for (const u of p.unknown) out.append(el('li', { class: 'unk' }, el('b', { text: u }), el('span', { text: '짐 표에도 안 받는 짐 표에도 없습니다. 접수대에서 물어 주십시오. 짐작해서 답하지 않습니다.' })));
      if (!out.children.length) out.append(el('li', { class: 'unk' }, el('b', { text: '읽은 짐이 없습니다' }), el('span', { text: '짐 이름을 적어 주십시오.' })));
      return p;
    };
    $('#nc').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#nc-q').value.trim(); if (t) check(t); });
    for (const b of $$('.nc-eg button')) b.addEventListener('click', () => { $('#nc-q').value = b.dataset.eg; check(b.dataset.eg); });
    globalThis.BBN = { check };
  }

  // ── 오시는 길: 지금 열렸는가(이 기기의 시계) ──
  if (page === 'visit') {
    const d = new Date(), h = d.getHours(), mm = String(d.getMinutes()).padStart(2, '0'), open = h >= 6, desk = h >= 10 && h < 19;
    $('#v-now').textContent = open ? '지금 면회 됩니다.' : '지금은 현관이 잠겨 있습니다.';
    $('#v-now-d').textContent = `이 기기의 시계로 ${h}시 ${mm}분입니다. ${open ? '밤 12시까지 짐을 넣고 뺄 수 있습니다.' : '아침 6시에 열립니다.'} 접수대는 ${desk ? '열려 있고 19시에 닫습니다.' : h < 10 ? '10시에 엽니다.' : '닫았고 내일 10시에 엽니다.'}`;
  }

  // ── 자주 묻는 말: 찾기 ──
  if (page === 'faq') {
    const items = $$('#faq-list > li'), nP = $('#fq-n'), none = $('#fq-0'), input = $('#fq-q'); let tag = '';
    const apply = () => {
      const q = input.value.trim().replace(/\s+/g, ''); let n = 0;
      items.forEach((li, i) => { const f = D.FAQ[i]; const hay = (f.q + f.a + f.k.join('')).replace(/\s+/g, ''); const show = (!tag || f.tag === tag) && (!q || hay.includes(q)); li.hidden = !show; if (show) n++; });
      nP.textContent = `${n}개를 보여 드립니다.`; none.hidden = n > 0;
    };
    input.addEventListener('input', apply);
    for (const b of $$('.seg-b[data-t]')) b.addEventListener('click', () => { tag = b.dataset.t; $$('.seg-b[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); apply(); });
    const openHash = () => { const li = document.getElementById(location.hash.slice(1)); if (li && li.matches('#faq-list > li')) $('details', li).open = true; };
    addEventListener('hashchange', openHash); openHash();
  }

  // ── 숙박부 ──
  if (page === 'ledger') {
    const box = $('#slip-box'); const STEPS = [['id', '신분 확인'], ['lock', '자물쇠'], ['match', '짐 대조'], ['in', '입실'], ['out', '퇴실']];
    function draw() {
      let led = store.lget('bb-ledger', []); const real = led.length > 0;
      if (!real) led = [{ no: '보기', sample: true, name: '', date: '', items: D.QUICK.filter((q) => q.on).reduce((a, q) => Object.assign(a, q.items), {}), months: 6, mode: 'cheap', lock: true, min: null, unit: null, done: [] }];
      $('#slip-clear').hidden = !real;
      box.replaceChildren(...led.map((x) => {
        const q = B.quote(x), s = q.pick.sum, r = q.room, unit = x.unit || (B.vacant(r.id)[0] || {}).no;
        const where = (it) => { const t = []; t.push(it.kg > D.HEAVY ? ['바닥', 'w'] : ['선반', '']); if (it.stand && it.long >= 1) t.push(['세워서', '']); if (!it.stand) t.push(['눕혀서', '']); if (it.humid) t.push(['습기 주의', r.humid ? '' : 'w']); return t; };
        return el('article', { class: 'slip', dataset: { no: x.no } },
          el('header', { class: 'slip-hd' },
            el('div', {}, x.sample ? el('span', { class: 'slip-sample', text: '보기 — 아직 확정한 견적이 없습니다' }) : null, el('p', { class: 'slip-k', text: '숙박부' }), el('h3', { text: `${unit ? unit + '호' : '호수 미정'} · ${r.name} ${r.kind}` })),
            el('p', { class: 'slip-no' }, el('small', { text: '견적 번호' }), x.sample ? 'BB-보기' : x.no)),
          el('dl', { class: 'slip-facts' }, [['맡기는 분', x.name || '적지 않음'], ['입실', x.date || '정하지 않음'], ['묵는 달', `${q.months}달`], ['한 달', B.won(q.monthly)], ['모두', B.won(q.total)]].map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { text: b })))),
          el('div', { class: 'slip-body' },
            el('table', { class: 'tb' }, el('thead', {}, el('tr', {}, ['투숙객(짐)', '수', '부피', '무게', '둘 자리'].map((h, i) => el('th', { scope: 'col', class: i > 0 && i < 4 ? 'num' : '', text: h })))),
              el('tbody', {}, s.rows.map((row) => el('tr', {}, el('th', { scope: 'row', text: row.it.name }), el('td', { class: 'num', 'data-l': '수', text: `${row.q}${row.it.unit}` }), el('td', { class: 'num', 'data-l': '부피', text: B.m3(row.vol) }), el('td', { class: 'num', 'data-l': '무게', text: `${row.kg}kg` }), el('td', { 'data-l': '둘 자리' }, el('span', { class: 'slip-tags' }, where(row.it).map(([t, c]) => el('span', { class: 'slip-tag ' + c, text: t })))))))),
            el('p', { class: 'slip-sum', text: `짐 ${s.n}개 · ${B.m3(s.vol)} · ${s.kg}kg · 방의 ${q.pick.pct}%를 채웁니다. ${r.floor}, ${r.humid ? '습도를 맞추는 방입니다.' : '제습기만 도는 방입니다.'}` }),
            el('div', { class: 'slip-steps', role: 'group', 'aria-label': '접수대 확인' }, STEPS.map(([k, t]) => { const c = el('input', { type: 'checkbox', disabled: !!x.sample, onchange: (e) => { const all = store.lget('bb-ledger', []), me = all.find((y) => y.no === x.no); if (!me) return; me.done = (me.done || []).filter((d) => d !== k); if (e.target.checked) me.done.push(k); store.lset('bb-ledger', all); } }); c.checked = (x.done || []).includes(k); return el('label', { class: 'chk' }, c, el('span', { text: t })); }))));
      }));
    }
    $('#slip-print').addEventListener('click', () => print());
    $('#slip-clear').addEventListener('click', () => { store.lset('bb-ledger', []); const st = store.get('bb-q', null); if (st && st.status === 'fixed') { st.status = 'draft'; st.no = null; store.set('bb-q', st); } draw(); });
    draw();
  }
})();
