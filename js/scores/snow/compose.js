// Snowed In, the writing. A fire inside, wind outside, and a calendar with doors in it. Behind each door is one little tune: a waltz, a sleigh ride, a cradle song, a carol, or bells.
// It is found out on a celesta, a wind instrument takes it up, the strings dance to it, everything stops to listen, and then the whole orchestra has it, a key higher. After that somebody walks home through the snow.
// The tunes are written on the spot. In December, and until the sixth of January, an old one comes by now and then.
import { Page, mod, clamp, mix, ease } from '../studio/page.js';
import { chord, tune, best, rhythm } from '../studio/tune.js';
import { Composer as Orchestra } from '../ground/compose.js';
export const BANKS = ['bank', '../ground/strings', '../ground/solo', '../../../echo/choir'];

export const RIG = {
  desk: { 'hall.t': 2.9, 'hall.damp': 6200, 'hall.pre': .028, 'room.t': .55, 'room.damp': 6000, side: 1.06, glue: .3, 'glue.at': .15, tilt: .16, master: .63, 'echo.t': .42, 'echo.fb': .28 },
  rooms: { hall: 1.32, room: .44, drift: 9 },
  strips: {
    ce: { g: .56, lo: 130, hi: 15000, hall: .30, room: .26, echo: .05 }, gk: { g: .27, lo: 600, hall: .46 }, hp: { g: 1.35, lo: 60, hi: 12500, hall: .30, room: .10 }, pz: { g: .68, lo: 40, hi: 10000, hall: .18, room: .24 }, sp: { g: .66, lo: 90, hi: 13000, hall: .18, room: .22 },
    vn: { g: 1.28, lo: 190, hi: 14000, hall: .24, room: .16 }, va: { g: .88, lo: 120, hi: 13000, hall: .22, room: .26 }, vc: { g: .95, lo: 52, hi: 13000, hall: .19, room: .14 }, cb: { g: .78, lo: 30, hi: 3200, hall: .10, room: .08 }, vt: { g: .7, lo: 190, hall: .3 },
    ob: { g: 1.25, lo: 200, hi: 13000, hall: .36, room: .16 }, cl: { g: 1.38, lo: 130, hi: 12000, hall: .34, room: .16 }, fl: { g: 1.25, lo: 230, hi: 14000, hall: .38, room: .16 }, hn: { g: .60, lo: 70, hi: 4800, hall: .48, room: .18 }, sv: { g: 1.5, lo: 190, hi: 15000, hall: .32, room: .14 },
    vox: { g: .58, lo: 190, hi: 8500, hall: .60, wd: 1.25 }, tm: { g: .8, lo: 36, hi: 6500, hall: .32, room: .12 }, tb: { g: .52, lo: 180, hall: .62 }, jing: { g: .27, lo: 1500, hall: .14, room: .22 }, spark: { g: .24, lo: 1100, hall: .42 }, wb: { g: .30, lo: 240, hall: .16, room: .34 },
    in: { g: 0, lo: 90, room: .10 }, out: { g: 0, lo: 150, hi: 2600, hall: .25 }, st: { g: .55, lo: 60, room: .05 },
  },
};
export const RING = { k: 'n', b: 'ce', s: 'ce', from: 72, v: .8, r: 1.2 };

