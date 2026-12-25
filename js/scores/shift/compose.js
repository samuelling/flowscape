// Night Shift, the writing. The last one out puts the light off, and the machines begin.
// They have found a tape with two bars of disco on it: a bass, a bright guitar, violins, a trumpet, a tenor and a trombone, all played by people. The machines put it through one filter and open it very slowly. They cut it into pieces and play the pieces in another order, and they put a drum under it.
// One of them can speak. It knows eleven words, nearly all of them orders, and everything obeys: when it says left, the music goes left; down, and only the bottom of it is left; and when it says stop, it stops. Later it is given a tune, and then it sings what the tune does: up, up, down, on.
// What is on the tape is really played, every time anew, and really goes through one filter, one phaser and one sampler, as on such records.
import { Page, mod, clamp, mix, ease, curve } from '../studio/page.js';
import { chord, tune, sings, rhythm } from '../studio/tune.js';
export const BANKS = ['bank', '../day/bank:hc,ho,cr,sh,cg,tu,hd,tm'], WANT = ['kick', 'clap', 'snare', 'tick'];

export const RIG = {
  desk: { 'hall.t': 2.0, 'hall.damp': 6200, 'hall.pre': .022, 'room.t': .36, 'room.damp': 6800, 'echo.t': .366, 'echo.fb': .34, 'echo.hi': 4200, 'echo.lo': 380, 'echo.hall': .2, glue: .55, 'glue.at': .17, 'air.f': 120, 'air.q': 3, 'phase.t': 9, master: .5, side: 1.12 },
  rooms: { hall: .92, room: .30, drift: 9 },
  strips: {
    // the tape: everybody on it goes through one strip
    tbass: { to: 'loop', g: .74, lo: 34, wd: .1 }, tgtr: { to: 'loop', g: .64, lo: 300, wd: 1.2 }, tvio: { to: 'loop', g: .80, lo: 220, ens: 0, wd: 1.2 }, tbrs: { to: 'loop', g: .72, lo: 130 }, tdrm: { to: 'loop', g: .62, lo: 160, wd: 1.1 },
    loop: { chop: true, g: 1, lo: 36, hi: 420, res: 1.7, drv: 1.35, duck: .62, ph: .35, room: .05, hall: .05, wd: 1.05 },
    kick: { g: 1.0, lo: 20 }, clap: { g: 1.0, lo: 240, room: .26, hall: .06 }, hats: { g: 1.25, lo: 600, room: .08, wd: 1.2 }, crash: { g: .5, lo: 300, room: .1, hall: .16 }, sub: { g: .34, hi: 160, wd: 0, duck: .5 },
    bot: { g: .78, lo: 120, hi: 9500, drv: 1.5, ph: .30, ens: .22, room: .10, hall: .07, echo: .10, wd: 1.2 }, solo: { g: .74, lo: 170, hi: 9500, drv: 1.5, ph: .15, echo: .22, hall: .13, duck: .20, wd: 1.2 }, fx: { g: .30, lo: 60, hall: .3, echo: .3, wd: 1.3 }, hum: { g: .14, lo: 40, hi: 900, hall: .1 },
  },
  syn: {
    sub: { osc: [['sine', 0, 1, 0]], a: .008, r: .05, cut: 600, g: .5 },
    solo: { osc: [['saw', -5, 1, -.25], ['square', 5, .7, .25], ['saw', 0, .5, 0, -12]], a: .002, d: .16, s: .52, r: .035, cut: 1500, key: .55, env: 1.7, fa: .003, fd: .14, fs: .30, res: 1.5, pole: 4, drive: 2.0, vel: .6, g: .30 },
    zap: { osc: [['sine', 0, 1, 0], ['tri', 0, .4, 0]], a: .002, d: .16, s: 0, r: .05, cut: 9000, g: .5 },
    rise: { osc: [], noise: .5, a: 8, r: .05, cut: 300, key: 0, env: 5, fa: 8, fs: 1, res: 1.8, g: .30 }, fall: { osc: [], noise: .5, a: .005, r: 1.2, cut: 300, key: 0, env: 5, fd: .8, fs: 0, res: 1.1, g: .20 },
    hum: { osc: [['saw', 0, .5, -.3, -12], ['saw', 3, .5, .3, -12], ['sine', 0, 1, 0, 0]], a: 2, r: 1.5, cut: 240, key: 0, g: .3 },
  },
};
export const RING = { k: 'n', b: 'gu', s: 'hats', from: 67, v: .7, r: .2 };

