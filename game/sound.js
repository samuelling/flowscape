// Everything the game sounds like. The music is one of js/scores; the rest is recorded: knives, marble, liquid, cloth, stone (FilmCow Royalty Free Sound Effects Library, VSCO 2 CE), in a stone church modelled by Acoustic.
import { loadBank } from '../js/scores/bank.js'; import { open, SCORES } from '../js/scores/index.js';
export { SCORES };
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), HERE = new URL('./assets/foley', import.meta.url).href;

export class Sound {
  constructor({ score = 'chamber', seed = 1, volume = .9, music = .8 } = {}) { Object.assign(this, { id: score, seed, on: true, volume, music, cue: null, wanted: null, v: 0, scores: [...SCORES, { id: 'none', name: 'No music', line: 'Blades, marble and breath.' }] }); }
  // the context must be made inside a tap
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
    if (!this.ctx) {
      const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }), G = v => { const g = ctx.createGain(); g.gain.value = v; return g; }; this.out = G(this.on ? this.volume : 0); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .1; this.out.connect(lim).connect(ctx.destination);
      this.mus = G(this.music); this.duck = G(1); this.mus.connect(this.duck).connect(this.out); this.fx = G(1); this.fx.connect(this.out); this.send = G(1); this.hall = ctx.createConvolver(); this.send.connect(this.hall); this.back = G(.55); this.hall.connect(this.back).connect(this.out);
      this.ready = loadBank(ctx, HERE).then(b => { this.b = b; this.hall.buffer = b.cut(b.map.ir_church[0]); this.beds(); }).catch(e => console.warn('foley', e)); if (this.id !== 'none') this.choose(this.id);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return this.ready;
  }
  async choose(id) {
    this.id = id; const tk = this.tk = (this.tk || 0) + 1; if (!this.ctx) return; const old = this.score; this.score = null; old?.close(); if (id === 'none') return;
    try { const s = await open(id, this.ctx, this.mus, { seed: this.seed }); if (tk !== this.tk) return s.close(); this.score = s; if (this.lv) s.level?.(this.lv); if (this.cue) s.scene(...this.cue); } catch (e) { console.warn('score', id, e); if (id !== 'chamber' && tk === this.tk) return this.choose('chamber'); }
  }
  toggle() { this.on = !this.on; if (this.ctx) this.out.gain.setTargetAtTime(this.on ? this.volume : 0, this.ctx.currentTime, .05); return this.on; }
  // one recorded sound; `far` is how much of it goes to the church
  hit(key, { gain = 1, pan = 0, rate = 1, vary = .06, far = .35, delay = 0, ...o } = {}) {
    if (!this.b) return; const s = this.b.pick(key); if (!s) return; const c = this.ctx, t = c.currentTime + delay, p = c.createStereoPanner(), f = c.createGain(); p.pan.value = clamp(pan * .8, -1, 1); f.gain.value = far; p.connect(this.fx); p.connect(f).connect(this.send); const x = this.b.play(c, p, s, { t, gain: gain * R(.86, 1.1), rate: rate * (1 + R(-vary, vary)), ...o }); if (x) x.src.onended = () => { p.disconnect(); f.disconnect(); }; return x;
  }
  beds() {
    const c = this.ctx, mk = (key, g, type, f) => { const s = this.b.map[key][0], n = c.createBufferSource(), a = c.createGain(), q = c.createBiquadFilter(), p = c.createStereoPanner(); n.buffer = this.b.cut(s); n.loop = true; q.type = type; q.frequency.value = f; q.Q.value = .5; a.gain.value = g; n.connect(q).connect(a).connect(p); p.connect(this.fx); const w = c.createGain(); w.gain.value = .3; p.connect(w).connect(this.send); n.start(0, Math.random() * s.d); return { n, a, q, p }; };
    this.room = mk('room', 0, 'highpass', 260); this.room.a.gain.setTargetAtTime(.8, c.currentTime, 2); this.ice = mk('skate', 0, 'bandpass', 2600); this.steel = mk('steelrun', 0, 'highpass', 1500);
  }
  // the game says what happened; this decides what that sounds like
  s(name, ...a) { try { this[name + '_']?.(...a); } catch (e) { console.warn('sound', name, e); } }
  acc(kind, o) { this.score?.accent(kind, o); }
  dip(to, t, back) { const g = this.duck?.gain, n = this.ctx?.currentTime; if (!g) return; g.cancelScheduledValues(n); g.setTargetAtTime(to, n, .03); g.setTargetAtTime(1, n + t, back); }
  wake_() { this.unlock(); this.ready?.then(() => { this.hit('boom', { gain: .8, far: .5 }); this.hit('cloth', { gain: 1, far: .5, delay: .1 }); }); }
  scene_(name, k = 0, n = 0) { this.cue = [name, k]; this.score?.scene(name, k); if (name === 'bloom') this.hit('flag', { gain: .8, far: .6 }); if (name === 'end') this.hit('boom', { gain: .6 }); if (name === 'off') { const c = this.ctx; if (c) { this.out.gain.setTargetAtTime(0, c.currentTime, .3); const s = this.score; this.score = null; this.tk = (this.tk || 0) + 1; s?.close(); setTimeout(() => c.close().catch(() => {}), 2500); this.ctx = this.b = null; } } }
  level_(o) { this.lv = o; this.score?.level?.(o); }
  grind_(x) { this.hit('grind', { gain: .9, pan: x, rate: .72, low: 1400, far: .8, dur: 1.1, fade: .5, attack: .08 }); this.hit('drop', { gain: .5, pan: x, rate: .7, far: .8, delay: .95 }); }
  rise_(n) { if (n) { this.hit('paper', { gain: 1, rate: .7, far: .5, delay: .3 }); this.hit('paper', { gain: .8, rate: .55, far: .5, delay: .8 }); this.hit('snip', { gain: .4, far: .4, delay: 1.1 }); } this.hit('boom', { gain: .55, rate: .8, far: .5 }); }
  eye_() { this.hit('grind', { gain: 1, rate: .45, low: 900, far: .9 }); this.hit('flesh', { gain: 1.1, rate: .6, far: .5, delay: .7 }); this.hit('boom', { gain: 1, rate: .7, delay: .2 }); }
  mercy_() { this.hit('ding', { gain: .6, far: .8 }); this.hit('paper', { gain: .5, far: .5 }); this.acc('mercy'); }
  no_() { this.hit('tap', { gain: .5, rate: .6, low: 900 }); }
  rewind_() { this.hit('back', { gain: .8, far: .5 }); this.hit('cloth', { gain: .5, far: .3 }); }
  hint_() { this.hit('ding', { gain: .4, far: .8 }); this.acc('hint'); }
  take_() { this.hit('tap', { gain: .45, rate: 1.3, far: .25 }); this.hit('ring', { gain: .22, rate: 1.25, far: .4 }); }
  drop_() { this.hit('cloth', { gain: .7, far: .2 }); }
  gasp_() { this.hit('swish', { gain: .35, rate: .7, low: 1800, far: .2 }); }
  clang_(x = 0, v = 1) { this.hit('clang', { gain: .85 * v, pan: x, far: .6 }); this.hit('tap', { gain: .5 * v, pan: x, rate: .7 }); }
  touch_(x) { this.acc('lily', { x, i: 0 }); this.hit('paper', { gain: .3, pan: x, rate: 1.3 }); }
  mark_(n, x) { this.acc('mark', { i: n - 1, x }); this.hit('tap', { gain: .3, pan: x, rate: 1.5 }); this.hit('flick', { gain: .5, pan: x, dur: .14, from: R(0, 1.6), far: .1 }); }
  draw_(d, x) { this.score?.line?.(d); const c = this.ctx; if (!c || !this.b) return; if ((this.dl = (this.dl || 0) + d) > .5) { this.dl = 0; this.hit('tap', { gain: .10, pan: x, rate: R(1.6, 2.2), far: .15, high: 1800 }); } }
  go_() { this.hit('ring', { gain: .7, far: .5 }); this.hit('woosh', { gain: .7, far: .3 }); this.hit('flag', { gain: .5, far: .3, delay: .05 }); }
  skate_(v, x = 0) { this.score?.skate(v, x); const c = this.ctx, I = this.ice; if (!I) return; if (!v && !this.v) return; this.v = v; const t = c.currentTime, k = clamp(v, 0, 1.2); I.a.gain.setTargetAtTime(.9 * k ** 1.4, t, v ? .04 : .07); I.n.playbackRate.setTargetAtTime(.7 + .55 * k, t, .06); I.q.frequency.setTargetAtTime(1500 + 3200 * k, t, .06); I.p.pan.setTargetAtTime(clamp(x * .8, -1, 1), t, .05); this.steel.a.gain.setTargetAtTime(.32 * k ** 2, t, v ? .05 : .08); this.steel.n.playbackRate.setTargetAtTime(.8 + .5 * k, t, .06); this.steel.p.pan.setTargetAtTime(clamp(x * .8, -1, 1), t, .05); }
  land_(x, v = .5) { this.hit('tap', { gain: .5 + .5 * v, pan: x, rate: .9, far: .4 }); this.hit('drop', { gain: .25 + .5 * v, pan: x, rate: .8, low: 700 }); this.hit('cloth', { gain: .6, pan: x }); this.acc('land', { x }); }
  leap_(x, v = .5) { this.hit('woosh', { gain: .45 + .4 * v, pan: x, far: .35 }); this.hit('flag', { gain: .5, pan: x }); }
  // a cut, in the order it happens: air, steel, marble, what is inside, what it does to the floor
  cut_(nth, x, angle, last) {
    const far = last ? .8 : .45; this.hit('swish', { gain: 1, pan: x, rate: 1.15, far: .25 }); this.hit('ring', { gain: .75, pan: x, rate: 1 + nth * .05, far: .8, delay: .015 }); this.hit('stab', { gain: 1.1, pan: x, far: .25, delay: .03 }); this.hit('statue', { gain: last ? 1.15 : .95, pan: x, rate: last ? .8 : R(.92, 1.08), far, delay: .05 }); this.hit('flesh', { gain: .85, pan: x, rate: R(.85, 1.1), far: .25, delay: .09, dur: .7, fade: .2 }); this.hit('splat', { gain: .95, pan: x * .8, far: .3, delay: R(.3, .42) }); this.hit('splat', { gain: .6, pan: x * 1.1, rate: 1.2, far: .3, delay: R(.5, .75) }); if (last) { this.hit('flick', { gain: 1, pan: x, far: .4, delay: .7 }); this.dip(.5, .5, .5); } this.acc('cut', { i: nth - 1, last, x });
  }
  eyecut_(n) { this.hit('swish', { gain: 1, far: .3 }); this.hit('stab', { gain: 1.2, rate: .7, delay: .03 }); this.hit('flesh', { gain: 1.3, rate: .55, far: .5, delay: .05 }); this.hit('splat', { gain: 1.1, rate: .75, far: .4, delay: .25 }); this.hit('splat', { gain: .8, rate: .9, delay: .5 }); this.hit('boom', { gain: .9, rate: .7 }); this.acc('cut', { i: n - 1, last: n >= 3 }); }
  stone_(x) { this.hit('drop', { gain: R(.35, .8), pan: x, rate: R(.8, 1.3), far: .5 }); if (Math.random() < .4) this.hit('china', { gain: .4, pan: x, rate: .8, far: .5, delay: .03 }); }
  turn_(x) { this.hit('grind', { gain: .55, pan: x, rate: R(.8, .95), low: 1700, far: .7, dur: .45, fade: .2, attack: .03 }); }
  seen_() { this.hit('steel', { gain: .8, far: .9 }); this.hit('boom', { gain: 1.1, rate: .9 }); this.acc('seen'); }
  crack_(n) { this.hit('china', { gain: 1, far: .5 }); this.hit('clink', { gain: .7, rate: .9, far: .6, delay: .04 }); this.hit('statue', { gain: .5, rate: 1.5, far: .5, delay: .03 }); }
  bloom_(i, x) { this.hit('paper', { gain: .5, pan: x, rate: R(1, 1.3), far: .4 }); this.acc('lily', { i, x }); }
  shatter_() { for (let i = 0; i < 3; i++) this.hit('statue', { gain: 1 - i * .2, rate: 1.1 - i * .18, pan: (i - 1) * .5, far: .8, delay: i * .07 }); for (let i = 0; i < 7; i++) this.hit(i % 2 ? 'china' : 'clink', { gain: .6 - i * .06, pan: R(-.8, .8), rate: R(.8, 1.4), far: .6, delay: .25 + i * R(.08, .16) }); this.acc('shatter'); this.dip(.3, 1.2, .8); }
}
