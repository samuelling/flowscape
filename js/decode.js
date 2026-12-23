// Pure maths: turning stripe recordings into maps. No DOM, so it can be tested alone.
// Convention everywhere: row 0 is the top, coordinates are normalised 0..1 unless noted.

export const grayToBin = g => { g ^= g >> 8; g ^= g >> 4; g ^= g >> 2; g ^= g >> 1; return g; };

export function levelsFor(size, cell) { return Math.max(1, Math.ceil(Math.log2(size / cell))); }

// Collects (pattern, inverse) pairs one level at a time, coarsest stripe first.
export class StripeDecoder {
  constructor(w, h) {
    this.w = w; this.h = h; const n = w * h;
    this.plane = [[], []];              // pattern minus inverse, in 64ths, for each level
    this.sum = new Float32Array(n); this.nSum = 0;
  }
  // k: the level, when one is shot again and takes the old one's place
  add(axis, pos, inv, k = this.plane[axis].length) {
    const n = this.w * this.h, D = this.plane[axis][k] ||= new Int16Array(n);
    for (let i = 0; i < n; i++) { D[i] = Math.round((pos[i] - inv[i]) * 64); this.sum[i] += (pos[i] + inv[i]) * 0.5; }
    this.nSum++;
  }
  // projW/H in projector pixels, cell = finest stripe width in projector pixels
  finish({ projW, projH, cell, threshold = 0.12 }) {
    const { w, h } = this, n = w * h;
    const amp = new Float32Array(n), code = [0, 1].map(() => new Uint16Array(n)), least = new Float32Array(n).fill(1e9); let nCoarse = 0;   // contrast over the coarse levels; the least of all the wide ones
    for (let a = 0; a < 2; a++) this.plane[a].forEach((D, k) => { const c = code[a], some = k >= 1 && k <= 3, wide = cell << (this.plane[a].length - 1 - k) >= 32; if (some) nCoarse++; for (let i = 0; i < n; i++) { const d = D[i]; c[i] = (c[i] << 1) | (d > 0 ? 1 : 0); const m = (d < 0 ? -d : d) / 64; if (some) amp[i] += m; if (wide && m < least[i]) least[i] = m; } });
    for (let i = 0; i < n; i++) amp[i] /= Math.max(1, nCoarse);
    const p98 = percentile(amp, 0.98);
    const thr = Math.max(4, threshold * p98);
    const valid = new Uint8Array(n);
    for (let i = 0; i < n; i++) valid[i] = amp[i] > thr ? 1 : 0;
    const size = [projW, projH], pos = [new Float32Array(n), new Float32Array(n)], effCell = [cell, cell];
    for (let a = 0; a < 2; a++) {
      const L = this.plane[a].length;
      // how much modulation survives at each level, among pixels that saw the coarse stripes
      const mtf = this.plane[a].map(D => { let s = 0, c = 0; for (let i = 0; i < n; i += 7) if (valid[i]) { s += Math.abs(D[i]) / 64 / amp[i]; c++; } return c ? s / c : 0; });
      let use = L;
      while (use > 3 && mtf[use - 1] < 0.18) use--;
      const drop = L - use, step = cell * (1 << drop);
      effCell[a] = step;
      for (let i = 0; i < n; i++) { const x = (grayToBin(code[a][i] >> drop) + 0.5) * step; if (valid[i] && x > size[a] + step) valid[i] = 0; pos[a][i] = x; }
    }
    despeckle(pos, valid, w, h, Math.max(...effCell) * 6);
    // cells are quantised; averaging within a smooth patch recovers sub-cell position
    const cov = coverage(valid);
    const pxPerProj = Math.sqrt(Math.max(1, cov * n) / (projW * projH));
    const r = Math.min(6, Math.max(2, Math.ceil(Math.max(...effCell) * pxPerProj)));
    const smooth = [0, 1].map(a => patchMean(pos[a], valid, w, h, r, effCell[a] * (r + 1.5)));
    const light = new Float32Array(n);
    for (let i = 0; i < n; i++) light[i] = this.sum[i] / this.nSum;
    return { w, h, projW, projH, px: smooth[0], py: smooth[1], valid, amp, least, light, coverage: cov, effCell, peak: p98 };
  }
}

