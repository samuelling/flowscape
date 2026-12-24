// Marbles on the run: how they roll, hop, knock into each other and get round, who is ahead, and who has won. Whatever isn't held by a hand is held by the wall itself.
// No picture and no sound in here. Units: the picture is 1 tall, x and y are counted from its middle, y goes down.
import { Soil, dice, lay, site, yOn, RAD, COL, BAR } from './track.js';
export { Soil, dice, site, RAD, BAR };
const { hypot: hyp, abs, min, max, sqrt, cos, sin, sign, round, floor, ceil, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const PULL = 1.9, LEAN = .54, HOP = .60, FAST = 2.3, SUB = 1 / 240, CELL = .05, POINTS = [5, 3, 2, 1], CUP = 10;   // how hard everything falls; how far a hand can tilt the world; how fast up a hop goes

// ---- one course, ready to be rolled on: pieces of edge to touch, rides that carry a marble, and for every place what lies below it
export class Course {
  constructor(st, plan, ways, seed) {
    Object.assign(this, { st, R: st.R, seed, tray: plan.tray, e: plan.L.e, at: plan.at, y0: plan.y0, y1: plan.y1, real: !!plan.L.real }); const rnd = dice(seed * 31 + 7), P = this.P = [...plan.gutters.map(g => ({ ...g })), ...ways.flatMap((w, k) => w.P.map((p, i) => ({ ...p, way: k, no: i })))]; P.forEach((p, i) => { p.i = i; measure(p); p.t0 = p.t1 = 0; }); this.ways = ways.length;
    // other real ledges are solid, too, where they don't come between
    const tight = (x, y) => P.some(p => p.kind !== 'loop' && p.kind !== 'turn' && x > min(p.P[0][0], p.P.at(-1)[0]) - .03 && x < max(p.P[0][0], p.P.at(-1)[0]) + .03 && abs(yOn(p.P, x) - y) < .052) || P.some(p => p.kind === 'turn' && p.P.some(q => hyp(q[0] - x, q[1] - y) < .04)); this.more = []; for (const L of st.L) { let run = []; const put = () => { if (run.length > 9 && climbs(run) < .012) { const p = { kind: 'ledge', P: run, real: run.slice(1).map(() => true), d: run.at(-1)[1] > run[0][1] ? 1 : -1, i: P.length, t0: 0, t1: 0 }; measure(p); P.push(p); this.more.push(p); } run = []; }; for (const q of L.P) { if (tight(q[0], q[1]) || st.hull.at(q[0], q[1]) < .02 || abs(q[0] - this.at(q[1])) < .03) put(); else run.push(q); } put(); }
    // the lift: up the shaft and out over the first run
    const m = this.at(this.y1), top = this.at(this.y0), out = plan.sy - RAD * 2.6; { const L = [[m, this.y1 - RAD]]; for (let y = this.y1 - .04; y > this.y0; y -= .02) L.push([this.at(y), y]); L.push([top, this.y0]); this.lift = ride(L); } this.mouth = [m, this.y1 - RAD]; this.top = [top, this.y0]; this.foot0 = plan.sy + RAD * 1.2; void out;
    this.loops = P.filter(p => p.kind === 'loop'); for (const p of this.loops) p.ride = ride(p.P);
    this.dress(rnd); this.cut(); this.table();
  }
  // bells to hop over, thin places to break through, and bars that push
  dress(rnd) {
    this.bells = []; this.glass = []; this.boosts = []; const runs = this.P.filter(p => p.kind === 'run' && p.way !== undefined), clear = (p, s, r) => this.bells.every(b => b.p !== p || abs(b.s - s) > r) && this.glass.every(g => g.p !== p || s < g.a - r || s > g.b + r) && this.boosts.every(g => g.p !== p || s < g.a - r || s > g.b + r);
    this.runs = runs; this.rnd = rnd; this.clear = clear; for (const p of runs) { if (p.len > .46 && rnd() < .62) { const a = p.len * mix(.16, .34, rnd()); this.boosts.push({ p, a, b: a + BAR * 2.2 }); } if (p.no > 0 && p.len > .30 && rnd() < (p.len > .6 ? .8 : .5)) { const s = p.len * mix(.45, .74, rnd()); if (clear(p, s, .10) && p.len - s > .11) this.bells.push({ p, s, i: this.bells.length, up: true, t: 0 }); } }
    for (const b of this.bells) { const q = this.on(b.p, b.s); Object.assign(b, { x: q[0], y: q[1] }); }
  }
  // thin places are only worth it where the way below is much further on. That is known once somebody has been down
  thin() {
    const { rnd, clear } = this, O = []; for (const p of this.runs) for (let s = .12; s < p.len - .14; s += .03) { const k = this.seg(p, s); if (p.real[k]) continue; const [x, y] = this.on(p, s), b = this.below(x, y + .03); if (b < 0) continue; const q = this.P[b]; if (q.way === undefined && q.kind !== 'gutter') continue; const win = this.when(b, x) - (p.t0 + (p.t1 - p.t0) * s / p.len); if (win < 1.0 || win > 5.5 || !clear(p, s, .09)) continue; let ok = true; for (let v = y + .02; v < yOn(q.P, x) - .02; v += .012) for (const u of [-.03, 0, .03]) if (this.R.thing.at(x + u, v) < RAD + .004) ok = false; if (ok) O.push({ p, s, win }); }
    for (let n = 0; n < 2 && O.length; n++) { const o = O.splice(rnd() * O.length | 0, 1)[0]; if (this.glass.some(g => g.p === o.p) || !clear(o.p, o.s, .10)) { n--; continue; } this.glass.push({ p: o.p, a: o.s - BAR * 1.15, b: o.s + BAR * 1.15, i: this.glass.length, open: 0, win: o.win }); } this.cut();
  }
  seg(p, s) { const S = p.S; let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } return a; }
  on(p, s) { const k = this.seg(p, clamp(s, 0, p.len)), l = p.S[k + 1] - p.S[k] || 1, t = clamp((s - p.S[k]) / l), a = p.P[k], b = p.P[k + 1]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  // pieces of edge with air on one side of them, and a grid that says which are near
  cut() {
    const L = []; for (const p of this.P) { if (p.kind === 'loop') continue; const G = this.glass.filter(g => g.p === p); for (let k = 1; k < p.P.length; k++) { const a = p.P[k - 1], b = p.P[k], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy); if (l < 1e-6) continue; let nx = dy / l, ny = -dx / l; if (p.kind === 'turn' ? (this.mid(p)[0] - a[0]) * nx + (this.mid(p)[1] - a[1]) * ny < 0 : ny > 0) { nx = -nx; ny = -ny; } const s = (p.S[k] + p.S[k - 1]) / 2, g = G.find(g => s > g.a && s < g.b); L.push(a[0], a[1], b[0], b[1], nx, ny, l, p.i, k - 1, g ? g.i : -1); if (p.kind === 'run') L.push(a[0], a[1] + .004, b[0], b[1] + .004, -nx, -ny, l, p.i, k - 1, g ? g.i : -1); } }
    for (const e of this.e ? [this.e] : [-1, 1]) { let a = null; for (let y = this.foot0; y <= this.y1 - RAD * 2 - .012; y += .03) { const b = [this.at(y) + e * (RAD + .005), y]; if (a) { const l = hyp(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * e, ny = -(b[0] - a[0]) / l * e; L.push(...a, ...b, nx, ny, l, -1, 0, -1); } a = b; } }
    this.seg_ = new Float32Array(L); this.n = L.length / 10; const w = this.gw = ceil((this.R.asp + .2) / CELL), h = this.gh = ceil(1.2 / CELL), B = Array.from({ length: w * h }, () => []), r = RAD + .012; for (let i = 0; i < this.n; i++) { const g = i * 10, S = this.seg_; for (let y = floor((min(S[g + 1], S[g + 3]) - r + .6) / CELL); y <= (max(S[g + 1], S[g + 3]) + r + .6) / CELL; y++) for (let x = floor((min(S[g], S[g + 2]) - r + this.R.asp / 2 + .1) / CELL); x <= (max(S[g], S[g + 2]) + r + this.R.asp / 2 + .1) / CELL; x++) if (x >= 0 && y >= 0 && x < w && y < h) B[y * w + x].push(i); } this.cells = B.map(b => Int16Array.from(b));
  }
  mid(p) { return p.mid ||= [(p.P[0][0] + p.P.at(-1)[0]) / 2, (p.P[0][1] + p.P.at(-1)[1]) / 2]; }
  near(x, y) { const u = floor((x + this.R.asp / 2 + .1) / CELL), v = floor((y + .6) / CELL); return u < 0 || v < 0 || u >= this.gw || v >= this.gh ? NONE : this.cells[v * this.gw + u]; }
  // what lies below a place
  table() { const n = ceil(this.R.asp / COL * 2), T = this.under = Array.from({ length: n }, () => []); for (const p of this.P) { if (p.kind === 'loop' || p.kind === 'turn') continue; const a = min(p.P[0][0], p.P.at(-1)[0]), b = max(p.P[0][0], p.P.at(-1)[0]); for (let i = max(0, floor((a + this.R.asp / 2) / COL * 2)); i < n; i++) { const x = (i + .5) * COL / 2 - this.R.asp / 2; if (x > b) break; if (x >= a) T[i].push([yOn(p.P, x), p.i]); } } for (const L of T) L.sort((a, b) => a[0] - b[0]); }
  below(x, y) { const L = this.under[clamp(floor((x + this.R.asp / 2) / COL * 2), 0, this.under.length - 1)]; for (const q of L) if (q[0] > y - .010) return q[1]; return -1; }
  // how far down the course a place on a piece is, in seconds for somebody who doesn't dawdle
  when(i, x) { const p = this.P[i], a = p.P[0][0], b = p.P.at(-1)[0], f = clamp((x - a) / ((b - a) || 1)); return mix(p.t0, p.t1, p.kind === 'ledge' && p.d < 0 ? 1 - f : f); }
  solid(x, y) { return this.st.solid.at(x, y); } normal(x, y) { return this.st.solid.normal(x, y); }
}
const NONE = new Int16Array(0), measure = p => { p.S = [0]; for (let k = 1; k < p.P.length; k++) p.S.push(p.S[k - 1] + hyp(p.P[k][0] - p.P[k - 1][0], p.P[k][1] - p.P[k - 1][1])); p.len = p.S.at(-1); }, climbs = P => { let lo = -9, c = 0; const d = P.at(-1)[1] > P[0][1] ? P : P.slice().reverse(); for (const p of d) { lo = max(lo, p[1]); c = max(c, lo - p[1]); } return c; };
const ride = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S, l: S.at(-1), at(s) { let a = 0, b = S.length - 1; s = clamp(s, 0, S.at(-1)); while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } const t = (s - S[a]) / (S[b] - S[a] || 1), l = S[b] - S[a] || 1; return [mix(P[a][0], P[b][0], t), mix(P[a][1], P[b][1], t), (P[b][0] - P[a][0]) / l, (P[b][1] - P[a][1]) / l]; } }; };

