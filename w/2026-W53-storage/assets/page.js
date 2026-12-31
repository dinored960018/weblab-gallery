// 빈방 — 작은 쪽. 시연 주소(?ax=)는 어느 쪽에 붙여도 첫 화면으로 간다. 근거 고리로 들어온 자리는 접힌 곳을 펴고 밝힌다.
(() => {
  'use strict';
  if (/[?&]ax=\d/.test(location.search)) { location.replace(document.querySelector('.head__name').getAttribute('href') + location.search); return; }
  const show = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); if (!t) return; const d = t.closest('details') || t.querySelector('details'); if (d) d.open = true; document.querySelectorAll('.hit').forEach((e) => e.classList.remove('hit')); t.classList.add('hit'); };
  addEventListener('hashchange', show); show();
})();
