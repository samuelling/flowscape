// The ship. What really stands on the wall becomes its rooms: a clock, a vase, a cushion, a pane of a window, the panel of a door. Glass tubes join them, laid round everything else that is there, and every room that is large enough gets something to do in it.
// Things that have a name come first. Where too little stands on the wall, the ship has a few rooms of light besides.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { far, soften, pieces } from '../kessler/arena.js';
import { toneOf } from '../carom/table.js';
import { full, outline } from '../js/whole.js';
const { min, max, abs, hypot: hyp, round, floor, ceil, PI, cos, sin, sqrt, atan2 } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const BODY = .0105, TUBE = .0150, LEAST = .0215, MOST = 7, FEW = 4;   // how round a diver is, how wide a tube, the narrowest room; how many rooms there may be, and how many there have to be
const STEP = .006;   // how far apart the points of an outline are

// a set of cells with its box, and how wide it is at its widest
function shape(on, J, w, h) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, sx = 0, sy = 0; for (const j of J) { const x = j % w, y = j / w | 0; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); sx += x; sy += y; } const W = x1 - x0 + 3, H = y1 - y0 + 3, g = new Uint8Array(W * H).fill(1); for (const j of J) g[((j / w | 0) - y0 + 1) * W + j % w - x0 + 1] = 0; const d = far(g, W, H); let m = 0; for (const v of d) m = max(m, v);
  // its heart: of all the places that are nearly as wide as the widest, the one nearest to the middle
  const cx = sx / J.length, cy = sy / J.length; let best = 1e9, hx = cx, hy = cy; for (const j of J) { const x = j % w, y = j / w | 0, v = d[(y - y0 + 1) * W + x - x0 + 1]; if (v < m * .86) continue; const e = hyp(x - cx, y - cy) + (m - v) * 1.5; if (e < best) { best = e; hx = x; hy = y; } }
  return { J, on, r: (m - .5) / h, area: J.length / h / h, box: [x0, y0, x1, y1], hx, hy };
}
const filled = (P, w, h) => { const J = [], m = P.length; let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); } for (let y = max(0, floor(y0)); y <= min(h - 1, y1); y++) { const v = y + .001, q = []; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; if ((a[1] > v) !== (b[1] > v)) q.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } q.sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) for (let x = max(0, ceil(q[i])); x <= min(w - 1, q[i + 1]); x++) J.push(y * w + x); } return J; };