export function percentile(arr, q, stride = 0) {
  stride = stride || Math.max(1, Math.floor(arr.length / 20000));
  const s = []; for (let i = 0; i < arr.length; i += stride) s.push(arr[i]);
  s.sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0;
}
function coverage(v) { let c = 0; for (let i = 0; i < v.length; i++) c += v[i]; return c / v.length; }

// A single misread bit throws a pixel far from its neighbours: replace by the 3x3 median, or drop it.
function despeckle(pos, valid, w, h, far) {
  const src = pos.map(p => p.slice()), v0 = valid.slice(), b = new Float32Array(9);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (!v0[i]) continue;
    let bad = false;
    for (let a = 0; a < 2; a++) {
      let k = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = i + dy * w + dx; if (v0[j]) b[k++] = src[a][j];
      }
      if (k < 4) { bad = true; break; }
      for (let p = 1; p < k; p++) { const t = b[p]; let q = p - 1; while (q >= 0 && b[q] > t) { b[q + 1] = b[q]; q--; } b[q + 1] = t; }
      const m = b[k >> 1];
      pos[a][i] = Math.abs(src[a][i] - m) > far ? m : src[a][i];
    }
    if (bad) valid[i] = 0;
  }
}

function patchMean(src, valid, w, h, r, tol) {
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = src[i]; if (!valid[i]) { out[i] = c; continue; } let s = 0, n = 0;
    // symmetric pairs only, so a slope is not biased near an edge
    for (let dy = 0; dy <= r; dy++) for (let dx = dy ? -r : 1; dx <= r; dx++) {
      const x1 = x + dx, y1 = y + dy, x2 = x - dx, y2 = y - dy;
      if (x1 < 0 || x2 < 0 || x1 >= w || x2 >= w || y1 >= h || y2 < 0) continue;
      const j = y1 * w + x1, k = y2 * w + x2;
      if (!valid[j] || !valid[k]) continue;
      if (Math.abs(src[j] - c) > tol || Math.abs(src[k] - c) > tol) continue;
      s += src[j] + src[k]; n += 2;
    }
    out[i] = n ? (s + c) / (n + 1) : c;
  }
  return out;
}

// ---- plane + parallax: a flat surface maps camera to projector by a homography,
// so whatever the best homography cannot explain is relief.
function solve(A, b, n) {
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12) return null;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const x = new Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  return x;
}
export function fitHomography(pts) { // pts: [u,v,x,y][] with values roughly in -1..1
  const A = Array.from({ length: 8 }, () => new Array(8).fill(0)), b = new Array(8).fill(0);
  for (const [u, v, x, y] of pts) {
    const r1 = [u, v, 1, 0, 0, 0, -u * x, -v * x], r2 = [0, 0, 0, u, v, 1, -u * y, -v * y];
    for (let i = 0; i < 8; i++) { b[i] += r1[i] * x + r2[i] * y; for (let j = 0; j < 8; j++) A[i][j] += r1[i] * r1[j] + r2[i] * r2[j]; }
  }
  return solve(A, b, 8);
}
export const applyH = (H, u, v) => { const d = H[6] * u + H[7] * v + 1; return [(H[0] * u + H[1] * v + H[2]) / d, (H[3] * u + H[4] * v + H[5]) / d]; };

