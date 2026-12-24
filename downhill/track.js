// Downhill: a marble run that hangs on a real wall. Real ledges, roofs, handrails and the rims of real things are the track wherever they can be; bars of light, like those of a xylophone, lead from one to the next.
// No picture and no sound in here. Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { Soil, dice } from '../js/soil.js';
import { signed, Grid } from '../js/things.js';
export { Soil, dice };
const { hypot: hyp, abs, min, max, sqrt, cos, sin, sign, round, floor, ceil, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const RAD = .0155, HEAD = .068, ARC = .058, COL = .0125, BAR = .0345;   // how large a marble is; how much air there has to be over a track; how far a turn sticks out; how wide a column of the plan; from one bar to the next

// ---- real edges with something to stand on, as lines from left to right
export function ledges(R) {
  const G = R.ground, S = G.G, out = [], ok = (x, y) => R.rimd.at(x, y - RAD * 2) > .006 && R.rimd.at(x, y) > .004 && R.solid.at(x, y - RAD - .002) > RAD * .7; for (const p of G.perch) {
    const r = G.runs[p.q]; if (r.made) continue; const n = max(2, ceil((p.x1 - p.x0) / .01)), Y = []; for (let i = 0; i <= n; i++) { const x = mix(p.x0, p.x1, i / n); let y = 9; for (let k = r.from; k < r.to; k++) { const g = k * 8, a = S[g], b = S[g + 2]; if (S[g + 5] > -.70 || x < min(a, b) - 1e-6 || x > max(a, b) + 1e-6) continue; y = min(y, abs(b - a) < 1e-6 ? S[g + 1] : mix(S[g + 1], S[g + 3], (x - a) / (b - a))); } Y.push([x, y]); }
    let L = []; const end = () => { if (L.length > 6) { for (let k = 0; k < 2; k++) { let a = L[0][1]; for (let i = 1; i < L.length - 1; i++) { const b = L[i][1]; L[i][1] = (a + 2 * b + L[i + 1][1]) / 4; a = b; } } out.push({ P: L, real: true }); } L = []; }; for (const q of Y) { if (q[1] > 1 || !ok(q[0], q[1]) || (L.length && abs(q[1] - L.at(-1)[1]) > .016)) end(); if (q[1] < 1 && ok(q[0], q[1])) L.push(q); } end(); }
  // two that go on from each other are one
  out.sort((a, b) => a.P[0][0] - b.P[0][0]); for (let i = 0; i < out.length; i++) for (let j = 0; j < out.length; j++) { if (i === j) continue; const a = out[i].P.at(-1), b = out[j].P[0]; if (b[0] > a[0] && b[0] - a[0] < .035 && abs(b[1] - a[1]) < .010) { out[i].P = [...out[i].P, ...out[j].P]; out.splice(j, 1); if (j < i) i--; j = -1; } }
  return out.map((L, i) => ({ ...L, i, x0: L.P[0][0], x1: L.P.at(-1)[0], len: L.P.at(-1)[0] - L.P[0][0], rise: { 1: climb(L.P), [-1]: climb(L.P.slice().reverse()) } })).filter(L => L.len > .08);
}
// how far up it goes somewhere, on a way that should lead down
const climb = P => { let low = -9, c = 0; for (const p of P) { low = max(low, p[1]); c = max(c, low - p[1]); } return c; };
export const yOn = (P, x) => { const f = P[0][0] < P.at(-1)[0]; let a = 0, b = P.length - 1; while (b - a > 1) { const m = a + b >> 1; if ((P[m][0] < x) === f) a = m; else b = m; } const u = P[a], v = P[b]; return abs(v[0] - u[0]) < 1e-9 ? u[1] : mix(u[1], v[1], clamp((x - u[0]) / (v[0] - u[0]))); };
const lengthOf = P => { let l = 0; for (let i = 1; i < P.length; i++) l += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };

// ---- where the light is. Shadows inside it are part of the hull: one can roll through the dark for a moment, but nothing is hung there
function hullOf(R) {
  const h = 180, w = round(h * R.asp), out = new Uint8Array(w * h).fill(1), lit = new Uint8Array(w * h), X = i => ((i + .5) / w - .5) * R.asp, Y = j => (j + .5) / h - .5; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) lit[j * w + i] = R.rimd.at(X(i), Y(j)) > 0 ? 1 : 0; const r0 = new Int16Array(h).fill(999), r1 = new Int16Array(h).fill(-1), c0 = new Int16Array(w).fill(999), c1 = new Int16Array(w).fill(-1); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (lit[j * w + i]) { r0[j] = min(r0[j], i); r1[j] = max(r1[j], i); c0[i] = min(c0[i], j); c1[i] = max(c1[i], j); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (i >= r0[j] && i <= r1[j] && j >= c0[i] && j <= c1[i]) out[j * w + i] = 0; return new Grid(signed(out, w, h), w, h, R.asp);
}
// column by column: from where to where one could go up and down without leaving it, and how much of that is lit
function columns(R, hull) { const n = ceil(R.asp / COL), top = new Float32Array(n), bot = new Float32Array(n), lit = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i + .5) * COL - R.asp / 2; let a = 9, b = -9, on = 0, k = 0; for (let y = -.5; y <= .5; y += .005) { if (hull.at(x, y) < .006) continue; a = min(a, y); b = max(b, y); k++; if (R.rimd.at(x, y) > .004) on++; } top[i] = a; bot[i] = b; lit[i] = k ? on / k : 0; } return { n, top, bot, lit, at: x => clamp(floor((x + R.asp / 2) / COL), 0, n - 1) }; }

