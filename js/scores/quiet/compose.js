// Quiet Hours, the writing. It is after ten at night, the walls are thin, and somebody has put felt between the hammers and the strings, so that nobody wakes up. The microphones are almost inside the piano: one hears the keys, the pedal, the chair, and the one who sits there.
// First there is a tune, played twice, for nobody. Then he reaches over and starts a machine: eight notes, round and round, through an echo made of tape, so dull that one feels them more than hears them. And now, for two minutes, hardly anything happens. The bass stays where it is. Only the highest of the eight notes goes up a step now and then, and somebody opens the filter as slowly as one can turn a knob.
// Then all of it stops, one hears a breath, and the floor moves: the bass goes somewhere else at last, and what comes back, as large as a church, is the small tune from the beginning. Afterwards the tape runs out, and the piano has it to itself again.
// Every time round there is another tune, over other chords, in another key, and another eight notes.
import { Page, mod, clamp, mix, ease, curve } from '../studio/page.js';
import { chord, tune, sings, rhythm } from '../studio/tune.js';
export const BANKS = ['bank', 'soft', '../../../echo/choir:oo,ah'], WANT = [];
export const RIG = {
  desk: { 'hall.t': 4.4, 'hall.damp': 3400, 'hall.pre': .034, 'room.t': .38, 'room.damp': 3800, 'echo.t': .44, 'echo.fb': .46, 'echo.hi': 2500, 'echo.lo': 230, 'echo.hall': .30, hiss: .0022, glue: .32, 'glue.at': .19, 'air.f': 700, 'air.q': .8, master: .8, side: 1.08 },
  rooms: { hall: 1.34, room: .28, drift: 14 },
  strips: {
    pn: { g: 1.28, lo: 32, room: .20, hall: .11, wd: 1.0 }, wood: { g: .40, lo: 45, room: .22, hall: .03, wd: 1.1 }, brush: { g: .66, lo: 70, room: .22, echo: .22, hall: .10, wd: 1.2 },
    sy: { g: .62, lo: 95, ens: .55, echo: .46, hall: .16, wd: 1.25, cut: .4 }, sz: { g: .40, lo: 220, ens: .55, echo: .50, hall: .24, wd: 1.3, cut: .4 }, bass: { g: .62, lo: 26, hall: .03, wd: .5 },
    organ: { g: .46, lo: 90, room: .10, hall: .34, ens: .12, wd: 1.4, wow: 5 }, glass: { g: .34, lo: 350, room: .08, hall: .60, echo: .20, wd: 1.4 }, low: { g: .62, lo: 40, room: .10, hall: .26, ens: .10, wd: 1.2 }, voice: { g: .78, lo: 150, room: .05, hall: .46, wd: 1.45 }, drum: { g: .80, lo: 24, room: .08, hall: .24, wd: .8 },
  },
  syn: {
    // the eight notes: an old machine with one voice too few, warm, and never twice the same
    eight: { osc: [['saw', -4, .62, -.35], ['square', 4, .42, .35], ['saw', 7, .30, .1]], sub: .34, a: .002, d: .26, s: .26, r: .11, cut: 520, key: .42, env: 1.5, fd: .15, fs: .22, res: 1.55, pole: 4, vel: .8, wander: .10, g: .30 },
    // and one that is played with the feet
    foot: { osc: [['saw', -5, 1, -.2], ['saw', 5, 1, .2], ['square', 0, .26, 0, -12]], sub: .22, a: .05, d: 1.2, s: .74, r: .32, cut: 150, key: .30, env: 1.0, fa: .10, fd: 1.1, fs: .35, res: .95, pole: 4, drive: 1.25, wander: .16, g: .34 },
    air: { osc: [['saw', -11, 1, -.9], ['saw', 11, 1, .9], ['tri', 0, 1, 0]], a: 2.4, r: 1.3, cut: 700, key: .5, env: 1.0, fa: 2.6, fs: .8, fd: 4, res: .7, pole: 4, wander: .5, g: .11 },
  },
};
export const RING = { b: 'pf', s: 'pn', from: 67, v: .5, r: .6 };

