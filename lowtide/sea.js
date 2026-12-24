// Low Tide: the sea in front of a real wall. The water stands high at first and sinks all evening; real things and real ledges are in it, lines bend round them, and whoever lives there hides behind and under them.
// No picture and no sound in here. Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { Soil, dice } from '../js/soil.js';
import { signed, Grid } from '../js/things.js';
import { ledges, yOn } from '../downhill/track.js';
import { BOOK } from './book.js';
import { KINDS } from './fish.js';
import { Life, LIFE, STEP, SLAB, route } from './life.js';
export { Soil, dice, yOn, LIFE, SLAB, route };
const { hypot: hyp, abs, min, max, sqrt, cos, sin, sign, round, floor, ceil, PI, exp, atan2 } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = u => u * u * (3 - 2 * u);
export const SUB = 1 / 120, N = 22, BIT = .008, LONG = 230, GENTLE = 290;   // one small step in time; points of a line; how large a lure is; how long a tide takes
const COL = .01, SEA = 220;

// ---- what is common to all evenings on one wall
export function site(R, A) {
  const asp = R.asp, [x0, y0, x1, y1] = R.box, n = ceil(asp / COL), top = new Float32Array(n), bot = new Float32Array(n); let tall = 0; for (let i = 0; i < n; i++) { const x = (i + .5) * COL - asp / 2; let a = 9, b = -9; for (let y = -.5; y <= .5; y += .005) if (R.rimd.at(x, y) > .004) { a = min(a, y); b = max(b, y); } top[i] = a; bot[i] = b; tall = max(tall, b - a); } let a = 0, b = n - 1; while (a < b && bot[a] - top[a] < tall * .45) a++; while (b > a && bot[b] - top[b] < tall * .45) b--;
  const at = x => clamp(floor((x + asp / 2) / COL), a, b), X0 = (a + .5) * COL - asp / 2 + .012, X1 = (b + .5) * COL - asp / 2 - .012; let L = ledges(R).map(l => ({ ...l, real: true })); if (L.reduce((s, l) => s + l.len, 0) < .5) for (const p of R.ground.perch) { const r = R.ground.runs[p.q]; if (!r.made) continue; const P = r.Q.slice().sort((a, b) => a[0] - b[0]); L.push({ P, x0: P[0][0], x1: P.at(-1)[0], len: P.at(-1)[0] - P[0][0], real: false }); }
  // a wall with nothing on it gets a reef of its own
  if (L.reduce((s, l) => s + l.len, 0) < .35) { const w = X1 - X0, t = y1 - y0; for (const [u, v, l, c] of [[.21, .42, .20, .03], [.73, .36, .18, -.02], [.47, .60, .22, .02], [.13, .76, .17, -.02], [.85, .70, .18, .03]]) { const h = max(.12, l * w) / 2, cx = clamp(X0 + u * w, X0 + h + .01, X1 - h - .01), y = y0 + v * t; if (L.some(q => abs(q.P[0][1] - y) < .08 && q.x0 < cx + h && q.x1 > cx - h)) continue; const P = Array.from({ length: 13 }, (_, i) => { const q = i / 6 - 1; return [cx + q * h, y + c * q * h * 2 + .010 * q * q]; }); L.push({ P, x0: P[0][0], x1: P[12][0], len: h * 2, real: false }); } }
  L.forEach((l, i) => { l.i = i; l.y = l.P.reduce((s, p) => s + p[1], 0) / l.P.length; });
  // what one swims round: things, ledges, and where the light ends
  const h = 180, w = round(h * asp), X = i => ((i + .5) / w - .5) * asp, Y = j => (j + .5) / h - .5, block = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (R.thing.at(X(i), Y(j)) < 0) block[j * w + i] = 1; for (const l of L) for (let i = 0; i < w; i++) { const x = X(i); if (x < l.x0 || x > l.x1) continue; const v = yOn(l.P, x); for (let j = max(0, floor((v + .5) * h - .5)); j <= min(h - 1, (v + SLAB + .5) * h - .5); j++) block[j * w + i] = 1; } const T = signed(block, w, h), F = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) F[j * w + i] = min(T[j * w + i], R.rimd.at(X(i), Y(j)) - .004); const swim = new Grid(F, w, h, asp);
  // light from above: what a shelf lets through. Row by row, along a few slanted ways, and dark again under whatever stops it
  const light = new Float32Array(w * h), row = new Float32Array(w), next = new Float32Array(w); for (const s of [-.62, -.40, -.20, 0, .20, .40, .62]) { row.fill(1); for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { const f = clamp(i - s, 0, w - 1.001), k = f | 0, t = f - k; let v = row[k] * (1 - t) + row[k + 1] * t; if (block[j * w + i]) v *= .93; else if (j && block[(j - 1) * w + i]) v = 0; next[i] = v; light[j * w + i] += v / 7; } row.set(next); } }
  // a coarse map to find a way by
  const cw = ceil(asp / .03), ch = ceil(1 / .03), room = new Float32Array(cw * ch); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) room[j * cw + i] = swim.at(((i + .5) / cw - .5) * asp, (j + .5) / ch - .5);
  const high = min(...Array.from(top.slice(a, b + 1)).sort((p, q) => p - q).slice(0, ceil((b - a) * .3))) + min(.125, tall * .14), deep = y1, low = mix(high, deep, .56); const st = { R, A, asp, L, swim, thing: R.thing, light: new Grid(light, w, h, asp), block, w, h, top, bot, at, x0: X0, x1: X1, box: R.box, high, low, deep, tall, cw, ch, room, floorAt: x => bot[at(x)], topAt: x => top[at(x)] };
  // where lanterns can hang: from real ledges, and until those are out of the water on a cord right at the top
  st.hang = []; for (const l of L) { const m = max(1, floor((l.len - .02) / .072)); for (let i = 0; i < m; i++) { const x = l.x0 + l.len * (i + .5) / m, y = yOn(l.P, x) + .004, c = .018 + .020 * ((i * 7 + l.i * 3) % 4) / 3; if (R.rimd.at(x, y + c + .02) > .018 && swim.at(x, y + c + .022) > .012 && y > high - .02) st.hang.push({ x, y, c, l: l.i }); } }
  st.cord = []; { const m = max(3, floor((X1 - X0) / .068)); for (let i = 0; i < m; i++) { const x = mix(X0 + .01, X1 - .01, (i + .5) / m), q = (i + .5) / m * 3 % 1; st.cord.push({ x, y: max(st.topAt(x), high - .125) + .006 + .020 * 4 * q * (1 - q), c: .010, cord: true }); } for (let i = 0; i < m - 1; i++) { const a = st.cord[i], b = st.cord[i + 1], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 + .004; if (st.thing.at(x, y + .085) > .02) st.cord.push({ x, y, c: .075, cord: true, low: true }); } } return st;
}

