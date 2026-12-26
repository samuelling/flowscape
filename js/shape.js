// How simple a room may be. A scan can always be explained a little better with one more bend, so here every bend has to earn its place: points that explain next to nothing go (js/net.js draws the first guess).
// And somebody who stands in the room knows its shape at a glance: so many walls, with a ceiling, with a floor. Told that much, the scan only has to say where the lines are, and that it does far better than guessing both. Plain numbers, no page.
import { cellsOf } from './planes.js';
import { netOf } from './pointed.js';
import { copy, drop, roomOf, plumb, told, solve, settled, split } from './net.js';
const { abs, hypot, max, min } = Math, WORTH = .008;

const score = (C, net, down, few = false) => told(solve(C, net, { down, few })) / C.live.length;
// The same drawing without the one point that matters least, and what that costs, in shares of everything the scan saw
export function simpler(C, net, { down } = {}) {
  if (net.l.length < 2 || net.p.length < 3) return null; const was = score(C, net, down); let best = null;
  const L = net.p.map((_, i) => { const N = drop(net, i); return N.l.length ? { i, N, s: score(C, N, down, true) } : null; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 3);
  for (const { N } of L) { const M = settled(C, N, { down, rounds: 2 }), s = score(C, M, down); if (!best || s > best.s) best = { net: M, s }; } return best && { net: best.net, cost: was - best.s };
}
// every point that explains next to nothing taken away
export function prune(C, net, { down, worth = WORTH } = {}) { let N = net, n = 0; for (let k = 0; k < 40; k++) { const q = simpler(C, N, { down }); if (!q || q.cost > worth) break; N = q.net; n++; } return { net: N, n }; }

// ---- a shape somebody has named: { walls, ceiling, floor }
export const shapeOf = R => { const K = R?.kind || ['wall'], n = k => K.filter(q => q === k).length; return { walls: max(1, n('wall')), ceiling: !!n('ceiling'), floor: !!n('floor') }; };
// the lines of a drawing by what they are: the rims of ceiling and floor from left to right, and each corner from top to bottom
function lines(net, R, down) {
  const G = split(net, down), kind = k => { const f = R?.folds.find(f => f.l === k), K = f ? [R.kind[f.a], R.kind[f.b]] : []; return K.includes('ceiling') ? 'ceiling' : K.includes('floor') ? 'floor' : 'corner'; }, out = { ceiling: [], floor: [], corners: [] };
  net.l.forEach((l, k) => { if (l.up || l.post) { const S = G.S.filter(s => s.l === k); if (!S.length) return; const P = S.flatMap(s => [s.a, s.b]).sort((a, b) => a[1] - b[1]); out.corners.push([P[0].slice(0, 2), P.at(-1).slice(0, 2)]); } else { const q = kind(k); if (q !== 'corner') out[q].push([net.p[l.a].slice(0, 2), net.p[l.b].slice(0, 2)]); } });
  for (const k of ['ceiling', 'floor']) { const P = out[k].flat().sort((a, b) => a[0] - b[0]); out[k] = P.filter((p, i) => !i || hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .006); } return out;
}
const upright = (c, y) => c[0][0] + (c[1][0] - c[0][0]) * (y - c[0][1]) / (c[1][1] - c[0][1] || 1e-6);
// and back into a drawing. A rim bends where a corner meets it, and nowhere else
function drawnOf(L, { down, asp }) {
  const X = L.corners.slice().sort((a, b) => a[0][0] - b[0][0]), rim = (P, end) => { if (!P?.length) return null; const at = x => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const a = P[i], b = P[i + 1] || a; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1e-6); }, mid = X.map(c => { let x = c[end][0]; for (let k = 0; k < 3; k++) x = upright(c, at(x)); return [x, at(x)]; }), lo = min(P[0][0], (mid[0]?.[0] ?? 1) - .03), hi = max(P.at(-1)[0], (mid.at(-1)?.[0] ?? 0) + .03); return [[lo, at(lo)], ...mid, [hi, at(hi)]]; };
  const S = [], c = rim(L.ceiling, 0), f = rim(L.floor, 1); if (c) S.push({ kind: 'ceiling', pts: c }); if (f) S.push({ kind: 'floor', pts: f }); X.forEach((q, i) => S.push({ kind: 'corner', pts: [c ? c[i + 1] : q[0], f ? f[i + 1] : q[1]] })); if (!S.length) return { p: [], l: [], f: [] };
  return netOf(S, { down, asp }) || { p: [], l: [], f: [] };
}
// Where the rim of a level ceiling or floor would run on walls that are known: at one height above the ground all along. y: where it is in the middle of the picture
function rimAt(R, y, down) {
  const N = R.N, asp = R.asp, f = R.fc, T = R.tiles, W = R.kind.map((k, i) => k === 'wall' ? i : -1).filter(i => i >= 0); if (!R.up || !N || !W.length) return null; void T;
  const ray = (x, y) => [(x * 2 - 1) / f, (y * 2 - 1) / (f * asp), 1], d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], on = (x, y) => { let b = null; for (const i of W) { const r = ray(x, y), z = 1 / d3(N[i], r); if (z > 0 && (b === null || (R.hollow === false ? z > b : z < b))) b = z; } return b === null ? null : d3(R.up, ray(x, y)) * b; };
  const h = on(.5, y); if (h === null) return null; const P = []; for (let k = 0; k <= 16; k++) { const x = k / 16; let a = -.6, b = 1.6, A = on(x, a), B = on(x, b); if (A === null || B === null || (A - h) * (B - h) > 0) continue; for (let q = 0; q < 24; q++) { const m = (a + b) / 2, M = on(x, m); if (M === null) break; if ((M - h) * (A - h) > 0) { a = m; A = M; } else b = m; } P.push([x, (a + b) / 2]); } void down; return P.length > 5 ? P : null;
}
// The room, of that shape. room: what is thought of it now { net, R }, dec and C the scan. Gives { net, R, sure } or null
export function shaped(dec, C, room, want) {  // from every drawing there is of it, and once with the rims looked for anew, because a wrong one drags every corner along
  let best = null; for (const r of [room].flat()) for (const anew of [false, true]) { if (anew && best?.sure && best.s > .62 && best.neat) continue; let Q = null; try { Q = sought(dec, r.C || C, r, want, anew); } catch (e) { console.warn(e); } if (!Q || Q.off) continue; const D = r.C || C; Q.neat = Q.R.folds.every(f => f.deg > 12 && f.deg < 135); Q.sure = Q.sure && Q.neat; Q.s = score(D, Q.net, plumb(Q.R)) - (Q.neat ? 0 : .15) - (Q.sure ? 0 : .02) + (Q.net.p.some(p => p[2]) ? .03 : 0); if (!best || Q.s > best.s) best = Q; }
  return best && best.s > .2 ? best : plain(dec, C, room, want) || best; }
