// Low Voltage, the writing. A case of modules and a handful of cables. Shift registers remember a few numbers and now and then change one; pulses are spread as evenly as they will go; slow voltages wander and open things.
// A patch starts with one voice and an echo, more is plugged in, the clock is stopped by hand, and when it runs again nothing changes any more: it has found its groove. Then the cables come out, one by one, for the next patch.
import { Page, mod, clamp, mix, ease, curve } from '../studio/page.js';
export const WANT = ['tick', 'tack'];

export const RIG = {
  mist: true,
  desk: { 'hall.t': 3.8, 'hall.damp': 4600, 'hall.pre': .03, 'room.t': .36, 'room.damp': 6500, 'echo.t': .45, 'echo.fb': .52, 'echo.hi': 3400, 'echo.lo': 240, 'echo.hall': .28, 'mist.g': .5, 'mist.size': .15, 'mist.dens': 14, 'mist.hall': .5, glue: .4, 'glue.at': .15, hiss: .0009, master: .66, side: 1.15 },
  rooms: { hall: 1.05, room: .24, drift: 22 },
  strips: {
    a: { g: 1.7, lo: 60, hall: .10, room: .16, echo: .30, mist: .4, wow: 2.5 }, b: { g: .80, lo: 90, hall: .20, room: .10, echo: .34, mist: .6, wow: 3 }, c: { g: .95, lo: 220, hall: .34, echo: .40, mist: .5, wow: 2 }, bass: { g: 1.5, lo: 34, duck: .45, room: .05, wd: .4, wow: 1.5 },
    kick: { g: .56, lo: 24, room: .06, wd: .1 }, tick: { g: .36, lo: 900, room: .18, hall: .04, echo: .08 }, bongo: { g: 1.1, lo: 80, room: .30, hall: .08, echo: .14 }, drone: { g: .32, lo: 40, hall: .22, mist: .15, wow: 5 }, plug: { g: .4, room: .5 },
  },
  syn: {
    bass: { osc: [['saw', 0, 1, 0], ['square', 4, .7, 0, -12]], a: .002, d: .24, s: .32, r: .04, cut: 210, key: .35, env: 3.2, fd: .13, fs: .06, res: 3.2, pole: 4, drive: 1.5, vel: 1.3, g: .30 },
    drone: { osc: [['saw', -6, 1, -.7], ['saw', 7, 1, .7], ['square', 2, .5, 0, -12]], a: 3, r: 2.4, cut: 260, key: .2, env: 1.4, fa: 5, fs: .3, fd: 6, res: 1.8, pole: 4, wander: .9, g: .16 },
  },
};
export const RING = { k: 's', s: 'c', from: 72, v: .6, long: 2, hard: .7 };