// near: how close, in projector pixels, a point must lie to count as on the plane
export function relief(dec, seed = 7, near = Math.max(3, ...dec.effCell)) {
  const { w, h, px, py, valid, projW, projH } = dec, n = w * h;
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const idx = []; for (let t = 0; t < 60000 && idx.length < 3000; t++) { const i = Math.floor(rnd() * n); if (valid[i]) idx.push(i); }
  const height = new Float32Array(n);
  if (idx.length < 200) return { height, scale: 0, H: null };
  const S = projW / 2, cell = Math.max(...dec.effCell);
  const P = idx.map(i => [(i % w) / w * 2 - 1, ((i / w) | 0) / h * 2 - 1, px[i] / S - 1, (py[i] - projH / 2) / S]);
  const tol = near / S;
  let best = null, bc = -1;
  for (let it = 0; it < 400; it++) {
    const H = fitHomography([0, 0, 0, 0].map(() => P[Math.floor(rnd() * P.length)])); if (!H) continue;
    let c = 0; for (const p of P) { const q = applyH(H, p[0], p[1]); if (Math.abs(q[0] - p[2]) < tol && Math.abs(q[1] - p[3]) < tol) c++; }
    if (c > bc) { bc = c; best = H; }
  }
  if (!best) return { height, scale: 0, H: null };
  for (let k = 0; k < 3; k++) {
    const inl = P.filter(p => { const q = applyH(best, p[0], p[1]); return Math.hypot(q[0] - p[2], q[1] - p[3]) < tol * 1.5; });
    if (inl.length > 20) best = fitHomography(inl) || best;
  }
  // direction of parallax = leading axis of the leftovers
  let xx = 0, xy = 0, yy = 0;
  const R = P.map(p => { const q = applyH(best, p[0], p[1]), r = [p[2] - q[0], p[3] - q[1]]; xx += r[0] * r[0]; xy += r[0] * r[1]; yy += r[1] * r[1]; return r; });
  const th = 0.5 * Math.atan2(2 * xy, xx - yy); let ax = Math.cos(th), ay = Math.sin(th);
  let skew = 0; for (const r of R) skew += (r[0] * ax + r[1] * ay) ** 3;
  if (skew < 0) { ax = -ax; ay = -ay; }         // things usually stick out of the main plane
  const scale = percentile(R.map(r => Math.abs(r[0] * ax + r[1] * ay) * S), 0.97, 1), norm = Math.max(scale, 2.5 * cell);
  for (let i = 0; i < n; i++) if (valid[i]) {
    const q = applyH(best, (i % w) / w * 2 - 1, ((i / w) | 0) / h * 2 - 1);
    const r = ((px[i] / S - 1 - q[0]) * ax + ((py[i] - projH / 2) / S - q[1]) * ay) * S / norm;
    height[i] = Math.max(-1.5, Math.min(1.5, r));
  }
  return { height, scale, H: best, planeShare: bc / P.length };
}

// ---- fill holes by averaging down a pyramid and filling back up
export function pushPull(data, weight, w, h, ch) {
  const pyr = [{ d: data, a: weight, w, h }];
  while (pyr.at(-1).w > 1 || pyr.at(-1).h > 1) {
    const p = pyr.at(-1), W = Math.ceil(p.w / 2), H = Math.ceil(p.h / 2), d = new Float32Array(W * H * ch), a = new Float32Array(W * H);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x, j = (y >> 1) * W + (x >> 1), k = Math.min(1, p.a[i]); if (!k) continue;
      a[j] += k; for (let c = 0; c < ch; c++) d[j * ch + c] += p.d[i * ch + c] * k;
    }
    for (let j = 0; j < a.length; j++) if (a[j]) for (let c = 0; c < ch; c++) d[j * ch + c] /= a[j];
    pyr.push({ d, a, w: W, h: H });
  }
  for (let l = pyr.length - 2; l >= 0; l--) {
    const p = pyr[l], q = pyr[l + 1];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x, k = Math.min(1, p.a[i]); if (k >= 1) continue;
      const fx = Math.max(0, Math.min(q.w - 1, (x + .5) / 2 - .5)), fy = Math.max(0, Math.min(q.h - 1, (y + .5) / 2 - .5));
      const x0 = fx | 0, y0 = fy | 0, x1 = Math.min(q.w - 1, x0 + 1), y1 = Math.min(q.h - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
      for (let c = 0; c < ch; c++) {
        const g = (X, Y) => q.d[(Y * q.w + X) * ch + c];
        const up = (g(x0, y0) * (1 - tx) + g(x1, y0) * tx) * (1 - ty) + (g(x0, y1) * (1 - tx) + g(x1, y1) * tx) * ty;
        p.d[i * ch + c] = p.d[i * ch + c] * k + up * (1 - k);
      }
    }
  }
  return data;
}