// ---- everybody
export class Race {
  constructor(st, { seed = 1, bots = 3, gentle = false } = {}) { Object.assign(this, { st, seed, gentle, wild: false, skill: .55, men: new Map(), M: [], state: 'lobby', st_: 0, t: 0, ev: [], n: 0, laps: 3, course: null, next: null, wall: bots, cup: 1, table: [], clock: 0, rnd: dice(seed * 77 + 5) }); }
  get st0() { return this.st_; } say(k, o = {}) { this.ev.push({ k, ...o }); } take() { const e = this.ev; this.ev = []; return e; }
  // ---- who is there
  join(slot, name) { if (this.men.has(slot)) return; this.men.set(slot, { slot, name, score: 0 }); const b = this.M.filter(m => m.slot < 0); if (this.state === 'lobby' && this.M.length > 7 && b.length) this.drop(b[0]); if (this.state === 'lobby') this.enter(slot, name); this.say('join', { slot }); }
  leave(slot) { const m = this.men.get(slot); if (!m) return; this.men.delete(slot); const b = this.M.find(q => q.slot === slot); if (b) this.drop(b); this.say('leave', { slot }); }
  drop(m) { this.M.splice(this.M.indexOf(m), 1); this.say('gone', { m }); }
  marble(slot, name, skill = 1) { return { id: this.uid = (this.uid || 0) + 1, slot, name, skill, x: 0, y: 0, vx: 0, vy: 0, w: 0, a: this.rnd() * 6.28, r: RAD, lean: 0, ln: 0, on: -1, nx: 0, ny: -1, air: 0, hop: 9, held: 0, slam: false, dizzy: 0, ride: null, lap: 0, done: 0, far: 0, best: -9, now: 0, slow: 0, ax: 9, ay: 9, idle: 0, place: 1, bar: -1, flash: 0, push: 0, tick: this.rnd(), want: 0, live: true, fresh: 0 }; }
  enter(slot, name, skill) { const m = this.marble(slot, name, skill), T = this.course?.tray; if (T) { m.x = T.x + (this.rnd() * 2 - 1) * T.w * .8; m.y = T.y + .02; } this.M.push(m); this.say('drop', { m }); return m; }
  // ---- a new course can be made while everybody is still rolling on the old one
  use(course) { this.course = course; this.laps = clamp(round(32 / (course.time + course.lift.l / 1.5)), 2, 9); for (const m of this.M) { m.ride = null; m.on = -1; m.best = -9; m.far = 0; m.idle = 0; } this.say('course', { course }); }
  // everybody up into the tray
  grid() {
    const C = this.course; this.state = 'grid'; this.st_ = 0; this.n++; this.clock = 0; this.count = 4; const T = C.tray, was = new Map(this.M.map(m => [m.slot >= 0 ? m.slot : m.name, m])), order = []; for (const p of this.men.values()) order.push([p.slot, p.name, 1]); const wall = this.men.size < 2 ? this.wall : this.wild ? max(0, min(3, 8 - this.men.size)) : 0; for (let i = 0; i < wall; i++) order.push([-1 - i, WALL[i], this.skill + (i % 3 - 1) * .06]);
    order.sort((a, b) => (was.get(b[0] >= 0 ? b[0] : b[1])?.place ?? 5) - (was.get(a[0] >= 0 ? a[0] : a[1])?.place ?? 5)); const n = order.length, gap = min(.036, T.w * 1.9 / n); this.M = order.map(([slot, name, skill], i) => { const o = was.get(slot >= 0 ? slot : name), m = this.marble(slot, name, skill); m.x0 = o ? o.x : T.x; m.y0 = o ? o.y : T.y - .06; if (o) { m.a = o.a; m.id = o.id; } const k = C.e ? C.e * (n / 2 - .5 - i) : (i % 2 ? 1 : -1) * ceil(i / 2) * -1 + (n % 2 ? 0 : .5); m.x1 = T.x + k * gap; m.y1 = T.y - RAD - .001; m.x = m.x0; m.y = m.y0; m.place = i + 1; return m; }); this.say('grid', { n: this.n });
  }
  begin() { if (this.state === 'cup') { for (const p of this.men.values()) p.score = 0; this.scores = new Map(); this.n = 0; } if (this.state === 'lobby') { this.scores = new Map(); this.n = 0; for (const p of this.men.values()) p.score = 0; } this.table = []; this.grid(); }
  key(m) { return m.slot >= 0 ? m.slot : m.name; } score(m) { return this.scores?.get(this.key(m)) || 0; }

