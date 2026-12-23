// What falling things land on. Every line traced on the wall gets a front: on one side of it the wall lies deeper, and that side is air. So whatever comes out of the air stops there,
// while something that is still in front of it all drops past, until it meets the top of the next thing.
// Units are the scenes' own: the picture is 1 tall, x and y are counted from its middle, y goes down.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, hyp = Math.hypot;
export const CELL = 1 / 40;   // of the grid that says which pieces of edge are near

export class Ground {
  // S: the scan, K: its lines, asp: how wide it is
  constructor(S, K, asp) {
    const w = S.mw, h = S.mh, u = h / 270; Object.assign(this, { asp, w, h, S });
    const lit = (x, y) => { const i = Math.round(x), j = Math.round(y); return i >= 0 && j >= 0 && i < w && j < h && (S.surf[(j * w + i) * 4 + 2] > 0 || S.mask[j * w + i] > 127); }, H = (x, y) => S.surf[(Math.round(y) * w + Math.round(x)) * 4];
    // how far the wall stands out on one side of a point: the first few places there that light reaches, across a shadow if need be
    const side = (x, y, a, b) => { let s = 0, c = 0; for (let d = 3; d < 28 && c < 4; d += 1.5) { const X = x + a * d * u, Y = y + b * d * u; if (lit(X, Y)) { s += H(X, Y); c++; } } return c > 1 ? s / c : NaN; };
    const P = this.P = (x, y) => [((x + .5) / w - .5) * asp, (y + .5) / h - .5], T = .026; this.runs = [];
    { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S.mask[y * w + x] > 127) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } this.box = x1 < 0 ? [-asp / 2, -.5, asp / 2, .5] : [...P(x0 - .5, y0 - .5), ...P(x1 + .5, y1 + .5)]; }
    // neither the fold between two walls nor the edge of the light is something to land on
    const fold = p => (S.creases || []).some(c => { const a = c.P[0], b = c.P[c.P.length - 1], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l; return t > -4 && t < l + 4 && Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l < 5; }), rim = p => { for (const [a, b] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) if (!lit(p[0] + a * u, p[1] + b * u)) return true; return false; }, most = (Q, f, k) => { let n = 0, a = 0; for (let i = 0; i < Q.length; i += 5) { a++; if (f(Q[i])) n++; } return n > a * k; };
    for (const c of K.curves) {
      const Q = c.P, m = Q.length; if (m < 12 * u || most(Q, fold, .5)) continue; const at = i => c.closed ? Q[(i + m) % m] : Q[clamp(i, 0, m - 1)], N = new Float32Array(m * 2), D = new Float32Array(m), A = new Int8Array(m); let area = 0;
      for (let i = 0; i < m; i++) { const a = at(i - 4), b = at(i + 4), tx = b[0] - a[0], ty = b[1] - a[1], l = hyp(tx, ty) || 1, nx = -ty / l, ny = tx / l, [x, y] = Q[i], d = side(x, y, nx, ny) - side(x, y, -nx, -ny); N[i * 2] = nx; N[i * 2 + 1] = ny; D[i] = d === d ? clamp(d, -.4, .4) : 0; const q = Q[(i + 1) % m]; area += (x * q[1] - q[0] * y) / 2; }
      let on = 0, up = 0; for (let i = 0; i < m; i++) { let s = 0, k = 0; for (let v = -6; v <= 6; v++) { const j = c.closed ? (i + v + m) % m : i + v; if (j >= 0 && j < m) { s += D[j]; k++; } } s /= k; A[i] = Math.abs(s) > T ? -Math.sign(s) : 0; if (A[i]) { on++; up += A[i]; } }
      const span = hyp(Q[0][0] - Q[m - 1][0], Q[0][1] - Q[m - 1][1]), shut = c.closed || span < m * .10, out = area > 0 ? -1 : 1;   // which side is outside, of something that goes round
      let flat = false; if (on > m * .22) { const main = Math.sign(up); if (Math.abs(up) > on * .72) A.fill(main); else for (let i = 0, last = 0; i < m; i++) { if (A[i]) last = A[i]; else A[i] = last; } }
      else { if (most(Q, rim, .4)) continue; flat = true; const a = Math.abs(area) / (w * h); if (shut && a > .0012 && a < .22) A.fill(out); else if (c.str > .5 && m > 40 * u && !shut) for (let i = 0; i < m; i++) A[i] = Math.abs(N[i * 2 + 1]) > .8 ? -Math.sign(N[i * 2 + 1]) : 0; else continue; }   // a picture painted on the wall still has a top
      // stretches that keep their front
      const add = (a, b, s) => { const L = []; for (let i = a; i <= b; i++) L.push(at(i)); if (L.length > 7 * u) { let k = 0; for (let i = a; i <= b; i++) k += Math.abs(D[(i + m) % m]); this.runs.push({ ...this.lay(L, s, flat, c.closed && b - a >= m), k: k / L.length }); } };
      if (c.closed && A.every(v => v === A[0])) { if (A[0]) add(0, m, A[0]); continue; } let a = 0; for (let i = 1; i <= m; i++) if (i === m || A[i] !== A[a]) { if (A[a]) add(a, i - 1, A[a]); a = i; }
    }
    // What stands out against nothing at all, a gable against the sky, has no line of its own: there the light simply stops. Where the beam itself stops is no such place, nor is the far end of a shadow
    if (!S.room && !S.creases?.length) { const end = (x, y) => { if (S.rim) for (let v = -4; v <= 4; v += 2) for (let q = -4; q <= 4; q += 2) { const i = clamp(x + q, 0, w - 1), j = clamp(y + v, 0, h - 1); if (S.rim[j * w + i]) return true; } return false; }, near = new Uint8Array(w * h); for (const c of this.runs) for (let e = 0; e + 1 < c.Q.length; e++) { const a = c.Q[e], b = c.Q[e + 1], [, ny, l] = Ground.front(a, b), k = Math.ceil(l * h); if (ny < -.3) for (let t = 0; t <= k; t++) { const X = ((a[0] + (b[0] - a[0]) * t / k) / asp + .5) * w, Y = (a[1] + (b[1] - a[1]) * t / k + .5) * h; for (let v = -4; v <= 4; v++) for (let q = -4; q <= 4; q++) { const i = X + q | 0, j = Y + v | 0; if (i >= 0 && j >= 0 && i < w && j < h) near[j * w + i] = 1; } } }
      const all = []; for (let x = 0; x < w; x++) { let gap = 0, was = -1; for (let y = 0; y < h; y++) { if (!lit(x, y)) { gap++; continue; } if (gap > 9 * u && y > 5 && y < h - 6 && lit(x, y + 5 * u) && !end(x, y) && !near[y * w + x]) { const below = H(x, y + 5 * u); if (was < 0 || below - was > T * 2) all.push([x, y]); } gap = 0; if (lit(x, y - 3) && y > 3) was = H(x, y - 3); else if (was < 0) was = H(x, y); } }
      const open = []; for (const [x, y] of all) { let b = null; for (const L of open) { const e = L[L.length - 1]; if (e[0] < x && x - e[0] < 4 && Math.abs(e[1] - y) < 3 + 3 * (x - e[0]) && (!b || Math.abs(e[1] - y) < Math.abs(b[b.length - 1][1] - y))) b = L; } if (b) b.push([x, y]); else open.push([[x, y]]); }
      for (const L of open) { if (L.length < 14 * u) continue; for (let k = 0; k < 8; k++) for (let i = 1, l = L[0][1]; i < L.length - 1; i++) { const v = L[i][1]; L[i][1] = (l + 2 * v + L[i + 1][1]) / 4; l = v; } this.runs.push(this.lay(L, -1, false, false)); } }
    this.prune(); this.bare = false; if (this.tops < .55) this.shelves(); this.knit();
  }
  // one stretch: its points thinned out where it runs straight, and turned so that air is always on the same hand
  lay(L, s, flat, shut) {
    const Q = L.map(p => this.P(p[0], p[1])); if (s < 0) Q.reverse(); const keep = [0], cut = (a, b) => { let d = .0007, k = -1; const [ax, ay] = Q[a], dx = Q[b][0] - ax, dy = Q[b][1] - ay, l = hyp(dx, dy); for (let i = a + 1; i < b; i++) { const e = l > 1e-6 ? Math.abs((Q[i][0] - ax) * dy - (Q[i][1] - ay) * dx) / l : hyp(Q[i][0] - ax, Q[i][1] - ay); if (e > d) { d = e; k = i; } } if (k > 0) { cut(a, k); cut(k, b); } else { const n = Math.ceil(l / .05); for (let i = 1; i < n; i++) keep.push(Math.round(a + (b - a) * i / n)); keep.push(b); } };
    if (shut) { const k = Q.length >> 1; cut(0, k); cut(k, Q.length - 1); } else cut(0, Q.length - 1); return { Q: [...new Set(keep)].map(i => Q[i]), flat, shut };
  }
  // the air is at (-dy, dx) of the way a run goes
  static front(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy) || 1; return [-dy / l, dx / l, l]; }
  prune() {
    // A flat line high up that goes nearly all the way across is where the light ends, not something to land on
    const [x0, y0, x1, y1] = this.box; this.runs = this.runs.filter(r => { let a = 9, b = -9, y = 0; for (const p of r.Q) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); y += p[1]; } y /= r.Q.length; return !(b - a > (x1 - x0) * .72 && y < y0 + (y1 - y0) * .17); });
    // An upright line in the middle of nowhere stops nothing. It counts where it hangs from a top, as the side of whatever that is the top of, or where it stands well out
    const tops = [], tall = r => { let u = 0, l = 0; for (let i = 0; i + 1 < r.Q.length; i++) { const [, ny, q] = Ground.front(r.Q[i], r.Q[i + 1]); l += q; if (Math.abs(ny) > .5) u += q; } return u < l * .12; }; for (const r of this.runs) if (!tall(r)) for (let i = 0; i + 1 < r.Q.length; i++) if (Ground.front(r.Q[i], r.Q[i + 1])[1] < -.5) tops.push(r.Q[i], r.Q[i + 1]);
    const by = r => { const a = r.Q[0], b = r.Q[r.Q.length - 1], p = a[1] < b[1] ? a : b; return tops.some(q => Math.abs(q[0] - p[0]) < .034 && Math.abs(q[1] - p[1]) < .08); }; this.runs = this.runs.filter(r => !tall(r) || by(r) || r.k > .3);
    let t = 0; for (const r of this.runs) for (let i = 0; i + 1 < r.Q.length; i++) { const [, ny, l] = Ground.front(r.Q[i], r.Q[i + 1]); if (ny < -.55 && r.Q[i][1] > y0 + (y1 - y0) * .10 && r.Q[i][1] < y1 - .04) t += l; } this.tops = t;
  }
  // a wall with next to nothing on it gets a few ledges made of light
  shelves() { const [x0, y0, x1, y1] = this.box, W = x1 - x0, T = y1 - y0; this.bare = true; for (const [x, y, l, tilt] of [[.26, .26, .20, .05], [.70, .22, .16, -.06], [.48, .42, .22, -.045], [.17, .56, .16, .06], [.80, .52, .20, -.05], [.44, .72, .24, .04], [.80, .82, .18, -.05]]) { const cx = x0 + x * W, cy = y0 + y * T, a = l * W / 2; if (this.runs.some(r => r.Q.some((p, i) => i && Ground.front(r.Q[i - 1], p)[1] < -.5 && Math.abs(p[0] - cx) < a + .03 && Math.abs(p[1] - cy) < .06))) continue; const Q = []; for (let i = 8; i >= 0; i--) { const t = i / 4 - 1; Q.push([cx + a * t, cy + tilt * a * t * 1.6]); } this.runs.push({ Q, flat: true, shut: false, made: true, k: 1 }); } }
  // every piece of edge, and a grid of which are near
  knit() {
    const n = this.runs.reduce((s, r) => s + r.Q.length - 1, 0), G = this.G = new Float32Array(n * 8), id = this.id = new Int16Array(n), [x0, y0, x1, y1] = this.box; let k = 0;
    const seen = new Set(); this.runs.forEach((r, q) => { r.from = k; r.len = 0; r.up = 0; r.x = 0; r.y = 0; const Q = r.Q; for (let i = 0; i + 1 < Q.length; i++) { const [nx, ny, l] = Ground.front(Q[i], Q[i + 1]), z = [q, Math.round((Q[i][0] + Q[i + 1][0]) * 180), Math.round((Q[i][1] + Q[i + 1][1]) * 180), Math.round(Math.atan2(ny, nx) * 2)].join(); if (l < 1e-5 || (l < .012 && seen.has(z))) continue; seen.add(z); G.set([Q[i][0], Q[i][1], Q[i + 1][0], Q[i + 1][1], nx, ny, l, r.len], k * 8); id[k++] = q; r.len += l; if (ny < -.6) r.up += l; r.x += (Q[i][0] + Q[i + 1][0]) / 2 * l; r.y += (Q[i][1] + Q[i + 1][1]) / 2 * l; } r.to = k; r.x /= r.len || 1; r.y /= r.len || 1; }); this.n = k;
    const R = .034, gx = this.gx = Math.ceil((this.asp + .2) / CELL), gy = this.gy = Math.ceil(1.2 / CELL), B = Array.from({ length: gx * gy }, () => []); for (let i = 0; i < k; i++) { const a = i * 8, c0 = Math.max(0, Math.floor((Math.min(G[a], G[a + 2]) - R + this.asp / 2 + .1) / CELL)), c1 = Math.min(gx - 1, Math.floor((Math.max(G[a], G[a + 2]) + R + this.asp / 2 + .1) / CELL)), r0 = Math.max(0, Math.floor((Math.min(G[a + 1], G[a + 3]) - R + .6) / CELL)), r1 = Math.min(gy - 1, Math.floor((Math.max(G[a + 1], G[a + 3]) + R + .6) / CELL)); for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) B[y * gx + x].push(i); }
    this.start = new Int32Array(gx * gy + 1); let t = 0; B.forEach((b, i) => { this.start[i] = t; t += b.length; }); this.start[gx * gy] = t; this.list = new Int32Array(t); t = 0; for (const b of B) for (const i of b) this.list[t++] = i;
    // tops, as places to aim at: x, y, length, which run, and which way is off
    this.perch = []; this.runs.forEach((r, q) => { let a = null; const end = () => { if (a && a.l > .03) { a.x = (a.x0 + a.x1) / 2; this.perch.push(a); } a = null; }; for (let i = r.from; i < r.to; i++) { const g = i * 8, ny = G[g + 5]; if (ny < -.72) { a ||= { q, l: 0, x0: 9, x1: -9, y: 0, w: 0 }; a.l += G[g + 6]; a.y = (a.y * a.w + (G[g + 1] + G[g + 3]) / 2 * G[g + 6]) / (a.w + G[g + 6]); a.w += G[g + 6]; a.x0 = Math.min(a.x0, G[g], G[g + 2]); a.x1 = Math.max(a.x1, G[g], G[g + 2]); } else end(); } end(); });
    // which of them can be hit from above: nothing else in the way
    for (const p of this.perch) { let c = 0; const N = 7; for (let i = 0; i < N; i++) { const x = p.x0 + (p.x1 - p.x0) * (i + .5) / N; if (!this.perch.some(q => q !== p && q.y < p.y - .015 && x > q.x0 - .01 && x < q.x1 + .01)) c++; } p.open = c / N; }
  }
}
