// The game on the table: a steel ball, flippers, and what happens when they meet the wall.
import { R, LONG, BASE, TIP, REST, UP, RIM, APRON, FILL, SLING, POP, REAL, dice, smooth } from './table.js';
export { R, LONG, BASE, TIP, REST, UP };
// the flippers at the bottom, and the smaller pairs in every other place on the wall. Even ones are left, odd ones right
const pairs = T => [{ fx: T.fx, fy: T.fy, px: T.px, k: T.k }, ...(T.perch || [])].flatMap((p, j) => [1, -1].map((s, i) => ({ i: j * 2 + i, s, k: p.k, x: p.fx - s * p.px, y: p.fy, a: REST, w: 0, down: false, was: false })));
const CELLS = 1 / 144, DT = 1 / 480, FALL = 1.02, FAST = 3.2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;

export class Play {
  constructor(T, { seed = 1 } = {}) { this.T = T; this.rnd = dice(seed); this.t = 0; this.acc = 0; this.balls = []; this.ev = []; this.steep = 1; this.long = LONG; this.flips = pairs(T); this.hop = null; }
  say(k, o) { this.ev.push({ k, t: this.t, ...o }); }
  add(x, y, vx = 0, vy = 0) { const b = { x, y, vx, vy, t: 0, sit: 0, cool: 0, last: -1, tail: [], id: this.ids = (this.ids || 0) + 1 }; this.balls.push(b); return b; }
  step(dt) { this.acc += Math.min(dt, .05); while (this.acc >= DT) { this.acc -= DT; this.tick(); } }
  tick() {
    this.t += DT; let loud = 0; if (this.flips.length > 2 && this.balls.length) { let m = 9; for (const f of this.flips) for (const b of this.balls) { const d = Math.hypot(b.x - f.x, b.y - f.y); if (d < m) { m = d; loud = f.i >> 1; } } }
    for (const f of this.flips) { if (f.down !== f.was) { f.was = f.down; if (f.i >> 1 === loud) this.say('flip', { i: f.i, on: f.down, x: f.x }); } if (f.down) f.w = f.a > UP ? Math.max(-25, f.w - 2700 * DT) : 0; else f.w = f.a < REST ? Math.min(14, f.w + 900 * DT) : 0; f.a += f.w * DT; if (f.a < UP) { f.a = UP; f.w = 0; } if (f.a > REST) { f.a = REST; f.w = 0; } }
    for (const b of this.balls) if (!b.held) this.move(b); this.meet(); for (let i = this.balls.length; i--;) if (this.balls[i].out) this.balls.splice(i, 1);
  }
  move(b) {
    if (b.lift) return this.raise(b); const T = this.T; b.t += DT; b.cool -= DT; b.vy += FALL * this.steep * DT; const v = Math.hypot(b.vx, b.vy); if (v > FAST) { b.vx *= FAST / v; b.vy *= FAST / v; } const c = 1 - .055 * DT; b.vx *= c; b.vy *= c; b.x += b.vx * DT; b.y += b.vy * DT; let touch = false;
    for (const f of this.flips) this.bat(b, f);
    const d = T.at(b.x, b.y); if (d < R) {
      touch = true; const [nx, ny] = T.normal(b.x, b.y), q = R - d; b.x += nx * q; b.y += ny * q; const vn = b.vx * nx + b.vy * ny, tag = T.what[T.idx(b.x - nx * R * 1.15, b.y - ny * R * 1.15)]; if (vn < 0) { const hard = -vn > .14; let out = -vn * (tag === APRON ? .26 : tag === RIM ? .46 : .55); if (tag >= REAL && hard && b.cool <= 0) { if (!(b.deep > 1.6 && T.zone?.[T.idx(b.x, b.y)] === 1)) out = Math.max(out, .42 + .22 * -vn); b.cool = .05; this.touch(b, tag - REAL, nx, ny, -vn); } else if (tag === POP && b.cool <= 0) { out = 1.12 + .1 * -vn; b.cool = .06; let k = 0, m = 9; T.pops.forEach((p, i) => { const q = Math.hypot(p.x - b.x, p.y - b.y); if (q < m) { m = q; k = i; } }); T.pops[k].t = this.t; this.say('pop', { i: k, x: b.x - nx * R, y: b.y - ny * R, nx, ny, v: -vn }); } else if (tag === SLING && b.cool <= 0 && hard) { out = 1.0 + .15 * -vn; b.cool = .06; const k = T.slings.findIndex(q => Math.sign(b.x - T.fx) === q.s); if (k >= 0) T.slings[k].t = this.t; this.say('sling', { i: k, x: b.x - nx * R, y: b.y - ny * R, nx, ny, v: -vn }); } else if (hard) this.say('knock', { x: b.x - nx * R, y: b.y - ny * R, v: -vn, tag }); if (!hard) out = -vn * .2; const k = hard ? .985 : 1 - .18 * DT; const tx = -ny, ty = nx, vt = (b.vx * tx + b.vy * ty) * k; b.vx = tx * vt + nx * out; b.vy = ty * vt + ny * out; }
      // nothing ever lies still on the wall: what is under it gives it a push, towards the flippers
      const pent = T.zone && T.zone[T.idx(b.x, b.y)]; if (pent) { if (Math.hypot(b.vx, b.vy) < .17) b.rest = (b.rest || 0) + DT; } else if (Math.hypot(b.vx, b.vy) < .09) { b.sit += DT; if (b.sit > (tag === APRON ? .5 : .09)) { b.sit = 0; const w = this.way(b), m = w ? w[0] : 0; b.vx += (Math.abs(m) > .15 ? Math.sign(m) : this.rnd() < .5 ? -1 : 1) * (.16 + .14 * this.rnd()) + nx * .3; b.vy += -.30 - .12 * this.rnd() + Math.min(0, ny) * .06; this.say('hop', { x: b.x, y: b.y, tag }); } } else b.sit = Math.max(0, b.sit - DT * 2);
    }
    // where it can't roll out by itself, the edges of things take it
    if (T.next) { const at = T.zone[T.idx(b.x, b.y)]; if (at) { b.deep = (b.deep || 0) + DT; if (b.rest > .32 || b.deep > (at > 1 ? 45 : 4)) this.settled(b); } else { b.rest = 0; b.deep = Math.max(0, (b.deep || 0) - DT * 3); } }
    if (b.y > T.fy + .012 + .054 * T.k && b.y < T.fy + .2 && Math.abs(b.x - T.fx) < T.px) { b.out = true; this.say('drain', { x: b.x, y: b.y, id: b.id }); }
  }
  way(b) { return this.T.way(b.x, b.y); }
  settled(b) { this.carry(b); }
  // between which of the small flippers it fell, if it did
  fell(b) { return (this.T.perch || []).find(p => Math.abs(b.x - p.fx) < p.px && b.y > p.fy + .02 && b.y < p.floor + .02) || null; }
  // up on an edge and away: along the outlines of the real things to where it falls back into play
  carry(b) { const P = this.T.route(b.x, b.y); b.rest = b.deep = 0; if (!P || P.length < 3) { b.vx += (this.rnd() - .5) * .8; b.vy -= .9; return; } this.climb(b, P, .25, 'lift'); }
  climb(b, P, v, why, o = {}) { b.lift = { P, i: 0, at: 0, v, why, len: P[P.length - 1][2], ...o }; b.sit = 0; this.say(why, { x: b.x, y: b.y, len: b.lift.len, id: o.t?.id }); }
  raise(b) {
    const r = b.lift, P = r.P; b.t += DT; r.v += ((r.why === 'lift' ? 1.25 : 1.7) - r.v) * 3.5 * DT; r.at += r.v * DT; while (r.i < P.length - 2 && P[r.i + 1][2] < r.at) r.i++; const p = P[r.i], q = P[r.i + 1], l = q[2] - p[2] || 1e-6, f = clamp((r.at - p[2]) / l, 0, 1), tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; b.x = mix(p[0], q[0], f); b.y = mix(p[1], q[1], f); b.vx = tx * r.v; b.vy = ty * r.v;
    if (r.at < r.len) return; b.lift = null; b.cool = .12; const [nx, ny] = this.T.normal(b.x, b.y), k = r.why === 'lift' ? .55 : 1; b.vx = tx * r.v * .55 * k + nx * .42; b.vy = ty * r.v * .55 * k + ny * .30 - .10; b.from = null; if (r.why === 'lift') { const e = (this.T.exits || []).find(e => Math.hypot(e.x - b.x, e.y - b.y) < .012); if (e) { b.vx = e.vx; b.vy = e.vy; } } this.say('off', { x: b.x, y: b.y }); r.end?.();
  }
  // a flipper is a tapered bar that swings; what it gives the ball depends on where along it they meet, and on how fast it is moving then
  bat(b, f) {
    const c = Math.cos(f.a) * f.s, s = Math.sin(f.a), L = this.long * f.k, rx = b.x - f.x, ry = b.y - f.y, t = clamp((rx * c + ry * s) / L, 0, 1), px = c * L * t, py = s * L * t, dx = rx - px, dy = ry - py, D = Math.hypot(dx, dy) || 1e-6, r = mix(BASE, TIP, t) * (.4 + .6 * f.k), gap = D - r - R; if (gap >= 0) return false; const nx = dx / D, ny = dy / D; b.x -= nx * gap; b.y -= ny * gap;
    const cx = px + nx * r, cy = py + ny * r, sx = f.w * f.s * -cy, sy = f.w * f.s * cx, ux = b.vx - sx, uy = b.vy - sy, vn = ux * nx + uy * ny; if (vn < 0) { const e = f.w < -4 ? .32 : -vn > .12 ? .40 : 0, j = -(1 + e) * vn; b.vx += nx * j; b.vy += ny * j; if (-vn > .12) { this.say('bat', { i: f.i, x: b.x, y: b.y, v: -vn, live: f.w < -4 }); if (f.w < -4) b.from = f.i; } const tx = -ny, ty = nx, vt = ux * tx + uy * ty; b.vx -= tx * vt * .01; b.vy -= ty * vt * .01; } b.sit = 0; return true;
  }
  // two balls
  meet() { const B = this.balls; for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) { const a = B[i], b = B[j]; if (a.held || b.held || a.lift || b.lift || a.ride || b.ride) continue; const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d >= R * 2 || !d) continue; const nx = dx / d, ny = dy / d, q = (R * 2 - d) / 2; a.x += nx * q; a.y += ny * q; b.x -= nx * q; b.y -= ny * q; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v < 0) { const k = -v * .95; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k; this.say('clack', { x: a.x, y: a.y, v: -v }); } } }
  // for trying a table out: every fifth hit on a thing is a ride
  touch(b, id, nx, ny, v) { this.say('hit', { id, x: b.x - nx * R, y: b.y - ny * R, nx, ny, v }); const t = this.T.things[id], H = this.hitn ||= []; if (t?.n && (H[id] = (H[id] || 0) + 1) % 5 === 0 && v > .3) this.mount(b, t, nx, ny); }
  ridden() {}
  // the way over a thing from where the ball is, if there is somewhere to be on the other side
  door(b, t, nx, ny) { const G = this.T.part; let at = -1; for (let e = 0; e < 7 && at < 0; e++) at = G?.[this.T.idx(b.x + nx * e * CELLS, b.y + ny * e * CELLS)] ?? -1; return t.doors?.find(d => d.from === at) || null; }
  // Up on the outline of a thing: round it, if it stands alone; over it, if there is a room behind; or along it to its end
  mount(b, t, nx, ny) {
    const T = this.T, x = b.x - nx * R, y = b.y - ny * R; let k = -1, at = 0, m = .03; T.walks.forEach((l, i) => l.P.forEach((p, j) => { if (l.tag[j] !== t.id) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; at = j; k = i; } })); if (k < 0) return false;
    const W = T.walks[k], P = W.P, n = P.length, q = P[(at + 2) % n], tx = q[0] - P[at][0], ty = q[1] - P[at][1], dir = b.vx * tx + b.vy * ty < 0 ? -1 : 1, v = clamp(Math.hypot(b.vx, b.vy), .9, 2), door = this.door(b, t, nx, ny), out = R - .002, on = i => { const p = P[(i % n + n) % n]; return [p[0] + p[2] * out, p[1] + p[3] * out]; }; t.used = this.t;
    const go = (L, o) => { t.hot = false; this.climb(b, smooth([[b.x, b.y], ...L], 5), v, 'ride', { t, end: () => this.ridden(t), ...o }); return true; };
    if (door && T.walks[door.walk] === W) { let d = door.at - at; if (W.shut) { if (d > n / 2) d -= n; if (d < -n / 2) d += n; } const s = Math.sign(d) || dir, L = []; for (let i = 0; i <= Math.abs(d); i++) L.push(on(at + i * s)); const p = P[door.at]; for (let u = 0; u < door.deep; u += .008) L.push([p[0] - p[2] * u, p[1] - p[3] * u]); L.push([p[0] - p[2] * door.deep, p[1] - p[3] * door.deep]); return go(L); }
    if (t.ride === k && this.round) return this.round(b, t, W, at, dir, v, x, y);
    const L = []; for (let i = 0; i < 90; i++) { let j = at + i * dir; if (W.shut) j = (j + n * 2) % n; else if (j < 0 || j >= n) break; if (i > 12 && W.tag[j] !== t.id) break; L.push(on(j)); } return L.length > 6 ? go(L) : false;
  }
}

