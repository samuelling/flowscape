// Moths. One player holds a light. It is one lamp in one hand, so everything that really stands on the wall throws a shadow, and the shadows swing when the hand goes round. The others are moths. They cannot be seen in the dark while they sit still,
// and they want to get to the flames that burn on the real ledges and put them out. Whoever is held in the light too long falls into it. At dawn it is counted, and somebody else takes the light.
// Alone, the light is yours, and the moths are the wall's own. They learn something new every night.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { contoursOf, Lay } from '../js/lay.js';
import { Ground } from '../js/show/ground.js';
import { things } from '../js/show/behind.js';
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), step_ = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
export const NAMES = ['Green', 'Amber', 'Blue', 'Pink', 'Yellow', 'Sky', 'Red', 'Lime'], FLAMES = 5, BEAM = .108;

// ---- what the night has to know about a wall: how far it stands out, so where the light can't go, where a flame can stand, and where moths come in
export class Relief {
  constructor(S, asp, hub = [0, 0]) {
    const w = this.w = S.mw, h = this.h = S.mh, n = w * h, K = contoursOf(S), lay = this.lay = new Lay(S, K), p = (x, y) => [(x / w - .5) * asp, y / h - .5]; Object.assign(this, { S, asp, K, hub }); this.T = things({ S, K, G: { tex: () => null }, p, e: { asp } }).T;
    // Even a flat wall has edges, and every real edge is a low ridge that something small can sit behind
    const H = this.H = new Float32Array(n), D = lay.d, E = lay.edge, B = new Float32Array(n), C = new Float32Array(n); for (let j = 0; j < n; j++) B[j] = this.T[j] ? .044 : 0; for (let k = 0; k < 2; k++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; C[j] = (B[j] * 2 + B[x ? j - 1 : j] + B[x < w - 1 ? j + 1 : j]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; B[j] = (C[j] * 2 + C[y ? j - w : j] + C[y < h - 1 ? j + w : j]) / 4; } }
    let top = 0; for (let j = 0; j < n; j++) { const r = clamp(S.surf[j * 4], 0, 1.3) * .060, q = D[j] / .0065; H[j] = Math.max(r, B[j]) + .021 * Math.exp(-q * q) * Math.min(1, E[j * 4 + 2]); if (S.mask[j] > 127) top = Math.max(top, H[j]); } this.top = top;
    this.data = new Float32Array(n * 4); for (let j = 0; j < n; j++) { this.data[j * 4] = H[j]; this.data[j * 4 + 1] = D[j]; this.data[j * 4 + 2] = this.T[j]; this.data[j * 4 + 3] = E[j * 4 + 2]; }
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9, m = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S.mask[y * w + x] > 127) { m++; const [a, b] = p(x, y); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } this.box = m ? [x0, y0, x1, y1] : [-asp / 2, -.5, asp / 2, .5];
    this.edges(); this.stands(); this.map();
  }
  j(x, y) { return clamp((y + .5) * this.h | 0, 0, this.h - 1) * this.w + clamp((x / this.asp + .5) * this.w | 0, 0, this.w - 1); }
  on(x, y) { return Math.abs(x) < this.asp / 2 && Math.abs(y) < .5 && this.S.mask[this.j(x, y)] > 127; }
  high(x, y) { return this.H[this.j(x, y)]; }
  near(x, y) { return this.lay.d[this.j(x, y)]; }
  // 1 in plain sight of a lamp at (x, y, z), 0 behind something. The same walk as in the picture
  sees(px, py, L) { const z0 = this.high(px, py) + .004, dz = L[2] - z0, far = Math.min(1, Math.max(.02, (this.top + .004 - z0) / dz)); let s = 1; for (let i = 1; i <= 22; i++) { const t = far * (i / 22) ** 1.3, z = z0 + dz * t, h = this.high(px + (L[0] - px) * t, py + (L[1] - py) * t); s = Math.min(s, .5 + (z - h) / (.0030 + t * .030)); } return clamp(s); }
  // where the light ends: moths come from there
  edges() { const { w, h, S } = this, L = this.rim = []; for (let y = 2; y < h - 2; y += 2) for (let x = 2; x < w - 2; x += 2) { const j = y * w + x; if (S.mask[j] < 128 || this.H[j] > .05) continue; const d = 5; if (x < d || y < d || x >= w - d || y >= h - d || S.mask[j - d] < 128 || S.mask[j + d] < 128 || S.mask[j - d * w] < 128 || S.mask[j + d * w] < 128) L.push([(x / w - .5) * this.asp, y / h - .5]); } if (!L.length) L.push([this.box[0] + .03, 0], [this.box[2] - .03, 0]); }
  // Places for flames: standing on real tops, as far from each other as they can be. Where a wall has too few, the rest hang from the nearest real edge above them
  stands() {
    const G = new Ground(this.S, this.K, this.asp), [x0, y0, x1, y1] = this.box, free = (x, y) => this.on(x, y - .075) && this.on(x, y - .03) && !this.T[this.j(x, y - .035)] && !this.T[this.j(x, y - .065)] && this.on(x - .02, y - .04) && this.on(x + .02, y - .04), C = [];
    if (!G.bare) for (const q of G.perch) { const l = Math.max(0, q.x1 - q.x0), n = Math.max(1, Math.round(l / .09)); for (let i = 0; i < n; i++) { const x = q.x0 + l * (i + .5) / n, y = q.y + .001; if (free(x, y) && y > y0 + .1 && y < y1 - .02 && x > x0 + .06 && x < x1 - .06) C.push({ x, y, real: 1 }); } }
    const L = this.flames = [], gap = (x, y) => L.reduce((m, q) => Math.min(m, hyp(q.x - x, q.y - y)), 9), take = (C, least) => { while (L.length < FLAMES && C.length) { let b = null, bs = -1; for (const c of C) { const g = L.length ? Math.min(.8, gap(c.x, c.y)) : .5 - hyp(c.x - this.hub[0], c.y - this.hub[1]) * .3; if (g > bs) { bs = g; b = c; } } if (!b || (L.length && bs < least)) break; L.push(b); } }; take(C, .21);
    if (L.length < FLAMES) { const F = []; for (let y = y0 + .16; y < y1 - .08; y += .03) for (let x = x0 + .08; x < x1 - .08; x += .03) if (free(x, y) && this.near(x, y - .03) > .035) { let t = y - .08; while (t > y0 && t > y - .30 && this.on(x, t) && this.near(x, t) > .006) t -= .004; F.push({ x, y, hung: Math.max(t, y0 - .02) }); } take(F, .16); }
    if (!L.length) L.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, hung: y0 }); L.sort((a, b) => a.x - b.x);
  }
  // the wall in a few hundred points, for a phone to draw: its real outlines, and where the light ends
  map() { const q = v => Math.round(v * 1000), O = []; let n = 0; for (const c of [...this.K.curves].sort((a, b) => b.len * b.str - a.len * a.str)) { if (c.len < 14 || n > 620) continue; const st = Math.max(2, Math.round(c.len / 60 + 1.5)), P = []; for (let i = 0; i < c.P.length; i += st) P.push(q(c.P[i][0] / this.w), q(c.P[i][1] / this.h)); const e = c.P.at(-1); P.push(q(e[0] / this.w), q(e[1] / this.h)); if (c.closed) P.push(P[0], P[1]); n += P.length / 2; O.push(P); } this.lines = O; }
}

