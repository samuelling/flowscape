// The second, slower look of a deep scan. Stripes say roughly where each point of the wall is; waves of light slid along a step at a time then say exactly where.
// Pure maths like decode.js: no DOM, so it can be tested alone.
import { fitHomography, applyH, percentile, pushPull, blur, relief, buildSurface } from './decode.js';

// Adds up the camera's view of a wave shown at `steps` evenly spaced phases. Harmonics up to steps - 2 cancel, so neither the projector's gamma nor the camera's contrast curve moves the answer.
export class WaveDecoder {
  constructor(w, h, steps) { const n = w * h; this.w = w; this.h = h; this.steps = steps; this.ax = [0, 1].map(() => ({ C: new Float32Array(n), S: new Float32Array(n), M: new Float32Array(n), Q: new Float32Array(n) })); }
  add(axis, k, img) { const X = this.ax[axis], { C, S, M, Q } = X, a = 2 * Math.PI * k / this.steps, c = Math.cos(a), s = Math.sin(a); if (!k) X.D = Float32Array.from(img); else if (k === this.steps / 2) for (let i = 0; i < img.length; i++) X.D[i] -= img[i]; for (let i = 0; i < img.length; i++) { const v = img[i]; C[i] += v * c; S[i] += v * s; M[i] += v; Q[i] += v * v; } }
  // How far the wall has slid since, in projector pixels: the first wave and its opposite are shown once more at the end and held against the ones from the start. A change in brightness cancels.
  drift(axis, a, b, valid, period) { const { C, S, D } = this.ax[axis], L = []; let p = 0, q = 0; for (let i = 0; i < a.length; i += 7) if (valid[i]) { p += Math.abs(D[i]); q += Math.abs(a[i] - b[i]); } const g = p / (q || 1); for (let i = 0; i < a.length; i += 7) { const A = 4 / this.steps * Math.hypot(C[i], S[i]); if (valid[i] && A > 4) L.push(Math.abs((a[i] - b[i]) * g - D[i]) / A); } return L.length < 50 ? 0 : percentile(L, .5) * 1.414 * period / (2 * Math.PI); }
  // px, py: where the stripes put each pixel. period: of the wave on each axis, in projector pixels
  finish(dec, period) {
    const { w, h } = this, n = w * h, N = this.steps, err = new Float32Array(n), pos = [new Float32Array(n), new Float32Array(n)], rough = [dec.px, dec.py], valid = dec.valid.slice(), off = [[], []];
    for (let i = 0; i < n; i++) {
      if (!valid[i]) continue; let worst = 0;
      for (let a = 0; a < 2; a++) {
        const { C, S, M, Q } = this.ax[a], P = period[a], A = 2 / N * Math.hypot(C[i], S[i]), v = Math.max(.3, (Q[i] - M[i] * M[i] / N - N / 2 * A * A) / (N - 3)), e = P / (2 * Math.PI) * Math.sqrt(2 / N * v) / Math.max(A, 1e-3);
        if (A < 1.2 || e > P / 9) { pos[a][i] = rough[a][i]; worst = Math.max(worst, dec.effCell[a] / 3); continue; }
        const x = (Math.atan2(S[i], C[i]) / (2 * Math.PI) + 1) % 1 * P; pos[a][i] = x + P * Math.round((rough[a][i] - x) / P); worst = Math.max(worst, e); if (i % 7 === 0) off[a].push(Math.abs(pos[a][i] - rough[a][i]) / dec.effCell[a]);
      }
      err[i] = worst;
    }
    const sp = 1 / Math.max(.05, spacing(pos, valid, w, h)); clean(pos, valid, w, h, 1 / sp); steady(pos, err, valid, w, h, 1 / sp);
    const E = []; for (let i = 0; i < n; i += 5) if (valid[i]) E.push(err[i]); E.sort((a, b) => a - b); const fine = E.length ? E[E.length >> 1] : 1; let c = 0; for (let i = 0; i < n; i++) c += valid[i];
    return { ...dec, px: pos[0], py: pos[1], valid, err, coverage: c / n, step: 1 / sp, exact: fine, slip: Math.max(...off.map(o => percentile(o, .5))), effCell: [Math.max(.6, 4 * fine), Math.max(.6, 4 * fine)], deep: true };
  }
}
// projector pixels between neighbouring camera pixels, on the whole
function spacing(pos, valid, w, h) { const S = []; for (let i = 7; i < w * h - w; i += 37) if (valid[i] && valid[i + 1] && valid[i + w] && i % w < w - 1) S.push((Math.hypot(pos[0][i + 1] - pos[0][i], pos[1][i + 1] - pos[1][i]) + Math.hypot(pos[0][i + w] - pos[0][i], pos[1][i + w] - pos[1][i])) / 2); S.sort((a, b) => a - b); return S.length ? S[S.length >> 1] : 1; }
// A camera pixel that straddles an edge sees both sides and reads as a place between them, where there is nothing: a big step on either side of it, with calm beyond. A slope steps as far each time, and is left alone.
function clean(pos, valid, w, h, sp) {
  const v0 = valid.slice(), [X, Y] = pos, gap = (i, j) => Math.hypot(X[i] - X[j], Y[i] - Y[j]);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; if (!v0[i]) continue; let k = 0; for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) if (v0[j] && gap(i, j) < 6 * sp + 2) k++; if (k < 2) { valid[i] = 0; continue; }
    for (const d of [1, w]) { const a = i - d, b = i + d; if (!v0[a] || !v0[b]) continue; const g = gap(a, b), p = gap(i, a), q = gap(i, b); if (g < 4 * sp + 1.5 || p > g || q > g) continue; const calm = Math.max(sp, v0[a - d] ? gap(a - d, a) : 0, v0[b + d] ? gap(b, b + d) : 0); if (Math.min(p, q) > 1.7 * calm + .4) { valid[i] = 0; break; } }
  }
}
// where the light is weak, neighbours on the same surface are averaged in opposite pairs, so slopes and edges stay put
function steady(pos, err, valid, w, h, sp) {
  const src = pos.map(p => p.slice()), e0 = err.slice(); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (!valid[i] || e0[i] < .07) continue; const r = e0[i] > .3 ? 2 : 1; for (let a = 0; a < 2; a++) { const P = src[a], c = P[i]; let s = c, n = 1; for (let dy = 0; dy <= r; dy++) for (let dx = dy ? -r : 1; dx <= r; dx++) { const j = i + dy * w + dx, k = i - dy * w - dx; if (!valid[j] || !valid[k]) continue; const t = 3 * (e0[i] + e0[j]) + .25 * sp, m = (P[j] + P[k]) / 2; if (Math.abs(m - c) < t && Math.abs(P[j] - P[k]) < 5 * sp * r + 2 * t) { s += P[j] + P[k]; n += 2; } } pos[a][i] = s / n; if (!a) err[i] = e0[i] / Math.sqrt(n); } }
}

