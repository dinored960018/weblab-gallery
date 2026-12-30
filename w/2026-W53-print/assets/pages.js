// 한권공장 — 안쪽 쪽의 작은 기능: 세 가지 안, 파일 미리 걸러 보기, 물음 찾기
(function () {
  'use strict';
  const { $, $$, rel, el } = HKS, D = HKD, won = HK.won;

  // 같은 책, 세 가지 안
  (function opt() {
    const f = $('#opt-f'), list = $('#opt-l'); if (!f) return;
    function draw() {
      const s = { pages: Math.max(2, +$('#opt-pages').value || 2), qty: Math.min(D.MAXQTY, Math.max(1, +$('#opt-qty').value || 1)), size: f.elements['opt-size'].value, ink: f.elements['opt-ink'].value };
      const outs = HK.options(s), low = Math.min(...outs.map((o) => o.quote.total)); list.textContent = '';
      outs.forEach((o) => {
        const li = el('li', 'opt-c'); li.dataset.id = o.id; const q = o.quote, a = el('a', 'go', '이 안으로 견적 내기'); a.href = HKS.priceUrl(q.spec);
        li.append(el('h3', '', o.name), el('p', '', o.why), el('p', 'opt-s', q.label), el('p', 'opt-p', won(q.total)), el('p', 'opt-m', `권당 ${won(q.perCopy)} · ${q.leadLabel} · 책등 ${q.spine}mm`), el('p', 'opt-d', q.total === low ? '셋 가운데 가장 쌉니다' : `가장 싼 안보다 ${won(q.total - low)} 더`), a); list.append(li);
      });
    }
    f.addEventListener('change', draw); f.addEventListener('submit', (e) => e.preventDefault()); draw();
    HKS.opt = { set(p) { if (p.pages) $('#opt-pages').value = p.pages; if (p.qty) $('#opt-qty').value = p.qty; draw(); } };
  })();

  // 파일 미리 걸러 보기
  (function fchk() {
    const f = $('#fchk-f'), list = $('#fchk-l'); if (!f) return;
    const extra = { proof: false, dpiOk: false };
    function draw() {
      const spec = { pages: +$('#fc-pages').value || 2, bind: f.elements['fc-bind'].value, qty: 1, proof: extra.proof }, file = { bleed: $('#fc-bleed').value, dpi: +$('#fc-dpi').value, color: f.elements['fc-color'].value, dpiOk: extra.dpiOk };
      const warns = HK.check(spec, file); list.textContent = '';
      $('#fchk-n').textContent = warns.length ? `${warns.length}곳이 걸립니다.` : '걸린 곳이 없습니다.';
      warns.forEach((w) => {
        const li = el('li'); li.dataset.id = w.id; li.append(el('b', '', w.msg), el('p', '', w.why)); const row = el('div');
        if (w.fix) { const b = el('button', '', w.fix.label); b.type = 'button'; b.addEventListener('click', () => { const p = w.fix.patch; if (p.file) { if (p.file.bleed != null) $('#fc-bleed').value = p.file.bleed; if (p.file.dpi) $('#fc-dpi').value = p.file.dpi; if (p.file.dpiOk) extra.dpiOk = true; } if (p.pages) $('#fc-pages').value = p.pages; if (p.bind) $$('input[name=fc-bind]', f).forEach((i) => (i.checked = i.value === p.bind)); if (p.proof) extra.proof = true; draw(); }); row.append(b); }
        const a = el('a', '', '근거 보기'); a.href = (w.src[0] === 'files/' ? '' : rel + w.src[0] + 'index.html') + '#' + w.src[1]; row.append(a); li.append(row); list.append(li);
      });
      if (extra.proof && file.color === 'RGB') list.append(el('li', 'ok', 'RGB 파일이지만 교정쇄를 먼저 받기로 표시했습니다. 색은 종이에서 확인하십시오.'));
      if (!warns.length) list.append(el('li', 'ok', '적으신 값에서 더 걸린 곳은 없습니다. 실제 파일은 접수 뒤에 사람이 한 번 더 엽니다.'));
    }
    f.addEventListener('change', (e) => { if (e.target.id === 'fc-dpi') extra.dpiOk = false; if (e.target.name === 'fc-color') extra.proof = false; draw(); }); f.addEventListener('submit', (e) => e.preventDefault()); draw();
    HKS.fchk = { draw };
  })();

  // 물음 찾기
  (function faq() {
    const f = $('#faq-f'); if (!f) return;
    const all = $$('.faq details'), n = $('#faq-n'), flat = (s) => s.toLowerCase().replace(/\s+/g, '');
    function find() {
      const words = $('#faq-q').value.trim().split(/\s+/).filter(Boolean).map(flat); let hit = 0;
      all.forEach((d) => { const ok = !words.length || words.every((w) => flat(d.dataset.k).includes(w)); d.hidden = !ok; if (ok) hit++; });
      $$('.faq-g').forEach((g) => (g.hidden = !$$('details:not([hidden])', g).length));
      if (words.length) all.forEach((d) => (d.open = !d.hidden && hit <= 3));
      n.textContent = !words.length ? '' : hit ? `${hit}개를 찾았습니다.` : '맞는 물음이 없습니다. 위의 물어보기에 한 줄로 적어 보십시오.';
    }
    f.addEventListener('submit', (e) => { e.preventDefault(); find(); }); $('#faq-q').addEventListener('input', find);
  })();
})();