let uid = 0;
class Moth {
  constructor(slot, x, y, rnd) { Object.assign(this, { id: ++uid, slot, x, y, vx: 0, vy: 0, a: rnd() * TAU, flap: 0, open: 0, still: 0, lit: 0, ex: 0, show: 0, st: 'in', t: 0, r: rnd(), size: slot < 0 ? .034 + .011 * rnd() : .044, wait: 0, hop: null, dark: 1, glint: 0 }); }
}

export class Night {
  constructor(R, { seed = 1, gentle = false, side = 'light' } = {}) {
    this.R = R; this.gentle = gentle; this.side = side; let s = seed | 0; this.rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    this.men = new Map(); this.moths = []; this.flames = R.flames.map(f => ({ ...f, on: true, k: 0, out: 9, seed: this.rnd() })); this.ev = []; this.t = 0; this.st = 0; this.state = 'lobby'; this.n = 0; this.keeper = -1; this.turn = 0; this.best = 0; this.score = 0;
    const [hx, hy] = R.hub; this.torch = { x: hx, y: hy, bx: hx, by: hy, vx: 0, vy: 0, L: [hx, hy + .12, .40], r: BEAM * (gentle ? 1.15 : 1), k: 0, flash: 0, charge: 1, tx: hx, ty: hy, seen: null }; this.hunt = { t: 0, i: 0, see: null }; this.lure();
  }
  say(k, o = {}) { this.ev.push({ k, ...o }); }
  take() { const e = this.ev; this.ev = []; return e; }
  // ---- people
  join(slot, name = NAMES[slot]) { if (this.men.has(slot)) return; this.men.set(slot, { slot, name, score: 0, caught: 0, snuffed: 0 }); this.say('join', { slot }); if (this.state === 'night' || this.state === 'intro') { if (slot !== this.keeper) this.bring(slot); } }
  leave(slot) { this.men.delete(slot); this.moths = this.moths.filter(m => m.slot !== slot); if (this.keeper === slot && this.state !== 'lobby') { this.keeper = -1; } this.say('leave', { slot }); if (!this.men.size && this.state !== 'lobby') this.lobby(); }
  get alone() { return this.men.size < 2; }
  role(slot) { return this.state === 'lobby' || this.state === 'over' || !this.men.has(slot) ? 0 : slot === this.keeper ? 1 : 2; }
  get left() { return this.flames.reduce((n, f) => n + (f.on ? 1 : 0), 0); }
  get last() { return this.gentle ? 62 : 74; }
  lobby() { this.state = 'lobby'; this.st = 0; this.moths = []; for (const f of this.flames) f.on = true; this.lure(); }
  // a few of the wall's own, about the flames, while people arrive
  lure() { this.moths = this.moths.filter(m => m.slot >= 0); for (let i = 0; i < 5; i++) { const [x, y] = this.from(); const m = new Moth(-1, x, y, this.rnd); m.tame = i; this.moths.push(m); } }