export class Sea extends Life {
  constructor(st, { seed = 1, gentle = false } = {}) {
    super(); Object.assign(this, { st, rnd: dice(seed), gentle, t: 0, state: 'lobby', st_: 0, B: [], C: [], K: [], ev: [], men: new Map(), level: st.high, u: 0, n: 0, ids: 0, light: 0, caught: 0, kept: new Set(), spawn_: 0, acc: 0, keeper: 0, off: 0, ghost: true });
    this.h = new Float32Array(SEA); this.v = new Float32Array(SEA); this.rock = new Uint8Array(SEA); this.shut(); for (let i = 0; i < 14; i++) this.people(); for (const c of this.C) { c.k = 1; c.cool = .5; }
  }
  say(k, o = {}) { this.ev.push({ k, ...o }); if (this.ev.length > 400) this.ev.splice(0, 100); } take() { const e = this.ev; this.ev = []; return e; }
  // ---- the water line. It carries waves, and what stands out of it throws them back
  cx(x) { return clamp((x / this.st.asp + .5) * SEA - .5, 0, SEA - 1.001); }
  swell(x) { const t = this.t; return .0024 * sin(x * 8.3 + t * .9) + .0016 * sin(x * 15.7 - t * 1.27 + 1.3) + .0009 * sin(x * 31 + t * 2.1); }
  surf(x) { const f = this.cx(x), i = f | 0, a = f - i; return this.level + this.swell(x) + this.h[i] * (1 - a) + this.h[i + 1] * a; }
  poke(x, k, w = .02) { const c = this.cx(x), r = ceil(w * 3 / this.st.asp * SEA); for (let i = max(0, floor(c - r)); i <= min(SEA - 1, c + r); i++) { const d = (i - c) / SEA * this.st.asp / w; this.v[i] += k * exp(-d * d); } }
  shut() { const { st } = this; for (let i = 0; i < SEA; i++) { const x = ((i + .5) / SEA - .5) * st.asp; this.rock[i] = st.thing.at(x, this.level) < .002 || x < st.x0 - .012 || x > st.x1 + .012 ? 1 : 0; } }
  ripple(dt) { const { h, v, rock } = this, c = 95; for (let i = 0; i < SEA; i++) { if (rock[i]) continue; const a = i && !rock[i - 1] ? h[i - 1] : h[i], b = i < SEA - 1 && !rock[i + 1] ? h[i + 1] : h[i]; v[i] += ((a + b - 2 * h[i]) * c * c * .10 - h[i] * 14) * dt; v[i] *= 1 - 1.1 * dt; } for (let i = 0; i < SEA; i++) h[i] = rock[i] ? 0 : clamp(h[i] + v[i] * dt, -.03, .03); }
  flow(x, y) { const t = this.t; return [.012 * sin(y * 7 + t * .42) + .007 * sin(x * 5 - t * .31 + y * 3), .004 * sin(x * 9 + t * .5)]; }
  wet(x, y) { return y > this.surf(x); }