// What is common to all runs on one wall
export function site(R, A) {
  const hull = hullOf(R), C = columns(R, hull), L = ledges(R); let deep = 0; for (let i = 0; i < C.n; i++) deep = max(deep, C.bot[i] - C.top[i]); const tall = x => { const i = C.at(x); return C.bot[i] - C.top[i]; }, need = deep * .84, X = i => (i + .5) * COL - R.asp / 2; let a = 0, b = C.n - 1; const no = i => C.bot[i] - C.top[i] < need || C.lit[i] < .84; while (a < b && no(a)) a++; while (b > a && no(b)) b--;
  // the lift goes up at one side, or up the corner of the room, or up a long upright edge in the middle
  const lifts = [{ x: X(a) + .026, e: 1 }, { x: X(b) - .026, e: -1 }]; for (const f of A?.folds || []) if (f.tall) { const p = f.a[1] < f.b[1] ? [f.a, f.b] : [f.b, f.a]; lifts.push({ fold: p, x: (p[0][0] + p[1][0]) / 2, e: 0, real: true }); }
  for (const q of R.rails) { if (q.closed) continue; const u = q.P[0], v = q.P.at(-1), x = (u[0] + v[0]) / 2; if (abs(v[1] - u[1]) > deep * .62 && abs(v[0] - u[0]) < .10 && abs(x - (X(a) + X(b)) / 2) < .22 && tall(x) > need) lifts.push({ x, e: 0, real: true }); }
  const clear = x => { const i = C.at(x); let d = 9; for (let y = C.top[i]; y < C.bot[i]; y += .02) d = min(d, R.thing.at(x, y)); return C.lit[i] > .84 && d > .02 && tall(x) > need; }; for (let i = lifts.length - 1; i > 1; i--) if (!lifts[i].fold && !clear(lifts[i].x)) lifts.splice(i, 1);
  if (X(b) - X(a) > 1.15 && !lifts.some(l => l.fold)) for (const f of [.5, .46, .54, .42, .58, .38, .62, .34, .66]) { const x = mix(X(a), X(b), f); if (clear(x)) { lifts.push({ x, e: 0 }); break; } } const T = R.thing, solid = { at: (x, y) => min(T.at(x, y), hull.at(x, y)), normal: (x, y) => T.at(x, y) < hull.at(x, y) ? T.normal(x, y) : hull.normal(x, y) }; return { R, A, C, L, hull, solid, lifts, x0: X(a), x1: X(b), X, box: R.box };
}

