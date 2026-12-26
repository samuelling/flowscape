// What somebody who knows rooms sees at a glance: where the walls, the ceiling and the floor meet. Claude draws those lines on the photo (js/ask.js), roughly. The scan then says where they really are, and whether there is anything to them at all (js/net.js).
// seams: [{ kind: 'ceiling' | 'floor' | 'corner', pts: [[x, y], …] }], in shares of the camera's picture. No page in here, only numbers
import { cellsOf } from './planes.js';
import { heights } from './deep.js';
import { copy, drop, strike, roomOf, plumb, told, solve, sketch, areaAt } from './net.js';
const { abs, hypot, max } = Math, LEVEL = { ceiling: 1, floor: -1 };

// The same lines as a drawing of the room. A ceiling's line bends where one wall ends and the next begins, so a corner hangs from every bend. Where the floor's line bends right below, it is the same corner
export function netOf(seams, { down = () => [0, 1], asp = 16 / 9 } = {}) {
  const net = { p: [], l: [], f: [] }, put = ([x, y]) => net.p.push([x, y]) - 1, posts = [], fall = (p, y) => { const d = down(p[0], p[1]); return p[0] + d[0] / (d[1] || 1) * (y - p[1]); }, len = (a, b) => hypot(a[0] - b[0], (a[1] - b[1]) / asp), mean = P => P.reduce((q, p) => q + p[1] / P.length, 0);
  const tidy = kind => { // from left to right, and pieces that go on where another one ended in one. Of two that lie one above the other the ceiling's is the higher one, the floor's the lower
    const L = seams.filter(s => s.kind === kind && s.pts.length > 1).map(s => { const P = s.pts.map(p => p.slice()); return P[0][0] > P.at(-1)[0] ? P.reverse() : P; }).sort((a, b) => a[0][0] - b[0][0]), O = [];
    for (const P of L) { const Q = O.at(-1), z = Q?.at(-1); if (z && len(z, P[0]) < .03) Q.push(...P.slice(1)); else if (!z || P[0][0] > z[0] - .02) O.push(P); else if ((mean(Q) - mean(P)) * LEVEL[kind] > 0) O[O.length - 1] = P; }
    return O.map(P => P.filter((p, i) => !i || len(p, P[i - 1]) > .008)).filter(P => P.length > 1);
  };
  const rims = { ceiling: tidy('ceiling'), floor: tidy('floor') }, on = (P, x) => { const i = P.findIndex((p, i) => i && x > P[i - 1][0] + .012 && x < p[0] - .012); return i < 0 ? null : { i, p: [x, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0])] }; };
  // a corner that was drawn by itself belongs to the bend above it, or below it. If that has none there, it gets one
  const free = []; for (const s of seams) if (s.kind === 'corner' && s.pts.length > 1) { const P = s.pts.slice().sort((a, b) => a[1] - b[1]), a = P[0], b = P.at(-1), at = y => a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1e-6); if (b[1] - a[1] < .06) continue; let held = false; for (const k in rims) for (const R of rims[k]) { if (held) break; if (R.some((p, i) => i && i < R.length - 1 && abs(at(p[1]) - p[0]) < .04)) { held = true; break; } const q = on(R, at(mean(R))); if (q) { R.splice(q.i, 0, q.p); held = true; } } if (!held) free.push([a, b]); }
  for (const kind of ['ceiling', 'floor']) for (const P of rims[kind]) {
    // each bend of the floor's line belongs to the corner that comes down nearest to it, and no corner to two of them
    const dir = LEVEL[kind], mine = new Map(); if (dir < 0) { const Q = []; P.slice(1, -1).forEach((p, i) => posts.forEach(q => { const d = abs(fall(net.p[q], p[1]) - p[0]); if (d < .06) Q.push([d, i + 1, q]); })); for (const [, i, q] of Q.sort((a, b) => a[0] - b[0])) if (!mine.has(i) && ![...mine.values()].includes(q)) mine.set(i, q); }
    const at = P.map((p, i) => mine.has(i) ? [put([fall(net.p[mine.get(i)], p[1]), p[1]]), 1] : [put(p), 0]);
    for (let i = 0; i + 1 < at.length; i++) net.l.push({ a: at[i][0], b: at[i + 1][0], kind }); at.slice(1, -1).forEach(([i, has]) => { if (!has) { net.l.push({ a: i, up: dir }); posts.push(i); } });
  }
  for (const [a, b] of free) net.l.push({ a: put(a), b: put(b), post: 1 });
  return net.l.length ? net : null;
}
// What the lines say about the areas beside them: above a ceiling's line is ceiling, below a floor's line floor, and on the other side of either a wall
function names(net, down) { const f = []; for (const k in LEVEL) { const L = net.l.filter(l => l.kind === k), l = L.sort((a, b) => abs(net.p[b.a][0] - net.p[b.b][0]) - abs(net.p[a.a][0] - net.p[a.b][0]))[0]; if (!l) continue; const a = net.p[l.a], b = net.p[l.b], m = [max(.01, (max(0, a[0]) + (b[0] > 1 ? 1 : b[0])) / 2), 0]; m[1] = a[1] + (b[1] - a[1]) * (m[0] - a[0]) / (b[0] - a[0] || 1e-6); const d = down(...m), n = hypot(...d) || 1, e = .02 * LEVEL[k]; f.push({ x: m[0] - d[0] / n * e, y: m[1] - d[1] / n * e, kind: k }, { x: m[0] + d[0] / n * e, y: m[1] + d[1] / n * e, kind: 'wall' }); } return f; }

