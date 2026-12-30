// 창문양복점 — 기능 시연 주소. ?ax=1 ~ ?ax=10 으로 열면 그 기능이 있는 쪽에서 예시 값으로 실제로 돌려 보인다
(function () {
  'use strict';
  const AX = [
    ['상주 도우미', 'index', '어느 쪽에서나 [물어보기]에 치수와 종류를 적으면 치수표의 식으로 값을 세어 답합니다.'],
    ['말로 조건 넣기', 'quote/', '「거실 창 폭 3600 높이 2300 암막 커튼이랑 속커튼, 안방 2400x2300 콤비」를 창 둘로 읽어 넣었습니다.'],
    ['작업 단계 표시', 'quote/', '문장 나누기 → 치수 읽기 → 살펴보기 → 값 세기. 단계마다 실제로 나온 값을 적습니다.'],
    ['근거 붙이기', 'quote/', '견적서의 줄마다 [근거]를 누르면 그 값을 센 규칙과 치수표의 자리가 나옵니다.'],
    ['초안 만들기', 'quote/', '견적서는 초안으로 만들어지고, [초안 확인]을 눌러야 확인함으로 바뀝니다. 고치면 다시 초안이 됩니다.'],
    ['이상 알림', 'quote/', '폭 2300 · 높이 3600처럼 바뀐 듯한 치수와 얕은 커튼 박스를 짚고, 고치는 단추를 붙입니다.'],
    ['세 가지 안 비교', 'fabric/', '안방 · 서향 · 낮에도 어둡게를 고르면 가림 · 값 · 손질 순으로 세 안을 값과 함께 냅니다.'],
    ['붙여넣어 읽기', 'quote/', '적어 둔 치수 메모를 줄마다 읽어 표로 보이고, 읽지 못한 줄은 넣지 않습니다.'],
    ['작업 기록 · 되돌리기', 'quote/', '한 일을 차례로 적어 두고, [되돌리기]를 누르면 그 일을 하기 전의 창 목록으로 돌아갑니다.'],
    ['사람에게 넘기기', 'fitting/', '견적과 살펴볼 것, 가봉 날짜를 묶어 재단사가 받을 쪽지를 만듭니다. 보내지는 않습니다.'],
  ];
  window.CWAX = AX;
  const n = +new URLSearchParams(location.search).get('ax');
  if (!(n >= 1 && n <= 10)) return;
  const rel = document.body.dataset.rel || '', page = document.body.dataset.page, want = AX[n - 1][1];
  const to = (k) => rel + (AX[k - 1][1] === 'index' ? '' : AX[k - 1][1]) + 'index.html?ax=' + k;
  if ((want === 'index' ? 'home' : want.replace('/', '')) !== page) { location.replace(to(n)); return; }
  try { sessionStorage.removeItem('cw.q'); } catch (e) { /* 저장소가 막혀 있으면 그대로 간다 */ }
  window.CWFAST = true;
  const SAY = '거실 창 폭 3600 높이 2300 암막 커튼이랑 속커튼, 안방 2400x2300 콤비 블라인드';
  const TWO = [{ room: '거실', w: 3600, h: 2300, kind: 'set', fabric: 'bam', color: 'gam', box: 180 }, { room: '안방', w: 2400, h: 2300, kind: 'combi' }];
  const RUN = {
    1: () => { window.CWS.ask('거실 3600 x 2300 암막 값'); return '#ask'; },
    2: async () => { document.querySelector('#say').value = SAY; await window.CWQ.readSay(SAY); return '#say-out'; },
    3: async () => { document.querySelector('#say').value = SAY; await window.CWQ.readSay(SAY); return '#say-steps'; },
    4: () => { window.CWQ.set(TWO); document.querySelector('.why-b').click(); return '.why:not([hidden])'; },
    5: () => { window.CWQ.set(TWO); document.querySelector('#q-ok').click(); return '.slip-h'; },
    6: () => { window.CWQ.set([{ room: '안방', w: 2300, h: 3600, kind: 'set', fabric: 'bam', color: 'gwiri', box: 120 }]); return '.wn .al'; },
    7: () => { window.CWF.run('안방', 'w', ['dark'], 2400, 2300); return '#tri'; },
    8: () => { window.CWQ.tab('tab-paste'); const t = '거실 3600x2300\n안방 2400*2300 콤비\n작은방 180cm 120cm\n주방 창은 나중에'; document.querySelector('#paste').value = t; window.CWQ.readPaste(t); document.querySelector('#paste-add').click(); return '#paste-out'; },
    9: () => { window.CWQ.set([]); window.CWQ.commit('말로 적어 창 2곳 넣음', () => { window.CWQ.S.wins.push(...TWO); }); window.CWQ.commit('1. 거실: 색 쥐색', () => { window.CWQ.S.wins[0].color = 'jwi'; }); window.CWQ.commit('2. 안방 지움', () => { window.CWQ.S.wins.splice(1, 1); }); return '#log'; },
    10: () => { try { sessionStorage.setItem('cw.q', JSON.stringify({ wins: [TWO[0], { room: '아이방', w: 1800, h: 1200, kind: 'roll', cordless: false }], ok: false, log: [] })); } catch (e) { /* 창 없이 쪽지를 만든다 */ } window.CWG.fill({ name: '김창문', tel: '010-0000-0000', town: '서울 성동구' }); return '#memo-head'; },
  };
  addEventListener('load', async () => {
    document.body.classList.add('ax-on');
    const bar = document.createElement('div'); bar.id = 'ax-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '기능 시연');
    const p = document.createElement('p'), b = document.createElement('b'); b.textContent = `기능 시연 ${n}/10 · ${AX[n - 1][0]}`; p.append(b, AX[n - 1][2]);
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', '시연 넘기기');
    const link = (t, h) => { const a = document.createElement('a'); a.textContent = t; a.href = h; nav.append(a); };
    if (n > 1) link('이전', to(n - 1)); if (n < 10) link('다음', to(n + 1)); link('시연 끝내기', location.pathname);
    bar.append(p, nav); document.body.append(bar);
    let sel = null; try { sel = await RUN[n](); } catch (e) { console.error(e); }
    let node = sel && document.querySelector(sel);
    if (node) {
      const hd = document.querySelector('#hd').offsetHeight, bh = bar.offsetHeight, fixed = getComputedStyle(node).position === 'fixed';
      const room = innerHeight - hd - bh - 56;
      // 표시할 것이 화면보다 길면 그 안의 첫 덩이를 짚는다
      while (!fixed && node.offsetHeight > room && node.firstElementChild) node = node.firstElementChild;
      node.classList.add('ax-point');
      if (fixed) bar.classList.add('is-top');
      else { const y = node.getBoundingClientRect().top + scrollY - hd - 20; scrollTo(0, Math.max(0, y)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const r = node.getBoundingClientRect(), br = bar.getBoundingClientRect(); if (r.bottom + 12 > br.top) { if (r.top - hd - 12 > bh + 8) bar.classList.add('is-top'); else scrollBy(0, r.bottom + 16 - br.top); } }
    }
    document.body.dataset.ax = node ? 'done' : 'miss';
  });
})();
