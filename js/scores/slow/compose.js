// Slow Weather, the writing. Loops of tape, each with one phrase on it and none as long as another, so what they say to one another is never said twice.
// A soft piano heard at half speed, voices that hold one note each, a Rhodes in a long echo, glass and bowed metal, something deep. Every few minutes the weather changes.
import { Page, mod, clamp, mix, ease } from '../studio/page.js';
export const BANKS = ['bank', '../../../echo/choir'];

export const RIG = {
  desk: { 'hall.t': 9.5, 'hall.glow': .15, 'hall.damp': 5400, 'hall.pre': .045, 'echo.t': 3.7, 'echo.fb': .55, 'echo.hi': 3100, 'echo.lo': 280, 'echo.hall': .55, 'air.f': 700, 'air.q': 1.2, hiss: .0011, master: .84, side: 1.08, glue: .35, 'glue.at': .13 },
  small: false, rooms: { hall: 1.5, drift: 26 },
  strips: {
    pn: { g: 1.25, lo: 38, hi: 7000, hall: .50, echo: .10, wow: 5 }, rh: { g: .85, lo: 90, hi: 5200, hall: .46, echo: .44, wow: 7, ens: .3 }, vox: { g: .50, lo: 190, hi: 7500, hall: .62, wow: 3, wd: 1.25 },
    vb: { g: .50, lo: 160, hi: 9000, hall: .8, echo: .16, wow: 4 }, gl: { g: .30, lo: 300, hi: 11000, hall: .95, echo: .2, wow: 3 }, hc: { g: .44, lo: 180, hi: 7500, hall: .8, echo: .36, wow: 6 }, fl: { g: .40, lo: 200, hi: 6500, hall: .85, echo: .40, wow: 5 },
    deep: { g: .50, lo: 26, hi: 900, hall: .22, wow: 3 }, pad: { g: .52, lo: 140, hi: 9000, hall: .45, ens: .6, wow: 3 }, sky: { g: 0, lo: 90, hi: 5200, hall: .10 },
  },
  syn: { pad: { osc: [['saw', -9, 1, -.8], ['saw', 9, 1, .8], ['saw', -3, .6, .35], ['tri', 4, .9, -.35]], a: 7, r: 3.5, cut: 560, key: .5, env: 1.1, fa: 9, fs: .5, fd: 9, res: .75, pole: 4, wander: .7, g: .15 }, low: { osc: [['sine', 0, 1, 0], ['tri', 3, .3, 0], ['sine', -2, .34, 0, 12], ['sine', 2, .12, 0, 19]], a: 4, r: 3, cut: 700, key: .2, g: .15 } },
};

