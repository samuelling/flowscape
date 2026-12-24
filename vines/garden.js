// Vines. Everybody grows one, and nobody may grow into anybody. What is real on the wall is what they climb: along a real edge a vine runs nearly twice as fast, and what stands out it goes round.
// No picture and no sound in here, only what is true. So it can be played by a machine that has no screen.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { Soil, dice, STEP, HOLD, BESIDE } from '../js/soil.js';
export { Soil, dice, STEP };
const { hypot: hyp, abs, min, max, cos, sin, sign, floor, ceil, round, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const TICK = 1 / 120, MOST = 4096, LANES = [BESIDE, .0190, .0302];   // how often it is looked at; how many points a stem may have; how far from an edge vines run beside each other
const SLOW = .185, FAST = .262, RIDE = 1.78, TURN = 5.4, NECK = .034, CLEAR = .0072, SMALL = 8;
export const FLOWERS = 3, LIVES = 3;
// the smaller way round from one direction to another
const bend = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };

// ---- one vine
export class Vine {
  constructor(g, id, slot, s, wild = 0) { Object.assign(this, { g, id, slot, wild, x: s.x, y: s.y, x0: s.x, y0: s.y, a: s.a, v: 0, st: 'seed', sap: slot < 0 ? .3 : 0, ride: null, free: 0, air: 0, flown: 0, len: 0, n: 0, died: -1, by: null, why: '', cut: 0, rid: 0, gone: 0, mercy: g.gentle && slot >= 0 ? 1 : 0, born: g.t, want: null, next: 0, near: 0, base: 0 }); this.P = new Float32Array(MOST * 4); this.mark(1); }
  // a point of the stem: where, when, and how high over the wall (below 0: the first one after it comes down)
  mark(hard) { const P = this.P, n = this.n; if (n && !hard && hyp(this.x - P[n * 4 - 4], this.y - P[n * 4 - 3]) < STEP) return; if (n >= MOST) return; P[n * 4] = this.x; P[n * 4 + 1] = this.y; P[n * 4 + 2] = this.g.t; P[n * 4 + 3] = this.air > 0 ? sin(PI * (1 - this.air / this.span)) : 0; this.n++; }
  get live() { return this.st === 'grow'; }
}

export class Garden {
  // R: the soil. wild: whether brambles grow too when there are several players
  constructor(R, { seed = 1, gentle = false, wild = false } = {}) { Object.assign(this, { R, gentle, wild, rnd: dice(seed), state: 'lobby', st: 0, t: 0, n: 0, men: new Map(), vines: [], ev: [], lives: LIVES, score: 0, winner: null, table: [], acc: 0, last: 0 }); const n = R.w * R.h; this.own = new Uint8Array(n); this.when = new Float32Array(n); this.way = new Float32Array(n); this.cw = ceil(R.w / SMALL); this.ch = ceil(R.h / SMALL); this.sum = new Uint8Array(this.cw * this.ch); this.shut = new Uint8Array(this.cw * this.ch); for (let y = 0; y < this.ch; y++) for (let x = 0; x < this.cw; x++) this.shut[y * this.cw + x] = R.at(((x + .5) / this.cw - .5) * R.asp, (y + .5) / this.ch - .5) < .002 ? 1 : 0; this.stamp = new Uint32Array(this.cw * this.ch); this.tick = 0; this.show(); }
  say(k, o = {}) { if (!o.v?.ghost) this.ev.push({ k, ...o }); } take() { const e = this.ev; this.ev = []; return e; }
  join(slot, name) { if (this.men.has(slot)) return; this.men.set(slot, { slot, name, flowers: 0 }); this.say('join', { slot }); if (this.state === 'lobby') this.show(); }
  leave(slot) { if (!this.men.delete(slot)) return; this.say('leave', { slot }); const v = this.vines.find(v => v.slot === slot && v.live); if (v) this.die(v, null, 'left'); if (!this.men.size && this.state !== 'lobby') { this.state = 'lobby'; this.st = 0; this.show(); } }
  get alone() { return this.men.size < 2; } get alive() { return this.vines.filter(v => v.live); }
  name(v) { return v.slot >= 0 ? this.men.get(v.slot)?.name || '' : 'The brambles'; }
  wipe() { this.own.fill(0); this.sum.fill(0); this.vines = []; this.winner = null; }
  // while people arrive, two or three vines grow by themselves and show what this is
  show() { this.wipe(); const s = this.R.starts(3, this.rnd); s.forEach((q, i) => { const v = new Vine(this, i + 1, -1 - i, q, .55); v.show = true; v.st = 'grow'; v.sap = this.rnd(); this.vines.push(v); }); }
  begin() { this.n = 0; this.score = 0; this.lives = LIVES; for (const m of this.men.values()) m.flowers = 0; this.say('begin'); this.plant(true); }
  // how many brambles, and how clever they are
  get thorns() { const n = this.men.size; return n > 1 ? (this.wild ? clamp(8 - n, 0, 2) : 0) : min(5, this.n); }
  plant(next) {
    if (next) this.n++; this.wipe(); const M = [...this.men.values()], b = this.thorns, s = this.R.starts(M.length + b, this.rnd); M.forEach((m, i) => this.vines.push(new Vine(this, i + 1, m.slot, s[i]))); for (let i = 0; i < b; i++) this.vines.push(new Vine(this, M.length + i + 1, -1 - i, s[M.length + i], clamp((M.length > 1 ? .5 : .16) + this.n * .075 + i * .04, 0, .95)));
    this.state = 'sprout'; this.st = 0; this.say('sprout', { n: this.n });
  }
  // how fast they grow now. It only gets quicker, so a round always ends
  get pace() { const s = this.state === 'lobby' ? 8 : this.st, k = this.gentle ? .80 : 1; return k * (mix(SLOW, FAST, clamp(s / 30)) + max(0, s - 40) * .009 * (s > 40 ? 1 : 0)); }

