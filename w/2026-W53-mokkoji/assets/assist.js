// 모꼬지찬합 — 도우미 답 규칙. 외부 연결 없음. 이 사이트의 표와 규칙으로만 답한다.
// MKA.answer(질문, { rel }) → { html, steps, refs, acts }
(function (g) {
  'use strict';
  const D = g.MK, C = g.MKC;
  const { esc, won, num, md, hm, M } = C;
  const link = (rel, page, hash) => `${rel}${page ? page + '/' : ''}index.html${hash ? '#' + hash : ''}`;
  const kv = (rows) => `<dl class="a-kv">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const menuIn = (t) => {
    const s = t.replace(/\s/g, '');
    return D.MENUS.find((m) => s.includes(m.name.replace(/\s/g, ''))) ||
      D.MENUS.find((m) => ({ jeyuk: /제육/, dakdari: /닭다리/, dwaeji: /돼지구이|나무도시락/, yubu: /유부/, bibim: /비빔밥/, katsu: /치킨가스덮밥|덮밥.*치킨/, jangeo: /장어/, yeoneo: /연어/, sandwich: /샌드위치/, fruit: /과일/, finger: /한입|버거|브루스케타/, buffet: /뷔페/ }[m.id]).test(s));
  };
  const alIn = (t) => D.ALLERGENS.filter((a) => (a.length === 1 ? new RegExp(`(^|\\s)${a}(\\s|이|가|를|을|,|$)`).test(t) : t.includes(a) || (a === '알류' && /달걀|계란/.test(t)) || (a === '쇠고기' && /소고기/.test(t))));
  const book = (o) => ['apply', '주문서 초안에 넣기', JSON.stringify(o)];

  function optionHtml(n, opts) {
    const miss = [];
    if (!n.qty) miss.push('수량 없음 → 20개');
    if (!n.date) miss.push('날짜 없음 → 가장 빠른 날');
    if (!n.gu) miss.push('배달지 없음 → 성동구');
    if (!n.time) miss.push('시각 없음 → 12:00');
    const chips = n.chips.map(([, v]) => `<span class="chip">${esc(v)}</span>`).join('') + miss.concat(n.miss.map((w) => `못 읽음: ${w}`)).map((v) => `<span class="chip chip-miss">${esc(v)}</span>`).join('');
    const mv = opts.moved ? `<p class="a-warn">${md(opts.moved.from)}: ${esc(opts.moved.why)}. ${md(opts.moved.to)} 기준으로 찾았습니다.</p>` : '';
    return `<div class="chips">${chips}</div>${mv}<ul class="a-opts">${opts.map((o) => `<li><span class="a-lab">${esc(o.label)}</span><b>${esc(M[o.id].name)}</b><span>${md(o.order.date)} · ${num(o.qty)}개 · <b>${won(o.total)}</b></span><span class="a-why">${esc(o.why)}</span></li>`).join('')}</ul>`;
  }

  function answer(q, ctx) {
    const rel = (ctx && ctx.rel) || '';
    const t = String(q || '').trim();
    if (!t) return null;
    const n = C.parse(t), m = menuIn(t), al = alIn(t);

    if (/상담|사람|직원|통화|전화|담당자/.test(t)) return { steps: ['초안 읽기', '요약 쓰기'], html: '<p>주문서 초안을 요약해 상담 요청서에 넣었습니다. 고친 뒤 「요청서 확인」을 누르세요. 전송되지 않습니다.</p>', refs: [], acts: [['handoff', '상담 요청서 열기']] };

    if (/취소|환불|수량\s*변경|수량을?\s*바꾸|줄이/.test(t)) {
      const cat = /뷔페|케이터링|한입/.test(t);
      const rows = D.REFUND.filter((r) => (r.kind === '케이터링') === cat).map((r) => [r.when, r.back]);
      return { steps: ['취소 규칙 확인'], html: `<p>${cat ? '케이터링' : '도시락 · 덮밥 · 간식'} 기준입니다.</p>${kv([...rows, ['수량 변경', '1영업일 전 15:00까지 10% 안에서']])}`, refs: [{ t: '취소와 환불 표', href: link(rel, 'guide', cat ? 'r-cfull' : 'r-full') }], acts: [] };
    }

    if (/마감|언제까지|며칠\s*전|급하|당일/.test(t)) {
      if (n.date) {
        const lv = m ? C.lead(m, n.qty || 0) : n.qty >= 100 ? 3 : 1;
        const cl = C.closed(n.date), dl = C.deadline(n.date, lv), ok = C.canDeliver(n.date, lv);
        return { steps: ['배달일 확인', '휴무 확인', '마감 계산'], html: kv([['배달일', md(n.date)], ['상태', cl ? `<b class="a-warn">휴무 (${esc(cl)})</b>` : ok ? '<b>주문 가능</b>' : '<b class="a-warn">마감 지남</b>'], ['마감', cl ? '-' : `${md(dl)} 15:00`], ['기준', `${m ? esc(m.name) : '도시락'} · ${lv}영업일 전`]]), refs: [{ t: '주문 마감 표', href: link(rel, 'guide', 'dl-' + lv) }], acts: ok ? [['apply', '이 날짜로 초안 만들기', JSON.stringify({ date: n.date })]] : [] };
      }
      return { steps: ['마감 규칙 확인'], html: kv([['도시락 · 덮밥 · 간식', '1영업일 전 15:00'], ['장어덮밥', '2영업일 전 15:00'], ['한입 음식 · 100개 이상', '3영업일 전 15:00'], ['뷔페', '5영업일 전 15:00'], ['가장 빠른 배달', `<b>${md(C.firstDay(1))}</b> (오늘 15:00까지)`]]), refs: [{ t: '주문 마감 표', href: link(rel, 'guide', 'dl-1') }], acts: [] };
    }

    if (n.qty && m && !n.avoid.length) {
      const o = { ...C.blank(), items: { [m.id]: n.qty }, date: n.date || C.firstDay(C.lead(m, n.qty)), time: n.time || 720, gu: n.gu || '성동구' };
      const qt = C.quote(o), warn = C.alerts(o);
      return { steps: ['메뉴 확인', '배달 구역 확인', '마감 확인', '금액 계산'], html: kv([...qt.rows.map((r) => [r.t, won(r.v)]), ['합계', `<b>${won(qt.total)}</b>`], ['배달', `${md(o.date)} ${hm(o.time)}`], ['마감', `${md(qt.deadline)} 15:00`]]) + warn.map((w) => `<p class="a-warn">${esc(w.t)} · ${esc(w.why)}</p>`).join(''), refs: [{ t: `${m.name} 단가`, href: link(rel, 'menu/' + m.id, 'spec') }, { t: `배달비 · ${o.gu}`, href: link(rel, 'delivery', 'zone-' + C.zoneOf(o.gu).id) }], acts: [book({ items: o.items, date: o.date, time: o.time, gu: o.gu })] };
    }

    if (n.qty || (n.chips.length >= 2 && !/배달비|알레르기/.test(t))) {
      const opts = C.options(n);
      if (!opts.length) {
        const rx = C.relax(n);
        return { steps: ['조건 읽기', '메뉴 대조'], html: `<div class="chips">${n.chips.map(([, v]) => `<span class="chip">${esc(v)}</span>`).join('')}</div><p class="a-warn">조건에 맞는 메뉴가 없습니다.</p>${rx.length ? kv(rx.map((r) => [`${r.name} 조건을 빼면`, `${r.n}가지`])) : ''}`, refs: [{ t: '알레르기 표', href: link(rel, 'allergy', 'table') }], acts: [['handoff', '상담 요청서 열기']] };
      }
      const b = opts[0];
      return { steps: ['조건 읽기', '메뉴 대조', '배달 구역 확인', '금액 계산'], html: optionHtml(n, opts), refs: [{ t: '주문 마감 표', href: link(rel, 'guide', 'deadline') }, { t: `배달비 · ${b.order.gu}`, href: link(rel, 'delivery', 'zone-' + C.zoneOf(b.order.gu).id) }, ...(n.avoid.length ? [{ t: '알레르기 표', href: link(rel, 'allergy', 'row-' + b.id) }] : [])], acts: opts.map((o) => ['apply', `${M[o.id].name} 넣기`, JSON.stringify({ items: o.order.items, date: o.order.date, time: o.order.time, gu: o.order.gu, avoid: o.order.avoid, budget: o.order.budget })]) };
    }

    if (n.gu || /배달비|배달\s*구역|배달\s*되|배송/.test(t)) {
      const z = C.zoneOf(n.gu);
      if (z) return { steps: ['배달 구역 확인'], html: kv([['구역', `${esc(n.gu)} (${esc(z.name)})`], ['배달비', won(z.fee)], ['무료 배달', z.free ? `음식값 ${won(z.free)} 이상` : '없음'], ['배달 시각', `${hm(z.from)}~${hm(z.to)}`], ['차로 걸리는 시간', `약 ${z.ride}분`]]), refs: [{ t: `배달 구역 표 · ${z.name}`, href: link(rel, 'delivery', 'zone-' + z.id) }], acts: [['apply', `배달지 ${n.gu} 넣기`, JSON.stringify({ gu: n.gu })]] };
      return { steps: ['배달 구역 확인'], html: kv(D.ZONES.map((x) => [x.name, `${won(x.fee)}${x.free ? ` · ${num(x.free / 10000)}만 원 이상 무료` : ''}`])) + '<p>서울 25개 구와 성남 · 하남 · 구리에 배달합니다.</p>', refs: [{ t: '배달 구역 표', href: link(rel, 'delivery', 'zones') }], acts: [] };
    }

    if (al.length || /알레르기/.test(t)) {
      if (m) return { steps: ['알레르기 표 대조'], html: kv([[m.name, m.al.length ? m.al.map(esc).join(' · ') : '표시 대상 없음'], ...al.map((a) => [a, m.al.includes(a) ? '<b class="a-warn">들어 있음</b>' : '없음'])]) + '<p>한 조리장에서 만들어 다른 재료가 섞일 수 있습니다.</p>', refs: [{ t: `알레르기 표 · ${m.name}`, href: link(rel, 'allergy', 'row-' + m.id) }], acts: [] };
      if (al.length) {
        const free = D.MENUS.filter((x) => !x.al.some((a) => al.includes(a)));
        return { steps: ['알레르기 표 대조'], html: `<p>${al.map(esc).join(' · ')} 없는 메뉴: ${free.length}가지</p>${kv(free.map((x) => [x.name, won(x.price)]))}<p>한 조리장에서 만들어 다른 재료가 섞일 수 있습니다.</p>`, refs: [{ t: '알레르기 표', href: link(rel, 'allergy', 'table') }], acts: [['apply', `${al.join(' · ')} 빼고 주문`, JSON.stringify({ avoid: al })]] };
      }
      return { steps: ['알레르기 표 대조'], html: kv(D.MENUS.map((x) => [x.name, x.al.length ? x.al.map(esc).join(' · ') : '표시 대상 없음'])), refs: [{ t: '알레르기 표', href: link(rel, 'allergy', 'table') }], acts: [] };
    }

    if (m) return { steps: ['메뉴 확인'], html: kv([['단가', won(m.price)], ['최소 수량', `${m.min}개`], ['구성', m.parts.map(esc).join(' · ')], ['열량', `${m.kcal}kcal · ${m.g}g`], ['알레르기', m.al.length ? m.al.map(esc).join(' · ') : '표시 대상 없음'], ['주문 마감', `${m.lead}영업일 전 15:00`]]), refs: [{ t: `${m.name} 상세`, href: link(rel, 'menu/' + m.id, 'spec') }], acts: [['apply', `${m.min}개 초안에 넣기`, JSON.stringify({ items: { [m.id]: m.min } })]] };

    if (/추가|할인|정기|스티커|다회용|계단|승강기|엘리베이터|이른|토요일/.test(t)) return { steps: ['추가 요금 표 확인'], html: kv([...D.FEES.map((f) => [f.name, `${won(f.price)} / ${esc(f.unit)}`]), ...D.DISCOUNTS.map((d) => [d.name, `음식값 ${d.rate}% 할인`])]), refs: [{ t: '추가 요금과 할인 표', href: link(rel, 'guide', /할인|정기/.test(t) ? 'fee-regular' : 'fees') }], acts: [] };
    if (/메뉴|가격|얼마|단가|추천/.test(t)) return { steps: ['메뉴 확인'], html: kv(D.MENUS.map((x) => [x.name, `${won(x.price)} · 최소 ${x.min}개`])), refs: [{ t: '메뉴 전체', href: link(rel, 'menu', 'list') }], acts: [] };
    if (/영업|휴무|쉬는|몇\s*시|위치|주소|어디|주차/.test(t)) return { steps: ['조리장 정보 확인'], html: kv([['영업', esc(D.SITE.hours)], ['휴무', esc(D.SITE.closed)], ['다음 휴무', `${md('2027-01-01')} 신정`], ['주소', esc(D.SITE.addr)]]), refs: [{ t: '조리장 위치', href: link(rel, 'kitchen', 'place') }], acts: [] };
    if (/최소|몇\s*개부터/.test(t)) return { steps: ['최소 수량 확인'], html: kv(D.MENUS.map((x) => [x.name, `${x.min}개`])), refs: [{ t: '메뉴 전체', href: link(rel, 'menu', 'list') }], acts: [] };

    return { steps: [], html: `<p>표에서 찾지 못한 질문입니다. 아래처럼 적으면 답합니다.</p>${kv([['주문', '목요일 12시 강남 40명 돼지고기 빼고'], ['마감', '1월 2일 배달 마감'], ['배달비', '마포 배달비'], ['알레르기', '새우 없는 메뉴']])}`, refs: [], acts: [['handoff', '상담 요청서 열기']] };
  }
  g.MKA = { answer, optionHtml, link };
})(window);