export const RING = { b: 'hc', s: 'hc', from: 72, v: .7, r: 1.2 };
// steps above where the key happens to be. pcs: what may sound; low: what may lie underneath; who: which tapes are on the machines
const SKY = [
  { word: 'First light', pcs: [0, 2, 4, 7, 9, 11], low: [0, 9], sky: ['birds', .16], who: w => [w.phrase(60, 81, 1), w.phrase(55, 76, .8), ...w.voices(3, 60, 77, .62, 'oo'), ...w.chairs(3, 55, 72, .55), w.deep('cb', .6)] },
  { word: 'Mist', pcs: [0, 2, 4, 7, 9, 11], low: [0], sky: null, who: w => [...w.voices(4, 60, 78, .95, 'oo'), ...w.voices(2, 55, 74, .55, 'ah'), w.few('rh', 60, 79, 2, .6), ...w.chairs(4, 50, 70, .75), w.deep('low', .6)] },
  { word: 'Rain on the roof', pcs: [0, 2, 3, 5, 7, 10], low: [0, 8, 5], sky: ['rain', .30], who: w => [w.phrase(56, 77, .95), w.few('rh', 60, 84, 3, .75), w.few('rh', 55, 76, 2, .6), ...w.voices(2, 58, 72, .5, 'oo'), ...w.chairs(3, 51, 68, .6), w.deep('cb', .6)] },
  { word: 'Open water', pcs: [0, 2, 5, 7, 9], low: [0, 5], sky: ['sea', .30], who: w => [w.long('vb', 62, 86, .9), w.long('vb', 57, 78, .8), w.few('hc', 67, 90, 2, .7), w.phrase(50, 69, .8), ...w.voices(2, 55, 70, .55, 'oo'), ...w.chairs(4, 50, 69, .6), w.deep('og', .7)] },
  { word: 'Snow', pcs: [0, 2, 4, 6, 7, 11], low: [0], sky: null, who: w => [w.few('hc', 72, 94, 4, .8), w.few('hc', 67, 86, 2, .6), w.long('gl', 72, 89, .8), w.long('gl', 72, 89, .6), w.phrase(64, 84, .75), ...w.voices(2, 64, 78, .45, 'oo'), ...w.chairs(3, 60, 76, .42), w.deep('low', .4)] },
  { word: 'Evening', pcs: [0, 2, 3, 7, 9, 10], low: [0, 5], sky: ['night', .10], who: w => [w.few('rh', 58, 82, 4, .85), w.few('rh', 50, 70, 2, .7), w.long('fl', 64, 81, .7), w.phrase(48, 67, .75), ...w.voices(2, 55, 70, .5, 'oo'), ...w.chairs(3, 50, 67, .6), w.deep('cb', .7)] },
  { word: 'Wind', pcs: [0, 2, 5, 7, 10], low: [0, 10], sky: null, air: .05, who: w => [w.long('fl', 67, 86, .8), w.long('fl', 62, 79, .6), ...w.voices(3, 58, 77, .8, 'oo'), ...w.voices(1, 60, 74, .5, 'ah'), w.phrase(52, 72, .9), ...w.chairs(4, 50, 72, .8), w.deep('og', .7)] },
  { word: 'Thaw', pcs: [0, 2, 4, 5, 7, 9], low: [0, 7, 5], sky: ['brook', .15], who: w => [w.phrase(62, 84, 1), w.few('hc', 67, 88, 3, .6), w.long('vb', 60, 80, .7), ...w.voices(3, 60, 77, .6, 'ah'), ...w.chairs(3, 55, 72, .5), w.deep('cb', .6)] },
];
// how long the loops are, in seconds. No two of these ever come round together
const TAPE = [16.7, 17.8, 19.3, 20.9, 22.7, 23.9, 25.3, 27.1, 29.3, 31.7, 34.1, 37.3, 41.9], WALK = [[0, 2, 1, 4], [0, 2, 1, 4, 3], [4, 2, 3, 0], [0, 3, 2, 5, 4, 2], [5, 4, 2, 0], [0, 1, 3, 1], [2, 0, 4, 3, 1], [0, 4, 3], [3, 5, 2, 4, 1, 0], [1, 2, 4, 2, 5], [4, 3, 1, 2, 0]], PACE = [[1.1, .9, 2.6, 1.2, 3.4], [.8, 1.6, 3.1, 1.4], [1.7, 1.6, .9, 3.8], [2.2, .9, .9, 3.6, 1.3], [1.4, 2.8, 1.4, 1.1], [.9, .9, 1.9, 2.9, 1.2]];

