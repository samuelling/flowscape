// How everybody in Fathom looks and moves: divers, what they work with, and whoever comes for them. The rules know nothing of this.
import { Brush, clamp, hyp, mix } from '../kessler/brush.js';
import { Q } from './cast.js';
import { K } from '../lowtide/ribbon.js';
import { through } from '../lowtide/fish.js';
import { TUBE } from './hull.js';
import { CREW } from './deep.js';
const { sin, cos, PI, min, max, abs, sign, atan2, random, floor, sqrt } = Math, TAU = PI * 2, mx = (a, b, t) => a + (b - a) * t, lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export const INKS = CREW.map(c => lin(c[1])), BRASS = [1, .60, .22], GOLD = [1, .62, .18], WHITE = [.90, .96, 1];
// what somebody works at has a light of its own
export const WORK = { gun: [1, .30, .16], helm: [1, .66, .20], bubble: [.22, .85, 1], torp: [.95, .26, .80] }, SORT = ['gun', 'helm', 'bubble', 'torp'];
export const FOE = { pin: [[.62, .05, .30], [1, .22, .42]], spit: [[.42, .08, .66], [.62, 1, .10]], urchin: [[.45, .10, .75], [1, .16, .10]], jelly: [[.20, .30, 1], [1, .28, .78]], borer: [[.85, .26, .10], [1, .66, .14]], eel: [[.10, .30, .62], [.72, .62, 1]], angler: [[.46, .08, .34], [1, .42, .16]] };
// something that looks to one side, turned the way it goes without ever standing on its head
const face = a => cos(a) < 0 ? { f: -1, a: atan2(sin(a), -cos(a)) } : { f: 1, a };

