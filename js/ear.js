// Hears music and boils it down to a few numbers the figures can dance to.
import { CodeRed } from './codered.js';
import { SCORES, isScore, open } from './scores/index.js';
export { SCORES, isScore };

export class Ear {
  constructor() { this.kind = 'off'; this.loud = 1; this.m = { level: .4, bass: 0, mid: 0, high: 0, kick: 0, hits: 0, snaps: 0, code: null }; this.max = [.02, .02, .02, .02]; this.flux = [[], []]; this.last = [0, 0]; this.t = 0; this.nextK = 1; this.nextS = .5; }
  async ctx() { this.ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.ac.state !== 'running') await this.ac.resume(); if (!this.an) { this.out = this.ac.createGain(); this.out.gain.value = this.loud ** 2; this.out.connect(this.ac.destination); this.an = this.ac.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = .35; this.bins = new Float32Array(1024); this.db = new Float32Array(1024); this.raw = new Float32Array(2048); this.prev = new Float32Array(1024); this.fine = this.ac.createAnalyser(); this.fine.fftSize = 8192; this.fine.smoothingTimeConstant = .5; this.an.connect(this.fine); } return this.ac; }
  // how loud, 0 to 1. What the light hears stays the same
  vol(v) { this.loud = v; if (this.out) this.out.gain.setTargetAtTime(v * v, this.ac.currentTime, .04); }
  // kind: off, mic, song, tab, code, or one of the scores
  async listen(kind, file, opts = {}) {
    const ac = kind === 'off' ? null : await this.ctx(); let stream = null;
    if (kind === 'mic') stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (kind === 'tab') { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { suppressLocalAudioPlayback: false } }); if (!stream.getAudioTracks().length) { stream.getTracks().forEach(t => t.stop()); throw new Error('noaudio'); } }
    // two pieces are hardly ever in the same key, so the old one makes room quickly
    if (this.score && this.src?.gain) this.src.gain.setTargetAtTime(0, this.ac.currentTime, .16);
    this.stop(); this.kind = kind; this.max = [.02, .02, .02, .02]; if (kind === 'off') return;
    if (stream) { this.stream = stream; this.src = ac.createMediaStreamSource(stream); this.src.connect(this.an); stream.getAudioTracks()[0].onended = () => { this.stop(); this.onend?.(); }; }
    if (kind === 'song') { const a = this.audio = new Audio(URL.createObjectURL(file)); a.loop = true; this.src = ac.createMediaElementSource(a); this.src.connect(this.an); this.src.connect(this.out); await a.play(); }
    if (kind === 'code') { this.src = ac.createGain(); this.src.connect(this.an); this.src.connect(this.out); this.m.code = new CodeRed(ac, this.src); }
    if (isScore(kind)) { const src = this.src = ac.createGain(); src.connect(this.an); src.connect(this.out); const s = await open(kind, ac, src, { slow: true, seed: 1 + Math.floor(Math.random() * 1e6), ...opts }); if (this.src !== src) { s.close(); setTimeout(() => src.disconnect(), 2500); return; } this.score = s; s.scene('free'); }
  }
  // Ascent hands over the page it is playing from, so nothing has to be guessed from the sound: every note, blow and change of chord lands on the wall as it is heard
  read(A, m) { for (const e of A.due) { if (e.k === 'arp' || e.k === 'bell') m.snaps++; else if (e.k === 'snap') { m.snaps++; m.kick = Math.max(m.kick, .3); } else if (e.k === 'hit') { m.hits++; m.kick = Math.max(m.kick, e.of === 'big' ? 1 : .55); } else if (e.k === 'bass') { m.hits++; m.kick = Math.max(m.kick, .5); } else if (e.k === 'chord') { m.hits++; m.kick = Math.max(m.kick, e.first && e.of === 'arrive' ? (A.soft ? .6 : 1) : .35); } } m.level = Math.max(m.level, .15 + .55 * Math.max(A.tension * .8, A.open)); }
  stop() { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; if (this.audio) { this.audio.pause(); URL.revokeObjectURL(this.audio.src); this.audio = null; } const c = this.m.code, s = this.src; if (c) { c.stop(); setTimeout(() => s.disconnect(), 1700); } else if (this.score) { this.score.close(); this.score = null; setTimeout(() => s?.disconnect(), 5000); } else s?.disconnect(); this.m.code = null; this.m.arc = null; this.m.wave = null; this.src = null; this.kind = 'off'; }
  step(dt) {
    const m = this.m, up = (k, v, a, r) => { m[k] += (v - m[k]) * Math.min(1, dt * (v > m[k] ? a : r)); }; this.t += dt; m.kick *= Math.exp(-dt * 4.2);
    if (this.kind === 'off') { // a slow breath of its own
      const t = this.t; up('level', .42 + .16 * Math.sin(t * .23) + .08 * Math.sin(t * .61), 3, 3); up('bass', .3 + .2 * Math.sin(t * .4), 3, 3); up('mid', .3 + .2 * Math.sin(t * .31 + 2), 3, 3); up('high', .2, 3, 3); if (t > this.nextK) { this.nextK = t + 2.1 + Math.random() * 1.1; m.hits++; m.kick = .45; } if (t > this.nextS) { this.nextS = t + .5 + Math.random() * 1.6; m.snaps++; } return m;
    }
    // the waveform itself, for the fractals: starts at a rising zero crossing so it stands still, scaled to its own loudness
    this.an.getFloatTimeDomainData(this.raw); let z = 0; while (z < 1000 && !(this.raw[z] < 0 && this.raw[z + 1] >= 0)) z++; let pk = .02; const W = m.wave ||= new Float32Array(256);
    for (let i = 0; i < 256; i++) { W[i] = this.raw[z + i * 4] || 0; pk = Math.max(pk, Math.abs(W[i])); } this.pk = Math.max(pk, (this.pk || .02) * Math.exp(-dt / 3)); for (let i = 0; i < 256; i++) W[i] /= this.pk;
    m.code?.step(dt); this.an.getFloatFrequencyData(this.db); const hz = this.ac.sampleRate / 2048, B = this.bins, band = (a, b) => { let s = 0, f = 0; const i0 = Math.max(1, a / hz | 0), i1 = Math.max(i0 + 1, b / hz | 0); for (let i = i0; i < i1; i++) { s += B[i]; f += Math.max(0, B[i] - this.prev[i]); } return [s / (i1 - i0), f / (i1 - i0)]; };
    for (let i = 0; i < 1024; i++) B[i] = Math.max(0, (Math.max(-95, this.db[i]) + 82) / 70); // decibels, floored, so quiet rooms read as zero
    const b = [band(35, 160), band(250, 2200), band(4500, 12000), band(60, 8000)]; this.prev.set(B); const n = b.map(([v], i) => { this.max[i] = Math.max(.12, v, this.max[i] * Math.exp(-dt / 9)); return v / this.max[i]; });
    up('bass', n[0] ** 1.6, 26, 6); up('mid', n[1] ** 1.6, 16, 4); up('high', n[2] ** 1.6, 30, 9); up('level', b[3][0] < .015 ? 0 : Math.min(1, n[3] * 1.35) ** 1.2, 3, 1.1);
    const A = m.arc = this.score?.arc?.() || null; if (A) this.read(A, m); [[0, .2, 'hits'], [2, .1, 'snaps']].forEach(([i, gap, k], j) => { const f = b[i][1], h = this.flux[j]; let mu = 0, sd = 0; for (const v of h) mu += v; mu /= h.length || 1; for (const v of h) sd += (v - mu) ** 2; sd = Math.sqrt(sd / (h.length || 1)); if (!A && h.length > 20 && f > mu + 2 * sd + .018 && this.t - this.last[j] > gap) { this.last[j] = this.t; m[k]++; if (!j) m.kick = Math.min(1, .55 + f * 5); } h.push(f); if (h.length > 90) h.shift(); });
    const c = m.code; if (c) { if (c.bells !== this.cb) { if (this.cb !== undefined) { m.hits++; m.kick = 1; } this.cb = c.bells; } if (c.chords !== this.cc) { m.hits++; m.kick = Math.max(m.kick, .6); this.cc = c.chords; } if (c.grains !== this.cg && this.t - this.last[1] > .12) { m.snaps++; this.last[1] = this.t; } this.cg = c.grains; m.level = Math.max(m.level, .3 + .4 * c.agit); }
    return m;
  }
}