// ---- one way down
class Way {
  constructor(st, lift, e, rnd) { Object.assign(this, { st, R: st.R, C: st.C, e, rnd, P: [], occ: new Map(), used: new Set(), real: 0, len: 0, loops: 0, falls: 0 }); const w = .02; this.shaft = lift.x; this.lo = e > 0 ? lift.x + w : lift.far0; this.hi = e > 0 ? lift.far1 : lift.x - w; this.gut = lift.gut; }
  mark(P) { let was = null; for (const p of P) { const n = was ? ceil(abs(p[0] - was[0]) / COL * 1.5) + 1 : 1; for (let i = 1; i <= n; i++) { const x = was ? mix(was[0], p[0], i / n) : p[0], y = was ? mix(was[1], p[1], i / n) : p[1], c = this.C.at(x), L = this.occ.get(c); if (L) L.push(y); else this.occ.set(c, [y]); } was = p; } }
  // room for a marble to roll there, and nothing of the track too near above or below
  fits(x, y, gap = HEAD) { if (x < this.lo || x > this.hi || y > this.gut(x) - .062 || (abs(x - this.shaft) < .058 && this.P.length > 0)) return 0; const { R } = this; if (this.st.hull.at(x, y) < .010 || this.st.hull.at(x, y - RAD * 2) < .006) return 0; const L = this.occ.get(this.C.at(x)); if (L) for (const v of L) if (abs(v - y) < gap) return 0; if (R.thing.at(x, y - RAD) < RAD * .97) return -1; return R.rimd.at(x, y - RAD * .5) < .004 ? 2 : 1; }
  // a straight piece of light, as far as it goes. Why it ended: 0 no room, -1 something real stands there, 1 all the way
  beam(x, y, X, Y, step = .015) { const l = hyp(X - x, Y - y), n = max(1, ceil(l / step)), P = [[x, y]]; let dark = 0; const back = f => { while (dark-- > 0) P.pop(); return { P, why: f }; }; for (let i = 1; i <= n; i++) { const u = mix(x, X, i / n), v = mix(y, Y, i / n), f = this.fits(u, v); if (f < 1) return back(f); dark = f === 2 ? dark + 1 : 0; P.push([u, v]); if (dark * step > .075) return back(0); } return dark ? back(0) : { P, why: 1 }; }
  // the turn at the end of a run: a half pipe that throws marbles round
  arc(x, y, d, h) { const { R } = this, cx = x + d * .014, top = y - RAD * 2 - .014, b = (y + h - top) / 2, cy = (y + h + top) / 2, P = []; for (let i = 0; i <= 14; i++) { const t = mix(-1.32, PI / 2, i / 14), u = cx + d * ARC * cos(t), v = cy + b * sin(t); if (R.rimd.at(u, v) < .005 || u < this.lo - .012 || u > this.hi + .012 || R.thing.at(u, v) < .004) return null; P.push([u, v]); } for (const p of P) { const L = this.occ.get(this.C.at(p[0])); if (L) for (const v of L) if (v < p[1] + .004 && v > p[1] - .004) return null; } return { P, x: cx, y: y + h }; }
  // round a real thing: up its side, over it and down the other, just off its rim
  loop(x, y, d) {
    const T = this.R.thing, off = RAD + .003, P = [], g = (u, v) => { const [a, b] = T.normal(u, v); return [a, b]; }; let u = x, v = y - RAD; for (let i = 0; i < 6; i++) { const [a, b] = g(u, v), s = T.at(u, v); u -= a * (s - off); v -= b * (s - off); } let l = 0, over = false; for (let i = 0; i < 260; i++) { const [a, b] = g(u, v); P.push([u, v]); if (over && a * d > .80) break; if (b < -.9) over = true; const tx = b * -d, ty = a * d, k = .007; if (this.R.rimd.at(u, v) < RAD + .004 || u < this.lo || u > this.hi) return null; u += tx * k; v += ty * k; l += k; const s = T.at(u, v), [c, e] = g(u, v); u -= c * (s - off); v -= e * (s - off); if (i === 259) return null; }
    if (!over || l < .16 || l > 1.5) return null; for (const p of P) { const L = this.occ.get(this.C.at(p[0])); if (L) for (const w of L) if (abs(w - p[1]) < RAD + .012 && abs(p[0] - x) > .03) return null; } const E = P.at(-1), F = P.at(-6) || P[0], q = hyp(E[0] - F[0], E[1] - F[1]) || 1; return { P, l, x: E[0], y: E[1], tx: (E[0] - F[0]) / q, ty: (E[1] - F[1]) / q };
  }
  put(o) { o.len = lengthOf(o.P); this.P.push(o); if (o.kind !== 'loop') this.mark(o.P); this.len += o.len; if (o.kind === 'loop') { this.real += o.len; this.loops++; } else if (o.real) for (let i = 1; i < o.P.length; i++) if (o.real[i - 1]) this.real += hyp(o.P[i][0] - o.P[i - 1][0], o.P[i][1] - o.P[i - 1][1]); return o; }
  // One more run. From where the last one ended, on in the same direction or back, to a real ledge or just on
  grow(s) {
    const { st, rnd, R } = this, O = []; for (const turn of s.first ? [0] : [0, 1]) {
      const e = turn ? -s.d : s.d, h = rnd() < (s.deep ? .7 : .12) ? mix(.12, .36, rnd()) : mix(.082, .122, rnd()); for (const T of st.L) { if (this.used.has(T.i) || T.rise[e] > .034) continue; const N = e > 0 ? T.P[0] : T.P.at(-1), F = e > 0 ? T.P.at(-1) : T.P[0], sx = turn ? s.x + s.d * .014 : s.x, sy = turn ? s.y + h : s.y, dx = (N[0] - sx) * e, dy = N[1] - sy, w = 1 + 6 * min(T.len, .8); if (dx > .015 && dx < 1.05 && dy > -.012 && dy / dx < .62 && dy / dx > -.02) O.push({ w: w / (1 + dx * .8), turn, e, h, T, x: sx, y: sy, N }); else if (!turn && !s.first) { const u = s.x + e * .035; if ((F[0] - u) * e > .10 && (u - N[0]) * e > .03) { const v = yOn(T.P, u); if (v - s.y > .068 && v - s.y < .26) O.push({ w, turn, e, h, T, drop: true, x: u - e * .05, y: v }); } } }
      O.push({ w: turn ? 1.1 : s.first ? 1 : .35, turn, e, h, x: turn ? s.x + s.d * .014 : s.x, y: turn ? s.y + h : s.y });
    }
    for (let go = 0; go < 9 && O.length; go++) {
      let sum = 0; for (const o of O) sum += o.w; let q = rnd() * sum, i = 0; while (i < O.length - 1 && (q -= O[i].w) > 0) i++; const o = O.splice(i, 1)[0], e = o.e; let A = null; if (o.turn && !(A = this.arc(s.x, s.y, s.d, o.h))) continue; let P = [], real = [], end = null;
      if (o.T) {
        if (!o.drop) { const B = this.beam(o.x, o.y, o.N[0], o.N[1]); if (B.why < 1) continue; P = B.P; real = P.slice(1).map(() => false); } const Q = e > 0 ? o.T.P : o.T.P.slice().reverse(); let n = 0; for (const p of Q) { if (o.drop && (p[0] - o.x) * e < 0) continue; if (this.fits(p[0], p[1]) !== 1) break; if (P.length) real.push(true); P.push(p); n++; } if (n < 8) continue; end = P.at(-1);
      } else {
        const slope = mix(.045, .135, rnd()), far = e > 0 ? this.hi : this.lo, want = rnd() < .28 ? mix(.35, .85, rnd()) : 9, X = o.x + e * min(want, abs(far - o.x)), B = this.beam(o.x, o.y, X, o.y + slope * abs(X - o.x), .015); P = B.P; const l = abs(P.at(-1)[0] - o.x); if (l < .13) continue;
        // something real stands in the way: round it
        if (B.why === -1 && rnd() < .8) { const z = P.at(-1), Z = this.loop(z[0], z[1], e); if (Z && this.fits(Z.x + e * .02, Z.y + .045) > 0) { if (A) this.put({ kind: 'turn', P: A.P, d: -e }); this.put({ kind: 'run', P, real: P.slice(1).map(() => false), d: e }); this.put({ kind: 'loop', P: Z.P, d: e, out: [Z.tx, Z.ty] }); return { x: Z.x - e * .012, y: Z.y + .040, d: e, deep: true }; } }
        // room for the turn at its end
        if (want > 8 || B.why < 1) { let cut = 0; const need = ARC + .014 + .012; while (P.length > 3 && abs(P.at(-1)[0] - z0(P)) < need) { if (cut++ > 12) break; P.pop(); } } if (abs(P.at(-1)[0] - o.x) < .12) continue; real = P.slice(1).map(() => false); end = P.at(-1);
      }
      if (A) this.put({ kind: 'turn', P: A.P, d: -e }); if (o.T) this.used.add(o.T.i); this.put({ kind: 'run', P, real, d: e }); return { x: end[0], y: end[1], d: e };
    } return null;
    function z0(P) { P.z ??= P.at(-1)[0]; return P.z; }
  }
  build(x, y) { let s = { x, y, d: this.e, first: true }; for (let n = 0; n < 16; n++) { const q = this.grow(s); if (!q) break; s = q; if (this.gut(s.x) - s.y < .115) break; } this.end = s; const g = this.gut(s.x) - s.y; for (let v = s.y; v < this.gut(s.x) - .03; v += .012) if (this.R.thing.at(s.x + s.d * .035, v) < RAD) return null; this.falls = max(0, g - .20); return this.P.length > 1 ? this : null; }
  // How good it is: real things for the track, bends, the whole wall made use of. Bars of light close beside a real ledge that they pass over are a pity
  get worth() {
    if (this.w !== undefined) return this.w; const cells = new Set(); let shy = 0; for (const o of this.P) { for (const p of o.P) cells.add(floor(p[0] / .17) * 99 + floor(p[1] / .15)); if (o.kind === 'run') for (let i = 1; i < o.P.length; i++) if (!o.real[i - 1]) { const [x, y] = o.P[i]; if (this.st.L.some(T => x > T.x0 && x < T.x1 && T.rise[o.d] <= .034 && abs(yOn(T.P, x) - y) < .034)) shy += hyp(x - o.P[i - 1][0], y - o.P[i - 1][1]); } }
    const area = max(1, (this.hi - this.lo) / .17 * .82 / .15); return this.w = min(this.len, 4.6) * .40 + 1.35 * min(this.real, 3) + 1.5 * this.real / max(.8, this.len) + .7 * min(2, this.loops) + 1.4 * min(1, cells.size / area) - .9 * shy - 3.2 * this.falls;
  }
}

