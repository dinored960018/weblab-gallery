(() => {
  const D = document, H = D.documentElement, W = window;
  const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const hdr = $('.hdr');

  /* 줄 나눔: 낱말을 재서 줄마다 감싼다 */
  function split(el) {
    const text = el.dataset.t || (el.dataset.t = el.textContent.trim().replace(/\s+/g, ' '));
    el.textContent = '';
    const words = text.split(' ').map((w) => { const s = D.createElement('span'); s.textContent = w + ' '; s.style.display = 'inline-block'; s.style.whiteSpace = 'pre'; el.append(s); return s; });
    const lines = []; let top = null;
    words.forEach((s) => { const t = s.offsetTop; if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; } lines[lines.length - 1].push(s.textContent); });
    el.textContent = '';
    lines.forEach((l, i) => { const ln = D.createElement('span'); ln.className = 'ln'; ln.style.setProperty('--i', i); const inner = D.createElement('span'); inner.textContent = l.join('').trimEnd(); ln.append(inner); el.append(ln); if (i < lines.length - 1) el.append(' '); });
  }
  const sls = $$('.sl');
  const doSplit = () => sls.forEach(split);
  if (!RM) {
    doSplit();
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(doSplit);
    let rt, lw = W.innerWidth; W.addEventListener('resize', () => { if (W.innerWidth === lw) return; lw = W.innerWidth; clearTimeout(rt); rt = setTimeout(doSplit, 150); });
  }

  /* 보이면 켠다 */
  const rv = $$('.sl,hr.rv,.fade,.rise');
  if ('IntersectionObserver' in W && !RM) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add('is-in'));

  /* 머리: 내리면 숨고 올리면 나온다 */
  let ly = W.scrollY, open = null;
  function onHdr() {
    const y = W.scrollY;
    if (!open) {
      if (y > ly + 4 && y > 200) hdr.classList.add('is-hidden');
      else if (y < ly - 4 || y < 200) hdr.classList.remove('is-hidden');
    }
    hdr.classList.toggle('is-solid', y > 80 && !hdr.classList.contains('is-hidden') || (y > 80 && !!open));
    if (y <= 80) hdr.classList.remove('is-solid');
    ly = y;
  }

  /* 큰 메뉴 */
  const megas = $$('.nav1__b[aria-controls]');
  function closeMega(focus) {
    if (!open) return;
    const b = open; open = null;
    b.setAttribute('aria-expanded', 'false'); $('#' + b.getAttribute('aria-controls')).classList.remove('is-on');
    hdr.classList.remove('is-open'); hdr.style.removeProperty('--mega-h');
    if (focus) b.focus(); onHdr();
  }
  function sizeMega() { if (open) { const p = $('#' + open.getAttribute('aria-controls')); hdr.style.setProperty('--mega-h', (71 + p.offsetHeight) + 'px'); } }
  megas.forEach((b) => b.addEventListener('click', () => {
    if (open === b) return closeMega();
    if (open) { open.setAttribute('aria-expanded', 'false'); $('#' + open.getAttribute('aria-controls')).classList.remove('is-on'); }
    open = b; b.setAttribute('aria-expanded', 'true'); $('#' + b.getAttribute('aria-controls')).classList.add('is-on');
    hdr.classList.add('is-open'); hdr.classList.remove('is-hidden'); sizeMega();
  }));
  $$('.mega__l2 button').forEach((b) => b.addEventListener('click', () => {
    const l2 = b.closest('.mega__l2'), mega = b.closest('.mega'), on = b.getAttribute('aria-expanded') === 'true';
    $$('button', l2).forEach((x) => x.setAttribute('aria-expanded', 'false')); $$('.mega__l3 ul', mega).forEach((u) => u.classList.remove('is-on'));
    l2.classList.toggle('has-on', !on);
    if (!on) { b.setAttribute('aria-expanded', 'true'); $('#' + b.getAttribute('aria-controls')).classList.add('is-on'); }
    sizeMega();
  }));
  D.addEventListener('click', (e) => { if (open && !e.target.closest('.hdr__bar')) closeMega(); });

  /* 작은 화면 메뉴 */
  const mt = $('.mbar__t'), mnav = $('.mnav');
  function setM(on) {
    hdr.classList.toggle('is-open', on); mt.setAttribute('aria-expanded', on); mt.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    mt.classList.toggle('is-x', on); D.body.style.overflow = on ? 'hidden' : '';
    $$('.mnav__p', mnav).forEach((p, i) => p.classList.toggle('is-on', i === 0));
    if (on) hdr.classList.remove('is-hidden'); mt.innerHTML = on ? mt.dataset.x : mt.dataset.m;
  }
  if (mt) {
    mt.dataset.m = mt.innerHTML; mt.dataset.x = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    mt.addEventListener('click', () => setM(mt.getAttribute('aria-expanded') !== 'true'));
    $$('[data-sub]', mnav).forEach((b) => b.addEventListener('click', () => { $$('.mnav__p', mnav).forEach((p) => p.classList.toggle('is-on', p.id === b.dataset.sub)); const f = $('#' + b.dataset.sub + ' a,#' + b.dataset.sub + ' button'); if (f) f.focus(); }));
    matchMedia('(min-width:1024px)').addEventListener('change', (e) => { if (e.matches && mt.getAttribute('aria-expanded') === 'true') setM(false); });
  }

  /* 찾기 */
  const srch = $('.srch');
  if (srch) {
    const inp = $('input', srch), res = $('.srch__res', srch), idx = JSON.parse($('#idx').textContent), pre = srch.dataset.pre || '';
    let last = null;
    const render = () => {
      const q = inp.value.trim().toLowerCase(); res.textContent = '';
      if (q.length < 2) return;
      const hits = idx.filter((p) => (p.t + ' ' + p.d + ' ' + p.k).toLowerCase().includes(q)).slice(0, 6);
      if (!hits.length) { const p = D.createElement('p'); p.className = 'srch__none'; p.textContent = 'Nothing matches “' + inp.value.trim() + '” yet. Try a shorter word.'; res.append(p); return; }
      hits.forEach((h) => { const a = D.createElement('a'); a.href = pre + h.u; const b = D.createElement('b'); b.textContent = h.t; const s = D.createElement('span'); s.textContent = h.d; a.append(b, s); res.append(a); });
    };
    const setS = (on) => { srch.classList.toggle('is-on', on); srch.setAttribute('aria-hidden', !on); if (on) { last = D.activeElement; if (mt && mt.getAttribute('aria-expanded') === 'true') setM(false); closeMega(); setTimeout(() => inp.focus(), 60); } else if (last) last.focus(); };
    $$('[data-search]').forEach((b) => b.addEventListener('click', () => setS(true)));
    $$('[data-search-close]', srch).forEach((b) => b.addEventListener('click', () => setS(false)));
    inp.addEventListener('input', render);
    $$('.srch__sug .chip', srch).forEach((c) => c.addEventListener('click', () => { inp.value = c.textContent; render(); inp.focus(); }));
    $('form', srch).addEventListener('submit', (e) => { e.preventDefault(); const a = $('a', res); if (a) location.href = a.href; });
    srch.addEventListener('keydown', (e) => { if (e.key === 'Tab') { const f = $$('button,input,a[href]', srch).filter((x) => x.offsetParent !== null); const a = f[0], z = f[f.length - 1]; if (e.shiftKey && D.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && D.activeElement === z) { e.preventDefault(); a.focus(); } } });
    D.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (srch.classList.contains('is-on')) setS(false); else if (open) closeMega(true); else if (mt && mt.getAttribute('aria-expanded') === 'true') { setM(false); mt.focus(); } });
  }

  /* 스크롤에 묶인 것 */
  const hero = $('.hero'), card = $('.hero__card'), tiles = $$('.hero__tile'), watch = $('.hero__watch');
  const pars = $$('.ph--par'), word = $('.path__w'), ft = $('.ft'), ftin = $('.ft__in');
  function onScroll() {
    const y = W.scrollY, vh = W.innerHeight, vw = H.clientWidth;
    onHdr();
    if (hero && !RM) {
      const p1 = clamp(y / vh), away = Math.max(0, y - vh * 1.484);
      const e1 = Math.pow(p1, 1.5), tw = vw * (0.646 - clamp((vw - 390) / 1050) * 0.26), th = tw / 1.74;
      card.style.setProperty('--cw', (vw + (tw - vw) * e1).toFixed(1) + 'px'); card.style.setProperty('--ch', (vh + (th - vh) * e1).toFixed(1) + 'px');
      card.style.setProperty('--cy', (-away).toFixed(1) + 'px');
      hero.style.setProperty('--to', clamp(1 - p1 * 1.5).toFixed(3));
      tiles.forEach((t, i) => t.style.setProperty('--ty', ((1 - p1) * vh * 0.5 - away * (1.1 + i * 0.08)).toFixed(1) + 'px'));
      watch.classList.toggle('is-on', p1 > 0.96 && away < vh * 0.45);
      if (!open && !(mt && mt.getAttribute('aria-expanded') === 'true')) hdr.classList.toggle('hdr--light', y < vh * 0.5);
    }
    if (!RM) {
      pars.forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return; const p = clamp((vh - r.top) / (vh + r.height)); el.style.setProperty('--py', ((0.5 - p) * 16).toFixed(2) + '%'); });
      if (word) { const r = word.getBoundingClientRect(); word.style.setProperty('--wy', (-50 * clamp((vh - r.top) / vh)).toFixed(1) + 'px'); }
      if (ft) { const r = ft.getBoundingClientRect(); if (r.top < vh) { const p = clamp((vh - r.top) / (vh * 0.6)); ftin.style.setProperty('--fy', (-(1 - p) * 110).toFixed(1) + 'px'); ft.style.setProperty('--fo', ((1 - p) * 0.4).toFixed(3)); } }
    }
  }
  let tick = false;
  W.addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; onScroll(); }); } }, { passive: true });
  W.addEventListener('resize', onScroll); onScroll();

  /* 옆으로 넘기는 카드 줄: 아래 막대가 얼마나 넘겼는지 따라간다 */
  $$('.news--row').forEach((row) => { const bar = row.parentNode.querySelector('.rowbar i'); if (!bar) return; row.addEventListener('scroll', () => { const m = row.scrollWidth - row.clientWidth; bar.style.setProperty('--rp', m > 0 ? (row.scrollLeft / m).toFixed(3) : 0); }, { passive: true }); });

  /* 여는 막 (첫 화면, 한 번만) */
  const pre = $('.pre');
  const hs = $$('.hero__card>.ph img');
  const fade = () => { if (hs.length > 1 && !RM) { let i = 0; setInterval(() => { hs.forEach((m) => m.classList.remove('was-on')); hs[i].classList.remove('is-on', 'xf'); hs[i].classList.add('was-on'); i = (i + 1) % hs.length; hs[i].classList.add('is-on', 'xf'); }, 5200); } };
  if (pre) {
    const done = () => { H.classList.remove('intro'); H.classList.add('intro-out'); pre.classList.add('is-done'); try { sessionStorage.setItem('intro', '1'); } catch (e) {} fade(); setTimeout(() => { H.classList.remove('intro-out'); pre.remove(); }, 1600); };
    if (!H.classList.contains('intro')) { pre.remove(); fade(); }
    else {
      const imgs = $$('img', pre), cols = ['--yellow', '--sage', '--coral', '--lilac', '--sky'];
      const at = (ms, fn) => setTimeout(fn, ms);
      imgs[0].classList.add('is-on'); at(60, () => pre.classList.add('is-open'));
      [1400, 2400, 3400, 4400].forEach((t, i) => at(t, () => { pre.style.backgroundColor = 'var(' + cols[i + 1] + ')'; if (imgs[i + 1]) { imgs.forEach((m) => m.classList.remove('is-on')); imgs[i + 1].classList.add('is-on'); } }));
      at(5400, () => { imgs.forEach((m) => m.classList.remove('is-on')); imgs[imgs.length - 1].classList.add('is-on'); });
      at(5800, () => pre.classList.add('is-grow'));
      at(6100, () => H.classList.remove('intro') || H.classList.add('intro-nav'));
      at(7200, () => { H.classList.remove('intro-nav'); done(); });
      pre.addEventListener('click', done, { once: true });
    }
  }
  /* 첫 화면 사진이 천천히 바뀐다 (원본의 영상 자리) */

  /* 접이식 */
  $$('.acc__b').forEach((b) => b.addEventListener('click', () => { const r = b.closest('.acc__r'), on = !r.classList.contains('is-open'); r.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on); }));
  $$('.exp__b').forEach((b) => b.addEventListener('click', () => { const c = b.closest('.exp__c'), on = !c.classList.contains('is-open'); c.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', (on ? 'Hide' : 'Show') + ' details: ' + b.dataset.n); $('.exp__o', c).setAttribute('aria-hidden', !on); }));
  $$('.filt__t').forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); $('#' + b.getAttribute('aria-controls')).hidden = !on; }));

  /* 인용 넘기기 */
  $$('.quote').forEach((q) => {
    const s = $$('.quote__s', q), prev = $('[data-prev]', q), next = $('[data-next]', q); if (s.length < 2) return; let i = 0;
    const go = (n) => { i = n; s.forEach((x, k) => x.classList.toggle('is-on', k === i)); prev.disabled = i === 0; next.disabled = i === s.length - 1; };
    prev.addEventListener('click', () => go(Math.max(0, i - 1))); next.addEventListener('click', () => go(Math.min(s.length - 1, i + 1))); go(0);
  });

  /* 거르기 + 쪽 나눔 */
  $$('[data-list]').forEach((box) => {
    const items = $$('[data-item]', box), per = +box.dataset.per, pager = $('.pager', box), chips = $$('.chip[data-f]', box), count = $('[data-count]', box), status = $('[data-status]', box);
    let f = 'all', page = 0;
    function draw() {
      const vis = items.filter((it) => f === 'all' || it.dataset.item.split('|').includes(f)), pages = Math.max(1, Math.ceil(vis.length / per)); page = Math.min(page, pages - 1);
      items.forEach((it) => { it.hidden = true; }); vis.slice(page * per, page * per + per).forEach((it) => { it.hidden = false; });
      if (count) count.textContent = f === 'all' ? '' : ' (01)';
      if (status) status.textContent = vis.length + (vis.length === 1 ? ' result' : ' results') + ', page ' + (page + 1) + ' of ' + pages;
      if (!pager) return; pager.textContent = '';
      const mk = (label, n, dis, cur, html) => { const b = D.createElement('button'); b.type = 'button'; if (html) b.innerHTML = html; else b.textContent = label; b.setAttribute('aria-label', label.length < 3 ? 'Page ' + label : label); if (cur) b.setAttribute('aria-current', 'page'); b.disabled = dis; b.addEventListener('click', () => { page = n; draw(); box.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }); pager.append(b); };
      const ar = (d) => '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="' + (d < 0 ? 'M10 3L5 8l5 5' : 'M6 3l5 5-5 5') + '"/></svg>';
      mk('Previous page', page - 1, page === 0, false, ar(-1));
      for (let i = 0; i < pages; i++) mk(String(i + 1), i, false, i === page);
      mk('Next page', page + 1, page === pages - 1, false, ar(1));
    }
    chips.forEach((c) => c.addEventListener('click', () => { f = c.dataset.f; page = 0; chips.forEach((x) => x.setAttribute('aria-pressed', x === c)); draw(); }));
    draw();
  });

  /* 폼: 보내지 않고 확인만 한다 */
  $$('form[data-form]').forEach((fm) => {
    fm.noValidate = true;
    const ok = $('.form__ok', fm.parentNode);
    const check = (el) => {
      const err = $('#' + el.getAttribute('aria-describedby')); let msg = '';
      const v = el.value.trim();
      if (el.required && !v) msg = el.dataset.req || 'Please fill in this field.';
      else if (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Please use an address like name@example.com.';
      else if (el.type === 'tel' && v && !/^[0-9 ()+.-]{7,}$/.test(v)) msg = 'Please use digits, for example 555 0142.';
      el.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (err) err.textContent = msg; return !msg;
    };
    const fields = $$('input,select,textarea', fm);
    fields.forEach((el) => { el.addEventListener('blur', () => { if (el.value || el.getAttribute('aria-invalid') === 'true') check(el); }); el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }); });
    fm.addEventListener('submit', (e) => {
      e.preventDefault(); const bad = fields.filter((el) => !check(el));
      if (bad.length) { bad[0].focus(); if (ok) ok.hidden = true; return; }
      if (ok) { ok.hidden = false; ok.focus(); } fm.reset();
    });
  });

  /* 그 밖 */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => { const t = $('span', b), o = t.textContent; try { await navigator.clipboard.writeText(location.href); t.textContent = 'Link copied'; } catch (e) { t.textContent = 'Copy from the address bar'; } setTimeout(() => { t.textContent = o; }, 2400); }));
  $$('[data-dlg]').forEach((b) => b.addEventListener('click', () => { const d = $('#' + b.dataset.dlg); if (d && d.showModal) d.showModal(); }));
  $$('dialog').forEach((d) => { $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close())); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); });
  const gal = $('#gallery');
  if (gal) { const im = $$('.dlg__st img', gal), cap = $('.dlg__cap', gal); let i = 0, t; const show = (n) => { i = n; im.forEach((m, k) => m.classList.toggle('is-on', k === i)); cap.textContent = (i + 1) + ' / ' + im.length + ' · ' + im[i].alt; };
    new MutationObserver(() => { clearInterval(t); if (gal.open) { show(0); if (!RM) t = setInterval(() => show((i + 1) % im.length), 3200); } }).observe(gal, { attributes: true, attributeFilter: ['open'] });
    $('.dlg__st', gal).addEventListener('click', () => show((i + 1) % im.length)); }
  $$('[data-top]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); W.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); const s = $('.skip'); if (s) s.focus({ preventScroll: true }); }));
})();
