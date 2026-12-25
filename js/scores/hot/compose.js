// Hot Work, the writing. Somebody has put loudspeakers into an old forge, and the machines are still running.
// It is techno, and nearly everything that isn't the big drum was recorded in one smithy: a power hammer with its flat belt, two anvils, air hammers, chains, a ratchet, a hose that is pulled off its coupler and hisses. One pneumatic drill is the bass, and another one sings.
// It goes a long way on very little. The filter on one small line opens over minutes, a blow is added, another one is left out. Then the grinder is switched off and runs down. It is dark. Somebody strikes a match, and holds it to the gas.
import { Page, mod, clamp, mix, ease, curve } from '../studio/page.js';
export const BANKS = ['bank', '../day/bank:rd,hc,cr'], WANT = ['thud', 'kick', 'clap', 'tick', 'boom'];

export const RIG = {
  desk: { 'hall.t': 3.0, 'hall.damp': 4200, 'hall.pre': .034, 'room.t': .55, 'room.damp': 5200, 'echo.t': .34, 'echo.fb': .46, 'echo.hi': 2800, 'echo.lo': 340, 'echo.hall': .35, glue: .58, 'glue.at': .165, 'air.f': 420, 'air.q': 1.0, 'phase.t': 14, master: .54, side: 1.16 },
  rooms: { hall: 1.20, room: .42, drift: 12 },
  strips: {
    kick: { g: 1.0, lo: 22, drv: 1.15 }, weight: { g: .46, lo: 42, hi: 5200, drv: 1.4, room: .12, wd: .6 }, rum: { g: .54, lo: 26, hi: 120, res: 1.3, drv: 2.0, duck: .96, wd: 0 }, clap: { g: 1.0, lo: 220, room: .34, hall: .10 },
    metal: { g: 1.0, lo: 260, drv: 1.1, room: .30, hall: .10, echo: .05, wd: 1.35 }, anvil: { g: .52, lo: 420, hall: .26, echo: .22, room: .10, wd: 1.3 }, hats: { g: 1.35, lo: 900, room: .10, wd: 1.2 }, ride: { g: .90, lo: 700, room: .08, wd: 1.1 },
    air: { g: .66, lo: 90, drv: 1.4, room: .26, hall: .14, wd: 1.3 }, drill: { g: .92, lo: 38, hi: 900, res: 2.2, drv: 2.2, duck: .72, wd: .5 }, sing: { g: .52, lo: 180, hi: 4200, hall: .38, echo: .34, duck: .40, wow: 6, wd: 1.2 },
    acid: { g: .80, lo: 70, hi: 9000, drv: 2.0, duck: .30, echo: .14, room: .10, hall: .05 }, stab: { g: 1.0, lo: 170, hi: 6000, duck: .50, echo: .46, hall: .26, ph: .30, wd: 1.3 }, pad: { g: .62, lo: 170, hi: 5200, duck: .62, ens: .60, hall: .42, wd: 1.4 },
    belt: { g: .34, lo: 150, hi: 1200, duck: .45, room: .22, wd: 1.3 }, fx: { g: .50, lo: 30, room: .16, hall: .24, wd: 1.1 }, hum: { g: .30, lo: 30, hi: 400, hall: .2 },
  },
  syn: {
    rum: { osc: [['sine', 0, 1, 0], ['saw', 0, .5, 0]], a: .006, d: .10, s: .55, r: .04, cut: 180, key: 0, g: .6 },
    acid: { osc: [['saw', 0, 1, 0], ['square', 3, .16, 0]], a: .002, d: .20, s: .20, r: .03, cut: 260, key: .28, env: 2.7, fa: .003, fd: .13, fs: .04, res: 3.6, pole: 4, drive: 1.5, vel: 1.3, g: .40 },
    stab: { osc: [['saw', -9, 1, -.6], ['saw', 9, 1, .6], ['square', 0, .4, 0]], a: .003, d: .16, s: .10, r: .09, cut: 700, key: .4, env: 1.9, fa: .004, fd: .12, fs: .05, res: 1.6, pole: 4, drive: 1.5, g: .20 },
    pad: { osc: [['saw', -8, 1, -.7], ['saw', 7, 1, .7], ['saw', 0, .6, 0, -12]], a: 1.6, r: 1.4, cut: 700, key: .4, env: 1.2, fa: 3, fs: .8, fd: 5, res: .8, wander: .4, g: .10 },
    hum: { osc: [['saw', -3, .6, -.4], ['saw', 4, .6, .4], ['sine', 0, 1, 0]], a: 4, r: 2.5, cut: 190, key: 0, wander: .3, g: .34 },
    rise: { osc: [], noise: .5, a: 8, r: .05, cut: 260, key: 0, env: 5, fa: 8, fs: 1, res: 1.8, g: .22 },
  },
};
export const RING = { b: 'an', s: 'anvil', from: 79, v: .9, r: .5 };

