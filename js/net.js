// The surfaces of a room, the way somebody would draw them: points, the seams that run between them, and what each area is that the seams close in. It can be pulled about by hand, and the scan says how every
// area lies. Everything here is plain numbers, no page: places are 0 to 1 across and down the camera's picture.
// p: points, [x, y, held]. held: put there by hand, and not to be moved again. l: seams from point a to point b. One with up is a corner between two walls: it hangs from a, and ends where it meets something.
// f: what somebody said about an area, kept at a place inside it: { x, y, kind, off, wide }
import { square } from './square.js';
import { prune } from './shape.js';
import { percentile, closeUp } from './decode.js';
import { heights } from './deep.js';
import { dot, len, gauss, slope, measure, lay, tiles, angle, rawOf, cellsOf, findRoom, reliefOf, unfold, wallAt, cameraOf, standing } from './planes.js';
const { min, max, abs, hypot, sqrt, atan2, exp, log } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const RIM = .08, NEAR = .010;
export const copy = net => ({ p: net.p.map(q => q.slice()), l: net.l.map(q => ({ ...q })), f: (net.f || []).map(q => ({ ...q })) });

// where a ray from p along d meets the stretch from a to b. t: how far along the ray, s: where on the stretch
function hit(p, d, a, b) { const ex = b[0] - a[0], ey = b[1] - a[1], D = d[0] * ey - d[1] * ex; if (abs(D) < 1e-12) return null; const wx = a[0] - p[0], wy = a[1] - p[1], t = (wx * ey - wy * ex) / D, s = (wx * d[1] - wy * d[0]) / D; return s >= -1e-9 && s <= 1 + 1e-9 ? { t, s } : null; }
const edge = (p, d) => { let t = 1e9; for (const i of [0, 1]) if (abs(d[i]) > 1e-9) { const q = ((d[i] > 0 ? 1 + RIM : -RIM) - p[i]) / d[i]; if (q > 1e-7) t = min(t, q); } return t; };
const onRim = p => p[0] < -RIM + 1e-6 || p[1] < -RIM + 1e-6 || p[0] > 1 + RIM - 1e-6 || p[1] > 1 + RIM - 1e-6;
const area2 = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2; };
export const inside = (P, x, y) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on; return on; };
export const off = (a, b, x, y) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1e-12)); return hypot(a[0] + ex * t - x, a[1] + ey * t - y); };

// The areas that the seams cut the picture into. down: which way a corner hangs at a place.
// F: { poly, area, i }, S: every stretch of seam between two areas { a, b, l: which seam, f: [on one side, on the other], n: [its points, or -1] }
export function split(net, down = () => [0, 1]) {
  const own = net.p.length, E = [], deg = net.p.map(() => 0), out_ = q => q[0] < -RIM || q[1] < -RIM || q[0] > 1 + RIM || q[1] > 1 + RIM, P = net.p.map(q => [q[0], q[1]]); net.l.forEach((l, k) => { if (l.up) return; E.push([l.a, l.b, k]); deg[l.a]++; deg[l.b]++; });
  // a seam that leaves the picture is cut off at the frame, where it crosses it
  for (const [a, b] of E) for (const [i, o] of [[a, b], [b, a]]) if (out_(P[i]) && !out_(net.p[o])) { const d = [net.p[i][0] - net.p[o][0], net.p[i][1] - net.p[o][1]], t = edge(net.p[o], d); if (t < 1) P[i] = [net.p[o][0] + d[0] * t, net.p[o][1] + d[1] * t]; } for (const q of P) { q[0] = clamp(q[0], -RIM, 1 + RIM); q[1] = clamp(q[1], -RIM, 1 + RIM); }
  const shoot = (i, d, k) => { const p = P[i]; let t = edge(p, d), q = -1; E.forEach((e, n) => { if (e[0] === i || e[1] === i) return; const h = hit(p, d, P[e[0]], P[e[1]]); if (h && h.t > 1e-5 && h.t < t) { t = h.t; q = n; } }); if (t > 1e8) return; const at = [p[0] + d[0] * t, p[1] + d[1] * t]; let j = -1;
    if (q >= 0) { const [a, b, l] = E[q]; for (const c of [a, b]) if (hypot(P[c][0] - at[0], P[c][1] - at[1]) < NEAR) j = c; if (j < 0) { j = P.length; P.push(at); E.splice(q, 1, [a, j, l], [j, b, l]); } } else { j = P.length; P.push(at); } if (j !== i) E.push([i, j, k]); };
  // an end that hangs loose goes on until it meets something, and so does every corner
  net.l.forEach((l, k) => { if (!l.up) for (const [i, o] of [[l.a, l.b], [l.b, l.a]]) if (deg[i] === 1 && !onRim(P[i])) { const dx = P[i][0] - P[o][0], dy = P[i][1] - P[o][1], n = hypot(dx, dy) || 1; shoot(i, [dx / n, dy / n], k); } });
  net.l.forEach((l, k) => { if (l.up && !onRim(P[l.a])) { const d = l.d || down(P[l.a][0], P[l.a][1]), n = hypot(d[0], d[1]) || 1; shoot(l.a, [d[0] / n * (l.up < 0 ? -1 : 1), d[1] / n * (l.up < 0 ? -1 : 1)], k); } });
  // the frame round it all
  const a0 = -RIM, a1 = 1 + RIM, rim = []; P.forEach((p, i) => { if (onRim(p)) rim.push(i); }); for (const c of [[a0, a0], [a1, a0], [a1, a1], [a0, a1]]) if (!rim.some(i => hypot(P[i][0] - c[0], P[i][1] - c[1]) < 1e-6)) { rim.push(P.length); P.push(c); } const round_ = p => { const W = a1 - a0, x = p[0] - a0, y = p[1] - a0; return y < 1e-6 ? x : x > W - 1e-6 ? W + y : y > W - 1e-6 ? 3 * W - x : 4 * W - y; }; rim.sort((i, j) => round_(P[i]) - round_(P[j])); rim.forEach((i, k) => E.push([i, rim[(k + 1) % rim.length], -1]));
  // walk round every area, always taking the next seam on the same side
  const out = P.map(() => []); E.forEach(([a, b], e) => { out[a].push({ to: b, e, r: 0 }); out[b].push({ to: a, e, r: 1 }); }); out.forEach((L, i) => L.sort((p, q) => atan2(P[p.to][1] - P[i][1], P[p.to][0] - P[i][0]) - atan2(P[q.to][1] - P[i][1], P[q.to][0] - P[i][0])));
  const side = E.map(() => [-1, -1]), F = []; E.forEach((e0, e) => { for (const r of [0, 1]) { if (side[e][r] !== -1) continue; const Q = [], walk = []; let ce = e, cr = r, from = e0[r], to = e0[1 - r]; for (let g = 0; g < 400; g++) { Q.push(P[from]); walk.push([ce, cr]); side[ce][cr] = -2; const L = out[to], k = L.findIndex(h => h.e === ce && h.r === 1 - cr), h = L[(k - 1 + L.length) % L.length]; from = to; to = h.to; ce = h.e; cr = h.r; if (ce === e && cr === r) break; } const A = area2(Q); if (A > 1e-7) { const i = F.length; F.push({ poly: Q, area: A, i }); for (const [x, y] of walk) side[x][y] = i; } } });
  const S = []; E.forEach(([a, b, l], e) => { if (l >= 0) S.push({ a: P[a], b: P[b], l, f: side[e].map(v => v < 0 ? -1 : v), n: [a < own ? a : -1, b < own ? b : -1] }); });
  return { P, F, S };
}
// which area a place is in: the smallest one that goes round it, or else the nearest
export function areaAt(F, x, y) { let b = -1, s = 1e9; for (const f of F) if (f.area < s && inside(f.poly, x, y)) { s = f.area; b = f.i; } if (b >= 0) return b; for (const f of F) for (let i = 0, n = f.poly.length; i < n; i++) { const d = off(f.poly[i], f.poly[(i + 1) % n], x, y); if (d < s) { s = d; b = f.i; } } return max(0, b); }
// what was said about each area
export function named(net, F) { const L = F.map(() => null); for (const q of net.f || []) { const i = areaAt(F, q.x, q.y); L[i] ||= q; } return L; }