  step(dt, hands) {
    const C = this.course; this.t += dt; this.st_ += dt; if (!C) return; const S = this.state; for (const b of C.bells) if (!b.up && (b.t += dt) > 2.6) { b.up = true; b.t = 0; } for (const g of C.glass) if (g.open > 0 && (g.open -= dt) <= 0) this.say('mend', { g });
    if (S === 'grid') { const k = this.st_ < .9 ? this.st_ / .9 : 1, e = k * k * (3 - 2 * k); for (const m of this.M) { m.x = mix(m.x0, m.x1, e); m.y = mix(m.y0, m.y1, e) - .05 * sin(k * PI); m.a += (1 - k) * dt * 9; m.vx = m.vy = m.w = 0; this.steer(m, hands, dt); } const c = 3 - floor((this.st_ - 1.1) / .75); if (this.st_ > 1.1 && c < this.count && c > 0) { this.count = c; this.say('count', { n: c }); } if (this.st_ > 1.1 + .75 * 3) { this.state = 'race'; this.st_ = 0; this.clock = 0; this.say('go'); } return; }
    if (S === 'race' || S === 'board') this.clock += dt; const n = max(1, ceil(dt / SUB - .01)), h = dt / n; for (const m of this.M) { this.steer(m, hands, dt); m.fresh = max(0, m.fresh - dt); } for (let i = 0; i < n; i++) this.sub(h); this.rank(dt);
    if (S === 'race') { const men = this.M.filter(m => m.slot >= 0), race = men.length ? men : this.M; if (this.M.every(m => m.done) || (this.first && (this.clock - this.first > 14 || (race.every(m => m.done) && this.clock - this.first > 1.2)))) this.board(); }
  }
  board() { const M = this.M.slice().sort((a, b) => (a.done ? a.done : 1e6 - a.far) - (b.done ? b.done : 1e6 - b.far)); this.scores ||= new Map(); this.table = M.map((m, i) => { m.place = i + 1; const p = i < min(POINTS.length, max(1, M.length - 1)) ? POINTS[i] : 0, s = this.score(m) + p; this.scores.set(this.key(m), s); if (m.slot >= 0) this.men.get(m.slot).score = s; return { slot: m.slot, name: m.name, points: p, score: s, time: m.done, m }; }); this.first = 0; const top = this.table.slice().sort((a, b) => b.score - a.score); this.champ = top[0].score >= CUP && (top.length < 2 || top[0].score > top[1].score) ? top[0] : null; this.state = this.champ ? 'cup' : 'board'; this.st_ = 0; this.say(this.state, { table: this.table, champ: this.champ }); }

