// Watching Paint Dry — the ten-stop tour. Add ?ax=1 … ?ax=10 to any address.
// Each stop runs the real feature with example values, marks where it happened and says what it is in one line.
// Example values are put back when you leave the page.
(function () {
  'use strict';
  const n = +new URLSearchParams(location.search).get('ax'); if (!n) return;
  const S = window.WPDS, doc = document, $ = S.$, $$ = S.$$;
  const AX = [
    ['', 'The helper shows its source', 'Ask a question and the answer comes with the table it was read from. If it is not in a table, it says so.'],
    ['how-much/', 'A sentence becomes a room', 'Type the room the way you would say it. The fields fill themselves in.'],
    ['how-much/', 'The working is shown', 'Each step is listed as it is done: what was read, what was assumed, what was left out.'],
    ['how-much/', 'Every number has a source', 'Open “Why this much” on any line: the sum, the coverage and the tin prices each link to their table.'],
    ['how-much/', 'Draft until you say so', 'A quote stays a draft until you confirm it. Change anything and it is a draft again.'],
    ['', 'It notices slips', 'A 14 by 12 metre room is probably feet. The bar says so and offers the fix as one button.'],
    ['colours/', 'Three, side by side', 'Give the room and the light. Three colours come back with reasons, litres and prices to compare.'],
    ['how-much/', 'Paste a list', 'Paste rooms one per line. Lines that cannot be read are flagged, never guessed.'],
    ['how-much/', 'Every change can be undone', 'Each edit is logged with its own undo, so an old change comes back without losing newer ones.'],
    ['brush-outs/', 'One slip to hand over', 'Colours, rooms, litres and price on one slip, so the counter never has to ask you twice.'],
  ];
  if (n < 1 || n > AX.length) return;
  const [pageOf, name, line] = AX[n - 1], here = doc.body.dataset.page === 'home' ? '' : doc.body.dataset.page;
  if (here !== pageOf) { location.replace(S.link(pageOf + '?ax=' + n)); return; }

  // example values are temporary: remember what was there and put it back on the way out
  const KEYS = ['wpd.room', 'wpd.rooms', 'wpd.quote', 'wpd.cards'], kept = {};
  try { KEYS.forEach((k) => { kept[k] = localStorage.getItem(k); }); } catch (e) { /* no storage: nothing to restore */ }
  addEventListener('pagehide', () => { try { KEYS.forEach((k) => { if (kept[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, kept[k]); }); } catch (e) { /* same */ } });

  const SAY = 'north-facing bedroom 4.2 by 3.6, 2.4 ceilings, two coats of matt';
  const RUN = {
    1() { S.helper.open(true); S.helper.ask('Bedroom 4.2 by 3.6, two coats'); return '#helper'; },
    2() { $('#say-in').value = SAY; S.work.readSentence(SAY); return '#rooms .room'; },
    3() { $('#say-in').value = SAY; S.work.readSentence(SAY); return '#steps'; },
    4() { const d = $('#q-lines details'); if (d) d.open = true; return '#q-lines .line'; },
    5() { if ($('#q-state').dataset.state !== 'confirmed') $('#q-confirm').click(); return '#quote'; },
    6() { S.room.set({ l: 14, w: 12 }); return '.hero .bar'; },
    7() { S.three.set('bedroom', 'north', 'calm'); return '#three-out'; },
    8() { S.work.showTab('tab-paste'); $('#paste-in').value = S.work.SAMPLE; S.work.readPaste(S.work.SAMPLE); return '#pane-paste'; },
    9() { const r = S.work.rooms[0]; S.work.patchRoom(r.id, { coats: 3 }, r.name + ': coats → 3'); S.work.patchRoom(r.id, { finish: 'eggshell' }, r.name + ': finish → eggshell'); const b = $('#log-list li:last-child button'); if (b) b.click(); return '#log'; },
    10() { S.slip.set([31, 29, 20]); return '#slip'; },
  };

  function start() {
    doc.body.classList.add('has-ax');
    const sel = RUN[n](), target = $(sel);
    const bar = doc.createElement('aside'); bar.id = 'ax-bar'; bar.setAttribute('aria-label', 'Tour');
    const num = S.el('p', 'n'); num.append(String(n), S.el('small', '', ' / ' + AX.length));
    const t = S.el('p', 't'); t.append(S.el('b', '', name), line);
    const nav = doc.createElement('nav'); nav.setAttribute('aria-label', 'Tour stops');
    const go = (k, label, cls) => { const a = S.el('a', cls, label); a.href = S.link(AX[k - 1][0] + '?ax=' + k); return a; };
    if (n > 1) nav.append(go(n - 1, 'Back', 'prev'));
    if (n < AX.length) nav.append(go(n + 1, 'Next', 'next'));
    const x = S.el('a', 'x', 'End'); x.href = S.link(pageOf); x.setAttribute('aria-label', 'End the tour'); nav.append(x);
    bar.append(num, t, nav); doc.body.append(bar);
    if (!target) { doc.body.dataset.ax = 'missing'; return; }
    target.classList.add('ax-point');
    const place = () => {
      const fixed = !!target.closest('.dock');
      if (!fixed) { const r0 = target.getBoundingClientRect(), room = innerHeight - bar.offsetHeight - 24; scrollTo(0, Math.max(0, scrollY + r0.top - (r0.height < room ? (room - r0.height) / 2 : 84))); }
      requestAnimationFrame(() => {
        const r = target.getBoundingClientRect(), b = bar.getBoundingClientRect();
        if (r.bottom > b.top + 2 && r.top < b.bottom) { bar.classList.add('is-top'); if (!fixed) { const r2 = target.getBoundingClientRect(), h = bar.offsetHeight; if (r2.top < h + 12) scrollTo(0, scrollY + r2.top - h - 16); } }
        setTimeout(() => { doc.body.dataset.ax = 'done'; }, 60);
      });
    };
    setTimeout(place, S.calm ? 60 : 1300);
  }
  if (doc.readyState === 'complete') start(); else addEventListener('load', start);
})();