// ---- how every area lies
const line = (a, b) => { const p = [a[0] * 2 - 1, a[1] * 2 - 1, 1], q = [b[0] * 2 - 1, b[1] * 2 - 1, 1], L = [p[1] - q[1], q[0] - p[0], p[0] * q[1] - p[1] * q[0]], m = hypot(L[0], L[1]) || 1; return L.map(v => v / m); }, on = (P, u, v) => P[0] * u + P[1] * v + P[2], less = (a, b) => a.map((v, i) => v - b[i]);
// C: the scan in patches (cellsOf). Gives back the areas and seams, and for each area P: the slope it has over the picture, in the terms of planes.js
// Every area is fitted to what the scan saw in it, and hangs on its neighbour by the seam between them. Where the scan saw little, or somebody held the seam in place, only the tilt round that seam is left to find
export function solve(C, net, { down, lean = null, few = false } = {}) {
  const { cu, cv, cd, ck, live, gw } = C, G = split(net, down), F = G.F, S = G.S, m = F.length, say = named(net, F), I = F.map(() => []), step = 2 / gw; let seed = 5; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (const j of live) { const x = (cu[j] + 1) / 2, y = (cv[j] + 1) / 2; let near = 9; for (const s of S) near = min(near, off(s.a, s.b, x, y)); if (near > .75 * step) I[areaAt(F, x, y)].push(j); }
  const miss = (P, j) => abs(cd[j] - on(P, cu[j], cv[j])) * ck[j], thin = (L, k) => L.length > k ? Array.from({ length: k }, () => L[rnd() * L.length | 0]) : L, count = (P, L, t) => { let c = 0; for (const j of L) { const o = miss(P, j); if (o < t) c += 1 - .5 * o / t; } return c; };
  // How crooked are these walls? As strict as it can be without losing much of the largest one
  if (!C.fine) { const L = I.reduce((a, b) => b.length > a.length ? b : a, []), A = thin(L, 700), at = t => { let bc = 0; for (let q = 0; q < 260; q++) { const P = slope([0, 0, 0].map(() => { const j = L[rnd() * L.length | 0]; return [cu[j], cv[j], cd[j], 1]; })); if (P) bc = max(bc, A.filter(j => miss(P, j) < t).length); } return bc; }, S = [.5, 1, 2, 3.2], N = S.map(at); C.fine = S[max(0, N.findIndex(v => v > N[3] * .78))]; }
  const T = C.fine, fit = (P, L, t = T, n = 3) => { for (let q = 0; q < n; q++) { const J = L.filter(j => miss(P, j) < t * (q ? 1 : 1.7)); if (J.length < 16) return P; P = slope(J.map(j => { const o = miss(P, j) / t; return [cu[j], cv[j], cd[j], ck[j] * ck[j] / (1 + 3 * o * o)]; })) || P; } return P; };
  // the plane that most of an area shares, whatever stands in front of the rest
  const free = I.map(L => { if (L.length < 30) return null; const A = thin(L, few ? 260 : 900); let best = null, bc = 0; for (let t = 0; t < (few ? 160 : 700); t++) { const P = slope([0, 0, 0].map(() => { const j = L[rnd() * L.length | 0]; return [cu[j], cv[j], cd[j], 1]; })); if (!P) continue; const c = count(P, A, T); if (c > bc) { bc = c; best = P; } } if (!best) return null; best = fit(best, L); return { P: best, n: count(best, L, T) }; });
  const root = free.reduce((b, f, i) => (f?.n || 0) > (free[b]?.n || 0) ? i : b, 0), P = F.map(() => null), from = F.map(() => null), n = F.map(() => 0); if (!free[root]) return { ...G, say, root, P: F.map(() => [0, 0, 0]), from, n, weak: F.map(() => true) }; P[root] = free[root].P; n[root] = free[root].n;
  const held = s => s.n.some(i => i >= 0 && net.p[i][2]);
  for (let go = true; go;) {
    go = false; let best = null; for (const s of S) { const [a, b] = s.f; if (a < 0 || b < 0 || a === b) continue; const k = P[a] && !P[b] ? b : P[b] && !P[a] ? a : -1; if (k < 0) continue; const v = hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]) * (net.l[s.l].up ? .35 : 1); if (!best || v > best.v) best = { v, s, k, o: a === k ? b : a }; } if (!best) break;
    const { s, k, o } = best, L = line(s.a, s.b), A = thin(I[k], few ? 260 : 900), Q = P[o], tilt = t => [0, 1, 2].map(i => Q[i] + t * L[i]); let t0 = null, bc = 0; go = true; for (let q = 0; q < (few ? 90 : 320) && I[k].length > 7; q++) { const j = I[k][rnd() * I[k].length | 0], w = on(L, cu[j], cv[j]); if (abs(w) < .02) continue; const t = (cd[j] - on(Q, cu[j], cv[j])) / w, c = count(tilt(t), A, 1.6 * T); if (c > bc) { bc = c; t0 = t; } }
    // the tilt, by all that agree with it
    const best_ = (t, r = 1.6 * T) => { for (let q = 0; q < 3; q++) { let a = 0, b = 0; for (const j of I[k]) { const w = on(L, cu[j], cv[j]), e = (cd[j] - on(Q, cu[j], cv[j]) - t * w) * ck[j]; if (abs(e) > r) continue; const g = ck[j] * ck[j] / (1 + 3 * (e / r) ** 2); a += g * w * w; b += g * w * (cd[j] - on(Q, cu[j], cv[j])); } if (a > 0) t = b / a; } return t; };
    if (t0 !== null) t0 = best_(t0); const hung = t0 === null ? null : tilt(t0), nh = hung ? count(hung, I[k], 1.6 * T) : 0, f = free[k], nf = f?.n || 0, plenty = nf > 150 && nf > I[k].length * .16; let way = 'hung', W = hung, N = nh;
    if (plenty) { const D = less(f.P, Q), g = hypot(D[0], D[1]), gap = max(...[s.a, s.b].map(p => abs(on(D, p[0] * 2 - 1, p[1] * 2 - 1)) / (g || 1e-9) / 2)); if (g < 1e-6 || gap > .05) { if (nh < nf * .55) { way = 'step'; W = f.P; N = nf; } } else if (!held(s) || nh < nf * .30) { way = 'free'; W = f.P; N = nf; } }
    if (!W || (N < 40 && lean)) { const q = lean?.(Q, L, say[k], F[k]); if (q !== null && q !== undefined) { W = tilt(q); way = 'lean'; } } if (!W) { W = Q.slice(); way = 'flat'; } P[k] = W; n[k] = N; from[k] = { o, s, way, t: way === 'hung' ? t0 : null };
  }
  for (let k = 0; k < m; k++) P[k] ||= P[root].slice();
  return { ...G, say, root, P, from, n, I, free, T, weak: F.map((f, k) => n[k] < 40) };
}
// Points nobody holds go where the areas round them really meet. far: no further than this, and never past a neighbour
export function settle(net, A, { far = .06 } = {}) {
  const out = copy(net); let most = 0; const pts = new Map(); for (const s of A.S) { const [a, b] = s.f; if (a < 0 || b < 0) continue; const D = less(A.P[a], A.P[b]), g = hypot(D[0], D[1]); s.L = g > 1e-9 ? D.map(v => v / g) : null; s.bend = g; }
  const strong = percentile(A.S.map(s => s.bend || 0), .5, 1);
  A.S.forEach(s => { if (!s.L || s.bend < strong * .08) return; if (A.from.some(f => f?.s === s && f.way === 'step')) return; for (const i of s.n) if (i >= 0) { if (!pts.has(i)) pts.set(i, []); pts.get(i).push(s); } });
  for (const [i, L] of pts) { const p = net.p[i]; if (p[2]) continue; const u = p[0] * 2 - 1, v = p[1] * 2 - 1; let a = .01, b = 0, c = .01, e = 0, f = 0; for (const s of L) { const r = on(s.L, u, v); a += s.L[0] * s.L[0]; b += s.L[0] * s.L[1]; c += s.L[1] * s.L[1]; e -= s.L[0] * r; f -= s.L[1] * r; } const D = a * c - b * b, one = D < .004 * (a + c) ** 2; let x, y; if (one) { const s = L[0], r = on(s.L, u, v); x = -s.L[0] * r; y = -s.L[1] * r; } else { x = (e * c - f * b) / D; y = (a * f - b * e) / D; } const d = hypot(x, y) / 2, room = net.p.reduce((m, q, j) => j === i ? m : min(m, hypot(q[0] - p[0], q[1] - p[1])), 1) * .4; if (d > far) continue; const k = min(1, room / (d || 1)); out.p[i][0] += x / 2 * k; out.p[i][1] += y / 2 * k; most = max(most, d * k); }
  // a corner runs the way its two walls meet
  for (const s of A.S) { const l = out.l[s.l]; if (!l?.up || !s.L || s.n[0] < 0) continue; let d = [-s.L[1], s.L[0]]; const w = [s.b[0] - s.a[0], s.b[1] - s.a[1]]; if (d[0] * w[0] + d[1] * w[1] < 0) d = d.map(q => -q); const t = (d[0] * w[0] + d[1] * w[1]) / (hypot(...w) || 1); if (s.bend > strong * .08 && t > .97) l.d = l.up < 0 ? d.map(q => -q) : d; }
  return { net: out, moved: most };
}