  // ---- who is there
  join(slot, name) { if (this.men.has(slot)) return; this.men.set(slot, { slot, name, n: 0, light: 0, got: [] }); this.B = this.B.filter(b => b.slot >= 0); this.boat(slot, name); this.say('join', { slot }); }
  leave(slot) { this.men.delete(slot); const b = this.B.find(b => b.slot === slot); if (b) { this.drop(b); this.B = this.B.filter(q => q !== b); } this.say('leave', { slot }); if (!this.men.size) { this.state = 'lobby'; this.st_ = 0; } this.berths(); }
  boat(slot, name) { const { st } = this, x = mix(st.x0, st.x1, this.rnd()), b = { slot, name, x, y: this.level, a: 0, berth: x, off: 0, d: 1, s: 1, st: 'in', out: .05, x_: x, crossed: new Set(), rest: null, c: null, T: 0, reel: 0, spin: 0, clk: 0, n: 0, light: 0, got: [], cool: 0, wait: 0, in: 0, bend: 0, still: 0, was: null, P: new Float32Array(N * 4), L: { x, y: this.level, vx: 0, vy: 0 } }; this.B.push(b); this.berths(); b.x = b.berth; this.tip(b); for (let i = 0; i < N; i++) { const j = i * 4; b.P[j] = b.P[j + 2] = b.tip[0]; b.P[j + 1] = b.P[j + 3] = b.tip[1] + .03 * i / N; } this.home(b); return b; }
  berths() { const { st } = this, L = [...this.B].sort((a, b) => a.x - b.x), m = L.length; L.forEach((b, i) => { b.berth = mix(st.x0, st.x1, (i + .5) / m); b.span = (st.x1 - st.x0) / m; }); }
  begin() { if (this.state !== 'lobby' && this.state !== 'board') return; this.n++; this.state = 'rise'; this.st_ = 0; for (const m of this.men.values()) { m.n = 0; m.light = 0; m.got = []; } for (const b of this.B) { this.drop(b); this.home(b); } this.B = this.B.filter(b => b.slot >= 0); for (const m of this.men.values()) if (!this.B.some(b => b.slot === m.slot)) this.boat(m.slot, m.name); this.berths(); this.light = 0; this.caught = 0; this.fresh = []; this.keeper = 0; for (const k of this.K) { k.go = this.rnd() * .8; } this.say('begin', { n: this.n }); }
  get long() { return this.gentle ? GENTLE : LONG; }

  // ---- all of it, a moment later
  step(dt, hands) {
    this.acc = min(this.acc + dt, SUB * 8); let first = true; for (const b of this.B) if (b.slot < 0) b.auto = this.ghost_(b, dt); while (this.acc >= SUB) { this.acc -= SUB; this.sub(SUB, hands, first); first = false; }
    // lanterns hang, and swing
    this.lanterns(dt); return this.ev;
  }
  sub(dt, hands, first) {
    this.t += dt; this.st_ += dt; const { st } = this, s = this.state, was = this.level;
    if (s === 'rise') { this.level += (st.high - this.level) * (1 - exp(-dt * 1.6)); if (this.st_ > 2.6) { this.state = 'tide'; this.st_ = 0; this.u = 0; this.say('tide', { n: this.n }); } }
    else if (s === 'tide') { this.u = min(1, this.st_ / this.long); this.level = mix(st.high, st.low, this.u ** 1.15); if (!this.keeper && this.u > .70) this.keep(); if (this.u >= 1 && !this.B.some(b => b.st === 'fight' && b.slot >= 0) || this.st_ > this.long + 25) { this.state = 'out'; this.st_ = 0; for (const b of this.B) this.drop(b); this.say('out'); } }
    else if (s === 'out') { for (const c of this.C) if (c.st !== 'gone' && (c.y - c.S * .2 < this.level || this.st_ > 4.5)) this.leave_(c); this.level = mix(st.low, st.deep + .05, ease(clamp(this.st_ / 6.5)) ** 1.1); if (this.st_ > 6.5 && !this.K.some(k => k.move)) { this.state = 'board'; this.st_ = 0; this.say('board', { light: this.light }); } }
    else if (s === 'lobby') { this.level += (st.high + .035 * (1 - cos(this.t * .05)) - this.level) * (1 - exp(-dt * .8)); this.u = .35; }
    if (abs(was - this.level) > 1e-7 && (this.tick = (this.tick || 0) + 1) % 30 === 0) this.shut(); this.ripple(dt); if (this.rnd() < dt * .8) this.poke(mix(st.x0, st.x1, this.rnd()), (this.rnd() - .5) * .10, .05);
    for (const b of this.B) this.row(b, b.slot >= 0 ? hands?.get(b.slot) : b.auto, dt, first);
    for (const c of this.C) this.live(c, dt); this.C = this.C.filter(c => !(c.st === 'gone' && c.k <= 0)); if (first && (this.spawn_ -= dt * 2) < 0) { this.spawn_ = .5; this.people(); }
    if (s === 'lobby' && !this.men.size && !this.B.length && this.ghost) this.boat(-1, '');
  }