// Projector pixel -> camera position. Each little square of four camera pixels is laid on the projector's grid whole, so the map breaks cleanly at an edge instead of smearing across it.
export function invertSharp(dec, gw) {
  const { w, h, px, py, valid, projW, projH, step } = dec, gh = Math.round(gw * projH / projW), kx = gw / projW, ky = gh / projH, uv = new Float32Array(gw * gh * 2), near = new Float32Array(gw * gh).fill(1e9), on = new Float32Array(gw * gh), far = 3.6 * step + 1, tri = (a, b, c) => {
    const ax = px[a] * kx - .5, ay = py[a] * ky - .5, bx = px[b] * kx - .5, by = py[b] * ky - .5, cx = px[c] * kx - .5, cy = py[c] * ky - .5, D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(D) < 1e-7) return; const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-4)), x1 = Math.min(gw - 1, Math.floor(Math.max(ax, bx, cx) + 1e-4)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1e-4)), y1 = Math.min(gh - 1, Math.floor(Math.max(ay, by, cy) + 1e-4));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, q = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D, r = 1 - p - q; if (p < -.002 || q < -.002 || r < -.002) continue; const j = y * gw + x; if (on[j] >= 1) continue; on[j] = 1; uv[j * 2] = (p * (a % w) + q * (b % w) + r * (c % w) + .5) / w; uv[j * 2 + 1] = (p * (a / w | 0) + q * (b / w | 0) + r * (c / w | 0) + .5) / h; }
  };
  // two neighbours are one surface when the step between them is ordinary, or no more than the slope already there
  const step_ = (i, j) => Math.max(Math.abs(px[i] - px[j]), Math.abs(py[i] - py[j])), link = d => { const L = new Uint8Array(w * h); for (let y = 0; y < h - (d > 1 ? 1 : 0); y++) for (let x = 0; x < w - (d > 1 ? 0 : 1); x++) { const i = y * w + x, j = i + d; if (!valid[i] || !valid[j]) continue; const g = step_(i, j); if (g < far) { L[i] = 1; continue; } if (g > 12 * step + 2) continue; const a = d > 1 ? (y ? i - d : -1) : (x ? i - d : -1), b = d > 1 ? (y < h - 2 ? j + d : -1) : (x < w - 2 ? j + d : -1), m = Math.max(a >= 0 && valid[a] ? step_(a, i) : 0, b >= 0 && valid[b] ? step_(j, b) : 0); if (g < 1.9 * m) L[i] = 1; } return L; }, R = link(1), V = link(w);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const a = y * w + x, b = a + 1, c = a + w, d = c + 1, ab = R[a], cd = R[c], ac = V[a], bd = V[b]; if (ab + cd + ac + bd < 2) continue; if (ab && ac) { tri(a, b, c); if (bd && cd) tri(b, d, c); } else if (bd && cd) tri(b, d, c); else { if (ab && bd) tri(a, b, d); if (ac && cd) tri(a, d, c); } if (ab && ac && !(bd && cd)) { if (bd) tri(a, b, d); if (cd) tri(a, d, c); } if (bd && cd && !(ab && ac)) { if (ab) tri(a, b, d); if (ac) tri(a, d, c); } }
  // slits a few cells wide take the nearest side whole; anything wider was never seen, and stays dark
  let f = on.slice(); for (let k = 0; k < 3; k++) { const g = f.slice(); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const j = y * gw + x; if (f[j]) continue; for (const q of [x ? j - 1 : -1, x < gw - 1 ? j + 1 : -1, y ? j - gw : -1, y < gh - 1 ? j + gw : -1]) if (q >= 0 && f[q]) { g[j] = 1; uv[j * 2] = uv[q * 2]; uv[j * 2 + 1] = uv[q * 2 + 1]; break; } } f = g; }
  const solid = f.slice(); for (let k = 0; k < 2; k++) { const g = solid.slice(); for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const j = y * gw + x; if (g[j] && !on[j] && !(g[j - 1] && g[j + 1] && g[j - gw] && g[j + gw])) solid[j] = 0; } } pushPull(uv, f, gw, gh, 2);
  const warp = new Float32Array(gw * gh * 4); for (let j = 0; j < on.length; j++) { warp[j * 4] = uv[j * 2]; warp[j * 4 + 1] = uv[j * 2 + 1]; warp[j * 4 + 2] = solid[j]; warp[j * 4 + 3] = 1; } return { warp, gw, gh };
}

