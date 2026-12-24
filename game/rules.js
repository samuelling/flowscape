// The rules of Sanguine, and a solver that plays by them. Pure logic: the game, the generator and the tests all call the same code.
import { TALL } from './terrain.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export const R = {
  breath: 4.7,      // how far one leap goes before she must touch stone
  slack: .85,       // the solver only counts on this much of it, so a hand-drawn line has room to be imprecise
  up: .35, down: .35,
  cuts: 2,          // how many a single phrase can cut
  cut: .5,          // how close the line must pass
  chest: .62, eye: 1.02, body: 1.25,
  half: .54, range: 7, tilt: -.16,     // a gaze: half angle, reach, and it looks slightly down
  fling: 2.3, drop: .35, run: 1.4,     // blood: thrown this far, then runs this far down
  lily: .5, cover: .85,
};
// what a stretch of air costs: climbing is dearer than falling
export const air = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); return d * (1 + (dy > 0 ? R.up : R.down) * dy / (d || 1)); };
export const DIRS = [[-1, 0], [1, 0], [0, 1], [0, -1]];                     // left, right, up, down
export const bucket = (x, y) => Math.abs(x) >= Math.abs(y) * .9 ? (x < 0 ? 0 : 1) : y > 0 ? 2 : 3;
export const points = (f, step = 1.05) => { const n = f.kind === 'lily' ? 1 : Math.max(1, Math.round(f.len / step)), a = f.x0 + Math.min(.16, (f.x1 - f.x0) * .3), b = f.x1 - Math.min(.16, (f.x1 - f.x0) * .3), o = []; for (let i = 0; i < n; i++) o.push(n === 1 ? (a + b) / 2 : a + (b - a) * i / (n - 1)); return o; };

const BIG = { seen: new Uint32Array(0), best: new Uint32Array(0), stamp: 0 };   // kept between solves, so nothing has to be cleared

