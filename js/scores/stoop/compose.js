// Stoop, the writing. Somebody has a crate of old records, a sampler and a good drum kit, and sits outside with it all evening.
// For every beat it first writes the record: four bars of a slow soul tune that never was. Then it cuts that up, puts drums and an upright bass under it, and lets somebody blow over the top. After a few minutes the next record goes on.
import { Page, mod, clamp, mix, ease } from '../studio/page.js';
export const BANKS = ['bank'];

export const RIG = {
  desk: { 'hall.t': 1.9, 'hall.damp': 4200, 'hall.pre': .03, 'room.t': .55, 'room.damp': 5200, 'echo.t': .5, 'echo.fb': .36, 'echo.hi': 2600, 'echo.lo': 320, 'echo.hall': .2, glue: .5, 'glue.at': .16, hiss: .001, master: .74, side: 1.2 },
  rooms: { hall: .72, room: .30, drift: 9 },
  strips: {
    rec: { g: .54, lo: 170, hi: 4200, drv: 1.1, wd: 1.1, wow: 7, room: .14, hall: .08, duck: .34, old: 26040 }, kick: { g: 1.04, lo: 28, room: .05, old: 26040 }, snare: { g: .98, room: .26, hall: .06, old: 26040 }, hats: { g: .40, lo: 300, hi: 10500, room: .16, wd: 1.2 },
    bass: { g: .66, lo: 30, hi: 1500, drv: .9, wd: .2, duck: .18 }, sub: { g: .52, hi: 220, wd: 0, duck: .30 }, horn: { g: .56, lo: 150, hi: 6500, room: .16, hall: .20, echo: .22 }, wax: { g: .5, lo: 220, hi: 5200, drv: 1.2, room: .12, echo: .22 }, bed: { g: .22, lo: 200, hi: 4200, hall: .22, wd: 1.3, wow: 4 },
  },
  syn: { sub: { osc: [['sine', 0, 1, 0], ['tri', 0, .25, 0]], a: .008, d: .5, s: .75, r: .07, cut: 380, key: .2, env: 1, fd: .12, g: .42 } },
};
export const RING = { b: 'rh', s: 'horn', from: 72, v: .5, r: .5, l: .4 };

