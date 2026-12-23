// Reads a scan the way a draughtsman would: which parts stand up, which carry, which close on themselves, and how the surface divides.
// Everything is in surface pixels, except the growth field, which is half that size.
const TAU = Math.PI * 2;

export class Structure {
  constructor(K, s) {
    this.K = K; this.s = s; this.w = K.w; this.h = K.h; const V = this.runs((x, y) => Math.abs(y) > .86, 34, 12); this.ledges = this.runs((x, y) => Math.abs(x) > .88, 24, 6);
    this.towers = this.findTowers(V); this.loops = this.findLoops(); this.raster = new Int16Array(this.w * this.h);
    this.ledges.forEach((P, i) => { for (const p of P) for (let d = 0; d < 2; d++) { const j = (Math.round(p[1]) + d) * this.w + Math.round(p[0]); if (j >= 0 && j < this.raster.length) this.raster[j] = i + 1; } }); this.field();
  }
  // stretches of traced line that keep to one direction
  runs(ok, min, miss) {
    const out = []; for (const c of this.K.curves) { const P = c.P, n = P.length; let a = -1, last = 0; const end = () => { if (a >= 0 && last - a >= min) out.push(P.slice(a, last + 1)); a = -1; };
      for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 5)], q = P[Math.min(n - 1, i + 5)], x = q[0] - p[0], y = q[1] - p[1], m = Math.hypot(x, y) || 1; if (ok(x / m, y / m)) { if (a < 0) a = i; last = i; } else if (a >= 0 && i - last > miss) end(); } end(); } return out;
  }
  findTowers(V) {
    const { K, w, h } = this, found = [], R = V.map(P => { let y0 = 1e9, y1 = 0; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } y0 = Math.ceil(y0); y1 = Math.floor(y1); const x = new Float32Array(Math.max(0, y1 - y0 + 1)).fill(-1); for (const p of P) { const i = Math.round(p[1]) - y0; if (i >= 0 && i < x.length) x[i] = p[0]; } for (let i = 1; i < x.length; i++) if (x[i] < 0) x[i] = x[i - 1]; for (let i = x.length - 2; i >= 0; i--) if (x[i] < 0) x[i] = x[i + 1]; return { y0, y1, x }; });
    // a raised piece keeps going down until it meets a floor, a shadow or the end of the light
    const foot = (y1, l, r) => { // following its two edges as it goes
      const n = l.length, k = Math.max(4, Math.min(n - 1, 24)), sl = a => Math.max(-.12, Math.min(.12, (a[n - 1] - a[n - 1 - k]) / k)); let a = l[n - 1], b = r[n - 1], sa = sl(l) * .5, sb = sl(r) * .5, flat = 0, i = 1; const wid = b - a, floor = this.ledges.filter(P => P.length > 60);
      const track = (x, v, y) => { let best = 0, q = .42; for (let d = -2.5; d <= 2.5; d += .5) { const e = K.at(K.S, x + d, y) - Math.abs(d) * .05; if (e > q) { q = e; best = d; } } return best; };
      for (; y1 + i < h - 4; i++) { const y = y1 + i; let da = track(a + sa, sa, y), db = track(b + sb, sb, y); const na = a + sa + da * .3, nb = b + sb + db * .3; sa = Math.max(-.12, Math.min(.12, sa + da * .01)); sb = Math.max(-.12, Math.min(.12, sb + db * .01)); a = na; b = nb; if (b - a < wid * .7) b = a + wid * .7; if (b - a > wid * 1.4) b = a + wid * 1.4; const c = (a + b) / 2, up = K.at(K.H, c, y) - (K.at(K.H, a - 6, y) + K.at(K.H, b + 6, y)) / 2; flat = up < .05 ? flat + 1 : 0;
        if (flat > 5 || !K.lit(c, y) || floor.some(P => P.some(p => Math.abs(p[0] - c) < 1.5 && Math.abs(p[1] - y) < 1.5))) break; l.push(a); r.push(b); }
      const cut = Math.min(flat, l.length - n); if (cut > 0) { l.length -= cut; r.length -= cut; } return y1 + l.length - n; };
    const mk = (y0, y1, l, r, score, made) => found.push({ y0, y1, l, r, n: y1 - y0, score, made, wid: (l[(y1 - y0) >> 1] + r[(y1 - y0) >> 1]) ? r[(y1 - y0) >> 1] - l[(y1 - y0) >> 1] : 0 });
    for (const a of R) for (const b of R) { // two uprights with something between them
      if (a === b) continue; const y0 = Math.max(a.y0, b.y0), y1 = Math.min(a.y1, b.y1), n = y1 - y0; if (n < 34) continue; const m = (y0 + y1) >> 1, xl = a.x[m - a.y0], xr = b.x[m - b.y0], g = xr - xl; if (g < 6 || g > w * .13 || n < g * 1.15) continue;
      let up = 0; for (const f of [.2, .5, .8]) { const y = y0 + n * f, L = a.x[(y - a.y0) | 0], Q = b.x[(y - b.y0) | 0]; up += K.at(K.H, (L + Q) / 2, y) - (K.at(K.H, L - 5, y) + K.at(K.H, Q + 5, y)) / 2; }
      const l = Array.from({ length: n + 1 }, (_, i) => a.x[y0 + i - a.y0]), q = Array.from({ length: n + 1 }, (_, i) => b.x[y0 + i - b.y0]), e = up > .1 ? foot(y1, l, q) : y1;
      mk(y0, e, l, q, (e - y0) * (up > .1 ? 2 : up < -.1 ? 1.1 : .35) * Math.min(1, (e - y0) / g / 3));
    }
    for (const c of K.limbs) { const P = c.P[0][1] < c.P[c.len - 1][1] ? c.P : [...c.P].reverse(), y0 = Math.ceil(P[0][1]), y1 = Math.floor(P[c.len - 1][1]), n = y1 - y0; if (n < 30 || n < c.len * .85) continue; const l = [], r = []; let k = 0; for (let y = y0; y <= y1; y++) { while (k < c.len - 1 && P[k][1] < y) k++; l.push(P[k][0] - P[k][2]); r.push(P[k][0] + P[k][2]); } const e = foot(y1, l, r); mk(y0, e, l, r, (e - y0) * 1.9); }
    for (const c of this.s.creases || []) if (c.tall && c.P.length > 40) { // a corner is a column waiting to happen: half of it on each wall
      const P = c.P[0][1] < c.P[c.P.length - 1][1] ? c.P : [...c.P].reverse(), y0 = Math.ceil(P[0][1]), y1 = Math.floor(P[P.length - 1][1]), W = Math.max(6, w * .021), l = [], r = []; let k = 0; for (let y = y0; y <= y1; y++) { while (k < P.length - 1 && P[k][1] < y) k++; l.push(P[k][0] - W); r.push(P[k][0] + W); } mk(y0, y1, l, r, (y1 - y0) * 4); found[found.length - 1].corner = true; }
    const keep = [], clash = (a, b) => { const y = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), A = a.l[a.n >> 1], B = a.r[a.n >> 1], C = b.l[b.n >> 1], D = b.r[b.n >> 1], x = Math.min(B, D) - Math.max(A, C); return y > .35 * Math.min(a.n, b.n) && x > .4 * Math.min(B - A, D - C); };
    for (const t of found.sort((p, q) => q.score - p.score)) if (keep.length < 9 && t.n > t.wid * 1.7 && t.score > 22 && !keep.some(k => clash(k, t))) keep.push(t);
    for (let t = 0; keep.length < 4 && t < 60; t++) { // a plain wall still gets something to build
      const x = w * (.08 + .84 * Math.random()) | 0, wid = 7 + Math.random() * 9; let y1 = h - 4; while (y1 > 20 && !(K.lit(x, y1) && K.lit(x - wid, y1) && K.lit(x + wid, y1))) y1--; let y0 = y1; while (y0 > 4 && K.lit(x, y0) && K.lit(x - wid, y0) && K.lit(x + wid, y0)) y0--; y0 = Math.max(y0, y1 - h * (.35 + .5 * Math.random()) | 0); const n = y1 - y0; if (n < 40) continue; const T = { y0, y1, n, l: Array(n + 1).fill(x - wid), r: Array(n + 1).fill(x + wid), score: n, made: true, wid: wid * 2 }; if (!keep.some(k => clash(k, T))) keep.push(T);
    } return keep;
  }
  // the same shape, moved and resized: how one real tower turns into a skyline
  echo(T) {
    const { K, w } = this; for (let t = 0; t < 14; t++) { const k = .35 + Math.random() * .6, n = Math.max(24, T.n * k | 0), dx = (Math.random() < .5 ? -1 : 1) * (T.wid * .8 + Math.random() * w * .32), ks = .6 + Math.random() * .5, l = [], r = []; let y1 = T.y1; const bx = (T.l[T.n] + T.r[T.n]) / 2 + dx; if (bx < 8 || bx > w - 8) continue; while (y1 > 20 && !K.lit(bx, y1)) y1--; if (T.y1 - y1 > 40) continue; let ok = 0;
      for (let i = 0; i <= n; i++) { const j = Math.min(T.n, (i / n * T.n) | 0), c = (T.l[j] + T.r[j]) / 2 + dx, q = (T.r[j] - T.l[j]) / 2 * ks; l.push(c - q); r.push(c + q); ok += K.lit(c, y1 - n + i); } if (ok > n * .9) return { y0: y1 - n, y1, n, l, r, wid: T.wid * ks, echo: true }; } return null;
  }
  findLoops() {
    const { K, w, h } = this, out = []; const add = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } x /= P.length; y /= P.length; const N = 96, r = new Float32Array(N); for (const p of P) { const i = (((Math.atan2(p[1] - y, p[0] - x) / TAU) * N % N) + N) % N | 0; r[i] = Math.max(r[i], Math.hypot(p[0] - x, p[1] - y)); }
      const have = r.reduce((s, v) => s + (v > 0), 0); if (have < N * .22) return; for (let i = 0; i < N; i++) if (!r[i]) { let a = 1, b = 1; while (!r[(i - a + N) % N]) a++; while (!r[(i + b) % N]) b++; r[i] = -(r[(i - a + N) % N] * b + r[(i + b) % N] * a) / (a + b); if (r[i] < 0) r[i] = -r[i]; }
      for (let k = 0; k < 2; k++) { const q = r.slice(); for (let i = 0; i < N; i++) r[i] = (q[(i + N - 1) % N] + 2 * q[i] + q[(i + 1) % N]) / 4; } const md = r.slice().sort()[N >> 1]; if (r.filter(v => Math.abs(v - md) < md * .14).length > N * .7) for (let i = 0; i < N; i++) r[i] = Math.max(md * .9, Math.min(md * 1.06, r[i])); // a round thing with something stuck to it is still round
      const m = r.reduce((s, v) => s + v, 0) / N; if (m < 7 || m > h * .42) return; let sd = 0; for (const v of r) sd += (v - m) ** 2; out.push({ x, y, r, m, round: 1 - Math.sqrt(sd / N) / m }); };
    for (const c of K.curves) { const P = c.P, n = P.length; let turn = 0; for (let i = 8; i < n - 8; i += 4) { const a = Math.atan2(P[i][1] - P[i - 8][1], P[i][0] - P[i - 8][0]), b = Math.atan2(P[i + 8][1] - P[i][1], P[i + 8][0] - P[i][0]); turn += Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 2; } if (c.closed || (Math.abs(turn) > 4.2 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < n * .22)) add(P); }
    if (this.s.halo) { const P = [], m = this.s.halo; for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const j = y * w + x; if (m[j] && !(m[j - 1] && m[j + 1] && m[j - w] && m[j + w])) P.push([x, y]); } if (P.length > 40) add(P); }
    const keep = []; for (const l of out.sort((a, b) => b.round * b.m - a.round * a.m)) if (!keep.some(k => Math.hypot(k.x - l.x, k.y - l.y) < 9)) keep.push(l); if (!keep.length) { let x = 0, y = 0, n = 0; for (let j = 0; j < K.mask.length; j += 5) if (K.mask[j] > 127) { x += j % w; y += (j / w) | 0; n++; } if (n) keep.push({ x: x / n, y: y / n, r: new Float32Array(96).fill(h * .16), m: h * .16, round: 1 }); } return keep.slice(0, 7);
  }
  // Half-size maps for growth: two arrival times, which piece of surface this is, and how far the nearest edge is
  field() {
    const { K, w, h } = this, W = this.gw = w >> 1, H = this.gh = h >> 1, n = W * H, E = this.E = new Float32Array(n), id = new Float32Array(n), D = new Float32Array(n); this.geo = new Float32Array(n * 4); this.ok = new Uint8Array(n);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x, i = y * 2 * w + x * 2; E[j] = Math.max(K.S[i], K.S[i + 1] || 0, K.S[i + w] || 0); this.ok[j] = K.mask[i] > 127 ? 1 : 0; D[j] = E[j] > .5 ? 0 : 99; }
    const rel = (j, k, c) => { if (k >= 0 && k < n && D[k] + c < D[j]) D[j] = D[k] + c; }; for (let j = 0; j < n; j++) { rel(j, j - 1, 1); rel(j, j - W, 1); rel(j, j - W - 1, 1.41); rel(j, j - W + 1, 1.41); } for (let j = n - 1; j >= 0; j--) { rel(j, j + 1, 1); rel(j, j + W, 1); rel(j, j + W + 1, 1.41); rel(j, j + W - 1, 1.41); }
    const seen = new Uint8Array(n); let c = 0; for (let j0 = 0; j0 < n; j0++) { if (seen[j0] || !this.ok[j0] || E[j0] > .4) continue; const v = ((c++ * .618034 + .13) % 1), q = [j0]; seen[j0] = 1; while (q.length) { const j = q.pop(), x = j % W; id[j] = v; for (const k of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (k >= 0 && k < n && !seen[k] && this.ok[k] && E[k] <= .4) { seen[k] = 1; q.push(k); } } }
    for (let j = 0; j < n; j++) { this.geo[j * 4] = this.geo[j * 4 + 1] = 9999; this.geo[j * 4 + 2] = id[j]; this.geo[j * 4 + 3] = D[j]; }
  }
  // How long growth takes to reach every point from a seed. Edges are slow to cross, so a form fills up before it spills over
  spread(ch, X, Y) {
    const { gw: W, gh: H, E, ok, geo } = this, n = W * H, T = new Int32Array(n).fill(1e8), B = []; let x = Math.max(1, Math.min(W - 2, X / 2 | 0)), y = Math.max(1, Math.min(H - 2, Y / 2 | 0)); const s = y * W + x; T[s] = 0; B[0] = [s]; let max = 0;
    for (let b = 0; b < B.length; b++) { const q = B[b]; if (!q) continue; for (const j of q) { if (T[j] !== b) continue; max = b; const u = j % W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const v = u + dx, k = j + dy * W + dx; if (v < 0 || v >= W || k < 0 || k >= n || !ok[k]) continue; const t = b + Math.max(1, Math.round((dx && dy ? 5.66 : 4) * (1 + 7 * Math.min(1.2, E[k])))); if (t < T[k]) { T[k] = t; (B[t] ||= []).push(k); } } } B[b] = null; }
    for (let j = 0; j < n; j++) geo[j * 4 + ch] = T[j] > 9e7 ? 9999 : T[j] / 4; return max / 4;
  }
}