// Height in front of the main plane. What a homography leaves over always points at one place, the camera's own image in the projector's eye; measured against the distance to it, the leftover is height, the same all over the wall.
export function heights(dec) {
  let r = relief(dec); if (!r.H) return r; if (r.scale < 16) { const q = relief(dec, 7, Math.max(.35, 5 * dec.exact || 0, r.scale * .13)); if (q.H && q.planeShare > .12) r = q; }   // a shallow wall: find its true face, not an average of high and low
  const { w, h, px, py, valid, projW, projH } = dec, S = projW / 2, n = w * h, H = r.H, at = i => { const q = applyH(H, i % w / w * 2 - 1, (i / w | 0) / h * 2 - 1); return [q[0], q[1], px[i] / S - 1 - q[0], (py[i] - projH / 2) / S - q[1]]; };
  const P = []; for (let i = 3, st = Math.max(1, Math.floor(n / 9000)); i < n; i += st) if (valid[i]) P.push(at(i)); const L = P.map(p => Math.hypot(p[2], p[3])), cut = percentile(L, .6, 1); let e = null;
  // the point nearest every leftover's line, reweighted a few times so stray points lose their say
  for (let k = 0; k < 8; k++) { const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; P.forEach((p, i) => { if (L[i] < cut) return; const [x, y, a, b] = p, l = [-b, a, b * x - a * y], g = e ? 1 / (1 + ((l[0] * e[0] + l[1] * e[1] + l[2] * e[2]) / (L[i] * Math.hypot(e[0] - x * e[2], e[1] - y * e[2]) * .12 + 1e-9)) ** 2) : 1, u = g / L[i]; for (let q = 0; q < 3; q++) for (let z = 0; z < 3; z++) M[q][z] += u * l[q] * l[z]; }); e = least(M); }
  if (!e) return r; const raw = new Float32Array(n), G = i => { const [x, y, a, b] = at(i), u = e[0] - x * e[2], v = e[1] - y * e[2]; return (a * u + b * v) / (u * u + v * v); }; const V = []; let skew = 0; for (let i = 0; i < n; i++) if (valid[i]) { raw[i] = G(i); if (i % 11 === 0) V.push(raw[i]); } const far = percentile(V.map(Math.abs), .97, 1) || 1; for (const v of V) skew += Math.max(-3, Math.min(3, v / far)) ** 3; const side = sideOf(H, e, w, h, projW, projH), sg = side || (skew < 0 ? -1 : 1), norm = Math.max(1, 2.5 * Math.max(...dec.effCell) / Math.max(r.scale, .01)) * far, height = new Float32Array(n); for (let i = 0; i < n; i++) if (valid[i]) height[i] = Math.max(-1.5, Math.min(1.5, sg * raw[i] / norm)); return { ...r, height, toward: e, side, skew: skew / V.length };
}
// Which side the camera is on, so that raised is never taken for sunk. The way the main plane is skewed between the two views says how they stand to it (a homography taken apart into a turn, a move and a tilt),
// and a thing nearer the camera shifts toward the camera's side. Lens angles are only guessed, so several guesses vote. 1: the leftovers point the right way, -1: the other, 0: can't say
// Only asked when the camera stands to one side: from straight behind, a wrong guess at a lens looks the same as a step forward.
export function sideOf(H, e, w, h, projW, projH) {
  if (Math.hypot(e[0], e[1]) < 2.2 * Math.abs(e[2])) return 0; let vote = 0; const X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mv = (M, v) => M.map(r => dot(r, v)), mm = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])), T = M => [0, 1, 2].map(i => M.map(r => r[i]));
  for (const fc of [1.25, 1.6]) for (const fp of [1.4, 2, 2.8]) for (const lift of [0, .5]) { // camera and projector lenses, and how far a projector throws its picture up
    const cy = lift * projH / projW, Hm = [[H[0], H[1], H[2]], [H[3], H[4], H[5]], [H[6], H[7], 1]], Kc = [[fc, 0, 0], [0, fc * w / h, 0], [0, 0, 1]], Ki = [[1 / fp, 0, 0], [0, 1 / fp, -cy / fp], [0, 0, 1]]; let A = mm(mm(Ki, Hm), Kc); const { l, V } = eigen(mm(T(A), A)), s = Math.sqrt(l[1]); if (!(s > 0)) continue; A = A.map(r => r.map(v => v / s)); if (mv(A, [0, 0, 1])[2] < 0) A = A.map(r => r.map(v => -v));
    const a = l[0] / l[1], c = l[2] / l[1], k = Math.sqrt(a - c); if (k < .05) continue; const p = Math.sqrt(Math.max(0, 1 - c)) / k, q = Math.sqrt(Math.max(0, a - 1)) / k, te = mv(Ki, e), le = Math.hypot(...te); let best = 0; for (const sg of [1, -1]) { const u = V[0].map((v, i) => p * v + sg * q * V[2][i]); let N = X3(V[1], u); const Av = mv(A, V[1]), Au = mv(A, u), W = [Av, Au, X3(Av, Au)], U = [V[1], u, N], R = mm(T(W), U); let t = mv(A.map((r, i) => r.map((v, j) => v - R[i][j])), N); if (N[2] < 0) { N = N.map(v => -v); t = t.map(v => -v); } const z = dot(t, te) / (Math.hypot(...t) * le || 1); if (Math.abs(z) > Math.abs(best)) best = z; } vote += Math.abs(best) > .5 ? best : 0;
  } return vote > 2.5 ? 1 : vote < -2.5 ? -1 : 0;
}
// eigenvalues, largest first, and vectors of a symmetric 3x3 (Jacobi)
function eigen(M) { const A = M.map(r => r.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let k = 0; k < 24; k++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) { if (Math.abs(A[p][q]) < 1e-14) continue; const t = .5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(t), s = Math.sin(t); for (let i = 0; i < 3; i++) { const a = A[i][p], b = A[i][q]; A[i][p] = c * a - s * b; A[i][q] = s * a + c * b; } for (let i = 0; i < 3; i++) { const a = A[p][i], b = A[q][i]; A[p][i] = c * a - s * b; A[q][i] = s * a + c * b; const x = V[i][p], y = V[i][q]; V[i][p] = c * x - s * y; V[i][q] = s * x + c * y; } } const o = [0, 1, 2].sort((a, b) => A[b][b] - A[a][a]); return { l: o.map(i => Math.max(0, A[i][i])), V: o.map(i => [V[0][i], V[1][i], V[2][i]]) }; }
// the direction a symmetric 3x3 shrinks most, by turning it upside down a few times
function least(M) { const t = (M[0][0] + M[1][1] + M[2][2]) * 1e-9 + 1e-15, A = M.map((r, i) => r.map((v, j) => v + (i === j ? t : 0))), c = (i, j) => { const a = (i + 1) % 3, b = (i + 2) % 3, p = (j + 1) % 3, q = (j + 2) % 3; return A[a][p] * A[b][q] - A[a][q] * A[b][p]; }, D = A[0][0] * c(0, 0) + A[0][1] * c(0, 1) + A[0][2] * c(0, 2); if (!Number.isFinite(1 / D)) return null; let v = [.3, .5, .8]; for (let k = 0; k < 40; k++) { const u = [0, 1, 2].map(i => c(0, i) * v[0] + c(1, i) * v[1] + c(2, i) * v[2]), l = Math.hypot(...u); if (!l) return null; v = u.map(x => x / l); } return v; }