function upright(R, o) { const S = square(R, o); if (!S || S.off > .06) return R; R.meas = R.meas || { N: R.N, fc: R.fc }; R.N = S.N; R.fc = S.fc; R.up = S.up; return R; }
// Everything at once, at full care: the rule of the main area, the direction things shift in, and how every other area lies, moved together until every patch lands where the projector put it
export function polish(C, A) {
  const { S, projH } = C, m = A.F.length, p0 = A.P[A.root], H = C.H.map((r, i) => r.map((v, j) => v + C.E[i] * p0[j])), z = H[2][2]; for (const r of H) for (let j = 0; j < 3; j++) r[j] /= z; const P = A.P.map(q => q.map((v, i) => (v - p0[i]) / z)), c = [H[0][0], H[0][1], H[0][2], H[1][0], H[1][1], H[1][2], H[2][0], H[2][1], ...C.E], terms = P.map(() => null); terms[A.root] = [];
  // an area that hangs on its neighbour moves with it, and has only its tilt to itself
  for (let go = true; go;) { go = false; A.from.forEach((f, k) => { if (!f || terms[k] || !terms[f.o]) return; go = true; if (f.way === 'hung' || f.way === 'lean') { const L = line(f.s.a, f.s.b), D = less(P[k], P[f.o]), t = dot(D, L) / dot(L, L); terms[k] = [...terms[f.o], { i: c.length, g: L }]; c.push(t); } else if (f.way === 'flat') terms[k] = terms[f.o]; else { terms[k] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((g, i) => ({ i: c.length + i, g })); c.push(...P[k]); } }); } terms.forEach((t, k) => { if (!t) terms[k] = []; });
  let seed = 7; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, pick = []; for (let k = 0; k < m; k++) { const L = (A.I?.[k] || []).filter(j => C.mean[j] && abs(C.cd[j] - on(A.P[k], C.cu[j], C.cv[j])) * C.ck[j] < A.T * 1.6), most = max(500, 6500 / m | 0); for (let i = L.length - 1; i > 0; i--) { const q = rnd() * (i + 1) | 0; [L[i], L[q]] = [L[q], L[i]]; } for (const j of L.slice(0, most)) pick.push([...C.mean[j], terms[k]]); } if (pick.length < 200) return { H, E: C.E, P, fit: 9 };
  const N = c.length, S_ = (c, t, u, v) => { let s = 0; for (const { i, g } of t) s += c[i] * (g[0] * u + g[1] * v + g[2]); return s; }, miss = (c, q) => { const [u, v, x, y, t] = q, s = S_(c, t, u, v), X = c[0] * u + c[1] * v + c[2] + s * c[8], Y = c[3] * u + c[4] * v + c[5] + s * c[9], Z = c[6] * u + c[7] * v + 1 + s * c[10]; return [X / Z - x, Y / Z - y, X, Y, Z, s]; }, mid = q => percentile(pick.map(p => { const r = miss(c_, p); return hypot(r[0], r[1]) * S; }), q, 1); void projH;
  let c_ = c, near = max(.01, (2.2 * mid(.6)) ** 2), lam = 1e-4; const cost = c => { let s = 0; for (const q of pick) { const r = miss(c, q); s += Math.log(1 + (r[0] * r[0] + r[1] * r[1]) * S * S / near); } return s; }; let was = cost(c_);
  for (let it = 0, tight = 0; it < 40; it++) {
    const M = Array.from({ length: N }, () => new Float64Array(N)), b = new Float64Array(N), at = new Int32Array(40), a0 = new Float64Array(40), a1 = new Float64Array(40);
    for (const q of pick) { const [u, v, , , t] = q, [ra, rb, X, Y, Z, s] = miss(c_, q), g = 1 / (1 + (ra * ra + rb * rb) * S * S / near) / near; let n = 0; const put = (i, dx, dy, dz) => { at[n] = i; a0[n] = dx / Z - X * dz / (Z * Z); a1[n++] = dy / Z - Y * dz / (Z * Z); }; put(0, u, 0, 0); put(1, v, 0, 0); put(2, 1, 0, 0); put(3, 0, u, 0); put(4, 0, v, 0); put(5, 0, 1, 0); put(6, 0, 0, u); put(7, 0, 0, v); put(8, s, 0, 0); put(9, 0, s, 0); put(10, 0, 0, s); for (const { i, g } of t) { const w = g[0] * u + g[1] * v + g[2]; put(i, c_[8] * w, c_[9] * w, c_[10] * w); }
      for (let i = 0; i < n; i++) { b[at[i]] -= g * (a0[i] * ra + a1[i] * rb); for (let j = 0; j < n; j++) M[at[i]][at[j]] += g * (a0[i] * a0[j] + a1[i] * a1[j]); } }
    const l2 = c_[8] ** 2 + c_[9] ** 2 + c_[10] ** 2; for (let i = 0; i < 3; i++) { b[8 + i] -= pick.length * (l2 - 1) * 2 * c_[8 + i]; for (let j = 0; j < 3; j++) M[8 + i][8 + j] += pick.length * 4 * c_[8 + i] * c_[8 + j]; }
    let done = false; for (let t = 0; t < 7; t++) { const Q = M.map((r, i) => { const o = Array.from(r); o[i] *= 1 + lam; o[i] += 1e-12; return o; }), dx = gauss(Q, Array.from(b)); if (!dx) { lam *= 10; continue; } const d = c_.map((x, i) => x + dx[i]), now = cost(d); if (now < was) { done = was - now < was * 1e-5; c_ = d; was = now; lam = max(1e-9, lam * .2); break; } lam *= 8; if (t === 6) done = true; } if (done) { if (tight++ > 3) break; near = max(.002, ([2.2, 1.6, 1.2, 1][tight - 1] * mid(tight < 3 ? .5 : .35)) ** 2); was = cost(c_); lam = 1e-4; }
  }
  const n = hypot(c_[8], c_[9], c_[10]); return { H: [[c_[0], c_[1], c_[2]], [c_[3], c_[4], c_[5]], [c_[6], c_[7], 1]], E: [c_[8] / n, c_[9] / n, c_[10] / n], P: terms.map(t => { const o = [0, 0, 0]; for (const { i, g } of t) for (let q = 0; q < 3; q++) o[q] += c_[i] * g[q] * n; return o; }), fit: mid(.5) };
}
// What each area is, as far as the drawing tells: corners run between walls, and what lies above the seam of a wall is ceiling, what lies below it floor
export function guess(net, A, down = () => [0, 1]) {
  const K = A.F.map((f, i) => A.say[i]?.kind || null), up = (s, flip) => { const x = (s.a[0] + s.b[0]) / 2, y = (s.a[1] + s.b[1]) / 2, d = down(x, y), n = hypot(...d) || 1, e = .006 * (flip ? 1 : -1); return areaAt(A.F, x + d[0] / n * e, y + d[1] / n * e); }; const post = l => l.up || l.post; for (const s of A.S) if (post(net.l[s.l])) for (const i of s.f) if (i >= 0) K[i] ||= 'wall';
  const level = A.S.filter(s => !post(net.l[s.l]) && s.f[0] >= 0 && s.f[1] >= 0 && s.f[0] !== s.f[1]); let ask = null; if (level.length && !K.some(k => k === 'wall')) { const by = K.map((k, i) => k ? 0 : A.F[i].area), i = by.indexOf(max(...by)); if (by[i] > 0) { ask = i; K[i] = 'wall'; } }
  for (let go = true; go;) { go = false; for (const s of level) { const hi = up(s, false), lo = up(s, true); if (hi === lo) continue; if (K[lo] === 'wall' && !K[hi]) { K[hi] = 'ceiling'; go = true; } else if (K[hi] === 'wall' && !K[lo]) { K[lo] = 'floor'; go = true; } } if (!go) for (const s of level) for (const [a, b] of [s.f, [s.f[1], s.f[0]]]) if (!K[a] && (K[b] === 'ceiling' || K[b] === 'floor')) { K[a] = K[b]; go = true; } }
  return { kinds: K.map(k => k || 'wall'), ask };
}
// one seam in several pieces, but between the same two areas all along, is one seam
function whole(A) { const M = new Map(); for (const s of A.S) { const [a, b] = s.f; if (a < 0 || b < 0 || a === b) continue; const key = s.l + ':' + min(a, b) + '-' + max(a, b), q = M.get(key); if (!q) { M.set(key, { ...s }); continue; } const P = [q.a, q.b, s.a, s.b]; let far = -1; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const d = hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d > far) { far = d; q.a = P[i]; q.b = P[j]; } } } return [...M.values()]; }
// The whole room out of a drawing: where its points really are, how everything lies, and all of it laid flat. lit: whether light falls on a pixel of the camera's picture
export function roomOf(dec, C, net, { down, rounds = 4 } = {}) {
  let A = null; for (let k = 0; k < rounds; k++) { A = solve(C, net, { down }); const r = settle(net, A); net = r.net; if (r.moved < .0005) break; } A = solve(C, net, { down }); const m = A.F.length;
  const Q = polish(C, A), all = C.live.length, share = A.F.map((f, i) => C.live.filter(j => areaAt(A.F, (C.cu[j] + 1) / 2, (C.cv[j] + 1) / 2) === i).length / all), steps = new Set(A.from.filter(f => f?.way === 'step').map(f => f.s.l + ':' + f.s.f.slice().sort())), seg = s => [s.a, s.b].map(p => [p[0] * 2 - 1, p[1] * 2 - 1]);
  const make = kinds => { const R = { H: Q.H, E: Q.E, P: Q.P, inn: 1, m, share, fit: Q.fit, span: 1, kinds: kinds.slice(), w: dec.w, h: dec.h, folds: whole(A).filter(s => !steps.has(s.l + ':' + s.f.slice().sort())).map(s => ({ a: s.f[0], b: s.f[1], seg: seg(s), both: hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]), l: s.l })) }; const L = measure(R, dec.w / dec.h, dec.projH / dec.projW); return L ? Object.assign(R, L) : null; };
  const G = guess(net, A, down); let R = make(G.kinds); if (!R) return { net, A, R: null };
  // one wall and one more: which is which, the angles tell
  if (G.ask !== null) { const other = G.kinds.slice(), hi = G.kinds.indexOf('ceiling'), lo = G.kinds.indexOf('floor'); if (hi >= 0 && G.kinds.length === 2) { other[hi] = 'wall'; other[G.ask] = 'floor'; } else if (lo >= 0 && G.kinds.length === 2) { other[lo] = 'wall'; other[G.ask] = 'ceiling'; } const R2 = make(other); if (R2 && R2.sure < R.sure - 1) R = R2; }
  // a ceiling that slopes is still ceiling, but says nothing about which way is up
  const slant = R.kinds.map((k, i) => k === 'ceiling' && R.up ? angle(R.N[i], R.up) : 0); if (slant.some(a => a > 20)) { const K = R.kinds.map((k, i) => slant[i] > 20 ? 'slope' : k), R2 = make(K); if (R2) { R = R2; R.kinds = K; } }
  // Measured one by one the walls lean a little, or a lot. Stood up straight together they do not. What the scan itself saw is kept, for telling how far things stick out
  upright(R);
  const mid = i => { const J = C.live.filter(j => areaAt(A.F, (C.cu[j] + 1) / 2, (C.cv[j] + 1) / 2) === i), s = [0, 0, 0]; for (const j of J) { const r = [C.cu[j] / R.fc, C.cv[j] / (R.fc * R.asp), 1], z = 1 / dot(R.N[i], r); for (let q = 0; q < 3; q++) s[q] += r[q] * z / J.length; } return s; }, M = A.F.map((f, i) => mid(i)); for (const f of R.folds) { f.deg = angle(R.N[f.a], R.N[f.b]); f.inside = dot(R.N[f.a], M[f.b]) < 1; }
  R.tiles = tiles(A.F); const kinds = R.kinds.map(k => k === 'slope' ? 'ceiling' : k); R.kinds = kinds; const L = lay(R, i => dec.valid[i]); if (L) L.raw = rawOf(dec, L); return { net, A, R: L };
}

