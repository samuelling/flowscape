// Ascent, the instrument: a bank of analog-style pads, a choir made of formants, plucked arpeggios, glass bells, a deep bass, a singing lead, a few drums, and a very large room.
// Runs in an audio worklet. Nothing here knows about music; it is told what to play and when. Plain enough to run in Node, so it can be tested without a browser.
const TAU = Math.PI * 2, SIZE = 2048, hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// one turn of a sawtooth and of a square, with only as many harmonics as fit under the limit of hearing: a table for each octave, so nothing ever aliases
function tables(sr) {
  const saw = [], square = []; for (let o = 0; o < 11; o++) { const top = Math.max(1, Math.floor(Math.min(19000, sr * .45) / (27.5 * 2 ** (o + 1)))), S = new Float32Array(SIZE + 1), Q = new Float32Array(SIZE + 1); for (let k = 1; k <= top; k++) { const w = Math.PI * k / (top + 1), a = Math.sin(w) / w / k * .62; for (let i = 0; i < SIZE; i++) { const s = Math.sin(TAU * ((k * i) % SIZE) / SIZE) * a; S[i] += s; if (k & 1) Q[i] += s * 1.25; } } S[SIZE] = S[0]; Q[SIZE] = Q[0]; saw.push(S); square.push(Q); }
  const sine = new Float32Array(SIZE + 1); for (let i = 0; i <= SIZE; i++) sine[i] = Math.sin(TAU * i / SIZE); return { saw, square, sine };
}
const octave = f => clamp(Math.floor(Math.log2(f / 27.5)), 0, 10);

// Two poles of a filter that stays in tune however fast it is swept. Four in a row of these make the pads.
class Pole2 { constructor() { this.a = 0; this.b = 0; this.set(.1, .7); } set(g, q) { this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; } low(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v2; } band(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v1 * this.k; } }
const wind = (fc, sr) => Math.tan(Math.PI * clamp(fc, 16, sr * .45) / sr);

// A swell: rises along an S, falls away like a string. on(): from silence; off(): let go
class Swell { constructor(sr) { this.sr = sr; this.v = 0; this.e = 0; this.up = 0; this.live = false; this.dn = 1; } on(a) { this.e = 0; this.up = 1 / Math.max(1, a * this.sr); this.live = true; this.held = true; } off(r) { this.held = false; this.dn = Math.exp(-1 / (r * this.sr)); } next() { if (this.held) { if (this.e < 1) { this.e += this.up; if (this.e > 1) this.e = 1; this.v = this.e * this.e * (3 - 2 * this.e); } } else { this.v *= this.dn; if (this.v < 2e-5) { this.v = 0; this.live = false; } } return this.v; } }

class Pad {
  constructor(d) { this.d = d; this.ph = Float64Array.from({ length: 4 }, () => d.rnd()); this.walk = new Float32Array(4); this.s = new Swell(d.sr); this.fl = [new Pole2(), new Pole2()]; this.fr = [new Pole2(), new Pole2()]; this.lfo = d.rnd() * TAU; this.rate = .05 + .13 * d.rnd(); this.inc = new Float64Array(4); this.f = 0; }
  on(m, v, a, { glide = 0, from = null, pan = 0 } = {}) { this.m = m; this.to = m; this.at = glide && from !== null ? from : m; this.gl = glide ? 1 - Math.exp(-1 / (glide * this.d.sr / 32)) : 1; this.v = v; this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.414; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.414; if (!this.s.live) for (const p of [...this.fl, ...this.fr]) p.a = p.b = 0; this.s.on(a); }
  off(r) { this.s.off(r); }
  run(L, R, o, n) {
    const d = this.d, P = d.P, { ph, inc, walk } = this, [l1, l2] = this.fl, [r1, r2] = this.fr; const det = [-11, 12, -4.5, 5.5];
    for (let i = o; i < o + n;) {
      const z = Math.min(o + n, i + 32); this.at += (this.to - this.at) * this.gl; this.lfo += this.rate * TAU * 32 / d.sr; const wide = P.wide.v; for (let k = 0; k < 4; k++) { walk[k] += (d.rnd() - .5) * .5 - walk[k] * .004; inc[k] = hz(this.at + (det[k] * wide + walk[k]) / 100) / d.sr; } const f0 = hz(this.at), T = d.T.saw[octave(f0)], e = this.s.v;
      const fc = P.cut.v * 2 ** ((this.at - 57) / 12 * .42) * (.42 + .58 * e) * 2 ** (.22 * Math.sin(this.lfo)), g = wind(fc, d.sr), q = P.res.v; l1.set(g, .56); l2.set(g, q); r1.set(g, .56); r2.set(g, q);
      const lv = this.v * .23, gl = this.gL * lv, gr = this.gR * lv;
      for (; i < z; i++) { let a, b, c, e4, x, j; x = ph[0] * SIZE; j = x | 0; a = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[1] * SIZE; j = x | 0; b = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[2] * SIZE; j = x | 0; c = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[3] * SIZE; j = x | 0; e4 = T[j] + (T[j + 1] - T[j]) * (x - j); for (let k = 0; k < 4; k++) if ((ph[k] += inc[k]) >= 1) ph[k] -= 1; const s = this.s.next(); L[i] += l2.low(l1.low(a + .55 * c + .25 * e4)) * s * gl; R[i] += r2.low(r1.low(b + .55 * e4 + .25 * c)) * s * gr; }
    }
  }
}

