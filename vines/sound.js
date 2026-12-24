// What growing sounds like. A harp string for every hold on a real edge, a step higher each time; a kalimba ticks along while a vine climbs, faster as it goes faster; leaves rustle where they open; and one that withers cracks, creaks and comes down in leaves.
import { Band } from '../js/tones.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Leaves extends Band {
  constructor(o) { super(o); this.st = new Map(); this.rest = 0; }
  air(W, asp, dt) {
    if (!this.T || !W || W.state !== 'grow' && W.state !== 'lobby') return; const quiet = W.state === 'lobby' ? .4 : 1, L = W.alive, many = 1 / Math.sqrt(Math.max(1, L.length * .7)); for (const v of L) {
      const p = v.x / (asp / 2), o = this.st.get(v.id) || { at: 0, i: 0, leaf: 0 }; this.st.set(v.id, o); if (v.len < o.at - .2) { o.at = v.len; o.leaf = v.len; } if (v.ride && v.len - o.at > .062) { o.at = v.len; o.i++; const k = [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 5, 2][o.i % 12], own = v.slot < 0 ? 0 : v.slot; this.ring('kal', k, { from: [60, 64, 55, 67, 52, 72, 62, 57][own % 8], gain: (v.slot < 0 && !v.show ? .035 : .10) * quiet * many * (o.i % 4 === 0 ? 1.35 : 1), pan: p, far: .45 }); } else if (!v.ride) o.at = Math.max(o.at, v.len - .045);
      if (v.len - o.leaf > .11) { o.leaf = v.len + R(0, .05); this.real('leaf', { gain: R(.05, .11) * quiet * many, pan: p, rate: R(1.0, 1.5), len: R(.12, .3), fade: .18, far: .25 }); }
    }
  }
  hear(ev, W, asp) {
    if (!this.T) return; const X = v => clamp((v?.x || 0) / (asp / 2), -1, 1); for (const e of ev) { const v = e.v, p = X(v), mine = v && v.slot >= 0, k = mine ? 1 : v?.show ? .35 : .45; switch (e.k) {
      case 'join': this.arp('harp', e.slot % 5, 3, .09, { from: 60, gain: .30, wide: .4 }); this.real('leaf', { gain: .28, rate: .9 }); break; case 'leave': this.real('rustle', { gain: .2, len: .6, fade: .4 }); break;
      case 'begin': this.real('frame', { gain: .5, rate: .8, far: .8 }); break;
      case 'sprout': this.st.clear(); this.scene_('plan', Math.min(6, e.n)); W.vines.forEach((v, i) => { this.ring('harp', i, { from: 48, gain: .22, pan: X(v), delay: .15 + i * .13, far: .7 }); this.real('creak', { gain: .10, rate: R(1.5, 2), pan: X(v), delay: .1 + i * .13, len: .4, fade: .3 }); }); break;
      case 'go': this.scene_('dance', Math.min(8, e.n)); this.real('switch', { gain: .35, rate: .8 }); this.real('frame', { gain: .55, far: .7 }); this.arp('harp', 0, 6, .045, { from: 48, gain: .22, wide: 1.2 }); break;
      case 'cling': { const o = this.st.get(v.id) || {}; o.up = this.ctx.currentTime - (o.when || -9) < 5 ? Math.min(11, (o.up || 0) + 1) : v.id % 4; o.when = this.ctx.currentTime; this.st.set(v.id, { at: v.len, i: 0, leaf: v.len, ...o }); if (this.ok('cl' + v.id, .12)) { this.ring('harp', o.up, { from: 58, gain: .26 * k, pan: p, far: .6 }); this.real('leaf', { gain: .10 * k, rate: 1.7, pan: p, len: .12, fade: .1, far: .2 }); } break; }
      case 'ripe': if (mine) this.ring('hch', 3 + v.id % 3, { from: 76, gain: .13, pan: p, far: .8 }); break;
      case 'leap': this.real('switch', { gain: .34 * k, rate: R(1.05, 1.3), pan: p, far: .35 }); this.arp('harp', 2, 4, .035, { from: 62, gain: .20 * k, pan: p }); break; case 'land': this.real('leaf', { gain: .30 * k, rate: .9, pan: p }); this.real('tab', { gain: .16 * k, rate: .9, pan: p, low: 1400 }); break;
      case 'bump': if (this.ok('bump', .15)) { this.real('tab', { gain: .18 * k, rate: 1.1, pan: p, low: 1800 }); this.real('twig', { gain: .06 * k, rate: 1.6, pan: p }); } break; case 'mercy': this.arp('hch', 0, 4, .07, { from: 72, gain: .16, pan: p }); this.acc('mercy'); break;
      case 'wither': { this.real('twig', { gain: .62 * k, rate: R(.75, .95), pan: p, far: .5 }); this.real('creak', { gain: .34 * k, rate: R(.65, .85), pan: p, far: .7, delay: .10 }); this.real('rustle', { gain: .42 * k, rate: R(.85, 1.05), pan: p, far: .5, delay: .35 }); for (let i = 0; i < 5; i++) this.real('leaf', { gain: .16 * k, rate: R(.7, 1.1), pan: p + R(-.3, .3), delay: .5 + i * R(.18, .30), far: .5 }); this.arp('harp', 7, 6, .13, { from: 48, gain: .20 * k, pan: p, delay: .08, far: .7 }, -1); if (mine && !v.show) { this.real('frame', { gain: .45, rate: .7, pan: p, far: .7 }); if (W.men.size < 2) this.dip(.45, .6, .8); this.acc('mark', { i: v.id, x: p }); } break; }
      case 'bloom': if (v && (mine || W.men.size > 1 && v.slot >= 0)) { this.scene_('bloom', W.n); this.real('tree', { gain: .15, far: .8 }); this.real('frame', { gain: .42, rate: .75, far: .6 }); for (const [i, d] of [[0, 0], [2, .10], [4, .22]]) this.ring('bow', i, { from: 57, gain: .13, delay: .15 + d, pan: (i - 2) * .3, far: .6 }); for (let i = 0; i < 16; i++) this.ring('harp', i % 12, { from: 50 + (i > 11 ? 12 : 0), gain: .10 + .003 * i, delay: .3 + i * .135, pan: Math.sin(i * .8) * .7, far: .7 }); for (let i = 0; i < 7; i++) this.ring('hch', i + 2, { from: 76, gain: .055, delay: 1.1 + i * .27, pan: R(-.8, .8), far: .8 }); } else { this.scene_('end', 0); this.real('creak', { gain: .4, rate: .55, far: .8 }); this.real('frame', { gain: .5, rate: .6, far: .8 }); this.ring('bow', 0, { from: 45, gain: .22, far: .8 }); } break;
      case 'over': this.scene_('end', 0); this.arp('hch', 0, 6, .18, { from: 64, gain: .14, wide: 1.2, far: .9 }); break;
    } }
  }
}
export const MUSIC = .72;
