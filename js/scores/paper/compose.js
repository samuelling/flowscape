// Red Paper, the writing. The last night of the old year, and the first of the new one.
// It is quiet to begin with: somebody plays a few notes on a zither behind a paper window. Then the drum is brought out into the street, with a pair of cymbals and a gong. The strokes come closer and closer together, stop, and somebody holds a match to a string of firecrackers.
// The zither has sixteen strings and only five different notes, and so does the tune: whatever is played over whatever, it agrees. It is the bass that says how it is meant. A phrase begins on the note the last one ended on.
// In the middle the drums and the cymbals count to eight in four ways: one and seven, three and five, five and three, seven and one.
import { Page, mod, clamp, mix, ease } from '../studio/page.js';
import { tune, sings } from '../studio/tune.js';
export const BANKS = ['bank', '../ground/strings:vn,vc', '../ground/solo:sv,fl,cb'], WANT = ['boom'];

export const RIG = {
  desk: { 'hall.t': 3.4, 'hall.damp': 5200, 'hall.pre': .030, 'room.t': .72, 'room.damp': 6000, 'echo.t': .42, 'echo.fb': .36, 'echo.hi': 3200, 'echo.lo': 320, 'echo.hall': .4, glue: .50, 'glue.at': .17, 'air.f': 520, 'air.q': 1.0, master: .56, side: 1.14 },
  rooms: { hall: 1.25, room: .46, drift: 13 },
  strips: {
    zither: { g: .95, lo: 70, room: .14, hall: .26, echo: .08, wd: 1.3 }, sweep: { g: .62, lo: 90, room: .10, hall: .34, echo: .14, wd: 1.5 }, reeds: { g: .52, lo: 190, hi: 5200, hall: .44, ens: .30, duck: .22, wd: 1.4 },
    drum: { g: 1.0, lo: 34, drv: 1.25, room: .30, hall: .13, wd: .5 }, small: { g: 1.25, lo: 60, drv: 1.15, room: .30, hall: .14, wd: 1.2 }, deep: { g: .92, lo: 23, hi: 420, drv: 1.3, hall: .05, wd: .3 }, wood: { g: .74, lo: 260, room: .30, hall: .16, wd: 1.2 },
    cymbal: { g: .80, lo: 420, hi: 15000, room: .24, hall: .16, wd: 1.4 }, gong: { g: .72, lo: 80, room: .20, hall: .34, wd: 1.2 }, bell: { g: .60, lo: 120, hall: .50, echo: .16 },
    fire: { g: 1.05, lo: 110, drv: 1.1, room: .34, hall: .30, wd: 1.5 }, fuse: { g: 1.25, lo: 420, room: .12, hall: .10, wd: 1.2 }, crowd: { g: .50, lo: 260, hi: 5200, hall: .36, wd: 1.5 },
    fiddle: { g: 1.12, lo: 250, hi: 6800, room: .10, hall: .34, echo: .10 }, flute: { g: .92, lo: 320, hi: 9000, room: .08, hall: .40, echo: .16 }, strings: { g: .56, lo: 150, hi: 7600, hall: .42, duck: .24, wd: 1.35 }, bass: { g: .84, lo: 30, hi: 1500, hall: .12, duck: .20, wd: .5 }, sub: { g: .40, lo: 25, hi: 300, drv: 1.5, duck: .34, wd: 0 }, hum: { g: .16, lo: 34, hi: 420, hall: .24 },
  },
  syn: {
    sub: { osc: [['sine', 0, 1, 0], ['tri', 0, .5, 0]], a: .012, d: .5, s: .72, r: .14, cut: 260, key: .2, g: .62 },
    hum: { osc: [['saw', -3, .5, -.4], ['saw', 4, .5, .4], ['sine', 0, 1, 0]], a: 4, r: 3, cut: 210, key: 0, wander: .3, g: .30 },
    rise: { osc: [], noise: .5, a: 6, r: .05, cut: 300, key: 0, env: 4.6, fa: 6, fs: 1, res: 1.5, g: .16 },
  },
};
export const RING = { b: 'zn', s: 'zither', from: 68, v: .7, r: .5 };