// ---- drawing the seams without help
// which way a corner hangs at a place of the camera's picture, 0 to 1, once it is known which way is up
export const plumb = R => { const up = R?.up, f = R?.fc, a = R?.asp; if (!up) return () => [0, 1]; return (x, y) => { const X = (x * 2 - 1) / f, Y = (y * 2 - 1) / (f * a); return [f * (up[2] * X - up[0]), f * a * (up[2] * Y - up[1])]; }; };
// Down (or, for a floor, up) from the ceiling along many plumb lines: what the scan saw stays on the ceiling for a while, and then leaves it in a straight slope, the wall. Where that slope begins is the seam, to a fraction of a pixel, whatever hangs or stands in the way elsewhere
export function rimOf(dec, R, k, { dir = 1, every = 2, T = .55 } = {}) {
  const { w, h, valid } = dec, raw = R.raw || rawOf(dec, R), P = R.P[k], down = plumb(R), O = Object.assign([], { tried: 0 }), { H, E } = R, S = dec.projW / 2; let seed = 9; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  const worth = (u, v) => { const X = H[0][0] * u + H[0][1] * v + H[0][2], Y = H[1][0] * u + H[1][1] * v + H[1][2], W = H[2][0] * u + H[2][1] * v + H[2][2]; return hypot(E[0] - X / W * E[2], E[1] - Y / W * E[2]) / abs(W) * S; };
  for (let x0 = every / 2; x0 < w; x0 += every) {
    const L = []; let x = x0 / w, y = dir > 0 ? 0 : 1 - .5 / h; const st = 2.5 / h; for (let q = 0; q < h; q++) { const d = down(x, y), n = abs(d[1]) || 1; if (x < 0 || x >= 1 || y < 0 || y >= 1) break; const X = x * w | 0, Y = y * h | 0, i = Y * w + X; if (valid[i]) { const u = (X + .5) / w * 2 - 1, v = (Y + .5) / h * 2 - 1; L.push([y, (raw[i] - on(P, u, v)) * worth(u, v), x]); } x += d[0] / n * st * dir * Math.sign(d[1] || 1); y += st * dir; }
    if (L.length < 24) continue; O.tried++; let best = null; for (let q = 0; q < 90; q++) { const a = rnd() * L.length | 0, b = min(L.length - 1, a + 4 + (rnd() * L.length * .45 | 0)), p = L[a], z = L[b]; if (abs(p[1]) < 2.2 * T && abs(z[1]) < 4.5 * T) continue; const s = (z[1] - p[1]) / (z[0] - p[0]); if (!(abs(s) > 6)) continue; const y0 = p[0] - p[1] / s; if (y0 < -.02 || y0 > 1.02) continue; let up = 0, lo = 0, nu = 0, nl = 0; for (const [y, r] of L) { const t = (y - y0) * dir; if (t < 0 && t > -.10) { nu++; if (abs(r) < T) up++; } else if (t >= 0 && t < .22) { nl++; if (abs(r - s * (y - y0)) < T) lo++; } } if (up < 5 || lo < 7 || up < nu * .4 || lo < nl * .3) continue; const v = up / 40 + lo / 88 + .25 * up / nu + .25 * lo / nl; if (!best || v > best.v) best = { v, y0, s }; }
    if (!best) continue; // once more with all that agree
    let a = 0, b = 0, c = 0, e = 0, n = 0; for (const [y, r] of L) { const t = (y - best.y0) * dir; if (t >= 0 && t < .22 && abs(r - best.s * (y - best.y0)) < T * 1.3) { a += y; b += r; c += y * y; e += y * r; n++; } } const s = (n * e - a * b) / (n * c - a * a || 1e-9), y1 = a / n - b / n / s, at = L.reduce((q, p) => abs(p[0] - y1) < abs(q[0] - y1) ? p : q, L[0]); if (!(abs(y1 - best.y0) < .02)) continue; const d = down(at[2], at[0]); O.push([at[2] + d[0] / (d[1] || 1) * (y1 - at[0]), y1, best.v, s]);
  }
  return Object.assign(O.sort((p, q) => p[0] - q[0]), { T });
}
// The same in a hurry, while somebody is still pulling: lenses and angles are taken to be what they were a moment ago. C has to be the scan as R sees it
export function swift(dec, C, net, R, { down } = {}) {
  const A = solve(C, net, { down, few: true }), m = A.F.length, fc = R.meas?.fc || R.fc, w = [fc, fc * R.asp, 1], share = A.F.map((f, i) => A.I ? A.I[i].length / C.live.length : 0), kinds = guess(net, A, down).kinds, P = A.P.map(p => p.map((v, i) => v)); const Q = { H: R.H, E: R.E, P, inn: 1, m, share, fit: R.fit, span: 1, kinds, w: dec.w, h: dec.h, N: P.map(p => R.base.map((v, i) => v + R.rho * p[i] * w[i])), rho: R.rho, base: R.base, fc, fp: R.fp, cy: R.cy, asp: R.asp, up: R.up };
  Q.folds = whole(A).filter(s => !A.from.some(f => f?.way === 'step' && f.s.l === s.l)).map(s => ({ a: s.f[0], b: s.f[1], seg: [s.a, s.b].map(p => [p[0] * 2 - 1, p[1] * 2 - 1]), both: 1, l: s.l })); upright(Q, { quick: true }); for (const f of Q.folds) { f.deg = angle(Q.N[f.a], Q.N[f.b]); f.inside = true; } Q.tiles = tiles(A.F, 160, 90); return { A, R: lay(Q, i => dec.valid[i]) };
}
// and the points of a drawing pulled onto the real corners, without going over the whole room again
export function settled(C, net, { down, rounds = 3 } = {}) { for (let k = 0; k < rounds; k++) { const r = settle(net, solve(C, net, { down })); net = r.net; if (r.moved < .0007) break; } return net; }
// The straight stretches of such a rim, one after the other
export function stretches(O, asp, { tol = .0011, least = 5 } = {}) {
  let seed = 4; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, used = new Uint8Array(O.length), out = [], Q = O.map(p => [p[0], p[1] / asp]);
  for (let go = 0; go < 14; go++) {
    const U = [...used.keys()].filter(k => !used[k]); if (U.length < least) break; let best = null; for (let t = 0; t < 1500; t++) { const a = rnd() * U.length | 0, z = a + 1 + (exp(rnd() * log(U.length * .7 + 1)) | 0); if (z >= U.length) continue; const i = U[a], j = U[z]; const dx = Q[j][0] - Q[i][0], dy = Q[j][1] - Q[i][1], n = hypot(dx, dy); if (n < 1e-6) continue; const nx = -dy / n, ny = dx / n, miss = k => abs((Q[k][0] - Q[i][0]) * nx + (Q[k][1] - Q[i][1]) * ny); let v = 0, lo = i, hi = i; for (const s of [1, -1]) { let bad = 0; for (let k = s > 0 ? i : i - 1; k >= 0 && k < Q.length; k += s) { if (used[k]) { bad += 1.5; } else { const m = miss(k); if (m < tol) { v += 1 - .5 * m / tol; bad = max(0, bad - 1); if (s > 0) hi = k; else lo = k; } else bad += m > tol * 4 ? 1 : .5; } if (bad > 9) break; } } if (!best || v > best.v) best = { v, i, nx, ny, lo, hi, miss }; }
    if (!best || best.v < least * .72) break; const K = []; for (let k = best.lo; k <= best.hi; k++) if (!used[k] && best.miss(k) < tol * 1.3) K.push(k); if (K.length < least) break; const m = [0, 1].map(c => K.reduce((a, k) => a + Q[k][c], 0) / K.length); let xx = 0, xy = 0, yy = 0; for (const k of K) { const a = Q[k][0] - m[0], b = Q[k][1] - m[1]; xx += a * a; xy += a * b; yy += b * b; } const th = .5 * atan2(2 * xy, xx - yy); for (const k of K) used[k] = 1; for (let k = best.lo; k <= best.hi; k++) if (best.miss(k) < tol * 1.6) used[k] = 1; out.push({ m, d: [Math.cos(th), Math.sin(th)], x0: Q[K[0]][0], x1: Q[K.at(-1)][0], n: K.length, slope: percentile(K.map(k => O[k][3]), .5, 0) });
  }
  return out.sort((a, b) => a.x0 + a.x1 - b.x0 - b.x1);
}
// Over every spot there is only one seam. Of stretches that lie one above the other, those stay that together explain the most: a lamp on the ceiling has straight edges, too, but few of them
const chain = Z => { const S = Z.slice().sort((a, b) => a.x1 - b.x1), V = [], from = []; S.forEach((z, i) => { V[i] = z.n; from[i] = -1; for (let j = 0; j < i; j++) if (S[j].x0 < z.x0 && S[j].x1 < z.x0 + min(.015, .3 * min(z.x1 - z.x0, S[j].x1 - S[j].x0)) && V[j] + z.n > V[i]) { V[i] = V[j] + z.n; from[i] = j; } }); const out = []; for (let i = V.indexOf(max(...V)); i >= 0; i = from[i]) out.unshift(S[i]); return out; };
const cross2 = (a, b) => { const D = a.d[0] * b.d[1] - a.d[1] * b.d[0]; if (abs(D) < .02) return null; const x = b.m[0] - a.m[0], y = b.m[1] - a.m[1], t = (x * b.d[1] - y * b.d[0]) / D; return [a.m[0] + a.d[0] * t, a.m[1] + a.d[1] * t]; };
// A drawing of the room to begin with: the rims of ceiling and floor with a bend wherever they turn, and a corner hanging from every bend. Where neither is in sight, the corners alone
export function sketch(dec, R) {
  const asp = dec.w / dec.h, net = { p: [], l: [], f: [] }, down = plumb(R), rims = [], wide = z => z.x1 - z.x0, put = (x, y) => net.p.push([x, y]) - 1;
  for (const [kind, dir] of [['ceiling', 1], ['floor', -1]]) R.kind.forEach((k, i) => {
    if (k !== kind || rims.some(r => r.dir === dir)) return; let O = rimOf(dec, R, i, { dir, T: 1.1 }); if (O.length < O.tried * .4) O = rimOf(dec, R, i, { dir, T: 2.4 }); let Z = chain(stretches(O, asp).filter(z => wide(z) > .008)); if (Z.reduce((a, z) => a + wide(z), 0) < .12) return;
    // What stands on the floor hides a piece of the seam. Where the lines to its left and right are one, or meet behind it, the seam goes on behind it. Unless the ceiling, where nothing stands in the way, has more corners there
    const run = (z, x) => z.m[1] + z.d[1] / (z.d[0] || 1e-6) * (x - z.m[0]), mid = z => (z.x0 + z.x1) / 2, top = rims.find(r => r.dir !== dir)?.B.map(i => { const p = net.p[i], d = down(p[0], p[1]); return p[0] + d[0] / (d[1] || 1) * ((dir < 0 ? .85 : .15) - p[1]); }) || []; for (let go = dir < 0; go;) { go = false; for (let q = 0; q + 2 < Z.length && !go; q++) for (let r = min(Z.length - 1, q + 5); r > q + 1; r--) { const A = Z[q], B = Z[r], In = Z.slice(q + 1, r), one = abs(A.d[0] * B.d[1] - A.d[1] * B.d[0]) < .06 && abs((B.m[0] - A.m[0]) * -A.d[1] + (B.m[1] - A.m[1]) * A.d[0]) < .006, X = one ? 9 : cross2(A, B)?.[0]; if (X === undefined || (!one && !(X > A.x1 - .02 && X < B.x0 + .02)) || B.x0 - A.x1 > .14 || min(wide(A), wide(B)) < .03 || top.filter(x => x > A.x1 - .02 && x < B.x0 + .02).length > (one ? 0 : 1)) continue; if (In.every(z => (run(z, mid(z)) - run(mid(z) < X ? A : B, mid(z))) * dir < -.0015)) { Z.splice(q + 1, r - q - 1); go = true; break; } } }
    // two stretches that run on into each other are one wall
    for (let go = true; go;) { go = false; for (let q = 0; q + 1 < Z.length; q++) { const a = Z[q], b = Z[q + 1], turn = abs(a.d[0] * b.d[1] - a.d[1] * b.d[0]), miss = abs((b.m[0] - a.m[0]) * -a.d[1] + (b.m[1] - a.m[1]) * a.d[0]); if (turn < .06 && miss < .004 + wide(a) * 0 + turn * .2) { const n = a.n + b.n, big = a.n > b.n ? a : b; Z.splice(q, 2, { ...big, x0: min(a.x0, b.x0), x1: max(a.x1, b.x1), n }); go = true; break; } if (b.x1 < a.x1 && wide(b) < .05) { Z.splice(q + 1, 1); go = true; break; } } }
    const on_ = (z, x) => z.m[1] + z.d[1] / (z.d[0] || 1e-6) * (x - z.m[0]), P = [put(Z[0].x0, on_(Z[0], Z[0].x0) * asp)], B = [];
    for (let q = 0; q + 1 < Z.length; q++) { const a = Z[q], b = Z[q + 1], c = cross2(a, b), gap = max(.02, (b.x0 - a.x1) * .75), m = (a.x1 + b.x0) / 2; if (c && abs(c[0] - m) < gap + .012) { P.push(put(c[0], c[1] * asp)); B.push(P.at(-1)); } else { const x = a.x1 + .001, y = max(x + .001, b.x0 - .001), i = put(x, on_(a, x) * asp), j = put(y, on_(b, y) * asp); P.push(i, j); B.push(abs(net.p[i][1]) * dir < abs(net.p[j][1]) * dir ? i : j); } }
    P.push(put(Z.at(-1).x1, on_(Z.at(-1), Z.at(-1).x1) * asp)); for (let q = 0; q + 1 < P.length; q++) net.l.push({ a: P[q], b: P[q + 1] }); rims.push({ dir, P, B });
  });
  const posts = []; for (const r of rims) for (const i of r.B) { const p = net.p[i]; if (r.dir < 0) { const c = posts.find(q => { const a = net.p[q], d = down(a[0], a[1]), x = a[0] + d[0] / (d[1] || 1) * (p[1] - a[1]); return abs(x - p[0]) < .02; }); if (c !== undefined) { const a = net.p[c], d = down(a[0], a[1]); p[0] = a[0] + d[0] / (d[1] || 1) * (p[1] - a[1]); continue; } } net.l.push({ a: i, up: r.dir }); posts.push(i); }
  if (!rims.length) for (const f of R.folds) if (f.tall) { const [a, b] = f.seen; net.l.push({ a: put(...a), b: put(...b), post: 1 }); }
  return net.l.length ? net : null;
}
// How much of what the scan saw lies on one of the surfaces
export const told = A => A.n.reduce((a, v) => a + v, 0);

