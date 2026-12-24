// Reads a scan as a place to stand, hide and bleed on. No DOM or graphics, so it runs in a worker or a test.
// World units: she is 1.62 tall, x is centred, y goes up, z comes out of the wall. The picture is 10 tall where there is room for her,
// and taller than that, so that everybody in it is smaller, where shelves are low and ledges narrow (sizeFor). setTall comes before anything is made of a scan
export let TALL = 10;
export const setTall = v => { TALL = v; };
export const SIZES = [1, .9, .82, .74, .67, .6, .54, .5];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), BODY = [[.12, .17], [.25, .17], [.4, .18], [.55, .18], [.7, .2], [.85, .14], [1, .12], [1.1, .12]];   // how high up her, and half how wide she is there

export function blur(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1, X = v => clamp(v, 0, w - 1), Y = v => clamp(v, 0, h - 1);
  for (let y = 0; y < h; y++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * w + X(k)]; for (let x = 0; x < w; x++) { t[y * w + x] = s / n; s += a[y * w + X(x + r + 1)] - a[y * w + X(x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Y(k) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Y(y + r + 1) * w + x] - t[Y(y - r) * w + x]; } }
  return o;
}

export class Terrain {
  constructor(s, { trim = true } = {}) {
    const w = this.w = s.mw, h = this.h = s.mh, n = w * h; this.aspect = s.aspect; this.k = TALL / h; this.W = TALL * s.aspect;
    const H = this.H = new Float32Array(n), L = this.L = new Float32Array(n), ok = this.ok = new Uint8Array(n);
    for (let j = 0; j < n; j++) { H[j] = s.surf[j * 4]; L[j] = s.surf[j * 4 + 3]; ok[j] = s.surf[j * 4 + 2] > .5 && s.mask[j] > 127 ? 1 : 0; }
    // how much of the relief is noise: what a small blur removes, on the calmest half of the picture
    const b = blur(H, w, h, 2), d = []; for (let j = 0; j < n; j += 7) if (ok[j]) d.push(Math.abs(H[j] - b[j])); d.sort((x, y) => x - y); this.noise = Math.max(.0008, (d[(d.length * .4) | 0] || 0) * 2.2);
    // Depth for the world: big steps compressed, small ones lifted, each judged against its surroundings (divisive normalisation)
    const m = Float32Array.from(ok), r1 = Math.round(w / 11), bw = blur(m, w, h, r1), base = blur(H.map((v, j) => v * m[j]), w, h, r1); for (let j = 0; j < n; j++) base[j] = bw[j] > .02 ? base[j] / bw[j] : 0;
    const det = H.map((v, j) => ok[j] ? v - base[j] : 0), e = blur(blur(det.map(v => v * v), w, h, Math.round(w / 9)), w, h, Math.round(w / 9)), s0 = Math.max(.035, 9 * this.noise);
    const Z = this.Z = new Float32Array(n); for (let j = 0; j < n; j++) Z[j] = .62 * Math.tanh(base[j] * 1.4) + .52 * Math.tanh(det[j] / (Math.sqrt(e[j]) * .85 + s0) * .8);
    this.zs = blur(Z, w, h, 1);
    this.ledges = this.trace(); this.limbs = []; if (trim) this.trim();
  }
  cx(x) { return (x / this.W + .5) * this.w - .5; }
  cy(y) { return (1 - y / TALL) * this.h - .5; }
  wx(c) { return ((c + .5) / this.w - .5) * this.W; }
  wy(r) { return (1 - (r + .5) / this.h) * TALL; }
  at(F, x, y) { const u = clamp(this.cx(x), 0, this.w - 1.001), v = clamp(this.cy(y), 0, this.h - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, w = this.w, k = j * w + i; return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + w] * (1 - a) + F[k + w + 1] * a) * b; }
  z(x, y) { return this.at(this.zs, x, y); }
  lit(x, y) { const c = Math.round(this.cx(x)), r = Math.round(this.cy(y)); return c >= 0 && r >= 0 && c < this.w && r < this.h && !!this.ok[r * this.w + c]; }

  // ---- room: how large somebody may be who stands there, 1 for her full size, without sticking out of the light, through whatever is above and stands out further, or over both ends of a narrow ledge
  holds(l, x, t) {
    const y = l.y(x), H = 1.62 * t; if (!l.wide && (x - .25 * t < l.x0 - .045 || x + .25 * t > l.x1 + .045)) return false; const zb = .5 * this.z(x, y + .22) + .5 * this.z(x, y - .05) + .17; let bad = 0, all = 0; const on = (u, v, w) => { const X = x + u * t, Y = y + v * H; all += w; if (!this.lit(X, Y) || this.z(X, Y) > zb) bad += w; };
    for (const [v, w] of BODY) for (let u = -1; u <= 1; u += .5) on(u * w, v, 1); for (const u of [-.52, -.38, .38, .52]) on(u, .74, .9); return bad <= all * .06;
  }
  room(l, x) { for (const t of SIZES) if (this.holds(l, x, t)) return t; return 0; }
  // Ledges are kept where somebody can stand on them. If that leaves too little of this wall, a little less room will do
  trim() {
    const step = .12, L = this.ledges, total = L.reduce((s, l) => s + l.len, 0); for (const l of L) { const n = Math.max(1, Math.round((l.x1 - l.x0) / step)), R = l.R = new Float32Array(n + 1); for (let i = 0; i <= n; i++) R[i] = this.room(l, l.x0 + (l.x1 - l.x0) * i / n); const { x0, x1 } = l; l.room = x => R[Math.round(clamp((x - x0) / (x1 - x0)) * n)]; }
    for (const need of [.8, .66, .5]) { const out = []; for (const l of L) { const n = l.R.length - 1, w = (l.x1 - l.x0) / n, near = i => { for (let e = -1; e <= 1; e++) if (l.R[i + e] >= need) return true; return false; }; let a = -1; for (let i = 0; i <= n + 1; i++) { const ok = i <= n && near(i); if (ok && a < 0) a = i; if (!ok && a >= 0) { const x0 = l.x0 + a * w, x1 = l.x0 + (i - 1) * w; if (x1 - x0 >= .30) { let len = 0; for (let x = x0; x < x1; x += .1) len += Math.hypot(.1, l.y(Math.min(x1, x + .1)) - l.y(x)); out.push(a === 0 && i > n ? l : { ...l, x0, x1, len, score: l.score * len / l.len }); } a = -1; } } } if (out.reduce((s, l) => s + l.len, 0) > total * .45 && out.length > 3) { this.ledges = out; break; } }
    this.ledges.forEach((l, i) => { l.id = i; });
  }

  // ---- ledges: places where what is just below sticks out further than what is just above
  trace() {
    const { w, h, H, L, ok } = this, n = w * h, up = new Float32Array(n), ink = new Float32Array(n), Ls = blur(L, w, h, 1);
    for (let x = 0; x < w; x++) for (let y = 4; y < h - 4; y++) {
      const j = y * w + x; if (!ok[j] || !ok[j - 4 * w] || !ok[j + 3 * w]) continue;
      up[j] = (H[j + w] + H[j + 2 * w] + H[j + 3 * w] - H[j - w] - H[j - 2 * w] - H[j - 3 * w]) / 3; ink[j] = Math.abs(Ls[j + 2 * w] - Ls[j - 2 * w]);
    }
    const tau = Math.max(5.5 * this.noise, .013); let out = this.tracks(up, tau, 'stone');
    const total = out.reduce((s, l) => s + l.len, 0);
    if (total < this.W * 1.1) out = out.concat(this.tracks(ink, .11, 'line').map(l => (l.score *= .35, l)));
    // keep the best of any that crowd each other
    out.sort((a, b) => b.score - a.score); const keep = [];
    for (const l of out) {
      let clash = false;
      for (const k of keep) { const a = Math.max(l.x0, k.x0), b = Math.min(l.x1, k.x1); if (b - a < .35 * (l.x1 - l.x0)) continue; let s = 0, c = 0; for (let x = a; x <= b; x += .15) { s += Math.abs(l.y(x) - k.y(x)); c++; } if (c && s / c < .5) { clash = true; break; } }
      if (!clash) keep.push(l); if (keep.length >= 46) break;
    }
    keep.forEach((l, i) => { l.id = i; }); return keep;
  }
  tracks(F, tau, kind) {
    const { w, h, k } = this, live = [], done = [], tall = Math.round(h * .045);
    for (let x = 2; x < w - 2; x++) {
      const c = [];
      for (let y = 4; y < h - 4; y++) {
        if (F[y * w + x] <= tau) continue; const y0 = y; let m = 0, s = 0; while (y < h - 4 && F[y * w + x] > tau) { m = Math.max(m, F[y * w + x]); s += F[y * w + x]; y++; } const len = y - y0, mean = s / len;
        if (len > tall && m < 1.9 * mean) { c.push({ y: y0 + Math.min(.42 * len, tall * .8), f: mean, wide: 1 }); continue; }   // a floor or a deep top: stand towards the back
        for (let q = y0; q < y; q++) { const v = F[q * w + x]; if (v < .5 * m) continue; let top = true; for (let e = -4; e <= 4 && top; e++) if (F[(q + e) * w + x] > v || (e < 0 && F[(q + e) * w + x] === v)) top = false; if (top) c.push({ y: q, f: v }); }
      }
      c.sort((a, b) => b.f - a.f);
      for (const q of c) { let best = null, bd = 2.6; for (const t of live) { if (t.hit === x) continue; const g = x - t.x, d = Math.abs(q.y - (t.y + t.s * g)) - .3 * (g - 1); if (d < bd) { bd = d; best = t; } } if (best) { const g = x - best.x; best.s = best.s * .8 + clamp((q.y - best.y) / g, -1.4, 1.4) * .2; best.x = x; best.y = q.y; best.hit = x; best.P.push([x, q.y, q.f]); best.wide += q.wide ? 1 : 0; } else { const t = { x, y: q.y, s: 0, hit: x, P: [[x, q.y, q.f]], wide: q.wide ? 1 : 0 }; live.push(t); } }
      for (let i = live.length - 1; i >= 0; i--) if (x - live[i].x > 4) done.push(...live.splice(i, 1));
    }
    done.push(...live); const out = [];
    for (const t of done) {
      if (t.P.length < 9) continue; const xs = [], x0 = t.P[0][0], x1 = t.P.at(-1)[0], ys = new Float32Array(x1 - x0 + 1), fs = []; let i = 0;
      for (let x = x0; x <= x1; x++) { while (i < t.P.length - 1 && t.P[i + 1][0] <= x) i++; const a = t.P[i], b = t.P[Math.min(i + 1, t.P.length - 1)], f = b[0] > a[0] ? (x - a[0]) / (b[0] - a[0]) : 0; ys[x - x0] = a[1] + (b[1] - a[1]) * f; } for (const p of t.P) fs.push(p[2]);
      const med = ys.map((_, q) => { const v = []; for (let e = -3; e <= 3; e++) v.push(ys[clamp(q + e, 0, ys.length - 1)]); v.sort((a, b) => a - b); return v[3]; }), R = 4, sm = med.map((_, q) => { let s = 0, c = 0; for (let e = -R; e <= R; e++) if (q + e >= 0 && q + e < med.length && q - e >= 0 && q - e < med.length) { s += med[q + e]; c++; } return s / c; });
      // break where it is too steep to skate
      let a = 0; const cut = b => { if (b - a >= 9) out.push(this.ledge(x0 + a, sm.slice(a, b), fs.reduce((p, q) => p + q, 0) / fs.length / tau, kind, t.wide > t.P.length * .5)); a = b; };
      let steep = 0; for (let q = 1; q < sm.length; q++) { if (Math.abs(sm[q] - sm[q - 1]) > 1.25) { if (!steep) { cut(q); steep = 1; } a = q + 1; } else steep = 0; } cut(sm.length);
    }
    return out.filter(Boolean);
  }
  ledge(c0, rows, strength, kind, wide) {
    const { k } = this, x0 = this.wx(c0), x1 = this.wx(c0 + rows.length - 1), dx = k * (this.W / TALL) * (this.h / this.w); let len = 0; const Y = Float32Array.from(rows, r => this.wy(r)); for (let i = 1; i < Y.length; i++) len += Math.hypot(dx, Y[i] - Y[i - 1]);
    // she must fit in the light: room for a body above, and not hanging off the picture
    let fit = 0; for (let i = 0; i < Y.length; i += 2) if (this.lit(x0 + i * dx, Y[i] + 1.0) && Y[i] < TALL - .9 && Y[i] > .12) fit++; if (fit < Y.length * .3 || len < .32) return null;
    const y = x => { const f = clamp((x - x0) / dx, 0, Y.length - 1.0001), i = f | 0; return Y.length < 2 ? Y[0] : Y[i] + (Y[i + 1] - Y[i]) * (f - i); };
    return { x0, x1, dx, Y, y, len, kind, wide, strength, score: len * (.45 + Math.min(1, strength / 4)), slope: x => (y(x + .12) - y(x - .12)) / .24 };
  }
}

// How large everybody should be on this wall: as large as they can be and still fit in most of the places where a smaller one would. 1 is a sixth of the picture's height
export function sizeFor(s) {
  const was = TALL; TALL = 10; try {
    const T = new Terrain(s, { trim: false }), P = []; for (const l of T.ledges) { const w = l.x1 - l.x0, e = Math.min(.27, w / 2), n = Math.max(1, Math.round((w - 2 * e) / .3)); for (let i = 0; i <= n; i++) P.push(T.room(l, l.x0 + e + (w - 2 * e) * i / n)); } if (P.length < 8) return 1; const part = t => P.filter(p => p >= t - 1e-6).length / P.length, most = part(SIZES.at(-1)); return SIZES.find(t => part(t) >= most * .85) || 1;
  } finally { TALL = was; }
}