  // ---- nights
  begin() { const again = this.state === 'over'; if (this.state !== 'lobby' && !again) return; for (const m of this.men.values()) m.score = m.caught = m.snuffed = 0; this.n = 0; this.score = 0; this.caught = 0; this.lives = 3; this.order = [...this.men.keys()].sort((a, b) => a - b); for (const f of this.flames) { f.on = true; f.out = 9; } this.say('begin'); this.dusk(); }
  // how many nights there are when people take turns
  get nights() { const n = this.order?.length || this.men.size; return n < 2 ? Infinity : n < 4 ? n * 2 : n; }
  dusk() {
    this.n++; this.state = 'intro'; this.st = 0; this.made = 0; this.got = 0; this.lost = 0; const O = (this.order || []).filter(s => this.men.has(s)); for (const s of this.men.keys()) if (!O.includes(s)) O.push(s); this.order = O; this.keeper = O.length > 1 ? O[(this.n - 1) % O.length] : O.length && this.side === 'light' ? O[0] : -1;
    if (O.length > 1 || this.side !== 'light') for (const f of this.flames) f.on = true; else if (this.n > 1) { const f = this.flames.find(q => !q.on); if (f) { f.on = true; f.k = 0; this.say('relit', { x: f.x, y: f.y }); } } this.flames.forEach((f, i) => { f.k = f.on ? Math.min(f.k, 0) - i * .22 : 0; }); this.moths = []; for (const s of O) if (s !== this.keeper) this.bring(s); const T = this.torch; T.charge = 1; T.k = 0; this.wild = O.length > 1 ? Math.max(1, 4 - (O.length - 1)) : this.side === 'light' ? 3 + this.n : 2; this.say('night', { n: this.n, keeper: this.keeper });
  }
  // somewhere out at the edge, far from the light and from the others
  from() { const L = this.R.rim, T = this.torch; let b = null, bs = -9; for (let i = 0; i < 14; i++) { const p = L[this.rnd() * L.length | 0], s = Math.min(.7, T ? hyp(p[0] - T.bx, p[1] - T.by) : .5) + Math.min(.3, this.moths.reduce((m, q) => Math.min(m, hyp(q.x - p[0], q.y - p[1])), 1)) + Math.min(.42, this.flames.reduce((m, f) => f.on ? Math.min(m, hyp(f.x - p[0], f.y - p[1])) : m, 1)) * 1.3 + this.rnd() * .25; if (s > bs) { bs = s; b = p; } } return b; }
  bring(slot) { const old = this.moths.find(m => m.slot === slot && slot >= 0), [x, y] = this.from(); if (old) { Object.assign(old, { x, y, vx: 0, vy: 0, st: 'in', t: 0, lit: 0, still: 0, show: 0, hop: null }); return old; } const m = new Moth(slot, x, y, this.rnd); if (slot < 0) { m.craft = this.alone && this.side === 'light' ? this.n : 2 + (this.rnd() * 3 | 0); m.wait = .3 + 1.2 * this.rnd(); if (this.alone && this.n > 4 && this.rnd() < .22) { m.size = .066; m.big = true; } } this.moths.push(m); this.made++; return m; }