// ---- what each kind of tune goes over: a chord to the bar, or two, as [steps above the key, kind, what is in the bass]
const M = 'maj', m = 'min', D = 'dom';
const WAYS = {
  waltz: { bar: 3, bpm: [140, 156], major: [
    [[0, M], [0, 'maj7'], [2, 'm7'], [7, D], [0, M], [9, D, 1], [2, 'm7'], [7, D], [5, M], [5, 'm6'], [0, M, 7], [9, D, 1], [2, D, 6], [7, D], [0, M], [0, M]],
    [[0, M], [0, M, 11], [0, D, 10], [5, M, 9], [5, m, 8], [0, M, 7], [2, D, 6], [7, D], [0, M], [4, D, 8], [9, m], [2, D, 6], [0, M, 7], [7, D], [0, M], [0, M]],
    [[0, M], [0, M, 4], [7, D, 2], [7, D], [7, D, 5], [7, D], [0, M, 4], [0, M], [8, M], [3, M, 7], [8, M], [7, D], [0, M], [2, 'm7', 5], [7, D], [0, M]]],
  minor: [
    [[0, m], [0, m, 10], [8, M], [7, D], [0, m], [5, m, 8], [2, 'half', 5], [7, D], [3, M], [10, D, 2], [8, M, 0], [7, D, 11], [0, m], [5, m, 8], [7, D], [0, m]],
    [[0, m], [7, D, 2], [0, m, 3], [5, m], [2, 'half'], [7, D], [0, m], [7, D], [8, M], [3, M, 7], [5, m], [10, D], [3, M], [2, 'half', 5], [7, D], [0, m]]],
  P: { a: [[2, 1], [1, 1, 1], [1.5, .5, 1]], b: [[1, 1, 1], [2, .5, .5], [2, 1]], c: [[.5, .5, .5, .5, 1], [1, 1, 1], [1.5, .5, .5, .5]], d: [[2, 1], [1, 2], [1.5, .5, 1]], e: [[3], [2, -1]], f: [[1, 1, 1], [2, 1]], z: [[3]] } },
  trot: { bar: 2, bpm: [112, 122], major: [
    [[0, M], [0, M], [0, M], [0, D, 4], [5, M], [5, m, 8], [0, M, 7], [7, D], [0, M], [0, D, 10], [5, M, 9], [2, D, 6], [0, M, 7], [7, D], [0, M], [0, M]],
    [[0, M], [4, D], [9, D], [9, D, 1], [2, D], [2, D, 6], [7, D], [7, D], [0, M], [4, D, 8], [9, m], [5, 'm6', 8], [0, M, 7], [7, D], [0, M], [0, M]]],
  P: { a: [[.5, .5, .5, .5], [1, .5, .5], [.75, .25, 1]], b: [[.5, .5, 1], [.5, .5, .5, .5], [.75, .25, .5, .5]], c: [[.5, .25, .25, .5, .5], [.5, .5, .5, .5]], d: [[1, .5, .5], [.5, .5, 1], [.75, .25, 1]], e: [[1, -1], [2]], f: [[.5, .5, 1], [1, 1]], z: [[2]] } },
  cradle: { bar: 6, bpm: [146, 160], major: [
    [[0, M], [5, M, 0], [0, M], [7, D, 0], [9, m], [5, M], [2, 'm7'], [7, D], [4, m], [9, m], [5, M], [0, M, 4], [2, 'm7'], [7, D], [0, M], [0, M]],
    [[0, M], [9, 'm7'], [5, 'maj7'], [7, D], [0, M, 4], [9, 'm7'], [2, 'm7'], [7, D], [5, 'maj7'], [5, 'm6'], [0, M, 7], [9, 'm7'], [2, 'm7'], [7, D], [0, M], [0, M]]],
  P: { a: [[2, 1, 2, 1], [3, 2, 1], [2, 1, 3]], b: [[2, 1, 3], [3, 3], [2, 1, 2, 1]], c: [[2, 1, 1, 1, 1], [1, 1, 1, 2, 1]], d: [[3, 2, 1], [2, 1, 3]], e: [[6], [5, -1]], f: [[2, 1, 2, 1], [3, 3]], z: [[6]] } },
  hymn: { bar: 4, bpm: [84, 92], major: [
    [[[0, M], [7, M, 11]], [[9, m], [4, m, 7]], [[5, M], [0, M, 4]], [[2, 'm7', 5], [7, M]], [[0, M], [5, M]], [[7, D, 5], [0, M, 4]], [[2, 'm7', 5], [7, D]], [[0, M]], [[7, M], [9, m]], [[4, m], [5, M]], [[0, M, 4], [5, M]], [[2, D, 6], [7, M]], [[5, M], [4, D, 8]], [[9, m], [2, 'm7', 5]], [[0, M, 7], [7, D]], [[0, M]]]],
  minor: [
    [[[0, m], [10, M]], [[3, M], [7, m, 10]], [[8, M], [5, m, 8]], [[7, M]], [[0, m], [5, m]], [[10, M], [3, M]], [[2, 'half', 5], [7, D]], [[0, m]], [[3, M], [10, M, 2]], [[0, m], [7, m, 10]], [[8, M], [3, M, 7]], [[5, m, 8], [7, M]], [[0, m], [10, M, 2]], [[3, M], [8, M]], [[5, m], [7, D]], [[0, M]]]],
  P: { a: [[1, 1, 1, 1], [2, 1, 1], [1.5, .5, 1, 1]], b: [[1, 1, 2], [2, 2], [1, 1, 1, 1]], c: [[1, 1, 1, 1], [1.5, .5, 1, 1]], d: [[2, 1, 1], [1, 1, 1, 1]], e: [[3, -1], [4]], f: [[1, 1, 1, 1], [2, 1, 1]], z: [[4]] } },
  // four notes that go round and round, and under them the bass comes down
  bells: { bar: 3, bpm: [172, 188], minor: [
    [[0, m], [10, M], [8, 'maj7'], [7, m], [0, m], [10, M], [8, 'maj7'], [7, m], [5, m], [0, m, 3], [2, 'half'], [7, D], [0, m], [10, M], [8, 'maj7'], [0, m]],
    [[0, m], [0, m, 10], [5, m, 8], [7, 'sus4'], [0, m], [0, m, 10], [5, m, 8], [7, D], [8, M], [3, M, 7], [5, m], [0, m, 3], [2, 'half', 5], [7, D], [0, m], [0, m]]],
  P: { a: [[3], [2, 1]], b: [[3]], c: [[1, 1, 1], [2, 1]], d: [[2, 1], [3]], e: [[3]], f: [[2, 1]], z: [[3]] } },
};
const FORM = [['a', 'b', 'a', 'e', 'a', 'b', 'c', 'e', 'd', 'd', 'c', 'e', 'a', 'b', 'f', 'z'], ['a', 'a', 'b', 'e', 'a', 'a', 'c', 'e', 'd', 'c', 'd', 'e', 'a', 'a', 'f', 'z'], ['a', 'b', 'c', 'e', 'a', 'b', 'f', 'e', 'd', 'b', 'd', 'e', 'a', 'b', 'f', 'z']], TURNS = [[7, 8, 7, 3], [7, 5, 7, 3], [3, 5, 2, 3], [12, 10, 12, 7]];
// ---- tunes everybody knows, all of them older than anybody alive. Steps above the key : beats
const OLD = [
  { f: 'cradle', bar: 3, bpm: 112, cut: 12, T: '7:1.5 9:.5 7 4:3 7:1.5 9:.5 7 4:3 14:2 14 11:3 12:2 12 7:3 9:2 9 12:1.5 11:.5 9 7:1.5 9:.5 7 4:3 9:2 9 12:1.5 11:.5 9 7:1.5 9:.5 7 4:3 14:2 14 17:1.5 14:.5 11 12:3 16:3 12 7 4 7:1.5 5:.5 2 0:3 0:-3', H: '0 0 0 0 7d 7d 0 0 5 5 0 0 5 5 0 0 7d 7d 0 0 0/7 7d 0 0' },
  { f: 'waltz', bar: 3, bpm: 112, cut: 8, T: '0:.75 0:.25 0 2 4:.75 4:.25 4:1.5 4:.5 2:.5 4:.5 5 -1 2 0 -5 0:.75 0:.25 0 2 4:.75 4:.25 4:1.5 4:.5 2:.5 4:.5 5 -1 2 0 0:-.5 7:.5 7:.5 4:.5 9:1.5 7:.5 7:.5 5:.5 5:1.5 5:.5 5:.5 2:.5 7:1.5 5:.5 5:.5 4:.5 4 -5 0:.75 0:.25 0 2 4:.75 4:.25 4:1.5 4:.5 2:.5 4:.5 5 -1 2 0:2', H: '0 9d/1 2m,7d 0 0 9d/1 2m,7d 0 0/4 7d 7d/2 0 0 9d/1 2m,7d 0' },
  { f: 'trot', bar: 2, bpm: 108, cut: 8, T: '4:.5 4:.5 4 4:.5 4:.5 4 4:.5 7:.5 0:.75 2:.25 4:2 5:.5 5:.5 5:.75 5:.25 5:.5 4:.5 4:.5 4:.25 4:.25 4:.5 2:.5 2:.5 4:.5 2 7 4:.5 4:.5 4 4:.5 4:.5 4 4:.5 7:.5 0:.75 2:.25 4:2 5:.5 5:.5 5:.75 5:.25 5:.5 4:.5 4:.5 4:.25 4:.25 7:.5 7:.5 5:.5 2:.5 0:2', H: '0 0/7 0 0d/10 5/9 0/7 2d/6 7d 0 0/7 0 0d/10 5/9 0/7 7d 0' },
  { f: 'cradle', bar: 6, bpm: 158, cut: 8, minor: true, T: '3:2 5 7:1.5 9:.5 7 5:2 2 -2:1.5 0:.5 2 3:2 0 0:1.5 -1:.5 0 2:2 -1 -5:2 0 3:2 5 7:1.5 9:.5 7 5:2 2 -2:1.5 0:.5 2 3:1.5 2:.5 0 -1:1.5 -3:.5 -1 0:6 10:3 10:1.5 9:.5 7 5:2 2 -2:1.5 0:.5 2 3:2 0 0:1.5 -1:.5 0 2:2 -1 -5:3 10:3 10:1.5 9:.5 7 5:2 2 -2:1.5 0:.5 2 3:1.5 2:.5 0 -1:1.5 -3:.5 -1 0:6', H: '0m 10 0m/3 7 0m 10 0m,7d 0m 3 10/2 0m 7 3 10/2 0m,7d 0m' },
  { f: 'trot', bar: 4, bpm: 138, cut: 8, T: '0 0 0 2 0 0 -5:2 -3 -5 -3 -1 0:2 0:2 0 0 0 2 0 0 -5:2 -3 -5 -3 -1 0:2 0:2 7 5 4 2 4 2 0:2 -3 -5 -3 -1 0:2 0:2 -5 -5 -3 -1 0 0 2:2 7 5 4 2 0:2 5:2 0:4', H: '0,0/4 0,7 5,7d 5,0 0,0/4 9m,7 5,7d 5,0 0,0/4 0/7,0 5,7d 5,0 0,7d/5 0/4,7 7d/5,0/4 9m,5 0' },
  { f: 'trot', bar: 4, bpm: 152, cut: 8, T: '7:1.5 5:.5 4 2 0 2 4 0 2:.5 4:.5 5:.5 2:.5 4:1.5 2:.5 0 -1 0:2 7:1.5 5:.5 4 2 0 2 4 0 2:.5 4:.5 5:.5 2:.5 4:1.5 2:.5 0 -1 0:2 2:1.5 4:.5 5 2 4:1.5 5:.5 7 2 4:.5 6:.5 7 9:.5 11:.5 12 11 9 7:2 7:1.5 5:.5 4 2 0 2 4 0 9:.5 9:.5 9:.5 9:.5 7:1.5 5:.5 4 2 0:2', H: '0,0/4 0,0 7d,0/4 7d,0 0,0/4 0,0 7d,0/4 7d,0 7d,7d/2 0,7 7/11,7 7,7d 0,0/4 0,0/4 5,0/7 7d,0' },
  { f: 'bells', bar: 3, bpm: 180, cut: 8, minor: true, turn: [3, 2, 3, 0] },
];
const read = q => q.T && { ...q, L: q.T.split(' ').map(w => w.split(':')).map(([p, d]) => ({ p: +p, d: +(d ?? 1) })), C: q.H.split(' ').map(b => b.split(',').map(c => { const [, r, k, , l] = c.match(/^(\d+)(m|d)?(\/(\d+))?$/); return [+r, { m: 'min', d: 'dom' }[k] || 'maj', ...(l ? [+l] : [])]; })) };
const RANGE = { ce: [68, 92], gk: [84, 103], fl: [72, 93], ob: [64, 84], cl: [60, 80], vn: [67, 88], va: [55, 72], vc: [48, 67], hn: [50, 65], sv: [67, 90], oo: [60, 77], ah: [60, 77] }, NAMES = { waltz: 'A waltz', trot: 'A sleigh ride', cradle: 'A cradle song', hymn: 'A carol', bells: 'Bells' };
const season = () => { const d = new Date(), M = d.getMonth(); return M === 11 || (M === 0 && d.getDate() <= 6) ? .5 : .06; };

