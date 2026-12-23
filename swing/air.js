// Swing. One button: hold it, and her silk catches the nearest real edge; let go, and she flies.
// What she can catch is what is really there: corners of frames, ends of shelves, the top of a clock, the fold between two walls. Things that stand out are solid, and a ledge carries her when she comes down hard.
// Every act is flown by the game itself first, and the hoops hang where it flew. So there is always a way, and it knows how long it takes.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { Land, dice } from '../wanderers/road.js';
import { far, soften } from '../kessler/arena.js';
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const TICK = 1 / 120, PULL = 1.32, BODY = .020, FOOT = .078, REACH = .46, LONG = .27, SHORT = .115, FAST = 1.5, WANT = .86;
export { dice };

// ---- what this wall offers
export class Rig {
  constructor(S, A) {
    const asp = S.aspect, L = this.land = new Land(S, asp), K = L.K, w = this.w = A.w, h = this.h = A.h, n = w * h, u = S.mh / 270; Object.assign(this, { S, asp, box: L.box, floors: L.floors, cell: 1 / h }); const X = x => ((x + .5) / S.mw - .5) * asp, Y = y => (y + .5) / S.mh - .5;
    // where the light ends below, a net is stretched
    const low = this.low = new Float32Array(97).fill(-9); for (let i = 0; i <= 96; i++) { const x = Math.round(clamp(i / 96) * (S.mw - 1)); for (let q = -3; q <= 3; q++) for (let y = S.mh - 1; y > 0; y--) if (S.mask[y * S.mw + clamp(x + q, 0, S.mw - 1)] > 127) { low[i] = Math.max(low[i], Y(y)); break; } } { let v = -9; for (const a of low) v = Math.max(v, a); for (let i = 0; i <= 96; i++) if (low[i] < -.2) low[i] = v; for (let t = 0; t < 10; t++) { const b = low.slice(); for (let i = 1; i < 96; i++) low[i] = Math.min(b[i], (b[i - 1] + 2 * b[i] + b[i + 1]) / 4); } }
    // things that stand out and that one can fly round
    const lit = (x, y) => x >= 0 && y >= 0 && x < S.mw && y < S.mh && S.mask[y * S.mw + x] > 127, block = new Uint8Array(n), T = this.things = []; let room = 0; for (let j = 0; j < S.mask.length; j += 3) if (S.mask[j] > 127) room += 3;
    for (const c of K.curves) {
      const P = c.P, m = P.length, gap = hyp(P[0][0] - P[m - 1][0], P[0][1] - P[m - 1][1]); if (m < 20 || (!c.closed && gap > c.len * .2)) continue; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (x1 - x0 > S.mh * .36 || y1 - y0 > S.mh * .48) continue;
      const cross = y => { const q = []; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; if ((a[1] > y) !== (b[1] > y)) q.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } return q.sort((a, b) => a - b); }, on = new Set(); for (let y = Math.max(0, Math.ceil(y0 - .5)); y <= Math.min(S.mh - 1, y1); y++) { const q = cross(y + .5); for (let i = 0; i + 1 < q.length; i += 2) for (let x = Math.max(0, Math.ceil(q[i] - .5)); x < Math.min(S.mw, q[i + 1] - .5); x++) on.add(y * S.mw + x); }
      let a = 0, na = 0, b = 0, nb = 0; const e = 14 * u; for (let y = Math.max(0, y0 - e | 0); y < Math.min(S.mh, y1 + e); y++) for (let x = Math.max(0, x0 - e | 0); x < Math.min(S.mw, x1 + e); x++) { if (!lit(x, y)) continue; const j = y * S.mw + x; if (on.has(j)) { a += S.surf[j * 4]; na++; } else { b += S.surf[j * 4]; nb++; } } const size = on.size / room, out = a / (na || 1) - b / (nb || 1); if (size < .003 || size > .066 || out < .03) continue;
      T.push({ x: X((x0 + x1) / 2), y: Y((y0 + y1) / 2), w: (x1 - x0) / S.mh, h: (y1 - y0) / S.mh, P: P.map(p => [X(p[0]), Y(p[1])]) }); for (let y = 0; y < h; y++) { const q = cross((y + .5) / h * S.mh); for (let i = 0; i + 1 < q.length; i += 2) for (let x = Math.max(0, Math.ceil(q[i] / S.mw * w - .5)); x < Math.min(w, q[i + 1] / S.mw * w - .5); x++) block[y * w + x] = 1; }
    }
    const rim = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; if (!A.inside[j] && (y + .5) / h - .5 < this.net(((x + .5) / w - .5) * asp) - .04) { rim[j] = 1; } } this.rimd = far(rim, w, h); for (let j = 0; j < n; j++) { this.rimd[j] *= this.cell; if (rim[j]) block[j] = 1; } this.rim = rim;
    { const a = far(block, w, h), b = far(block.map(v => 1 - v), w, h), o = new Float32Array(n); for (let j = 0; j < n; j++) o[j] = clamp(block[j] ? .5 - b[j] : a[j] - .5, -30, 90) * this.cell; this.sdf = soften(o, w, h, 1, 3); }
    this.catches(K, X, Y, u); this.over(X, Y);
  }
  net(x) { const q = clamp((x / this.asp + .5) * 96, 0, 95.999), i = q | 0; return mix(this.low[i], this.low[i + 1], q - i) - .014; }
  at(x, y, F = this.sdf) { const { w, h } = this, q = clamp((x / this.asp + .5) * w - .5, 0, w - 1.001), r = clamp((y + .5) * h - .5, 0, h - 1.001), i = q | 0, j = r | 0, a = q - i, b = r - j, k = j * w + i; return mix(mix(F[k], F[k + 1], a), mix(F[k + w], F[k + w + 1], a), b); }
  normal(x, y) { const e = this.cell * 1.6, a = this.at(x + e, y) - this.at(x - e, y), b = this.at(x, y + e) - this.at(x, y - e), l = hyp(a, b) || 1; return [a / l, b / l]; }
  // does anything solid stand between two points? The end may touch what it is tied to
  clear(x, y, X, Y) { const l = hyp(X - x, Y - y), n = Math.ceil(l / .012); for (let i = 1; i < n; i++) { const t = i / n; if (l * (1 - t) < .034) break; if (this.at(x + (X - x) * t, y + (Y - y) * t) < -.004) return false; } return true; }
  // everything a silk can catch. c: which line it is on, s: how far along it; k: how good a hold it is
  catches(K, X, Y, u) {
    const L = this.lines = K.curves.filter(c => c.len * Math.min(1.2, c.str) > 15), H = [], raw = [], { asp, S } = this; const ok = (x, y) => this.land.on(x, y) && this.at(x, y, this.rimd) > .016 && y < this.net(x) - SHORT - FOOT - .03 && y > this.box[1] + .012;
    L.forEach((c, ci) => {
      const P = c.P, m = P.length, at = i => c.closed ? P[(i + m * 4) % m] : P[clamp(i, 0, m - 1)], arc = []; let a = 0; P.forEach((p, i) => { if (i) a += hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); arc.push(a / S.mh); }); const e = Math.max(3, Math.round(7 * u * m / Math.max(1, a))), put = (i, k, r) => { const p = at(i), x = X(p[0]), y = Y(p[1]); raw.push({ x, y, c: ci, s: arc[(i + m) % m], k, r }); };
      const turn = i => { const p = at(i), q = at(i - e), r = at(i + e), ax = p[0] - q[0], ay = p[1] - q[1], bx = r[0] - p[0], by = r[1] - p[1]; return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)); };
      for (let i = c.closed ? 0 : e; i < (c.closed ? m : m - e); i++) { const v = turn(i); if (v < .72) continue; let top = true; for (let q = -e; q <= e && top; q++) if (q && turn(i + q) > v + (q > 0 ? 0 : 1e-9)) top = false; if (top) put(i, 1, .030); } if (!c.closed) { put(0, .85, .032); put(m - 1, .85, .032); }
      const step = Math.max(4, Math.round(.056 * S.mh * m / Math.max(1, a))); for (let i = step >> 1; i < m; i += step) put(i, .35, .046);
    });
    for (const c of S.creases || []) { const a = c.P[0], b = c.P.at(-1), l = hyp(b[0] - a[0], b[1] - a[1]) / S.mh, n = Math.floor(l / .07); for (let i = 0; i <= n; i++) { const t = (i + .5) / (n + 1); raw.push({ x: X(a[0] + (b[0] - a[0]) * t), y: Y(a[1] + (b[1] - a[1]) * t), c: -2, s: 0, k: .9, r: .045, fold: true }); } }
    raw.sort((a, b) => b.k - a.k); for (const h of raw) if (ok(h.x, h.y) && !H.some(q => hyp(q.x - h.x, q.y - h.y) < h.r)) H.push(h);
    // where there is nothing for a long way, a star
    const rnd = dice(77), [x0, y0, x1, y1] = this.box; for (let y = y0 + .06; y < y1 - .2; y += .105) for (let x = x0 + .06; x < x1 - .03; x += .115) { const a = x + (rnd() - .5) * .05, b = y + (rnd() - .5) * .05; if (ok(a, b) && this.at(a, b) > .03 && !H.some(q => hyp(q.x - a, q.y - b) < .175)) H.push({ x: a, y: b, c: -1, s: 0, k: .8, star: true }); }
    this.hooks = H; H.forEach((q, i) => { q.i = i; }); void asp;
  }
  // what a thread could hang from: every line that doesn't run straight up and down
  over(X, Y) { const { S } = this, M = this.beam = new Int16Array(S.mw * S.mh).fill(-1); this.arcs = []; this.lines.forEach((c, ci) => { const P = c.P, m = P.length; let a = 0; const arc = this.arcs[ci] = []; for (let i = 0; i < m; i++) { if (i) a += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / S.mh; arc.push(a); const p = P[Math.max(0, i - 3)], q = P[Math.min(m - 1, i + 3)], l = hyp(q[0] - p[0], q[1] - p[1]) || 1; if (Math.abs(q[0] - p[0]) / l < .5) continue; const x = clamp(Math.round(P[i][0]), 1, S.mw - 2), y = clamp(Math.round(P[i][1]), 0, S.mh - 1); for (let u = -1; u <= 1; u++) if (M[y * S.mw + x + u] < 0) M[y * S.mw + x + u] = ci; } }); void X; void Y; }
  // straight up from a point: the first real edge, or out of the light
  above(x, y, most = .34) { const { S, asp } = this, i = clamp(Math.round((x / asp + .5) * S.mw - .5), 1, S.mw - 2); for (let j = Math.round((y + .5) * S.mh - .5); j > 0; j--) { const Y = (j + .5) / S.mh - .5; if (y - Y > most) break; const c = this.beam[j * S.mw + i]; if (c >= 0) return { x, y: Y, c }; } return { x, y: this.box[1] - .03, c: -1 }; }
  // the line that is nearest to a point, and how far along it that is
  line(x, y) { const { S, asp } = this; let b = null, d = 9; this.lines.forEach((c, ci) => { for (let i = 0; i < c.P.length; i += 3) { const p = c.P[i], v = hyp(((p[0] + .5) / S.mw - .5) * asp - x, (p[1] + .5) / S.mh - .5 - y); if (v < d) { d = v; b = { c: ci, s: this.arcs[ci][i], d: v }; } } }); return b; }
}