  // want: by seat, which way: { on, x, y } as a direction, or { on, to: [x, y] }; leap: pressed just now
  step(dt, want) { this.acc = min(this.acc + dt, .1); while (this.acc >= TICK) { this.acc -= TICK; this.tock(TICK, want); for (const w of want.values()) w.leap = false; } }
  tock(dt, want) {
    this.t += dt; this.st += dt; const S = this.state; for (const v of this.vines) if (v.st === 'dead' && !v.bare) this.wither(v);
    if (S === 'lobby') { for (const v of this.vines) if (v.live) this.grow(v, this.think(v, dt), dt); if (this.vines.every(v => !v.live) || this.st > 34) { if (this.over === undefined || this.t - this.over > 2.6) { this.over = this.t; this.st = 0; this.show(); } } else this.over = this.t; return; }
    if (S === 'sprout') { for (const v of this.vines) { const w = this.wish(v, want.get(v.slot)); if (w !== null) { const d = bend(v.a, w); v.a += clamp(d, -dt * 9, dt * 9); } } if (this.st > 2.4) { this.state = 'grow'; this.st = 0; for (const v of this.vines) { v.st = 'grow'; v.born = this.t; } this.say('go', { n: this.n }); } return; }
    if (S === 'grow') { for (const v of this.vines) if (v.live) { if (v.slot >= 0) { const w = want.get(v.slot); v.want = w ? { a: this.wish(v, w), leap: w.leap } : null; } else this.think(v, dt); this.grow(v, v.want, dt); if (v.want) v.want.leap = false; } this.judge(); return; }
    if (S === 'bloom') { const v = this.winner; if (this.st > (v ? 5.2 : 2.6)) this.after(); return; }
  }
  // the direction somebody means, as an angle, or null
  wish(v, w) { if (!w || !w.on) return null; let x = w.x, y = w.y; if (w.to) { x = w.to[0] - v.x; y = w.to[1] - v.y; if (hyp(x, y) < .014) return null; } return hyp(x, y) > 1e-4 ? Math.atan2(y, x) : null; }

