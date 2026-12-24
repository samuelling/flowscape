// Prism. A lamp stands on a real ledge, and its light has to wake every crystal at once. Some real edges are silver and send it on; small mirrors and a glass prism can be turned.
// No picture and no sound in here, only where light goes. So puzzles can be made and solved without a screen.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { Soil, dice } from '../js/soil.js';
export { Soil, dice };
const { hypot: hyp, abs, min, max, cos, sin, sign, atan2, round, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const GEM = .025, PLATE = .034, GLASS = .034, SPREAD = .235, MOST = 9, FAR = 4.2;   // how large a crystal is, half a turning mirror, the prism; how far apart its colors leave; how often light may be sent on, and how far it goes
export const bend = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

// The straight pieces among the real edges. Only these can be silver: anything bent would throw light where nobody expects it
export function straights(R, least = .085) {
  const L = []; for (const q of R.rails) {
    const P = q.closed ? [...q.P, q.P[0]] : q.P, cut = (a, b) => { if (b - a < 10) return; const [ax, ay] = P[a], dx = P[b][0] - ax, dy = P[b][1] - ay, l = hyp(dx, dy); let d = 0, k = -1; for (let i = a + 1; i < b; i++) { const e = l > 1e-6 ? abs((P[i][0] - ax) * dy - (P[i][1] - ay) * dx) / l : hyp(P[i][0] - ax, P[i][1] - ay); if (e > d) { d = e; k = i; } } if (d > .0030 + l * .007) { cut(a, k); cut(k, b); return; } if (l < least) return;
      // the line that fits its points best, without its ends, which are often round
      const n = b - a - 5; let mx = 0, my = 0, xx = 0, xy = 0, yy = 0; for (let i = a + 3; i < b - 2; i++) { mx += P[i][0] / n; my += P[i][1] / n; } for (let i = a + 3; i < b - 2; i++) { const u = P[i][0] - mx, v = P[i][1] - my; xx += u * u; xy += u * v; yy += v * v; } const t = .5 * atan2(2 * xy, xx - yy); let tx = cos(t), ty = sin(t); if (tx * dx + ty * dy < 0) { tx = -tx; ty = -ty; } const s0 = (P[a][0] - mx) * tx + (P[a][1] - my) * ty + .005, s1 = (P[b][0] - mx) * tx + (P[b][1] - my) * ty - .005; L.push({ x0: mx + tx * s0, y0: my + ty * s0, x1: mx + tx * s1, y1: my + ty * s1, l: s1 - s0, tx, ty, made: q.made }); }; cut(0, P.length - 1);
  }
  // two that are one
  L.sort((a, b) => b.l - a.l); return L.filter((s, i) => !L.slice(0, i).some(o => abs(o.tx * s.ty - o.ty * s.tx) < .12 && [[s.x0, s.y0], [s.x1, s.y1], [(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2]].every(([x, y]) => abs((x - o.x0) * o.ty - (y - o.y0) * o.tx) < .010 && (x - o.x0) * o.tx + (y - o.y0) * o.ty > -.02 && (x - o.x0) * o.tx + (y - o.y0) * o.ty < o.l + .02)));
}

// ---- where light goes
const cross = (x, y, dx, dy, s) => { const k = dx * s.ty - dy * s.tx; if (abs(k) < 1e-6) return null; const ex = s.x0 - x, ey = s.y0 - y, t = (ex * s.ty - ey * s.tx) / k, u = (ex * dy - ey * dx) / k; return t > 1e-4 && u >= 0 && u <= s.l ? { t, u } : null; };
export const plate = o => { const c = cos(o.a + PI / 2), s = sin(o.a + PI / 2); return { x0: o.x - c * PLATE, y0: o.y - s * PLATE, x1: o.x + c * PLATE, y1: o.y + s * PLATE, l: PLATE * 2, tx: c, ty: s }; };   // a: which way its face looks
export function solid(R, x, y, dx, dy, far) { let t = .001; for (let i = 0; i < 90 && t < far; i++) { const d = R.at(x + dx * t, y + dy * t); if (d < .0024) return t; t += max(.0035, d * .93); } return far; }
// objs: the lamp first. gems: crystals. A color of 0 is white, which has all the others in it
export function trace(R, silver, objs, gems) {
  const legs = [], lit = new Uint8Array(gems.length), lamp = objs[0], Q = [{ x: lamp.x, y: lamp.y, a: lamp.a, c: 0, n: 0, go: FAR, by: 0, off: null }]; let end = 0;
  while (Q.length && legs.length < 40) {
    const q = Q.pop(), dx = cos(q.a), dy = sin(q.a); let t = solid(R, q.x, q.y, dx, dy, q.go), hit = null; const gone = t < q.go; for (const s of silver) { if (s === q.off) continue; const c = cross(q.x, q.y, dx, dy, s); if (c && c.t < t) { t = c.t; hit = { s, seg: s }; } }
    for (let i = 1; i < objs.length; i++) { const o = objs[i]; if (i === q.by) continue; if (o.kind === 'mirror') { const s = plate(o), c = cross(q.x, q.y, dx, dy, s); if (c && c.t < t) { t = c.t; hit = { o: i, seg: s }; } } else { const ex = o.x - q.x, ey = o.y - q.y, b = ex * dx + ey * dy, d = ex * ex + ey * ey - b * b, r = GLASS * .72; if (b > 0 && d < r * r && b < t) { t = b; hit = { o: i, prism: true }; } } }
    const X = q.x + dx * t, Y = q.y + dy * t, from = q.by && objs[q.by].kind === 'prism' ? GLASS * .8 : 0; legs.push({ x0: q.x, y0: q.y, x1: X, y1: Y, l: t, c: q.c, n: q.n, by: q.by, to: hit ? hit.o ?? -1 : -2, s: hit?.s || null, k: q.k ?? 1, soft: !hit && !gone, a: q.a });
    for (let i = 0; i < gems.length; i++) { const g = gems[i]; if (g.c && q.c && g.c !== q.c) continue; const ex = g.x - q.x, ey = g.y - q.y, b = clamp(ex * dx + ey * dy, from, t); if ((ex - dx * b) ** 2 + (ey - dy * b) ** 2 < g.r * g.r) lit[i] = 1; }
    if (!hit || q.n >= MOST || q.go - t < .02) { end++; continue; } const n = q.n + 1, k = (q.k ?? 1) * .985;
    if (hit.prism) { const o = objs[hit.o]; for (const c of q.c ? [q.c] : [1, 2, 3]) Q.push({ x: o.x, y: o.y, a: o.a + (c - 2) * SPREAD, c, n, go: q.go - t, by: hit.o, off: null, k }); }
    else { const s = hit.seg, d = dx * s.tx + dy * s.ty, a = atan2(2 * d * s.ty - dy, 2 * d * s.tx - dx); Q.push({ x: X, y: Y, a, c: q.c, n, go: q.go - t, by: hit.o || 0, off: hit.s || null, k }); }
  } void end; let m = 0; for (const v of lit) m += v; return { legs, lit, m };
}
// the way a mirror has to face to send light that comes along a to where b looks
export const facing = (a, b) => { const x = cos(b) - cos(a), y = sin(b) - sin(a); return hyp(x, y) < 1e-4 ? a + PI / 2 : atan2(y, x); };
const mean = (L, f) => L.reduce((s, q) => s + f(q), 0) / max(1, L.length), off = (o, a, b) => o.kind === 'mirror' ? abs(bend(a * 2, b * 2)) / 2 : abs(bend(a, b));   // a mirror has two faces

// ---- puzzles. What is in them, one after the other: silver edges the light has to use, mirrors to turn, a prism, crystals
const PLANS = [[1, 0, 0, 2], [2, 0, 0, 3], [0, 1, 0, 2], [1, 1, 0, 3], [0, 0, 1, 3], [3, 0, 0, 4], [1, 0, 1, 4], [1, 2, 0, 4], [0, 1, 1, 4], [4, 0, 0, 4], [2, 1, 0, 5], [1, 1, 1, 4]];
export const planOf = (k, rnd) => { if (k < PLANS.length) return PLANS[k]; const n = min(6, 4 + ((k - PLANS.length) / 5 | 0)), p = rnd() < .5 ? 1 : 0; let m = min(3, rnd() * 3.4 | 0); m = min(m, n - p); return [n - p - m, m, p, min(7, 4 + (rnd() * 2 | 0) + (k > 24 ? 1 : 0))]; };
// a wall where light can't go from edge to edge so often gets mirrors instead
const eased = ([E, M, G, N], n) => { while (n-- > 0 && E > 0) { E--; if (M < 2) M++; } return [E, max(M, E + G ? 0 : 1), G, min(N, 2 + (E + M + G) * 2)]; };
// what a wall has to build them from
export function parts(R) {
  const S = straights(R), lamps = [], [x0, y0, x1, y1] = R.box, open = (x, y, r) => R.at(x, y) > r; for (const t of R.tops) { const n = max(1, Math.floor((t.x1 - t.x0) / .06)); for (let i = 0; i < n; i++) { const x = mix(t.x0, t.x1, (i + .5) / n), y = t.y - .026; if (t.x1 - t.x0 > .05 && open(x, y, .019) && open(x, y - .05, .03) && y > y0 + .08) lamps.push({ x, y, real: true }); } }
  if (lamps.length < 5) for (let i = 0; i < 24; i++) { const x = mix(x0, x1, .1 + .8 * ((i * .61803) % 1)), y = mix(y0, y1, .25 + .65 * ((i * .7548777 + .3) % 1)); if (open(x, y, .06)) lamps.push({ x, y, real: false }); }
  // a wall without straight edges gets a few silver bars of its own
  const made = []; if (S.length < 5) { const rnd = dice(5); for (let i = 0; i < 160 && made.length < 8; i++) { const x = mix(x0, x1, .08 + .84 * rnd()), y = mix(y0, y1, .08 + .84 * rnd()), a = round(rnd() * 6) * PI / 6, l = .15, tx = cos(a), ty = sin(a); if (!open(x, y, .035) || !open(x + tx * l / 2, y + ty * l / 2, .02) || !open(x - tx * l / 2, y - ty * l / 2, .02) || made.some(m => hyp(m.x0 + m.tx * m.l / 2 - x, m.y0 + m.ty * m.l / 2 - y) < .26)) continue; made.push({ x0: x - tx * l / 2, y0: y - ty * l / 2, x1: x + tx * l / 2, y1: y + ty * l / 2, l, tx, ty, made: true }); } }
  return { S: [...S, ...made], lamps };
}
// One puzzle, a little of the work at a time. The way of the light comes first: it is let go somewhere and led over the wall, and the crystals hang where it went. Then it is looked at from the other side: how hard is that to find?
export function* compose(R, P, k, seed, { gentle = false, past = [], ease = 0 } = {}) {
  const rnd = dice(seed * 7919 + k * 104729 + 11), plan = eased(planOf(k, rnd), ease), [E, M, G, N] = plan, r = gentle ? GEM * 1.3 : GEM, pick = L => L[rnd() * L.length | 0], open = (x, y, d) => R.at(x, y) > d; let best = null, good = 0;
  const attempt = () => {
    const lamp = pick(P.lamps), objs = [{ kind: 'lamp', x: lamp.x, y: lamp.y, a: 0, real: lamp.real }], silver = []; let x = lamp.x, y = lamp.y, a = rnd() * 2 * PI, off_ = null, go = 0; if (abs(sin(a)) < .12) a += .3; if (sin(a) > .35 && lamp.real) a = -a; const first = a, ev = [...Array(E).fill('e'), ...Array(M).fill('m')]; for (let i = ev.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [ev[i], ev[j]] = [ev[j], ev[i]]; } if (G) ev.splice(rnd() < .75 ? ev.length : max(0, ev.length - 1), 0, 'p');
    const far = (X, Y, d) => objs.every(o => hyp(o.x - X, o.y - Y) > d); let ways = null;
    for (const e of ev) {
      const lead = (x, y, a, off_, e) => { const dx = cos(a), dy = sin(a), D = solid(R, x, y, dx, dy, 1.5); let lim = D; for (const s of silver) if (s !== off_) { const c = cross(x, y, dx, dy, s); if (c) lim = min(lim, c.t); } if (e === 'e') { const C = []; for (const s of P.S) { if (s === off_) continue; const c = cross(x, y, dx, dy, s), z = abs(dx * s.ty - dy * s.tx); if (c && c.t > .13 && c.t <= lim + 1e-6 && c.u > .02 && c.u < s.l - .02 && z > .27 && z < .985) C.push({ ...c, s }); } if (!C.length) return null; const c = pick(C), s = c.s, X = x + dx * c.t, Y = y + dy * c.t, d = dx * s.tx + dy * s.ty; return { x: X, y: Y, a: atan2(2 * d * s.ty - dy, 2 * d * s.tx - dx), off: s, s, t: c.t }; }
        const top = min(D - .06, lim - .05, .85); if (top < .17) return null; for (let q = 0; q < 6; q++) { const t = mix(.17, top, rnd()), X = x + dx * t, Y = y + dy * t; if (open(X, Y, .048) && far(X, Y, .14)) return { x: X, y: Y, t }; } return null; };
      if (ways) { for (const w of ways) { if (rnd() < .45) continue; const n = lead(w.x, w.y, w.a, w.off, 'e'); if (n) { if (!silver.includes(n.s)) silver.push(n.s); Object.assign(w, { x: n.x, y: n.y, a: n.a, off: n.off }); } } continue; }
      const n = lead(x, y, a, off_, e); if (!n) return null; go += n.t; if (go > 3) return null; x = n.x; y = n.y; if (e === 'e') { a = n.a; off_ = n.off; if (!silver.includes(n.s)) silver.push(n.s); } else if (e === 'm') { let b = null; for (let q = 0; q < 14 && b === null; q++) { const c = a + (rnd() < .5 ? -1 : 1) * mix(.65, 2.45, rnd()); if (solid(R, x, y, cos(c), sin(c), .3) > .24) b = c; } if (b === null) return null; objs.push({ kind: 'mirror', x, y, a: facing(a, b) }); a = b; off_ = null; } else { let b = null; for (let q = 0; q < 14 && b === null; q++) { const c = a + (rnd() * 2 - 1) * .85; if ([-1, 0, 1].every(v => solid(R, x, y, cos(c + v * SPREAD), sin(c + v * SPREAD), .4) > .30)) b = c; } if (b === null) return null; objs.push({ kind: 'prism', x, y, a: b }); ways = [-1, 0, 1].map(v => ({ x, y, a: b + v * SPREAD, off: null })); }
    }
    objs[0].a = first; const T = trace(R, silver, objs, []), want = E + M + G; if (T.legs.length < want + 1) return null; const used = new Set(T.legs.map(l => l.s).filter(Boolean)); if (silver.some(s => !used.has(s)) || objs.some((o, i) => i && !T.legs.some(l => l.to === i))) return null; let total = 0; for (const l of T.legs) total = max(total, l.n); if (total > want + 2) return null;
    // where crystals could hang on its way: clear of everything, and of each other
    const C = []; T.legs.forEach((l, i) => { const m = Math.floor(l.l / .02); for (let j = 1; j < m; j++) { const t = j * .02, X = l.x0 + cos(l.a) * t, Y = l.y0 + sin(l.a) * t; if (l.by && objs[l.by].kind === 'prism' && t < .15) continue; if (!open(X, Y, r + .012) || !far(X, Y, .085) || silver.some(s => { const u = clamp((X - s.x0) * s.tx + (Y - s.y0) * s.ty, 0, s.l); return hyp(X - s.x0 - s.tx * u, Y - s.y0 - s.ty * u) < r + .012; })) continue; if (l.c && T.legs.some((o, q) => q !== i && o.c !== l.c && (() => { const b = clamp((X - o.x0) * cos(o.a) + (Y - o.y0) * sin(o.a), 0, o.l); return hyp(X - o.x0 - cos(o.a) * b, Y - o.y0 - sin(o.a) * b) < r + .004; })())) continue; C.push({ x: X, y: Y, i, c: l.c, n: l.n, t }); } });
    const gems = [], put = c => { gems.push({ x: c.x, y: c.y, r, c: c.c, leg: c.i }); }, next = (L, gap) => { let b = null, bv = -1; for (const c of L) { let d = .6; for (const g of gems) d = min(d, hyp(g.x - c.x, g.y - c.y)); if (d < gap) continue; const v = min(d, .45) + (gems.some(g => g.leg === c.i) ? 0 : .22) + rnd() * .10; if (v > bv) { bv = v; b = c; } } return b; };
    if (G) for (const q of [1, 2, 3]) { const L = C.filter(c => c.c === q), m = max(...L.map(c => c.n)), b = next(L.filter(c => c.n === m && c.t > .10), .10); if (!b) return null; put(b); } else { const m = max(...T.legs.map(l => l.n)), L = C.filter(c => c.n === m), b = L.length ? pick(L) : null; if (!b) return null; put(b); } while (gems.length < N) { const b = next(G ? C.filter(c => !c.c || c.n > 1) : C, .115); if (!b) return null; put(b); }
    return { silver, objs, gems };
  };
  // how many turns it takes somebody who turns one thing after the other and keeps what lights most
  const greedy = function* (L, start) { const A = L.objs.map((o, i) => ({ ...o, a: start[i] })), n = L.gems.length; let m = trace(R, L.silver, A, L.gems).m; for (let go = 1; go <= 4; go++) { const was = m; for (let i = 0; i < A.length; i++) { let b = A[i].a, bm = m; for (let q = 0; q < 240; q++) { A[i].a = q / 240 * 2 * PI; const v = trace(R, L.silver, A, L.gems).m; if (v > bm) { bm = v; b = A[i].a; } } A[i].a = b; m = bm; if (m === n) return go; yield; } if (m === was) return 9; } return 9; };
  for (let go = 0; go < 2600; go++) {
    if (go % 3 === 2) yield; if (go > 1100 && best) break; const L = attempt(); if (!L) continue; const n = L.gems.length, T = trace(R, L.silver, L.objs, L.gems); if (T.m < n) continue;
    // it has to stay lit when a hand is not quite steady
    let firm = true; for (let i = 0; i < L.objs.length && firm; i++) for (const d of [-.0052, .0052]) { const A = L.objs.map((o, j) => j === i ? { ...o, a: o.a + d } : o); if (trace(R, L.silver, A, L.gems).m < n) { firm = false; break; } } if (!firm) continue;
    if (L.objs.length < 2) { let wins = 0, on = false, first = false, most = 0; for (let q = 0; q <= 1440; q++) { const m = trace(R, L.silver, [{ ...L.objs[0], a: q / 1440 * 2 * PI }], L.gems).m, w = m === n; if (!q) first = w; if (w && !on) wins++; on = w; most = max(most, m); } if (on && first && wins > 1) wins--; if (wins > 2 || !wins) continue; }
    // it begins turned away from the answer, and dark
    let start = null; for (let q = 0; q < 24 && !start; q++) { const A = L.objs.map(o => { let a = rnd() * 2 * PI; while (off(o, a, o.a) < .6) a = rnd() * 2 * PI; return a; }); if (L.objs[0].real && sin(A[0]) > .2) A[0] = -A[0]; if (off(L.objs[0], A[0], L.objs[0].a) < .5) continue; if (trace(R, L.silver, L.objs.map((o, i) => ({ ...o, a: A[i] })), L.gems).m <= (n > 3 ? 1 : 0)) start = A; } if (!start) continue; yield;
    const hard = L.objs.length > 1 ? yield* greedy(L, start) : 1; yield; let spread = 0, near = 9; for (const a of L.gems) for (const b of L.gems) if (a !== b) { const d = hyp(a.x - b.x, a.y - b.y); spread += min(d, .8) / (n * (n - 1)); near = min(near, d); } const xs = L.gems.map(g => g.x), ys = L.gems.map(g => g.y), wide = (max(...xs) - min(...xs)) / (R.box[2] - R.box[0]) + (max(...ys) - min(...ys)) / (R.box[3] - R.box[1]); let len = 0; for (const l of T.legs) len += l.l;
    const like = past.some(q => hyp(q.objs[0].x - L.objs[0].x, q.objs[0].y - L.objs[0].y) < .08) ? .5 : 0, s = spread * 1.6 + wide * .8 + min(len, 2.6) * .15 + (L.objs[0].real ? .25 : 0) + (k < 4 ? (hard < 9 ? .5 : 0) : k > 6 && hard > 1 ? .4 : 0) + L.silver.filter(s => !s.made).length * .06 + mean(L.gems, g => (thread(R, g.x, g.y - g.r) === null ? 0 : .35) + min(R.at(g.x, g.y), .09) * 4) - like; good++; if (!best || s > best.s) best = { s, L, start, hard, T }; if (good >= 60) break;
  }
  if (!best) return null; const { L, start, hard } = best, [x0, y0, x1, y1] = R.box;
  // more silver than it takes, where it doesn't get in the way of the answer
  const more = [], want = min(5, 1 + (k / 2 | 0)); for (let q = 0; q < 60 && more.length < want; q++) { const s = pick(P.S); if (!s || L.silver.includes(s) || more.includes(s) || L.gems.some(g => { const u = clamp((g.x - s.x0) * s.tx + (g.y - s.y0) * s.ty, 0, s.l); return hyp(g.x - s.x0 - s.tx * u, g.y - s.y0 - s.ty * u) < r + .008; })) continue; const T = trace(R, [...L.silver, ...more, s], L.objs, L.gems); if (T.m === L.gems.length && T.legs.length === best.T.legs.length) more.push(s); }
  const silver = [...L.silver, ...more]; void x0; void y0; void x1; void y1;
  return { k, plan, hard, silver, objs: L.objs.map((o, i) => ({ ...o, sol: o.a, a: start[i], to: start[i] })), gems: L.gems.map((g, i) => ({ x: g.x, y: g.y, r: g.r, c: g.c, i, up: thread(R, g.x, g.y - g.r) })) };
}
// what a crystal hangs from: the first real edge straight above it
export function thread(R, x, y) { for (let d = .012; d < .34; d += .004) { const q = R.rail(x, y - d); if (q && q.d < .005 && abs(q.tx) > .5) return y - d; if (R.rimd.at(x, y - d) < .004) return y - d; } return null; }

// ---- a puzzle while somebody is at it
export class Light {
  constructor(R, P, L, { gentle = false } = {}) { Object.assign(this, { R, P, k: L.k, silver: L.silver, objs: L.objs.map(o => ({ ...o, held: null, at: 0 })), gems: L.gems.map(g => ({ ...g, on: 0, b: 0, since: 9 })), gentle, t: 0, full: 0, done: false, ev: [], hint: null, last: 0, still: 0 }); this.T = trace(R, this.silver, this.objs, this.gems); }
  say(k, o = {}) { this.ev.push({ k, ...o }); } take() { const e = this.ev; this.ev = []; return e; }
  // the one that is meant by a place on the wall: near enough, or none
  near(x, y, r = .078) { let b = -1, d = r; this.objs.forEach((o, i) => { const e = hyp(o.x - x, o.y - y); if (e < d) { d = e; b = i; } }); return b; }
  // the way light comes to a thing, if any does
  into(i) { const o = this.objs[i], l = this.T.legs.find(l => l.to === i) || null; return l ? l.a : atan2(o.y - this.objs[0].y, o.x - this.objs[0].x); }
  // look there. Light that is almost where it belongs finds its own way: a hand is never steadier than about a centimetre, and within that the light goes to where it wakes most. So close to the lamp it is easy, and from far away it is exact
  look(i, x, y, steady = .010) { const o = this.objs[i], dx = x - o.x, dy = y - o.y, l = hyp(dx, dy), soft = clamp(steady / max(l, .05), .022, .085) / .034; if (l < .022) return; let a = atan2(dy, dx); const g = a; if (o.kind === 'mirror') a = facing(this.into(i), g); else if (o.kind === 'prism') { const c = this.into(i); a = c + clamp(bend(c, g), -1.05, 1.05); } this.turn(i, a, soft); }
  turn(i, a, soft = 1) { const o = this.objs[i], w = (o.kind === 'mirror' ? .5 : 1) * .034 * soft * (this.gentle ? 1.5 : 1), A = this.objs.map(o => ({ kind: o.kind, x: o.x, y: o.y, a: o.to })); let b = a, bv = -1; for (let q = 0; q <= 16; q++) for (const s of q ? [-1, 1] : [1]) { A[i].a = a + s * q / 16 * w; const v = trace(this.R, this.silver, A, this.gems).m - q * .045 + (abs(bend(A[i].a, o.to)) < .003 ? .02 : 0); if (v > bv) { bv = v; b = A[i].a; } } o.to = b; o.at = this.t; }
  get lit() { return this.gems.every(g => g.on); }
  step(dt) {
    this.t += dt; let moved = false; for (const o of this.objs) { const d = o.kind === 'mirror' ? bend(o.a * 2, o.to * 2) / 2 : bend(o.a, o.to); if (abs(d) > 1e-5) { o.a += abs(d) < .0004 ? d : d * (1 - Math.exp(-dt * 15)); moved = true; } } void moved; const was = this.T, T = this.T = trace(this.R, this.silver, this.objs, this.gems); this.still = moved ? 0 : this.still + dt;
    // a new place where light is sent on
    const n = T.legs.reduce((s, l) => s + (l.to !== -2 ? 1 : 0), 0), m = was.legs.reduce((s, l) => s + (l.to !== -2 ? 1 : 0), 0); if (n > m && this.t - this.last > .07) { const l = T.legs.filter(l => l.to !== -2).at(-1); this.last = this.t; this.say('edge', { x: l.x1, y: l.y1, n: l.n, c: l.c }); }
    this.gems.forEach((g, i) => { const on = T.lit[i]; g.since += dt; if (on !== g.on && g.since > .06) { g.on = on; g.since = 0; this.say(on ? 'wake' : 'sleep', { i, x: g.x, y: g.y, c: g.c, n: this.gems.filter(q => q.on).length }); } g.b += (g.on - g.b) * (1 - Math.exp(-dt * (g.on ? 9 : 3.2))); }); if (this.hint) { this.hint.t += dt; if (this.hint.t > 4.6) this.hint = null; }
    if (!this.done) { this.full = this.lit ? this.full + dt : 0; if (this.full > .85) { this.done = true; this.say('done', { n: this.k }); } }
  }
  // show the way of one thing that is not turned right yet
  way() { const L = this.objs.map((o, i) => ({ i, d: off(o, o.to, o.sol) })).filter(q => q.d > .03); if (!L.length || this.done) return false; const q = this.hint && L.find(q => q.i > this.hint.i) || L[0], i = q.i, T = trace(this.R, this.silver, this.objs.map(o => ({ ...o, a: o.sol })), this.gems), l = T.legs.filter(l => l.by === i && (i || !l.n)); this.hint = { i, t: 0, legs: l }; this.say('hint', { i, x: this.objs[i].x, y: this.objs[i].y }); return true; }
}