// ---- changing a drawing
// without the points nothing hangs on, and without corners that hang from no bend
function sweep(N) { const deg = N.p.map(() => 0); for (const l of N.l) if (!l.up) { deg[l.a]++; deg[l.b]++; } N.l = N.l.filter(l => !l.up || deg[l.a] > 1); const used = N.p.map((_, i) => N.l.some(l => l.a === i || l.b === i)), to = []; let n = 0; N.p.forEach((_, i) => to.push(used[i] ? n++ : -1)); return { ...N, p: N.p.filter((_, i) => used[i]), l: N.l.map(l => ({ ...l, a: to[l.a], ...(l.up ? {} : { b: to[l.b] }) })) }; }
// a new bend on seam k. hang: 1 if a corner goes down from it, -1 up, 0 none
export function bend(net, k, x, y, hang = 0) { const N = copy(net), l = N.l[k], i = N.p.push([x, y]) - 1; N.l.splice(k, 1, { ...l, b: i }, { ...l, a: i }); if (hang && !l.post) N.l.push({ a: i, up: hang }); return { net: N, i }; }
// A point taken away: the seam runs straight on without it, or ends sooner
export function drop(net, i) { const N = copy(net), L = N.l.filter(l => !l.up && (l.a === i || l.b === i)); N.l = N.l.filter(l => !(l.up && l.a === i) && !L.includes(l)); if (L.length > 1) { const [a, b] = L.map(l => l.a === i ? l.b : l.a); if (a !== b) N.l.push({ ...L[0], a, b }); for (const l of L.slice(2)) N.l.push({ ...l, ...(l.a === i ? { a } : { b: a }) }); } return sweep(N); }
// a whole line, with everything that hangs from it
export function strike(net, k) { const N = copy(net), gone = new Set([k]), at = new Set([net.l[k].a, net.l[k].b]); for (let go = true; go;) { go = false; net.l.forEach((l, q) => { if (gone.has(q) || l.up || !!l.post !== !!net.l[k].post) return; if (at.has(l.a) || at.has(l.b)) { gone.add(q); at.add(l.a); at.add(l.b); go = true; } }); } N.l = N.l.filter((l, q) => !gone.has(q)); return sweep(N); }
// a line of points. Ends that come close to a point that is there already begin or end in it
export function draw(net, pts, { post = 0, hang = 0, r = .015, asp = 16 / 9 } = {}) { const N = copy(net), at = pts.map((q, n) => { if (n === 0 || n === pts.length - 1) { const i = pointAt(N, q[0], q[1], r, asp); if (i >= 0) return i; } return N.p.push([q[0], q[1]]) - 1; }); for (let n = 0; n + 1 < at.length; n++) if (at[n] !== at[n + 1]) N.l.push({ a: at[n], b: at[n + 1], ...(post ? { post } : {}) }); if (hang && !post) for (const i of at.slice(1, -1)) N.l.push({ a: i, up: hang }); return { net: N, at }; }
// what is under a finger. r: how near, in widths of the picture
export function pointAt(net, x, y, r, asp) { let b = -1, d = r; net.p.forEach((q, i) => { const e = hypot(q[0] - x, (q[1] - y) / asp); if (e < d) { d = e; b = i; } }); return b; }
export function seamAt(S, x, y, r, asp) { let b = null, d = r; S.forEach(s => { const a = [s.a[0], s.a[1] / asp], c = [s.b[0], s.b[1] / asp], ex = c[0] - a[0], ey = c[1] - a[1], t = clamp(((x - a[0]) * ex + (y / asp - a[1]) * ey) / (ex * ex + ey * ey || 1e-12)), px = a[0] + ex * t, py = a[1] + ey * t, e = hypot(px - x, py - y / asp); if (e < d) { d = e; b = { s, l: s.l, x: px, y: py * asp }; } }); return b; }