  // ---- the light. Its hand is somewhere in front of the wall and comes along when it aims to one side, so shadows swing
  shine(dt, w) {
    const T = this.torch, [x0, y0, x1, y1] = this.R.box; if (w && w.on) { T.tx = clamp(w.x, x0 - .05, x1 + .05); T.ty = clamp(w.y, y0 - .05, y1 + .05); } const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { T.vx += ((T.tx - T.bx) * 190 - T.vx * 24) * h; T.vy += ((T.ty - T.by) * 190 - T.vy * 24) * h; T.bx += T.vx * h; T.by += T.vy * h; }
    const [hx, hy] = this.R.hub, k = 1 - Math.exp(-dt * 3.2), to = [hx + (T.bx - hx) * .55, hy + .10 + (T.by - hy) * .42, .40]; to.forEach((v, i) => { T.L[i] += (v - T.L[i]) * k; }); T.k += ((this.state === 'night' ? 1 : this.state === 'intro' ? step_(1.4, 2.6, this.st) : 0) - T.k) * Math.min(1, dt * 5); T.flash = Math.max(0, T.flash - dt * 2.1); T.charge = Math.min(1, T.charge + dt / (this.gentle ? 5 : 7));
    if (w?.press && !T.was && T.charge >= 1 && this.state === 'night') { T.charge = 0; T.flash = 1; this.say('flash', { x: T.L[0] }); for (const m of this.moths) if (m.st === 'in' && this.R.sees(m.x, m.y, T.L) > .5) m.glint = 1; } T.was = !!w?.press;
  }
  // how much of the light falls on a place
  beam(x, y) { const T = this.torch, dx = x - T.bx, dy = y - T.by; return T.k * (1 - step_(T.r * .62, T.r * 1.06, hyp(dx, dy))); }
  // Nobody at the light: it hunts by itself, by what it notices
  hunting(dt) {
    const H = this.hunt, T = this.torch, F = this.flames.filter(f => f.on); H.t -= dt; for (const m of this.moths) if (m.st === 'in' && m.show > .25 && this.rnd() < dt * m.show * (1.1 + .12 * this.n) * (1.3 - Math.min(1, hyp(m.x - T.bx, m.y - T.by)))) { H.see = [m.x + (this.rnd() - .5) * .10, m.y + (this.rnd() - .5) * .10]; H.t = 1.3 + this.rnd(); } let to; if (H.t > 0 && H.see) to = H.see; else { if (H.t < -1.6 || !H.go) { H.t = 0; H.go = F.length ? F[(H.i += 1 + (this.rnd() * 2 | 0)) % F.length] : this.R.hub; } const f = H.go, g = this.t * 1.7; to = [(f.x ?? f[0]) + Math.cos(g) * .13, (f.y ?? f[1]) - .04 + Math.sin(g * .8) * .10]; }
    const held = this.moths.find(m => m.st === 'in' && m.ex > .3 && m.show + m.lit > .3); if (held) { to = [held.x, held.y]; H.see = to; H.t = .8; } const d = hyp(to[0] - T.tx, to[1] - T.ty), v = (.34 + .03 * Math.min(8, this.n)) * dt; const k = Math.min(1, v / (d || 1)); return { on: true, x: T.tx + (to[0] - T.tx) * k, y: T.ty + (to[1] - T.ty) * k, press: T.charge >= 1 && this.rnd() < dt * .35 };
  }