// a section of the choir on one note: three singers who never quite agree
class Voice {
  constructor(d) { this.d = d; this.ph = Float64Array.from({ length: 3 }, () => d.rnd()); this.vib = Float64Array.from({ length: 3 }, () => d.rnd() * TAU); this.vr = Float32Array.from({ length: 3 }, () => 4.6 + 1.1 * d.rnd()); this.walk = new Float32Array(3); this.s = new Swell(d.sr); this.inc = new Float64Array(3); }
  on(m, v, a) { this.m = m; this.v = v; this.t = 0; this.s.on(a); } off(r) { this.s.off(r); }
  run(L, R, o, n) {
    const d = this.d, { ph, inc, vib, walk } = this, T = d.T.saw[octave(hz(this.m))], D = [-7, 1, 8]; for (let i = o; i < o + n;) {
      const z = Math.min(o + n, i + 32), dt = 32 / d.sr; this.t += dt; const dep = 11 * Math.min(1, this.t / 1.6); for (let k = 0; k < 3; k++) { vib[k] += this.vr[k] * TAU * dt; walk[k] += (d.rnd() - .5) * .9 - walk[k] * .006; inc[k] = hz(this.m + (D[k] + dep * Math.sin(vib[k]) + walk[k]) / 100) / d.sr; } const lv = this.v * .2;
      for (; i < z; i++) { let x = ph[0] * SIZE, j = x | 0; const a = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[1] * SIZE; j = x | 0; const b = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[2] * SIZE; j = x | 0; const c = T[j] + (T[j + 1] - T[j]) * (x - j); for (let k = 0; k < 3; k++) if ((ph[k] += inc[k]) >= 1) ph[k] -= 1; const s = this.s.next() * lv; L[i] += (a + .7 * b + .25 * c) * s; R[i] += (c + .7 * b + .25 * a) * s; }
    }
  }
}
// what a throat does to it. oo, then ah: frequency, width and level of five resonances
const OO = [[330, 70, 1], [640, 80, .42], [2500, 140, .05], [3100, 160, .035], [4200, 220, .01]], AH = [[740, 90, 1], [1130, 100, .72], [2650, 140, .16], [3250, 170, .12], [4600, 260, .04]];

class Pluck {
  constructor(d) { this.d = d; this.ph = Float64Array.from({ length: 3 }, () => d.rnd()); this.fl = [new Pole2(), new Pole2()]; this.fr = [new Pole2(), new Pole2()]; this.live = false; this.age = 0; }
  on(m, v, { pan = 0, len = .3, tone = 0 } = {}) { const d = this.d, f = hz(m); this.m = m; this.v = v; this.t = 0; this.len = len; this.live = true; this.age = d.clock; this.amp = 0; this.tone = tone; this.inc = [hz(m - .035) / d.sr, hz(m + .04) / d.sr, f / 2 / d.sr]; this.T = d.T.saw[octave(f)]; this.Q = d.T.square[octave(f / 2)]; this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.414; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.414; for (const p of [...this.fl, ...this.fr]) p.a = p.b = 0; }
  run(L, R, o, n) {
    const d = this.d, P = d.P, { ph, inc, T, Q } = this, [l1, l2] = this.fl, [r1, r2] = this.fr, dec = P.adec.v * 2 ** ((72 - this.m) / 40); for (let i = o; i < o + n;) {
      const z = Math.min(o + n, i + 16), t = this.t, fc = P.acut.v * 2 ** ((this.m - 60) / 12 * .5) * (1 + (P.aenv.v * (.45 + .75 * this.v)) * Math.exp(-t / (.05 + dec * .34))) * (1 + this.tone * .6), g = wind(fc, d.sr), q = P.ares.v; l1.set(g, .6); l2.set(g, q); r1.set(g, .6); r2.set(g, q);
      const want = Math.exp(-t / dec) * (t > this.len ? Math.exp(-(t - this.len) / .09) : 1) * Math.min(1, (t + 16 / d.sr) / .004) * this.v * .46, da = (want - this.amp) / (z - i); if (t > .05 && want < 3e-5) { this.live = false; return; }
      for (; i < z; i++) { let x = ph[0] * SIZE, j = x | 0; const a = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[1] * SIZE; j = x | 0; const b = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[2] * SIZE; j = x | 0; const c = (Q[j] + (Q[j + 1] - Q[j]) * (x - j)) * .42; for (let k = 0; k < 3; k++) if ((ph[k] += inc[k]) >= 1) ph[k] -= 1; this.amp += da; L[i] += l2.low(l1.low(a + .35 * b + c)) * this.amp * this.gL; R[i] += r2.low(r1.low(b + .35 * a + c)) * this.amp * this.gR; } this.t += 16 / d.sr;
    }
  }
}

