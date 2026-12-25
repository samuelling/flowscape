// Something in the Walls, the writing. An old house at night, and a clock.
// The clock is what everything hangs on. It ticks once a second, and you get used to it. When something comes closer it hurries, then it stops, and when it is all over it goes on as if nothing had been.
// Somewhere in the house there is a music box. Nobody has wound it up, and it plays a lullaby all the same; but its spring runs out one note before the end, every time. Something in the wall answers in place of that note.
// When everybody holds their breath, the note that was missing comes after all, and with it comes everything else: fists from inside the wall, in sevens (two, two and three), a contrabass that is struck with the bow, a tuba, voices. Then the lullaby is played to its end by all of them, and once more by the box alone, in major.
// The chords belong to old ghost stories: a minor chord and the major one farthest from it, which have not a single note in common and yet lie only a half step away in every voice.
import { Page, mod, clamp, mix } from '../studio/page.js';
import { chord, tune, sings, rhythm } from '../studio/tune.js';
export const BANKS = ['bank', '../ground/strings:vn,vc,vt,ct,pn,vs,cs', '../ground/solo:sv,hn,tm,tr', '../../../echo/choir:oo,ah'], WANT = ['boom'];

export const RIG = {
  desk: { 'hall.t': 4.4, 'hall.damp': 3400, 'hall.pre': .034, 'room.t': .95, 'room.damp': 3600, 'echo.t': .5, 'echo.fb': .42, 'echo.hi': 2200, 'echo.lo': 300, 'echo.hall': .5, glue: .42, 'glue.at': .19, 'air.f': 300, 'air.q': 1.4, master: .56, side: 1.18 },
  rooms: { hall: 1.35, room: .62, drift: 17 },
  strips: {
    clock: { g: .84, lo: 420, room: .20, hall: .12, wd: .4 }, knock: { g: 1.0, lo: 70, room: .34, hall: .24, wd: 1.7 }, fist: { g: 1.0, lo: 30, drv: 1.35, room: .26, hall: .12, wd: .9 }, wood: { g: .55, lo: 110, room: .34, hall: .24, wd: 1.6 }, heart: { g: .74, lo: 28, hi: 260, drv: 1.25, wd: .1 },
    box: { g: .66, lo: 330, room: .20, hall: .20, echo: .12, wow: 9, wd: .8 }, key: { g: .42, lo: 600, room: .24, hall: .10 }, wind: { g: .32, lo: 170, hi: 4200, hall: .22, wd: 1.4 }, breath: { g: .80, lo: 240, room: .12, hall: .08 }, whisper: { g: .34, lo: 420, hall: .42, echo: .30, wd: 1.8 },
    metal: { g: .52, lo: 260, hall: .46, wd: 1.5 }, rub: { g: .74, lo: 36, hi: 2600, room: .16, hall: .36, wd: 1.2 }, glass: { g: .50, lo: 240, hall: .56, echo: .2, wd: 1.4 },
    trem: { g: .56, lo: 170, room: .08, hall: .34, duck: .12, wd: 1.45 }, long: { g: .86, lo: 110, room: .06, hall: .38, duck: .16, wd: 1.35 }, short: { g: .80, lo: 46, room: .20, hall: .15, wd: 1.15 }, deep: { g: .86, lo: 27, hi: 3400, drv: 1.35, room: .12, hall: .07, wd: .5 }, piano: { g: .62, lo: 27, room: .12, hall: .24, wd: 1.1 },
    brass: { g: 1.14, lo: 28, drv: 1.2, room: .12, hall: .30, duck: .10, wd: 1.0 }, choir: { g: .70, lo: 170, hall: .52, duck: .18, wd: 1.45 }, solo: { g: .92, lo: 220, room: .10, hall: .38, echo: .14 }, tim: { g: .66, lo: 30, room: .16, hall: .24, wd: .8 }, sub: { g: .46, lo: 22, hi: 190, drv: 1.4, duck: .2, wd: 0 }, hum: { g: .13, lo: 30, hi: 360, hall: .20, wd: 1.2 },
  },
  syn: {
    sub: { osc: [['sine', 0, 1, 0], ['tri', 0, .3, 0]], a: .02, d: 1, s: .8, r: .3, cut: 220, key: .2, g: .62 },
    hum: { osc: [['saw', -5, .5, -.5], ['saw', 6, .5, .5], ['sine', 0, 1, 0]], a: 5, r: 4, cut: 190, key: 0, wander: .5, g: .30 },
  },
};
export const RING = { b: 'mb', s: 'box', from: 76, v: .7, r: .6 };