  // ---- what each marble wants
  steer(m, hands, dt) {
    if (m.slot >= 0) { const w = hands?.get(m.slot); m.lean = w ? clamp(w.lean, -1, 1) : 0; if (w?.tap) m.held = .13; } else this.think(m, dt); m.ln += (m.lean - m.ln) * (1 - Math.exp(-dt * 16)); m.held = max(0, m.held - dt); m.hop += dt; m.dizzy = max(0, m.dizzy - dt); m.push = max(0, m.push - dt); m.flash *= Math.exp(-dt * 5); if (m.held > 0 && !m.ride && this.state !== 'grid') this.tap(m);
  }
  // a tap: a hop from the ground, a slam in the air
  tap(m) { if (m.air < .10 && m.hop > .22) { const u = m.vx * m.nx + m.vy * m.ny, k = max(0, HOP - u); m.vx += (m.nx * .35) * k; m.vy += (m.ny * .35 - .65) * k; m.air = .2; m.hop = 0; m.held = 0; m.on = -1; this.say('hop', { m, x: m.x, y: m.y }); } else if (m.air > .02 && m.hop > .10 && !m.slam && m.hop < 9 || (m.air > .22 && !m.slam)) { if (m.hop < .10) return; m.slam = true; m.vy = max(m.vy, .1) + 1.15; m.vx *= .72; m.held = 0; this.say('slam', { m, x: m.x, y: m.y }); } }
  // the wall's own marbles: they know the way, and make mistakes
  think(m, dt) {
    const C = this.course, i = m.on >= 0 ? m.on : C.below(m.x, m.y), p = C.P[i]; if (!p) { m.lean = sign(C.mouth[0] - m.x) * .5; return; } m.tick += dt; if (m.tick > m.nap) { m.tick = 0; m.nap = .25 + this.rnd() * .5; m.mood = 1 - (1 - m.skill) * (.25 + .9 * this.rnd()); } m.nap ??= .3; m.mood ??= m.skill; m.lean = p.d * clamp(m.mood, .15, 1);
    if (m.air < .05 && m.hop > .35) { const s = this.along(p, m.x); for (const b of C.bells) if (b.p === p && b.up) { const e = b.s - s, v = max(.2, abs(m.vx)); if (e > 0 && e < v * .16 + .012) { if (b.of !== m.id || b.no !== m.lap) { b.of = m.id; b.no = m.lap; m.see = this.rnd() < .35 + .6 * m.skill; } if (m.see) m.held = .05; } } for (const g of C.glass) if (g.p === p && g.open <= 0) { const e = g.a - s, v = max(.2, abs(m.vx)); if (e > 0 && e < v * .30 && e > v * .16) { if (m.g !== g || m.gl !== m.lap) { m.g = g; m.gl = m.lap; m.dive = this.rnd() < m.skill * .55; } if (m.dive) m.held = .05; } } }
    if (m.air > .10 && !m.slam && m.dive && m.g) { const s = this.along(p, m.x); if (s > m.g.a - .012 && s < m.g.b - .01 && C.P[C.below(m.x, m.y)] === m.g.p) { m.held = .05; m.dive = false; } }
  }
  along(p, x) { const a = p.P[0][0], b = p.P.at(-1)[0]; return clamp((x - a) / ((b - a) || 1)) * p.len; }