// blows, a bar of sixteenths each: what is struck together with what
const FLOOR = [
  { wd: 'x..x..x...x.x...', ch: '..x...x..x....x.', ir: '......x.........', cl: '..............x.' }, { wd: '..x..x.x..x..x..', ch: 'x.....x.....x...', ir: '...........x....', cl: '....x.......x...' }, { wd: '...x..x....x..x.', ch: '.x..x...x..x....', ir: '..........x.....', cl: '......x.......x.' },
  { wd: 'x.....x..x....x.', ch: '...x..x....x..x.', ir: '..x.........x...', cl: '.......x........' }, { wd: '.x.x...x.x.x...x', ch: '......x.......x.', ir: '....x...........', cl: '..........x.....' },
];
const TICKS = ['xoxoxoxoxoxoxoxo', 'xooxooxoxooxooxo', 'oxooxxooxooxoxoo', 'xoxxoxxoxoxxoxxo'], STABS = ['...x......x.....', '..x...........x.', '......x..x......', '...x..x.........', '..........x..x..'], DRILL = ['..x..x....x..x..', '..xx....x.x.....', '...x..x....x..xx', '..x...x...x...x.', '......xx..x...x.'];
// a smith's rhythm: one blow on the steel and two on the anvil, to think
const SMITH = ['X..o.o..X..o.o..', 'X.o.o...X.o.o.X.', 'X...o.o.X...o.o.', 'X..o..o.X..o..o.'], rows = s => [...s], yes = c => c !== '.';

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.key = Math.floor(this.u() * 12); this.bpm = this.r(130, 134); this.spb = 60 / this.bpm; this.start(0, quick); }
  start(at, quick, from = 'drift') {
    this.trip++; if (this.trip > 1) this.key = mod(this.key + this.pick([1, 2, 3, 5, 10])); const low = this.pick([0, 0, 1]); this.scale = (low ? [0, 1, 3, 5, 7, 8, 10] : [0, 2, 3, 5, 7, 8, 10]).map(x => mod(x + this.key)); this.H = [[0, 'm9'], [8, 'maj7'], [5, 'm9'], low ? [1, 'maj7'] : [10, 'six9']].map(c => this.spell(this.key, c)); this.floorA = this.other('floor', FLOOR); this.floorB = this.other('floor', FLOOR); this.ticks = this.other('ticks', TICKS); this.stabs = this.other('stabs', STABS); this.drill = this.other('drill', DRILL); this.smith = this.other('smith', SMITH); this.V = {}; this.lineA = this.line(); this.lineB = this.line(this.lineA); this.hook = this.tuneUp(); this.sang = this.pick([[8, 7], [3, 2], [7, 8, 7], [10, 8]]);
    const n = quick ? { drift: 8, stir: 24, climb: 8, hold: 2, arrive: 48, glow: 8 } : { drift: 8, stir: this.pick([24, 32]), climb: 8, hold: 2, arrive: this.pick([48, 56]), glow: 8 }; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow'], W = { drift: 'Nobody here yet', stir: 'The big hammer', climb: 'Red, then orange', hold: 'A match', arrive: 'Hot work', glow: 'Letting it cool' }; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name] * 4, key: this.key, word: W[name] }; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at;
  }
  // the small line: sixteen steps, some of them higher, some slid into, some hit harder. Another one is made from it by changing a few
  line(from) {
    const S = this.scale, k = this.key, deg = d => S[mod(d, 7)], L = from ? from.map(q => ({ ...q })) : Array.from({ length: 16 }, (_, i) => ({ on: i % 4 === 0 ? this.u() < .8 : this.u() < .72, d: this.any([[0, 5], [2, 1.6], [6, 1.4], [4, 1], [3, .8], [1, .7]]), o: this.any([[0, 3], [1, 1.5]]), sl: this.u() < .26, ac: this.u() < .32 })); if (!from) { L[0].on = true; L[0].d = 0; L[0].o = 0; } else for (let i = 0; i < 4; i++) { const q = L[1 + Math.floor(this.u() * 15)]; q.d = this.any([[0, 3], [2, 2], [6, 2], [4, 1], [1, 1]]); q.o = this.u() < .4 ? 1 : 0; q.ac = this.u() < .4; q.on = this.u() < .85; } const base = this.near([k], 40, 35, 46); return L.map(q => ({ ...q, m: base + mod(deg(q.d) - k) + 12 * q.o }));
  }
  // for the anvils, two bars: few notes, close together, the first one comes back
  tuneUp() { const P = [0, 3, 6, 10, 12, 16, 19, 22, 26].filter((x, i) => i === 0 || this.u() < .78), L = this.ladder(this.scale, 79, 93), home = L.findIndex(m => mod(m) === mod(this.key + 7)); let i = home < 0 ? 4 : home; const H = P.map((x, j) => { if (j) i = clamp(i + this.any([[0, 1], [1, 2], [-1, 3], [2, 1], [-2, 1]]), 0, L.length - 1); if (j === P.length - 1) i = home < 0 ? 4 : home; return { x, m: L[i] }; }); return H; }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; const from = name === 'build' ? 'climb' : name, s = this.sec(this.b), off = mod(this.b - this.zero, 4), at = name === 'build' && off ? this.b + 4 - off : this.b; if (from === s.name && name !== 'build') return; if (name !== 'build') this.zero = this.b; const i = this.secs.findIndex(q => q.at > this.b && q.name === from); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: at } : q);
    if (i < 0) { const keep = this.secs.filter(q => q.at <= this.b); if (at > this.b) { this.secs = keep; this.end = at; this.then = from; } else { this.start(this.b, true, from); } return; }
    const cut = this.secs[i].at - at; this.secs = [...this.secs.filter(q => q.at <= this.b && q.end > q.at), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return A.name === 'climb' || A.name === 'hold' ? null : 'build'; }
  // which part of the long middle a bar is in: 1 the small line, 2 no drum, 3 the drill, 4 everything
  part(inn) { return inn < 16 ? 1 : inn < 24 ? 2 : inn < 32 ? 3 : 4; }
  arc(t) { const a = super.arc(t); if (a.name === 'arrive') { const s = this.secs.findLast(q => q.name === 'arrive' && this.time(q.at) <= t) || this.sec(0), bars = (s.end - s.at) / 4; a.part = this.part(Math.floor(a.k * bars + 1e-6)); } return a; }

  beat() {
    if (this.b >= this.end) { if (this.then) { const f = this.then; this.then = null; this.start(this.b, true, f); } else if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 32; } else this.start(this.b, false); }
    const b = this.b++, s = this.sec(b), n = s.name, spb = this.spb, t = this.T[b], E = []; if (this.T.length <= this.b) this.T.push(t + spb);
    const c = b - this.zero, q = mod(c, 4), inn = Math.floor((b - s.at) / 4), bars = (s.end - s.at) / 4, k = (b - s.at) / (s.end - s.at), left = s.end - b, A = n === 'arrive', C = n === 'climb', part = A ? this.part(inn) : 0, first = b === s.at, X = q * 4, key = this.key, D = (p, v, d = spb, x, w = t) => this.dial(E, w, p, v, d, x), put = (o, x = 0) => E.push({ t: t + x * spb + (o.late || 0), ...o, late: undefined }), soft = (a = .003) => this.r(-a, a), root = this.near([key], 31, 28, 39);
    const ci = part === 2 ? mod(inn >> 1, 4) : part === 4 ? mod(inn >> 2, 4) : A && inn % 8 >= 6 ? 3 : 0, ch = this.H[ci]; this.now = ch; if (b === this.fresh) { this.last = {}; D('echo.t', spb * .75, .02); } if (first) E.push({ t, k: 'see', of: 'chord', first: A, name: n }); else if (A && q === 0 && [16, 24, 32].includes(inn)) E.push({ t, k: 'see', of: 'chord', first: inn === 24, name: n });

    // ---- the desk
    const slow = .5 - .5 * Math.cos((c % 128) / 128 * Math.PI * 2), full = { drift: .9, stir: mix(.84, .92, k), climb: mix(.90, .98, k), hold: 1, glow: .92 }[n] ?? { 1: 1.06, 2: .98, 3: 1.06, 4: 1.12 }[part]; D('master', .54 * full, A && first ? .01 : spb); D('acid.cut', { stir: curve(.45, 1.5, k), climb: curve(1.5, 5.5, k ** 1.2) }[n] ?? ({ 1: mix(1.9, 4.2, slow), 4: mix(1.6, 5.0, slow) }[part] ?? .8), spb, true); D('acid.res', C ? mix(1, 1.35, k) : mix(.9, 1.15, slow), spb); D('drill.hi', part === 3 ? curve(420, 1700, (inn - 24 + q / 4) / 8) : part === 4 ? mix(800, 2200, slow) : 700, spb, true); D('stab.hi', { stir: 2200, climb: 4000 }[n] ?? { 1: 3600, 2: 6000, 3: 4200, 4: 7000 }[part] ?? 2000, spb, true);
    D('belt.hi', { drift: curve(260, 1800, k), stir: 1500, climb: 2600, glow: mix(2400, 500, k) }[n] ?? { 2: 3000 }[part] ?? 1300, spb, true); D('belt.g', { drift: .42, stir: mix(.34, .14, k), climb: .16, hold: 0, glow: mix(.34, .10, k) }[n] ?? { 2: .30 }[part] ?? .08, n === 'hold' ? .3 : spb); D('belt.spin', n === 'glow' ? mix(1, .55, ease(k)) : 1, spb); D('hall.t', n === 'hold' ? 5 : part === 2 ? 4.2 : n === 'drift' || n === 'glow' ? 4 : 2.8, .4); D('echo.fb', part === 2 ? .62 : C ? mix(.46, .66, k) : .46, spb); D('air', { drift: .014, hold: .010, glow: .012 }[n] ?? .003, 1.5);
    const thin = C && left <= 16 ? 1 - left / 16 : 0; D('kick.lo', thin ? curve(22, 190, thin) : 22, thin ? spb : .004, true); D('rum.g', C ? mix(.54, .1, k) : n === 'glow' ? mix(.44, .2, k) : n === 'drift' ? mix(.10, .40, k) : .54, spb); if (!this.room) { this.room = true; E.push({ t, k: 'n', b: 'be', s: 'belt', id: 'belt', keep: true, v: 1, a: 2 }); }

    // ---- the big hammer
    const kick = n === 'stir' || C && left > 8 || A && part !== 2 && !(left === 1 && inn === bars - 1) || part === 2 && inn >= 20 && !(inn === 23 && q > 1) || n === 'glow' && inn < 3; if (kick) { const v = part === 2 ? .62 : A ? 1 : .94; put({ k: 'n', b: 'thud', s: 'kick', v: v * .96, see: 'far' }); put({ k: 'n', b: 'kick', s: 'kick', v: v * .42 }); put({ k: 'n', b: q === 0 ? 'kk' : 'ph', s: 'weight', v: v * (q === 0 ? .8 : this.r(.45, .7)) }); E.push({ t, k: 'duck', v: A ? 1 : .9, d: .42 * spb }); } else if (n === 'drift' && inn >= 2 && (q === 0 || inn >= 4)) put({ k: 'n', b: 'ph', s: 'weight', v: mix(.25, .9, k), see: 'far' }); if (n === 'drift' || kick) for (const [x, v] of [[.25, .5], [.5, .72], [.75, .9]]) { if (n === 'drift' && x !== .75) continue; put({ k: 'y', p: 'rum', m: root, v: v * .8, d: .2 * spb }, x); if (x !== .25) put({ k: 'n', b: 'ru', s: 'rum', v: v * .6, tr: -4 }, x); }

    // ---- clap, air and a ratchet
    if ((n === 'stir' && inn >= 8 || C && left > 8 || A && part !== 2) && q % 2 === 1) { put({ k: 'n', b: 'clap', s: 'clap', v: this.r(.80, .92), see: 'snap', late: .002 }); put({ k: 'n', b: 'sl', s: 'clap', v: this.r(.42, .58) }); }
    if (n === 'stir' && inn >= 4 || C && left > 4 || A && part !== 2 || part === 2 && inn >= 20) put({ k: 'n', b: 'ho', s: 'hats', ch: 'ho', v: (A ? .82 : .62) * this.r(.92, 1.06), pan: -.1, see: A ? 'puff' : undefined }, .5); if (n === 'stir' || C || A || n === 'drift' && inn >= 6) for (let i = 0; i < 4; i++) { const h = this.ticks[X + i], v = h === 'x' ? .50 : .22; put({ k: 'n', b: 'ra', s: 'hats', v: v * this.r(.75, 1.15) * (n === 'drift' ? .4 : 1), pan: .4 + this.r(-.12, .12), late: soft() }, i / 4); if (A && part !== 2 && i !== 2) put({ k: 'n', b: 'tick', s: 'hats', v: v * .5, pan: -.35 }, i / 4); }
    if (part >= 3 || part === 1 && inn >= 8 || n === 'stir' && inn >= 16) { put({ k: 'n', b: 'rd', s: 'ride', v: (part === 4 ? .72 : .46) * this.r(.9, 1.06), pan: .25 }, .5); if (part === 4) put({ k: 'n', b: 'rd', s: 'ride', v: .34 * this.r(.9, 1.1), pan: .25 }); }

    // ---- what lies about in a smithy, struck
    const fl = inn % 4 === 3 ? this.floorB : this.floorA, W = n === 'stir' ? (inn < 8 ? '' : inn < 16 ? 'w' : 'wc') : C ? 'wcil' : A ? { 1: inn < 8 ? 'wc' : 'wcil', 2: inn < 20 ? '' : 'c', 3: 'wl', 4: 'wcil' }[part] : ''; for (let i = 0; i < 4; i++) for (const [w, id, bk, v, pan] of [['w', 'wd', 'wd', .72, -.25], ['c', 'ch', 'ch', .52, .45], ['i', 'ir', 'ir', .56, .1], ['l', 'cl', 'cl', .42, -.55]]) if (W.includes(w) && yes(fl[id][X + i])) put({ k: 'n', b: bk, s: 'metal', v: v * this.r(.8, 1.08), tr: w === 'w' ? this.pick([0, 0, -5, 3]) : 0, pan, late: soft(), see: w === 'w' ? undefined : 'spark', who: bk }, i / 4);
    // somewhere far off, before anybody has come and after they have gone
    if ((n === 'drift' && inn < 6 || n === 'glow' && inn >= 2) && this.u() < .30) put({ k: 'n', b: this.pick(['an', 'ch', 'ir', 'bn']), s: 'anvil', v: this.r(.25, .6), tr: -5, pan: this.r(-.8, .8), see: 'spark', who: 'an' }, this.pick([0, .25, .5, .75]));

    // ---- the smith: in the middle, when the drum has stopped, and at the end a tune
    if (part === 2 || n === 'glow' && inn < 4 && inn % 2 === 0) for (let i = 0; i < 4; i++) { const z = this.smith[X + i]; if (z === '.') continue; put({ k: 'n', b: z === 'X' ? 'an' : 'bn', s: 'anvil', m: z === 'X' ? this.near([mod(key + 7)], 89, 84, 95) : undefined, v: (z === 'X' ? 1 : .42) * this.r(.88, 1.05) * (n === 'glow' ? .6 : 1), pan: z === 'X' ? -.15 : .3, late: soft(), see: 'spark', who: z === 'X' ? 'big' : 'an' }, i / 4); }
    if (part === 4) { const x0 = (inn % 2) * 16 + X; for (const h of this.hook) if (h.x >= x0 && h.x < x0 + 4) put({ k: 'n', b: 'an', s: 'anvil', m: h.m, v: this.r(.80, .95), pan: this.r(-.3, .3), late: soft(), see: 'tune', d: .5 }, (h.x - x0) / 4); }

    // ---- the small line that opens
    const ac = n === 'stir' && inn >= 8 || C || part === 1 || part === 4; if (ac && !(C && left <= 2)) { const L = (inn >> 2) % 2 ? this.lineB : this.lineA; for (let i = 0; i < 4; i++) { const z = L[X + i], was = L[mod(X + i - 1, 16)]; if (!z.on) continue; const slid = was.on && was.sl; put({ k: 'y', p: 'acid', id: 'line', m: z.m + 12, v: z.ac ? 1 : .62, gl: slid ? .045 : 0, d: (z.sl ? .27 : .16) * spb, env: z.ac ? 3.3 : undefined, see: 'arp' }, i / 4); } }
    // ---- the drill
    if (part === 3 || part === 4) for (let i = 0; i < 4; i++) if (yes(this.drill[X + i])) { const m = this.near([i % 2 && this.u() < .3 ? mod(key + 10) : key], 40, 35, 47); put({ k: 'n', b: 'dr', s: 'drill', ch: 'dr', m, v: .95 * this.r(.92, 1.04), a: .004, d: .22 * spb, r: .03, see: 'bass' }, i / 4); }

    // ---- a chord, thrown into the echo; and behind it, when there is no drum, a long one
    if ((n === 'stir' && inn >= 12 && inn % 2 === 1 || part === 1 && inn >= 8 || part === 2 && inn % 2 === 0 || part >= 3) && !(part === 1 && inn % 2)) for (let i = 0; i < 4; i++) if (yes(this.stabs[X + i])) { const L = this.lay(ch, 4, 53, 76, 71, this.V.st); this.V.st = L; L.forEach((m, j) => put({ k: 'y', p: 'stab', m, v: (n === 'stir' ? .55 : .85) * this.r(.95, 1.04), d: .16 * spb, pan: (j - 1.5) * .3, see: j === 3 ? 'blow' : undefined }, i / 4)); }
    if (q === 0 && (part === 2 && inn % 2 === 0 || part === 4 && inn % 4 === 0 || C && inn % 4 === 0)) { const L = this.lay(ch, 4, 55, 79, 74, this.V.pd), long = part === 2 ? 2 : 4; this.V.pd = L; L.forEach((m, j) => put({ k: 'y', p: 'pad', m, v: part === 2 ? .95 : C ? .5 : .55, d: spb * 4 * long * .97, pan: (j - 1.5) * .4, see: j === 3 ? 'swell' : undefined })); }
    // ---- and the other drill sings two notes
    if (part === 2 && q === 0 && inn % 2 === 0 || part === 4 && q === 0 && inn % 4 === 2) { const S = this.sang, j = (inn >> 1) % S.length, m = this.near([mod(key + S[j])], 74, 68, 81); put({ k: 'n', b: 'si', s: 'sing', ch: 'si', m, v: part === 2 ? .95 : .6, a: .12, sl: j ? 0 : -5, slt: .22, d: spb * 6.4, r: .5, see: 'tune' }); }

    // ---- red, then orange: air hammers, faster and faster, and then somebody turns the grinder off
    if (C) { const g = left > 24 ? 8 : left > 16 ? 4 : left > 8 ? 2 : 1; if (left % g === 0 && left > 2) put({ k: 'n', b: 'ai', s: 'air', v: mix(.5, .95, k), d: Math.min(.62, spb * g * .7), r: .05, pan: this.r(-.4, .4), see: 'spark', who: 'air' }); if (left <= 8 && left > 2) for (let i = 0; i < (left > 5 ? 2 : 4); i++) put({ k: 'n', b: 'sl', s: 'clap', v: mix(.25, .8, 1 - left / 8), tr: 5 * (1 - left / 8), see: 'snap' }, i / (left > 5 ? 2 : 4)); if (left === 16) put({ k: 'y', p: 'rise', s: 'fx', m: 60, v: .9, a: spb * 14, fa: spb * 14, d: spb * 14, r: .04 }); if (left === 2) { put({ k: 'n', b: 'gw', s: 'fx', v: .9, see: 'blow' }); } }
    if (n === 'hold') { if (first) { put({ k: 'n', b: 'gr', s: 'fx', v: .50, d: 2.0, r: .5 }); put({ k: 'n', b: 'ph', s: 'weight', v: 1, see: 'big' }); } if (b - s.at === 4) put({ k: 'n', b: 'mt', s: 'fx', v: 2.6, pan: -.2, see: 'match' }); if (left === 2) put({ k: 'n', b: 'co', s: 'fx', v: .7 }, .25); }
    if (first && A) { put({ k: 'n', b: 'fu', s: 'fx', v: 1.0, see: 'big' }); put({ k: 'n', b: 'boom', s: 'fx', v: .55 }); put({ k: 'n', b: 'cr', s: 'ride', v: .6 }); } else if (A && q === 0 && (inn === 24 || inn === 32)) { put({ k: 'n', b: 'fu', s: 'fx', v: .7, d: 1.6, r: .5, see: 'big' }); put({ k: 'n', b: 'cr', s: 'ride', v: .6 }); }
    if (part === 2 && inn >= 22) { const g = inn === 22 ? 2 : 4; for (let i = 0; i < g; i++) if (!(inn === 23 && q === 3)) put({ k: 'n', b: 'sl', s: 'clap', v: mix(.2, .7, (inn - 22 + q / 4) / 2), see: i ? undefined : 'snap' }, i / g); } if (part === 1 && inn === 15 && q >= 2) put({ k: 'n', b: 'ai', s: 'air', v: .8, d: spb * .8, r: .05, see: 'spark', who: 'air' });
    if (n === 'drift' && first) put({ k: 'y', p: 'hum', m: this.near([key], 43, 38, 49), v: .9, d: spb * (left + 32), r: 4 }); if (n === 'glow') { if (first) { put({ k: 'n', b: 'sz', s: 'fx', v: .8, see: 'blow' }); put({ k: 'y', p: 'hum', m: this.near([key], 43, 38, 49), v: .9, d: spb * left, r: 2 }); } else if (q === 2 && inn % 3 === 1) put({ k: 'n', b: 'sz', s: 'fx', v: .5 }); }
    for (const e of E) if (e.late === undefined) delete e.late; E.sort((x, y) => x.t - y.t); return { b, t, dur: spb, events: E, sec: s, k };
  }
}