export class Folk extends Brush {
  // ---- whoever attacks
  pin(f, t, add) {
    const [a, b] = FOE.pin, z = .033 * (.85 + .3 * f.seed), c = cos(f.a), s = sin(f.a), fast = f.st === 'dart' ? 1.7 : f.st === 'gnaw' ? 1.3 : 1, P = [], hot = f.hot; for (let i = 0; i < 8; i++) { const u = i / 7, X = (.46 - u) * z, Y = sin(t * 15 * fast - u * 4.4) * (.10 + .20 * u) * u * z, w = z * (.012 + .115 * sin(PI * min(1, u * 1.15 + .06)) ** .8 * (1 - .45 * u)); P.push([f.x + X * c - Y * s, f.y + X * s + Y * c, w]); }
    const [ex, ey] = P[7], [dx, dy] = P[6], q = atan2(ey - dy, ex - dx), F = [0, .5, 1].map(u => [ex + cos(q) * u * z * .26, ey + sin(q) * u * z * .26, z * (.03 + .13 * u)]); this.Z.R.put(K.fin, F, { a, b, glow: .9, seed: f.seed, k: f.k, p: .1, r: .5 }); this.Z.R.put(K.soft, P, { a: mix(a, [1, 1, 1], hot * .7), b: mix(b, [1, 1, 1], hot * .7), glow: 1.15 + hot, seed: f.seed, k: f.k });
    add(f.x + c * z * .27, f.y + s * z * .27, 0, 0, WHITE, .95 * f.k, .0017); if (f.st === 'dart') add(f.x + c * z * .5, f.y + s * z * .5, c * .008, s * .008, b, .9, .0022);
  }
  spit(f, t, add) { const [A, B] = FOE.spit, ch = f.charge || 0; this.Z.put(Q.spit, f.x, f.y, f.r * 1.8, { ...face(f.a), A: mix(A, [1, 1, 1], f.hot * .5), B, p: ch, q: f.hot, seed: f.seed, k: f.k }); if (ch > .05) add(f.x + cos(f.a) * f.r, f.y + sin(f.a) * f.r, 0, 0, B, ch * .55, .045); void t; }
  urchin(f) { const [A, B] = FOE.urchin; this.Z.put(Q.urchin, f.x, f.y, f.r * 2.6, { a: f.a, A: mix(A, [1, 1, 1], f.hot * .5), B, p: f.near || 0, seed: f.seed, k: f.k }); }
  jelly(f, t) {
    const [A, B] = FOE.jelly, z = f.r * 1.9, u = (f.beat || f.seed) % 1, sq = u < .3 ? sin(u / .3 * PI) : u < .6 ? -.35 * sin((u - .3) / .3 * PI) : 0, a = f.a + PI / 2, c = cos(a), s = sin(a), hold = f.st === 'cling', at = (X, Y) => [f.x + X * c - Y * s, f.y + X * s + Y * c]; for (let i = 0; i < 7; i++) { const X0 = (i - 3) * .20 * z, mid = i % 2 === 1, len = z * (mid ? 1.5 : 2.1) * (hold ? .55 : 1), P = []; for (let j = 0; j < 8; j++) { const v = j / 7, p = at(X0 * (1 - .25 * v * (1 - sq)) + sin(t * 2.6 - v * 4 + i * 1.3) * .16 * z * v, .10 * z + v * len); P.push([p[0], p[1], mid ? z * .085 * (1 - .6 * v) : z * .018 * (1 - .5 * v)]); } this.Z.R.put(mid ? K.frill : K.hair, P, { a: A, b: B, glow: hold ? 1.5 : .8, seed: f.seed + i * .1, k: f.k * .9 }); }
    this.Z.put(Q.jelly, f.x, f.y, z, { a, A: mix(A, [1, 1, 1], f.hot * .5), B, p: .5 + .5 * sq, q: hold ? 1 : 0, seed: f.seed, k: f.k });
  }
  borer(f, t, add) { const [A, B] = FOE.borer, ch = f.st === 'ram' ? 1 : f.st === 'aim' ? f.charge || 0 : 0, down = f.flip > 0; this.Z.put(Q.borer, f.x, f.y, f.r * 1.75, { ...(down ? { a: f.a, f: 1 } : face(f.a)), A: mix(A, [1, 1, 1], f.hot * .4), B, p: ch, q: down ? 1 : 0, seed: f.seed, k: f.k }); if (ch > .1) add(f.x + cos(f.a) * f.r * 1.5, f.y + sin(f.a) * f.r * 1.5, 0, 0, B, ch * .6, .05); void t; }
  eel(f, t, add) { if (!f.tail) return; const [A, B] = FOE.eel, ch = f.st === 'coil' ? f.charge || 0 : 0, L = [[f.x, f.y], ...f.tail].map((p, i, a) => { const u = i / (a.length - 1); return [p[0], p[1], .0010 + .0082 * sin(PI * min(1, u * .9 + .10)) ** .7 * (1 - .55 * u)]; }), P = through(L.map(([x, y, w]) => [x, y, w]), 20); this.Z.R.put(K.band, P, { a: mix(A, [1, 1, 1], f.hot * .5), b: B, glow: .55 + 2.6 * ch, seed: f.seed, q: .6, k: f.k }); const c = cos(f.a), s = sin(f.a); add(f.x + c * .002 - s * .002, f.y + s * .002 + c * .002, 0, 0, [1, .9, .4], 1.1, .0017); if (ch > .05) for (let i = 0; i < 5; i++) { const p = f.tail[floor(random() * f.tail.length)]; add(p[0], p[1], (random() - .5) * .016, (random() - .5) * .016, B, ch * 1.2, .0020); } }
  angler(f, t, add) {
    const [A, B] = FOE.angler, vis = 1 - (f.dark ?? 0), q = face(f.a), z = f.r * 1.75, c = cos(f.a), s = sin(f.a), u = q.f; if (vis > .02) { const P = [], bx = f.x - c * z * .78, by = f.y - s * z * .78, sw = sin(t * 5) * .5; for (let i = 0; i < 6; i++) { const v = i / 5; P.push([bx - (c * cos(sw * v) - s * sin(sw * v)) * v * z * .55, by - (s * cos(sw * v) + c * sin(sw * v)) * v * z * .55, z * (.05 + .26 * v)]); } this.Z.R.put(K.fin, P, { a: A, b: B, glow: .7, seed: f.seed, k: vis * f.k, p: .5, r: .35 }); for (const e of [-1, 1]) { const F = []; for (let i = 0; i < 5; i++) { const v = i / 4, an = f.a + PI + e * (1.0 + .3 * sin(t * 3 + e)); F.push([f.x - c * z * .2 + cos(an) * v * z * .60 + -s * e * z * .32, f.y - s * z * .2 + sin(an) * v * z * .60 + c * e * z * .32, z * (.03 + .13 * v)]); } this.Z.R.put(K.fin, F, { a: A, b: B, glow: .5, seed: f.seed + .3, k: vis * f.k * .8, p: .3, r: .2 }); } }
    // the rod on its head, and the light at the end of it
    const up = [s * u, -c * u], X = f.x + c * z * .10 + up[0] * z * .48, Y = f.y + s * z * .10 + up[1] * z * .48, lx = f.x + c * z * 1.05 + up[0] * z * (.72 + .05 * sin(t * 2)), ly = f.y + s * z * 1.05 + up[1] * z * (.72 + .05 * sin(t * 2)), M = [f.x + c * z * .50 + up[0] * z * 1.15, f.y + s * z * .50 + up[1] * z * 1.15]; this.Z.put(Q.angler, f.x, f.y, z, { ...q, A: mix(A, [1, 1, 1], f.hot * .4), B, p: f.jaw || 0, q: vis, seed: f.seed, k: f.k * (.15 + .85 * vis) }); this.Z.R.put(K.line, through([[X, Y, .0014], [...M, .0011], [lx, ly, .0008]], 14), { a: A, glow: .4, k: f.k * (.25 + .75 * vis) }); this.Z.put(Q.lamp, lx, ly, .034, { A: GOLD, p: 1, q: 1, seed: f.seed, k: f.k * (.6 + .4 * (f.dark ?? 0)) }); add(lx, ly, 0, 0, GOLD, .5 * f.k, .06);
  }