export class Composer extends Orchestra {
  constructor(seed = 1, { old } = {}) { super(seed); this.asked = old; }
  // ---- another door: what is behind it, in which key, and the order of things
  turn(at) {
    this.trip++; this.key = this.to ?? this.key; const luck = this.asked ?? season(), old = this.trip > 1 && this.u() < luck ? this.other('old', OLD) : null, f = old?.f || this.other('f', ['waltz', 'trot', 'cradle', 'hymn', 'waltz', 'bells']); this.song = this.write(f, old && read(old) || old); const S = this.song, up = this.pick([2, 3, 5, 2]); this.to = mod(this.key + up + this.pick([0, 5, 7, 0])); this.up = up; const half = S.cut, n = S.n, beat = 60 / S.bpm, full = n * S.bar * beat;
    this.plan = [{ name: 'drift', f: 'alone', from: 0, to: half, pace: { waltz: .80, trot: .74, cradle: .88, hymn: .86, bells: .82 }[f] }, { name: 'stir', f: 'first', from: half, to: n, pace: .93 }, { name: 'climb', f: 'dance', from: full > 34 ? half : 0, to: n, pace: 1, lift: f === 'hymn' ? 1 : f === 'cradle' && S.bar > 3 ? 1 : f === 'trot' && S.bar > 2 ? 1 : 2 }, { name: 'hold', f: 'hush', bars: S.bar > 3 ? 1 : 2, pace: .9 }, { name: 'arrive', f: 'all', from: 0, to: n, pace: .98, up }, ...(full < 26 ? [{ name: 'arrive', f: 'all', from: 0, to: n, pace: 1.0, up, again: true }] : []), { name: 'glow', f: 'home', from: n - (n % 8 ? n % 8 + 0 : S.bar > 3 ? 4 : 8), to: n, pace: .80, up }];
    for (const p of this.plan) { p.word = old && p.name !== 'drift' ? 'An old tune' : NAMES[f]; p.bars ??= p.to - p.from + (p.lift || 0) + (p.f === 'home' ? Math.max(1, Math.round(4.2 / (S.bar * beat / .8))) : 0); } this.i = 0; this.order(at);
  }
  order(at) { this.secs = this.secs.filter(s => s.at < at).slice(-5).map(s => s.end > at ? { ...s, end: at } : s); let b = at; for (const p of this.plan.slice(this.i)) { const n = p.bars * this.song.bar, q = this.secs.at(-1); if (q && q.name === p.name && q.end === b && b > at) q.end += n; else this.secs.push({ name: p.name, at: b, end: b + n, key: this.key, word: p.word }); b += n; } this.end = b; }
  next() { return 'next'; }
  leap(name, t) { this.T.length = this.b + 1; this.T[this.b] = t; this.book = []; this.vend = this.b; if (name === 'next') { this.turn(this.b); return; } let j = this.plan.findIndex((p, i) => i >= this.i && p.name === name); if (j < 0) { this.turn(this.b); j = this.plan.findIndex(p => p.name === name); } this.i = Math.max(0, j); this.order(this.b); }
  // the song itself: bars of chords and the notes of the tune, counted from the key
  write(f, old) {
    const W = WAYS[f], bar = old?.bar || W.bar, major = old ? !old.minor : !W.minor ? true : !W.major ? false : this.u() < .62, C = old?.C || this.other(f + major, W[major ? 'major' : 'minor']).map(c => Array.isArray(c[0]) ? c : [c]), H = []; C.forEach((c, i) => c.forEach((q, j) => H.push({ ...chord(this, 0, q, major || q[1] === 'maj' && i === C.length - 1), at: i * bar + j * bar / c.length, d: bar / c.length }))); const at = b => H.findLast(h => h.at <= b + .01) || H[0], S = { f, bar, major, H, n: C.length, cut: old?.cut || C.length / 2, bpm: old?.bpm || this.r(...W.bpm), old: !!old };
    if (f === 'bells') S.turn = old?.turn || this.other('turn', TURNS);
    if (old?.L) { let b = 0; S.T = []; for (const { p, d } of old.L) { if (d > 0) S.T.push({ at: b, d, m: 60 + p }); b += Math.abs(d); } }
    else { const P = Object.fromEntries(Object.entries(W.P).map(([k, L]) => [k, this.pick(L)])), top = this.r(14, 17), F = this.other('form', FORM), N = C.length * bar, L = rhythm(F, P, bar); L.at(-1).must = 60 + (this.u() < .75 || f === 'bells' ? 12 : 0); S.T = best(16, () => tune(this, L, { at, bar, key: 0, lo: 60 - 5, hi: 60 + 17, half: bar === 4 || bar === 6, free: 1, wide: 26, shape: b => { const k = b / N; return 60 + (k < .5 ? mix(5, 11, Math.sin(Math.PI * clamp(k * 2))) : k < .75 ? mix(9, top, ease((k - .5) * 4)) : mix(top - 2, 5, ease((k - .75) * 4))); } })); }
    return S;
  }
  // ---- a part begins: its chords in its key, its clock, its breath
  begin(b) {
    if (this.wait && this.i > 0 && this.plan[this.i - 1].name === 'drift' && this.plan[this.i]?.name !== 'drift') { this.i--; this.order(b); } if (this.i >= this.plan.length) this.turn(b); const p = this.plan[this.i++], S = this.song, bar = S.bar, n = p.bars * bar, key = mod(this.key + (p.up || 0)), next = this.plan[this.i];
    const put = h => ({ ...h, pcs: h.pcs.map(x => mod(x + key)), scale: h.scale.map(x => mod(x + key)), color: h.color.map(x => mod(x + key)), root: mod(h.root + key), bass: mod(h.bass + key), lead: h.lead < 0 ? -1 : mod(h.lead + key), seven: h.seven < 0 ? -1 : mod(h.seven + key) }), off = (p.from ?? 0) * bar, base = 60 + (key > 6 ? key - 12 : key);
    const V = { ...p, at: b, n, bar, key, major: S.major, S, beat: 60 / S.bpm / p.pace }; V.H = p.f === 'hush' ? [put({ ...chord(this, 0, [7, 'sus4'], S.major), at: 0, d: n })].map(h => { const k = mod(this.key + this.up); return { ...chord(this, k, [7, 'sus4'], S.major), at: 0, d: n }; }) : S.H.filter(h => h.at >= off - .01 && h.at < p.to * bar - .01).map(h => ({ ...put(h), at: h.at - off })); V.T = p.f === 'hush' ? [] : S.T.filter(t => t.at >= off - .01 && t.at < p.to * bar - .01).map(t => ({ ...t, at: t.at - off, m: t.m - 60 + base })); V.len = (p.to - p.from) * bar || n;
    // wound up on the dominant of the key that comes
    if (p.lift) { const k = mod(this.key + this.up); for (let i = 0; i < p.lift; i++) V.H.push({ ...chord(this, k, [7, i === p.lift - 1 ? 'dom' : 'sus4'], S.major), at: V.len + i * bar, d: bar }); } if (p.f === 'home') V.H.push({ ...V.H.at(-1), at: V.len, d: n - V.len });
    V.h = q => V.H.findLast(h => h.at <= q + .01) || V.H[0]; const per = V.beat, was = this.per && Math.abs(this.per / per - 1) < .5 ? this.per : per, big = next && next.name !== p.name, last = p.f === 'home', phrase = 4 * bar; this.per = per; this.T.length = b + 1;
    for (let i = 0; i < n; i++) { const w = mod(i, bar), end = Math.max(0, (Math.min(i, V.len) - (V.len - bar)) / bar), breath = Math.max(0, 1 - (phrase - mod(i, phrase)) / 1.01), lilt = S.f === 'waltz' ? [-.035, .030, .005][w] : S.f === 'cradle' ? [.03, -.01, -.02][w % 3] : 0; this.T.push(this.T[b + i] + mix(was, per, clamp((i + 1) / 3)) * (1 + lilt + (p.f === 'alone' ? .08 : p.f === 'first' ? .05 : p.f === 'home' ? .08 : .02) * breath + (last ? .38 : p.f === 'dance' ? .16 : p.f === 'alone' ? .16 : .05) * (big ? ease(end) : 0)) * this.r(.994, 1.006)); }
    this.vars = this.vars.slice(-6); this.vars.push(V); this.vend = b + n; V.dyn = () => .5; if (p.f === 'alone' || !this.lit) this.weather(V); this[p.f](V);
  }
  beat() {
    const b = this.b; if (b >= this.vend) this.begin(b); this.b++; const t = this.T[b], E = this.book.filter(q => q.b <= b).map(q => q.e), V = this.vars.at(-1), s = this.sec(b), k = (b - s.at) / (s.end - s.at), h = V.h(b - V.at); this.book = this.book.filter(q => q.b > b); if (h !== this.stood) { this.stood = h; this.now = { pcs: h.pcs, root: h.root }; } if ((b - V.at) % V.bar === 0) E.push({ t, k: 'see', of: 'chord', first: b === s.at, name: s.name });
    // the fire is loud when nobody plays, and so is the wind
    const n = s.name; this.dial(E, t, 'in.g', { drift: .20, stir: .13, climb: .07, hold: .34, arrive: .035, glow: mix(.08, .26, k) }[n], n === 'hold' ? .3 : 2); this.dial(E, t, 'out.g', { drift: .20, stir: .10, climb: .05, hold: .42, arrive: .03, glow: mix(.05, .62, ease(k)) }[n], n === 'hold' ? .5 : 2.5); E.sort((p, q) => p.t - q.t); return { b, t, dur: this.T[b + 1] - t, events: E, sec: s, k };
  }
  weather(V) { this.lit = (this.lit || 0) + 1; const now = this.T[V.at] + .01, put = e => this.book.push({ b: V.at, e: { t: now, ...e } }); for (const [b, s] of [['fire', 'in'], ['wind', 'out']]) { put({ k: 'off', id: b + (this.lit - 1), r: 2.5 }); put({ k: 'n', b, s, id: b + this.lit, keep: true, v: 1, a: this.lit > 1 ? 2.5 : 1.2, st: this.r(0, 4) }); } }