  // ---- a moth on the wing. w: { x, y } where it wants to go, v how fast it may
  fly(m, dt, w, most = .36) {
    const R = this.R; let ax = 0, ay = 0; if (w) { const dx = w.x - m.x, dy = w.y - m.y, d = hyp(dx, dy); if (d > .006) { const v = Math.min(most * (m.lit > .15 ? .62 : 1) * (m.big ? .72 : 1), .035 + d * 2.3), q = this.t + m.r * 60, f = clamp(v / .22), wob = (.62 * Math.sin(q * 8.3) + .42 * Math.sin(q * 13.7 + 2) + .30 * Math.sin(q * 21.1)) * f * (d > .05 ? 1 : d / .05), c = Math.cos(wob), s = Math.sin(wob), X = dx / d, Y = dy / d; ax = ((X * c - Y * s) * v - m.vx) * 9; ay = ((X * s + Y * c) * v - m.vy) * 9; } else w = null; } if (!w) { ax = -m.vx * 11; ay = -m.vy * 11; }
    m.vx += ax * dt; m.vy += ay * dt; let x = m.x + m.vx * dt, y = m.y + m.vy * dt; if (!R.on(x, y)) { if (R.on(x, m.y)) y = m.y; else if (R.on(m.x, y)) x = m.x; else { x = m.x; y = m.y; } m.vx *= .5; m.vy *= .5; } m.x = x; m.y = y; const v = hyp(m.vx, m.vy); if (v > .03) { let d = Math.atan2(m.vy, m.vx) - m.a; d = Math.atan2(Math.sin(d), Math.cos(d)); m.a += d * Math.min(1, dt * 7); }
    const fly = v > .016; if (fly && m.still > .4) this.say('lift', { x: m.x, v }); if (!fly && m.still === 0 && m.open > .5) this.say('land', { x: m.x }); m.still = fly ? 0 : m.still + dt; m.open += ((fly ? 1 : 0) - m.open) * Math.min(1, dt * (fly ? 14 : 6)); m.flap += dt * (18 + 40 * v) * (.15 + .85 * m.open); const s = step_(.075, .32, v); m.show += (s - m.show) * Math.min(1, dt * (s > m.show ? 7 : 2.6)); m.v = v;
  }
  // caught in the light, and what comes of it
  judge(m, dt) {
    const T = this.torch; m.dark = this.R.sees(m.x, m.y, T.L); m.ex = this.beam(m.x, m.y) * m.dark; m.glint = Math.max(0, m.glint - dt * 1.5); const slow = (m.still > .8 ? 1.55 : .66) * (m.big ? 1.7 : 1) * (m.slot >= 0 ? 1.12 : 1) * (this.gentle ? .8 : 1); if (m.ex > .22) { if (m.lit < .02) this.say('lit', { x: m.x, slot: m.slot }); m.lit += dt * m.ex / slow; } else m.lit = Math.max(0, m.lit - dt * .5);
    if (m.lit >= 1) { m.st = 'caught'; m.t = 0; m.lit = 1; this.got++; this.caught = (this.caught || 0) + 1; const k = this.men.get(this.keeper), close = this.flames.some(f => f.on && hyp(f.x - m.x, f.y - .035 - m.y) < .15); if (m.slot >= 0 && this.alone && this.side !== 'light') this.lives--; if (k) { k.caught++; if (this.alone) { this.score += (10 + 5 * close) * this.n; } else k.score++; } this.say('caught', { x: m.x, y: m.y, slot: m.slot, id: m.id, close, n: this.got }); }
  }
  // ---- what the wall's own moths have in mind. craft: how many nights they have learned
  think(m, dt) {
    const T = this.torch, c = m.craft, near = hyp(m.x - T.bx, m.y - T.by), F = this.flames.filter(f => f.on); if (!F.length) return m.hop = null; if (m.hop) { m.ht += dt; if (m.lit > .30 && c >= 2 && !m.run) { m.run = true; m.hop = this.hide(m); m.ht = 0; } else if (hyp(m.hop.x - m.x, m.hop.y - m.y) < .014 || m.ht > 3.4) { m.hop = null; m.run = false; m.wait = (c < 2 ? .5 + 1.2 * this.rnd() : .35 + (1.5 + 1.2 * this.rnd()) * (c < 5 ? 1 : .7)) * (this.gentle ? 1.3 : 1); } return; }
    if (m.lit > .42 && c >= 2 && m.still > .2) { m.run = true; m.hop = this.hide(m); m.ht = 0; return; } if ((m.wait -= dt) > 0) return; if (c >= 3 && near < T.r + .11 && m.froze < 5) { m.froze = (m.froze || 0) + .3; m.wait = .3; return; } m.froze = 0;   // the light is close: not a wing moves
    // which flame: the near one, and later the one that nobody is watching
    let f = null, fs = -9; for (const q of F) { const s = -hyp(q.x - m.x, q.y - m.y) + (c >= 4 ? Math.min(.5, hyp(q.x - T.bx, q.y - T.by)) * .9 : 0) + this.rnd() * .16; if (s > fs) { fs = s; f = q; } } const gx = f.x, gy = f.y - .035, d = hyp(gx - m.x, gy - m.y); m.ht = 0; if (d < .19 && (c < 3 || hyp(gx - T.bx, gy - T.by) > T.r + .06 || this.rnd() < .25)) return m.hop = { x: gx, y: gy, f, v: .36 };
    // one of them makes a show of itself, far from where the others are going
    if (c >= 5 && m.id % 4 === 0 && this.rnd() < .5) { const a = this.rnd() * TAU, x = m.x + Math.cos(a) * .16, y = m.y + Math.sin(a) * .12; if (this.R.on(x, y)) return m.hop = { x, y, v: .30 }; }
    let b = null, bs = -9; const to = Math.atan2(gy - m.y, gx - m.x); for (let i = 0; i < 16; i++) { const a = to + (this.rnd() - .5) * (c < 2 ? 1 : 2.3), r = Math.min(d, .09 + .20 * this.rnd()), x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r; if (!this.R.on(x, y)) continue; const s = (d - hyp(gx - x, gy - y)) * 3 + (c >= 2 ? (1 - this.R.sees(x, y, T.L)) * .55 + (this.R.near(x, y) < .012 ? .10 : 0) - Math.max(0, 1 - hyp(x - T.bx, y - T.by) / .30) * .7 : 0) + this.rnd() * .2; if (s > bs) { bs = s; b = { x, y }; } } if (b) { b.v = c >= 3 && near < .34 ? .075 : c < 2 ? .24 : .30; m.hop = b; } else m.wait = .4;
  }
  hide(m) { const T = this.torch; let b = null, bs = -9; const away = Math.atan2(m.y - T.by, m.x - T.bx); for (let i = 0; i < 18; i++) { const a = away + (this.rnd() - .5) * 3, r = .06 + .16 * this.rnd(), x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r; if (!this.R.on(x, y)) continue; const s = 1 - this.R.sees(x, y, T.L) * Math.max(.25, this.beam(x, y)) - r * .6 + Math.min(.3, hyp(x - T.bx, y - T.by)); if (s > bs) { bs = s; b = { x, y, v: .36 }; } } return b || { x: m.x, y: m.y }; }