export class Composer extends Page {
  constructor(seed = 1, { quick = true } = {}) { super(seed); this.soft = true; this.key = Math.floor(this.u() * 12); this.tapes = []; this.ahead = []; this.W = null; this.end = 0; this.start(0, quick); }
  // ---- one spell of weather after another. A spell opens, settles, stays, and then something moves in the distance
  start(at, first = false, soon = false) {
    const lay = (name, n) => { const s = { name, at: b, end: b + Math.round(n), key: this.key, word: this.W.word }; this.secs.push(s); b = s.end; }; let b = at; this.secs = this.secs.filter(s => s.at < at).slice(-6).map(s => s.end > at ? { ...s, end: at } : s); this.turn(at, first); if (!first) lay('arrive', this.r(16, 21)); lay('glow', first ? 14 : this.r(24, 32)); lay('drift', soon ? 30 : this.r(84, 140)); lay('stir', this.r(17, 23)); this.end = b;
  }
  // the next weather: something near, sharing most of its notes with what is still in the air
  turn(at, first) {
    const was = this.W, C = []; for (const w of SKY) { if (was && (w.word === was.word || w.word === this.before)) continue; for (let k = 0; k < 12; k++) { const P = w.pcs.map(p => mod(p + k)); if (!was) { if (k === this.key) C.push([w, k, 1]); continue; } const same = P.filter(p => was.P.includes(p)).length, new_ = P.length - same, step = mod(k - this.key); if (same < 3 || (new_ < 1 && step === 0)) continue; C.push([w, k, (same >= 4 ? 3 : 1) * (new_ === 1 || new_ === 2 ? 2 : 1) * ([5, 7, 3, 9, 8, 4].includes(step) ? 2 : step === 0 ? .8 : 1)]); } }
    const o = this.any(C.map(c => [c, c[2]])); this.before = was?.word; const [w, key] = o; this.key = key; this.W = { ...w, P: w.pcs.map(p => mod(p + key)), L: w.low.map(p => mod(p + key)) }; this.trip++; this.fresh = at; this.now = { pcs: this.W.P, root: this.W.L[0] };
    // a tape stays on if everything on it still fits
    this.tapes = this.tapes.filter(l => l.kind === 'vox' && l.pcs.every(p => this.W.P.includes(p)) && this.u() < .6); for (const l of this.tapes) l.left = Math.min(l.left, 2); this.used = new Set(this.tapes.map(l => l.len)); this.held = this.tapes.flatMap(l => l.notes.map(n => n.m)); const L = w.who(this); let i = 0; for (const l of this.mixed(L)) { l.next = at + (first ? .4 : 1.5) + (l.kind === 'pn' ? (l.first = i++, first ? 1 + 9 * l.first : 5.5 + 10 * l.first) : l.kind === 'deep' ? 0 : l.kind === 'pad' ? this.r(0, 9) : l.kind === 'vox' ? this.r(first ? 3 : 0, 15) : this.r(6, 22)); this.tapes.push(l); }
  }
  length(min = 0) { const F = TAPE.filter(x => x >= min && !this.used.has(x)), x = F.length ? this.pick(F) : min + this.r(1, 6); this.used.add(x); return x; }
  tape(kind, notes, len, left = 99) { return { kind, notes, len, left, pcs: [...new Set(notes.map(n => mod(n.m)))], pan: this.r(-.75, .75), next: 0 }; }
  // ---- what can be on a tape. A phrase for the piano: a few notes that wander and come to rest, some with another underneath
  phrase(lo, hi, v) {
    const L = this.ladder(this.W.P, lo, hi), w = this.pick(WALK), p = this.pick(PACE), turned = this.u() < .3, from = Math.floor(this.r(0, Math.max(1, L.length - Math.max(...w)))), k = this.r(1, 1.35), notes = []; let t = 0; w.forEach((s, i) => { const x = turned ? Math.max(...w) - s : s, m = L[clamp(from + x, 0, L.length - 1)], last = i === w.length - 1, loud = v * (.60 + .16 * Math.sin(Math.PI * i / (w.length - 1)) - (last ? .10 : 0)) * this.r(.92, 1.06); notes.push({ t, m, v: loud, d: this.r(8, 12) }); if ((i === 0 && this.u() < .55) || (last && this.u() < .45) || this.u() < .14) { const under = this.near(this.W.P, m - this.pick([12, 7, 8, 9, 15, 16]), 36, m - 3); notes.push({ t: t + this.r(.03, .11), m: under, v: loud * .78, d: 12 }); } t += p[i % p.length] * k * this.r(.94, 1.07); });
    // now and then it says half of it again, a little differently
    if (this.u() < .4) { t += this.r(1.2, 2.6); const h = notes.filter(n => n.t < t / 2).slice(0, 3), up = this.pick([1, -1, 2]); let q = 0; h.forEach((n, i) => { const j = L.indexOf(n.m); notes.push({ t: t + (n.t - h[0].t), m: j < 0 ? n.m : L[clamp(j + (i === h.length - 1 ? up : 0), 0, L.length - 1)], v: n.v * .84, d: 10 }); q = n.t - h[0].t; }); t += q; }
    return this.tape('pn', notes, this.length(t + 5));
  }
  // voices: everybody has one note, a breath of their own, and a tape of their own
  // two long notes a half step apart would rub for as long as the weather lasts
  easy(m) { return this.held.every(h => ![0, 1, 13].includes(Math.abs(h - m))); }
  voices(n, lo, hi, v, b) { const got = []; for (const m of this.mixed(this.ladder(this.W.P, lo, hi))) if (got.length < n && this.easy(m)) { got.push(m); this.held.push(m); } return got.map(m => this.tape('vox', [{ t: 0, m, b, v: v * this.r(.8, 1), a: this.r(2.2, 3.6), d: this.r(6, 9.5), r: this.r(1.2, 1.9) }], this.length())); }
  few(b, lo, hi, n, v) { const L = this.ladder(this.W.P, lo, hi), notes = []; let t = 0, i = Math.floor(this.r(1, L.length - 1)); for (let k = 0; k < n; k++) { notes.push({ t, m: L[i], b, v: v * this.r(.55, .8), d: 7 }); if (k === 0 && this.u() < .5) notes.push({ t: t + .05, m: this.near(this.W.P, L[i] - this.pick([5, 7, 9, 12]), lo - 12, L[i] - 3), b, v: v * .5, d: 7 }); t += this.pick([.9, 1.3, 1.9, 2.7, 3.6]) * this.r(.93, 1.1); i = clamp(i + this.pick([-3, -2, -1, 1, 2, 3, 4]), 0, L.length - 1); } return this.tape(b, notes, this.length(t + 6)); }
  long(b, lo, hi, v) { const L = this.ladder(this.W.P, lo, hi), m = this.pick(L.filter(m => this.easy(m)).concat(L.slice(0, 1))), notes = [{ t: 0, m, b, v: v * this.r(.8, 1), a: .4, d: 6 }]; this.held.push(m); if (this.u() < .5) notes.push({ t: this.r(3.6, 5), m: this.near(this.W.P.filter(p => p !== mod(m)), m + this.pick([-4, -3, 3, 5]), lo, hi), b, v: v * .8, a: .5, d: 6 }); return this.tape(b, notes, this.length()); }
  chairs(n, lo, hi, v) { const V = this.lay({ pcs: this.W.P, color: this.W.P.slice(1, 3) }, n, lo, hi, (lo + hi) / 2 + 4).filter(m => this.easy(m)); this.held.push(...V); return V.map(m => { const len = this.length(20); return this.tape('pad', [{ t: 0, m, v: v * this.r(.8, 1), d: len * .62, a: this.r(6, 9) }], len); }); }
  deep(b, v) { const len = this.length(29), notes = [], lo = b === 'low' ? 31 : 28; let t = 0; this.W.L.slice(0, this.u() < .5 ? 1 : 2).forEach((p, i) => { let m = lo; while (mod(m) !== p) m++; notes.push({ t, m, b, v: v * (i ? .8 : 1), a: 3.6, d: 11, r: 2.6 }); t += len / 2; }); return this.tape('deep', notes, len); }