  // ---- growing
  grow(v, w, dt) {
    const R = this.R; let to = w ? w.a : null, turn = TURN * (this.gentle ? .95 : 1), q = null; v.free -= dt; v.gone = 0;
    if (v.air > 0) { v.air -= dt; if (to !== null && to !== undefined) v.a += clamp(bend(v.a, to), -dt * 2.4, dt * 2.4); this.go(v, .295, dt); if (v.air <= 0) this.down(v); return; }
    if (w?.leap && v.sap >= 1) { this.leap(v); return; }
    // onto a real edge, along it, and off it again
    q = R.rail(v.x, v.y); if (to === undefined) to = null; if (v.ride) {
      const r = v.ride; if (!q || q.i !== r.i) { const e = R.on(r.i, r.j, v.x, v.y); q = e.d < HOLD + .012 ? e : null; } const t = q ? Math.atan2(q.ty * r.dir, q.tx * r.dir) : 0; if (q) r.j = q.j;
      if (!q || (q.end && (q.j < 2) === (r.dir < 0))) { this.off(v, .05); } else if (to !== null && abs(bend(t, to)) > 1.10) { this.off(v, .10); }
    }
    else if (q && v.free <= 0 && q.d < .025 && !q.end) { const t = Math.atan2(q.ty, q.tx), c = cos(bend(v.a, t)), dir = c < 0 ? -1 : 1, a = dir < 0 ? t + PI : t; if (abs(c) > .80 && (to === null || abs(bend(a, to)) < .98)) { v.ride = { i: q.i, j: q.j, dir, side: q.side, lane: LANES.reduce((b, l, i) => abs(l - q.d) < abs(LANES[b] - q.d) ? i : b, 0), k: 0 }; if (!this.lane(v)) { v.ride = null; v.free = .12; } else this.say('cling', { v, i: q.i }); } }
    if (v.ride) { const r = v.ride; if (!this.lane(v)) { this.off(v, .22); v.tight = this.t; } else { const [X, Y] = R.beside(r.q || R.rails[r.i], r.j + r.dir * 4, r.side * LANES[r.lane]), a = Math.atan2(Y - v.y, X - v.x); v.a += clamp(bend(v.a, a), -dt * 30, dt * 30); r.k += dt; v.rid += dt; } }
    if (!v.ride && to !== null) v.a += clamp(bend(v.a, to), -dt * turn, dt * turn);
    v.sap = min(1, v.sap + dt * (v.ride ? .60 : .05)); if (v.sap >= 1 && !v.ripe) { v.ripe = true; this.say('ripe', { v }); }
    // round what stands out, and along the end of the light
    const s = R.at(v.x, v.y); if (s < CLEAR) { const [nx, ny] = R.normal(v.x, v.y), c = cos(v.a) * nx + sin(v.a) * ny; if (c < .05) { const t = Math.atan2(nx, -ny), k = to !== null && abs(cos(bend(to, t))) > .25 ? cos(bend(to, t)) : cos(bend(v.a, t)), a = k < 0 ? t + PI : t; if (c < -.5 && !v.bump) this.say('bump', { v }); v.bump = true; v.a += clamp(bend(v.a, a), -dt * 26, dt * 26); if (c < -.4) v.v *= 1 - dt * 5; } v.x += nx * (CLEAR - s) * min(1, dt * 40); v.y += ny * (CLEAR - s) * min(1, dt * 40); } else if (s > CLEAR * 1.6) v.bump = false;
    const goal = this.pace * (v.ride ? RIDE : 1); v.v += (goal - v.v) * (1 - Math.exp(-dt * (goal > v.v ? 6.5 : 2.4))); if (this.feel(v, dt)) return; this.go(v, v.v, dt);
  }
  off(v, t) { v.ride = null; v.free = t; this.say('off', { v }); }
  // Beside an edge there is room for three, one outside the other. The nearest that is free; none, and it has to let go
  lane(v) { const r = v.ride, q = this.R.rails[r.i], ahead = l => { const o = r.side * LANES[l]; for (let k = 2; k <= 13; k += 1) { const j = r.j + r.dir * k; if (!q.closed && (j < 0 || j >= q.n)) return k > 4 ? 9 : k; const [x, y] = this.R.beside(q, j, o); if (this.stem(v, x, y)) return k; } return 14; }; const now = ahead(r.lane); if (now > 9) return true; let b = r.lane, bv = now; for (const l of [r.lane - 1, r.lane + 1, 0, 1, 2]) if (LANES[l] !== undefined && l !== r.lane) { const k = ahead(l); if (k > bv + 1) { bv = k; b = l; } } r.lane = b; return bv > 7; }
  // is there a stem here that this vine must not touch? Its own neck doesn't count
  stem(v, x, y) { const j = this.R.cell(x, y), o = this.own[j]; return o && !(o === v.id && v.len - this.when[j] < NECK) ? o : 0; }
  // What lies right ahead. Along a stem that runs nearly the same way it slides; straight into one is the end. Returns true if that was it
  feel(v, dt) {
    const c = cos(v.a), s = sin(v.a), at = (f, o) => this.stem(v, v.x + c * f - s * o, v.y + s * f + c * o), l = at(.0052, -.0062), r = at(.0052, .0062), m = at(.0078, 0); v.near = max(0, v.near - dt * 4); if (l || r) v.near = 1;
    if (m) { const j = this.R.cell(v.x + c * .0078, v.y + s * .0078), d = bend(v.a, this.way[j]), g = abs(sin(d)); if (g > .56 || (l && r)) { if (v.ghost) { v.dead = true; return true; } if (v.mercy > 0) { v.mercy--; v.sap = 1; this.say('mercy', { v }); this.leap(v); return true; } const o = this.vines.find(q => q.id === m); this.die(v, o, o === v ? 'self' : 'stem'); return true; } const e = l && !r ? 1 : r && !l ? -1 : cos(d) < 0 ? sign(bend(v.a, this.way[j] + PI)) || 1 : sign(d) || 1; v.a += e * dt * 16; if (v.ride) v.ride.k = 0; } else if (l && !r) v.a += dt * 5.5; else if (r && !l) v.a -= dt * 5.5; return false;
  }
  go(v, speed, dt) { v.x += cos(v.a) * speed * dt; v.y += sin(v.a) * speed * dt; v.len += speed * dt; if (v.air > 0) { const s = this.R.at(v.x, v.y); if (s < .004) { const [nx, ny] = this.R.normal(v.x, v.y); v.x += nx * (.004 - s); v.y += ny * (.004 - s); } if (!v.ghost) v.mark(); return; } if (v.ghost) return; this.put(v, v.x, v.y); v.mark(); }
  put(v, x, y) { const { w, h, asp } = this.R, cx = (x / asp + .5) * w, cy = (y + .5) * h; for (let b = floor(cy - 1.4); b <= cy + 1.4; b++) for (let a = floor(cx - 1.4); a <= cx + 1.4; a++) { if (a < 0 || b < 0 || a >= w || b >= h || (a + .5 - cx) ** 2 + (b + .5 - cy) ** 2 > 1.75) continue; const j = b * w + a; if (this.own[j] && this.own[j] !== v.id) continue; if (!this.own[j]) this.sum[(b / SMALL | 0) * this.cw + (a / SMALL | 0)]++; this.own[j] = v.id; this.when[j] = v.len; this.way[j] = v.a; } }
  // Full of sap, it lets go of the wall for a moment, and there it can cross anything. Others can go through under it
  leap(v) { v.sap = 0; v.ripe = false; v.ride = null; v.air = v.span = .30; v.free = .06; if (!v.ghost) v.mark(1); this.say('leap', { v }); }
  down(v) { for (let t = 0; t < 14; t++) { if (!this.stem(v, v.x, v.y) && !this.stem(v, v.x + cos(v.a) * .006, v.y + sin(v.a) * .006)) break; v.x += cos(v.a) * .0045; v.y += sin(v.a) * .0045; v.len += .0045; } v.air = 0; v.v = max(v.v, this.pace); if (!v.ghost) v.mark(1); this.say('land', { v }); }
  die(v, by, why) { if (v.st === 'dead') return; v.st = 'dead'; v.died = this.t; v.by = by; v.why = why; v.mark(1); v.left = v.n; if (by && by !== v) { by.cut++; } this.say('wither', { v, by, why }); if (v.slot >= 0 && this.alone && this.state === 'grow') this.lives--; }
  // from the tip to the root it dries up, and the wall is free again
  wither(v) { const f = clamp((this.t - v.died - .30) / 1.7), n = floor(v.n * (1 - f * f * (3 - 2 * f))); v.gone = 1 - n / v.n; const { w, h, asp } = this.R; for (; v.left > n; v.left--) { const i = v.left - 1, x = v.P[i * 4], y = v.P[i * 4 + 1], cx = (x / asp + .5) * w | 0, cy = (y + .5) * h | 0; for (let b = cy - 4; b <= cy + 4; b++) for (let a = cx - 4; a <= cx + 4; a++) { if (a < 0 || b < 0 || a >= w || b >= h) continue; const j = b * w + a; if (this.own[j] === v.id) { this.own[j] = 0; this.sum[(b / SMALL | 0) * this.cw + (a / SMALL | 0)]--; } } } if (f >= 1) v.bare = true; }