  // ---- hands. at and d are beats of the part
  cel(V, at, m, v, d = 1, see) { const q = clamp(v * V.dyn(at) * this.r(.92, 1.06), .04, 1.1); this.put(V, at, { k: 'n', b: 'ce', m, v: q ** 1.45 * 1.3, l: q, d: Math.max(.25, this.span(V, at, d)) + .25, r: .45, pan: clamp((m - 80) / 46, -.5, .5), ...(see ? { see } : {}) }, 0, .007); }
  glock(V, at, m, v) { const q = clamp(v * V.dyn(at), .04, 1.1); this.put(V, at, { k: 'n', b: 'gk', m, v: q ** 1.4, l: q, d: 1.6, r: .8, pan: .28, see: 'bell' }, 0, .005); }
  pluck(V, at, m, v, d = 2, see = 'arp') { const q = clamp(v * V.dyn(at) * this.r(.9, 1.06), .05, 1.1); this.put(V, at, { k: 'n', b: 'hp', m, v: q ** 1.6, cut: 4600 * 2 ** (q * 1.8), d: this.span(V, at, d), r: .30, pan: -.42, see }, 0, .007); }
  // plucked and bounced: short, or a waltz has a hundred strings ringing at once
  hit(V, b, at, m, v, see) { const q = clamp(v * V.dyn(at) * this.r(.9, 1.08), .05, 1.1), p = { vp: -.35, cp: .35, bp: .2, vs: -.3, as: .15, cs: .35 }[b]; this.put(V, at, { k: 'n', b, s: b[1] === 'p' ? 'pz' : 'sp', m, v: q ** 1.6, cut: 4200 * 2 ** (q * 1.9) * 1.5, pan: p, d: b === 'bp' ? .8 : .42, r: .14, ...(see ? { see } : {}) }, .004, .009); }
  noise(V, at, b, s, v, o = {}) { this.put(V, at, { k: 'n', b, s, v: clamp(v * V.dyn(at) * this.r(.85, 1.1), 0, 1.2), r: .2, ...o }, 0, .006); }
  bigbell(V, at, m, v) { this.put(V, at, { k: 'n', b: 'tb', m: this.near([mod(m)], 67, 60, 77), v: v * V.dyn(at), r: 2, pan: -.2, see: 'big' }, 0, .004); }
  gliss(V, at, d, lo, hi, v) { const L = this.ladder(V.h(at + d).scale, lo, hi); if (hi < lo) L.reverse(); L.forEach((m, i) => this.pluck(V, at + d * (i / L.length) ** .92, m, v * mix(.55, 1, i / L.length), .9, i % 3 ? 'note' : 'arp')); }
  // a tune in the octave that suits whoever has it
  who(V, w) { return this.fit(V.T, RANGE[w]); }
  // when the tune holds a note, somebody else says something small and quick
  glint(V, v = .5, w = 'cel', from = 0) { V.T.forEach((n, i) => { const long = V.bar === 6 ? 3 : V.bar === 2 ? 1.5 : 2, d = (V.T[i + 1]?.at ?? V.len) - n.at; if (n.at < from || d < long || this.u() < .22) return; const st = V.bar === 6 ? 1 : V.S.f === 'hymn' ? .5 : .5, a = n.at + (V.bar === 6 ? 1 : .5), k = Math.min(6, Math.floor((d - (a - n.at) - .01) / st) + 1), h = V.h(a), L = this.ladder(this.u() < .5 ? h.pcs : h.scale, 79, 100), up = this.u() < .5; let j = L.indexOf(this.near(h.pcs, up ? n.m + 12 : n.m + 19, 79, 98)); if (j < 0) j = 3; for (let q = 0; q < k; q++) { const m = L[clamp(j + (up ? q : -q), 0, L.length - 1)]; this[w](V, a + q * st, m, v * mix(1, .75, q / 6), st * 1.4, 'bell'); } }); }

