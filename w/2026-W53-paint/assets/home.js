// Watching Paint Dry — the home page scenes that are driven by the scroll bar.
(function () {
  'use strict';
  const S = window.WPDS, W = window.WPD, $ = S.$, $$ = S.$$;
  const progress = (sec) => { const r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0; };
  const near = (sec) => { const r = sec.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };

  // 2 — the wall dries. Two hours of drying, one scroll long. Uses the same clock as every brush-out.
  const lies = $('#lies'), wet = $('.lies-wet'), clock = $('[data-lies-clock]'), state = $('[data-lies-state]'), l2 = $('.s-lies .l2 .lt'), liesPin = lies && $('.pin', lies);
  function drawLies() {
    if (!lies || !near(lies)) return;
    const t = Math.min(1, progress(lies) / 0.78), d = W.drying(S.paint.colour.hex, t, 2);
    liesPin.style.setProperty('--f', (-14 + t * 134).toFixed(2) + '%');
    wet.firstElementChild.style.opacity = String(d.gloss);
    clock.textContent = d.ago;
    state.textContent = d.dry ? 'Dry. That’s the real colour.' : 'since the roller left the wall';
    liesPin.classList.toggle('is-dry', d.dry); l2.classList.toggle('is-in', d.dry);
    lies.dataset.t = t.toFixed(3);
  }

  // 7 — the brush crosses the screen and leaves the chosen colour behind it, wet at the brush, dry where it started.
  const brush = $('#service'), lane = $('.brush-lane'), words = $$('.brush-words li');
  function drawBrush() {
    if (!brush || !near(brush)) return;
    const p = progress(brush), x = Math.max(0, Math.min(1, (p - 0.04) / 0.86));
    lane.style.setProperty('--x', x.toFixed(4));
    words.forEach((li, i) => li.classList.toggle('is-on', x > 0.04 + i * 0.25));
    brush.dataset.x = x.toFixed(3);
  }

  // 9 — the light moves across five finishes as the page (or the pointer) moves.
  const sheen = $('#sheen'), marks = $$('.sheen i');
  function drawSheen(m) {
    if (!sheen || !near(sheen)) return;
    if (m == null) { const r = sheen.getBoundingClientRect(); m = 0.15 + 0.7 * Math.max(0, Math.min(1, 1 - (r.top + r.height) / (innerHeight + r.height))); }
    marks.forEach((i) => i.style.setProperty('--m', m.toFixed(3)));
  }
  if (sheen && !S.calm) sheen.addEventListener('pointermove', (e) => { const row = $('.sheen-row', sheen).getBoundingClientRect(); drawSheen(0.1 + 0.8 * (e.clientX - row.left) / row.width); });

  let queued = false;
  const run = () => { queued = false; drawLies(); drawBrush(); drawSheen(); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run);
  document.addEventListener('wpd:paint', run);
  run();
})();
