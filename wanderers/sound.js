// Small feet on wood and stone, recorded, and a note of the chord for everybody who gets home, each a step higher.
import { Noise } from '../kessler/sound.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Steps extends Noise {
  constructor(o) { super(o); this.foot = 0; }
  air(W, asp, dt) { if (!this.b || !W) return; const L = W.W.filter(w => w.st === 'walk' || w.st === 'climb'); if (!L.length) return; this.foot -= dt * Math.min(7, 1.6 + L.length * .7); if (this.foot > 0) return; this.foot = R(.7, 1.2); const w = L[Math.random() * L.length | 0]; this.hit('tap', { gain: .055, pan: w.x / (asp / 2), rate: (w.on || w.st === 'climb' ? 1.25 : 1.9) * R(.9, 1.12), dur: .07, fade: .05, far: .30, low: 3800 }); }
  hear(ev, W, asp, G) {
    if (!this.b) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1); for (const e of ev) { const p = X(e.x); switch (e.k) {
      case 'level': this.scene_('plan', Math.min(8, G.k)); this.note(0, 60, .04, 1.6, 0, 'sine'); this.note(2, 60, .03, 1.6, .2, 'sine'); break;
      case 'go': this.scene_('dance', Math.min(8, G.k + 1)); this.hit('back', { gain: .3, rate: .8, far: .7 }); break;
      case 'out': this.hit('cloth', { gain: .10, pan: p, rate: 1.6, far: .4, dur: .3, fade: .2 }); break;
      case 'put': { const f = { bridge: ['paper', 1.3], ladder: ['snip', .9], umbrella: ['flag', 1.7], turn: ['tap', .8] }[e.of]; this.hit(f[0], { gain: .34, pan: p, rate: f[1], far: .3, dur: .5, fade: .3 }); this.hit('tap', { gain: .30, pan: p, rate: .75, far: .3 }); this.note(e.of.length % 5, 67, .035, .5, p, 'sine'); break; }
      case 'back': this.hit('back', { gain: .22, pan: p, rate: 1.5, far: .2 }); break; case 'pick': this.hit('tap', { gain: .14, rate: 2, far: .1 }); break; case 'no': this.hit('tap', { gain: .2, rate: .6, low: 900 }); break;
      case 'climb': if (this.ok('climb', .3)) this.hit('snip', { gain: .06, pan: p, rate: .8, far: .3 }); break; case 'float': this.hit('flag', { gain: .16, pan: p, rate: 1.5, far: .4, dur: .5, fade: .35 }); break;
      case 'land': if (!e.soft && e.v > .3 && this.ok('land', .06)) this.hit('drop', { gain: .10, pan: p, rate: 1.7, low: 1800, far: .25 }); break;
      case 'home': this.note(e.n, 67, .055, 1.3, p, 'sine'); this.hit('ding', { gain: .12, pan: p, rate: 1.2 + .05 * (e.n % 8), far: .8 }); break;
      case 'lost': this.hit('china', { gain: .16, pan: p, rate: 1.5, far: .6 }); this.note(0, 50, .045, 1.4, p, 'sine'); if (e.how === 'water') this.hit('splat', { gain: .2, pan: p, rate: .8, low: 1400, far: .5 }); break;
      case 'lit': this.note(3, 79, .022, .8, p, 'sine'); break;
      case 'win': for (let i = 0; i < 5 + e.stars; i++) setTimeout(() => this.ctx && this.note(i, 67, .050, 1.5, -.6 + i * .17, 'sine'), i * 110); this.hit('boom', { gain: .3, rate: 1.1, far: .7 }); this.scene_('bloom', G.k + 1); break;
      case 'end': if (!e.won) { this.scene_('end', 0); this.note(1, 52, .05, 2.4, 0, 'sine'); } break;
    } }
  }
}
export const MUSIC = .55;
