// The studio: one instrument for all the pieces written for FlowScape after Ascent. A desk with a strip for every player, someone who plays recordings, an analog-style synthesizer,
// clouds of grains, a string ensemble, a tape echo, a large room and a small one, and a limiter at the door.
// It knows nothing about music: it is told what to play and when. Plain enough to run in Node, so a piece can be played through and measured without a browser.
const TAU = Math.PI * 2, SIZE = 2048, N = 32, clamp = (x, a, b) => x < a ? a : x > b ? b : x, hz = m => 440 * 2 ** ((m - 69) / 12);

// one turn of a saw, a square and a triangle, with only as many harmonics as fit under the limit of hearing: a table for each octave, so nothing ever aliases
export function tables(sr) {
  const saw = [], square = [], tri = []; for (let o = 0; o < 11; o++) { const top = Math.max(1, Math.floor(Math.min(19500, sr * .45) / (27.5 * 2 ** (o + 1)))), S = new Float32Array(SIZE + 1), Q = new Float32Array(SIZE + 1), V = new Float32Array(SIZE + 1); for (let k = 1; k <= top; k++) { const w = Math.PI * k / (top + 1), a = Math.sin(w) / w / k * .62, odd = k & 1, t = odd ? (k % 4 === 1 ? 1 : -1) / (k * k) * .81 : 0; for (let i = 0; i < SIZE; i++) { const s = Math.sin(TAU * ((k * i) % SIZE) / SIZE); S[i] += s * a; if (odd) { Q[i] += s * a * 1.25; V[i] += s * t; } } } S[SIZE] = S[0]; Q[SIZE] = Q[0]; V[SIZE] = V[0]; saw.push(S); square.push(Q); tri.push(V); }
  const sine = new Float32Array(SIZE + 1); for (let i = 0; i <= SIZE; i++) sine[i] = Math.sin(TAU * i / SIZE); return { saw, square, tri, sine };
}
const octave = f => clamp(Math.floor(Math.log2(f / 27.5)), 0, 10);

