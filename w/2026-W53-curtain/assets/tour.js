// 창문양복점 — 기능 시연 주소. ?ax=1 ~ ?ax=10 으로 열면 그 기능이 있는 자리에서 예시 값으로 실제로 돌린다.
// 손님이 담아 둔 주문서는 시연하는 동안 따로 두었다가 끝나면 돌려놓는다
(function () {
  'use strict';
  const O = globalThis.CWO, C = globalThis.CWC, KEEP = 'cw-keep', { $, $$, mk } = O;
  const get = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* 저장소가 막혀 있으면 그대로 간다 */ } };
  const n = +new URLSearchParams(location.search).get('ax'), kept = get(KEEP);
  if (!(n >= 1 && n <= 10)) { if (kept != null) { put('cw-order', kept || null); put(KEEP, null); O.load(); O.paint(); } return; }
  const TWO = [{ room: '거실', w: 3600, h: 2300, kind: 'set', fabric: 'bam', color: 'gam', box: 180 }, { room: '안방', w: 2400, h: 2300, kind: 'combi' }];
  const write = async (t) => { O.openCart(); $('[data-cart-write]').open = true; O.writeT.value = t; await O.readText(t); };
  const SAY = '거실 창 폭 3600 높이 2300 암막 커튼이랑 속커튼, 안방 2400x2300 콤비 블라인드';
  // [이름, 쪽, 한 줄 설명, 돌리는 일 → 짚을 자리]
  const AX = [
    ['상주 도우미', 'index.html', () => { $('[data-ask-open]').click(); $('#ask-q').value = '거실 3600 x 2300 암막 값'; $('[data-ask-form]').requestSubmit(); return $('[data-ask-say]'); }],
    ['말로 조건 넣기', 'index.html', async () => { O.set([]); await write(SAY); return $('[data-cart-lines]'); }],
    ['작업 단계 표시', 'index.html', async () => { O.set([]); await write(SAY); return $('.steps'); }],
    ['근거 붙이기', 'fabric/linen-rat/index.html', () => { O.panel.box.open = true; const d = $$('[data-bill] details')[1]; d.open = true; return d; }],
    ['초안 만들기', 'index.html', () => { O.set(TWO); O.openCart(); O.confirm(); return $('[data-cart-sum]'); }],
    ['이상 알림', 'fabric/bam-oat/index.html', () => { O.panel.fill(C.norm({ room: '안방', w: 2300, h: 3600, kind: 'set', fabric: 'bam', color: 'gwiri', box: 120 })); O.panel.box.open = true; return $('[data-mz-warn]'); }],
    ['세 가지 추천', 'fabric/linen-ramie/index.html', () => { const f = O.panel.form; f.elements.dir.value = 'w'; $('[value=dark]', f).checked = true; O.panel.fill(C.norm({ room: '안방', w: 2400, h: 2300, kind: 'drape', fabric: 'linen', color: 'moshi' })); O.panel.box.open = true; return $('[data-pick]'); }],
    ['붙여넣어 읽기', 'index.html', async () => { O.set([]); await write('거실 3600x2300\n안방 2400*2300 콤비\n작은방 180cm 120cm\n주방 창은 나중에'); $('[data-memo-add]').click(); return $('.memo'); }],
    ['기록과 되돌리기', 'index.html', () => { O.set([]); O.commit('글로 적어 창 2곳 담음', (w) => w.push(...TWO)); O.commit('거실 평주름으로 고침', (w) => { w[0].pleat = 'flat'; }); O.commit('안방 콤비 블라인드 흰색 뺌', (w) => w.splice(1, 1)); O.openCart(); O.logD.open = true; $('button', O.logD).click(); return $('[data-log]'); }],
    ['사람에게 넘기기', 'fitting/index.html', () => { O.set([TWO[0], { room: '아이방', w: 1800, h: 1200, kind: 'roll', cordless: false }]); $('#b-name').value = '김창문'; $('#b-tel').value = '010-0000-0000'; $('#b-town').value = '서울 성동구'; $('[data-book]').requestSubmit(); return $('#note'); }],
  ];
  const root = document.body.dataset.rel || '', at = (k) => `${root}${AX[k - 1][1]}?ax=${k}`, item = $('[data-item]');
  const here = item ? `fabric/${item.dataset.item}/index.html` : document.body.dataset.page === 'home' ? 'index.html' : `${document.body.dataset.page}/index.html`;
  if (kept == null) put(KEEP, get('cw-order') || '');
  if (here !== AX[n - 1][1]) { location.replace(at(n)); return; }
  const bar = mk('nav', { className: 'ax', 'aria-label': '기능 시연' }, [mk('b', { textContent: `기능 시연 ${n}/10, ${AX[n - 1][0]}` }), n > 1 && mk('a', { href: at(n - 1), textContent: '이전' }), n < 10 && mk('a', { href: at(n + 1), textContent: '다음' }), mk('a', { href: location.pathname, textContent: '끝내기' })]);
  // 열린 창(dialog) 바깥은 눌리지 않으므로 막대를 그 안으로 옮긴다
  const seat = () => { ($('dialog[open]') || document.body).append(bar); };
  $$('dialog').forEach((d) => d.addEventListener('close', () => setTimeout(seat)));
  addEventListener('load', async () => {
    document.body.classList.add('ax-on'); let node = null; try { node = await AX[n - 1][2](); } catch (e) { console.error(e); }
    seat(); if (node) { node.classList.add('ax-point'); node.scrollIntoView({ block: node.offsetHeight > innerHeight - 160 ? 'start' : 'center' }); }
    document.body.dataset.ax = node ? 'done' : 'miss';
  });
})();