// struck glass: a few pure tones, each fading at its own speed, the lowest a hair out of tune with itself so it shimmers
const GLASS = [[1, 1, 1], [1.0016, .55, 1.1], [2.003, .32, .62], [3.98, .10, .30], [5.42, .085, .17], [9.1, .03, .07]];
class Bell {
  constructor(d) { this.d = d; this.ph = new Float64Array(6); this.live = false; this.age = 0; }
  on(m, v, { pan = 0, ring = 3.2 } = {}) { const d = this.d, f = hz(m); this.v = v; this.live = true; this.age = d.clock; this.t = 0; this.inc = GLASS.map(g => f * g[0] / d.sr); this.a = GLASS.map((g, i) => f * g[0] < d.sr * .42 ? g[1] * (i > 1 ? .35 + .65 * v : 1) * v * .16 : 0); this.dn = GLASS.map(g => Math.exp(-1 / (ring * g[2] * 2 ** ((76 - m) / 30) * .42 * d.sr))); this.ph.fill(0); this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.414; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.414; }
  run(L, R, o, n) { const S = this.d.T.sine, { ph, inc, a, dn } = this, at = 1 / (.003 * this.d.sr); for (let i = o; i < o + n; i++) { let s = 0; for (let k = 0; k < 6; k++) { if (a[k] < 1e-6) continue; const x = ph[k] * SIZE, j = x | 0; s += (S[j] + (S[j + 1] - S[j]) * (x - j)) * a[k]; a[k] *= dn[k]; if ((ph[k] += inc[k]) >= 1) ph[k] -= 1; } if (this.t < 1) { this.t = Math.min(1, this.t + at); s *= this.t; } L[i] += s * this.gL; R[i] += s * this.gR; } if (a[0] < 1e-5) this.live = false; }
}

// one string at a time, low or singing: slides into its notes
class Solo {
  constructor(d, low) { this.d = d; this.low = low; this.ph = Float64Array.from({ length: 4 }, () => d.rnd()); this.s = new Swell(d.sr); this.fl = [new Pole2(), new Pole2()]; this.fr = [new Pole2(), new Pole2()]; this.vib = 0; this.at = this.to = low ? 36 : 72; this.gain = 0; this.t = 0; }
  on(m, v, a, glide) { const fresh = !this.s.live || this.s.v < .02; this.to = m; if (fresh) { this.at = m; } this.gl = 1 - Math.exp(-32 / this.d.sr / Math.max(.004, glide)); this.v = v; this.t = 0; if (this.s.held && !fresh) { this.s.e = Math.min(1, this.s.e); } else { const was = this.s.v; this.s.on(a); if (!fresh) { let e = 0; while (e * e * (3 - 2 * e) < was && e < 1) e += .01; this.s.e = e; } } }
  off(r) { this.s.off(r); }
  run(L, R, o, n) {
    const d = this.d, P = d.P, { ph } = this, [l1, l2] = this.fl, [r1, r2] = this.fr, S = d.T.sine; for (let i = o; i < o + n;) {
      const z = Math.min(o + n, i + 32), dt = 32 / d.sr; this.at += (this.to - this.at) * this.gl; this.t += dt; this.vib += 5.1 * TAU * dt; const m = this.at + (this.low ? 0 : .11 * Math.sin(this.vib) * clamp((this.t - .35) / 1.1, 0, 1)), f = hz(m), T = d.T.saw[octave(f)], w = this.low ? .045 : .085, a = hz(m - w) / d.sr, b = hz(m + w) / d.sr, c = f / d.sr, e = f / (this.low ? 1 : 2) / d.sr; this.gain += (this.v - this.gain) * .12;
      const env = this.s.v, fc = this.low ? P.bcut.v * (.45 + .75 * env) : P.lcut.v * 2 ** ((m - 72) / 12 * .5) * (.30 + .85 * env * this.gain), g = wind(fc, d.sr), q = this.low ? .9 : 1.0; l1.set(g, .56); l2.set(g, q); r1.set(g, .56); r2.set(g, q); const lv = this.gain * (this.low ? .40 : .40), sub = this.low ? P.sub.v : .28;
      for (; i < z; i++) { let x = ph[0] * SIZE, j = x | 0; const p = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[1] * SIZE; j = x | 0; const u = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[2] * SIZE; j = x | 0; const v = T[j] + (T[j + 1] - T[j]) * (x - j); x = ph[3] * SIZE; j = x | 0; const y = (S[j] + (S[j + 1] - S[j]) * (x - j)) * sub; ph[0] += a; ph[1] += b; ph[2] += c; ph[3] += e; for (let k = 0; k < 4; k++) if (ph[k] >= 1) ph[k] -= 1; const s = this.s.next() * lv; let A = l2.low(l1.low(p + .6 * v)) + y, B = r2.low(r1.low(u + .6 * v)) + y; if (this.low) { const mid = (A + B) * .5; A = B = Math.tanh(mid * 1.25) * .9; } L[i] += A * s; R[i] += B * s; }
    }
  }
}

