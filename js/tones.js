// Real instruments for the games on the wall: harp, kalimba, marimba, balafon, wine glasses, bowed vibraphone, psaltery, hand chimes, ocarina and recorder, a few drums, and leaves and twigs. Every one is a recording (VCSL, VSCO 2 CE, FSD50K; all CC0).
// Whatever rings takes its note from the chord the score is playing just then. So whoever plays well is part of the music.
import { Noise } from '../kessler/sound.js';
import { loadBank } from './scores/bank.js';
const HERE = new URL('./tones/tones', import.meta.url).href, clamp = (x, a, b) => x < a ? a : x > b ? b : x, OWN = [0, 3, 7, 10, 12, 15, 19, 22, 24, 27, 31];
export class Band extends Noise {
  unlock() { const r = super.unlock(), c = this.ctx; if (c && this.of !== c) { this.of = c; this.T = null; loadBank(c, HERE).then(b => { if (this.of === c) this.T = b; }).catch(e => console.warn('tones', e)); } return r; }
  // the score turns to something else, and nothing is struck for it: Sanguine's gongs and banners belong to Sanguine
  scene_(name, k = 0) { if (name === 'off') return super.scene_(name, k); this.cue = [name, k]; this.score?.scene(name, k); }
  // the i-th note of the chord, counted up from a pitch
  pitch(i, from) { const S = this.score; return S?.tone ? S.tone(i, from) : from + OWN[i % OWN.length]; }
  ring(key, i, { from = 60, fine = 0, ...o } = {}) { const m = this.pitch(Math.max(0, Math.round(i)), from), s = this.T?.near(key, m); if (s) this.out_(s, 2 ** ((m + fine - s.m) / 12), o); return m; }
  // something that has no note: a leaf, a twig, a drum
  real(key, { rate = 1, vary = .06, ...o } = {}) { const s = this.T?.pick(key); if (s) this.out_(s, rate * (1 + (Math.random() * 2 - 1) * vary), o); }
  out_(s, rate, { gain = .3, pan = 0, far = .4, delay = 0, len = 0, fade = .2, attack = 0, low = 0, high = 0, from = 0 } = {}) {
    const c = this.ctx; if (!c || gain < .0005) return; const p = c.createStereoPanner(), f = c.createGain(); p.pan.value = clamp(pan * .8, -1, 1); f.gain.value = far; p.connect(this.fx); p.connect(f).connect(this.send); const x = this.T.play(c, p, s, { t: c.currentTime + delay, gain, rate, dur: len, fade, attack, low, high, from }); if (x) x.src.onended = () => { p.disconnect(); f.disconnect(); };
  }
  // several notes one after the other. up: which way; gap: seconds between them
  arp(key, i, n, gap, o = {}, up = 1) { for (let k = 0; k < n; k++) this.ring(key, i + k * up, { ...o, gain: (o.gain ?? .3) * (1 - .4 * k / n), delay: (o.delay || 0) + k * gap, pan: (o.pan || 0) + (o.wide || 0) * (k / Math.max(1, n - 1) - .5) }); }
}
