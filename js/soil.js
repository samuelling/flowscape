// What a wall offers to a game: the real edges one can go along, the things that have to be gone round, real tops to stand on, and where the light ends.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { thingsOf, signed, Grid } from './things.js';
import { Ground } from './show/ground.js';
const { hypot: hyp, abs, min, max, cos, sin, ceil, round, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const dice = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const ROWS = 360, STEP = .005, HOLD = .034, BESIDE = .0078;   // cells from top to bottom; how far apart the points of an edge are; how far from an edge one still counts as near it, and how far off somebody goes who goes along it

export class Soil {
  // S: the scan, A: the arena, K: its traced lines
  constructor(S, A, K) {
    const asp = this.asp = S.aspect, h = this.h = ROWS, w = this.w = round(ROWS * asp), X = x => ((x + .5) / S.mw - .5) * asp, Y = y => (y + .5) / S.mh - .5; this.S = S;
    // what has to be gone round: things that stand out, and where the light ends
    { const H = 180, W = round(H * asp), { list, block } = thingsOf(S, W, H, K), T = signed(block, W, H), brim = new Grid(A.brim, A.w, A.h, asp), F = new Float32Array(W * H); this.things = list; this.thing = new Grid(T, W, H, asp); this.rimd = new Grid(Float32Array.from(A.brim, v => v / A.h - .008), A.w, A.h, asp); void brim; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) F[y * W + x] = min(T[y * W + x], this.rimd.at(((x + .5) / W - .5) * asp, (y + .5) / H - .5)); this.solid = new Grid(F, W, H, asp); }
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9, lit = 0; for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (A.inside[y * A.w + x]) { const u = ((x + .5) / A.w - .5) * asp, v = (y + .5) / A.h - .5; x0 = min(x0, u); x1 = max(x1, u); y0 = min(y0, v); y1 = max(y1, v); lit++; } this.box = [x0, y0, x1, y1]; this.room = lit / A.h / A.h;
    // the rails: every real edge that is long or clear enough, drawn again in even steps
    this.rails = []; for (const c of K.curves) { if (c.len / S.mh < .075 || c.str < .42) continue; this.lay(c.P.map(p => [X(p[0]), Y(p[1])]), c.closed, min(1, c.str)); }
    let all = 0; for (const r of this.rails) all += r.len; if (all < 1.5) this.trellis(); this.knit();
    const G = this.ground = new Ground(S, K, asp); this.tops = G.perch.map(p => ({ x0: p.x0, x1: p.x1, y: p.y })).sort((a, b) => a.y - b.y);
  }
  at(x, y) { return this.solid.at(x, y); } normal(x, y) { return this.solid.normal(x, y); }
  lay(Q, closed, str, made = false) {
    const P = [Q[0]]; let l = Q[0]; const all = closed ? [...Q, Q[0]] : Q; for (const p of all) { let d = hyp(p[0] - l[0], p[1] - l[1]); while (d >= STEP) { const t = STEP / d; l = [l[0] + (p[0] - l[0]) * t, l[1] + (p[1] - l[1]) * t]; P.push(l); d = hyp(p[0] - l[0], p[1] - l[1]); } } if (closed && P.length > 3 && hyp(P[0][0] - l[0], P[0][1] - l[1]) < STEP * .5) P.pop(); let m = P.length; if (m < 12) return;
    for (let k = 0; k < 3; k++) { const O = P.map(p => p.slice()); for (let i = 0; i < m; i++) { if (!closed && (i === 0 || i === m - 1)) continue; const a = O[(i + m - 1) % m], b = O[i], c = O[(i + 1) % m]; P[i] = [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; } }
    // only where a vine could really go. What runs along the end of the light is no edge
    let from = -1; const put = (a, b, shut) => { if (b - a < 14) return; const R = P.slice(a, b); this.rails.push({ P: R, n: R.length, closed: shut, len: R.length * STEP, str, made }); }, ok = P.map(p => this.rimd.at(p[0], p[1]) > .012); if (ok.every(v => v)) return put(0, m, closed); for (let i = 0; i <= m; i++) { if (i < m && ok[i]) { if (from < 0) from = i; } else if (from >= 0) { put(from, i, false); from = -1; } }
  }
  // a wall with next to nothing on it gets a trellis made of light
  trellis() { const [x0, y0, x1, y1] = this.box, W = x1 - x0, T = y1 - y0; this.bare = true; for (const [x, y, r] of [[.22, .60, .15], [.50, .42, .19], [.78, .62, .15]]) { const cx = x0 + W * x, cy = y0 + T * y, q = r * T, P = []; for (let i = 0; i <= 60; i++) { const a = PI + PI * i / 60; P.push([cx + cos(a) * q, cy + sin(a) * q]); } this.lay([[cx - q, cy + T * .26], ...P, [cx + q, cy + T * .26]], false, 1, true); } for (const [a, b, y] of [[.08, .40, .86], [.60, .92, .86], [.10, .34, .20], [.66, .90, .20]]) this.lay([[x0 + W * a, y0 + T * y], [x0 + W * b, y0 + T * y]], false, 1, true); }
  // for every cell, the piece of rail that is nearest
  knit() {
    const { w, h, asp } = this, n = w * h, who = this.who = new Int32Array(n).fill(-1), D = this.d = new Float32Array(n).fill(9), R = HOLD + .012, r = ceil(R * h); this.from = []; let k = 0; for (const [i, q] of this.rails.entries()) { q.id = i; this.from.push(k); k += q.n; }
    this.rails.forEach((q, i) => q.P.forEach((p, j) => { const cx = (p[0] / asp + .5) * w - .5, cy = (p[1] + .5) * h - .5, bias = q.len < .14 ? .006 : 0; for (let v = max(0, ceil(cy - r)); v <= min(h - 1, cy + r); v++) for (let u = max(0, ceil(cx - r)); u <= min(w - 1, cx + r); u++) { const d = hyp(u - cx, v - cy) / h + bias; if (d < R && d < D[v * w + u]) { D[v * w + u] = d; who[v * w + u] = this.from[i] + j; } } }));
  }
  cell(x, y) { return clamp((y + .5) * this.h | 0, 0, this.h - 1) * this.w + clamp((x / this.asp + .5) * this.w | 0, 0, this.w - 1); }
  // the nearest real edge: which one, how far along, how far off and on which side, and which way it runs there
  rail(x, y) { const k = this.who[this.cell(x, y)]; if (k < 0) return null; let i = 0, b = this.rails.length - 1; while (i < b) { const m = i + b + 1 >> 1; if (this.from[m] <= k) i = m; else b = m - 1; } return this.on(i, k - this.from[i], x, y); }
  on(i, j, x, y) {
    const q = this.rails[i], P = q.P, n = q.n, at = k => q.closed ? P[(k % n + n) % n] : P[clamp(k, 0, n - 1)], g = k => { const p = at(k); return (p[0] - x) ** 2 + (p[1] - y) ** 2; }; let d = g(j); for (let t = 0; t < 40; t++) { const a = g(j - 1), b = g(j + 1); if (a < d && (q.closed || j > 0)) { j--; d = a; } else if (b < d && (q.closed || j < n - 1)) { j++; d = b; } else break; }
    if (q.closed) j = (j % n + n) % n; const a = at(j - 1), b = at(j + 1), l = hyp(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, p = P[j], c = (x - p[0]) * -ty + (y - p[1]) * tx; return { q, i, j, d: abs(c) > 1e-6 && d < STEP * STEP * 1.2 + c * c ? abs(c) : Math.sqrt(d), side: c < 0 ? -1 : 1, tx, ty, end: !q.closed && (j < 1 || j > n - 2) };
  }
  // a place on a rail, so far to one side of it
  beside(q, j, off) { const n = q.n, at = k => q.closed ? q.P[(k % n + n) % n] : q.P[clamp(k, 0, n - 1)], a = at(j - 2), b = at(j + 2), l = hyp(b[0] - a[0], b[1] - a[1]) || 1, p = at(j); return [p[0] - (b[1] - a[1]) / l * off, p[1] + (b[0] - a[0]) / l * off]; }
  // what a leaf that lets go here comes down on: a real top below it, or the end of the light
  floor(x, y, skip = 0) { for (const t of this.tops) if (t.y > y + .012 && x > t.x0 - .004 && x < t.x1 + .004 && skip-- <= 0) return t.y; let v = y; while (v < .5 && this.rimd.at(x, v) > -.004) v += .01; return v + .02; }
  // Places to start from, as far from each other as can be: on real tops, with room to grow
  starts(n, rnd) {
    const C = [], [x0, y0, x1, y1] = this.box, run = (x, y) => { let k = 0; for (const [u, v] of [[0, -1], [.7, -.7], [-.7, -.7], [1, 0], [-1, 0]]) { let d = 0; while (d < .24 && this.at(x + u * d, y + v * d) > .010) d += .012; k += min(d, .24); } return k / 1.2; };
    for (const q of this.rails) for (let j = 6; j < q.n - 6; j += 5) { const a = q.P[j - 5], b = q.P[j + 5], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; if (abs(b[1] - a[1]) / l > .42) continue; const x = q.P[j][0], y = q.P[j][1] - BESIDE; if (this.at(x, y) < .022 || y < y0 + .10) continue; const k = run(x, y); if (k > .45) C.push({ x, y, k: .10 * k + (y - y0) / (y1 - y0) * .05, a: -PI / 2, real: !q.made }); }
    for (let t = 0; t < 700; t++) { const x = mix(x0, x1, rnd()), y = mix(y0, y1, .25 + .72 * rnd()); if (this.at(x, y) > .035 && run(x, y) > .5) C.push({ x, y, k: -.10, a: -PI / 2, real: false }); } if (!C.length) C.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: 0, a: -PI / 2 });
    let best = null; for (let go = 0; go < 14; go++) { const L = [C[rnd() * C.length | 0]]; while (L.length < n) { let b = null, bv = -9; for (const c of C) { let d = 9; for (const o of L) d = min(d, hyp(c.x - o.x, (c.y - o.y) * 1.25)); const v = min(d, .8) + c.k * .8 + rnd() * .03; if (v > bv) { bv = v; b = c; } } L.push(b); } let d = 9, s = 0; for (const a of L) { s += a.k; for (const b of L) if (a !== b) d = min(d, hyp(a.x - b.x, a.y - b.y)); } const v = min(d, .6) + s / n * .9 + rnd() * .04; if (!best || v > best.v) best = { v, L }; }
    const L = best.L; for (let i = L.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L;
  }
}
