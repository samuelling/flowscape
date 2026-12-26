// A projector that was knocked. Its light still has the right shape, it only lands a little beside where it was, so nothing has to be scanned again: the picture is pulled back over the wall, held by up to a few pins.
// A turn of the projector moves its whole picture the way a photograph moves when it is seen from another side, and that is what four pins can put right, whatever stands in the room.
const inv3 = M => { const [a, b, c, d, e, f, g, h, i] = M, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A / D, (c * h - b * i) / D, (b * f - c * e) / D, B / D, (a * i - c * g) / D, (c * d - a * f) / D, C / D, (b * g - a * h) / D, (a * e - b * d) / D]; };
export const push = (M, x, y) => { if (!M) return [x, y]; const z = M[6] * x + M[7] * y + M[8]; return [(M[0] * x + M[1] * y + M[2]) / z, (M[3] * x + M[4] * y + M[5]) / z]; };
export const pull = (M, x, y) => M ? push(inv3(M), x, y) : [x, y];
function solve(A, n) { for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-9) return null; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } } return A.map((r, i) => r[n] / r[i]); }
const least = (rows, n) => { const N = Array.from({ length: n }, () => new Array(n + 1).fill(0)); for (const r of rows) for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) N[i][j] += r[i] * r[j]; return solve(N, n); };
// do they reach far enough apart to say so much? Four of them without three on a line, or three that are not on one
const tri = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), wide = (L, k, min) => { const n = L.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) { if (tri(L[a], L[b], L[c]) < min) continue; if (k === 3) return true; for (let d = c + 1; d < n; d++) if (Math.min(tri(L[a], L[b], L[d]), tri(L[a], L[c], L[d]), tri(L[b], L[c], L[d])) >= min) return true; } return false; };
// pins: { p, q }: where a light left the projector when the wall was scanned, and where the same light has to leave it now, 0..1 across and down. asp: how wide the projector's picture is for its height.
// One pin shifts everything. Two also turn and stretch it, three tilt it a little, four or more put it exactly where it belongs
export function fit(pins, asp = 16 / 9) {
  const n = pins.length; if (!n) return null; const mid = q => [(q[0] - .5) * asp, q[1] - .5], P = pins.map(k => mid(k.p)), Q = pins.map(k => mid(k.q)), by = (A, B) => Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((v, k) => v + A[(i / 3 | 0) * 3 + k] * B[k * 3 + i % 3], 0)), out = M => M && M.every(Number.isFinite) ? by(by([1 / asp, 0, .5, 0, 1, .5, 0, 0, 1], M), [asp, 0, -asp / 2, 0, 1, -.5, 0, 0, 1]) : null;   // measured from its middle, where a turn does nothing but shift
  if (n === 1) return out([1, 0, Q[0][0] - P[0][0], 0, 1, Q[0][1] - P[0][1], 0, 0, 1]);
  if (n >= 4 && wide(P, 4, .02) && wide(Q, 4, .02)) { const v = least(P.flatMap(([x, y], i) => { const [X, Y] = Q[i]; return [[x, y, 1, 0, 0, 0, -X * x, -X * y, X], [0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]]; }), 8); if (v) return out([...v, 1]); }
  if (n >= 3 && wide(P, 3, .04)) { const v = least(P.flatMap(([x, y], i) => { const [X, Y] = Q[i]; return [[x, -y, 1, 0, -X * x, -X * y, X], [y, x, 0, 1, -Y * x, -Y * y, Y]]; }), 6); if (v) return out([v[0], -v[1], v[2], v[1], v[0], v[3], v[4], v[5], 1]); }
  const v = least(P.flatMap(([x, y], i) => [[x, -y, 1, 0, Q[i][0]], [y, x, 0, 1, Q[i][1]]]), 4); return v ? out([v[0], -v[1], v[2], v[1], v[0], v[3], 0, 0, 1]) : null;
}
// The map from the projector's pixels to the wall, pulled along. It is always made from the one the scan gave (warp0), so pulling often does no harm
export function pinned(s, M) {
  const W = s.warp0 ||= s.warp; s.pin = M || undefined; if (!M) { s.warp = W; return s; } const I = inv3(M); s.warp = drift(W, s.gw, s.gh, s.sharp || 6 / s.gw, (a, b) => { const z = I[6] * a + I[7] * b + I[8]; return z > 0 ? [(I[0] * a + I[1] * b + I[2]) / z, (I[3] * a + I[4] * b + I[5]) / z] : [-9, -9]; }, s.warp !== W && s.warp.length === W.length ? s.warp : undefined); return s;
}
// W, read somewhere else: from(a, b) says where in it the light that leaves the projector at a, b belongs
export function drift(W, gw, gh, sharp, from, o = new Float32Array(W.length)) {
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const k = (j * gw + i) * 4, [u, v] = from((i + .5) / gw, (j + .5) / gh), X = u * gw - .5, Y = v * gh - .5; if (!(X >= -.5) || !(Y >= -.5) || X < -.5 || Y < -.5 || X > gw - .5 || Y > gh - .5) { o[k] = o[k + 1] = o[k + 2] = 0; o[k + 3] = 1; continue; }
    const x = Math.max(0, Math.min(gw - 1, X)), y = Math.max(0, Math.min(gh - 1, Y)), x0 = Math.min(gw - 2, x | 0), y0 = Math.min(gh - 2, y | 0), f = x - x0, g = y - y0, A = (y0 * gw + x0) * 4, B = A + 4, C = A + gw * 4, D = C + 4, near = g < .5 ? f < .5 ? A : B : f < .5 ? C : D;
    const torn = Math.max(W[A], W[B], W[C], W[D]) - Math.min(W[A], W[B], W[C], W[D]) > sharp || Math.max(W[A + 1], W[B + 1], W[C + 1], W[D + 1]) - Math.min(W[A + 1], W[B + 1], W[C + 1], W[D + 1]) > sharp;   // across the edge of a thing nothing is mixed
    if (torn) { o[k] = W[near]; o[k + 1] = W[near + 1]; o[k + 2] = W[near + 2]; } else for (let c = 0; c < 3; c++) o[k + c] = (W[A + c] * (1 - f) + W[B + c] * f) * (1 - g) + (W[C + c] * (1 - f) + W[D + c] * f) * g; o[k + 3] = 1;
  }
  return o;
}
