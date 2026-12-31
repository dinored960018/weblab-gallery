// Pitch Black — the home page. The map answers the sentence above it; one scene follows the scroll, and nothing takes the scroll away from you.
(function () {
  'use strict';
  var PB = window.PB, UI = window.PBUI, $ = UI.$, $$ = UI.$$;

  /* ---------- the sentence, the map and one pitch ---------- */
  var map = $('#home-map'), facts = $('[data-facts]'), sel = UI.get().pitch || 14, note = '';
  function draw() { map.dataset.sel = sel; facts.innerHTML = UI.factsHtml(sel, { more: true, note: note }); $$('.pt', map).forEach(function (g) { g.setAttribute('aria-pressed', String(+g.dataset.n === sel)); }); }
  UI.on(function (s) { // new nights or a new tent: if the pitch you had in hand is gone, hold up the darkest one that isn't
    note = ''; if (s.pitch && PB.facts(s.pitch, s).status === 'free') sel = s.pitch;
    var was = PB.facts(sel, s).status, next = was === 'free' ? null : PB.rank(s, s.want || 'dark')[0];
    if (next) { note = 'Pitch ' + sel + (was === 'taken' ? '’s taken those nights.' : ' won’t take ' + PB.D.SLEEP[s.sleep].name.toLowerCase() + '.') + ' This is the darkest one left.'; sel = next.n; }
    draw();
  });
  map.addEventListener('pitch', function (e) { sel = e.detail; note = ''; draw(); });
  if (UI.still) return;

  // the taken tents switch on, left to right, the first time you see the field
  if ('IntersectionObserver' in window) {
    var lamps = $$('.lm:not(.lm-dark)', map).concat($$('.pt.is-booked', map).sort(function (a, b) { return PB.P[a.dataset.n].x - PB.P[b.dataset.n].x; })); lamps.forEach(function (g) { g.setAttribute('data-wait', ''); });
    var io = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; io.disconnect(); lamps.forEach(function (g, i) { setTimeout(function () { g.removeAttribute('data-wait'); }, 150 + i * 90); }); }, { threshold: 0.35 }); io.observe(map);
  }

  /* ---------- the same field: the clock runs, then you look up ---------- */
  var same = $('.same'), world = $('[data-world]'), look = $('.look', world), clock = $('[data-clock]'), says = $$('.says li'), eyes = $$('.eyes li'), T0 = 1080, DARK = +says[3].dataset.at, last = -1, on = false;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x * x * (3 - 2 * x); }
  function scene(p) {
    var min = Math.round(20 * clamp((p - 0.7) / 0.22)), t = p < 0.62 ? Math.round(T0 + clamp(p / 0.56) * (DARK - T0)) : DARK + min, up = p >= 0.66, e = ease(clamp((p - 0.71) / 0.2));
    var z = 1 + Math.min(p, 0.62) * 0.18, top = world.offsetTop, y0 = top + world.offsetHeight * 0.66, sky = y0 + (top + look.offsetTop - y0) * z;
    same.style.setProperty('--b', clamp((t - 1150) / 130).toFixed(3)); same.style.setProperty('--c', clamp((t - 1312) / 70).toFixed(3)); same.style.setProperty('--e', e.toFixed(4));
    world.style.transform = 'translate3d(-50%,' + (-sky * e).toFixed(1) + 'px,0) scale(' + z.toFixed(4) + ')';
    same.classList.toggle('dark', t > 1339); same.classList.toggle('night', t > 1316); same.classList.toggle('up', up);
    clock.innerHTML = PB.hm(t).replace(/1/g, '<i>1</i>');
    var k = 0; says.forEach(function (l, i) { if (i < 4 && t >= +l.dataset.at) k = i; }); if (up) k = 4; says.forEach(function (l, i) { l.classList.toggle('on', i === k); });
    eyes.forEach(function (l) { l.classList.toggle('on', up && min >= +l.dataset.m); });
  }
  function frame() { on = false; var r = same.getBoundingClientRect(), vh = innerHeight; if (last >= 0 && (r.bottom < -vh || r.top > 2 * vh)) return; var p = clamp(-r.top / (r.height - vh)); if (p !== last) { last = p; scene(p); } }
  function tick() { if (!on) { on = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', function () { last = -1; tick(); }); frame();
})();
