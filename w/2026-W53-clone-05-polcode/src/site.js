(function () {
  'use strict';
  var d = document, h = d.documentElement, w = window;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var RM = w.matchMedia('(prefers-reduced-motion:reduce)');
  var rm = function () { return RM.matches; };
  var mq = function (n) { return w.matchMedia('(min-width:' + n + 'px)').matches; };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ── 여는 화면 ── */
  var pre = $('[data-pre]');
  function ready() { h.classList.remove('intro', 'intro-out'); h.classList.add('ready'); $$('.hero .rv, .phero .rv, .sec.first .rv').forEach(function (e) { e.classList.add('in'); }); }
  if (h.classList.contains('intro') && pre) {
    h.classList.add('lock');
    w.setTimeout(function () {
      try { w.sessionStorage.setItem('bc-intro', '1'); } catch (er) { /* 저장소 없이도 돈다 */ }
      h.classList.add('intro-out'); h.classList.remove('lock');
      w.setTimeout(function () { $$('.hero .rv').forEach(function (el) { el.classList.add('in'); }); }, 950);
      w.setTimeout(ready, 1650);
    }, 900);
  } else { ready(); }

  /* ── 보이면 올라오기 ── */
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
    $$('.rv, .fade').forEach(function (e) { if (!e.classList.contains('in')) io.observe(e); });
  } else { $$('.rv, .fade').forEach(function (e) { e.classList.add('in'); }); }
  /* 덩어리 올라오기: 서비스 줄 · 기술 줄 · 꼬리표. 사례 줄은 붙어서 겹쳐 쌓이므로 비치지 않게 그대로 둔다. 끝나면 rb 를 떼어 원래 전환으로 돌려놓는다 */
  if (!rm() && 'IntersectionObserver' in w) {
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; var el = e.target; bo.unobserve(el); el.classList.add('in');
        w.setTimeout(function () { el.classList.remove('rb', 'rbo', 'rbl', 'in'); el.style.removeProperty('--i'); }, 1300 + (parseFloat(el.style.getPropertyValue('--i')) || 0) * 100);
      });
    }, { rootMargin: '0px 0px -4% 0px' });
    var mark = function (sel, kind, step) {
      var seen = [];
      $$(sel).forEach(function (el) {
        if (el.closest('[hidden], .panel, .menu, dialog, form, .hero')) return;
        if (el.parentNode.scrollWidth > el.parentNode.clientWidth + 4) return; /* 옆으로 넘기는 줄은 가리지 않는다 */
        var rc = el.getBoundingClientRect(); if (rc.top < w.innerHeight && rc.bottom > 0) return; /* 이미 보이는 것은 깜빡이지 않게 그대로 둔다 */
        var par = el.parentNode, k = seen.indexOf(par); if (k < 0) { seen.push(par); par._n = 0; }
        el.classList.add('rb'); if (kind) el.classList.add(kind); el.style.setProperty('--i', String(Math.min(par._n++, 8) * (step || 1))); bo.observe(el);
      });
    };
    mark('main .svl .row', '', 1); mark('main .tech .acc .it', '', 0.5); mark('main .sec .lab.dot', 'rbl', 0);
  }
  /* 그림은 들어올 때 살짝 줄어들며 자리 잡는다. 넘침을 막으려고 가려진 칸 안의 그림만 */
  if (!rm() && 'IntersectionObserver' in w) {
    var so = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('si'); so.unobserve(e.target); } }); }, { rootMargin: '0px 0px -4% 0px' });
    $$('main img').forEach(function (im) { if (im.closest('.mbox,.pv,[data-par],[data-reel],.reel') || !/hidden|clip/.test(w.getComputedStyle(im.parentNode).overflow)) return; so.observe(im); });
  }

  /* ── 머리: 사진 위에서는 투명 ── */
  var hd = $('[data-hd]'), clearUntil = $('.phero');
  function hdState() { if (clearUntil) hd.classList.toggle('clear', w.scrollY < clearUntil.offsetHeight - 54); }

  /* ── 펼침 메뉴 ── */
  var dds = $$('[data-dd]');
  function ddSet(li, on) { li.classList.toggle('open', on); $('button', li).setAttribute('aria-expanded', on ? 'true' : 'false'); }
  dds.forEach(function (li) {
    var b = $('button', li), tm;
    li.addEventListener('mouseenter', function () { w.clearTimeout(tm); dds.forEach(function (o) { if (o !== li) ddSet(o, false); }); ddSet(li, true); });
    li.addEventListener('mouseleave', function () { tm = w.setTimeout(function () { ddSet(li, false); }, 120); });
    b.addEventListener('click', function () { var on = b.getAttribute('aria-expanded') !== 'true'; dds.forEach(function (o) { ddSet(o, false); }); ddSet(li, on); });
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) ddSet(li, false); });
  });
  d.addEventListener('click', function (e) { dds.forEach(function (li) { if (!li.contains(e.target)) ddSet(li, false); }); });

  /* ── 전체 메뉴 ── */
  var mn = $('[data-menu]'), mo = $('[data-menu-open]'), lastF;
  function menu(on) {
    mn.classList.toggle('open', on); h.classList.toggle('lock', on); mo.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { lastF = d.activeElement; w.setTimeout(function () { $('.x', mn).focus(); }, 60); } else if (lastF) { lastF.focus(); }
  }
  mo.addEventListener('click', function () { menu(true); });
  $$('[data-menu-close]', mn).forEach(function (b) { b.addEventListener('click', function () { menu(false); }); });
  $$('.pn a', mn).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  $$('[data-sub]', mn).forEach(function (li) { var b = $('button', li); b.addEventListener('click', function () { var on = !li.classList.contains('open'); $$('[data-sub]', mn).forEach(function (o) { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); }); li.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); }); });
  mn.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = $$('.pn a[href], .pn button', mn).filter(function (x) { var s = x.closest('.sub'); return !s || s.parentNode.classList.contains('open'); });
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && d.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && d.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (mn.classList.contains('open')) menu(false);
    dds.forEach(function (li) { if (li.classList.contains('open')) { ddSet(li, false); $('button', li).focus(); } });
    if (reelBox && !reelBox.hidden) reel(false);
  });

  /* ── 접이 줄 ── */
  $$('[data-acc]').forEach(function (acc) {
    var its = $$('.it', acc).filter(function (i) { return i.parentNode === acc; });
    its.forEach(function (it) {
      var b = $('.hdr', it);
      b.addEventListener('click', function () {
        var on = !it.classList.contains('open');
        its.forEach(function (o) { o.classList.remove('open'); $('.hdr', o).setAttribute('aria-expanded', 'false'); });
        it.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
    });
  });

  /* ── 서비스 줄 ↔ 미리보기 ── */
  var pv = $('[data-pv]');
  if (pv) {
    var imgs = $$('.svl .pv img'), cap = $('[data-pv-cap]');
    pv.addEventListener('mouseleave', function () { pv.classList.remove('hot'); }); pv.addEventListener('focusout', function (e) { if (!pv.contains(e.relatedTarget)) pv.classList.remove('hot'); });
    $$('.row', pv).forEach(function (r) {
      var f = function () { var i = +r.getAttribute('data-i'); imgs.forEach(function (im, k) { im.classList.toggle('on', k === i); }); cap.textContent = r.getAttribute('data-cap'); };
      r.addEventListener('mouseenter', f); r.addEventListener('focus', f);
      r.addEventListener('mouseenter', function () { pv.classList.add('hot'); }); r.addEventListener('focus', function () { pv.classList.add('hot'); });
    });
  }

  /* ── 가로 넘김: 끌기 · 점 · 글쇠 ── */
  $$('[data-slider]').forEach(function (sl) {
    var tr = $('.tr', sl), dots = $('[data-dots]', sl), items = function () { return Array.prototype.slice.call(tr.children); }, pages = 0, cur = -1;
    function step() { var it = items(); return it.length > 1 ? it[1].offsetLeft - it[0].offsetLeft : tr.clientWidth; }
    function per() { return Math.max(1, Math.round(tr.clientWidth / step())); }
    function build() {
      var scroll = tr.scrollWidth - tr.clientWidth > 4, np = scroll ? Math.max(1, items().length - per() + 1) : 0;
      sl.classList.toggle('static', !scroll);
      if (!dots || np === pages) return; pages = np; dots.textContent = ''; dots.hidden = np < 2;
      for (var i = 0; i < np; i++) { (function (i) { var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Go to slide ' + (i + 1)); b.addEventListener('click', function () { tr.scrollTo({ left: i * step(), behavior: rm() ? 'auto' : 'smooth' }); }); dots.appendChild(b); })(i); }
      cur = -1; sync();
    }
    function sync() { if (!dots || !pages) return; var i = Math.min(pages - 1, Math.round(tr.scrollLeft / step())); if (i === cur) return; cur = i; $$('button', dots).forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); }); }
    tr.addEventListener('scroll', function () { w.requestAnimationFrame(sync); }, { passive: true });
    tr.setAttribute('tabindex', '0'); tr.setAttribute('role', 'group'); tr.setAttribute('aria-label', 'Slides — use the arrow keys or drag');
    tr.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tr.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * step(), behavior: rm() ? 'auto' : 'smooth' }); } });
    var down = false, sx = 0, sl0 = 0, moved = 0;
    tr.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || sl.classList.contains('static')) return; down = true; sx = e.clientX; sl0 = tr.scrollLeft; moved = 0; });
    w.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); if (moved > 5) { sl.classList.add('drag'); tr.scrollLeft = sl0 - dx; } });
    w.addEventListener('pointerup', function () { if (!down) return; down = false; if (!sl.classList.contains('drag')) return; var i = Math.round(tr.scrollLeft / step()); tr.scrollTo({ left: i * step(), behavior: rm() ? 'auto' : 'smooth' }); w.setTimeout(function () { sl.classList.remove('drag'); }, 320); });
    tr.addEventListener('click', function (e) { if (moved > 5) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    tr.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var pb = $('[data-sl-prev]', sl), nb = $('[data-sl-next]', sl), nn = $('[data-sl-n]', sl);
    if (pb) {
      var go = function (dir) { var n = items().length, i = Math.round(tr.scrollLeft / step()) + dir; i = (i + n) % n; tr.scrollTo({ left: i * step(), behavior: rm() ? 'auto' : 'smooth' }); };
      pb.addEventListener('click', function () { go(-1); }); nb.addEventListener('click', function () { go(1); });
      tr.addEventListener('scroll', function () { nn.textContent = pad2(Math.round(tr.scrollLeft / step()) + 1) + '/' + pad2(items().length); }, { passive: true });
    }
    build(); w.addEventListener('resize', build); w.addEventListener('load', build);
  });

  /* ── 따라다니는 꼬리표 ── */
  var cur = $('[data-cur]');
  if (cur && w.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var cs = $('span', cur);
    d.addEventListener('mousemove', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (t && !t.classList.contains('static')) { cs.textContent = t.getAttribute('data-cursor'); cur.classList.toggle('dk', t.hasAttribute('data-cursor-dark')); cur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; cur.classList.add('on'); } else { cur.classList.remove('on'); }
    }, { passive: true });
  }

  /* ── 스틸 묶음(영상 자리) ── */
  var reelBox = $('[data-reel-box]'), reelBtn = $('[data-reel]'), reelI = 0, reelT;
  function reelShow(i) { var fr = $$('.fr img', reelBox); reelI = (i + fr.length) % fr.length; fr.forEach(function (im, k) { im.classList.toggle('on', k === reelI); }); $('[data-reel-n]', reelBox).textContent = pad2(reelI + 1); }
  function reel(on) {
    reelBox.hidden = !on; h.classList.toggle('lock', on); w.clearInterval(reelT);
    if (on) { reelShow(0); $('[data-reel-close]', reelBox).focus(); if (!rm()) reelT = w.setInterval(function () { reelShow(reelI + 1); }, 2600); } else { reelBtn.focus(); }
  }
  if (reelBox && reelBtn) {
    reelBtn.addEventListener('click', function () { reel(true); });
    $('[data-reel-close]', reelBox).addEventListener('click', function () { reel(false); });
    $('.fr', reelBox).addEventListener('click', function () { reelShow(reelI + 1); });
    reelBox.addEventListener('keydown', function (e) { if (e.key === 'Tab') { e.preventDefault(); $('[data-reel-close]', reelBox).focus(); } if (e.key === 'ArrowRight') reelShow(reelI + 1); if (e.key === 'ArrowLeft') reelShow(reelI - 1); });
  }

  /* ── 숫자 올라가기 ── */
  $$('[data-count]').forEach(function (el) {
    var to = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-count').split('.')[1] || '').length;
    if (rm() || !('IntersectionObserver' in w)) return;
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; o.disconnect(); var t0 = performance.now();
      (function tick(t) { var p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 4); el.textContent = (to * e).toFixed(dec); if (p < 1) w.requestAnimationFrame(tick); else el.textContent = el.getAttribute('data-count'); })(t0);
    }, { threshold: 0.6 }); o.observe(el);
  });

  /* ── 스크롤에 묶인 것들 ── */
  var mbox = $('.hero .mbox img'), floats = $$('[data-float]'), pars = $$('[data-par] > img'), lds = $('[data-leaders]'), tocs = $$('[data-toc]');
  var tocMap = tocs.map(function (t) { return $$('a', t).map(function (a) { return [a, d.getElementById(a.getAttribute('href').slice(1))]; }); });
  /* 옆 목차가 안 보이는 폭에서는 화면 아래에 붙는 고르기 칸으로 구획을 옮겨 다닌다 (원본 privacy·project·article 의 fixed bottom-0 막대) */
  var jbars = tocs.map(function (t, k) {
    var list = tocMap[k].filter(function (p) { return p[1]; }); if (!list.length) return null;
    var bar = d.createElement('div'), lab = d.createElement('label'), sel = d.createElement('select');
    bar.className = 'jbar'; bar.setAttribute('data-jbar', ''); sel.id = 'jbar-' + k; lab.htmlFor = sel.id; lab.className = 'sr'; lab.textContent = 'Jump to section';
    list.forEach(function (p, i) { var o = d.createElement('option'); o.value = String(i); o.textContent = '(' + (i < 9 ? '0' : '') + (i + 1) + ') ' + ($('span:last-child', p[0]) || p[0]).textContent.trim(); sel.appendChild(o); });
    sel.addEventListener('change', function () { var el = list[+sel.value][1]; w.scrollTo({ top: el.getBoundingClientRect().top + w.pageYOffset - 70, behavior: rm() ? 'auto' : 'smooth' }); });
    bar.appendChild(lab); bar.appendChild(sel); d.body.appendChild(bar);
    return { bar: bar, sel: sel, list: list, side: t.closest('.toc') || t, body: t.closest('section') };
  });
  function onScroll() {
    var y = w.scrollY, vh = w.innerHeight;
    hdState();
    if (!rm()) {
      if (mbox) { var r = mbox.parentNode.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) { var p = (vh - r.top) / (vh + r.height); mbox.style.transform = 'translate3d(0,' + ((p - 0.5) * -14).toFixed(2) + '%,0) scale(' + (1.06 - p * 0.06).toFixed(3) + ')'; } }
      if (mq(1024)) floats.forEach(function (c) { var r = c.parentNode.getBoundingClientRect(); c.style.transform = 'translate3d(0,' + (-(vh - r.top) * parseFloat(c.getAttribute('data-float'))).toFixed(1) + 'px,0)'; }); else floats.forEach(function (c) { c.style.transform = ''; });
      pars.forEach(function (im) { var r = im.parentNode.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) { var p = (vh - r.top) / (vh + r.height); im.style.transform = 'translate3d(0,' + ((p - 0.5) * -12).toFixed(2) + '%,0)'; } });
    }
    if (lds) {
      var lis = $$('li', lds), rr = lds.getBoundingClientRect(), span = rr.height - vh, pr = span > 0 ? Math.min(1, Math.max(0, -rr.top / span)) : 0, idx = Math.min(lis.length - 1, Math.floor(pr * lis.length));
      if (!mq(768)) idx = -1;
      lis.forEach(function (li, i) { li.style.setProperty('--d', idx < 0 ? 0 : i - idx); li.classList.toggle('on', idx < 0 || i === idx); });
    }
    jbars.forEach(function (j) {
      if (!j) return;
      var hidden = getComputedStyle(j.side).display === 'none', r = j.body.getBoundingClientRect(), vh = w.innerHeight, cur = 0;
      j.list.forEach(function (p, i) { if (p[1].getBoundingClientRect().top < 140) cur = i; });
      if (d.activeElement !== j.sel) j.sel.value = String(cur);
      j.bar.classList.toggle('on', hidden && j.list[0][1].getBoundingClientRect().top < vh - 120 && r.bottom > vh * .6);
    });
    tocMap.forEach(function (list) {
      var on = null; list.forEach(function (p) { if (p[1] && p[1].getBoundingClientRect().top < 140) on = p[0]; });
      list.forEach(function (p) { p[0].classList.toggle('on', p[0] === on); if (p[0] === on) p[0].setAttribute('aria-current', 'true'); else p[0].removeAttribute('aria-current'); });
    });
  }
  var tick = false;
  w.addEventListener('scroll', function () { if (tick) return; tick = true; w.requestAnimationFrame(function () { tick = false; onScroll(); }); }, { passive: true });
  w.addEventListener('resize', onScroll); onScroll();

  /* ── 프로젝트 거르기 ── */
  var fb = $('[data-filters]');
  if (fb) {
    var rows = $$('[data-list] .row'), sels = $$('select', fb), all = $('[data-filter-all]', fb), empty = $('[data-empty]'), out = $('[data-count-out]'), st = $('[data-filter-status]');
    var key = { industries: 'data-ind', regions: 'data-reg', services: 'data-svc', technologies: 'data-tech' };
    var apply = function (push) {
      var n = 0, any = false, qs = [];
      sels.forEach(function (s) { s.parentNode.classList.toggle('on', !!s.value); if (s.value) { any = true; qs.push(s.name + '=' + encodeURIComponent(s.value)); } });
      rows.forEach(function (r) {
        var ok = sels.every(function (s) { if (!s.value) return true; var v = r.getAttribute(key[s.name]); return s.name === 'services' ? v.split(' ').indexOf(s.value) > -1 : s.name === 'technologies' ? v.split('|').indexOf(s.value) > -1 : v === s.value; });
        r.hidden = !ok; if (ok) n++;
      });
      all.classList.toggle('on', !any); all.setAttribute('aria-pressed', any ? 'false' : 'true'); empty.hidden = n > 0; out.textContent = '(' + pad2(n) + ')';
      st.textContent = n + (n === 1 ? ' case shown' : ' cases shown');
      if (push && w.history.replaceState) w.history.replaceState(null, '', qs.length ? '?' + qs.join('&') : w.location.pathname);
    };
    sels.forEach(function (s) { s.addEventListener('change', function () { apply(true); }); });
    fb.addEventListener('reset', function () { w.setTimeout(function () { apply(true); }, 0); });
    $('[data-filter-clear]').addEventListener('click', function () { fb.reset(); });
    var sp = new w.URLSearchParams(w.location.search), pre2 = false;
    sels.forEach(function (s) { var v = sp.get(s.name); if (v && $$('option', s).some(function (o) { return o.value === v; })) { s.value = v; pre2 = true; } });
    apply(false);
  }

  /* ── 자료: 건너뛰기 · 거르기 · 더 보기 ── */
  var rbar = $('[data-rbar]');
  if (rbar) {
    var grid = $('[data-more]'), cards = $$('.cd', grid), shown = +grid.getAttribute('data-more'), mb = $('[data-more-btn]'), ms = $('[data-more-status]'), re = $('#all [data-empty]'), fa = $('[data-rfilter=aud]'), ft = $('[data-rfilter=tag]');
    var draw = function () {
      var k = 0, tot = 0;
      cards.forEach(function (c) { var ok = (!fa.value || c.getAttribute('data-aud') === fa.value) && (!ft.value || c.getAttribute('data-tags').split('|').indexOf(ft.value) > -1); if (ok) tot++; c.hidden = !(ok && k < shown); if (ok) k++; });
      mb.parentNode.hidden = tot <= shown; re.hidden = tot > 0; fa.parentNode.classList.toggle('on', !!fa.value); ft.parentNode.classList.toggle('on', !!ft.value);
      return [Math.min(tot, shown), tot];
    };
    mb.addEventListener('click', function () { shown += 6; var r = draw(); ms.textContent = 'Showing ' + r[0] + ' of ' + r[1] + ' articles'; var nx = cards.filter(function (c) { return !c.hidden; })[shown - 6]; if (nx) nx.focus(); });
    [fa, ft].forEach(function (s) { s.addEventListener('change', function () { shown = 6; var r = draw(); ms.textContent = r[1] + ' articles match'; if (s.value) d.getElementById('all').scrollIntoView({ behavior: rm() ? 'auto' : 'smooth' }); }); });
    $('[data-rclear]').addEventListener('click', function () { fa.value = ''; ft.value = ''; shown = 6; draw(); });
    $('[data-jump]', rbar).addEventListener('change', function (e) { var t = d.getElementById(e.target.value); if (t) t.scrollIntoView({ behavior: rm() ? 'auto' : 'smooth' }); });
    rbar.addEventListener('submit', function (e) { e.preventDefault(); });
    draw();
  }

  /* ── 폼: 확인만 하고 보내지 않는다 ── */
  var MSG = { name: 'Please enter your name.', email: 'Please enter an email address like name@company.com.', message: 'Tell us a little about the project — two sentences is enough.', consent: 'Please tick the box so we may use these details to reply.', link: 'Please paste a full link starting with https://', phone: 'Please use digits, spaces and + only.' };
  $$('[data-form]').forEach(function (f) {
    var errOf = function (el) { var b = el.type === 'checkbox' ? el.closest('.ck') : el.closest('.fld'); return [b, el.type === 'checkbox' ? b.nextElementSibling : $('.err', b)]; };
    var check = function (el) {
      var v = el.value.trim(), bad = '';
      if (el.type === 'checkbox') bad = el.required && !el.checked ? MSG.consent : '';
      else if (el.required && !v) bad = MSG[el.name] || 'This field is required.';
      else if (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) bad = MSG.email;
      else if (el.type === 'url' && v && !/^https?:\/\/\S+\.\S+/.test(v)) bad = MSG.link;
      else if (el.type === 'tel' && v && !/^[+\d][\d\s().-]{5,}$/.test(v)) bad = MSG.phone;
      else if (el.name === 'message' && v.length < 20) bad = MSG.message;
      var p = errOf(el); p[0].classList.toggle('bad', !!bad); p[1].textContent = bad; if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      return !bad;
    };
    var fields = $$('input:not([type=file]), textarea', f);
    fields.forEach(function (el) { el.addEventListener('blur', function () { if (el.value || el.getAttribute('aria-invalid')) check(el); }); el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) check(el); }); el.addEventListener('change', function () { if (el.type === 'checkbox') check(el); }); });
    var file = $('input[type=file]', f); if (file) file.addEventListener('change', function () { $('[data-file-name]', f).textContent = file.files.length ? file.files[0].name : 'No file chosen'; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (el) { return !check(el); });
      if (bad.length) { bad[0].focus(); return; }
      $$('[data-echo]', f).forEach(function (s) { var el = f.elements[s.getAttribute('data-echo')]; s.textContent = el ? el.value.trim().split(' ')[0] : ''; });
      f.classList.add('sent'); var dn = $('.done', f); dn.focus();
    });
  });

  /* ── 로고 띠: 원본 속도(약 55px/s, 177.473s 에 9,761px)에 맞춘다 ── */
  function mqSpeed() { $$('.mq .ln').forEach(function (l) { l.style.animationDuration = Math.max(20, l.scrollWidth / 2 / 55).toFixed(1) + 's'; }); }
  mqSpeed(); w.addEventListener('load', mqSpeed);

  /* ── 주소 복사 ── */
  var cp = $('[data-copy]');
  if (cp) cp.addEventListener('click', function () {
    var s = $('[data-copy-status]'), done = function (ok) { s.textContent = ok ? 'Link copied' : 'Copy this address: ' + w.location.href; };
    if (w.navigator.clipboard && w.navigator.clipboard.writeText) w.navigator.clipboard.writeText(w.location.href).then(function () { done(true); }, function () { done(false); }); else done(false);
  });

  /* ── 채용 카드 넘기기 ── */
  var rot = $('[data-rot]');
  if (rot) {
    var sls = $$('.sl2', rot), ri = 0, go = function (k) { ri = (k + sls.length) % sls.length; sls.forEach(function (s, i) { s.hidden = i !== ri; s.classList.toggle('on', i === ri); }); $('[data-rot-n]', rot).textContent = pad2(ri + 1) + '/' + pad2(sls.length); };
    $('[data-rot-prev]', rot).addEventListener('click', function () { go(ri - 1); }); $('[data-rot-next]', rot).addEventListener('click', function () { go(ri + 1); });
  }
})();
