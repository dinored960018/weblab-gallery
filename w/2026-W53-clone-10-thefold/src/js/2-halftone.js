/* Halftone: a tone drawing is sampled on a 45 degree lattice and printed as round dots.
   Black plate at 45 degrees, second plate at 75. v = ink 0..1, r = p*sqrt(v/pi), dot gain 26% at the midtone. */
const G = (v) => { const c = Math.round(255 * (1 - clamp(v))); return `rgb(${c},${c},${c})`; };
const grad = (g, x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, v]) => l.addColorStop(o, G(v))); return l; };
const soft = (g, x, y, rx, ry, v) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const r = g.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, `rgba(0,0,0,${v})`); r.addColorStop(.55, `rgba(0,0,0,${v * .6})`); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
const poly = (g, pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
const disc = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); };
const line = (g, pts, w, v, cap = 'round') => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.strokeStyle = G(v); g.stroke(); };
const rrect = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
const wash = (g, w, h, a, b) => { g.fillStyle = grad(g, 0, 0, w * .3, h, [[0, a], [1, b]]); g.fillRect(0, 0, w, h); };
/* rows of short bars that read as lines of type or cloth */
const bars = (g, x, y, w, h, step, thick, v, seed = 3) => { const r = rng(seed); g.fillStyle = G(v); for (let yy = y; yy < y + h; yy += step) { let xx = x; while (xx < x + w) { const l = Math.min(x + w - xx, step * (1 + r() * 3.4)); g.fillRect(xx, yy, l, thick); xx += l + step * .55; } } };