// ---- things that are struck, worked out once in advance
// A big drum: a skin has overtones that are nowhere near a tune, all of them sagging in pitch just after the blow, and a felt beater that gives a dull knock
export function drum(sr, rnd, { f = 52, size = 1, soft = .5 } = {}) {
  const n = Math.floor(sr * 5.2 * size), o = new Float32Array(n), M = [[1, 1, 2.4], [1.504, .55, 1.1], [1.742, .42, .9], [2.0, .34, .72], [2.245, .26, .6], [2.494, .2, .5], [2.8, .17, .42], [3.17, .13, .33], [3.6, .10, .26], [4.12, .075, .2], [4.9, .05, .15]];
  for (const [r, a, d] of M) { let p = rnd(); const k = f * r * (1 + (rnd() - .5) * .012), g = a * (r > 1.2 ? (1 - soft * .72) : 1); for (let i = 0; i < n; i++) { const t = i / sr, e = Math.exp(-t / (d * size * .62)); if (e < 1e-4) break; p += k * (1 + .42 * Math.exp(-t / .034) + .05 * Math.exp(-t / .3)) / sr; o[i] += Math.sin(TAU * p) * e * g; } }
  const lp = new Pole2(), hp = new Pole2(); lp.set(wind(900 + 2600 * (1 - soft), sr), .7); hp.set(wind(140, sr), .8); for (let i = 0; i < sr * .09; i++) { const t = i / sr, x = (rnd() * 2 - 1) * Math.exp(-t / .011); o[i] += (lp.low(x) - .4 * hp.low(x)) * 1.7 * (1 - soft * .6); }
  let pk = 0; for (let i = 0; i < n; i++) { const t = i / sr; o[i] = Math.tanh(o[i] * .75) * Math.min(1, t / .0022); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] *= .92 / pk * Math.min(1, (n - i) / (sr * .3)); return o;
}
// A cymbal brought up from nothing with soft mallets: a hundred stiff overtones, the high ones waking last
export function roll(sr, rnd, len = 7) {
  const n = Math.floor(sr * (len + .25)), L = new Float32Array(n), R = new Float32Array(n), K = 90; for (let k = 0; k < K; k++) { const f = 310 * 2 ** (rnd() * 4.9), w = TAU * f / sr, dec = Math.exp(-1 / (sr * (.25 + .5 * rnd()))), wake = .25 + .62 * Math.log2(f / 310) / 4.9, pan = rnd(), a = .9 / Math.sqrt(1 + f / 2200); let y1 = 0, y2 = 0; const c = 2 * dec * Math.cos(w), d2 = dec * dec; for (let i = 0; i < n; i++) { const t = i / sr / len, u = t < 1 ? Math.max(0, (t - wake * .55) / (1 - wake * .55)) : 0, x = (rnd() * 2 - 1) * u * u * u * a * Math.sin(w); const y = x + c * y1 - d2 * y2; y2 = y1; y1 = y; L[i] += y * (1 - pan * .8); R[i] += y * (.2 + pan * .8); } }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < n; i++) { const g = .9 / pk * (i / sr > len ? Math.max(0, 1 - (i / sr - len) / .25) : 1); L[i] *= g; R[i] *= g; } return [L, R];
}

