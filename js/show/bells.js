// What marbles sound like on real things: vibraphone bars and a glockenspiel, all recorded (VCSL), hit on notes of the chord that is playing, higher where they land higher on the wall; steel on steel where they knock together; and wood under them while they roll.
// Without music they keep a slow harmony of their own. With a microphone, a song or another tab listening, they are silent: they would only hear themselves, or play in the wrong key.
import { loadBank } from '../scores/bank.js';
const HERE = new URL('../../carom/assets/table', import.meta.url).href, clamp = (x, a, b) => x < a ? a : x > b ? b : x, OWN = [[2, 6, 9, 1, 4], [11, 2, 6, 9, 1], [7, 11, 2, 6, 9], [4, 7, 11, 2, 6], [9, 2, 4, 7, 11]];
const STOPPED = new Set(['mic', 'song', 'tab', 'code']);

export class Bells {
  constructor(e) { this.e = e; this.t = Math.random() * 60; this.gap = 0; this.tick = 0; this.v = 0; this.next = 0; this.j = 0; }
  // only once somebody has touched the page: before that a browser lets nothing sound
  get live() {
    const E = this.e.ear, ac = E?.ac; if (!ac || ac.state !== 'running' || this.e.s.ring === false || STOPPED.has(E.kind) || (typeof document !== 'undefined' && document.hidden && !this.e.canvas?.isConnected)) return false;
    if (this.ac !== ac) { this.ac = ac; const G = v => { const g = ac.createGain(); g.gain.value = v; return g; }, lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18; this.out = G(.62); this.out.connect(lim).connect(E.out || ac.destination); this.dry = G(1); this.dry.connect(this.out); this.send = G(1); const c = ac.createConvolver(); c.buffer = hall(ac); this.send.connect(c).connect(this.out); loadBank(ac, HERE).then(b => { this.b = b; this.bed(); }).catch(e => console.warn('bells', e)); }
    return !!this.b;
  }
  bed() { const c = this.ac, s = this.b.map.roll[0], n = c.createBufferSource(), a = c.createGain(), q = c.createBiquadFilter(); n.buffer = this.b.cut(s); n.loop = true; q.type = 'lowpass'; q.frequency.value = 420; q.Q.value = .3; a.gain.value = 0; n.connect(q).connect(a).connect(this.dry); n.start(0, Math.random() * s.d); this.run = { n, a, q }; }
  tone(i, from) { const S = this.e.ear?.score; if (S?.tone) return S.tone(i, from); const P = OWN[Math.floor(this.t / 13) % OWN.length], L = []; for (let m = from; L.length <= i && m < from + 60; m++) if (P.includes(m % 12)) L.push(m); return L[Math.min(i, L.length - 1)] ?? from; }
  play(key, { note = null, gain = .3, pan = 0, far = .3, rate = 1, delay = 0, ...o } = {}) { const b = this.b, c = this.ac; if (!b) return; const s = note === null ? b.pick(key) : b.near(key, note); if (!s) return; const p = c.createStereoPanner(), f = c.createGain(); p.pan.value = clamp(pan, -.85, .85); f.gain.value = far; p.connect(this.dry); p.connect(f).connect(this.send); const x = b.play(c, p, s, { t: c.currentTime + delay, gain, rate: note === null ? rate : 2 ** ((note - s.m) / 12), ...o }); if (x) x.src.onended = () => { p.disconnect(); f.disconnect(); }; }
  bar(i, { from = 53, key = null, ...o }) { const n = this.tone(i, from); this.play(key || (n > 88 ? 'glk' : 'bar'), { ...o, note: n }); }
  // whatever goes wrong with a sound, the picture goes on
  s(what, ...a) { try { this[what](...a); } catch (e) { if (!this.sick) console.warn('bells', e); this.sick = true; } }