const PIC = {
  /* a bolt lying on its side: coiled end, checked cloth paid out in front (further with t), a ticket on a string */
  bolt(g, w, h, t, c) {
    const nar = w < 480, u = Math.min(h, w * (nar ? .56 : .66)), ax = w * (nar ? .15 : .2), ay = h * .37, bx = ax + u * .98, by = ay - u * .1, r = u * .235, len = u * lerp(.3, .56, t), sx = u * .17, D0 = nar ? Math.min(h * .5, w * .35) : Math.min(h * .56, w * .3), dx = w * (nar ? .72 : .67);
    if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); disc(g, dx, h * .5, D0, D0, G(1)); } else { wash(g, w, h, .44, .36); disc(g, dx, h * .5, D0, D0, G(.03)); soft(g, (ax + bx) / 2 + sx, ay + r + len * .95, u * .72, u * .16, .8); soft(g, bx + u * .1, by + r * .6, u * .24, u * .36, .62); }
    const P = (k, d) => [lerp(ax, bx, k) + sx * d + Math.sin(d * 5 + k * 2) * u * .012, lerp(ay, by, k) + r * .86 + len * d + Math.sin(k * 9 + d * 2) * u * .014 * d];
    /* sheet */
    const edge = []; for (let k = 0; k <= 1.001; k += .05) edge.push(P(k, 0)); for (let d = 0; d <= 1.001; d += .1) edge.push(P(1, d)); for (let k = 1; k >= -.001; k -= .05) edge.push(P(k, 1)); for (let d = 1; d >= -.001; d -= .1) edge.push(P(0, d));
    poly(g, edge, c ? '#fff' : grad(g, 0, ay + r, sx, ay + r + len, [[0, .62], [.22, .16], [.6, .04], [1, .22]]));
    if (!c) { for (let i = 1; i < 11; i++) { const l = []; for (let d = 0; d <= 1.001; d += .1) l.push(P(i / 11, d)); line(g, l, u * (i % 3 ? .011 : .034), i % 3 ? .62 : .82, 'butt'); } for (let i = 1; i < 12; i++) { const d = i * .09 * .56 / (len / u); if (d > .98) break; const l = []; for (let k = 0; k <= 1.001; k += .05) l.push(P(k, d)); line(g, l, u * (i % 3 ? .011 : .034), i % 3 ? .62 : .82, 'butt'); } line(g, [P(0, 1), P(.25, 1), P(.5, 1), P(.75, 1), P(1, 1)], u * .02, .95); }
    /* roll */
    g.beginPath(); g.moveTo(ax, ay - r); g.lineTo(bx, by - r * .96); g.ellipse(bx, by, r * .42, r * .96, 0, -Math.PI / 2, Math.PI / 2); g.lineTo(ax, ay + r); g.closePath(); g.fillStyle = c ? '#fff' : grad(g, 0, ay - r, 0, ay + r, [[0, .34], [.2, .02], [.5, .14], [.8, .52], [1, .86]]); g.fill();
    if (!c) { g.save(); g.clip(); for (let i = 1; i < 12; i++) { const k = i / 11; g.beginPath(); g.ellipse(lerp(ax, bx, k), lerp(ay, by, k), r * .42, r, 0, -Math.PI / 2, Math.PI / 2); g.lineWidth = u * (i % 3 ? .011 : .034); g.strokeStyle = G(i % 3 ? .62 : .84); g.stroke(); } for (const [d, lw] of [[-.62, .011], [-.3, .034], [.02, .011], [.34, .011], [.64, .034]]) line(g, [[ax + r * .4, ay + r * d], [bx + r * .4, by + r * d]], u * lw, lw > .02 ? .84 : .62); g.restore(); }
    disc(g, ax, ay, r * .5, r * 1.03, c ? '#fff' : G(.04)); if (!c) { for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(ax + i * .6, ay, r * .5 * (1 - i * .125), r * 1.03 * (1 - i * .125), 0, 0, 7); g.lineWidth = u * .013; g.strokeStyle = G(.92); g.stroke(); } disc(g, ax + 4, ay, r * .07, r * .15, G(1)); }
    /* ticket */
    const tw = u * .4, th = u * .2; g.save(); g.translate(lerp(ax, bx, .64), lerp(ay, by, .64) + r * .28); g.rotate(-.1); if (!c) { rrect(g, -tw / 2 + 5, 7, tw, th, 3, 'rgba(0,0,0,.6)'); } rrect(g, -tw / 2, 0, tw, th, 3, '#fff');
    if (!c) { line(g, [[0, -r * 1.1], [0, th * .12]], u * .01, .95); disc(g, 0, th * .13, u * .013, u * .013, G(1)); g.fillStyle = G(1); g.font = `600 ${th * .42}px "Libre Caslon Condensed",serif`; g.textAlign = 'center'; g.fillText('Calamanco', 0, th * .56, tw * .92); g.fillRect(-tw * .4, th * .69, tw * .8, th * .06); g.fillRect(-tw * .4, th * .82, tw * .5, th * .06); } g.restore();
  },
  spool(g, w, h) {
    wash(g, w, h, .3, .4); const u = Math.min(h, w * .6), cy = h * .4, x0 = w * .1, x1 = x0 + u * .86, r = u * .3, e = r * .3;
    soft(g, (x0 + x1) / 2, cy + r * 1.35, u * .62, u * .13, .8);
    const rx = w * .82, ry = h * .5, rr = u * .13; soft(g, rx, ry + rr * 1.6, rr * 2.5, rr, .5);
    /* thread: off the top of the reel, over the roller, down */
    for (const [d, v, lw] of [[u * .02, .75, u * .05], [0, .02, u * .034]]) { g.beginPath(); g.moveTo(x0 + u * .5, cy - r * .74 + d); g.bezierCurveTo(w * .55, cy - r * .7 + d, w * .66, ry - rr * 1.2 + d, rx, ry - rr + d); g.arc(rx + d, ry, rr, -Math.PI / 2, 0); g.lineTo(rx + rr + d, h); g.lineWidth = lw; g.strokeStyle = G(v); g.stroke(); }
    disc(g, rx, ry, rr * .92, rr * .92, grad(g, rx - rr, ry - rr, rx + rr, ry + rr, [[0, .15], [.5, .6], [1, .95]])); disc(g, rx, ry, rr * .22, rr * .22, G(1));
    disc(g, x0, cy, e * 1.15, r * 1.32, G(.85)); disc(g, x0 + u * .05, cy, e * 1.15, r * 1.32, grad(g, 0, cy - r, 0, cy + r, [[0, .15], [.5, .4], [1, .8]]));
    g.beginPath(); g.moveTo(x0 + u * .07, cy - r); g.lineTo(x1, cy - r); g.ellipse(x1, cy, e, r, 0, -Math.PI / 2, Math.PI / 2); g.lineTo(x0 + u * .07, cy + r); g.ellipse(x0 + u * .07, cy, e, r, 0, Math.PI / 2, -Math.PI / 2, true); g.closePath();
    g.fillStyle = grad(g, 0, cy - r, 0, cy + r, [[0, .5], [.22, .05], [.5, .3], [.8, .8], [1, .95]]); g.fill(); g.save(); g.clip();
    for (let i = 0; i < 26; i++) { const x = x0 + u * .06 + i * u * .034; g.beginPath(); g.ellipse(x, cy, e, r, 0, -Math.PI / 2, Math.PI / 2); g.lineWidth = u * .009; g.strokeStyle = 'rgba(0,0,0,.62)'; g.stroke(); } g.restore();
    disc(g, x1 + u * .03, cy, e * 1.15, r * 1.32, G(.9)); disc(g, x1 + u * .07, cy, e * 1.15, r * 1.32, grad(g, 0, cy - r, 0, cy + r, [[0, .02], [.55, .2], [1, .55]])); disc(g, x1 + u * .07, cy, e * .34, r * .36, G(.95));
  },
  chalk(g, w, h, t, c) {
    const u = Math.min(h, w * .6);
    if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else { wash(g, w, h, .1, .2); bars(g, w * .05, h * .14, w * .9, h * .8, h * .15, h * .055, .7, 9);
      g.setLineDash([u * .06, u * .045]); line(g, [[0, h * .92], [w * .35, h * .74], [w, h * .66]], u * .014, .9, 'butt'); g.setLineDash([]); }
    if (c) { g.beginPath(); for (let x = 0; x <= 1; x += .02) g.lineTo(w * (.06 + x * .4), h * (.485 + Math.sin(x * 26) * .012)); g.lineWidth = u * .042; g.strokeStyle = G(.95); g.lineCap = 'round'; g.stroke(); }
    g.save(); g.translate(w * .67, h * .47); g.rotate(-.42); const a = u * .46, b = u * .2;
    if (!c) { g.save(); g.translate(u * .03, u * .07); rrect(g, -a, -b, a * 2, b * 2, b * .55, 'rgba(0,0,0,.6)'); g.restore(); }
    const shape = (y, fill) => { g.beginPath(); g.moveTo(-a, y); g.quadraticCurveTo(-a * .95, y - b * .95, -a * .3, y - b); g.lineTo(a * .6, y - b * .9); g.quadraticCurveTo(a, y - b * .8, a, y); g.quadraticCurveTo(a * .96, y + b * .9, a * .4, y + b); g.lineTo(-a * .6, y + b * .85); g.quadraticCurveTo(-a, y + b * .7, -a, y); g.fillStyle = fill; g.fill(); };
    if (c) { shape(b * .28, G(1)); shape(0, grad(g, -a, -b, a, b, [[0, .5], [.5, .78], [1, 1]])); } else { shape(b * .28, G(.62)); shape(0, grad(g, -a, -b, a, b, [[0, 0], [.6, .1], [1, .42]])); g.strokeStyle = G(.5); g.lineWidth = u * .012; g.beginPath(); g.ellipse(0, 0, a * .55, b * .5, 0, 0, 7); g.stroke(); g.fillStyle = G(.65); g.font = `700 ${b * .5}px "Inter Tight",sans-serif`; g.textAlign = 'center'; g.fillText('H & T', 0, b * .18); }
    g.restore();
  },
  weft(g, w, h) {
    wash(g, w, h, .36, .44); const n = 4, rh = h * .125, gap = h * .095, y0 = h * .1;
    for (let i = 0; i < n; i++) { const y = y0 + i * (rh + gap); soft(g, w / 2, y + rh, w * .55, h * .06, .5); g.fillStyle = G(.12); g.fillRect(w * .045, y, w * .91, rh); for (let x = w * .045, k = 0; x < w * .95; x += rh * .42, k++) { g.fillStyle = grad(g, 0, y, 0, y + rh, k % 2 ? [[0, .9], [.5, .55], [1, .95]] : [[0, .35], [.5, .8], [1, .3]]); g.fillRect(x, y + rh * .08, rh * .34, rh * .84); } }
    for (let i = 0; i < n - 1; i++) { const y = y0 + rh + i * (rh + gap) + gap * .24, out = i === 1 ? w * .4 : 0; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(w * .035 + out, y + gap * .24, w * .93, gap * .5); g.fillStyle = grad(g, 0, y, 0, y + gap * .52, [[0, .16], [.35, 0], [1, .3]]); g.fillRect(w * .03 + out, y, w * .94, gap * .52); }
  },
  shears(g, w, h) {
    wash(g, w, h, .12, .22); bars(g, w * .05, h * .1, w * .9, h * .24, h * .12, h * .045, .5, 5); bars(g, w * .05, h * .74, w * .9, h * .2, h * .12, h * .045, .5, 8);
    g.setLineDash([h * .06, h * .045]); line(g, [[w * .5, h * .52], [w, h * .52]], h * .016, 1, 'butt'); g.setLineDash([]);
    const u = Math.min(h, w * .5) * .98; g.save(); g.translate(w * .44, h * .52);
    const half = (s, sh) => { g.save(); g.rotate(s * .2); if (sh) g.translate(u * .02, u * .055); const f = (v) => (sh ? 'rgba(0,0,0,.42)' : v);
      g.beginPath(); g.moveTo(-u * .08, -s * u * .06); g.lineTo(u * .86, s * u * .02); g.quadraticCurveTo(u * .5, s * u * .09, -u * .08, s * u * .075); g.closePath(); g.fillStyle = f(sh || grad(g, 0, -u * .06, 0, u * .09, [[0, .3], [.45, .5], [1, .92]])); g.fill();
      g.beginPath(); g.moveTo(0, -s * u * .05); g.lineTo(-u * .34, s * u * .19); g.lineTo(-u * .34, s * u * .28); g.lineTo(0, s * u * .07); g.fillStyle = f(G(.9)); g.fill();
      g.beginPath(); g.ellipse(-u * .5, s * u * .33, u * .24, u * .15, s * -.3, 0, 7); g.ellipse(-u * .5, s * u * .33, u * .165, u * .085, s * -.3, 0, 7, true); g.fillStyle = f(sh || grad(g, 0, -u * .3, 0, u * .3, [[0, .7], [.5, 1], [1, .8]])); g.fill('evenodd'); g.restore(); };
    half(1, 1); half(-1, 1); half(1); half(-1); disc(g, 0, 0, u * .035, u * .035, G(.1)); line(g, [[-u * .02, -u * .02], [u * .02, u * .02]], u * .012, .95); g.restore();
  },
  /* loops: t runs 0..1 */
  chain(g, w, h, t, c) {
    const P = [[.13, .3], [.34, .66], [.5, .27], [.7, .68], [.87, .32]].map(([x, y]) => [x * w, y * h]), k = clamp(t * 1.35) * 4, nw = Math.min(w * .15, h * .4), nh = nw * .78; if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else wash(g, w, h, .16, .26);
    const done = Math.floor(k), f = k - done, L = P.slice(0, done + 1); if (done < 4) L.push([lerp(P[done][0], P[done + 1][0], smooth(f)), lerp(P[done][1], P[done + 1][1], smooth(f))]);
    if (c) line(g, L, h * .035, 1);
    P.forEach(([x, y], i) => { if (!c) rrect(g, x - nw / 2 + 3, y - nh / 2 + 5, nw, nh, 2, 'rgba(0,0,0,.5)'); rrect(g, x - nw / 2, y - nh / 2, nw, nh, 2, '#fff'); if (!c) bars(g, x - nw * .38, y - nh * .3, nw * .76, nh * .6, nh * .25, nh * .1, .75, i + 2); if (i <= done) disc(g, x + nw * .42, y - nh * .42, nh * .24, nh * .24, c ? G(1) : '#fff'); });
  },
  tag(g, w, h, t, c) {
    if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else { wash(g, w, h, .08, .18); bars(g, w * .07, h * .16, w * .86, h * .06, h, h * .07, .5, 4); bars(g, w * .07, h * .8, w * .86, h * .06, h, h * .07, .5, 6); }
    const a = clamp(t / .28), b = smooth((t - .38) / .2), z = smooth((t - .9) / .1), lean = b * (1 - z), s = h * .34, cx = w / 2, y = h * .6; g.textAlign = 'center';
    g.save(); g.translate(cx, y); g.transform(1, 0, -.24 * lean, 1, 0, 0); g.font = `400 ${s}px "Instrument Serif",serif`; const tw = g.measureText('seam').width; if (!c) { g.fillStyle = G(1); g.fillText('seam', 0, 0); } g.restore();
    if (c && z < 1) line(g, [[cx - tw / 2, y + h * .09], [cx - tw / 2 + tw * smooth(a) * (1 - b), y + h * .085]], h * .035 * (b < 1 ? 1 : 0), b < 1 ? 1 : 0);
    if (lean > 0) { g.font = `400 ${s * .5}px "IBM Plex Mono",monospace`; g.fillStyle = c ? G(1) : G(.85 * lean); const o = tw / 2 + s * .75 + (1 - lean) * w * .1; g.fillText('<em>', cx - o, y - s * .06); g.fillText('</em>', cx + o, y - s * .06); }
  },
  rows(g, w, h, t, c) {
    const k = smooth(t / .3) * (1 - smooth((t - .68) / .3)), n = 5, rh = h * .098, gap = lerp(h * .012, h * .088, k), H0 = n * rh + (n - 1) * gap; let y = (h - H0) / 2; if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else wash(g, w, h, .06, .14);
    for (let i = 0; i < n; i++) { if (!c) for (let x = w * .1, j = i; x < w * .9; x += rh * .62, j++) { g.fillStyle = G(j % 2 ? .95 : .62); g.fillRect(x, y, rh * .5, rh); } y += rh; if (i < n - 1) { const x = lerp(i % 2 ? w : -w, 0, k); if (c) { g.fillStyle = G(1); g.fillRect(x + w * .04, y + gap * .14, w * .92, gap * .72); } } y += gap; }
  },
  mend(g, w, h, t, c) {
    const k = smooth((t - .08) / .34) * (1 - smooth((t - .72) / .24)), s = Math.min(w * .2, h * .42), ax = w * .27, bx = w * .72, cy = h * .54, up = Math.sin(k * Math.PI) * h * .2; if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else wash(g, w, h, .1, .2);
    const cw = w * .34, ch = h * .74; if (!c) for (const x of [ax, bx]) { rrect(g, x - cw / 2 + 4, h * .17 + 5, cw, ch, 2, 'rgba(0,0,0,.4)'); rrect(g, x - cw / 2, h * .17, cw, ch, 2, G(.08)); for (let i = 1; i < 9; i++) line(g, [[x - cw / 2, h * .17 + ch * i / 9], [x + cw / 2, h * .17 + ch * i / 9]], h * .008, .35); }
    if (!c) { g.fillStyle = G(.95); g.fillRect(ax - s / 2, cy - s / 2, s, s); g.fillRect(bx - s / 2, cy - s / 2, s, s); }
    const x = lerp(ax, bx, k), y = cy - up; if (!c && up > 1) soft(g, x + up * .2, cy + s * .55, s * .7, s * .3, .45); g.fillStyle = c ? G(.95) : '#fff'; g.fillRect(x - s / 2, y - s / 2, s, s);
    if (!c) { g.setLineDash([s * .09, s * .07]); g.strokeStyle = G(.9); g.lineWidth = h * .014; g.strokeRect(x - s * .42, y - s * .42, s * .84, s * .84); g.setLineDash([]); }
  },
  loom(g, w, h, t) {
    wash(g, w, h, .14, .22); const L = w * .12, R = w * .88, half = t * 2 % 1, dir = t < .5 ? 1 : -1, x = dir > 0 ? lerp(L, R, smooth(half)) : lerp(R, L, smooth(half)), fell = h * .56;
    for (let i = 0; i <= 26; i++) { const xx = lerp(L, R, i / 26), up = (i % 2 ? 1 : -1) * dir; line(g, [[xx, 0], [xx, h * .3 + up * h * .03], [xx, fell]], h * .013, .82); }
    g.fillStyle = G(.95); g.fillRect(L - w * .05, h * .1, w * .86, h * .035); g.fillRect(L - w * .05, h * .24, w * .86, h * .035);
    const rows = 7, shift = half * h * .066; for (let r = 0; r < rows; r++) { const y = fell + r * h * .066 + shift; for (let i = 0; i < 26; i++) { g.fillStyle = G((i + r + (dir > 0 ? 0 : 1)) % 2 ? .9 : .3); g.fillRect(lerp(L, R, i / 26), y, (R - L) / 27, h * .05); } }
    line(g, [[dir > 0 ? L : R, fell], [x, h * .44]], h * .016, 1); g.save(); g.translate(x, h * .43); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(3, h * .07, w * .1, h * .05, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-w * .12, 0); g.quadraticCurveTo(0, -h * .13, w * .12, 0); g.quadraticCurveTo(0, h * .13, -w * .12, 0); g.fillStyle = grad(g, 0, -h * .07, 0, h * .07, [[0, .02], [1, .55]]); g.fill(); rrect(g, -w * .05, -h * .028, w * .1, h * .056, h * .02, G(.95)); g.restore();
  },
  tape(g, w, h, t, c) {
    const a = clamp(t / .3), b = clamp((t - .4) / .25), z = 1 - smooth((t - .93) / .07), y = h * .3, th = h * .42; if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } else { wash(g, w, h, .3, .4); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y + 6, w, th); g.fillStyle = grad(g, 0, y, 0, y + th, [[0, .1], [.3, 0], [1, .16]]); g.fillRect(0, y, w, th);
      for (let i = 0; i < 40; i++) { const x = i * w / 28 - w * .02; g.fillStyle = G(.95); g.fillRect(x, y, w * .006, th * (i % 4 ? .18 : .34)); } g.font = `700 ${th * .4}px "Inter Tight",sans-serif`; g.textAlign = 'center'; [12, 13, 41, 15, 16, 17].forEach((n, i) => { g.fillStyle = G(.95); g.fillText(n, w * (.09 + i * .1429 * 1.15), y + th * .82); }); }
    if (c) { const x = w * (.09 + 2 * .1429 * 1.15), s = th * .3; if (a > 0) line(g, [[x - s, y + th * .72], [lerp(x - s, x + s, a), y + th * .66]], h * .05 * z, 1); if (b > 0 && z > 0) { g.save(); g.beginPath(); g.rect(x + s * .4, 0, s * 3 * b, h); g.clip(); g.font = `italic 600 ${h * .3}px "Newsreader Variable",serif`; g.textAlign = 'left'; g.fillStyle = G(z); g.fillText('14', x + s * .8, y - h * .02); g.restore(); } }
  },
  lamp(g, w, h, t, c) {
    const u = h, cx = w * .5, f = Math.sin(t * 44) * .5 + Math.sin(t * 25.13) * .5, by = h * .92, fy = h * .42;
    if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); soft(g, cx, fy, u * (.62 + f * .03), u * (.62 + f * .03), 1); }
    else { g.fillStyle = G(1); g.fillRect(0, 0, w, h); const r = g.createRadialGradient(cx, fy, 0, cx, fy, u * (.7 + f * .03)); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.45, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    { const B = c ? '#fff' : G(.98); rrect(g, cx - u * .2, by - u * .06, u * .4, u * .06, 3, B); g.beginPath(); g.moveTo(cx - u * .15, by - u * .05); g.quadraticCurveTo(cx - u * .24, by - u * .2, cx - u * .06, by - u * .26); g.lineTo(cx + u * .06, by - u * .26); g.quadraticCurveTo(cx + u * .24, by - u * .2, cx + u * .15, by - u * .05); g.fillStyle = B; g.fill(); g.fillRect(cx - u * .035, by - u * .32, u * .07, u * .07);
      g.beginPath(); g.moveTo(cx - u * .08, by - u * .3); g.bezierCurveTo(cx - u * .25, fy + u * .02, cx - u * .07, fy - u * .12, cx - u * .07, h * .06); g.moveTo(cx + u * .08, by - u * .3); g.bezierCurveTo(cx + u * .25, fy + u * .02, cx + u * .07, fy - u * .12, cx + u * .07, h * .06); g.lineWidth = u * .016; g.strokeStyle = B; g.stroke(); }
    const s = f * u * .02, fh = u * (.2 + f * .016); g.beginPath(); g.moveTo(cx, fy + u * .17); g.quadraticCurveTo(cx - u * .075, fy + u * .08, cx + s, fy + u * .17 - fh); g.quadraticCurveTo(cx + u * .075, fy + u * .08, cx, fy + u * .17); g.fillStyle = c ? G(.55) : '#fff'; g.fill();
  },
  button(g, w, h, t) {
    wash(g, w, h, .22, .16); for (let i = 0; i < 4; i++) line(g, [[0, h * (.79 + i * .07)], [w, h * (.79 + i * .07)]], h * .012, .6); const r = h * .31, k = .5 - .5 * Math.cos(t * Math.PI * 2), x = lerp(w * .24, w * .76, k), y = h * .77 - r, a = (x - w * .24) / r;
    soft(g, x + r * .1, h * .79, r * 1.15, r * .22, .8); disc(g, x + r * .1, y, r, r, G(.95)); disc(g, x, y, r, r, grad(g, x - r, y - r, x + r, y + r, [[0, .02], [.6, .32], [1, .75]])); g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.lineWidth = r * .08; g.strokeStyle = G(.68); g.stroke();
    for (let i = 0; i < 4; i++) { const b = a + i * Math.PI / 2 + .78; disc(g, x + Math.cos(b) * r * .3, y + Math.sin(b) * r * .3, r * .12, r * .12, G(1)); } line(g, [[x + Math.cos(a + .78) * r * .3, y + Math.sin(a + .78) * r * .3], [x - Math.cos(a + .78) * r * .3, y - Math.sin(a + .78) * r * .3]], r * .07, .95);
  },
  iron(g, w, h, t, c) {
    const k = .5 - .5 * Math.cos(t * Math.PI * 2), x = lerp(w * .16, w * .5, k), y = h * .76, u = Math.min(h * .95, w * .5); if (c) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = G(.95); g.fillRect(0, y, w, h); } else { wash(g, w, h, .1, .06); g.fillStyle = G(.12); g.fillRect(0, y, w, h); for (let i = 0; i < 30; i++) line(g, [[i * w / 28, y], [i * w / 28 - h * .1, h]], h * .01, .5); }
    const S = [[x, y], [x + u * .78, y], [x + u * .5, y - u * .27], [x + u * .02, y - u * .3]];
    if (c) { poly(g, S, '#fff'); return; } soft(g, x + u * .4, y + h * .03, u * .5, h * .07, .8); poly(g, S, grad(g, 0, y - u * .3, 0, y, [[0, .4], [.4, .85], [1, 1]])); g.fillStyle = G(.1); g.fillRect(x, y - h * .035, u * .76, h * .035);
    g.beginPath(); g.moveTo(x + u * .08, y - u * .28); g.bezierCurveTo(x - u * .06, y - u * .62, x + u * .5, y - u * .64, x + u * .46, y - u * .28); g.lineWidth = u * .07; g.strokeStyle = G(.95); g.stroke();
    for (let i = 0; i < 6; i++) { const p = (t * 3 + i / 6) % 1; g.beginPath(); g.arc(x + u * (.8 + p * .35) + Math.sin(p * 7 + i) * 5, y - p * h * .55, h * (.03 + p * .1), 0, 7); g.fillStyle = `rgba(0,0,0,${.32 * (1 - p)})`; g.fill(); }
  },
  ramp(g, w, h) { g.fillStyle = grad(g, 0, 0, w, 0, [[0, 0], [1, 1]]); g.fillRect(0, 0, w, h); },
};
PIC.rampflat = PIC.ramp;