// ---- from a scan to a room, and back again
// What the scan says for itself, drawn: more surfaces than findRoom gives, and seams that bend
export function drawn(dec, R) {
  let net = sketch(dec, R); if (!net) return null; const C = cellsOf(dec, { H: R.H, toward: R.E }); if (!C) return null; C.exact = dec.exact; const down = plumb(R); let O = null;
  for (let go = 0; go < 6; go++) { O = roomOf(dec, C, net, { down }); if (!O.R) return null; net = O.net; // a corner that hardly turns is none
    const f = O.R.folds.find(f => f.tall && f.deg < 9 && net.l[f.l]?.up); if (!f) break; net = drop(net, net.l[f.l].a); if (!net.l.length) return null; }
  // and a bend that explains next to nothing is a stray
  const Q = prune(C, net, { down: plumb(O.R) }); if (Q.n) { if (!Q.net.l.length) return null; const Z = roomOf(dec, C, Q.net, { down }); if (Z.R) { O = Z; net = Z.net; } }
  const T = C.fine, was = C.live.reduce((a, j) => { const P = R.P[wallAt({ ...R, tiles: null }, C.cu[j], C.cv[j])], o = abs(C.cd[j] - on(P, C.cu[j], C.cv[j])) * C.ck[j]; return a + (o < T ? 1 - .5 * o / T : 0); }, 0), now = told(O.A); return now > was * (O.R.m < R.m ? .97 : .9) ? { net, R: O.R } : null;
}
// What the camera saw, for as long as there is a surface that was made from it, so that its corners can still be put right
const SEEN = new WeakMap();
export const seenBy = s => s && (SEEN.get(s) || SEEN.get(s.unfolded) || SEEN.get(s.flatOf)) || null, remember = (s, raw) => { SEEN.set(s, raw); return s; };
// Turn what a scan decoded into a surface. build gets the heights to use, or nothing where the wall is simply a wall
export function surfaceOf(dec, build, photo = null, tint = null) {
  let R = null, net = null; try { R = findRoom(dec); const D = R && drawn(dec, R); if (D) { R = D.R; net = D.net; } } catch (e) { console.warn('no corner', e); }
  if (R) try { return Object.assign(rebuild({ dec, photo, tint }, R, build), net ? { net } : {}); } catch (e) { console.warn('not laid flat', e); } return plainly({ dec, photo, tint }, build);
}
// One flat wall: the part the light falls on is the whole picture
export function plainly({ dec, photo, tint = null }, build) { const q = closeUp(dec, photo, tint), s = Object.assign(build(null, q), { part: q.part, box: q.box }); return remember(s, { dec, photo, tint, deep: !!s.deep }); }
// the walls of a room, each measured against itself, and laid flat side by side
export function rebuild({ dec, photo, tint = null }, R, build) { R.raw ||= rawOf(dec, R); R = standing(dec, R); const rel = reliefOf(dec, R, heights(dec)); R.tall = rel.tall; const s = build(rel, { dec, photo, tint }); s.room = R; return remember(unfold(s), { dec, photo, tint, deep: !!s.deep }); }
// what was lit and what was dark, from one layout of the same scan to another
export function carryMask(A, B) { const a = cameraOf(A), b = cameraOf(B), W = 640, H = 360, G = new Uint8Array(W * H); for (let j = 0; j < a.length / 2; j++) { const x = a[j * 2] * W | 0, y = a[j * 2 + 1] * H | 0; if (x >= 0 && y >= 0 && x < W && y < H && A.surf[j * 4 + 2]) G[y * W + x] = A.mask[j] > 127 ? 2 : max(1, G[y * W + x]); } for (let j = 0; j < B.mask.length; j++) { if (!B.mask[j]) continue; const x = b[j * 2] * W | 0, y = b[j * 2 + 1] * H | 0; let v = 0; for (let r = 0; r < 3 && !v; r++) for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { const X = x + p, Y = y + q; if (X >= 0 && Y >= 0 && X < W && Y < H) v = max(v, G[Y * W + X]); } if (v === 1) B.mask[j] = 0; } }