export class Rules {
  constructor(T) { this.T = T; R.breath = Math.max(3.7, Math.min(4.7, .3 * Math.sqrt(T.W * TALL) + .7)); this.stone = T.ledges.map((l, i) => ({ id: i, kind: 'stone', x0: l.x0, x1: l.x1, y: l.y, slope: l.slope, len: l.len, wide: l.wide, room: l.room, faint: l.kind === 'line' })); }
  lily(x, y, white = false) { return { kind: 'lily', x, cy: y, x0: x - R.lily, x1: x + R.lily, y: () => y, slope: () => 0, len: 2 * R.lily, white }; }
  // the ledges with their thorny stretches taken out
  feet(thorns = []) {
    if (!thorns.length) return this.stone; const out = [];
    for (const l of this.stone) { const cut = thorns.filter(t => t.id === l.id).sort((a, b) => a.x0 - b.x0); if (!cut.length) { out.push(l); continue; } let a = l.x0; const piece = (x0, x1) => { if (x1 - x0 > .45) { let len = 0; for (let x = x0; x < x1; x += .1) len += Math.hypot(.1, l.y(x + .1) - l.y(x)); out.push({ ...l, x0, x1, len }); } }; for (const t of cut) { if (t.x0 > a) piece(a, t.x0); a = Math.max(a, t.x1); } piece(a, l.x1); }
    return out;
  }
  zAt(x, y) { return this.T.z(x, y + .22); }                                // where someone stands: a little back from the lip
  // is there stone between two points?
  clear(ax, ay, az, bx, by, bz) {
    const T = this.T, d = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.ceil(d / .085)); let run = 0;
    for (let i = 2; i < n - 1; i++) { const f = i / n; if (d * f < .3 || d * (1 - f) < .3) continue; if (T.z(ax + (bx - ax) * f, ay + (by - ay) * f) > az + (bz - az) * f + .07) { if (++run >= 2) return false; } else run = 0; }
    return true;
  }
  // can this one see a body resting at (x, y)?
  sees(e, x, y) {
    const ex = e.x + e.face * .08, ey = e.y + (e.boss ? 0 : R.eye), tx = x, ty = y + R.chest, dx = tx - ex, dy = ty - ey, d = Math.hypot(dx, dy); if (d > (e.range || R.range)) return false;
    if (d < .55) return dx * e.face > -.05; const a = Math.atan2(dy, dx * e.face), t = e.tilt ?? R.tilt; let off = Math.abs(a - t); if (off > Math.PI) off = 2 * Math.PI - off; if (off > (e.half || R.half)) return false;
    if (e.boss) return this.clear(ex, ey, this.T.z(e.x, e.y) + .9, tx, ty, this.zAt(x, y) + .24);
    return this.clear(ex, ey, this.zAt(e.x, e.y) + .24, tx, ty, this.zAt(x, y) + .24);
  }
  // red lilies close around her; white ones only hold her up
  hidden(x, y, lilies) { for (const l of lilies) if (!l.white && Math.abs(l.x - x) < R.cover && Math.abs(l.cy - y) < .7) return true; return false; }
  // Where blood goes: flung along the cut, then down the stone until a ledge catches it or it dries. Returns the track and the bloom.
  bleed(x, y, dx, dy) {
    const T = this.T, c = [x, y + R.chest], P = [c.slice()], L = Math.hypot(dx, dy) || 1, edge = T.W / 2 - .6; dx /= L; dy /= L; let px = c[0], py = c[1], fl = 0;
    for (let i = 1; i <= 14; i++) { const f = i / 14, nx = c[0] + dx * R.fling * f, ny = c[1] + dy * R.fling * f - R.drop * f * f; if (!T.lit(nx, ny) || Math.abs(nx) > T.W / 2 - .3 || ny > TALL - .5) break; const l = this.land(px, py, nx, ny); if (l) { P.push([nx, l]); return { P, fl: P.length - 1, x: clamp(nx, -edge, edge), y: l, on: 'stone' }; } px = nx; py = ny; P.push([px, py]); fl = i; }
    let s = 0, vx = 0;
    while (s < R.run) {
      const g = (T.z(px + .12, py) - T.z(px - .12, py)) / .24; vx = vx * .8 + clamp(-g * .45, -.6, .6) * .2; const nx = px + vx * .05, ny = py - .05; if (!T.lit(nx, ny) || ny < .2) break; const l = this.land(px, py, nx, ny);
      if (l) { P.push([nx, l]); return { P, fl, x: nx, y: l, on: 'stone' }; } px = nx; py = ny; s += .05; P.push([px, py]);
    }
    return { P, fl, x: px, y: Math.max(.3, py), on: 'wall' };
  }
  land(ax, ay, bx, by) { if (by >= ay) return 0; let best = 0; for (const l of this.stone) { if (bx < l.x0 || bx > l.x1) continue; const y = l.y(bx), y0 = l.y(clamp(ax, l.x0, l.x1)); if (ay >= y0 - .01 && by <= y + .01 && y > best) best = y; } return best; }

  // ---- the board: every place she could touch, and every way to get between them
  board(white, foes, start, thorns = []) {
    const F = [...this.feet(thorns), ...white], N = [], add = (f, x, on = -1, dir = -1) => { N.push({ f, x, y: f.y(x), on, dir, nx: [], fly: [] }); };
    for (const f of F) for (const x of points(f)) add(f, x);
    const base = N.length; foes.forEach((e, i) => { if (e.boss) return; for (let d = 0; d < 4; d++) { const b = this.bleed(e.x, e.y, ...DIRS[d]); add(this.lily(b.x, b.y), b.x, i, d); } });
    if (start) { const f = F.find(l => start.f && l.kind === start.f.kind && l.id === start.f.id && start.x >= l.x0 - .05 && start.x <= l.x1 + .05) || start.f || this.lily(start.x, start.y); N.push({ f, x: start.x, y: start.y, on: -1, dir: -1, nx: [], fly: [] }); }
    const cx = foes.map(e => e.x), cy = foes.map(e => e.y + (e.boss ? 0 : R.chest)), B = R.breath * R.slack, rad = foes.map(e => e.boss ? e.r * .66 : R.cut * .8), n = foes.length;
    // whoever she already stands beside takes no notice until the line comes closer (the pen has the same rule)
    const first = start ? N.length - 1 : -1, by = foes.map((e, i) => { const q = start ? Math.hypot(start.x - e.x, (start.y + R.chest - cy[i]) * .75) : 9; return q < (e.boss ? e.r * .85 : R.cut) + .15 ? q : 9; });
    // what a stretch of line does to everyone near it
    const touch = (pts, from) => {
      const cuts = [];
      for (let e = 0; e < n; e++) {
        const here = from === first && by[e] < 9, reach = here ? Math.min(rad[e], Math.max(foes[e].boss ? .3 : 0, by[e] - .12) - .06) : rad[e], shy = here ? by[e] - .04 : rad[e] * 1.5; let hit = null, come = 0, when = 0, close = 9;
        for (let i = 1; i < pts.length && !hit; i++) {
          const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6, t = clamp(((cx[e] - ax) * dx + (cy[e] - ay) * dy) / l2), q = Math.hypot(ax + dx * t - cx[e], (ay + dy * t - cy[e]) * .75); close = Math.min(close, q);
          if (q < reach) { const l = Math.sqrt(l2); hit = [dx / l, dy / l]; come = dx / l; when = i + t; if (t > .98 && i < pts.length - 1) { const ex = pts[i + 1][0] - bx, ey = pts[i + 1][1] - by, m = Math.hypot(ex, ey) || 1; hit = [hit[0] + ex / m, hit[1] + ey / m]; } }
        }
        if (!hit) { if (close < shy) cuts.push([e, 0, 0, 1, 0]); continue; }
        cuts.push([e, bucket(hit[0], hit[1]), foes[e].shield && Math.abs(come) > .22 ? Math.sign(come) : 0, 0, when]);       // a shield is met by the way she arrives
      }
      return { cuts: cuts.sort((a, b) => a[4] - b[4]) };
    };
    const edge = (from, to, pts, list) => { if (from === first) { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (l < .6) return; } list.push({ to, pts, ...touch(pts, from) }); }, up = (p, h) => [p.x, p.y + h], near = (a, e) => Math.abs(cx[e] - a.x) < 5 && Math.abs(cy[e] - a.y) < 5;
    const bend = (a, b, e) => { const ux = cx[e] - a.x, uy = cy[e] - a.y, vx = b.x - cx[e], vy = b.y - cy[e]; return (ux * vx + uy * vy) / ((Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1); };
    for (let i = 0; i < N.length; i++) for (let j = 0; j < N.length; j++) {
      if (i === j) continue; const a = N[i], b = N[j];
      if (a.f === b.f) { if (Math.abs(a.x - b.x) < 1.45) edge(i, j, [up(a, R.chest), up(b, R.chest)], a.nx); }
      else { if (Math.abs(a.x - b.x) > 6 || Math.abs(a.y - b.y) > 6) continue; const c = air(a.x, a.y, b.x, b.y); if (c <= B) edge(i, j, [up(a, .15), up(b, .15)], a.fly); }
      // detours through somebody, or out and back to the same ledge
      if (Math.abs(a.x - b.x) < 6) for (let e = 0; e < n; e++) { if (!near(a, e) || !near(b, e)) continue; const c = air(a.x, a.y, cx[e], cy[e]) + air(cx[e], cy[e], b.x, b.y); if (c <= B && bend(a, b, e) > (a.f === b.f ? -.3 : -.35)) edge(i, j, [up(a, .15), [cx[e], cy[e]], up(b, .15)], a.fly); }
    }
    return { N, base, foes, white, vis: foes.map(e => [-1, 1].map(face => { const f = { ...e, face }; return N.map(m => this.sees(f, m.x, m.y) || this.sees(f, m.x - .16, m.y) || this.sees(f, m.x + .16, m.y) ? 1 : 0); })), pow: foes.map((_, i) => 5 ** i), veil: N.map(m => this.hidden(m.x, m.y, white)), start: N.length - 1, full: 5 ** n };
  }
  // Breadth first over phrases. A state is where she rests, how each foe fell (that decides what grew) and who fell last (that is where the rest look).
  // Lilies open only when a phrase ends, so they are footholds and cover from the next one on. Everything is in flat arrays because the inner loop runs millions of times.
  solve(b, { from = b.start, max = 4, blooms = true, budget = 5e6, cuts = R.cuts } = {}) {
    const { N, foes, pow, vis, veil } = b, n = foes.length, S = b.full, K = n + 1, M = N.length, size = M * S * K, DG = new Uint8Array(S * n), FELL = new Uint8Array(S); for (let s = 0; s < S; s++) for (let e = 0; e < n; e++) if ((DG[s * n + e] = Math.floor(s / pow[e]) % 5)) FELL[s]++;
    if (BIG.seen.length < size) { BIG.seen = new Uint32Array(size); BIG.best = new Uint32Array(size); } const seen = BIG.seen, best = BIG.best, mine = ++BIG.stamp;
    const face = new Int8Array(n * K); foes.forEach((e, i) => { foes.forEach((o, l) => { face[i * K + l] = Math.abs(o.x - e.x) < .15 ? e.face : o.x > e.x ? 1 : -1; }); face[i * K + n] = e.face; });          // face[i, l]: which way i looks once l was the last to fall
    const E = [], first = new Int32Array(M + 1), to = [], co = [0], cu = []; for (let i = 0; i < M; i++) { first[i] = E.length; for (const list of [N[i].nx, N[i].fly]) for (const e of list) if (!e.bad) { E.push(e); to.push(e.to); for (const [x, d, side, graze] of e.cuts) cu.push(x, d + 1, side, graze); co.push(cu.length); } } first[M] = E.length; const TO = Int32Array.from(to), CO = Int32Array.from(co), CU = Int8Array.from(cu);
    const bloom = [], on = new Int8Array(M), dir = new Int8Array(M), open = new Uint8Array(M); for (let i = 0; i < M; i++) { on[i] = N[i].on; dir[i] = N[i].dir + 1; if (on[i] >= 0) bloom.push(i); } const see = vis.map(v => v.map(a => Uint8Array.from(a)));
    let cap = 1 << 15, QI = new Int32Array(cap), QS = new Int32Array(cap), QL = new Int32Array(cap), QU = new Int32Array(cap), QE = new Int32Array(cap), len = 0; const grow = () => { cap *= 2; [QI, QS, QL, QU, QE] = [QI, QS, QL, QU, QE].map(a => { const o = new Int32Array(cap); o.set(a); return o; }); };
    // a phrase starts with up < 0: -1 for the very first, else -2 - (where the last phrase ended)
    const push = (i, s, l, up, e) => { if (len === cap) grow(); QI[len] = i; QS[len] = s; QL[len] = l; QU[len] = up; QE[len] = e; return len++; }, fell = s => new Set(foes.map((_, e) => e).filter(e => DG[s * n + e]));
    const story = c => { const all = []; for (;;) { const w = []; for (;;) { w.unshift({ i: QI[c], edge: QE[c] < 0 ? null : E[QE[c]], got: fell(QS[c]) }); if (QU[c] < 0) break; c = QU[c]; } all.unshift(w); if (QU[c] === -1) return all; c = -2 - QU[c]; } };
    const stats = { ends: 0, seen: 0, safe: new Set() }; let layer = [{ i: from, s: 0, l: n, up: -1 }], work = 0; best[(from * S) * K + n] = mine;
    for (let ph = 1; ph <= max; ph++) {
      const next = [], groups = new Map(); for (const l of layer) { const g = groups.get(l.s); g ? g.push(l) : groups.set(l.s, [l]); }
      for (const [s0, starts] of groups) {
        const top = FELL[s0] + cuts, stamp = ++BIG.stamp, h0 = len, grown = []; for (let i = 0; i < M; i++) open[i] = on[i] < 0 || (blooms && DG[s0 * n + on[i]] === dir[i]) ? 1 : 0; if (blooms) for (const i of bloom) if (open[i]) grown.push(i);
        for (const r of starts) { seen[(r.i * S + s0) * K + r.l] = stamp; push(r.i, s0, r.l, r.up, -1); }
        for (let h = h0; h < len; h++) {
          const i = QI[h], s1 = QS[h], l1 = QL[h], q1 = first[i + 1]; work += q1 - first[i]; if (work > budget) return { solved: false, gave: true, stats, work };
          for (let q = first[i]; q < q1; q++) {
            const t = TO[q]; if (!open[t]) continue; let s = s1, l = l1, ok = true, left = top - FELL[s1];
            for (let z = CO[q]; z < CO[q + 1]; z += 4) { const e = CU[z]; if (DG[s * n + e]) continue; const side = CU[z + 2]; if (CU[z + 3] || (side && side === -face[e * K + l])) { ok = false; break; } if (left > 0) { s += CU[z + 1] * pow[e]; l = e; left--; } } if (!ok) continue;
            const kk = (t * S + s) * K + l; if (seen[kk] === stamp) continue; seen[kk] = stamp; const at = push(t, s, l, h, q); if (FELL[s] === n) return { solved: true, par: ph, stats, work, phrases: story(at) };
          }
        }
        for (let h = h0; h < len; h++) {
          const s = QS[h], i = QI[h], l = QL[h]; if (s === s0) continue; let ex = false; for (let e = 0; e < n && !ex; e++) if (!DG[s * n + e] && see[e][face[e * K + l] > 0 ? 1 : 0][i]) ex = true;
          if (ex && (veil[i] || grown.some(g => Math.abs(N[g].x - N[i].x) < R.cover && Math.abs(N[g].y - N[i].y) < .7))) ex = false;
          if (ph === 1) { stats.ends++; if (ex) stats.seen++; else stats.safe.add(i); } if (ex) continue; const kk = (i * S + s) * K + l; if (best[kk] === mine) continue; best[kk] = mine; next.push({ i, s, l, up: -2 - h });
        }
      }
      if (!next.length) break; next.sort((p, q) => FELL[q.s] - FELL[p.s]); layer = next.slice(0, 600);
    }
    return { solved: false, stats, work };
  }
  // the solver's answer as lines to draw
  lines(b, r) { return r.phrases.map(w => this.trace(b, w)); }
  // on stone the line runs along the ledge; in the air it goes through whoever it is meant to cut
  trace(b, w) { const at = i => [b.N[i].x, b.N[i].y], P = [at(w[0].i)]; for (const s of w) if (s.edge) { for (const p of s.edge.pts.slice(1, -1)) P.push(p.slice()); P.push(at(s.i)); } return P; }
}