  // ---- a small step of everything
  sub(h) {
    const C = this.course, S = C.seg_, M = this.M; for (const m of M) {
      if (m.ride) { this.carry(m, h); continue; } const lead = m.gain || 1, q = m.ln * LEAN * (m.dizzy > 0 ? .35 : 1), k = m.air > .05 ? .62 : 1; m.vx += PULL * sin(q) * k * h * lead; m.vy += PULL * (m.air > .05 ? 1 : cos(q)) * h; const v = hyp(m.vx, m.vy), top = m.push > 0 ? FAST * 1.15 : FAST; if (v > top) { const f = 1 - (1 - top / v) * min(1, h * 9); m.vx *= f; m.vy *= f; } const dr = 1 - (m.air > .05 ? .04 : .13) * h; m.vx *= dr; m.vy *= dr; m.x += m.vx * h; m.y += m.vy * h; m.a += m.w * h; m.air += h; m.on = m.air < .03 ? m.on : -1;
      const L = C.near(m.x, m.y); for (let q = 0; q < L.length; q++) {
        const g = L[q] * 10, ax = S[g], ay = S[g + 1], dx = S[g + 2] - ax, dy = S[g + 3] - ay, l = S[g + 6], gl = S[g + 9]; if (gl >= 0 && C.glass[gl].open > 0) continue; const nx = S[g + 4], ny = S[g + 5], ex = m.x - ax, ey = m.y - ay, d = ex * nx + ey * ny; if (d < -RAD * .75 || d > RAD) continue; const t = (ex * dx + ey * dy) / (l * l); if (t >= 0 && t <= 1) this.touch(m, nx, ny, RAD - d, h, S[g + 7], gl, false); else { const u = t < 0 ? 0 : 1, vx = m.x - ax - dx * u, vy = m.y - ay - dy * u, e = hyp(vx, vy); if (e < RAD && e > 1e-6 && d > 0) this.touch(m, vx / e, vy / e, RAD - e, h, S[g + 7], gl, false); } }
      const d = C.solid(m.x, m.y); if (d < RAD) { const [nx, ny] = C.normal(m.x, m.y); this.touch(m, nx, ny, RAD - d, h, -1, -1, C.R.thing.at(m.x, m.y) < RAD + .004); }
      // a bell stands in the way
      for (const b of C.bells) if (b.up && abs(m.x - b.x) < .016 && m.y > b.y - .040 && m.y < b.y) { b.up = false; b.t = 0; m.vx *= .30; m.vy = -.16; m.flash = 1; this.say('bell', { m, b, x: b.x, y: b.y - .02 }); }
      // places that carry
      for (const p of C.loops) if (m.fresh <= 0 && abs(m.x - p.P[0][0]) < .15 && abs(m.y - p.P[0][1]) < .20) { for (let k = 0; k < p.P.length * .5; k += 3) { const a = p.P[k]; if (hyp(m.x - a[0], m.y - a[1]) < (k ? .011 : .020) && m.vx * p.d > (k ? .05 : -.3)) { m.ride = { R: p.ride, s: p.ride.S[k], v: max(1.0, hyp(m.vx, m.vy)), p }; m.slam = false; this.say('loop', { m, x: m.x, y: m.y }); break; } } if (m.ride) break; } if (!m.ride && m.y > C.mouth[1] - RAD * 2.1 && (C.e ? (m.x - C.mouth[0]) * C.e < RAD * 1.1 : abs(m.x - C.mouth[0]) < RAD * 1.1)) { m.ride = { R: C.lift, s: 0, v: 1.0, up: true }; m.slam = false; this.lap(m); }
    }
    // knocking into each other
    for (let i = 0; i < M.length; i++) { const a = M[i]; if (a.ride) continue; for (let j = i + 1; j < M.length; j++) { const b = M[j]; if (b.ride) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d >= RAD * 2 || d < 1e-6) continue; const nx = dx / d, ny = dy / d, o = (RAD * 2 - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v >= 0) continue; const J = -v * (1 + (v < -.12 ? .92 : 0)) / 2, more = v < -.25 ? 1.12 : 1, va = a.vx * nx + a.vy * ny, vb = -(b.vx * nx + b.vy * ny); a.vx -= J * nx * (vb > va ? more : 1); a.vy -= J * ny; b.vx += J * nx * (va >= vb ? more : 1); b.vy += J * ny; if (v < -.22) { a.flash = b.flash = min(1, -v); this.say('clack', { a, b, m: va >= vb ? a : b, v: -v, x: a.x + nx * RAD, y: a.y + ny * RAD }); } } }
  }
  touch(m, nx, ny, o, h, i, gl, thing) {
    m.x += nx * o; m.y += ny * o; const v = m.vx * nx + m.vy * ny; if (v >= 0) { return; } const C = this.course, floor_ = ny < -.45, hard = -v; let e = thing ? .55 : hard > .32 ? .26 : 0; if (m.slam && floor_) { if (gl >= 0 && C.glass[gl].open <= 0) { C.glass[gl].open = 4.2; m.slam = false; m.vy *= .35; this.say('glass', { m, g: C.glass[gl], x: m.x, y: m.y + RAD }); return; } e = .12; m.slam = false; this.shock(m, nx, ny); }
    const j = hard * (1 + e); m.vx += nx * j; m.vy += ny * j; const tx = -ny, ty = nx, vt = m.vx * tx + m.vy * ty - m.w * RAD, f = clamp(-vt / 3.5, -.62 * j, .62 * j); m.vx += tx * f; m.vy += ty * f; m.w -= f * 2.5 / RAD;   // a solid ball takes two fifths of it into its turning
    if (hard > .30) this.say(thing ? 'knock' : 'land', { m, v: hard, x: m.x - nx * RAD, y: m.y - ny * RAD, i }); if (thing && hard > .30) m.flash = 1; if (floor_) { m.air = 0; m.nx = nx; m.ny = ny; if (i >= 0) m.on = i; }
  }
  shock(m, nx, ny) { this.say('shock', { m, x: m.x - nx * RAD, y: m.y - ny * RAD }); for (const o of this.M) { if (o === m || o.ride) continue; const dx = o.x - m.x, dy = o.y - m.y, d = hyp(dx, dy); if (d > .15) continue; const k = .85 * (1 - d / .15) + .22; o.vx += (dx / (d || 1)) * k; o.vy -= .30 * k + .12; o.dizzy = .5; o.flash = 1; this.say('hit', { m: o, by: m, x: o.x, y: o.y }); } }
  // on a ride. Nobody passes, and nobody sits on top of anybody
  carry(m, h) {
    const q = m.ride; q.v += ((q.up ? 1.55 : 1.35) - q.v) * min(1, h * 5); let s = q.s + q.v * h; for (const o of this.M) if (o !== m && o.ride && o.ride.R === q.R && o.ride.s >= q.s && (o.ride.s > q.s || o.id < m.id)) s = min(s, max(q.s, o.ride.s - RAD * 2.05)); q.s = s; const [x, y, tx, ty] = q.R.at(s); m.a += (q.up ? 6 : q.v / RAD * (q.p?.d || 1)) * h; m.x = x; m.y = y; m.vx = tx * q.v; m.vy = ty * q.v; m.air = .06; m.on = -1; if (s < q.R.l - 1e-4 || q.park) return;
    if (q.up) { if (m.done) { this.park(m); return; } const e = this.course.e; m.ride = null; m.vx = e ? e * .55 : m.ln ? sign(m.ln) * max(.22, abs(m.ln) * .5) : m.slot < 0 ? (this.side(m)) * .4 : (m.id % 2 ? .25 : -.25); m.vy = e ? -.05 : -.30; m.x += sign(m.vx) * .004; m.fresh = .3; this.say('out', { m, x, y }); } else { const p = q.p; m.ride = null; m.fresh = .35; m.vx = p.out[0] * q.v * .7; m.vy = p.out[1] * q.v * .7; }
  }
  side(m) { return m.way = this.rnd() < .5 ? -1 : 1; }
  // through the line. The last lap ends up in the tray
  lap(m) { if (this.state !== 'race' && this.state !== 'board' && this.state !== 'cup') { this.say('lift', { m, x: m.x, y: m.y }); m.best = -9; return; } if (m.done) return; m.lap++; m.best = -9; m.now = 0; if (this.state === 'race' && m.lap >= this.laps) { m.done = this.clock; m.place = this.M.filter(o => o.done && o !== m).length + 1; if (!this.first) this.first = this.clock; this.say('finish', { m, place: m.place, x: m.x, y: m.y }); } else this.say('lap', { m, lap: m.lap, last: m.lap === this.laps - 1, x: m.x, y: m.y }); }
  park(m) { m.x = this.course.top[0]; m.y = this.course.top[1]; m.ride = null; m.live = false; const T = this.course.tray, n = this.M.length, i = m.place - 1, gap = min(.036, T.w * 1.9 / n), k = this.course.e ? -this.course.e * (n / 2 - .5 - i) : (i - (n - 1) / 2); m.ride = { R: ride([[m.x, m.y], [T.x + k * gap, T.y - RAD - .001]]), s: 0, v: .9, park: true }; }
  // ---- how far everybody is
  rank(dt) {
    const C = this.course, T = C.time || 10; for (const m of this.M) {
      if (m.done) { m.far = 1e3 - m.place; continue; } if (m.ride) m.now = m.ride.up ? 0 : mix(m.ride.p.t0, m.ride.p.t1, m.ride.s / m.ride.R.l); else if (m.on >= 0 && C.P[m.on].t1) m.now = clamp(C.when(m.on, m.x), 0, T); m.far = m.lap + m.now / (T + 1e-6) * .999;
      // somebody who comes to nothing: hardly moved for a while, or rolling to and fro in the same place
      if (m.now > m.best + .05 || m.ride) { m.best = m.now; m.slow = 0; } else m.slow += dt; if (m.ride || hyp(m.x - m.ax, m.y - m.ay) > .055) { m.ax = m.x; m.ay = m.y; m.idle = 0; } else m.idle += dt; const eager = m.slot < 0 || abs(m.lean) > .3; if (m.idle > (eager ? 1.7 : 7) || m.slow > (eager ? 7 : 14)) { m.slow = 3; this.puff(m); }
    }
    const L = this.M.slice().sort((a, b) => b.far - a.far), lead = L.find(m => !m.done)?.far ?? 0; L.forEach((m, i) => { if (!m.done && this.state === 'race') { if (m.place !== i + 1) { if (i + 1 < m.place && this.clock > 2) this.say('pass', { m, place: i + 1 }); m.place = i + 1; } } m.gain = this.state === 'race' ? 1 + .16 * clamp((lead - m.far) * 1.6) : 1; });
    for (const m of this.M) { if (m.ride || m.air > .03 || m.on < 0) { m.bar = -1; continue; } const p = C.P[m.on]; if (!p) continue; const s = this.along(p, m.x), b = floor(s / BAR); if (b !== m.bar) { m.bar = b; this.say('bar', { m, p, b, real: !!p.real?.[C.seg(p, s)], v: hyp(m.vx, m.vy), x: m.x, y: m.y + RAD }); } for (const g of C.boosts) if (g.p === p && s > g.a && s < g.b && m.push <= 0) { m.push = .5; const l = hyp(m.vx, m.vy) || 1; m.vx += p.d * .55; void l; this.say('boost', { m, g, x: m.x, y: m.y + RAD }); } }
  }
  // the wall helps somebody who can't get on
  puff(m) { const C = this.course; m.idle = 0; const i = C.below(m.x, m.y), d = i >= 0 ? C.P[i].d : sign(C.mouth[0] - m.x); m.vy = -.75; m.vx = d * .55; m.puffs = (m.puffs || 0) + 1; this.say('puff', { m, x: m.x, y: m.y }); }
}
export const WALL = ['Slate', 'Moss', 'Copper', 'Ink', 'Clay', 'Frost', 'Ash'];

