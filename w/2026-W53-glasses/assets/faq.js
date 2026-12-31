// 잘보이는집 — 자주 묻는 질문: 물으시면 표에서 찾아 답한다
(function () {
  'use strict';
  const { $, $$, el, href, store, answer } = JBJ, log = $('#ask-log'), q = $('#ask-q');
  function say(text) {
    text = text.trim(); if (!text) return null; const r = answer(text), n = el('div', { class: 'ans' }, el('h2', { text })); if (r.miss) n.dataset.miss = '1';
    if (r.b) n.append(el('p', { class: 'b', text: r.b })); n.append(el('p', { text: r.t }));
    n.append(el('p', {}, r.q ? el('a', { href: href('lens/'), text: '이 도수로 자세히 계산하기', onclick: () => store.set('carry', { by: '질문', patch: r.q }) }) : null, el('a', { href: href(r.a[0]), text: r.a[1], 'data-src': '1' })));
    log.prepend(n); return n;
  }
  $('#ask-f').addEventListener('submit', (e) => { e.preventDefault(); if (say(q.value)) q.value = ''; }); $$('.chips button').forEach((b) => b.addEventListener('click', () => say(b.textContent)));
  JBJ.ask = say;
})();