  // ---- boats
  tip(b) { const c = cos(b.a), s = sin(b.a), k = b.bend, x = b.s * (.060 - .012 * k), y = -.066 + .030 * k; b.tip = [b.x + c * x - s * y, b.y + s * x + c * y]; return b.tip; }
  // where one can lie at this height of the water: beside whatever stands out of it
  free(x) { const { st } = this, ok = u => u > st.x0 + .03 && u < st.x1 - .03 && st.thing.at(u, this.level - .012) > .036 && this.level < st.floorAt(u) - .02; if (ok(x)) return x; for (let d = .01; d < 1.8; d += .01) { if (ok(x - d)) return x - d; if (ok(x + d)) return x + d; } return x; }
  row(b, h, dt, first) {
    const { st } = this, lean = clamp(h?.lean || 0, -1, 1), dry = this.level > st.floorAt(b.x) - .012; b.in = min(1, b.in + dt * .9); if (b.st === 'in') b.off = clamp(b.off + lean * .16 * dt, -max(b.span, .3) * .8, max(b.span, .3) * .8); if (first) b.goal = this.free(clamp(b.berth + b.off, st.x0 + .04, st.x1 - .04)); const v = clamp(((b.goal ?? b.x) - b.x) * 1.6, -.20, .20); b.v = (b.v || 0) + (v - (b.v || 0)) * min(1, dt * 3); if (!dry) b.x += b.v * dt;
    // other boats keep their distance
    for (const o of this.B) if (o !== b && abs(o.x - b.x) < .125) { const s = sign(b.x - o.x) || (b.slot > o.slot ? 1 : -1); b.x += s * dt * .10; } const y = dry ? st.floorAt(b.x) - .012 : this.surf(b.x), a = dry ? .10 * (b.slot % 2 ? 1 : -1) : atan2(this.surf(b.x + .03) - this.surf(b.x - .03), .06) * .8 + b.v * .3; b.y += (y - b.y) * min(1, dt * 14); b.a += (a - b.a) * min(1, dt * 6); if (!dry && abs(b.v) > .03 && this.rnd() < dt * 8) this.poke(b.x - sign(b.v) * .05, .02 * abs(b.v) / .2, .015);
    const L = b.L, pull = b.st === 'fight' ? .35 + .65 * b.T : b.st === 'bite' ? .55 : b.nib > 0 ? .30 * b.nib : 0; b.nib = max(0, (b.nib || 0) - dt * 5); b.bend += (pull - b.bend) * min(1, dt * 12); if (abs(L.x - b.x) > .03 && b.st !== 'in') b.d = sign(L.x - b.x); b.s = clamp(b.s + clamp(b.d - b.s, -7 * dt, 7 * dt), -1, 1); this.tip(b); for (const l of st.L) if (!b.crossed.has(l.i) && b.tip[0] > l.x0 - .02 && b.tip[0] < l.x1 + .02 && b.tip[1] > yOn(l.P, clamp(b.tip[0], l.x0, l.x1)) - .006) b.crossed.add(l.i);
    // what the hand does
    b.reel = clamp(h?.reel || 0, 0, 3); b.hold = !!h?.hold; if (this.state === 'out' || this.state === 'board') { b.reel = b.st === 'in' ? 0 : 2.6; b.hold = false; } if (b.reel > .05 && b.st !== 'in') { b.spin += b.reel * dt; const c = floor(b.spin * 9); if (c !== b.clk) { b.clk = c; this.say('click', { b, v: b.reel, x: b.x, T: b.T }); } } if (first && h) { if (h.cast && b.st === 'in' && this.state !== 'out' && this.state !== 'board') this.cast(b, h.cast); else if (h.tap) this.strike(b); h.cast = null; h.tap = false; }
    this.rope(b, lean, dt);
  }
  // to: how far to a side as a share of all one can throw, or a place on the wall
  cast(b, to) { const { st } = this, x = clamp(to.at ? to.at[0] : b.x + clamp(to.x, -1, 1) * .88, st.x0 + .012, st.x1 - .012), dx = x - b.tip[0]; b.d = sign(x - b.x) || b.d; b.s = b.d; this.tip(b); const up = clamp(b.tip[1] - st.topAt(b.x) - .012, .012, .13) * clamp(.5 + abs(dx)), g = 1.5, drop = max(.02, this.surf(x) - b.tip[1]), a = sqrt(2 * g * up), T = (a + sqrt(2 * g * (up + drop))) / g; Object.assign(b.L, { x: b.tip[0], y: b.tip[1], vx: (x - b.tip[0]) / T, vy: -a }); b.st = 'fly'; b.fx = b.fy = 9; b.out = .06; b.crossed.clear(); b.rest = null; b.T = 0; b.still = 0; b.to = x; this.say('cast', { b, x: b.x, y: b.y, far: abs(dx) }); }
  home(b) { b.st = 'in'; b.out = .042; b.rest = null; b.T = 0; b.c = null; b.crossed.clear(); Object.assign(b.L, { x: b.tip[0], y: b.tip[1] + .04, vx: 0, vy: 0 }); }
  // whoever was after this lure, or on it, is off it
  drop(b) { const c = b.c; b.c = null; if (c) { c.b = null; c.help = null; if (c.st !== 'gone') this.bolt(c, 1); } for (const o of this.B) if (o.st === 'help' && o.c_ === c) { o.st = 'sink'; o.c_ = null; } if (b.st === 'fight' || b.st === 'bite') b.st = 'sink'; b.T = 0; }
  // a flick or a tap: what it means depends on what is on the line
  strike(b) {
    const c = b.c, L = b.L; if (b.st === 'bite' && c) { b.st = 'fight'; c.st = 'hook'; c.t = 0; c.run = 1; c.rt = LIFE[c.kind].run[0] * .7; c.slips = 0; c.dir = [sign(L.x - b.x) || 1, .35]; b.T = .15; this.say('hook', { b, c, x: L.x, y: L.y }); return; }
    // everybody pulls on the Tidekeeper
    const big = this.C.find(q => q.kind === 'oar' && q.st === 'hook'); if (big && (b.st === 'sink' || b.st === 'rest') && !c) { let e = 9, j = -1; big.path.forEach((p, i) => { if (i * STEP > big.S) return; const d = hyp(p[0] - L.x, p[1] - L.y); if (d < e) { e = d; j = i; } }); if (e < .15) { b.st = 'help'; b.c_ = big; b.at = j; this.say('help', { b, x: L.x, y: L.y }); return; } }
    if (c && (c.st === 'nib' || c.st === 'come')) { this.say('early', { b, c, x: L.x, y: L.y }); b.c = null; c.b = null; this.bolt(c, .45); return; }
    if (b.st === 'rest') { const l = b.rest; if (l && l.P) b.crossed.add(l.i); b.st = 'sink'; b.rest = null; L.vy = -.20; L.y -= .002; if (!l?.P) L.vx += (b.lean || (this.rnd() < .5 ? -1 : 1)) * .16; this.say('over', { b, x: L.x, y: L.y }); return; } if (b.st === 'sink') { L.vy = -.20; b.jig = .5; this.say('jig', { b, x: L.x, y: L.y }); }
  }