// the lullaby: eight bars, each with a chord, seen from the home note
const UNDER = [[[0, 'min'], [0, 'min'], [5, 'min'], [0, 'min'], [8, 'maj'], [5, 'min'], [7, 'maj'], [0, 'min']], [[0, 'min'], [5, 'min'], [0, 'min'], [7, 'maj'], [0, 'min'], [8, 'maj'], [7, 'maj'], [0, 'min']], [[0, 'min'], [8, 'maj'], [5, 'min'], [0, 'min'], [3, 'maj'], [8, 'maj'], [7, 'maj'], [0, 'min']], [[0, 'min'], [7, 'maj'], [0, 'min'], [5, 'min'], [0, 'min'], [1, 'maj', 5], [7, 'maj'], [0, 'min']]];
// how its bars may go, six to a bar, and in what order they come. e is the last one, with only one note in it
const SAY = { a: [[2, 1, 2, 1], [3, 2, 1], [2, 1, 1, 1, 1], [1, 1, 1, 2, 1]], b: [[2, 1, 3], [3, 3], [1, 1, 1, 3]], c: [[6], [5, 1], [3, 2, 1]], d: [[2, 1, 2, 1], [1, 1, 1, 2, 1], [1, 1, 1, 1, 1, 1]], e: [[6]] }, FORM = ['abacabde', 'aabcaade', 'ababddbe', 'abacddbe'];
// what the box plays with its other teeth: which note of the chord on which sixth of the bar
const LEFT = [[[0, 0], [1, 2], [2, 3], [3, 1], [4, 2], [5, 3]], [[0, 0], [1, 2], [1, 3], [3, 1], [4, 2], [4, 3]], [[0, 0], [2, 3], [3, 1], [5, 2]]];
// seven strokes to a bar, two and two and three, in half steps from the ground
const SEVEN = [[[0, 0, 3, 0, 0, 6, 5], [0, 0, 3, 0, 8, 6, 5]], [[0, 1, 0, 3, 0, 1, -1], [0, 1, 0, 3, 6, 3, 1]], [[0, 7, 8, 7, 0, 3, 1], [0, 7, 8, 7, 11, 8, 6]], [[0, 0, 7, 0, 0, 8, 6], [0, 0, 7, 0, 3, 2, 1]]];
// the fists. X: with both hands, from below; K: hard, k: with a knuckle, m: far inside
const FIST = [['X..mK..', 'X.kmK.k', 'X..mK..', 'X.K.KkK'], ['X.k.X..', 'X.k.X.m', 'X.k.X..', 'X.kkX.K'], ['X.X.K..', 'X.X.Kmm', 'X.X.K..', 'X.X.KKK'], ['Xm.mK.m', 'Xm.mK.k', 'Xm.mK.m', 'XKkkK.K']];
// where the ground goes while they knock: thirds that never come home, the half step above, the farthest there is
const GO = [[[0, 'min'], [8, 'min'], [4, 'min'], [0, 'min']], [[0, 'min'], [4, 'maj'], [0, 'min'], [6, 'min']], [[0, 'min'], [1, 'maj'], [0, 'min'], [6, 'maj']], [[0, 'min'], [3, 'min'], [6, 'min'], [9, 'min']]];
const PULSE = [2, 2, 3], MAJOR = { 0: 0, 1: 2, 2: 2, 3: 4, 5: 5, 6: 7, 7: 7, 8: 9, 10: 11, 11: 11 };

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.trip = 0; this.tk = 0; this.side = this.u() < .5 ? -1 : 1; this.start(0, quick); }
  start(at, quick, from = 'drift') {
    const S = this.pot || this.sketch(); this.pot = null; while (S.n < 7 || !S.best) this.more(S); this.trip++; this.key = S.key; this.H = S.H; this.R = S.R; this.air = S.best; this.home = S.home; this.teeth = this.other('left', LEFT); this.seven = this.other('seven', SEVEN); this.fist = this.other('fist', FIST); this.fist2 = this.other('fist', FIST); this.goes = this.other('goes', GO); this.goes2 = this.other('goes', GO); this.sec1 = this.r(.96, 1.05); this.e7 = this.r(.206, .222); this.side = -this.side; this.V = {}; this.play = null; this.knocks = [];
    const n = quick ? { drift: 10, stir: 48, climb: 36, hold: 6, arrive: 118, glow: 30 } : { drift: this.pick([16, 20]), stir: 48, climb: 36, hold: 6, arrive: 118, glow: 34 }; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow'], W = { drift: 'An old house', stir: 'Did you hear that?', climb: 'It is getting closer', hold: 'Hold your breath', arrive: 'Something in the walls', glow: 'Only the house' }; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name], key: this.key, word: W[name] }; if (name === 'arrive') s.cut = [48, 64, 112]; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at;
  }
  // The next time round: another key and another lullaby. A couple of dozen are tried, one with every tick
  sketch() { let key = Math.floor(this.r(0, 12)); while (this.trip > 0 && key === this.key) key = Math.floor(this.r(0, 12)); const R = this.other('under', UNDER); return { key, R, H: R.map(c => chord(this, key, c, false)), home: this.near([key], 77, 72, 83), n: 0, top: -1e9, best: null }; }
  more(S) {
    S.n++; const { key, home, H } = S, F = [...this.pick(FORM)], P = Object.fromEntries('abcde'.split('').map(k => [k, this.pick(SAY[k])])), L = rhythm(F, P, 6), at = u => H[Math.min(7, Math.floor(u / 6))], peak = this.pick([12, 10, 15]), from = this.pick([7, 3, 0, 7]); L[0].must = home + from; L.at(-1).must = home; L.at(-1).like = 0; const z = L.at(-2); z.must = home + this.pick([2, 2, -1, 2]); z.like = 0;
    const T = tune(this, L, { at, bar: 6, key, lo: home - 5, hi: home + 16, half: true, leap: .55, free: 1.1, wide: 16, shape: u => { const k = u / 48; return home + (k < .5 ? mix(from, 3, k * 2) + 5 * Math.sin(k * 2 * Math.PI) : mix(5, 1, (k - .5) * 2) + (peak - 3) * Math.sin((k - .5) * 2 * Math.PI) ** 1.4); } }); if (T.length < L.length) return; const v = sings(T) - (Math.abs(T.at(-2).m - T.at(-3).m) > 5 ? 1.5 : 0); if (v > S.top) { S.top = v; S.best = T; }
  }
  // Somebody knocks on the wall from this side, and it is not going to leave it at that
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; this.play = null; this.knocks = []; const from = name === 'build' ? 'climb' : name, s = this.sec(this.b), three = s.name === 'arrive' && this.part(s, this.b - s.at) !== 2, per = three ? 3 : 4, off = mod(this.b - s.at, per), at = name === 'build' ? this.b + (off || three ? per - off : 0) + (three ? 0 : 4) : this.b; if (from === s.name && name !== 'build') return; if (name === 'build') this.mine = this.b; if (name !== 'build') this.zero = this.b; const i = this.secs.findIndex(q => q.at > this.b && q.name === from); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: at } : q);
    if (i < 0) { const keep = this.secs.filter(q => q.at <= this.b); if (at > this.b) { this.secs = keep; this.end = at; this.then = from; } else { this.start(this.b, true, from); } return; }
    const cut = this.secs[i].at - at; this.secs = [...this.secs.filter(q => q.at <= this.b && q.end > q.at), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return A.name === 'climb' || A.name === 'hold' ? null : 'build'; }
  // the long middle: 1 fists, 2 the clock again and somebody who hums, 3 all of them sing the lullaby to its end, 4 the last strokes
  part(s, i) { const c = s.cut; return !c ? 0 : i < c[0] ? 1 : i < c[1] ? 2 : i < c[2] ? 3 : 4; }
  arc(t) { const a = super.arc(t); if (a.name === 'arrive') { const s = this.secs.findLast(q => q.name === 'arrive' && this.time(q.at) <= t) || this.sec(0); a.part = this.part(s, Math.floor(this.count(t) - s.at + 1e-6)); } return a; }
  // The box, as a list of notes and when they come. A spring that runs out turns slower and slower, and at the end it doesn't turn any more
  box(t0, { from = 0, till = 48, unit = this.sec1 / 3, slow = 1.6, v = .8, major = false, last = false, left = true, tr = 0 }) {
    const L = [], key = this.key, to = m => { if (!major) return m; const d = mod(m - key); return m - d + (MAJOR[d] ?? d); }, w = u => { const x = u - from, n = till - from, z = Math.max(0, x - n * .55) / (n * .45); return unit * (x + slow * n * .45 * z ** 2.4 / 3.4 * 1.0); }, put = (u, m, g, o = {}) => L.push({ t: t0 + w(u) + this.r(-.006, .006), m: to(m) + tr, v: g * v * this.r(.92, 1.06), ...o });
    for (const n of this.air) if (n.at >= from && n.at < till - (last ? 0 : 1e-3) && (last || n !== this.air.at(-1))) put(n.at, n.m, n.at % 6 === 0 ? 1 : .86, { top: true, last: last && n === this.air.at(-1) });
    if (left) for (let bar = Math.floor(from / 6); bar * 6 < till; bar++) { const h = this.H[Math.min(7, bar)], P = [this.near([h.bass], this.home - 13, 60, 72), ...this.lay({ ...h, pcs: h.pcs.slice(0, 3), color: h.color.slice(0, 1) }, 3, 65, 80, this.home - 4, this.V.box)]; this.V.box = P.slice(1); for (const [u, i] of this.teeth) { const x = bar * 6 + u; if (x < from || x >= till || bar === 7 && u > 0) continue; put(x, P[i], i ? .46 : .62); } if (bar === 7 && last) [1, 2, 3].forEach(i => put(42 + i * .16, P[i], .5)); }
    L.sort((a, b) => a.t - b.t); return { L, end: t0 + w(till), gap: t0 + w(42) };
  }

  beat() {
    if (this.b >= this.end) { if (this.then) { const f = this.then; this.then = null; this.start(this.b, true, f); } else if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 32; } else this.start(this.b, false); }
    if (this.pot) { if (this.pot.n < 24) this.more(this.pot); } else if (this.b - this.zero > 40) this.pot = this.sketch();
    const b = this.b++, s = this.sec(b), n = s.name, t = this.T[b], E = [], i0 = b - s.at, k = i0 / (s.end - s.at), left = s.end - b, A = n === 'arrive', C = n === 'climb', part = A ? this.part(s, i0) : 0, first = b === s.at, key = this.key, sec1 = this.sec1, fast = A && part !== 2, c0 = s.cut || [], j0 = part === 2 ? i0 - c0[0] : part === 3 ? i0 - c0[1] : part === 4 ? i0 - c0[2] : i0, bar = Math.floor(j0 / (fast ? 3 : 4)), q = mod(j0, fast ? 3 : 4), N = s.end - s.at;
    // How long this beat is. A second, as long as the clock is right. In the climb every one is a little shorter than the last. In sevens a beat has two strokes, or three
    const len = C ? sec1 * .34 ** (i0 / Math.max(8, N - 1)) : fast ? this.e7 * PULSE[q] : sec1 * (n === 'glow' ? mix(1.0, 1.12, k) : 1); if (this.T.length <= this.b) this.T.push(t + len);
    const D = (p, v, d = len, x, w = t) => this.dial(E, w, p, v, d, x), put = (o, x = 0) => E.push({ t: t + x * len + (o.late || 0), ...o, late: undefined }), see = (of, o = {}, x = 0) => E.push({ t: t + x * len, k: 'see', of, ...o }), soft = (a = .005) => this.r(-a, a), oct = (m, lo, hi) => { while (m < lo) m += 12; while (m > hi) m -= 12; return m; };
    // what the harmony is: the lullaby's chords wherever it is heard, thirds that go round while they knock
    const G = part === 3 ? this.H[Math.min(7, bar >> 1)] : part === 2 ? this.H[Math.min(7, j0 >> 1)] : part === 1 && bar >= 8 ? this.spell(key, this.goes[(bar - 8) >> 1]) : this.H[0], low = this.near([G.bass ?? G.root], 33, 28, 39); this.now = { root: G.root, pcs: G.pcs };
    if (b === this.fresh) this.last = Object.fromEntries(Object.entries(this.last).filter(([w]) => w[0] === '?')); if (first) see('chord', { first: A, name: n }); else if (A && c0.includes(i0)) see('chord', { first: i0 === c0[1], name: n });

    // ---- the desk
    const full = { drift: 1.12, stir: 1.10, climb: mix(1.30, .94, k ** .7), hold: 1.05, glow: 1.12 }[n] ?? { 1: mix(.78, .90, Math.min(1, bar / 10)), 2: 1.16, 3: .78, 4: .84 }[part]; D('master', .56 * full, A && first ? .01 : len * 2); D('hall.t', n === 'hold' ? 1.1 : fast ? 2.6 : 4.8, .3); D('air', { drift: .010, stir: .008, hold: .002, glow: .010 }[n] ?? .003, 2); D('wind.g', .32 * ({ drift: 1, stir: mix(.8, .5, k), climb: mix(.5, 1.1, k), hold: 0, glow: mix(.4, 1, k) }[n] ?? (part === 2 ? .55 : .12)), n === 'hold' ? .02 : 1.6);
    if (!this.blows) { this.blows = true; put({ k: 'n', b: 'wd', s: 'wind', id: 'wind', keep: true, v: 1, a: 1.5, st: this.r(0, 1.5) }); }

    // ---- who can be heard. Every knock has a place in the wall
    const tick = (v = 1, o = {}, x = 0) => { this.tk ^= 1; put({ k: 'n', b: this.tk ? 'ck' : 'tk', s: 'clock', v: v * this.r(.92, 1.05), tr: o.tr || 0, pan: .22, late: -.012 }, x); see('tick', { side: this.tk ? 1 : -1, v, fast: o.fast || 0 }, x); };
    const knock = (w, v, side, x = 0, o = {}) => { const B = { near: 'kn', in: 'km', hard: 'kh' }[w] || 'kn'; put({ k: 'n', b: B, s: 'knock', v: v * this.r(.92, 1.05), tr: (o.tr || 0) + this.r(-.3, .3), pan: clamp(side, -1, 1), cut: o.cut, late: o.late ?? soft() }, x); see('knock', { x: side, v: Math.min(1, v), who: o.who ?? (side < 0 ? 0 : 1), near: o.near ?? (w === 'near' ? 1 : w === 'hard' ? .8 : .3) }, x); };
    // three of them, or however many there are, over the next few beats
    const three = (from, w, v, side, gap = .40, o = {}) => { for (let i = 0; i < (o.n || 3); i++) this.knocks.push({ t: from + i * gap * this.r(.94, 1.06), w, v: v * [1, .9, 1.08][i % 3], side, o }); };
    const heart = (v, x = 0) => { put({ k: 'n', b: 'bd', s: 'heart', v, l: .25, tr: 4, d: .10, r: .09 }, x); put({ k: 'n', b: 'bd', s: 'heart', v: v * .66, l: .25, tr: 7, d: .07, r: .08 }, x + .27 / Math.max(.6, len)); see('heart', { v }, x); };
    const step = (v, side, x = 0) => { put({ k: 'n', b: 'fb', s: 'wood', v: v * .55, pan: side, tr: this.r(-2, 1) }, x); put({ k: 'n', b: 'km', s: 'wood', v: v * .8, pan: side, tr: -5, cut: 420 }, x); see('step', { side, v }, x); };
    const groan = (i, v, pan = 0, o = {}) => { put({ k: 'n', b: 'rb', s: 'rub', v, l: undefined, pan, tr: o.tr ?? this.r(-4, 0), a: .2, r: 1.2, d: o.d }, o.x || 0); see('groan', { x: pan, v, len: o.d || 4 }, o.x || 0); };
    const creak = (which, v, pan) => { put({ k: 'n', b: which, s: 'wood', v, pan, tr: this.r(-2, .5) }); see('creak', { x: pan, v, len: which === 'dl' ? 6 : 3 }); };

    // ---- somebody has pressed the button: two knocks from this side, and, after a moment, one from the other
    if (this.mine === b) { this.mine = -1; if (!fast) { knock('near', .9, 0, 0, { who: 9, late: 0 }); knock('near', .8, 0, .34, { who: 9, late: 0 }); this.knocks.push({ t: t + 1.9, w: 'in', v: 1, side: this.side * .7, o: { near: .5 } }); } }

    // ---- an old house. It is windy, the clock is right, and wood is never quite still
    if (n === 'drift') {
      tick(.8); if (first) { put({ k: 'y', p: 'hum', m: this.near([key], 36, 31, 42), v: .8, d: len * left, r: 5 }); put({ k: 'n', b: 'cs', s: 'long', m: 36, v: 0 }); } if (i0 === 2) put({ k: 'n', b: 'bv', s: 'glass', m: this.near([mod(key + 7)], 81, 74, 86), v: .32, r: 3, pan: .3, see: 'swell' }); if (i0 === 4) creak('fb', .55, -.6); if (i0 === 5) put({ k: 'n', b: 'fb', s: 'wood', v: .42, pan: -.35, tr: -1 }, .3); if (i0 === 6) groan(0, .22, .5, { tr: -5 });
      if (N > 12 && i0 === 9) creak('dl', .30, .7); if (N > 12 && i0 === 12) put({ k: 'n', b: 'bv', s: 'glass', m: this.near([mod(key + 8)], 76, 70, 83), v: .26, r: 3, pan: -.4, see: 'swell' }); if (i0 % 4 === 0 && i0) put({ k: 'n', b: 'vc', s: 'long', m: this.near([key], 43, 38, 49), v: .34, l: 0, a: 2.2, d: len * 3.2, r: 2.2, sl: -1, slt: 1.4 });
    }

    // ---- did you hear that? Three knocks, and three more from the other side. Then the box
    if (n === 'stir') {
      tick(mix(.8, .62, k)); if (first) { put({ k: 'y', p: 'hum', m: this.near([key], 36, 31, 42), v: .8, d: len * N, r: 4 }); three(t + sec1 * 1.46, 'in', .72, this.side * .85, .42, { cut: 900, near: .15 }); three(t + sec1 * 5.46, 'in', .92, -this.side * .75, .40, { near: .3 }); }
      if (i0 === 8) { this.play = this.box(t, { v: .74, slow: 1.7 }); see('box', { on: 1 }); }
      // where the last note should have been
      if (this.play && !this.play.done && this.play.gap >= t && this.play.gap < t + len) { this.play.done = true; see('gap', {}, (this.play.gap - t) / len); const g = this.play.gap; if (this.play.two) three(g + .55, 'hard', .85, this.side * .45, .36, { near: .7 }); else this.knocks.push({ t: g + .62, w: 'hard', v: .74, side: -this.side * .55, o: { near: .55 } }); }
      if (i0 === 27) { put({ k: 'n', b: 'oo', s: 'choir', m: this.near([mod(key + 1)], 55, 50, 61), v: .22, a: 2.5, d: len * 4, r: 2.5, pan: -.3, see: 'swell' }); put({ k: 'n', b: 'oo', s: 'choir', m: this.near([mod(key)], 60, 55, 66), v: .20, a: 3, d: len * 4, r: 2.5, pan: .3 }); } if (i0 >= 28) heart(mix(.28, .62, (i0 - 28) / 20)); if (i0 === 4) groan(0, .22, -.4, { tr: -7 }); if (i0 === 29) put({ k: 'n', b: 'wh', s: 'whisper', v: .8, a: 1, r: 1.5, pan: this.side * .5, see: 'whisper', len: 7 });
      // once more, the second half of it only; and under it the strings hold the chord that is farthest away
      if (i0 === 32) { this.play = this.box(t, { from: 24, v: .82, slow: 2.1 }); this.play.two = true; see('box', { on: 1 }); }
      if (i0 >= 30 && i0 < 44 && i0 % 4 === 0) { const h = this.H[Math.min(7, 4 + ((i0 - 32) >> 1))] || this.H[0], P = this.spell(mod(h.root + 4), [0, 'maj']), L = this.lay(P, 3, 55, 79, 74, this.V.un); this.V.un = L; L.forEach((m, i) => put({ k: 'n', b: 'vt', s: 'trem', m, v: mix(.20, .46, (i0 - 30) / 14), a: 1.6, d: len * 4.1, r: 1.6, pan: (i - 1) * .6, sl: i === 1 ? -1 : 0, slt: 1.6, see: i === 2 ? 'swell' : undefined })); put({ k: 'n', b: 'bt', s: 'deep', m: this.near([key], 31, 28, 39), v: mix(.20, .42, (i0 - 30) / 14), a: 1.4, d: len * 4, r: 1.2, see: 'bass' }); }
      if (i0 === 43) creak('dc', .62, this.side * .75); if (i0 === 45) groan(1, .42, this.side * .6);
    }

    // ---- closer. Steps, a heart, a key that is turned in a music box, and strings that slide up all the way through
    if (C) {
      const rest = this.rest(i0, N); tick(mix(.6, 1, k), { tr: mix(0, 4, k ** 2), fast: k }); if (len < .62) tick(mix(.3, .7, k), { tr: mix(1, 5, k ** 2), fast: k }, .5); heart(mix(.62, .95, k)); step(mix(.35, 1, k), (i0 % 2 ? 1 : -1) * mix(.95, .2, k) * this.side, .02);
      if (first) { put({ k: 'y', p: 'hum', m: this.near([key], 36, 31, 42), v: .9, d: rest, r: .1 }); put({ k: 'n', b: 'tr', s: 'tim', m: this.near([key], 48, 47, 52), v: .95, a: .5, d: rest, r: .04, sw: [[0, .04], [rest * .5, .16], [rest, 1]], cto: 5200, see: 'rise', len: rest }); see('rise', { len: rest }); }
      if (first || i0 === 6 || i0 === 13 || i0 === 20 || i0 === 26) { const j = first ? 0 : [6, 13, 20, 26].indexOf(i0) + 1, m = [this.near([key], 50, 45, 56), this.near([mod(key + 1)], 57, 52, 63), this.near([mod(key + 6)], 63, 58, 69), this.near([mod(key + 7)], 68, 62, 74), this.near([mod(key + 11)], 74, 68, 80)][j], up = [1, 2, 3, 5, 6][j]; for (const z of [0, 1]) put({ k: 'n', b: m + z < 55 ? 'ct' : 'vt', s: 'trem', m: m + z, v: .92, a: .8, d: rest, r: .03, pan: (j % 2 ? .55 : -.55) + z * .25, hand: [[0, 1], [rest * .4, 2 ** (up * .15 / 12)], [rest * .8, 2 ** (up * .55 / 12)], [rest, 2 ** ((up + z) / 12)]], sw: [[0, .16 + .06 * j], [rest * .6, .38 + .05 * j], [rest, 1]], cto: 7600, see: z ? undefined : 'swell' }); }
      if (i0 === 9 || i0 === 17) { put({ k: 'n', b: 'wi', s: 'key', v: mix(.6, .9, k), pan: -this.side * .3, tr: i0 === 17 ? 1.5 : 0 }); see('key', { x: -this.side * .3 }); } if (i0 === 4 || i0 === 15 || i0 === 24) groan(i0, mix(.4, .8, k), this.side * [.7, -.6, .4][[4, 15, 24].indexOf(i0)], { d: Math.min(3.6, rest) }); if (i0 === 11) put({ k: 'n', b: 'bc', s: 'metal', v: .5, a: 1.2, r: .1, d: rest, pan: .4, sw: [[0, .2], [rest, 1]], cto: 9000 }); if (i0 === 21) put({ k: 'n', b: 'wh', s: 'whisper', v: 1, a: .8, d: rest, r: .04, see: 'whisper', len: rest });
      if (i0 === 18) for (const [m, p] of [[0, -.6], [1, .6], [6, -.2], [7, .3]]) put({ k: 'n', b: 'ah', s: 'choir', m: this.near([mod(key + m)], 58 + m, 50, 72), v: .8, a: 1.5, d: rest, r: .04, pan: p, sw: [[0, .06], [rest * .5, .3], [rest, 1]], cto: 6000 }); if (len > .4 && i0 % 5 === 3) knock('in', mix(.6, 1, k), this.r(-1, 1), .5); if (len <= .4 && left > 1) knock(this.u() < .5 ? 'hard' : 'in', mix(.5, .85, k), this.r(-.9, .9), this.pick([.25, .5, .75]));
      // what comes last is heard backwards: a piano lid that falls shut
      if (!this.shut && rest < 4.5) { this.shut = true; put({ k: 'n', b: 'dr', s: 'fist', v: .8, d: rest, r: .03, st: Math.max(0, 4.34 - rest) }); } if (!this.lid && rest - len < 2.36) { this.lid = true; put({ k: 'n', b: 'pl', s: 'piano', v: .8, rev: true, d: 2.36, r: .02 }, Math.max(0, rest - 2.36) / len); }
    } else this.shut = this.lid = false;

    // ---- everything stops, the clock as well. Somebody breathes in. Three knocks, close by. And then the note that was missing
    if (n === 'hold') {
      if (first) { put({ k: 'hush', r: .05 }); this.blows = false; this.play = null; put({ k: 'n', b: 'bv', s: 'glass', m: this.near([mod(key + 1)], 86, 81, 92), v: .10, a: .8, d: len * 4, r: .8 }); } if (i0 === 1) { put({ k: 'n', b: 'gs', s: 'breath', v: .55 }, .1); see('breath', { len: 1.3 }, .1); } if (i0 === 3) three(t, 'near', .8, 0, .40, { near: 1, who: 9 }); if (left === 1) { put({ k: 'n', b: 'mb', s: 'box', m: this.home, v: .95, see: 'bell' }); see('last', {}); }
    }

    // ---- in sevens
    const stroke = i => (q * 2 + i), eighths = fast ? PULSE[q] : 0, e7 = this.e7;
    if (fast && part !== 4) {
      const P = this.seven[bar % 4 === 3 ? 1 : 0], F = (part === 3 ? this.fist2 : this.fist)[bar % 4], big = part === 3 ? 1 : mix(.62, 1, clamp(bar / 9)), fill = bar === 15 && part === 1, minor = G.pcs.includes(mod(G.root + 3)), at = x => x === 3 && !minor ? 4 : x;
      if (first) { put({ k: 'n', b: 'boom', s: 'fist', v: .62 }); put({ k: 'n', b: 'pl', s: 'piano', v: .62, st: .30, r: 1 }); put({ k: 'n', b: 'gg', s: 'metal', v: .5 }); }
      for (let i = 0; i < eighths; i++) {
        const e = stroke(i), x = i / eighths, acc = e === 0 ? 1 : e === 2 || e === 4 ? .86 : .62; if (fill && q === 2 && i > 0) break; const o = at(P[e]);
        // the contrabass and the cellos strike with the bow, and later the piano and the violins with them
        put({ k: 'n', b: 'cp', s: 'deep', m: low + o > 42 ? low + o - 12 : low + o, v: acc * big, d: e7 * .92, r: .10, late: soft(.004), see: e === 0 || e === 4 ? 'bass' : undefined }, x); put({ k: 'n', b: 'cs', s: 'short', m: oct(low + 12 + o, 36, 60), v: acc * mix(.55, .95, big), l: big, d: e7 * .95, r: .08, late: soft(.006), pan: .25, see: 'arp' }, x); if (part === 3 || bar >= 4) put({ k: 'n', b: 'pn', s: 'piano', m: low + o - (low + o > 36 ? 12 : 0), v: acc * .72 * big, l: 1, d: e7 * .8, r: .06, late: soft(.004) }, x); if (part === 3 && bar >= 8 || part === 1 && bar >= 12) put({ k: 'n', b: 'vs', s: 'short', m: oct(low + 24 + o, 57, 72), v: acc * .62, d: e7 * .9, r: .08, pan: -.35, late: soft(.006) }, x);
        // the fists
        const z = F[e], pl = { X: 0, K: bar % 2 ? .62 : -.62, k: bar % 2 ? -.30 : .30, m: bar % 2 ? -.95 : .95 }[z]; if (z === 'X') { put({ k: 'n', b: 'th', s: 'fist', v: .92 * big, late: soft(.004) }, x); put({ k: 'n', b: 'bd', s: 'fist', v: .62 * big, l: e === 0 ? 1 : .8, d: e7 * 2.6, r: .3, late: soft(.004) }, x); put({ k: 'n', b: 'kh', s: 'knock', v: .42 * big, tr: -7, late: soft(.004) }, x); see('knock', { x: this.side * .1, v: big, who: 2, near: 1 }, x); E.push({ t: t + x * len, k: 'duck', v: .7 * big, d: .26 }); } else if (z === 'K') knock('hard', .82 * big, pl, x, { who: 3 + bar % 2, near: .8 }); else if (z === 'k') knock('near', .66 * big, pl, x, { who: 5 + bar % 2, near: .5 }); else if (z === 'm') knock('in', .72 * big, pl, x, { who: 7 + bar % 2, near: .25, cut: 1800 });
      }
      // a tuba and a trombone's worth of dread, every other bar; drums that are tuned, and the farthest note at the end of four bars
      if (q === 0 && bar % 2 === 0 && !(part === 1 && bar < 2)) { const m = this.near([G.root], 34, 29, 41); put({ k: 'n', b: 'tu', s: 'brass', m, v: mix(.40, .86, big), a: part === 3 ? .04 : .5, d: e7 * 12.5, r: .5, sw: [[0, .35], [e7 * 9, 1], [e7 * 13, .5]], cto: mix(900, 3000, big), see: 'blow' }); put({ k: 'y', p: 'sub', m, v: .75 * big, d: e7 * 6, r: .3, id: 'sub' }); }
      if (q === 0) put({ k: 'n', b: 'tm', s: 'tim', m: this.near([G.root], 45, 41, 52), v: .74 * big, l: big }); if (q === 2 && bar % 4 === 3) put({ k: 'n', b: 'tm', s: 'tim', m: this.near([mod(G.root + 6)], 48, 42, 54), v: .74 * big, l: big }); if (bar % 4 === 2 && q === 1) put({ k: 'n', b: 'sc', s: 'metal', v: .42 * big, pan: this.side * .5, tr: this.r(-3, 1) }); if (part === 1 && (bar === 3 || bar === 11) && q === 0) groan(bar, .62, -this.side * .6, { tr: -5 });
      // voices and trembling strings on the chord that goes round, and one of them always a half step off
      if (part === 1 && bar >= 8 && q === 0 && bar % 2 === 0) { const L = this.lay(G, 4, 50, 76, 70 + (bar - 8) * .8, this.V.a); this.V.a = L; L.forEach((m, i) => { put({ k: 'n', b: 'ah', s: 'choir', m, v: mix(.40, .74, (bar - 8) / 6), a: .5, d: e7 * 13.4, r: .5, pan: (i - 1.5) * .5, see: i === 3 ? 'swell' : undefined }); put({ k: 'n', b: m < 57 ? 'ct' : 'vt', s: 'trem', m: m + (m < 64 ? 12 : 0), v: mix(.40, .72, (bar - 8) / 6), a: .3, d: e7 * 13.6, r: .3, pan: (1.5 - i) * .5 }); }); put({ k: 'n', b: 'hn', s: 'brass', m: oct(L[1], 46, 59), v: .62, l: 1, a: .3, d: e7 * 13, r: .3, pan: -.2 }); }
      if (part === 1 && bar >= 4 && bar % 2 === 1 && q === 2) for (const z of [0, 1, 6]) put({ k: 'n', b: 'vs', s: 'short', m: this.near([G.root], 77, 72, 80) + z, v: .52 * big, l: 1, d: .2, r: .08, pan: -.5 + z * .1, see: z ? undefined : 'snap' }); if (part === 1 && bar === 12 && q === 0) { const d = e7 * 26; for (const z of [0, 1, 6]) put({ k: 'n', b: 'vt', s: 'trem', m: this.near([key], 68, 62, 74) + z, v: .80, a: .6, d, r: .03, pan: z * .15 - .4, hand: [[0, 1], [d * .5, 2 ** (1.5 / 12)], [d, 2 ** (7 / 12)]], sw: [[0, .2], [d, 1]], cto: 8000 }); see('rise', { len: d }); }
      // all of them, and the lullaby. It goes at half the pace, a stroke for each of its little notes: first the low ones, then everybody, to the very last note
      if (part === 3) { const u = j0; for (const z of this.air) if (z.at === u) { const d = z.d * 1, dur = this.span(q, d) * e7, hi = u >= 24, end = z === this.air.at(-1), lo = oct(z.m, 46, 59); put({ k: 'n', b: 'hn', s: 'brass', m: lo, v: .98, l: 1, a: .03, d: dur * .96, r: .16, pan: -.25, see: 'tune' }); put({ k: 'n', b: 'tu', s: 'brass', m: oct(z.m, 34, 46), v: .72, a: .03, d: dur * .94, r: .16, cut: 2400 }); put({ k: 'n', b: 'vc', s: 'long', m: lo, v: 1, l: 1, a: .04, d: dur * .97, r: .16, pan: .35 }); if (hi) { put({ k: 'n', b: 'vn', s: 'long', m: oct(z.m, 67, 83), v: 1, l: 1, a: .04, d: dur * .97, r: .2, pan: -.4 }); put({ k: 'n', b: 'vn', s: 'long', m: oct(z.m, 67, 83) - 12, v: .9, l: 1, a: .04, d: dur * .97, r: .2, pan: .1 }); put({ k: 'n', b: 'ah', s: 'choir', m: oct(z.m, 64, 79), v: .95, a: .05, d: dur * .96, r: .24, pan: .2 }); } if (z.d >= 2 || end) put({ k: 'n', b: 'mb', s: 'box', m: z.m, v: .7, see: 'bell' }, .02); }
        if (q === 0 && bar % 2 === 0) { const L = this.lay(G, 4, 50, 74, bar >= 8 ? 70 : 64, this.V.c); this.V.c = L; L.forEach((m, i) => { if (bar >= 8) put({ k: 'n', b: 'ah', s: 'choir', m, v: .56, a: .25, d: e7 * 13.4, r: .4, pan: (i - 1.5) * .6, see: i === 3 ? 'swell' : undefined }); else put({ k: 'n', b: 'oo', s: 'choir', m, v: .55, a: .4, d: e7 * 13.4, r: .4, pan: (i - 1.5) * .6 }); if (i) put({ k: 'n', b: m < 57 ? 'ct' : 'vt', s: 'trem', m: m + (bar >= 8 && m < 66 ? 12 : 0), v: bar >= 8 ? .62 : .42, a: .2, d: e7 * 13.6, r: .3, pan: (1.5 - i) * .5 }); }); } if (j0 === 0 || j0 === 24) { put({ k: 'n', b: 'boom', s: 'fist', v: .6 }); put({ k: 'n', b: 'gg', s: 'metal', v: .62, see: 'big' }); put({ k: 'n', b: 'dg', s: 'fist', v: 0 }); } }
    }
    // ---- in between the clock can be heard again, as if nothing had happened, and somebody hums. A violin goes on with it, and it stops where it always stops
    if (part === 2) {
      if (j0 === 0) { put({ k: 'hush', r: .06 }); this.blows = false; put({ k: 'n', b: 'pl', s: 'piano', v: .55, st: .30, r: 1.5 }); see('box', { on: 1 }); this.play = this.box(t + sec1 * 0, { v: .5, slow: 1.0, left: true }); this.play.L = this.play.L.filter(z => !z.top); this.play.done = true; put({ k: 'y', p: 'hum', m: this.near([key], 36, 31, 42), v: .9, d: len * 15, r: 1 }); }
      tick(.7); heart(.45); const h = oct(this.home, 58, 69); for (const z of this.air) { if (z === this.air.at(-1)) continue; const x = z.at / 3 - j0; if (x < 0 || x >= 1) continue; const d = z.d / 3 * len; if (z.at < 24) put({ k: 'n', b: 'oo', s: 'choir', m: z.m - this.home + h, v: .80, a: .08, d: d * .98, r: .3, sl: this.r(-.5, -.1), slt: .08, see: 'tune' }, x); else put({ k: 'n', b: 'sv', s: 'solo', m: oct(z.m, 67, 86), v: .62, l: .4, a: .07, d: d * .98, r: .3, sl: this.r(-1.2, -.4), slt: .07, see: 'tune' }, x); }
      if (j0 % 4 === 0) { const h2 = this.H[Math.min(7, j0 >> 1)], P = this.spell(mod(h2.root + 4), [0, 'maj']), L = this.lay(P, 3, 52, 76, 66, this.V.un); this.V.un = L; L.forEach((m, i) => put({ k: 'n', b: 'vt', s: 'trem', m: m < 55 ? m + 12 : m, v: j0 >= 8 ? .30 : .16, a: 1.4, d: len * 4, r: 1.2, pan: (i - 1) * .6, see: i ? undefined : 'swell' })); put({ k: 'n', b: 'bt', s: 'deep', m: this.near([key], 31, 28, 39), v: .30, a: 1.0, d: len * 4, r: .8, see: 'bass' }); }
      if (j0 === 13) three(t + len * 1.02, 'hard', .95, this.side * .2, .38, { near: 1 }); if (j0 === 14) { put({ k: 'n', b: 'dr', s: 'fist', v: .7, st: 4.34 - len * 2, a: .3, d: len * 2, r: .03 }); see('gap'); } if (j0 === 13) put({ k: 'n', b: 'bc', s: 'metal', v: .6, a: 1.2, d: len * 3, r: .04, sw: [[0, .1], [len * 3, 1]], cto: 9000 });
    }
    // ---- the last strokes
    if (part === 4) { const all = (v, d) => { const m = this.near([key], 34, 29, 40); put({ k: 'n', b: 'th', s: 'fist', v }); put({ k: 'n', b: 'bd', s: 'fist', v: v * .9, l: 1, d: d + .3, r: .4 }); put({ k: 'n', b: 'tm', s: 'tim', m: this.near([key], 45, 41, 52), v: v * .9, l: 1 }); put({ k: 'n', b: 'cp', s: 'deep', m, v, d, r: .1 }); put({ k: 'n', b: 'tu', s: 'brass', m, v: v * .9, a: .02, d, r: .12 }); put({ k: 'n', b: 'pn', s: 'piano', m: m > 36 ? m - 12 : m, v, l: 1, d: d * 1.2, r: .3 }); for (const z of [0, 1, 6, 7]) { put({ k: 'n', b: 'ah', s: 'choir', m: this.near([mod(key + z)], 60 + z, 54, 74), v: v * .8, a: .02, d, r: .14, pan: (z - 3) * .15 }); put({ k: 'n', b: 'vt', s: 'trem', m: this.near([mod(key + z)], 72 + z, 66, 83), v: v * .8, a: .02, d, r: .1, pan: (3 - z) * .15 }); } see('knock', { x: 0, v, who: 2, near: 1 }); E.push({ t, k: 'duck', v: .5, d: .2 }); };
      if (q === 0 && bar === 0) { all(1, e7 * 1.4); see('hit', { v: 1 }); } if (bar === 0 && q === 2) { knock('hard', .9, -.6, 0, { who: 3 }); knock('hard', .9, .6, 1 / 3, { who: 4 }); knock('hard', 1, 0, 2 / 3, { who: 2, near: 1 }); } if (bar === 1 && q === 0) { all(1.05, e7 * 1.6); put({ k: 'n', b: 'pl', s: 'piano', v: .9, r: 2 }); put({ k: 'n', b: 'boom', s: 'fist', v: .5 }); put({ k: 'n', b: 'gg', s: 'metal', v: .5, a: .01, r: 3, see: 'big' }); } }

    // ---- only the house. The clock goes on. Somebody winds the box up, and it plays the lullaby to its end
    if (n === 'glow') {
      if (first) { put({ k: 'y', p: 'hum', m: this.near([key], 36, 31, 42), v: .55, d: len * N, r: 4 }); see('calm'); } if (i0 >= 1) tick(mix(.4, .8, Math.min(1, i0 / 6))); if (i0 === 3) { put({ k: 'n', b: 'wi', s: 'key', v: .62, pan: .2 }); see('key', { x: .2 }); } if (i0 === 4) put({ k: 'n', b: 'wi', s: 'key', v: .62, pan: .2, tr: .6 }, .2);
      if (i0 === 6) { this.play = this.box(t, { v: .84, slow: 1.1, major: true, last: true }); this.play.done = true; see('box', { on: 1, good: 1 }); } if (i0 >= 6 && i0 < 24 && i0 % 2 === 0) { const h = this.H[Math.min(7, (i0 - 6) >> 1)], P = h.pcs.map(p => mod(key + (MAJOR[mod(p - key)] ?? mod(p - key)))), L = this.lay({ root: P.at(-1), pcs: P, color: P.slice(0, 1) }, 3, 52, 74, 66, this.V.g); this.V.g = L; if (i0 % 4 === 2 || i0 >= 20) L.forEach((m, i) => put({ k: 'n', b: m < 57 ? 'vc' : 'vn', s: 'long', m, v: .26, l: 0, a: 1.4, d: len * (i0 >= 20 ? 2 : 3.8), r: 1.8, pan: (i - 1) * .5, see: i === 2 ? 'swell' : undefined })); }
      if (i0 === 25) put({ k: 'n', b: 'fb', s: 'wood', v: .4, pan: -.5 }, .4); if (left === 3) this.knocks.push({ t: t + .46 * len, w: 'in', v: .62, side: this.side * .85, o: { cut: 900, near: .1 } });
    }

    // ---- whatever has been arranged for this moment: the notes of the box, and knocks that keep their own time
    if (this.play) { for (const z of this.play.L) if (z.t >= t - 1e-4 && z.t < t + len - 1e-4) { E.push({ k: 'n', t: z.t, b: 'mb', s: 'box', m: z.m, v: z.v, pan: clamp((z.m - 76) / 40, -.4, .4), see: z.top ? 'bell' : 'arp' }); if (z.last) E.push({ t: z.t, k: 'see', of: 'last' }); } if (this.play.end < t - 1 && this.play.done) this.play = null; }
    if (this.knocks.length) { for (const z of this.knocks) if (z.t < t + len - 1e-4) knock(z.w, z.v, z.side, Math.max(0, z.t - t) / len, { ...z.o, late: 0 }); this.knocks = this.knocks.filter(z => z.t >= t + len - 1e-4); }
    const O = E.filter(e => e.k === 'see' || !(e.v === 0 && e.k === 'n')); for (const e of O) if (e.late === undefined) delete e.late; O.sort((x, y) => x.t - y.t); return { b, t, dur: len, events: O, sec: s, k };
  }
  // how long the climb still takes
  rest(i, N) { let x = 0; for (let j = i; j < N; j++) x += this.sec1 * .34 ** (j / Math.max(8, N - 1)); return x; }
  // how many strokes a note of so many beats lasts, begun on this one
  span(q, d) { let n = 0; for (let i = 0; i < d; i++) n += PULSE[(q + i) % 3]; return n; }
}
