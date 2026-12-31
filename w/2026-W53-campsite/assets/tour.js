// Pitch Black — ten things this site does for you, one at a time: add ?ax=1 to ?ax=10 to any page.
// Each stop uses the page's own controls. Your booking is put back when you end it.
(function () {
  'use strict';
  var m = /[?&]ax=(\d+)/.exec(location.search); if (!m) return;
  var n = Math.max(1, Math.min(10, +m[1])), UI = window.PBUI, PB = window.PB, $ = UI.$, $$ = UI.$$, here = document.body.dataset.page, KEYS = ['state', 'log', 'status', 'kit', 'info'], sat = PB.idx('2026-08-29');
  var STOPS = [
    ['pitches/', 'One sentence in', 'read a sentence and filled in the date, the nights, the people, the dog and the tent.'],
    ['pitches/', 'Shows its working', 'opened the five steps from your dates to the total.'],
    ['pitches/', 'Every line has a rule', 'priced a third adult, then jumped to the rule that line comes from.'],
    ['pitches/', 'Provisional, then confirmed', 'confirmed pitch 14, then changed the nights. It went back to provisional by itself.'],
    ['pitches/', 'Warnings with a way out', 'put a van on grass, under a bright moon, after the gate shuts. Each warning has a button that fixes it.'],
    ['pitches/', 'Three to choose from', 'picked the darkest, the nearest to the loos and the most sheltered pitch still free, and said why.'],
    ['bring/', 'Paste your packing list', 'read a messy list and sorted it into missing, leave it, nearly and got.'],
    ['pitches/', 'Remembers what you changed', 'made three changes and put the middle one back.'],
    ['slip/', 'A slip for the warden', 'filled in the slate from your booking. What you didn’t say, it says you didn’t.'],
    ['sky/', 'Ask it anything', 'answered two questions from the tables, with links, and said so when it didn’t know.'],
  ];
  var S = STOPS[n - 1];
  if (sessionStorage.getItem('pb.tour') === null) { var keep = {}; KEYS.forEach(function (k) { keep[k] = sessionStorage.getItem('pb.' + k); }); sessionStorage.setItem('pb.tour', JSON.stringify(keep)); }
  if (here !== S[0]) { location.replace(UI.link(S[0] + '?ax=' + n)); return; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, UI.still ? 0 : ms); }); }
  function to(el, off) { if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - (off || 90), behavior: UI.still ? 'auto' : 'smooth' }); return wait(650); }
  function type(el, t) { el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); }
  function press(s, k) { for (var i = 0; i < (k || 1); i++) { var b = typeof s === 'string' ? $(s) : s; if (!b) throw new Error('missing ' + s); b.click(); } }
  var RUN = {
    1: function () { type($('#say-book'), 'Two of us and a dog, small tent, second weekend of June, somewhere quiet'); return to($('#book')).then(function () { press('#book .say button'); }); },
    2: function () { UI.set({ dogs: 1 }); return to($('.sheet')).then(function () { $$('.why')[0].open = true; }); },
    3: function () { press('[data-step=adults][data-by="1"]'); press('[data-step=dogs][data-by="1"]'); return to($('.sheet')).then(function () { return wait(900); }).then(function () { press('[data-line=price-adult] a'); }); },
    4: function () { UI.set({ pitch: 14 }); return to($('.sheet')).then(function () { press('[data-confirm]'); if ($('[data-status]').textContent !== 'Confirmed') throw new Error('did not confirm'); return wait(1500); }).then(function () { press('[data-step=nights][data-by="1"]'); }); },
    5: function () { UI.set({ i: sat, nights: 2, sleep: 'van', pitch: 30, stars: true, eta: '22:30' }); return to($('.sheet')); },
    6: function () { UI.set({ adults: 2, dogs: 1 }); return to($('#three')); },
    7: function () { type($('#kit-in'), 'tent, sleeping bags, white head torch\nfairy lights, 2 mugs, bluetooth speaker\nwalking boots, big jumper\nukulele'); press('[data-kitform] button'); return to($('#paste')); },
    8: function () { press('[data-step=adults][data-by="1"]'); press('[data-step=wood][data-by="1"]'); press('[data-step=nights][data-by="1"]'); return to($('.sheet')).then(function () { $$('.why')[1].open = true; return wait(900); }).then(function () { press($$('[data-undo]')[1]); }); },
    9: function () { UI.set({ pitch: 14, dogs: 1, eta: '19:30' }); type($('#sl-name'), 'Ola Finch'); return to($('.slipsec')); },
    10: function () { UI.ask('How dark is 12 August?'); return wait(700).then(function () { UI.ask('Can I bring fairy lights?'); return wait(700); }).then(function () { UI.ask('Is there a swimming pool?'); }); },
  };
  UI.reset(); UI.save('info', { name: '', reg: '' }); UI.save('kit', []);
  var bar = document.createElement('section'); bar.id = 'ax-bar'; bar.setAttribute('aria-label', 'Ten things this site does');
  bar.innerHTML = '<p class="ax-n">' + n + '<span> of 10</span></p><div><b>' + S[1] + '</b><p data-ax-say>Running…</p></div><nav aria-label="The ten">' + (n > 1 ? '<a href="' + UI.link(STOPS[n - 2][0] + '?ax=' + (n - 1)) + '">Back</a>' : '') + (n < 10 ? '<a class="on" href="' + UI.link(STOPS[n][0] + '?ax=' + (n + 1)) + '">Next</a>' : '') + '<button type="button">End</button></nav>';
  document.body.appendChild(bar); document.body.classList.add('has-ax');
  $('button', bar).addEventListener('click', function () { var k = JSON.parse(sessionStorage.getItem('pb.tour') || '{}'); KEYS.forEach(function (x) { if (k[x] === null || k[x] === undefined) sessionStorage.removeItem('pb.' + x); else sessionStorage.setItem('pb.' + x, k[x]); }); sessionStorage.removeItem('pb.tour'); location.href = UI.link(S[0]); });
  function done(err) { document.body.dataset.ax = err ? 'error' : 'done'; if (err) document.body.dataset.axError = err.message; $('[data-ax-say]', bar).textContent = err ? 'That one didn’t run: ' + err.message : 'What just ran: ' + S[2] + ' Rules, not AI. Example values.'; }
  try { wait(350).then(RUN[n]).then(function () { return wait(400); }).then(function () { done(); }, done); } catch (e) { done(e); }
})();
