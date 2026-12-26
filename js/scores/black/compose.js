// Black Ice, the writing. A lake at night, frozen so clear that it looks like nothing at all, and something very large that moves underneath.
// It is trap, and trap goes at two speeds at once: on top the hats race, in sixteenths, in triplets, in rolls so fast that they turn into a tone; below there is one snare to a bar, and a bass that is a drum and a voice at the same time and slides from note to note. In between there is hardly anything, and that is what makes it large.
// The tune is four bars of felt piano, and glass answers it. It is written new every time round. Then the ground gives way, once with everything, once with only the voices and the bass, and once with everything twice.
import { Page, mod, clamp, mix, ease, curve } from '../studio/page.js';
export const BANKS = ['bank', '../../../echo/choir:oo,ah'], WANT = ['thud', 'clap', 'tick', 'boom'];

export const RIG = {
  desk: { 'hall.t': 4.6, 'hall.damp': 4300, 'hall.pre': .036, 'room.t': .40, 'room.damp': 6000, 'echo.t': .3214, 'echo.fb': .42, 'echo.hi': 3000, 'echo.lo': 420, 'echo.hall': .34, glue: .46, 'glue.at': .18, 'air.f': 500, 'air.q': .9, master: .62, side: 1.12 },
  rooms: { hall: 1.36, room: .34, drift: 14 },
  strips: {
    sub: { g: .96, lo: 22, hi: 2600, drv: 1.25, wd: 0 }, kick: { g: .92, lo: 26, drv: 1.1, wd: .2 }, snare: { g: .92, lo: 130, room: .26, hall: .12, wd: .9 }, roll: { g: .54, lo: 240, room: .22, hall: .16, wd: 1.2 },
    hat: { g: 1.75, lo: 2400, room: .08, wd: 1.25 }, open: { g: .74, lo: 1500, room: .10, hall: .08, wd: 1.2 }, perc: { g: .62, lo: 260, room: .16, hall: .20, echo: .16, wd: 1.4 }, crack: { g: .70, lo: 700, room: .06, hall: .42, echo: .30, wd: 1.5 },
    pn: { g: 1.45, lo: 90, room: .12, hall: .30, echo: .16, duck: .30, wd: 1.1, wow: 5 }, glass: { g: .74, lo: 400, room: .06, hall: .56, echo: .34, duck: .24, wd: 1.45 }, voice: { g: .74, lo: 170, hi: 6500, room: .05, hall: .56, duck: .42, wd: 1.5 }, low: { g: .56, lo: 45, hi: 2400, room: .10, hall: .30, duck: .36, wd: 1.1 },
    pad: { g: .52, lo: 160, hi: 5200, duck: .52, ens: .5, hall: .42, wd: 1.45, cut: .6 }, fx: { g: .60, lo: 40, room: .10, hall: .40, wd: 1.3 },
  },
  syn: {
    // the bass: hardly more than one pure tone, pushed until one can hear it on a small loudspeaker too, and it takes a second and a half to fade
    sub: { osc: [['sine', 0, 1, 0], ['tri', 0, .16, 0]], sync: 1, a: .002, d: 1.5, s: .10, r: .06, cut: 1500, key: .2, env: 1.2, fd: .08, fs: .1, drive: 1.9, g: .62 },
    pad: { osc: [['saw', -9, 1, -.8], ['saw', 8, 1, .8], ['tri', 0, .8, 0, -12]], a: 1.2, r: 1.8, cut: 620, key: .4, env: 1.0, fa: 2.4, fs: .7, fd: 5, res: .8, wander: .4, g: .10 },
    rise: { osc: [], noise: .5, a: 6, r: .05, cut: 300, key: 0, env: 4.6, fa: 6, fs: 1, res: 1.5, g: .16 },
  },
};
export const RING = { b: 'ce', s: 'glass', from: 74, v: .5, r: .8 };