// two poles of a filter that stays in tune however fast it is swept
export class Pole2 {
  constructor() { this.a = 0; this.b = 0; this.set(.1, .7); }
  set(g, q) { this.g = g; this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  low(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v2; }
  band(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v1 * this.k; }
  high(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return x - this.k * v1 - v2; }
  still() { this.a = this.b = 0; }
}
const wind = (fc, sr) => Math.tan(Math.PI * clamp(fc, 12, sr * .45) / sr);

// how loud a note is from moment to moment: up along an S, down to where it stays, and away like a string once it is let go
class Env {
  constructor(sr) { this.sr = sr; this.v = 0; this.live = false; }
  on(a, d = 0, s = 1) { this.a = Math.max(1, a * this.sr); this.d = d ? Math.exp(-N / (d * this.sr)) : 0; this.s = d ? s : 1; this.i = 0; this.v = 0; this.from = 0; this.held = true; this.live = true; }
  again(a, d = 0, s = 1) { const v = this.v; this.on(a, d, s); this.from = v; this.v = v; }
  off(r) { if (!this.held) { this.r = Math.min(this.r, Math.exp(-N / (Math.max(.002, r) * this.sr))); return; } this.held = false; this.r = Math.exp(-N / (Math.max(.002, r) * this.sr)); }
  // the level n samples from now
  step(n) { if (this.held) { if (this.i < this.a) { this.i += n; const e = Math.min(1, this.i / this.a); this.v = this.from + (1 - this.from) * e * e * (3 - 2 * e); } else if (this.s < 1) this.v = this.s + (this.v - this.s) * (n === N ? this.d : this.d ** (n / N)); } else { this.v *= n === N ? this.r : this.r ** (n / N); if (this.v < 2.5e-5) { this.v = 0; this.live = false; } } return this.v; }
}

// a line drawn over time: [[seconds, value], ...]
const drawn = (L, t) => { let i = 0; while (i < L.length && L[i][0] <= t) i++; if (!i) return L[0][1]; if (i === L.length) return L[i - 1][1]; const [a, x] = L[i - 1], [b, y] = L[i]; return x + (y - x) * (t - a) / (b - a); };

// ---- somebody who plays recordings. R: where one is { x, y (right ear, or none), s, n, m, a, b (a loop) }
// It can also be told what to do so many times a second, the way a chip is. vl: [how often, how loud, how loud…], ar: [how often, how many half steps up, …], round and round
class Take {
  constructor(d) { this.d = d; this.e = new Env(d.sr); this.fl = new Pole2(); this.fr = new Pole2(); this.live = false; }
  on(e, R, S) {
    const d = this.d; this.R = R; this.S = S; this.id = e.id; this.keep = !!e.keep; this.live = true; this.age = d.clock; this.x = R.x; this.y = R.y; this.p = R.s + (e.st ? Math.min(R.n - 64, e.st * R.sr) : 0); this.end = R.s + R.n - 4; this.lb = R.b ? R.s + R.b : 0; this.ll = R.b ? R.b - R.a : 0; const tune = R.m === undefined || e.m === undefined ? 0 : e.m - R.m; this.to = tune + (e.tr || 0); this.at = this.to + (e.sl || 0); this.gl = e.sl ? 1 - Math.exp(-N / d.sr / (e.slt || .08)) : 1; this.sr = R.sr / d.sr; if (e.rev) { this.p = this.end - (e.st ? e.st * R.sr : 0); this.back = true; } else this.back = false; if (e.late) this.p = Math.min(this.end - 8, this.p + e.late * 2 ** (this.to / 12) * R.sr); this.hand = e.hand || null; this.gate = e.gate || null; this.sw = e.sw || null; this.vb = e.vb || null; this.vl = e.vl || null; this.ar = e.ar || null; this.t = 0;
    const v = e.v ?? 1, pan = clamp(e.pan || 0, -1, 1); this.g = v * (R.g || 1); this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.4142; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.4142; this.cut = e.cut || (e.sw ? 9000 : 0); this.cto = e.cto || this.cut; this.cg = e.ct ? 1 - Math.exp(-N / d.sr / e.ct) : 1; this.q = e.q || .62; if (this.cut) { this.fl.still(); this.fr.still(); } this.choke = e.ch; this.e.on(e.a || .0008); this.hold = e.d === undefined ? Infinity : Math.round(e.d * d.sr); this.rel = e.r || .12; this.lv = 0;
    // the end of a recording that isn't a loop is reached quietly
    this.tail = this.ll ? 0 : .02 * d.sr;
  }
  off(r) { this.e.off(r); }
  run(n) {
    const { x, y, S, d } = this, L = S.L, Q = S.R; if ((this.hold -= n) <= 0 && this.e.held) this.e.off(this.rel); this.at += (this.to - this.at) * this.gl; this.t += n / d.sr; let inc = 2 ** ((this.at + S.wob) / 12) * this.sr * (this.back ? -1 : 1) * S.p.spin.v; if (this.hand) inc *= drawn(this.hand, this.t); if (this.vb) { const [f, c, from, over] = this.vb; inc *= 2 ** (c / 1200 * Math.sin(TAU * f * this.t) * clamp((this.t - from) / over, 0, 1)); } if (this.ar) inc *= 2 ** (this.ar[1 + (this.t * this.ar[0] | 0) % (this.ar.length - 1)] / 12); let p = this.p; const lb = this.lb, ll = this.ll, v0 = this.lv; let v1 = this.e.step(n) * this.g; if (this.gate) v1 *= drawn(this.gate, this.t); if (this.vl) v1 *= this.vl[1 + Math.min(this.vl.length - 2, this.t * this.vl[0] | 0)]; if (this.sw) { const q = drawn(this.sw, this.t); v1 *= q; this.cut = this.cto * 2 ** ((q - 1) * 2.2); } if (this.hand) { if (p < this.R.s + 4) p = this.p = this.R.s + 4; } if (this.tail) { const left = (this.back ? p - this.R.s : this.end - p) / Math.max(.05, Math.abs(inc)); if (left < this.tail + n) v1 *= clamp((left - n) / this.tail, 0, 1); if (left <= n + 1) { this.live = false; if (left < 1) return; } } this.lv = v1; const dv = (v1 - v0) / n; let v = v0;
    const f = this.cut; if (f) { this.cut += (this.cto - this.cut) * this.cg; const g = wind(this.cut, d.sr); this.fl.set(g, this.q); if (y) this.fr.set(g, this.q); } const gL = this.gL, gR = this.gR, stop = lb ? lb + 2 : this.end + 2;
    for (let i = 0; i < n; i++) {
      const j = p | 0, t = p - j; if (j < 1 || j > stop) break; const a = x[j - 1], b = x[j], c = x[j + 1], e = x[j + 2], c1 = .5 * (c - a), c2 = a - 2.5 * b + 2 * c - .5 * e, c3 = .5 * (e - a) + 1.5 * (b - c); let s = ((c3 * t + c2) * t + c1) * t + b, r; if (y) { const a_ = y[j - 1], b_ = y[j], c_ = y[j + 1], e_ = y[j + 2]; r = (((.5 * (e_ - a_) + 1.5 * (b_ - c_)) * t + a_ - 2.5 * b_ + 2 * c_ - .5 * e_) * t + .5 * (c_ - a_)) * t + b_; if (f) r = this.fr.low(r); }
      if (f) s = this.fl.low(s); v += dv; L[i] += s * v * gL; Q[i] += (y ? r : s) * v * gR; p += inc; if (lb && p >= lb) p -= ll;
    }
    this.p = p; if (!this.e.live) this.live = false;
  }
}

// ---- the synthesizer. A patch says what is in a note: osc [[wave, cents, level, pan, steps]], sub, noise, a d s r, cut key env fa fd fs res pole, wander, vib [rate, cents, after], drive
class Syn {
  constructor(d) { this.d = d; this.e = new Env(d.sr); this.ph = new Float64Array(17); this.inc = new Float64Array(17); this.oL = new Float32Array(17); this.oR = new Float32Array(17); this.W = new Array(17); this.walk = new Float32Array(17); this.F = [0, 1, 2, 3].map(() => new Pole2()); this.live = false; this.at = 60; this.vp = d.rnd() * TAU; for (let i = 0; i < 17; i++) this.ph[i] = d.rnd(); }
  on(e, P, S) {
    const d = this.d, keep = this.live && e.gl; this.P = P; this.S = S; this.id = e.id; this.age = d.clock; this.to = e.m; if (e.gl && (keep || e.from !== undefined)) { if (e.from !== undefined) this.at = e.from; this.gl = 1 - Math.exp(-N / d.sr / Math.max(.003, e.gl)); } else { this.at = e.m; this.gl = 1; } const v = e.v ?? 1, pan = clamp(e.pan || 0, -1, 1); this.v = v; this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.4142; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.4142; const a = e.a ?? P.a ?? .005, D = e.dc ?? P.d ?? 0, s = P.s ?? 1; if (keep) this.e.again(a, D, s); else { this.e.on(a, D, s); this.lv = 0; for (const f of this.F) f.still(); if (P.sync) for (let i = 0; i < 17; i++) this.ph[i] = P.sync === 1 ? 0 : (i * .381966) % 1; } this.live = true; this.fa = e.fa ?? P.fa; this.fe = this.fa ? 0 : 1; this.fup = !!this.fa; this.fd = e.fd ?? P.fd ?? .2; this.en = e.env ?? P.env ?? 0; this.hold = e.d === undefined ? Infinity : Math.round(e.d * d.sr); this.rel = e.r ?? P.r ?? .2; this.b = e.b ?? 0; this.t = 0; this.no = P.osc.length; this.lg = 1;
  }
  off(r) { this.e.off(r ?? this.rel); }
  run(n) {
    const { d, P, S, ph, inc, oL, oR, W, walk } = this, dt = n / d.sr, L = S.L, R = S.R, no = this.no, I = SIZE; if ((this.hold -= n) <= 0 && this.e.held) this.e.off(this.rel); this.t += dt; this.at += (this.to - this.at) * this.gl; const vb = P.vib; let bend = S.wob + (S.p.spin.v < .999 ? 12 * Math.log2(Math.max(.01, S.p.spin.v)) : 0); if (vb) { this.vp += vb[0] * TAU * dt; bend += vb[1] / 100 * Math.sin(this.vp) * clamp((this.t - (vb[2] || 0)) / (vb[3] || .8), 0, 1); }
    const wd = P.wander || 0, sp = S.p.spread.v; for (let k = 0; k < no; k++) { const o = P.osc[k]; if (wd) walk[k] += (d.rnd() - .5) * wd - walk[k] * .005; const f = hz(this.at + bend + (o[4] || 0) + (o[1] * sp + walk[k]) / 100); inc[k] = f / d.sr; const A = d.T[o[0]]; W[k] = o[0] === 'sine' ? d.T.sine : A[octave(f)]; const p = clamp((o[3] || 0), -1, 1); oL[k] = Math.cos((p + 1) * Math.PI / 4) * 1.4142 * o[2]; oR[k] = Math.sin((p + 1) * Math.PI / 4) * 1.4142 * o[2]; }
    const sub = P.sub || 0; if (sub) inc[16] = hz(this.at + bend - 12) / d.sr; const nz = P.noise || 0;
    if (this.fup) { this.fe += dt / this.fa; if (this.fe >= 1) { this.fe = 1; this.fup = false; } } else { const fs = P.fs ?? 0; this.fe = fs + (this.fe - fs) * Math.exp(-dt / this.fd); if (!this.e.held && P.fr) this.fe *= Math.exp(-dt / P.fr); }
    const fc = (P.cut || 18000) * S.p.cut.v * 2 ** ((this.at - 60) / 12 * (P.key ?? .4) + this.en * S.p.env.v * this.fe * (.4 + .6 * this.v) + (P.vel || 0) * (this.v - 1) + this.b), g = wind(fc, d.sr), q = (P.res || .7) * S.p.res.v, four = P.pole === 4, [f1, f2, f3, f4] = this.F; if (four) { f1.set(g, .56); f2.set(g, q); f3.set(g, .56); f4.set(g, q); } else { f1.set(g, q); f3.set(g, q); }
    const v0 = this.lv, v1 = this.e.step(n) * this.v * (P.g ?? .25), dv = (v1 - v0) / n; let v = v0; this.lv = v1; const gL = this.gL, gR = this.gR, dr = P.drive || 0, si = d.T.sine;
    for (let i = 0; i < n; i++) {
      let l = 0, r = 0; for (let k = 0; k < no; k++) { const x = ph[k] * I, j = x | 0, T = W[k], s = T[j] + (T[j + 1] - T[j]) * (x - j); l += s * oL[k]; r += s * oR[k]; let q = ph[k] + inc[k]; if (q >= 1) q -= 1; ph[k] = q; } if (nz) { l += (d.rnd() * 2 - 1) * nz; r += (d.rnd() * 2 - 1) * nz; }
      if (dr) { l = Math.tanh(l * dr) / dr * 1.2; r = Math.tanh(r * dr) / dr * 1.2; } if (four) { l = f2.low(f1.low(l)); r = f4.low(f3.low(r)); } else { l = f1.low(l); r = f3.low(r); } if (sub) { const x = ph[16] * I, j = x | 0, s = (si[j] + (si[j + 1] - si[j]) * (x - j)) * sub; l += s; r += s; if ((ph[16] += inc[16]) >= 1) ph[16] -= 1; }
      v += dv; L[i] += l * v * gL; R[i] += r * v * gR;
    }
    if (!this.e.live) this.live = false;
  }
}

// ---- struck things worked out from their overtones: each a pure tone that fades at its own speed. [ratio, level, how long]
class Bell {
  constructor(d) { this.d = d; this.ph = new Float64Array(12); this.inc = new Float64Array(12); this.a = new Float64Array(12); this.dn = new Float64Array(12); this.live = false; }
  on(e, P, S) { const d = this.d, v = e.v ?? 1, pan = clamp(e.pan || 0, -1, 1), f = hz(e.m), ring = (e.ring || P.ring || 2) * 2 ** ((72 - e.m) / (P.high || 30)); this.S = S; this.id = e.id; this.age = d.clock; this.live = true; this.n = P.tones.length; this.up = 0; this.da = 1 / Math.max(1, (e.a || P.a || .002) * d.sr); this.stop = 0; P.tones.forEach(([r, l, t], i) => { this.inc[i] = f * r / d.sr; this.a[i] = f * r < d.sr * .43 ? l * v * (i ? 1 - (P.vel ?? .6) * (1 - v) : 1) * (P.g ?? .2) : 0; this.dn[i] = Math.exp(-1 / (ring * t * d.sr * .4)); this.ph[i] = 0; }); this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.4142; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.4142; this.hold = e.d === undefined ? Infinity : e.d * d.sr; this.rel = Math.exp(-1 / ((e.r || .08) * d.sr)); this.o = 1; }
  off(r) { this.hold = 0; if (r) this.rel = Math.exp(-1 / (r * this.d.sr)); }
  run(n) { const T = this.d.T.sine, { ph, inc, a, dn } = this, L = this.S.L, R = this.S.R; const w = 2 ** (this.S.wob / 12); let top = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < this.n; k++) { if (a[k] < 1e-6) continue; const x = ph[k] * SIZE, j = x | 0; s += (T[j] + (T[j + 1] - T[j]) * (x - j)) * a[k]; a[k] *= dn[k]; let q = ph[k] + inc[k] * w; if (q >= 1) q -= 1; ph[k] = q; } if (this.up < 1) { this.up = Math.min(1, this.up + this.da); s *= this.up; } if (this.hold-- <= 0) this.o *= this.rel; s *= this.o; L[i] += s * this.gL; R[i] += s * this.gR; } for (let k = 0; k < this.n; k++) top = Math.max(top, a[k]); if (top * this.o < 1.5e-5) this.live = false; }
}