  // ---- what goes on underneath, for each kind of tune. lv: 0 quiet to 1 full
  under(V, by, lv = .5) {
    const f = V.S.f, bar = V.bar, H = V.H, end = V.len + (V.lift || 0) * bar, B = this.bass(H, 36, 52, 43); let prev; H.forEach((h, i) => {
      const at = h.at, d = Math.min(h.d, end - at), lo = B[i], mid = prev = this.lay({ ...h, color: h.color }, 3, 55, 71, 66, prev), fifth = this.near(h.pcs.filter(p => p !== mod(lo)), lo + (this.u() < .6 ? 7 : -5), 33, 55); if (d <= 0) return;
      const low = (a, m, v) => { if (by.harp) this.pluck(V, a, m, v * .9, 1.6, 'bass'); if (by.pizz) { this.hit(V, 'cp', a, m, v * .85); if (lv > .4) this.hit(V, 'bp', a, m > 45 ? m - 12 : m, v * .8, 'bass'); } if (by.cel) this.cel(V, a, m + 24, v * .62, 1.4); }, high = (a, v, k = 3) => { for (const [j, m] of mid.slice(3 - k).entries()) { if (by.harp) this.pluck(V, a + j * .012, m + (by.cel ? 0 : 0), v * .62, .8, 'note'); if (by.pizz) this.hit(V, m > 62 ? 'vp' : 'cp', a, m, v * .55, j === 1 ? 'arp' : undefined); if (by.bow) this.hit(V, m > 62 ? 'vs' : 'as', a, m, v * .62, j === 1 ? 'arp' : undefined); if (by.cel) this.cel(V, a + j * .01, m + 12, v * .42, .8); } };
      if (f === 'waltz') { for (let a = 0; a < d - .01; a += 3) { low(at + a, (i + a / 3) % 2 && h.d >= 3 && H[i - 1]?.root === h.root ? fifth : lo, .95); if (d >= 3) { high(at + a + 1, .80); high(at + a + 2, .66); } else if (d > 1.5) high(at + a + 1, .7); } }
      else if (f === 'trot') { for (let a = 0; a < d - .01; a++) { low(at + a, a % 2 ? fifth : lo, a % 2 ? .75 : .95); high(at + a + .5, .68); } }
      else if (f === 'cradle') { const L = [lo, ...this.ladder(h.pcs, lo + 7, 76)].slice(0, 6), pat = bar === 3 ? [0, 2, 3] : [0, 2, 3, 4, 3, 2]; for (let a = 0; a < d - .01; a++) { const m = L[pat[a % pat.length]] ?? L.at(-1); if (by.harp || by.pizz) this.pluck(V, at + a, m, a % 3 ? .55 : .85, a % 3 ? 2 : 3, a % 3 ? 'arp' : 'bass'); if (by.cel) this.cel(V, at + a, m + 24 > 90 ? m + 12 : m + 24, a % 3 ? .30 : .46, 1.6); if (by.pizz && a % 3 === 0) this.hit(V, 'bp', at + a, a ? fifth : lo, .7, a ? undefined : 'bass'); } }
      else if (f === 'hymn') { if (by.harp || by.pizz) { const L = [lo, ...this.ladder(h.pcs, lo + 5, 79)]; for (let a = 0; a < d - .01; a += .5) this.pluck(V, at + a, L[Math.min(L.length - 1, [0, 2, 3, 4, 5, 4, 3, 2][(a * 2) % 8])], a % 2 ? .46 : .7, 1.6, a % 1 ? 'arp' : 'note'); } if (by.cel) { this.cel(V, at, lo + 24, .5, d); for (const m of mid) this.cel(V, at + .02, m + 12, .34, d); } }
      else { const R = [[0, 1], [1, .5], [1.5, .5], [2, 1]]; for (let a = 0; a < d - .01; a += 3) { R.forEach(([x, l], j) => { const m = 72 + mod(V.key) - (V.key > 6 ? 12 : 0) + V.S.turn[j]; const n = m; this.cel(V, at + a + x, n, j === 0 ? .70 : .52, l, j ? 'bell' : 'arp'); if (by.harp) this.pluck(V, at + a + x, n - 12, j ? .42 : .6, l, 'note'); if (by.bow) this.hit(V, 'vs', at + a + x, n, j ? .5 : .75); }); low(at + a, lo, .85); } }
    });
  }
  // everybody holds the chord: three or four of them, led like singers
  hold_(V, v, who, top = () => 69, R = [[50, 62], [55, 67], [60, 74]], cap = V.len + (V.lift || 0) * V.bar) { const H = V.H.filter(h => h.at < cap - .01), B = this.bass(H, 36, 50, 42), P = this.parts(H, B, R, top); who.forEach((w, k) => { const L = []; H.forEach((h, i) => { const m = w === 'cb' ? (B[i] > 44 ? B[i] - 12 : B[i]) : w === 'bass' ? B[i] : P[i][k], p = L.at(-1), d = Math.min(h.d, cap - h.at); if (p && p.m === m && p.d < V.bar * 2 && p.at + p.d >= h.at - .01) p.d += d; else L.push({ at: h.at, d, m }); }); const b = w === 'bass' ? 'vc' : w; if (b === 'oo' || b === 'ah') L.forEach(n => this.sing(V, n.at, n.d, n.m, v, b, (k - 1) * .4)); else this.bow(V, b, L, { v, pan: { vn: -.35, va: .1, vc: .35, cb: .3, hn: -.25, cl: .2 }[b] ?? 0, swell: 1.2 }); }); return P; }
  sing(V, at, d, m, v, b = 'oo', pan = 0) { const q = clamp(v * V.dyn(at + d / 2), .05, 1.1), s = this.span(V, at, d); this.put(V, at, { k: 'n', b, s: 'vox', m, v: q ** 1.4, a: Math.min(.30, s * .3), d: s, r: .55, pan, see: 'choir' }, .06, .02); }
  jingle(V, from, to, v, each) { for (let a = from; a < to - .01; a += each) { const w = mod(a + .001, V.bar); this.noise(V, a, 'sb', 'jing', v * (w < .01 ? 1 : V.bar === 4 && Math.abs(w - 2) < .01 ? .85 : mod(a + .001, 1) < .01 ? .62 : .40), { see: 'jing', pan: .3, d: .5 }); } }

