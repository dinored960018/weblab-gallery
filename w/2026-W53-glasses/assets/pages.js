// 잘보이는집 — 안쪽 쪽: 예약, 테 고르기, 수리, 아이, 여는 시간
(function () {
  'use strict';
  const { $, $$, el, store } = JBJ, G = GL, D = GLD, page = document.body.dataset.page;
  const copy = async (t, b) => { const o = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = '복사했습니다'; } catch (e) { b.textContent = '복사가 막혀 있습니다'; } setTimeout(() => { b.textContent = o; }, 1800); };
  const WD = ['일', '월', '화', '수', '목', '금', '토'];

  if (page === 'exam') {
    const now = G.kst(), S = { d: null, t: null }; const days = Array.from({ length: 14 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    const open = (d) => G.slots(d, now).some((x) => x.free), key = G.ymd;
    const name = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`;
    function drawDays() { $('#bk-d').replaceChildren(...days.map((d) => el('button', { type: 'button', 'data-d': key(d), 'aria-pressed': S.d === key(d), 'aria-label': name(d) + (open(d) ? '' : ', 쉬는 날이거나 자리가 없습니다'), disabled: open(d) ? null : '', onclick: () => { S.d = key(d); S.t = null; draw(); } }, el('span', { text: key(d) === key(now) ? '오늘' : WD[d.getDay()] }), el('b', { text: d.getDate() })))); }
    function drawSlots() { const d = days.find((x) => key(x) === S.d); $('#bk-t').replaceChildren(...(d ? G.slots(d, now) : []).map((x) => el('button', { type: 'button', 'data-t': x.t, 'aria-pressed': S.t === x.t, disabled: x.free ? null : '', text: x.t, onclick: () => { S.t = x.t; draw(); } }))); }
    const who = () => $('input[name=who]:checked').value, bring = () => $$('input[name=bring]:checked').map((n) => n.nextElementSibling.textContent);
    function draw() {
      drawDays(); drawSlots(); const d = days.find((x) => key(x) === S.d); $('#bn-d').textContent = d ? name(d) : '고르지 않음'; $('#bn-t').textContent = S.t ? `${S.t}부터 30분` : '고르지 않음'; $('#bn-b').textContent = bring().join(', ') || '없음';
      const w = who() === 'baby' ? '만 6세까지는 안경사가 도수를 재지 못합니다. 안과 처방전을 가져오시면 그대로 맞춥니다.' : who() === 'kid' && S.t && +S.t.split(':')[0] < 15 && d.getDay() % 6 ? '평일 오후 3시 전입니다. 학교에 있을 시간인지 보아 주십시오.' : ''; $('#bn-w').hidden = !w; $('#bn-w').textContent = w;
      const ok = S.d && S.t && who() !== 'baby'; $('#bn-copy').disabled = $('#bn-ics').disabled = !ok; $('#bk-n').dataset.ok = ok ? '1' : '';
    }
    const text = () => `잘보이는집 검안 예약 쪽지\n${$('#bn-d').textContent} ${S.t}, 30분, 검안비 0원\n가져올 것: ${$('#bn-b').textContent}\n${D.SHOP.addr}`;
    $$('input[name=who],input[name=bring]').forEach((n) => n.addEventListener('change', draw)); $('#bn-copy').addEventListener('click', (e) => copy(text(), e.currentTarget));
    $('#bn-ics').addEventListener('click', () => { const [h, m] = S.t.split(':').map(Number), z = (n) => String(n).padStart(2, '0'), day = S.d.replace(/-/g, ''), e = h * 60 + m + 30; const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jbj//ko', 'BEGIN:VEVENT', `UID:${day}${z(h)}${z(m)}@jalboineunjip.example`, `DTSTAMP:${day}T000000Z`, `DTSTART;TZID=Asia/Seoul:${day}T${z(h)}${z(m)}00`, `DTEND;TZID=Asia/Seoul:${day}T${z(Math.floor(e / 60))}${z(e % 60)}00`, 'SUMMARY:잘보이는집 검안 30분', `LOCATION:${D.SHOP.addr}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); const a = el('a', { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'jalboineunjip.ics' }); document.body.append(a); a.click(); a.remove(); });
    const s = store.get('slot') || G.nextSlot(now); if (s) { const d = days.find((x) => key(x) === s.d); if (d && G.slots(d, now).some((x) => x.t === s.t && x.free)) { S.d = s.d; S.t = store.get('slot') ? s.t : null; } } draw();
  }

  if (page === 'frames') {
    const w = $('#ff-w'), li = $$('#fgrid li');
    const draw = () => {
      const v = +w.value, nose = $('input[name=nose]:checked').value, ft = $$('input[name=ft]:checked').map((n) => n.value); w.style.setProperty('--p', (v - D.FIT.face[0]) / (D.FIT.face[1] - D.FIT.face[0]) * 100 + '%'); $('#ff-v').textContent = v + 'mm'; let ok = 0;
      for (const n of li) { const f = D.FRAMES.find((x) => x.id === n.dataset.id), gap = f.w - v, why = []; if (Math.abs(gap) > D.FIT.tol) why.push(gap > 0 ? `얼굴보다 ${gap}mm 넓어 흘러내립니다.` : `얼굴보다 ${-gap}mm 좁아 관자놀이를 누릅니다.`); if (nose === 'low' && !f.pads) why.push('코받침 높이를 못 바꿉니다.'); if (ft.length && !ft.includes(f.type)) why.push(`${D.FTYPE[f.type].name}입니다.`); n.classList.toggle('no', why.length > 0); $('.fw', n).textContent = why[0] || (gap === 0 ? '얼굴 폭과 똑같습니다.' : `얼굴 폭과 ${Math.abs(gap)}mm 차이라 맞습니다.`); const b = $('.band', n); b.setAttribute('x', -v / 2); b.setAttribute('width', v); if (!why.length) ok++; }
      $('#ff-o').textContent = ok ? `${li.length}가지 중 ${ok}가지가 맞습니다.` : '맞는 테가 없습니다. 종류를 하나 더 고르거나 가게에서 다리를 조정해 봅니다.';
    };
    w.addEventListener('input', draw); $$('input[name=nose],input[name=ft]').forEach((n) => n.addEventListener('change', draw));
    $$('[data-pick]').forEach((b) => b.addEventListener('click', () => { const f = D.FRAMES.find((x) => x.id === b.dataset.pick), s = Object.assign(G.clone(D.DEFAULT), store.get('quote') || {}, { frameId: f.id, frame: f.type }); store.set('quote', s); location.href = JBJ.href('lens/'); })); draw();
  }

  if (page === 'repair') {
    const show = (id) => { const r = D.REPAIR.find((x) => x[0] === id), o = $('#rp-o'); $$('.hot').forEach((h) => h.setAttribute('aria-pressed', h.dataset.fix === id)); o.replaceChildren(el('h3', { text: r[1] }), el('p', { class: 'p', text: G.won(r[2]) }), el('p', { text: `${r[3]} 걸립니다. ${r[4]}.` })); $$('#table tr').forEach((t) => t.classList.toggle('hit', t.dataset.r === id)); };
    $$('.hot').forEach((h) => { h.addEventListener('click', () => show(h.dataset.fix)); h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(h.dataset.fix); } }); });
  }

  if (page === 'kids') $$('input[name=sign]').forEach((n) => n.addEventListener('change', () => { const k = $$('input[name=sign]:checked').length; $('#sg-o').textContent = k ? `${k}가지면 재 볼 때입니다.` : '아직 하나도 고르지 않으셨습니다.'; $('#sg-p').textContent = k ? '만 7세부터 저희가 잽니다. 만 6세까지는 안과가 먼저입니다. 이 목록은 어림이고 진단이 아닙니다.' : '보신 것을 눌러 주십시오.'; }));

  if (page === 'visit') { const n = G.kst(), d = n.getDay(), i = G.closed(n) ? 2 : d === 6 ? 1 : 0, h = n.getHours() + n.getMinutes() / 60, on = i < 2 && h >= 10.5 && h < (i ? 18 : 20); $(`[data-h="${i}"]`).classList.add('now'); $('#now').append(el('br'), el('b', { text: on ? `지금 열려 있습니다. ${i ? 18 : 20}시에 닫습니다.` : i === 2 ? '오늘은 쉽니다.' : h < 10.5 ? '10시 30분에 엽니다.' : '오늘은 닫았습니다.' })); }
})();