// How much of each of the projector's own colors every patch throws back. A camera mixes them: some of the projector's green reaches its red. Waves in red, green and blue show how much, once for the whole wall,
// and the clean white photo is then unmixed by it. The camera's idea of the overall tint is kept.
export function tintOf(waves, valid, photo, w) {
  const n = valid.length, h = n / w, lin = v => (v / 255) ** 2.2, out = new Uint8Array(n * 4), B = [], k = 6; for (let y = 0; y + k <= h; y += k) for (let x = 0; x + k <= w; x += k) { const s = [0, 0, 0, 0, 0, 0]; let c = 0, hot = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) { const i = (y + v) * w + x + u; if (!valid[i]) continue; c++; for (let q = 0; q < 3; q++) { s[q] += waves[q][i]; s[q + 3] += lin(photo[i * 4 + q]); if (photo[i * 4 + q] > 250) hot = 1; } } if (c > 30 && !hot) B.push(s.map(v => v / c)); }
  if (B.length < 60) return null; const mean = [0, 1, 2, 3, 4, 5].map(q => B.reduce((a, b) => a + b[q], 0) / B.length), seen = mean.slice(3); if (Math.min(...mean) <= 0) return null;
  // photo = C * color + room light, by least squares over small patches, leaning gently on "no mixing" where the wall has too little color to tell
  const C = [0, 1, 2].map(q => { const A = Array.from({ length: 4 }, () => new Float64Array(5)); for (const b of B) { const x = [b[0] / mean[0], b[1] / mean[1], b[2] / mean[2], 1], y = b[q + 3] / seen[q]; for (let a = 0; a < 4; a++) { for (let c = 0; c < 4; c++) A[a][c] += x[a] * x[c]; A[a][4] += x[a] * y; } } const e = B.length * .0015; for (let a = 0; a < 3; a++) { A[a][a] += e; if (a === q) A[a][4] += e; } for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) if (c !== a) { const f = A[c][a] / A[a][a]; for (let j = a; j < 5; j++) A[c][j] -= f * A[a][j]; } return [0, 1, 2, 3].map(a => A[a][4] / A[a][a]); });
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], [r, g, b] = C, X = cr(g, b), Y = cr(b, r), Z = cr(r, g), D = r[0] * X[0] + r[1] * X[1] + r[2] * X[2]; if (!(Math.abs(D) > .15)) return null; const I = [0, 1, 2].map(i => [X[i] / D, Y[i] / D, Z[i] / D]), top = Math.max(...seen);
  for (let i = 0; i < n; i++) { const v = [0, 1, 2].map(q => lin(photo[i * 4 + q]) / seen[q] - C[q][3]); for (let q = 0; q < 3; q++) out[i * 4 + q] = Math.max(0, Math.min(255, 165 * (Math.max(0, I[q][0] * v[0] + I[q][1] * v[1] + I[q][2] * v[2]) * seen[q] / top) ** (1 / 2.2))); out[i * 4 + 3] = 255; } return out;
}

