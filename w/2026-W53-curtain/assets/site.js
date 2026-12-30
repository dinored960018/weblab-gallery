// 창문양복점 — 모든 쪽이 같이 쓰는 움직임: 메뉴 · 물어보기 · 떠 있는 단추 · 스크롤 등장
(function () {
  'use strict';
  const C = window.CWC, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const rel = document.body.dataset.rel || '';
  // 쪽 경로를 file:// 에서도 열리는 주소로 바꾼다
  const url = (p) => { const m = /^([^?#]*)(.*)$/.exec(p), b = m[1]; return rel + (b === '' || b.endsWith('/') ? b + 'index.html' : b) + m[2]; };
  // 작은 DOM 도우미. 글은 늘 글 노드로 넣는다
  // 가운뎃점과 곱셈표가 줄 첫머리에 오지 않게 앞말에 붙인다
  const tie = (t) => String(t).replace(/ ([·×]) /g, '\u00a0$1 ');
  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = tie(v); else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    for (const c of [].concat(kids || [])) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(tie(String(c))));
    return e;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장소가 막힌 브라우저에서는 이 화면에서만 쓴다 */ } }, del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* 위와 같다 */ } } };
  // 살펴볼 것 목록을 그린다. onFix(바꿀 값), onOk(알림 id)
  function alerts(list, onFix, onOk) {
    const ul = el('ul', { class: 'al' });
    list.forEach((a) => ul.append(el('li', { class: a.level }, [el('b', { text: a.t }), el('p', { text: a.why }),
      (a.fix.length || (onOk && a.level !== 'stop')) && el('div', { class: 'al-b' }, [...a.fix.map(([t, patch]) => el('button', { type: 'button', text: t, onclick: () => onFix(patch, a) })), onOk && a.level !== 'stop' && el('button', { type: 'button', text: a.level === 'note' ? '알겠습니다' : '이대로 둡니다', onclick: () => onOk(a.id, a) })])])));
    return ul;
  }
  window.CWS = { $, $$, el, url, reduce, store, alerts };

  // 머리: 내려가면 아래 선이 생긴다
  const hd = $('#hd'), fab = $('#ask-fab');
  let lastY = scrollY, idle = 0;
  // 떠 있는 단추 밑에 글자 · 입력 칸 · 단추가 실제로 깔리면 숨긴다 (글자는 글자 상자로 잰다)
  const BUSY = 'input,select,textarea,button,a,summary,.pull,.tag';
  function under() {
    if (!fab.offsetWidth) return false;
    const cs = getComputedStyle(fab), w = fab.offsetWidth, h = fab.offsetHeight, x0 = innerWidth - parseFloat(cs.right) - w, y0 = innerHeight - parseFloat(cs.bottom) - h;
    const seen = new Set(), rg = document.createRange();
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) {
      for (const e of document.elementsFromPoint(x0 + 2 + (w - 4) * i / 4, y0 + 2 + (h - 4) * j / 3)) {
        if (fab.contains(e) || e.closest('#ax-bar,#ask')) continue;
        if (e.matches(BUSY)) return true;
        if (seen.has(e)) continue; seen.add(e);
        for (const n of e.childNodes) {
          if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
          rg.selectNodeContents(n);
          for (const r of rg.getClientRects()) if (r.right > x0 && r.left < x0 + w && r.bottom > y0 && r.top < y0 + h) return true;
        }
      }
    }
    return false;
  }
  const settle = () => { if (under()) fab.classList.add('is-away'); else if (scrollY < 120) fab.classList.remove('is-away'); };
  addEventListener('scroll', () => {
    const y = scrollY; hd.classList.toggle('is-down', y > 8);
    // 내려 읽는 동안에는 숨고, 올리면 나온다
    if (y > lastY + 6 && y > 120) fab.classList.add('is-away'); else if (y < lastY - 6) fab.classList.remove('is-away');
    lastY = y; clearTimeout(idle); idle = setTimeout(settle, 140);
  }, { passive: true });
  addEventListener('resize', () => { clearTimeout(idle); idle = setTimeout(settle, 140); });
  addEventListener('load', () => setTimeout(settle, 60));

  // 좁은 화면 메뉴
  const mb = $('.hd-menu'), menu = $('#menu');
  function setMenu(open) { menu.hidden = !open; mb.setAttribute('aria-expanded', open); mb.textContent = open ? '닫기' : '메뉴'; }
  mb.addEventListener('click', () => setMenu(menu.hidden));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!menu.hidden) { setMenu(false); mb.focus(); } else if (!ask.hidden) setAsk(false); } });
  addEventListener('resize', () => { if (innerWidth > 1100 && !menu.hidden) setMenu(false); });

  // 물어보기
  const ask = $('#ask'), log = $('#ask-log'), q = $('#ask-q');
  function setAsk(open, quiet) { ask.hidden = !open; fab.setAttribute('aria-expanded', open); if (open && !quiet) q.focus(); if (!open && !quiet) fab.focus(); }
  function say(text) {
    const a = C.answer(text);
    log.append(el('p', { class: 'ask-q', text }));
    const box = el('div', { class: 'ask-a' }, [el('p', { text: a.t })]);
    if (a.links && a.links.length) box.append(el('p', {}, ['근거 ', ...a.links.flatMap(([p, t], i) => [i ? ' · ' : '', el('a', { href: url(p), text: t })])]));
    if (a.go) box.append(el('p', {}, [el('a', { href: url(a.go[0]), text: a.go[1] + ' →' })]));
    log.append(box); log.scrollTop = log.scrollHeight;
    return a;
  }
  fab.addEventListener('click', () => setAsk(true));
  $$('[data-ask]').forEach((b) => b.addEventListener('click', () => { if (!menu.hidden) setMenu(false); setAsk(true); }));
  $('#ask-x').addEventListener('click', () => setAsk(false));
  $('#ask-f').addEventListener('submit', (e) => { e.preventDefault(); const t = q.value.trim(); if (!t) return; say(t); q.value = ''; });
  $$('#ask-eg button').forEach((b) => b.addEventListener('click', () => say(b.textContent)));
  window.CWS.ask = (text) => { setAsk(true, true); return say(text); };

  // 스크롤 등장
  const rv = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach((e) => e.classList.add('in'));
  else { const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' }); rv.forEach((e) => io.observe(e)); }
})();