// ---- she herself. The same for whoever plays and for the game when it tries an act out
export class Flight {
  constructor(rig, act = {}) { Object.assign(this, { R: rig, act, x: 0, y: 0, vx: 0, vy: 0, dir: 1, st: 'stand', f: null, h: null, L: 0, to: 0, air: 0, hung: 0, sp: 0, t: 0, chain: 0, best: 0, falls: 0, ev: [], want: null, was: null, held: false, hoops: act.hoops || [], left: (act.hoops || []).length }); }
  say(k, o = {}) { this.ev.push({ k, x: this.x, y: this.y, ...o }); } take() { const e = this.ev; this.ev = []; return e; }
  stand(f, x, dir = 1) { this.st = 'stand'; this.f = f; this.x = x; this.y = this.R.land.y(f, x) - FOOT; this.dir = dir; this.vx = this.vy = 0; this.air = 0; }
  // where a hoop is now: some swing on their threads
  hoop(h, t = this.t) { if (!h.sway) return [h.x, h.y, h.a]; const q = h.sway * Math.sin(t * h.w + h.ph), l = hyp(h.x - h.hx, h.y - h.hy); return [h.hx + (h.x - h.hx) * Math.cos(q) - (h.y - h.hy) * Math.sin(q), h.hy + (h.y - h.hy) * Math.cos(q) + (h.x - h.hx) * Math.sin(q), h.a + q * (l > .1 ? 1 : .5)]; }
  // the hold she would take now: ahead of her and above, a corner rather than an edge, and nothing solid in between
  pick() {
    const { x, y, vx, vy, R } = this, d = Math.abs(vx) > .10 ? Math.sign(vx) : this.dir, L = []; for (const h of R.hooks) { const dx = (h.x - x) * d, dy = y - h.y; if (dy < .015 || dy > REACH || dx > REACH || dx < -.30) continue; const r = hyp(dx, dy); if (r < .072 || r > REACH) continue; const a = Math.atan2(dy, dx); let s = 1 - Math.abs(a - (vy > .5 ? .85 : 1.0)) / 1.2 - Math.abs(r - .22) * 1.35 + h.k * .30; if (h === this.was && this.air < .8) s -= .5; if (h === this.want) s += .12; s -= Math.max(0, R.box[1] + .13 - h.y) * 3; L.push([s, h]); }
    L.sort((a, b) => b[0] - a[0]); for (let i = 0; i < Math.min(9, L.length); i++) if (R.clear(x, y, L[i][1].x, L[i][1].y)) return L[i][1]; return null;
  }
  catch_(h) {
    const dx = this.x - h.x, dy = this.y - h.y, r = hyp(dx, dy) || 1e-6, ux = dx / r, uy = dy / r, tx = uy, ty = -ux, vt = this.vx * tx + this.vy * ty, vr = this.vx * ux + this.vy * uy, d = Math.abs(this.vx) > .10 ? Math.sign(this.vx) : this.dir, f = Math.abs(vt) > .16 ? Math.sign(vt) : d, v = Math.sqrt(vt * vt + .78 * vr * vr); this.vx = tx * f * v; this.vy = ty * f * v;
    this.h = h; this.L = r; this.to = clamp(Math.min(r, LONG), SHORT, Math.max(SHORT, this.R.net(h.x) - FOOT - .03 - h.y)); this.st = 'hang'; this.hung = 0; this.was = h; this.want = null; this.f = null; this.turned = 0; this.say('catch', { h, r });
  }
  let_() { this.st = 'fly'; this.air = 0; const v = hyp(this.vx, this.vy); this.vx *= 1.05; this.vy = this.vy * 1.05 - .05; if (Math.abs(this.vx) > .06) this.dir = Math.sign(this.vx); const h = this.h; this.h = null; this.say('let', { v, h }); }
  leap(k = 1) { this.st = 'fly'; this.air = 0; this.vx = this.dir * Math.max(.52, this.sp) * k; this.vy = -.66; this.f = null; this.say('leap'); }
  step(dt, hold) {
    const { R, act } = this, g = PULL * (act.g || 1), wind = (act.wind || 0) * (.6 + .4 * Math.sin(this.t * .7)); this.t += dt; const press = hold && !this.held; this.held = hold; const ox = this.x, oy = this.y;
    if (this.st === 'stand') { this.air += dt; this.want = this.pick(); if (press) this.leap(); }
    else if (this.st === 'run') {
      const f = this.f; this.air += dt; this.sp += (.60 - this.sp) * Math.min(1, dt * 2.5); this.x += this.dir * this.sp * dt; const end = this.dir > 0 ? f.P.at(-1)[0] : f.P[0][0]; this.want = this.pick(); if ((this.x - end) * this.dir > -.006) { if ((this.dir > 0 ? f.R : f.L) === 'wall') { this.dir *= -1; this.say('turn'); } else { this.y = R.land.y(f, end) - FOOT; this.leap(); } } else this.y = R.land.y(f, this.x) - FOOT; if (this.st === 'run' && R.at(this.x + this.dir * .012, this.y) < BODY * .7) { this.dir *= -1; this.say('turn'); } if (this.st === 'run' && press) { this.want ? this.catch_(this.want) : this.leap(); } else if (this.st === 'run' && this.air > .95) this.leap(1.1);
    } else if (this.st === 'fly') {
      this.air += dt; this.vy += g * dt * (Math.abs(this.vy) < .16 ? .72 : 1); this.vx += wind * dt; const v = hyp(this.vx, this.vy); if (v > FAST) { this.vx *= FAST / v; this.vy *= FAST / v; } this.x += this.vx * dt; this.y += this.vy * dt; if (Math.abs(this.vx) > .06) this.dir = Math.sign(this.vx);
      if (this.vy > .50 && this.air > .28) for (const f of R.floors) { if (this.x < f.P[0][0] || this.x > f.P.at(-1)[0]) continue; const y = R.land.y(f, this.x) - FOOT; if (oy <= y + .004 && this.y >= y) { this.y = y; this.st = 'run'; this.f = f; this.sp = clamp(Math.abs(this.vx) * .9 + .1, .30, .95); this.air = 0; this.say('land', { v: this.vy }); this.vy = 0; this.vx = this.dir * this.sp; this.cut('land'); break; } }
      if (this.st === 'fly') { this.want = this.pick(); if (hold && this.want && this.air > .06) this.catch_(this.want); }
    } else if (this.st === 'hang') {
      this.hung += dt; const h = this.h; let dx = this.x - h.x, dy = this.y - h.y, r = hyp(dx, dy) || 1e-6, tx = dy / r, ty = -dx / r, vt = this.vx * tx + this.vy * ty; const f = Math.abs(vt) > .04 ? Math.sign(vt) : this.dir; if (Math.abs(vt) < WANT && dy > 0) { this.vx += tx * f * .55 * dt; this.vy += ty * f * .55 * dt; } this.vy += g * dt; this.vx += wind * .5 * dt;
      if (this.L !== this.to) { const l = this.L > this.to ? Math.max(this.to, this.L - .34 * dt) : Math.min(this.to, this.L + .3 * dt), q = this.L / l; this.vx *= q; this.vy *= q; this.L = l; } const v = hyp(this.vx, this.vy); if (v > FAST) { this.vx *= FAST / v; this.vy *= FAST / v; } this.x += this.vx * dt; this.y += this.vy * dt;
      dx = this.x - h.x; dy = this.y - h.y; r = hyp(dx, dy) || 1e-6; if (r > this.L) { const ux = dx / r, uy = dy / r; this.x = h.x + ux * this.L; this.y = h.y + uy * this.L; const o = this.vx * ux + this.vy * uy; if (o > 0) { this.vx -= ux * o; this.vy -= uy * o; } } { const w = ((this.x - h.x) * (oy - h.y) - (this.y - h.y) * (ox - h.x)) / (this.L * this.L); this.turned += w; if (Math.abs(this.turned) > 6.4) { this.turned = 0; this.say('round'); } } if (Math.abs(this.vx) > .10) this.dir = Math.sign(this.vx); if (!hold) this.let_();
    }
    // solid things, and the end of the light, throw her back
    if (this.st === 'fly' || this.st === 'hang') { const s = R.at(this.x, this.y); if (s < BODY) { const [nx, ny] = R.normal(this.x, this.y), o = this.vx * nx + this.vy * ny; this.x += nx * (BODY - s); this.y += ny * (BODY - s); if (o < 0) { this.vx -= nx * o * 1.62; this.vy -= ny * o * 1.62; if (o < -.16 && this.t - (this.bt ?? -9) > .22) { this.bt = this.t; this.say('bump', { v: -o, nx, ny }); } if (Math.abs(this.vx) > .06) this.dir = Math.sign(this.vx); } } const m = R.asp / 2 - .02; if (Math.abs(this.x) > m) { this.x = clamp(this.x, -m, m); this.vx *= -.8; this.dir = Math.sign(this.vx) || 1; } if (this.y < -.485) { this.y = -.485; this.vy = Math.abs(this.vy) * .5; } }
    if (this.st === 'fly') { const y = R.net(this.x) - FOOT; if (this.y > y) { this.y = y; const v = this.vy; this.vy = -clamp(v * .82, .86, 1.12); this.vx = this.vx * .85 + this.dir * .06; this.air = 0; this.falls++; this.say('net', { v }); this.cut('net'); } }
    for (const [i, h] of this.hoops.entries()) { if (h.lit) continue; const [X, Y] = this.hoop(h); if (hyp(this.x - X, this.y - Y) > h.r * 1.02) continue; h.lit = this.t || 1e-3; h.dx = this.vx; h.dy = this.vy; this.left--; this.chain++; this.best = Math.max(this.best, this.chain); this.say('hoop', { i, h, x: X, y: Y, n: this.chain, left: this.left }); }
  }
  cut(why) { if (this.chain > 1) this.say('cut', { n: this.chain, why }); this.chain = 0; }
}