// Projector pixel -> camera position, on a grid
export function invertMap(dec, gw = 480) {
  const { w, h, px, py, valid, projW, projH } = dec, gh = Math.round(gw * projH / projW);
  const uv = new Float32Array(gw * gh * 2), cnt = new Float32Array(gw * gh);
  for (let i = 0; i < w * h; i++) if (valid[i]) {     // splat each camera pixel bilinearly
    const gx = px[i] / projW * gw - .5, gy = py[i] / projH * gh - .5, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const u = (i % w + .5) / w, v = (((i / w) | 0) + .5) / h;
    for (let k = 0; k < 4; k++) {
      const X = x0 + (k & 1), Y = y0 + (k >> 1); if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue;
      const a = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy), j = Y * gw + X;
      uv[j * 2] += u * a; uv[j * 2 + 1] += v * a; cnt[j] += a;
    }
  }
  let mean = 0, m = 0; for (const c of cnt) if (c > .01) { mean += c; m++; } mean /= Math.max(1, m);
  const conf = new Float32Array(gw * gh);
  for (let j = 0; j < cnt.length; j++) if (cnt[j] > .01) { uv[j * 2] /= cnt[j]; uv[j * 2 + 1] /= cnt[j]; conf[j] = Math.min(1, cnt[j] / (mean * .4)); }
  const solid = closeHoles(conf, gw, gh);
  pushPull(uv, conf, gw, gh, 2);
  const warp = new Float32Array(gw * gh * 4);
  for (let j = 0; j < conf.length; j++) { warp[j * 4] = uv[j * 2]; warp[j * 4 + 1] = uv[j * 2 + 1]; warp[j * 4 + 2] = solid[j]; warp[j * 4 + 3] = 1; }
  return { warp, gw, gh };
}
// confidence with pinholes closed (dilate, then erode)
function closeHoles(a, w, h) {
  let s = Float32Array.from(a, v => v > .15 ? 1 : 0);
  const pass = f => {
    const o = new Float32Array(s.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      o[i] = f(s[i], x ? s[i - 1] : s[i], x < w - 1 ? s[i + 1] : s[i], y ? s[i - w] : s[i], y < h - 1 ? s[i + w] : s[i]);
    }
    s = o;
  };
  pass(Math.max); pass(Math.max); pass(Math.min); pass(Math.min); return s;
}

export function blur(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), n = 2 * r + 1, X = v => Math.max(0, Math.min(w - 1, v)), Y = v => Math.max(0, Math.min(h - 1, v));
  for (let y = 0; y < h; y++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * w + X(k)]; for (let x = 0; x < w; x++) { t[y * w + x] = s / n; s += a[y * w + X(x + r + 1)] - a[y * w + X(x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[Y(k) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Y(y + r + 1) * w + x] - t[Y(y - r) * w + x]; } }
  return o;
}

// a light smoothing that will not cross a step
function calm(H, w, h) { const o = H.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, c = H[i]; let s = 2 * c, n = 2; for (const j of [i - 1, i + 1, i - w, i + w]) { const k = 1 / (1 + ((H[j] - c) / .035) ** 2); s += H[j] * k; n += k; } o[i] = s / n; } return o; }

