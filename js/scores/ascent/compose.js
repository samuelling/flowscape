// Ascent, the writing. Music in long journeys: it drifts, something stirs, it climbs, it holds its breath, it arrives, it glows. No two are alike.
// Pure and seeded: it hands out one beat at a time as a list of things for the instrument to do, so it can be read and tested without a sound being made.
const mod = (a, n = 12) => ((a % n) + n) % n, clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), curve = (a, b, k) => a * (b / a) ** clamp(k, 0, 1);

// Chords, as steps above their root. What gives each its color comes first, because a voicing may leave the last ones out
const KIND = { maj: [0, 4, 7], add9: [4, 2, 0, 7], maj7: [4, 11, 7, 0], maj9: [4, 11, 2, 7, 0], six: [4, 9, 0, 7], min: [0, 3, 7], madd9: [3, 2, 0, 7], m7: [3, 10, 7, 0], m9: [3, 10, 2, 7, 0], m6: [3, 9, 0, 7], sus2: [2, 0, 7], sus4: [5, 0, 7], sus7: [5, 10, 0, 7], dom: [4, 10, 0, 7] };
// A chord is [steps above the key, kind, bass note if it isn't the root]. Drifts are in a minor key; everything after that is written in the major key it is heading for.
const DRIFT = [
  [[0, 'madd9'], [8, 'maj7'], [3, 'add9', 7], [10, 'sus2']],
  [[0, 'm9'], [5, 'add9'], [0, 'm9'], [10, 'add9']],
  [[0, 'madd9'], [8, 'maj9'], [5, 'm9'], [3, 'maj7']],
  [[0, 'sus2'], [3, 'maj7'], [8, 'maj9'], [5, 'm7']],
  [[0, 'madd9'], [1, 'maj7'], [8, 'maj7'], [0, 'sus2']],
  [[0, 'm7'], [7, 'm7'], [8, 'maj9'], [3, 'add9']],
];
// how the way up is paved, by how far the new key lies above the old one
const CLIMB = {
  3: [ // into the relative major: the same notes, seen from the bright side
    [[9, 'm7'], [5, 'add9'], [0, 'maj', 4], [7, 'sus4'], [9, 'madd9'], [5, 'maj9'], [2, 'm7'], [7, 'sus4']],
    [[9, 'madd9'], [0, 'maj', 4], [5, 'add9'], [2, 'dom', 6], [0, 'maj', 7], [4, 'dom', 8], [9, 'm7'], [10, 'add9'], [7, 'maj', 11]],   // the bass goes up a step at a time, all the way
    [[5, 'maj9'], [7, 'six'], [4, 'm7'], [9, 'madd9'], [2, 'm9'], [5, 'add9'], [7, 'sus4'], [7, 'maj']],
    [[9, 'm7'], [5, 'add9'], [0, 'add9', 4], [7, 'maj', 11], [5, 'm6'], [8, 'maj7'], [10, 'add9']],
  ],
  0: [ // the minor key turns major at the last moment
    [[0, 'min'], [10, 'maj', 2], [3, 'maj'], [5, 'm7'], [7, 'm7'], [8, 'maj7'], [10, 'add9']],
    [[8, 'maj7'], [10, 'add9'], [3, 'add9'], [5, 'm7'], [8, 'maj9'], [3, 'maj', 7], [10, 'sus4'], [10, 'maj']],
  ],
  8: [ // up through the sixth: a door in the wall
    [[4, 'm7'], [5, 'maj9'], [9, 'm7'], [7, 'maj', 11], [5, 'add9'], [2, 'm7'], [7, 'sus4'], [7, 'maj']],
    [[4, 'm7'], [9, 'madd9'], [5, 'maj9'], [0, 'maj', 4], [2, 'm9'], [5, 'add9'], [7, 'sus7']],
  ],
};
const BREATH = [[5, 'maj9', 7], [7, 'sus7'], [5, 'add9', 7], [10, 'add9', 7]];
const ARRIVE = [
  [[0, 'add9'], [7, 'maj', 11], [9, 'm7'], [5, 'maj9']],
  [[0, 'add9'], [4, 'm7'], [5, 'maj9'], [5, 'm6']],
  [[0, 'add9'], [10, 'add9', 0], [5, 'add9', 0], [0, 'maj9']],
  [[5, 'maj9'], [0, 'add9', 4], [7, 'sus4'], [9, 'm7']],
  [[0, 'add9'], [8, 'maj7'], [3, 'add9'], [10, 'add9']],
  [[0, 'maj9'], [2, 'maj', 0], [9, 'm9'], [5, 'maj9']],
];
const GLOW = [[[5, 'maj9'], [0, 'add9', 4], [2, 'm9'], [0, 'maj9']], [[0, 'maj9'], [5, 'add9', 0], [9, 'm9'], [5, 'maj9']], [[9, 'm9'], [5, 'maj9'], [0, 'add9'], [0, 'sus2']]];
const MODES = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 6, 7, 9, 11], [0, 2, 4, 5, 7, 8, 11], [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 10]];
// a tune's rhythm over one long chord, in beats, and which step of the way each note takes
const CELLS = [[3, 1, 4], [2, 2, 4], [4, 1, 3], [1.5, .5, 2, 4], [3, 1, 2, 2], [5, 1, 2], [2, 1, 1, 4]];
// ways of threading a ladder of notes
const LACE = { wave: i => i, lace: i => [0, 2, 1, 3][mod(i, 4)] + Math.floor(i / 4) * 2, hinge: i => i % 2 ? 3 + mod(i >> 1, 3) : mod(i >> 1, 5), pairs: i => (i >> 1) + (i % 2 ? 2 : 0), rolling: i => [0, 1, 2, 4, 3, 2][mod(i, 6)] + mod(Math.floor(i / 6), 3) };