// what stands under the tune, two bars each: a root, a chord, and what lies lowest. Seen from the first of the five notes
const UNDER = [
  [[9, 'm7'], [5, 'maj9'], [0, 'six9'], [7, 'sus4'], [9, 'm7'], [2, 'm11'], [5, 'maj9'], [7, 'sus4']], [[0, 'six9'], [9, 'm7'], [5, 'maj9'], [7, 'sus4'], [9, 'm7'], [5, 'maj9'], [2, 'm11'], [0, 'six9']],
  [[5, 'maj9'], [7, 'sus4'], [9, 'm7'], [0, 'six9', 4], [5, 'maj9'], [7, 'sus4'], [2, 'm11'], [9, 'm7']], [[9, 'm7'], [0, 'six9', 4], [5, 'maj9'], [0, 'six9'], [2, 'm11'], [9, 'm7'], [5, 'maj9'], [7, 'sus4']],
];
// how a bar of the tune may go, in beats: to begin with, to go on with, and to come to rest
const SAY = { a: [[1.5, .5, 1, 1], [1, .5, .5, 2], [1.5, .5, 2], [.5, 1, .5, 2], [2, 1.5, .5], [1.5, .25, .25, 1, 1]], b: [[.5, .5, .5, .5, 1, 1], [1.5, .25, .25, 2], [1, .5, .5, 1, 1], [.5, 1, .5, .5, .5, 1], [1, 1, .5, .5, 1], [.5, .25, .25, .5, .5, 2]], c: [[3, -1], [2, -2], [4]] };
// the big drum, four bars of sixteenths. X: with all one has, x: hard, o: softly, d: the drum next to it, r: a stick on the edge
const DRUM = [
  ['X..ox.ooX..ox.oo', 'X..ox.ooX.X.ox.o', 'X..ox.ooX..ox.oo', 'X.xxx.xxX.X.X...'], ['X.oox.ooxooxo.x.', 'X.oox.ooxooxodxd', 'X.oox.oox.x.xxxx', 'X...X...X.xxX...'],
  ['X..X..X.o.x.o.oo', 'X..X..X.o.xxo.oo', 'X..X..X.o.x.o.oo', 'xoxoxoxoX..X..X.'], ['X.ooX.ooX.X.oooo', 'X.ooX.ooX.X.xdxd', 'X.ooX.ooX.X.oooo', 'xxxxxxxxX...X...'],
];
const SOFT = [['o.r.r.o.o.r.r.o.', 'o.r.r.o.o.oor.r.'], ['o..r..o.r.o.r...', 'o..r..o.r.o.rrrr'], ['r.rro.r.r.rro.o.', 'r.rro.r.r.rroooo']];
const SECOND = ['..r...r...r..rr.', 'd..d..d.d..d..d.', '..d.r.d...d.r.dd', 'r.r.d.r.r.r.d.d.'];
// two cymbals: C open, c caught at once, t only touching. A small gong that rises, on and off the beat
const CHA = ['c.t.c.t.c.t.c.tt', 'C..cc.c.C..cc.c.', 'c.c.C...c.c.C.c.', 'C.cc.cc.C.cc.cc.'], TAI = ['..g...g...g.g.g.', '....g.......g.g.', '..g..g..g..g..g.'];
// the zither when it goes round and round: steps up and down the five notes, eight to a bar
const ROUND = [[0, 3, 5, 6, 5, 3, 5, 6], [0, 5, 3, 6, 5, 7, 6, 5], [0, 2, 3, 5, 7, 5, 3, 2], [0, 3, 6, 5, 8, 6, 5, 3]];
// when each firecracker of the string goes off: hundredths of a second since the last one, and how loud
const POPS = '7b 6c 13c 10c 7c 8c 7c 3c 12d 4b 5c 7d 2c 3c 4c 9b 3c 6c 23b 8h 10b 9d 2b 17c 17c 11c 17b 11b 30c 3b 6b 6c 5b 9c 18c 14c 18c 10b 10c 18b 5h 9c 6f 5c 7c 7b 7c 3c 3d 4d 4b 9e 3d 3b 9c 2b 3c 5c 3b 4b 5c 4c 5b 2b 6c 4c 3d 5d 4c 2b 2c 13d 9c 5c 3c 4b 8c 4c 5c 3c 4e 3c 5b 3c 5c 7d 2d 3b 5b 7d 4b 5c 3i 3b 5d 2d 4c 2d 5c 3c 4b 3b 3c 4c 4c 4d 3c 2d 3b 5c 4b 7d 3b 5d 3c 3c 3d 5c 5d 3b 4b 7b 5c 7c 3c 5b 3c 6b 3c 8b 4b 17c 9b 27b 14b 20b 11b'.split(' ').reduce((L, q) => { L.push([(L.at(-1)?.[0] || 0) + parseInt(q) / 100, (q.charCodeAt(q.length - 1) - 96) / 9]); return L; }, []);
const FIVE = [0, 2, 4, 7, 9];

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.trip = 0; this.bpm = this.r(104, 111); this.spb = 60 / this.bpm; this.start(0, quick); }
  // the hands that sweep over all the strings were recorded in one tuning, and can be moved by three steps either way
  tone() { return mod(11 + this.pick([-3, -2, -1, 0, 1, 2, 3])); }
  start(at, quick, from = 'drift') {
    const S = this.pot || this.sketch(); this.pot = null; while (S.n < 8 || !S.best) this.more(S); this.trip++; this.key = S.key; this.bend = mod(S.key - 11 + 6) - 6; this.five = S.five; this.H = S.H; this.air = S.best; this.high = this.flower(this.air); this.drumA = this.other('drum', DRUM); this.drumB = this.other('drum', DRUM); this.soft = this.other('soft', SOFT); this.next2 = this.other('second', SECOND); this.cha = this.other('cha', CHA); this.tai = this.other('tai', TAI); this.round = this.other('round', ROUND); this.V = {};
    const cut = quick ? [12, 28, 36] : this.pick([[16, 32, 40], [12, 28, 36]]), n = quick ? { drift: 5, stir: 16, climb: 11, hold: 2, arrive: 52, glow: 9 } : { drift: 7, stir: this.pick([16, 20]), climb: 11, hold: 2, arrive: cut[2] + 16, glow: 10 }; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow'], W = { drift: 'Behind a paper window', stir: 'Somebody brings the drum', climb: 'Closer, and closer', hold: 'The fuse', arrive: 'The whole street', glow: 'Lanterns' }; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name] * 4, key: this.key, word: W[name] }; if (name === 'arrive') s.cut = cut; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.fresh = at;
  }
  // the next time round: its tuning, what stands under it, and a tune of sixteen bars in four phrases, of which two dozen are tried, one or two at a time, so nothing has to wait for it
  sketch() { let key = this.tone(); while (this.trip > 0 && key === this.key) key = this.tone(); const five = FIVE.map(x => mod(x + key)); return { key, five, H: this.other('under', UNDER).map(([r, k, l]) => { const c = this.spell(key, [r, k, l]); return { ...c, r, scale: five, pcs5: c.pcs.filter(p => five.includes(p)) }; }), home: this.near([key], 64, 57, 70), n: 0, top: -1e9, best: null }; }
  // The first phrase goes up and comes half way back, the second sinks, the third turns away and climbs, and the fourth comes home. Each begins on the note the last one ended on
  more(S) {
    S.n++; const { five, home } = S, at = b => { const c = S.H[Math.min(7, Math.floor(b / 8))]; return { scale: five, pcs: c.pcs5, lead: -1 }; }, A = this.pick(SAY.a), B = this.pick(SAY.b), C = this.pick(SAY.a), F = [[A, B, A, this.pick(SAY.c)], [A, C, B, this.pick(SAY.c)], [B, B, C, this.pick(SAY.c)], [A, B, A, [4]]], END = [this.pick([7, 7, 2]), this.pick([-3, 0, 2]), this.pick([9, 12, 7]), this.pick([0, 0, -3])], peak = this.pick([14, 16, 16]); let T = [], last = home + this.pick([4, 7, 4, 2]);
    for (let j = 0; j < 4; j++) {
      const L = [], from = new Map(); let x = j * 16; for (const bar of F[j]) { const was = from.get(bar); let c = 0; from.set(bar, was ?? L.length); for (const d of bar) { if (d > 0) { L.push({ at: x, d: Math.min(d, j * 16 + 16 - x), like: was !== undefined ? was + c : 0 }); c++; } x += Math.abs(d); } } L[0].must = last; const z = L.at(-1), e = END[j], p = at(z.at).pcs; z.must = home + (p.includes(mod(S.key + e)) ? e : 0) + (j === 2 && e === 0 ? 12 : 0); z.like = 0;
      const P = tune(this, L, { at, bar: 4, key: S.key, lo: home - 5, hi: home + 17, half: true, leap: .5, free: 1.0, wide: 14, shape: b => { const k = (b - j * 16) / 16; return home + [mix(4, 7, k) + 6 * Math.sin(k * Math.PI), mix(6, -1, k) + 3 * Math.sin(k * 6), mix(2, 11, k) + (peak - 8) * Math.sin(k * Math.PI) ** 2, mix(12, -1, k ** .8)][j]; } }); if (P.length < L.length) return; T.push(...P); last = P.at(-1).m;
    }
    const v = sings(T) - .9 * T.filter((n, i) => i > 1 && n.m === T[i - 2].m && T[i - 1].m !== n.m).length / T.length * 9; if (v > S.top) { S.top = v; S.best = T; }
  }
  // the same tune with flowers on it: a long note lets go early, and two or three quick ones lead over into the next
  flower(T) { const L = this.ladder(this.five, 55, 96), up = (m, k) => L[clamp(L.indexOf(m) + k, 0, L.length - 1)], O = []; T.forEach((n, i) => { const z = T[i + 1], gap = z ? z.at - n.at : 0; if (z && gap >= 1 && gap <= 3 && Math.abs(z.m - n.m) < 10 && this.u() < .62) { const s = Math.sign(z.m - n.m) || 1, w = gap >= 1.5 ? .5 : .25; O.push({ ...n, d: gap - w * 2 }, { at: n.at + gap - w * 2, d: w, m: up(n.m, this.u() < .6 ? 1 : -1), quick: true }, { at: n.at + gap - w, d: w, m: up(z.m, s > 0 ? -1 : 1), quick: true }); } else O.push({ ...n }); }); return O; }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; const from = name === 'build' ? 'climb' : name, s = this.sec(this.b), off = mod(this.b - this.zero, 4), at = name === 'build' && off ? this.b + 4 - off : this.b; if (from === s.name && name !== 'build') return; if (name !== 'build') this.zero = this.b; const i = this.secs.findIndex(q => q.at > this.b && q.name === from); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: at } : q);
    if (i < 0) { const keep = this.secs.filter(q => q.at <= this.b); if (at > this.b) { this.secs = keep; this.end = at; this.then = from; } else { this.start(this.b, true, from); } return; }
    const cut = this.secs[i].at - at; this.secs = [...this.secs.filter(q => q.at <= this.b && q.end > q.at), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return A.name === 'climb' || A.name === 'hold' ? null : 'build'; }
  // the long middle: 1 the drums, 2 the tune, 3 the counting, 4 all of it
  part(s, inn) { const c = s.cut; return inn < c[0] ? 1 : inn < c[1] ? 2 : inn < c[2] ? 3 : 4; }
  arc(t) { const a = super.arc(t); if (a.name === 'arrive') { const s = this.secs.findLast(q => q.name === 'arrive' && this.time(q.at) <= t) || this.sec(0), bars = (s.end - s.at) / 4; if (s.cut) a.part = this.part(s, Math.floor(a.k * bars + 1e-6)); } return a; }

  beat() {
    if (this.b >= this.end) { if (this.then) { const f = this.then; this.then = null; this.start(this.b, true, f); } else if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 32; } else this.start(this.b, false); }
    if (this.pot) { if (this.pot.n < 26) this.more(this.pot); } else if (this.b - this.zero > 40) this.pot = this.sketch();
    const b = this.b++, s = this.sec(b), n = s.name, spb = this.spb, t = this.T[b], E = [], i0 = b - s.at, k = i0 / (s.end - s.at), left = s.end - b, bars = (s.end - s.at) / 4, inn = Math.floor(i0 / 4), q = mod(i0, 4), A = n === 'arrive', C = n === 'climb', part = A ? this.part(s, inn) : 0, first = b === s.at, key = this.key, X = q * 4, head = C && left <= 6;
    // how long this beat is. It is slow before and after; and once the strokes begin to close in, every one is a little shorter than the last
    const N = Math.max(8, s.end - s.at - 6), len = n === 'drift' ? spb * 1.52 : n === 'glow' ? spb * mix(1.42, 1.75, ease(clamp((k - .5) * 2))) : head ? .30 : C ? .62 * (.150 / .62) ** (i0 / N) ** .92 : spb; if (this.T.length <= this.b) this.T.push(t + len);
    const D = (p, v, d = len, x, w = t) => this.dial(E, w, p, v, d, x), put = (o, x = 0) => E.push({ t: t + x * len + (o.late || 0), ...o, late: undefined }), soft = (a = .004) => this.r(-a, a), near = (m, lo, hi) => this.near(this.five, m, lo, hi);
    const c0 = s.cut || [], inP = part === 2 ? inn - c0[0] : part === 4 ? inn - c0[2] : inn, ci = part === 2 || part === 4 ? mod(inP >> 1, 8) : A ? mod(inn >> 2, 2) * 2 : n === 'stir' ? (inn >> 2) % 2 : n === 'glow' ? [5, 6, 0, 2, 6][Math.min(4, inn >> 1)] : 0, ch = this.H[ci], root = this.near([ch.bass], 37, 31, 43); this.now = { ...ch, pcs: ch.pcs5 };
    if (b === this.fresh) { this.last = {}; D('echo.t', spb * .75, .02); } if (first) E.push({ t, k: 'see', of: 'chord', first: A, name: n }); else if (A && q === 0 && c0.includes(inn)) E.push({ t, k: 'see', of: 'chord', first: inn === c0[2], name: n });

    // ---- the desk
    const full = { drift: .96, stir: mix(.84, .92, k), climb: mix(.80, .98, k), hold: 1, glow: 1.0 }[n] ?? { 1: 1.02, 2: 1.0, 3: 1.12, 4: .96 }[part]; D('master', .56 * full, A && first ? .01 : len); D('hall.t', n === 'drift' || n === 'glow' || n === 'hold' ? 4.6 : part === 3 ? 2.6 : 3.2, .5); D('air', { drift: .012, hold: .004, glow: .010 }[n] ?? .003, 1.5); D('drum.hall', n === 'drift' ? .6 : n === 'glow' ? .5 : .13, .5);

    // ---- strokes
    const drum = (z, x, v = 1, o = {}) => { const g = v * this.r(.94, 1.05), late = soft(); if (z === 'X') { put({ k: 'n', b: 'dg', s: 'drum', v: g, l: 1, tr: o.tr || 0, late, see: 'far' }, x); put({ k: 'n', b: 'bd', s: 'deep', m: this.near([ch.bass], 28, 24, 35), v: g * .62, l: .8, late }, x); E.push({ t: t + x * len, k: 'duck', v: v * .7, d: .24 }); } else if (z === 'x') put({ k: 'n', b: 'dg', s: 'drum', v: g * .86, l: .72, late, pan: -.08, see: 'arp' }, x); else if (z === 'o') put({ k: 'n', b: 'dg', s: 'drum', v: g * .92, l: .34, late, pan: .08 }, x); else if (z === 'd') put({ k: 'n', b: 'dh', s: 'small', v: g * .84, l: .6, late, pan: .42, see: 'arp' }, x); else if (z === 'r') put({ k: 'n', b: 'rm', s: 'wood', v: g * .80, l: 1, tr: this.r(-.4, .4), late, pan: -.22, see: 'rim' }, x); };
    const cang = (x = 0, v = 1, d = .5, o = {}) => { put({ k: 'n', b: 'go', s: 'gong', v: v * .74, tr: (o.tr || 0) - 1, d, r: o.r || .22, ch: 'go', see: o.big ? 'big' : undefined }, x); put({ k: 'n', b: o.open ? 'cy' : 'cs', s: 'cymbal', v: v * .72, tr: 1, d: o.open ? undefined : d, pan: .2, see: 'snap' }, x); };
    const cai = (x, v = 1) => put({ k: 'n', b: 'cs', s: 'cymbal', v: v * this.r(.88, 1.06) * .62, tr: 2, pan: this.r(.1, .4), late: soft() }, x), tai = (x, v = 1) => put({ k: 'n', b: 'gx', s: 'gong', v: v * .46, sl: -1.6, slt: .11, pan: -.4, late: soft(), see: 'rim' }, x);
    const zi = (m, x, v = .8, o = {}) => put({ k: 'n', b: o.b || 'zn', s: 'zither', m, v, l: o.l ?? (v > .6 ? 1 : 0), d: o.d, r: o.r || .5, a: o.a, pan: clamp((m - 64) / 26, -.6, .6), late: o.late ?? soft(.006), see: 'pluck' }, x);
    const sweep = (w, x = 0, v = .8, o = {}) => put({ k: 'n', b: w, s: 'sweep', tr: this.bend, v, d: o.d, r: o.r || .8, see: 'sweep', on: w === 'up' || w === 'us' ? 1 : -1, len: o.d || (w.length > 1 && w[1] === 's' ? 4 : 1.2) }, x);
    const crackers = (from, v, pan = 0, till = 99) => { put({ k: 'n', b: 'fc', s: 'fire', v, st: from, pan, d: till - from < 9.6 - from ? till - from : undefined, r: .3 }); this.lit = (this.lit || []).concat({ t: t - from, from, till, v, pan }); E.push({ t, k: 'see', of: 'string', v, len: Math.min(till, 9.6) - from }); };
    // a line of the tune, whoever has it
    const line = (T, x0, f, w = 1) => { for (const z of T) if (z.at >= x0 - 1e-6 && z.at < x0 + w - 1e-6) f(z, z.at - x0); };

    // ---- behind the window: the head of the tune, much slower, a low string and the octave above it, and now and then something from the street
    if (n === 'drift') {
      if (first) { put({ k: 'n', b: 'gt', s: 'bell', v: .9, tr: -2, see: 'bell' }); put({ k: 'y', p: 'hum', m: this.near([key], 43, 38, 49), v: .8, d: len * left, r: 4 }); } if (inn === 0 && q === 2) { const m = this.near([mod(key + 9)], 51, 47, 58); zi(m, 0, .75, { l: 1 }); zi(m + 12, .06, .6); }
      if (inn >= 1 && left > 3) line(this.air, (i0 - 4) / 2, (z, x) => { const g = z.d >= 1; if (g && this.u() < .5) { const L = this.ladder(this.five, z.m, z.m + 14); [2, 1].forEach((j, i) => zi(L[j], x * 2 - .16 + i * .075, .34, { late: 0 })); } zi(z.m, x * 2, g ? .9 : .6, { b: g ? 'zv' : 'zn', d: z.d * len * 2.2 }); if (g && z.at % 2 === 0) zi(near(z.m - 14, 47, 62), x * 2 + .03, .5); }, .5);
      if (inn === 2 && q === 3) put({ k: 'n', b: 'dg', s: 'drum', v: .22, l: .34, see: 'far' }); if (inn >= 3 && q === 1 && this.u() < .5) put({ k: 'n', b: 'fb', s: 'fire', v: .07, cut: 900, pan: this.r(-.9, .9), see: 'pop', who: this.r(-.9, .9) }, this.r(0, .9)); if (left === 4) sweep('dn', 0, .34); if (q === 0 && inn % 2 === 1) { const lo = this.near([mod(key + 9)], 57, 54, 65); [lo, near(lo + 7, 60, 72), near(lo + 12, 64, 79)].forEach((m, j) => put({ k: 'n', b: 'mo', s: 'reeds', m, v: .55, a: 1.3, d: len * 4.4, r: 1.4, pan: (j - 1) * .4, see: j ? undefined : 'swell' })); }
    }

    // ---- the zither goes round
    const go = n === 'stir' && inn < bars - 1 || part === 1 && inn >= 4 || part === 4; if (go) { const L = this.ladder(this.five, 50, 86), at = L.indexOf(this.near(ch.pcs5, 56, 50, 62)), J = this.round, v0 = n === 'stir' ? mix(.40, .70, Math.min(1, k * 2)) : part === 4 ? .50 : .62; for (let i = 0; i < 2; i++) { const j = q * 2 + i, st = J[j], m = L[clamp(at + st, 0, L.length - 1)]; zi(m, i / 2, v0 * ([0, 3, 6].includes(j) ? 1.2 : .82) * this.r(.92, 1.06), { l: [0, 3, 6].includes(j) && v0 > .45 ? 1 : 0, d: len * 1.4, r: .4 }); if (n === 'stir' && inn >= 8 && j % 4 === 3) zi(L[clamp(at + st + 1, 0, L.length - 1)], i / 2 + .25, v0 * .6, { l: 0, d: len }); } }

    // ---- somebody brings the drum
    if (n === 'stir') {
      if (first) sweep('dn', 0, .55); if (q % 2 === 0 || inn >= 4 && q === 3) put({ k: 'n', b: 'wb', s: 'wood', v: .62, pan: -.4, see: 'rim' }); const P = this.soft[inn % 2]; if (inn >= 2) for (let i = 0; i < 4; i++) { const z = P[X + i]; if (z !== '.') drum(inn >= 12 && z === 'o' && i % 2 === 0 ? 'x' : z, i / 4, mix(.42, .9, k)); } if (inn >= 4 && q === 0 && inn % 2 === 0) put({ k: 'n', b: 'gk', s: 'gong', m: this.near([key], 69, 64, 75), v: .55, see: 'bell' });
      if (inn >= 8) for (let i = 0; i < 4; i++) { const z = this.cha[X + i]; if (z === 't') cai(i / 4, .25); else if (z !== '.') cai(i / 4, mix(.35, .75, k)); if (this.tai[X + i] === 'g' && inn >= 10) tai(i / 4, .6); } if (inn >= 6 && q === 0 && inn % 2 === 0) { put({ k: 'n', b: 'cb', s: 'bass', m: this.near([ch.bass], 36, 30, 43), v: .7, l: 1, a: .10, d: len * 7.6, r: .5, see: 'bass' }); } if (inn >= 12 && q === 0) drum('X', 0, .8);
      // a fiddle, from a side street: the end of a phrase it will play later
      if (inn >= 8 && inn < bars - 1 && inn % 4 < 2) line(this.air, (inn % 8 < 4 ? 8 : 24) + (inn % 4) * 4 + q, (z, x) => { put({ k: 'n', b: 'sv', s: 'fiddle', m: z.m, v: .52, l: .4, a: .06, sl: -1, slt: .06, d: z.d * len * .95, r: .25, see: 'tune' }, x); }); if (inn === 12 && q === 0) put({ k: 'n', b: 'cw', s: 'crowd', v: .55, r: 1.5, d: len * 14 }); if (left <= 2) { if (left === 2) drum('X', 0, .95); for (let i = 0; i < 4; i++) if (left === 1) drum(i < 2 ? 'x' : 'o', i / 4, .7); }
    }

    // ---- closer, and closer: gong and drum, cymbals, gong and drum, cymbals, as in the theater when somebody comes running. Then three strokes, and nobody moves
    if (C && !head) {
      const even = i0 % 2 === 0, v = mix(.62, 1, k), fast = len < .24; if (first) { put({ k: 'y', p: 'rise', s: 'fuse', m: 60, v: .4, a: 11, fa: 11, d: 13.2, r: .05 }); sweep('us', 0, .42, { d: 5 }); } if (even || fast) { cang(0, v, Math.min(.4, len * .9)); drum(even ? 'X' : 'x', 0, v); } else { cai(0, v); tai(0, v * .8); } if (!fast) { drum('o', .5, v); if (len < .42) cai(.5, v * .5); } else drum('d', .5, v * .8); if (i0 % 8 === 4 && len > .3) tai(.5, v);
      const f = Math.round(i0 / 2); if (i0 % 6 === 0) { const L = this.ladder(this.five, 60, 90), m = L[Math.min(L.length - 1, 1 + Math.floor(f / 2.6))]; for (const [bk, x, sd] of [['vn', 0, -.4], ['vn', 5, .4]]) put({ k: 'n', b: bk, s: 'strings', m: near(m + x, 55, 86), v: mix(.35, .85, k), l: 1, a: .3, d: len * 6, r: .4, pan: sd, see: x ? undefined : 'swell' }); put({ k: 'n', b: 'cb', s: 'bass', m: this.near([mod(key + 7)], 36, 30, 43), v: mix(.5, .95, k), l: 1, a: .1, d: len * 6, r: .2 }); }
    }
    if (head) { const w = 6 - left; if (w === 0) { drum('r', 0, .9); drum('r', .33, .8); tai(.66, .9); } else if (w === 1) { cang(0, 1, .5); drum('X', 0, 1); } else if (w === 3) { cang(0, 1, .28); drum('X', 0, 1); cai(.5, .9); tai(.75, .9); } else if (w === 4) { cang(0, 1.05, .16, { r: .05 }); drum('X', 0, 1.05); } }

    // ---- the fuse
    if (n === 'hold') { const dur = this.time(b) !== undefined ? spb * 8 : 4; if (first) { put({ k: 'n', b: 'fz', s: 'fuse', v: .85, a: .5, d: dur - .62, r: .02, cut: 1500, cto: 11000, ct: 2.2, see: 'fuse', len: dur - .60 }, .4); } if (i0 === 2) put({ k: 'n', b: 'hb', s: 'bell', v: .22, see: 'bell' }, .4); if (i0 === 5) put({ k: 'n', b: 'cw', s: 'crowd', v: .22, st: 5, d: .8, r: .4 }); }

    // ---- the whole street
    if (A) {
      if (first) { crackers(3.55, 1); put({ k: 'n', b: 'fb', s: 'fire', v: .95 }); put({ k: 'n', b: 'boom', s: 'deep', v: .75 }); cang(0, 1.1, 2.6, { open: true, big: true, r: .8 }); sweep('dn', .02, .7); put({ k: 'n', b: 'cw', s: 'crowd', v: .8, r: 2 }); } else if (inn === 6 && q === 2 && part === 1) crackers(4.2, .50, -.6, 9.6); if (part === 4 && inP === 0 && q === 0) { crackers(3.55, .9, .3); put({ k: 'n', b: 'fb', s: 'fire', v: .8, pan: -.4 }); cang(0, 1, 2.6, { open: true, big: true, r: .8 }); sweep('ds', .02, .5, { d: 4 }); put({ k: 'n', b: 'boom', s: 'deep', v: .6 }); }
      const end = left <= 8; if (part !== 3 && !(part === 2 && inP < 2) && !end) { const P = ((inn >> 2) % 2 ? this.drumB : this.drumA)[inn % 4], v = part === 2 ? .66 : 1; for (let i = 0; i < 4; i++) { const z = P[X + i]; if (z !== '.') drum(part === 2 && z === 'X' && (X + i) % 8 ? 'x' : z, i / 4, v); const w = this.next2[X + i]; if ((part === 4 || part === 1 && inn >= 8) && w !== '.') drum(w, i / 4, .62); const y = this.cha[X + i]; if (part !== 2 || inP >= 8) { if (y === 'C') put({ k: 'n', b: 'cy', s: 'cymbal', v: .56 * v, tr: 1, pan: .25, see: 'snap' }, i / 4); else if (y === 'c') cai(i / 4, v * .9); else if (y === 't') cai(i / 4, v * .35); } if (this.tai[X + i] === 'g' && part !== 2) tai(i / 4, .8); }
        if (q % 2 === 0 && part !== 2 || q === 0) put({ k: 'n', b: 'go', s: 'gong', v: (q === 0 ? .62 : .40) * v, tr: -1, d: q === 0 ? .8 : .4, r: .4, ch: 'go' }); }
      // the ground: the note of the bass follows the strokes of the drum
      const P0 = ((inn >> 2) % 2 ? this.drumB : this.drumA)[inn % 4]; if (part === 1 || part === 4 && !end) { for (let i = 0; i < 4; i++) if (P0[X + i] === 'X') put({ k: 'y', p: 'sub', m: root - (root > 38 ? 12 : 0) + 0, v: .9, d: len * .9, id: 'sub', gl: .03, see: 'bass' }, i / 4); } if ((part === 2 || part === 4) && q === 0 && inP % 2 === 0 && !end) { put({ k: 'n', b: 'cb', s: 'bass', m: this.near([ch.bass], 36, 30, 43), v: .85, l: 1, a: .06, d: len * 7.8, r: .4, see: 'bass' }); if (part === 2) put({ k: 'y', p: 'sub', m: root > 38 ? root - 12 : root, v: .62, d: len * 7.6, a: .05, id: 'sub' }); }
      // strings, wide and slow
      if ((part === 2 && inP >= 4 || part === 4) && q === 0 && inP % 2 === 0) { const L = this.lay({ ...ch, pcs: ch.pcs5 }, 4, 54, 82, part === 4 ? 79 : 74, this.V.st); this.V.st = L; const g = part === 4 ? .80 : mix(.35, .7, clamp((inP - 4) / 10)); L.forEach((m, j) => put({ k: 'n', b: m < 60 ? 'vc' : 'vn', s: 'strings', m, v: g, l: g > .5 ? 1 : 0, a: .35, d: len * (end ? 6 : 7.9), r: .8, pan: (j - 1.5) * .45, see: j === 3 ? 'swell' : undefined })); }
      if (part === 2 && q === 0 && inP % 2 === 0 && inP < 8) { const lo = this.near([ch.root], 58, 54, 66); [lo, near(lo + 7, 60, 76), near(lo + 12, 64, 84)].forEach((m, j) => put({ k: 'n', b: 'mo', s: 'reeds', m: this.near(ch.pcs5, m, 54, 84), v: .55, a: .5, d: len * 7.4, r: .7, pan: (j - 1) * .5 })); }
    }
    // ---- the tune. The fiddle plays it plainly and leans into every long note; the zither plays the same thing at the same time with flowers on it, as people do who have played together for a long time
    if (part === 2 || part === 4) { const x0 = mod(inP, 16) * 4 + q, up = part === 4 ? 12 : 0, T = this.air; line(T, x0, (z, x) => { const i = T.indexOf(z), was = i ? T[i - 1].m : z.m, d = clamp(was - z.m, -3, 3); put({ k: 'n', b: 'sv', s: 'fiddle', m: z.m, v: (part === 4 ? .95 : .82) * (z.d >= 1 ? 1 : .86), l: part === 4 ? 1 : .6, a: z.d < .6 ? .02 : .045, sl: d ? d * .55 : -.5, slt: .045, d: z.d * len * .97, r: z.d < .6 ? .10 : .22, pan: -.12, see: 'tune' }, x); if (part === 4 || inP >= 8) put({ k: 'n', b: 'fl', s: 'flute', m: this.near([mod(z.m)], z.m + 12, 64, 91), v: part === 4 ? .85 : .55, a: .03, d: z.d * len * .92, r: .12, pan: .3 }, x); });
      line(this.high, x0, (z, x) => { const m = z.m + (up && z.m < 74 ? 0 : 0), long = z.d >= 1.5; if (!z.quick && z.d >= 1 && this.u() < .34) { const L = this.ladder(this.five, m, m + 14); [3, 2, 1].forEach((j, i) => zi(L[j], x - .13 + i * .045, .40, { late: 0, d: .3 })); } if (long && part === 4) put({ k: 'n', b: 'zt', s: 'zither', m: m < 71 ? m + 12 : m, v: .62, a: .03, d: z.d * len * .92, r: .2, pan: .2, see: 'pluck' }, x); zi(m, x, z.quick ? .5 : .92, { b: long ? 'zv' : 'zn', d: z.d * len * 1.6 }); if (!z.quick && z.d >= 1) zi(m - 12 < 47 ? m : m - 12, x + .012, .55, { l: 1, d: z.d * len * 1.4 }); }); if (inP % 4 === 3 && q === 3) sweep(this.u() < .5 ? 'up' : 'dn', .5, part === 4 ? .42 : .34, { d: len * 1.6, r: .5 }); }

    // ---- the counting. The drums and the gong strike so many times, the cymbals answer with what is missing from eight
    if (part === 3) { const j = inn - c0[1], ln = j >> 1, x = (j % 2) * 4 + q, a = [1, 3, 5, 7][ln % 4], mine = x < a; E.push({ t, k: 'see', of: 'count', n: a, x, side: mine ? 0 : 1 }); if (mine) { cang(0, mix(.8, 1.05, ln / 3), len * .8); drum('X', 0, 1); if (a > 1) { drum('o', .5, .8); if (x === a - 1) { drum('o', .25, .7); drum('o', .75, .8); } } } else { cai(0, 1); tai(.5, .9); cai(.25, .4); cai(.75, .5); put({ k: 'n', b: 'rm', s: 'wood', v: .7, pan: .3, see: 'rim' }); drum('d', .5, .6); } if (q === 0 && j % 2 === 0) { put({ k: 'y', p: 'sub', m: this.near([mod(key + 9)], 33, 27, 38), v: .7, d: len * a * .95, id: 'sub', see: 'bass' }); if (ln >= 2) { const lo = this.near([mod(key + 9)], 57, 54, 65); [lo, near(lo + 7, 60, 72), near(lo + 14, 66, 81)].forEach((m, i) => put({ k: 'n', b: 'mo', s: 'reeds', m, v: .42, a: 1.6, d: len * 7.6, r: .5, pan: (i - 1) * .4, see: i ? undefined : 'swell' })); } } if (left - (s.end - s.at - c0[2] * 4) === 1) { for (let i = 0; i < 4; i++) drum('x', i / 4, mix(.6, 1, i / 3)); } }
    // ---- and the last three strokes
    if (A && left <= 8) { const w = 8 - left; if (w === 0) { drum('r', .5, .8); drum('r', .75, .8); } if (w === 1) { drum('r', 0, .9); tai(.5, 1); } if (w === 2) { cang(0, 1, .9); drum('X', 0, 1); } if (w === 4) { cang(0, 1, .4); drum('X', 0, 1); cai(.5, 1); tai(.75, 1); } if (w === 5) { cang(0, 1, .3); drum('X', 0, 1); } if (w === 6) { cang(0, 1.1, 2.4, { open: true, big: true, r: 1.2 }); drum('X', 0, 1.1); put({ k: 'n', b: 'boom', s: 'deep', v: .5 }); } }

    // ---- lanterns: the last phrase once more, slowly, with everybody who doesn't make much noise
    if (n === 'glow') {
      if (first) { put({ k: 'n', b: 'gw', s: 'bell', m: this.near([key], 49, 44, 55), v: .8, r: 2, see: 'bell' }); put({ k: 'y', p: 'hum', m: this.near([key], 43, 38, 49), v: .8, d: len * left, r: 3 }); } if (q === 0 && inn % 2 === 0 && left > 4) { const L = this.lay({ ...ch, pcs: ch.pcs5 }, 4, 52, 79, 72, this.V.gl); this.V.gl = L; L.forEach((m, j) => put({ k: 'n', b: m < 60 ? 'vc' : 'vn', s: 'strings', m, v: .48 * (1 - .5 * k), l: 0, a: 1.0, d: len * 7.7, r: 1.6, pan: (j - 1.5) * .45, see: j === 3 ? 'swell' : undefined })); const lo = this.near(ch.pcs5, 60, 54, 66); [lo, near(lo + 7, 62, 79)].forEach((m, j) => put({ k: 'n', b: 'mo', s: 'reeds', m, v: .46, a: 1.4, d: len * 6.6, r: 1.4, pan: j ? .4 : -.4 })); put({ k: 'n', b: 'cb', s: 'bass', m: this.near([ch.bass], 36, 30, 43), v: .5, l: 0, a: .5, d: len * 7.4, r: 1 }); }
      if (inn >= 1 && inn < 5) line(this.air, 48 + (inn - 1) * 4 + q, (z, x) => { const g = z.d >= 1; zi(z.m, x, g ? .72 : .5, { b: g ? 'zv' : 'zn', d: z.d * len * 2, r: 1 }); if (g) zi(near(z.m - 14, 47, 62), x + .03, .42); if (g) put({ k: 'n', b: 'sv', s: 'fiddle', m: z.m, v: .42, l: 0, a: .16, sl: -.6, slt: .08, d: z.d * len, r: .5, pan: -.2, see: 'tune' }, x); }); else if (inn >= 5 && left > 4 && (q === 0 || this.u() < .4)) { const L = this.ladder(this.five, 60, 86); zi(L[Math.floor(this.r(1, L.length - 1))], this.pick([0, .5]), this.r(.3, .55), { d: len * 3, r: 1.2 }); } if (inn === 5 && q === 0) sweep('up', 0, .26); if (q === 0 && inn % 2 === 0) put({ k: 'n', b: 'dg', s: 'drum', v: .26 * (1 - .5 * k), l: .34, see: 'far' }); if (q === 2 && this.u() < .25) { const w = this.r(-.9, .9); put({ k: 'n', b: 'fb', s: 'fire', v: .06, cut: 800, pan: w, see: 'pop', who: w }); } if (left === 4) put({ k: 'n', b: 'gk', s: 'gong', m: this.near([key], 69, 64, 75), v: .4, r: 1, see: 'bell' });
    }
    // every firecracker that goes off during this beat
    if (this.lit?.length) { for (const q of this.lit) for (const [w, l] of POPS) { const z = q.t + w; if (w >= q.from && w < q.till && z >= t && z < t + len) E.push({ t: z, k: 'see', of: 'pop', v: l * q.v, who: q.pan }); } this.lit = this.lit.filter(q => q.t + 9.7 > t); }
    for (const e of E) if (e.late === undefined) delete e.late; E.sort((x, y) => x.t - y.t); return { b, t, dur: len, events: E, sec: s, k };
  }
}