  // ---- the parts. Somebody finds the tune on a celesta
  alone(V) { V.dyn = b => mix(.62, .74, Math.sin(Math.PI * clamp(b / V.len))); for (const n of this.who(V, 'ce')) this.cel(V, n.at, n.m, n.d < .6 ? .78 : .92, n.d, 'tune'); this.under(V, { cel: true }, .2); if (this.u() < .7) this.noise(V, 0, 'mt', 'spark', .55, { pan: -.4, d: 4 }); const H = V.H.at(-1), top = this.ladder(H.pcs, 84, 103); if (V.S.f !== 'bells') top.slice(0, 4).forEach((m, i) => this.cel(V, V.len - V.bar * .5 + i * .25 * (V.bar > 3 ? 2 : 1), m, .4 - .05 * i, 1.5, 'bell')); }
  // a wind instrument takes it up, over a harp and plucked strings
  first(V) { V.dyn = b => mix(.58, .72, b / V.len); const w = this.other('wind', ['ob', 'cl', 'fl', 'sv']); V.by = w; this.bow(V, w, this.who(V, w), { v: 1.0, see: 'tune', pan: { ob: .1, cl: .2, fl: -.1, sv: -.25 }[w] }); this.under(V, { harp: true, pizz: V.S.f !== 'hymn' }, .3); if (V.S.f !== 'bells') this.glint(V, .62); this.hold_(V, .42, ['vc', 'va', 'vn'], () => 67); if (V.S.f === 'trot') this.jingle(V, 0, V.len, .5, .5); }
  // the strings dance to it, and wind themselves up
  dance(V) {
    const end = V.len + V.lift * V.bar, f = V.S.f; V.dyn = b => mix(.62, .80, b / V.len) + (b > V.len ? .18 * (b - V.len) / (end - V.len) : 0); this.bow(V, 'vn', this.who(V, 'vn'), { v: 1.0, see: 'tune', pan: -.3 }); if (f !== 'hymn') this.under(V, { pizz: true, harp: f === 'cradle' }, .6); else this.under(V, { harp: true }, .5); this.hold_(V, .56, ['bass', 'va', 'cl'], () => 64, [[48, 60], [52, 65], [55, 70]]); this.hold_(V, .55, ['cb'], () => 64); this.glint(V, .50); this.jingle(V, f === 'trot' ? 0 : V.len / 2, end, f === 'trot' ? .8 : .55, f === 'trot' ? .5 : f === 'cradle' && V.bar === 6 ? 3 : 1);
    if (f === 'trot') for (let a = 0; a < V.len; a++) { this.noise(V, a, 'wb', 'wb', .5, { m: undefined, pan: .5 }); if (a % 2) this.noise(V, a + .5, 'wb', 'wb', .32, { tr: 3, pan: .5 }); }
    // up the scale to the door
    const d = V.lift * V.bar, L = this.ladder(V.h(end - .1).scale, 67, 91), k = Math.round(d * (V.bar === 6 ? 1 : 2)); for (let i = 0; i < k; i++) { const m = L[Math.min(L.length - 1, Math.round(i / (k - 1) * (L.length - 2)))]; this.hit(V, 'vs', V.len + i * d / k, m, .9, 'arp'); this.cel(V, V.len + i * d / k, m + 12, .62, .5, 'bell'); } this.put(V, V.len, { k: 'n', b: 'tr', s: 'tm', m: this.near([mod(this.key + this.up + 7)], 50, 45, 55), v: .5, a: this.span(V, V.len, d) * .9, d: this.span(V, V.len, d), r: .25, see: 'roll' }); this.gliss(V, end - Math.min(d * .5, 2), Math.min(d * .5, 2), 52, 93, .8); this.noise(V, end - Math.min(d, 3), 'mt', 'spark', .9, { d: 3 }); this.noise(V, V.len, 'sk', 'jing', .8, { d: this.span(V, V.len, d), a: .5 });
  }
  // everything stops. One note, very high, and what is going on outside
  hush(V) { V.dyn = () => .6; const L = this.ladder(V.H[0].pcs, 84, 102), a = V.n * .36; this.cel(V, a, L.at(-1), .72, 4, 'bell'); this.cel(V, V.n * .62, L.at(-2), .5, 3, 'bell'); this.cel(V, V.n * .82, L.at(-3), .42, 3, 'bell'); }
  // the whole orchestra has it, a key higher
  all(V) {
    const f = V.S.f, bar = V.bar, n = V.len; V.dyn = b => (V.again ? .92 : .86) + .08 * Math.sin(Math.PI * clamp(b / n)); const T = this.who(V, 'vn'), hi = T.map(q => ({ ...q, m: q.m + 12 })).every(q => q.m <= 96) && V.again; this.bow(V, 'vn', hi ? T.map(q => ({ ...q, m: q.m + 12 })) : T, { v: 1.05, see: 'tune', pan: -.3 }); this.bow(V, hi ? 'vn' : 'va', hi ? T : T.map(q => ({ ...q, m: q.m - 12 })), { v: .82, pan: hi ? -.1 : .1 }); this.bow(V, 'fl', this.fit(V.T.map(q => ({ ...q, m: q.m + 12 })), RANGE.fl), { v: .72, pan: -.05 });
    for (const q of this.fit(V.T, RANGE.gk)) if (q.d >= 1 || mod(q.at, 1) < .01) this.glock(V, q.at, q.m, q.d >= 1 ? .75 : .5); this.under(V, { pizz: true, bow: f !== 'hymn', harp: f === 'cradle' || f === 'hymn' }, 1); this.hold_(V, .62, ['bass', 'hn', 'cl'], () => 64, [[48, 60], [50, 63], [55, 70]]); this.hold_(V, .80, ['cb'], () => 64); this.hold_(V, .60, ['ah', 'ah', 'ah'], () => 71, [[55, 65], [60, 70], [64, 77]]);
    // a horn that has something of its own to say: the notes that belong to the chord and are not in the tune, as slowly as it can
    let p = 57; const C = V.H.filter(h => h.d >= bar * .9).map(h => { const now = V.T.findLast(q => q.at <= h.at + .01), m = this.near(h.pcs.filter(x => x !== mod(now?.m ?? 0) && x !== h.bass).concat(h.color[0]), p + (this.u() < .5 ? 1 : -1), 53, 67); p = m; return { at: h.at, d: h.d, m }; }); if (C.length > 3) this.bow(V, 'hn', C, { v: .85, pan: .3, see: 'horn' });
    this.jingle(V, 0, n, .95, f === 'trot' ? .5 : f === 'cradle' && bar === 6 ? 1.5 : 1); for (let i = 0; i < n / bar; i++) { const h = V.h(i * bar), four = i % 4 === 0; if (four) this.bigbell(V, i * bar, h.pcs[1] ?? h.root, i ? .8 : 1); if (i % 2 === 0) this.drum(V, i * bar, h.root, four ? .85 : .5, four ? 'far' : undefined); if (i % 4 === 3) this.gliss(V, (i + 1) * bar - Math.min(bar, 2) * .75, Math.min(bar, 2) * .75, 58, 91, .62); if (i % 2) this.noise(V, i * bar + (bar === 3 ? 2 : bar / 2), 'tg', 'spark', .6, { d: 1.6, pan: .4 }); }
    // and the celesta runs up and down through all of it
    if (f !== 'bells') for (const h of V.H) { const L = this.ladder(h.pcs, 79, 103), st = bar === 6 ? 1 : .5, k = Math.round(h.d / st); for (let i = 0; i < k; i++) { const j = k < 3 ? i : Math.round((1 - Math.abs(1 - 2 * i / k)) * Math.min(L.length - 1, 5)) + (h.at % (2 * bar) ? 1 : 0); this.cel(V, h.at + i * st, L[Math.min(L.length - 1, j)], .40, st, i % 2 ? 'note' : 'bell'); } } if (V.f && !V.again) this.noise(V, 0, 'mt', 'spark', .8, { d: 4 });
  }
  // the last of it, sung; and then the steps of somebody who goes home
  home(V) {
    V.dyn = b => mix(.66, .42, clamp(b / V.len)); const T = this.who(V, 'oo'), H = V.H.filter(h => h.at < V.len - .01), P = this.parts(H, this.bass(H, 43, 55, 48), [[52, 62], [57, 67]], () => 63); T.forEach(n => this.sing(V, n.at, n.d, n.m, 1.25, 'oo', .1)); H.forEach((h, i) => P[i].forEach((m, k) => this.sing(V, h.at, h.d, m, .85, 'oo', k ? .5 : -.5))); this.hold_(V, .40, ['vc', 'va', 'vn'], () => 66, undefined, V.len); this.under(V, { harp: true }, .2); this.glint(V, .72); const h = V.H.at(-1), L = this.ladder(h.pcs, 60, 100); L.forEach((m, i) => this.pluck(V, V.len - V.bar + .2 + i * .22, m, mix(.6, .3, i / L.length), 3)); this.cel(V, V.len + V.bar * .25, L.at(-1), .6, 4, 'bell');
    const from = this.time(V.at + V.len) - V.bar * V.beat * .3, end = this.T[V.at + V.n], n = Math.floor((end - from) / .62); for (let i = 0; i < n; i++) { const t = from + i * .62 + this.r(-.03, .03); let b = V.at; while (b < V.at + V.n - 1 && this.T[b + 1] <= t) b++; this.book.push({ b, e: { t, k: 'n', b: 'st', s: 'st', v: mix(.75, .28, i / n), pan: mix(-.5, .8, i / n), r: .1, cut: mix(6500, 2200, i / n), see: 'step' } }); }
  }
}
