// 한권공장 — 고른 PDF 에서 쪽수 · 쪽 크기 · 색 · 글꼴만 읽는다. 브라우저 안에서 끝나고 보내는 곳이 없다.
(function (g) {
  'use strict';
  const latin = new TextDecoder('latin1'), MM = 25.4 / 72;
  // 묶어 둔 객체(ObjStm)를 푼다
  async function inflate(bytes) {
    const out = [], ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(), r = ds.readable.getReader();
    w.write(bytes).catch(() => {}); w.close().catch(() => {});
    try { for (;;) { const { done, value } = await r.read(); if (done) break; out.push(latin.decode(value)); } } catch { /* 끝에 붙은 줄바꿈 때문에 나는 오류. 앞부분은 이미 읽었다 */ }
    return out.join('');
  }
  async function packed(bytes, raw) {
    const parts = [];
    for (const m of raw.matchAll(/\/ObjStm\b/g)) {
      const s = raw.indexOf('stream', m.index), e = raw.indexOf('endstream', s); if (s < 0 || e < 0) continue;
      const from = raw[s + 6] === '\r' ? s + 8 : s + 7;
      parts.push(await inflate(bytes.subarray(from, e)));
    }
    return parts.join('\n');
  }
  // step(이름, 결과)를 한 걸음마다 부른다
  async function readPdf(file, step) {
    const bytes = new Uint8Array(await file.arrayBuffer()), raw = latin.decode(bytes);
    if (!raw.slice(0, 1024).includes('%PDF-')) throw new Error('PDF가 아닙니다. 한글과 워드 파일은 PDF로 저장해서 다시 골라 주십시오.');
    if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(raw)) throw new Error('암호가 걸린 PDF입니다. 암호를 풀고 다시 골라 주십시오.');
    const all = raw + '\n' + (await packed(bytes, raw)), size = bytes.length;
    await step('파일 열기', `${file.name}, ${size < 1e6 ? Math.max(1, Math.round(size / 1024)) + 'KB' : (size / 1048576).toFixed(1) + 'MB'}`);
    const leaf = (all.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
    const counts = [...all.matchAll(/<<(?:(?!<<|>>)[^])*?\/Type\s*\/Pages\b(?:(?!<<|>>)[^])*?>>/g)].map((m) => +(m[0].match(/\/Count\s+(\d+)/) || [])[1] || 0);
    const pages = Math.max(0, ...counts) && Math.max(...counts) <= Math.max(leaf, 1) ? Math.max(...counts) : leaf;
    if (!pages) throw new Error('쪽수를 읽지 못했습니다. 다른 이름으로 PDF를 다시 저장해 주십시오.');
    await step('쪽수 세기', `${pages}쪽`);
    const box = (name) => { const m = all.match(new RegExp('/' + name + '\\s*\\[\\s*([-\\d.]+)\\s+([-\\d.]+)\\s+([-\\d.]+)\\s+([-\\d.]+)')); return m ? [(m[3] - m[1]) * MM, (m[4] - m[2]) * MM].map((n) => Math.round(Math.abs(n) * 10) / 10) : null; };
    const media = box('MediaBox'), trim = box('TrimBox');
    await step('크기 재기', media ? `${media[0]} × ${media[1]}mm` : '크기를 읽지 못함');
    const image = /\/Subtype\s*\/Image\b/.test(all), rgb = /\/(DeviceRGB|CalRGB)\b/.test(all) || (/\/ICCBased\b/.test(all) && /\/N\s+3\b/.test(all)), cmyk = /\/DeviceCMYK\b/.test(all);
    const font = /\/BaseFont\b/.test(all), embedded = /\/FontFile[23]?\b/.test(all) || /\/Subtype\s*\/Type3\b/.test(all);
    await step('색과 글꼴 보기', [rgb ? 'RGB' : cmyk ? 'CMYK' : '색 표시 없음', !font ? '글꼴 없음' : embedded ? '글꼴 담김' : '글꼴 안 담김', image ? '그림 있음' : '그림 없음'].join(', '));
    return { name: file.name, pages, media, trim, image, color: rgb ? 'RGB' : cmyk ? 'CMYK' : '', font: !font || embedded };
  }
  // 시연과 시험에 쓰는 작은 PDF. w · h 는 mm
  function samplePdf(name, n, w, h) {
    const pt = (v) => (v / MM).toFixed(2), kids = Array.from({ length: n }, (_, i) => `${i + 4} 0 R`).join(' ');
    const obj = [`<< /Type /Catalog /Pages 2 0 R >>`, `<< /Type /Pages /Count ${n} /Kids [${kids}] >>`, `<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length 3 >>\nstream\nabc\nendstream`];
    for (let i = 0; i < n; i++) obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(w)} ${pt(h)}] /Resources << /XObject << /A 3 0 R >> >> >>`);
    let s = '%PDF-1.4\n'; const at = obj.map((o, i) => { const p = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = s.length;
    s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    return new File([s], name, { type: 'application/pdf' });
  }
  g.PDFREAD = { readPdf, samplePdf };
})(globalThis);
