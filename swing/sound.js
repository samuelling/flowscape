// Cloth in the air, a hand on a silk, and a small bell for every hoop. Everything that rings takes its note from the chord that is playing, a step higher for each hoop in a row.
import { Noise } from '../kessler/sound.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Silk extends Noise {
  constructor(o) { super(o); this.rush = 0; this.feet = 0; }
  // the air she moves through: a breath at the lowest point of every swing, louder the faster she is
  air(F, asp, dt, k = 1) {
    if (!this.b || !F) return; const v = Math.hypot(F.vx, F.vy), p = clamp(F.x / (asp / 2), -1, 1); this.rush -= dt; if (F.st === 'hang' && F.h) { const low = Math.abs(F.x - F.h.x) < .05 && F.y > F.h.y; if (low && !this.under && this.rush < 0 && v > .4) { this.rush = .28; this.hit('swish', { gain: clamp((v - .3) * .34, .04, .30) * k, pan: p, rate: R(.62, .78), far: .45, dur: .7, fade: .4, low: 5200 }); } this.under = low; } else this.under = false;
    if (F.st === 'run') { this.feet -= dt; if (this.feet < 0) { this.feet = .12; this.hit('tap', { gain: .10 * k, pan: p, rate: R(1.7, 2.1), dur: .07, fade: .05, far: .3, low: 3600 }); } }
  }
  hear(ev, F, asp, G) {
    if (!this.b) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1); for (const e of ev) { const p = X(e.x), q = e.demo ? .32 : 1; switch (e.k) {
      case 'act': if (G.state === 'fly') this.scene_('plan', Math.min(8, G.k)); break;
      case 'go': this.scene_('dance', Math.min(8, G.k + 1)); break;
      case 'catch': if (this.ok('catch', .05)) { this.hit('flag', { gain: .26 * q, pan: X(e.h.x), rate: R(1.7, 2.1), far: .35, dur: .35, fade: .25 }); this.hit('tap', { gain: .16 * q, pan: X(e.h.x), rate: 1.3, far: .4 }); this.note(F.chain % 5, 55, .032 * q, .55, X(e.h.x), 'sine'); } break;
      case 'let': this.hit('cloth', { gain: .22 * q, pan: p, rate: R(1.2, 1.5), far: .4, dur: .5, fade: .35 }); break;
      case 'leap': this.hit('cloth', { gain: .20 * q, pan: p, rate: 1.1, far: .35 }); this.hit('tap', { gain: .18 * q, pan: p, rate: .9, far: .3 }); break;
      case 'hoop': { const n = Math.min(12, e.n - 1); this.note(n, 67, .060 * q, 1.7, p, 'sine'); this.note(n + 2, 67, .030 * q, 1.9, p, 'sine'); this.hit('ding', { gain: .20 * q, pan: p, rate: 1.05 + .06 * (n % 8), far: .95 }); this.hit('clink', { gain: .10 * q, pan: p, rate: R(1.8, 2.3), far: .9, delay: .05 }); if (!e.demo && e.n > 2 && this.ok('acc', .5)) this.acc('lily', { i: e.n % 5, x: p * .8 }); break; }
      case 'land': this.hit('tap', { gain: clamp(e.v * .28, .08, .32) * q, pan: p, rate: .8, far: .3, low: 2400 }); break; case 'bump': if (this.ok('bump', .1)) this.hit('tap', { gain: clamp(e.v * .4, .08, .4) * q, pan: p, rate: .6, far: .3, low: 1500 }); break;
      case 'net': this.hit('steel', { gain: .16 * q, pan: p, rate: .7, far: .5, dur: .5, fade: .35, low: 2600 }); this.hit('cloth', { gain: .5 * q, pan: p, rate: .7, far: .4 }); this.note(0, 43, .060 * q, .7, p, 'sine'); break;
      case 'round': this.note(4, 67, .045 * q, .9, p, 'sine'); this.hit('swish', { gain: .3 * q, pan: p, rate: .55, far: .5 }); break;
      case 'won': for (let i = 0; i < 5 + e.stars * 2; i++) setTimeout(() => this.ctx && this.note(i, 67, .050, 1.8, -.6 + i * .13, 'sine'), i * 95); this.hit('boom', { gain: .35, rate: 1.05, far: .8 }); this.hit('woosh', { gain: .35, rate: .6, far: .7 }); this.scene_('bloom', G.k + 1); break;
    } }
  }
}
export const MUSIC = .72;