// what the tune stands on: eight bars, and none of them begins with the chord the machine plays, because that is what the floor moves away from
const HYMNS = [
  [[5, 'maj9'], [7, 'six9', 11], [9, 'm9'], [0, 'add9', 4], [5, 'maj7'], [2, 'm9'], [0, 'add9', 4], [7, 'sus9']],
  [[2, 'm9'], [9, 'm7'], [5, 'maj9'], [0, 'add9', 4], [2, 'm11'], [4, 'm7'], [5, 'maj9'], [7, 'sus9']],
  [[5, 'maj9'], [0, 'add9', 4], [2, 'm9'], [9, 'm7'], [10, 'maj7'], [5, 'add9', 9], [2, 'm9'], [7, 'sus9']],
  [[5, 'maj9'], [4, 'm7'], [9, 'm9'], [7, 'six9'], [5, 'maj9'], [0, 'add9', 4], [2, 'm11'], [7, 'sus9']],
  [[5, 'lyd'], [0, 'maj9', 4], [9, 'm9'], [2, 'm9'], [5, 'maj7'], [0, 'add9', 7], [5, 'maj9', 9], [7, 'sus9']],
];
// how the tune goes along, bar by bar. A letter that comes back is sung to the same steps, somewhere else
const FORMS = ['abacddez', 'abadcdez', 'aabcaadz', 'abcbabdz', 'aabbccdz'].map(f => [...f]);
const BARS = { a: [[2.5, .5, 1], [1.5, .5, 2], [3, 1], [-1, 1, 1, 1], [2, 1, 1]], b: [[4], [3, 1], [2, 2], [3, -1]], c: [[1.5, .5, 1, 1], [1, 1, 2], [2, 1.5, .5], [1.5, 1.5, 1]], d: [[1, 1, 1, 1], [2, 1, 1], [1.5, .5, 1.5, .5], [2, 2]], e: [[3, 1], [2, 2], [1.5, .5, 2]], z: [[4], [3, -1]] };
// eight notes out of six: the lowest first, and the highest once
const EIGHT = [[0, 2, 4, 5, 3, 1, 4, 2], [0, 3, 1, 5, 2, 4, 3, 1], [0, 2, 5, 3, 4, 2, 1, 3], [0, 4, 2, 5, 1, 4, 3, 2], [0, 1, 3, 5, 4, 2, 3, 1], [0, 3, 2, 4, 5, 1, 4, 3], [0, 4, 1, 3, 5, 2, 4, 1]];
// how high the highest of them stands above the lowest, from the first to the last minute
const RISE = [19, 20, 22, 24, 26, 27, 29, 31], TAPS = [[1, 0, 0, .55, 0, .40], [1, 0, .45, 0, .62, 0], [1, 0, 0, .62, .38, 0]];
const WORDS = { drift: 'After ten at night', stir: 'A machine wakes', climb: 'As slowly as one can turn a knob', hold: 'One breath', arrive: 'The floor moves', glow: 'The tape runs out' };

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.later = []; this.start(0, quick); }
  start(at, quick, from = 'drift') {
    const S = this.pot || this.sketch(); this.pot = null; while (S.n < 14 || !S.air) this.more(S); this.trip++; Object.assign(this, S); this.V = {}; this.spb = 60 / this.bpm; this.lh = this.other('lh', [0, 1, 2]); this.tap = this.other('tap', TAPS); this.walk = 0; this.turn = 0;
    const n = { drift: 72, stir: 48, climb: 112, hold: 16, arrive: 96, glow: 72 }, all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow']; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name], key: S.key, word: name === 'drift' && this.trip > 1 ? 'Still awake' : WORDS[name] }; if (name === 'arrive') s.cut = [32, 64]; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at; void quick;
  }
  // ---- one night
  sketch() {
    let key = this.pick([0, 1, 3, 5, 6, 8, 10]); while (this.trip > 0 && key === this.key) key = this.pick([0, 1, 3, 5, 6, 8, 10]); const f = c => chord(this, key, c, true), H = this.other('H', HYMNS).map(f), P = Object.fromEntries(Object.entries(BARS).map(([k, L]) => [k, this.pick(L)]));
    return { key, bpm: this.r(65.5, 70.5), H, home: f([9, 'm9']), sun: f([0, 'add9']), P: this.other('E', EIGHT), S: rhythm(this.other('F', FORMS), P, 4), n: 0, air: null, sung: -1e9 };
  }
  // a tune is written many times over, one of them a beat, and the best to sing is kept
  more(S) {
    S.n++; const home = this.near([S.key, mod(S.key + 7)], 70, 66, 75), top = home + this.r(7, 10), at = u => S.H[Math.min(7, Math.floor((u + .01) / 4))], T = tune(this, S.S, { at, bar: 4, key: S.key, lo: home - 6, hi: home + 12, leap: .85, free: 1.1, wide: 14, shape: u => home + mix(0, top - home, Math.sin(Math.PI * clamp(u / 32) ** 1.35)) });
    if (T.length !== S.S.length) return; let v = sings(T); const z = T.at(-1), a = T[0]; v -= S.H[7].pcs.includes(mod(z.m)) ? 0 : 3; v += [2, 4, 7, 9].includes(mod(a.m - S.key)) ? .6 : 0; if (v > S.sung) { S.sung = v; S.air = T; }
  }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; this.later = []; const from = name === 'build' ? 'climb' : name, s = this.sec(this.b), off = mod(this.b - s.at, 4), at = name === 'build' && off ? this.b + 4 - off : this.b; if (from === s.name && name !== 'build') return; if (name !== 'build') this.zero = this.b; const i = this.secs.findIndex(q => q.at > this.b && q.name === from); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: at } : q);
    if (i < 0) { const keep = this.secs.filter(q => q.at <= this.b); if (at > this.b) { this.secs = keep; this.end = at; this.then = from; } else { this.start(this.b, true, from); } return; }
    const cut = this.secs[i].at - at; this.secs = [...this.secs.filter(q => q.at <= this.b && q.end > q.at), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return { drift: 'stir', stir: 'climb', climb: 'hold', hold: 'arrive', arrive: 'glow', glow: 'drift' }[A.name] || 'stir'; }
  part(s, i) { const c = s.cut; return !c ? 0 : i < c[0] ? 1 : i < c[1] ? 2 : 3; }
  arc(t) {
    const a = super.arc(t); if (a.name === 'arrive') { const s = this.secs.findLast(q => q.name === 'arrive' && this.time(q.at) <= t) || this.sec(0); a.part = this.part(s, Math.floor(this.count(t) - s.at + 1e-6)); }
    // the light goes on getting stronger to the end. Then it is dark, and breathes in
    if (a.name === 'hold') { const q = a.age - a.len * .875; a.shine = q < 0 ? mix(.95, 1.2, a.k) * clamp(-q / .25, .03, 1) : .03 + .42 * ease(clamp(q / (a.len * .125))); } return a;
  }
  // nobody who plays alone at night keeps strict time. He waits a little before the last bar of a line, and lets the end of it hang
  pulse(n, i) { if (n === 'drift' && i > 7) { const q = mod(i - 8, 32), w = q >= 30 ? 1.10 + .10 * (q - 30) : mod(q, 16) >= 14 ? 1.05 : mod(q, 4) === 3 ? 1.022 : 1; return w * this.r(.988, 1.014); } if (n === 'glow' && i >= 32) { const q = i - 32; return (q >= 30 ? 1.18 : q >= 26 ? 1.10 : mod(q, 4) === 3 ? 1.03 : 1) * this.r(.99, 1.02); } return 1; }
  // the six that the eight are made of, on any chord: the lowest, four in between, and the one on top
  six(G, r0, top) { const lo = this.near([G.bass], r0, r0 - 5, r0 + 6), hi = this.near(this.upper(G).pcs, top, top - 5, top + 5), Q = this.ladder(this.upper(G).pcs, lo + 5, hi - 1), n = Q.length, q = i => Q[clamp(Math.round(i), 0, n - 1)] ?? lo + 12; return [lo, q(0), q((n - 1) / 3), q((n - 1) * 2 / 3), q(n - 1), hi]; }

  beat() {
    if (this.b >= this.end) { if (this.then) { const f = this.then; this.then = null; this.start(this.b, true, f); } else if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 32; } else this.start(this.b, false); }
    if (this.pot) { if (this.pot.n < 90) this.more(this.pot); } else if (this.b - this.zero > 40) this.pot = this.sketch();
    const b = this.b++, s = this.sec(b), n = s.name, t = this.T[b], E = [], i0 = b - s.at, N = s.end - s.at, k = i0 / N, left = s.end - b, part = n === 'arrive' ? this.part(s, i0) : 0, first = b === s.at, j0 = part > 1 ? i0 - s.cut[part - 2] : i0, spb = this.spb * this.pulse(n, i0), st = spb / 6; if (this.T.length <= this.b) this.T.push(t + spb);
    const D = (p, v, d = spb, x, w = t) => this.dial(E, w, p, v, d, x), put = (o, x = 0) => { E.push({ t: t + x * spb + (o.late || 0), ...o, late: undefined }); }, see = (of, o = {}, x = 0) => E.push({ t: t + x * spb, k: 'see', of, ...o }), soft = (a = .005) => this.r(-a, a);
    if (b === this.fresh) this.last = Object.fromEntries(Object.entries(this.last).filter(([w]) => w[0] === '?')); if (first || n === 'arrive' && s.cut.includes(i0)) see('chord', { first: n === 'arrive', name: n });
    const H = this.H, home = this.home, big = n === 'arrive', r0 = this.near([home.root], 49, 44, 55);

    // ---- the piano. Every note is a hammer with felt on it, the wood under the key, and later the key that comes up again
    const key = (m, x, v, d, o = {}) => { if (m < 21 || m > 92) return; const w = v * this.r(.92, 1.06), f0 = 440 * 2 ** ((m - 69) / 12), open = o.open || 0, late = (o.late || 0) + soft(.007) + (o.lh ? -.008 : 0), up = d * spb; put({ k: 'n', b: 'pf', s: 'pn', m, v: w * (o.g ?? 1), l: open > .5 ? 1 : .4, cut: Math.max(2.4 * f0, mix(850, 6500, clamp(w * .9 + open * .5) ** 1.5)), q: .6, d: Math.max(.05, up), r: o.r ?? .085, pan: clamp((m - 62) / 52, -.55, .55), late, see: o.see ?? 'arp', len: up, who: 3 }, x); put({ k: 'n', b: 'kd', s: 'wood', l: clamp(w * 1.1), v: (.12 + .42 * w) * this.r(.7, 1.15) * (o.wood ?? 1), pan: clamp((m - 62) / 60, -.4, .4), late: late - .007 }, x); if (up < 3.2 && this.u() < .75) this.later.push({ t: t + x * spb + late + up, k: 'n', b: 'kr', s: 'wood', m, v: (.05 + .10 * this.u()) * (o.wood ?? 1), pan: clamp((m - 62) / 60, -.4, .4) }); };
    // the foot lets the strings go, and takes them back
    const foot = (x, v = 1) => { put({ k: 'n', b: 'pu', s: 'wood', v: .20 * v * this.r(.7, 1.1), late: .03 }, x); put({ k: 'n', b: 'pd', s: 'wood', v: .22 * v * this.r(.7, 1.15), late: .20 }, x); see('pedal', { v }, x); };
    const air = (from, len, f) => { for (const z of this.air) if (z.at >= from && z.at < from + len) f(z, z.at - from); }, bar = q => H[clamp(Math.floor(q / 4), 0, 7)], glass = (m, v, d, x = 0) => put({ k: 'n', b: 'gl', s: 'glass', m, v, a: 1.1, d, r: 1.2, pan: this.r(-.5, .5), see: 'swell', len: d }, x), pipe = (m, x, d, v, o = {}) => put({ k: 'n', b: 'og', s: 'organ', m, v: v * (m > 74 ? .8 : 1), a: o.a ?? .6, d, r: o.r ?? .5, pan: o.pan ?? clamp((m - 66) / 30, -.6, .6), late: soft(.02), see: o.see, len: d }, x), cello = (m, x, d, v, o = {}) => put({ k: 'n', b: 'vc', s: 'low', m, v, a: o.a ?? .4, d, r: o.r ?? .4, pan: o.pan ?? .25, see: o.see, len: d }, x), sing = (w, m, x, d, v, o = {}) => put({ k: 'n', b: w, s: 'voice', m, v, st: o.st ?? .1, a: o.a ?? .5, d, r: o.r ?? .5, pan: o.pan ?? 0, see: o.see, len: d }, x), step = (m, d, v, o = {}) => put({ k: 'y', p: 'foot', s: 'bass', m, v, d, a: o.a, r: o.r, b: o.b || 0, see: 'bass', len: d }), boom = (x, v) => { put({ k: 'n', b: 'bd', s: 'drum', l: v, v }, x); see('hit', { v }, x); }, heart = (x, v) => { put({ k: 'n', b: 'pd', s: 'drum', v: v * .9 * this.r(.9, 1.06), cut: 210, q: .8, pan: 0 }, x); put({ k: 'n', b: 'kd', s: 'wood', l: .4, v: .3 * v }, x); if (v > .3) see('hit', { v: .45 * v }, x); }, brush = (v, m) => this.tap.forEach((a, j) => { if (a && (a > .5 || this.u() < .8)) { put({ k: 'n', b: 'br', s: 'brush', m: j ? m : m - 12 < 27 ? m : m - 12, v: v * a * this.r(.82, 1.08), pan: j ? .3 : -.2, late: soft(.004) }, j / 6); if (!j || a > .55) see('snap', { v: v * a * .5 }, j / 6); } });
    // the tune for two hands, as one plays it to oneself. how: 0 hardly anything under it, 1 rocking, 2 a hand that wanders up and comes back
    const alone = (q, how, v, o = {}) => {
      const c = bar(q), i = mod(q, 4), end = 4 - i, low = this.near([c.bass], 37, 31, 43), V = this.lay(this.upper(c), 2, 50, 64, 60, this.V.t); if (i === 0) { this.V.t = V; foot(0, .8); key(low, 0, v * .82, 4.05, { lh: true, see: 'bass' }); if (low + 12 < 48 && this.u() < .4) key(low + 12, 0, v * .42, 4, { lh: true }); }
      if (how === 0) { if (i === 1) { key(V[0], .5, v * .46, end - .45, { lh: true }); key(V[1], .5, v * .50, end - .45, { late: .012 }); } if (i === 3 && this.u() < .55) key(this.pick(V), 0, v * .38, 1, { lh: true }); } else {
        const Q = this.ladder(this.upper(c).pcs, low + 6, 63), g = (w, x, a) => key(Q[clamp(Math.round(w * (Q.length - 1)), 0, Q.length - 1)], x, v * a * this.r(.9, 1.1), end - x, { lh: true }), L = how === 1 ? [[null, .35], [.80, .35], [.35, .80], [.35, .80]] : [[null, .25], [.55, .85], [1, .70], [.45, .20]]; const [a, z] = L[i]; if (a !== null) g(a, 0, .40); g(z, .5, .34); }
      air(q, 1, (z, x) => { const nx = this.air[this.air.indexOf(z) + 1], up = z.m, l = v * (1 + .10 * (up - 70) / 8) * (mod(z.at, 4) < .1 ? 1.06 : 1); if (o.grace && z.d >= 1.5 && this.u() < .22) { const g = this.near(c.scale, up + 2, up + 1, up + 2); key(g, x, l * .5, .12, { late: -.085, see: '' }); } const rub = nx && Math.abs(nx.m - up) < 3 && nx.at < z.at + end || !c.pcs.includes(mod(up)); key(up, x, l, rub ? z.d + .06 : Math.max(end - x, z.d) - .02, { see: 'tune' }); if (o.under && z.d >= 1 && this.u() < o.under) key(this.near(this.upper(c).pcs, up - 5, up - 9, up - 3), x, l * .46, end - x, { late: .014 }); if (o.high && z.d >= 2 && up + 12 <= 91 && nx) key(up + 12, x, l * o.high, 1.4, { late: .02 }); });
    };
    // ---- the machine. Six to a beat and eight of them, so it comes out even only after four beats
    const P = this.P, run = (L, v, o = {}) => { for (let j = 0; j < 6; j++) { const q = (i0 + (o.from || 0)) * 6 + j, i = mod(q + (o.off || 0), 8), g = P[i]; if (o.have && !o.have(i, j)) continue; this.walk = clamp(this.walk + this.r(-.12, .12), -.5, .5) * .985; let m = L[g]; if (this.u() < (o.odd ?? .05) && g > 0 && g < 5) m += this.u() < .7 ? 12 : -12; const a = (g === 0 ? 1.06 : g === 5 ? 1 : .80) * this.r(.90, 1.06); put({ k: 'y', p: 'eight', s: o.s || 'sy', m, v: clamp(v * a), b: this.walk + (g === 5 ? .22 : 0), d: st * (o.long ?? .70), pan: (i % 2 ? .28 : -.28) * (o.s ? -1.6 : 1), late: soft(.0025), see: o.s ? undefined : 'arp', who: 1 }, j / 6); if (!o.s) see('eight', { i, g, m, v: v * a }, j / 6); } };
    this.now = { root: home.root, pcs: home.pcs };

    // ---- alone
    if (n === 'drift') {
      const q = i0 - 8; if (first) { D('sy.g', .62, .02); D('sy.spin', 1, .02); D('sz.spin', 1, .02); D('air', 0, .5); D('echo.fb', .42, .02); D('echo.g', 1, .02); D('hiss', .0036, 2); see('reel', { v: 0, d: .1 }); put({ k: 'n', b: 'ch', s: 'wood', v: .55, pan: -.1 }, .25); }
      if (i0 === 2) put({ k: 'n', b: 'pd', s: 'wood', v: .5 }, .2); if (i0 === 1 && this.u() < .7) glass(this.near(H[0].pcs, 79, 74, 87), .34, spb * 5);
      // one note, four times, as if to find out whether it is all right to play at all
      if (i0 >= 4 && i0 < 8) { const m = this.air[0].m, l = this.near(H[0].pcs, m - 5, m - 9, m - 3); key(m, 0, [.30, .36, .33, .40][i0 - 4], 1.5); if (i0 > 5) key(i0 === 7 && this.u() < .5 ? this.near(H[0].pcs, l, l - 4, l - 1) : l, .5, .24, 1.2); }
      if (q >= 0) { const two = q >= 32, w = mod(q, 32), c = bar(w); this.now = { root: c.root, pcs: c.pcs }; alone(w, two ? 1 + this.lh % 2 : 0, (two ? .60 : .52) + .06 * Math.sin(Math.PI * w / 32), { grace: true, under: two ? .45 : 0, high: two && this.lh === 2 ? .34 : 0 }); if (w === 16 && this.u() < .6 || two && w === 0) glass(this.near(c.pcs, 81, 74, 87), two ? .26 : .20, spb * 6); if (w === 12 && !two && this.u() < .5) put({ k: 'n', b: 'ch', s: 'wood', v: .30, pan: -.1 }, .4); }
    }
    // ---- the machine is hardly there
    const TOP = c => r0 + RISE[c], pedal = c => { const w = [0, 7, 12, 14, 15].map(x => r0 + x); return [...w, TOP(c)]; };
    if (n === 'stir') {
      if (first) { foot(0); key(this.near([home.root], 37, 31, 43), 0, .62, 8, { lh: true, see: 'bass' }); this.lay(this.upper(home), 3, 55, 76, 72).forEach((m, i) => key(m, 0, .44 + .04 * i, 7.5, { late: .03 * i })); put({ k: 'n', b: 'ld', s: 'wood', v: .10, cut: 700, late: .3 }, 0); }
      if (i0 >= 2) { const g = ease((i0 - 2) / 30); if (i0 === 2) see('reel', { v: 1, d: spb * 2.5 }); run(pedal(0), mix(.48, .64, g), { from: -2, odd: 0, have: i => i0 >= 18 || i0 >= 10 && P[i] !== 1 && P[i] !== 3 || P[i] === 0 || P[i] === 5 }); D('sy.g', mix(.42, .74, g), spb * 2); D('sy.cut', mix(.42, .60, g), spb); }
      // he goes on for a while, with one finger
      if ([10, 11, 18, 19, 26, 34].includes(i0)) { const m = TOP(0) + 12; key(m > 88 ? m - 12 : m, i0 % 8 === 3 ? .5 : 0, mix(.44, .30, k), 2.6); if (i0 % 8 === 2) key(this.near(home.pcs, m - 5, m - 10, m - 3), 0, .26, 2.4, { late: .02 }); if (i0 % 8 === 2) foot(0, .6); }
      if (i0 === 20 || i0 === 36) glass(TOP(0) + (this.u() < .5 ? 12 : 24) - 12, .30, spb * 7); if (i0 >= 32 && i0 % 4 === 0) heart(0, mix(.30, .5, (i0 - 32) / 16)); if (i0 === 32) step(r0 - 12, spb * 15.8, .50, { a: 3, b: -.4 });
    }
    // ---- and now, for a long time, somebody turns a knob
    if (n === 'climb') {
      const c = Math.min(7, 1 + Math.floor(i0 / 16)), q = mod(i0, 16), L = pedal(c), hot = k ** 1.15; run(L, mix(.62, .86, k)); if (i0 >= 64) { run(L.map(m => m + 12), mix(.35, .72, clamp((i0 - 64) / 40)), { s: 'sz', off: 4, long: .55, have: i => i0 >= 80 || P[i] !== 1 && P[i] !== 4 }); D('sz.g', mix(.16, .62, clamp((i0 - 64) / 44)), spb); D('sz.cut', curve(.40, 3.6, clamp((i0 - 64) / 48)), spb); }
      D('sy.g', mix(.74, .80, k), spb); D('sy.cut', curve(.60, 5.2, hot), spb); D('sy.echo', mix(.40, .56, k), spb); D('echo.fb', mix(.42, .62, k), spb); D('echo.hi', curve(2400, 5200, hot), spb);
      // the one on top goes up a step, and the piano says which
      if (q === 0) { const m = TOP(c), up = m + 12 <= 90 ? m + 12 : m; foot(0, .9); key(up, 0, mix(.50, .72, k), 5, { see: 'tune', open: k * .7 }); key(m, 0, mix(.40, .60, k), 5, { late: .016, open: k * .7, see: '' }); if (i0 >= 32) key(r0 - 12, 0, mix(.4, .8, k), 7, { lh: true, open: k, see: 'bass' }); see('cue', { m, v: 1 }); glass(m + 12 <= 91 ? m + 12 : m, mix(.30, .44, k), spb * 6); } if (q === 4 || q === 7 || q === 10) { const m = this.near(home.pcs, TOP(c) + [5, 0, -4][q === 4 ? 0 : q === 7 ? 1 : 2], TOP(c) - 7, 90); key(m, q === 7 ? .5 : 0, mix(.32, .55, k), 3, { open: k * .6 }); }
      if (i0 >= 40 && i0 < 96) { const m = TOP(c) - 12; for (const x of [0, .5]) if (!(i0 % 4 === 3 && x)) key(m, x, mix(.22, .50, clamp((i0 - 40) / 50)) * (x ? .8 : 1), .34, { r: .05, wood: .8, see: '', open: k * .4 }); }
      heart(0, i0 % 2 ? mix(.0, .40, clamp((i0 - 24) / 24)) || 0 : mix(.42, .80, k)); if (i0 % 8 === 0 && i0 >= 48) boom(0, mix(.30, .62, k));
      if (i0 % 16 === 0) { step(i0 >= 64 && r0 - 24 >= 28 ? r0 - 24 : r0 - 12, spb * 15.8, mix(.55, .92, k), { a: i0 ? .10 : 1.2, b: mix(-.35, 1.0, k) }); if (i0 >= 64) step(r0 - 24 >= 28 ? r0 - 12 : r0 - 5, spb * 15.8, mix(.3, .55, k), { b: mix(0, 1.3, k) }); cello(r0 - 12 < 36 ? r0 : r0 - 12, 0, spb * 15.6, mix(.22, .60, k), { a: 2.4, r: 1 }); }
      if (i0 >= 32 && i0 % 16 === 0) { const l = clamp((i0 - 16) / 80), M = [r0 + 12, r0 + 19, i0 >= 64 ? TOP(c) : r0 + 15]; M.forEach((m, i) => pipe(m, 0, spb * 15.7, mix(.24, .72, l) * (i === 2 ? .85 : 1), { a: 3, r: 1.2, see: i === 2 ? 'swell' : undefined })); } if (i0 >= 48) brush(mix(.20, .82, clamp((i0 - 48) / 48)), r0 - 4 > 48 ? r0 - 12 : r0);
      if (i0 >= 64 && i0 % 16 === 0) { const l = clamp((i0 - 48) / 60), M = [r0 + 7, r0 + 15, TOP(c) - (TOP(c) > 78 ? 12 : 0)]; M.forEach((m, i) => sing('oo', m, 0, spb * 15.6, mix(.20, .62, l), { a: 3.2, r: 1.1, pan: [-.5, .4, 0][i], see: i === 2 ? 'swell' : undefined })); }
    }
    // ---- as open as it goes. Then nothing, and a breath
    if (n === 'hold') {
      const stop = i0 >= 14, L = pedal(7); if (first) { D('air.f', 500, .02); D('air.f', 4200, spb * 13, true, t + .05); D('air', .085, spb * 13); const d = spb * 13.96; [r0 + 7, r0 + 15, r0 + 19, r0 + 24].forEach((m, i) => sing(i > 1 ? 'ah' : 'oo', m, 0, d, .70, { a: spb * 9, r: .05, pan: [-.5, .4, -.15, .2][i], see: i === 3 ? 'swell' : undefined })); [r0 + 12, r0 + 19, r0 + 26, r0 + 31].forEach(m => pipe(m, 0, d, .70, { a: spb * 8, r: .05 })); put({ k: 'y', p: 'air', s: 'organ', m: r0 + 31, v: .8, d, a: spb * 10, r: .05 }); see('rise', { len: 14 * spb }); foot(0); key(r0 - 12, 0, .8, 8, { lh: true, open: 1, see: 'bass' }); }
      if (!stop) { const g = i0 / 14; run(L, mix(.86, 1, g), { odd: .10 }); run(L.map(m => m + 12), mix(.72, .92, g), { s: 'sz', off: 4, long: .55 }); D('sy.cut', curve(5.2, 10, g), spb); D('sz.cut', curve(3.6, 8, g), spb); D('echo.fb', mix(.62, .93, g ** 1.4), spb); D('sy.g', mix(.80, .84, g), spb); if (i0 < 8) brush(mix(.8, .3, i0 / 8), r0 - 4 > 48 ? r0 - 12 : r0); if (i0 >= 6) for (const x of [0, .5]) key(r0 + 31 > 88 ? r0 + 19 : r0 + 31, x, mix(.4, .85, (i0 - 6) / 8), .45, { r: .05, open: 1, see: 'arp' }); }
      if (i0 === 14) { D('sy.g', 0, .03); D('sz.g', 0, .03); D('air', 0, .04); D('echo.fb', .30, .1); D('echo.g', 0, spb * 1.3); put({ k: 'n', b: 'in', s: 'wood', v: 1.5, late: .10 }, 0); put({ k: 'n', b: 'kr', s: 'wood', m: r0, v: .3 }, .05); see('stop', { v: 1 }); } if (i0 === 15) put({ k: 'n', b: 'pd', s: 'wood', v: .8 }, .62);
    }
    // ---- the floor moves
    if (big) {
      const w = mod(i0, 32), G = bar(w), i = mod(w, 4), fresh = i === 0, d = spb * 3.96, end = part === 3 ? clamp((j0 - 22) / 10) : 0, top = part === 1 ? r0 + 30 : part === 2 ? r0 + 28 : r0 + 33, L = fresh || !this.L6 ? this.L6 = this.six(G, r0, top) : this.L6; this.now = { root: G.root, pcs: G.pcs }; if (first) { D('echo.g', 1, .02); D('echo.fb', .50, .02); D('echo.hi', 4600, .02); D('hiss', .0018, .5); D('sy.echo', .50, .02); }
      run(L, part === 2 ? .74 : .86); run(L.map(m => m + 12), part === 2 ? .50 : .72, { s: 'sz', off: 4, long: .55 }); D('sy.cut', part === 2 ? mix(4.0, 3.2, j0 / 32) : curve(7, 1.8, end), first ? .02 : spb); D('sz.cut', part === 2 ? 2.8 : curve(5.4, 1.4, end), first ? .02 : spb); D('sy.g', part === 2 ? .64 : mix(.86, .66, end), first ? .02 : spb); D('sz.g', part === 2 ? .36 : mix(.60, .26, end), first ? .02 : spb);
      const low = this.near([G.bass], 34, 28, 40); if (fresh) {
        step(low, d, 1, { a: .012, b: 1.1 }); step(low + 12, d, .62, { a: .012, b: 1.6 }); cello(low + 12 > 47 ? low : low + 12, 0, d, .86, { a: .10, r: .35 }); cello(this.near([G.bass, mod(G.root + 7)], low + 19, low + 16, low + 24), 0, d, .60, { a: .14, r: .35, pan: -.35 }); const O = this.lay(this.upper(G), 4, 55, 81, 77, this.V.o); this.V.o = O; O.forEach((m, j) => pipe(m, 0, d, part === 2 ? .52 : .74, { a: .09, r: .30, see: j === 3 ? 'swell' : undefined }));
        if (part !== 2) { const A = this.lay(this.upper(G), 3, 60, 84, 80, this.V.a); this.V.a = A; A.forEach((m, j) => sing('ah', m, 0, d, part === 3 ? .56 : .80, { a: first ? .05 : .16, r: .32, pan: [-.5, .5, 0][j] })); } else if (w % 8 === 0) { const A = this.lay(this.upper(G), 2, 60, 79, 74, this.V.a); A.forEach((m, j) => sing('oo', m, 0, d * 2, .50, { a: 1.2, r: .8, pan: j ? .5 : -.5 })); }
        foot(0, 1); key(low, 0, .95, 4, { lh: true, open: 1, see: 'bass' }); key(low + 12, 0, .70, 4, { lh: true, open: 1, see: '' }); const C = this.lay(this.upper(G), 3, 52, 72, 67, this.V.c); this.V.c = C; C.forEach((m, j) => key(m, 0, part === 1 ? .72 : .50, 3.9, { open: 1, late: .012 * j })); boom(0, w % 16 === 0 ? 1 : .62); if (part === 1) see('cue', { m: O[3], v: 1 }); }
      heart(0, .62 * (1 - end)); if (i === 3 && part !== 2) boom(.5, .30 * (1 - end)); if (part !== 1) brush((part === 2 ? .50 : .80) * (1 - end * .8), r0 - 4 > 48 ? r0 - 12 : r0);
      // at last there is time for the tune
      if (part > 1) air(w, 1, (z, x) => { const m = z.m, dn = z.d - .03, hi = m + 12 <= 90; key(m, x, .88, Math.max(4 - i - x, z.d) - .03, { open: 1, see: 'tune' }); if (hi) key(m + 12, x, part === 3 ? .80 : .58, dn, { open: 1, late: .010, see: '' }); cello(m - 12 > 71 ? m - 24 : m - 12, x, dn * spb, .74, { a: .09, r: .30, pan: .3 }); if (part === 3) { sing('ah', m, x, dn * spb, .90, { a: .09, r: .28 }); const u = this.near(this.upper(G).pcs, m - 4, m - 9, m - 3); sing('ah', u, x, dn * spb, .60, { a: .10, r: .28, pan: -.45 }); if (m + 7 <= 88) pipe(m, x, dn * spb, .80, { a: .04, r: .2 }); } });
      else if (i === 2 || i === 0) { const m = this.near(this.upper(G).pcs, i ? 84 : 79, 74, 90); key(m, i ? .5 : 0, .66, 2.4, { open: 1 }); }
      if (left === 4) D('hiss', .0036, spb * 4);
    }
    // ---- the tape runs out, and there he is again
    if (n === 'glow') {
      const sun = this.sun, q = i0 - 32; this.now = { root: sun.root, pcs: sun.pcs }; if (first) { this.L6 = this.six(sun, r0, r0 + 28); const low = this.near([sun.root], 36, 31, 43), d = spb * 12; step(low, d, .8, { a: .02, b: .4, r: 2.4 }); cello(low + 12 > 47 ? low : low + 12, 0, d, .55, { a: .2, r: 2 }); this.lay(this.upper(sun), 3, 60, 79, 76).forEach((m, j) => { pipe(m, 0, d, .44, { a: .12, r: 2.4, see: j === 2 ? 'swell' : undefined }); sing('oo', m, 0, d, .44, { a: .4, r: 2.2, pan: [-.5, .4, 0][j] }); }); foot(0); key(low, 0, .8, 8, { lh: true, open: .8, see: 'bass' }); boom(0, .5); }
      if (i0 < 16) { const g = i0 / 24; run(this.L6, mix(.72, .5, g)); D('sy.cut', curve(1.8, .62, g), spb); D('sy.g', mix(.66, .56, g), spb); if (i0 < 8) { run(this.L6.map(m => m + 12), mix(.4, .1, i0 / 8), { s: 'sz', off: 4, long: .55 }); D('sz.g', mix(.26, 0, i0 / 8), spb); } D('echo.fb', .46, spb); if (i0 === 6 || i0 === 10 || i0 === 13) key(this.near(sun.pcs, [83, 79, 76][i0 === 6 ? 0 : i0 === 10 ? 1 : 2], 72, 90), 0, .46, 3); }
      // the reel turns slower and slower, and everything on it goes down with it
      else if (i0 < 25) { const Z = 9, a = i0 - 16, turn = u => 6 * (u - u * u / (2 * Z)), q0 = turn(a), q1 = turn(a + 1); D('sy.spin', Math.max(.16, 1 - (a + 1) / Z), spb); D('sy.g', mix(.56, .30, a / Z), spb); see('reel', { v: Math.max(0, 1 - (a + 1) / Z), d: spb }); for (let q = Math.ceil(q0 - 1e-6); q < q1 - 1e-6; q++) { const x = Z - Math.sqrt(Math.max(0, Z * Z - q * Z / 3)) - a, i = mod(q, 8); if (x >= 0 && x < 1) { put({ k: 'y', p: 'eight', s: 'sy', m: this.L6[P[i]], v: .5 * this.r(.9, 1.05), d: st * .7 * Z / (Z - a), see: 'arp', who: 1 }, x); see('eight', { i, g: P[i], m: this.L6[P[i]], v: .45 }, x); } } D('echo.fb', .30, spb); }
      if (i0 === 25) { D('sy.g', 0, .5); put({ k: 'n', b: 'kr', s: 'wood', m: r0, v: .7 }, .4); } if (i0 === 28) { put({ k: 'n', b: 'ch', s: 'wood', v: .45, pan: -.1 }, 0); D('hiss', .0036, 1); }
      // half of the tune, and then only the end of it
      if (q >= 0 && q < 28) { const c = bar(q); this.now = { root: c.root, pcs: c.pcs }; alone(q, q < 16 ? 0 : 1, .54 - .10 * q / 28, { grace: true }); if (q === 8) glass(this.near(c.pcs, 82, 74, 87), .24, spb * 6); } if (q === 28) { foot(0, .8); const low = this.near([sun.root], 36, 31, 43); key(low, 0, .44, 9, { lh: true, see: 'bass' }); this.lay(this.upper(sun), 3, 52, 72, 67).forEach((m, j) => key(m, 0, .34 + .05 * j, 8.6, { late: .05 + .06 * j })); } if (q === 31) key(this.near(sun.color, 79, 74, 86), .1, .34, 5, { see: 'tune' }); if (q === 34) key(this.near([sun.root, mod(sun.root + 7)], 84, 79, 91), .2, .26, 4.5, { see: 'tune' }); if (q === 37) put({ k: 'n', b: 'pu', s: 'wood', v: .7 }, .3); if (q === 38) { put({ k: 'n', b: 'ld', s: 'wood', v: .26, cut: 1500 }, .3); D('hiss', .0014, 2); }
    }
    { const z = t + spb; for (const e of this.later) if (e.t < z) E.push({ ...e, t: Math.max(t, e.t) }); this.later = this.later.filter(e => e.t >= z); }
    // the desk. Alone he is close, and later he has to make room
    const M = { drift: 1.34, stir: mix(1.34, 1.16, k), climb: mix(1.16, .78, k), hold: mix(.74, .66, k), arrive: part === 2 ? .78 : part === 3 ? .66 : .72, glow: i0 < 28 ? mix(.70, 1.0, i0 / 28) : 1.34 }[n]; D('master', .80 * M, first && big ? .05 : .5); D('pn.g', n === 'climb' ? mix(.95, 1.05, k) : n === 'hold' ? 1.0 : big ? 1.12 : 1.0, .5); D('echo.t', this.spb / 2, .3);
    for (const e of E) if (e.late === undefined) delete e.late; for (const e of E) if (e.see === '') delete e.see; E.sort((x, y) => x.t - y.t); return { b, t, dur: spb, events: E, sec: s, k };
  }
}
