// What Kessler sounds like. Real stone, glass and steel from the game's recordings, in a real church; and whatever is struck also rings a note of the chord that is playing, so a good wave is part of the music.
import { Sound } from '../game/sound.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Noise extends Sound {
  constructor(o) { super(o); this.last = {}; this.run = 0; this.gemN = 0; this.shotN = [0, 0, 0, 0]; }
  // at most one of a kind in so many seconds
  ok(k, gap) { const t = this.ctx?.currentTime ?? 0; if (t - (this.last[k] ?? -9) < gap) return false; this.last[k] = t; return true; }
  note(i, from, v = .05, len = .09, pan = 0, type = 'triangle') { const c = this.ctx, S = this.score; if (!c || !this.b) return; const m = S?.tone ? S.tone(i, from) : from + [0, 3, 7, 10, 12, 15, 19, 22][i % 8], t = c.currentTime, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), f = 440 * 2 ** ((m - 69) / 12); o.type = type; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .018); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + len); p.pan.value = clamp(pan * .8, -1, 1); o.connect(g).connect(p); p.connect(this.fx); const s = c.createGain(); s.gain.value = .5; p.connect(s).connect(this.send); o.start(t); o.stop(t + len + .02); o.onended = () => { p.disconnect(); s.disconnect(); }; }
  // engines: a low wind that answers to how hard everybody is pushing
  wind(v) { const c = this.ctx, I = this.ice; if (!I || Math.abs(v - (this.wv || 0)) < .02) return; this.wv = v; const t = c.currentTime; I.q.type = 'lowpass'; I.a.gain.setTargetAtTime(.42 * v, t, .10); I.q.frequency.setTargetAtTime(240 + 520 * v, t, .12); I.n.playbackRate.setTargetAtTime(.36 + .22 * v, t, .12); }
  hear(ev, W, asp) {
    if (!this.b) return; const X = x => clamp(x / (asp / 2), -1, 1); for (const e of ev) { const [k, a, b, c, d, f, g] = e; switch (k) {
      case 'fire': { const s = a.slot, n = this.shotN[s]++; if (this.ok('fire' + s, .05)) { this.note([0, 2, 1, 3, 2, 4, 3, 1][n % 8] + (s % 2), 72 + 5 * (s >> 1), .030, .075, X(a.x)); this.hit('snip', { gain: .10, pan: X(a.x), rate: 1.7, vary: .1, far: .12 }); } break; }
      case 'ping': if (this.ok('ping', .045)) { this.hit(g ? 'clang' : 'clink', { gain: g ? .22 : .26, pan: X(a), rate: g ? R(1.4, 1.8) : R(1.2, 1.7), far: .45, dur: .3, fade: .15 }); if (f > 1 || g) this.note(2 + f, 76, .035, .18, X(a), 'sine'); } break;
      case 'fold': if (this.ok('fold', .07)) this.hit('ding', { gain: .16, pan: X(a), rate: R(1.8, 2.2), far: .8 }); break;
      case 'hit': if (this.ok('hit', .05)) this.hit(c.kind === 'ice' ? 'clink' : c.k ? 'clang' : 'tap', { gain: .34, pan: X(a), rate: R(.9, 1.3), far: .25 }); break;
      case 'burst': { const p = X(a), z = f; this.run = (this.run + 1) % 8; if (d === 'ice') { this.hit('china', { gain: .55 + .15 * z, pan: p, rate: 1.35 - .12 * z, far: .6 }); this.hit('clink', { gain: .4, pan: p, rate: R(1.1, 1.5), far: .7, delay: .05 }); if (z > 1) this.hit('china', { gain: .35, pan: p, rate: 1.7, far: .7, delay: R(.10, .18) }); } else if (d === 'iron') { this.hit('clang', { gain: .5 + .12 * z, pan: p, rate: 1.05 - .14 * z, far: .8 }); this.hit('statue', { gain: .4, pan: p, rate: .8, far: .5 }); } else { this.hit('statue', { gain: .36 + .15 * z, pan: p, rate: 1.55 - .2 * z, far: .45 }); this.hit('drop', { gain: .3 + .1 * z, pan: p, rate: 1.2 - .1 * z, far: .4, delay: R(.03, .10) }); if (z > 2) this.hit('boom', { gain: .22, pan: p, rate: 1.4, dur: 1.4, fade: .8, far: .3 }); if (d === 'geode') { this.hit('china', { gain: .5, pan: p, rate: 1.2, far: .7 }); this.acc('hint', { x: p }); } } if (this.ok('burstn', .06)) this.acc('lily', { i: this.run % 5, x: p * .8 }); break; }
      case 'blast': if (!d && this.ok('blast', .06)) { this.hit('boom', { gain: .62, pan: X(a), rate: R(1.05, 1.3), dur: 2.2, fade: 1.2, far: .5 }); this.hit('woosh', { gain: .4, pan: X(a), rate: .7, far: .4 }); } break;
      case 'nova': this.hit('boom', { gain: 1.2, rate: .72, far: .7 }); this.hit('woosh', { gain: .9, rate: .55, far: .5 }); for (let i = 0; i < 4; i++) this.hit('china', { gain: .4, pan: R(-.8, .8), rate: R(.8, 1.4), far: .8, delay: .12 + i * .09 }); this.acc('cut', { i: 2, last: true }); this.dip(.35, .5, .6); break;
      case 'dash': this.hit('woosh', { gain: .42, pan: X(a.x), rate: R(1.1, 1.3), far: .25 }); this.hit('cloth', { gain: .3, pan: X(a.x), rate: 1.3, far: .2 }); break;
      case 'smash': this.hit('statue', { gain: .8, pan: X(a.x), rate: 1.1, far: .4 }); break;
      case 'thud': if (c > .14 && this.ok('thud', .05)) this.hit('drop', { gain: clamp(c * .7, .08, .5), pan: X(a), rate: R(.7, .95) * (d.size < 2 ? 1.5 : 1), low: 1400, far: .35 }); break;
      case 'clack': if (this.ok('clack', .05)) this.hit(c > .4 ? 'statue' : 'tap', { gain: clamp(c * .7, .1, .6), pan: X(a), rate: c > .4 ? 1.4 : .8, far: .35, dur: .6, fade: .3 }); break;
      case 'knock': this.hit('tap', { gain: clamp(b * .5, .1, .5), pan: X(a.x), rate: .7, far: .2 }); break;
      case 'near': if (this.ok('near', .3)) this.hit('swish', { gain: .3, pan: X(a.x), rate: 1.4, far: .3 }); break;
      case 'rope': this.hit('steel', { gain: .30, pan: X(b), rate: 1.5, far: .4, dur: .35, fade: .2 }); this.hit('tap', { gain: .3, pan: X(b), rate: 1.4, far: .2 }); break;
      case 'sling': this.hit('swish', { gain: .5, pan: X(a.x), rate: .9, far: .3 }); break;
      case 'cut': if (this.ok('cut', .07)) this.hit('ring', { gain: .2, pan: X(a), rate: 1.8, far: .4 }); break;
      case 'whiff': this.hit('swish', { gain: .16, pan: X(a.x), rate: 1.6, far: .1 }); break;
      case 'gem': { const t = this.ctx.currentTime; this.gemN = t - (this.last.gem ?? -9) < 1.2 ? this.gemN + 1 : 0; this.last.gem = t; this.note(this.gemN % 9, 79, .040, .30, X(a.x), 'sine'); this.hit('ding', { gain: .10, pan: X(a.x), rate: 1.7 + .05 * (this.gemN % 9), far: .5 }); break; }
      case 'heart': this.hit('ding', { gain: .5, pan: X(a.x), rate: .9, far: .7 }); this.acc('mercy'); break;
      case 'novaready': this.hit('ring', { gain: .5, pan: X(a.x), rate: .8, far: .8 }); this.acc('hint', { x: X(a.x) }); break;
      case 'chain': if (a > 1) { this.acc('mark', { i: a, x: 0 }); this.hit('ring', { gain: .22, rate: .9 + a * .08, far: .7 }); } break;
      case 'hurt': this.hit('clang', { gain: .7, pan: X(a.x), rate: .7, far: .5 }); this.hit('boom', { gain: .4, pan: X(a.x), rate: 1.6, dur: .8, fade: .5 }); this.dip(.5, .25, .5); break;
      case 'down': for (let i = 0; i < 3; i++) this.hit('statue', { gain: .9 - i * .2, rate: 1.1 - i * .2, pan: X(a.x), far: .8, delay: i * .06 }); this.hit('boom', { gain: .9, rate: .9, far: .6 }); this.dip(.25, .8, .9); break;
      case 'revive': this.hit('flag', { gain: .5, pan: X(a.x) }); this.acc('mercy'); break;
      case 'again': this.hit('boom', { gain: .5, rate: .8 }); break;
      case 'door': if (this.ok('door', .2)) this.hit('back', { gain: .20, pan: X(a), rate: R(1.2, 1.5), far: .6 }); break;
      case 'out': if (this.ok('out', .1)) this.hit('woosh', { gain: .22, pan: X(a), rate: .8, far: .5 }); break;
      case 'spit': this.hit('woosh', { gain: .24, pan: X(a), rate: 1.7, far: .3 }); this.hit('snip', { gain: .3, pan: X(a), rate: .7, far: .3 }); break;
      case 'pop': this.hit('snip', { gain: .25, pan: X(a), rate: 1.3 }); break;
      case 'ring': this.hit('boom', { gain: .42, pan: X(a), rate: 1.3, dur: 1.2, fade: .7 }); this.hit('steel', { gain: .3, pan: X(a), rate: .7, far: .6 }); break;
      case 'plate': this.hit('clang', { gain: .7, pan: X(a), rate: .8, far: .7 }); this.hit('china', { gain: .5, pan: X(a), far: .6, delay: .03 }); break;
      case 'shut': this.hit('grind', { gain: .5, pan: X(a), rate: 1.1, dur: .6, fade: .3 }); this.hit('clang', { gain: .5, pan: X(a), rate: .6, delay: .4, far: .7 }); break;
      case 'foe': if (this.ok('foe' + a, .4)) this.hit(a === 'saucer' ? 'steel' : 'flick', { gain: .4, pan: X(b), rate: a === 'saucer' ? .6 : .8, far: .6, dur: .6, fade: .3 }); break;
      case 'warden': this.hit('grind', { gain: 1, rate: .5, low: 1100, far: .9 }); this.hit('boom', { gain: 1, rate: .65, far: .6, delay: .2 }); this.acc('seen'); break;
      case 'dies': if (a === 'warden') this.s('shatter'); else { this.hit('china', { gain: .5, pan: X(b), rate: a === 'seeker' ? 1.6 : 1, far: .5 }); if (a !== 'seeker') this.hit('boom', { gain: .4, pan: X(b), rate: 1.5, dur: 1.2, fade: .7 }); } break;
      case 'join': this.hit('ring', { gain: .5, pan: X(a.x), rate: .8 + .1 * a.slot, far: .7 }); this.acc('mark', { i: a.slot + 1, x: X(a.x) }); break;
      case 'left': this.hit('cloth', { gain: .4, far: .3 }); break;
      case 'begin': this.hit('boom', { gain: .8, far: .5 }); this.hit('flag', { gain: .6, far: .4 }); break;
      case 'wave': this.scene_(this.sc = 'dance', a); this.hit('ring', { gain: .3, rate: .6, far: .9 }); break;
      case 'clear': this.acc('hint'); this.hit('flag', { gain: .5, far: .6 }); break;
      case 'gift': this.scene_('plan', 1); this.hit('ding', { gain: .3, rate: .7, far: .9 }); break;
      case 'take': this.hit('paper', { gain: .7, pan: X(a.x), far: .5 }); this.hit('ding', { gain: .6, pan: X(a.x), rate: .7, far: .9 }); this.acc('cut', { i: 1 }); break;
      case 'round': this.scene_('dance', a); break; case 'won': this.acc('shatter'); this.hit('flag', { gain: .7, far: .6 }); break; case 'over': this.scene_('end', 0); break;
    } }
  }
}
