// 옛 주소를 새 쪽으로 넘긴다. ?ax= 는 첫 화면으로, faq 의 물음은 답이 있는 자리로, 약관의 자리는 주문과 배송으로 간다
(function () {
  'use strict';
  const from = location.pathname.split('/').slice(-2)[0], ax = new URLSearchParams(location.search).get('ax'), at = location.hash.slice(1);
  const f = from === 'faq' && HKD.FAQ.find((x) => 'q-' + x.id === at);
  const to = ax ? '../index.html?ax=' + ax : f ? '../' + f.src[0] + 'index.html#' + f.src[1] : from === 'terms' && /^r-/.test(at) ? '../order/index.html#' + at : { books: '../paper/index.html#p-kinds', works: '../index.html', faq: '../about/index.html#a-not', terms: '../order/index.html#r-redo' }[from];
  if (to) location.replace(to);
})();