  // ---- the line: a row of points that hang on each other. The first is the tip of the rod, the last the lure, or whoever has it in the mouth
  rope(b, lean, dt) {
    const { st } = this, P = b.P, L = b.L, e = (N - 1) * 4, water = b.st !== 'in' && L.y > this.surf(L.x); b.lean = lean; if ((b.st === 'fight' || b.st === 'bite') && !b.c) { b.st = 'sink'; b.T = 0; } b.jig = max(0, (b.jig || 0) - dt); const x_ = L.x, y_ = L.y;
    if (b.st === 'in') { L.vy += 1.1 * dt; L.vx *= 1 - 1.6 * dt; L.vy *= 1 - 1.6 * dt; }
    else if (b.st === 'fly') { L.vy += 1.5 * dt; if (water) { this.say('splash', { b, x: L.x, y: this.surf(L.x), v: hyp(L.vx, L.vy) }); this.poke(L.x, .55, .012); L.vx *= .25; L.vy *= .25; b.st = 'sink'; } }
    else if (b.st === 'help') { const c = b.c_, p = c?.path?.[min(b.at, (c?.path.length || 1) - 1)]; if (!c || c.st !== 'hook' || !p) { b.st = 'sink'; b.c_ = null; } else { L.x += (p[0] - L.x) * min(1, dt * 14); L.y += (p[1] - L.y) * min(1, dt * 14); L.vx = L.vy = 0; } }
    else {
      const [fx, fy] = this.flow(L.x, L.y), c = b.st === 'fight' ? b.c : null; let wx = fx + lean * .17, wy = .155 + fy, r = 3.2; if (!water) { wx = 0; wy = 1; r = 1.2; }
      if (c) { const q = LIFE[c.kind], k = q.pull * (c.run ? 1 : .22) * (c.big || 1); wx = c.dir[0] * .30 * k + lean * .06; wy = c.dir[1] * .26 * k + .015; r = 4; if (!water) wy = .3; } else if (b.st === 'bite') { const c = b.c; wx = (c?.dir?.[0] || 0) * .10; wy = .10; } L.vx += (wx - L.vx) * min(1, r * dt); L.vy += (wy - L.vy) * min(1, r * dt);
    }
    if (b.st !== 'help') { L.x += L.vx * dt; L.y += L.vy * dt; }
    // the lure and what is really there
    if (b.st !== 'in' && b.st !== 'help' && !(b.loose > 0)) {
      let on = null; if (L.x < st.x0) { L.x = st.x0; L.vx = 0; } if (L.x > st.x1) { L.x = st.x1; L.vx = 0; } for (const l of st.L) { if (b.crossed.has(l.i) || L.x < l.x0 - .003 || L.x > l.x1 + .003) continue; const y = yOn(l.P, L.x), Y = yOn(l.P, x_); if (y_ <= Y - BIT + .002 && L.y > y - BIT) { L.y = y - BIT; if (L.vy > .06 && b.st === 'fly') L.vy *= -.25; else L.vy = 0; on = l; } else if (y_ >= Y + SLAB + BIT - .003 && L.y < y + SLAB + BIT) { L.y = y + SLAB + BIT; L.vy = max(0, L.vy); } }
      const d = st.thing.at(L.x, L.y); if (d < BIT) { const [nx, ny] = st.thing.normal(L.x, L.y), v = L.vx * nx + L.vy * ny; L.x += nx * (BIT - d); L.y += ny * (BIT - d); if (v < 0) { L.vx -= nx * v; L.vy -= ny * v; } if (ny < -.55) on = on || { thing: true }; } const f = st.floorAt(L.x) - .012; if (L.y > f) { L.y = f; L.vy = min(0, L.vy); on = on || { floor: true }; }
      if (on) b.lost = 0; else b.lost = (b.lost || 0) + dt; if (b.st === 'sink' && on && b.reel < .1) { b.st = 'rest'; b.rest = on; if (this.t - (b.felt || -9) > .6 && hyp(L.x - (b.fx ?? 9), L.y - (b.fy ?? 9)) > .03) { this.say('touch', { b, x: L.x, y: L.y, l: on }); b.fx = L.x; b.fy = L.y; } b.felt = this.t; } else if (b.st === 'rest') { if (b.lost > .10 || b.reel >= .1) { b.st = 'sink'; b.rest = null; } else if (on) { b.rest = on; b.felt = this.t; L.vx = lean * .13; } }
    } b.loose = max(0, (b.loose || 0) - dt);
    // the rest of it
    let len = 0; P[0] = b.tip[0]; P[1] = b.tip[1]; P[e] = L.x; P[e + 1] = L.y; for (let i = 1; i < N - 1; i++) { const j = i * 4, x = P[j], y = P[j + 1], w = y > this.level, k = w ? 1 - 5 * dt : 1 - 1.2 * dt, vx = (x - P[j + 2]) * k, vy = (y - P[j + 3]) * k; P[j + 2] = x; P[j + 3] = y; P[j] = x + vx; P[j + 1] = y + vy + (w ? .10 : .9) * dt * dt; } for (let i = 1; i < N; i++) len += hyp(P[i * 4] - P[i * 4 - 4], P[i * 4 + 1] - P[i * 4 - 3]);
    // the reel lets out what is asked for, and winds in
    let loose = false; const fight = b.st === 'fight', c = fight ? b.c : null; if (fight) this.fight(b, c, dt); else if (b.st === 'fly') b.out = len + .012; else if (b.st === 'sink' || b.st === 'rest' || b.st === 'bite') { if (b.reel > .1) { if (b.out > len + .01) b.out = len + .01; b.out -= min(.52, .20 * b.reel) * dt; } else if (!b.hold || b.st === 'rest') { loose = true; b.out = max(b.out - .5 * dt, len - .004); } else b.out = min(b.out, len + .004); } else if (b.st === 'help') b.out = max(.05, len + .004);
    const seg = b.out / (N - 1), heavy = fight ? .30 : b.st === 'fly' || loose ? 0 : .45; for (let it = 0; it < 9; it++) { for (let q = 1; q < N; q++) { const i = it & 1 ? N - q : q, j = i * 4, o = j - 4, dx = P[j] - P[o], dy = P[j + 1] - P[o + 1], d = hyp(dx, dy); if (d <= seg || d < 1e-9) continue; const w0 = i === 1 ? 0 : 1, w1 = i === N - 1 ? (b.st === 'help' ? 0 : heavy) : 1, s = (d - seg) / d / (w0 + w1 || 1); P[o] += dx * s * w0; P[o + 1] += dy * s * w0; P[j] -= dx * s * w1; P[j + 1] -= dy * s * w1; } if (it % 3 === 2 && !(b.loose > 0) && b.st !== 'in') for (let i = 1; i < N - 1; i++) this.off_(b, P, i * 4); }
    if (b.st !== 'help') { const nx = P[e], ny = P[e + 1]; if (abs(nx - L.x) + abs(ny - L.y) > 1e-9) { L.vx += (nx - L.x) / dt * .5; L.vy += (ny - L.y) / dt * .5; const v = hyp(L.vx, L.vy); if (v > .9) { L.vx *= .9 / v; L.vy *= .9 / v; } L.x = nx; L.y = ny; } }
    // wound in as far as it goes. A line that has caught on something comes loose by itself
    if ((b.st === 'sink' || b.st === 'rest') && b.out < .055) { const c = b.c; if (c) { b.c = null; c.b = null; this.bolt(c, .4); } this.home(b); this.say('in', { b, x: b.x }); } if (b.reel > .3 && b.st !== 'in' && b.st !== 'help') { if (hyp(L.x - (b.sx ?? 9), L.y - (b.sy ?? 9)) > .02) { b.sx = L.x; b.sy = L.y; b.snag = 0; } else if ((b.snag = (b.snag || 0) + dt) > 1.4) { b.loose = .8; b.snag = 0; } } else b.snag = 0; b.speed = hyp(L.x - x_, L.y - y_) / dt; b.go = [(L.x - x_) / dt, (L.y - y_) / dt]; b.still = b.speed < .03 ? b.still + dt : 0;
  }
  off_(b, P, j) {
    const { st } = this, x = P[j], y = P[j + 1], d = st.thing.at(x, y); if (d < .0035) { const [nx, ny] = st.thing.normal(x, y); P[j] += nx * (.0035 - d); P[j + 1] += ny * (.0035 - d); } for (const l of st.L) { if (x < l.x0 || x > l.x1 || b.crossed.has(l.i)) continue; const Y = yOn(l.P, x); if (y < Y - .002 || y > Y + SLAB) { if ((P[j + 3] <= Y && y > Y) || (P[j + 3] >= Y + SLAB && y < Y)) P[j + 1] = P[j + 3] <= Y ? Y - .002 : Y + SLAB; continue; } const up = P[j + 3] <= Y + SLAB * .5; const e = min(x - l.x0, l.x1 - x); if (e < .008) P[j] = x - l.x0 < l.x1 - x ? l.x0 - .001 : l.x1 + .001; else P[j + 1] = up ? Y - .002 : Y + SLAB; }
  }

