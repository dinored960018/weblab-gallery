// 창문양복점 — 새 쪽의 움직임: 옆으로 미는 줄 · 사진 넘기기 · 치수와 값 · 주문서 · 물어보기 · 메뉴.
// 원본(codrops/isle-thorne-collective, MIT)의 동작을 라이브러리 없이 다시 썼다.
(function () {
  'use strict';
  const C = globalThis.CWC, SHOP = globalThis.CWSHOP, rel = document.body.dataset.rel || '';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), broad = matchMedia('(min-width: 1024px)');
  const nf = (n) => n.toLocaleString('ko-KR'), size = (w) => `폭 ${nf(w.w)} × 높이 ${nf(w.h)}mm`;

  // ── 옆으로 미는 줄. 끝에서 처음으로 이어지고, 놓으면 미끄러지다 멈춘다
  $$('[data-row]').forEach((view) => {
    const items = $$('li', view); let pos = 0, v = 0, w = 0, total = 0, loop = true, max = 0, raf = 0, glide = 0;
    const draw = () => { if (loop) pos = ((pos % total) + total) % total; else pos = Math.max(0, Math.min(max, pos));
      items.forEach((li, i) => { const at = i * w - pos; li.style.transform = `translate3d(${(loop && at <= -w ? total : 0) - pos}px,0,0)`; }); };
    const fit = () => { const i = w ? pos / w : 0; w = items[0].getBoundingClientRect().width; total = w * items.length; loop = total >= view.clientWidth + w; max = Math.max(0, total - 12 - view.clientWidth); pos = i * w; draw(); };
    const run = () => { raf = 0; if (glide) { const d = calm.matches || Math.abs(glide) < .5 ? glide : glide * .16; pos += d; glide -= d; } else { pos += v; v *= calm.matches ? .8 : .955; } draw(); if (glide || Math.abs(v) > .15) raf = requestAnimationFrame(run); };
    const go = () => { if (!raf) raf = requestAnimationFrame(run); };
    view.scrollLeft = 0; view.classList.add('ready'); fit(); new ResizeObserver(fit).observe(view);
    let down = null, moved = false;
    view.addEventListener('dragstart', (e) => e.preventDefault());
    view.addEventListener('pointerdown', (e) => { if (e.button) return; down = { x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp }; moved = false; v = 0; glide = 0; cancelAnimationFrame(raf); raf = 0; });
    view.addEventListener('pointermove', (e) => { if (!down) return; if (!moved) { if (Math.abs(e.clientX - down.x) < 6) return; moved = true; view.setPointerCapture(e.pointerId); }
      const d = down.last - e.clientX, dt = Math.max(1, e.timeStamp - down.t); pos += d; v = v * .6 + (d / dt * 16.7) * .4; down.last = e.clientX; down.t = e.timeStamp; draw(); });
    const up = (e) => { if (!down) return; if (e.timeStamp - down.t > 90) v = 0; down = null; if (moved) go(); };
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    view.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    view.addEventListener('wheel', (e) => { const d = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; if (Math.abs(d) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return; e.preventDefault(); glide = 0; v = 0; pos += d; draw(); }, { passive: false });
    // 글쇠로 옮겨 다닐 때는 고른 원단이 보이게 민다
    view.addEventListener('focusin', (e) => { view.scrollLeft = 0; if (!e.target.matches(':focus-visible')) return; let x = items.indexOf(e.target.closest('li')) * w - pos;
      if (loop) x = ((x + w) % total + total) % total - w; if (x >= 0 && x + w - 12 <= view.clientWidth) return; v = 0; glide = x; go(); });
  });

  // ── 사진 넘기기 (넓은 화면)
  const gal = $('[data-gallery]'), thumbs = $('[data-thumbs]');
  if (gal && thumbs) {
    const shots = $$('img', gal), tb = $$('button', thumbs), say = $('[data-shot-say]', gal); let cur = 0;
    const show = (i) => { cur = (i + shots.length) % shots.length; shots.forEach((s, k) => { s.classList.toggle('on', k === cur); if (k === cur) s.loading = 'eager'; }); tb.forEach((b, k) => (k === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
      say.textContent = `사진 ${cur + 1} / ${shots.length}`; const a = tb[cur].getBoundingClientRect(), r = thumbs.getBoundingClientRect(), off = a.left < r.left ? a.left - r.left : Math.max(0, a.right - (r.right - 12)); if (off) thumbs.scrollBy({ left: off, behavior: calm.matches ? 'auto' : 'smooth' }); };
    $$('[data-step]', gal).forEach((b) => b.addEventListener('click', () => show(cur + +b.dataset.step)));
    tb.forEach((b, i) => b.addEventListener('click', () => show(i)));
    const key = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); show(cur + d); if (thumbs.contains(document.activeElement)) tb[cur].focus({ preventScroll: true }); };
    gal.addEventListener('keydown', key); thumbs.addEventListener('keydown', key);
  }

  // ── 주문서. 넣은 것은 이 브라우저의 sessionStorage 에만 남는다. wins: 창, ok: 확인했는지, log: 한 일과 그 앞의 창 목록
  const KEY = 'cw-order', byId = {}; Object.keys(SHOP).forEach((id) => { const w = C.norm(SHOP[id].win); byId[(w.kind === 'sheer' ? w.sheer : w.fabric) + w.color] = id; });
  const idOf = (w) => byId[(w.kind === 'sheer' ? w.sheer : w.fabric) + w.color];
  const S = { wins: [], ok: false, log: [] };
  const load = () => { let o = null; try { o = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return; } S.wins = (o && Array.isArray(o.wins) ? o.wins : []).map(C.norm); S.ok = !!(o && o.ok); S.log = (o && o.log) || []; };
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장소가 막힌 브라우저에서는 이 화면에서만 쓴다 */ } };
  const mk = (tag, o, kids) => { const e = document.createElement(tag); Object.entries(o || {}).forEach(([k, v]) => { if (k === 'on') e.addEventListener('click', v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }); [].concat(kids || []).forEach((k) => k != null && k !== false && e.append(k)); return e; };
  const page = (h) => { const m = /^([^?#]*)(.*)$/.exec(h); return rel + m[1] + (m[1].endsWith('/') ? 'index.html' : '') + m[2]; };
  // 창을 바꾸는 일은 모두 여기를 지난다. 되돌리면 그 일을 하기 전의 목록으로 간다
  function commit(what, fn) { const snap = JSON.stringify(S.wins); fn(S.wins); S.wins = S.wins.map(C.norm); S.ok = false; S.log.push({ t: Date.now(), what, snap }); if (S.log.length > 30) S.log.shift(); save(); paint(); }
  function undo(i) { const e = S.log[i]; S.wins = JSON.parse(e.snap).map(C.norm); S.log = S.log.slice(0, i); S.ok = false; save(); paint(); say.textContent = `‘${e.what}’ 하기 전으로 되돌렸습니다.`; }
  const warns = (w) => C.check(w).filter((a) => a.level !== 'note');
  // 알림 하나: 무엇이 이상한지, 까닭, 고치는 단추
  const alarm = (a, fix, keep) => mk('p', { className: 'warn' }, [`${a.t}. ${a.why} `, ...a.fix.map((f) => mk('button', { type: 'button', className: 'txt', textContent: f[0], on: () => fix(f[1], f[0]) })), keep && a.level !== 'stop' && mk('button', { type: 'button', className: 'txt', textContent: '이대로 두기', on: keep })]);

  const cart = $('#cart'), list = $('[data-cart-lines]'), tpl = $('[data-cart-line]'), say = $('[data-cart-say]'), goFit = $('[data-cart-go]'), goShop = $('[data-cart-shop]'), sum = $('[data-cart-sum]'), draft = $('[data-cart-draft]'), logD = $('[data-cart-log]'), openers = $$('[data-cart-open]');
  const extras = (w) => [w.kind === 'set' && `${C.F[w.sheer].name} 속커튼`, !C.isBlind(w.kind) && w.pleat === 'flat' && '평주름', !C.isBlind(w.kind) && w.box === 0 && '봉', w.kind === 'set' && w.sheerOut && '속커튼은 봉에', C.isBlind(w.kind) && w.cordless && '줄 없는 방식'].filter(Boolean).join(', ');
  const title = (w) => SHOP[idOf(w)].name;
  function row(w, i) {
    const li = tpl.content.firstElementChild.cloneNode(true), a = $('[data-l-name]', li), e = C.est(w), id = idOf(w), more = $('[data-l-more]', li), ex = extras(w);
    li.prepend(mk('img', { src: `${rel}assets/photo/${SHOP[id].photo}-600.webp`, alt: '', width: 100, height: 100 })); a.textContent = SHOP[id].name; a.href = `${rel}fabric/${id}/index.html?line=${i}`; a.setAttribute('aria-label', `${SHOP[id].name}, 치수 고치기`);
    $('[data-l-room]', li).textContent = w.room; $('[data-l-size]', li).textContent = w.w && w.h ? `${nf(w.w)} × ${nf(w.h)}mm` : '치수 없음'; $('[data-l-price]', li).textContent = e.missing ? '' : nf(e.sum) + '원';
    if (ex) more.append(ex); else more.remove();
    warns(w).forEach((x) => $('div', li).append(alarm(x, (patch, t) => { commit(`${w.room} ${t}`, (ws) => Object.assign(ws[i], { ok: [] }, patch, patch.kind ? { color: patch.color || null } : {})); say.textContent = `${w.room}, 고쳤습니다.`; }, () => commit(`${w.room} ‘${x.t}’ 그대로 둠`, (ws) => { ws[i].ok = [...ws[i].ok, x.id]; }))));
    const b = $('[data-l-x]', li); b.setAttribute('aria-label', `${w.room} ${SHOP[id].name} 빼기`); b.addEventListener('click', () => { commit(`${w.room} ${title(w)} 뺌`, (ws) => ws.splice(i, 1)); say.textContent = `${title(w)}, 주문서에서 뺐습니다.`; ($('[data-l-x]', list) || goShop).focus(); }); return li;
  }
  function paint() {
    const t = C.total(S.wins), n = S.wins.length;
    list.replaceChildren(...S.wins.map(row));
    $('[data-cart-empty]').hidden = !!n; goFit.hidden = !n; goShop.hidden = !!n; sum.hidden = !n; logD.hidden = !S.log.length;
    goFit.textContent = '방문 실측 예약';
    $('dl', sum).replaceChildren(...[[`창 ${t.count}곳`, t.sub], [t.fitFree ? '다는 값, 50만 원 이상이라 받지 않습니다' : `다는 값, ${t.count}곳 × ${C.won(C.R.fit)}`, t.fit], ['합계', t.sum]].map(([k, v]) => mk('div', {}, [mk('dt', { textContent: k }), mk('dd', { textContent: C.won(v) })])));
    draft.replaceChildren(S.ok ? '확인한 주문서입니다. 고치시면 다시 초안이 됩니다.' : '초안입니다. 실측한 치수로 값을 확정합니다. ', S.ok ? '' : mk('button', { type: 'button', className: 'txt', textContent: '초안 확인', on: confirm }));
    $('[data-log-n]').textContent = S.log.length;
    $('[data-log]').replaceChildren(...S.log.map((e, i) => mk('li', {}, [mk('span', { textContent: e.what }), mk('button', { type: 'button', className: 'txt', textContent: '되돌리기', 'aria-label': `‘${e.what}’ 하기 전으로 되돌리기`, on: () => { undo(i); ($('summary', logD).offsetParent ? $('summary', logD) : goShop).focus(); } })])).reverse());
    $$('[data-cart-count]').forEach((e) => { e.textContent = n; }); document.dispatchEvent(new Event('cw:order'));
  }
  // 짚은 것이 남아 있으면 확인으로 넘기지 않는다
  function confirm() { const i = S.wins.findIndex((w) => warns(w).length); if (i >= 0) { say.textContent = `${S.wins[i].room}: ${warns(S.wins[i])[0].t}. 고치거나 [이대로 두기]를 눌러 주십시오.`; $('.warn button, [data-l-name]', list.children[i]).focus(); return; } S.ok = true; save(); paint(); say.textContent = ''; goFit.focus(); }

  // 글로 적어 넣기. 여러 줄이면 메모로 보고 줄마다 읽고, 한 문장이면 단계마다 읽어 바로 담는다
  const writeF = $('[data-write]'), writeO = $('[data-write-out]'), writeT = $('#write-t'), wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));
  const gist = (w) => `${w.room} ${w.w && w.h ? `${nf(w.w)} × ${nf(w.h)}mm` : '치수 없음'}, ${C.label(w)}`;
  function readMemo(text) {
    const rows = C.paste(text).map((r) => Object.assign(r, { win: r.ok && C.norm(Object.assign({ room: C.ROOMS.includes(r.name) ? r.name : '거실', color: null }, r.o)) })), ok = rows.filter((r) => r.ok);
    writeO.replaceChildren(mk('ul', { className: 'memo' }, rows.map((r) => mk('li', {}, [mk('span', { textContent: r.line }), mk('b', { textContent: r.ok ? gist(r.win) : r.o.w || r.o.h ? '치수가 하나뿐이라 넣지 않습니다' : '치수가 없어 넣지 않습니다' })]))),
      ok.some((r) => !r.o.kind) && mk('p', { textContent: '종류를 적지 않은 줄은 암막 겉커튼과 쉬폰 속커튼으로 읽었습니다.' }),
      ok.length ? mk('button', { type: 'button', className: 'txt', 'data-memo-add': '', textContent: `읽은 ${ok.length}줄 담기`, on: (e) => { commit(`메모에서 창 ${ok.length}곳 담음`, (ws) => ws.push(...ok.map((r) => r.win))); e.target.replaceWith('주문서에 담았습니다.'); say.textContent = `메모에서 창 ${ok.length}곳을 담았습니다.`; } }) : '');
    return rows;
  }
  async function readSentence(text) {
    const steps = ['문장 나누기', '치수 읽기', '살펴보기', '값 세기'].map((t) => mk('li', {}, [mk('span', { textContent: t }), mk('b')])), out = mk('div'); writeO.replaceChildren(mk('ol', { className: 'steps' }, steps), out);
    const step = async (i, fn) => { steps[i].lastChild.textContent = '하는 중'; await wait(280); steps[i].lastChild.textContent = fn(); };
    let r, wins = [], t;
    await step(0, () => { r = C.read(text); return r.wins.length ? `창 ${r.wins.length}곳` : '창을 찾지 못했습니다'; });
    await step(1, () => { wins = r.wins.map((w) => C.norm(Object.assign({ w: 0, h: 0, color: null }, w))); const n = wins.filter((w) => w.w && w.h).length; return `폭과 높이 ${n}쌍`; });
    await step(2, () => { const n = wins.reduce((m, w) => m + warns(w).length, 0); return n ? `짚을 것 ${n}가지` : '짚을 것 없음'; });
    await step(3, () => { t = C.total(wins); return t.count ? C.won(t.sub) : '셀 창이 없음'; });
    if (!wins.length) { out.append(mk('p', { textContent: '방 이름이나 치수를 적어 주십시오. 예: 거실 3600 x 2300 암막' })); return r; }
    out.append(...r.ask.map((x) => mk('p', { textContent: x })), ...(r.unknown.length ? [mk('p', { textContent: `읽지 못한 말: ${r.unknown.join(', ')}. 주문서에 넣지 않았습니다.` })] : []));
    commit(`글로 적어 창 ${wins.length}곳 담음`, (ws) => ws.push(...wins)); say.textContent = `창 ${wins.length}곳을 담았습니다.`; return r;
  }
  const readText = (t) => (t.split(/\n/).filter((x) => x.trim()).length > 1 ? readMemo(t) : readSentence(t));
  let reading = false; writeF.addEventListener('submit', async (e) => { e.preventDefault(); const t = writeT.value.trim(); if (!t) { writeT.focus(); return; } if (reading) return; reading = true; await readText(t); reading = false; });

  const outside = (d) => d.addEventListener('click', (e) => { if (e.target !== d) return; const hit = [...d.children].some((k) => { const r = k.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); if (!hit) d.close(); });
  function openCart(msg) { if (menu.open) menu.close(); if (ask.open) ask.close(); paint(); say.textContent = msg || ''; if (!cart.open) cart.showModal(); cart.scrollTop = 0; openers.forEach((b) => b.setAttribute('aria-expanded', 'true')); }
  openers.forEach((b) => b.addEventListener('click', () => openCart()));
  $('[data-cart-close]').addEventListener('click', () => cart.close());
  goFit.addEventListener('click', (e) => { if (document.body.dataset.page === 'fitting') { e.preventDefault(); cart.close(); $('#book').scrollIntoView(); $('#b-name').focus({ preventScroll: true }); } });
  cart.addEventListener('close', () => { say.textContent = ''; openers.forEach((b) => b.setAttribute('aria-expanded', 'false')); });
  outside(cart);

  // ── 메뉴 (좁은 화면)
  const menu = $('#menu'), mo = $('[data-menu-open]');
  mo.addEventListener('click', () => { menu.showModal(); mo.setAttribute('aria-expanded', 'true'); });
  $('[data-menu-close]').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => mo.setAttribute('aria-expanded', 'false'));
  broad.addEventListener('change', (e) => { if (e.matches && menu.open) menu.close(); });

  // ── 물어보기. 값을 세는 규칙과 안내문에서 찾아 답한다
  const ask = $('#ask'), ao = $('[data-ask-open]'), as = $('[data-ask-say]');
  ao.addEventListener('click', () => { ask.showModal(); $('#ask-q').focus(); ao.setAttribute('aria-expanded', 'true'); });
  ask.addEventListener('close', () => { as.textContent = ''; ao.setAttribute('aria-expanded', 'false'); });
  outside(ask);
  $('[data-ask-form]').addEventListener('submit', (e) => { e.preventDefault(); const a = C.answer($('#ask-q').value); as.replaceChildren(a.t); (a.links || []).slice(0, 1).forEach(([h, t]) => as.append(' ', mk('a', { href: page(h), textContent: t })));
    if (a.win) as.append(' ', mk('button', { type: 'button', className: 'txt', textContent: '주문서에 담기', on: () => { commit(`${a.win.room} ${title(a.win)} 담음`, (ws) => ws.push(a.win)); openCart(`${title(a.win)}, 주문서에 담았습니다.`); } })); });

  // ── 치수 칸: 값의 셈, 살펴볼 것, 이 창에 맞는 원단
  const pd = $('[data-item]'), bar = $('[data-bar]'), qs = new URLSearchParams(location.search); let panel = null;
  load();
  if (qs.get('q')) { const ws = C.dec(qs.get('q')); if (ws.length) commit(`주소에 담긴 창 ${ws.length}곳 담음`, (x) => x.splice(0, x.length, ...ws)); }
  if (pd && bar) {
    const id = pd.dataset.item, it = SHOP[id], f = $('[data-mz]'), E = f.elements, warn = $('[data-mz-warn]'), billU = $('[data-bill]'), add = $('[data-add]'), box = $('[data-mz-d]');
    const base = C.norm(it.win), blind = C.isBlind(base.kind); let more = { ok: [], sheerOut: false }, line = -1;
    const val = (n) => Math.min(+E[n].value.replace(/[^\d]/g, '') || 0, 20000);
    const cur = () => { const w = Object.assign({}, base, more, { room: E.room.value, w: val('w'), h: val('h') }); if (blind) w.cordless = E.cordless.checked; else { w.pleat = E.pleat.value; w.box = E.box.value.trim() === '' ? null : val('box'); if (E.sheer) { w.kind = E.sheer.value ? 'set' : 'drape'; w.sheer = E.sheer.value || 'chiffon'; } } return w; };
    const fill = (w) => { E.w.value = w.w || ''; E.h.value = w.h || ''; E.room.value = w.room; if (blind) E.cordless.checked = !!w.cordless; else { E.pleat.value = w.pleat; E.box.value = w.box == null ? '' : w.box; if (E.sheer) E.sheer.value = w.kind === 'set' ? w.sheer : ''; } more = { ok: w.ok || [], sheerOut: !!w.sheerOut }; upd(); };
    // 다른 원단으로 바꾸는 고침이면 그 원단 쪽으로 간다
    const apply = (patch) => { const w = C.norm(Object.assign(cur(), { ok: [] }, patch)), to = idOf(w); if (to !== id) { location.href = `${rel}fabric/${to}/index.html?win=${encodeURIComponent(C.enc([w]))}`; return; } fill(w); E.w.focus(); };
    const money = (n) => (n < 0 ? '-' : '') + C.won(Math.abs(n));
    function upd() {
      const w = cur(), e = C.est(w), open = $$('details', billU).map((d) => d.open);
      $('[data-size]').textContent = e.missing ? '치수가 비어 있습니다' : size(w); $$('[data-price]').forEach((p) => { p.textContent = e.missing ? '' : C.won(e.sum); });
      billU.replaceChildren(...C.bill(w).map((b, i) => (b.total ? mk('li', { className: 'b-sum' }, [mk('span', { textContent: b.name }), mk('b', { textContent: money(b.sum) })]) : mk('li', {}, mk('details', { open: !!open[i] }, [mk('summary', {}, [mk('span', { textContent: b.name }), mk('i', { textContent: b.how }), mk('b', { textContent: b.sum == null ? '' : money(b.sum) })]), mk('p', { textContent: C.rule(b.rule) })])))));
      warn.replaceChildren(...warns(w).map((a) => alarm(a, apply, () => { more.ok = [...more.ok, a.id]; upd(); })));
      const p = e.missing ? { list: [], why: '폭과 높이를 넣으시면 원단 세 가지를 골라 드립니다.' } : C.picks({ room: w.room, dir: E.dir.value, wants: $$('[name=want]:checked', f).map((x) => x.value), w: w.w, h: w.h });
      // 지금 보는 원단이 골라지면 보고 있는 색으로 보인다
      p.list.forEach(([, c]) => { const m = c.win.kind === 'sheer' ? 'sheer' : 'fabric'; if (c.win[m] === base[m] && base.kind !== 'sheer') c.win.color = base.color; });
      $('[data-pick-list]').replaceChildren(...p.list.map(([k, c]) => mk('li', {}, [mk('a', { href: `${rel}fabric/${idOf(c.win)}/index.html?win=${encodeURIComponent(C.enc([c.win]))}`, textContent: C.label(c.win) }), mk('b', { textContent: C.won(c.sum) }), mk('span', { textContent: `${k}. 빛 가림 ${c.block}%, 만드는 데 ${c.days}일` })]))); $('[data-pick-why]').textContent = p.why;
      return w;
    }
    f.addEventListener('input', (e) => { if (['w', 'h', 'box', 'room', 'sheer'].includes(e.target.name)) more = { ok: [], sheerOut: false }; upd(); }); f.addEventListener('submit', (e) => { e.preventDefault(); upd(); });
    add.addEventListener('click', () => { const w = upd(), stop = C.check(w).find((x) => x.level === 'stop'); if (stop) { box.open = true; E.w.focus(); return; }
      $$('details[name]', bar).forEach((d) => { d.open = false; }); const edit = line >= 0 && line < S.wins.length;
      commit(`${w.room} ${it.name} ${edit ? '고침' : '담음'}`, (ws) => { if (edit) ws[line] = w; else ws.push(w); }); if (edit) { line = -1; $('[data-add-t]').textContent = '주문서에 담기'; } openCart(`${it.name}, ${edit ? '주문서를 고쳤습니다' : '주문서에 담았습니다'}.`); });
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || cart.open || ask.open) return; const d = $('details[name][open]', bar); if (d) { d.open = false; $('summary', d).focus(); } });
    if (qs.has('line') && S.wins[+qs.get('line')] && idOf(S.wins[+qs.get('line')]) === id) { line = +qs.get('line'); fill(S.wins[line]); $('[data-add-t]').textContent = '주문서 고치기'; box.open = true; }
    else if (qs.get('win')) { fill(C.dec(qs.get('win'))[0]); box.open = true; } else upd();
    panel = { fill, box, form: f };
  }
  if (qs.has('q') || qs.has('win') || qs.has('line')) { ['q', 'win', 'line'].forEach((k) => qs.delete(k)); try { history.replaceState(null, '', location.pathname + (String(qs) ? '?' + qs : '') + location.hash); } catch (e) { /* file:// 에서는 주소를 그대로 둔다 */ } }

  paint(); addEventListener('pageshow', (e) => { if (e.persisted) { load(); paint(); } });
  globalThis.CWO = { S, $, $$, mk, page, commit, undo, warns, extras, title, openCart, readText, writeT, save, load, paint, confirm, panel, cart, ask, logD, set(wins) { S.wins = wins.map(C.norm); S.ok = false; S.log = []; save(); paint(); } };
})();
