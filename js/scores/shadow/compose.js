// Long Shadow, the writing. Somebody has found four bars of a piano on a record nobody remembers, a drummer who played one great bar in 1971, and a radio station that only reads out numbers.
// First the piano and the numbers. Then the drums, whole, and then cut into eighths and put back in another order. Everything stops, a match is struck, and it all comes back with an organ, voices and a cello; in the middle the drummer is left alone. No two records are alike.
import { Page, mod, clamp, mix } from '../studio/page.js';
export const BANKS = ['bank', '../stoop/bank:kA,kB,sA,gA,sB,gB,hA,oA,pA,hB,oB,rd,cr,bs,up,vx,mt', '../ground/strings:vn,vc,vt,ct', '../../../echo/choir'], WANT = ['boom'];
export const RIG = {
  desk: { 'hall.t': 3.4, 'hall.damp': 3800, 'hall.pre': .036, 'room.t': .62, 'room.damp': 4800, 'echo.t': .5, 'echo.fb': .42, 'echo.hi': 2200, 'echo.lo': 340, 'echo.hall': .3, glue: .62, 'glue.at': .14, hiss: .0012, dust: .7, tilt: -.05, master: .64, side: 1.2 },
  rooms: { hall: .95, room: .46, drift: 10 },
  strips: {
    kick: { g: .98, lo: 28, drv: .8, room: .16, old: 26040 }, snare: { g: 1.02, lo: 90, drv: 1.2, room: .36, hall: .10, old: 26040 }, hats: { g: .56, lo: 340, hi: 9800, drv: .7, room: .30, old: 26040, wd: 1.2 }, tom: { g: .92, lo: 44, drv: .8, room: .34, hall: .12, old: 26040, wd: 1.3 },
    pn: { g: .80, lo: 130, hi: 3600, drv: .8, wow: 9, old: 26040, room: .20, hall: .26, echo: .10, duck: .18 }, bass: { g: .82, lo: 30, hi: 1700, drv: 1.3, wd: .2, duck: .14 }, sub: { g: .46, hi: 200, wd: 0, duck: .24 },
    org: { g: .30, lo: 80, hi: 4600, ens: .55, wow: 5, hall: .34, room: .12, drv: .6 }, vox: { g: .46, lo: 150, hi: 4600, hall: .66, wow: 7, wd: 1.35 }, vc: { g: .88, lo: 70, hi: 5200, hall: .34, room: .16, wow: 4 }, vn: { g: .60, lo: 180, hi: 5600, hall: .42, wow: 5, wd: 1.3 }, horn: { g: .72, lo: 170, hi: 5200, hall: .44, echo: .34, wow: 4 },
    radio: { g: .60, lo: 560, hi: 2500, drv: 2.4, echo: .34, hall: .10 }, wax: { g: .54, lo: 240, hi: 5000, drv: 1.3, room: .14, echo: .20 }, fx: { g: .60, lo: 40, hall: .22, wd: 1.3 }, bell: { g: .50, lo: 60, hi: 3000, hall: .60 },
  },
  syn: {
    org: { osc: [['sine', 0, 1, 0, -12], ['sine', 2, .72, -.2, 7], ['sine', 0, 1, .1], ['sine', -2, .62, .3, 12], ['sine', 3, .26, -.4, 19], ['sine', 0, .34, .4, 24], ['sine', 2, .10, 0, 28]], a: .012, r: .07, cut: 7000, wander: .2, vib: [6.3, 5, .1, .6], g: .17 },
    sub: { osc: [['sine', 0, 1, 0], ['tri', 0, .3, 0]], a: .008, d: .5, s: .75, r: .07, cut: 340, key: .2, env: 1, fd: .12, g: .42 },
    drone: { osc: [['saw', -9, 1, -.8], ['saw', 9, 1, .8], ['sine', 0, 1.2, 0, -12]], a: 2.5, r: 2, cut: 240, key: .2, env: .6, fa: 3, fs: 1, res: .7, pole: 4, wander: .6, g: .12 },
  },
};
export const RING = { k: 'n', b: 'up', s: 'pn', from: 60, v: .7, r: 1 };

