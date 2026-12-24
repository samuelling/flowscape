// The course is an instrument. Every bar of light is a bar of a marimba, high ones high up on the wall, and whoever rolls over them plays them; on a real edge one hears the rolling itself. Everything that has a note takes it from the chord the score is playing.
import { Band } from '../js/tones.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), RUN = [0, 2, 1, 3, 2, 4, 3, 1], ROLL = new URL('./roll.mp3', import.meta.url).href, VOICES = 3;
export class Rattle extends Band {
  constructor(o) { super(o); this.next = new Map(); this.busy = 0; this.V = null; }
  unlock() { const r = super.unlock(), c = this.ctx; if (c && this.rc !== c) { this.rc = c; this.V = null; fetch(ROLL).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { if (this.rc === c) this.V = Array.from({ length: VOICES }, (_, i) => { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); n.buffer = b; n.loop = true; n.loopStart = .15; n.loopEnd = 2.15; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; n.connect(f).connect(g).connect(p); p.connect(this.fx); const s = c.createGain(); s.gain.value = .25; p.connect(s).connect(this.send); n.start(0, .15 + i * .6); return { n, f, g, p, v: 0 }; }); }).catch(e => console.warn('roll', e)); } return r; }
  // rolling on what is really there: the nearest to a hand first
  air(W, asp, dt) {
    this.busy = Math.max(0, this.busy - dt * 15); if (!this.V || !this.ctx) return; const L = W ? W.M.filter(m => m.air < .04 && !m.ride && m.on >= 0).map(m => ({ m, real: this.real_(W, m), v: Math.hypot(m.vx, m.vy) })).filter(q => q.v > .08).sort((a, b) => (b.m.slot >= 0) - (a.m.slot >= 0) || b.v - a.v) : [], t = this.ctx.currentTime;
    this.V.forEach((V, i) => { const q = L[i], g = q ? clamp(q.v * .75) ** 1.4 * (q.real ? .62 : .10) * (q.m.slot >= 0 ? 1 : .45) * (W.state === 'lobby' && !W.men.size ? .4 : 1) : 0; if (Math.abs(g - V.v) > .004 || q) { V.v = g; V.g.gain.setTargetAtTime(g, t, .035); if (q) { V.n.playbackRate.setTargetAtTime(.62 + q.v * .75, t, .05); V.f.frequency.setTargetAtTime(500 + 2400 * clamp(q.v / 1.6), t, .05); V.p.pan.setTargetAtTime(clamp(q.m.x / (asp / 2), -1, 1) * .8, t, .05); } } });
  }
  real_(W, m) { const c = W.course, p = c?.P[m.on]; if (!p?.real) return false; return !!p.real[c.seg(p, W.along(p, m.x))]; }
  // one bar. Many marbles make many notes, so each has to wait a little for its next one, and nobody fills up what all have together
  bar(e, W, asp, k) { const t = this.ctx.currentTime, m = e.m, mine = m.slot >= 0, gap = mine ? .085 : .15; if (e.real || e.v < .12 || t < (this.next.get(m.id) || 0) || this.busy > (mine ? 3.2 : 1.6)) return; this.next.set(m.id, t + gap * R(.9, 1.15)); this.busy += 1; const up = Math.round((.5 - e.y) * 7), i = up + RUN[(e.b + e.p.i * 3) % 8]; this.ring('mar', Math.max(0, i), { from: 50, gain: (mine ? .20 : .10) * clamp(.35 + e.v * .55) * k, pan: e.x / (asp / 2), far: .5 }); }
  hear(ev, W, asp) {
    if (!this.T || !this.ctx) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1), idle = W.state === 'lobby' && !W.men.size ? .4 : 1; for (const e of ev) { const p = X(e.x), mine = e.m ? e.m.slot >= 0 : false, k = (mine ? 1 : .5) * idle; switch (e.k) {
      case 'bar': this.bar(e, W, asp, idle); break;
      case 'course': if (idle === 1 || !this.said) { this.said = true; for (let i = 0; i < 18; i++) this.ring('mar', Math.max(0, 9 - Math.floor(i * .5) + RUN[i % 8]), { from: 50, gain: .07 * idle, delay: .15 + i * .072, pan: Math.sin(i * .8) * .7, far: .8 }); } break;
      case 'join': this.ring('kal', 2, { from: 58, gain: .26, far: .5 }); this.ring('kal', 4, { from: 58, gain: .22, far: .5, delay: .09 }); break; case 'drop': if (e.m.slot >= 0) this.hit('clink', { gain: .22, rate: 1.9, far: .4 }); break;
      case 'grid': this.scene_('plan', Math.min(6, e.n)); this.arp('kal', 0, 5, .09, { from: 58, gain: .14, far: .6, wide: 1 }); break;
      case 'count': this.ring('kal', 0, { from: 62, gain: .34, far: .6 }); this.real('tab', { gain: .16, rate: 1.1, len: .3, fade: .2 }); break;
      case 'go': this.scene_('dance', Math.min(8, W.n)); this.real('frame', { gain: .42, far: .7 }); for (let i = 0; i < 3; i++) this.ring('kal', i * 2, { from: 62, gain: .24, far: .7 }); this.arp('mar', 9, 10, .035, { from: 48, gain: .20, wide: 1.4 }, -1); break;
      case 'clack': if (this.ok('clack', .035)) { const v = clamp(e.v), q = (e.a.slot >= 0 || e.b.slot >= 0 ? 1 : .5) * idle; this.hit('clink', { gain: (.10 + .42 * v) * q, pan: p, rate: R(1.8, 2.3) - .4 * v, far: .35, dur: .25, fade: .12 }); if (v > .5) this.real('slit', { gain: .10 * v * q, rate: R(1.5, 1.9), pan: p, len: .2, fade: .1 }); } break;
      case 'land': if (e.v > .42 && this.ok('land' + e.m.id, .09)) this.real('tab', { gain: clamp(e.v * .16, .03, .16) * k, rate: R(.9, 1.25), pan: p, far: .4, len: .25, fade: .15 }); break;
      case 'knock': if (this.ok('knock', .06)) { this.real('slit', { gain: clamp(e.v * .32, .08, .34) * k, rate: R(.75, 1), pan: p, far: .6 }); this.ring('bal', 2, { from: 60, gain: .16 * k, pan: p, far: .7 }); } break;
      case 'hop': this.ring('kal', 3, { from: 70, gain: .13 * k, pan: p, far: .4 }); break; case 'slam': this.hit('swish', { gain: .20 * k, pan: p, rate: 1.25, far: .3 }); break;
      case 'shock': this.real('frame', { gain: .34 * k, rate: 1.2, pan: p, far: .5, len: .8, fade: .4 }); this.real('slit', { gain: .20 * k, rate: .8, pan: p, far: .5 }); break;
      case 'glass': this.hit('china', { gain: .30 * k, pan: p, rate: 1.7, far: .7 }); this.hit('clink', { gain: .22 * k, pan: p, rate: 1.5, far: .7, delay: .05 }); this.arp('gls', 7, 5, .07, { from: 75, gain: .07 * k, pan: p, far: .9, len: .9, fade: .5 }, -1); break; case 'mend': this.ring('gls', 3, { from: 75, gain: .018, pan: X(W.course.on(e.g.p, e.g.a)[0]), far: .9, attack: .4, len: 1, fade: .6 }); break;
      case 'bell': this.ring('hch', 1 + (e.b.i % 4), { from: 76, gain: .19 * k, pan: p, far: .7 }); this.hit('ding', { gain: .10 * k, pan: p, rate: 1.7, far: .6 }); break;
      case 'boost': this.arp('bal', 0, 5, .028, { from: 60, gain: .12 * k, pan: p, far: .5, len: .5, fade: .3 }); break;
      case 'loop': this.arp('gls', 0, 4, .10, { from: 74, gain: .055 * k, pan: p, far: .8, len: .8, fade: .5 }); this.hit('swish', { gain: .12 * k, pan: p, rate: 1.1, far: .5 }); break;
      case 'lap': case 'lift': this.arp('kal', 0, 6, .075, { from: 56, gain: .13 * k, pan: p, far: .6 }); if (e.last && !this.lastly) { this.lastly = true; this.arp('hch', 0, 5, .12, { from: 66, gain: .15, far: .9, wide: 1.2 }); this.scene_('dance', Math.min(8, W.n + 2)); } break;
      case 'out': if (this.ok('out', .05)) this.hit('clink', { gain: .08 * k, pan: p, rate: 2.4, far: .3, dur: .15, fade: .1 }); break; case 'pass': if (mine && e.place === 1 && this.ok('lead', 1.2)) this.ring('kal', 5, { from: 64, gain: .15, far: .6 }); break;
      case 'finish': if (e.place === 1) { this.real('frame', { gain: .45, rate: .8, far: .7 }); this.real('tree', { gain: .13, far: .8 }); for (let i = 0; i < 12; i++) this.ring(i % 2 ? 'mar' : 'harp', i, { from: 50, gain: .20 - .007 * i, delay: i * .058, pan: Math.sin(i * .9) * .7, far: .7 }); } else this.arp('kal', 0, 4, .07, { from: 58, gain: .16 * k, pan: p, far: .6 }); break;
      case 'board': this.lastly = false; this.scene_('rest'); break; case 'cup': this.lastly = false; this.scene_('bloom', W.n); this.real('tree', { gain: .15, far: .8 }); for (const [i, d] of [[0, 0], [2, .10], [4, .22]]) this.ring('bow', i, { from: 57, gain: .12, delay: .1 + d, pan: (i - 2) * .3, far: .7 }); for (let i = 0; i < 16; i++) this.ring('harp', i, { from: 48, gain: .15 - .004 * i, delay: .2 + i * .085, pan: Math.sin(i) * .7, far: .8 }); break;
      case 'puff': this.hit('swish', { gain: .10 * k, pan: p, rate: 1.5, far: .4 }); break;
    } }
  }
}
export const MUSIC = .76;