// four bars of harmony. Steps above the key, kind of chord
const TUNES = [
  [[2, 'm9'], [7, 'dom13'], [0, 'maj9'], [9, 'm9']], [[0, 'm9'], [5, 'm9'], [10, 'dom9'], [3, 'maj9']], [[0, 'm9'], [8, 'maj7'], [5, 'm9'], [7, 'alt']], [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj9']], [[0, 'm11'], [3, 'maj9'], [2, 'half'], [7, 'alt']],
  [[5, 'maj7'], [7, 'sus9'], [4, 'm7'], [9, 'm9']], [[2, 'm9'], [1, 'maj7'], [0, 'maj9'], [0, 'six9']], [[0, 'm9'], [10, 'add9'], [8, 'maj9'], [7, 'sus9']], [[0, 'm9'], [0, 'm9'], [5, 'dom9'], [5, 'dom9']], [[8, 'maj9'], [7, 'm7'], [5, 'm9'], [3, 'maj9']], [[0, 'maj9'], [4, 'm7'], [5, 'maj9'], [5, 'm6']], [[9, 'm9'], [2, 'dom9'], [0, 'maj9'], [5, 'maj9']],
];
const MODES = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10], [0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 6, 7, 9, 11], [0, 2, 3, 5, 7, 8, 11], [0, 1, 3, 4, 6, 8, 10]];
// how a hand comps over a bar: [beat, how long]
const COMP = [[[0, 1.4], [1.5, .9], [3, .8]], [[0, 2.3], [2.5, 1.3]], [[0, .8], [1.5, 1.8], [3.5, .45]], [[0, 3.7]], [[.5, 1.1], [2, .9], [3, .8]], [[0, 1.6], [2.5, .4], [3, .9]]];
// how a bar of the record is cut up: [where the piece comes from, how long], in beats
const CUTS = [[[0, 4]], [[0, 1.5], [0, 1.5], [3, 1]], [[0, 1], [1.5, .5], [0, 1.5], [2.5, 1]], [[0, 2.5], [0, .5], [2, 1]], [[0, .75], [0, .75], [0, 1.5], [3, 1]], [[0, 2], [0, 1], [3.5, .5], [3.5, .5]], [[0, 3], [1.5, .5], [1.5, .5]], [[2, 1], [0, 2], [3, 1]], [[0, 1.5], [2.5, .5], [0, 1], [1.5, 1]]];
const KICKS = [['x......x..x.....', 'x......x..x..x..'], ['x.....x...x.....', 'x..x..x...x.....'], ['x..x......x.....', 'x..x....x.....x.'], ['x.x.......xx....', 'x.x...x...x.....'], ['x......x.xx.....', 'x......x..x.....'], ['x.........x..x..', 'x.....x...x..x..'], ['x..x......xx....', 'x......x..x..x..'], ['x.....xx..x.....', 'x.....x...x...x.']];
const HATS = [['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.x.'], ['x.x.x.xxx.x.x.x.', 'x.x.x.x.x.xxx.o.'], ['x.x.x.x.x.x.x.o.', 'x.xxx.x.x.x.x.o.'], ['..x...x...x...x.', '..x...x...x...x.'], ['x.xxx.x.x.xxx.x.', 'x.xxx.x.x.x.xxo.']];
const LICKS = [[[.5, .4], [1, .9], [2, .4], [2.5, 1.2]], [[0, .4], [.5, .4], [1, 1.4], [3, .9]], [[1.5, .4], [2, .4], [2.5, 1.4]], [[0, 1.4], [1.5, .4], [2, .9], [3.5, .5]], [[.5, .4], [1, .4], [1.5, .4], [2, 1.9]], [[0, 2.6]], [[1, .25], [1.25, .25], [1.5, 1.4], [3, .8]]];
const RECORDS = [
  { word: 'Electric piano', comp: 'rh', line: 'vb', lo: 53, hi: 74, up: [70, 86], g: 1 }, { word: 'Strings', comp: 'rh', line: 'fl', lo: 50, hi: 69, up: [74, 90], strings: true, g: .9 }, { word: 'An old upright', comp: 'up', line: 'up', lo: 48, hi: 69, up: [68, 82], g: 1 },
  { word: 'Vibraphone', comp: 'vb', line: 'fl', lo: 57, hi: 76, up: [74, 89], g: 1.1 }, { word: 'Harp and voices', comp: 'rh', line: 'vx', lo: 50, hi: 68, up: [62, 72], harp: true, strings: true, g: .85 },
];
const at16 = s => [...s].map((c, i) => [c, i]).filter(([c]) => c !== '.');

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.end = 0; this.low = Math.floor(this.u() * 12); this.start(0, quick); }
  // ---- another record. What is on it, how it is cut, what goes under it, and in which order things come in
  start(at, quick, from = 'drift') {
    this.low = mod(this.low + (at ? this.pick([1, 2, 3, 4, 5, 7, 8, 10, 11]) : 0)); this.trip++; this.bpm = this.any([[this.r(84, 93), 5], [this.r(74, 81), 3], [this.r(93, 97), 1]]); this.spb = 60 / this.bpm; this.swing = this.any([[this.r(.55, .60), 5], [this.r(.60, .64), 3], [.52, 1]]); this.lag = this.r(.004, .015); this.kit = this.pick(['A', 'B']);
    const P = this.other('tune', TUNES), R = this.other('record', RECORDS), key = this.low; this.R = R; this.chords = P.map(c => this.spell(key, c)); this.key = key; this.scales = this.chords.map(c => { const fit = MODES.map(M => M.map(x => mod(x + key))).find(S => c.pcs.every(p => S.includes(p))) || MODES.map(M => M.map(x => mod(x + c.root))).find(S => c.pcs.every(p => S.includes(p))) || c.pcs; return fit; });
    this.press(); const cut = () => this.mixed(CUTS.slice(1)).slice(0, 2); this.cuts = { drift: [CUTS[0], CUTS[0]], climb: this.u() < .25 ? [CUTS[0], CUTS[0]] : cut(), arrive: this.u() < .4 ? [CUTS[0], CUTS[0]] : cut() }; this.kick = this.other('kick', KICKS); this.hat = this.other('hat', HATS); this.ghost = [7, 9, 15, 1, 14].filter(() => this.u() < .42); this.horn = this.other('horn', ['mt', 'sx', 'mt', 'fl', 'sx']); this.lick();
    const n = quick ? { drift: 2, stir: 2, climb: 12, hold: 1, arrive: 12, glow: 6 } : { drift: 4, stir: 4, climb: this.pick([12, 16]), hold: 1, arrive: this.pick([12, 16]), glow: this.pick([4, 6, 8]) }; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow']; for (const name of all.slice(all.indexOf(from))) { const s = { name, at: b, end: b + n[name] * 4, key, word: name === 'arrive' ? { mt: 'Muted trumpet', sx: 'Saxophone', fl: 'Flute' }[this.horn] : R.word }; this.secs.push(s); b = s.end; } this.end = b; this.zero = at; this.brake = 0; this.fresh = at;
  }
  // the record itself: a hand comping, somebody with a tune, maybe strings. Two times through with small differences, eight bars in all
  press() {
    const N = [], R = this.R, c = this.other('comp', COMP), c2 = this.pick(COMP); let prev = null, tune = (R.up[0] + R.up[1]) / 2; const riff = [this.pick(LICKS), this.pick(LICKS), null, this.pick(LICKS)], put = (t, d, m, b, v, o = {}) => N.push({ t, d, m, b, v, ...o });
    for (let bar = 0; bar < 8; bar++) {
      const ch = this.chords[bar % 4], S = this.scales[bar % 4], t = bar * 4, second = bar >= 4, V = this.lay(ch, 4, R.lo, R.hi, R.hi - 5, prev); prev = V; const root = this.near([ch.bass], 41, 34, 46); (second && bar % 2 ? c2 : c).forEach(([x, d], i) => { V.forEach((m, j) => put(t + x + j * (R.comp === 'up' ? .035 : .016) * this.r(.6, 1.4), d, m, R.comp, (i ? .50 : .66) * this.r(.85, 1.1) * R.g, { pan: (j - 1.5) * .34 })); if (!i || this.u() < .3) put(t + x, d, root + 12, R.comp, .5 * R.g); });
      if (R.strings) { const W = this.lay(this.upper(ch), 3, 60, 79, 74 + (second ? 3 : 0), this.vn); this.vn = W; W.forEach((m, j) => put(t, 3.95, m, 'vn', .34 + .06 * j, { a: .16, pan: .5 - .3 * j })); put(t, 3.95, this.near(this.upper(ch).pcs, 53, 48, 59), 'va', .36, { a: .16, pan: -.5 }); }
      if (R.harp && bar % 2 === 0) this.ladder(ch.pcs, 53, 84).slice(0, 9).forEach((m, j) => put(t + j * .11, 2, m, 'hp', .42 - .02 * j, { pan: -.4 + j * .1 }));
      const L = riff[bar % 4]; if (L) for (const [x, d] of L) { const on = x % 1 === 0, want = tune + this.pick([-4, -3, -2, 2, 3, 4]), m = this.near(on ? this.upper(ch).pcs : S, clamp(want, R.up[0], R.up[1]), R.up[0], R.up[1]); tune = m; put(t + x, d, m, R.line, .52 * this.r(.85, 1.1), { see: 'arp', a: R.line === 'fl' || R.line === 'vx' ? .02 : .001 }); }
    } this.side = N.sort((a, b) => a.t - b.t);
  }
  // what the horn plays: a call and an answer, kept for as long as the record is on
  lick() { const [lo, hi] = { mt: [60, 79], sx: [51, 72], fl: [72, 89] }[this.horn], A = this.pick(LICKS), B = this.pick(LICKS.filter(l => l !== A)), C = this.pick(LICKS), N = []; let m = (lo + hi) / 2 + 2; [A, B, A, C].forEach((L, bar) => { const ch = this.chords[bar], S = this.scales[bar].filter(p => ch.pcs.includes(p) || this.u() < .8), top = bar === 2 ? hi : hi - 3; L.forEach(([x, d], i) => { const last = i === L.length - 1, want = m + (bar === 2 ? 1.5 : 0) + this.pick([-5, -3, -2, 2, 3, 5]); m = this.near(last || x % 1 === 0 ? this.upper(ch).pcs : S, clamp(want, lo, top), lo, hi); N.push({ t: bar * 4 + x, d: d * .95, m, v: (last ? .72 : .62) * this.r(.9, 1.1), sl: this.u() < .45 ? -this.r(.6, 1.6) : 0 }); }); }); this.call = N; }

  // Leave the plan. To the next record: the one that is on is stopped by hand
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; if (name === 'flip') { this.start(this.b, true, 'drift'); this.brake = 2; this.shift(2); return; } const s = this.sec(this.b); if (name === s.name) return; const i = this.secs.findIndex(q => q.at > this.b && q.name === name); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: this.b } : q); if (i < 0) { this.start(this.b, true, name); return; }
    const cut = this.secs[i].at - this.b; this.secs = [...this.secs.filter(q => q.at < this.b), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut; const off = mod(this.b - this.zero, 4); if (off) this.zero = this.b;
  }
  shift(n) { this.secs = this.secs.map(s => s.at >= this.b ? { ...s, at: s.at + n, end: s.end + n } : s.end >= this.b ? { ...s, end: this.b + n } : s); this.end += n; this.zero += n; this.fresh += n; }
  next() { return 'flip'; }
  // sixteenths don't fall evenly: every second one leans on the next
  sw(x) { const e = Math.floor(x * 2 + 1e-6), f = x * 2 - e, s = this.swing; return (e + (f < .5 ? f * 2 * s : s + (f - .5) * 2 * (1 - s))) / 2; }

  beat() {
    const b0 = this.b, t0 = this.T[b0], E = []; if (this.brake > 0) return this.stop(E, b0, t0);
    if (b0 >= this.end) { if (this.wait) { const s = this.secs.at(-1); s.end = this.end = b0 + 16; } else { this.start(b0, false); this.brake = 2; this.shift(2); return this.stop(E, b0, t0); } }
    const b = this.b++, s = this.sec(b), n = s.name, spb = this.spb, t = t0, inb = (b - this.zero) % 4, bar = Math.floor((b - this.zero) / 4), inn = Math.floor((b - s.at) / 4), k = (b - s.at) / (s.end - s.at), left = s.end - b, D = (p, v, d = spb, x) => this.dial(E, t, p, v, d, x); if (this.T.length <= this.b) this.T.push(t + spb); const at = (x, late = 0) => t + (this.sw(inb + x) - inb) * spb + late, u = this.u;
    this.now = this.chords[bar % 4]; if (b === this.fresh) { this.last = {}; D('echo.t', spb * .75, .02); E.push({ t, k: 'see', of: 'chord', first: true, name: n }, { t, k: 'n', b: 'rh', s: 'wax', m: 90, v: .0001 }); }
    if (b === s.at) { E.push({ t, k: 'see', of: 'chord', first: n === 'arrive', name: n }); if (n === 'arrive') { E.push({ t, k: 'n', b: 'cr', s: 'hats', v: 1.1 }); } }
    // ---- the record: through a wall at first, then somebody opens the window
    const open = { drift: 900, stir: mix(1000, 4200, ease(k)), climb: 4300, hold: 1500, arrive: 5400, glow: mix(4200, 900, ease(k)) }[n]; D('rec.hi', open, b === s.at && n !== 'glow' ? .15 : spb, true); D('dust', n === 'drift' || n === 'glow' ? .9 : .5, 1); D('rec.g', n === 'drift' || n === 'glow' ? .80 : n === 'stir' ? .66 : n === 'arrive' ? .46 : .54, .2); D('rec.lo', n === 'drift' || n === 'glow' ? 120 : 190, .4, true); D('rec.spin', 1, .02); 
    const drop = n === 'hold', cut = drop ? null : (this.cuts[n === 'stir' ? 'drift' : n === 'glow' ? 'climb' : n] || this.cuts.climb)[bar % 2], src = (bar % 8) * 4; if (cut) { let x = 0; for (const [from, len] of cut) { if (x >= inb && x < inb + 1) this.piece(E, src + from, len, at(x - inb), n); x += len; } } else if (inb === 0) this.piece(E, src, 1.5, t, n);
    // ---- drums. The kick and the snare belong to a person: a little late, a little different every time
    const drums = n === 'climb' || n === 'arrive', fill = drums && left <= 4 && inb >= 2, pat = this.kick[bar % 2], hats = this.hat[bar % 2], K = this.kit; if (drums || (n === 'stir' && inn >= 1)) for (let i = 0; i < 4; i++) {
      const q = inb * 4 + i, x = i / 4, h = hats[q]; if (drums) { if (pat[q] === 'x' && !(fill && q > 12)) { const v = (q === 0 ? 1 : .88) * this.r(.93, 1); E.push({ t: at(x, this.r(-.003, .005)), k: 'n', b: 'k' + K, s: 'kick', v, l: v > .92 ? 1 : .7, see: 'far' }, { t: at(x), k: 'duck', v: .8, d: .22 }); }
        if (q === 4 || q === 12) E.push({ t: at(x, this.lag + this.r(0, .005)), k: 'n', b: 's' + K, s: 'snare', v: this.r(.94, 1), l: 1, see: 'snap' }); else if (this.ghost.includes(q) && u() < .72) E.push({ t: at(x, this.lag * .5 + this.r(-.004, .006)), k: 'n', b: 'g' + K, s: 'snare', v: this.r(.16, .32) }); if (fill && (q === 14 || q === 15 || (q === 11 && u() < .5))) E.push({ t: at(x), k: 'n', b: 's' + K, s: 'snare', v: .5 + .12 * (q - 11), l: .6, see: 'snap' }); }
      if (h !== '.' && !(n === 'stir' && q % 4 !== 2 && q % 4 !== 0)) { const acc = q % 4 === 0 ? .9 : q % 4 === 2 ? .66 : .42; if (h === 'o') E.push({ t: at(x, this.r(-.003, .004)), k: 'n', b: 'o' + K, s: 'hats', v: .62 * this.r(.9, 1.1), ch: 'hat', r: .05, pan: -.28 }); else E.push({ t: at(x, this.r(-.004, .006)), k: 'n', b: 'h' + K, s: 'hats', v: acc * this.r(.8, 1.1) * (n === 'stir' ? .7 : 1), l: acc, ch: 'hat', r: .03, pan: -.28 }); }
      if (n === 'arrive' && q % 4 === 0 && this.R.word !== 'Strings') E.push({ t: at(x, this.r(-.003, .005)), k: 'n', b: 'rd', s: 'hats', v: .34 * this.r(.8, 1.1), pan: .4 });
    }
    // ---- the bass keeps to the kick, and walks into the next chord
    if (drums || (n === 'glow' && k < .6) || (n === 'stir' && inn >= 1 && inb === 0)) this.low_(E, at, inb, bar, n);
    if (n === 'arrive') { this.blow(E, at, inb, inn, s); if (inn >= 4) this.warm(E, t, inb, bar, spb); } if (n === 'climb' && inn >= 8) this.warm(E, t, inb, bar, spb, .7);
    // ---- everything stops but the hands on the record
    if (drop) this.scratch(E, t, inb, spb); if (n === 'climb' && inn === 0 && inb === 0) E.push({ t, k: 'n', b: 'cr', s: 'hats', v: .7 });
    E.sort((p, q) => p.t - q.t); return { b, t, dur: spb, events: E, sec: s, k };
  }
  // a piece of the record, from one place to another: whatever was sounding there sounds here, cut off just as roughly
  piece(E, from, len, t, n) { const spb = this.spb; for (const q of this.side) { let a = q.t - from, late = 0; if (q.t + q.d <= from || q.t >= from + len) continue; if (a < 0) { late = -a; a = 0; } const d = Math.min(q.t + q.d, from + len) - Math.max(q.t, from); if (d < .06) continue; E.push({ t: t + a * spb, k: 'n', b: q.b, s: 'rec', m: q.m, v: q.v, l: q.v, d: d * spb, r: q.t + q.d > from + len ? .010 : .07, a: late ? .004 : q.a || .001, late: late * spb, pan: (q.pan || 0) * .8, see: late || n === 'drift' && !q.see ? undefined : q.see }); } }
  low_(E, at, inb, bar, n) {
    const ch = this.chords[bar % 4], nx = this.chords[(bar + 1) % 4], root = this.near([ch.bass], 35, 28, 40), to = this.near([nx.bass], 35, 28, 40), pat = this.kick[bar % 2], spb = this.spb, u = this.u, hits = n === 'glow' || n === 'stir' ? [[0, 3]] : at16(pat).map(([, q], i, A) => [q / 4, ((A[i + 1]?.[1] ?? 15) - q) / 4 * .92]); for (const [x, d] of hits) { if (x < inb || x >= inb + 1) continue; const fifth = this.near([mod(ch.root + 7)], root + 5, root - 6, 45), m = x === 0 ? root : x > 2 && u() < .35 ? fifth : u() < .12 ? root + 12 : root; this.string(E, at(x - inb, this.r(-.002, .006)), m, Math.min(d, 1.6) * spb, x ? .82 : .95); }
    if (inb === 3 && n !== 'glow' && n !== 'stir' && u() < .62) { const step = to > root ? -1 : 1, m = u() < .6 ? to + (u() < .5 ? step : -step) : this.near(this.scales[bar % 4], (root + to) / 2, 28, 43); if (!at16(pat).some(([, q]) => q >= 14)) this.string(E, at(.5), m, .45 * spb, .72); }
  }
  string(E, t, m, d, v) { v *= this.r(.93, 1.04); E.push({ t, k: 'n', b: 'bs', s: 'bass', m, v, d, r: .06, see: 'bass' }, { t: t + .004, k: 'y', p: 'sub', s: 'sub', m, v: v * .8, d: d * .95 }); }
  // the horn: a call and an answer, four bars, and then it leaves room
  blow(E, at, inb, inn, s) { const cyc = inn % 8, bar = cyc % 4; if (cyc >= 4 && cyc !== 6 && this.u() < .5) { if (cyc < 6) return; } const x0 = bar * 4 + inb, b = this.horn; for (const q of this.call) if (q.t >= x0 && q.t < x0 + 1) E.push({ t: at(q.t - x0, this.r(.002, .02)), k: 'n', b, s: 'horn', m: q.m, v: q.v, d: q.d * this.spb, r: .09, a: .008, sl: q.sl, slt: .045, pan: -.15, see: 'bell' }); void s;
    // two horns behind it, short, off the beat
    if (inn >= 8 && inb === 3 && bar % 2 === 1) { const ch = this.chords[bar % 4]; for (const x of [.5]) { this.lay(this.upper(ch), 3, 55, 72, 68).forEach((m, i) => E.push({ t: at(x, .004 * i), k: 'n', b: i ? 'tp' : 'tb', s: 'horn', m, v: .5, d: .16, r: .05, pan: -.4 + .4 * i, see: i ? undefined : 'snap' })); } } }
  // strings from another record, far behind
  warm(E, t, inb, bar, spb, g = 1) { if (inb) return; const V = this.lay(this.upper(this.chords[bar % 4]), 3, 62, 81, 76, this.bedV); this.bedV = V; V.forEach((m, i) => E.push({ t, k: 'n', b: 'vn', s: 'bed', m, v: .5 * g, d: spb * 3.9, a: .35, r: .22, pan: -.6 + .6 * i })); }
  // a hand on the record: forward, back, and the other hand on the fader
  scratch(E, t, inb, spb) {
    const e = spb / 4, S = this.pick([
      { hand: [[0, 1.2], [e * .9, .9], [e, -1.3], [e * 1.9, -1], [e * 2, 1.4], [e * 2.9, 1], [e * 3, -1.6], [e * 4, -1.2]], gate: [[0, 1], [e * 4, 1]] },
      { hand: [[0, 1.6], [e * 1.4, 1.1], [e * 1.5, -1.7], [e * 2.9, -1.2], [e * 3, 1.8], [e * 4, 1.4]], gate: [[0, 1], [e * 1.2, 1], [e * 1.25, 0], [e * 1.5, 0], [e * 1.55, 1], [e * 2.7, 1], [e * 2.8, 0], [e * 3, 0], [e * 3.05, 1], [e * 4, 1]] },
      { hand: [[0, 1], [e * 4, 1.1]], gate: [0, 1, 2, 3, 4, 5].flatMap(i => [[i * e * .667, 1], [i * e * .667 + e * .42, 1], [i * e * .667 + e * .46, 0], [i * e * .667 + e * .64, 0]]) },
    ]); if (inb >= 1) E.push({ t, k: 'n', b: 'vx', s: 'wax', m: this.near(this.now.pcs, 66, 60, 72), v: .9, late: .06, d: spb * .98, r: .02, ...S, see: 'snap' });
    if (inb === 3) E.push({ t: t + spb * .5, k: 'n', b: 'k' + this.kit, s: 'kick', v: .8 }, { t: t + spb * .75, k: 'n', b: 's' + this.kit, s: 'snare', v: .8, l: .6 });
  }
  // the record is stopped, and the next one put on
  stop(E, b, t) { const s = this.sec(b), d = this.brake === 2 ? 1.15 : .95; if (this.brake === 2) { E.push({ t, k: 'set', p: 'rec.spin', v: .02, d: .62 }, { t: t + .62, k: 'hush', r: .05 }, { t, k: 'set', p: 'dust', v: 1.4, d: .1 }); this.last = {}; } else E.push({ t: t + .1, k: 'n', b: 'kB', s: 'wax', v: .32, m: 60, cut: 500 }, { t: t + .3, k: 'set', p: 'rec.spin', v: 1, d: .01 }); this.brake--; this.b++; this.T[this.b] = t + d; E.sort((p, q) => p.t - q.t); return { b, t, dur: d, events: E, sec: s, k: 0 }; }
}