  // what happened in this step: where marbles landed and how hard, where two met, how much is rolling
  hear(dt, P, box, asp, busy = 0) {
    this.t += dt; if (!this.live) return; this.gap -= dt; this.tick -= dt; const X = x => x / (asp / 2) * .8, high = y => clamp((box[3] - y) / (box[3] - box[1]), 0, 1);
    if (P.hits.length && this.gap <= 0) { let b = null; for (const h of P.hits) if (!b || h[2] > b[2]) b = h; const [x, y, v] = b; if (v > .42) { const k = clamp((v - .35) / 1.5, 0, 1); this.gap = (.115 - .07 * busy) * (.75 + .6 * Math.random()); this.bar(Math.round(high(y) * 13 + (Math.random() - .5) * 2.4), { gain: .05 + .34 * k ** 1.2, pan: X(x), far: .42, from: 50, ...(k < .25 ? { low: 2600 } : {}) }); if (k > .55) this.play('wood', { gain: .10 * k, pan: X(x), rate: 1.5 + .4 * Math.random(), far: .2 }); } else this.play('wood', { gain: .035 * v, pan: X(x), rate: 1.9, far: .1 }), this.gap = .03; }
    if (P.claps.length && this.tick <= 0) { const c = P.claps[Math.random() * P.claps.length | 0]; this.tick = (.15 - .09 * busy) * (.7 + .8 * Math.random()); this.play('rail', { gain: clamp(c[2] * .05, .01, .09), pan: X(c[0]), rate: 1.9 + .5 * Math.random(), dur: .05, fade: .05, high: 1800, far: .2 }); }
    let r = 0; for (let i = 0; i < P.n; i++) if (P.on[i] && P.rest[i]) r += Math.min(1, Math.abs(P.vx[i]) * 2.2); r = clamp(r / 46, 0, 1); this.v += (r - this.v) * Math.min(1, dt * 5); if (this.run) { const t = this.ac.currentTime, g = this.run.a.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.20 * this.v ** 1.3, t, .06); g.setTargetAtTime(0, t + .5, .12);   /* and if nobody comes back to say otherwise, it stops */ this.run.q.frequency.setTargetAtTime(240 + 900 * this.v, t, .08); this.run.n.playbackRate.setTargetAtTime(.8 + .5 * this.v, t, .08); }
  }
  // gravity lets go; while they turn, the flower sings; and everything comes down
  lift() { if (!this.live) return; this.play('tub', { note: this.tone(0, 60), gain: .34, far: .9 }); for (let i = 0; i < 9; i++) this.bar(i, { from: 53, gain: .07 + .012 * i, delay: .05 + i * .055, pan: (i / 8 - .5) * .9, far: .6 }); this.next = .9; this.j = 0; }
  sing(dt, f, hang) { if (!this.live) return; this.next -= dt; if (this.next > 0 || f > hang - .35) return; this.next = .148; const u = clamp((f - .9) / (hang - 1.3), 0, 1), j = this.j++, i = Math.floor(u * 6) + [0, 2, 4, 1, 3, 5, 2, 6][j % 8]; this.bar(i, { from: 60, gain: .07 + .16 * u, pan: Math.sin(j * .7) * .7, far: .7 }); if (j % 8 === 0) this.play('tub', { note: this.tone(0, 60), gain: .10 + .12 * u, far: .9, dur: 1.4, fade: .8 }); }
  fall() { if (!this.live) return; this.play('tub', { note: this.tone(0, 60), gain: .6, far: 1 }); this.play('tub', { note: this.tone(2, 60), gain: .34, far: 1, delay: .02 }); this.play('desk', { gain: .16, far: .6, delay: .03 }); try { this.e.ear?.score?.accent?.('mark', { i: 2, x: 0 }); } catch { /* not every score answers */ } }
  close() { const r = this.run; this.out?.gain.setTargetAtTime(0, this.ac.currentTime, .35); if (r) setTimeout(() => { try { r.n.stop(); this.out.disconnect(); } catch { /* gone already */ } }, 2600); this.run = this.b = this.ac = null; this.e = { ear: null, s: { ring: false } }; }
}
// a room of stone, quiet and about two and a half seconds long
const halls = new WeakMap(); function hall(ac) { let b = halls.get(ac); if (b) return b; const n = ac.sampleRate * 2.6 | 0; b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, k = .10 + .72 * Math.exp(-t * 2.1); l += ((Math.random() * 2 - 1) - l) * k; d[i] = l * Math.exp(-t * 2.5) * Math.min(1, t * 90) * .16; } } halls.set(ac, b); return b; }
