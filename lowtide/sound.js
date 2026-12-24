// Low Tide to the ear: water that really lapped at a boat, drops, bubbles, and a reel that ticks as fast as somebody turns it. What drips from a shelf drips in the chord the score is playing, and so does every lantern that is hung.
import { Band } from '../js/tones.js';
import { loadBank } from '../js/scores/bank.js';
import { BOOK } from './book.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), HERE = new URL('./water', import.meta.url).href;
export class Tide extends Band {
  constructor(o) { super(o); this.sea = null; this.drip = 1; this.moan = 0; this.at = ''; }
  unlock() { const r = super.unlock(), c = this.ctx; if (c && this.wc !== c) { this.wc = c; this.W = null; this.sea = null; loadBank(c, HERE).then(b => { if (this.wc !== c) return; this.W = b; const s = b.map.sea[0], n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = b.cut(s); n.loop = true; f.type = 'lowpass'; f.frequency.value = 2400; f.Q.value = .3; g.gain.value = 0; n.connect(f).connect(g).connect(this.fx); n.start(); this.sea = { n, f, g, v: 0 }; }).catch(e => console.warn('water', e)); } return r; }
  // one of the water sounds
  wet(key, { rate = 1, vary = .08, note = null, ...o } = {}) { if (!this.W || !this.ctx) return; let s; if (note !== null) { const m = this.pitch(note, o.from || 74); s = this.W.near(key, m); if (s) rate = 2 ** ((m - s.m) / 12); vary = 0; delete o.from; } else s = this.W.pick(key); if (!s) return; const T = this.T; this.T = this.W; this.out_(s, rate * (1 + (Math.random() * 2 - 1) * vary), o); this.T = T; }
  // the reel runs: n ticks, from fast to slow or the other way
  run_(n, quick, slow, o) { let d = 0; for (let i = 0; i < n; i++) { const u = i / n; this.wet('tick', { ...o, gain: (o.gain || .06) * (1 - .55 * u), delay: d, rate: R(.92, 1.08) * (1.12 - .2 * u), vary: .02, low: 4600, far: .15 }); d += 1 / (quick + (slow - quick) * u); } }
  hush() { if (this.sea) { this.sea.v = 0; this.sea.g.gain.setTargetAtTime(0, this.ctx.currentTime, .3); } }
  air(W, asp, dt) {
    const c = this.ctx, q = this.sea; if (!c) return; if (q) { const s = W?.state, deep = W ? clamp((W.level - W.st.high) / (W.st.deep - W.st.high)) : 1, v = !W ? 0 : s === 'board' ? .035 : s === 'out' ? .55 * (1 - deep) + .04 : s === 'lobby' ? .16 : .24 - .09 * deep; if (Math.abs(v - q.v) > .01) { q.v = v; q.g.gain.setTargetAtTime(v, c.currentTime, s === 'out' ? .5 : 1.2); } if ((this.slow = (this.slow || 0) - dt) < 0) { this.slow = .5; q.f.frequency.setTargetAtTime(s === 'out' ? 5200 * (1 - deep) + 500 : 1500 + 1500 * (1 - deep), c.currentTime, .6); } }
    if (!W || !this.W) return; const X = x => clamp(x / (asp / 2), -1, 1);
    // shelves that have just come out of the water drip, slower and slower
    this.drip -= dt; if (this.drip < 0 && W.state !== 'lobby') { const L = W.st.L.filter(l => W.level - l.y > .006 && W.level - l.y < (W.state === 'tide' ? .16 : .9)); this.drip = L.length ? R(.35, 1.3) * (W.state === 'board' ? 1.6 + W.st_ * .06 : 1) : .6; if (L.length) { const l = L[Math.floor(Math.random() * L.length)]; this.wet('drip', { note: Math.floor(R(0, 6)), from: 77, gain: R(.05, .13), pan: X(R(l.x0, l.x1)), far: .85 }); } }
    // a rod that bends says so
    this.moan -= dt; const b = W.B.find(b => b.T > .5); if (b && this.moan < 0) { this.moan = R(.55, .9); this.real('creak', { gain: .10 + .16 * (b.T - .5), rate: 1.25 + .5 * b.T, pan: X(b.x), far: .3, len: .45, fade: .25 }); }
  }
  hear(ev, W, asp) {
    if (!this.T || !this.ctx) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1); for (const e of ev) { const p = X(e.x), mine = e.b ? e.b.slot >= 0 : true, k = mine ? 1 : .4; switch (e.k) {
      case 'join': this.ring('kal', 2, { from: 55, gain: .24, far: .6 }); this.ring('kal', 4, { from: 55, gain: .20, far: .6, delay: .11 }); this.wet('plop', { gain: .20, far: .5, delay: .05 }); break;
      case 'begin': this.scene_('plan', Math.min(6, e.n)); this.real('tree', { gain: .10, far: .9 }); this.arp('harp', 0, 9, .10, { from: 48, gain: .14, far: .8, wide: 1.2 }); break; case 'tide': this.scene_('rest'); this.at = ''; break;
      case 'cast': this.hit('swish', { gain: .26 * k, pan: p, rate: 1.05, far: .3 }); this.run_(Math.round(8 + 16 * clamp(e.far)), 44, 13, { gain: .075 * k, pan: p }); break;
      case 'splash': this.wet('plop', { gain: (.34 + .12 * clamp(e.v)) * k, pan: p, far: .55 }); this.ring('kal', 0, { from: 67, gain: .05 * k, pan: p, far: .8, delay: .06 }); break;
      case 'click': if (this.ok('tick' + e.b.slot, .018)) this.wet('tick', { gain: (.045 + .014 * Math.min(2, e.v)) * k, pan: p, rate: 1.05 + .18 * e.T, vary: .05, low: 4200, far: .10 }); break;
      case 'touch': this.real('tab', { gain: .07 * k, rate: .8, pan: p, far: .4, len: .18, fade: .1, low: 900 }); this.wet('glug', { gain: .05 * k, rate: 1.4, pan: p }); break;
      case 'over': case 'jig': this.wet('glug', { gain: .08 * k, rate: 1.25, pan: p, far: .4 }); break; case 'notice': this.ring('gls', 2 + (e.c.id % 4), { from: 77, gain: .035 * k, pan: p, far: .9, attack: .25, len: .9, fade: .8 }); break;
      case 'nibble': this.real('tab', { gain: (.12 + .10 * e.v) * k, rate: 1.05, pan: p, far: .4, len: .25, fade: .15, low: 1600 }); this.wet('glug', { gain: .10 * k, rate: R(1, 1.3), pan: p, far: .4 }); this.ring('kal', 1, { from: 62, gain: .08 * k, pan: p, far: .6 }); break;
      case 'bite': this.real('frame', { gain: .34 * k, rate: .86, pan: p, far: .5, len: .9, fade: .5 }); for (let i = 0; i < 4; i++) this.wet('glug', { gain: .15 * k, rate: R(.8, 1.2), pan: p, far: .4, delay: i * .085 }); for (const i of [0, 2]) this.ring('kal', i, { from: 67, gain: .17 * k, pan: p, far: .6, delay: i * .06 }); break;
      case 'hook': this.hit('swish', { gain: .22 * k, pan: p, rate: 1.4, far: .3 }); this.arp('harp', 2, 4, .055, { from: 55, gain: .20 * k, pan: p, far: .6 }); break; case 'run': this.run_(9, 26, 16, { gain: .065 * k, pan: X(e.b.x) }); this.wet('glug', { gain: .10 * k, pan: p, far: .4 }); break;
      case 'slip': this.real('switch', { gain: .16 * k, rate: 1.3, pan: p, far: .3, len: .3, fade: .15 }); this.run_(12, 40, 18, { gain: .08 * k, pan: X(e.b.x) }); break; case 'early': case 'miss': case 'away': case 'bored': if (this.ok('gone', .3)) { this.wet('glug', { gain: .09 * k, rate: .8, pan: p, far: .5 }); if (e.k !== 'bored') { this.ring('oca', 1, { from: 81, gain: .035 * k, pan: p, far: .8 }); this.ring('oca', 0, { from: 81, gain: .035 * k, pan: p, far: .8, delay: .16 }); } } break;
      case 'help': this.real('frame', { gain: .30, rate: 1.1, pan: p, far: .5 }); this.arp('harp', 0, 4, .06, { from: 50, gain: .20, pan: p, far: .6 }); break;
      case 'catch': { const l = BOOK[e.kind].light, n = 4 + Math.min(8, l); this.wet('big', { gain: (.26 + .02 * l) * k, pan: p, far: .5 }); this.arp('harp', 1, n, .075, { from: 55, gain: .24 * k, pan: p, far: .7, wide: .5, delay: .08 }); this.ring('hch', n % 7 + 1, { from: 72, gain: .10 * k, pan: p, far: .9, delay: .10 + n * .075 }); if (e.fresh) this.real('tree', { gain: .11, far: .9, delay: .35 }); if (l > 9) { this.scene_('bloom', 4); for (const i of [0, 2, 4]) this.ring('bow', i, { from: 50, gain: .13, delay: i * .1, far: .8 }); this.real('frame', { gain: .5, rate: .7, far: .8 }); } break; }
      case 'hung': if (this.ok('hung', .05)) this.ring('kal', Math.round((e.x / asp + .5) * 9), { from: 65, gain: .11, pan: p, far: .8 }); break; case 'swing': this.ring('harp', Math.round((e.x / asp + .5) * 6) + (e.i % 5), { from: 60, gain: .13, pan: p, far: .8 }); break;
      case 'keeper': this.scene_('dance', 2); this.real('frame', { gain: .45, rate: .62, far: .9 }); for (const [i, d] of [[0, 0], [2, .5], [3, 1.1]]) this.ring('bow', i, { from: 45, gain: .15, delay: d, pan: p * (1 - d), far: .9, attack: .4 }); this.arp('hch', 5, 5, .22, { from: 70, gain: .07, far: .9, wide: 1.4, delay: .3 }, -1); break;
      case 'out': this.scene_('bloom', W.n); this.wet('big', { gain: .30, rate: .62, far: .8, low: 2600 }); for (const [i, d] of [[4, 0], [2, .7], [0, 1.5]]) this.ring('bow', i, { from: 50, gain: .13, delay: d, far: .85, attack: .3 }); break;
      case 'board': this.scene_('rest'); this.ring('hch', 0, { from: 60, gain: .12, far: .9 }); this.ring('hch', 4, { from: 60, gain: .08, far: .9, delay: .4 }); break;
    }
      // the Tidekeeper has gone, one way or the other
      if (e.c?.kind === 'oar' && (e.k === 'catch' || e.k === 'away') && W.state === 'tide' && e.k === 'away') this.scene_('rest'); }
    if (W.state === 'tide' && W.keeper && !W.C.some(c => c.kind === 'oar') && this.at !== 'after') { this.at = 'after'; this.scene_('rest'); }
  }
}
export const MUSIC = .82;