  // Leave this weather for another, now. Going back to drifting only thins things out
  leap(name, t) { this.T.length = this.b + 1; this.T[this.b] = t; this.ahead = this.ahead.filter(q => q.t < t); if (name === 'drift' || name === 'glow') { for (const l of this.tapes) if (l.next < this.b) l.next = this.b + this.r(1, 9); return; } this.start(this.b); }
  put(E, e) { E.push(e); }
  beat() {
    if (this.b >= this.end) { if (this.wait) { const s = this.secs.at(-1); s.end = this.end = this.b + 20; } else this.start(this.b); } const b = this.b++, t = this.T[b], s = this.sec(b), k = (b - s.at) / (s.end - s.at), E = []; if (this.T.length <= this.b) this.T.push(t + 1); const D = (p, v, d = 4, x) => this.dial(E, t, p, v, d, x), n = s.name;
    if (b === this.fresh) {
      const w = this.W; E.push({ t, k: 'off', id: 'sky', r: 4.5 }); if (w.sky) { const [q, g] = w.sky; for (const [pan, st] of [[-.85, 0], [.85, 4.3]]) E.push({ t: t + .2, k: 'n', b: q, s: 'sky', id: 'sky', v: 1, a: 13, r: 4.5, pan, st }); D('sky.g', g, 6); } D('echo.t', this.pick([3.1, 3.7, 4.3, 4.9]), .1); D('air', w.air || .008, 9);
      if (n === 'arrive') { const P = w.P, low = this.near([w.L[0]], 31, 26, 42), V = this.lay({ pcs: P, color: P.slice(1, 3) }, 4, 53, 77, 72); E.push({ t: t + .05, k: 'y', p: 'low', s: 'deep', m: low, v: .9, a: 1.6, d: 11, r: 3 }, { t, k: 'n', b: 'pn', oct: 12, m: low + 12, v: .62, d: 14, r: 2, see: 'bass' }, { t: t + .09, k: 'n', b: 'pn', oct: 12, m: this.near(P, low + 19, low + 15, low + 24), v: .42, d: 14, r: 2 }); V.forEach((m, i) => E.push({ t: t + .25 * i, k: 'n', b: 'ah', s: 'vox', m, v: .62, a: 2.6 + .3 * i, d: 9 + i, r: 2.2, pan: (i - 1.5) * .45 })); }
      E.push({ t, k: 'see', of: 'chord', first: n === 'arrive', name: n });
    }
    // how open it all is: brighter just after it has changed, closing slowly
    const near = n === 'arrive' ? 1 : n === 'glow' ? 1 - .6 * k : n === 'stir' ? .12 * (1 - k) : .35 + .16 * Math.sin((b - s.at) * .11 + this.trip); D('pad.cut', mix(1, 3, near), 5, true); D('pn.hi', mix(5200, 9500, near), 5, true); D('hall.glow', mix(.10, .30, near), 6); D('vox.hi', mix(5200, 9500, near), 5, true); if (n === 'stir') D('air', mix(.012, .055, ease(k)) + (this.W.air || 0), 3); D('air.f', mix(420, 1100, n === 'stir' ? k : .3 + .3 * near), 5, true); if (n === 'stir' && k > .5) D('sky.g', 0, 8);
    // the machines run. While something is moving in the distance no tape is started again
    const t1 = b + 1; for (const l of this.tapes) while (l.next < t1 && l.left > 0) { const at = l.next; l.next += l.len; if (n === 'stir' && !(l.kind === 'deep' && k < .3)) continue; l.left--; const quiet = this.r(.84, 1.06); for (const q of l.notes) this.ahead.push({ at: at + q.t, l, q, g: quiet }); } this.tapes = this.tapes.filter(l => l.left > 0);
    const due = this.ahead.filter(q => q.at < t1); if (due.length) this.ahead = this.ahead.filter(q => q.at >= t1); for (const { at, l, q, g } of due) {
      const e = { t: t + Math.max(0, at - b), m: q.m, v: q.v * g, pan: clamp(l.pan + this.r(-.1, .1), -1, 1), d: q.d }; if (l.kind === 'pn') { E.push({ ...e, k: 'n', b: 'pn', oct: 12, r: 1.5, cut: 1500 + 7000 * q.v, see: 'arp' }); } else if (l.kind === 'pad') E.push({ ...e, k: 'y', p: 'pad', a: q.a, pan: e.pan * .7 }); else if (l.kind === 'deep') { if (q.b === 'low') E.push({ ...e, k: 'y', p: 'low', s: 'deep', a: q.a, r: q.r, pan: 0, see: 'bass' }); else E.push({ ...e, k: 'n', b: q.b, s: 'deep', a: q.a, r: q.r, pan: 0, see: 'bass' }); } else E.push({ ...e, k: 'n', b: q.b, s: l.kind, a: q.a || .003, r: q.r || 1.4, l: .4, see: l.kind === 'vox' ? undefined : 'bell' });
    }
    E.sort((p, q) => p.t - q.t); return { b, t, dur: 1, events: E, sec: s, k };
  }
  feel(s, k, age) { return [{ drift: .05 + .05 * Math.sin(age * .11), stir: mix(.08, .4, k) }[s.name] ?? 0, { arrive: mix(.75, .5, k), glow: .5 * (1 - ease(k)) }[s.name] ?? 0]; }
}