  // ---- the kraken: arms round the real outlines, then the eye
  kraken(b, t, add) {
    const { Z } = this, W = this.W; for (const a of b.arms) {
      const L = a.k * a.len; if (L < .015) continue; if (a.side === undefined) { const i = min(a.P.length - 2, max(1, a.S.findIndex(s => s > a.hold) + 2)), p = a.P[i], q = a.P[i + 1], n = p.length > 3 ? [p[0] - p[2], p[1] - p[3]] : [0, 1], d = [-(q[1] - p[1]), q[0] - p[0]]; a.side = -(sign(d[0] * n[0] + d[1] * n[1]) || 1); } const Q_ = []; let e = 0; while (e < a.S.length - 1 && a.S[e + 1] < L) e++; const w0 = mx(.017, .026, min(1, a.len / 1.2)); for (let i = 0; i <= e + 1 && i < a.P.length; i++) { const last = i === e + 1, f = last ? (L - a.S[e]) / (a.S[i] - a.S[e] || 1) : 1, p = a.P[i], o = a.P[max(0, i - 1)], x = last ? mx(o[0], p[0], f) : p[0], y = last ? mx(o[1], p[1], f) : p[1], s = last ? L : a.S[i], n = a.P[min(a.P.length - 1, i + 1)], tx = n[0] - o[0], ty = n[1] - o[1], l = hyp(tx, ty) || 1, sw = sin(s * 17 - t * 2.3 + a.seed * 9) * .011 * min(1, s / .12) * clamp((a.hold - s) / .09) * (a.st === 'cut' ? 2.2 : 1), v = s / L; Q_.push([x - ty / l * sw, y + tx / l * sw, w0 * (.24 + .76 * (1 - v) ** .75) * (L - s < .022 ? sqrt(max(0, 1 - (1 - (L - s) / .022) ** 2)) : 1) * (1 + .22 * (a.squeeze || 0) * sin(s * 46 - t * 16))]); }
      const cut = a.st === 'cut' ? clamp(1 - a.t * .5) : 1, A = mix([.40, .045, .12], [.18, .10, .20], 1 - cut); for (let i = 0; i < Q_.length - 1; i += 19) Z.R.put(K.arm, Q_.slice(i, i + 20), { a: A, b: [1, .34, .22], glow: (.35 + .5 * a.grip + 1.2 * (a.squeeze || 0)) * cut, seed: a.seed, p: 1, m: .05, back: a.side, s0: a.S[min(i, a.S.length - 1)], k: min(1, a.k * 8) });
      if (a.st === 'reach' || a.st === 'hold' || a.st === 'loose') for (const k of a.K) if (!k.dead && k.s < L - .01) { Z.put(Q.knot, k.x, k.y, k.r * 1.6, { A: [.62, .08, .30], B: [1, .55, .16], p: k.hot, seed: k.s * 3 % 1 }); add(k.x, k.y, 0, 0, [1, .5, .2], .16, .035); }
    }
  }
  // the eye looks out from behind the ship
  eye(b, t, add) {
    const { Z } = this, W = this.W, to = W.C.find(c => c.hum) || W.C[floor(b.t / 3) % 4], dx = to.x - b.x, dy = to.y - b.y, l = hyp(dx, dy) || 1; b.look = mix(b.look || [0, 0, 0], [dx / l * .9, dy / l * .9, 0], min(1, this.d * 2.4)); const up = b.st === 'rise' ? clamp(1.4 - b.w * .55) : 1; Z.put(Q.eye, b.x, b.y, b.r * 1.2, { A: [.44, .05, .15], B: [1, .42, .08], p: max(.05 + .04 * sin(t * 1.3), b.open * (b.st === 'bare' && sin(t * .9) > .985 ? .2 : 1)), q: b.st === 'dying' ? clamp(1.3 - b.dead * 1.6) : b.hot, seed: .3, E: [b.look[0], b.look[1], 1, clamp(b.dead * 2.4 - 1.35)], k: up * clamp((1 - b.dead) * 5) });
    // it breaks up in light
    if (b.st === 'dying' && b.dead < .56 && this.d) { for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, v = .15 + .55 * Math.random(); this.dust({ x: b.x + cos(a) * b.r * .5, y: b.y + sin(a) * b.r * .5, vx: cos(a) * v, vy: sin(a) * v, life: .5 + .7 * Math.random(), r: .0022, c: [1, .62 + .3 * Math.random(), .25], st: .02 }); } add(b.x, b.y, 0, 0, [1, .62, .25], .9 + .5 * sin(t * 31) * sin(t * 17), .09 + .10 * b.dead); }
    for (let i = 0; i < b.phases; i++) add(b.x + (i - (b.phases - 1) / 2) * .017, b.y - b.r * 1.22, 0, 0, i < b.phases - b.phase ? [1, .5, .15] : [.2, .08, .1], .9 * up, .0030);
  }

  // ---- the four. As large as the room lets them be, and never larger
  diver(c, t, add) {
    const { H, W } = this, d = this.d, wet = c.y > W.level(W.R[c.room]), want = c.ride ? .0118 : max(.0112, min(H.look(H.B, c.x, c.y), H.look(H.I, c.x, c.y) * 1.12)); c.R_ = c.R_ === undefined ? want : c.R_ + (want - c.R_) * min(1, d * 6); const v = hyp(c.vx, c.vy), act = c.stun > 0 ? 5 : c.ride ? 2 : c.post >= 0 ? 3 : c.fix ? 4 : v > .035 ? wet || abs(c.vy) > abs(c.vx) * 1.4 ? 2 : 1 : 0, z = c.R_ * 1.46; let a = 0, f = c.face; if (act === 2) { const u = c.ride ? [c.dx || 0, c.dy || 0] : [c.vx, c.vy], w = atan2(u[1], u[0]); if (abs(u[0]) > .01) f = u[0] < 0 ? -1 : 1; a = atan2(u[1], u[0] * f) + PI / 2; c.lean_ = (c.lean_ ?? a) + atan2(sin(a - (c.lean_ ?? a)), cos(a - (c.lean_ ?? a))) * min(1, d * 12); a = c.lean_ * (c.ride ? 1 : .8); void w; } else c.lean_ = 0;
    const q = c.post >= 0 ? W.Q[c.post] : null; let look = [.7, 0]; if (q) { const g = q.kind === 'gun' ? q.a : q.kind === 'helm' ? atan2(q.ty, q.tx || 1e-4) : q.kind === 'torp' ? atan2(q.aim[1] - c.y, q.aim[0] - c.x) : null; if (g !== null) { if (abs(cos(g)) > .15) f = cos(g) < 0 ? -1 : 1; look = [abs(cos(g)) * .9, sin(g) * .9]; } } else if (c.fix) f = c.fix.sx - c.fix.nx * -.01 > c.x + .002 ? 1 : c.fix.x < c.x ? -1 : 1; else if (act === 0 && c.idle > 2) look = [sin(t * .5 + c.i * 2) * .8, .1]; c.f_ = f;
    this.Z.put(Q.diver, c.x, c.y - (act === 0 || act === 1 ? .0006 : 0), z, { a, f, seed: c.i, A: INKS[c.i], p: act, q: act === 1 ? c.run : t * 7, E: [look[0], look[1], c.hum ? 1 : .35, 0] }); if (wet && d && random() < d * 1.6) this.bubble(c.x, c.y - z * .5, .0014);
    // whoever is played by somebody has a mark above the head
    if (c.hum) { const k = .9 + .3 * sin(t * 4), y = c.y - z * 1.12 - .003 - .0012 * sin(t * 4), w = .0052; this.line(c.x - w, y - w * .8, c.x, y, mix(INKS[c.i], [1, 1, 1], .35), .0012, k); this.line(c.x + w, y - w * .8, c.x, y, mix(INKS[c.i], [1, 1, 1], .35), .0012, k); }
  }

  // ---- what they work with
  // where a post's instrument stands: beside the seat, on the side with more room
  desks() { const { H } = this, L = []; return this.game.W.Q.map((q, i, A) => { const free = (x, y) => H.look(H.I, x, y); let b = null, bv = -9; const B = min(H.look(H.B, q.x, q.y), free(q.x, q.y) * 1.12), s = max(1, B / .0112); for (const [u, v] of [[.016, 0], [-.016, 0], [.013, -.007], [-.013, -.007], [0, .015], [0, -.016]]) { const x = q.x + u * s, y = q.y + v * s, k = min(.012 * s, free(x, y)) - abs(v) * .12 - .5 * max(0, .036 - min(...A.map(o => o === q ? 9 : hyp(o.x - x, o.y - y)), ...L.map(o => hyp(o[0] - x, o[1] - y)))); if (k > bv) { bv = k; b = [x, y, clamp(free(x, y) * 1.25, .009, .0150 * s)]; } } L.push(b); return b; }); }
  // where a tube goes through the hull: the place and the way out
  doors() { const { H } = this; return H.T.flatMap(T => [0, 1].map(e => { const n = T.P.length, at = i => e ? T.P[n - 1 - i] : T.P[i]; let i = 1; while (i < n - 3 && H.look(H.D, ...at(i)) < -.001) i++; const p = at(i), o = at(min(n - 1, i + 2)), q = at(max(0, i - 2)); return { x: p[0], y: p[1], a: atan2(o[1] - q[1], o[0] - q[0]), t: T.i, s: e ? T.len : 0 }; })); }
  ship(add) {
    const { Z, H, t } = this, W = this.W, D = this.desk ||= this.desks(), Dr = this.door ||= this.doors(), h = W.helm; this.turn = (this.turn || 0) + (h.tx * 5 + (h.boost > 0 ? 9 : 0)) * this.d;
    for (const d of Dr) { let k = 0, ink = [.35, .85, .95]; for (const c of W.C) if (c.ride?.t === d.t && abs(c.ride.s - d.s) < .05) { k = 1; ink = INKS[c.i]; } d.k = (d.k || 0) + (k - (d.k || 0)) * min(1, this.d * (k ? 20 : 4)); if (k) d.c = ink; Z.put(Q.mouth, d.x, d.y, TUBE * 1.16, { a: d.a, A: d.c || ink, p: d.k }); }
    for (const [i, j] of H.jets.entries()) if (j) { const on = clamp(-(j.nx * h.tx + j.ny * h.ty)) + (h.boost > 0 ? .6 : 0); Z.put(Q.jet, j.x + j.nx * .006, j.y + j.ny * .006, .0190, { a: atan2(j.ny, j.nx), A: [.4, .9, 1], p: min(1, on * 1.2), seed: i }); if (on > .1) add(j.x + j.nx * .012, j.y + j.ny * .012, j.nx * .008 * on, j.ny * .008 * on, [.4, .9, 1], on * 1.1, .0045); }
    W.Q.forEach((q, i) => { const [x, y, z] = D[i], who = q.who >= 0 ? W.C[q.who] : null, on = who && !q.dead ? 1 : .22; Z.put(Q.seat, x, y, z, { A: who ? INKS[who.i] : WORK[q.kind], p: SORT.indexOf(q.kind), B: WORK[q.kind], q: q.kind === 'gun' ? q.a : q.kind === 'helm' ? this.turn : q.kind === 'bubble' ? min(1, W.bub.E) : W.torp.load, E: [on, 0, 0, 0], k: q.dead ? .45 : 1 });
      // nobody there: a small sign says what it is
      if (!who && W.R[q.r].w < .9) { const u = this.game.people ? .75 : .4, p = .5 + .5 * sin(t * 2.2 + i); Z.put(Q.glyph, q.x, q.y - .020 - .0015 * p, .0125, { A: WORK[q.kind], p: SORT.indexOf(q.kind), k: u * (.6 + .4 * p) }); } });
    { const T = W.torp; Z.put(Q.hatch, T.mx + T.nx * .003, T.my + T.ny * .003, .021, { a: atan2(T.ny, T.nx), A: WORK.torp, p: clamp((T.out > 0 ? 1 : 0) + T.kick + (T.load >= 1 ? .25 : 0)) }); }
    for (const q of W.guns) { const who = q.who >= 0 ? W.C[q.who] : null; Z.put(Q.gun, q.mx + q.nx * .0035, q.my + q.ny * .0045, .050, { a: q.a, A: who ? INKS[who.i] : WORK.gun, E: [q.a0, q.kick, who && !q.dead ? 1 : .12, 0], k: q.dead ? .5 : 1 }); if (q.kick > .5) add(q.mx + cos(q.a) * .043, q.my + sin(q.a) * .043, cos(q.a) * .006, sin(q.a) * .006, WHITE, q.kick * .9, .006); }
    for (const R of W.R) for (const c of R.cracks) Z.put(Q.crack, c.x - c.nx * .005, c.y - c.ny * .005, .026 * (.55 + .45 * c.k), { a: atan2(-c.ny, -c.nx), p: c.k, q: c.fix, seed: c.id * .37 % 1, A: [1, 1, 1] });
  }
}