// The whole game. Every real thing on the wall wears a string of bulbs. Hit it and the bulbs near the ball light up; when half of them burn, the next good hit takes the ball for a ride round it, and that lights the rest.
export const BALLS = 3;
export class Carom extends Play {
  constructor(T, o = {}) { super(T, o); this.men = new Map(); this.rule = 'together'; this.gentle = false; this.state = 'idle'; this.level = 1; this.st = 0; this.hold = new Map(); this.wipe(); this.team = this.fresh(); this.now = null; this.since = 0; }
  fresh() { return { score: 0, left: BALLS, mult: 1, best: 0 }; }
  // the table as it was dealt, with everything dark
  wipe() { const T = this.T; for (const b of T.bulbs) { b.on = 0; b.t = -9; } for (const t of T.things) { t.on = 0; t.done = false; t.t = -9; t.hot = false; } for (const l of T.letters) { l.on = false; l.t = -9; } for (const l of T.ladders) for (const r of l.rungs) { r.on = false; r.t = -9; } for (const p of T.pops) p.t = -9; for (const q of T.slings) q.t = -9; this.lamps(); this.blaze = 0; this.save = 0; this.tilted = 0; this.warn = []; this.chain = []; this.more = 0; this.list = T.things.filter(t => t.n > 2); }
  // Under every small pair of flippers burns a lamp. While it does, a ball that falls through there is carried back, and that puts it out; without it the ball is lost. A new ball lights them all again, and so does every thing that is finished
  lamps() { for (const p of this.T.perch || []) { if (!p.safe) p.t = this.t; p.safe = true; } }
  settled(b) { const p = this.fell(b); if (!p || p.safe || this.save > 0 || this.blaze > 0 || this.state !== 'play') { if (p && p.safe && !(this.save > 0) && !(this.blaze > 0) && this.state === 'play') { p.safe = false; p.t = this.t; this.say('rescue', { x: p.fx, y: p.floor }); } return this.carry(b); } b.out = true; b.rest = 0; this.say('drain', { x: b.x, y: b.y, id: b.id }); }
  // ---- who plays what ----
  join(slot, name) { if (!this.men.has(slot)) { this.men.set(slot, { slot, name, ...this.fresh(), t: this.t }); this.say('join', { slot }); this.share(); } return this.men.get(slot); }
  leave(slot) { if (!this.men.delete(slot)) return; this.hold.delete(slot); this.say('leave', { slot }); if (this.now === slot) this.turn(true); this.share(); }
  get order() { return [...this.men.keys()].sort((a, b) => a - b); }
  // together, the flippers are shared out; taking turns, one has them all
  share() { const O = this.order, n = O.length; for (const [i, k] of O.entries()) this.men.get(k).role = this.rule === 'versus' && n > 1 ? (this.now === k ? 'both' : 'wait') : n < 2 ? 'both' : i % 2 ? 'right' : 'left'; this.say('roles', {}); }
  get me() { return this.rule === 'versus' && this.men.size > 1 ? this.men.get(this.now) || this.team : this.team; }
  press(slot, side, down) { const h = this.hold.get(slot) || { L: false, R: false }; if (h[side] === down) return; h[side] = down; this.hold.set(slot, h); if (down && this.state === 'aim' && this.st > .35 && this.role(slot) !== 'wait') this.fire(); }
  role(slot) { return this.men.get(slot)?.role || (this.men.size ? 'wait' : 'both'); }
  grip() { let L = false, R2 = false; if (!this.tilted && (this.state !== 'over')) for (const [k, h] of this.hold) { const r = this.role(k); if (r === 'wait') continue; if (r === 'left') L ||= h.L || h.R; else if (r === 'right') R2 ||= h.L || h.R; else { L ||= h.L; R2 ||= h.R; } } if (!this.auto) for (const f of this.flips) f.down = f.s > 0 ? L : R2; }
  // ---- the course of a game ----
  begin(level = 1) { this.level = level; this.since = this.t; this.wipe(); this.balls.length = 0; this.team = this.fresh(); for (const m of this.men.values()) Object.assign(m, this.fresh(), { keep: null }); this.now = this.rule === 'versus' ? this.order[0] ?? null : null; this.share(); this.say('begin', {}); this.serve(); }
  to(s) { this.state = s; this.st = 0; }
  serve(quick) { this.lamps(); this.to('aim'); this.quick = quick; this.spare = quick ? (this.spare || 0) + 1 : 0; this.hang(); this.say('serve', { again: !!quick }); }
  hang() { const h = this.T.hook, b = this.add(h.x, h.y + this.T.cord); b.held = { t: this.rnd() * 3, a: 0 }; return b; }
  // a ball that is lost at once comes back, but not for ever
  fire() { const b = this.balls.find(b => b.held); if (!b) return; const { a, w } = b.held; b.held = null; b.vx = Math.cos(a) * w * this.T.cord; b.vy = -Math.sin(a) * w * this.T.cord; if (this.state === 'aim') { this.to('play'); this.save = (this.gentle ? [22, 12, 6] : [11, 5, 0])[Math.min(2, this.spare)]; } this.say('fire', { x: b.x, y: b.y }); }
  // the next table on the same wall
  onto(T) { this.T = T; this.flips = pairs(T); this.balls.length = 0; this.wipe(); }
  // the longer a ball lives, the faster it falls
  step(dt) {
    this.long = LONG * (this.gentle ? 1.12 : 1); this.steep = (this.gentle ? .84 : 1) * (1 + .04 * Math.min(6, this.level - 1)) * (1 + .45 * clamp(((this.state === 'play' ? this.st : 0) - 45) / 110, 0, 1)); this.st += dt; this.grip(); if (this.save > 0 && this.state === 'play') this.save -= dt; if (this.blaze > 0) { this.blaze -= dt; if (this.blaze <= 0) return this.cleared(); }
    for (const b of this.balls) if (b.held) { b.held.t += dt; const W = 3.1, A = .92; b.held.a = A * Math.sin(b.held.t * W); b.held.w = A * W * Math.cos(b.held.t * W); b.x = this.T.hook.x + Math.sin(b.held.a) * this.T.cord; b.y = this.T.hook.y + Math.cos(b.held.a) * this.T.cord; b.vx = b.vy = 0; b.t += dt; if (b.held.go && b.t > b.held.go) this.fire(); }
    super.step(dt); if (this.state === 'aim') { if (this.st > (this.quick ? 1.1 : this.auto ? 1.4 : 14)) this.fire(); }
    else if (this.state === 'play') { if (this.more > 0 && (this.more -= dt) <= 0) { const b = this.hang(); b.held.go = 1.0; this.say('more', {}); } if (!this.balls.length && this.more <= 0) this.over1(); }
    else if (this.state === 'gone') { if (this.st > 1.5) this.turn(); }
    while (this.warn.length && this.t - this.warn[0] > 5) this.warn.shift();
  }
  // the last ball has gone
  over1() { this.say('lost', {}); if (this.tilted) this.tilted = 0; const m = this.me; m.left--; this.to('gone'); }
  turn(left) {
    this.since = this.t;
    if (this.rule === 'versus' && this.men.size > 1) { const O = this.order, m = this.men.get(this.now); if (m) m.keep = this.keep(); let i = O.findIndex(k => k > this.now); if (i < 0) i = 0; for (let k = 0; k < O.length; k++) { const q = O[(i + k) % O.length]; if (this.men.get(q).left > 0) { this.now = q; this.recall(this.men.get(q).keep); this.share(); if (O.length > 1) this.say('turn', { slot: q }); this.balls.length = 0; return this.serve(); } } return this.end(); }
    if (this.me.left > 0) { if (!left) this.serve(); } else this.end();
  }
  keep() { const T = this.T; return { T, b: T.bulbs.map(b => b.on), d: T.things.map(t => t.done), l: T.letters.map(l => l.on) }; }
  recall(k) { this.wipe(); const T = this.T; if (!k || k.T !== T) return; T.bulbs.forEach((b, i) => { b.on = k.b[i]; }); T.things.forEach((t, i) => { t.done = k.d[i]; t.on = t.bulbs.filter(b => b.on).length; t.hot = this.warm(t); }); T.letters.forEach((l, i) => { l.on = k.l[i]; }); }
  end() { this.to('over'); this.balls.length = 0; this.say('over', {}); }
  // every last thing on the wall is alight
  cleared() { this.blaze = 0; this.balls.length = 0; this.level++; const m = this.me; m.left = Math.min(5, m.left + 1); this.to('deal'); this.say('deal', { level: this.level }); }
  dealt(T) { if (T) this.onto(T); else this.wipe(); this.serve(); }
  // ---- what the ball does ----
  gain(n, x, y, big) { const m = this.me; n = Math.round(n * m.mult * (this.balls.length > 1 ? 2 : 1)); m.score += n; if (big) this.say('pts', { n, x, y }); }
  warm(t) { return !t.done && t.on >= t.n * (t.doors?.length ? .36 : .5); }
  touch(b, id, nx, ny, v) {
    const t = this.T.things[id], x = b.x - nx * R, y = b.y - ny * R; this.say('hit', { id, x, y, nx, ny, v }); if (!t) return; t.t = this.t; if (this.auto === 'idle' && !t.n) return; if (this.blaze > 0) { this.gain(2500, x, y, true); this.sweep(t); return; } if (t.n && v > .42 && (t.hot || (t.done && v > 1 && this.t - (t.used ?? -99) > 14 && this.door(b, t, nx, ny))) && this.mount(b, t, nx, ny)) return; if (t.done || !t.n) { this.gain(150, x, y); return; }
    const k = Math.max(2, Math.round(t.n * (.085 + .075 * Math.min(1.2, v)) * (this.gentle ? 1.4 : 1))); this.light(t, x, y, k); const c = this.chain; while (c.length && this.t - c[0][1] > 4) c.shift(); if (!c.some(q => q[0] === id)) { c.push([id, this.t]); if (c.length >= 3) { this.gain(1500 * (c.length - 1), x, y, true); this.say('chain', { n: c.length, x, y }); } }
  }
  sweep(t) { for (const b of t.bulbs) b.t = this.t + Math.hypot(b.x - t.x, b.y - t.y) * .4; }
  // the dark bulbs nearest to a point
  light(t, x, y, k) { const D = t.bulbs.filter(b => !b.on).map(b => [Math.hypot(b.x - x, b.y - y), b]).sort((a, b) => a[0] - b[0]).slice(0, k); for (const [i, [, b]] of D.entries()) { b.on = 1; b.t = this.t + i * .022; t.on++; } if (D.length) { this.gain(100 * D.length, x, y); this.say('bulbs', { id: t.id, n: D.length, part: t.on / t.n, x, y }); } if (t.on >= t.n - (t.n > 12 ? 1 : 0)) return this.done(t); if (!t.hot && this.warm(t)) { t.hot = true; this.say('hot', { id: t.id, x: t.x, y: t.y }); } }
  done(t) { if (t.done) return; for (const b of t.bulbs) if (!b.on) { b.on = 1; b.t = this.t; } t.on = t.n; t.done = true; t.hot = false; t.t = this.t; t.lit = this.t; const k = this.list.filter(q => q.done).length; this.lamps(); this.gain(5000 * k, t.x, t.y, true); this.say('done', { id: t.id, nth: k, of: this.list.length, x: t.x, y: t.y }); if (k >= this.list.length) { this.blaze = 13; this.save = 99; this.say('blaze', {}); if (this.balls.length < 2) this.more = .8; } else if (k % 2 === 0 && this.balls.length + (this.more > 0 ? 1 : 0) < 3) { this.more = .9; this.say('multi', {}); } }
  ridden(t) { if (!t.done) this.done(t); }
  round(b, t, W, at, dir, v, x, y) { b.ride = { t, W, at, dir, gone: 0, v }; t.hot = false; this.say('ride', { id: t.id, x, y, dir }); return true; }
  mount(b, t, nx, ny) { const x = b.x - nx * R, y = b.y - ny * R; if (!super.mount(b, t, nx, ny)) return false; this.gain(1000, x, y); return true; }
  ride(b) {
    const r = b.ride, P = r.W.P, m = P.length, one = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) || .005; r.v += (1.75 - r.v) * 3 * DT; const go = r.v * DT / one; r.at = (r.at + r.dir * go + m) % m; r.gone += go; const i = r.at | 0, p = P[i], q = P[(i + 1) % m], f = r.at - i, nx = mix(p[2], q[2], f), ny = mix(p[3], q[3], f), k = R - .0035 + .0015, x = mix(p[0], q[0], f) + nx * k, y = mix(p[1], q[1], f) + ny * k; const tx = (q[0] - p[0]) / one * r.dir, ty = (q[1] - p[1]) / one * r.dir; b.x = x; b.y = y; b.vx = tx * r.v; b.vy = ty * r.v; b.t += DT;
    for (const o of r.t.bulbs) if (!o.on && Math.abs(((o.at - r.at) % m + m * 1.5) % m - m / 2) < 2.5) { o.on = 1; o.t = this.t; r.t.on++; this.gain(200, x, y); this.say('tick', { part: r.t.on / r.t.n, x, y }); }
    if (r.gone > m && ((ty < -.35 && !r.t.done) || r.gone > m * 1.6 || (r.t.done && ty < -.35))) { b.ride = null; if (!r.t.done) this.done(r.t); b.vx = tx * 1.35 + nx * .45; b.vy = ty * 1.35 + ny * .45; b.cool = .12; this.say('off', { x, y }); }
  }
  move(b) {
    if (b.ride) return this.ride(b); const x = b.x; super.move(b); const T = this.T; if (b.out) return this.gone(b); if (b.lift) return this.along(b);
    for (const l of T.letters) if (!l.on && Math.abs(b.x - l.x) < .032 && Math.abs(b.y - l.y) < .032 && this.state === 'play') { l.on = true; l.t = this.t; this.gain(1000, l.x, l.y); this.say('letter', { i: l.i, x: l.x, y: l.y }); if (T.letters.every(q => q.on)) { const m = this.me; m.mult = Math.min(6, m.mult + 1); for (const q of T.letters) { q.on = false; q.t = this.t + .06 * q.i; q.won = this.t; } this.gain(5000, l.x, l.y, true); this.say('word', { mult: m.mult }); } }
    for (const l of T.ladders) { if (b.y < l.y0 || b.y > l.y1) continue; const fx = l.a[0] + (l.b[0] - l.a[0]) * (b.y - l.a[1]) / ((l.b[1] - l.a[1]) || 1); if ((x - fx) * (b.x - fx) < 0 && this.state === 'play') { const r = l.rungs.reduce((a, q) => Math.abs(q.y - b.y) < Math.abs(a.y - b.y) ? q : a); r.t = this.t; if (!r.on) { r.on = true; this.gain(500, r.x, r.y); this.say('rung', { i: l.rungs.indexOf(r), n: l.rungs.filter(q => q.on).length, x: r.x, y: r.y }); if (l.rungs.every(q => q.on)) { for (const q of l.rungs) { q.on = false; q.won = this.t; } this.gain(15000, r.x, r.y, true); this.save = Math.max(this.save, 12); this.say('ladder', { x: r.x, y: r.y }); } } } }
    // no ball stays anywhere for ever, unless somebody is holding it
    if (b.sx === undefined || Math.hypot(b.x - b.sx, b.y - b.sy) > .11) { b.sx = b.x; b.sy = b.y; b.st = this.t; } else if (this.t - b.st > 5 && !(b.held1 > this.t - .5)) { const w = this.way(b); b.st = this.t; b.vx += (w ? w[0] : 0) * .9; b.vy += -.55 + (w ? w[1] : 0) * .5; }
  }
  // what it passes on its way along an edge lights up
  along(b) { b.sx = b.x; b.sy = b.y; b.st = this.t; if (this.state !== 'play') return; for (const o of this.T.bulbs) if (!o.on && Math.abs(o.x - b.x) < .020 && Math.abs(o.y - b.y) < .020) { const t = this.T.things[o.g]; o.on = 1; o.t = this.t; t.on++; this.gain(b.lift.why === 'lift' ? 50 : 200, b.x, b.y); this.say('tick', { part: t.on / t.n, x: b.x, y: b.y }); if (t !== b.lift.t) { if (t.on >= t.n - (t.n > 12 ? 1 : 0)) this.done(t); else if (!t.hot && this.warm(t)) { t.hot = true; this.say('hot', { id: t.id, x: t.x, y: t.y }); } } } }
  bat(b, f) { const r = super.bat(b, f); if (r) b.held1 = this.t; return r; }
  gone(b) { const more = this.balls.filter(q => q !== b && !q.out).length; if (this.save > 0 && !this.tilted) { if (this.blaze > 0 || more) { this.more = Math.max(this.more, .5); this.say('again', {}); } else { this.say('again', {}); this.more = 0; b.out = true; this.balls = this.balls.filter(q => q === b); this.save = Math.min(this.save, 6); this.wantServe = true; } } }
  tick() { super.tick(); if (this.wantServe) { this.wantServe = false; this.serve(true); } }
  // a shove. Three in a row and the table has had enough
  nudge(dx) { if (this.state !== 'play' || this.tilted) return; this.warn.push(this.t); if (this.warn.length > 3) { this.tilted = 1; this.save = 0; this.say('tilt', {}); return; } for (const b of this.balls) if (!b.held && !b.ride && !b.lift) { b.vx += dx * .34; b.vy -= .24; } this.say('nudge', { dx, n: this.warn.length }); }
}