const Halftone = {
  all: new Set(), a: D.createElement('canvas'), b: D.createElement('canvas'),
  add(root) { for (const c of $$('canvas[data-ht]', root)) { if (c.ht) continue; c.ht = { t: c.dataset.ht === 'bolt' ? 0 : .5, phase: 0, last: 0, glass: null }; this.all.add(c); const box = c.parentElement;
    if (fine.matches) { box.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.ht.glass = [e.clientX - r.left, e.clientY - r.top]; c.ht.dirty = true; }); box.addEventListener('pointerleave', () => { c.ht.glass = null; c.ht.dirty = true; }); } } },
  drop(root) { for (const c of $$('canvas[data-ht]', root)) this.all.delete(c); },
  tone(cv, k, w, h, t, colour) { const s = Math.min(.75, 700 / w); cv.width = Math.max(2, Math.round(w * s)); cv.height = Math.max(2, Math.round(h * s)); const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(s, 0, 0, s, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); PIC[k](g, w, h, t, colour); return { d: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height, s }; },
  dots(g, tone, w, h, p, ang, ink, gain, clip) {
    const ca = Math.cos(ang), sa = Math.sin(ang), R = Math.hypot(w, h) / 2 + p, n = Math.ceil(R / p), cx = w / 2, cy = h / 2, { d, W, H: T, s } = tone; g.fillStyle = ink; g.beginPath();
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = cx + (i * ca - j * sa) * p, y = cy + (i * sa + j * ca) * p; if (x < -p || y < -p || x > w + p || y > h + p) continue; if (clip && Math.hypot(x - clip[0], y - clip[1]) > clip[2] + p) continue;
      const q = (clamp(Math.round(y * s), 0, T - 1) * W + clamp(Math.round(x * s), 0, W - 1)) * 4; let v = 1 - d[q] / 255; if (gain) v += 1.04 * v * (1 - v) * .62; if (v < .012) continue; const r = Math.min(.72 * p, p * Math.sqrt(v / Math.PI)); g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.283); }
    g.fill();
  },
  paint(c) {
    const w = c.clientWidth || c.offsetWidth, h = c.clientHeight; if (!w || !h) return false; const q = +c.dataset.q || Math.min(2, devicePixelRatio || 1), k = c.dataset.ht, H0 = c.ht; if (c.width !== Math.round(w * q) || c.height !== Math.round(h * q)) { c.width = Math.round(w * q); c.height = Math.round(h * q); }
    const g = c.getContext('2d'), p = +(c.dataset.pitch || 6), cs = getComputedStyle(c), over = cs.getPropertyValue('--over').trim() || 'multiply', ink = c.closest('.bx--ink,.pr-box--ink') ? cs.getPropertyValue('--paper') : cs.getPropertyValue('--soft'), gain = k !== 'rampflat';
    /* on the black obituary box the plate is reversed: paper dots where the tone is light */
    const inv = !!c.closest('.bx--ink,.pr-box--ink'), t = H0.t, B = this.tone(this.a, k, w, h, t, false), col = c.dataset.duo && cs.getPropertyValue('--' + c.dataset.duo), C = col && this.tone(this.b, k, w, h, t, true); if (inv) for (let i = 0; i < B.d.length; i += 4) B.d[i] = 255 - B.d[i];
    const print = (pp, clip) => { if (C) { g.globalCompositeOperation = 'source-over'; this.dots(g, C, w, h, pp, 75 * rad, col, gain, clip); } g.globalCompositeOperation = C && !inv ? over : 'source-over'; if (!inv || !C) this.dots(g, B, w, h, pp, 45 * rad, ink, gain, clip); g.globalCompositeOperation = 'source-over'; };
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h); print(p);
    if (H0.glass) { const [x, y] = H0.glass, r = Math.min(76, h * .42); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.clearRect(0, 0, w, h); print(3, [x, y, r]); g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 2; g.strokeStyle = css('--ink'); g.stroke(); }
    H0.w = w; H0.h = h; H0.dirty = false; H0.done = true; return true;
  },
  force(root) { for (const c of $$('canvas[data-ht]', root)) if (c.ht && !c.ht.done) this.paint(c); },
  tick(t) { const off = still(); let spent = 0; for (const c of this.all) { const s = c.ht, r = c.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > innerHeight + 300) continue;
      if (c.dataset.loop && !off && !H.dataset.loom) { if (!s.glass && t - s.last > 80) { s.phase += Math.min(.2, (t - (s.last || t)) / 1000) / +c.dataset.loop; s.t = s.phase % 1; s.last = t; s.dirty = true; } } else if (c.dataset.loop && off && s.t !== .62) { s.t = .62; s.dirty = true; }
      if (c.dataset.ht === 'bolt') { const want = off ? .55 : Math.round(clamp((innerHeight * .9 - r.top) / (innerHeight * .9 + r.height * .2)) * 60) / 60; if (want !== s.t) { s.t = want; s.dirty = true; } }
      if (!s.done || s.dirty || s.w !== c.clientWidth || s.h !== c.clientHeight) { if (spent > 3) continue; if (this.paint(c)) spent++; } } },
};
addEventListener('edition', () => Halftone.all.forEach((c) => { c.ht.dirty = true; c.ht.done = false; }));
D.fonts?.ready.then(() => Halftone.all.forEach((c) => { c.ht.dirty = true; }));
ticks.add((dt, t) => Halftone.tick(t));