  // ---- who is left
  judge() {
    const L = this.alive, mine = L.filter(v => v.slot >= 0); if (this.alone) { if (!mine.length) return this.bloom(null, L[0] || null); if (L.length === 1) return this.bloom(mine[0], mine[0]); return; }
    if (L.length > 1 && mine.length) return; let w = L[0] || null; if (!w) { const D = this.vines.slice().sort((a, b) => b.died - a.died || b.len - a.len); w = D[0].slot >= 0 && (D.length < 2 || D[0].died > D[1].died) ? D[0] : null; if (w) { w.st = 'grow'; w.again = true; } } this.bloom(w && w.slot >= 0 ? w : null, w);
  }
  bloom(man, v) { this.state = 'bloom'; this.last = this.st; this.st = 0; this.winner = v; if (v) { v.st = 'won'; v.won = this.t; v.ride = null; } if (man) { if (this.alone) this.score = this.n; const m = this.men.get(man.slot); if (m) m.flowers++; } this.say('bloom', { v, slot: man ? man.slot : -1 }); }
  after() {
    if (this.alone) { if (this.lives <= 0) return this.end(); return this.plant(this.winner?.slot >= 0); }
    if ([...this.men.values()].some(m => m.flowers >= FLOWERS)) return this.end(); this.plant(true);
  }
  end() { this.state = 'over'; this.st = 0; this.table = [...this.men.values()].sort((a, b) => b.flowers - a.flowers).map(m => ({ ...m })); this.say('over', { table: this.table }); }