// which kind of seam each line of a room's drawing is
const kindOf = (R, k) => { const f = R.folds.find(f => f.l === k), K = f ? [R.kind[f.a], R.kind[f.b]] : []; return K.includes('ceiling') ? 'ceiling' : K.includes('floor') ? 'floor' : f ? 'corner' : ''; };
// A line has something to it if the wall really turns there, and if the scan saw enough on either side. Otherwise it was a picture rail, a shelf or a shadow. 0: it is real, up to 2: nothing turns at all
const false_ = (O, l) => { const q = O.net.l[l], least = q.up || q.post ? 9 : 14, F = O.R.folds.filter(f => f.l === l); let b = 2; for (const f of F) b = Math.min(b, f.deg < least ? 2 - f.deg / least : [f.a, f.b].every(k => O.A.n[k] > 60) ? 0 : .5); return b; };
function weed(dec, C, net, down) {
  for (let go = 0; go < 9; go++) {
    net.f = [...(net.f || []).filter(q => q.own), ...names(net, down)]; const O = roomOf(dec, C, net, { down }); if (!O.R) return null; net = O.net; const B = net.l.map((l, k) => false_(O, k)), bad = B.indexOf(max(...B)); if (!B[bad]) return O;
    // a corner that is none takes its bend with it. A stretch of ceiling or floor that is none goes with the whole line, unless it is only the end of a good one
    const l = net.l[bad]; if (l.up) net = drop(net, l.a); else if (l.post) net = strike(net, bad); else { const ends = i => net.l.filter(q => !q.up && !q.post && (q.a === i || q.b === i)), end = [l.a, l.b].find(i => ends(i).length === 1), next = end === undefined ? [] : ends(end === l.a ? l.b : l.a).filter(q => q !== l); net = next.some(q => !B[net.l.indexOf(q)]) ? drop(net, end) : strike(net, bad); }
    if (!net.l.length) return null;
  }
  return null;
}
// what a place of the picture is, by the lines alone
const calls = (seams, facing) => { const L = seams.filter(s => s.kind in LEVEL && s.pts.length > 1).map(s => ({ kind: s.kind, P: s.pts.slice().sort((a, b) => a[0] - b[0]) })); return (x, y) => { for (const { kind, P } of L) { if (x < P[0][0] - .06 || x > P.at(-1)[0] + .06) continue; let i = 1; while (i < P.length - 1 && x > P[i][0]) i++; const a = P[i - 1], b = P[i], Y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1e-6); if ((y - Y) * LEVEL[kind] < 0) return kind; } return L.length ? 'wall' : facing; }; };
// the names of the surfaces, where the lines say something else than the scan made of it. It can measure how a surface lies, but which of them is overhead it can only guess
function rename(dec, C, O, seams, facing) {
  const at = calls(seams, facing), V = O.R.kind.map(() => ({})), S = O.R.kind.map(() => []); for (let q = 0; q < C.live.length; q += 5) { const j = C.live[q], x = (C.cu[j] + 1) / 2, y = (C.cv[j] + 1) / 2, k = areaAt(O.A.F, x, y), w = at(x, y); V[k][w] = (V[k][w] || 0) + 1; S[k].push([x, y]); }
  const K = V.map((v, k) => { const n = S[k].length, [w, m] = Object.entries(v).sort((a, b) => b[1] - a[1])[0] || ['', 0]; return n > 12 && m > n * .75 ? w : O.R.kind[k]; }); if (K.every((w, k) => w === O.R.kind[k]) || !K.includes('wall') && K.length > 1) return null;
  const mid = P => { const m = [0, 1].map(c => P.reduce((a, p) => a + p[c] / P.length, 0)); return P.reduce((b, p) => hypot(p[0] - m[0], p[1] - m[1]) < hypot(b[0] - m[0], b[1] - m[1]) ? p : b, P[0]); }, net = copy(O.net); net.f = K.map((kind, k) => S[k].length ? { x: mid(S[k])[0], y: mid(S[k])[1], kind } : null).filter(Boolean); const N = roomOf(dec, C, net, { down: plumb(O.R) }); return N.R && N.R.m === O.R.m ? N : null;
}
// dec: the scan. room: { seams, facing }, what was pointed out. was: the room as the scan found it by itself { R, net }, or nothing where it saw one flat wall.
// Gives the better room of the two, or of both together: { net, R, more: which kinds of surface are new, walls: how many walls more, called: only the names are }, or { lies } for one flat surface that is no wall, or null where the scan was right all along
export function pointed(dec, { seams = [], facing = 'wall' } = {}, was = null) {
  const asp = dec.w / dec.h, R0 = was?.R || null, down = plumb(R0), C = cellsOf(dec, R0 ? { H: R0.H, toward: R0.E } : heights(dec)), flat = !R0 && facing !== 'wall' ? { lies: facing } : null; if (!C || !seams.length && !R0) return flat; C.exact = dec.exact; const all = C.live.length, own = was?.net || R0 && sketch(dec, R0) || { p: [], l: [], f: [] }, base = solve(C, own, { down }), S0 = told(base) / all, m0 = base.F.length;
  // where it already knows a corner, a line that was drawn beside it is meant to go there
  const tall = (R0?.folds || []).filter(f => f.tall && f.seen).map(f => f.seen), snap = ([x, y]) => { let b = null, d = .07; for (const [p, q] of tall) { const X = p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1] || 1e-6); if (abs(X - x) < d) { d = abs(X - x); b = X; } } return b === null ? [x, y] : [b, y]; };
  const L = seams.map(s => ({ ...s, pts: s.pts.map((p, i) => s.kind === 'corner' || i && i < s.pts.length - 1 ? snap(p) : p) })), tries = [netOf(L, { down, asp })];
  // or its own drawing, with only those lines that are not in it yet
  if (own.l.length) { const has = new Set(own.l.map((l, k) => l.up || l.post ? '' : kindOf(R0, k))), add = netOf(L.filter(s => s.kind in LEVEL && !has.has(s.kind)), { down, asp }); if (add) { const N = copy(own), n = N.p.length, near = p => N.l.filter(l => l.up || l.post).some(l => { const a = N.p[l.a], d = down(a[0], a[1]), x = l.post ? a[0] + (N.p[l.b][0] - a[0]) * (p[1] - a[1]) / (N.p[l.b][1] - a[1] || 1e-6) : a[0] + d[0] / (d[1] || 1) * (p[1] - a[1]); return abs(x - p[0]) < .05; }); N.p.push(...add.p); for (const l of add.l) if (!l.up || !near(add.p[l.a])) N.l.push({ ...l, a: l.a + n, ...(l.up ? {} : { b: l.b + n }) }); tries.push(N); } }
  let best = null; for (const N of tries) { if (!N) continue; let O = null; try { O = weed(dec, { ...C }, N, down); if (O) { const c = cellsOf(dec, { H: O.R.H, toward: O.R.E }); c.exact = dec.exact; c.fine = C.fine; O = weed(dec, c, O.net, plumb(O.R)) || O; O.S = told(O.A) / c.live.length; } } catch (e) { console.warn('pointed', e); } if (O && (!best || O.S - .004 * O.R.m > best.S - .004 * best.R.m)) best = O; }
  const kinds = R0?.kind || ['wall'], count = K => K.filter(k => k === 'wall').length;
  if (!best || best.R.m < m0 || best.S < S0 - .015 || best.R.m === m0 && best.S < S0 + .02) { if (!R0 || !own.l.length) return flat; try { const O = roomOf(dec, C, own, { down }), N = O.R && O.R.m === R0.m ? rename(dec, C, O, seams, facing) : null; return N ? { net: N.net, R: N.R, more: [], walls: 0, called: N.R.kind.filter((k, i) => k !== O.R.kind[i]) } : null; } catch (e) { console.warn('names', e); return null; } }
  for (const l of best.net.l) delete l.kind; return { net: best.net, R: best.R, S: best.S, S0, more: [...new Set(best.R.kind)].filter(k => !kinds.includes(k)), walls: count(best.R.kind) - count(kinds) };
}
// in words
export function said(O) {
  if (O.lies) return `Claude says it is a ${O.lies}.`; if (O.called) { const k = O.called.find(k => k !== 'wall'); return k ? `Claude says which one is the ${k}.` : 'Claude says which ones are walls.'; }
  const L = [...O.more.filter(k => k !== 'wall').map(k => `the ${k}`), ...(O.walls > 0 ? [O.walls > 1 ? `${O.walls} more walls` : 'one more wall'] : [])]; return L.length ? `Claude pointed out ${L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]}, and the scan measured ${L.length > 1 || O.walls > 1 ? 'them' : 'it'}.` : 'Claude pointed out where they meet, and the scan measured it.';
}