// ---- the grid
// Squares of one size on every surface, as stretches between two places of the camera's picture. Where two surfaces were laid side by side, the lines run on from one to the other
export function grid(R, C, g = .1) {
  const at = (M, x, y) => { const z = M[2][0] * x + M[2][1] * y + M[2][2]; return [(M[0][0] * x + M[0][1] * y + M[0][2]) / z, (M[1][0] * x + M[1][1] * y + M[1][2]) / z, z]; }, box = R.G.map(() => [[], []]), sign = R.G.map(() => 0); for (let q = 0; q < C.live.length; q += 2) { const j = C.live[q], x = (C.cu[j] + 1) / 2, y = (C.cv[j] + 1) / 2, k = wallAt(R, C.cu[j], C.cv[j]), p = at(R.G[k], x, y); if (!(p[2] > 0)) continue; box[k][0].push(p[0]); box[k][1].push(p[1]); sign[k] += Math.sign(at(R.back[k], p[0], p[1])[2]); }
  const post = R.folds.filter(f => f.tall).sort((a, b) => b.long - a.long)[0], level = R.folds.filter(f => !f.tall && (f.a === R.root || f.b === R.root)).sort((a, b) => b.long - a.long)[0], x0 = post ? (post.ends[0][0] + post.ends[1][0]) / 2 : .5, y0 = level ? (level.ends[0][1] + level.ends[1][1]) / 2 : .5, sx = g / R.aspect, sy = g;
  return R.G.map((_, k) => { const [X, Y] = box[k]; if (X.length < 4) return []; const a = percentile(X, .004, 0) - sx * .3, b = percentile(X, .996, 1) + sx * .3, c = percentile(Y, .004, 0) - sy * .3, d = percentile(Y, .996, 1) + sy * .3, M = R.back[k], s = sign[k] < 0 ? -1 : 1, L = [], put = (p, q, main) => { const z = p => (M[2][0] * p[0] + M[2][1] * p[1] + M[2][2]) * s, u = z(p), v = z(q), e = .02 * max(abs(u), abs(v)); if (u < e && v < e) return; if (u < e) p = [0, 1].map(i => mix(q[i], p[i], (v - e) / (v - u))); if (v < e) q = [0, 1].map(i => mix(p[i], q[i], (u - e) / (u - v))); const A = at(M, ...p), B = at(M, ...q); L.push([A[0], A[1], B[0], B[1], main]); };
    for (let i = Math.ceil((a - x0) / sx); i <= Math.floor((b - x0) / sx); i++) put([x0 + i * sx, c], [x0 + i * sx, d], i % 5 === 0 ? 1 : 0); for (let i = Math.ceil((c - y0) / sy); i <= Math.floor((d - y0) / sy); i++) put([a, y0 + i * sy], [b, y0 + i * sy], i % 5 === 0 ? 1 : 0); return L; });
}