// The camera sees more than the light reaches. What matters is the part the light falls on, so that part becomes the whole picture: everything is traced finer there, and every scene and game is laid out to fill it.
// Never narrower than the surface is stored, and never a very tall or very wide strip
export function closeUp(dec, photo = null, tint = null, mw = 480) {
  const { w, h, valid } = dec, X = new Uint32Array(w), Y = new Uint32Array(h); let n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (valid[y * w + x]) { X[x]++; Y[y]++; n++; } if (n < 400) return { dec, photo, tint, part: 1 };
  const ends = L => { let a = 0, b = L.length - 1, s = 0; while (a < b && (s += L[a]) < n * .002) a++; s = 0; while (b > a && (s += L[b]) < n * .002) b--; return [a, b + 1]; }, m = Math.round(w * .02); let [x0, x1] = ends(X), [y0, y1] = ends(Y); x0 -= m; x1 += m; y0 -= m; y1 += m;
  const grow = (a, b, want, most) => { const d = Math.max(0, want - (b - a)) / 2; a -= d; b += d; if (a < 0) { b -= a; a = 0; } if (b > most) { a -= b - most; b = most; } return [Math.max(0, Math.round(a)), Math.min(most, Math.round(b))]; };
  [x0, x1] = grow(x0, x1, mw, w); [y0, y1] = grow(y0, y1, mw * .5, h); [x0, x1] = grow(x0, x1, (y1 - y0) * 1.25, w); [y0, y1] = grow(y0, y1, (x1 - x0) / 2.3, h);
  const W = x1 - x0, H = y1 - y0; if (W > w * .94 && H > h * .94) return { dec, photo, tint, part: 1 };
  const cut = (A, k = 1) => { if (!A) return A; const o = new A.constructor(W * H * k); for (let y = 0; y < H; y++) o.set(A.subarray(((y + y0) * w + x0) * k, ((y + y0) * w + x1) * k), y * W * k); return o; }, d = { ...dec, w: W, h: H }; for (const [k, v] of Object.entries(dec)) if (ArrayBuffer.isView(v) && v.length === w * h) d[k] = cut(v);
  return { dec: d, photo: cut(photo, 4), tint: cut(tint, 4), part: W / w, box: [x0 / w, y0 / h, x1 / w, y1 / h] };
}

