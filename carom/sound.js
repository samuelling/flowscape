// What the machine sounds like: struck metal bars and bells, coils, wood, rubber and steel, all recorded (VCSL and FilmCow). The bars are always hit on notes of the chord the score is playing,
// so a good ball is part of the music: every thing on the wall has a run of its own, and climbs it as its bulbs come on.
import { Sound } from '../game/sound.js';
import { loadBank } from '../js/scores/bank.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), HERE = new URL('./assets/table', import.meta.url).href;
export class Chimes extends Sound {
  constructor(o) { super(o); this.last = {}; this.v0 = 0; }
  unlock() { const first = !this.ctx, r = super.unlock(); if (first && this.ctx) loadBank(this.ctx, HERE).then(b => { this.m = b; this.bed(); }).catch(e => console.warn('table', e)); return r; }
  bed() { const c = this.ctx, s = this.m.map.roll[0], n = c.createBufferSource(), a = c.createGain(), q = c.createBiquadFilter(), p = c.createStereoPanner(); n.buffer = this.m.cut(s); n.loop = true; q.type = 'lowpass'; q.frequency.value = 500; q.Q.value = .3; a.gain.value = 0; n.connect(q).connect(a).connect(p).connect(this.fx); n.start(0, Math.random() * s.d); this.run = { n, a, q, p }; }
  // a steel ball on wood: lower and quieter when it is slow
  roll(v, x = 0) { const r = this.run, c = this.ctx; if (!r || !c || (Math.abs(v - this.v0) < .015 && v)) return; if (!v && !this.v0) return; this.v0 = v; const t = c.currentTime; r.a.gain.setTargetAtTime(.75 * v ** 1.2, t, v ? .03 : .06); r.n.playbackRate.setTargetAtTime(.75 + 1.0 * v, t, .05); r.q.frequency.setTargetAtTime(260 + 3600 * v * v, t, .05); r.p.pan.setTargetAtTime(clamp(x * .8, -1, 1), t, .04); }
  ok(k, gap) { const t = this.ctx?.currentTime ?? 0; if (t - (this.last[k] ?? -9) < gap) return false; this.last[k] = t; return true; }
  // one recorded sound of the machine's
  m_(key, { gain = 1, pan = 0, rate = 1, vary = .04, far = .18, delay = 0, note = null, ...o } = {}) { const b = this.m, c = this.ctx; if (!b || !c) return; const s = note === null ? b.pick(key) : b.near(key, note); if (!s) return; const p = c.createStereoPanner(), f = c.createGain(); p.pan.value = clamp(pan * .8, -1, 1); f.gain.value = far; p.connect(this.fx); p.connect(f).connect(this.send); const x = b.play(c, p, s, { t: c.currentTime + delay, gain: gain * R(.9, 1.08), rate: note === null ? rate * (1 + R(-vary, vary)) : 2 ** ((note - s.m) / 12), ...o }); if (x) x.src.onended = () => { p.disconnect(); f.disconnect(); }; }
  // a bar, on the i-th note of the chord from here up
  bar(i, { from = 72, key = null, ...o } = {}) { const S = this.score, n = S?.tone ? S.tone(i, from) : from + [0, 3, 7, 10, 12, 15, 19, 22, 24][i % 9]; this.m_(key || (n > 90 ? 'glk' : 'bar'), { far: .30, ...o, note: n }); }
  climb(n, gap, { down = false, ...o } = {}) { for (let i = 0; i < n; i++) this.bar(down ? n - 1 - i : i, { ...o, gain: (o.gain || .5) * (.8 + .3 * i / n), delay: (o.delay || 0) + i * gap }); }
  laid_() { this.m_('wheel', { gain: .7 }); this.m_('coil', { gain: .6, delay: .25 }); }
  hear(ev, W, asp) {
    if (!this.m) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1); for (const e of ev) { const p = X(e.x); switch (e.k) {
      case 'flip': if (e.on) { this.m_('coil', { gain: .42, pan: p, rate: R(.94, 1.04) }); this.m_('thump', { gain: .30, pan: p, rate: 1.25, dur: .10, fade: .06, far: .05 }); } else this.m_('fall', { gain: .30, pan: p, rate: .8 }); break;
      case 'bat': if (e.live) this.m_('wood', { gain: clamp(.24 + e.v * .16, .2, .6), pan: p, rate: 1.25, far: .1 }); else if (e.v > .2 && this.ok('bat', .05)) this.m_('wood', { gain: clamp(e.v * .35, .06, .5), pan: p, rate: 1.05, far: .1 }); break;
      case 'knock': if (e.v > .2 && this.ok('knock', .04)) { this.m_('wood', { gain: clamp(e.v * .32, .05, .5), pan: p, rate: R(1.1, 1.5), far: .12 }); if (e.v > .7) this.m_('rail', { gain: clamp((e.v - .5) * .22, .03, .24), pan: p, rate: R(1.1, 1.4), dur: .22, fade: .2, far: .25 }); } break;
      case 'clack': if (e.v > .1 && this.ok('clack', .04)) this.m_('rail', { gain: clamp(e.v * .35, .06, .5), pan: p, rate: 1.9, dur: .06, fade: .05, high: 1400, far: .15 }); break;
      case 'hop': this.m_('coil', { gain: .3, pan: p, rate: 1.2 }); break;
      case 'hit': if (this.ok('hit', .03)) this.m_('bat', { gain: clamp(.16 + e.v * .22, .12, .5), pan: p, rate: R(1.25, 1.5), far: .15 }); break;
      case 'bulbs': { const i = Math.round(e.part * 6) + (e.id % 3); this.bar(i, { gain: .98, pan: p, from: 60 }); if (e.n > 3) this.bar(i + 2, { gain: .55, pan: p, from: 60, delay: .06 }); break; }
      case 'tick': if (this.ok('tick', .045)) this.bar(Math.round(e.part * 10), { gain: .42, pan: p, from: 76, dur: .35, fade: .2 }); break;
      case 'pop': this.m_('clack', { gain: .75, pan: p, rate: R(1.15, 1.3), far: .12 }); this.m_('thump', { gain: .35, pan: p, rate: 1.5, dur: .08, fade: .05 }); this.bar([0, 2, 1, 3][(this.pn = (this.pn || 0) + 1) % 4], { gain: .62, pan: p, from: 84, dur: .5, fade: .3 }); break;
      case 'sling': this.m_('twang', { gain: .55, pan: p, rate: 1.3, far: .12 }); this.m_('clack', { gain: .6, pan: p, rate: 1.35 }); this.bar(e.i * 2, { gain: .30, pan: p, from: 67, dur: .4, fade: .25 }); break;
      case 'letter': this.bar(e.i, { gain: .85, pan: p, from: 79, key: 'glk' }); this.m_('fall', { gain: .4, pan: p }); break;
      case 'word': this.climb(6, .07, { gain: .8, from: 79, key: 'glk' }); this.m_('desk', { gain: .55, far: .4, delay: .42 }); this.acc('mark', { i: 3, x: 0 }); break;
      case 'rung': this.bar(e.n, { gain: .85, pan: p, from: 64 }); break;
      case 'ladder': this.climb(9, .055, { gain: .5, from: 64 }); this.m_('desk', { gain: .5, far: .4, delay: .5 }); this.acc('hint'); break;
      case 'chain': this.climb(3, .06, { gain: .6, from: 76, pan: p }); break;
      case 'hot': this.bar(2, { gain: .4, pan: p, from: 84, key: 'glk' }); this.bar(4, { gain: .4, pan: p, from: 84, key: 'glk', delay: .10 }); break;
      case 'ride': this.m_('rail', { gain: .22, pan: p, rate: .8, far: .5 }); this.acc('hint', { x: p }); break;
      case 'off': this.m_('twang', { gain: .35, pan: p, rate: 1.6 }); break;
      case 'done': this.climb(7, .06, { gain: .52, from: 60, pan: p * .6 }); this.bar(0, { key: 'tub', from: 60, gain: .85, far: .7, delay: .10, pan: p * .5 }); this.hit('boom', { gain: .45, rate: 1.1, far: .4, dur: 2.5, fade: 1.4 }); this.acc('cut', { i: (e.nth || 1) - 1, x: p }); break;
      case 'multi': for (let i = 0; i < 3; i++) this.m_('desk', { gain: .5, rate: 1.06, delay: i * .19, dur: i < 2 ? .16 : 0, fade: .06, far: .35 }); this.acc('mark', { i: 2 }); break;
      case 'more': this.m_('wheel', { gain: .45, rate: 1.2 }); break;
      case 'blaze': for (let r = 0; r < 3; r++) this.climb(9, .05, { gain: .40, from: 60 + r * 7, delay: r * .42 }); this.bar(0, { key: 'tub', from: 60, gain: 1, far: .8 }); this.bar(2, { key: 'tub', from: 60, gain: .8, far: .8, delay: .5 }); this.hit('boom', { gain: .7, rate: .8, far: .7 }); this.acc('shatter'); this.scene_('bloom', W.level); break;
      case 'drain': if (!W.save || W.save <= 0) { this.m_('wood', { gain: .5, pan: p, rate: .7 }); this.m_('roll', { gain: .5, rate: .8, dur: .5, fade: .4, low: 700, delay: .05 }); } break;
      case 'lost': this.climb(4, .16, { gain: .42, from: 55, down: true, delay: .3 }); this.dip(.55, .9, .8); break;
      case 'again': this.m_('desk', { gain: .4, rate: 1.3, dur: .3, fade: .2 }); break;
      case 'serve': this.m_('wheel', { gain: .26, rate: 1.1, dur: .4, fade: .15 }); if (!e.again) this.scene_('dance', W.level); break;
      case 'fire': this.m_('twang', { gain: .34, rate: 1.0 }); this.m_('coil', { gain: .26, rate: .9 }); break;
      case 'nudge': this.m_('bat', { gain: .48, rate: .55, low: 900, far: .2 }); this.m_('rail', { gain: .12, rate: .7, far: .3 }); break;
      case 'tilt': this.m_('crack', { gain: 1, far: .5 }); this.hit('grind', { gain: .7, rate: .6, low: 1200 }); this.climb(4, .13, { gain: .4, from: 48, down: true, delay: .2 }); this.dip(.15, 1.6, 1.2); break;
      case 'deal': this.climb(8, .09, { gain: .5, from: 64 }); this.m_('wheel', { gain: .6, delay: .5 }); this.m_('wheel', { gain: .6, delay: 1.1, rate: .9 }); this.m_('crack', { gain: .7, delay: .8, far: .4 }); this.scene_('plan', 1); break;
      case 'begin': this.m_('crack', { gain: .6, far: .4 }); this.m_('wheel', { gain: .6, delay: .1 }); this.climb(5, .09, { gain: .45, from: 64, delay: .3 }); this.scene_('dance', 1); break;
      case 'turn': this.bar(0, { gain: .5, from: 72 }); this.bar(2, { gain: .5, from: 72, delay: .14 }); break;
      case 'join': this.bar(e.slot, { gain: .55, from: 76, key: 'glk' }); this.bar(e.slot + 2, { gain: .55, from: 76, key: 'glk', delay: .12 }); this.m_('coil', { gain: .4 }); break;
      case 'leave': this.m_('fall', { gain: .5 }); break;
      case 'over': this.climb(6, .20, { gain: .45, from: 52, down: true, delay: .2 }); this.bar(0, { key: 'tub', from: 60, gain: .6, far: .8, delay: 1.5 }); this.roll(0); this.scene_('end', 0); break;
    } }
  }
}