// two bars of disco, two beats to a chord: steps above the key, the kind of chord
const HARM = [
  { major: false, H: [[0, 'm9'], [5, 'm7'], [10, 'dom9'], [3, 'maj7']] }, { major: true, H: [[2, 'm9'], [7, 'dom13'], [0, 'maj9'], [9, 'm7']] }, { major: true, H: [[9, 'm7'], [2, 'm9'], [5, 'maj7'], [4, 'm7']] },
  { major: true, H: [[5, 'maj7'], [4, 'm7'], [2, 'm7'], [0, 'maj9']] }, { major: false, H: [[0, 'm7'], [3, 'maj7'], [8, 'maj9'], [7, 'm7']] }, { major: true, H: [[5, 'maj9'], [7, 'dom9'], [4, 'm7'], [9, 'm9']] }, { major: false, H: [[8, 'maj7'], [10, 'dom9'], [0, 'm9'], [0, 'm7']] },
];
// fingers on the bass, half a bar. r: the ground, o: above it, s: the seventh or sixth, f: the fifth, n: on the way to the next, -: held
const LOW = ['r..r.o.r', 'r-o.r-o.', 'r--.r.oo', 'r.rr..on', 'r-.o..rn', 'r.r.o.sn', 'r-.fr-on', 'r..o.r.o'];
// the guitar, two bars. x: struck, X: harder, k: struck and held so that only the pick is heard
const CHOP = ['k.xkX.k.k.xkX.kxk.xkX.k.kxkxX.xk', '..x.kkX...x.kxX...x.kkX.x.xkk.X.', 'x..k..X.k.x...kXx..k..X.k.xkx.X.', 'k.k.X.k.k.k.X.kxk.k.X.k.kxkxX.kx'], BLOW = ['......x...x...............xx....', 'x..x..........x...........x.....', '..............xx..............xx', '....x..x............x..x..x.....', '................x..x..x.....x.x.'], STAB = ['x..x..x.........x..x..x...x.x...', '....x.x.....x.......x.x.....xxx.', 'x.....x...x.....x.....x...x.x.x.'];
// a tape cut up, half a bar at a time: which sixteenth is played instead of the one that is due
const CUTS = ['01230123', '01010123', '01234544', '00120123', '01230121', '01012323', '01230000'].map(s => [...s].map(Number));
// the orders, two bars: a word and the sixteenth it falls on
const ORDERS = {
  few: ['left:16 right:20', 'up:16 down:20', 'on:16 on:19 on:22', 'yes:16 no:20', 'left:16 left:19 right:24', 'down:16 up:24'], calm: ['up:0 down:4 left:8 right:12', 'left:0 right:4 left:8 right:12', 'on:0 off:4 on:8 off:12 on:14'],
  many: ['up:0 down:4 left:8 right:12 up:16 down:20 stop:24 go:28', 'on:0 off:4 on:6 off:12 on:14 left:16 right:20 up:24 down:28', 'left:0 left:3 right:8 right:11 up:16 up:19 down:24 down:27', 'up:0 up:3 up:6 down:8 down:11 down:14 left:16 right:19 left:22 stop:24 go:30', 'go:0 left:3 go:6 right:11 go:16 up:19 go:22 down:27', 'house:0 up:6 down:10 house:16 left:22 right:26', 'right:0 left:4 right:6 left:8 down:12 up:16 off:20 on:26 go:28', 'yes:0 yes:3 no:8 no:11 left:16 right:20 stop:24 go:27 go:30'],
};
const parse = s => s.split(' ').map(q => { const [w, x] = q.split(':'); return { w, x: +x }; }), FORM = [['a', 'b', 'a', 'c'], ['a', 'a', 'b', 'c'], ['a', 'b', 'b', 'c']], SAY = { a: [[.75, .75, .5, 1, -1], [.5, .5, 1, .75, .75, -.5], [-.5, .5, .5, .5, 1, 1], [.75, .75, 1, .5, -1], [1, .5, .5, -.5, .5, 1]], b: [[.75, .75, .5, .5, .5, 1], [.5, 1, .5, 1, -1], [1.5, .5, 1, -1], [.75, .75, .5, 2]], c: [[3, -1], [.75, .75, 2.5], [-1, 1, 2], [4]] };

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.key = Math.floor(this.u() * 12); this.bpm = this.r(121, 126); this.spb = 60 / this.bpm; this.sw = this.r(.014, .030); this.start(0, quick); }
  start(at, quick, from = 'drift') {
    this.trip++; const S = this.pot || this.sketch(); this.pot = null; while (S.n < 12) this.more(S); this.key = S.key; this.H = S.H; this.air = S.best.T; const two = k => { const a = this.other(k, LOW), b = this.other(k, LOW), c = this.other(k, LOW); return [a, b, a, c]; }; this.low = two('low'); this.chopG = this.other('gtr', CHOP); this.blow = this.other('blow', BLOW); this.stab = this.other('stab', STAB); this.vio = this.other('vio', ['long', 'line', 'stab']); this.cuts = (() => { const a = this.other('cut', CUTS), b = this.other('cut', CUTS); return [a, null, a, b]; })(); this.chant = [this.other('ord', ORDERS.many), this.other('ord', ORDERS.many)]; this.V = {}; this.solo = this.run();
    const n = quick ? { drift: 8, stir: 16, climb: 8, hold: 1, arrive: 64, glow: 8 } : { drift: 8, stir: this.pick([16, 24]), climb: 8, hold: 1, arrive: 64, glow: this.pick([8, 12]) }; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow'], W = { drift: 'Lights out', stir: 'Power on', climb: 'Overtime', hold: 'Stop', arrive: 'Night shift', glow: 'Clocking off' }; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name] * 4, key: this.key, word: W[name] }; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at;
  }
  // the tune the machine is given, four bars: a couple of dozen are tried and the best to sing is kept
  sketch() { const key = this.trip > 1 ? mod(this.key + this.pick([1, 2, 3, 5, 10])) : this.key, P = this.other('harm', HARM), F = this.other('form', FORM); return { key, H: P.H.map(c => chord(this, key, c, P.major)), n: 0, best: null, L: rhythm(F, { a: this.pick(SAY.a), b: this.pick(SAY.b), c: this.pick(SAY.c) }, 4) }; }
  more(S) { S.n++; const lo = 56, top = this.r(9, 13), T = tune(this, S.L, { at: b => S.H[mod(Math.floor(b / 2), 4)], bar: 4, key: S.key, lo, hi: lo + 17, half: true, free: 1.0, wide: 20, shape: b => { const k = b / 16; return lo + (k < .5 ? mix(4, 8, Math.sin(Math.PI * k / .5)) : k < .75 ? mix(6, top, ease((k - .5) / .25)) : mix(top, 4, ease((k - .75) / .25))); } }), v = sings(T); if (!S.best || v > S.best.v) S.best = { T, v }; }
  // eight bars of sixteenths for two fast hands. The top of each figure walks down the chords, every round starts a little higher than the last, and the last bar is a ladder
  run() {
    const O = [], K = this.pick([[0, 0, 1, 0], [0, 2, 0, 1], [2, 2, 0, 3], [3, 0, 3, 1]]); let t = 82; for (let c = 0; c < 16; c++) { const ch = this.H[c % 4], L = this.ladder(ch.pcs, 48, 98), r = c >> 2; if (c % 4 === 0) t = this.near(ch.pcs, 83 + [0, 3, 1, 5][r], 79, 92); else t = L.filter(m => m < t).at(-1) ?? t; const i = L.indexOf(t), c1 = L[i - 1], c2 = L[i - 2], c3 = L[i - 3]; if (c >= 14) { const up = this.ladder(ch.scale, t - 17, 96); for (let j = 0; j < 8; j++) O.push(up[(c - 14) * 8 + j] ?? up.at(-1)); continue; } O.push(...[[t, c1, c2, c1, t, c1, c2, c1], [c2, c1, t, c1, c2, c1, t, c1], [t, c1, c2, t, c1, c2, t, c1], [c3, c2, c1, t, c1, c2, c3, c2]][K[c % 4]]); }
    return O;
  }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; const from = name === 'build' ? 'climb' : name, s = this.sec(this.b), off = mod(this.b - this.zero, 4), at = name === 'build' && off ? this.b + 4 - off : this.b; if (from === s.name && name !== 'build') return; if (name !== 'build') this.zero = this.b; const i = this.secs.findIndex(q => q.at > this.b && q.name === from); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: at } : q);
    if (i < 0) { const keep = this.secs.filter(q => q.at <= this.b); if (at > this.b) { this.secs = keep; this.end = at; this.then = from; } else { this.start(this.b, true, from); } return; }
    const cut = this.secs[i].at - at; this.secs = [...this.secs.filter(q => q.at <= this.b && q.end > q.at), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return A.name === 'climb' || A.name === 'hold' ? null : 'build'; }
  // Which part of the long middle a bar is in: 1 orders, 2 the tune, 3 the filter closes and opens again, 4 two fast hands, 5 everybody
  part(inn, bars) { return inn < 16 ? 1 : inn < 32 ? 2 : inn < 40 ? 3 : inn < bars - 8 ? 4 : 5; }
  arc(t) { const a = super.arc(t); if (a.name === 'arrive') { const s = this.secs.findLast(q => q.name === 'arrive' && this.time(q.at) <= t) || this.sec(0), bars = (s.end - s.at) / 4; a.part = this.part(Math.floor(a.k * bars + 1e-6), bars); } return a; }
  // the one knob: how far the filter is open, in hertz
  knob(n, k, bar, bars) {
    if (n === 'drift') return curve(190, 430, k); if (n === 'stir') return curve(430, 2700, ease(k)); if (n === 'climb') return k < .5 ? curve(2700, 420, ease(k * 2)) : curve(420, 11000, ((k - .5) * 2) ** 1.3); if (n === 'hold') return 11000; if (n === 'glow') return curve(7000, 170, ease(k));
    const p = this.part(Math.floor(bar), bars); if (p === 3) { const j = (bar - 32) / 8; return j < .5 ? curve(12000, 260, ease(j * 2)) : curve(260, 12000, ((j - .5) * 2) ** 1.4); } const e = mod(bar, 8); return p !== 2 && e > 6 && bar < bars - 1 ? curve(13000, 900, ease(e - 6)) : 13000;
  }
  // for the light: how taut it is, and how far the filter is open, from nought to one
  feel(s, k, age) { const bars = (s.end - s.at) / 4, f = this.knob(s.name, k, k * bars, bars), [taut] = super.feel(s, k, age); return [taut, clamp(Math.log(f / 170) / Math.log(13000 / 170))]; }

  beat() {
    if (this.b >= this.end) { if (this.then) { const f = this.then; this.then = null; this.start(this.b, true, f); } else if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 32; } else this.start(this.b, false); }
    const b = this.b++, s = this.sec(b), n = s.name, spb = this.spb, t = this.T[b], E = []; if (this.T.length <= this.b) this.T.push(t + spb);
    const c = b - this.zero, q = mod(c, 4), inn = Math.floor((b - s.at) / 4), bars = (s.end - s.at) / 4, k = (b - s.at) / (s.end - s.at), left = s.end - b, A = n === 'arrive', C = n === 'climb', part = A ? this.part(inn, bars) : 0, X = (inn % 2) * 16 + q * 4, half = X >> 3, ch = this.H[half], nx = this.H[(half + 1) % 4], first = b === s.at;
    const at = x => t + (x + (mod(Math.round(x * 4), 2) === 1 && Math.abs(x * 4 - Math.round(x * 4)) < .05 ? this.sw : 0)) * spb, D = (p, v, d = spb, x, w = t) => this.dial(E, w, p, v, d, x), put = (o, x = 0) => E.push({ t: at(x) + (o.late || 0), ...o, late: undefined }), soft = (a = .004) => this.r(-a, a); this.now = ch; if (n === 'glow') { this.pot ||= this.sketch(); if (this.pot.n < 34) this.more(this.pot); }
    if (b === this.fresh) { this.last = {}; D('echo.t', spb * .75, .02); } if (first) E.push({ t, k: 'see', of: 'chord', first: A, name: n }); else if (A && q === 0 && [16, 32, 40, bars - 8].includes(inn)) E.push({ t, k: 'see', of: 'chord', first: inn === bars - 8 || inn === 40, name: n });

    // ---- what the machine says in these two bars, and what follows from it for every sixteenth
    const two = inn >> 1; let say = ''; if (n === 'stir' && inn >= 4 && two % 2 === 1) say = this.once('st' + s.at + two, () => this.pick(k < .5 ? ORDERS.few : ORDERS.calm)); if (part === 1) say = two % 4 === 3 ? this.once('ch' + s.at + two, () => this.other('ord', ORDERS.many)) : this.chant[two % 2]; if (part === 4 && two % 4 === 3) say = this.once('fo' + s.at + two, () => this.pick(ORDERS.few)); if (part === 5 && two % 4 === 3) say = 'stop:16 go:28';
    const W = say ? parse(say) : [], state = i => { let w = null; for (const o of W) if (o.x <= i) w = o; if (!w) return null; const hold = w.w === 'stop' ? 32 : w.w === 'off' ? 6 : 4; return i < w.x + hold && !['go', 'on', 'yes', 'no', 'house'].includes(w.w) ? w.w : null; }, dead = i => state(i) === 'stop' || n === 'hold';

    // ---- the desk: one knob, and whatever has just been ordered
    const hi = this.knob(n, k, inn + q / 4, bars), lev = { drift: .92, stir: 1, climb: left <= 16 ? mix(1, 1.5, 1 - left / 16) : 1, hold: 0, glow: .92 }[n] ?? { 1: 1, 2: .74, 3: 1, 4: .66, 5: .86 }[part], lo = C && left <= 16 ? curve(36, 520, 1 - left / 16) : 36; for (let i = 0; i < 4; i++) { const z = n === 'hold' ? 'stop' : state(X + i); if (i && z === this.st) continue; const same = z === this.st && !i; this.st = z; const w = at(i / 4), d = same ? spb : .010; D('loop.g', z === 'stop' || z === 'off' ? 0 : lev, z === 'stop' || z === 'off' ? .012 : d, false, w); D('loop.bal', z === 'left' ? -.88 : z === 'right' ? .88 : 0, .012, false, w); D('loop.hi', z === 'down' ? 330 : hi, d, true, w); D('loop.lo', z === 'up' ? 1100 : lo, d, true, w); }
    D('master', .5 * ({ drift: .92, stir: mix(.86, .92, k), climb: .92, hold: 1, glow: .94 }[n] ?? { 1: 1.12, 2: 1.12, 3: 1, 4: 1.14, 5: 1.16 }[part]), A && first ? .01 : spb); D('loop.res', C ? mix(1.7, 3.0, k) : n === 'arrive' && part !== 3 ? 1.1 : 1.9, spb); D('loop.ph', { drift: .55, stir: .45, climb: .6, glow: .6 }[n] ?? { 1: .25, 2: .3, 3: .65, 4: .3, 5: .22 }[part] ?? .3, spb); D('hall.t', n === 'hold' ? 3.6 : C ? mix(2, 3.4, k) : 2.0, .3); D('hum.g', n === 'drift' ? mix(.20, .05, k) : n === 'glow' ? mix(0, .20, k) : 0, spb);

    // ---- the tape. A bass, a guitar, violins, brass and a drummer, two bars, over and over
    const on = n !== 'hold', V = this.V, who = { drift: '', stir: k < .5 ? 'v' : 'vb', climb: 'vb', glow: k < .5 ? 'v' : '' }[n] ?? { 1: 'vb', 2: 'v', 3: 'vb', 4: 'b', 5: 'vb' }[part]; if (on) {
      const root = this.near([ch.bass], 34, 29, 40), cell = this.low[half], pc = i => ch.pcs[i % ch.pcs.length]; for (let i = 0; i < 4; i++) { const x = (X + i) % 8, z = cell[x]; if (z === '.' || z === '-') continue; let d = 1; while (x + d < 8 && cell[x + d] === '-') d++; const nr = this.near([nx.bass], root, 29, 41), m = z === 'r' ? root : z === 'o' ? root + 12 : z === 'f' ? this.near([mod(ch.root + 7)], root + 7, root + 3, root + 9) : z === 's' ? this.near([pc(1)], root + 10, root + 8, root + 14) : nr + (nr > root ? -1 : nr < root ? 1 : -2); put({ k: 'n', b: d > 1 ? 'bl' : 'bs', s: 'tbass', ch: 'bass', m, v: (z === 'r' ? .95 : z === 'o' ? .86 : .74) * this.r(.93, 1.05), d: (d * .25 + (d > 1 ? .10 : -.03)) * spb, r: .03, late: soft(.003), see: z === 'r' || z === 'o' ? 'bass' : undefined }, i / 4); }
      const G = V.gt = q % 2 ? V.gt || this.lay(ch, 3, 60, 77, 72, V.gt) : this.lay(ch, 3, 60, 77, 72, V.gt); for (let i = 0; i < 4; i++) { const z = this.chopG[X + i]; if (z === '.') continue; if (z === 'k') { put({ k: 'n', b: 'gx', s: 'tgtr', v: this.r(.30, .55), pan: .35, late: soft() }, i / 4); continue; } const up = i % 2; (up ? [...G].reverse() : G).forEach((m, j) => put({ k: 'n', b: 'gu', s: 'tgtr', ch: 'g' + j, m, v: (z === 'X' ? .95 : .68) * this.r(.9, 1.06), d: (z === 'X' ? .20 : .13) * spb, r: .03, pan: .35, late: j * .007 + soft(.003), see: j === 0 && z === 'X' ? 'pluck' : undefined }, i / 4)); }
      if (who.includes('v')) this.fiddle(put, X, ch, nx, spb);
      if (who.includes('b')) { const B = this.blow; for (let i = 0; i < 4; i++) if (B[X + i] === 'x') { const L = this.lay(ch, 3, 50, 78, 75, V.br); V.br = L; ['tb', 'ts', 'tp'].forEach((w, j) => put({ k: 'n', b: w, s: 'tbrs', m: L[j], v: .8 * this.r(.92, 1.05), d: .20 * spb, r: .06, pan: -.3 + .15 * j, late: soft(), see: j === 2 ? 'blow' : undefined }, i / 4)); } }
      for (let i = 0; i < 4; i++) { if (i !== 2) put({ k: 'n', b: 'hc', s: 'tdrm', ch: 'th', v: [.50, .28, 0, .36][i] * this.r(.8, 1.1), pan: .2, late: soft() }, i / 4); else put({ k: 'n', b: 'ho', s: 'tdrm', ch: 'th', v: .5 * this.r(.9, 1.1), d: .2 * spb, r: .04, pan: .2 }, .5); const g = 'x..x..x...x.x..x'[(q * 4 + i)]; if (g === 'x') put({ k: 'n', b: (q * 4 + i) % 3 === 0 ? 'tu' : 'cg', s: 'tdrm', v: this.r(.35, .7), pan: -.45, late: soft() }, i / 4); } if (q % 2) { put({ k: 'n', b: 'hd', s: 'tdrm', v: .8, pan: -.1, late: soft() }); put({ k: 'n', b: 'tm', s: 'tdrm', v: .6, pan: .5, late: soft() }); }
    }
    // the sampler: the tape is cut up. In the build the same piece comes back shorter and shorter
    const cutAt = (x, back, len, d) => E.push({ t: t + x * spb, k: 'chop', s: 'loop', at: back * spb, len: len * spb, d: d * spb, see: 'chop', who: len, v: 1 });
    if (C && inn >= 4) { const w = left <= 2 ? .0625 : left <= 4 ? .125 : left <= 8 ? .25 : left <= 12 ? .5 : 1; if (w === 1) { if (q) cutAt(0, q, 1, 1); } else { cutAt(0, w === .5 ? q % 1 + .5 : w, w, 1); } }
    else if (part === 1 || part === 4 || n === 'stir' && k > .5 || part === 5 && inn % 4 === 3) { const cu = part === 4 || n === 'stir' ? (inn % 4 === 3 ? this.cuts[half] : null) : inn % 4 >= 2 || part === 5 ? this.cuts[half] : null; if (cu) for (let i = 0; i < 4; i++) { const x = X % 8 + i, z = cu[x]; if (z === x) continue; let l = 1; while (i + l < 4 && cu[x + l] === z + l) l++; cutAt(i / 4, (x - z) / 4, l / 4, l / 4); i += l - 1; } }
    else if ((n === 'stir' || part === 2 || n === 'glow') && inn % 4 === 3 && q === 3) cutAt(0, .25, .25, 1);

    // ---- drums that are not on the tape
    const kick = (n === 'stir' || C && left > 16 || A && !(part === 3 && inn < 36 && inn >= 33) && !(part === 3 && inn === 39 && q > 1)) && !dead(X); if (kick) { put({ k: 'n', b: 'kick', s: 'kick', v: A ? 1 : .94, see: 'far' }); E.push({ t, k: 'duck', v: A ? 1 : .85, d: .46 * spb }); } else if (C && left <= 16 && left > 4) { put({ k: 'n', b: 'kick', s: 'kick', v: .7, see: 'far' }); E.push({ t, k: 'duck', v: .6, d: .4 * spb }); }
    if ((n === 'stir' && inn >= 8 || C && left > 16 || A && part !== 3) && q % 2 === 1 && !dead(X)) { put({ k: 'n', b: 'clap', s: 'clap', v: this.r(.84, .94), see: 'snap', late: .002 }); put({ k: 'n', b: 'hd', s: 'clap', v: this.r(.4, .55), pan: this.r(-.3, .3) }); }
    if (n === 'stir' && inn >= 4 || A && part !== 3 || part === 3 && inn >= 36) for (let i = 0; i < 4; i++) { if (dead(X + i)) continue; if (i === 2) put({ k: 'n', b: 'ho', s: 'hats', ch: 'h', v: (A ? .62 : .46) * this.r(.92, 1.05), d: .24 * spb, r: .05, pan: -.15 }, .5); else if (A) put({ k: 'n', b: 'tick', s: 'hats', ch: i === 3 ? 'h' : undefined, v: [.22, .16, 0, .26][i] * this.r(.8, 1.1), pan: -.2 }, i / 4); }
    if (C && left <= 16) { const g = left > 8 ? 1 : left > 4 ? 2 : 4; for (let i = 0; i < g; i++) put({ k: 'n', b: 'snare', s: 'clap', v: mix(.20, .62, 1 - left / 16) * (i % 2 ? .8 : 1), tr: 4 * (1 - left / 16) ** 2, see: g < 4 && !i ? 'snap' : undefined }, i / g); if (left === 16) put({ k: 'y', p: 'rise', s: 'fx', m: 60, v: .9, a: spb * 15, fa: spb * 15.5, d: spb * 16, r: .03 }); }
    if (first && A || A && q === 0 && (inn === 40 || inn === bars - 8)) { put({ k: 'n', b: 'cr', s: 'crash', v: .9 }); put({ k: 'y', p: 'fall', s: 'fx', m: 60, v: .8, d: .1 }); E.push({ t, k: 'n', b: 'kick', s: 'kick', v: .0001, see: 'big' }); } else if (A && q === 0 && inn % 8 === 0) put({ k: 'n', b: 'cr', s: 'crash', v: .5 });
    if (A && part !== 3 && q % 2 === 0 && !dead(X)) put({ k: 'y', p: 'sub', m: this.near([ch.bass], 34, 29, 40), v: .8, d: spb * 1.85 });

    // ---- the machine speaks
    const word = (w, x, m, v = .9, o = {}) => { const L = this.lay(ch, 2, 43, m - 2, m - 4, null); put({ k: 'n', b: w, s: 'bot', m, v, r: .05, see: 'say', who: w, ...o }, x); for (const [j, z] of L.entries()) put({ k: 'n', b: w, s: 'bot', m: z, v: v * .55, r: .05, pan: j ? .5 : -.5, ...o }, x); };
    const place = w => this.near(ch.pcs, { up: 64, down: 50, stop: 52, off: 50, on: 60, go: 62 }[w] ?? 57, 45, 67); for (const o of W) if (o.x >= X && o.x < X + 4) { const nxt = W.find(p => p.x > o.x)?.x ?? 32; word(o.w, (o.x - X) / 4, place(o.w), n === 'stir' ? .8 : .95, { d: Math.min(.95, (nxt - o.x) / 4 * .96) * spb }); if (o.w === 'left' || o.w === 'right') if (this.u() < .4) put({ k: 'y', p: 'zap', s: 'fx', m: 45, from: 93, gl: .05, v: .5, d: .16, pan: o.w === 'left' ? -.9 : .9 }, (o.x - X) / 4 + .25); }
    if (n === 'drift' && first) word('off', 0, place('off'), .7); if (n === 'drift' && left === 4) word('on', 0, place('on'), .8); if (n === 'hold' && first) word('stop', 0, place('stop'), 1); if (n === 'hold' && left === 1) word('go', 0, place('go') + 0, 1, { d: spb * .9 }); if (C && inn >= 4) { const g = left > 8 ? 4 : left > 4 ? 2 : 1; if (left % g === 0 && left > 1) word('up', 0, this.near(ch.pcs, mix(50, 67, 1 - left / 16), 47, 69), mix(.6, .9, 1 - left / 16), { d: spb * .7 }); } if (part === 3 && inn === 32 && q === 0) word('down', 0, place('down'), .9); if (part === 3 && inn === 36 && q === 0) word('up', 0, place('up'), .9); if (n === 'glow' && q === 0 && inn % 2 === 0 && left > 8) word('down', 0, this.near(ch.pcs, mix(58, 46, k), 43, 62), .6); if (n === 'glow' && left === 2) word('off', 0, place('off'), .7);
    // and sings what the tune does
    if (part === 2 || part === 5) { const pos = mod(inn, 4) * 4 + q, T = this.air; T.forEach((z, i) => { if (z.at < pos - .001 || z.at >= pos + .999 || dead(X + Math.round((z.at - pos) * 4))) return; const was = i ? T[i - 1].m : z.m, dir = z.m > was ? 'up' : z.m < was ? 'down' : i ? 'on' : 'go', last = i === T.length - 1, long = z.d >= 1.5, w = last ? long ? 'hol' : 'house' : long ? { up: 'gol', down: 'dol', on: 'onl', go: 'gol' }[dir] : dir, d = Math.min(z.d * .94, long ? 3 : .95) * spb, L = this.lay(ch, 3, 46, z.m, z.m, V.vox); V.vox = L; put({ k: 'n', b: w, s: 'bot', m: z.m, v: .98, d, r: .06, see: 'tune', who: { gol: 'up', dol: 'down', onl: 'on', hol: 'house' }[w] || w }, z.at - pos); L.filter(m => m < z.m - 2).slice(-2).forEach((m, j) => put({ k: 'n', b: w, s: 'bot', m, v: .58, d, r: .06, pan: j ? .55 : -.55 }, z.at - pos)); }); }

    // ---- two fast hands
    if (part === 4 || part === 5 && inn >= bars - 4 || part === 3 && inn >= 38) { const R = this.solo, bar8 = part === 3 ? 6 + inn - 38 : mod(inn - 40, 8), twin = part === 4 && inn >= bars - 16 || part === 5; for (let i = 0; i < 4; i++) { if (dead(X + i)) continue; const m = R[bar8 * 16 + q * 4 + i]; if (m === undefined) continue; put({ k: 'y', p: 'solo', id: 'a', m, v: (i === 0 ? .95 : .74) * (part === 3 ? .7 : part === 5 ? .72 : 1), d: spb * .235, pan: twin ? -.35 : 0, see: 'arp' }, i / 4); if (twin) { const L = this.ladder(ch.pcs, m - 10, m - 3); if (L.length) put({ k: 'y', p: 'solo', id: 'b', m: L.at(-1), v: .62 * (part === 5 ? .7 : 1), d: spb * .235, pan: .4 }, i / 4); } } }

    // ---- an empty hall, and a switch somewhere
    if (n === 'drift' && first) put({ k: 'y', p: 'hum', m: 43, v: .8, d: (s.end - s.at) * spb, r: 2 }); if (n === 'glow' && inn === Math.floor(bars / 2) && q === 0) put({ k: 'y', p: 'hum', m: 43, v: .8, d: left * spb, a: 5, r: 1 }); if ((n === 'drift' || n === 'glow' && k > .6) && q % 2 === 0) put({ k: 'n', b: 'tick', s: 'hats', v: this.r(.2, .4), pan: this.r(-.8, .8), see: 'tick' }, this.pick([0, .5, .75])); if (first && n === 'drift' || n === 'glow' && left === 2) put({ k: 'n', b: 'gx', s: 'crash', v: .9, tr: -12, see: 'tick' });
    for (const e of E) if (e.late === undefined) delete e.late; E.sort((x, y) => x.t - y.t); return { b, t, dur: spb, events: E, sec: s, k };
  }
  // something drawn once and then kept for these two bars
  once(id, f) { if (this.was !== id) { this.was = id; this.got = f(); } return this.got; }
  // the violins: one long high note and a run up to the next one; or a line, one note to a chord; or all of them short
  fiddle(put, X, ch, nx, spb) {
    const V = this.V, how = this.vio, soft = () => this.r(-.004, .006); if (how === 'long') { if (X === 0) { let low = 1e9; for (let m = 78; m <= 90; m++) { let w = Math.abs(m - (V.top ?? 84)) * .12; for (const h of this.H) if (!h.pcs.includes(mod(m))) w += h.pcs.some(p => mod(m - p) === 1) ? 3 : h.pcs.some(p => mod(p - m) === 1) ? 1.6 : h.scale.includes(mod(m)) ? .7 : 2; if (w < low) { low = w; V.next = m; } } V.top = V.next; for (const [m, v, p] of [[V.top, .85, .25], [V.top - 12, .7, -.3]]) put({ k: 'n', b: 'vl', s: 'tvio', m, v, a: .05, d: spb * 5.7, r: .14, pan: p, see: p > 0 ? 'swell' : undefined }); } if (X >= 24) { const L = this.ladder(nx.scale, V.top - 14, V.top - 1), n = 8, i0 = X - 24; for (let i = 0; i < 4; i++) { const m = L[Math.max(0, L.length - n + i0 + i)]; put({ k: 'n', b: 'vs', s: 'tvio', m, v: mix(.5, .9, (i0 + i) / 8), d: .22 * spb, r: .05, pan: .1, late: soft() }, i / 4); } } }
    else if (how === 'line') { if (X % 8 === 0) { V.line = this.near(ch.pcs, (V.line ?? 81) + (V.line > 80 ? -2 : 3), 74, 87); for (const [m, v, p] of [[V.line, .85, .25], [V.line - 12, .7, -.3]]) put({ k: 'n', b: 'vl', s: 'tvio', m, v, a: .04, d: spb * 1.85, r: .12, pan: p, see: p > 0 ? 'swell' : undefined }); } }
    else for (let i = 0; i < 4; i++) if (this.stab[X + i] === 'x') { const L = this.lay(ch, 3, 67, 86, 82, V.vs); V.vs = L; L.forEach((m, j) => put({ k: 'n', b: 'vs', s: 'tvio', m, v: .9 * this.r(.92, 1.05), d: .24 * spb, r: .06, pan: -.3 + .3 * j, late: soft(), see: j === 2 ? 'blow' : undefined }, i / 4)); }
  }
}