  // ---- how a bramble makes up its mind
  // skill 0..1: how far it looks, how often, and whether it cares about anybody else. It tries every way it could steer with the very rules it lives by, and takes the one after which most is still open
  think(v, dt) {
    v.next -= dt; const w = v.want ||= { a: v.a, leap: false }; if (v.next > 0 || v.air > 0) return w; const k = v.wild, R = this.R; v.next = mix(.30, .11, k) * (.8 + .4 * this.rnd()); const T = mix(.55, 1.25, k), L = [0, .32, -.32, .8, -.8, 1.45, -1.45, 2.4, -2.4]; let best = null, foe = null, fd = .45; for (const o of this.vines) if (o !== v && o.live) { const d = hyp(o.x - v.x, o.y - v.y); if (d < fd) { fd = d; foe = o; } } const fx = foe ? foe.x + cos(foe.a) * .15 : 0, fy = foe ? foe.y + sin(foe.a) * .15 : 0, q = R.rail(v.x, v.y); if (q && q.d < .05) { const t = Math.atan2(q.ty, q.tx); L.push(bend(v.a, t), bend(v.a, t + PI)); }
    const try_ = (o, leap) => { const r = this.roll(v, v.a + o, T, leap), room = min(1, this.space(r.x, r.y, 520) / 520); let s = r.t / T * 3 + room * (r.t >= T ? 2.6 : .6) - abs(o) * .07 + this.rnd() * mix(.8, .10, k) + r.ride * .75; if (foe && k > .35 && r.t >= T) s += (.45 - hyp(r.x - fx, r.y - fy)) * k * .9 * room; if (leap) s -= .8; if (!best || s > best.s) best = { s, a: v.a + o, t: r.t, leap, room }; };
    for (const o of L) try_(o, false); if (v.sap >= 1 && (best.t < T || best.room < .5) && this.rnd() < .4 + k * .6) for (const o of [0, .6, -.6]) try_(o, true); w.a = best.a; w.leap = best.leap; return w;
  }
  // Where it would be after a while if it steered that way: until when it lives, and how much of that is along something real
  roll(v, to, T, leap) { const g = { g: this, ghost: true, id: v.id, x: v.x, y: v.y, a: v.a, v: v.v, sap: v.sap, ripe: true, ride: v.ride && { ...v.ride }, free: v.free, air: v.air, span: v.span, len: v.len, mercy: 0, rid: 0, near: 0, dead: false }, w = { a: to, leap }, h = 1 / 50; let t = 0, n = 0, ride = 0; for (; t < T; t += h) { this.grow(g, w, h); w.leap = false; if (g.dead) break; n++; if (g.ride) ride++; } return { t: min(t, T), x: g.x, y: g.y, ride: ride / (n || 1) }; }
  // how much open wall can be reached from a place, on a coarse grid, up to a most
  space(x, y, most) { const { cw, ch, sum, shut, stamp } = this, id = ++this.tick, Q = this.queue ||= new Int32Array(cw * ch), s = clamp((y + .5) * this.R.h / SMALL | 0, 0, ch - 1) * cw + clamp((x / this.R.asp + .5) * this.R.w / SMALL | 0, 0, cw - 1); let n = 0; Q[n++] = s; stamp[s] = id; for (let i = 0; i < n && n < most; i++) { const j = Q[i], c = j % cw; for (const k of [c ? j - 1 : -1, c < cw - 1 ? j + 1 : -1, j - cw, j + cw]) if (k >= 0 && k < cw * ch && stamp[k] !== id && !shut[k] && sum[k] < 9) { stamp[k] = id; Q[n++] = k; } } return n; }
}