export class Ship {
  // S: the scan, A: the arena, K: its lines, L: how the wall lies (js/lay.js)
  constructor(S, A, K, L) {
    const w = this.w = S.mw, h = this.h = S.mh, n = w * h; this.asp = S.aspect; this.A = A; const lit = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lit[y * w + x] = A.inside[min(A.h - 1, (y + .5) / h * A.h | 0) * A.w + min(A.w - 1, (x + .5) / w * A.w | 0)]; this.lit = lit; this.rim = far(lit.map(v => 1 - v), w, h);
    { let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let j = 0; j < n; j++) if (lit[j]) { x0 = min(x0, j % w); x1 = max(x1, j % w); y0 = min(y0, j / w | 0); y1 = max(y1, j / w | 0); } this.view = [this.X(x0), this.Y(y0), this.X(x1), this.Y(y1)]; }
    this.tone = toneOf(A, S); this.rooms(S, K, L); this.fields(); this.pipes(); this.inner(); this.posts();
  }
  X(x) { return ((x + .5) / this.w - .5) * this.asp; } Y(y) { return (y + .5) / this.h - .5; }
  cell(x, y) { return clamp((y + .5) * this.h | 0, 0, this.h - 1) * this.w + clamp((x / this.asp + .5) * this.w | 0, 0, this.w - 1); }
  // any of the fields below, between its cells
  look(F, x, y) { const { w, h } = this, X = clamp((x / this.asp + .5) * w - .5, 0, w - 1.001), Y = clamp((y + .5) * h - .5, 0, h - 1.001), i = X | 0, j = Y | 0, f = X - i, g = Y - j, k = j * w + i; return (F[k] * (1 - f) + F[k + 1] * f) * (1 - g) + (F[k + w] * (1 - f) + F[k + w + 1] * f) * g; }
  slope(F, x, y) { const e = 1.3 / this.h, a = this.look(F, x + e, y) - this.look(F, x - e, y), b = this.look(F, x, y + e) - this.look(F, x, y - e), m = hyp(a, b) || 1; return [a / m, b / m]; }

  // ---- which things are rooms
  rooms(S, K, L) {
    const { w, h, lit, rim, A, tone } = this, n = w * h, C = [], wrap = J => { const on = new Uint8Array(n), Q = []; for (const j of J) if (rim[j] > 2.2 && !on[j]) { on[j] = 1; Q.push(j); } return [on, Q]; };
    const pale = s => { let t = 0, m = 0; for (let i = 0; i < s.J.length; i += 7) { const j = s.J[i]; t += tone[min(A.h - 1, ((j / w | 0) + .5) / h * A.h | 0) * A.w + min(A.w - 1, (j % w + .5) / w * A.w | 0)]; m++; } return t / (m || 1); };
    const add = (J, kind, more = {}) => { if (J.length < 90) return; let [on, Q] = wrap(J); const p = pieces(on, w, h).L.sort((a, b) => b.length - a.length)[0]; if (!p || p.length < 90) return; if (p.length < Q.length) { on = new Uint8Array(n); for (const j of p) on[j] = 1; Q = p; } const s = shape(on, Q, w, h); if (s.r < LEAST || s.area > .30) return; C.push({ ...s, kind, out: 0, pale: pale(s), ...more }); };
    // what somebody, or Claude, has given a name. A candlestick is too thin to live in, a wall too wide
    for (const t of S.things || []) { if (t.on === false) continue; const M = full(t.mask, n), J = []; for (let j = 0; j < n; j++) if (M[j]) J.push(j); add(J, 0, { name: t.name, what: t.kind, out: .1 }); }
    // whatever a line goes all the way round, and what lies between real edges
    const depth = on => { let a = 0, na = 0, b = 0, nb = 0; const [x0, y0, x1, y1] = on.box; for (let y = max(0, y0 - 12); y < min(h, y1 + 12); y += 2) for (let x = max(0, x0 - 12); x < min(w, x1 + 12); x += 2) { const j = y * w + x; if (!lit[j]) continue; if (on.on[j]) { a += S.surf[j * 4]; na++; } else { b += S.surf[j * 4]; nb++; } } return a / (na || 1) - b / (nb || 1); };
    for (const c of K.curves) { const P = c.P, m = P.length, gap = hyp(P[0][0] - P[m - 1][0], P[0][1] - P[m - 1][1]); if (m < 20 || (!c.closed && gap > c.len * .14)) continue; const J = filled(P, w, h); if (J.length / h / h > .26) continue; const k = C.length; add(J, 1); if (C.length > k) C[k].out = depth(C[k]); }
    { const M = new Map(); for (let j = 0; j < n; j++) { const id = L.cell[j * 4 + 3], r = L.cell[j * 4 + 2]; if (!id || r < LEAST || r > .22 || !lit[j]) continue; if (!M.has(id)) M.set(id, []); M.get(id).push(j); } for (const J of M.values()) { if (J.length / h / h > .15) continue; let e = 0; for (const j of J) if (rim[j] < 3) e++; if (e > sqrt(J.length) * .25) continue; add(J, 2); } }
    // The best first: things with names, things that stand out, pale enough for light to show on, neither tiny nor half the wall, and not all in one place
    const G = [], taken = new Uint8Array(n), ideal = a => { const l = Math.log(a / .030); return Math.exp(-l * l / 2.6); }, worth = c => (c.name ? 1.5 : 0) + (c.kind === 1 ? c.out > .03 ? 1.1 : .5 : 0) + 1.5 * ideal(c.area) + .9 * min(1, c.r / .045) + .8 * min(1, c.pale / .8) - .25 * hyp(this.X(c.hx) / this.asp * 1.4, this.Y(c.hy)); const Q = C.filter(c => c.pale > .16).map(c => ({ c, v: worth(c) }));
    const over = c => { let k = 0; for (const j of c.J) if (taken[j]) k++; return k / c.J.length; };
    while (G.length < MOST && Q.length) {
      let best = -9, at = -1; Q.forEach((q, i) => { let near = 9; for (const g of G) near = min(near, hyp(this.X(q.c.hx) - this.X(g.hx), this.Y(q.c.hy) - this.Y(g.hy))); const v = q.v + (G.length ? .55 * min(1, near / .30) : 0) - (G.length > 4 ? .55 * (G.length - 4) : 0); if (v > best) { best = v; at = i; } }); if (at < 0 || best < (G.length < FEW ? .9 : 1.7)) break; const { c } = Q.splice(at, 1)[0], o = over(c); if (o > .5) continue;
      let s = c; if (o > .002) { const J = c.J.filter(j => !taken[j]), on = new Uint8Array(n); for (const j of J) on[j] = 1; const p = pieces(on, w, h).L.sort((a, b) => b.length - a.length)[0]; if (!p || p.length < c.J.length * .45) continue; const on2 = new Uint8Array(n); for (const j of p) on2[j] = 1; const t = shape(on2, p, w, h); if (t.r < LEAST) continue; s = { ...c, ...t }; }
      // a hair's breadth between two rooms that touch, so that each keeps an outline of its own
      G.push(s); for (const j of s.J) { taken[j] = 1; for (const k of [j - 1, j + 1, j - w, j + w]) if (k >= 0 && k < n) taken[k] = 1; }
    }
    // rooms of light on the bare wall, each in the widest free place that is left
    for (let need = max(FEW - G.length, G.length < 5 && G.reduce((a, g) => a + g.area, 0) < .035 ? 1 : 0); need > 0; need--) {
      const no = new Uint8Array(n); for (let j = 0; j < n; j++) no[j] = !lit[j] || rim[j] < 5 || taken[j] || A.sdf[min(A.h - 1, ((j / w | 0) + .5) / h * A.h | 0) * A.w + min(A.w - 1, (j % w + .5) / w * A.w | 0)] < .004 ? 1 : 0; const d = far(no, w, h); let bj = -1, bv = 0; for (let j = 0; j < n; j++) { const r = d[j] / h; if (r < LEAST * 1.7) continue; const x = this.X(j % w), y = this.Y(j / w | 0); let near = 9; for (const g of G) near = min(near, hyp(this.X(g.hx) - x, this.Y(g.hy) - y)); const v = min(r, .095) / .095 + .7 * Math.exp(-(((near === 9 ? .36 : near) - .36) ** 2) / .03) - .45 * hyp(x / this.asp * 1.5, y); if (v > bv) { bv = v; bj = j; } } if (bj < 0) break;
      const r = min(.066, d[bj] / h - .022) * (G.length % 2 ? 1 : .86), cx = bj % w, cy = bj / w | 0, a = r * h * (G.length % 3 === 1 ? 1.28 : 1), b = r * h * (G.length % 3 === 2 ? 1.18 : 1), J = []; for (let y = floor(cy - b); y <= cy + b; y++) for (let x = floor(cx - a); x <= cx + a; x++) { if (x < 1 || y < 1 || x > w - 2 || y > h - 2 || no[y * w + x]) continue; if ((abs(x - cx) / a) ** 2.6 + (abs(y - cy) / b) ** 2.6 < 1) J.push(y * w + x); } const on = new Uint8Array(n); for (const j of J) on[j] = 1; if (J.length < 60) break; const s = shape(on, J, w, h); G.push({ ...s, kind: 3, out: 0, pale: 1 }); for (const j of J) taken[j] = 1;
    }
    this.R = G.map((g, i) => {
      const U = outline(g.on, w, h), P = U.map(([x, y]) => [((x + .5) / w - .5) * this.asp, (y + .5) / h - .5]), O = ring(P); return { i, name: g.name || '', what: g.what || '', made: g.kind === 3, on: g.on, J: g.J, x: this.X(g.hx), y: this.Y(g.hy), r: g.r, area: g.area, box: [this.X(g.box[0]), this.Y(g.box[1]), this.X(g.box[2]), this.Y(g.box[3])], P: O.P, len: O.len, pale: g.pale };
    });
  }
  // D: how far to the edge of a room, below 0 inside one; who: whose it is. solid: how far to anything that stops a fish or a shot, rooms and other real things
  fields() {
    const { w, h, A, lit } = this, n = w * h, all = new Uint8Array(n), who = this.who = new Uint8Array(n); for (const r of this.R) for (const j of r.J) { all[j] = 1; who[j] = r.i + 1; }
    const inn = far(all.map(v => 1 - v), w, h), out = far(all, w, h), D = new Float32Array(n); for (let j = 0; j < n; j++) D[j] = (all[j] ? .5 - inn[j] : out[j] - .5) / h; this.D = soften(D, w, h, 1, 2);
    // every place knows its nearest room
    { const Q = []; for (let j = 0; j < n; j++) if (who[j]) Q.push(j); for (let i = 0; i < Q.length; i++) { const j = Q[i], x = j % w; for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < n && !who[k]) { who[k] = who[j]; Q.push(k); } } }
    const B = this.block = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x, a = lit[j] ? A.at(this.X(x), this.Y(y)) : .05; B[j] = min(this.D[j], max(a, -.012)); }
  }

  // ---- the tubes
  pipes() {
    const { w, h, R, D, A, lit, rim } = this, W = w >> 1, H = h >> 1, N = W * H, at = j => (j / W | 0) * 2 * w + (j % W) * 2, own = new Int8Array(N).fill(-1), base = new Float32Array(N); for (let j = 0; j < N; j++) { const q = at(j), y = q / w | 0, x = q % w; if (D[q] < 0) own[j] = this.who[q] - 1; const s = A.at(this.X(x), this.Y(y)); base[j] = !lit[q] || rim[q] < TUBE * h * 1.5 ? 900 : 1 + (s < TUBE ? 2.4 : 0) + (s < 0 ? 2.2 : 0) + (D[q] < TUBE * 2.2 && D[q] > 0 ? 1.4 : 0); }
    const taken = new Float32Array(N), go = (from, only) => { // the cheapest ways from a room to the others, or to one of them. Nobody goes through a third
      const cost = new Float32Array(N).fill(1e9), back = new Int32Array(N).fill(-1), B = [], got = new Map(), put = (j, c, b) => { if (c < cost[j]) { cost[j] = c; back[j] = b; (B[c * 2 | 0] ||= []).push(j); } }; for (let j = 0; j < N; j++) if (own[j] === from) put(j, 0, -1);
      for (let c = 0; c < B.length; c++) { const Q = B[c]; if (!Q) continue; for (let i = 0; i < Q.length; i++) { const j = Q[i]; if ((cost[j] * 2 | 0) !== c) continue; const o = own[j]; if (o >= 0 && o !== from) { if (!got.has(o) && (only === undefined || only === o)) { got.set(o, j); if (only !== undefined) return { got, cost, back }; } continue; } const x = j % W; for (const [u, v, k] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41]]) { if (x + u < 0 || x + u >= W) continue; const q = j + v * W + u; if (q < 0 || q >= N) continue; if (own[q] === from) continue; put(q, cost[j] + k * (own[q] >= 0 ? 1 : base[q] + taken[q]), j); } } } return { got, cost, back };
    };
    const E = [], tree = R.map((_, i) => i), top = i => tree[i] === i ? i : top(tree[i]); for (const r of R) { const g = go(r.i); for (const [o, j] of g.got) if (o > r.i) E.push([g.cost[j], r.i, o]); } E.sort((a, b) => a[0] - b[0]); const pick = [], left = [], deg = R.map(() => 0); for (const e of E) { const a = top(e[1]), b = top(e[2]); if (a !== b && e[0] < 800) { tree[a] = b; pick.push(e); deg[e[1]]++; deg[e[2]]++; } else left.push(e); }
    // one or two more, where that saves a long way round: from the ends of the line to somebody near
    const hops = (a, b) => { const d = R.map(() => 99); d[a] = 0; for (let k = 0; k < 9; k++) for (const [, p, q] of pick) { d[p] = min(d[p], d[q] + 1); d[q] = min(d[q], d[p] + 1); } return d[b]; }; for (const e of left) { if (pick.length > R.length || e[0] > 90) break; if (deg[e[1]] > 2 || deg[e[2]] > 2 || hops(e[1], e[2]) < 3) continue; pick.push(e); deg[e[1]]++; deg[e[2]]++; }
    this.T = []; for (const [, a, b] of pick) {
      const g = go(a, b), end = g.got.get(b); let P = []; if (end !== undefined) { for (let j = end; j >= 0; j = g.back[j]) P.push([this.X(j % W * 2), this.Y((j / W | 0) * 2)]); P.reverse(); } else P = [[R[a].x, R[a].y], [R[b].x, R[b].y]];
      // both ends reach into their rooms, far enough for somebody to climb in
      const into = (p, q, room) => { const L = []; let x = p[0], y = p[1]; for (let k = 0; k < 60 && -this.look(D, x, y) < min(TUBE * 1.25, room.r * .92); k++) { const s = this.slope(D, x, y), d = hyp(room.x - x, room.y - y) || 1; x -= (s[0] * .8 - (room.x - x) / d * .4) * .004; y -= (s[1] * .8 - (room.y - y) / d * .4) * .004; L.push([x, y]); } void q; return L; }; const A0 = into(P[0], P[1], R[a]).reverse(), B0 = into(P[P.length - 1], P[P.length - 2], R[b]); P = [...A0, ...P, ...B0];
      for (let t = 0; t < 40; t++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p); const O = evenly(P, .0075); this.T.push({ i: this.T.length, a, b, P: O.P, len: O.len });
      for (const [x, y] of O.P) { const cx = (x / this.asp + .5) * W, cy = (y + .5) * H, r = TUBE * 3.4 * H; for (let v = max(0, cy - r | 0); v <= min(H - 1, cy + r); v++) for (let u = max(0, cx - r | 0); u <= min(W - 1, cx + r); u++) { const d = hyp(u - cx, v - cy); if (d < r) taken[v * W + u] = max(taken[v * W + u], 7 * (1 - d / r)); } }
    }
  }
  // Where a diver can be. I: how far to the nearest inner wall, rooms and tubes together, above 0 inside; td, ts, ti: how far from the middle of a tube, how far along it, and which
  inner() {
    const { w, h, D } = this, n = w * h, td = this.td = new Float32Array(n).fill(9), ts = this.ts = new Float32Array(n), ti = this.ti = new Uint8Array(n), I = this.I = new Float32Array(n), X = w / this.asp; for (const t of this.T) { let s = 0; for (let i = 1; i < t.P.length; i++) { const a = t.P[i - 1], b = t.P[i], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1e-9, r = TUBE * 2.6; for (let v = max(0, (min(a[1], b[1]) - r + .5) * h | 0); v <= min(h - 1, (max(a[1], b[1]) + r + .5) * h); v++) for (let u = max(0, (min(a[0], b[0]) - r) * X + w / 2 | 0); u <= min(w - 1, (max(a[0], b[0]) + r) * X + w / 2); u++) { const px = this.X(u) - a[0], py = this.Y(v) - a[1], k = clamp((px * dx + py * dy) / l / l), d = hyp(px - dx * k, py - dy * k), j = v * w + u; if (d < td[j]) { td[j] = d; ts[j] = s + l * k; ti[j] = t.i + 1; } } s += l; } }
    for (let j = 0; j < n; j++) I[j] = max(-D[j], TUBE - td[j]); this.necks = [];
    // Some rooms are narrow in the middle, a mantelpiece for one. Where a diver would be stuck there is a way just wide enough to squeeze through
    for (let t = 0; t < 16; t++) {
      const p = pieces(Uint8Array.from(I, v => v >= BODY * .82 ? 1 : 0), w, h), L = p.L.map((q, i) => [q.length, i]).filter(q => q[0] > 24).sort((a, b) => b[0] - a[0]); if (L.length < 2) break; const main = L[0][1], other = L[1][1], cost = new Float32Array(n).fill(1e9), back = new Int32Array(n).fill(-1), B = [], put = (j, c, b) => { if (c < cost[j]) { cost[j] = c; back[j] = b; (B[c | 0] ||= []).push(j); } }; for (const j of p.L[other]) put(j, 0, -1); let end = -1;
      for (let c = 0; c < B.length && end < 0; c++) { const Q = B[c]; if (Q) for (let i = 0; i < Q.length; i++) { const j = Q[i]; if ((cost[j] | 0) !== c) continue; if (p.lab[j] === main) { end = j; break; } const x = j % w; for (const [u, v, k] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41]]) { if (x + u < 0 || x + u >= w) continue; const q = j + v * w + u; if (q >= 0 && q < n) put(q, cost[j] + k * (I[q] > .004 ? 1 : I[q] > 0 ? 2.5 : 12), j); } } }
      if (end < 0) break; let P = []; for (let j = end; j >= 0; j = back[j]) P.push([this.X(j % w), this.Y(j / w | 0)]); for (let k = 0; k < 6; k++) P = P.map((q, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * q[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * q[1] + P[i + 1][1]) / 4] : q); this.necks.push(P); const r = BODY * 1.25; for (const [x, y] of P) { const c = this.cell(x, y), X = c % w, Y = c / w | 0, m = ceil(r * h) + 1; for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) { const q = (Y + v) * w + X + u; if (q >= 0 && q < n && X + u >= 0 && X + u < w) I[q] = max(I[q], r - hyp(this.X(X + u) - x, this.Y(Y + v) - y)); } }
    }
    const p = pieces(Uint8Array.from(I, v => v >= BODY * .82 ? 1 : 0), w, h), big = p.L.reduce((a, q) => q.length > a.length ? q : a, []); this.reach = new Uint8Array(n); for (const j of big) this.reach[j] = 1;
  }
  // how far it is to walk to some place inside the ship, from everywhere in it
  walk(x, y) {
    const { w, h, I, reach } = this, n = w * h, F = new Uint16Array(n).fill(65535), B = []; let s = this.cell(x, y); if (!reach[s]) { let best = 1e9; const X = s % w, Y = s / w | 0; for (let v = -30; v <= 30; v++) for (let u = -30; u <= 30; u++) { const q = (Y + v) * w + X + u; if (q >= 0 && q < n && X + u >= 0 && X + u < w && reach[q] && u * u + v * v < best) { best = u * u + v * v; s = q; } } } F[s] = 0; B[0] = [s];
    for (let c = 0; c < B.length; c++) { const Q = B[c]; if (!Q) continue; for (let i = 0; i < Q.length; i++) { const j = Q[i]; if (F[j] !== c) continue; const X = j % w, fast = D_(this, j); for (const [u, v, k] of [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [-1, 1, 7], [1, -1, 7], [-1, -1, 7]]) { if (X + u < 0 || X + u >= w) continue; const q = j + v * w + u; if (q < 0 || q >= n || !reach[q]) continue; const d = c + (fast ? k * .45 : k + (I[q] < BODY * 1.25 ? 2 : 0)) | 0; if (d < F[q]) { F[q] = d; (B[d] ||= []).push(q); } } } B[c] = null; } return F;
  }
  // which way that is from here, and how far
  way(F, x, y) { const { w, h } = this, j = this.cell(x, y), X = j % w, Y = j / w | 0; let b = 65535, bx = 0, by = 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const p = X + u, q = Y + v; if (p < 0 || q < 0 || p >= w || q >= h) continue; const d = F[q * w + p] + hyp(u, v) * .5; if (d < b) { b = d; bx = u; by = v; } } const m = hyp(bx, by); return b > 65000 ? null : m ? [bx / m, by / m, b / 5 / h] : [0, 0, b / 5 / h]; }

  // ---- what there is to do, and where. Two or three guns that between them see as much of the water as can be; then the wheel, the bubble and the torpedoes, each in a room of its own if there are enough
  clear(x, y, dx, dy, most = .6) { let t = .012; for (let k = 0; k < 60 && t < most; k++) { const X = x + dx * t, Y = y + dy * t, d = this.look(this.block, X, Y); if (d < .003 || abs(X) > this.asp / 2 || abs(Y) > .5) return t; t += max(.004, d * .9); } return most; }
  posts() {
    const { R, view } = this, M = [], pts = []; for (let y = view[1]; y <= view[3]; y += .045) for (let x = view[0]; x <= view[2]; x += .045) if (this.look(this.block, x, y) > .02) pts.push([x, y]);
    for (const r of R) { const k = max(1, round(r.P.length / 26)); for (let i = 0; i < r.P.length; i += k) { const [x, y, nx, ny] = r.P[i]; let open = 0; for (let a = -4; a <= 4; a++) { const t = atan2(ny, nx) + a * .30; open += this.clear(x + nx * .006, y + ny * .006, cos(t), sin(t), .5); } open /= 9 * .5; if (open < .16) continue; const see = new Uint8Array(pts.length); let c = 0; pts.forEach(([px, py], q) => { const dx = px - x, dy = py - y, d = hyp(dx, dy); if (d > .75 || (dx * nx + dy * ny) / d < -.30) return; if (this.clear(x + nx * .012, y + ny * .012, dx / d, dy / d, d) >= d - .015) { see[q] = 1; c++; } }); M.push({ r: r.i, x, y, nx, ny, open, see, c, i }); } }
    this.mounts = M; const guns = [], seen = new Float32Array(pts.length), want = R.length > 4 ? 3 : 2; for (let g = 0; g < want; g++) { let best = null, bv = 0; for (const m of M) { let v = 0; for (let q = 0; q < pts.length; q++) if (m.see[q]) v += seen[q] === 0 ? 1 : seen[q] === 1 ? .30 : .08; v *= guns.some(o => o.r === m.r) ? .62 : 1; for (const o of guns) if (hyp(o.x - m.x, o.y - m.y) < .10) v *= .5; v *= .6 + .4 * m.open; if (v > bv) { bv = v; best = m; } } if (!best) break; guns.push(best); for (let q = 0; q < pts.length; q++) if (best.see[q]) seen[q]++; } this.cover = pts.length ? seen.filter(v => v).length / pts.length : 0;
    // seats. As many in a room as it has space for
    const seats = R.map(() => []), space = r => r.area > .085 && r.r > .05 ? 3 : r.area > .020 ? 2 : 1, P = this.P = [], seat = (r, x, y) => { let X = x, Y = y; for (let k = 0; k < 60; k++) { let mx = 0, my = 0; const d = this.look(this.D, X, Y); if (-d < BODY * 1.5 && -d < r.r * .9) { const s = this.slope(this.D, X, Y); mx -= s[0]; my -= s[1]; } for (const q of seats[r.i]) { const e = hyp(X - q[0], Y - q[1]); if (e < .050) { mx += (X - q[0] + .001) / (e + .001) * .8; my += (Y - q[1]) / (e + .001) * .8; } } if (!mx && !my) break; X += mx * .002; Y += my * .002; } seats[r.i].push([X, Y]); return [X, Y]; };
    for (const g of guns) { const r = R[g.r], [x, y] = seat(r, g.x - g.nx * .026, g.y - g.ny * .026); P.push({ kind: 'gun', r: g.r, x, y, mx: g.x, my: g.y, nx: g.nx, ny: g.ny }); }
    const like = { helm: { clock: 1, books: .7, window: .6, furniture: .4, stairs: .3 }, bubble: { mirror: 1, ball: 1, window: .8, picture: .7, cup: .4, cushion: .5 }, torp: { vase: 1, fireplace: 1, lamp: .5, cup: .6, door: .6, tower: .7, candle: .5 } }, mid = [R.reduce((a, r) => a + r.x * r.area, 0) / R.reduce((a, r) => a + r.area, 1e-9), R.reduce((a, r) => a + r.y * r.area, 0) / R.reduce((a, r) => a + r.area, 1e-9)];
    for (const kind of ['helm', 'bubble', 'torp']) { let best = R[0], bv = -99; for (const r of R) { const v = -1.6 * seats[r.i].length - (seats[r.i].length >= space(r) ? 3 : 0) + (like[kind][r.what] || 0) * .9 + (kind === 'helm' ? 1.1 * min(1, r.r / .06) - 1.2 * hyp(r.x - mid[0], r.y - mid[1]) : .5 * min(1, r.r / .05) + .1 * r.i / R.length); if (v > bv) { bv = v; best = r; } } const [x, y] = seat(best, best.x, best.y + (best.r > .04 ? best.r * .25 : 0)), p = { kind, r: best.i, x, y }; if (kind === 'torp') { const m = M.filter(m => m.r === best.i).sort((a, b) => b.open - a.open)[0]; p.mx = m ? m.x : best.x; p.my = m ? m.y : best.box[1]; p.nx = m ? m.nx : 0; p.ny = m ? m.ny : -1; } P.push(p); }
    P.forEach((p, i) => { p.i = i; p.F = this.walk(p.x, p.y); }); this.seats = seats;
    // jets: on the left, on the right and underneath, wherever the hull is free on that side
    this.jets = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([u, v]) => M.filter(m => m.nx * u + m.ny * v > .75 && !guns.some(g => hyp(g.x - m.x, g.y - m.y) < .05)).sort((a, b) => (b.x * u + b.y * v + b.open * .3) - (a.x * u + a.y * v + a.open * .3))[0]).map((m, k) => m && { x: m.x, y: m.y, nx: m.nx, ny: m.ny, k, r: m.r });
  }
}
const D_ = (s, j) => s.td[j] < TUBE && s.D[j] > -TUBE * .6;   // in a tube, and not yet in a room