// ---- the whole course: tray, ways down, the gutter that catches everybody, and the lift. A little of the work at a time
export function* lay(R, A, seed, { st = site(R, A), lift = null } = {}) {
  const rnd = dice(seed * 7919 + 13), all = lift === null ? st.lifts : [st.lifts[lift]], C = st.C, best = []; for (let go = 0; go < 6 && !best.length; go++) {
    const pick = all.length > 1 && all.some(l => l.fold) && rnd() < .75 ? all.find(l => l.fold) : all[rnd() * all.length | 0], F = pick.fold, x = pick.x, i = C.at(x), y1 = min(C.bot[i], F ? 9 : 9) - .036, y0 = C.top[i] + .030, at = y => F ? mix(F[0][0], F[1][0], clamp((y - F[0][1]) / (F[1][1] - F[0][1]))) : x;
    // the gutter falls from both ends to the foot of the lift, along the end of the light
    const sides = pick.e ? [pick.e] : [-1, 1], gutters = [], gy = new Float32Array(C.n).fill(9); for (const e of sides) { const P = [[at(y1), y1]]; let y = y1; for (let k = 1; k < 200; k++) { const u = at(y1) + e * k * COL, j = C.at(u); if (abs(u) > R.asp / 2 - .01 || C.bot[j] < 0 || y - .06 < C.top[j]) break; { const v = min(C.bot[j] - .024, y - .052 * COL); if (y - v > COL * 1.1) break; y = v; } if (st.hull.at(u, y - RAD) < RAD * .8) break; gy[j] = y; P.push([u, y]); } gy[C.at(at(y1))] = y1; for (let t = 0; t < 14; t++) { let was = P[0][1]; for (let k = 1; k < P.length - 1; k++) { const v = P[k][1], w = (was + 2 * v + P[k + 1][1]) / 4; was = v; P[k][1] = min(w, C.bot[C.at(P[k][0])] - .016); } } for (const p of P) gy[C.at(p[0])] = p[1]; gutters.push({ kind: 'gutter', P: P.reverse(), d: -e, real: P.slice(1).map(() => false) }); }
    const L = { ...pick, x: at((y0 + y1) / 2), far0: gutters.length > 1 || sides[0] < 0 ? gutters[0].P[0][0] - .006 : x, far1: sides.at(-1) > 0 ? gutters.at(-1).P[0][0] + .006 : x, gut: u => gy[C.at(u)] < 8 ? gy[C.at(u)] : -9 };
    // the tray where they all wait. Its floor opens
    const half = .140, tx = pick.e ? at(y0) + pick.e * (half + .040) : at(y0); let ty = -9; for (let u = tx - half; u <= tx + half; u += COL) ty = max(ty, C.top[C.at(u)]); ty += RAD * 2 + .022; const tray = { x: tx, y: ty, w: half }, sy = ty + .042;
    for (const e of sides) { const S = []; for (let k = 0; k < 640; k++) { const W = new Way(st, L, e, dice(rnd() * 1e9)); const sx = pick.e ? at(y0) + e * .026 : at(y0) + e * .004; W.lo = min(W.lo, sx - .001); W.hi = max(W.hi, sx + .001); const q = W.build(sx, sy); if (e > 0) W.lo = L.x + .02; if (q) { S.push(q); void q.worth; } if (k % 3 === 2) yield; } S.sort((a, b) => b.worth - a.worth); (L.ways ||= {})[e] = S.slice(0, 10); }
    if (sides.every(e => L.ways[e].length)) best.push({ L, sides, gutters, tray, y0, y1, at, sy });
  } if (!best.length) return null; return best[0];
}