// ---- a voice from the west coast: one oscillator bends another, the result is folded back on itself, and a gate that closes like an eye lets it through. The louder, the brighter
class West {
  constructor(d) { this.d = d; this.F = [new Pole2(), new Pole2()]; this.live = false; this.p1 = 0; this.p2 = 0; }
  // fold: how often it is folded, idx and ratio: the other oscillator, dec: how long the eye takes to close, sym: how lopsided, drop and dt: a fall onto the note
  on(e, P, S) { const d = this.d, o = { fold: .3, idx: 0, ratio: 1.5, dec: .4, sym: 0, drop: 0, dt: .03, open: 1, g: .3, a: .0015, ...P, ...e }, pan = clamp(e.pan || 0, -1, 1); this.o = o; this.S = S; this.id = e.id; this.age = d.clock; this.live = true; this.v = e.v ?? 1; this.y = this.keep ? this.y : 0; this.up = true; this.t = 0; this.gate = (e.d || 0) * d.sr; this.p1 = 0; this.p2 = d.rnd() * (o.loose ? 1 : 0); this.lv = 0; for (const f of this.F) f.still(); this.gL = Math.cos((pan + 1) * Math.PI / 4) * 1.4142; this.gR = Math.sin((pan + 1) * Math.PI / 4) * 1.4142; }
  off(r) { this.gate = 0; if (r) this.o = { ...this.o, dec: Math.min(this.o.dec, r) }; }
  run(n) {
    const { d, o, S } = this, L = S.L, R = S.R, T = d.T.sine, sr = d.sr, dt = n / sr; this.t += dt; const f = hz(o.m + S.wob + o.drop * Math.exp(-this.t / o.dt)) / sr, y0 = this.y; if (this.up) { this.y += dt / o.a; if (this.y >= 1) { this.y = 1; this.up = false; } } else if ((this.gate -= n) <= 0) this.y -= this.y * Math.min(.9, dt / (o.dec * (.30 + 1.15 * (1 - this.y) ** 1.5))); const y1 = this.y; if (!this.up && y1 < 4e-4) { this.live = false; return; }
    const env = this.v * (.35 + .65 * y1), dep = 1 + o.fold * S.p.env.v * 5.2 * env, ix = o.idx * env / TAU * 2, sy = o.sym * o.fold * .30, fc = 70 + (o.open * S.p.cut.v * 9500) * (this.v * y1) ** 1.7; const g = wind(fc, sr); this.F[0].set(g, .62); this.F[1].set(g, .62); const v0 = this.lv, v1 = y1 ** 1.15 * this.v * o.g, dv = (v1 - v0) / n; this.lv = v1; let v = v0, p1 = this.p1, p2 = this.p2; const f2 = f * o.ratio, si = x => { x -= Math.floor(x); const z = x * SIZE, j = z | 0; return T[j] + (T[j + 1] - T[j]) * (z - j); };
    for (let i = 0; i < n; i++) { const b = si(p2), a = si(p1 + b * ix), x = si(a * dep * .25 + sy) * .8 + a * .2; p1 += f; if (p1 >= 1) p1 -= 1; p2 += f2; if (p2 >= 1) p2 -= 1; v += dv; const s = this.F[1].low(this.F[0].low(x)) * v; L[i] += s * this.gL; R[i] += s * this.gR; } this.p1 = p1; this.p2 = p2; void y0;
  }
}

// ---- a string, or something that behaves like one: a short noise goes round and round and loses a little each time
class Wire {
  constructor(d) { this.d = d; this.b = [new Float32Array(4096), new Float32Array(4096)]; this.live = false; this.ex = new Pole2(); }
  on(e, P, S) { const d = this.d, o = { long: 3, damp: 5200, hard: .5, stiff: 0, g: .5, det: 4, ...P, ...e }, pan = clamp(e.pan || 0, -1, 1); this.o = o; this.S = S; this.id = e.id; this.age = d.clock; this.live = true; this.v = e.v ?? 1; const f = hz(o.m); this.n = [d.sr / f * 2 ** (o.det / 2400), d.sr / f * 2 ** (-o.det / 2400)]; this.w = 0; for (const b of this.b) b.fill(0); this.lp = [0, 0]; this.ap = [0, 0]; this.ax = [0, 0]; this.i = 0; this.len = Math.floor(d.sr / f * (1.2 + .8 * (1 - o.hard))) + 24; this.ex.still(); this.ex.set(wind(900 + 9000 * o.hard * (.35 + .65 * this.v), d.sr), .7); this.q = 1; this.e = 1; this.quiet = 0; this.gL = Math.cos((pan * .6 + 1) * Math.PI / 4) * 1.4142; this.gR = Math.sin((pan * .6 + 1) * Math.PI / 4) * 1.4142; this.hold = e.d === undefined ? Infinity : e.d * d.sr; }
  off(r) { this.hold = 0; this.rel = r; }
  run(n) {
    const { d, o, S, b, lp, ap, ax } = this, sr = d.sr, f = hz(o.m), dull = 1 - Math.exp(-TAU * Math.min(sr * .4, o.damp * S.p.cut.v * Math.max(1, f / 200) ** .75) / sr), long = (this.hold -= n) <= 0 ? .12 : o.long * 2 ** ((60 - o.m) / 30), g = 10 ** (-3 / (long * f)), L = S.L, R = S.R, st = o.stiff, w = 2 ** (-S.wob / 12), lag = (1 - dull) / dull; let top = 0;
    for (let i = 0; i < n; i++) { let x = 0; if (this.i < this.len) { const u = this.i / this.len; x = this.ex.low(d.rnd() * 2 - 1) * Math.sin(Math.PI * u) * 1.6; this.i++; } for (let k = 0; k < 2; k++) { const B = b[k], p = this.w - Math.max(2, this.n[k] * w - lag - (st ? (1 + st) / (1 - st) : 0)), j = Math.floor(p), t = p - j, A = B[(j - 1) & 4095], C = B[j & 4095], D = B[(j + 1) & 4095], E = B[(j + 2) & 4095], c1 = .5 * (D - A), c2 = A - 2.5 * C + 2 * D - .5 * E, c3 = .5 * (E - A) + 1.5 * (C - D); let y = ((c3 * t + c2) * t + c1) * t + C; lp[k] += (y - lp[k]) * dull; y = lp[k]; if (st) { const z = -st * y + ax[k] + st * ap[k]; ax[k] = y; ap[k] = z; y = z; } B[this.w & 4095] = x + y * g; const s = (y + x * .25) * this.v * o.g; if (k) R[i] += s * this.gR; else L[i] += s * this.gL; if (Math.abs(y) > top) top = Math.abs(y); } this.w++; }
    if (top < 3e-4 && this.i >= this.len && ++this.quiet > 20) this.live = false; else if (top >= 3e-4) this.quiet = 0;
  }
}