// a closed outline with a point every STEP: x, y, the way out of it, and how far round it is
function ring(P) {
  let L = 0; const m = P.length, S = [0]; for (let i = 0; i < m; i++) { L += hyp(P[(i + 1) % m][0] - P[i][0], P[(i + 1) % m][1] - P[i][1]); S.push(L); } const n = max(12, round(L / STEP)), O = []; let k = 0; for (let i = 0; i < n; i++) { const s = i / n * L; while (S[k + 1] < s) k++; const f = (s - S[k]) / (S[k + 1] - S[k] || 1), a = P[k % m], b = P[(k + 1) % m]; O.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  let Q = O; for (let t = 0; t < 2; t++) Q = Q.map((p, i) => { const a = Q[(i + n - 1) % n], b = Q[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); let area = 0; for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } const g = area > 0 ? 1 : -1; return { len: L, P: Q.map((p, i) => { const a = Q[(i + n - 2) % n], b = Q[(i + 2) % n], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [p[0], p[1], (b[1] - a[1]) / l * g, -(b[0] - a[0]) / l * g, i / n * L]; }) };
}
// an open line with its points evenly spaced
function evenly(P, step) { let L = 0; const S = [0]; for (let i = 1; i < P.length; i++) { L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); S.push(L); } const n = max(4, round(L / step)), O = []; let k = 0; for (let i = 0; i <= n; i++) { const s = i / n * L; while (k < P.length - 2 && S[k + 1] < s) k++; const f = clamp((s - S[k]) / (S[k + 1] - S[k] || 1)); O.push([P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f]); } return { P: O, len: L }; }
void PI;
