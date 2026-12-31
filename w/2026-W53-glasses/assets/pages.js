// 잘보이는집 — 하위 페이지: 예약, 안경테 고르기, 수리, 아이, 영업시간
(function () {
  'use strict';
  const { $, $$, el, store, copy, line } = JBJ, G = GL, D = GLD, page = document.body.dataset.page, W = '일월화수목금토';
  const on = (s, f) => $$(s).forEach((n) => n.addEventListener('change', f)), got = (n) => $$(`input[name=${n}]:checked`).map((x) => x.value), put = (n, v) => $$(`input[name=${n}]`).forEach((x) => { x.checked = v.includes(x.value); });

  if (page === 'exam') {
    const now = G.kst(), old = store.get('book') || {}, pre = store.get('slot'), S = { d: pre && pre.d, t: pre && pre.t }, days = Array.from({ length: 14 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)), at = (k) => days.find((x) => G.ymd(x) === k);
    const free = (d) => G.slots(d, now).filter((x) => x.free), name = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 (${W[d.getDay()]})`;
    if (!at(S.d) || !free(at(S.d)).some((x) => x.t === S.t)) { S.t = null; const f = days.find((d) => free(d).length); S.d = f && G.ymd(f); }
    if (old.who) put('who', [old.who]); if (old.bring) put('bring', old.bring);
    const btn = (k, v, h, pressed, off, label, ...kids) => el('button', { type: 'button', ['data-' + k]: v, style: h ? `--c:${h}` : null, 'aria-pressed': pressed, disabled: off ? '' : null, 'aria-label': label }, ...kids);
    const tone = (h) => (h < 13 ? '#dff0f9' : h < 16 ? '#bfe0f2' : h < 18 ? '#93c3dc' : '#6fa5c2');
    function draw(focus) {
      const d = at(S.d), who = got('who')[0], bring = $$('input[name=bring]:checked').map((n) => n.nextElementSibling.textContent), ok = !!S.t && who !== 'baby';
      $('#bk-d').replaceChildren(...days.map((x) => { const k = G.ymd(x), none = !free(x).length, b = btn('d', k, '', k === S.d, none, name(x) + (none ? ', 예약할 수 없습니다' : ''), el('span', { text: W[x.getDay()] }), el('b', { text: x.getDate() })); b.addEventListener('click', () => { S.d = k; S.t = null; save(); draw(`[data-d="${k}"]`); }); return b; }));
      $('#bk-t').replaceChildren(...free(d).map((x) => { const b = btn('t', x.t, tone(x.h), x.t === S.t, false, null, x.t); b.addEventListener('click', () => { S.t = x.t; save(); draw(`[data-t="${x.t}"]`); }); return b; }));
      $('#bn-t').textContent = S.t ? `${name(d)} ${S.t}` : '날짜와 시간을 골라 주십시오'; $('#bn-b').textContent = `검안 30분, 무료입니다.${bring.length ? ` 가져오실 것: ${bring.join(', ')}` : ''}`;
      const w = who === 'baby' ? '만 6세까지는 안경원에서 시력 검사를 할 수 없습니다. 안과 처방전을 가져오시면 그대로 맞춰 드립니다.' : who === 'kid' && S.t && +S.t.split(':')[0] < 15 && d.getDay() % 6 ? '평일 오후 3시 전입니다. 학교에 있는 시간인지 확인해 주십시오.' : ''; $('#bn-w').hidden = !w; $('#bn-w').textContent = w;
      $('#bn-copy').disabled = $('#bn-ics').disabled = !ok; if (focus) { const f = $(focus); if (f) f.focus(); }
    }
    const save = () => { store.set('book', { who: got('who')[0], bring: got('bring') }); store.set('slot', S.t ? { d: S.d, t: S.t, h: G.slots(at(S.d), now).find((x) => x.t === S.t).h } : null); };
    on('input[name=who],input[name=bring]', () => { save(); draw(); });
    $('#bn-copy').addEventListener('click', (e) => copy(`잘보이는집 검안 예약\n${$('#bn-t').textContent}\n${$('#bn-b').textContent}\n${D.SHOP.addr}`, e.currentTarget));
    $('#bn-ics').addEventListener('click', () => {
      const [y, mo, dd] = S.d.split('-').map(Number), [h, m] = S.t.split(':').map(Number), z = (min) => new Date(Date.UTC(y, mo - 1, dd, h - 9, m + min)).toISOString().replace(/[-:]|\.\d+/g, '');
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//glasses//KO', 'BEGIN:VEVENT', `UID:${S.d}-${S.t.replace(':', '')}@glasses`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${z(0)}`, `DTEND:${z(30)}`, 'SUMMARY:잘보이는집 검안', `LOCATION:${D.SHOP.addr.replace(/,/g, '\\,')}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
      const a = el('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'jalboineunjip.ics' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
    draw();
  }

  if (page === 'frames') {
    const w = $('#ff-w'), li = $$('#fgrid li'), old = store.get('fit'); if (old) { w.value = old.w; put('nose', [old.nose]); put('ft', old.ft); }
    const draw = () => {
      const v = +w.value, nose = got('nose')[0], ft = got('ft'); line(w); $('#ff-v').textContent = v + 'mm'; let ok = 0;
      for (const n of li) {
        const f = D.FRAMES.find((x) => x.id === n.dataset.id), gap = f.w - v, why = [];
        if (Math.abs(gap) > D.FIT.tol) why.push(gap > 0 ? `얼굴보다 ${gap}mm 넓어 흘러내릴 수 있습니다.` : `얼굴보다 ${-gap}mm 좁아 관자놀이가 눌립니다.`); if (nose === 'low' && !f.pads) why.push('코받침 높이를 조절할 수 없습니다.'); if (ft.length && !ft.includes(f.type)) why.push(`${D.FTYPE[f.type].name}입니다.`);
        n.classList.toggle('no', why.length > 0); $('.fw', n).textContent = why[0] || '크기가 맞습니다.'; const b = $('.band', n); b.setAttribute('x', -v / 2); b.setAttribute('width', v); if (!why.length) ok++;
      }
      $('#ff-o').textContent = ok ? `${li.length}가지 가운데 ${ok}가지가 맞습니다` : '맞는 테가 없습니다';
    };
    const go = () => { store.set('fit', { w: +w.value, nose: got('nose')[0], ft: got('ft') }); draw(); };
    w.addEventListener('input', go); on('input[name=nose],input[name=ft]', go);
    $$('[data-pick]').forEach((b) => b.addEventListener('click', () => { const f = D.FRAMES.find((x) => x.id === b.dataset.pick); store.set('carry', { by: '안경테', patch: { frame: f.type, frameId: f.id } }); location.href = JBJ.href('lens/'); })); draw();
  }

  if (page === 'repair') {
    const show = (id) => { const r = D.REPAIR.find((x) => x[0] === id); $$('.hot').forEach((h) => h.setAttribute('aria-pressed', h.dataset.fix === id)); $('#rp-o').replaceChildren(el('h2', { text: r[1] }), el('p', { class: 'p', text: r[2] ? G.won(r[2]) : '무료' }), el('p', { text: `${r[3]} 걸립니다. ${r[4]}` })); $$('#table tr').forEach((t) => t.classList.toggle('on', t.dataset.r === id)); };
    $$('.hot').forEach((h) => { h.addEventListener('click', () => show(h.dataset.fix)); h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(h.dataset.fix); } }); });
  }

  if (page === 'kids') on('input[name=sign]', () => { const k = got('sign').length; $('#sg-o').textContent = k ? `${k}가지에 해당합니다. 검안을 받아 보시기를 권합니다. 이 목록은 진단이 아닙니다.` : '해당하는 것을 골라 주십시오.'; });

  if (page === 'visit') { const n = G.kst(), i = G.closed(n) ? 2 : n.getDay() === 6 ? 1 : 0, h = n.getHours() + n.getMinutes() / 60, end = i ? 18 : 20; $(`[data-h="${i}"]`).classList.add('now'); $('#now').textContent = i === 2 ? '오늘은 쉽니다.' : h < 10.5 ? '오늘은 10:30에 엽니다.' : h < end ? `지금 영업 중입니다. ${end}:00에 닫습니다.` : '오늘 영업은 끝났습니다.'; }
})();