// what is on the record: a chord to the bar, in a minor key
const ROUNDS = [[[0, 'min'], [8, 'maj7'], [5, 'm7'], [7, 'min']], [[0, 'madd9'], [0, 'madd9'], [10, 'add9'], [5, 'm7']], [[0, 'madd9'], [3, 'maj7'], [8, 'maj7'], [7, 'sus4']], [[0, 'min'], [1, 'maj7'], [0, 'min'], [10, 'min']], [[0, 'madd9'], [8, 'add9'], [10, 'add9'], [0, 'madd9']], [[0, 'min'], [0, 'min', 10], [8, 'maj7'], [7, 'dom']], [[5, 'min'], [0, 'min'], [8, 'maj7'], [7, 'sus4']], [[0, 'min'], [5, 'm6'], [0, 'min'], [2, 'half']]];
// the right hand: when, in sixteenths, and which rung of the chord
const LOOPS = [['x.x.x.x.x.x.x.x.', [0, 2, 1, 3, 2, 4, 3, 2]], ['x..x..x...x.x...', [4, 3, 2, 1, 2]], ['x.x.x...x.x.x...', [2, 3, 4, 1, 2, 3]], ['x...x.x...x.x.x.', [0, 3, 2, 4, 3, 1]], ['..x.x.x...x.x.x.', [1, 2, 4, 1, 2, 3]], ['x..x..x..x..x.x.', [3, 2, 1, 3, 2, 1, 0]], ['x.....x.x.....x.', [4, 3, 2, 1]]];
// one great bar, twice: kick, snare (g: hardly touched), and the right hand (o: opened)
const BREAKS = [
  { k: ['x.x.......xx....', 'x.x...x...x.....'], s: ['....x..g.g..x..g', '....x..g.g..x.g.'], h: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.o.'], bpm: [92, 101] }, { k: ['x..x..x....x..x.', 'x..x......xx....'], s: ['....x..g.g..x...', '....x.gg.g..x.gg'], h: ['x.x.x.xxx.x.x.x.', 'x.x.x.o.x.x.x.x.'], bpm: [86, 95] },
  { k: ['x.....xx..x.....', 'x......x..x..x..'], s: ['....x..g....x..g', '....x..g.g..x...'], h: ['x.x.x.x.x.x.x.x.', 'x.xxx.x.x.xxx.x.'], bpm: [78, 88] }, { k: ['x.......x.x.....', 'x.x.....x.......'], s: ['....x.......x...', '....x..g....x.g.'], h: ['x...x...x...x...', 'x...x...x...x.x.'], bpm: [66, 74] },
  { k: ['x.x...x.x.....x.', 'x.x...x...xx....'], s: ['....x.g..g..x..g', '....x..g.g..xg.g'], h: ['x.x.o.x.x.x.o.x.', 'x.x.o.x.x.x.x.xx'], bpm: [98, 106] },
];
// and in which order its eighths come back
const ORDER = [[0, 1, 2, 3, 4, 5, 6, 7]], CHOP = [[0, 1, 2, 3, 0, 1, 6, 7], [0, 1, 2, 2, 4, 5, 6, 6], [0, 0, 2, 3, 4, 4, 6, 7], [0, 1, 2, 3, 4, 5, 2, 2], [0, 5, 2, 3, 4, 1, 6, 3], [0, 1, 2, 0, 1, 2, 6, 7], [0, 1, 6, 7, 4, 5, 6, 7], [0, 2, 1, 2, 4, 6, 5, 6]];
const at16 = s => [...s].map((c, i) => [c, i]).filter(q => q[0] !== '.').map(q => q[1]);

export class Composer extends Page {
  constructor(seed = 1) { super(seed); this.key = Math.floor(this.u() * 12); this.start(0, true); }
  start(at, quick, from = 'drift') {
    this.trip++; if (at) this.key = mod(this.key + this.pick([1, 3, 5, 7, 8, 10])); const key = this.key, B = this.B = this.other('break', BREAKS); this.bpm = this.r(...B.bpm); this.spb = 60 / this.bpm; this.swing = this.r(.52, .58); this.H = this.other('round', ROUNDS).map(c => this.spell(key, c)); this.scale = [0, 2, 3, 5, 7, 8, 10].map(x => mod(x + key)); const [x, C] = this.other('loop', LOOPS); this.right = at16(x); this.rung = C; this.kit = this.trip % 2 ? 'B' : 'A'; this.lead = this.other('lead', ['cello', 'horn', 'strings', 'cello']); this.reader = this.pick(['f', 'm']); this.heavy = this.bpm < 80; this.solo = this.air(); this.chair = this.bed = null;
    const n = quick ? { drift: 6, stir: 6, climb: 12, hold: 1, arrive: 24, glow: 5 } : { drift: 8, stir: 8, climb: 16, hold: 1, arrive: 28, glow: 6 }; if (this.heavy) for (const k of ['drift', 'stir', 'climb', 'arrive']) n[k] = Math.round(n[k] * .75 / 2) * 2; else n.hold = 2; const W = { drift: 'Numbers', stir: 'A car goes by', climb: 'The drummer', hold: 'A match', arrive: 'Long shadows', glow: 'Walking off' };
    this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const all = ['drift', 'stir', 'climb', 'hold', 'arrive', 'glow']; for (const name of all.slice(all.indexOf(from))) { this.secs.push({ name, at: b, end: b + n[name] * 4, key, word: W[name] }); b += n[name] * 4; } this.end = b; this.zero = at; this.fresh = at;
  }
  // a slow tune for whoever stands in front: eight bars, mostly long notes, highest in the sixth
  air() { const N = [], S = this.scale, shape = [0, 1, 0, 2, 3, 5, 3, 1]; let m = this.near(this.H[0].pcs, 0 + 60, 55, 64); for (let bar = 0; bar < 8; bar++) { const ch = this.H[bar % 4], R = this.pick([[[0, 3]], [[0, 2], [2, 2]], [[0, 2.5], [2.5, .5], [3, 1]], [[1, 1], [2, 2]], [[0, 1.5], [1.5, .5], [2, 2]]]); R.forEach(([x, d], i) => { const want = 57 + shape[bar] * 2.1 + this.r(-2, 2); m = this.near(i === 0 || d >= 2 ? this.upper(ch).pcs : S, clamp(want, m - 7, m + 7), 50, 74); N.push({ x: bar * 4 + x, d, m }); }); } return N; }
  leap(name, t) {
    this.T.length = this.b + 1; this.T[this.b] = t; const s = this.sec(this.b); if (name === 'flip') { this.start(this.b, true); this.last = {}; return; } if (name === s.name) return; const i = this.secs.findIndex(q => q.at > this.b && q.name === name); this.secs = this.secs.map(q => q.at <= this.b && q.end > this.b ? { ...q, end: this.b } : q); this.zero = this.b; if (i < 0) { this.start(this.b, true, name); return; }
    const cut = this.secs[i].at - this.b; this.secs = [...this.secs.filter(q => q.at < this.b), ...this.secs.slice(i).map(q => ({ ...q, at: q.at - cut, end: q.end - cut }))]; this.end -= cut;
  }
  next(A) { return { drift: 'climb', stir: 'climb', climb: 'hold', hold: 'arrive', arrive: 'flip', glow: 'flip' }[A.name]; }
  sw(x) { const e = Math.floor(x * 2 + 1e-6), f = x * 2 - e, s = this.swing; return (e + (f < .5 ? f * 2 * s : s + (f - .5) * 2 * (1 - s))) / 2; }

  beat() {
    if (this.b >= this.end) { if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 16; } else this.start(this.b, false); }
    const b = this.b++, s = this.sec(b), n = s.name, spb = this.spb, t = this.T[b], E = [], u = this.u; if (this.T.length <= this.b) this.T.push(t + spb); const c = b - s.at, q = mod(c, 4), bar = Math.floor(c / 4), bars = (s.end - s.at) / 4, k = c / (s.end - s.at), left = s.end - b, ch = this.H[mod(bar, 4)], nx = this.H[mod(bar + 1, 4)], D = (p, v, d = spb, x) => this.dial(E, t, p, v, d, x), at = (x, l = 0) => t + (this.sw(q + x) - q) * spb + l, first = c === 0, note = (b1, st, m, v, o = {}) => ({ t, k: 'n', b: b1, s: st, m, v, ...o }); this.now = ch;
    if (b === this.fresh) { this.last = {}; D('echo.t', spb * .75, .02); } if (first) E.push({ t, k: 'see', of: 'chord', first: n === 'arrive', name: n });
    const alone = n === 'arrive' && bar >= Math.floor(bars / 2) - 2 && bar < Math.floor(bars / 2) + 2, back = n === 'arrive' && bar >= Math.floor(bars / 2) + 2, hold = n === 'hold';

    // ---- the desk
    D('pn.hi', { drift: mix(1500, 2600, k), stir: 3000, climb: mix(3000, 3800, k), hold: 800, arrive: alone ? 600 : 3900, glow: mix(3200, 900, k) }[n], first ? .05 : spb, true); D('pn.g', { drift: 1.0, stir: .86, climb: .68, hold: .6, arrive: alone ? .0 : .60, glow: .92 }[n], .3); D('dust', { drift: 1.1, stir: .8, climb: .5, hold: 1.6, arrive: .4, glow: 1.2 }[n], .8);
    if (hold && first) { E.push({ t, k: 'set', p: 'pn.spin', v: .03, d: .7 }); this.last['$pn.spin'] = .03; } else if (!hold) D('pn.spin', 1, .02); D('org.hi', n === 'climb' ? mix(900, 3400, k) : 4600, spb, true); D('hall.t', alone ? 1.4 : n === 'glow' ? 4.6 : 3.4, .4);

    // ---- the piano on the record
    if (!hold && !alone) { const L = this.ladder(ch.pcs, 60, 84), base = 0, lo = this.near([ch.bass], 45, 38, 50); if (q === 0) E.push(note('up', 'pn', lo, .62, { d: spb * 3.8, r: .3, pan: -.2 }), note('up', 'pn', lo + 12, .42, { d: spb * 3.6, r: .3, pan: -.1 })); this.right.forEach((x, i) => { if (x < q * 4 || x >= q * 4 + 4) return; let r = this.rung[i % this.rung.length] + base; if (bar % 4 === 3 && i === this.right.length - 1) r += 1; const m = L[clamp(r, 0, L.length - 1)], d = ((this.right[i + 1] ?? 16) - x) / 4; E.push(note('up', 'pn', m, (i ? .56 : .70) * this.r(.9, 1.08), { t: at((x - q * 4) / 4, this.r(0, .012)), d: d * spb * 1.15, r: .16, pan: .25, see: 'arp' })); }); }
    else if (hold && first) this.right.slice(0, 2).forEach((x, i) => { const L = this.ladder(ch.pcs, 60, 84); E.push(note('up', 'pn', L[this.rung[i]], .7, { t: t + x / 4 * spb, d: 1.6, r: .3 })); });

    // ---- the drummer
    const play = n === 'climb' || n === 'arrive', tease = n === 'stir' && bar >= bars / 2; if (play) this.drums(E, at, t, q, bar, bars, left, n, alone, back, k); else if (tease && q % 2 === 0 && u() < .7) E.push(note(q ? 'g' + this.kit : 'k' + this.kit, q ? 'snare' : 'kick', undefined, .5, { t: at(q ? .5 : 0), hall: 1, see: q ? 'snap' : 'far' })); else if (n === 'stir' && q === 2) E.push(note('p' + this.kit, 'hats', undefined, .5, { t: at(0), pan: -.3 }));
    if (n === 'stir' && left <= 2) for (let i = 0; i < 4; i++) E.push(note('to', 'tom', [62, 58, 52, 46][i], .5 + .12 * i, { t: at(i / 4), pan: .5 - .33 * i, see: i % 2 ? undefined : 'snap' }));

    // ---- the string bass: where the foot is, and a step into the next chord
    if ((n === 'stir' && bar >= 2) || play && !alone || (n === 'glow' && k < .5)) { const root = this.near([ch.bass], 34, 28, 39), to = this.near([nx.bass], root, 27, 41), K = n === 'stir' || n === 'glow' ? [0] : at16(this.B.k[bar % 2]); K.forEach((x, i) => { if (x < q * 4 || x >= q * 4 + 4) return; const m = x === 0 ? root : x > 9 && u() < .4 ? this.near([mod(ch.root + 7)], root + 5, root - 6, 45) : u() < .15 ? root + 12 : root, d = Math.min(1.8, ((K[i + 1] ?? 16) - x) / 4 * .95), v = x ? .85 : .98; E.push(note('bs', 'bass', m, v * this.r(.94, 1.03), { t: at((x - q * 4) / 4, this.r(0, .008)), d: d * spb, r: .06, see: 'bass' }), { t: at((x - q * 4) / 4), k: 'y', p: 'sub', s: 'sub', m, v: v * .8, d: d * spb * .95 }); }); if (play && q === 3 && u() < .5 && to !== root) E.push(note('bs', 'bass', to + (to > root ? -1 : 1), .75, { t: at(.5), d: spb * .45, r: .05 })); }

    // ---- an organ in an empty church, and the people who once sang there
    const org = (n === 'climb' && bar >= bars / 2) || (n === 'arrive' && !alone) || n === 'glow'; if (org && q === 0) { const V = this.lay(this.upper(ch), 3, 53, 72, 65, this.chair); this.chair = V; V.concat(n === 'arrive' ? [this.near([ch.bass], 45, 40, 52)] : []).forEach((m, i) => E.push({ t: t + .012 * i, k: 'y', p: 'org', m, v: (n === 'arrive' ? .85 : n === 'glow' ? .7 : mix(.3, .75, k)), d: spb * 3.92, pan: (i - 1) * .3, see: i ? undefined : 'swell' })); }
    const sing = (n === 'stir' && bar % 2 === 0) || (n === 'climb' && bar % 4 === 0 && bar > 3) || (n === 'arrive' && !alone) || (n === 'glow' && k < .6) || (n === 'drift' && bar >= bars / 2 && bar % 2 === 0); if (sing && q === 0) { const V = this.lay(this.upper(ch), 3, 58, 74, 69, this.bed); this.bed = V; V.forEach((m, i) => E.push(note(n === 'arrive' ? 'ah' : 'oo', 'vox', m, n === 'arrive' ? .85 : .62, { t: t + this.r(0, .06), a: n === 'arrive' ? .16 : .8, d: spb * (n === 'arrive' ? 3.7 : 6.5), r: 1.1, pan: (i - 1) * .7, see: i === 1 ? 'choir' : undefined }))); }
    if (n === 'drift' && first) E.push({ t, k: 'y', p: 'drone', s: 'org', m: this.near([this.key], 36, 30, 42), v: .8, d: (s.end - s.at) * spb * 1.6 }); if (alone && q === 0) E.push({ t, k: 'y', p: 'drone', s: 'org', m: this.near([this.key], 36, 30, 42), v: .9, a: .3, d: spb * 4 });
    // ---- a cello, or a trumpet with its mute in, or all the strings: something slow above it all
    if (n === 'arrive' && !alone && bar >= (bars > 12 ? 4 : 0) || (n === 'climb' && bar >= bars * .75)) { const pos = mod(bar, 8) * 4 + q, w = n === 'climb' ? 'cello' : back ? this.other('lead2' + bar % 1, ['strings', this.lead]) : this.lead, who = back ? 'both' : w; for (const h of this.solo) if (h.x >= pos && h.x < pos + 1) { const tt = at(h.x - pos, this.r(-.01, .015)), d = h.d * spb * .97; if (who === 'cello' || who === 'both') E.push(note('vc', 'vc', h.m, .95, { t: tt - .02, a: .07, d, r: .22, late: .01, pan: -.15, see: 'tune' })); if (who === 'horn') E.push(note('mt', 'horn', h.m + (h.m < 62 ? 12 : 0), .9, { t: tt, a: .02, d, r: .16, see: 'tune' })); if (who === 'strings' || who === 'both') for (const [o, p] of [[12, -.5], [0, .5]]) E.push(note('vn', 'vn', h.m + o < 55 ? h.m + o + 12 : h.m + o, .85, { t: tt - .03, a: .09, d, r: .25, pan: p, see: who === 'strings' && o ? 'tune' : undefined })); } }

    // ---- the radio: one voice, no sender. And what goes by outside
    const read = (n === 'drift' && bar % 2 === 1) || (alone && bar % 2 === 1 && q > 1) || (n === 'glow' && bar === 1) || (n === 'climb' && bar % 8 === 7); if (read && (n !== 'glow' || q < 3)) E.push(note(this.reader + Math.floor(u() * 10), 'radio', undefined, .85, { t: at(.02), see: 'say' })); if (n === 'glow' && left === 4) E.push(note(this.reader + 0, 'radio', undefined, 1, { t: at(1), see: 'say' }));
    if ((n === 'stir' && first) || (n === 'climb' && bar === Math.floor(bars / 2) && q === 0) || (n === 'drift' && !this.hum)) { this.hum = true; const L = u() < .5; E.push(note('ca', 'fx', undefined, n === 'climb' ? .5 : .9, { pan: L ? -.7 : .7, see: 'car', on: L ? 1 : -1 })); } if (n === 'drift' && bar === 2 && q === 0) E.push(note('tn', 'fx', undefined, .5, { pan: .5 }));
    if (n === 'glow') { E.push(note('bo', 'fx', undefined, mix(.9, .25, k), { t: at(.02), pan: mix(-.4, .7, k), see: 'step' })); if (left === 3) E.push(note('do', 'fx', undefined, .5, { pan: .7 })); } if (n === 'drift' && first) E.push(note('be', 'bell', 53, .5, { see: 'big' }));
    if (hold) { if (c === 1) E.push(note('fi', 'fx', undefined, 1.0, { t: t + spb * .5, see: 'match' })); if (first) E.push(note('boom', 'fx', undefined, .30, {})); if (left === 1) for (let i = 0; i < 2; i++) this.scratch(E, t + i * spb / 2, spb / 2, ch); }
    if (n === 'arrive' && first) E.push(note('boom', 'fx', undefined, .8, { see: 'big' }), note('cr', 'hats', undefined, 1.3), note('be', 'bell', 53, .8)); if (back && bar === Math.floor(bars / 2) + 2 && q === 0) E.push(note('cr', 'hats', undefined, 1.2), note('boom', 'fx', undefined, .6, { see: 'big' }));
    if (play && bar % 8 === 7 && q === 1 && u() < .6) this.scratch(E, t, spb, ch);
    E.sort((x, y) => x.t - y.t); return { b, t, dur: spb, events: E, sec: s, k };
  }
  // The drummer's bar is one thing, as on the record: whichever eighth of it comes next brings everything that was in it, cut off as roughly as that
  drums(E, at, t, q, bar, bars, left, n, alone, back, k) {
    const B = this.B, K = this.kit, u = this.u, spb = this.spb, last = left <= 4, map = this.maps?.[bar] ?? ((this.maps ||= {})[bar] = null) ?? ((n === 'climb' && bar < 4) || (n === 'arrive' && bar < 2) ? ORDER[0] : this.u() < (alone ? .95 : n === 'climb' ? mix(.25, .7, k) : .45) ? this.pick(CHOP) : ORDER[0]); this.maps[bar] = map; if (left <= 1) this.maps = {};
    if (q === 0 && (bar === 0 || (n === 'arrive' && bar % 8 === 0 && !alone))) E.push({ t, k: 'n', b: 'cr', s: 'hats', v: bar ? .8 : 1.0, pan: .3 });
    for (let e = q * 2; e < q * 2 + 2; e++) {
      const src = map[e], x0 = (e - q * 2) / 2, moved = src !== e, tr = moved && u() < .15 ? this.pick([-3, -5, 2]) : 0; if (alone && u() < .16) { const N = this.pick([3, 4, 4, 6]), what = this.pick(['s', 's', 'to', 'k']); for (let i = 0; i < N; i++) E.push({ t: at(x0) + i * spb / 2 / N, k: 'n', b: what === 'to' ? 'to' : what + K, s: what === 'to' ? 'tom' : what === 'k' ? 'kick' : 'snare', m: what === 'to' ? 62 - 4 * i : undefined, v: mix(.5, .95, i / N), l: .9, d: spb / 2 / N * 1.1, r: .006, tr: what === 'to' ? 0 : tr - i * .6, pan: what === 'to' ? .5 - i * .3 : 0, see: i === 0 ? 'snap' : undefined }); continue; }
      if (last && e >= 6 && (n === 'climb' || (n === 'arrive' && !alone && u() < .8))) { for (let i = 0; i < 2; i++) { const z = (e - 6) * 2 + i; E.push({ t: at(x0 + i / 4), k: 'n', b: z % 2 && u() < .6 ? 's' + K : 'to', s: z % 2 ? 'snare' : 'tom', m: 62 - z * 5, v: .72 + .07 * z, l: 1, pan: .45 - z * .3, see: 'snap' }); } continue; }
      for (let i = 0; i < 2; i++) { const z = src * 2 + i, tt = at(x0 + i / 4, this.r(-.003, .005)), row = bar % 2, cut = moved && i ? { d: .10, r: .008 } : {}; const kk = B.k[row][z], sn = B.s[row][z], h = B.h[row][z];
        if (kk === 'x') E.push({ t: tt, k: 'n', b: 'k' + K, s: 'kick', v: (z === 0 ? 1 : .86) * this.r(.93, 1.02), l: z ? .7 : 1, tr, see: 'far', ...cut }, { t: tt, k: 'duck', v: .8, d: .2 }); if (sn === 'x') E.push({ t: tt + .004, k: 'n', b: 's' + K, s: 'snare', v: this.r(.93, 1.02), l: 1, tr, see: 'snap', ...cut }); else if (sn === 'g' && u() < .85) E.push({ t: tt, k: 'n', b: 'g' + K, s: 'snare', v: this.r(.20, .38), tr, ...cut });
        if (h !== '.') { const o = h === 'o', acc = z % 4 === 0 ? .92 : z % 4 === 2 ? .68 : .45, ride = back || (n === 'arrive' && bar >= 8 && !alone); if (ride && !o) E.push({ t: tt, k: 'n', b: 'rd', s: 'hats', v: acc * .52 * this.r(.85, 1.1), tr, pan: .35 }); else E.push({ t: tt, k: 'n', b: (o ? 'o' : 'h') + K, s: 'hats', v: (o ? .75 : acc) * this.r(.82, 1.1), l: acc, ch: 'hat', r: o ? .05 : .03, tr, pan: -.25 }); } }
    } }
  // a hand on the record
  scratch(E, t, len, ch) { const e = len / 4, S = this.pick([{ hand: [[0, 1.3], [e * .9, .9], [e, -1.4], [e * 1.9, -1], [e * 2, 1.5], [e * 2.9, 1], [e * 3, -1.7], [e * 4, -1.2]], gate: [[0, 1], [e * 4, 1]] }, { hand: [[0, 1.7], [e * 1.4, 1.1], [e * 1.5, -1.8], [e * 2.9, -1.2], [e * 3, 1.8], [e * 4, 1.4]], gate: [[0, 1], [e * 1.2, 1], [e * 1.25, 0], [e * 1.5, 0], [e * 1.55, 1], [e * 2.7, 1], [e * 2.8, 0], [e * 3, 0], [e * 3.05, 1], [e * 4, 1]] }]); E.push({ t, k: 'n', b: 'vx', s: 'wax', m: this.near(ch.pcs, 64, 58, 70), v: .85, late: .06, d: len * .98, r: .02, ...S, see: 'scratch' }); }
}