// ---- the acts
const HOOPS = [4, 5, 6, 6, 7, 8, 8, 9, 9, 10], SKY = ['calm', 'calm', 'sway', 'wind', 'calm', 'moon', 'sway', 'dark', 'wind', 'moon'], NAMES = { calm: '', sway: 'The hoops swing', wind: 'A wind blows', moon: 'She weighs next to nothing', dark: 'The hoops hide in the dark' };
export const plan = k => ({ n: HOOPS[k] ?? 10 + Math.min(4, (k - 9) >> 1), r: Math.max(.040, .060 - k * .0024), sky: SKY[k] ?? ['sway', 'wind', 'moon', 'dark'][k % 4] });
// Somebody who knows how: lets go on the way up, and doesn't fall for long
export class Pilot { constructor(F, rnd) { this.F = F; this.rnd = rnd; this.a = 0; this.w = .3; this.down = false; this.keen = .55 + rnd() * .55; this.lazy = .18 + rnd() * .42; const [, y0, , y1] = F.R.box; this.y0 = y0; this.H = y1 - y0; this.mid = .34 + .26 * rnd(); this.amp = .10 + .20 * rnd(); this.sl = .30 + .55 * rnd(); this.ph = rnd() * 6.28; }
  // how high it wants to be just now: up and down over the whole wall, slowly
  get want() { return this.y0 + this.H * clamp(this.mid + this.amp * Math.sin(this.F.t * this.sl + this.ph), .20, .74); }
  hold() { const F = this.F, r = this.rnd; if (F.st === 'stand') { this.a = this.keen * (.75 + r() * .5); this.w = 0; return this.down = F.t > .3; } if (F.st === 'fly') { if (this.st !== 'fly') this.w = this.lazy * (.6 + r() * .9); this.st = 'fly'; const low = F.y > F.R.net(F.x) - .27; const ok = F.y > this.want - .03 || F.vy > .95; this.down = !!F.want && ((F.air > this.w && F.vy > -.45 && ok) || (low && F.vy > 0)); return this.down; } if (F.st === 'run') { this.st = 'run'; return this.down = F.air > .22 && !!F.want; } if (this.st !== 'hang') { this.st = 'hang'; this.a = this.keen * (.75 + r() * .55); } const h = F.h, dx = (F.x - h.x) * F.dir, dy = F.y - h.y, p = Math.atan2(dx, dy), high = F.y < this.want - .10; return this.down = !((p > (high ? .22 : this.a) && F.vx * F.dir > 0) || F.hung > 2.6); } }