// Everything the visuals need, in camera space at a modest size. photo: Uint8 RGBA (w*h) or null
// fine: a sharper picture of the same wall, for drawing on; gradients are kept to the scale of the 480 one
export function buildSurface(dec, photo, mw = 480, { rel = relief(dec), fine = false, tint = null } = {}) {
  const { w, h, valid, light } = dec, mh = Math.round(mw * h / w), n = mw * mh, gk = fine ? mw / 480 : 1;
  const inv = fine ? {} : invertMap(dec), shade = tint && new Float32Array(n * 3);
  const hgt = new Float32Array(n), wt = new Float32Array(n), lum = new Float32Array(n), cnt = new Float32Array(n), rim = new Uint8Array(n), X0 = dec.projW * .025, Y0 = dec.projH * .025, rgb = new Float32Array(n * 3), end = new Float32Array(n).fill(1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = Math.min(mh - 1, (y * mh / h) | 0) * mw + Math.min(mw - 1, (x * mw / w) | 0);
    cnt[j]++; lum[j] += light[i]; if (valid[i]) { end[j] = Math.min(end[j], dec.px[i] / dec.projW, 1 - dec.px[i] / dec.projW, dec.py[i] / dec.projH, 1 - dec.py[i] / dec.projH); if (dec.px[i] < X0 || dec.py[i] < Y0 || dec.px[i] > dec.projW - X0 || dec.py[i] > dec.projH - Y0) rim[j] = 1; hgt[j] += rel.height[i]; wt[j]++; }
    for (let c = 0; c < 3; c++) rgb[j * 3 + c] += photo ? photo[i * 4 + c] : light[i]; if (shade && valid[i]) for (let c = 0; c < 3; c++) shade[j * 3 + c] += tint[i * 4 + c];
  }
  const a = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    const k = cnt[j] || 1; lum[j] /= k; for (let c = 0; c < 3; c++) rgb[j * 3 + c] /= k;
    if (shade) for (let c = 0; c < 3; c++) shade[j * 3 + c] /= wt[j] || 1; if (wt[j]) hgt[j] /= wt[j]; a[j] = wt[j] / k > .3 ? 1 : 0;
  }
  const reach = closeHoles(a, mw, mh);
  pushPull(hgt, a, mw, mh, 1); if (shade) pushPull(shade, a.slice(), mw, mh, 3);
  const H = fine ? calm(hgt, mw, mh) : blur(blur(hgt, mw, mh, 1), mw, mh, 2), edge = new Float32Array(n), L = blur(lum, mw, mh, 1);
  for (let y = 1; y < mh - 1; y++) for (let x = 1; x < mw - 1; x++) {
    const j = y * mw + x; if (!reach[j]) continue;
    edge[j] = (Math.hypot(L[j + 1] - L[j - 1], L[j + mw] - L[j - mw]) / (L[j] + 12) + 1.2 * Math.hypot(H[j + 1] - H[j - 1], H[j + mw] - H[j - mw])) * gk;
  }
  // where the beam ends the light stops, but nothing on the wall does: no contour there, and none taking shape just inside it
  let soft = end; for (let k = 0; k < 3; k++) { const o = soft.slice(); for (let y = 1; y < mh - 1; y++) for (let x = 1; x < mw - 1; x++) { const j = y * mw + x; o[j] = Math.min(soft[j], soft[j - 1], soft[j + 1], soft[j - mw], soft[j + mw]); } soft = o; }
  for (let j = 0; j < n; j++) { const t = Math.max(0, Math.min(1, (soft[j] - .005) / .012)); edge[j] *= t * t * (3 - 2 * t); }
  const e95 = percentile(edge, .96), l95 = percentile(lum, .97) || 1;
  const surf = new Float32Array(n * 4), pic = new Uint8Array(n * 4), mask = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    surf[j * 4] = H[j]; surf[j * 4 + 1] = Math.min(1, edge[j] / Math.max(.12, e95)); surf[j * 4 + 2] = reach[j]; surf[j * 4 + 3] = Math.min(1, lum[j] / l95);
    for (let c = 0; c < 3; c++) pic[j * 4 + c] = Math.min(255, rgb[j * 3 + c]); pic[j * 4 + 3] = 255;
    mask[j] = reach[j] ? 255 : 0;
  }
  const col = shade && Uint8Array.from({ length: n * 4 }, (_, k) => k % 4 === 3 ? 255 : Math.min(255, shade[(k >> 2) * 3 + k % 4]));
  return { ...(col ? { tint: col } : {}), mw, mh, rim, surf, photo: pic, mask, warp: inv.warp, gw: inv.gw, gh: inv.gh, aspect: w / h, coverage: dec.coverage, reliefPx: rel.scale, cell: Math.max(...dec.effCell), projW: dec.projW, projH: dec.projH };
}

// Tap-to-select: grow over neighbours of similar height and colour
export function growRegion(s, x, y, tol = 1) {
  const { mw, mh, surf, photo } = s, out = new Uint8Array(mw * mh), s0 = y * mw + x, q = [s0];
  if (!surf[s0 * 4 + 2]) return out;
  out[s0] = 255; const d3 = (i, j) => Math.abs(photo[j * 4] - photo[i * 4]) + Math.abs(photo[j * 4 + 1] - photo[i * 4 + 1]) + Math.abs(photo[j * 4 + 2] - photo[i * 4 + 2]);
  while (q.length) {
    const i = q.pop(), X = i % mw, Y = (i / mw) | 0;
    for (const j of [X > 0 ? i - 1 : -1, X < mw - 1 ? i + 1 : -1, Y > 0 ? i - mw : -1, Y < mh - 1 ? i + mw : -1]) {
      if (j < 0 || out[j] || !surf[j * 4 + 2]) continue;
      if (Math.abs(surf[j * 4] - surf[i * 4]) < .035 * tol && d3(i, j) < 34 * tol && d3(s0, j) < 230 * tol) { out[j] = 255; q.push(j); }
    }
  }
  return out;
}

