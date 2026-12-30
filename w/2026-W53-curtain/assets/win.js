// 창문양복점 — 창 그림. 창 치수 · 다는 것 · 색 · 여닫은 정도를 받아 SVG 를 그린다.
// 빌드(node)와 브라우저가 같은 파일을 쓴다. 사이트의 모든 창 그림이 이 함수 하나에서 나온다.
(function (g) {
  'use strict';
  const INK = '#1b2030', FRAME = '#fbf8f1', TAPE = '#f0c02c', FLOOR = '#e2d8c4';
  const h2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const rgb = (hex) => { const s = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => h2(v + (y[i] - v) * t)).join(''); };
  // 밝게(+) · 어둡게(−)
  const tone = (hex, t) => (t >= 0 ? mix(hex, '#ffffff', t) : mix(hex, '#10131f', -t));
  const lum = (hex) => { const [r, gg, b] = rgb(hex); return (0.299 * r + 0.587 * gg + 0.114 * b) / 255; };
  const f1 = (n) => Math.round(n * 10) / 10;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let seq = 0;

  // 자리 잡기
  function layout(o) {
    const bw = o.bw, bh = o.bh, m = !!o.compact, tapes = o.tapes !== false && !!o.tapes;
    const floorH = o.floor === false ? 0 : (o.floorH != null ? o.floorH : Math.round(clamp(bh * 0.115, 34, 96)));
    const ov = m ? 14 : 30;                                  // 커튼이 창 밖으로 나가는 폭
    const th = m ? 18 : 24;                                  // 줄자 두께
    const padTop = tapes ? (m ? 66 : 104) : (m ? 20 : 30);
    const gutR = tapes ? (m ? 78 : 196) : ov + 12, gutL = ov + (tapes && !m ? 16 : 14);
    const maxW = bw - gutL - gutR, maxH = bh - floorH - padTop - 6;
    const W = Math.max(300, o.W || 2400), H = Math.max(300, o.H || 2300), wall = o.fitWall && H < 1900 ? Math.max(H + 620, 1700) : Math.max(H, 2300);
    const k = Math.min(maxW / W, maxH / wall), w = W * k, h = H * k;
    const x = gutL + (maxW - w) * (o.alignX != null ? o.alignX : 0.5), floorY = bh - floorH;
    const full = H >= 1900, y = floorY - wall * k - (full ? 4 : 0);
    const rodY = y - (m ? 11 : 18);
    const short = !full || !!o.short;
    const curtBottom = short ? Math.min(floorY - 5, y + h + 200 * k) : floorY - (m ? 3 : 5);
    const ty = rodY - (m ? 30 : 42), tx = x + w + ov + (m ? 10 : 24);
    return { bw, bh, m, tapes, floorH, floorY, ov, th, k, W, H, x, y, w, h, full, short, rodY, curtBottom, ty, tx,
      tagW: { cx: x + w / 2, bottom: ty - (m ? 7 : 10) }, tagH: { left: tx + th + (m ? 5 : 14), cy: y + h / 2 } };
  }

  // 주름 잡힌 한 장. x0~x1 사이에 주름 n 개. 아래는 주름마다 둥글게 처진다
  function panel(id, x0, x1, top, bottom, n, col, o) {
    const fw = (x1 - x0) / n, sheer = !!o.sheer, d = clamp(fw * 0.22, 1.2, 5), out = [];
    let edge = `M${f1(x0)} ${f1(top)}H${f1(x1)}V${f1(bottom)}`;
    for (let i = n - 1; i >= 0; i--) edge += `Q${f1(x0 + fw * (i + 0.5))} ${f1(bottom + d * 2)} ${f1(x0 + fw * i)} ${f1(bottom)}`;
    edge += 'Z';
    out.push(`<clipPath id="${id}c"><path d="${edge}"/></clipPath><g clip-path="url(#${id}c)">`);
    for (let i = 0; i < n; i++) out.push(`<rect x="${f1(x0 + fw * i)}" y="${f1(top)}" width="${f1(fw + 0.4)}" height="${f1(bottom - top + d * 2 + 2)}" fill="url(#${o.grad})"/>`);
    if (!sheer) {
      // 머리 띠와 주름을 집은 자리
      const hb = clamp((bottom - top) * 0.03, 5, 12);
      out.push(`<rect x="${f1(x0)}" y="${f1(top)}" width="${f1(x1 - x0)}" height="${f1(hb)}" fill="${tone(col, -0.3)}" opacity=".55"/>`);
      for (let i = 1; i < n && !o.flat; i++) { const px = x0 + fw * i; out.push(`<path d="M${f1(px - fw * 0.16)} ${f1(top)}L${f1(px)} ${f1(top + hb * 2.6)}L${f1(px + fw * 0.16)} ${f1(top)}Z" fill="${tone(col, -0.5)}" opacity=".7"/>`); }
      // 아랫단: 접어 박은 자리의 그늘과 박음질 선
      const hem = clamp((bottom - top) * 0.045, 7, 20);
      let st = `M${f1(x0)} ${f1(bottom - hem)}`;
      for (let i = 0; i < n; i++) st += `Q${f1(x0 + fw * (i + 0.5))} ${f1(bottom - hem + d * 2)} ${f1(x0 + fw * (i + 1))} ${f1(bottom - hem)}`;
      out.push(`<path d="${st}V${f1(bottom + d * 2 + 2)}H${f1(x0)}Z" fill="${tone(col, -0.45)}" opacity=".22"/>`);
      out.push(`<path d="${st}" fill="none" stroke="${tone(col, lum(col) > 0.6 ? -0.35 : 0.42)}" stroke-width="1" stroke-dasharray="3 2.4" opacity=".7"/>`);
    } else {
      // 속커튼: 아랫단에 납줄을 넣은 흰 띠
      const hem = clamp((bottom - top) * 0.02, 4, 8);
      out.push(`<rect x="${f1(x0)}" y="${f1(bottom - hem)}" width="${f1(x1 - x0)}" height="${f1(hem + d * 2 + 2)}" fill="${col}" opacity=".7"/>`);
      out.push(`<rect x="${f1(x0)}" y="${f1(top)}" width="${f1(x1 - x0)}" height="6" fill="${col}" opacity=".75"/>`);
    }
    out.push('</g>');
    out.push(`<path d="${edge}" fill="none" stroke="${INK}" stroke-width="${sheer ? 1 : 1.6}" stroke-opacity="${sheer ? 0.42 : 0.92}" stroke-linejoin="round"/>`);
    return out.join('');
  }

  // 고리: 봉에 걸린 고리와 커튼을 무는 집게
  function rings(x0, x1, n, rodY, top) {
    const fw = (x1 - x0) / n; let s = '';
    for (let i = 0; i < n; i++) { const cx = x0 + fw * (i + 0.5); s += `<ellipse cx="${f1(cx)}" cy="${f1(rodY)}" rx="${f1(clamp(fw * 0.2, 2.2, 4.2))}" ry="${f1(clamp((top - rodY) * 0.9 + 4, 5, 9))}" fill="none" stroke="${INK}" stroke-width="1.5"/>`; }
    return s;
  }

  function defs(id, col, sheerCol) {
    const dark = lum(col) < 0.42;
    const stops = (c, a) => a.map(([p, t]) => `<stop offset="${p}" stop-color="${tone(c, t)}"/>`).join('');
    return `<defs>
<linearGradient id="${id}f">${stops(col, dark ? [[0, -0.42], [0.2, -0.08], [0.46, 0.2], [0.72, 0.02], [1, -0.5]] : [[0, -0.3], [0.2, -0.05], [0.46, 0.16], [0.72, 0], [1, -0.36]])}</linearGradient>
<linearGradient id="${id}s"><stop offset="0" stop-color="${sheerCol}" stop-opacity=".86"/><stop offset=".3" stop-color="${sheerCol}" stop-opacity=".5"/><stop offset=".62" stop-color="${sheerCol}" stop-opacity=".9"/><stop offset="1" stop-color="${tone(sheerCol, -0.16)}" stop-opacity=".62"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf8a"/><stop offset=".55" stop-color="#ffedbb"/><stop offset="1" stop-color="#fff8e6"/></linearGradient>
<linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe796" stop-opacity=".9"/><stop offset="1" stop-color="#ffe796" stop-opacity=".12"/></linearGradient>
<linearGradient id="${id}e"><stop offset="0" stop-color="${INK}" stop-opacity=".26"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(col, 0.22)}"/><stop offset=".6" stop-color="${col}"/><stop offset="1" stop-color="${tone(col, -0.34)}"/></linearGradient>
</defs>`;
  }

  function tape(L, vertical) {
    const { x, y, w, h, th, k, W, H, ty, tx } = L, len = vertical ? h : w, real = vertical ? H : W, n = Math.min(70, Math.floor(real / 100));
    const step = n > 44 ? 2 : 1; let s = '';
    const X = vertical ? tx : x, Y = vertical ? y : ty;
    s += `<g data-p="tape-${vertical ? 'v' : 'h'}"><rect x="${f1(X)}" y="${f1(Y)}" width="${f1(vertical ? th : len)}" height="${f1(vertical ? len : th)}" fill="${TAPE}" stroke="${INK}" stroke-width="2"/>`;
    for (let i = step; i <= n; i += step) {
      const p = i * 100 * k; if (p > len - 2) break; const big = i % 5 === 0, t = th * (big ? 0.62 : 0.32);
      s += vertical ? `<path d="M${f1(X)} ${f1(Y + p)}h${f1(t)}" stroke="${INK}" stroke-width="${big ? 1.6 : 1}"/>` : `<path d="M${f1(X + p)} ${f1(Y)}v${f1(t)}" stroke="${INK}" stroke-width="${big ? 1.6 : 1}"/>`;
    }
    // 줄자 끝의 쇠 고리
    s += vertical ? `<rect x="${f1(X - 3)}" y="${f1(Y - 6)}" width="${f1(th + 6)}" height="6" fill="${INK}"/>` : `<rect x="${f1(X - 6)}" y="${f1(Y - 3)}" width="6" height="${f1(th + 6)}" fill="${INK}"/>`;
    return s + '</g>';
  }

  // 블라인드: 유리 자리(gx · gy · gw · gh)에 그린다. cover 는 내린 정도(0~1)
  function blind(id, kind, col, gx, gy, gw, gh, cover, k) {
    const hgt = Math.max(gh * 0.16, gh * cover), b = gy + hgt; let s = `<g data-p="blind">`;
    if (kind === 'roll') {
      s += `<rect x="${f1(gx)}" y="${f1(gy)}" width="${f1(gw)}" height="${f1(hgt)}" fill="url(#${id}w)" opacity=".96"/>`;
      for (let i = 1; i < 6; i++) s += `<path d="M${f1(gx)} ${f1(gy + hgt * i / 6)}h${f1(gw)}" stroke="${tone(col, -0.3)}" stroke-width=".6" opacity=".25"/>`;
    } else if (kind === 'combi') {
      const bh = clamp(60 * k, 5, 13);
      for (let yy = gy, i = 0; yy < b; yy += bh, i++) s += `<rect x="${f1(gx)}" y="${f1(yy)}" width="${f1(gw)}" height="${f1(Math.min(bh, b - yy))}" fill="${i % 2 ? tone(col, 0.25) : col}" opacity="${i % 2 ? 0.38 : 0.97}"/>`;
    } else if (kind === 'wood') {
      const sh = clamp(50 * k, 5, 12);
      for (let yy = gy; yy < b; yy += sh) s += `<rect x="${f1(gx)}" y="${f1(yy)}" width="${f1(gw)}" height="${f1(Math.min(sh - 1.2, b - yy))}" fill="url(#${id}w)"/>`;
      for (const p of [0.2, 0.8]) s += `<rect x="${f1(gx + gw * p - 1.6)}" y="${f1(gy)}" width="3.2" height="${f1(hgt)}" fill="${tone(col, -0.45)}" opacity=".75"/>`;
    } else {
      const ph = clamp(38 * k, 4, 9);
      s += `<rect x="${f1(gx)}" y="${f1(gy)}" width="${f1(gw)}" height="${f1(hgt)}" fill="${col}" opacity=".97"/>`;
      for (let yy = gy + ph, i = 0; yy < b; yy += ph, i++) s += `<path d="M${f1(gx)} ${f1(yy)}h${f1(gw)}" stroke="${i % 2 ? tone(col, 0.4) : tone(col, -0.32)}" stroke-width="${i % 2 ? 1 : 1.2}"/>`;
    }
    // 아래 막대와 위 상자
    s += `<rect x="${f1(gx - 1)}" y="${f1(b - 2)}" width="${f1(gw + 2)}" height="${f1(clamp(gh * 0.025, 4, 7))}" fill="${tone(col, -0.5)}" stroke="${INK}" stroke-width="1"/>`;
    s += `<rect x="${f1(gx - 3)}" y="${f1(gy - 3)}" width="${f1(gw + 6)}" height="${f1(clamp(gh * 0.05, 7, 12))}" fill="${FRAME}" stroke="${INK}" stroke-width="1.5"/>`;
    if (kind !== 'honey') s += `<path d="M${f1(gx + gw - 5)} ${f1(gy + 6)}v${f1(gh * 0.62)}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="1.5 2.5"/>`;
    return s + '</g>';
  }

  // 장면 하나. { svg, L } 을 돌려준다
  function scene(o) {
    const L = layout(o), id = o.id || 'w' + (++seq), col = o.color || '#27324a', sheerCol = o.sheerColor || '#ffffff';
    const kind = o.kind || 'set', isBlind = ['roll', 'combi', 'wood', 'honey'].indexOf(kind) > -1, open = clamp(o.open == null ? 0.72 : o.open, 0, 1);
    const { x, y, w, h, ov, floorY, floorH, bw, bh, rodY, curtBottom, m } = L;
    const fr = clamp(w * 0.03, 5, 12), gx = x + fr, gy = y + fr, gw = w - fr * 2, gh = h - fr * 2;
    const s = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(bw)} ${f1(bh)}"${o.fluid ? '' : ` width="${f1(bw)}" height="${f1(bh)}"`} aria-hidden="true" focusable="false">`, defs(id, col, sheerCol)];
    // 바닥
    if (floorH && !o.noFloor) s.push(`<rect x="${-200}" y="${f1(floorY)}" width="${f1(bw + 400)}" height="${f1(floorH + 2)}" fill="${FLOOR}"/><path d="M-200 ${f1(floorY)}H${f1(bw + 200)}" stroke="${INK}" stroke-width="2"/>`);
    // 열린 자리: 겉커튼 안쪽 끝 사이
    const span0 = x - ov, span1 = x + w + ov, S = span1 - span0, bunch = clamp(S * 0.16, m ? 16 : 26, S * 0.3);
    const pw = S / 2 + (bunch - S / 2) * open, inL = isBlind ? x : span0 + pw, inR = isBlind ? x + w : span1 - pw;
    const hasDrape = kind === 'set' || kind === 'drape', hasSheer = kind === 'set' || kind === 'sheer';
    const sheerTo = kind === 'set' ? (o.sheerCover == null ? 0.5 : o.sheerCover) : 0;
    // 바닥의 햇빛: 유리가 드러난 만큼만 든다
    if (floorH) {
      const a = Math.max(gx, inL), b = Math.min(gx + gw, inR), light = isBlind ? clamp(open * 0.9 + 0.08, 0, 1) : 1;
      if (b - a > 6) {
        const sk = floorH * 0.95, drop = L.full ? 0 : 0.45, mid = kind === 'set' ? clamp(span0 + 4 + (S - 8) * sheerTo, a, b) : kind === 'sheer' ? a : a;
        const patch = (p, q, op) => (q - p > 3 ? `<path d="M${f1(p)} ${f1(floorY + 2)}H${f1(q)}L${f1(q + sk)} ${f1(bh)}H${f1(p + sk)}Z" fill="url(#${id}u)" opacity="${f1(op * light * (1 - drop))}"/>` : '');
        s.push(`<g data-p="sun">${kind === 'sheer' ? patch(gx, gx + gw, 0.5) + patch(a, b, 0.5) : patch(a, mid, 0.5) + patch(mid, b, 1)}</g>`);
      }
    }
    // 창: 틀 → 유리 → 창살
    s.push(`<g data-p="win"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${FRAME}" stroke="${INK}" stroke-width="2"/>`);
    s.push(`<rect x="${f1(gx)}" y="${f1(gy)}" width="${f1(gw)}" height="${f1(gh)}" fill="url(#${id}g)" stroke="${INK}" stroke-width="1.5"/>`);
    const bars = L.W < 1300 ? 0 : L.W < 3000 ? 1 : L.W < 4300 ? 2 : 3, bt = clamp(fr * 0.7, 3.5, 8);
    for (let i = 0; i <= bars; i++) { const px = gx + gw * i / (bars + 1), pw2 = gw / (bars + 1); s.push(`<path d="M${f1(px + pw2 * 0.16)} ${f1(gy + 1)}l${f1(pw2 * 0.2)} 0L${f1(px + pw2 * 0.1)} ${f1(gy + gh - 1)}l${f1(-pw2 * 0.1)} 0Z" fill="#fff" opacity=".3"/>`); }
    for (let i = 1; i <= bars; i++) s.push(`<rect x="${f1(gx + gw * i / (bars + 1) - bt / 2)}" y="${f1(gy)}" width="${f1(bt)}" height="${f1(gh)}" fill="${FRAME}" stroke="${INK}" stroke-width="1.3"/>`);
    if (L.H >= 1900) s.push(`<rect x="${f1(gx)}" y="${f1(gy + gh * 0.4 - bt / 2)}" width="${f1(gw)}" height="${f1(bt)}" fill="${FRAME}" stroke="${INK}" stroke-width="1.3"/>`);
    if (!L.full) s.push(`<rect x="${f1(x - 7)}" y="${f1(y + h)}" width="${f1(w + 14)}" height="${f1(clamp(h * 0.035, 5, 9))}" fill="${FRAME}" stroke="${INK}" stroke-width="1.5"/>`);
    s.push('</g>');
    if (isBlind) s.push(blind(id, kind, col, gx, gy, gw, gh, 1 - open, L.k));
    else {
      const flat = o.pleat === 'flat', top = rodY + (m ? 4 : 6), nFold = clamp(Math.round(S / 2 / (m ? 15 : 24) * (flat ? 0.55 : 1)), flat ? 3 : 5, 16);
      // 속커튼
      if (hasSheer) {
        s.push('<g data-p="sheer">');
        if (kind === 'sheer') {
          const ns = clamp(Math.round(S / 2 / (m ? 12 : 18)), 6, 20);
          s.push(panel(id + 'a', span0, span0 + pw, top, curtBottom - 3, ns, sheerCol, { sheer: true, grad: id + 's' }));
          s.push(panel(id + 'b', span1 - pw, span1, top, curtBottom - 3, ns, sheerCol, { sheer: true, grad: id + 's' }));
        } else {
          const a = span0 + 4, b = Math.max(a + 10, span0 + 4 + (S - 8) * sheerTo);
          if (sheerTo > 0.02) s.push(panel(id + 'a', a, b, top, curtBottom - 3, clamp(Math.round((b - a) / (m ? 12 : 17)), 4, 40), sheerCol, { sheer: true, grad: id + 's' }));
        }
        s.push('</g>');
      }
      // 겉커튼이 창과 속커튼에 드리우는 그늘
      if (hasDrape) s.push(`<rect x="${f1(inL)}" y="${f1(top)}" width="${f1(clamp(w * 0.05, 8, 20))}" height="${f1(curtBottom - top)}" fill="url(#${id}e)"/><rect x="${f1(inR - clamp(w * 0.05, 8, 20))}" y="${f1(top)}" width="${f1(clamp(w * 0.05, 8, 20))}" height="${f1(curtBottom - top)}" fill="url(#${id}e)" transform="rotate(180 ${f1(inR - clamp(w * 0.05, 8, 20) / 2)} ${f1((top + curtBottom) / 2)})"/>`);
      // 봉
      const rt = m ? 5 : 8, kb = m ? 5 : 8;
      s.push(`<g data-p="rod"><rect x="${f1(span0 - 4)}" y="${f1(rodY - rt / 2)}" width="${f1(S + 8)}" height="${rt}" rx="${rt / 2}" fill="${INK}"/><circle cx="${f1(span0 - 6)}" cy="${f1(rodY)}" r="${kb}" fill="${INK}"/><circle cx="${f1(span1 + 6)}" cy="${f1(rodY)}" r="${kb}" fill="${INK}"/></g>`);
      if (hasDrape) {
        s.push(`<g data-p="drape" data-side="l">${panel(id + 'l', span0, span0 + pw, top, curtBottom, nFold, col, { grad: id + 'f', flat })}${rings(span0, span0 + pw, nFold, rodY, top)}</g>`);
        s.push(`<g data-p="drape" data-side="r">${panel(id + 'r', span1 - pw, span1, top, curtBottom, nFold, col, { grad: id + 'f', flat })}${rings(span1 - pw, span1, nFold, rodY, top)}</g>`);
      }
    }
    if (L.tapes) s.push(tape(L, false), tape(L, true));
    s.push('</svg>');
    L.inL = inL; L.inR = inR; L.span0 = span0; L.span1 = span1;
    return { svg: s.join(''), L };
  }

  // 원단 견본 한 장: 핑킹가위로 자른 가장자리와 올의 결
  function swatch(col, o) {
    o = o || {}; const id = 's' + (++seq), W = 120, H = 150, z = 6, dark = lum(col) < 0.5; let d = `M0 ${z}`;
    for (let xx = 0; xx < W; xx += z * 2) d += `L${xx + z} 0L${Math.min(W, xx + z * 2)} ${z}`;
    d += `V${H - z}`;
    for (let xx = W; xx > 0; xx -= z * 2) d += `L${xx - z} ${H}L${Math.max(0, xx - z * 2)} ${H - z}`;
    d += 'Z';
    const line = dark ? tone(col, 0.22) : tone(col, -0.22), kind = o.kind || 'drape';
    const weave = kind === 'wood' ? `<pattern id="${id}" width="120" height="16" patternUnits="userSpaceOnUse"><rect width="120" height="14.5" fill="${col}"/><rect y="14.5" width="120" height="1.5" fill="${tone(col, -0.45)}"/><path d="M0 4q30 -3 60 0t60 0M0 9q30 3 60 0t60 0" fill="none" stroke="${line}" stroke-width=".7" opacity=".5"/></pattern>`
      : kind === 'combi' ? `<pattern id="${id}" width="120" height="24" patternUnits="userSpaceOnUse"><rect width="120" height="12" fill="${col}"/><rect y="12" width="120" height="12" fill="${tone(col, 0.3)}" opacity=".55"/></pattern>`
      : kind === 'honey' ? `<pattern id="${id}" width="120" height="12" patternUnits="userSpaceOnUse"><rect width="120" height="12" fill="${col}"/><path d="M0 0h120" stroke="${tone(col, -0.3)}" stroke-width="1.2"/><path d="M0 6h120" stroke="${tone(col, 0.4)}" stroke-width="1"/></pattern>`
      : kind === 'sheer' ? `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${col}"/><path d="M0 0h5M0 0v5" stroke="${tone(col, -0.2)}" stroke-width=".7" opacity=".55"/></pattern>`
      : `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${col}"/><path d="M0 1h2M2 3h2" stroke="${line}" stroke-width="1" opacity=".5"/><path d="M1 2v2M3 0v2" stroke="${tone(col, dark ? -0.3 : 0.3)}" stroke-width="1" opacity=".4"/></pattern>`;
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><defs>${weave}</defs><path d="${d}" fill="url(#${id})" stroke="${INK}" stroke-opacity="${dark ? 0 : 0.25}" stroke-width="1"/></svg>`;
  }

  g.CWW = { scene, layout, swatch, tone, mix, lum };
})(typeof globalThis !== 'undefined' ? globalThis : window);
