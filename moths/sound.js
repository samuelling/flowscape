// What the night sounds like. Wings are cloth and paper, recorded, beaten as fast as wings beat; whatever is struck rings a note of the chord the score is playing. Crickets call, and stop when the light comes near.
import { Noise } from '../kessler/sound.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Dusk extends Noise {
  constructor(o) { super(o); this.wings = new Map(); this.cry = [0, 1, 2].map(i => ({ x: R(-.9, .9), f: 4300 + 420 * i + R(-90, 90), next: 2 + 2 * i, gap: R(.62, .95), n: 0, k: [.010, .006, .004][i] })); this.beatT = 0; }
  // One chirp is three or four short pulses of a tone that is very nearly pure, a little lower at the end of each: that is all a cricket does
  chirp(q, t) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), n = 3 + (q.n++ % 5 === 0 ? 1 : 0); o.type = 'sine'; p.pan.value = q.x; g.gain.setValueAtTime(0, t); for (let i = 0; i < n; i++) { const a = t + i * .0265; o.frequency.setValueAtTime(q.f * R(.998, 1.002), a); o.frequency.linearRampToValueAtTime(q.f * .975, a + .017); g.gain.linearRampToValueAtTime(0, a); g.gain.linearRampToValueAtTime(q.k * (.6 + .4 * i / n), a + .005); g.gain.linearRampToValueAtTime(q.k * .7, a + .012); g.gain.linearRampToValueAtTime(0, a + .018); } o.connect(g).connect(p); p.connect(this.fx); const s = c.createGain(); s.gain.value = .8; p.connect(s).connect(this.send); o.start(t); o.stop(t + n * .0265 + .02); o.onended = () => { p.disconnect(); s.disconnect(); }; }
  air(W, asp, dt) {
    const c = this.ctx; if (!c || !this.b) return; const now = c.currentTime; if (!W) return; const night = W.state === 'night' || W.state === 'intro', T = W.torch; for (const q of this.cry) if ((q.next -= dt) < 0) { q.next = q.gap * R(.92, 1.1); if (Math.random() < .06) q.next += R(1.5, 5); const near = night && Math.abs(T.bx / (asp / 2) - q.x) < .22 && T.k > .3; if (near) q.next = R(1.2, 2.4); else if (W.state !== 'score') this.chirp(q, now + .02); }
    // wings: whoever is in the air can be heard, on the side where they are
    for (const m of W.moths) { if (m.st !== 'in' && m.st !== 'drink' && m.st !== 'caught') continue; const v = m.st === 'in' ? m.v || 0 : .34; if (v < .06) { this.wings.delete(m.id); continue; } let t = this.wings.get(m.id) ?? 0; if (now < t) continue; this.wings.set(m.id, now + R(.075, .125) * (.34 / (.18 + v)) * (m.size > .05 ? 1.7 : 1)); if (this.wings.size > 7 && Math.random() < .5) continue; this.hit(Math.random() < .5 ? 'flag' : 'paper', { gain: clamp(.05 + v * .34, 0, .17) * (night ? 1 : .35), pan: m.x / (asp / 2), rate: R(2.3, 3.1) * (m.size > .05 ? .55 : 1), dur: .06, fade: .045, high: 700, far: .16, attack: .004 }); }
    // and one of them close to a flame can be felt
    if (night) { const near = W.moths.reduce((a, m) => m.st !== 'in' ? a : Math.max(a, ...W.flames.map(f => f.on ? 1 - Math.hypot(f.x - m.x, f.y - .035 - m.y) / .24 : 0)), 0); if (near > 0 && (this.beatT -= dt) < 0) { this.beatT = .95 - .45 * near; this.hit('boom', { gain: .10 + .22 * near, rate: 1.7, low: 190, dur: .20, fade: .15, far: .1 }); this.hit('boom', { gain: .07 + .14 * near, rate: 1.9, low: 170, dur: .16, fade: .12, far: .1, delay: .17 }); } }
  }
  hear(ev, W, asp) {
    if (!this.b) return; const X = x => clamp((x || 0) / (asp / 2), -1, 1); for (const e of ev) { const p = X(e.x); switch (e.k) {
      case 'join': this.note(e.slot * 2, 72, .05, .5, 0, 'sine'); this.hit('flag', { gain: .4, rate: 1.9, far: .4, dur: .4, fade: .3 }); break;
      case 'leave': this.hit('cloth', { gain: .3, rate: .8, far: .4 }); break;
      case 'begin': this.scene_('plan', 1); this.hit('boom', { gain: .4, rate: .8, far: .7 }); break;
      case 'night': this.scene_('plan', Math.min(6, e.n)); break;
      case 'go': this.scene_('dance', Math.min(8, W.n)); break;
      case 'light': case 'relit': this.hit('woosh', { gain: .20, pan: p, rate: 2.1, low: 2400, dur: .35, fade: .25, far: .4 }); this.hit('snip', { gain: .10, pan: p, rate: 1.9, far: .3 }); this.note(Math.round((p + 1) * 4), 67, .030, 1.1, p, 'sine'); break;
      case 'land': if (this.ok('land', .12)) this.hit('paper', { gain: .05, pan: p, rate: 2.6, dur: .08, fade: .06, far: .1 }); break;
      case 'lit': if (this.ok('lit', .10)) this.hit('swish', { gain: .10, pan: p, rate: 2.2, far: .3, dur: .25, fade: .2 }); break;
      case 'caught': this.hit('china', { gain: .26, pan: p, rate: 2.0, far: .8 }); this.hit('flag', { gain: .5, pan: p, rate: 1.5, far: .5, dur: .5, fade: .35 }); for (let i = 0; i < 4; i++) setTimeout(() => this.ctx && this.note(4 + (e.n + 3 - i) % 7, 76, .032, .7, p, 'sine'), i * 85); if (e.close) this.acc('mercy'); break;
      case 'drink': this.hit('swish', { gain: .22, pan: p, rate: 1.1, far: .5 }); break;
      case 'snuff': this.hit('woosh', { gain: .55, pan: p, rate: .75, low: 1500, far: .6 }); this.hit('cloth', { gain: .4, pan: p, rate: .7, far: .4 }); this.hit('boom', { gain: .5, rate: .9, far: .6, low: 500 }); this.dip(.4, .5, .9); this.note(0, 48, .06, 2.2, p, 'sine'); break;
      case 'flash': this.hit('snip', { gain: .7, pan: p, rate: .8, far: .5 }); this.hit('ring', { gain: .22, rate: 1.9, far: .8, high: 1800 }); this.hit('woosh', { gain: .30, rate: 1.6, far: .5 }); break;
      case 'call': this.hit('ding', { gain: .10, pan: p, rate: 2.4, far: .7 }); break;
      case 'dawn': this.scene_(e.how === 'dark' ? 'end' : 'bloom', W.n); if (e.how !== 'dark') for (let i = 0; i < 6; i++) setTimeout(() => this.ctx && this.note(i + (i > 3 ? 1 : 0), 64, .045, 1.8, -.6 + i * .24, 'sine'), 200 + i * 170); break;
      case 'over': this.scene_('end', 0); break;
    } }
  }
}