// ---- how a course is chosen: some ways down are laid, each is rolled down once, and what is fast, real and fair stays
export function* choose(st, seed) {
  let spare = null; for (let go = 0; go < 7 && !(spare && go > 4); go++) {
    const s = seed + go * 1013, plan = yield* lay(st.R, st.A, s, { st }); if (!plan) continue; const rnd = dice(s * 17 + 3), sides = []; for (const e of plan.sides) { const G = []; for (const w of plan.L.ways[e].slice(0, 8)) { const c = new Course(st, plan, [w], s); yield; const t = yield* run(c, e); yield; if (t) G.push({ w, t, v: w.worth + rnd() * .5 - abs(t - 7) * .10 }); } G.sort((a, b) => b.v - a.v); sides.push(G); } if (sides.some(G => !G.length)) continue; let best = null; if (sides.length < 2) best = [sides[0][0]]; else { let v = -99; for (const a of sides[0].slice(0, 6)) for (const b of sides[1].slice(0, 6)) { const q = a.v + b.v - 3.2 * abs(a.t - b.t) / min(a.t, b.t) * 2; if (q > v) { v = q; best = [a, b]; } } }
    const c = new Course(st, plan, best.map(b => b.w), s), T = []; yield; for (const e of plan.sides) T.push(yield* run(c, e, true)); if (T.some(t => !t)) continue; c.time = max(...T); c.sides = T; guess(c); yield; c.thin(); yield; if (yield* rain(c)) return c; if (c.bad < 2) spare ||= c;
  } return spare;
}
// one marble goes down by itself. When it gets to every piece says how far on that piece is
function* run(c, e, keep = false) {
  const R = new Race(c.st, { seed: 3 }); R.course = c; const m = R.marble(-1, 'x', 1), T = c.tray; m.x = c.e ? T.x : c.at(c.y0) + e * .03; m.y = T.y + .01; m.ln = m.lean = e; R.M = [m]; const B = c.bells, seen = new Map(); c.bells = []; let t = 0, was = 0, n = 0; for (; t < 26; t += 1 / 120) { if (++n % 300 === 0) yield; const i = m.ride?.p ? m.ride.p.i : m.on >= 0 ? m.on : -1; if (i >= 0 && !seen.has(i)) seen.set(i, t); const p = c.P[i >= 0 ? i : c.below(m.x, m.y)]; m.ln = p ? p.d : m.ln; m.hop = 9; for (let k = 0; k < 2; k++) R.sub(1 / 240); if (m.ride?.up) break; if (hyp(m.vx, m.vy) < .05 && !m.ride) { was += 1 / 120; if (was > 1.2) { t = 99; break; } } else was = 0; } c.bells = B; R.ev = []; if (t > 25) return 0;
  if (keep) { const first = c.P.find(p => p.way !== undefined && seen.has(p.i)), way = c.P.filter(p => p.way === first?.way && p.kind !== 'gutter').sort((a, b) => a.no - b.no), T = way.map(p => seen.has(p.i) ? seen.get(p.i) : null); T.push(t); T[0] ??= 0;
    // one that it flew over lies in time between its neighbors
    for (let i = 1; i < T.length; i++) if (T[i] === null || T[i] < T[i - 1]) { let j = i; while (j < T.length - 1 && (T[j] === null || T[j] < T[i - 1])) j++; T[i] = mix(T[i - 1], T[j], 1 / (j - i + 1)); } way.forEach((p, i) => { p.t0 = T[i]; p.t1 = max(T[i] + .05, i + 1 < way.length ? T[i + 1] : T[i] + min(t - T[i], p.len / .7)); }); const g = c.P.find(p => p.kind === 'gutter' && p.d === -e); if (g) { g.t1 = t; g.t0 = t - g.len / .9; } }
  return t;
}
// ledges off the way: which way they lead, and to where
function guess(c) { for (const p of c.P) if (p.kind === 'gutter') { const k = c.time - p.t1; p.t0 += k; p.t1 += k; } for (let k = 0; k < 3; k++) for (const p of c.more) { let b = null; for (const d of [-1, 1]) { const q = d > 0 ? (p.P[0][0] < p.P.at(-1)[0] ? p.P.at(-1) : p.P[0]) : (p.P[0][0] < p.P.at(-1)[0] ? p.P[0] : p.P.at(-1)), i = c.below(q[0] + d * .03, q[1] + .02); if (i < 0 || (c.P[i].kind === 'ledge' && !c.P[i].t1)) continue; const t = c.when(i, q[0] + d * .03); if (climbsTo(p, d) < .03 && (!b || t > b.t)) b = { d, t }; } if (b) { p.d = b.d; p.t0 = max(.01, b.t - .5); p.t1 = b.t; } } }
const climbsTo = (p, d) => { const P = (p.P[0][0] < p.P.at(-1)[0]) === d > 0 ? p.P : p.P.slice().reverse(); let lo = -9, c = 0; for (const q of P) { lo = max(lo, q[1]); c = max(c, lo - q[1]); } return c; };
// marbles from everywhere: whoever comes to rest on a ledge that isn't needed proves that it is in the way
function* rain(c) {
  for (let go = 0; go < 6; go++) { const R = new Race(c.st, { seed: 5 + go }); R.course = c; const [x0, y0, x1, y1] = c.R.box; for (let i = 0; i < 14; i++) { const m = R.marble(-1 - i, 'r' + i, .9); let ok = false; for (let k = 0; k < 40 && !ok; k++) { m.x = mix(x0, x1, R.rnd()); m.y = mix(y0, y1, R.rnd() * .85); ok = c.solid(m.x, m.y) > RAD * 1.5 && c.below(m.x, m.y) >= 0; } if (ok) R.M.push(m); } const stuck = new Set(); for (let t = 0; t < 16 && R.M.length; t += 1 / 60) { R.step(1 / 60, null); for (const e of R.take()) { if (e.k === 'lift') R.M.splice(R.M.indexOf(e.m), 1); if (e.k === 'puff') { const i = c.below(e.m.x, e.m.y + .02), p = c.P[e.m.on >= 0 ? e.m.on : i]; stuck.add(p); R.M.splice(R.M.indexOf(e.m), 1); } } if ((t * 60 | 0) % 24 === 23) yield; } c.left = R.M.length; if (!stuck.size) return true; let off = 0; for (const p of stuck) if (p?.kind === 'ledge') { p.kind = 'none'; off++; } c.bad = [...stuck].filter(p => p && p.kind !== 'none').length; if (off) { c.P = c.P.map(p => p.kind === 'none' ? { ...p, P: [[9, 9], [9.1, 9]], S: [0, .1], real: [true], kind: 'ledge' } : p); c.more = c.more.filter(p => p.kind !== 'none'); c.cut(); c.table(); } else return false; } return false;
}