  // ---- somebody is on the line. It pulls for a while and rests for a while, and whoever reels against a pull feels it
  fight(b, c, dt) {
    const q = LIFE[c.kind], L = b.L, big = c.big || 1, helps = this.B.filter(o => o.st === 'help' && o.c_ === c && o.reel > .3).length, pull = q.pull * big / (1 + .7 * helps); if ((c.rt -= dt) < 0) { c.run = c.run ? 0 : 1; c.rt = q.run[c.run ? 0 : 1] * (.7 + .6 * this.rnd()) * (this.gentle && c.run ? .7 : 1); if (c.run) { const a = (this.rnd() - .5) * 2.4 + (L.x > b.x ? 0 : PI); c.dir = [cos(a), abs(sin(a)) * .8 + .15]; this.say('run', { b, c, x: L.x, y: L.y }); } }
    const r = min(3 + helps, b.reel + .9 * helps), on = r > .25; let v = on ? .185 * r * (1 - .80 * (c.run ? min(1, pull) : 0)) * (q.slow || 1) : 0; if (c.run && !on) v = -(q.slow < .5 ? .15 : .085) * pull; v = clamp(v, -.16, .44); b.out = max(.02, b.out - v * dt); { let l = 0; for (let i = 1; i < N; i++) l += hyp(b.P[i * 4] - b.P[i * 4 - 4], b.P[i * 4 + 1] - b.P[i * 4 - 3]); if (b.out > l + .03) b.out = l + .03; } b.T = clamp(b.T + (c.run && on ? pull * 1.02 - .22 : -.75) * dt * (this.gentle ? .7 : 1), 0, 1.02); if (b.T > 1) { c.slips++; b.T = .40; b.out += .10; c.run = 1; c.rt = .5; const last = c.slips > (this.gentle ? 5 : 3) + (c.kind === 'oar' ? 2 : 0); this.say(last ? 'away' : 'slip', { b, c, x: L.x, y: L.y }); if (last) { this.drop(b); return; } }
    if (b.out < .085 || L.y < this.surf(L.x) - .004 && b.out < .16) this.land(b, c, helps);
  }
  land(b, c) {
    const L = b.L, light = BOOK[c.kind].light, count = this.state === 'tide', q = clamp((c.S / KINDS[c.kind].S[0] - 1) / max(.01, KINDS[c.kind].S[1] / KINDS[c.kind].S[0] - 1)), [lo, hi] = BOOK[c.kind].cm, cm = round(mix(lo, hi, q)), crew = [b, ...this.B.filter(o => o.st === 'help' && o.c_ === c)], isNew = count && !this.kept.has(c.kind); for (const o of crew) { const m = this.men.get(o.slot); if (m && count) { const l = o === b ? light : light >> 1; m.n += o === b; m.light += l; m.got.push(c.kind); this.light += l; } if (o !== b) { this.home(o); } } if (count) { this.caught++; this.kept.add(c.kind); this.fresh?.push(c.kind); }
    this.say('catch', { b, c, kind: c.kind, x: L.x, y: L.y, cm, light, fresh: isNew, crew: crew.map(o => o.slot), count }); this.poke(L.x, -.9, .022); this.C = this.C.filter(o => o !== c); b.c = null; b.last = { kind: c.kind, cm, t: this.t, fresh: isNew }; this.hang(b, c, count, cm); this.home(b);
  }

