// 빈방 — 모든 쪽이 같이 쓰는 것: 머리 · 차림 · 물어보기 · 떠오르기.
(function () {
  'use strict';
  const D = globalThis.BBD, B = globalThis.BB;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const rel = document.body.dataset.rel || '';
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (v === false || v == null) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'dataset') Object.assign(e.dataset, v); else e.setAttribute(k, v === true ? '' : v); } for (const c of kids.flat()) if (c != null && c !== false) e.append(c); return e; };
  const store = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 브라우저 */ } },
    lget(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 브라우저 */ } },
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hit = (node) => { if (!node) return; node.classList.remove('hit'); void node.offsetWidth; node.classList.add('hit'); };
  const josa = (word, a, b) => { const c = word.charCodeAt(word.length - 1); if (c < 0xac00 || c > 0xd7a3) return /[0136-8]$/.test(word) ? a : b; return (c - 0xac00) % 28 ? a : b; }; // 받침 있으면 a
  const listText = (items) => Object.entries(items).map(([id, q]) => { const it = B.byId(id); return `${it.name} ${q}${it.unit}`; }).join(', ');

  // ── 머리: 내려가면 숨고 올라오면 나온다 ──
  const hd = $('#hd'); let lastY = scrollY;
  function onScroll() {
    const y = scrollY;
    hd.classList.toggle('is-stuck', y > 40);
    if (y > 500 && y > lastY + 4) hd.classList.add('is-away'); else if (y < lastY - 4 || y <= 500) hd.classList.remove('is-away');
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  hd.addEventListener('focusin', () => hd.classList.remove('is-away'));

  // ── 전체 차림 ──
  const menu = $('#menu');
  $('#menu-open').addEventListener('click', () => menu.showModal());
  $('#menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });

  // ── 물어보기: 표에서 찾아 답한다. 없으면 모른다고 한다 ──
  const askD = $('#ask'), log = $('#ask-log'), askQ = $('#ask-q');
  const src = (pair, label) => el('a', { href: rel + pair[0] + '#' + pair[1], text: label });
  function answer(q) {
    const text = q.trim(); const p = B.parse(text);
    const out = { kind: '', head: '', body: [], src: [], act: null };
    if (p.banned.length) {
      const b = p.banned[0];
      out.kind = '안 받는 짐 표에서 찾았습니다'; out.head = `「${b.word}」${josa(b.word, '은', '는')} 받지 않습니다.`;
      out.body.push(`${b.ban.name}: ${b.ban.why}`); out.src.push(src(['no/', 'ban-' + b.ban.id], '안 받는 짐 표'));
      const n = Object.keys(p.items).length; if (!n) return out;
      out.body.push(`나머지 짐(${listText(p.items)})은 아래처럼 셈했습니다.`);
    }
    if (Object.keys(p.items).length) {
      const months = p.months || 1, qt = B.quote({ items: p.items, months });
      if (!out.kind) out.kind = '방 크기표와 값표로 셈했습니다';
      if (!qt.ok) { const a = B.alerts({ items: p.items, months })[0]; out.head = out.head || a.t; out.body.push(a.d); out.src.push(src(['rooms/', 't-rooms'], '방 크기표')); return out; }
      const v = B.vacant(qt.room.id);
      const line = `${qt.room.name} ${qt.room.kind}이면 됩니다. 한 달 ${B.won(qt.monthly)}입니다.`;
      if (out.head) out.body.push(line); else out.head = line;
      out.body.push(`짐 ${B.m3(qt.pick.used)} · 방에 채울 수 있는 부피 ${B.m3(qt.pick.cap)} · 방의 ${qt.pick.pct}%가 찹니다.${months > 1 ? ` ${months}달이면 ${qt.stay.off}%를 빼고 자물쇠까지 모두 ${B.won(qt.total)}입니다.` : ''}`);
      out.body.push(v.length ? `지금 ${v[0].no}호가 비어 있습니다.` : '지금 이 크기는 만실입니다.');
      for (const a of B.alerts({ items: p.items, months })) if (!a.id.startsWith('ban-')) out.body.push(a.t + ' ' + a.d);
      if (p.unknown.length) out.body.push(`「${p.unknown.join(' · ')}」${josa(p.unknown[p.unknown.length - 1], '은', '는')} 짐 표에 없어 셈에 넣지 않았습니다.`);
      out.src.push(src(['rooms/', 'row-' + qt.room.id], '방 크기표'), src(['price/', 't-stay'], '장기 투숙 할인표'));
      out.act = { label: '이 짐으로 값 쪽 열기', items: p.items, months };
      return out;
    }
    if (out.kind) return out;
    // 자주 묻는 말에서 찾기
    const flat = text.replace(/\s+/g, '');
    let best = null, score = 0;
    const words = text.split(/[\s,.?!]+/).filter(Boolean);
    // 한 글자 열쇠말(밤 · 불 · 물)은 낱말 첫 글자로 나올 때만 센다. 아무 글자에나 걸리지 않게
    for (const f of D.FAQ) { let s = 0; for (const k of f.k) { const kk = k.replace(/\s+/g, ''); if (kk.length === 1 ? words.some((w) => w.startsWith(kk) && w.length <= 3) : flat.includes(kk)) s += Math.max(2, kk.length); } if (s > score) { score = s; best = f; } }
    if (/주소|어디|위치|찾아가|오시는|약도|주차/.test(flat) && score < 4) { out.kind = '오시는 길에서 찾았습니다'; out.head = D.SHOP.addr + '입니다.'; out.body.push(D.SHOP.floors + '입니다. 건물 앞에 짐 내리는 자리가 한 칸 있고 30분까지 댈 수 있습니다. 지어낸 주소입니다.'); out.src.push(src(['visit/', 't-hours'], '면회 · 접수 시간')); return out; }
    if (/전화|연락처|번호|메일/.test(flat) && score < 4) { out.kind = '가게 사실에서 찾았습니다'; out.head = D.SHOP.tel + '입니다.'; out.body.push(`${D.SHOP.desk}에 받습니다. 지어낸 번호라 걸리지 않습니다.`); out.src.push(src(['visit/', 't-hours'], '면회 · 접수 시간')); return out; }
    if (/얼마|값|가격|요금|비용/.test(flat) && score < 4) { out.kind = '방 크기표에서 찾았습니다'; out.head = `한 달 ${B.won(D.ROOMS[0].price)}부터 ${B.won(D.ROOMS[D.ROOMS.length - 1].price)}까지입니다.`; out.body.push(D.ROOMS.map((r) => `${r.name} ${B.won(r.price)}`).join(' · ') + '. 맡길 짐을 적어 주시면 방을 골라 드립니다.'); out.src.push(src(['rooms/', 't-rooms'], '방 크기표')); return out; }
    if (best) { out.kind = '자주 묻는 말에서 찾았습니다'; const i = best.a.indexOf('. ') > 0 ? best.a.indexOf('. ') + 1 : best.a.length; out.head = best.a.slice(0, i); if (best.a.slice(i).trim()) out.body.push(best.a.slice(i).trim()); out.src.push(src(best.src, best.src[2])); return out; }
    out.kind = '표에 없는 물음입니다'; out.head = '모르겠습니다.';
    out.body.push(p.unknown.length ? `「${p.unknown.join(' · ')}」${josa(p.unknown[p.unknown.length - 1], '은', '는')} 짐 표에도 자주 묻는 말에도 없습니다. 지어내서 답하지 않습니다.` : '방 크기표 · 값표 · 약관에 없는 물음입니다. 지어내서 답하지 않습니다.');
    out.body.push(`접수대(${D.SHOP.desk.replace('접수대 ', '')})에서 물어 주십시오.`);
    out.src.push(src(['faq/', 'faq-list'], '자주 묻는 말 전부 보기'));
    return out;
  }
  function say(q) {
    log.append(el('p', { class: 'ask-me', text: q }));
    const a = answer(q);
    const box = el('div', { class: 'ask-shop' }, el('span', { class: 'ask-kind', text: a.kind }), el('b', { text: a.head }), a.body.map((t) => el('p', { text: t })));
    const foot = el('p', { class: 'ask-src' }, el('span', { text: '근거' }), a.src);
    if (a.act) foot.append(el('button', { type: 'button', class: 'ask-act', text: a.act.label, onclick: () => { store.set('bb-pick', { items: a.act.items, months: a.act.months, from: '물어보기' }); location.href = rel + 'price/'; } }));
    box.append(foot); log.append(box); log.scrollTop = log.scrollHeight;
    return box;
  }
  function openAsk(q) { if (!askD.open) askD.showModal(); if (q) return say(q); askQ.focus(); return null; }
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-ask]'); if (!t) return; if (menu.open) menu.close(); openAsk(); });
  $('#ask-close').addEventListener('click', () => askD.close());
  askD.addEventListener('click', (e) => { if (e.target === askD) askD.close(); const a = e.target.closest('.ask-src a'); if (a) askD.close(); });
  $('#ask-form').addEventListener('submit', (e) => { e.preventDefault(); const q = askQ.value.trim(); if (!q) return; askQ.value = ''; say(q); });
  $('#ask-eg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) say(b.textContent); });

  // ── 떠오르기 ──
  const rv = $$('.rv');
  if (reduced || !('IntersectionObserver' in window)) rv.forEach((n) => n.classList.add('in'));
  else { const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' }); rv.forEach((n, i) => { n.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(n); }); }

  // 근거 고리로 들어왔으면 그 자리를 한 번 밝힌다
  function hashHit() { const id = decodeURIComponent(location.hash.slice(1)); if (!id) return; const n = document.getElementById(id); if (n) setTimeout(() => hit(n), 250); }
  addEventListener('hashchange', hashHit); hashHit();

  globalThis.BBS = { $, $$, el, rel, store, reduced, hit, ask: openAsk, answer, josa, listText };
})();
