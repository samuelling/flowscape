// Pure maths: turning stripe recordings into maps. No DOM, so it can be tested alone.
// Convention everywhere: row 0 is the top, coordinates are normalised 0..1 unless noted.

export const grayToBin = g => { g ^= g >> 8; g ^= g >> 4; g ^= g >> 2; g ^= g >> 1; return g; };

export function levelsFor(size, cell) { return Math.max(1, Math.ceil(Math.log2(size / cell))); }

// Collects (pattern, inverse) pairs one level at a time, coarsest stripe first.
export class StripeDecoder {
  constructor(w, h) {
    this.w = w; this.h = h; const n = w * h;
    this.code = [new Uint16Array(n), new Uint16Array(n)];
    this.levels = [[], []];             // subsampled contrast at each level
    this.coarse = new Float32Array(n);  // contrast over the coarse levels
    this.nCoarse = 0;
    this.sum = new Float32Array(n); this.nSum = 0;
  }
  add(axis, pos, inv) {
    const code = this.code[axis], n = code.length, k = this.levels[axis].length;
    const useCoarse = k >= 1 && k <= 3, keep = new Float32Array(Math.ceil(n / 7));
    for (let i = 0; i < n; i++) {
      const d = pos[i] - inv[i], m = d < 0 ? -d : d;
      code[i] = (code[i] << 1) | (d > 0 ? 1 : 0);
      this.sum[i] += (pos[i] + inv[i]) * 0.5;
      if (useCoarse) this.coarse[i] += m;
      if (i % 7 === 0) keep[i / 7] = m;
    }
    if (useCoarse) this.nCoarse++;
    this.nSum++;
    this.levels[axis].push(keep);
  }
  // projW/H in projector pixels, cell = finest stripe width in projector pixels
  finish({ projW, projH, cell, threshold = 0.12 }) {
    const { w, h } = this, n = w * h;
    const amp = new Float32Array(n);
    for (let i = 0; i < n; i++) amp[i] = this.coarse[i] / Math.max(1, this.nCoarse);
    const p98 = percentile(amp, 0.98);
    const thr = Math.max(4, threshold * p98);
    const valid = new Uint8Array(n);
    for (let i = 0; i < n; i++) valid[i] = amp[i] > thr ? 1 : 0;
    const size = [projW, projH], pos = [new Float32Array(n), new Float32Array(n)], effCell = [cell, cell];
    for (let a = 0; a < 2; a++) {
      const L = this.levels[a].length;
      // how much modulation survives at each level, among pixels that saw the coarse stripes
      const mtf = this.levels[a].map(d => {
        let s = 0, c = 0;
        for (let j = 0, i = 0; j < d.length; j++, i += 7) if (valid[i]) { s += d[j] / amp[i]; c++; }
        return c ? s / c : 0;
      });
      let use = L;
      while (use > 3 && mtf[use - 1] < 0.18) use--;
      const drop = L - use, step = cell * (1 << drop);
      effCell[a] = step;
      for (let i = 0; i < n; i++) if (valid[i]) {
        const x = (grayToBin(this.code[a][i] >> drop) + 0.5) * step;
        if (x > size[a] + step) valid[i] = 0; else pos[a][i] = x;
      }
    }
    despeckle(pos, valid, w, h, Math.max(...effCell) * 6);
    // cells are quantised; averaging within a smooth patch recovers sub-cell position
    const cov = coverage(valid);
    const pxPerProj = Math.sqrt(Math.max(1, cov * n) / (projW * projH));
    const r = Math.min(6, Math.max(2, Math.ceil(Math.max(...effCell) * pxPerProj)));
    const smooth = [0, 1].map(a => patchMean(pos[a], valid, w, h, r, effCell[a] * (r + 1.5)));
    const light = new Float32Array(n);
    for (let i = 0; i < n; i++) light[i] = this.sum[i] / this.nSum;
    return { w, h, projW, projH, px: smooth[0], py: smooth[1], valid, amp, light, coverage: cov, effCell, peak: p98 };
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
    const i = y * w + x; if (!valid[i]) continue;
    const c = src[i]; let s = 0, n = 0;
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

export function relief(dec, seed = 7) {
  const { w, h, px, py, valid, projW, projH } = dec, n = w * h;
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const idx = []; for (let t = 0; t < 60000 && idx.length < 3000; t++) { const i = Math.floor(rnd() * n); if (valid[i]) idx.push(i); }
  const height = new Float32Array(n);
  if (idx.length < 200) return { height, scale: 0, H: null };
  const S = projW / 2, cell = Math.max(...dec.effCell);
  const P = idx.map(i => [(i % w) / w * 2 - 1, ((i / w) | 0) / h * 2 - 1, px[i] / S - 1, (py[i] - projH / 2) / S]);
  const tol = Math.max(3, cell) / S;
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

// Everything the visuals need, in camera space at a modest size. photo: Uint8 RGBA (w*h) or null
export function buildSurface(dec, photo, mw = 480) {
  const { w, h, valid, light } = dec, mh = Math.round(mw * h / w), n = mw * mh;
  const rel = relief(dec), inv = invertMap(dec);
  const hgt = new Float32Array(n), wt = new Float32Array(n), lum = new Float32Array(n), cnt = new Float32Array(n), rim = new Uint8Array(n), X0 = dec.projW * .025, Y0 = dec.projH * .025, rgb = new Float32Array(n * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, j = Math.min(mh - 1, (y * mh / h) | 0) * mw + Math.min(mw - 1, (x * mw / w) | 0);
    cnt[j]++; lum[j] += light[i]; if (valid[i]) { if (dec.px[i] < X0 || dec.py[i] < Y0 || dec.px[i] > dec.projW - X0 || dec.py[i] > dec.projH - Y0) rim[j] = 1; hgt[j] += rel.height[i]; wt[j]++; }
    for (let c = 0; c < 3; c++) rgb[j * 3 + c] += photo ? photo[i * 4 + c] : light[i];
  }
  const a = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    const k = cnt[j] || 1; lum[j] /= k; for (let c = 0; c < 3; c++) rgb[j * 3 + c] /= k;
    if (wt[j]) hgt[j] /= wt[j]; a[j] = wt[j] / k > .3 ? 1 : 0;
  }
  const reach = closeHoles(a, mw, mh);
  pushPull(hgt, a, mw, mh, 1);
  const H = blur(blur(hgt, mw, mh, 1), mw, mh, 2), edge = new Float32Array(n), L = blur(lum, mw, mh, 1);
  for (let y = 1; y < mh - 1; y++) for (let x = 1; x < mw - 1; x++) {
    const j = y * mw + x; if (!reach[j]) continue;
    edge[j] = Math.hypot(L[j + 1] - L[j - 1], L[j + mw] - L[j - mw]) / (L[j] + 12) + 1.2 * Math.hypot(H[j + 1] - H[j - 1], H[j + mw] - H[j - mw]);
  }
  const e95 = percentile(edge, .96), l95 = percentile(lum, .97) || 1;
  const surf = new Float32Array(n * 4), pic = new Uint8Array(n * 4), mask = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    surf[j * 4] = H[j]; surf[j * 4 + 1] = Math.min(1, edge[j] / Math.max(.12, e95)); surf[j * 4 + 2] = reach[j]; surf[j * 4 + 3] = Math.min(1, lum[j] / l95);
    for (let c = 0; c < 3; c++) pic[j * 4 + c] = Math.min(255, rgb[j * 3 + c]); pic[j * 4 + 3] = 255;
    mask[j] = reach[j] ? 255 : 0;
  }
  return { mw, mh, rim, surf, photo: pic, mask, warp: inv.warp, gw: inv.gw, gh: inv.gh, aspect: w / h, coverage: dec.coverage, reliefPx: rel.scale, cell: Math.max(...dec.effCell), projW: dec.projW, projH: dec.projH };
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

// The one feature worth a halo: the most central piece that stands proud of what surrounds it
export function findHero(s) { let b = null; for (const cut of [0, 1, 2, 3]) for (const t of [.05, .08, .12]) { const x = heroAt(s, t, cut); if (x.score > (b?.score || 0) * 1.12) b = x; } return b ? b.out : new Uint8Array(s.mw * s.mh); }
function heroAt(s, thr, cut) { // cut: shave this many pixels first, so a thin neck doesn't join two things
  const { mw, mh, surf } = s, n = mw * mh, H = new Float32Array(n); let cx = 0, cy = 0, c = 0;
  for (let j = 0; j < n; j++) { H[j] = surf[j * 4]; if (surf[j * 4 + 2]) { cx += j % mw; cy += (j / mw) | 0; c++; } }
  const out = new Uint8Array(n); if (!c) return { out, score: 0 }; cx /= c; cy /= c;
  const base = blur(blur(H, mw, mh, Math.round(mw / 26)), mw, mh, Math.round(mw / 26)), lab = new Int32Array(n); let best = null, id = 0, on = new Uint8Array(n);
  for (let j = 0; j < n; j++) on[j] = surf[j * 4 + 2] && H[j] - base[j] > thr ? 1 : 0;
  for (let k = 0; k < cut; k++) { const o = on.slice(); for (let j = mw; j < n - mw; j++) if (o[j] && !(o[j - 1] && o[j + 1] && o[j - mw] && o[j + mw])) on[j] = 0; }
  for (let j0 = 0; j0 < n; j0++) {
    const up = j => on[j]; if (lab[j0] || !up(j0)) continue;
    const q = [j0], list = []; lab[j0] = ++id; let x = 0, y = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    while (q.length) { const i = q.pop(), X = i % mw, Y = (i / mw) | 0; list.push(i); x += X; y += Y; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      for (const k of [X ? i - 1 : -1, X < mw - 1 ? i + 1 : -1, Y ? i - mw : -1, Y < mh - 1 ? i + mw : -1]) if (k >= 0 && !lab[k] && up(k)) { lab[k] = id; q.push(k); } }
    if (list.length < n * (cut ? .0008 : .002)) continue;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, far = Math.hypot(((x0 + x1) / 2 - cx) / mw, ((y0 + y1) / 2 - cy) / mh);
    const score = Math.sqrt(bw * bh) / mw * Math.min(bw / bh, bh / bw) * Math.exp(-far * 5); if (!best || score > best.score) best = { score, list, x0, x1, y0, y1 };
  }
  if (!best) return { out, score: 0 };
  // then be more forgiving nearby, so a noisy scan doesn't leave gaps in it
  const m = Math.round(Math.max(best.x1 - best.x0, best.y1 - best.y0) * .06) + 3, q = best.list.slice(); for (const i of q) out[i] = 255;
  while (q.length) {
    const i = q.pop(), X = i % mw, Y = (i / mw) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = X + dx, y = Y + dy, k = y * mw + x; if (x < best.x0 - m || x > best.x1 + m || y < best.y0 - m || y > best.y1 + m || x < 0 || y < 0 || x >= mw || y >= mh) continue;
      if (!out[k] && surf[k * 4 + 2] && H[k] - base[k] > thr * .45) { out[k] = 255; q.push(k); }
    }
  }
  return { out, score: best.score };
}