// ---- the room: sixteen seconds of dark, wide air. Eight long echoes feed one another, each drifting a little so no two repeats line up; an octave above what is in the air can be fed back in, and then it glows.
export class Room {
  constructor(sr, rnd) {
    this.sr = sr; const ms = [71.3, 83.9, 97.1, 109.7, 127.3, 139.1, 157.7, 173.9]; this.len = ms.map(m => m * 1.34 * sr / 1000); this.max = 2 ** Math.ceil(Math.log2(Math.max(...this.len) + 600)); this.mask = this.max - 1; this.buf = ms.map(() => new Float32Array(this.max)); this.w = 0; this.lp = new Float64Array(8); this.hp = new Float64Array(8); this.lfo = Float64Array.from(ms, () => rnd() * TAU); this.lr = Float32Array.from(ms, () => (.07 + .16 * rnd()) * TAU / sr * 32); this.off = new Float32Array(8); this.doff = new Float32Array(8);
    const dif = (k, l) => ({ b: new Float32Array(2048), i: 0, n: Math.round(l * sr / 48000), g: k }); this.dl = [dif(.72, 229), dif(.72, 173), dif(.62, 613), dif(.62, 447)]; this.dr = [dif(.72, 241), dif(.72, 163), dif(.62, 631), dif(.62, 433)]; this.pre = [new Float32Array(8192), new Float32Array(8192)]; this.pi = 0; this.lc = [0, 0]; this.x = new Float64Array(8);
    this.gr = new Float32Array(16384); this.gi = 0; this.gp = 0; this.gs = Math.round(.092 * sr); this.sl = new Pole2(); this.sh = new Pole2(); this.sl.set(wind(6800, sr), .6); this.sh.set(wind(420, sr), .7); this.shim = 0;
  }
  run(inL, inR, outL, outR, o, n, t60, glow, damp) {
    const { buf, len, mask, lp, hp, off, doff, x, sr } = this, g = len.map(l => 10 ** (-3 * l / sr / t60) * .3535534), kd = 1 - Math.exp(-TAU * damp / sr), kh = 1 - Math.exp(-TAU * 46 / sr), pd = Math.round(.026 * sr);
    for (let i = o; i < o + n; i++) {
      if (((i - o) & 31) === 0) for (let k = 0; k < 8; k++) { this.lfo[k] += this.lr[k]; const to = 20 * Math.sin(this.lfo[k]); doff[k] = (to - off[k]) / 32; }
      const [pa, pb] = this.pre, pi = this.pi; pa[pi] = inL[i] + this.shim * glow; pb[pi] = inR[i] + this.shim * glow; let a = pa[(pi - pd) & 8191], b = pb[(pi - pd) & 8191]; this.pi = (pi + 1) & 8191;
      for (const D of this.dl) { const z = D.b[(D.i - D.n) & 2047], y = a - D.g * z; D.b[D.i] = y; D.i = (D.i + 1) & 2047; a = z + D.g * y; } for (const D of this.dr) { const z = D.b[(D.i - D.n) & 2047], y = b - D.g * z; D.b[D.i] = y; D.i = (D.i + 1) & 2047; b = z + D.g * y; }
      const w = this.w; for (let k = 0; k < 8; k++) { off[k] += doff[k]; const p = w - len[k] - off[k], j = Math.floor(p), f = p - j, B = buf[k], v = B[j & mask] + (B[(j + 1) & mask] - B[j & mask]) * f; lp[k] += (v - lp[k]) * kd; hp[k] += (lp[k] - hp[k]) * kh; x[k] = (lp[k] - hp[k]) * g[k]; }
      // every echo hears every other
      let s0 = x[0] + x[1], s1 = x[0] - x[1], s2 = x[2] + x[3], s3 = x[2] - x[3], s4 = x[4] + x[5], s5 = x[4] - x[5], s6 = x[6] + x[7], s7 = x[6] - x[7]; const t0 = s0 + s2, t1 = s1 + s3, t2 = s0 - s2, t3 = s1 - s3, t4 = s4 + s6, t5 = s5 + s7, t6 = s4 - s6, t7 = s5 - s7;
      buf[0][w] = t0 + t4 + a; buf[1][w] = t1 + t5 + b; buf[2][w] = t2 + t6 - a * .8; buf[3][w] = t3 + t7 - b * .8; buf[4][w] = t0 - t4 + a * .6; buf[5][w] = t1 - t5 + b * .6; buf[6][w] = t2 - t6 - a * .5; buf[7][w] = t3 - t7 - b * .5; this.w = (w + 1) & mask;
      const L = (x[0] + x[2] - x[4] + x[6]) * 1.9 + a * .30, R = (x[1] - x[3] + x[5] + x[7]) * 1.9 + b * .30 /* the first echoes, before the room has filled */; outL[i] += L; outR[i] += R;
      // the same air played back twice as fast, in two overlapping windows
      const G = this.gr, gi = this.gi; G[gi] = this.sh_((L + R) * .5); const S = this.gs; let p1 = this.gp, p2 = p1 + S / 2; if (p2 >= S) p2 -= S; const r1 = S - p1, r2 = S - p2, w1 = Math.sin(Math.PI * p1 / S), w2 = Math.sin(Math.PI * p2 / S), rd = r => { const q = gi - r - 2, j = Math.floor(q), f = q - j; return G[j & 16383] + (G[(j + 1) & 16383] - G[j & 16383]) * f; }; const up = rd(r1) * w1 * w1 + rd(r2) * w2 * w2; if ((this.gp += 1) >= S) this.gp -= S; this.gi = (gi + 1) & 16383; this.shim = this.sl.low(up);
    }
  }
  sh_(v) { return v - this.sh.low(v); }
}

// everything that takes a moment to work out, so that a helper can do it before the sound starts
export function make(sr, seed = 1) { let s = seed * 48271 % 2147483647 || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647; return { T: tables(sr), kit: { big: [0, 1].map(i => drum(sr, rnd, { f: 46 + i * 1.5, size: 1.15, soft: .35 })), far: [0, 1, 2].map(i => drum(sr, rnd, { f: 55 + i, size: .72, soft: .9 })), sky: roll(sr, rnd) } }; }

