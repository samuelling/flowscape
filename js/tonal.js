// Which key the music is in, which chord stands in it now, and how sure one can be. A piece with a page of its own says so; anything else is listened to.
// How well each of the twelve notes sits in a key is what listeners said it was (Krumhansl and Kessler, 1982).
const mod = n => ((n % 12) + 12) % 12, level = a => { const m = a.reduce((x, y) => x + y, 0) / a.length, d = Math.hypot(...a.map(v => v - m)) || 1; return a.map(v => (v - m) / d); };
const MAJOR = level([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]), MINOR = level([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]);
const TRIAD = [level([1, 0, 0, 0, .8, 0, 0, .7, 0, 0, 0, 0]), level([1, 0, 0, .8, 0, 0, 0, .7, 0, 0, 0, 0])];
const fit = (v, P, r) => { let s = 0; for (let i = 0; i < 12; i++) s += v[mod(i + r)] * P[i]; return s; };
export const NOTE = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export class Tonal {
  constructor() { this.now = new Array(12).fill(0); this.far = new Array(12).fill(0); this.clear(); }
  clear() { this.now.fill(0); this.far.fill(0); this.key = null; this.minor = false; this.root = null; this.low = false; this.sure = 0; this.given = null; this.rival = 0; this.other = 0; this.late = 0; this.beats = 0; }
  // the page says which notes stand, and usually on what
  read(A, dt) {
    for (const e of A.due) if (e.k === 'tone') this.given = e; if (A.trip !== this.trip) { this.trip = A.trip; for (let i = 0; i < 12; i++) this.far[i] *= .25; } const g = this.given; if (!g) return;
    const w = 1 - Math.exp(-dt / 20); for (let i = 0; i < 12; i++) { this.now[i] = g.pcs.includes(i) ? g.root === i ? 1.35 : 1 : 0; this.far[i] += (this.now[i] - this.far[i]) * w; }
    if (g !== this.took) { this.took = g; if (g.root == null) this.chord(0); else { this.root = g.root; this.low = g.pcs.includes(mod(g.root + 3)) && !g.pcs.includes(mod(g.root + 4)); if (!g.pcs.includes(mod(g.root + 3)) && !g.pcs.includes(mod(g.root + 4))) this.low = this.minor; } this.beats++; }
    this.settle(dt);
  }
  // nobody says: the peaks of the spectrum, folded into one octave
  listen(an, dt) {
    if ((this.late -= dt) > 0) return; const step = .1 - this.late; this.late = .1; const n = an.frequencyBinCount, F = this.F?.length === n ? this.F : (this.F = new Float32Array(n)), hz = an.context.sampleRate / an.fftSize, C = new Array(12).fill(0); an.getFloatFrequencyData(F); let top = -200; const a = Math.max(2, Math.floor(60 / hz)), b = Math.min(n - 2, Math.ceil(2200 / hz)); for (let i = a; i < b; i++) if (F[i] > top) top = F[i];
    if (top < -78) { for (let i = 0; i < 12; i++) this.now[i] *= Math.exp(-step / 1.5); return; }
    for (let i = a; i < b; i++) { const v = F[i]; if (v < top - 38 || v <= F[i - 1] || v < F[i + 1]) continue; const l = F[i - 1], r = F[i + 1], x = i + .5 * (l - r) / (l - 2 * v + r || 1), f = x * hz, m = 69 + 12 * Math.log2(f / 440), c = Math.round(m), off = m - c, low = Math.max(0, 1 - Math.abs(m - 60) / 40); C[mod(c)] += 10 ** ((v - top) / 34) * Math.exp(-off * off * 14) * (.35 + .65 * low); }
    const most = Math.max(...C, 1e-6), w = 1 - Math.exp(-step / .55), W = 1 - Math.exp(-step / 14); for (let i = 0; i < 12; i++) { const v = C[i] / most; this.now[i] += (v - this.now[i]) * w; this.far[i] += (v - this.far[i]) * W; } this.chord(step); this.settle(step);
  }
  // the common chord that explains best what sounds. It has to stay ahead for a moment before it counts
  chord(dt) {
    const v = level(this.now), S = []; for (let r = 0; r < 12; r++) for (const q of [0, 1]) S.push([fit(v, TRIAD[q], r) + (this.key === null ? 0 : .12 * fit(level(this.far), this.minor ? MINOR : MAJOR, 0) + .10 * (this.home(r, q))), r, q]); S.sort((a, b) => b[0] - a[0]); const [s, r, q] = S[0], id = r * 2 + q; if (this.root === r && this.low === !!q) { this.hold = 0; return; }
    this.hold = id === this.next ? (this.hold || 0) + dt : 0; this.next = id; if (this.root === null || !dt || (s > .55 && this.hold > .25)) { this.root = r; this.low = !!q; this.hold = 0; this.beats++; }
  }
  // does this chord belong to the key?
  home(r, q) { const d = mod(r - this.key), H = this.minor ? [[0, 1], [3, 0], [5, 1], [7, 1], [7, 0], [8, 0], [10, 0]] : [[0, 0], [2, 1], [4, 1], [5, 0], [7, 0], [9, 1]]; return H.some(([a, b]) => a === d && b === q) ? 1 : 0; }
  settle(dt) {
    const v = level(this.far); let best = -2, k = 0, m = 0, two = -2; for (let r = 0; r < 12; r++) for (const q of [0, 1]) { const s = fit(v, q ? MINOR : MAJOR, r); if (s > best) { two = best; best = s; k = r; m = q; } else if (s > two) two = s; } const id = k * 2 + m, mine = this.key === null ? -2 : fit(v, this.minor ? MINOR : MAJOR, this.key);
    this.sure += (Math.max(0, Math.min(1, (best - .45) * 2.2)) - this.sure) * Math.min(1, dt / 3); if (this.key !== null && id === this.key * 2 + +this.minor) { this.rival = 0; return; }
    this.rival = id === this.other ? this.rival + dt : 0; this.other = id; if (this.key === null || (best > mine + .05 && this.rival > 2.5)) { this.key = k; this.minor = !!m; this.rival = 0; this.turned = (this.turned || 0) + 1; }
  }
  // how far the chord stands from home, in fifths: 0 at home, 6 as far as it goes
  get away() { return this.key === null || this.root === null ? 0 : Math.abs(((mod((this.root - (this.low && !this.minor ? -3 : 0) - this.key + (this.minor && !this.low ? -3 : 0)) * 7) + 6) % 12) - 6); }
  say() { return this.key === null ? '' : `${NOTE[this.key]} ${this.minor ? 'minor' : 'major'}`; }
}
