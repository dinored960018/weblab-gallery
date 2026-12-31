/* paper copy: the A4 edition is set off the page before the printer reads it, and taken away afterwards */
const Paper = {
  node: null,
  puzzles(root) {
    const day = (d) => seedOf(d.toISOString().slice(0, 10) + 'calamanco'), y = new Date(today - 864e5), put = (k, h) => { $(`[data-pr=${k}]`, root).innerHTML = h; };
    const su = (a) => a.map((n) => `<span>${n || ''}</span>`).join(''), grid = (x) => Array.from({ length: 25 }, (_, i) => { const r = (i / 5) | 0, c = i % 5; return r % 2 && c % 2 ? '' : r % 2 ? x[6 + c][r] : x[r][c]; });
    const no = { 0: 1, 2: 2, 4: 3, 10: 4, 20: 5 }, xw = (x, open) => grid(x).map((l, i) => (l ? `<span><i>${no[i] || ''}</i>${open ? l : ''}</span>` : '<span class="k"></span>')).join('');
    const a = makeSudoku(day(today)), b = makeSudoku(day(y)), x = XW[WD], n = Math.floor(today / 864e5), T = DATA.typo;
    put('sudoku', su(a.given)); put('sudoku-y', su(b.full)); put('cross', xw(x, false)); put('cross-y', xw(XW[(WD + 6) % 7], true));
    const list = (t, nos, from) => `<div><p class="pr-label">${t}</p><ol>${nos.map((q, i) => `<li><b>${q}</b> ${x[from + i * 2]} (5)</li>`).join('')}</ol></div>`;
    put('clues', list('Across', [1, 4, 5], 1) + list('Down', [1, 2, 3], 7)); put('slip', T[n % T.length].text); put('slip-y', [...new Set(Object.values(T[(n + T.length - 1) % T.length].slips).map((w) => w.replace(/[.,]/g, '')))].join(', ') + '.');
  },
  set() { if (this.node) return; const t = $('template[data-paper]'); if (!t) return; const n = this.node = t.content.firstElementChild.cloneNode(true); for (const d of $$('[data-today]', n)) d.textContent = DATE; this.puzzles(n); H.dataset.paper = ''; D.body.append(n); for (const c of $$('canvas', n)) { c.ht = { t: +c.dataset.t, phase: 0, last: 0, glass: null }; Halftone.paint(c); } },
  clear() { this.node?.remove(); this.node = null; delete H.dataset.paper; },
};
addEventListener('beforeprint', () => Paper.set()); addEventListener('afterprint', () => Paper.clear());
D.addEventListener('click', (e) => { if (!e.target.closest?.('[data-print]')) return; Contents.set(false); Paper.set(); print(); });
