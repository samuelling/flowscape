// What light sounds like: every crystal that is awake hums a note of the chord on the rim of a glass, and the last one makes the chord whole. A new place where the ray is sent on is a small chime, higher the further it has come.
import { Band } from '../js/tones.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Glow extends Band {
  constructor(o) { super(o); this.hum = new Map(); }
  air(L, asp, dt, k = 1, G) {
    if (!this.T || !L) return; const now = this.ctx.currentTime; L.gems.forEach((g, i) => { const h = this.hum.get(i) || 0; if (!g.on || now < h) return; this.hum.set(i, now + R(1.7, 2.1)); const full = G.state === 'done' ? 1.25 : 1; this.ring(i % 3 === 0 ? 'bow' : 'gls', i * 1 + (i > 3 ? 1 : 0), { from: i % 3 === 0 ? 57 : 74, gain: (i % 3 === 0 ? .085 : .050) * k * full, pan: g.x / (asp / 2), far: .8, attack: .55, len: 1.7, fade: 1.2 }); });
  }
  hear(ev, L, asp, G) {
    if (!this.T) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1); for (const e of ev) { const p = X(e.x), k = e.demo ? .35 : 1; switch (e.k) {
      case 'new': this.hum.clear(); if (!e.demo) { this.scene_('plan', 1 + G.k % 6); L?.gems.forEach((g, i) => this.ring('hch', i * 2, { from: 72, gain: .055, pan: X(g.x), delay: .5 + i * .22, far: .9 })); } break;
      case 'edge': if (this.ok('edge', .09)) this.ring('hch', Math.min(9, e.n + (e.c || 0)), { from: 74, gain: .060 * k, pan: p, far: .75, len: 1.0, fade: .6 }); break;
      case 'wake': { this.ring('gls', e.i, { from: 76, gain: .10 * k, pan: p, far: .8 }); this.ring('harp', e.i * 2, { from: 60, gain: .17 * k, pan: p, far: .7 }); this.ring('harp', e.i * 2 + 2, { from: 60, gain: .10 * k, pan: p, far: .7, delay: .07 }); break; } case 'sleep': if (this.ok('sleep', .15)) this.ring('psa', e.i, { from: 55, gain: .05 * k, pan: p, far: .6, low: 1800 }); break;
      case 'hold': this.real('tab', { gain: .07, rate: 1.7, len: .12, fade: .08, high: 300 }); break; case 'hint': this.arp('oca', 1, 3, .12, { from: 79, gain: .05, pan: p, far: .8 }); break;
      case 'done': this.scene_('bloom', G.k + 1); this.real('tree', { gain: .15, far: .8 }); for (const [i, d] of [[0, 0], [2, .12], [4, .26], [6, .42]]) this.ring('bow', i, { from: 50, gain: .13, delay: d, pan: (i - 3) * .22, far: .8 }); for (let i = 0; i < 14; i++) this.ring('harp', i, { from: 48, gain: .13 - .003 * i, delay: .25 + i * .105, pan: Math.sin(i * .9) * .7, far: .8 }); for (let i = 0; i < 6; i++) this.ring('hch', 4 + i, { from: 74, gain: .05, delay: 1.6 + i * .31, pan: R(-.8, .8), far: .9 }); break;
    } }
  }
}
export const MUSIC = .72;
