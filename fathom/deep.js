// The rules of Fathom. No picture and no sound in here.
// The ship is bolted to the wall, so it is the sea that goes by: P is where the ship is in the sea and V how fast it goes, and everything that belongs to the sea is carried the other way.
// Units: the picture is 1 tall, x and y are counted from its middle, y goes down. Angles turn from right to down.
import { BODY, SHOT, REACH } from './hull.js';
import { KIND, LIFE, HOLDS, Kraken, loose } from './brood.js';
import { think } from './mates.js';
const { min, max, abs, hypot: hyp, sqrt, sin, cos, atan2, PI, exp, floor, sign } = Math; export const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), turn = a => atan2(sin(a), cos(a));
export const dice = s => { let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const CREW = [['Coral', '#ff6a62'], ['Brass', '#ffca45'], ['Kelp', '#48f5a8'], ['Pearl', '#8db4ff']];
// what the sea gives back between two depths: a word for it, and what it does
export const GIFTS = { twin: ['Twin harpoons', 'Every gun fires two at a time'], barb: ['Barbs', 'A harpoon goes on through the first it hits'], glass: ['Thicker glass', 'The bubble takes more, and comes back sooner'], mirror: ['Mirror glass', 'What the bubble throws back hits three times as hard'], salvo: ['A longer rack', 'Three more torpedoes in every salvo'], loader: ['Quick loaders', 'The rack fills in two thirds of the time'], pumps: ['Strong pumps', 'Rooms run dry twice as fast'], tubes: ['Slick tubes', 'Everybody gets about faster'], whale: ['Whale song', 'A surge throws back whoever is near'], putty: ['Good putty', 'Leaks are stopped in half the time'] };
export const FATHOMS = d => [0, 20, 120, 260, 450, 700, 1000][d] ?? 1000 + (d - 6) * 400;
const WALK = .235, WHOOSH = .95, PATCH = 1.15, DROWNED = .97, SINKS = .72;   // how fast a diver swims and a tube carries, how long a leak takes, when a room is full, and how full the ship may be

export class Deep {
  // H: the ship (hull.js)
  constructor(H, { seed = 1, gentle = false } = {}) {
    Object.assign(this, { H, rnd: dice(seed), gentle, t: 0, state: 'lobby', st: 0, ev: [], ids: 1, P: [0, 0], V: [0, 0], A: [0, 0], F: [], S: [], O: [], M: [], L: [], G: [], B: [], lamps: [], at: 0, depth: 1, light: 0, lit: 0, kills: 0, up: {}, offer: null, boss: null, surge: 0, air: 1, down: 0, sinks: false, lean: 1, quiet: 0 });
    this.R = H.R.map(r => ({ r, i: r.i, w: 0, cracks: [], wear: 0, jam: 0, shake: 0, hurt: 0, links: H.T.filter(t => t.a === r.i || t.b === r.i).map(t => t.a === r.i ? t.b : t.a) })); this.T = H.T.map(t => ({ t, zap: 0 }));
    this.Q = H.P.map(p => ({ ...p, who: -1, a: p.nx === undefined ? 0 : atan2(p.ny, p.nx), a0: p.nx === undefined ? 0 : atan2(p.ny, p.nx), cool: 0, load: .4, kick: 0, dead: false })); this.helm = this.Q.find(q => q.kind === 'helm'); this.torp = this.Q.find(q => q.kind === 'torp'); this.bub = this.Q.find(q => q.kind === 'bubble'); this.guns = this.Q.filter(q => q.kind === 'gun'); Object.assign(this.bub, { on: this.bub.r, from: this.bub.r, move: 0, k: 0, E: 1, rest: 0, mended: 0 }); Object.assign(this.helm, { tx: 0, ty: 0, boost: 0, ready: 1 }); this.torp.aim = [this.torp.mx + this.torp.nx * .3, this.torp.my + this.torp.ny * .3];
    this.C = CREW.map((c, i) => { const q = this.Q[i % this.Q.length]; return { i, name: c[0], x: q.x, y: q.y, vx: 0, vy: 0, hum: false, post: -1, go: null, ride: null, room: q.r, stun: 0, fix: null, run: 0, face: i % 2 ? 1 : -1, idle: this.rnd() * 3, wait: this.rnd() * .4, mind: { nerve: .85 + .3 * this.rnd() } }; });
    // the places of the hull that rocks can knock against
    this.pts = this.R.flatMap(r => r.r.P.filter((_, i) => i % 5 === 0).map(p => [p[0], p[1], p[2], p[3], r.i])); this.box = [min(...this.pts.map(p => p[0])), min(...this.pts.map(p => p[1])), max(...this.pts.map(p => p[0])), max(...this.pts.map(p => p[1]))]; this.sands(); for (let i = 0; i < 3; i++) this.add('jelly', [this.H.view[0] + this.rnd() * (this.H.view[2] - this.H.view[0]), -.3 + .6 * this.rnd()]);
  }
  say(k, o = {}) { this.ev.push({ k, ...o }); if (this.ev.length > 400) this.ev.splice(0, 120); } take() { const e = this.ev; this.ev = []; return e; }
  get asp() { return this.H.asp; } get people() { return this.C.filter(c => c.hum).length; } get playing() { return !['lobby', 'over'].includes(this.state); }
  join(i) { const c = this.C[i]; if (c.hum) return; c.hum = true; c.go = null; this.say('join', { c }); } leave(i) { const c = this.C[i]; if (!c.hum) return; c.hum = false; c.go = null; this.say('leave', { c }); }

  // ---- the sea floor, and what stands on it
  sands() { const r = this.rnd; this.f = [r() * 6.28, r() * 6.28, r() * 6.28]; }
  ground(x) { const f = this.f; return 1.02 + .10 * sin(.9 * x + f[0]) + .05 * sin(2.3 * x + f[1]) + .024 * sin(5.7 * x + f[2]); }
  begin() { Object.assign(this, { light: 0, lit: 0, kills: 0, up: {}, air: 1, down: 0, sinks: false, told: undefined, lean: 1 }); for (const r of this.R) { r.w = 0; r.cracks = []; r.wear = r.jam = r.hurt = 0; } this.bub.E = 1; this.torp.load = .5; this.F = []; this.say('begin'); this.start(1); }
  start(d) {
    const r = this.rnd; this.depth = d; this.P = [0, 0]; this.V = [0, 0]; this.boss = null; this.offer = null; this.G = []; this.B = []; this.O = []; this.lamps = []; this.at = 0; this.quiet = 2.5; this.sands(); let x = 0, dir = r() < .5 ? -1 : 1; const n = this.gentle ? 2 : 3;
    const span = this.box[2] - this.box[0], mid = (this.box[0] + this.box[2]) / 2; for (let i = 0; i < n; i++) {
      // X, Y: where the ship is when the lamp hangs beside it
      const from = x, l = 1.95 + span * .85 + r() * .7 + min(.5, d * .1); if (i === n - 1 && r() < .35) dir = -dir; x += dir * l; const y = this.ground(x + this.H.spot[0]) - .42; this.lamps.push({ X: x, Y: y - this.H.spot[1], x: x + this.H.spot[0], y, k: 0, on: false, i });
      // stacks to rise over, drifting stones, beds of urchins. The stacks keep well away from both places where the ship has to lie still
      const free = l - span - .34, m = 1 + (d > 1 && free > .7 && r() < .6 ? 1 : 0); for (let k = 0; k < m; k++) this.G.push({ x: from + mid + dir * (l / 2 + (k - (m - 1) / 2) * min(.8, free * .8) + (m === 1 ? (r() - .5) * free * .6 : 0)), top: this.H.low + (r() - .62) * .30 - .02 * min(4, d), r: .045 + r() * .045, s: r() }); if (d > 1) for (let k = 0; k < 1 + (d > 3); k++) this.B.push({ x: from + dir * l * (.25 + .6 * r()), y: (r() - .5) * .7, vx: (r() - .5) * .03, vy: (r() - .5) * .02, r: .045 + r() * .05, hp: 9, a: r() * 6, va: (r() - .5) * .3, s: r(), hot: 0 });
      const bed = 2 + min(4, d) + (r() * 2 | 0), bx = from + dir * l * (.5 + .35 * r()), by = (r() - .5) * .5; for (let k = 0; k < bed; k++) this.add('urchin', [bx + (r() - .5) * .7, by + (r() - .5) * .6]);
    }
    this.state = 'dive'; this.st = 0; this.say('dive', { d });
  }
  // from the sea to the wall
  on(x, y) { return [x - this.P[0], y - this.P[1]]; }

  // ---- everybody and everything, a moment later. C: for every place taken by somebody, what they want
  step(dt, C = new Map()) {
    this.t += dt; this.st += dt; this.hands = C; for (const c of this.C) if (!c.hum) think(this, c, dt); for (const c of this.C) this.body(c, c.hum ? C.get(c.i) || NONE : NONE, dt); this.posts(dt); this.sail(dt);
    for (const f of this.F) { f.t += dt; f.hot = max(0, f.hot - dt * 6); f.dizzy = max(0, f.dizzy - dt); f.k = min(1, f.k + dt * 2.5); LIFE[f.kind](this, f, dt); } this.boss?.step(dt); this.F = this.F.filter(f => f.hp > 0 && !f.gone); this.fly(dt); this.flood(dt); this.direct(dt);
  }

  // ---- the crew
  man(c, i) { const q = this.Q[i], o = q.who >= 0 ? this.C[q.who] : null; if (o === c) return true; if (o) { if (o.hum) return false; o.post = -1; o.go = null; o.wait = .1; } if (c.post >= 0) this.off(c); c.post = i; q.who = c.i; c.go = null; c.vx = c.vy = 0; this.say('man', { c, q }); return true; }
  off(c) { const q = this.Q[c.post]; if (!q) return; q.who = -1; c.post = -1; if (q.kind === 'helm') q.tx = q.ty = 0; this.say('off', { c, q }); }
  // is it nearer to the goal from a than from b?
  nearer(F, a, b) { const p = this.H.way(F, a[0], a[1]), q = this.H.way(F, b[0], b[1]); return !!p && (!q || p[2] < q[2] - .01); }
  // send somebody to a place in the ship: a post, a leak, or just there
  send(c, x, y, post = -1, F = null) { c.go = { x, y, post, F: F || this.H.walk(x, y) }; }
  body(c, q, dt) {
    const { H } = this, fast = this.up.tubes ? 1.35 : 1; c.idle += dt; c.stun = max(0, c.stun - dt); if (c.hum && q.go) { if (c.post >= 0) this.off(c); this.send(c, q.go.x, q.go.y, q.go.post ?? -1, q.go.F); }
    if (c.post >= 0) { const p = this.Q[c.post]; if (c.hum && q.leave) this.off(c); else { const e = min(1, dt * 14); c.x += (p.x - c.x) * e; c.y += (p.y - c.y) * e; c.vx = c.vy = 0; c.room = p.r; c.ride = null; c.fix = null; return; } }
    let mx = 0, my = 0; const m = c.hum ? hyp(q.mx, q.my) : 0; if (m > .18) { c.go = null; const k = min(1, m) / m; mx = q.mx * k; my = q.my * k; } else if (c.go) { const w = H.way(c.go.F, c.x, c.y); if (!w || w[2] < .013 || (w[2] < .036 && hyp(c.go.x - c.x, c.go.y - c.y) < .020)) { const g = c.go; c.go = null; if (g.post >= 0) this.man(c, g.post); } else { mx = w[0]; my = w[1]; } } if (c.stun > 0) mx = my = 0;
    // in a tube it goes by itself, whichever way one leans
    if (c.ride) { const d = c.ride, T = H.T[d.t], z = this.T[d.t]; d.v += (d.dir * WHOOSH * fast * (z.zap > 0 ? .25 : 1) - d.v) * min(1, dt * 5); d.s += d.v * dt; if (z.zap > 0 && c.stun <= 0) { c.stun = .7; this.say('shock', { c }); } const n = T.P.length - 1, f = clamp(d.s / T.len) * n, i = min(n - 1, f | 0), a = T.P[i], b = T.P[i + 1], g = f - i, l = hyp(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; if (m > .4 && (mx * tx + my * ty) * d.dir < -.5) d.dir = -d.dir; c.x = a[0] + (b[0] - a[0]) * g; c.y = a[1] + (b[1] - a[1]) * g; c.dx = tx * d.dir; c.dy = ty * d.dir; if (d.s <= 0 || d.s >= T.len) { c.ride = null; c.room = d.s <= 0 ? T.a : T.b; c.vx = tx * d.dir * .30; c.vy = ty * d.dir * .30; c.out = .25; this.say('pop', { c }); } return; }
    c.out = max(0, (c.out || 0) - dt); if ((mx || my) && c.stun <= 0) for (const t of H.T) for (const e of [0, 1]) { const P = t.P, p = e ? P[P.length - 1] : P[0], o = e ? P[P.length - 4] || P[0] : P[3] || P[P.length - 1], l = hyp(o[0] - p[0], o[1] - p[1]) || 1, ux = (o[0] - p[0]) / l, uy = (o[1] - p[1]) / l, d = hyp(p[0] - c.x, p[1] - c.y); if (d < .024 && mx * ux + my * uy > (c.go ? -.2 : .45) && !(c.out > 0 && c.last === t.i) && (!c.go || this.nearer(c.go.F, e ? P[0] : P[P.length - 1], [c.x, c.y]))) { c.ride = { t: t.i, s: e ? t.len : 0, v: 0, dir: e ? -1 : 1 }; c.last = t.i; this.say('whoosh', { c, len: t.len }); return; } }
    // who is mending holds on to the wall there; everybody else sinks to the floor, or floats
    const R = this.R[c.room], wet = R && c.y > this.level(R), sp = WALK * fast * (wet ? .72 : 1); let wx = mx * sp, wy = my * sp; const idle = !mx && !my, hang = idle && c.fix; if (idle && !hang) wy = wet ? -.012 : min(.30, c.vy + 1.1 * dt); const k = idle && !hang ? 6 : 11; c.vx += (wx - c.vx) * min(1, dt * k); c.vy = idle && !hang && !wet ? wy : c.vy + (wy - c.vy) * min(1, dt * k); c.x += c.vx * dt; c.y += c.vy * dt; c.ground = false;
    // a soft suit: through a narrow place one squeezes
    c.B = H.look(H.B, c.x, c.y); for (let i = 0; i < 2; i++) { const d = H.look(H.I, c.x, c.y); if (d < c.B) { const [nx, ny] = H.slope(H.I, c.x, c.y), into = mx * nx + my * ny < -.45, B = c.go || c.fix || into ? BODY : c.B; if (d >= B) break; const e = min(.02, max(BODY * .70 - d, (B - d) * min(1, dt * (B > BODY ? 11 : 5)))); c.x += nx * e; c.y += ny * e; const v = c.vx * nx + c.vy * ny; if (v < 0 && d < B * .92) { c.vx -= nx * v; c.vy -= ny * v; } if (ny < -.5) c.ground = true; } } if (H.look(H.I, c.x, c.y) < -.02) { const p = this.R[c.room].r; c.x = p.x; c.y = p.y; }
    const w = H.who[H.cell(c.x, c.y)]; if (w && H.look(H.D, c.x, c.y) < .002) c.room = w - 1; if (abs(c.vx) > .02) c.face = sign(c.vx); if (mx || my) c.idle = 0; c.run += hyp(c.vx, c.vy) * dt * 46;
    // whoever stands beside a leak stops it. A big one has long arms
    c.fix = null; let near = .0135 + max(BODY, c.B || 0); for (const r of this.R) for (const e of r.cracks) { const d = min(hyp(e.sx - c.x, e.sy - c.y), r.i === c.room ? hyp(e.x - e.nx * .014 - c.x, e.y - e.ny * .014 - c.y) : 9); if (d < near) { near = d; c.fix = e; } }
    if (c.hum && q.press) { let best = -1, bd = .034; for (const p of this.Q) { const d = hyp(p.x - c.x, p.y - c.y); if (d < bd && !(p.who >= 0 && this.C[p.who].hum)) { bd = d; best = p.i; } } if (best >= 0) this.man(c, best); }
  }

  // ---- the posts
  posts(dt) {
    const { H, bub: B, torp: T, helm: W } = this; for (const q of this.Q) { q.cool = max(0, q.cool - dt); q.kick = max(0, q.kick - dt * 7); const r = this.R[q.r]; q.dead = r.w > DROWNED || r.jam > 0; }
    const want = q => { const c = q.who >= 0 ? this.C[q.who] : null; return !c || q.dead || c.stun > 0 ? null : c.hum ? { ...(this.hands.get(c.i) || NONE), c } : { ...c.mind.want, c }; };
    for (const g of this.guns) {
      const q = want(g); if (!q) continue; let a = null; if (q.at) a = atan2(q.at[1] - g.my, q.at[0] - g.mx); else if (hyp(q.mx, q.my) > .25) a = atan2(q.my, q.mx); if (a !== null && !q.at && q.c.hum) { const f = this.mark(g, a, .20); if (f !== null) a += turn(f - a) * .75; } if (a !== null) { a = g.a0 + clamp(turn(a - g.a0), -2.05, 2.05); const d = turn(a - g.a); g.a += clamp(d, -13 * dt, 13 * dt); } g.held = !!q.fire;
      if (q.fire && g.cool <= 0) { g.cool = .165; g.kick = 1; const n = this.up.twin ? 2 : 1; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .011, e = g.a + (this.rnd() - .5) * .035, x = g.mx + cos(g.a) * .020 - sin(g.a) * o, y = g.my + sin(g.a) * .020 + cos(g.a) * o; this.S.push({ x, y, vx: cos(e) * SHOT, vy: sin(e) * SHOT, t: 0, dmg: 1, c: q.c.i, through: this.up.barb ? 1 : 0, hit: null }); } this.say('shot', { x: g.mx, y: g.my, c: q.c, a: g.a, q: g }); }
    }
    { // the bubble goes from room to room
      const q = want(B), full = this.up.glass ? 1.5 : 1; B.rest = max(0, B.rest - dt); B.max = full; if (B.rest <= 0) B.E = min(full, B.E + dt * (this.up.glass ? .19 : .13)); if (B.E <= .015 && !B.down) { B.down = true; B.rest = 1.4; if (B.k > .5) this.say('pop_', { r: B.on }); } if (B.E > .30) B.down = false; let to = null; if (q) { if (q.room !== undefined) to = q.room; else if (q.at) to = this.under(q.at); else if (hyp(q.mx, q.my) > .5) { if (!B.flick) { B.flick = true; const r = this.R[B.on].r, l = hyp(q.mx, q.my); let bv = .25; for (const o of this.R) { if (o.i === B.on) continue; const dx = o.r.x - r.x, dy = o.r.y - r.y, d = hyp(dx, dy), v = (dx * q.mx + dy * q.my) / d / l - d * .35; if (v > bv) { bv = v; to = o.i; } } } } else B.flick = false; }
      if (to !== null && to !== B.on && B.move <= 0) { B.from = B.on; B.on = to; B.move = .24; this.say('slide', { r: to }); } B.move = max(0, B.move - dt); const live = q && !B.down && B.move <= 0; B.k += ((live ? 1 : 0) - B.k) * min(1, dt * (live ? 9 : 12));
      if (q?.press && B.E > .35 && B.k > .5 && !(q.at && this.under(q.at) !== B.on && this.inside(q.at))) { B.E -= .35; B.rest = .8; this.burst(B.on); }
    }
    { // the rack of torpedoes fills by itself, but slowly
      const q = want(T); T.load = min(1, T.load + (T.dead ? 0 : dt / 8.5 * (q ? 1 : .4) * (this.up.loader ? 1.5 : 1))); if (T.load >= 1 && !T.full) this.say('loaded', { q: T }); T.full = T.load >= 1; if (q) { if (q.at) T.aim = [q.at[0], q.at[1]]; else if (hyp(q.mx, q.my) > .25) { const a = atan2(q.my, q.mx), l = .20 + .30 * min(1, hyp(q.mx, q.my)); T.aim = [T.aim[0] + (T.mx + cos(a) * l - T.aim[0]) * min(1, dt * 9), T.aim[1] + (T.my + sin(a) * l - T.aim[1]) * min(1, dt * 9)]; } }
      if (q?.press && T.load >= 1) { T.load = 0; T.out = 4 + 3 * (this.up.salvo || 0); T.next = 0; T.by = q.c.i; this.say('salvo', { x: T.mx, y: T.my }); } if (T.out > 0 && (T.next -= dt) <= 0) { T.next = .075; T.out--; const a = atan2(T.ny, T.nx) + (this.rnd() - .5) * 1.3; T.kick = 1; this.M.push({ x: T.mx + T.nx * .012, y: T.my + T.ny * .012, vx: cos(a) * .34, vy: sin(a) * .34, t: 0, f: null, aim: [T.aim[0] + (this.rnd() - .5) * .08, T.aim[1] + (this.rnd() - .5) * .08], c: T.by, id: this.ids++ }); this.say('launch', { x: T.mx, y: T.my, a }); }
    }
    { const q = want(W); W.boost = max(0, W.boost - dt); W.ready = min(1, W.ready + dt / (this.up.whale ? 2.4 : 3.6)); let tx = 0, ty = 0; if (q) { if (q.at) { const dx = q.at[0], dy = q.at[1], l = hyp(dx, dy); if (l > .06) { const k = min(1, (l - .06) / .22) / l; tx = dx * k; ty = dy * k; } } else { tx = q.mx; ty = q.my; const l = hyp(tx, ty); if (l > 1) { tx /= l; ty /= l; } if (l < .15) tx = ty = 0; } } W.tx += (tx - W.tx) * min(1, dt * 6); W.ty += (ty - W.ty) * min(1, dt * 6);
      if (q?.press && W.ready >= 1 && this.playing) { const l = hyp(W.tx, W.ty) || 1; W.ready = 0; W.boost = .42; W.bx = l > .1 ? W.tx / l : 1; W.by = l > .1 ? W.ty / l : 0; this.say('surge', { x: W.bx, y: W.by }); for (const f of this.F) loose(this, f); if (this.up.whale) for (const r of this.R) this.shove(r.i, .55, 1); } }
  }
  // the room at a place on the wall, or the nearest; and whether there is one right there
  under(p) { return this.H.who[this.H.cell(p[0], p[1])] - 1; } inside(p) { return this.H.look(this.H.D, p[0], p[1]) < .004; }
  // which way to shoot to hit somebody near this direction, or null
  mark(g, a, wide) { let best = null, bv = wide; for (const f of this.prey()) { const dx = f.x - g.mx, dy = f.y - g.my, d = hyp(dx, dy); if (d > REACH * 1.15) continue; const l = this.lead(g, f), e = abs(turn(l - a)) + d * .06; if (e < bv && this.H.clear(g.mx, g.my, dx / d, dy / d, d) >= d - f.r - .012) { bv = e; best = l; } } return best; }
  lead(g, f) { const t = hyp(f.x - g.mx, f.y - g.my) / SHOT; return atan2(f.y + (f.vx === undefined ? 0 : (f.vy - this.V[1]) * t) - g.my, f.x + (f.vx === undefined ? 0 : (f.vx - this.V[0]) * t) - g.mx); }
  // whatever can be shot at
  prey() { return this.boss ? [...this.F, ...this.boss.prey()] : this.F; }
  // throw everybody back from a room
  shove(i, v, hurt) { const r = this.R[i].r; for (const f of this.F) { const p = this.edge(r, f.x, f.y); if (p.d > .17) continue; const k = 1 - p.d / .17; f.vx += p.p[2] * v * (.5 + k); f.vy += p.p[3] * v * (.5 + k); f.dizzy = 1.1; loose(this, f, v); f.flip = 3; if (hurt) this.hurt(f, hurt, f.x, f.y, -1); } }
  burst(i) { this.say('burst_', { r: i }); this.shove(i, .62, 2); for (const o of this.O) if (this.edge(this.R[i].r, o.x, o.y).d < .15) o.gone = true; this.boss?.shoved?.(i); }
  // the nearest place on the outline of a room
  edge(r, x, y) { let b = 1e9, j = 0; const P = r.P; for (let i = 0; i < P.length; i += 3) { const d = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2; if (d < b) { b = d; j = i; } } for (let i = j - 2; i <= j + 2; i++) { const k = (i + P.length) % P.length, d = (P[k][0] - x) ** 2 + (P[k][1] - y) ** 2; if (d < b) { b = d; j = k; } } return { d: sqrt(b), i: j, p: P[j] }; }

  // ---- the ship goes through the sea
  sail(dt) {
    const { P, V, H, helm: W } = this, v0 = [V[0], V[1]]; let ax = W.tx * .46, ay = W.ty * .42; if (W.boost > 0) { ax += W.bx * 1.9; ay += W.by * 1.6; } if (!this.playing || this.state === 'sink') { ax = ay = 0; } V[0] += (ax - V[0] * 1.25) * dt; V[1] += (ay - V[1] * 1.35) * dt; if (this.state === 'sink') V[1] += (1.15 * sin(PI * clamp(this.st / 5)) - V[1]) * min(1, dt * 3); if (this.boss) { V[0] *= exp(-dt * 5); V[1] *= exp(-dt * 5); } P[0] += V[0] * dt; P[1] += V[1] * dt; if (P[1] < -.9) { P[1] = -.9; V[1] = max(0, V[1]); }
    if (this.playing && this.state !== 'sink') {
      // it must not touch the ground, or anything that stands on it
      const near = this.G.filter(g => g.x - P[0] > this.box[0] - .25 && g.x - P[0] < this.box[2] + .25); for (const p of this.pts) { const X = P[0] + p[0], Y = P[1] + p[1], d = Y - this.ground(X); if (d > 0) { P[1] -= d; if (V[1] > .10) this.knock(p, V[1]); V[1] = min(V[1], -.02); } for (const g of near) { const cy = max(Y, g.top + g.r), rr = g.r * (1 + .5 * clamp((Y - g.top) / .6)), dx = X - g.x, dy = Y - cy, l = hyp(dx, dy), e = l - rr; if (e < 0) { const nx = l > 1e-4 ? dx / l : 0, ny = l > 1e-4 ? dy / l : -1, k = Y < g.top + g.r * 2 ? .6 : 0, n = hyp(nx, ny - k), ux = nx / n, uy = (ny - k) / n; P[0] -= ux * e; P[1] -= uy * e; const v = V[0] * ux + V[1] * uy; if (v < 0) { if (v < -.13) this.knock(p, -v); V[0] -= ux * v * 1.45; V[1] -= uy * v * 1.45; } } } }
      for (const b of this.B) { b.hot = max(0, b.hot - dt * 5); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.vx *= exp(-dt * .2); b.vy *= exp(-dt * .2); const [x, y] = this.on(b.x, b.y); if (abs(x) > this.asp / 2 + .1 || abs(y) > .6) continue; const d = H.look(H.D, x, y) - b.r; if (d < 0) { const [nx, ny] = H.slope(H.D, x, y), v = (b.vx - V[0]) * nx + (b.vy - V[1]) * ny; b.x -= nx * d * .6; b.y -= ny * d * .6; P[0] += nx * d * .4; P[1] += ny * d * .4; if (v < 0) { if (v < -.12) this.knock([x - nx * b.r, y - ny * b.r, nx, ny, H.who[H.cell(x, y)] - 1], -v); b.vx -= nx * v * 1.1; b.vy -= ny * v * 1.1; b.va += (nx * V[1] - ny * V[0]) * 6; V[0] += nx * v * .5; V[1] += ny * v * .5; } } } this.B = this.B.filter(b => b.hp > 0);
    }
    this.A[0] += ((V[0] - v0[0]) / (dt || 1) - this.A[0]) * min(1, dt * 8); this.A[1] += ((V[1] - v0[1]) / (dt || 1) - this.A[1]) * min(1, dt * 8); this.surge = max(0, this.surge - dt);
  }
  knock(p, v) { if (this.t - (this.kn || -9) < .5) return; this.kn = this.t; this.say('knock', { x: p[0], y: p[1], v, r: p[4] }); if (v > .16) this.harm(p[4], p[0], p[1]); }

  // ---- harm to the ship, and what comes of it
  level(R) { const b = R.r.box; return b[3] - (b[3] - b[1]) * R.w * 1.02 + (R.w < .005 ? 9 : 0); }
  // n leaks in a room, as near to a place as somebody can get at them. False if the bubble took it
  harm(i, x, y, n = 1, cost = .12) {
    const R = this.R[i]; if (!R) return true; const B = this.bub; if (B.k > .5 && B.on === i && B.E > .02) { B.E = max(0, B.E - cost * n); B.rest = .7; B.hit = this.t; B.at = [x, y]; this.say('ward', { x, y, r: i }); return false; }
    R.shake = 1; R.hurt = 1; for (let k = 0; k < n; k++) { if (R.cracks.length > 4) break; const P = R.r.P; let j = null, b = 9; for (const q of R.r.leaky) { const p = P[q[0]], v = hyp(p[0] - x, p[1] - y); if (v < b && !R.cracks.some(c => hyp(c.x - p[0], c.y - p[1]) < .034)) { b = v; j = q; } } if (!j) break; const p = P[j[0]], c = { id: this.ids++, x: p[0], y: p[1], nx: p[2], ny: p[3], sx: j[1], sy: j[2], r: i, k: 0, fix: 0, F: null }; R.cracks.push(c); this.say('crack', { x: c.x, y: c.y, r: i, c }); } return true;
  }
  flood(dt) {
    const pump = (this.up.pumps ? 2 : 1) * (this.gentle ? 1.5 : 1); for (const R of this.R) { R.shake = max(0, R.shake - dt * 3); R.hurt = max(0, R.hurt - dt); R.jam = max(0, R.jam - dt); const size = clamp(.032 / R.r.area, .55, 1.5); let q = 0; for (const c of R.cracks) { c.k = min(1, c.k + dt * 3); let n = 0; for (const m of this.C) if (m.fix === c && m.stun <= 0) n++; if (n) { c.fix += dt / PATCH * (.6 + .4 * n) * (this.up.putty ? 2 : 1); if (c.fix >= 1) { c.done = true; this.say('patch', { x: c.x, y: c.y, r: R.i }); } } else c.fix = max(0, c.fix - dt * .3); q += c.k * (1 - .6 * c.fix); } R.cracks = R.cracks.filter(c => !c.done); const was = R.w; if (this.playing) R.w += dt * size * (q * .030 * (this.gentle ? .7 : 1) - (q ? .016 : .034) * pump); for (const o of R.links) { const O = this.R[o]; if (O.w > DROWNED && R.w < DROWNED && this.playing) R.w += dt * .011 * size; } R.w = clamp(R.w); if (was < DROWNED && R.w >= DROWNED) this.say('drown', { r: R.i, x: R.r.x, y: R.r.y }); if (was >= DROWNED && R.w < DROWNED) this.say('dry', { r: R.i, x: R.r.x, y: R.r.y }); } for (const t of this.T) t.zap = max(0, t.zap - dt);
    // the air that is left in the whole ship. Without it nothing holds her up
    // Half of her full, and she is going down: from there on there is half a minute to pump a room out
    const hold = clamp(1 - this.R.reduce((s, r) => s + r.w, 0) / this.R.length / SINKS), sinks = this.playing && hold < .30; if (sinks && !this.sinks && (this.told ?? -99) < this.t - 14) { this.told = this.t; this.say('sinks'); } this.sinks = sinks; this.down = clamp(this.down + dt * (sinks ? 1 / (this.gentle ? 48 : 32) : -1 / 9)); this.air = hold * (1 - this.down); if (this.playing && (this.air <= 0 || this.down >= 1)) { this.state = 'over'; this.st = 0; this.boss = null; this.say('over', { light: this.light, d: this.depth }); }
  }

  // ---- creatures
  add(kind, sea, o = {}) { const K = KIND[kind], n = this.rnd(), [x, y] = this.on(...sea), f = { id: this.ids++, kind, x, y, vx: 0, vy: 0, a: 0, r: K.r * (.92 + .16 * n), hp: K.hp * (1 + .10 * max(0, this.depth - 2)), t: 0, st: 'come', w: 0, k: 0, hot: 0, dizzy: 0, seed: n, n: 0, ...o }; f.top = f.hp; this.F.push(f); return f; }
  // somebody comes in from outside the light, mostly from ahead
  enter(kind, n = 1, o = {}) { const r = this.rnd, [x0, y0, x1, y1] = this.H.view, fx = clamp(this.V[0] / .3, -1, 1), a = r() < .6 && abs(fx) > .3 ? (fx > 0 ? 0 : PI) + (r() - .5) * 1.5 : r() * 6.283, X = clamp(cos(a) * 1.6 * (x1 - x0) / 2, -(x1 - x0) / 2 - .07, (x1 - x0) / 2 + .07) + (x0 + x1) / 2, Y = clamp(sin(a) * 1.6 * (y1 - y0) / 2, -(y1 - y0) / 2 - .07, (y1 - y0) / 2 + .07) + (y0 + y1) / 2, L = []; for (let i = 0; i < n; i++) L.push(this.add(kind, [this.P[0] + X + (r() - .5) * .10 * sqrt(n), this.P[1] + Y + (r() - .5) * .10 * sqrt(n)], o)); return L; }
  hurt(f, d, x, y, by) { if (f.boss) return f.boss.hurt(f, d, x, y, by); if (f.kind === 'borer' && !(f.flip > 0)) d *= .45; f.hp -= d; f.hot = 1; if (f.hp <= 0) this.kill(f, by); else this.say('hit', { x, y, f, d }); return f.hp <= 0; }
  kill(f, by = -1) {
    if (f.dead) return; f.dead = true; f.hp = 0; const K = KIND[f.kind]; this.kills++; this.light += K.light; if (f.kind === 'urchin') return this.boom(f); this.say('kill', { x: f.x, y: f.y, f, by }); for (let i = 0; i < min(7, 1 + K.light / 3 | 0) && this.L.length < 60; i++) this.L.push({ x: f.x + (this.rnd() - .5) * .03, y: f.y + (this.rnd() - .5) * .03, vx: (this.rnd() - .5) * .16, vy: (this.rnd() - .5) * .16, t: 0, s: this.rnd() }); if (f.kind === 'jelly' && !f.small && this.playing) for (const s of [-1, 1]) this.F.push({ ...f, id: this.ids++, dead: false, small: true, hp: 1, top: 1, r: f.r * .58, x: f.x + s * .03, vx: s * .14, k: .3, seed: (f.seed * 7 + s) % 1 });
  }
  boom(f) { this.say('boom', { x: f.x, y: f.y }); for (const o of [...this.F]) if (o !== f && !o.dead && hyp(o.x - f.x, o.y - f.y) < .125 + o.r) { this.hurt(o, 5, o.x, o.y, -1); o.vx += (o.x - f.x) * 3; o.vy += (o.y - f.y) * 3; } this.boss?.boom?.(f.x, f.y); const H = this.H, d = H.look(H.D, f.x, f.y); if (d < .052) { const i = H.who[H.cell(f.x, f.y)] - 1, e = this.edge(this.R[i].r, f.x, f.y); this.harm(i, e.p[0], e.p[1], d < .03 ? 2 : 1, .13); } }

  // ---- what flies: harpoons, spit, torpedoes, and the light that is left behind
  fly(dt) {
    const { H, V } = this, all = this.prey(), out = (x, y) => abs(x) > this.asp / 2 + .16 || abs(y) > .66;
    for (const s of this.S) { s.t += dt; const n = 3; for (let k = 0; k < n && !s.gone; k++) { s.x += s.vx * dt / n; s.y += s.vy * dt / n; if (H.look(H.block, s.x, s.y) < 0 && s.t > .02) { s.gone = true; this.say('clink', { x: s.x, y: s.y }); break; } for (const o of this.O) if (!o.mine && !o.gone && hyp(o.x - s.x, o.y - s.y) < .021) { o.gone = s.gone = true; this.say('puff', { x: o.x, y: o.y }); break; } if (s.gone) break; for (const f of all) { if (f.dead || f === s.hit) continue; const d = f.tail ? min(hyp(f.x - s.x, f.y - s.y) - f.r, near(f.tail, s.x, s.y) - f.r * .8) : hyp(f.x - s.x, f.y - s.y) - f.r; if (d < .008) { this.hurt(f, s.dmg, s.x, s.y, s.c); if (s.through-- > 0) s.hit = f; else { s.gone = true; break; } } } for (const b of this.B) { const [x, y] = this.on(b.x, b.y); if (!s.gone && hyp(x - s.x, y - s.y) < b.r) { s.gone = true; b.hp--; b.hot = 1; b.vx += s.vx * .02; b.vy += s.vy * .02; this.say(b.hp > 0 ? 'chip' : 'crumble', { x: b.hp > 0 ? s.x : x, y: b.hp > 0 ? s.y : y, r: b.r }); } } } if (s.t > REACH / SHOT * 1.35 || out(s.x, s.y)) s.gone = true; } this.S = this.S.filter(s => !s.gone);
    const B = this.bub; for (const o of this.O) { o.t += dt; o.x += (o.vx - V[0]) * dt; o.y += (o.vy - V[1]) * dt; if (o.mine) { for (const f of all) if (!f.dead && hyp(f.x - o.x, f.y - o.y) < f.r + .016) { this.hurt(f, this.up.mirror ? 9 : 3, o.x, o.y, B.who); o.gone = true; break; } } else { const d = H.look(H.D, o.x, o.y); if (d < .034 && B.k > .5 && B.E > .02 && H.who[H.cell(o.x, o.y)] - 1 === B.on) { const [nx, ny] = H.slope(H.D, o.x, o.y), v = o.vx * nx + o.vy * ny; if (v < 0) { o.vx -= 2 * nx * v; o.vy -= 2 * ny * v; o.vx *= 1.7; o.vy *= 1.7; o.mine = true; o.t = 0; this.harm(B.on, o.x, o.y, 1, .10); this.say('mirror', { x: o.x, y: o.y }); } } else if (d < .005) { o.gone = true; this.harm(H.who[H.cell(o.x, o.y)] - 1, o.x, o.y, 1); this.say('splat', { x: o.x, y: o.y }); } else if (H.look(H.block, o.x, o.y) < -.002 && o.t > .15) { o.gone = true; this.say('puff', { x: o.x, y: o.y }); } } if (o.t > 5 || out(o.x, o.y)) o.gone = true; } this.O = this.O.filter(o => !o.gone);
    for (const m of this.M) { m.t += dt; if (m.t > .18 && (!m.f || m.f.dead || m.f.hp <= 0)) { let b = null, bv = 1e9; for (const f of all) { if (f.dead) continue; const n = this.M.filter(o => o !== m && o.f === f).length, v = hyp(f.x - m.aim[0], f.y - m.aim[1]) + .35 * hyp(f.x - m.x, f.y - m.y) + .10 * max(0, n * 6 - f.hp) - .012 * min(12, f.hp); if (v < bv && !out(f.x, f.y)) { bv = v; b = f; } } m.f = b; } const g = m.f ? [m.f.x, m.f.y] : m.aim, a = atan2(m.vy, m.vx); let w = atan2(g[1] - m.y, g[0] - m.x); const d = H.look(H.block, m.x, m.y); if (d < .035) { const [nx, ny] = H.slope(H.block, m.x, m.y), k = clamp(1 - d / .035); w = atan2(sin(w) + ny * k * 2.2, cos(w) + nx * k * 2.2); } const b = a + clamp(turn(w - a), -7.5 * dt, 7.5 * dt), v = min(.86, .30 + m.t * .75); m.vx = cos(b) * v; m.vy = sin(b) * v; m.x += m.vx * dt; m.y += m.vy * dt; const f = m.f && hyp(m.f.x - m.x, m.f.y - m.y) < m.f.r + .014; if (f || d < -.004 || m.t > 3.2 || (!m.f && hyp(m.aim[0] - m.x, m.aim[1] - m.y) < .02)) { m.gone = true; this.say('blast', { x: m.x, y: m.y }); for (const o of all) if (!o.dead && hyp(o.x - m.x, o.y - m.y) < o.r + .050) this.hurt(o, o === m.f ? 6 : 3, m.x, m.y, m.c); for (const q of this.B) { const [x, y] = this.on(q.x, q.y); if (hyp(x - m.x, y - m.y) < q.r + .04) { q.hp -= 5; q.hot = 1; if (q.hp <= 0) this.say('crumble', { x, y, r: q.r }); } } for (const o of this.O) if (!o.mine && hyp(o.x - m.x, o.y - m.y) < .06) o.gone = true; } } this.M = this.M.filter(m => !m.gone);
    for (const l of this.L) { l.t += dt; const d = H.look(H.D, l.x, l.y), [nx, ny] = H.slope(H.D, l.x, l.y), k = l.t > .5 ? clamp(1.25 - d * 2.4) * .55 : 0; l.vx += (-nx * k - l.vx) * min(1, dt * 2.2); l.vy += (-ny * k - l.vy) * min(1, dt * 2.2); l.x += (l.vx - V[0] * .4) * dt; l.y += (l.vy - V[1] * .4) * dt; if (d < .006) { l.gone = true; const R = this.R[H.who[H.cell(l.x, l.y)] - 1]; this.light++; R.w = max(0, R.w - .030); this.say('pearl', { x: l.x, y: l.y, r: R.i }); } if (l.t > 14 || out(l.x, l.y)) l.gone = true; } this.L = this.L.filter(l => !l.gone);
  }

  // ---- how a dive goes
  get lamp() { return this.lamps[this.at] || null; } get berth() { const l = this.lamp; return l ? [l.X, l.Y] : [this.P[0], this.P[1]]; }
  heal(k) { for (const R of this.R) { R.w = max(0, R.w - k); R.cracks = []; R.jam = 0; } }
  direct(dt) {
    const S = this.state, d = this.depth, n = this.people; if (S === 'dive') { if (this.st > 3.2) { this.state = 'go'; this.st = 0; } return; }
    if (S === 'go') {
      const L = this.lamp, [x, y] = this.on(L.x, L.y), e = abs(x) < this.asp / 2 && abs(y) < .5 ? this.H.look(this.H.D, x, y) : 9, close = e < .19; this.near = close;
      // the sonar: the nearer the lamp, the quicker it calls
      if ((this.sonar = (this.sonar ?? 1) - dt) < 0) { const l = hyp(x, y); this.sonar = clamp(l * .75, .8, 3.0); if (!close) this.say('ping', { x: x / (l || 1), y: y / (l || 1), far: l }); }
      if (close) { if (!L.t) this.say('kindle', { L }); L.t = 1; L.k += dt / (this.gentle ? 7 : 9); } else L.k = max(0, L.k - dt * .02);
      if (L.k >= 1 && !L.on) { L.on = true; this.lit++; this.light += 25 * d; this.heal(.5); this.quiet = 3; this.say('lit', { L, x, y }); for (const f of this.F) if (hyp(f.x - x, f.y - y) < .7) { this.hurt(f, 4, f.x, f.y, -1); f.dizzy = 2; } this.at++; this.near = false; if (this.at >= this.lamps.length) { if (d % 3 === 0) { this.state = 'hush'; this.st = 0; this.say('hush'); } else this.gift(); } return; }
      this.brood(dt, close ? 1.45 : 1, n); return;
    }
    if (S === 'hush') { for (const f of this.F) f.flee = true; if (this.st > 3.5) { this.boss = new Kraken(this); this.state = 'boss'; this.st = 0; this.say('boss'); } return; }
    if (S === 'boss') { if (this.boss.done) { this.light += 200 * d / 3; this.heal(1); this.boss = null; this.say('won'); this.gift(); } else if (this.st > 12) this.brood(dt, .30, n); return; }
    if (S === 'gift') { for (const f of this.F) f.flee = true; if (this.st > 1.2) { const c = this.C.find(c => c.hum); let i = -1; for (const c of this.C) { const q = c.hum && this.hands.get(c.i); if (!q) continue; if (q.at) { const k = this.offer.findIndex(o => abs(q.at[0] - o.x) < o.w * .55 && abs(q.at[1] - o.y) < o.h * .6); if (k >= 0) this.pickAt = k; if (q.press && k >= 0) i = k; } else { if (abs(q.mx) > .6) { if (!c.lean) { c.lean = true; this.pickAt = clamp(this.pickAt + sign(q.mx), 0, this.offer.length - 1); this.say('tick'); } } else c.lean = false; if (q.press) i = this.pickAt; } } if (!c && this.st > 2.5 || this.st > 22) i = floor(this.rnd() * this.offer.length); if (i >= 0) { const o = this.offer[i]; this.up[o.k] = (this.up[o.k] || 0) + 1; this.say('take', { o }); this.state = 'sink'; this.st = 0; } } return; }
    if (S === 'sink') { this.offer = null; if (this.st > 5) this.start(d + 1); }
  }
  gift() { this.state = 'gift'; this.st = 0; const L = Object.keys(GIFTS).filter(k => !this.up[k] || (k === 'salvo' && this.up[k] < 3)), O = []; while (O.length < 3 && L.length) O.push(L.splice(floor(this.rnd() * L.length), 1)[0]); if (!O.length) { this.state = 'sink'; return; } const A = this.H.A, w = .30, h = .15; this.offer = O.map((k, i) => { const x = (i - (O.length - 1) / 2) * min(.44, this.asp * .27); return { k, x, y: 0, w, h, name: GIFTS[k][0], says: GIFTS[k][1] }; }); void A; this.pickAt = 1; this.say('gift'); }
  // who comes, and when. Never more than the ship can deal with, but never nobody for long
  brood(dt, much, n) {
    // the sea leans harder on a crew that has it easy, on this wall and with these people, and lets go of one that is in trouble
    this.lean = clamp(this.lean + dt * (this.air > .93 ? .0065 : this.air < .72 ? -.026 : 0), .62, 1.7);
    if ((this.quiet -= dt) > 0) return; const d = this.depth, now = this.F.reduce((s, f) => s + (f.kind === 'urchin' ? .25 : KIND[f.kind].worth * (f.small ? .3 : 1)) * (hyp(f.x, f.y) < 1.3 ? 1 : 0), 0), cap = (2.2 + 1.55 * d + .20 * d * d) * much * this.lean * (.55 + .45 * this.air) * (1 + .16 * max(0, n - 1)) * (this.gentle ? .6 : 1); if (now >= cap) return; const r = this.rnd, L = [['pin', 3]]; if (d > 0) L.push(['jelly', 1.2]); if (d > 1) L.push(['spit', 2.4]); if (d > 2) L.push(['eel', .9]); if (d > 3) L.push(['borer', 1.3]); if (d > 4) L.push(['angler', .8]); L.push(['urchin', .7]);
    const free = L.filter(([k]) => !({ eel: 1, angler: 1, jelly: 3, borer: 3 }[k] <= this.F.filter(f => f.kind === k && !f.small).length)); let q = r() * free.reduce((s, l) => s + l[1], 0), k = 'pin'; for (const l of free) if ((q -= l[1]) < 0) { k = l[0]; break; } this.enter(k, k === 'pin' ? 4 + (r() * 3 | 0) + min(3, d >> 1) : k === 'urchin' ? 2 : 1, k === 'pin' ? { school: { dir: r() < .5 ? -1 : 1 } } : {}); this.quiet = (k === 'pin' ? 2.2 : 1.7) * (.7 + r() * .7) * max(.55, 1.15 - .08 * d) / sqrt(much);
  }
}
const NONE = { mx: 0, my: 0, fire: false, press: false, leave: false, at: null, go: null };
export const near = (P, x, y) => { let b = 9; for (let i = 0; i < P.length; i += 2) { const d = hyp(P[i][0] - x, P[i][1] - y); if (d < b) b = d; } return b; };