export class Composer {
  constructor(seed = 1, { quick = true } = {}) { let s = seed * 16807 % 2147483647 || 1; for (let i = 0; i < 5; i++) s = s * 48271 % 2147483647; this.u = () => (s = s * 48271 % 2147483647) / 2147483647; this.low = Math.floor(this.u() * 12); this.trip = 0; this.b = 0; this.T = [0]; this.secs = []; this.last = {}; this.voicing = null; this.sung = null; this.step = 0; this.start(0, quick); }
  pick(a) { return a[Math.floor(this.u() * a.length)]; }
  any(w) { let r = this.u() * w.reduce((a, b) => a + b[1], 0); for (const [v, p] of w) if ((r -= p) <= 0) return v; return w[0][0]; }

  // ---- laying out a journey from a beat onward. from: 'drift', or 'stir' to set off at once
  start(at, quick, from = 'drift', keep = false) {
    const u = this.u; this.secs = this.secs.slice(-9); if (!keep || !this.way) { this.bpm = 55 + 9 * u(); this.up = this.any([[3, 5], [0, 4], [8, 2]]); this.high = mod(this.low + this.up); }
    this.way = { drift: this.other('drift', DRIFT), climb: this.other('climb' + this.up, CLIMB[this.up]), breath: this.pick(BREATH), arrive: this.other('arrive', ARRIVE), glow: this.other('glow', GLOW) }; this.triple = u() < .35; this.lace = [this.pick(Object.keys(LACE)), this.pick(['wave', 'lace', 'pairs'])]; this.skins = this.any([['none', 4], ['strokes', 4], ['roll', 2]]); this.sky = u() < .55; this.sings = u() < .75; this.dir = 1; this.cellA = this.pick(CELLS); this.cellB = this.pick(CELLS.filter(c => c !== this.cellA)); this.tune = null; this.swell = .3 + .3 * u();
    const bars = quick ? { drift: 6, stir: 4, climb: 9, arrive: 16, glow: 6 } : { drift: 12 + 4 * Math.floor(u() * 3), stir: 6 + 2 * Math.floor(u() * 2), climb: 12 + 2 * Math.floor(u() * 3), arrive: 16 + 8 * Math.floor(u() * 2), glow: 8 + 2 * Math.floor(u() * 2) };
    this.secs = this.secs.filter(s => s.at < at).map(s => s.end > at ? { ...s, end: at } : s); let b = at; const lay = (name, n, key, chords) => { const s = { name, at: b, end: b + n, key, chords: chords(b, n) }; this.secs.push(s); b += n; }, round = (P, len) => (a, n) => { const L = []; for (let i = 0, x = a; x < a + n - .01; i++) { const d = Math.min(len(i, x - a, n), a + n - x); L.push({ at: x, len: d, c: P[i % P.length], turn: Math.floor(i / P.length) }); x += d; } return L; };
    if (from === 'drift') lay('drift', bars.drift * 4, this.low, round(this.way.drift, () => 8)); lay('stir', bars.stir * 4, this.low, round(this.way.drift, () => 8));
    // the harmony moves faster the higher it gets, and the last chords are the ones that lean furthest forward
    lay('climb', bars.climb * 4, this.high, (a, n) => { const P = this.way.climb, W = P.map((_, i) => i < P.length * .4 ? 8 : i < P.length * .75 ? 4 : 4), sum = W.reduce((x, y) => x + y), L = []; let left = n - sum, x = a, k = 0; const add = (c, d) => { L.push({ at: x, len: d, c, turn: 0 }); x += d; }; while (left >= 8) { add(P[k++ % Math.min(4, P.length)], 8); left -= 8; } if (left > 0) W[0] += left; P.forEach((c, i) => add(c, W[i])); const over = x - (a + n); if (over > 0) { for (const q of L) q.len *= n / (n + over); let y = a; for (const q of L) { q.len = Math.max(2, Math.round(q.len / 2) * 2); q.at = y; y += q.len; } } let y = a; const out = []; for (const q of L) { if (y >= a + n) break; q.at = y; q.len = Math.min(q.len, a + n - y); y += q.len; out.push(q); } if (y < a + n) out.at(-1).len += a + n - y; const end = out.at(-1); end.c = P.at(-1); return out; });
    lay('hold', this.pick([5, 6, 6, 7]), this.high, (a, n) => [{ at: a, len: n, c: this.way.breath, turn: 0 }]); lay('arrive', bars.arrive * 4, this.high, round(this.way.arrive, () => 8)); lay('glow', bars.glow * 4, this.high, round(this.way.glow, () => 8)); this.end = b; this.clock(at);
  }
  other(k, A) { const was = this.last[k]; let i = Math.floor(this.u() * A.length); if (A.length > 1 && i === was) i = (i + 1) % A.length; this.last[k] = i; return A[i]; }
  // when each beat falls. It leans back a little before the breath, and the breath takes as long as it takes
  clock(from) { this.T.length = Math.min(this.T.length, from + 1); for (let b = from; b < this.end; b++) { const s = this.sec(b), k = (b - s.at) / (s.end - s.at), left = s.end - b; let d = 60 / this.bpm; if (s.name === 'climb') d *= mix(1, .955, k) * (left <= 4 ? 1 + .035 * (5 - left) : 1); if (s.name === 'hold') d *= 1.08; if (s.name === 'arrive') d *= mix(1.05, 1, clamp((b - s.at) / 16, 0, 1)); if (s.name === 'glow') d *= mix(1, 1.08, k); this.T[b + 1] = this.T[b] + d; } }
  time(b) { const i = Math.floor(b); return this.T[i] + (b - i) * ((this.T[i + 1] ?? this.T[i] + 1) - this.T[i]); }
  sec(b) { return this.secs.findLast(s => s.at <= b) || this.secs[0]; }
  chordAt(b) { const s = this.sec(b); return s.chords.findLast(c => c.at <= b) || s.chords[0]; }
  spell(s, c) { const [r, kind, bass] = c.c, root = mod(s.key + r); return { root, pcs: KIND[kind].map(x => mod(root + x)), color: KIND[kind].slice(0, 2).map(x => mod(root + x)), bass: mod(s.key + (bass ?? r)), kind }; }
  // the notes a tune may step on: the plainest scale of the key that holds the whole chord, so a borrowed chord brings its own steps with it
  scale(s, ch) { const k = s.name === 'drift' || s.name === 'stir' ? s.key + 3 : s.key, fit = MODES.find(M => ch.pcs.every(p => M.includes(mod(p - k)))) || MODES[0]; return new Set([...fit.map(x => mod(k + x)), ...ch.pcs]); }