// ---- a cloud: many short pieces of one recording, scattered over time, pitch and the room
class Cloud {
  constructor(d) { this.d = d; this.G = Array.from({ length: 24 }, () => ({ on: false })); this.live = false; this.e = new Env(d.sr); }
  on(e, R, S) { this.R = R; this.S = S; this.id = e.id; this.live = true; this.age = this.d.clock; this.o = { size: .18, dens: 14, spread: .8, pos: .3, jit: .25, scan: 0, ...e }; this.e.on(e.a || 1.5); this.hold = e.d === undefined ? Infinity : e.d * this.d.sr; this.rel = e.r || 2; this.next = 0; this.lv = 0; this.t = 0; for (const g of this.G) g.on = false; }
  off(r) { this.e.off(r ?? this.rel); }
  run(n) {
    const { d, R, S, o } = this, x = R.x, y = R.y || R.x, L = S.L, Q = S.R, T = d.T.sine; this.t += n / d.sr; if ((this.hold -= n) <= 0 && this.e.held) this.e.off(this.rel); const v0 = this.lv, v1 = this.e.step(n) * (o.v ?? 1) * (R.g || 1), dv = (v1 - v0) / n; this.lv = v1;
    if ((this.next -= n) <= 0 && this.e.held) { this.next += d.sr / o.dens * (.4 + 1.2 * d.rnd()); const g = this.G.find(g => !g.on); if (g) { const len = o.size * (.6 + .8 * d.rnd()) * d.sr, st = o.steps ? o.steps[Math.floor(d.rnd() * o.steps.length)] : 0, inc = 2 ** ((o.m - R.m + st + S.wob + (d.rnd() - .5) * .08) / 12) * R.sr / d.sr, room = R.n - len * inc - 8, at = clamp((o.pos + o.scan * this.t + (d.rnd() - .5) * o.jit) % 1, 0, 1); if (room > 0) { const pan = (d.rnd() * 2 - 1) * o.spread; Object.assign(g, { on: true, p: R.s + 2 + at * room, inc, w: 0, dw: .5 / len, l: Math.cos((pan + 1) * Math.PI / 4) * 1.4142 * (.6 + .4 * d.rnd()), r: Math.sin((pan + 1) * Math.PI / 4) * 1.4142 * (.6 + .4 * d.rnd()) }); } } }
    for (const g of this.G) if (g.on) { let v = v0; for (let i = 0; i < n; i++) { const w = T[(g.w * SIZE) | 0], j = g.p | 0, f = g.p - j, e = w * w * v; L[i] += (x[j] + (x[j + 1] - x[j]) * f) * e * g.l; Q[i] += (y[j] + (y[j + 1] - y[j]) * f) * e * g.r; v += dv; g.p += g.inc; if ((g.w += g.dw) >= .5) { g.on = false; break; } } } if (!this.e.live) this.live = false;
  }
}

// ---- mist: what has just been played, taken apart into grains and scattered again, some of them an octave up. It can be told to stop listening, and then it holds what it has
class Mist {
  constructor(d) { this.d = d; const n = d.sr > 50000 ? 524288 : 262144; this.m = n - 1; this.L = new Float32Array(n); this.R = new Float32Array(n); this.w = 0; this.next = 0; this.G = Array.from({ length: 28 }, () => ({ on: false })); }
  run(iL, iR, oL, oR, hL, hR, n, P) {
    const { d, m, L, R } = this, T = d.T.sine, hold = P['mist.hold'].v > .5, g = P['mist.g'].v, hall = P['mist.hall'].v; for (let i = 0; i < n; i++) { if (!hold) { const j = (this.w + i) & m; L[j] = iL[i]; R[j] = iR[i]; } } if (!hold) this.w = (this.w + n) & m;
    if (g > .001 && (this.next -= n) <= 0) { this.next += d.sr / P['mist.dens'].v * (.35 + 1.3 * d.rnd()); const q = this.G.find(q => !q.on); if (q) { const len = P['mist.size'].v * (.5 + d.rnd()) * d.sr, r = d.rnd(), up = P['mist.up'].v, st = r < up ? 12 : r < up * 1.4 ? 7 : r > 1 - up * .5 ? -12 : 0, inc = 2 ** ((st + (d.rnd() - .5) * .1) / 12), far = len * Math.max(0, inc - 1) + 256 + d.rnd() * P['mist.far'].v * d.sr, pan = d.rnd() * 1.8 - .9; Object.assign(q, { on: true, p: this.w - far, inc: d.rnd() < P['mist.back'].v ? -inc : inc, w: 0, dw: .5 / len, l: Math.cos((pan + 1) * Math.PI / 4) * 1.4142, r: Math.sin((pan + 1) * Math.PI / 4) * 1.4142 }); } }
    for (const q of this.G) if (q.on) for (let i = 0; i < n; i++) { const w = T[(q.w * SIZE) | 0], j = Math.floor(q.p), f = q.p - j, e = w * w * g, a = (L[j & m] + (L[(j + 1) & m] - L[j & m]) * f) * e * q.l, b = (R[j & m] + (R[(j + 1) & m] - R[j & m]) * f) * e * q.r; oL[i] += a; oR[i] += b; hL[i] += a * hall; hR[i] += b * hall; q.p += q.inc; if ((q.w += q.dw) >= .5) { q.on = false; break; } }
  }
}

