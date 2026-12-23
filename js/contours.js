// Turns a scan into lines something can travel: ledges and outlines ("curves"), and the middles of
// columns, rails and rims ("limbs") that something can wind round. All in surface pixels.
import { blur } from './decode.js';

const smoothLine = (P, n, closed) => { for (let k = 0; k < n; k++) { const Q = P.map(p => p.slice()), m = P.length; for (let i = 0; i < m; i++) { if (!closed && (i === 0 || i === m - 1)) continue; const a = Q[(i + m - 1) % m], b = Q[i], c = Q[(i + 1) % m]; for (let d = 0; d < b.length; d++) P[i][d] = (a[d] + 2 * b[d] + c[d]) / 4; } } return P; };
const pct = (a, p) => { const b = Float32Array.from(a.filter(v => v > 1e-5)).sort(); return b[Math.floor(b.length * p)] || 1e-4; };

export class Contours {
  constructor(s) {
    const { mw: w, mh: h, surf, mask } = s, n = w * h; this.w = w; this.h = h; this.mask = mask;
    const H = this.H = new Float32Array(n), L = new Float32Array(n), B = new Float32Array(n);
    for (let j = 0; j < n; j++) { H[j] = surf[j * 4]; L[j] = surf[j * 4 + 3]; B[j] = surf[j * 4 + 2] && mask[j] < 128 ? 0 : 1; } // B: the outline of whatever was picked
    const bl = blur(L, w, h, 1), bb = blur(B, w, h, 1), gx = this.gx = new Float32Array(n), gy = this.gy = new Float32Array(n), eh = new Float32Array(n), el = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x; gx[j] = H[j + 1] - H[j - 1]; gy[j] = H[j + w] - H[j - w]; eh[j] = Math.hypot(gx[j], gy[j]); el[j] = Math.hypot(bl[j + 1] - bl[j - 1], bl[j + w] - bl[j - w]) / (bl[j] + .12); }
    // a smooth slope is not an edge: only what is steeper than its surroundings counts
    const wide = blur(blur(eh, w, h, 7), w, h, 5); for (let j = 0; j < n; j++) eh[j] = Math.max(0, eh[j] - .8 * wide[j]);
    const ph = Math.max(pct(eh, .78), .02), pl = Math.max(pct(el, .95), .05); let S = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const j = y * w + x; if (mask[j] < 128 || s.rim?.[j]) continue; const sh = Math.min(1.2, eh[j] / ph), sl = .42 * Math.min(1, el[j] / pl), lx = bl[j + 1] - bl[j - 1], ly = bl[j + w] - bl[j - w], bx = bb[j + 1] - bb[j - 1], by = bb[j + w] - bb[j - w], sb = Math.hypot(bx, by) * 1.6;
      S[j] = sh + sl + sb; for (const [u, v, k] of [[gx[j], gy[j], sh], [lx, ly, sl], [bx, by, sb]]) { const m = u * u + v * v; if (m > 1e-12) { a[j] += k * (u * u - v * v) / m; b[j] += k * 2 * u * v / m; } }
    }
    // where two walls meet there is no step and maybe no change of colour either, but it is the strongest line in the room
    for (const c of s.creases || []) { const P = c.P, k = P.length - 1, L = Math.hypot(P[k][0] - P[0][0], P[k][1] - P[0][1]) || 1, u = -(P[k][1] - P[0][1]) / L, v = (P[k][0] - P[0][0]) / L; for (let i = 0; i <= k; i++) for (let q = -2; q <= 2; q++) { const X = Math.round(P[i][0] + u * q), Y = Math.round(P[i][1] + v * q), j = Y * w + X; if (X < 2 || Y < 2 || X > w - 3 || Y > h - 3 || mask[j] < 128) continue; const z = [1.35, .7, .15][Math.abs(q)]; if (S[j] < z) { S[j] = z; a[j] = z * (u * u - v * v); b[j] = z * 2 * u * v; } } }
    if (s.rim) { const f = blur(Float32Array.from(s.rim), w, h, 2); for (let j = 0; j < n; j++) if (f[j] > .02 && !(s.creases && S[j] > 1.3)) S[j] = 0; } // where the beam ends is not a ledge
    S = this.S = blur(S, w, h, 1); a = blur(a, w, h, 1); b = blur(b, w, h, 1);
    // the direction across the edge at a point
    const nrm = (x, y) => { const j = Math.round(y) * w + Math.round(x), t = .5 * Math.atan2(b[j], a[j]); return [Math.cos(t), Math.sin(t)]; };
    const at = this.at = (F, x, y) => { x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const i = x | 0, k = y | 0, f = x - i, g = y - k, j = k * w + i; return (F[j] * (1 - f) + F[j + 1] * f) * (1 - g) + (F[j + w] * (1 - f) + F[j + w + 1] * f) * g; };
    const lo = .34, hi = .62, used = new Int32Array(n), seeds = []; this.curves = [];
    for (let j = 0; j < n; j++) if (S[j] > hi) seeds.push(j); seeds.sort((p, q) => S[q] - S[p]);
    const walk = (x, y, dx, dy, id) => {
      const out = []; const [sx, sy] = [x, y];
      for (let k = 0; k < 1400; k++) {
        const [nx, ny] = nrm(x, y); let tx = -ny, ty = nx; if (tx * dx + ty * dy < 0) { tx = -tx; ty = -ty; }
        dx = dx * .45 + tx * .55; dy = dy * .45 + ty * .55; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; x += dx; y += dy; if (x < 3 || y < 3 || x > w - 4 || y > h - 4) break;
        const c = at(S, x, y), p = at(S, x + nx, y + ny), q = at(S, x - nx, y - ny), z = p + q - 2 * c, o = z < -1e-4 ? Math.max(-.7, Math.min(.7, (q - p) / (2 * z))) : Math.sign(p - q) * .5; x += nx * o; y += ny * o; // stay on the crest
        const j = Math.round(y) * w + Math.round(x); if (at(S, x, y) < lo || mask[j] < 128 || (used[j] && used[j] !== id)) break; out.push([x, y]); if (k > 24 && Math.hypot(x - sx, y - sy) < 1.6) { out.closed = true; break; }
      } return out;
    };
    for (const j of seeds) {
      if (used[j]) continue; const x = j % w, y = (j / w) | 0; if (x < 4 || y < 4 || x > w - 5 || y > h - 5) continue; const [nx, ny] = nrm(x, y), id = this.curves.length + 1, f = walk(x, y, -ny, nx, id); let P = f;
      if (!f.closed) P = [...walk(x, y, ny, -nx, id).reverse(), [x, y], ...f];
      for (const [X, Y] of P) for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const k = Math.round(Y + v) * w + Math.round(X + u); if (u * u + v * v < 11 && k >= 0 && k < n && !used[k]) used[k] = id; }
      if (P.length < 15) { used[j] = used[j] || -1; continue; }
      smoothLine(P, 6, f.closed); let str = 0; for (const p of P) str += at(S, p[0], p[1]); this.curves.push({ P, closed: !!f.closed, len: P.length, str: str / P.length, kind: 'curve' });
    }
    this.curves.sort((p, q) => q.len * q.str - p.len * p.str); this.curves.length = Math.min(this.curves.length, 260); if (s.edit) this.mend(s.edit); this.limbs = this.findLimbs(lo); this.all = [...this.limbs, ...this.curves];
    // a coarse grid of every point, for "what is near here?"
    this.cell = 12; this.gw = Math.ceil(w / 12); this.grid = new Map(); this.all.forEach((c, ci) => c.P.forEach((p, i) => { if (i % 3) return; const k = ((p[1] / 12) | 0) * this.gw + ((p[0] / 12) | 0); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push([ci, i]); }));
  }
  // What somebody changed by hand (js/edit.js). cut: a point on each line that is not to be there; add: lines that were drawn
  mend(e) {
    this.gone = []; (e.cut || []).forEach(([x, y], i) => { let b = null, d = 100; for (const c of this.curves) for (let k = 0; k < c.P.length; k += 2) { const v = (c.P[k][0] - x) ** 2 + (c.P[k][1] - y) ** 2; if (v < d) { d = v; b = c; } } if (b) { this.curves.splice(this.curves.indexOf(b), 1); this.gone.push({ c: b, i }); } });
    (e.add || []).forEach((a, i) => { const Q = a.closed ? [...a.P, a.P[0]] : a.P, P = [Q[0].slice()]; let l = P[0]; for (let k = 1; k < Q.length; k++) { let D = Math.hypot(Q[k][0] - l[0], Q[k][1] - l[1]); while (D >= 1) { const t = 1 / D, z = [l[0] + (Q[k][0] - l[0]) * t, l[1] + (Q[k][1] - l[1]) * t]; P.push(z); l = z; D = Math.hypot(Q[k][0] - l[0], Q[k][1] - l[1]); } } if (P.length < 8) return; if (Q.length > 2) smoothLine(P, 10, a.closed); this.curves.push({ P, closed: !!a.closed, len: P.length, str: 1.3, kind: 'curve', made: i }); }); this.curves.sort((p, q) => q.len * q.str - p.len * p.str);
  }
  // Stand on an edge, look inwards over the raised side, and find the far edge. Where the gap stays steady, that is a limb.
  findLimbs(lo) {
    const { at, S, gx, gy, H, w } = this, out = [], taken = new Uint8Array(w * this.h), max = w * .115;
    for (const c of this.curves) {
      const run = []; const end = () => { if (run.length > 22) { const W = run.reduce((s, r) => s + r[2], 0) / run.length; if (run.length > W * 2.2) { const P = smoothLine(run.map(r => r.slice()), 26, false), over = P.filter(p => taken[Math.round(p[1]) * w + Math.round(p[0])]).length; if (over < P.length * .4) { for (const p of P) { const r = Math.max(3, p[2] * .6) | 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const k = Math.round(p[1] + y) * w + Math.round(p[0] + x); if (k >= 0 && k < taken.length) taken[k] = 1; } } out.push({ P, closed: false, len: P.length, str: c.str * 1.5, kind: 'limb', hw: W }); } } } run.length = 0; };
      for (let i = 2; i < c.P.length - 2; i++) {
        const [x, y] = c.P[i]; let nx = at(gx, x, y), ny = at(gy, x, y), m = Math.hypot(nx, ny), hit = 0; if (m > .008) {
          const tx = c.P[i + 2][0] - c.P[i - 2][0], ty = c.P[i + 2][1] - c.P[i - 2][1], tl = Math.hypot(tx, ty) || 1, s = Math.sign(nx * -ty + ny * tx); nx = -ty / tl * s; ny = tx / tl * s; const h0 = at(H, x, y);
          for (let d = 5; d < max; d++) { const X = x + nx * d, Y = y + ny * d; if (X < 2 || Y < 2 || X > w - 3 || Y > this.h - 3 || at(H, X, Y) < h0 - .06) break; const g = at(gx, X, Y) * nx + at(gy, X, Y) * ny; if (g < -.45 * m && at(S, X, Y) > lo && at(S, X, Y) >= at(S, X + nx, Y + ny)) { hit = d; break; } }
        }
        const L = run[run.length - 1]; if (!hit || (L && Math.abs(L[2] - hit / 2) > 2.5 + L[2] * .2)) { if (hit || !L || (run.miss = (run.miss || 0) + 1) > 6) { run.miss = 0; end(); } if (!hit) continue; }
        run.push([x + nx * hit / 2, y + ny * hit / 2, hit / 2]);
      } end();
    }
    return out.sort((p, q) => q.len - p.len).slice(0, 40);
  }
  near(x, y, r, ok) {
    let best = null, bd = r * r; const c = 12, x0 = ((x - r) / c) | 0, x1 = ((x + r) / c) | 0, y0 = ((y - r) / c) | 0, y1 = ((y + r) / c) | 0;
    for (let v = Math.max(0, y0); v <= y1; v++) for (let u = Math.max(0, x0); u <= x1; u++) for (const e of this.grid.get(v * this.gw + u) || []) { const p = this.all[e[0]].P[e[1]], d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd && (!ok || ok(e[0], e[1], p))) { bd = d; best = { c: e[0], i: e[1], x: p[0], y: p[1], d }; } }
    return best;
  }
  lit(x, y) { const X = Math.round(x), Y = Math.round(y); return X >= 0 && Y >= 0 && X < this.w && Y < this.h && this.mask[Y * this.w + X] > 127; }
  pick(minLen = 30, wl = 1) { const A = this.all.filter(c => c.len >= minLen), k = c => Math.sqrt(c.len) * c.str * (c.kind === 'limb' ? 2.4 * wl : 1); let t = Math.random() * A.reduce((s, c) => s + k(c), 0); for (const c of A) if ((t -= k(c)) <= 0) return c; return A[0] || this.all[0]; }

  // A journey: along one line, across to a neighbour, round a column, and so on. slither = sideways swing, wave = its length, r = body radius
  journey({ legs = 6, slither = 5, wave = 46, r = 4, max = 1600, jump = 95, wind = 1, start } = {}) {
    if (!this.all.length) return null; let c = start || this.pick(40, wind), d = Math.random() < .5 ? 1 : -1; const C = [], seen = new Set();
    let i = c.closed ? (Math.random() * c.len) | 0 : d > 0 ? 0 : c.len - 1;
    for (let g = 0; g < legs && C.length < max; g++) {
      seen.add(c); const n = c.len, go = c.closed ? n * (.6 + Math.random() * .7) : d > 0 ? n - i : i + 1, limb = c.kind === 'limb' && wind > 0;
      for (let k = 0; k < Math.min(go, 420); k++) { const p = c.P[c.closed ? ((i + d * k) % n + n) % n : i + d * k]; if (!p) break; C.push([p[0], p[1], limb ? p[2] + r * .9 : slither, limb ? 1 : 0]); }
      const e = C[C.length - 1], b = C[Math.max(0, C.length - 7)]; let ux = e[0] - b[0], uy = e[1] - b[1], um = Math.hypot(ux, uy) || 1; ux /= um; uy /= um;
      const opt = []; for (const q of this.all) { if (seen.has(q) || q.len < 20) continue; for (let k = 0; k < q.len; k += 9) { const p = q.P[k], X = p[0] - e[0], Y = p[1] - e[1], D = Math.hypot(X, Y); if (D > jump) continue; for (const s of [1, -1]) { const room = q.closed ? q.len : s > 0 ? q.len - k : k; if (room < 18) continue; const f = q.P[Math.max(0, Math.min(q.len - 1, k + s * 6))], tx = f[0] - p[0], ty = f[1] - p[1], tm = Math.hypot(tx, ty) || 1, turn = (1 - (ux * tx + uy * ty) / tm) * 22 + (D > 6 ? (1 - (ux * X + uy * Y) / D) * 24 : 0); opt.push({ q, k, s, f: [tx / tm, ty / tm], cost: D + turn - Math.min(70, room) * .5 - (q.kind === 'limb' ? 34 * wind : 0) - q.str * 8 }); } } }
      if (!opt.length || g === legs - 1) break; opt.sort((p, q) => p.cost - q.cost); const o = opt[Math.min(opt.length - 1, (Math.random() ** 2 * 7) | 0)], p = o.q.P[o.k], D = Math.hypot(p[0] - e[0], p[1] - e[1]), m = Math.max(3, Math.round(D * 1.12)), T = Math.max(8, D);
      for (let k = 1; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, A = 2 * t3 - 3 * t2 + 1, B = t3 - 2 * t2 + t, E = -2 * t3 + 3 * t2, F = t3 - t2; C.push([A * e[0] + B * ux * T + E * p[0] + F * o.f[0] * T, A * e[1] + B * uy * T + E * p[1] + F * o.f[1] * T, slither, 0]); }
      c = o.q; i = o.k; d = o.s;
    }
    if (C.length < 40) return null; smoothLine(C, 14, false);
    const N = C.length, out = new Array(N); let ph = Math.random() * 6.28;
    for (let k = 0; k < N; k++) {
      const a = C[Math.max(0, k - 4)], b = C[Math.min(N - 1, k + 4)], [x, y, amp, coil] = C[k], tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1, L = wave * (1 - coil) + Math.max(wave * .5, amp * 2.5 + r * 2.5) * coil; ph += 6.283 / L; // coils are as steep as the limb is wide
      const o = Math.sin(ph) * amp * Math.min(1, k / 20, (N - 1 - k) / 20); out[k] = [x - ty / m * o, y + tx / m * o, coil > .5 ? Math.max(0, Math.min(1, (Math.cos(ph) + .12) * 5)) : 1];
    }
    smoothLine(out, 3, false); // then even spacing, one pixel a step
    const R = [out[0]]; let l = out[0]; for (let k = 1; k < N; k++) { let D = Math.hypot(out[k][0] - l[0], out[k][1] - l[1]); while (D >= 1) { const t = 1 / D, z = [l[0] + (out[k][0] - l[0]) * t, l[1] + (out[k][1] - l[1]) * t, out[k][2]]; R.push(z); l = z; D = Math.hypot(out[k][0] - l[0], out[k][1] - l[1]); } }
    return R;
  }
}
