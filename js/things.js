// The things that stand on a wall: closed shapes that come out of it and that one can go round. A clock, a vase, a cushion; not a whole cupboard, and not the grain of its doors.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { far, soften } from '../kessler/arena.js';
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// S: the scan, w and h: how fine a grid is wanted, K: the lines of the scan. list: each thing with its middle, its size, its outline and how far it stands out; block: 1 in every cell that is inside one
export function thingsOf(S, w, h, K, { most = .066, least = .003, wide = .36, high = .48 } = {}) {
  const asp = S.aspect, u = S.mh / 270, X = x => ((x + .5) / S.mw - .5) * asp, Y = y => (y + .5) / S.mh - .5, block = new Uint8Array(w * h), list = [], lit = (x, y) => x >= 0 && y >= 0 && x < S.mw && y < S.mh && S.mask[y * S.mw + x] > 127; let room = 0; for (let j = 0; j < S.mask.length; j += 3) if (S.mask[j] > 127) room += 3;
  for (const c of K.curves) {
    const P = c.P, m = P.length, gap = hyp(P[0][0] - P[m - 1][0], P[0][1] - P[m - 1][1]); if (m < 20 || (!c.closed && gap > c.len * .2)) continue; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (x1 - x0 > S.mh * wide || y1 - y0 > S.mh * high) continue;
    const cross = y => { const q = []; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; if ((a[1] > y) !== (b[1] > y)) q.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } return q.sort((a, b) => a - b); }, on = new Set(); for (let y = Math.max(0, Math.ceil(y0 - .5)); y <= Math.min(S.mh - 1, y1); y++) { const q = cross(y + .5); for (let i = 0; i + 1 < q.length; i += 2) for (let x = Math.max(0, Math.ceil(q[i] - .5)); x < Math.min(S.mw, q[i + 1] - .5); x++) on.add(y * S.mw + x); }
    let a = 0, na = 0, b = 0, nb = 0; const e = 14 * u; for (let y = Math.max(0, y0 - e | 0); y < Math.min(S.mh, y1 + e); y++) for (let x = Math.max(0, x0 - e | 0); x < Math.min(S.mw, x1 + e); x++) { if (!lit(x, y)) continue; const j = y * S.mw + x; if (on.has(j)) { a += S.surf[j * 4]; na++; } else { b += S.surf[j * 4]; nb++; } } const size = on.size / room, out = a / (na || 1) - b / (nb || 1); if (size < least || size > most || out < .03) continue;
    list.push({ x: X((x0 + x1) / 2), y: Y((y0 + y1) / 2), w: (x1 - x0) / S.mh, h: (y1 - y0) / S.mh, P: P.map(p => [X(p[0]), Y(p[1])]), out }); for (let y = 0; y < h; y++) { const q = cross((y + .5) / h * S.mh); for (let i = 0; i + 1 < q.length; i += 2) for (let x = Math.max(0, Math.ceil(q[i] / S.mw * w - .5)); x < Math.min(w, q[i + 1] / S.mw * w - .5); x++) block[y * w + x] = 1; }
  }
  return { list, block };
}

// how far it is from every cell to the nearest one that is solid, below 0 inside, smooth enough to have a direction everywhere
export function signed(block, w, h) { const n = w * h, a = far(block, w, h), b = far(block.map(v => 1 - v), w, h), o = new Float32Array(n); for (let j = 0; j < n; j++) o[j] = clamp(block[j] ? .5 - b[j] : a[j] - .5, -30, 90) / h; return soften(o, w, h, 1, 3); }

// a grid of numbers as something one can ask at any place, and which way it rises there
export class Grid {
  constructor(F, w, h, asp) { Object.assign(this, { F, w, h, asp }); }
  at(x, y) { const { F, w, h } = this, q = clamp((x / this.asp + .5) * w - .5, 0, w - 1.001), r = clamp((y + .5) * h - .5, 0, h - 1.001), i = q | 0, j = r | 0, a = q - i, b = r - j, k = j * w + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + w] * (1 - a) + F[k + w + 1] * a) * b; }
  normal(x, y) { const e = 1.6 / this.h, a = this.at(x + e, y) - this.at(x - e, y), b = this.at(x, y + e) - this.at(x, y - e), l = hyp(a, b) || 1; return [a / l, b / l]; }
}