// ---- a strip of the desk
const STRIP = { g: 1, lo: 16, hi: 20000, res: 1, drv: 0, wd: 1, bal: 0, hall: 0, room: 0, echo: 0, mist: 0, ens: 0, duck: 0, wow: 0, cut: 1, env: 1, spread: 1, spin: 1, old: 0, ph: 0 };
// Besides: to: the strip that this one goes through instead of the desk, so that a whole band can stand behind one knob. chop: this strip remembers what went into it, about five seconds, and any piece of that can be played again, like a record on a sampler
class Strip {
  constructor(d, name, { to, chop, ...o }) { this.d = d; this.name = name; this.goes = to; this.to = null; this.ring = chop ? [new Float32Array(262144), new Float32Array(262144)] : null; this.rw = 0; this.ch = null; this.cf = 1; this.ap = new Float64Array(14); this.L = new Float32Array(N); this.R = new Float32Array(N); this.p = {}; for (const [k, v] of Object.entries({ ...STRIP, ...o })) this.p[k] = d.par(name + '.' + k, v); this.F = [0, 1, 2, 3].map(() => new Pole2()); this.wob = 0; this.wa = d.rnd() * TAU; this.wb = d.rnd() * TAU; this.wn = 0; this.busy = 0; this.g0 = 0; this.op = 0; this.ol = 0; this.or = 0; }
  clear(n) { this.L.fill(0, 0, n); this.R.fill(0, 0, n); const w = this.p.wow.v; if (w) { const dt = n / this.d.sr; this.wa += .46 * TAU * dt; this.wb += 5.3 * TAU * dt; this.wn += (this.d.rnd() - .5) * .35 - this.wn * .012; this.wob = w / 100 * (.62 * Math.sin(this.wa) + .10 * Math.sin(this.wb) + .9 * this.wn); } else this.wob = 0; }
  // what was heard some seconds ago comes again, over and over in one short piece, and what is really being played waits. The edges are rounded off a little, so it cuts but doesn't click
  again(n) {
    const { L, R, ring: [a, b] } = this, m = a.length - 1, w = this.rw; for (let i = 0; i < n; i++) { a[(w + i) & m] = L[i]; b[(w + i) & m] = R[i]; } this.rw = (w + n) & m; const c = this.ch, F = this.d.sr * .0022; if (!c && this.cf >= 1) return;
    for (let i = 0; i < n; i++) { let l = 0, r = 0, e = 0; if (this.ch) { const z = c.i % c.n; e = Math.min(1, z / F, (c.n - z) / F); const p = c.p + (c.rev ? c.n - 1 - z : z) * c.by, j = Math.floor(p), g = p - j; l = (a[j & m] + (a[(j + 1) & m] - a[j & m]) * g) * e * c.v; r = (b[j & m] + (b[(j + 1) & m] - b[j & m]) * g) * e * c.v; this.cf = Math.max(0, this.cf - 1 / F); if (++c.i >= c.all) this.ch = null; } else if (this.cf < 1) this.cf = Math.min(1, this.cf + 1 / F); L[i] = L[i] * this.cf + l; R[i] = R[i] * this.cf + r; }
  }
  mix(n, B, dk) {
    if (this.ring) this.again(n); const T = this.to; if (T) T.busy = 1;
    const { d, L, R, p, F } = this, sr = d.sr, g1 = p.g.v, g0 = this.g0; if (!this.busy && g1 === 0) { this.g0 = g1; return; } const lo = p.lo.v > 18, hi = p.hi.v < 19500; if (lo) { const g = wind(p.lo.v, sr); F[0].set(g, .7); F[1].set(g, .7); } if (hi) { const g = wind(p.hi.v, sr), q = .7 * p.res.v; F[2].set(g, q); F[3].set(g, q); }
    // six filters in a row that only turn the sound round, swept up and down together: laid over the sound itself they put moving gaps in it
    const ph = p.ph.v, Z = this.ap; let q0 = 0, q1 = 0; if (ph) { const c = x => { const g = wind(230 * 2 ** (4.3 * (.5 - .5 * Math.cos(x))), sr); return (g - 1) / (g + 1); }; q0 = c(d.pp); q1 = c(d.pp + .9); }
    const dr = p.drv.v, wd = p.wd.v, bal = clamp(p.bal.v, -1, 1), bl = bal > 0 ? 1 - bal : 1, br = bal < 0 ? 1 + bal : 1, sH = p.hall.v, sR = p.room.v, sE = p.echo.v, sN = p.ens.v, sM = p.mist.v, du = p.duck.v, old = p.old.v ? p.old.v / sr : 0, { hl, hr, rl, rr, el, er, nl, nr, ml, mr } = B, ol = T ? T.L : B.ol, or = T ? T.R : B.or; const dg = (g1 - g0) / n; let g = g0; this.g0 = g1;
    for (let i = 0; i < n; i++) { let l = L[i], r = R[i]; if (old) { if ((this.op += old) >= 1) { this.op -= 1; this.ol = Math.round(l * 2048) / 2048; this.or = Math.round(r * 2048) / 2048; } l = this.ol; r = this.or; } if (dr) { l = Math.tanh(l * dr) / dr; r = Math.tanh(r * dr) / dr; } if (lo) { l = F[0].high(l); r = F[1].high(r); } if (hi) { l = F[2].low(l); r = F[3].low(r); } if (ph) { let x = l + Z[12] * .42, y = r + Z[13] * .42; for (let k = 0; k < 6; k++) { const u = q0 * x + Z[k], v = q1 * y + Z[k + 6]; Z[k] = x - q0 * u; Z[k + 6] = y - q1 * v; x = u; y = v; } Z[12] = x; Z[13] = y; l += (x - l) * ph * .5; r += (y - r) * ph * .5; } g += dg; const k = g * (1 - du * dk[i]); l *= k * bl; r *= k * br; if (wd !== 1) { const m = (l + r) * .5, s = (l - r) * .5 * wd; l = m + s; r = m - s; } if (sN) { nl[i] += l * sN; nr[i] += r * sN; const c = 1 - sN; ol[i] += l * c; or[i] += r * c; } else { ol[i] += l; or[i] += r; } hl[i] += l * sH; hr[i] += r * sH; rl[i] += l * sR; rr[i] += r * sR; el[i] += l * sE; er[i] += r * sE; if (sM) { ml[i] += l * sM; mr[i] += r * sM; } }
  }
}

