(() => {
  const d = document, h = d.documentElement, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const verticale = matchMedia('(orientation: portrait)');
  const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
  const deposito = { leggi: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, scrivi: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* senza memoria di sessione si va avanti */ } } };

  /* le foto nascoste si caricano quando servono */
  const stampa = (i) => { const m = new Image(); m.src = `assets/img/${i.dataset.foto}.webp`; m.alt = ''; m.className = i.className; m.draggable = false; i.replaceWith(m); return m; };

  /* parole separate, una alla volta */
  const spezza = (el, passo) => {
    if (el.dataset.fatto) return; el.dataset.fatto = 1;
    const testi = []; const w = d.createTreeWalker(el, 4); while (w.nextNode()) testi.push(w.currentNode);
    let n = 0; const tot = el.textContent.trim().split(/\s+/).length; const p = passo ?? (tot > 15 ? .015 : .05);
    testi.forEach((t) => {
      const f = d.createDocumentFragment();
      t.data.split(/(\s+)/).forEach((x) => { if (!x) return; if (/^\s+$/.test(x)) { f.append(' '); return; } const s = d.createElement('span'); s.className = 'w'; s.textContent = x; s.style.setProperty('--d', (n++ * p).toFixed(3) + 's'); f.append(s); });
      t.replaceWith(f);
    });
    el.classList.add('pronte');
  };
  $$('.parole').forEach((e) => spezza(e));

  /* comparsa guidata dalla posizione di scorrimento */
  let inAttesa = $$('.parole,.appare,.cresce,.tira,.apre').filter((e) => !e.closest('.pannello,.cassetto,[data-intro]'));
  let pronto = false;
  const guarda = () => {
    if (!pronto) return; const y = innerHeight * .85, fine = scrollY + innerHeight >= h.scrollHeight - 4;
    inAttesa = inAttesa.filter((e) => { const r = e.getBoundingClientRect(); if (!r.width && !r.height) return true; if (r.top < y || fine) { e.classList.add('via'); return false; } return true; });
  };

  /* scorrimento morbido con la rotella */
  let anima = 0; const curva = (t) => Math.min(1, 1.001 - 2 ** (-10 * t));
  const vai = (y, durata = 1200, exp = 10) => {
    cancelAnimationFrame(anima); y = Math.max(0, Math.min(y, h.scrollHeight - innerHeight));
    if (calmo) { scrollTo(0, y); return; }
    const da = scrollY, t0 = performance.now(); let ultimo = da;
    const giro = (t) => { if (Math.abs(scrollY - ultimo) > 3) return; const k = Math.min(1, (t - t0) / durata); const v = k === 1 ? y : da + (y - da) * (exp === 10 ? curva(k) : Math.min(1, 1.001 - 2 ** (-exp * k))); scrollTo(0, v); ultimo = scrollY; if (k < 1) anima = requestAnimationFrame(giro); else anima = 0; };
    anima = requestAnimationFrame(giro);
  };
  let meta = 0;
  if (!calmo && matchMedia('(pointer: fine)').matches) addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest('.pannello,.cassetto,select')) return;
    e.preventDefault(); const passo = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaY; meta = (anima ? meta : scrollY) + passo; meta = Math.max(0, Math.min(meta, h.scrollHeight - innerHeight)); vai(meta);
  }, { passive: false });

  /* testata: sale scendendo, torna risalendo */
  const testa = $('.testa'); let prima = scrollY;
  const scorri = () => { const y = scrollY; if (Math.abs(y - prima) > 2) { testa.classList.toggle('su', y > prima && y > innerHeight / 2); prima = y; } guarda(); };
  addEventListener('scroll', scorri, { passive: true }); addEventListener('resize', guarda);

  /* pannelli: menu, ricerca */
  const menu = $('#menu'), cerca = $('#cerca'), bM = $('.b-menu'), bC = $('.b-cerca'); let aperto = null, ritorno = null;
  const intrappola = (box, extra = []) => (e) => {
    if (e.key !== 'Tab') return; const f = [...extra, ...$$('a[href],button,input,select', box)].filter((x) => x.offsetParent !== null && !x.closest('[hidden],[inert]')); if (!f.length) return;
    const i = f.indexOf(d.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  };
  const chiudi = () => { if (!aperto) return; aperto.classList.remove('on'); aperto.inert = true; testa.classList.remove('aperta'); [bM, bC].forEach((b) => { b.classList.remove('attivo'); b.setAttribute('aria-expanded', 'false'); }); aperto = null; $('main').inert = false; $('.piede').inert = false; h.style.overflow = ''; ritorno?.focus({ preventScroll: true }); };
  const apri = (p, b) => {
    if (aperto === p) return chiudi(); if (aperto) chiudi(); aperto = p; ritorno = b;
    $$('.minia i[data-foto]', p).forEach(stampa);
    p.inert = false; p.classList.add('on'); testa.classList.add('aperta'); testa.classList.remove('su'); b.classList.add('attivo'); b.setAttribute('aria-expanded', 'true');
    $('main').inert = true; $('.piede').inert = true; h.style.overflow = 'hidden';
  };
  $$('[data-w]', menu).forEach((e, i) => { spezza(e, .02); $$('.w', e).forEach((w) => w.style.setProperty('--d', `calc(${(.3 + Math.min(i, 26) * .025).toFixed(3)}s + ${w.style.getPropertyValue('--d')})`)); });
  bM.onclick = () => apri(menu, bM);
  bC.onclick = () => { apri(cerca, bC); if (aperto) setTimeout(() => $('input', cerca).focus(), 60); };
  $('.chiudi').onclick = chiudi;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (cassetto?.classList.contains('on')) chiudiC(); else chiudi(); } if (aperto) intrappola(aperto, [bM, $('.barra .marca'), bC, $('.chiudi')])(e); else if (cassetto?.classList.contains('on')) intrappola(cassetto)(e); });

  /* immagine che segue il puntatore */
  d.addEventListener('mousemove', (e) => { const a = e.target.closest?.('a'); const s = a && $('.segue', a); if (!s) return; const r = a.getBoundingClientRect(); s.style.setProperty('--sx', ((e.clientX - r.left - r.width / 2) / 3.5).toFixed(1) + 'px'); s.style.setProperty('--sy', ((e.clientY - r.top - r.height / 2) / 3.5).toFixed(1) + 'px'); });
  d.addEventListener('mouseover', (e) => { const i = e.target.closest?.('a')?.querySelector('i.segue[data-foto]'); if (i) stampa(i); });

  /* ricerca */
  const V = JSON.parse($('#voci').textContent), campo = $('input', cerca), esiti = $('.esiti', cerca), proposte = $('.proposte', cerca), corpo = $('.corpo', cerca); let t = 0;
  const piano = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'");
  const el = (n, c, x) => { const e = d.createElement(n); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const cercaOra = async () => {
    const q = piano(campo.value.trim()); corpo.classList.add('muta'); await attesa(calmo ? 0 : 300);
    const vuoto = q.length < 2; proposte.hidden = !vuoto; esiti.hidden = vuoto; esiti.textContent = '';
    $('.x-campo', cerca).hidden = !campo.value; $('.lente-campo', cerca).hidden = !!campo.value;
    if (!vuoto) {
      const g = {}; V.forEach(([tipo, nome, url, extra]) => { if (piano(nome + ' ' + extra).includes(q)) (g[tipo] ||= []).push([nome, url]); });
      const k = Object.keys(g); const box = el('div', 'gruppi');
      k.forEach((x) => { const s = el('div', 'gruppo'); s.append(el('h2', 't34', x)); const u = el('ul'); g[x].slice(0, 9).forEach(([n, l]) => { const li = el('li'); const a = el('a', '', n); a.href = l; li.append(a); u.append(li); }); s.append(u); box.append(s); });
      if (k.length) esiti.append(box); else esiti.append(el('p', 'niente t34', `Nessun risultato per «${campo.value.trim()}».`));
      const tg = $$('.tag button', proposte).map((b) => b.textContent).filter((x) => piano(x).includes(q) || k.length === 0).slice(0, 12);
      if (tg.length) { const s = el('div', 'tag'); s.append(el('h2', 't34', k.length ? 'Parole vicine' : 'Provate con')); const f = el('div'); tg.forEach((x) => { const b = el('button', '', x); b.type = 'button'; f.append(b); }); s.append(f); esiti.append(s); }
      $('.stato', cerca).textContent = k.length ? `${k.reduce((a, x) => a + g[x].length, 0)} risultati` : 'Nessun risultato';
    }
    corpo.classList.remove('muta');
  };
  campo.addEventListener('input', () => { clearTimeout(t); t = setTimeout(cercaOra, 300); });
  $('form', cerca).addEventListener('submit', (e) => { e.preventDefault(); if (!$('.x-campo', cerca).hidden) { campo.value = ''; campo.focus(); } clearTimeout(t); cercaOra(); });
  cerca.addEventListener('click', (e) => { const b = e.target.closest('.tag button'); if (b) { campo.value = b.textContent.split(' ').sort((a, z) => z.length - a.length).map((x) => [x, V.filter((v) => piano(v[1] + ' ' + v[3]).includes(piano(x))).length]).find(([x, n]) => n && x.length > 3)?.[0] ?? b.textContent; cercaOra(); cerca.scrollTo({ top: 0 }); } });

  /* cursori */
  $$('.scor').forEach((s) => {
    const pieno = s.hasAttribute('data-pieno'), fila = $('.fila', s), fin = $('.finestra', s), veri = [...fila.children], n = veri.length, pezzo = $('.pezzo', s), rot = $('.rotaia', s), conta = $('.conta span', s);
    const copia = () => veri.map((v) => { const c = v.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = true; $$('.w', c).forEach((w) => { w.style.opacity = 1; w.style.transform = 'none'; }); $$('.appare,.parole', c).forEach((x) => x.classList.add('via')); return c; });
    copia().forEach((c) => fila.append(c)); copia().reverse().forEach((c) => fila.prepend(c));
    let i = 0, larg = 0, gap = pieno ? 0 : 10, dur = pieno ? 1500 : 1000, giro = 0, timer = 0, fermo = false, occupato = 0;
    const base = () => (i + n) * (larg + gap) - (fin.clientWidth - larg - gap) / 2;
    const metti = (x, ms) => { fila.style.transition = ms && !calmo ? `transform ${ms}ms cubic-bezier(.165,.84,.44,1)` : 'none'; fila.style.transform = `translate3d(${-x}px,0,0)`; };
    const due = (x) => String(x).padStart(2, '0');
    const segna = () => { const k = ((i % n) + n) % n; if (conta) conta.textContent = `${due(k + 1)} - ${due(n)}`; pezzo.style.transform = `translateX(${n > 1 ? k / (n - 1) * (rot.clientWidth - pezzo.offsetWidth) : 0}px)`; pezzo.setAttribute('aria-valuenow', k + 1); veri.forEach((v, j) => { v.inert = pieno && j !== k; }); };
    const misura = () => { const per = pieno ? 1 : verticale.matches ? 1.2 : Number(s.dataset.per || 3.5); larg = pieno ? fin.clientWidth : (fin.clientWidth - 10 * (per - 1)) / per - 0; s.style.setProperty('--w', larg + 'px'); metti(base(), 0); segna(); };
    const a = (k, ms = dur) => { clearTimeout(giro); if (occupato) { i = ((i % n) + n) % n; metti(base(), 0); fila.offsetWidth; } i += k; occupato = 1; metti(base(), ms); segna(); giro = setTimeout(() => { occupato = 0; if (i < 0 || i >= n) { i = ((i % n) + n) % n; metti(base(), 0); } }, calmo ? 0 : ms); };
    const riparti = () => { clearInterval(timer); if (!calmo) timer = setInterval(() => { if (!fermo && !d.hidden && !aperto) a(1); }, 5000); };
    $('.indietro', s)?.addEventListener('click', () => { a(-1); riparti(); }); $('.avanti', s)?.addEventListener('click', () => { a(1); riparti(); });
    s.addEventListener('mouseenter', () => { fermo = true; }); s.addEventListener('mouseleave', () => { fermo = false; });
    s.addEventListener('focusin', () => { fermo = true; }); s.addEventListener('focusout', () => { fermo = false; });
    let x0 = null, dx = 0, mosso = false;
    fin.addEventListener('pointerdown', (e) => { if (e.button) return; x0 = e.clientX; dx = 0; mosso = false; delete fin.dataset.mosso; });
    addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) { mosso = true; fin.dataset.mosso = 1; fin.classList.add('tira'); metti(base() - dx, 0); } });
    const lascia = () => { if (x0 === null) return; x0 = null; fin.classList.remove('tira'); if (!mosso) return; const k = Math.abs(dx) > 40 ? -Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / (larg + gap))) : 0; a(k, 500); riparti(); };
    addEventListener('pointerup', lascia); addEventListener('pointercancel', lascia);
    fin.addEventListener('click', (e) => { if (mosso) { e.preventDefault(); e.stopPropagation(); mosso = false; } }, true); fin.addEventListener('dragstart', (e) => e.preventDefault());
    const allaRotaia = (e) => { const r = rot.getBoundingClientRect(), w = pezzo.offsetWidth; return Math.round(Math.max(0, Math.min(1, (e.clientX - r.left - w / 2) / (r.width - w))) * (n - 1)); };
    let tr = false; const porta = (e) => { const k = allaRotaia(e), c = ((i % n) + n) % n; if (k !== c) a(k - c, 500); };
    rot.addEventListener('pointerdown', (e) => { tr = true; rot.setPointerCapture(e.pointerId); porta(e); riparti(); }); rot.addEventListener('pointermove', (e) => { if (tr) porta(e); }); rot.addEventListener('pointerup', () => { tr = false; }); rot.addEventListener('pointercancel', () => { tr = false; });
    pezzo.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); a(k); } });
    misura(); addEventListener('resize', misura); riparti();
  });

  /* nastri: cinquanta punti al secondo, venti in verticale */
  const nastri = () => $$('.nastro').forEach((x) => { const s = x.firstElementChild; x.style.setProperty('--dur', (s.offsetWidth / (verticale.matches ? 20 : 50)).toFixed(1) + 's'); });
  nastri(); addEventListener('resize', nastri); d.fonts?.ready.then(nastri);

  /* elenchi con filtro, vista, ordine, pagine */
  const E = $('.elenco');
  if (E) {
    const Q = new URLSearchParams(location.search), per = Number(E.dataset.pag), tit = $('h2.grande', E), corpoF = $('.f-corpo', E), viste = { griglia: $('.f-griglia', E), lista: $('.f-lista', E) };
    let f = Q.get('filtro') || '', vista = Q.get('vista') || E.dataset.vista, za = false, pag = 0; const scelte = $$('.scelte .btn', E), sel = $('.scegli', E); if (f && !scelte.some((b) => b.dataset.f === f)) f = '';
    const mostra = () => {
      Object.entries(viste).forEach(([k, v]) => { v.hidden = k !== vista; $(`[data-v=${k}]`, E).classList.toggle('on', k === vista); $(`[data-v=${k}]`, E).setAttribute('aria-pressed', k === vista); });
      Object.values(viste).forEach((v) => { const voci = [...v.children].sort((a, b) => a.dataset.o - b.dataset.o); if (za) voci.reverse(); const ok = voci.filter((x) => !f || x.dataset.f.split(' ').includes(f)); voci.forEach((x) => { x.hidden = true; v.append(x); }); ok.slice(pag * per, pag * per + per).forEach((x, i) => { x.hidden = false; const num = $('.i', x); if (num) num.textContent = String(pag * per + i + 1).padStart(2, '0'); if (!calmo && pronto) { x.classList.add('nuovo'); setTimeout(() => x.classList.remove('nuovo'), 60 + i * (v === viste.lista ? 40 : 90)); } });
        const tot = Math.ceil(ok.length / per); $('.pagine', E).hidden = tot < 2; $('.succ', E).hidden = pag >= tot - 1; $('.prec', E).hidden = pag === 0; $('.stato-e', E).textContent = `${ok.length} voci`; });
      scelte.forEach((b) => { b.classList.toggle('on', b.dataset.f === f); b.setAttribute('aria-pressed', b.dataset.f === f); }); if (sel) sel.value = f;
      const nome = scelte.find((b) => b.dataset.f === f)?.textContent.trim(); tit.textContent = nome || tit.dataset.tutti; tit.className = 'grande ' + (nome ? 't140' : 't277 rosso');
    };
    const cambia = async (su) => { corpoF.classList.add('muta'); tit.classList.add('muta'); await attesa(calmo ? 0 : 350); mostra(); const u = new URL(location.href); f ? u.searchParams.set('filtro', f) : u.searchParams.delete('filtro'); vista !== E.dataset.vista ? u.searchParams.set('vista', vista) : u.searchParams.delete('vista'); try { history.replaceState(null, '', u); } catch { /* file locale */ } corpoF.classList.remove('muta'); if (su) vai(tit.getBoundingClientRect().top + scrollY - 120); guarda(); };
    scelte.forEach((b) => { b.onclick = () => { f = f === b.dataset.f ? '' : b.dataset.f; pag = 0; cambia(); }; });
    if (sel) sel.onchange = () => { f = sel.value; pag = 0; cambia(); };
    $('.tutti', E).onclick = () => { f = ''; pag = 0; cambia(); };
    $$('[data-v]', E).forEach((b) => { b.onclick = () => { vista = b.dataset.v; cambia(); }; });
    const ord = $('.ordine', E); if (ord) ord.onclick = () => { za = !za; pag = 0; ord.classList.toggle('za', za); $('span', ord).textContent = za ? 'Dalla Z alla A' : 'Dalla A alla Z'; cambia(); };
    $('.succ', E).onclick = () => { pag++; cambia(true); }; $('.prec', E).onclick = () => { pag--; cambia(true); };
    mostra();
  }

  /* cassetto laterale */
  const punto = $('.punto');
  const cassetto = $('.cassetto'), velo = $('.velo'); let cur = 0, tornaC = null; const modelli = $$('template[data-m]');
  const riempi = () => { const x = $('.dentro', cassetto); x.replaceChildren(modelli[cur].content.cloneNode(true)); x.scrollTop = 0; cassetto.setAttribute('aria-label', $('h2', x).textContent); };
  const apriC = (id, da) => { cur = Math.max(0, modelli.findIndex((m) => m.dataset.m === id)); tornaC = da; riempi(); cassetto.inert = false; cassetto.classList.add('on'); punto.classList.remove('apri-p'); velo.classList.add('on'); h.style.overflow = 'hidden'; $('.x', cassetto).focus({ preventScroll: true }); };
  const chiudiC = () => { cassetto.classList.remove('on'); cassetto.inert = true; velo.classList.remove('on'); h.style.overflow = ''; tornaC?.focus({ preventScroll: true }); };
  if (cassetto) {
    const giraC = async (k) => { const x = $('.dentro', cassetto); x.classList.add('muta'); await attesa(calmo ? 0 : 350); cur = (cur + k + modelli.length) % modelli.length; riempi(); x.classList.remove('muta'); };
    $('.x', cassetto).onclick = chiudiC; velo.onclick = chiudiC; $('.prec-m', cassetto)?.addEventListener('click', () => giraC(-1)); $('.succ-m', cassetto)?.addEventListener('click', () => giraC(1));
    d.addEventListener('click', (e) => { const a = e.target.closest('[data-apri]'); if (!a || a.closest('[data-mosso]')) return; e.preventDefault(); e.stopPropagation(); if (aperto) chiudi(); apriC(a.dataset.apri, a); if (a.dataset.verso) $('.' + a.dataset.verso, cassetto)?.scrollIntoView({ block: 'center' }); }, true);
    const q = new URLSearchParams(location.search).get('apri'); if (q && modelli.some((m) => m.dataset.m === q)) setTimeout(() => apriC(q, null), calmo ? 0 : 1200);
  }

  /* puntatore */
  if (!calmo && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let x = -40, y = -40, X = -40, Y = -40; addEventListener('mousemove', (e) => { X = e.clientX; Y = e.clientY; const c = e.target.closest?.('a,button,.rotaia'); punto.classList.toggle('apri-p', !!e.target.closest?.('a.scheda')); punto.classList.toggle('largo-p', !!c && !c.matches('a.scheda')); }, { passive: true });
    const passo = () => { x += (X - x) * .2; y += (Y - y) * .2; punto.style.transform = `translate3d(${x}px,${y}px,0)`; requestAnimationFrame(passo); }; passo();
  }

  /* passaggio fra le pagine */
  const sip = $('.sipario'), logo = $('svg', sip), P4 = 'cubic-bezier(.77,0,.175,1)', P2i = 'cubic-bezier(.55,.085,.68,.53)', P2o = 'cubic-bezier(.25,.46,.45,.94)';
  d.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target) return; const l = a.getAttribute('href');
    if (l === '#cima') { e.preventDefault(); vai(0, 2000, 7); return; } if (!/^[\w-]+\.html/.test(l) || calmo) return;
    e.preventDefault(); deposito.scrivi('corvalto-arrivo', '1'); h.classList.remove('arriva'); sip.style.visibility = 'visible';
    sip.animate([{ clipPath: 'inset(50%)' }, { clipPath: 'inset(0)' }], { duration: 1100, easing: P4, fill: 'forwards' });
    logo.animate([{ opacity: 0, transform: 'scale(.95)' }, { opacity: 1, transform: 'scale(1.1)' }], { duration: 700, delay: 400, easing: P2o, fill: 'forwards' });
    setTimeout(() => { location.href = a.href; }, 1130);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { sip.getAnimations({ subtree: true }).forEach((x) => x.cancel()); sip.style.visibility = 'hidden'; h.classList.remove('arriva'); } });

  /* avvio */
  const arrivo = h.classList.contains('arriva'), hero = $('.hero');
  const parti = async () => {
    if (arrivo) {
      deposito.scrivi('corvalto-arrivo', null);
      logo.animate([{ opacity: 1, transform: 'scale(1.1)' }, { opacity: 0, transform: 'scale(.95)' }], { duration: 600, easing: P2i, fill: 'forwards' });
      const x = sip.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(50%)' }], { duration: 1200, delay: 100, easing: P4, fill: 'forwards' }); x.onfinish = () => { h.classList.remove('arriva'); sip.style.visibility = 'hidden'; };
      await attesa(700);
    }
    if (hero) {
      const lungo = h.classList.contains('prima'), sf = $('.sfondo', hero), tre = $('.tre', hero), voci = (s) => $$(s, hero).forEach((e) => e.classList.add('via')); testa.style.opacity = 0;
      if (lungo) {
        deposito.scrivi('corvalto-visto', '1'); const m = verticale.matches ? 'inset(25% 13%)' : 'inset(25% 40%)'; const Q3 = 'cubic-bezier(.65,0,.35,1)'; await attesa(500);
        sf.animate([{ clipPath: 'inset(50% 50%)' }, { clipPath: m }], { duration: 2000, easing: Q3, fill: 'forwards' }); $('img', sf).animate([{ transform: 'scale(1.1)' }, { transform: 'scale(1.1)' }], { duration: 2400 });
        await attesa(1700); tre.style.opacity = 1; voci('.tre .parole'); await attesa(700); sf.animate([{ clipPath: m }, { clipPath: 'inset(0% 0%)' }], { duration: 2000, easing: Q3, fill: 'forwards' }); $('img', sf).animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 2000, easing: Q3 });
        await attesa(1100); tre.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }); await attesa(500);
      } else { sf.animate([{ opacity: 0, transform: 'scale(1.1)' }, { opacity: 1, transform: 'none' }], { duration: 2000, easing: 'cubic-bezier(.65,0,.35,1)' }); await attesa(700); }
      voci('h1.parole'); testa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 }); testa.style.opacity = ''; await attesa(200); voci('.parole,.appare'); h.classList.remove('prima'); sf.getAnimations().forEach((x) => { if (x.playState === 'finished') x.cancel(); });
    }
    else $$('[data-intro] .parole,[data-intro] .appare').forEach((e) => e.classList.add('via'));
    pronto = true; guarda();
  };
  if (calmo) { h.classList.remove('arriva', 'prima'); $$('[data-intro] .parole,[data-intro] .appare').forEach((e) => e.classList.add('via')); pronto = true; guarda(); } else parti();
  if (location.hash.length > 1) { const x = $(location.hash); if (x) setTimeout(() => x.scrollIntoView(), 50); }
})();
