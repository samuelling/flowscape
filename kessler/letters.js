// Letters made of strokes, as the first arcade screens drew them. They are light, so they can be as large as a wall and still be sharp.
// Each stroke is a run of points, two digits a point: across 0..4, down 0..6
const L = {
  A: '06 02 20 42 46|04 44', B: '03 33 42 41 30 00 06 36 45 44 33', C: '41 30 10 01 05 16 36 45', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '41 30 10 01 05 16 36 45 43 23', H: '00 06|40 46|03 43', I: '00 06', J: '30 35 26 16 05', K: '00 06|40 03 46', L: '00 06 46',
  M: '06 00 23 40 46', N: '06 00 46 40', O: '10 30 41 45 36 16 05 01 10', P: '06 00 30 41 42 33 03', Q: '10 30 41 45 36 16 05 01 10|24 46', R: '06 00 30 41 42 33 03|23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05', T: '00 40|20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 23 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  0: '10 30 41 45 36 16 05 01 10', 1: '01 10 16', 2: '01 10 30 41 42 06 46', 3: '01 10 30 41 42 33 13|33 44 45 36 16 05', 4: '36 30 04 44', 5: '40 00 03 33 44 45 36 16 05', 6: '41 30 10 01 05 16 36 45 44 33 03', 7: '00 40 16', 8: '13 02 01 10 30 41 42 33 13 04 05 16 36 45 44 33', 9: '05 16 36 45 41 30 10 01 02 13 43',
  '+': '23 23|13 33|22 24', '-': '13 33', '.': '06 06', ',': '06 07', ':': '02 02|05 05', '!': '00 04|06 06', '?': '01 10 30 41 42 23 24|26 26', '/': '06 40', "'": '00 01', '×': '12 34|32 14', '·': '03 03',
};
const wide = { I: 0, 1: 1, '.': 0, ',': 0, ':': 0, '!': 0, "'": 0, '·': 0, J: 3, ' ': 1.7 };
const G = {}; for (const k in L) G[k] = { w: wide[k] ?? 4, S: L[k].split('|').map(s => s.split(' ').map(p => [+p[0], +p[1]])) }; G[' '] = { w: wide[' '], S: [] };
const up = t => String(t).toUpperCase().replace(/[’‘]/g, "'");
export const lengthOf = (t, gap = 1.7) => { let x = 0; for (const c of up(t)) x += (G[c] || G[' ']).w + gap; return Math.max(0, x - gap); };
// each stroke piece of a line of text: out(x0, y0, x1, y1, how far along the text 0..1). x, y is its middle, size is how tall a letter stands
export function write(t, x, y, size, out, { gap = 1.7, align = .5 } = {}) { const k = size / 6, W = lengthOf(t, gap); let X = x - W * k * align; const x0 = X, Y = y - size / 2; for (const c of up(t)) { const g = G[c] || G[' ']; for (const S of g.S) for (let i = 1; i < S.length; i++) out(X + S[i - 1][0] * k, Y + S[i - 1][1] * k, X + S[i][0] * k, Y + S[i][1] * k, W ? (X - x0) / (W * k) : 0); X += (g.w + gap) * k; } return W * k; }
// words in lines no wider than w letters-units, as few as will do
export function wrap(t, w) { const O = []; let l = ''; for (const q of String(t).split(' ')) { const n = l ? l + ' ' + q : q; if (l && lengthOf(n) > w) { O.push(l); l = q; } else l = n; } if (l) O.push(l); return O; }
// small pictures for what the Warden's crystals can turn into, on the same grid
export const ICONS = {
  fork: '26 23|23 00|23 40|23 20|00 02|00 10|40 42|40 30|20 11|20 31', bank: '05 21 45|45 43|45 34|00 40', needle: '06 40|40 20|40 42|13 13|01 23|23 45', quick: '20 03 23 06|40 23 43 26', wire: '06 14 23 21 40|04 45', ram: '00 23 06|20 43 26', skin: '20 42 44 26 04 02 20|21 33 25 13 21', hunger: '20 42 26 02 20|23 23|00 11|40 31|06 15|46 35', wisp: '22 33 24 13 22|20 20|42 42|44 44|26 26|04 04|02 02', echo: '22 33 24 13 22|10 01 05 16|30 41 45 36',
};
const I = {}; for (const k in ICONS) I[k] = ICONS[k].split('|').map(s => s.split(' ').map(p => [+p[0], +p[1]]));
export function icon(id, x, y, size, out) { const k = size / 6; for (const S of I[id] || []) for (let i = 1; i < S.length; i++) out(x + (S[i - 1][0] - 2) * k, y + (S[i - 1][1] - 3) * k, x + (S[i][0] - 2) * k, y + (S[i][1] - 3) * k, 0); }