// ---- a room: eight long echoes that feed one another, each drifting a little so no two repeats line up; an octave above what is in the air can be fed back in, and then it glows
export class Room {
  constructor(sr, rnd, size = 1.34, early = null, drift = 20) {
    this.sr = sr; this.drift = drift; const ms = [71.3, 83.9, 97.1, 109.7, 127.3, 139.1, 157.7, 173.9]; this.len = ms.map(m => m * size * sr / 1000); this.max = 2 ** Math.ceil(Math.log2(Math.max(...this.len) + 600)); this.mask = this.max - 1; this.buf = ms.map(() => new Float32Array(this.max)); this.w = 0; this.lp = new Float64Array(8); this.hp = new Float64Array(8); this.lfo = Float64Array.from(ms, () => rnd() * TAU); this.lr = Float32Array.from(ms, () => (.07 + .16 * rnd()) * TAU / sr * 32); this.off = new Float32Array(8); this.doff = new Float32Array(8); this.g = new Float64Array(8);
    const dif = (k, l) => ({ b: new Float32Array(2048), i: 0, n: Math.max(8, Math.round(l * Math.min(1, .35 + .5 * size) * sr / 48000)), g: k }); this.dl = [dif(.72, 229), dif(.72, 173), dif(.62, 613), dif(.62, 447)]; this.dr = [dif(.72, 241), dif(.72, 163), dif(.62, 631), dif(.62, 433)]; this.pre = [new Float32Array(16384), new Float32Array(16384)]; this.pi = 0; this.x = new Float64Array(8);
    this.gr = new Float32Array(16384); this.gi = 0; this.gp = 0; this.gs = Math.round(.092 * sr); this.sl = new Pole2(); this.sh = new Pole2(); this.sl.set(wind(6800, sr), .6); this.sh.set(wind(420, sr), .7); this.shim = 0;
    // the first bounces, off the floor, the ceiling and the nearest walls: [ms, level, which ear hears it more]
    this.er = early ? early.map(([t, g, p]) => [Math.round(t * sr / 1000), g * Math.cos((p + 1) * Math.PI / 4) * 1.4142, g * Math.sin((p + 1) * Math.PI / 4) * 1.4142]) : null;
  }
  run(inL, inR, outL, outR, n, t60, glow, damp, pre = .026, low = 46) {
    const { buf, len, mask, lp, hp, off, doff, x, sr, g, er } = this; for (let k = 0; k < 8; k++) g[k] = 10 ** (-3 * len[k] / sr / t60) * .3535534; const kd = 1 - Math.exp(-TAU * damp / sr), kh = 1 - Math.exp(-TAU * low / sr), pd = Math.round(pre * sr); for (let k = 0; k < 8; k++) { this.lfo[k] += this.lr[k] * n / 32; const to = this.drift * Math.sin(this.lfo[k]); doff[k] = (to - off[k]) / n; }
    for (let i = 0; i < n; i++) {
      const [pa, pb] = this.pre, pi = this.pi; pa[pi] = inL[i] + this.shim * glow; pb[pi] = inR[i] + this.shim * glow; let a = pa[(pi - pd) & 16383], b = pb[(pi - pd) & 16383]; let e0 = 0, e1 = 0; if (er) for (let k = 0; k < er.length; k++) { const q = (pi - er[k][0]) & 16383; e0 += pa[q] * er[k][1]; e1 += pb[q] * er[k][2]; } this.pi = (pi + 1) & 16383;
      for (const D of this.dl) { const z = D.b[(D.i - D.n) & 2047], y = a - D.g * z; D.b[D.i] = y; D.i = (D.i + 1) & 2047; a = z + D.g * y; } for (const D of this.dr) { const z = D.b[(D.i - D.n) & 2047], y = b - D.g * z; D.b[D.i] = y; D.i = (D.i + 1) & 2047; b = z + D.g * y; }
      const w = this.w; for (let k = 0; k < 8; k++) { off[k] += doff[k]; const p = w - len[k] - off[k], j = Math.floor(p), f = p - j, B = buf[k], v = B[j & mask] + (B[(j + 1) & mask] - B[j & mask]) * f; lp[k] += (v - lp[k]) * kd; hp[k] += (lp[k] - hp[k]) * kh; x[k] = (lp[k] - hp[k]) * g[k]; }
      const s0 = x[0] + x[1], s1 = x[0] - x[1], s2 = x[2] + x[3], s3 = x[2] - x[3], s4 = x[4] + x[5], s5 = x[4] - x[5], s6 = x[6] + x[7], s7 = x[6] - x[7], t0 = s0 + s2, t1 = s1 + s3, t2 = s0 - s2, t3 = s1 - s3, t4 = s4 + s6, t5 = s5 + s7, t6 = s4 - s6, t7 = s5 - s7;
      buf[0][w] = t0 + t4 + a; buf[1][w] = t1 + t5 + b; buf[2][w] = t2 + t6 - a * .8; buf[3][w] = t3 + t7 - b * .8; buf[4][w] = t0 - t4 + a * .6; buf[5][w] = t1 - t5 + b * .6; buf[6][w] = t2 - t6 - a * .5; buf[7][w] = t3 - t7 - b * .5; this.w = (w + 1) & mask;
      const L = (x[0] + x[2] - x[4] + x[6]) * 1.9 + a * .30 + e0, R = (x[1] - x[3] + x[5] + x[7]) * 1.9 + b * .30 + e1; outL[i] += L; outR[i] += R;
      if (glow > .001 || this.shim) { const G = this.gr, gi = this.gi, z = (L + R) * .5; G[gi] = z - this.sh.low(z); const S = this.gs; const p1 = this.gp; let p2 = p1 + S / 2; if (p2 >= S) p2 -= S; const w1 = Math.sin(Math.PI * p1 / S), w2 = Math.sin(Math.PI * p2 / S), rd = r => { const q = gi - r - 2, j = Math.floor(q), f = q - j; return G[j & 16383] + (G[(j + 1) & 16383] - G[j & 16383]) * f; }; const up = rd(S - p1) * w1 * w1 + rd(S - p2) * w2 * w2; if ((this.gp += 1) >= S) this.gp -= S; this.gi = (gi + 1) & 16383; this.shim = this.sl.low(up); }
    }
  }
}
const SMALL = [[7.1, .34, -.6], [11.3, .30, .7], [13.9, .26, .2], [17.7, .24, -.8], [22.9, .20, .5], [27.1, .17, -.2], [33.7, .14, .9], [41.3, .11, -.7]], LARGE = [[19.3, .20, -.7], [23.9, .18, .8], [31.7, .16, .3], [38.9, .15, -.4], [47.3, .13, .6], [58.1, .11, -.9], [71.9, .09, .2], [86.3, .07, -.2]];

const DESK = { 'hall.t': 6, 'hall.glow': 0, 'hall.damp': 5200, 'hall.pre': .026, 'hall.g': 1, 'room.t': .8, 'room.damp': 6500, 'room.g': 1, 'echo.t': .5, 'echo.fb': .4, 'echo.lo': 240, 'echo.hi': 3400, 'echo.hall': .3, 'echo.g': 1, 'mist.g': 0, 'mist.size': .18, 'mist.dens': 16, 'mist.far': 1.6, 'mist.up': .25, 'mist.back': .15, 'mist.hold': 0, 'mist.hall': .5, 'air': 0, 'air.f': 900, 'air.q': 1.1, 'dust': 0, 'hiss': 0, 'glue': 0, 'glue.at': .22, 'tilt': 0, 'side': 1, 'master': .5, 'phase.t': 8 };