// What was picked or painted, brought up to the finer picture. Along its edge each fine point joins whichever side it looks and stands like, so light stops at the outline of the thing itself.
export function crisp(s, mask) {
  const F = s.fine, { mw, mh, surf, photo } = s, W = F.mw, H = F.mh, out = new Uint8Array(W * H), same = new Uint8Array(mw * mh); for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const j = y * mw + x, v = mask[j]; let k = 1; for (let b = -1; b < 2 && k; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= mw || Y >= mh) continue; if (mask[Y * mw + X] !== v) { k = 0; break; } } same[j] = k; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!F.reach[i]) continue; const cx = Math.min(mw - 1, (x + .5) * mw / W | 0), cy = Math.min(mh - 1, (y + .5) * mh / H | 0), j = cy * mw + cx; if (same[j]) { out[i] = mask[j]; continue; } let on = 0, all = 1e-6; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = cx + a, Y = cy + b; if (X < 0 || Y < 0 || X >= mw || Y >= mh) continue; const q = Y * mw + X; if (!surf[q * 4 + 2]) continue; const dh = (F.surf[i * 4] - surf[q * 4]) / .05, dc = (Math.abs(F.photo[i * 4] - photo[q * 4]) + Math.abs(F.photo[i * 4 + 1] - photo[q * 4 + 1]) + Math.abs(F.photo[i * 4 + 2] - photo[q * 4 + 2])) / 42, k = 1 / (1 + (dh * dh + dc * dc) ** 2); on += k * mask[q]; all += k; } const v = on / all; out[i] = v > 160 ? 255 : v < 95 ? 0 : (v - 95) * 3.92; }
  return out;
}

// Everything a quick scan gives, for the parts that think about shape, plus a finer picture of the same wall for the parts that draw on it
export function deepSurface(dec, photo, tint) {
  const rel = heights(dec), s = buildSurface(dec, photo, 480, { rel }), w = Math.min(1280, dec.w), f = buildSurface(dec, photo, w, { rel, fine: true, tint }), inv = invertSharp(dec, Math.min(960, Math.round(dec.projW / 2)));
  return { ...s, ...inv, fine: { mw: f.mw, mh: f.mh, surf: f.surf, photo: f.photo, tint: f.tint, reach: f.mask }, sharp: 4.5 / inv.gw, exact: dec.exact, deep: true };
}
