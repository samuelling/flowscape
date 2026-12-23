// Carom on this wall: who stands at the machine, what it tells them, and the next table, laid while the last one is still being played.
import { Carom } from './world.js';
import { Hands } from './hands.js';
import { View } from './view.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), one = 1 / 60;
export class Pinball {
  // arc: the arcade it hangs in; T: the first table
  constructor(arc, T, pad) { Object.assign(this, { arc, A: arc.A, S: arc.surface, T, t: 0, record: false, came: new Map(), dealT: 0 }); this.fresh(T); this.hands = new Hands(this, pad); }
  get id() { return 'carom'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return 'carom'; } get pics() { return null; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh(T = this.W.T) { const W = this.W = new Carom(T, { seed: 1 + Math.floor(Math.random() * 1e6) }); W.rule = this.arc.rule; W.gentle = this.arc.gentle; this.record = false; this.hands?.again(); this.hands?.was.clear(); if (this.V) { this.V.say = null; this.V.overT = 0; } if (this.arc.C === this) this.arc.W = W; return W; }
  // what the app wants to know
  get lobby() { return this.W.state === 'idle'; } get over() { return this.W.state === 'over'; } get fight() { return !this.lobby && !this.over; }
  setRule(r) { this.arc.rule = r; this.fresh(); this.arc.onchange?.(); }
  setGentle(on) { this.W.gentle = on; this.arc.onchange?.(); }
  // somebody works a flipper
  pressed(slot, side, down) { const W = this.W, sat = this.t - (this.came.get(slot) ?? this.t); if (down && !this.paused) { if (W.state === 'idle' && sat > .3) this.begin(); else if (W.state === 'over' && W.st > 1.4) this.begin(true); } W.press(slot, side, down); }
  shoved(slot, dx) { if (!this.paused && this.W.role(slot) !== 'wait') this.W.nudge(Math.abs(dx) < .1 ? (Math.random() - .5) * .8 : dx); }
  begin(again) { const T = again && this.arc.dealer?.done; if (T) { this.arc.dealer.take(); this.W.onto(T); } this.record = false; this.W.begin(); this.arc.onchange?.(); }
  // the wall is dealt again, if somebody would rather have another table
  async redeal() { if (this.wants) return; this.wants = true; const T = await this.arc.dealer.take(); this.wants = false; if (!T || this.arc.C !== this) return; const W = this.W, idle = W.state === 'idle'; if (idle) W.onto(T); else { W.level = Math.max(1, W.level); W.onto(T); W.state === 'over' ? W.wipe() : W.serve(); } this.arc.sound?.s('laid'); this.arc.onchange?.(); }

  step(dt) {
    const W = this.W, H = this.hands, arc = this.arc; this.t += dt; H.read(dt); if (!this.paused) { let t = Math.min(dt, .05); while (t > 1e-5) { const h = Math.min(t, one); W.step(h); t -= h; } }
    if (W.state === 'deal' && !this.paused && (this.dealT += dt) > 2.3 && !this.wants) { this.wants = true; arc.dealer.take().then(T => { this.wants = false; this.dealT = 0; if (arc.C === this && W.state === 'deal') W.dealt(T); }); }
    // how fast the balls run, for the sound of steel on wood
    if (arc.sound?.roll) { let v = 0, x = 0; if (!this.paused) for (const b of W.balls) if (!b.held) { const q = Math.hypot(b.vx, b.vy) * (W.T.at(b.x, b.y) < .022 ? 1 : .55); if (q > v) { v = q; x = b.x; } } arc.sound.roll(clamp(v / 2.4), x / (this.A.asp / 2)); }
  }
  // for whoever looks down at the phone: which flipper is theirs, and how it stands
  tell(s) { const W = this.W; return { side: s ? { both: 0, left: 1, right: 2, wait: 3 }[W.role(s.slot)] ?? 0 : 0, left: Math.min(9, W.me.left), up: W.state === 'over' ? 0 : W.state === 'idle' ? 2 : 1 }; }
  // what to do with whatever people are holding, a line at a time
  tip() { const H = this.hands, K = new Set([...H.seats.values()].map(s => s.kind)), sony = H.pad?.sony !== false, L = []; if (K.has('pad')) L.push(sony ? 'L1 and R1 work the flippers' : 'LB and RB work the flippers', 'Flick the left stick to shove'); if (K.has('desk')) L.push(...(H.desk.touch ? ['Touch the left side for the left flipper, the right for the right'] : ['Left and right arrows work the flippers', 'Or the two mouse buttons', 'Space shoves. Not too often'])); if (K.has('phone')) L.push('A thumb on each half of the phone', 'Give the phone a push, and the table feels it'); if (H.seats.size > 1) L.push(this.W.rule === 'versus' ? 'You take turns' : 'The flippers are shared out'); if (!L.length) L.push('Light the bulbs round everything on your wall', 'Arrows over an edge? Hit it, and the ball jumps across', 'While the lamp between them burns, a ball lost up here comes back', 'Finish a thing and its paint runs out', 'Spell the name for more points'); const n = this.t / 3.6, i = Math.floor(n) % L.length, f = n % 1; return { t: L[i], k: Math.min(1, f * 6, (1 - f) * 6), on: Math.min(1, f * 4) }; }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; const at = i => { for (const k of W.order) { const r = W.role(k); if (r === 'both' || (r === 'left') === (i % 2 === 0)) return k; } return -1; }; for (const e of ev) switch (e.k) {
      case 'bat': if (e.live) H.feel(at(e.i), .25 + .25 * Math.min(1, e.v), .35, 45); break; case 'flip': if (e.on) H.feel(at(e.i), .10, .22, 22); break; case 'pop': H.feel(null, .30, .30, 45); break; case 'sling': H.feel(null, .28, .20, 40); break; case 'done': H.feel(null, .8, .6, 240); break; case 'blaze': H.feel(null, 1, .8, 700); break; case 'drain': H.feel(null, .5, .1, 160); break; case 'tilt': H.feel(null, 1, 1, 520); break; case 'nudge': H.feel(null, .6, .2, 90); break; case 'tick': H.feel(null, 0, .10, 16); break; case 'word': case 'ladder': H.feel(null, .4, .6, 200); break;
      case 'join': this.came.set(e.slot, this.t); tell = true; break;
      case 'over': { const s = Math.round(Math.max(W.team.score, ...[...W.men.values()].map(m => m.score))); if (s > arc.best) { arc.best = s; this.record = true; arc.onbest?.(s); } tell = true; break; }
      case 'leave': case 'begin': case 'deal': case 'turn': case 'multi': case 'serve': tell = true; break;
    } if (tell) arc.onchange?.();
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, V.room.title, 'Or play with a phone'); }
  key(k, down, code) { return this.hands.key(k, down, code); }
  point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); }
}