// Where the scan is no help at all: the plain lines of such a room, spread over the lit part, to be pulled into place by hand
function plain(dec, C, room, want) {
  const X = [], Y = []; for (let q = 0; q < C.live.length; q += 5) { X.push((C.cu[C.live[q]] + 1) / 2); Y.push((C.cv[C.live[q]] + 1) / 2); } const part = (A, k) => A[Math.min(A.length - 1, A.length * k | 0)]; X.sort((a, b) => a - b); Y.sort((a, b) => a - b); const x0 = part(X, .02), x1 = part(X, .98), y0 = part(Y, .02), y1 = part(Y, .98), w = x1 - x0, h = y1 - y0, n = want.walls - 1, L = { corners: [], ceiling: [], floor: [] };
  for (let k = 1; k <= n; k++) { const x = x0 + w * k / (n + 1); L.corners.push([[x, y0], [x, y1]]); } const bow = x => n ? .10 * h * (1 - abs((x - x0) / w * 2 - 1)) : 0, xs = [x0, ...L.corners.map(c => c[0][0]), x1]; if (want.ceiling) L.ceiling = xs.map(x => [x, y0 + .22 * h + bow(x)]); if (want.floor) L.floor = xs.map(x => [x, y1 - .22 * h - bow(x)]);
  const N = drawnOf(L, { down: () => [0, 1], asp: dec.w / dec.h }); for (const p of N.p) p[2] = 1; const O = roomOf(dec, C, N, { down: () => [0, 1] }); if (!O.R) return null; const q = shapeOf(O.R); void room; return { net: O.net, R: O.R, sure: false, off: q.walls !== want.walls || q.ceiling !== want.ceiling || q.floor !== want.floor };
}
function sought(dec, C, room, want, anew) {
  const asp = dec.w / dec.h; let { net, R } = room; const go = (N, rounds = 3) => { const O = roomOf(dec, C, N, { down: plumb(R), rounds }); return O.R ? O : null; }, is = O => { const q = shapeOf(O.R); return q.walls === want.walls && q.ceiling === want.ceiling && q.floor === want.floor; };
  if (want.walls === 1 && !want.ceiling && !want.floor) { const O = go({ p: [], l: [], f: [] }); return O && { net: O.net, R: O.R, sure: true }; }
  const down = plumb(R), L = lines(net, R, down), num = N => { const M = settled(C, N, { down, rounds: 2 }); return { M, s: score(C, M, down, true) }; }, make = Q => drawnOf(Q, { down, asp }), all = () => score(C, make(L), down); if (!want.ceiling || anew) L.ceiling = []; if (!want.floor || anew) L.floor = [];
  // too many corners: the one goes that is missed the least
  while (L.corners.length > want.walls - 1) { let b = null; L.corners.forEach((_, i) => { const Q = { ...L, corners: L.corners.filter((_, k) => k !== i) }, { s } = num(make(Q)); if (!b || s > b.s) b = { s, i }; }); L.corners.splice(b.i, 1); }
  // too few: one more, wherever it explains the most
  let sure = true; while (L.corners.length < want.walls - 1) {
    const from = all(); let b = []; for (let k = 1; k < 32; k++) { const x = k / 32; if (L.corners.some(c => abs(upright(c, .5) - x) < .035)) continue; const d = down(x, .5), t = d[0] / (d[1] || 1), c = [[x - .5 * t, 0], [x + .5 * t, 1]], Q = { ...L, corners: [...L.corners, c] }; b.push({ c, s: score(C, make(Q), down, true) }); }
    b = b.sort((p, q) => q.s - p.s).slice(0, 4).map(q => { const { M, s } = num(make({ ...L, corners: [...L.corners, q.c] })); return { ...q, M, s }; }).sort((p, q) => q.s - p.s); if (!b.length) return null; if (b[0].s < from + .006) sure = false; L.corners.push(b[0].c);
    // where that corner really is, before the next one is looked for
    const O = go(b[0].M, 2); if (O && shapeOf(O.R).walls === L.corners.length + 1) { const Q = lines(O.net, O.R, plumb(O.R)); if (Q.corners.length === L.corners.length) L.corners = Q.corners; }
  }
  const wallsOnly = L.corners.length ? go(make({ corners: L.corners, ceiling: [], floor: [] }), 2)?.R : null;
  for (const k of ['ceiling', 'floor']) if (want[k] && !L[k].length) {
    const from = all(); let b = []; for (let q = 0; q < 18; q++) { const y = k === 'ceiling' ? .04 + q * .027 : .96 - q * .027, P = wallsOnly && rimAt(wallsOnly, y, down); for (const P1 of P ? [P] : [-.24, -.12, 0, .12, .24].map(t => [[0, y - t / 2], [1, y + t / 2]])) b.push({ P: P1, s: score(C, make({ ...L, [k]: P1 }), down, true) }); }
    b = b.sort((p, q) => q.s - p.s).slice(0, 5).map(q => ({ ...q, ...num(make({ ...L, [k]: q.P })) })).sort((p, q) => q.s - p.s); if (b[0].s < from + .006) sure = false; L[k] = b[0].P;
  }
  let N = make(L); const O = go(N, 5) || null; if (!O) return null; const F = O.R, names = shapeOf(F);
  // the scan may take the ceiling for a wall. What somebody said counts
  if (!is(O) && O.R.m === want.walls + want.ceiling + want.floor) { const G = split(O.net, plumb(F)), say = [], at = (k, dir) => { const P = L[k], p = P[P.length >> 1]; say.push({ x: min(.98, max(.02, p[0])), y: p[1] - dir * .02, kind: k }, { x: min(.98, max(.02, p[0])), y: p[1] + dir * .02, kind: 'wall' }); }; void G; if (want.ceiling) at('ceiling', 1); if (want.floor) at('floor', -1); N = { ...copy(O.net), f: say }; const Q = go(N, 2); if (Q && is(Q)) return { net: Q.net, R: Q.R, sure }; }
  void names; return { net: O.net, R: O.R, sure: sure && is(O), off: !is(O) };
}
export { cellsOf };