// The one feature worth a halo: a round thing that stands proud of what surrounds it (a rose window, a clock, a globe).
// Tried at several heights and with thin necks shaved off, so a ring joined to a doorway by a finial still counts as a ring.
export function findHero(s) {
  const { mw, mh, surf } = s, n = mw * mh, H = new Float32Array(n); let cx = 0, cy = 0, c = 0;
  for (let j = 0; j < n; j++) { H[j] = surf[j * 4]; if (surf[j * 4 + 2]) { cx += j % mw; cy += (j / mw) | 0; c++; } }
  const out = new Uint8Array(n); if (!c) return out; cx /= c; cy /= c; let best = null; const r0 = Math.round(mw / 26), r1 = Math.round(mw / 11);
  for (const R of [r0, r1]) {
    const base = blur(blur(H, mw, mh, R), mw, mh, R);
    for (const thr of [.03, .05, .08, .12, .2]) {
      let on = new Uint8Array(n); for (let j = 0; j < n; j++) on[j] = surf[j * 4 + 2] && H[j] - base[j] > thr ? 1 : 0;
      for (let cut = 0; cut < 5; cut++) {
        if (cut) { const o = on; on = o.slice(); for (let j = mw; j < n - mw; j++) if (o[j] && !(o[j - 1] && o[j + 1] && o[j - mw] && o[j + mw])) on[j] = 0; }
        const lab = new Uint8Array(n);
        for (let j0 = 0; j0 < n; j0++) {
          if (!on[j0] || lab[j0]) continue; const q = [j0], list = []; lab[j0] = 1; let x0 = mw, x1 = 0, y0 = mh, y1 = 0;
          while (q.length) { const i = q.pop(), X = i % mw, Y = (i / mw) | 0; list.push(i); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; for (const k of [X ? i - 1 : -1, X < mw - 1 ? i + 1 : -1, Y ? i - mw : -1, Y < mh - 1 ? i + mw : -1]) if (k >= 0 && on[k] && !lab[k]) { lab[k] = 1; q.push(k); } }
          const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (Math.min(bw, bh) < mh * .06 || Math.max(bw, bh) > mh * .5 || Math.min(bw, bh) / Math.max(bw, bh) < .6) continue;
          // fill its holes, then ask how nearly it is an ellipse
          const g = new Uint8Array((bw + 2) * (bh + 2)); for (const i of list) g[((i / mw | 0) - y0 + 1) * (bw + 2) + i % mw - x0 + 1] = 1; const f = [0]; g[0] = 2; while (f.length) { const i = f.pop(), X = i % (bw + 2), Y = (i / (bw + 2)) | 0; for (const k of [X ? i - 1 : -1, X < bw + 1 ? i + 1 : -1, Y ? i - bw - 2 : -1, Y < bh + 1 ? i + bw + 2 : -1]) if (k >= 0 && !g[k]) { g[k] = 2; f.push(k); } }
          let both = 0, any = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const a = g[(y + 1) * (bw + 2) + x + 1] !== 2, b = ((x + .5) / bw * 2 - 1) ** 2 + ((y + .5) / bh * 2 - 1) ** 2 < 1; if (a && b) both++; if (a || b) any++; }
          const iou = both / any, far = Math.hypot(((x0 + x1) / 2 - cx) / mw, ((y0 + y1) / 2 - cy) / mh), score = Math.sqrt(bw * bh) ** .8 * iou ** 3 * Math.exp(-far * 1.6); if (!best || score > best.score) best = { score, iou, list, x0: x0 - cut, x1: x1 + cut, y0: y0 - cut, y1: y1 + cut, base, thr };
        }
      }
    }
  }
  if (!best) return out; const { x0, x1, y0, y1, base, thr } = best, ex = (x0 + x1 + 1) / 2, ey = (y0 + y1 + 1) / 2, rx = (x1 - x0 + 1) / 2 + 1.5, ry = (y1 - y0 + 1) / 2 + 1.5;
  for (const i of best.list) out[i] = 255; for (let y = Math.max(0, y0 - 2); y <= Math.min(mh - 1, y1 + 2); y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(mw - 1, x1 + 2); x++) { const i = y * mw + x; if (surf[i * 4 + 2] && ((x + .5 - ex) / rx) ** 2 + ((y + .5 - ey) / ry) ** 2 < 1 && H[i] - base[i] > thr * .4) out[i] = 255; }
  return out;
}