export class Ascent {
  constructor(sr, seed = 1, made = null) {
    this.sr = sr; let s = seed * 48271 % 2147483647 || 1; this.rnd = () => (s = s * 48271 % 2147483647) / 2147483647; const { T, kit } = made || make(sr, seed); this.T = T; this.kit = kit; this.clock = 0; this.q = []; this.P = {}; const par = (k, v) => { this.P[k] = { v, to: v, by: 0, n: 0 }; };
    for (const [k, v] of Object.entries({ cut: 700, res: .8, wide: 1, pad: 1, choir: 0, vowel: 0, arp: 1, acut: 500, aenv: 3, ares: 1.1, adec: .5, echo: .4, tap: .75, bass: 1, bcut: 240, sub: .7, lead: 1, lcut: 1500, bell: 1, drum: 1, air: 0, airf: 900, room: 1, t60: 9, glow: .1, damp: 5200, master: .40, side: .9, duck: 0 })) par(k, v);
    this.pads = Array.from({ length: 20 }, () => new Pad(this)); this.voices = Array.from({ length: 14 }, () => new Voice(this)); this.plucks = Array.from({ length: 16 }, () => new Pluck(this)); this.bells = Array.from({ length: 14 }, () => new Bell(this)); this.bass = new Solo(this, true); this.lead = new Solo(this, false); this.slot = {}; this.cslot = {};
    this.hits = [];
    const B = () => [new Float32Array(1024), new Float32Array(1024)]; this.b = { pad: B(), choir: B(), arp: B(), bell: B(), lead: B(), bass: B(), hit: B(), wet: B(), out: B() }; this.ens = [new Float32Array(4096), new Float32Array(4096)]; this.ei = 0; this.ep = 0; this.eq = 0; this.dly = [new Float32Array(262144), new Float32Array(262144)]; this.di = 0; this.dl = [new Pole2(), new Pole2()]; this.dh = [new Pole2(), new Pole2()]; this.wow = 0;
    this.form = [0, 1].map(() => OO.map(() => new Pole2())); this.airp = [new Pole2(), new Pole2()]; this.room = new Room(sr, this.rnd); this.dc = [0, 0, 0, 0]; this.sd = 0; this.env = this.hold = 1; this.look = [new Float32Array(256), new Float32Array(256)]; this.li = 0; this.meter = 0; this.gust = 0; this.gt = 0;
  }
  // e: { t (seconds, on this clock), k, ... }
  add(list) { for (const e of list) { let i = this.q.length; while (i > 0 && this.q[i - 1].t > e.t) i--; this.q.splice(i, 0, e); } }
  free(A) { let b = null; for (const v of A) { if (!(v.live ?? v.s.live)) return v; if (!b || (v.age ?? v.s.v) < (b.age ?? b.s.v)) b = v; } return b; }
  act(e) {
    switch (e.k) {
      case 'set': { const p = this.P[e.p]; if (!p) break; p.to = e.v; const n = Math.max(1, Math.round((e.d || .01) * this.sr / 32)); p.by = (e.v - p.v) / n; p.mul = e.x && p.v > 0 && e.v > 0 ? (e.v / p.v) ** (1 / n) : 0; p.n = n; break; }
      // a chair in the pad or choir. It keeps its note, slides to the next, or lets go and starts again
      case 'pad': case 'choir': { const S = e.k === 'pad' ? this.slot : this.cslot, was = S[e.s]; if (e.m === null || e.m === undefined) { was?.off(e.r || 2); S[e.s] = null; break; } if (was && was.m === e.m && was.s.held) { was.v += (e.v - was.v); break; } const n = this.free(e.k === 'pad' ? this.pads : this.voices); if (was) was.off(e.r || 2); n.on(e.m, e.v, e.a || 1.5, { glide: e.g || 0, from: was ? was.at : null, pan: e.pan || 0 }); n.s.held = true; S[e.s] = n; break; }
      case 'arp': this.free(this.plucks).on(e.m, e.v, e); break;
      case 'bell': this.free(this.bells).on(e.m, e.v, e); break;
      case 'bass': case 'lead': { const v = e.k === 'bass' ? this.bass : this.lead; if (e.m === null || e.m === undefined) v.off(e.r || .8); else v.on(e.m, e.v, e.a || .1, e.g || .02); break; }
      case 'hit': { const b = this.kit[e.of], two = Array.isArray(b[0]) || e.of === 'sky' ? b : [b[Math.floor(this.rnd() * b.length)]]; this.hits.push({ L: two[0], R: e.of === 'sky' ? two[1] : two[0], i: 0, v: e.v, by: e.rate || 1, pan: e.pan || 0, wet: e.wet ?? .35 }); break; }
      case 'hush': for (const S of [this.slot, this.cslot]) for (const s in S) { S[s]?.off(e.r || 1); S[s] = null; } this.bass.off(e.r || 1); this.lead.off(e.r || 1); break;
    }
  }
  process(outL, outR, n, now) {
    let o = 0; const end = now + n / this.sr; while (o < n) { while (this.q.length && this.q[0].t <= now + o / this.sr + 1e-7) this.act(this.q.shift()); let z = n; if (this.q.length && this.q[0].t < end) z = Math.min(n, Math.max(o + 1, Math.ceil((this.q[0].t - now) * this.sr))); this.piece(outL, outR, o, z - o); o = z; } this.clock += n;
  }
  piece(outL, outR, o0, n0) {
    for (let d = 0; d < n0;) { const n = Math.min(32, n0 - d); this.tick(n); this.mix(outL, outR, o0 + d, n); d += n; }
  }
  tick(n) { const f = n / 32; for (const k in this.P) { const p = this.P[k]; if (p.n > 0) { p.n -= f; if (p.n <= 0) p.v = p.to; else if (p.mul) p.v *= p.mul ** f; else p.v += p.by * f; } } }
  mix(outL, outR, at, n) {
    const { P, b, sr } = this, [pl, pr] = b.pad, [cl, cr] = b.choir, [al, ar] = b.arp, [bl, br] = b.bell, [ll, lr] = b.lead, [ul, ur] = b.bass, [hl, hr] = b.hit, [wl, wr] = b.wet, [ol, or] = b.out; for (const k in b) { b[k][0].fill(0, 0, n); b[k][1].fill(0, 0, n); }
    for (const v of this.pads) if (v.s.live) v.run(pl, pr, 0, n); let sing = false; for (const v of this.voices) if (v.s.live) { v.run(cl, cr, 0, n); sing = true; } for (const v of this.plucks) if (v.live) v.run(al, ar, 0, n); for (const v of this.bells) if (v.live) v.run(bl, br, 0, n); if (this.bass.s.live) this.bass.run(ul, ur, 0, n); if (this.lead.s.live) this.lead.run(ll, lr, 0, n);
    for (const h of this.hits) { const gl = h.v * Math.cos((h.pan + 1) * Math.PI / 4) * 1.414, gr = h.v * Math.sin((h.pan + 1) * Math.PI / 4) * 1.414; for (let i = 0; i < n; i++) { const j = h.i | 0; if (j >= h.L.length - 1) { h.done = true; break; } const f = h.i - j, x = h.L[j] + (h.L[j + 1] - h.L[j]) * f, y = h.R[j] + (h.R[j + 1] - h.R[j]) * f; hl[i] += x * gl; hr[i] += y * gr; wl[i] += x * gl * h.wet; wr[i] += y * gr * h.wet; h.i += h.by; } } if (this.hits.some(h => h.done)) this.hits = this.hits.filter(h => !h.done);
    // the choir's throat, and a little breath
    if (sing || this.sang > 0) { this.sang = sing ? 400 : this.sang - 1; const v = P.vowel.v, F = this.form; for (let k = 0; k < 5; k++) { const f = OO[k][0] * (AH[k][0] / OO[k][0]) ** v, w = OO[k][1] + (AH[k][1] - OO[k][1]) * v, g = wind(f, sr), q = f / w; F[0][k].set(g, q); F[1][k].set(g, q); } for (let i = 0; i < n; i++) { const x = cl[i], y = cr[i]; let l = x * .05, r = y * .05; for (let k = 0; k < 5; k++) { const a = (OO[k][2] + (AH[k][2] - OO[k][2]) * v) * 2.8; l += F[0][k].band(x) * a; r += F[1][k].band(y) * a; } cl[i] = l; cr[i] = r; } }
    // wind
    const av = P.air.v; if (av > 1e-4) { if ((this.gt -= n) < 0) { this.gt = sr * (.6 + 1.6 * this.rnd()); this.gto = .45 + .75 * this.rnd(); } this.gust += ((this.gto || .7) - this.gust) * n / sr * .7; const g = wind(P.airf.v * (.8 + .5 * this.gust), sr); this.airp[0].set(g, 1.1); this.airp[1].set(wind(P.airf.v * (.9 + .45 * this.gust), sr), 1.1); const k = av * this.gust * .5; for (let i = 0; i < n; i++) { const x = this.airp[0].band(this.rnd() * 2 - 1) * k, y = this.airp[1].band(this.rnd() * 2 - 1) * k; ol[i] += x; or[i] += y; wl[i] += x * .5; wr[i] += y * .5; } }
    // the string machine: three drifting copies on either side turn a chord into a section
    const [el, er] = this.ens, G = { p: P.pad.v, c: P.choir.v, a: P.arp.v, b: P.bell.v, l: P.lead.v, u: P.bass.v, h: P.drum.v }; const dA = this.ep, dB = this.eq; this.ep += TAU * .53 * n / sr; this.eq += TAU * 5.7 * n / sr; const tap = (B, p, i) => { const q = this.ei + i - p, j = Math.floor(q), f = q - j; return B[j & 4095] + (B[(j + 1) & 4095] - B[j & 4095]) * f; };
    const D = k => sr * (.0108 + .0032 * Math.sin(dA + k * TAU / 3) + .00042 * Math.sin(dB + k * TAU / 3)), D2 = k => sr * (.0108 + .0032 * Math.sin(this.ep + k * TAU / 3) + .00042 * Math.sin(this.eq + k * TAU / 3)), a0 = D(0), a1 = D(1), a2 = D(2), s0 = (D2(0) - a0) / n, s1 = (D2(1) - a1) / n, s2 = (D2(2) - a2) / n;
    for (let i = 0; i < n; i++) { const x = pl[i] * G.p + cl[i] * G.c * .8 + ll[i] * G.l * .7, y = pr[i] * G.p + cr[i] * G.c * .8 + lr[i] * G.l * .7; el[(this.ei + i) & 4095] = x; er[(this.ei + i) & 4095] = y; const t1 = tap(el, a0 + s0 * i, i), t2 = tap(er, a1 + s1 * i, i), t3 = tap(el, a2 + s2 * i, i), u1 = tap(er, a0 + s0 * i, i), u2 = tap(el, a1 + s1 * i, i), u3 = tap(er, a2 + s2 * i, i); const l = x * .55 + (t1 + .55 * t2 - .5 * t3) * .5, r = y * .55 + (u1 + .55 * u2 - .5 * u3) * .5; ol[i] += l + ll[i] * G.l * .25; or[i] += r + lr[i] * G.l * .25; wl[i] += l * .42; wr[i] += r * .42; } this.ei = (this.ei + n) & 4095;
    // echoes for the plucks and bells, hopping from side to side, each one duller than the last
    const [e0, e1] = this.dly, mk = 262143, fb = P.echo.v; this.wow += TAU * .31 * n / sr; const dt = P.tap.v * sr + 9 * Math.sin(this.wow); this.dl[0].set(wind(3400, sr), .6); this.dl[1].set(wind(3400, sr), .6); this.dh[0].set(wind(260, sr), .7); this.dh[1].set(wind(260, sr), .7);
    for (let i = 0; i < n; i++) { const x = al[i] * G.a + bl[i] * G.b * .8, y = ar[i] * G.a + br[i] * G.b * .8, q = this.di - dt, j = Math.floor(q), f = q - j; let u = e0[j & mk] + (e0[(j + 1) & mk] - e0[j & mk]) * f, v = e1[j & mk] + (e1[(j + 1) & mk] - e1[j & mk]) * f; u = this.dl[0].low(u); u -= this.dh[0].low(u); v = this.dl[1].low(v); v -= this.dh[1].low(v); e0[this.di & mk] = x * .75 + y * .2 + v * fb; e1[this.di & mk] = y * .2 + u * fb * 1.02; this.di = (this.di + 1) & mk; const el2 = u * fb * 1.25, er2 = v * fb * 1.25; ol[i] += al[i] * G.a + bl[i] * G.b + el2; or[i] += ar[i] * G.a + br[i] * G.b + er2; wl[i] += (al[i] * G.a) * .34 + bl[i] * G.b * .62 + el2 * .45; wr[i] += (ar[i] * G.a) * .34 + br[i] * G.b * .62 + er2 * .45; }
    for (let i = 0; i < n; i++) { ol[i] += ul[i] * G.u + hl[i] * G.h; or[i] += ur[i] * G.u + hr[i] * G.h; wl[i] = (wl[i] + ul[i] * G.u * .05) * P.room.v; wr[i] = (wr[i] + ur[i] * G.u * .05) * P.room.v; }
    this.room.run(wl, wr, ol, or, 0, n, P.t60.v, P.glow.v, P.damp.v);
    // out: no rumble at the sides, a touch of warmth, and a limiter that sees a few milliseconds ahead
    const M = P.master.v, W = P.side.v, ks = 1 - Math.exp(-TAU * 130 / sr), kd = 1 - Math.exp(-TAU * 18 / sr), [k0, k1] = this.look; for (let i = 0; i < n; i++) {
      let l = ol[i], r = or[i]; this.dc[0] += (l - this.dc[0]) * kd; this.dc[1] += (r - this.dc[1]) * kd; l -= this.dc[0]; r -= this.dc[1]; const m = (l + r) * .5; let s = (l - r) * .5; this.sd += (s - this.sd) * ks; s = (s - this.sd) * W; l = (m + s) * M; r = (m - s) * M; l = l / Math.sqrt(1 + .16 * l * l); r = r / Math.sqrt(1 + .16 * r * r);
      const pk = Math.max(Math.abs(l), Math.abs(r)), want = pk > .92 ? .92 / pk : 1; this.hold = want < this.hold ? want : this.hold + (1 - this.hold) * 1.4e-5; this.env += (this.hold - this.env) * .035; const j = this.li; outL[at + i] = clamp(k0[(j - 128) & 255] * this.env, -1, 1); outR[at + i] = clamp(k1[(j - 128) & 255] * this.env, -1, 1); k0[j] = l; k1[j] = r; this.li = (j + 1) & 255;
    }
  }
}

if (typeof registerProcessor === 'function') registerProcessor('fs-ascent', class extends AudioWorkletProcessor {
  constructor(o) { super(); const { seed, made } = o.processorOptions; this.a = new Ascent(sampleRate, seed, made); this.on = true; this.port.onmessage = e => { if (e.data === 'close') this.on = false; else if (e.data.clear) this.a.q = this.a.q.filter(q => q.t < e.data.clear); else this.a.add(e.data); }; }
  process(_, out) { const [L, R] = out[0]; this.a.process(L, R || L, L.length, currentTime); return this.on; }
});
else if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) globalThis.onmessage = e => postMessage(make(e.data.sr, e.data.seed));