  // ---- voices: of all the ways to lay a chord out, the one that moves least from the last, keeps clear water between low notes and puts the top note where the line wants it
  lay(ch, n, lo, hi, top, prev) {
    const pool = []; for (let m = lo; m <= hi; m++) if (ch.pcs.includes(mod(m))) pool.push(m); let best = null, low = 1e9; const V = new Array(n), go = (k, i) => {
      if (k === n) { let c = Math.abs(V[n - 1] - top) * .9; const have = new Set(V.map(m => mod(m))); for (const p of ch.color) if (!have.has(p)) c += 14; for (const p of ch.pcs) if (!have.has(p)) c += 3; for (let j = 0; j < n; j++) { if (prev) c += Math.min(9, Math.abs(V[j] - (prev[j] ?? V[j]))) * 1.05; if (j) { const d = V[j] - V[j - 1]; if (d === 1) c += V[j - 1] > 62 ? 4 : 14; else if (d === 2 && V[j - 1] < 57) c += 7; if (V[j - 1] < 52 && d < 5) c += 8; if (d > 9) c += (d - 9) * 1.5; if (mod(d) === 0 && ch.color.includes(mod(V[j]))) c += 3; } } if (c < low) { low = c; best = V.slice(); } return; }
      for (let j = i; j < pool.length - (n - k - 1); j++) { V[k] = pool[j]; go(k + 1, j + 1); } }; if (pool.length >= n) go(0, 0); return best || pool.slice(0, n);
  }