const SCALES = [[0, 2, 3, 5, 7, 9, 10], [0, 3, 5, 7, 10], [0, 2, 4, 6, 7, 9, 11], [0, 1, 5, 7, 8], [0, 2, 4, 7, 9], [0, 2, 3, 7, 8], [0, 2, 3, 5, 7, 8, 10]], MOVES = [[0, 0, 5, 3], [0, 0, 3, -2], [0, 7, 5, 5], [0, 0, 0, 5], [0, 5, 0, -2], [0, 3, 5, 7]];
const WORDS = ['A ring of five and a ring of eight', 'Something folded', 'A gate that closes like an eye', 'Two clocks, one of them limping', 'Wires that hum along', 'A number that keeps changing its mind'];
// k pulses as evenly over n steps as they will go
const euclid = (k, n, turn = 0) => Array.from({ length: n }, (_, i) => mod((i + turn) * k, n) < k);
// a ring of numbers. Each time one comes round it may be swapped for another
class Register { constructor(u, len, lean = 0) { this.u = u; this.v = Array.from({ length: len }, () => u()); this.g = Array.from({ length: len }, () => u()); this.lean = lean; } at(i, p) { const j = mod(i, this.v.length); if (this.u() < p) this.v[j] = this.u(); if (this.u() < p * .5) this.g[j] = this.u(); return [this.v[j], this.g[j]]; } }

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.low = Math.floor(this.u() * 12); this.walk = Array.from({ length: 7 }, () => [this.r(17, 53), this.r(29, 97), this.u() * 9, this.u() * 9]); this.start(0, quick); }
  // a slow voltage, between nothing and one
  cv(i, t) { const [a, b, p, q] = this.walk[i]; return clamp(.5 + .34 * Math.sin(t / a * 6.283 + p) + .22 * Math.sin(t / b * 6.283 + q)); }
  // ---- another patch: which rings, how long, who clocks whom
  start(at, quick, from = 'drift') {
    this.low = at ? mod(this.low + this.pick([5, 7, 3, 2, 10, 8])) : this.low; this.trip++; this.bpm = this.r(100, 119); this.spb = 60 / this.bpm; this.limp = this.any([[0, 3], [this.r(.02, .05), 3], [this.r(.06, .10), 1]]); const S = this.other('scale', SCALES); this.P = S.map(x => mod(x + this.low)); this.word = this.other('word', WORDS); this.moves = this.other('moves', MOVES); const u = this.u;
    this.A = { ring: new Register(u, this.pick([8, 16, 5, 7, 12])), div: this.any([[1, 4], [2, 3]]), base: this.pick([50, 55, 57]), span: this.pick([12, 15, 19]), dens: this.r(.55, .85), ratio: this.pick([1, 1.5, 2, 2.01, 3, .5, 1.4142]) }; this.B = { ring: new Register(u, this.pick([5, 6, 7, 8, 9])), div: this.any([[3, 4], [2, 2], [1, 1]]), base: this.pick([62, 64, 67]), span: this.pick([12, 14]), dens: this.r(.5, .8), stiff: this.pick([0, 0, .25, .45]) }; this.C = { ring: new Register(u, this.pick([3, 4, 5, 7])), div: this.pick([4, 6, 8]), base: 76, span: 14, dens: .7 };
    this.D = { ring: new Register(u, this.pick([8, 16])), gate: euclid(this.pick([5, 6, 7, 9]), 16, Math.floor(u() * 3)) }; this.D.gate[0] = true; this.K = euclid(this.any([[5, 4], [3, 4], [4, 2], [7, 1]]), 16); this.T_ = euclid(this.pick([7, 9, 11, 13]), 16, Math.floor(u() * 5)); this.O = euclid(this.pick([3, 5, 7]), this.pick([8, 12, 16]), Math.floor(u() * 4)); this.sing = u() < .5;
    const n = quick ? { drift: 3, stir: 4, climb: 8, hold: 2, arrive: 16, glow: 4 } : { drift: 4, stir: 6, climb: this.pick([8, 12]), hold: 2, arrive: this.pick([16, 20, 24]), glow: 6 }; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow']; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name] * 4, key: this.low, word: this.word }; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at;
  }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; if (name === 'patch') { this.start(this.b, true, 'drift'); return; } const s = this.sec(this.b); if (name === s.name) return; const i = this.secs.findIndex(q => q.at > this.b && q.name === name); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: this.b } : q); if (i < 0) { this.start(this.b, true, name); return; }
    const cut = this.secs[i].at - this.b; this.secs = [...this.secs.filter(q => q.at < this.b), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut; this.zero = this.b;
  }
  next() { return 'patch'; }
  note(v, base, span, shift) { const L = this.ladder(this.P, base, base + span), m = L[Math.min(L.length - 1, Math.floor(v * L.length))]; return this.near(this.P, m + shift, 24, 100); }

  beat() {
    if (this.b >= this.end) { if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 16; } else this.start(this.b, false); }
    const b = this.b++, s = this.sec(b), n = s.name, t = this.T[b], E = [], u = this.u, k = (b - s.at) / (s.end - s.at), left = s.end - b, inn = Math.floor((b - s.at) / 4), c = b - this.zero, bar = Math.floor(c / 4), W = this.walk.map((_, i) => this.cv(i, t)); const slow = n === 'hold' ? 1 + .9 * ease(k) : n === 'glow' && k > .6 ? 1 + .35 * (k - .6) / .4 : 1, spb = this.spb * slow; if (this.T.length <= this.b) this.T.push(t + spb); const D = (p, v, d = spb, x) => this.dial(E, t, p, v, d, x), at = i => t + (i + (i % 2 ? this.limp * 2 : 0)) / 4 * spb;
    const shift = n === 'arrive' || (n === 'climb' && k > .5) ? this.moves[mod(Math.floor(bar / 2), 4)] : 0, move = b === s.at || (n === 'arrive' && c % 8 === 0); this.now = { pcs: this.near ? [0, 3, 7].map((_, i) => mod(this.near(this.P, 60 + shift + [0, 4, 7][i]))) : [0, 4, 7] };
    if (b === this.fresh) { this.last = {}; D('echo.t', this.spb * this.pick([.75, .75, 1, .5]), .3); } if (move) E.push({ t, k: 'see', of: 'chord', first: n === 'arrive' && b === s.at, name: n });
    // how sure of itself it is: at first the rings keep changing, when it has arrived nothing does
    const p = { drift: .20, stir: .14, climb: mix(.12, .03, k), hold: 0, arrive: inn % 8 === 7 ? .10 : .004, glow: .08 }[n], heat = { drift: .25, stir: .35, climb: mix(.4, 1, ease(k)), hold: 1, arrive: .72, glow: mix(.6, .2, k) }[n];
    D('echo.fb', n === 'hold' ? mix(.72, .98, k) : n === 'climb' ? mix(.5, .72, k) : n === 'drift' ? .62 : n === 'glow' ? .66 : .44, n === 'arrive' ? .02 : spb); if (n === 'hold' && b === s.at) D('echo.t', this.spb * .25, .02); if (n === 'arrive' && b === s.at) D('echo.t', this.spb * .75, .02); D('mist.hold', n === 'hold' ? 1 : 0, .01); D('mist.g', { drift: .55, stir: .4, climb: mix(.35, .7, k), hold: .62, arrive: .30, glow: mix(.4, .8, k) }[n], n === 'arrive' ? .05 : spb); D('mist.up', .1 + .4 * W[6], 2); D('mist.size', mix(.06, .30, W[5]), 2); D('hall.t', n === 'hold' ? 7 : 3.6, .4); D('a.cut', n === 'arrive' ? curve(.35, 2.4, .5 - .5 * Math.cos((c - (s.at - this.zero)) / 32 * 6.283 + 2.2)) : mix(.35, 1.25, heat * (.6 + .4 * W[4])), spb, true); D('b.cut', mix(.7, 1.6, heat), spb, true); D('bass.cut', mix(.6, 2.6, heat * (.55 + .45 * W[3])), spb, true);
    const on = { a: n !== 'hold' && !(n === 'glow' && k > .8), b: n === 'stir' || n === 'climb' || n === 'arrive' || (n === 'glow' && k < .55), c: (n === 'arrive' && inn >= 4) || (n === 'climb' && k > .4) || (n === 'drift' && this.trip % 2), bass: (n === 'climb' && k > .24) || n === 'arrive' || (n === 'glow' && k < .3), kick: (n === 'climb' && k > .5 && left > 4) || n === 'arrive', tick: (n === 'stir' && k > .5) || n === 'climb' || n === 'arrive' || (n === 'glow' && k < .4), bongo: (n === 'arrive' && inn >= 2) || (n === 'climb' && k > .6) };
    // somebody is at the mutes: every four bars another voice steps back, so the others can be heard
    if (n === 'arrive' && c % 16 === 0) this.mute = inn < 4 ? 'c' : this.other('mute', ['a', 'b', 'c', 'bongo', 'tick', 'none']); if (n === 'arrive' && this.mute in on) on[this.mute] = false;
    // a cable goes in, or comes out: one hears it
    for (const q in on) { if (on[q] !== this.was?.[q] && this.was) E.push({ t: t - .004, k: 'n', b: 'tick', s: 'plug', who: q, on: on[q], v: .5, tr: -14 - 6 * u(), pan: this.r(-.5, .5) }); } this.was = on;

    for (let i = 0; i < 4; i++) {
      const g = c * 4 + i, q = mod(g, 16), T = at(i);
      // the first voice: folded, and let through a gate that closes like an eye
      if (on.a && g % this.A.div === 0) { const [v, w] = this.A.ring.at(g / this.A.div, p); if (w < this.A.dens * (n === 'drift' ? .8 : 1)) { const m = this.note(v, this.A.base, this.A.span, shift), loud = clamp(.45 + .55 * (1 - w / this.A.dens) * .8 + (q % 4 === 0 ? .15 : 0)), more = n !== 'drift' && u() < .05 + .10 * heat ? this.pick([2, 3, 4]) : 1; for (let r = 0; r < more; r++) E.push({ t: T + r / more * this.A.div / 4 * spb, k: 'w', s: 'a', m, v: loud * (1 - .18 * r), fold: mix(.08, .95, W[0] * .6 + heat * .4), idx: mix(0, 1.7, W[2]) * (.4 + .6 * heat), ratio: this.A.ratio, dec: mix(.10, .62, W[1]) / (more > 1 ? 2 : 1), sym: W[4] * .7, pan: Math.sin(g * .7) * .35, see: r ? undefined : 'arp' }); } }
      // the second: wires, on a clock of its own
      if (on.b && g % this.B.div === 0) { const [v, w] = this.B.ring.at(g / this.B.div, p * .8); if (w < this.B.dens) { const m = this.note(v, this.B.base, this.B.span, shift); E.push({ t: T + .002, k: 's', s: 'b', m, v: .5 + .5 * (1 - w / this.B.dens), hard: mix(.2, .9, W[3]), long: mix(1.2, 4.5, W[5]), damp: mix(2600, 8000, W[2]), stiff: this.B.stiff, d: 1.6, pan: Math.sin(g * .41 + 2) * .7, see: 'arp' }); } }
      // the third: seldom, high up
      if (on.c && g % this.C.div === 0) { const [v, w] = this.C.ring.at(g / this.C.div, p * .5); if (w < this.C.dens) E.push({ t: T, k: 'w', s: 'c', m: this.note(v, this.C.base, this.C.span, shift), v: .5 + .3 * w, fold: .04 + .2 * W[0], idx: .7 * W[3], ratio: 3.5, dec: .7, a: .004, open: .8, pan: this.r(-.8, .8), see: 'bell' }); }
      // the bass slides when two of its steps touch
      if (on.bass && this.D.gate[q]) { const [v, w] = this.D.ring.at(g, p * .4), root = this.near([this.low], 34, 28, 39), m = q === 0 ? root + shift : this.near(this.P, root + shift + (v < .5 ? 0 : v < .68 ? 12 : v < .84 ? 7 : 3), 26, 53), tie = this.D.gate[mod(q + 1, 16)]; E.push({ t: T, k: 'y', p: 'bass', id: 'low', gl: tie && w > .5 ? .05 : .004, m: m < 28 ? m + 12 : m, v: q % 4 === 0 ? 1 : .55 + .4 * w, d: (tie ? .27 : .17) * spb, see: q % 8 === 0 ? 'bass' : undefined }); }
      if (on.kick && this.K[q]) E.push({ t: T, k: 'w', s: 'kick', m: 33, drop: 26, dt: .022, v: q === 0 ? 1 : .88, fold: .10, idx: 0, dec: .23, open: .16, a: .0008, g: 1.1, see: 'far' }, { t: T, k: 'duck', v: .9, d: .16 });
      if (on.tick && this.T_[mod(g, 16)]) { const l = this.cv(1, t * 7 + i); E.push({ t: T, k: 'n', b: q % 8 === 6 && n === 'arrive' ? 'tack' : 'tick', s: 'tick', v: mix(.25, .95, l) * (n === 'stir' ? .6 : 1), l, tr: mix(-5, 5, W[6]), r: .03, pan: .3 }); }
      if (on.bongo && this.O[mod(g, this.O.length)]) { const z = mod(g, this.O.length); E.push({ t: T, k: 'w', s: 'bongo', m: 50 + (z % 5) * 2.4 + 5 * W[1], v: .55 + .45 * (z === 0), idx: 1.3 + W[0], ratio: 1.4142, fold: .16, dec: mix(.05, .16, W[4]), open: .55, drop: 3, dt: .012, pan: z % 2 ? -.5 : -.2, see: z === 0 ? 'snap' : undefined }); }
    }
    // underneath: two oscillators that can't agree, and when the clock stands still they are all there is
    if (b === s.at && (n === 'drift' || n === 'climb' || n === 'hold' || n === 'glow') || (n === 'arrive' && c % 16 === 0 && inn >= 8)) { const len = Math.min(16, s.end - b) * this.spb * (n === 'hold' ? 1.45 : 1), root = this.near([this.low], 40, 34, 46); for (const [m, pan] of [[root, -.2], [root + 7, .3]]) E.push({ t, k: 'y', p: 'drone', m: this.P.includes(mod(m)) ? m : root + 12, v: n === 'hold' ? .7 : .7, a: n === 'hold' ? .4 : 2.5, fa: len * .8, d: len * .9, env: n === 'hold' ? 4.2 : 1.6, pan }); }
    if (n === 'hold' && b === s.at) E.push({ t: t + .01, k: 'w', s: 'a', m: this.near([this.low], 45, 40, 52), v: 1, fold: 1, idx: 1.2, ratio: 1.5, dec: 3.2, d: spb * 2, sym: .6, see: 'bell' });
    E.sort((x, y) => x.t - y.t); return { b, t, dur: spb, events: E, sec: s, k };
  }
}