// somebody to play it: sees the ball, waits for it to be where it should be, and is as quick as a person. The more tired, the more often it lets one go by
export class Pilot {
  constructor(P, { skill = .6, seed = 5 } = {}) { this.P = P; this.skill = skill; this.tired = 0; this.rnd = dice(seed); this.f = P.flips.map(() => ({ at: 0, off: 0, want: .7, id: -1, miss: false })); }
  step() {
    const P = this.P, T = P.T; for (const f of P.flips) { const long = P.long * (f.k || 1), m = this.f[f.i], c = Math.cos(REST) * f.s, s = Math.sin(REST); if (f.down && P.t > m.off) f.down = false; if (f.down) continue; if (m.at && P.t >= m.at) { m.at = 0; f.down = true; m.off = P.t + .12 + .12 * this.rnd(); m.id = -1; continue; } if (m.at) continue;
      for (const b of P.balls) { if (b.held) continue; const rx = b.x - f.x, ry = b.y - f.y, u = (rx * c + ry * s) / long, v = (rx * s * f.s * 1 - ry * Math.cos(REST)) - R - .010, vu = (b.vx * c + b.vy * s) / long; if (u < .1 || u > 1.12 || v > .06 || v < -.03) { if (m.asleep && m.id === b.id) { m.id = -1; m.asleep = false; } continue; } if (m.id !== b.id) { m.id = b.id; m.want = .42 + .5 * this.rnd(); m.miss = this.rnd() < .10 * (1 - this.skill); m.asleep = this.tired > 0 && this.rnd() < this.tired; } if (m.asleep) continue; const down = b.vy > .5 && v > .006, soon = down ? v / b.vy : 0; if ((down && soon < .030 && u > .3) || (!down && v < .02 && (u + vu * .025 > m.want || u > .93))) { m.at = P.t + Math.max(0, m.miss ? .09 : (this.rnd() + this.rnd() - 1) * .045 * (1.4 - this.skill)); break; } } }
  }
}