  // ---- a moment. W: what everybody wants, by seat: { on, x, y, press }
  step(dt, W = new Map()) {
    this.t += dt; this.st += dt; const S = this.state, T = this.torch; for (const f of this.flames) { f.k += ((f.on ? 1 : 0) - f.k) * Math.min(1, dt * (f.on ? 2.2 : 9)) * (f.k < 0 && f.on ? 0 : 1); if (f.k < 0) { f.k = Math.min(0, f.k + dt); if (f.k === 0) { f.k = .01; this.say('light', { x: f.x, y: f.y }); } } f.out += dt; }
    this.shine(dt, S === 'night' || S === 'intro' ? this.keeper >= 0 ? W.get(this.keeper) : this.hunting(dt) : null);
    if (S === 'lobby' || S === 'over' || S === 'score') { for (const m of this.moths) if (m.st === 'in') { const f = this.flames[(m.tame ?? m.id) % this.flames.length], q = this.t * (.5 + .3 * m.r) + m.r * 40; this.fly(m, dt, S === 'score' ? null : { x: f.x + Math.cos(q) * (.10 + .06 * Math.sin(q * .37)), y: f.y - .05 + Math.sin(q * 1.3) * .07 }, .26); m.ex = 0; } }
    if (S === 'intro' && this.st > 3.4) { this.state = 'night'; this.st = 0; this.say('go'); }
    if (S === 'night') {
      const dawn = this.last; if (this.wild > 0 && this.moths.filter(m => m.slot < 0 && m.st === 'in').length < (this.alone && this.side === 'light' ? 1 + Math.min(4, this.n) : this.wild)) { if ((this.next = (this.next ?? 0) - dt) < 0) { this.next = this.alone && this.side === 'light' ? 1.1 + 2.2 * this.rnd() : 4 + 3 * this.rnd(); if (this.st < dawn - 9) { this.bring(-1); if (this.alone && this.side === 'light') this.wild--; } } }
      for (const m of this.moths) {
        m.t += dt; if (m.st === 'in') { if (m.slot >= 0) { const w = W.get(m.slot); this.fly(m, dt, w?.on ? w : null); if (w?.press && !m.was) { m.glint = .6; this.say('call', { x: m.x, slot: m.slot }); } m.was = !!w?.press; } else { this.think(m, dt); this.fly(m, dt, m.hop, m.hop?.v ?? .3); } this.judge(m, dt); if (m.st === 'in' && m.t > .4) for (const f of this.flames) if (f.on && f.k > .5 && hyp(f.x - m.x, f.y - .035 - m.y) < .026) { m.st = 'drink'; m.t = 0; m.f = f; this.say('drink', { x: f.x, y: f.y, slot: m.slot }); break; } }
        else if (m.st === 'drink') { const f = m.f, a = m.t * 9 + m.r * 9, r = .030 * (1 - m.t * .6); m.x = f.x + Math.cos(a) * r; m.y = f.y - .035 + Math.sin(a) * r * .8; m.a = a + 1.6; m.open = 1; m.flap += dt * 34; m.show = .6; m.ex = Math.max(.35, this.beam(m.x, m.y)); if (!f.on) { m.st = 'in'; continue; } m.lit += dt * this.beam(m.x, m.y) * 1.4; if (m.lit >= 1) { m.st = 'in'; this.judge(m, 0); continue; } if (m.t > .75) { f.on = false; f.out = 0; this.lost++; const p = this.men.get(m.slot); if (p) { p.score += 3; p.snuffed++; } if (this.alone && this.side !== 'light' && p) this.score += 10 * this.n; this.say('snuff', { x: f.x, y: f.y, slot: m.slot, left: this.left }); m.st = 'out'; m.t = 0; m.wait = 2.6; } }
        else if (m.st === 'caught') { const k = Math.min(1, dt * 5), T = this.torch; m.x += (T.bx - m.x) * k * .8; m.y += (T.by - m.y) * k * .8; m.a += dt * 11; m.flap += dt * 40; m.open = 1; if (m.t > .9) { m.st = 'out'; m.t = 0; m.wait = m.slot >= 0 ? 4.5 : 99; } }
        else if (m.st === 'out' && m.slot >= 0 && m.t > m.wait && !(this.lives <= 0)) this.bring(m.slot);
      } this.moths = this.moths.filter(m => m.slot >= 0 || m.st !== 'out');
      const clear = this.alone && this.side === 'light' && this.wild <= 0 && !this.moths.some(m => m.slot < 0); if (!this.left || this.st > dawn || clear) this.dawn(this.left ? clear ? 'clear' : 'dawn' : 'dark');
    }
    if (S === 'score' && this.st > (this.alone ? 5 : 6.5)) { if ((this.alone && this.side === 'light' && !this.left) || this.n >= this.nights) { this.state = 'over'; this.st = 0; this.lure(); this.say('over', { score: this.score }); } else this.dusk(); }
    if (S === 'night' && this.lives <= 0 && !this.moths.some(m => m.slot >= 0 && m.st === 'caught')) { this.state = 'over'; this.st = 0; this.lure(); this.say('over', { score: this.score }); }
  }
  dawn(how) { this.state = 'score'; this.st = 0; this.how = how; const k = this.men.get(this.keeper), L = this.left; if (k && !this.alone) k.score += L; if (this.alone) this.score += this.side === 'light' ? L * 5 * this.n : L ? 0 : 25 * this.n; for (const m of this.moths) { if (m.st !== 'in') m.st = m.st === 'out' ? 'out' : 'in'; m.lit = 0; m.vx = m.vy = 0; } this.say('dawn', { how, left: L, n: this.n, got: this.got }); }
  get table() { return [...this.men.values()].sort((a, b) => b.score - a.score); }
}