// what the tune stands on, two bars to a chord. Most of them only go to and fro between the dark and a little less dark
const LOOPS = [[[0, 'madd9'], [8, 'maj7']], [[0, 'm9'], [5, 'm9']], [[0, 'madd9'], [1, 'maj7']], [[8, 'maj9'], [7, 'min']], [[0, 'min'], [10, 'add9'], [8, 'maj7'], [7, 'min']], [[0, 'm9'], [8, 'maj9'], [3, 'maj7'], [7, 'min']]];
// where the bass falls, in sixteenths of two bars. One on the first, and then where nobody expects it. A capital slides on to the next one
const DROPS = [[0, 10, 16, 22, 26], [0, 6, 10, 16, 26, 30], [0, 7, 16, 19, 26], [0, 3, 10, 18, 22, 28], [0, 10, 14, 16, 23, 26, 29], [0, 11, 16, 27]];
// the tune, in eighths of two bars, and how long each stays
const CELLS = [[[0, 3], [3, 3], [6, 2], [8, 3], [11, 5]], [[0, 2], [2, 1], [3, 3], [6, 2], [10, 2], [12, 4]], [[0, 1], [1, 1], [2, 4], [6, 2], [8, 6]], [[1, 2], [3, 3], [6, 3], [9, 3], [12, 4]], [[0, 3], [3, 1], [4, 4], [8, 3], [11, 1], [12, 4]]];
const WORDS = { drift: 'Nothing to be seen', stir: 'First steps', climb: 'It sings before it breaks', hold: 'Don’t move', arrive: 'It gives', glow: 'Freezing over' };

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.key = Math.floor(this.u() * 12); this.bpm = this.r(137, 143); this.spb = 60 / this.bpm; this.start(0, quick); }
  start(at, quick, from = 'drift') {
    this.trip++; if (this.trip > 1) this.key = mod(this.key + this.pick([2, 3, 5, 7, 10])); const k = this.key; this.H = this.other('H', LOOPS).map(c => this.spell(k, c)); this.scale = [0, 2, 3, 5, 7, 8, 10].map(x => mod(x + k)); this.V = {}; this.dA = this.drops(); this.dB = this.drops(); this.air = this.tune(); this.ans = this.reply(); this.hatA = this.hats(); this.hatB = this.hats(); this.slot = this.pick([6, 14, 22, 30]); this.sung = null;
    const n = { drift: 32, stir: 32, climb: 32, hold: 4, arrive: 128, glow: 32 }, all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow']; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name], key: k, word: WORDS[name] }; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at; void quick;
  }
  chordAt(q) { const n = this.H.length; return this.H[Math.floor(mod(q, 16) / (16 / n))]; }   // q: beats into the four bars
  // ---- the bass: on the root, now and then on the fifth or an octave up, and some of them slide
  drops() { const P = this.other('drop', DROPS); return P.map((x, i) => ({ x, to: i && this.u() < .34 ? this.pick([7, 12, 12, 10]) : 0, slide: i > 1 && this.u() < .5, long: (P[i + 1] ?? 32) - x })); }
  // ---- the tune: it comes down more often than it goes up, stays inside a sixth or so, and ends where it began, or one below
  tune() {
    let best = null; for (let t = 0; t < 60; t++) {
      const c = this.pick(CELLS), d = this.u() < .6 ? c : this.pick(CELLS), L = []; let m = this.near([mod(this.key + 7), mod(this.key + 3)], 74, 70, 79), v = 0, was = 0; const all = [...c.map(([x, l]) => [x, l]), ...d.map(([x, l]) => [x + 16, l])];
      for (const [x, l] of all) { const h = this.chordAt(x / 2), strong = x % 8 === 0 || l > 2, P = strong ? this.upper(h).pcs : this.scale, to = this.near(P, m + this.any([[-2, 4], [-1, 2], [0, 1.6], [2, 2], [3, 1.4], [-4, 1.6], [5, .5]]), 67, 82), d_ = to - m; v -= Math.abs(d_) > 5 ? 1 : 0; v += Math.sign(d_) === Math.sign(was) && Math.abs(was) > 4 ? -1.5 : 0; if (h.pcs.some(p => mod(to - p) === 1 && strong && !h.pcs.includes(mod(to)))) v -= 3; was = d_; m = to; L.push({ x: x / 2, d: l / 2, m }); }
      const R = L.map(n => n.m); v -= Math.abs(Math.max(...R) - Math.min(...R) - 9) * .3; v += new Set(R).size >= 4 && new Set(R).size <= 7 ? 1.5 : 0; v -= L.at(-1).m > L[0].m ? .8 : 0; for (let i = 2; i < L.length; i++) if (R[i] === R[i - 1] && R[i] === R[i - 2]) v -= 2; v += [0, 3, 7].includes(mod(L.at(-1).m - this.key)) ? 1 : 0; if (!best || v > best.v) best = { v, L };
    } return best.L;
  }
  // three or four high notes that fall into the gaps of the tune
  reply() { const busy = new Set(this.air.flatMap(n => [n.x, n.x + .5])), F = Array.from({ length: 32 }, (_, i) => i / 2).filter(x => !busy.has(x) && x % 4 > .9); return this.mixed(F).slice(0, 5).sort((a, b) => a - b).map(x => ({ x, m: this.near(this.upper(this.chordAt(x)).pcs, this.pick([84, 86, 89, 91]), 81, 94) })); }
  // ---- the hats, two bars of them, sixteen steps to a bar. n: how many strokes in that step's place, w: how many steps the roll goes on for, up: whether it climbs
  hats() { const L = []; let i = 0; while (i < 32) { const end = i % 16 >= 12, r = this.u(); if (i % 2 === 0 && r < (end ? .46 : .12)) { const w = this.pick(end ? [2, 4, 4] : [2, 2]); L.push({ i, w: Math.min(w, 32 - i), n: this.any(w === 4 ? [[6, 3], [8, 2.4], [12, 2], [16, 1]] : [[3, 3], [4, 2.4], [6, 1.6], [8, .8]]), up: this.any([[0, 2], [1, 1], [-1, 1.3]]) }); i += Math.min(w, 32 - i); } else { L.push({ i, w: i % 2 ? 1 : 1, n: i % 2 === 0 || this.u() < .30 ? 1 : 0 }); i++; } } return L; }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; this.sung = null; const from = name === 'build' ? 'climb' : name, s = this.sec(this.b), off = mod(this.b - s.at, 4), at = name === 'build' && off ? this.b + 4 - off : this.b; if (from === s.name && name !== 'build') return; if (name !== 'build') this.zero = this.b; const i = this.secs.findIndex(q => q.at > this.b && q.name === from); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: at } : q);
    if (i < 0) { const keep = this.secs.filter(q => q.at <= this.b); if (at > this.b) { this.secs = keep; this.end = at; this.then = from; } else { this.start(this.b, true, from); } return; }
    const cut = this.secs[i].at - at; this.secs = [...this.secs.filter(q => q.at <= this.b && q.end > q.at), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return A.name === 'climb' || A.name === 'hold' ? null : 'build'; }
  // the long middle: 1 everything, 2 only voices and the bass, 3 everything, and the hats twice
  part(i) { return i < 64 ? 1 : i < 96 ? 2 : 3; }
  arc(t) { const a = super.arc(t); if (a.name === 'arrive') { const s = this.secs.findLast(q => q.name === 'arrive' && this.time(q.at) <= t) || this.sec(0); a.part = this.part(Math.floor(this.count(t) - s.at + 1e-6)); } return a; }

  beat() {
    if (this.b >= this.end) { if (this.then) { const f = this.then; this.then = null; this.start(this.b, true, f); } else if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 32; } else this.start(this.b, false); }
    const b = this.b++, s = this.sec(b), n = s.name, t = this.T[b], E = [], i0 = b - s.at, N = s.end - s.at, k = i0 / N, left = s.end - b, big = n === 'arrive', part = big ? this.part(i0) : 0, first = b === s.at, spb = this.spb, q16 = mod(i0, 16), q8 = mod(i0, 8), q4 = mod(i0, 4); if (this.T.length <= this.b) this.T.push(t + spb);
    const D = (p, v, d = spb, x, w = t) => this.dial(E, w, p, v, d, x), put = (o, x = 0) => E.push({ t: t + x * spb + (o.late || 0), ...o, late: undefined }), see = (of, o = {}, x = 0) => E.push({ t: t + x * spb, k: 'see', of, ...o }), soft = a => this.r(-a, a);
    if (b === this.fresh) this.last = Object.fromEntries(Object.entries(this.last).filter(([w]) => w[0] === '?'));
    const c = this.chordAt(i0), step = 16 / this.H.length, fresh = mod(i0, step) === 0; this.now = { root: c.root, pcs: c.pcs }; if (first || big && (i0 === 64 || i0 === 96)) see('chord', { first: big, name: n });

    // ---- the players
    const root = h => this.near([h.bass], 33, 28, 39), B = (m, x, v, d, o = {}) => { put({ k: 'y', p: 'sub', s: 'sub', id: 'sub', m, v, d: d * spb, dc: 1.7, r: o.r ?? .07, gl: o.gl, from: o.from, see: 'bass', len: d * spb }, x); if (!o.gl) { put({ k: 'n', b: 'thud', s: 'kick', v: .80 * v, tr: -2 }, x); put({ k: 'duck', v: .9 * v, d: .30 }, x); see('hit', { v }, x); } else see('slide', { v, m, d: o.gl * 3, from: o.was }, x); };
    const line = (Q, v, o = {}) => { const from = q8 * 4; Q.forEach((z, j) => { if (z.x < from || z.x >= from + 4) return; const h = this.chordAt(i0 - q8 + z.x / 4), r = root(h), m = r + z.to, p = Q[j - 1], len = Math.min(z.long / 4, o.max ?? 4) * .96; if (z.slide && p) B(m, (z.x - from) / 4, v * .92, len, { gl: .055, was: root(this.chordAt(i0 - q8 + p.x / 4)) + p.to }); else B(m, (z.x - from) / 4, v * (z.x ? .92 : 1), len); }); };
    const clap = (x, v, o = {}) => { put({ k: 'n', b: 'clap', s: 'snare', v: .62 * v }, x); put({ k: 'n', b: 'sA', s: 'snare', l: .9, v: .74 * v, late: .001 }, x); if (o.wide) put({ k: 'n', b: 'cl', s: 'snare', v: .5 * v, late: .006 }, x); see('snap', { v, big: 1 }, x); };
    const hat = (x, v, tr = 0, o = {}) => { put({ k: 'n', b: 'hc', s: 'hat', l: clamp(v), v: v * .8, tr, pan: o.pan ?? .12 + soft(.08), ch: 'h', late: soft(.0016) }, x); put({ k: 'n', b: 'tick', s: 'hat', l: .6, v: v * .36, tr, pan: -.10 }, x); };
    const hats = (P, v, o = {}) => { const from = q8 * 4; for (const h of P) { if (h.i < from || h.i >= from + 4 || !h.n) continue; const x0 = (h.i - from) / 4, len = h.w / 4; if (h.n === 1) { if (!(o.thin && h.i % 4 === 2 && this.u() < .5)) { const a = v * (h.i % 4 === 0 ? 1 : h.i % 2 === 0 ? .80 : .58) * this.r(.9, 1.08); hat(x0, a); see('tick', { v: a, n: 1, d: spb / 4 }, x0); } continue; }
      see('roll', { v, n: h.n, d: len * spb, up: h.up, pan: h.up * .6 }, x0); for (let j = 0; j < h.n; j++) { const f = j / h.n; hat(x0 + len * f, v * mix(.50, .92, h.up < 0 ? 1 - f * .7 : f) * (j ? 1 : 1.05), h.up * mix(0, 7, f), { pan: mix(-.45, .45, f) * (h.up || 1) }); } } };
    const key = (m, x, v, d, o = {}) => { put({ k: 'n', b: 'pf', s: 'pn', m, v, l: v > .6 ? 1 : .4, d: d * spb, r: .16, cut: mix(1300, 6500, clamp(v + (o.open || 0))), pan: clamp((m - 66) / 40, -.4, .4), late: soft(.005), see: o.see ?? 'tune', len: d * spb }, x); }, bell = (m, x, v, o = {}) => put({ k: 'n', b: 'ce', s: 'glass', m, v, pan: o.pan ?? this.r(-.6, .6), late: soft(.004), see: 'bell' }, x);
    const sing = (w, m, d, v, o = {}) => put({ k: 'n', b: w, s: 'voice', m, v, st: .1, a: o.a ?? .5, d: d * spb, r: o.r ?? .6, pan: o.pan ?? 0, see: o.see, len: d * spb }), cello = (m, d, v, o = {}) => put({ k: 'n', b: 'vc', s: 'low', m, v, a: o.a ?? .5, d: d * spb, r: .6, pan: o.pan ?? 0 }), crack = (x, v) => { put({ k: 'n', b: 'ic', s: 'crack', v: v * this.r(.8, 1.1), tr: this.r(-7, 2), pan: this.r(-.8, .8) }, x); see('crack', { v }, x); };
    // the tune, one beat of its four bars
    const air = (v, o = {}) => { for (const z of this.air) if (z.x >= q16 && z.x < q16 + 1) { const m = z.m + (o.up || 0); key(m, z.x - q16, v * (z.x % 4 < .1 ? 1.05 : .95), Math.max(z.d, 1) + .4, o); if (o.two) key(m - 12, z.x - q16, v * .6, z.d + .3, { see: '' }); if (o.glass) bell(m + 12, z.x - q16, v * o.glass, { pan: .25 }); } }, reply = v => { for (const z of this.ans) if (z.x >= q16 && z.x < q16 + 1) bell(z.m, z.x - q16, v); };
    // the harmony, as little of it as will do
    const under = (v, o = {}) => { if (!fresh) return; const V = this.lay(this.upper(c), 3, 52, 72, 66, this.V.p); this.V.p = V; V.forEach((m, j) => { put({ k: 'y', p: 'pad', s: 'pad', m, v, d: step * spb * .97, pan: [-.4, .4, 0][j] }); if (o.oo) sing('oo', m, step * .97, o.oo, { a: 1.2, r: 1, pan: [-.5, .5, 0][j], see: j === 2 ? 'swell' : undefined }); }); };

    if (n === 'drift') {
      if (first) { D('pad.cut', .35, .02); D('pn.cut', .55, .02); D('hiss', .0014, 1); D('sub.g', 1, .02); D('echo.fb', .46, .02); D('voice.cut', 1, .02); put({ k: 'n', b: 'wind', s: 'fx', v: .22, a: 2, d: spb * 18, r: 3 }); }
      D('pn.cut', curve(.55, 1, k), spb); under(mix(.34, .55, k)); if (i0 >= 16) reply(.30); air(mix(.44, .56, k)); if (i0 % 16 === 7 || this.u() < .07) crack(this.r(0, .9), .5); if (i0 === 16) sing('oo', this.near(c.pcs, 57, 52, 62), 15, .26, { a: 3, r: 2 });
      if (left <= 2 && left > 0) hats(this.hatA, .3 + .2 * (2 - left));
    }
    if (n === 'stir') {
      if (first) { D('pad.cut', .6, .5); put({ k: 'n', b: 'boom', s: 'fx', v: .34 }); } under(.5); air(.58); if (i0 >= 16) reply(.34); hats(i0 % 16 < 8 ? this.hatA : this.hatB, mix(.42, .62, k), { thin: i0 < 16 }); if (q8 === 0) { const r = root(c); B(r, 0, .72, i0 >= 16 ? 3.4 : 2.4); } if (i0 >= 16 && q4 === 2) clap(0, .55); if (i0 % 8 === 5 && this.u() < .7) crack(.5, .45);
      if (left <= 4) D('hiss', .004, spb * 4);
    }
    // ---- everything low is taken away, and what is on top goes faster and faster
    if (n === 'climb') {
      if (first) { D('pn.cut', .8, .1); put({ k: 'y', p: 'rise', s: 'fx', m: 60, v: .8, a: spb * 28, fa: spb * 30, d: spb * 31.7 }); see('rise', { len: 32 * spb }); }
      D('pad.cut', curve(.6, 2.6, k), spb); D('echo.fb', mix(.42, .66, k), spb); under(mix(.55, .8, k), { oo: mix(.2, .7, k) }); air(mix(.55, .7, k), { up: i0 >= 16 ? 12 : 0, two: i0 >= 16 }); hats(i0 < 16 ? this.hatB : this.hatA, mix(.5, .72, k));
      if (fresh) cello(this.near([c.bass], 43, 38, 50), step * .98, mix(.3, .7, k), { a: 1 }); if (i0 < 24 && q4 === 2) clap(0, mix(.5, .7, k)); if (i0 >= 16) { const m = i0 < 24 ? 2 : i0 < 28 ? 4 : 8; for (let j = 0; j < m; j++) { const f = (i0 - 16 + j / m) / 16; put({ k: 'n', b: 'sA', s: 'roll', l: .5 + .5 * f, v: mix(.16, .8, f ** 1.5) * (j % 2 ? .85 : 1), tr: mix(-4, 5, f) }, j / m); if (j % 2 === 0) see('snap', { v: .3 + .5 * f }, j / m); } }
      if (i0 % 8 === 7 || i0 > 20 && this.u() < .3) crack(this.r(0, .9), mix(.5, .9, k)); this.slip = null;
    }
    // ---- four beats of nothing. One note, and what lies under the ice takes a breath
    if (n === 'hold') {
      if (first) { D('echo.fb', .3, .1); D('pad.g', 0, .04); D('hiss', .0016, .1); key(this.air[0].m, 0, .62, 3.4); crack(.02, 1); see('stop', { v: 1 }); } if (i0 === 2) { put({ k: 'n', b: 'ic', s: 'crack', v: .9, tr: -9, pan: -.4 }, 0); see('crack', { v: 1 }); }
      if (i0 === 3) { const r = root(this.H[0]); put({ k: 'y', p: 'sub', s: 'sub', id: 'sub', m: r + 12, v: .8, d: spb * .9, a: .05 }, 0); see('slide', { v: .8, m: r, from: r + 12, d: spb }, .4); put({ k: 'y', p: 'sub', s: 'sub', id: 'sub', m: r, v: .8, d: spb * .55, gl: .16 }, .4); for (let j = 0; j < 6; j++) hat(.5 + j / 12, .3 + .09 * j, j); see('roll', { v: .8, n: 6, d: spb / 2, up: 1 }, .5); }
    }
    if (big) {
      if (first) { D('pad.g', .52, .05); D('pad.cut', 1.5, .05); D('echo.fb', .42, .1); D('pn.cut', 1, .02); }
      const P = i0 % 32 < 16 ? this.dA : this.dB, Q = i0 % 32 >= 24 ? this.hatB : this.hatA, end = q16 >= 14;
      if (first || i0 === 32 || i0 === 96) { put({ k: 'n', b: 'cr', s: 'fx', v: first ? .62 : .46 }); put({ k: 'n', b: 'boom', s: 'fx', v: first ? .8 : .55 }); } if (part === 2) {
        if (i0 === 64) { D('pad.cut', .8, .1); D('hat.g', .5, .05); } under(.6, { oo: .66 }); if (fresh) { const V = this.lay(this.upper(c), 2, 67, 81, 76, this.V.a); this.V.a = V; V.forEach((m, j) => sing('ah', m, step * .97, .46, { a: .9, r: .9, pan: j ? .5 : -.5, see: j ? 'swell' : undefined })); cello(this.near([c.bass], 43, 38, 50), step * .98, .62); }
        line(P.filter(z => z.x % 16 === 0 || z.slide), .86); if (q4 === 2) clap(0, .72, { wide: true }); if (i0 >= 80) hats(this.hatA, mix(.3, .6, (i0 - 80) / 16)); reply(.5); if (i0 >= 80) air(.6, { glass: .4 }); if (i0 % 8 === 3) crack(.5, .7); if (i0 >= 92) { const m = i0 >= 94 ? 6 : 3; for (let j = 0; j < m; j++) put({ k: 'n', b: 'sA', s: 'roll', l: .8, v: .3 + .1 * (i0 - 92) + .03 * j, tr: j * .6 }, j / m); }
        if (i0 === 95) D('hat.g', .92, .3);
      } else {
        under(part === 3 ? .72 : .5, { oo: part === 3 ? .5 : 0 }); line(P, 1, { max: 3 }); if (q4 === 2) clap(0, 1, { wide: part === 3 || i0 >= 32 }); hats(Q, part === 3 ? .86 : .78); air(part === 3 ? .82 : .72, { open: .3, two: part === 3, glass: part === 3 ? .55 : i0 >= 32 ? .3 : 0 }); if (i0 >= 16) reply(.42);
        if (q8 === 3 && this.u() < .75) { put({ k: 'n', b: 'ho', s: 'open', v: .5, d: .16, r: .05, pan: .2, ch: 'h' }, .5); see('open', { v: .6 }, .5); } if (q8 === 6 && this.u() < .6) for (const x of [0, 1 / 3, 2 / 3]) put({ k: 'n', b: 'cb', s: 'perc', v: .30 * (1 - x * .4), tr: -x * 6, pan: -.5 }, x);
        if (part === 3 && q4 === 1) put({ k: 'n', b: 'xA', s: 'perc', v: .4, pan: .4 }, .75); if (part === 3 && fresh) { this.lay(this.upper(c), 2, 72, 86, 81).forEach((m, j) => sing('ah', m, step * .97, .40, { a: .12, pan: j ? .5 : -.5 })); cello(this.near([c.bass], 43, 38, 50), step * .98, .6, { a: .1 }); }
        if (end && i0 % 32 >= 30) { const m = i0 % 32 === 30 ? 3 : 6; for (let j = 0; j < m; j++) put({ k: 'n', b: 'sA', s: 'roll', l: .7, v: .26 + .05 * j, tr: j * -.8 }, j / m); } if (i0 % 16 === 11) crack(.25, .6);
      }
    }
    if (n === 'glow') {
      if (first) { put({ k: 'n', b: 'boom', s: 'fx', v: .5 }); B(root(c), 0, .9, 6, { r: 1.2 }); D('pad.cut', .5, spb * 24); D('pn.cut', .5, spb * 28); } under(mix(.55, .3, k), { oo: i0 < 16 ? .4 : 0 }); air(mix(.6, .4, k)); if (i0 < 16) hats(this.hatA, mix(.5, .12, i0 / 16), { thin: true }); if (i0 % 8 === 5) crack(.4, .5); if (i0 === 16) B(root(c), 0, .5, 5, { r: 1.4 });
    }
    E.sort((a, b) => a.t - b.t); return { events: E, sec: s, t, b };
  }
}