  // Leave the plan and go to a part of it at a time (seconds). Coming down from an arrival, the way up starts from the key it left behind
  leap(name, t) {
    const now = this.secs.findLast(s => this.T[s.at] <= t) || this.secs[0], high = ['climb', 'hold', 'arrive', 'glow'].includes(now.name) && now.key === this.high; this.secs = this.secs.filter(s => this.T[s.at] <= t); this.T.length = this.b + 1; this.T[this.b] = t;
    if (name === 'arrive' || name === 'glow') { this.start(this.b, true, 'drift', true); } else { if (high) { this.low = mod(this.high + this.any([[9, 6], [4, 2], [2, 2]])); this.trip++; this.up = this.any([[3, 5], [0, 4], [8, 2]]); this.high = mod(this.low + this.up); } this.start(this.b, true, name === 'drift' ? 'drift' : 'stir', true); }
    // throw away whatever comes before the part that was asked for
    const i = this.secs.findIndex(s => s.at >= this.b && s.name === name), cut = this.secs[i].at - this.b; this.secs = [...this.secs.filter(s => s.at < this.b).map(s => ({ ...s, end: Math.min(s.end, this.b) })), ...this.secs.slice(i).map(s => ({ ...s, at: s.at - cut, end: s.end - cut, chords: s.chords.map(q => ({ ...q, at: q.at - cut })) }))]; this.end -= cut; this.clock(this.b);
  }
  // ---- one beat of music. Returns { t, dur, events, sec, k }
  beat() {
    if (this.wait) { const s = this.sec(this.b); if (this.b >= s.end - 1 && (s.name === 'drift' || s.name === 'glow')) { this.secs = this.secs.filter(q => q.at <= this.b); this.leap('drift', this.T[this.b]); } }
    if (this.b >= this.end) { this.trip++; this.low = mod(this.high + this.any([[9, 6], [4, 2], [2, 2]])); this.start(this.b, false); }
    const b = this.b++, u = this.u, s = this.sec(b), k = (b - s.at) / (s.end - s.at), k1 = (b + 1 - s.at) / (s.end - s.at), c = this.chordAt(b), ch = this.spell(s, c), t = this.T[b], dur = this.T[b + 1] - t, E = [], put = (dt, e) => { E.push({ t: t + dt, ...e }); }, set = (p, v, d = dur, x = false) => { if (Math.abs((this.last['$' + p] ?? 1e9) - v) < Math.abs(v) * .008 + 1e-4) return; this.last['$' + p] = v; E.push({ t, k: 'set', p, v, d, x }); }, fresh = b === c.at, first = b === s.at, left = s.end - b;
    const N = s.name, breathe = Math.sin((b - s.at) * .39 + this.trip) * .5 + .5; let top = 74, lo = 50, hi = 76, v = .7, chairs = 5, at = 1.9;
    if (N === 'drift') { set('cut', curve(480, 1050, breathe * .8 + k * .25), dur, true); set('pad', .62); set('choir', this.trip % 2 && k > .4 ? .22 : 0, dur * 4); set('vowel', .05); set('glow', .10); set('t60', 9); set('air', .035, 3); set('airf', mix(500, 900, breathe), dur); set('room', 1); set('side', .86); set('wide', .85); set('damp', 4200); set('bcut', 190); top = 69 + 5 * breathe; hi = 74; v = .66; at = 2.6; }
    if (N === 'stir') { set('cut', curve(620, 950, k1), dur, true); set('pad', .64); set('choir', 0, 4); set('arp', mix(.45, .82, k1)); set('acut', curve(340, 560, k1), dur, true); set('aenv', mix(1.4, 2.4, k1)); set('adec', .32); set('echo', .42); set('tap', this.triple ? dur : dur * .75); set('glow', .12); set('air', .03); set('t60', 8); top = 72; v = .66; at = 2.2; }
    if (N === 'climb') { const h = ease(k1); set('cut', curve(950, 3900, k1 ** 1.25), dur, true); set('pad', mix(.62, .74, h)); set('choir', k1 < .4 ? 0 : mix(0, .62, (k1 - .4) / .6), dur * 2); set('vowel', mix(.08, .42, k1)); set('arp', mix(.82, .96, k1)); set('acut', curve(520, 2300, k1 ** 1.1), dur, true); set('aenv', mix(2.4, 4.2, k1)); set('adec', mix(.32, .62, k1)); set('echo', mix(.42, .55, k1)); set('tap', this.triple ? dur : dur * .75); set('t60', mix(7.5, 6, k1)); set('glow', mix(.12, .26, h)); set('air', mix(.03, .06, h)); set('airf', curve(700, 1800, k1), dur, true); set('side', mix(.86, .98, h)); set('wide', mix(.85, 1.1, h)); set('bcut', mix(200, 330, h)); set('damp', curve(4200, 7000, k1), dur, true); top = mix(71, 82, h); hi = mix(76, 86, h) | 0; lo = 51; v = mix(.66, .92, h); at = mix(1.9, .7, h); chairs = 5 + (k > .5 ? 1 : 0); }
    if (N === 'hold') { const q = clamp(k1 / .86, 0, 1); set('cut', curve(2400, 420, q), dur, true); set('pad', mix(.62, .05, q)); set('choir', mix(.55, .04, q)); set('vowel', mix(.4, 0, q)); set('arp', 0, dur * 2); set('echo', k < .4 ? .82 : .3, dur); set('glow', .42); set('t60', 13); set('air', mix(.05, .24, q ** 1.6)); set('airf', curve(700, 3200, q), dur, true); if (left <= 1) { set('air', 0, .12); set('room', .16, dur * .7); set('pad', 0, .3); set('choir', 0, .3); } top = 84; lo = 62; hi = 86; chairs = 3; v = .6; at = 1.2; }
    if (N === 'arrive') { const age = b - s.at, h = age < 32 ? Math.exp(-age / 17) : .72 * Math.exp(-(age - 32) / 20), inC = (b - c.at) / c.len, sw = .82 + .36 * Math.sin(Math.PI * Math.min(1, inC * 1.15 + .12)); set('cut', curve(1500, 8200, h * .90 + .16 * (sw - .82) / .36), age ? dur : .30, true); set('pad', mix(.62, .90, h) * (age < 8 ? 1 : sw), age ? dur : .05); set('choir', mix(.62, 1.05, h), age ? dur : .25); set('vowel', age < 4 ? 1 : .55 + .45 * breathe, age ? dur : 2.6); set('arp', mix(.50, .95, h), age ? dur : .02); set('acut', curve(1200, 2600, h), age ? dur : .02, true); set('aenv', 3); set('adec', .8); set('echo', .5); set('tap', this.triple ? dur : dur * .75); set('glow', mix(.22, .36, h)); set('t60', 11, .5); set('air', .05, 1); set('airf', 2600, 1); set('room', 1.1, age ? dur : .02); set('side', mix(.96, 1.08, h)); set('wide', 1.15); set('damp', 7600); set('bcut', mix(260, 420, h), age ? dur : .02); top = 79 + 4 * Math.sin((age / 8) * 1.2); lo = 52; hi = 84; chairs = 6; v = .9; at = age ? 1.4 : .035; }
    if (N === 'glow') { set('cut', curve(1700, 620, k1), dur, true); set('pad', mix(.72, .62, k1)); set('choir', mix(.5, .0, k1)); set('vowel', mix(.5, .1, k1)); set('arp', mix(.34, .12, k1)); set('acut', curve(1200, 600, k1), dur, true); set('glow', .32); set('t60', 13); set('side', .94); set('damp', curve(7000, 4400, k1), dur, true); set('air', .04); set('bcut', 220); top = 79 - 8 * k; hi = 80; v = .7; at = 2.4; }

    if (N === 'arrive' || N === 'climb') set('bass', N === 'climb' ? 1 : mix(1, .38, ease(clamp((b + 1 - c.at) / c.len * 1.25, 0, 1))), dur); else set('bass', 1, .05); if (fresh) {
      if (N === 'arrive') { E.push({ t: t - .001, k: 'set', p: 'bass', v: 1, d: .03 }); this.last.$bass = 1; }
      this.now = ch; const V = this.lay(ch, chairs, lo, hi, top, this.voicing && this.voicing.length === chairs ? this.voicing : this.voicing ? [...this.voicing.slice(0, chairs), ...Array(Math.max(0, chairs - this.voicing.length)).fill(undefined)] : null); this.voicing = V; let r = 36; while (mod(r) !== ch.bass) r++; if (r > 45) r -= 12;
      // the strings. Chairs that keep their note keep playing; some that move by a step slide there
      if (N === 'drift' || N === 'stir') { /* each chord leans in and lets go */ v *= .9 + .2 * u(); } const rel = N === 'arrive' ? 1.6 : N === 'climb' ? 1.4 : 2.1, strum = N === 'arrive' && first ? 0 : N === 'climb' ? .12 : .30; const low2 = r + 19 > 57 ? r + 7 + (ch.pcs.includes(mod(r + 7)) ? 0 : 5) : r + 12 + (ch.pcs.includes(mod(r + 7)) ? 7 : 12), roof = V.at(-1) + 12; V.forEach((m, i) => put(i * strum * (.6 + .8 * u()) * .5, { k: 'pad', s: i, m, v: v * (.82 + .18 * u()) * (i === V.length - 1 ? .92 : 1), a: at * (.8 + .5 * u()), r: rel / 2.2, g: u() < .3 && N !== 'arrive' ? .35 : 0, pan: (i % 2 ? 1 : -1) * (.15 + .11 * i) })); for (let i = V.length; i < 8; i++) put(0, { k: 'pad', s: i, m: null, r: 1.2 }); const wide = N === 'arrive' || (N === 'climb' && k > .6) || N === 'glow';
      if (N !== 'hold') { put(0, { k: 'pad', s: 8, m: r + 12, v: v * .78, a: at, r: 1.4, pan: 0 }); if (wide && low2 !== r + 12 && !V.includes(low2)) put(0, { k: 'pad', s: 9, m: low2, v: v * .55, a: at * 1.2, r: 1.4 }); else put(0, { k: 'pad', s: 9, m: null, r: 1.4 }); if (N === 'arrive' && roof <= 95) put(.05, { k: 'pad', s: 10, m: roof, v: .30, a: at * 2 + .2, r: 1.6, pan: .5 }); else put(0, { k: 'pad', s: 10, m: null, r: 1.6 }); } else for (const i of [8, 9, 10]) put(0, { k: 'pad', s: i, m: null, r: .7 });
      // the choir takes the middle of the chord, an octave of the top at the height of it
      if ((N === 'climb' && k1 > .4) || N === 'hold' || N === 'arrive' || N === 'glow' || (N === 'drift' && this.trip % 2)) { const C = this.lay(ch, 4, 53, N === 'arrive' ? 79 : 74, N === 'arrive' ? 76 : 71, this.sung); this.sung = C; C.forEach((m, i) => put(.04 * i, { k: 'choir', s: i, m, v: .8 * (N === 'hold' ? .7 : 1), a: N === 'arrive' && first ? .16 : 1.5, r: 1.3 })); } else for (let i = 0; i < 4; i++) put(0, { k: 'choir', s: i, m: null, r: 1.5 });
      // deep down: now and then while it drifts, a tide under the climb, and the ground itself when it arrives
      let d = 24; while (mod(d) !== ch.bass) d++; if (d < 28) d += 12; const len = this.time(Math.min(s.end, c.at + c.len)) - t; const deep = N === 'drift' ? u() < this.swell : N === 'stir' ? u() < .5 : N === 'climb' ? k > .25 : N === 'arrive' ? b - s.at < 24 || ch.bass !== this.under || u() < .35 : N === 'glow' ? u() < .4 : false; if (deep) this.under = ch.bass; if (deep) { put(0, { k: 'bass', m: d, v: N === 'arrive' ? 1 : N === 'climb' ? mix(.5, .85, k) : .62, a: N === 'arrive' ? (first ? .012 : .10) : N === 'climb' ? .5 : 1.5, g: N === 'arrive' && !first ? .09 : .02 }); put(Math.max(.6, len - (N === 'arrive' ? .25 : 1.1)), { k: 'bass', m: null, r: N === 'arrive' ? .5 : 1.1 }); }
      if (N === 'arrive' && this.sings && b - s.at >= 16) this.sing(put, s, c, b, t);
    }
    if (first && N === 'hold') { put(0, { k: 'bass', m: null, r: .5 }); put(0, { k: 'lead', m: null, r: .6 }); }

    // ---- plucks: a ladder of chord notes whose foot and head rise with the climb
    const arps = N === 'stir' || N === 'climb' || (N === 'arrive' && b - s.at < 48) || (N === 'glow' && k < .4); if (arps) {
      const near = N === 'stir' ? .12 * k : N === 'climb' ? .12 + .88 * k ** 1.15 : 1, foot = N === 'arrive' ? 67 : mix(50, 66, near), head = N === 'arrive' ? 98 : mix(70, 93, near), L = []; for (let m = Math.round(foot); m <= head; m++) if (ch.pcs.includes(mod(m)) && !(ch.kind.startsWith('maj') && ch.kind !== 'maj' && mod(m - ch.root) === 0 && L.includes(m - 1))) L.push(m);
      const g = this.triple ? (N === 'stir' ? 3 : N === 'climb' ? (k > .62 ? 6 : 3) : 3) : (N === 'stir' ? 2 : N === 'climb' ? (k > .30 ? 4 : 2) : 4), f = LACE[N === 'climb' && k > .5 ? this.lace[1] : this.lace[0]], n = L.length, turn = 2 * (n - 1), fold = x => { const y = mod(x, turn); return y < n ? y : turn - y; }, fade = N === 'arrive' ? 1 - clamp((b - s.at - 20) / 28, 0, 1) : N === 'glow' ? .5 * (1 - k / .4) : 1;
      for (let i = 0; i < g; i++) {
        const q = this.step++, x = i / g * dur + (u() - .5) * .010, beatOf = (b - s.at) % 4, G = this.triple ? g * 2 : 8, z = (beatOf * g + i) % G, hit = this.triple ? z % 3 === 0 : z === 0 || z === 3 || z === 6; let m, vel, pan;
        if (N === 'arrive' || N === 'glow') { const w = (beatOf * g + i) % (2 * g), from = n - 1 - [0, 2, 1, 3][Math.floor(b / 2) % 4]; m = L[clamp(from - w, 0, n - 1)]; vel = (.62 - .34 * w / (2 * g)) * (.85 + .3 * u()) * (.35 + .65 * fade); if (u() > .35 + .65 * fade) continue; pan = Math.sin(q * .7) * .7; if (w === 0 && u() < .8) put(x, { k: 'bell', m: m <= 91 ? m : m - 12, v: .5 * (.5 + .5 * fade), pan: -pan, ring: 3.6 }); }
        else { if (N === 'stir' && u() > .45 + .55 * k) continue; m = L[fold(f(q))]; vel = (hit ? .86 : .52 + .1 * u()) * mix(.62, 1, near) * (.92 + .16 * Math.sin(q * .13)); pan = Math.sin(q * 2.399) * mix(.25, .75, near); }
        put(Math.max(0, x), { k: 'arp', m, v: vel, len: dur / g * (N === 'arrive' ? 2.4 : 1.25), pan });
        // and from half way up, its own reflection, higher and a moment behind
        if (N === 'climb' && k > .55 && m + 12 <= 100 && i % 2 === 0) put(Math.max(0, x) + 1.5 * dur / g, { k: 'arp', m: m + 12, v: vel * mix(.2, .5, (k - .55) / .45), len: dur / g, pan: -pan, tone: .4 });
      }
    }
    // ---- far lights: single bells high up, or three notes of the tune to come
    if (((N === 'drift' && b - s.at > 3) || N === 'glow' || (N === 'stir' && k < .5)) && u() < (N === 'glow' ? .24 : .13)) { const P = []; for (let m = 76; m <= 95; m++) if (ch.pcs.includes(mod(m))) P.push(m); const i = Math.floor(u() * P.length), n = u() < .3 ? 3 : 1, d = this.pick([1, -1]); for (let j = 0; j < n; j++) put((Math.floor(u() * 2) / 2 + j * .5) * dur, { k: 'bell', m: P[clamp(i + d * j, 0, P.length - 1)], v: (.34 + .26 * u()) * (1 - .15 * j), pan: (u() - .5) * 1.5, ring: 4.2 }); }
    // ---- drums, hardly any
    if (N === 'climb' && this.skins !== 'none') { const bar = Math.floor((b - s.at) / 4), near = (k - .5) / .5; if (near > 0 && (b - s.at) % 4 === 0 && (left <= 16 || bar % 2 === 0)) put(0, { k: 'hit', of: 'far', v: mix(.22, .55, near), wet: .8 }); if (this.skins === 'roll' && left <= 5) for (let i = 0; i < 6; i++) put(i / 6 * dur + (u() - .5) * .012, { k: 'hit', of: 'far', v: mix(.07, .36, (5 - left + i / 6) / 5) * (.85 + .3 * u()), wet: .5, pan: (i % 2 ? .12 : -.12), rate: 1.06 }); }
    if (N === 'hold' && first && this.sky) { const len = this.time(s.end) - t, whole = 7; put(Math.max(0, len - whole), { k: 'hit', of: 'sky', v: .30, wet: .25, rate: Math.max(1, whole / len) }); }
    if (N === 'arrive') { if (first) put(0, { k: 'hit', of: 'big', v: .95, wet: .55, boom: 1 }); else if (this.skins !== 'none' && (b - s.at) % 16 === 0 && b - s.at < 40) put(0, { k: 'hit', of: 'big', v: .5 - .004 * (b - s.at), wet: .6 }); }
    E.sort((p, q) => p.t - q.t); return { b, t, dur, events: E, sec: s, k };
  }
  // ---- a tune of a few long notes: the same short shape four times, higher the third time, home the fourth
  sing(put, s, c, b, t) {
    const i = Math.round((c.at - s.at) / 8) % 4, n = Math.round((c.at - s.at) / 32), ch = this.spell(s, c), S = this.scale(s, ch), tones = []; for (let m = 67; m <= 88; m++) if (ch.pcs.includes(mod(m))) tones.push(m); const want = [76, 77.5, 82, 77][i] + (n > 1 ? 1.5 : 0), was = this.tune ?? 74, aim = tones.reduce((a, m) => { const f = Math.abs(m - want) * .8 + Math.abs(m - was) * .5 + (mod(m - ch.root) === 0 && i < 3 ? 1.2 : 0); return f < a[1] ? [m, f] : a; }, [tones[0], 1e9])[0]; this.tune = aim; const cell = i === 2 ? this.cellB : this.cellA; if (c.len < 8 || s.end - b <= 8) { put(0, { k: 'lead', m: aim, v: .7, a: .5, g: .12 }); put(this.time(b + 5) - t, { k: 'lead', m: null, r: 1.4 }); return; }
    // step away from the long note and lean back toward it
    const walk = [aim], dir = i === 1 || i === 2 ? 1 : -1, next = (m, d) => { let x = m + d; while (!S.has(mod(x))) x += d; return x; }; for (let j = 1; j < cell.length; j++) walk.push(j === cell.length - 1 ? (this.u() < .5 ? next(aim, -dir) : tones.reduce((a, m) => Math.abs(m - (aim + dir * 4)) < Math.abs(a - (aim + dir * 4)) ? m : a, tones[0])) : next(walk[j - 1], dir)); if (walk.at(-1) === walk.at(-2)) walk[walk.length - 1] = next(walk.at(-2), -dir); let x = 0; walk.forEach((m, j) => { put(this.time(b + x) - t, { k: 'lead', m, v: (j ? .74 : .92) * (n > 1 ? 1 : .86), a: j ? .12 : .34, g: j ? .07 : .10 }); x += cell[j]; }); put(this.time(b + 7.5) - t, { k: 'lead', m: null, r: .9 });
  }
  // where the music is at a time: which part, how far through it, how taut, how open, and how long until it arrives
  arc(t) {
    let s = this.secs[0]; for (const q of this.secs) if (this.T[q.at] <= t) s = q; const a = this.T[s.at], z = this.T[s.end] ?? a + 1, k = clamp((t - a) / (z - a), 0, 1), age = t - a, next = this.secs.find(q => q.name === 'arrive' && this.T[q.at] > t), N = s.name; const tension = { drift: .06 + .05 * Math.sin(age * .2), stir: mix(.1, .28, k), climb: mix(.28, 1, k ** 1.25), hold: 1, arrive: 0, glow: 0 }[N], open = { drift: 0, stir: 0, climb: 0, hold: 0, arrive: .5 + .5 * Math.exp(-age / 24), glow: .5 * (1 - ease(k)) }[N];
    return { name: N, k, age, len: z - a, tension, open, until: next ? this.T[next.at] - t : Infinity, key: s.key, trip: this.trip };
  }
}