// And somebody who doesn't: looks a second ahead, is a little late, sometimes a lot. If they can't get through a hoop, it isn't there, and how long they take is what the stars go by
export class Trial {
  constructor(rig, act, rnd) { this.F = new Flight(rig, { ...act, hoops: act.hoops.map(h => ({ ...h, lit: 0 })) }); this.F.stand(act.start.f, act.start.x, act.start.dir); Object.assign(this, { R: rig, act, rnd, t: 0, think: 0, hold: false, plan: null }); }
  // where she would go if nobody touched anything, and how near a hoop that is
  ahead(vx, vy, T) { const { F, R, act } = this, g = PULL * (act.g || 1); let { x, y } = F, b = 9; for (let s = 0; s < T; s += .025) { vy += g * .025; vx += (act.wind || 0) * .025; x += vx * .025; y += vy * .025; if (R.at(x, y) < BODY || y > R.net(x) - FOOT) break; for (const h of F.hoops) { if (h.lit) continue; const [X, Y] = F.hoop(h, F.t + s); b = Math.min(b, hyp(X - x, Y - y) / h.r); } } return b; }
  run(T) {
    const { F, rnd } = this, end = this.t + T; while (this.t < end && F.left) { this.t += TICK; if ((this.think -= TICK) < 0) { this.think = .05; let w = this.hold; if (F.st === 'stand') w = this.t > .4; else if (F.st === 'run') w = F.air > .25 + rnd() * .3 && !!F.want; else if (F.st === 'hang') { const b = this.ahead(F.vx * 1.05, F.vy * 1.05 - .05, .95), p = Math.atan2((F.x - F.h.x) * F.dir, F.y - F.h.y); w = !(b < .75 && F.hung > .12) && !(F.hung > 1 + rnd() * .8 && p > .55 && F.vx * F.dir > 0) && F.hung < 3; } else w = this.ahead(F.vx, F.vy, .9) > .9 && F.air > .16 + rnd() * .22 && !!F.want; if (w !== this.hold && !this.plan) this.plan = [this.t + .02 + .10 * rnd() * rnd(), w]; } if (this.plan && this.t >= this.plan[0]) { this.hold = this.plan[1]; this.plan = null; } F.step(TICK, this.hold); F.ev.length = 0; } return !F.left;
  }
}
export function* compose(rig, k, seed, { gentle = false, past = [] } = {}) {
  const rnd = dice(seed * 6151 + k * 99991 + 11), { n, r: r0, sky } = plan(k), r = r0 * (gentle ? 1.25 : 1), act0 = { k, sky, title: NAMES[sky], g: sky === 'moon' ? .55 : 1, wind: sky === 'wind' ? (rnd() < .5 ? -1 : 1) * (.16 + .10 * rnd()) : 0 }, [bx0, by0, bx1, by1] = rig.box; let best = null;
  const starts = []; for (const f of rig.floors) for (const q of [.12, .5, .88]) { const x = mix(f.P[0][0], f.P.at(-1)[0], q), y = rig.land.y(f, x); if (y < by0 + .13 || y > by0 + (by1 - by0) * .86 || rig.at(x, y - FOOT) < BODY * 1.1 || rig.at(x, y - .10) < .012) continue; starts.push({ f, x }); } if (!starts.length) { const y = mix(by0, by1, .55), x = mix(bx0, bx1, .2), f = { P: [[x - .07, y], [x + .07, y]], L: 'edge', R: 'edge', kind: 'light', id: -1 }; rig.floors.push(f); starts.push({ f, x }); }
  for (let go = 0; go < 40; go++) {
    if (go % 2 === 0) yield null; const s = starts[rnd() * starts.length | 0], F = new Flight(rig, act0), d = rnd() < .5 ? -1 : 1; F.stand(s.f, s.x, s.x > (bx0 + bx1) / 2 + .3 ? -1 : s.x < (bx0 + bx1) / 2 - .3 ? 1 : d); const dir = F.dir, P = new Pilot(F, rnd), path = [], T = 5 + n * 2.6, lines = new Set(), held = []; let last = false, sum = 0; for (let i = 0; i < T / TICK; i++) { const h = P.hold(); if (h !== last) { held.push(i); last = h; } F.step(TICK, h); if (F.h) lines.add(F.h.c < 0 ? 100 + F.h.i : F.h.c); if (i % 3 === 0) path.push([F.t, F.x, F.y, F.vx, F.vy, F.st === 'fly' ? F.air : -1]); if (F.falls > 1) break; } const falls = F.falls;
    // hoops where it flew freely, far enough apart, and with room around them
    const C = path.filter(p => p[5] > .05 && p[0] > .8 && hyp(p[3], p[4]) > .28 && rig.at(p[1], p[2]) > r + .010 && rig.at(p[1], p[2], rig.rimd) > r + .022 && p[2] < rig.net(p[1]) - r - .06 && p[2] > by0 + r + .05); for (let pass = 0; pass < 3; pass++) {
      const H = []; let t = .3; while (H.length < n) { let b = null, bs = -9; for (const p of C) { if (p[0] < t + .75 || p[0] > t + 4.2) continue; let near = 9; for (const h of H) near = Math.min(near, hyp(h[1] - p[1], h[2] - p[2])); if (near < r * 2.5 + .035) continue; const v = Math.min(near, .5) * 1.4 - (p[0] - t) * .13 + rnd() * .35 - Math.abs(p[4]) * .12 + (p[2] < (by0 + by1) / 2 ? .05 : 0); if (v > bs) { bs = v; b = p; } } if (!b) break; H.push(b); t = b[0]; }
      if (H.length < Math.min(n, 3)) continue; const xs = H.map(p => p[1]), ys = H.map(p => p[2]), wide = Math.max(...xs) - Math.min(...xs), tall = Math.max(...ys) - Math.min(...ys); sum = H.length / n * 2.2 + wide / (bx1 - bx0) * 1.3 + tall / (by1 - by0) * 1.7 + Math.min(8, lines.size) * .07 - falls * .5 - H.at(-1)[0] / (n * 3) * .5; for (const [i, q] of past.entries()) { let same = 0; for (const p of H) if (q.hoops.some(o => hyp(o.x - p[1], o.y - p[2]) < .06)) same++; sum -= same / n * (i === past.length - 1 ? 1.2 : .4); if (hyp(q.start.x - s.x, q.start.y - rig.land.y(s.f, s.x)) < .08) sum -= i > past.length - 3 ? .35 : .1; }
      if (best && sum <= best.sum) continue;
      // each hangs by a thread from the nearest real edge above it
      const hoops = H.map((p, i) => { const b = rig.above(p[1], p[2] - r - .008), l = rig.line(p[1], b.c < 0 ? p[2] : b.y); return { x: p[1], y: p[2], a: Math.atan2(p[4], p[3]), r, hx: b.x, hy: b.y, c: l ? l.c : -1, s: l ? l.s : 0, sway: sky === 'sway' ? .20 + .14 * rnd() : 0, w: 1.3 + rnd() * .7, ph: rnd() * 6.28, lit: 0, no: i }; });
      best = { sum, act: { ...act0, start: { f: s.f, x: s.x, y: rig.land.y(s.f, s.x), dir }, hoops, n: hoops.length, par: H.at(-1)[0], held, falls } }; }
    if (best && go > 22 && best.act.n >= n && best.act.falls === 0 && best.sum > 4.0) break;
  } if (!best) return null;
  // three of them have a go. What none or only one of them gets through is taken away again
  const act = best.act, got = act.hoops.map(() => 0), times = []; for (let i = 0; i < 3; i++) { const T = new Trial(rig, act, dice(seed + k * 31 + i * 977)); while (T.t < 48 && !T.run(3)) yield null; T.F.hoops.forEach((h, j) => { if (h.lit) got[j]++; }); if (!T.F.left) times.push(T.t); yield null; } if (got.some(v => v < 2)) { act.hoops = act.hoops.filter((_, j) => got[j] > 1).map((h, no) => ({ ...h, no })); act.n = act.hoops.length; if (act.n < Math.max(3, n * .55)) return null; } times.sort((a, b) => a - b); act.time = Math.max(act.par * 1.3, times.length ? times[times.length >> 1] : 48); return act;
}
