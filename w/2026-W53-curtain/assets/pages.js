// 창문양복점 — 치수 살펴보기(치수 재는 법) · 방으로 거르기(달아 드린 집)
(function () {
  'use strict';
  const C = window.CWC, { $, $$, el, url, alerts } = window.CWS;
  const chk = $('#chk');
  if (chk) {
    const out = $('#chk-out'), val = (id) => +$(id).value.replace(/\D/g, '') || 0;
    const run = () => {
      const bx = $('#chk-b').value.trim(), win = { w: val('#chk-w'), h: val('#chk-h'), kind: 'set', box: bx === '' ? null : val('#chk-b'), ok: ['boxq'] };
      const list = C.check(win); out.textContent = '';
      if (!win.w || !win.h) { out.append(alerts(list, () => {})); return; }
      if (list.length) out.append(alerts(list, (patch) => { if (patch.w) $('#chk-w').value = patch.w; if (patch.h) $('#chk-h').value = patch.h; if (patch.box === 0) $('#chk-b').value = 0; if (patch.kind || patch.sheerOut) { out.append(el('p', { class: 'hint', text: '이 선택은 견적 화면에서 고를 수 있습니다.' })); return; } run(); }));
      else out.append(el('p', { class: 'al-ok', text: `폭 ${C.mm(win.w)}, 높이 ${C.mm(win.h)}. 짚을 것이 없습니다. 만드는 폭은 ${C.mm(C.est(win).makeW)}입니다.` }));
      out.append(el('p', { class: 'more' }, [el('a', { href: url('quote/?q=' + encodeURIComponent(C.enc([win]))), text: '이 치수로 견적 내기' })]));
    };
    chk.addEventListener('submit', (e) => { e.preventDefault(); run(); });
    window.CWM = { run(w, h, b) { $('#chk-w').value = w; $('#chk-h').value = h; $('#chk-b').value = b == null ? '' : b; run(); } };
  }
  const flt = $('#flt');
  if (flt) $$('button', flt).forEach((b) => b.addEventListener('click', () => { $$('button', flt).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); $$('#cs-all > li').forEach((li) => { li.hidden = !!b.dataset.room && li.dataset.room !== b.dataset.room; }); }));
})();