export class Studio {
  constructor(sr, seed = 1, made = null, banks = [], rig = {}) {
    this.sr = sr; let s = (seed * 2654435761 >>> 0) || 1; this.rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; this.T = made?.T || tables(sr); this.rig = rig; this.clock = 0; this.q = []; this.P = {}; for (const [k, v] of Object.entries({ ...DESK, ...rig.desk })) this.par(k, v);
    this.S = {}; for (const [k, o] of Object.entries(rig.strips || {})) this.S[k] = new Strip(this, k, o); for (const S of Object.values(this.S)) S.to = this.S[S.goes] || null; this.L = Object.values(this.S).sort((a, b) => (b.to ? 1 : 0) - (a.to ? 1 : 0)); this.pp = 0; this.bank = {}; this.turn = {}; for (const b of banks) this.load(b); for (const [k, x] of Object.entries(made?.kit || {})) this.kit(k, x);
    this.takes = []; this.syns = []; this.bells = []; this.clouds = []; const F = () => new Float32Array(N); this.B = { ol: F(), or: F(), hl: F(), hr: F(), rl: F(), rr: F(), el: F(), er: F(), nl: F(), nr: F(), ml: F(), mr: F() }; this.wests = []; this.wires = []; this.mist = rig.mist ? new Mist(this) : null; this.dk = F(); this.duck = 0; this.dn = 0;
    this.ens = [new Float32Array(4096), new Float32Array(4096)]; this.ei = 0; this.ep = 0; this.eq = 0; this.em = (sr > 50000 ? 524288 : 262144) - 1; this.dly = [new Float32Array(this.em + 1), new Float32Array(this.em + 1)]; this.di = 0; this.wow = 0; this.eF = [0, 1, 2, 3].map(() => new Pole2()); this.dt = 0; const o = rig.rooms || {}; this.hall = new Room(sr, this.rnd, o.hall ?? 1.34, o.early === false ? null : LARGE, o.drift ?? 20); this.room = rig.small === false ? null : new Room(sr, this.rnd, o.room ?? .36, SMALL, 5);
    this.airp = [new Pole2(), new Pole2()]; this.gust = .7; this.gt = 0; this.gto = .7; this.dc = [0, 0]; this.sd = 0; this.env = this.hold = 1; this.look = [new Float32Array(256), new Float32Array(256)]; this.li = 0; this.ge = 0; this.gg = 1; this.tl = [0, 0]; this.pops = []; this.hs = [0, 0];
  }
  par(k, v) { return this.P[k] = { v, to: v, by: 0, n: 0, mul: 0 }; }
  // a bank: { ch: [left, right?], sr, map: { name: [{ t, d, m, v, a, b, g }] } }
  load({ ch, sr, map }) {
    const x = ch[0]; for (const [k, L] of Object.entries(map)) if (Array.isArray(L)) for (const e of L) {
      const s = Math.round(e.t * sr), n = Math.round(e.d * sr); let a = 0, b = 0;
      // a loop goes round a few samples before the recording ends, and to the very sample where the wave is the same
      if (e.b) { b = Math.min(Math.round(e.b * sr), n) - 6; const a0 = Math.round(e.a * sr) - 6; let low = Infinity; for (let j = -8; j <= 8; j++) { let d = 0; for (let i = 0; i < 40; i++) { const q = x[s + b - i] - x[s + a0 + j - i]; d += q * q; } if (d < low) { low = d; a = a0 + j; } } }
      (this.bank[k] ||= []).push({ x, y: ch[1] || null, sr, s, n, m: e.m, v: e.v, g: e.g || 1, a, b, w: e.w });
    }
  }
  kit(k, x) { const A = Array.isArray(x) ? x : [x]; for (const q of A) { const c = q.L ? q : { L: q }, n = c.L.length, pad = z => { const y = new Float32Array(n + 8); y.set(z, 4); return y; }; (this.bank[k] ||= []).push({ x: pad(c.L), y: c.R ? pad(c.R) : null, sr: this.sr, s: 4, n, m: c.m, v: c.v, g: 1, a: c.a || 0, b: c.b || 0 }); } }
  // the recording that suits a note: the nearest pitch, then the nearest strength, and never the same one twice running if there is a choice
  find(k, m, v = .7, oct = 0) { const L = this.bank[k]; if (!L) return null; if (L.length < 2) return L[0]; let near = 1e9; if (m !== undefined && L[0].m !== undefined) for (const r of L) near = Math.min(near, Math.abs(r.m - m - oct)); let best = 1e9; const C = []; for (const r of L) { if (near < 1e9 && Math.abs(r.m - m - oct) > near + .75) continue; const f = r.v === undefined ? 0 : Math.abs(r.v - v); if (f < best - .02) { best = f; C.length = 0; } if (f <= best + .02) C.push(r); } if (C.length < 2) return C[0]; const t = this.turn[k] = (this.turn[k] ?? -1) + 1 + (this.rnd() < .3 ? 1 : 0); return C[t % C.length]; }
  free(A, C, max) { let b = null; for (const v of A) { if (!v.live) return v; if (!v.keep && (!b || v.age < b.age)) b = v; } if (A.length < max) { const v = new C(this); A.push(v); return v; } return b; }
  add(list) { for (const e of list) { if (!Number.isFinite(e.t)) continue; let i = this.q.length; while (i > 0 && this.q[i - 1].t > e.t) i--; this.q.splice(i, 0, e); } }
  each(f) { for (const A of [this.takes, this.syns, this.bells, this.clouds, this.wests, this.wires]) for (const v of A) if (v.live) f(v); }
  act(e) {
    switch (e.k) {
      case 'set': { const p = this.P[e.p]; if (!p) break; p.to = e.v; const n = Math.max(1, Math.round((e.d || .01) * this.sr / N)); p.by = (e.v - p.v) / n; p.mul = e.x && p.v > 0 && e.v > 0 ? (e.v / p.v) ** (1 / n) : 0; p.n = n; break; }
      case 'n': { const S = this.S[e.s || e.b], R = this.find(e.b, e.m, e.l ?? e.v, e.oct || 0); if (!S || !R) break; if (e.ch) for (const v of this.takes) if (v.live && v.choke === e.ch) v.off(.012); this.free(this.takes, Take, 96).on(e, R, S); break; }
      case 'y': { const P = this.rig.syn[e.p], S = this.S[e.s || e.p]; if (!P || !S) break; let v = null; if (e.id) v = this.syns.find(q => q.live && q.id === e.id && q.e.held); (v || this.free(this.syns, Syn, 40)).on(e, P, S); break; }
      case 'b': { const P = this.rig.bell[e.p], S = this.S[e.s || e.p]; if (P && S) this.free(this.bells, Bell, 24).on(e, P, S); break; }
      case 'w': { const S = this.S[e.s || 'west']; if (S) this.free(this.wests, West, 24).on(e, this.rig.west?.[e.p] || null, S); break; }
      case 's': { const S = this.S[e.s || 'wire']; if (S) this.free(this.wires, Wire, 12).on(e, this.rig.wire?.[e.p] || null, S); break; }
      case 'c': { const S = this.S[e.s || e.b], R = this.find(e.b, e.m, e.l ?? e.v, e.oct || 0); if (S && R) this.free(this.clouds, Cloud, 5).on(e, R, S); break; }
      case 'off': this.each(v => { if (v.id === e.id) v.off(e.r); }); break;
      case 'chop': { const S = this.S[e.s]; if (S?.ring) { const sr = this.sr, n = Math.max(64, Math.round(e.len * sr)), by = 2 ** ((e.tr || 0) / 12); S.ch = { p: S.rw - Math.max(e.at, e.len * by) * sr + 262144, n, all: Math.round(e.d * sr), i: 0, by, rev: !!e.rev, v: e.v ?? 1 }; } break; }
      case 'duck': this.duck = Math.max(this.duck, e.v ?? 1); this.dw = e.d || .28; this.d0 = this.duck; this.dn = 0; break;
      case 'hush': this.each(v => v.off(e.r || 1)); this.pops.length = 0; break;
    }
  }
  process(outL, outR, n, now) {
    let o = 0; while (o < n) { while (this.q.length && this.q[0].t <= now + o / this.sr + 1e-7) this.act(this.q.shift()); let z = Math.min(n - o, N); if (this.q.length) z = Math.min(z, Math.max(1, Math.ceil((this.q[0].t - now) * this.sr) - o)); this.mix(outL, outR, o, z); o += z; } this.clock += n;
  }
  mix(outL, outR, at, n) {
    const { P, B, sr, dk } = this, f = n / N; for (const k in P) { const p = P[k]; if (p.n > 0) { p.n -= f; if (p.n <= 0) p.v = p.to; else if (p.mul) p.v *= p.mul ** f; else p.v += p.by * f; } } for (const k in B) B[k].fill(0, 0, n); const { ol, or, hl, hr, rl, rr, el, er, nl, nr } = B;
    // the big drum pushes everything else aside for a moment
    if (this.duck > 0) { for (let i = 0; i < n; i++) { const t = this.dn++ / sr, u = t / this.dw; dk[i] = u >= 1 ? 0 : this.d0 * Math.min(1, t / .004) * (1 - u) ** 1.6 * (1 + .6 * u); } if (this.dn / sr > this.dw) this.duck = 0; } else dk.fill(0, 0, n);
    this.pp += TAU * n / sr / P['phase.t'].v; for (const S of this.L) S.clear(n); for (const S of this.L) S.busy = 0; for (const A of [this.takes, this.syns, this.bells, this.clouds, this.wests, this.wires]) for (const v of A) if (v.live) { v.run(n); v.S.busy = 1; }
    for (const S of this.L) S.mix(n, B, dk);
    // wind, hiss, and dust on a record
    const av = P.air.v; if (av > 1e-4) { if ((this.gt -= n) < 0) { this.gt = sr * (.6 + 1.6 * this.rnd()); this.gto = .45 + .75 * this.rnd(); } this.gust += (this.gto - this.gust) * n / sr * .7; const q = P['air.q'].v; this.airp[0].set(wind(P['air.f'].v * (.8 + .5 * this.gust), sr), q); this.airp[1].set(wind(P['air.f'].v * (.9 + .45 * this.gust), sr), q); const k = av * this.gust * .5; for (let i = 0; i < n; i++) { const x = this.airp[0].band(this.rnd() * 2 - 1) * k, y = this.airp[1].band(this.rnd() * 2 - 1) * k; ol[i] += x; or[i] += y; hl[i] += x * .5; hr[i] += y * .5; } }
    const hv = P.hiss.v; if (hv > 1e-5) for (let i = 0; i < n; i++) { const x = this.rnd() * 2 - 1, y = this.rnd() * 2 - 1; ol[i] += (x - this.hs[0] * .6) * hv; or[i] += (y - this.hs[1] * .6) * hv; this.hs[0] = x; this.hs[1] = y; }
    const du = P.dust.v; if (du > 0) { if (this.rnd() < du * 26 * n / sr) this.pops.push({ a: (.02 + .16 * this.rnd() ** 4) * Math.min(1, du * 1.4), f: 900 + 5200 * this.rnd() ** 1.5, t: 0, p: this.rnd() * 1.4 - .7, d: .00016 + .0011 * this.rnd() ** 3 }); for (const p of this.pops) { for (let i = 0; i < n; i++) { const e = p.a * Math.exp(-p.t / p.d) * Math.sin(TAU * p.f * p.t); p.t += 1 / sr; ol[i] += e * (1 - Math.max(0, p.p)); or[i] += e * (1 + Math.min(0, p.p)); } } if (this.pops.length) this.pops = this.pops.filter(p => p.t < p.d * 9); }
    // the string ensemble: three drifting copies on either side turn a chord into a section
    const [a0, a1] = this.ens, D = (k, p, q) => sr * (.0108 + .0032 * Math.sin(p + k * TAU / 3) + .00042 * Math.sin(q + k * TAU / 3)), p0 = this.ep, q0 = this.eq; this.ep += TAU * .53 * n / sr; this.eq += TAU * 5.7 * n / sr; const t0 = D(0, p0, q0), t1 = D(1, p0, q0), t2 = D(2, p0, q0), s0 = (D(0, this.ep, this.eq) - t0) / n, s1 = (D(1, this.ep, this.eq) - t1) / n, s2 = (D(2, this.ep, this.eq) - t2) / n, tap = (A, p) => { const j = Math.floor(p), g = p - j; return A[j & 4095] + (A[(j + 1) & 4095] - A[j & 4095]) * g; };
    for (let i = 0; i < n; i++) { const e = this.ei + i, x = nl[i], y = nr[i]; a0[e & 4095] = x; a1[e & 4095] = y; const z0 = e - t0 - s0 * i, z1 = e - t1 - s1 * i, z2 = e - t2 - s2 * i; ol[i] += x * .55 + (tap(a0, z0) + .55 * tap(a1, z1) - .5 * tap(a0, z2)) * .5; or[i] += y * .55 + (tap(a1, z0) + .55 * tap(a0, z1) - .5 * tap(a1, z2)) * .5; } this.ei = (this.ei + n) & 4095;
    if (this.mist) this.mist.run(B.ml, B.mr, ol, or, hl, hr, n, P);
    // the tape echo: it hops from side to side, each time a little duller and a little softer at the edges
    const [e0, e1] = this.dly, mk = this.em, fb = P['echo.fb'].v, eg = P['echo.g'].v, eh = P['echo.hall'].v; this.wow += TAU * .31 * n / sr; const want = P['echo.t'].v * sr + 9 * Math.sin(this.wow); if (!this.dt) this.dt = want; const ds = (want - this.dt) * Math.min(1, n / sr * 6) / n; const gh = wind(P['echo.hi'].v, sr), gl = wind(P['echo.lo'].v, sr); this.eF[0].set(gh, .6); this.eF[1].set(gh, .6); this.eF[2].set(gl, .7); this.eF[3].set(gl, .7);
    for (let i = 0; i < n; i++) { this.dt += ds; const q = this.di - this.dt, j = Math.floor(q), g = q - j; let u = e0[j & mk] + (e0[(j + 1) & mk] - e0[j & mk]) * g, v = e1[j & mk] + (e1[(j + 1) & mk] - e1[j & mk]) * g; u = this.eF[2].high(this.eF[0].low(u)); v = this.eF[3].high(this.eF[1].low(v)); const a = el[i] * .75 + er[i] * .3 + v * fb, b = er[i] * .3 + el[i] * .05 + u * fb; e0[this.di & mk] = a / Math.sqrt(1 + a * a * .6); e1[this.di & mk] = b / Math.sqrt(1 + b * b * .6); this.di = (this.di + 1) & mk; ol[i] += u * eg; or[i] += v * eg; hl[i] += u * eg * eh; hr[i] += v * eg * eh; }
    const rg = P['room.g'].v, hg = P['hall.g'].v; for (let i = 0; i < n; i++) { hl[i] *= hg; hr[i] *= hg; rl[i] *= rg; rr[i] *= rg; } if (this.room) this.room.run(rl, rr, ol, or, n, P['room.t'].v, 0, P['room.damp'].v, .004, 90); this.hall.run(hl, hr, ol, or, n, P['hall.t'].v, P['hall.glow'].v, P['hall.damp'].v, P['hall.pre'].v);
    // out: held together a little, no rumble at the sides, a touch of warmth, and a limiter that sees a few milliseconds ahead
    const M = P.master.v, W = P.side.v, glue = P.glue.v; let e2 = 0; if (glue) { for (let i = 0; i < n; i++) { const m = (ol[i] + or[i]) * .5; e2 += m * m; } e2 = Math.sqrt(e2 / n) * M; this.ge += (e2 - this.ge) * (e2 > this.ge ? 1 - Math.exp(-n / sr / .018) : 1 - Math.exp(-n / sr / .16)); } const th = P['glue.at'].v, gn = glue && this.ge > th ? (this.ge / th) ** -glue : 1, dg = (gn - this.gg) / n; let gg = this.gg; this.gg = gn; const ti = P.tilt.v, kt = 1 - Math.exp(-TAU * 2400 / sr), ks = 1 - Math.exp(-TAU * 130 / sr), kd = 1 - Math.exp(-TAU * 16 / sr), [k0, k1] = this.look;
    for (let i = 0; i < n; i++) {
      gg += dg; let l = ol[i] * M * gg, r = or[i] * M * gg; this.dc[0] += (l - this.dc[0]) * kd; this.dc[1] += (r - this.dc[1]) * kd; l -= this.dc[0]; r -= this.dc[1]; if (ti) { this.tl[0] += (l - this.tl[0]) * kt; this.tl[1] += (r - this.tl[1]) * kt; l += (l - this.tl[0]) * ti; r += (r - this.tl[1]) * ti; } const m = (l + r) * .5; let s = (l - r) * .5; this.sd += (s - this.sd) * ks; s = (s - this.sd) * W; l = m + s; r = m - s; l = l / Math.sqrt(1 + .16 * l * l); r = r / Math.sqrt(1 + .16 * r * r);
      const pk = Math.max(Math.abs(l), Math.abs(r)), to = pk > .92 ? .92 / pk : 1; this.hold = to < this.hold ? to : this.hold + (1 - this.hold) * 1.6e-4; this.env += (this.hold - this.env) * .035; const j = this.li; outL[at + i] = clamp(k0[(j - 128) & 255] * this.env, -1, 1); outR[at + i] = clamp(k1[(j - 128) & 255] * this.env, -1, 1); k0[j] = l; k1[j] = r; this.li = (j + 1) & 255;
    }
  }
}

// everything that takes a moment to work out, so that a helper can do it before the sound starts
export async function make(sr, want = []) { return { T: tables(sr), kit: want.length ? (await import('./drums.js')).kit(sr, want) : {} }; }

if (typeof registerProcessor === 'function') registerProcessor('fs-studio', class extends AudioWorkletProcessor {
  constructor(o) { super(); const { seed, made, rig } = o.processorOptions; this.a = new Studio(sampleRate, seed, made, [], rig); this.on = true; this.port.onmessage = ({ data: e }) => { if (e === 'close') this.on = false; else if (e.clear !== undefined) this.a.q = this.a.q.filter(q => q.t < e.clear); else if (e.bank) this.a.load(e.bank); else this.a.add(e); }; }
  process(_, out) { const [L, R] = out[0]; this.a.process(L, R || L, L.length, currentTime); return this.on; }
});
else if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) globalThis.onmessage = async e => postMessage(await make(e.data.sr, e.data.want));