  // ---- lanterns: whoever was caught, as a light
  hang(b, c, count, cm) { const k = { id: ++this.ids, kind: c.kind, slot: b.slot, x: b.L.x, y: b.L.y, r: .0165 + .0048 * sqrt(BOOK[c.kind].light), a: 0, va: 0, t: 0, cm, count, seed: this.rnd() }; if (count) this.place(k); else k.go = 0; this.K.push(k); if (this.K.length > 90) this.K.splice(0, this.K.length - 90); }
  place(k, all = false) { const { st } = this, used = new Set(this.K.filter(o => o !== k && o.spot).map(o => o.spot)), dry = st.hang.filter(s => !used.has(s) && (all || s.y + s.c + .07 < this.level)), up = st.cord.filter(s => !used.has(s) && !s.low), cord = up.length ? up : st.cord.filter(s => !used.has(s) && s.y + s.c + .10 < this.level); let L = dry.length ? dry : cord.length ? cord : st.hang.filter(s => !used.has(s)); if (!L.length) L = [...st.cord, ...st.hang]; let best = L[0], bv = -9; for (const s of L) { let d = .5; if (dry.length) for (const o of used) d = min(d, hyp(o.x - s.x, o.y - s.y)); const v = dry.length ? min(d, .22) * 3 - abs(s.x - k.x) * .5 + this.rnd() * .1 : -abs(s.x - k.x); if (v > bv) { bv = v; best = s; } } k.spot = best; k.from = [k.x, k.y]; k.move = .001; k.span = clamp(hyp(best.x - k.x, best.y - k.y) * 2.2, .9, 2.4); }
  lanterns(dt) {
    const out = this.state === 'out'; if (out && this.st_ > 1.2) { this.next = (this.next || 0) - dt; if (this.next < 0) { this.next = .13; const k = this.K.find(k => k.count && !k.move && k.spot?.cord && this.st.hang.some(s => !this.K.some(o => o.spot === s) && s.y + s.c + .07 < this.level)); if (k) { this.place(k); this.say('swing', { kind: k.kind, x: k.x, y: k.y, i: this.K.indexOf(k) }); } } }
    for (const k of this.K) {
      k.t += dt; if (k.go !== undefined) { k.go += dt; if (k.go > 0) { const u = max(0, k.go - .2); k.y -= (.03 + .10 * u) * dt * min(1, u * 2); k.x += .03 * sin(k.t * 1.3 + k.seed * 9) * dt; k.spot = null; } continue; }
      const s = k.spot, hx = s.x, hy = s.y + s.c + k.r; if (k.move) { k.move += dt; const u = clamp(k.move / k.span), e = ease(u), [ax, ay] = k.from, mx = (ax + hx) / 2, my = min(ay, hy) - .05; k.x = (1 - e) ** 2 * ax + 2 * e * (1 - e) * mx + e * e * hx; k.y = (1 - e) ** 2 * ay + 2 * e * (1 - e) * my + e * e * hy; if (u >= 1) { k.move = 0; k.va = (hx - ax) * 3 + .5; this.say('hung', { kind: k.kind, x: hx, y: hy, slot: k.slot }); } }
      else { const w = .35 * sin(this.t * .7 + hx * 5) + .2 * sin(this.t * 1.7 + k.seed * 9); k.va += (-sin(k.a) * 30 - k.va * .9 + w) * dt; k.a += k.va * dt; const l = s.c + k.r; k.x = s.x + sin(k.a) * l; k.y = s.y + cos(k.a) * l; } } this.K = this.K.filter(k => !(k.go > 0 && k.y < this.st.box[1] - .06));
  }
}
