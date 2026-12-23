// Who holds which flipper: a controller each, the keyboard, the mouse, one hand on the wall, a phone, or the machine. All any of them can say is left, right, and a shove.
import { Players } from '../kessler/players.js';
import { Pilot } from './world.js';
const KEYS = { arrowleft: 'L', a: 'L', z: 'L', shiftleft: 'L', arrowright: 'R', d: 'R', '/': 'R', shiftright: 'R', arrowdown: 'LR', enter: 'LR', ' ': 'shove', arrowup: 'shove', w: 'shove' };
export class Hands extends Players {
  constructor(game, pad) { super(game, pad); this.was = new Map(); this.held = new Set(); this.machines = new Map(); }
  rise(id) { const s = this.seats.get(id); if (s) this.was.delete(s.slot); this.machines.delete(id); super.rise(id); }
  // what somebody holds down just now, told only when it changes
  hold(id, kind, what, L, R, shove = 0) {
    let s = this.seats.get(id); if (!s) { if (!L && !R) return; s = this.sit(id, kind, what); if (!s) return; this.was.set(s.slot, { L: true, R: true }); }   // the press that takes a seat does nothing else
    const q = this.was.get(s.slot) || { L: false, R: false }; this.was.set(s.slot, { L, R, shove }); this.idle.set(id, 0); for (const [k, v] of [['L', L], ['R', R]]) if (q[k] !== v) this.game.pressed(s.slot, k, v); if (shove && !q.shove) this.game.shoved(s.slot, shove);
  }
  read(dt) {
    const pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id);
    for (const g of pads) { const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; }, L = B(4) > .5 || B(6) > .35 || B(14) > .5, R = B(5) > .5 || B(7) > .35 || B(15) > .5 || B(1) > .5 || B(0) > .5, x = g.axes[0] || 0, y = g.axes[1] || 0; if (!this.seats.has(id) && !this.idle.get(id + '-')) { if (!L && !R) this.idle.set(id + '-', 1); continue; } this.hold(id, 'pad', g.id, L, R, Math.hypot(x, y) > .75 ? (Math.abs(x) > .3 ? Math.sign(x) : .01) : 0); }
    for (const [id, p] of this.phones) { const c = p.c; this.hold(id, 'phone', 'Phone', !!c.fire, !!c.dash, c.tether ? -1 : c.nova ? 1 : 0); }
    for (const [id, s] of this.seats) { if (s.kind === 'bot') this.think(id, s); else if (this.W.rule === 'versus' && this.W.role(s.slot) === 'wait') this.idle.set(id, 0); else if ((this.idle.get(id) || 0) > 100 && this.seats.size > 1) this.rise(id); else this.idle.set(id, (this.idle.get(id) || 0) + dt); }
  }
  // the machine plays by looking, like everybody else, and only its own flippers. When turns are taken it tires, so nobody waits long for it
  think(id, s) { const W = this.W; let m = this.machines.get(id); if (!m || m.T !== W.T) { const P = { T: W.T, long: W.long, get balls() { return W.balls; }, get t() { return W.t; }, flips: W.flips.map(f => ({ i: f.i, s: f.s, k: f.k, x: f.x, y: f.y, down: false })) }; m = { T: W.T, P, B: new Pilot(P, { seed: 3 + s.slot * 7, skill: .62 }) }; this.machines.set(id, m); } m.B.tired = W.rule === 'versus' && W.men.size > 1 ? Math.max(0, Math.min(.85, (W.t - W.since - 16) / 40)) : 0; m.B.step(); if (W.role(s.slot) === 'wait') for (const f of m.P.flips) f.down = false; const any = s => m.P.flips.some(f => f.s === s && f.down); let L = any(1), R = any(-1); const role = W.role(s.slot); if (role === 'left') { R = false; } if (role === 'right') { L = R; R = false; } if (W.state === 'aim' && W.st > 1.6 + s.slot * .2 && (role === 'both' || ![...this.seats.values()].some(q => q.kind !== 'bot'))) L = true; const q = this.was.get(s.slot) || {}; this.was.set(s.slot, { L, R }); if (!!q.L !== L) W.press(s.slot, 'L', L); if (!!q.R !== R) W.press(s.slot, 'R', R); }

  // ---- keyboard, mouse, one hand on the wall: one seat between them
  key(k, down, code = '') { if (k === null) { this.held.clear(); this.desk0(); return true; } const w = KEYS[(k === 'Shift' ? code : k).toLowerCase()]; if (!w) return false; if (w === 'shove') { if (down && this.seats.has('desk')) this.game.shoved(this.seats.get('desk').slot, this.held.has('L') && !this.held.has('R') ? -1 : this.held.has('R') && !this.held.has('L') ? 1 : .01); else if (down) { this.held.add('L'); this.desk0(); this.held.delete('L'); this.desk0(); } return true; } for (const c of w) down ? this.held.add(c) : this.held.delete(c); this.desk.keyed = performance.now(); this.desk0(); return true; }
  desk0() { const D = this.desk; this.hold('desk', 'desk', D.touch ? 'A hand on the wall' : 'Mouse and keys', this.held.has('L') || !!D.L, this.held.has('R') || !!D.R); }
  // The mouse has a button for each. A finger, or a hand on the wall, works the flipper on its own side; two fingers work both
  point(what, p, how = {}) {
    const D = this.desk; D.touch = !!how.touch; this.fingers ||= new Map(); if (how.touch) { const id = how.id ?? 0; if (what === 'down' && p) this.fingers.set(id, p[0] < this.W.T.fx ? 'L' : 'R'); if (what === 'up' || what === 'cancel' || what === 'out') this.fingers.delete(id); const F = [...this.fingers.values()]; D.L = F.includes('L'); D.R = F.includes('R'); if (what === 'down' || what === 'up' || what === 'cancel' || what === 'out') this.desk0(); return; }
    const b = what === 'out' || what === 'cancel' ? 0 : how.buttons ?? 0; if (what === 'move' && b === (D.buttons || 0)) return; D.buttons = b; D.L = !!(b & 1); D.R = !!(b & 2); D.keyed = -1e9; this.desk0();
  }
}
