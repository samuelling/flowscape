// Everybody who flies, whatever they hold: a controller each, the keyboard and mouse, one hand on the wall, or a phone, which points like a laser or has a thumb on each side. Each turns into the same few wishes.
import { NAMES, pilot } from './world.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hyp = Math.hypot, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const KEYS = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', ' ': 'dash', shift: 'tether', e: 'nova', q: 'nova', f: 'fire', enter: 'fire', x: 'fire' };
export class Players {
  // game: { W, state } ; pad: the page's own controller, which knows a DualSense from the inside
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), keys: new Set(), phones: new Map(), idle: new Map(), at: null, onchange: null, max: 4 }); this.desk = { keyed: -1e9, down: 0, held: false, dash: 0, nova: 0, buttons: 0, touch: false }; }
  get W() { return this.game.W; }
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; let i = this.free(); if (i < 0 && kind !== 'bot') { const b = [...this.seats].reverse().find(([, q]) => q.kind === 'bot'); if (b) { this.rise(b[0]); i = this.free(); } } if (i < 0) return null; s = { slot: i, kind, what }; this.seats.set(id, s); this.idle.set(id, 0); this.W.join(i, NAMES[i]); this.onchange?.(); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.W.leave(s.slot); this.onchange?.(); }
  // after the world was made anew, everybody is still in their seat
  again() { for (const s of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) this.W.join(s.slot, NAMES[s.slot]); }
  bots(n) { const L = [...this.seats].filter(([, s]) => s.kind === 'bot'); while (L.length > n) this.rise(L.pop()[0]); for (let i = L.length; i < n; i++) if (!this.sit('bot' + i + Math.random(), 'bot', 'Wingman')) break; }
  ship(s) { return this.W.ships.find(q => q.slot === s.slot); }

  // ---- help with aiming. pull: how much of the way it goes by itself
  bend(s, a, wide, pull) { let best = null, bs = wide; for (const q of [...this.W.rocks, ...this.W.foes]) { const dx = q.x - s.x, dy = q.y - s.y, d = hyp(dx, dy); if (d > .8) continue; const t = d / 1.5, w = Math.atan2(dy + ((q.vy || 0) - s.vy * .35) * t, dx + ((q.vx || 0) - s.vx * .35) * t), off = Math.max(0, Math.abs(turn(w - a)) - Math.atan(q.r / Math.max(d, .01)) * .6); if (off < bs && this.W.A.sees(s.x, s.y, q.x, q.y)) { bs = off; best = w; } } return best === null ? a : a + turn(best - a) * pull; }
  prey(s, far = .72) { let best = null, bs = far; for (const q of [...this.W.foes, ...this.W.rocks]) { if ((q.born ?? 0) > 0) continue; const d = hyp(q.x - s.x, q.y - s.y) - q.r - (q.k ? .06 : 0); if (d < bs && this.W.A.sees(s.x, s.y, q.x, q.y)) { bs = d; best = q; } } if (!best) return null; const d = hyp(best.x - s.x, best.y - s.y), t = d / 1.5; return Math.atan2(best.y + ((best.vy || 0) - s.vy * .35) * t - s.y, best.x + ((best.vx || 0) - s.vx * .35) * t - s.x); }

  // ---- controllers
  stick(g) {
    const B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; }, dead = (x = 0, y = 0) => { const m = hyp(x, y), k = clamp((m - .15) / .78); return m > .15 ? [x / m * k ** 1.25, y / m * k ** 1.25, k] : [0, 0, 0]; }; let [mx, my, m] = dead(g.axes[0], g.axes[1]); const [ax, ay, am] = dead(g.axes[2], g.axes[g.mapping === 'standard' ? 3 : 5]), px = (B(15) > .5) - (B(14) > .5), py = (B(13) > .5) - (B(12) > .5); if (px || py) { const q = hyp(px, py); mx = px / q; my = py / q; m = 1; }
    return { mx, my, ax: am > .25 ? ax : 0, ay: am > .25 ? ay : 0, fire: am > .25 || B(7) > .3 || B(0) > .5, dash: B(5) > .5 || B(1) > .5 || B(10) > .5, tether: B(6) > .3 || B(4) > .5, nova: B(2) > .5 || B(3) > .5 || B(11) > .5, any: m > .5 || am > .5 || g.buttons.some((b, i) => i !== 9 && i !== 8 && i !== 16 && B(i) > .5) };
  }
  // what everybody wants, by seat
  read(dt) {
    const W = this.W, out = new Map(), now = performance.now(), live = this.game.mode !== 'menu'; if (!live) return out; const pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index));
    for (const g of pads) { const id = 'pad' + g.index, c = this.stick(g); if (!this.seats.has(id)) { if (!c.any) { this.idle.set(id + '-', 1); continue; } if (!this.idle.get(id + '-')) continue; this.sit(id, 'pad', g.id); }   // let go of everything once first, so the press that opened the game does nothing in it
      this.put(out, id, c, true, dt); }
    for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id);
    if (this.seats.has('desk')) this.put(out, 'desk', this.hands(now), false, dt); for (const [id, p] of this.phones) if (this.seats.has(id)) { if (p.D) { const c = this.follow(p.D, this.ship(this.seats.get(id)), p.at, now); c.own = !(p.D.buttons & 1); this.put(out, id, c, false, dt); continue; } let c = p.c; if (!c.ax && !c.ay && !c.fire && this.game.fight) { const q = this.ship(this.seats.get(id)), a = q?.alive ? this.prey(q, .5) : null; if (a !== null) c = { ...c, ax: Math.cos(a), ay: Math.sin(a), fire: true, own: true }; } this.put(out, id, c, true, dt); }   // a phone whose right thumb rests shoots by itself
    for (const [id, s] of this.seats) if (s.kind === 'bot') { const q = this.ship(s); if (q) out.set(s.slot, pilot(W, q, .55)); } return out;
  }
  put(out, id, c, help, dt) {
    const s = this.seats.get(id), q = s && this.ship(s); if (!q) return; const busy = c.mx || c.my || (c.fire && !c.own) || c.dash || c.tether || c.nova; this.idle.set(id, busy ? 0 : (this.idle.get(id) || 0) + dt); if (this.idle.get(id) > 75 && this.W.ships.length > 1) return this.rise(id);   // asleep, or gone: somebody else can have the seat
    if (help && c.fire) { let a = c.ax || c.ay ? Math.atan2(c.ay, c.ax) : q.a; a = c.ax || c.ay ? this.bend(q, a, .20, .65) : this.bend(q, a, .60, .9); c = { ...c, ax: Math.cos(a), ay: Math.sin(a) }; } out.set(s.slot, c);
  }

  // ---- phones. Whatever they send, there is a place to keep it
  phone(id, say) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { c: {}, D: null, at: null, buzz: (ms, s) => { if (s > .22) say({ buzz: Math.min(400, ms) }); } }); p.D = null; return p; }
  // one that points. at: where in the scan's picture, or nothing. The first press takes a seat, and a short one is a dash
  aimed(id, at, bits, say) { const p = this.phones.get(id) || this.phone(id, say), D = p.D ||= { buttons: 0, down: 0, dash: 0, nova: 0, held: true }, was = D.buttons, t = performance.now(); p.at = at ? [(at[0] - .5) * this.W.A.asp, at[1] - .5] : null; D.buttons = bits & 3; if (bits & 1 && !(was & 1)) { D.down = t; D.held = !this.seats.has(id); if (D.held) this.sit(id, 'phone', 'Phone'); } if (!(bits & 1) && was & 1 && !D.held && t - D.down < 340) D.dash = t + 90; }

  // ---- keyboard and mouse, or one hand alone: then the ship flies to wherever it points, and shoots by itself
  key(k, down) { if (k === null) { this.keys.clear(); return true; } const w = KEYS[k.toLowerCase()]; if (!w) return false; if (down) { if (!this.keys.has(w) && 'udlr'.includes(w)) this.desk.keyed = performance.now(); this.keys.add(w); this.sit('desk', 'desk', 'Keyboard and mouse'); } else this.keys.delete(w); return true; }
  // p: where on the wall, or null when it has left
  point(what, p, how = {}) { const D = this.desk, was = D.buttons, t = performance.now(); if (p) this.at = p; D.touch = !!how.touch; D.buttons = what === 'up' && how.touch ? 0 : how.buttons ?? (what === 'down' ? 1 : what === 'up' || what === 'cancel' ? 0 : was); if (what === 'out' || what === 'cancel') { D.buttons = 0; if (how.touch) this.at = null; return; } if (what === 'down') { this.sit('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse'); } if (D.buttons & 1 && !(was & 1)) { D.down = t; D.from = p; } if (!(D.buttons & 1) && was & 1) { if (t - D.down < 260 && (!D.from || !p || hyp(p[0] - D.from[0], p[1] - D.from[1]) < .05)) D.dash = t + 90; D.held = false; } if (how.touch && what === 'up') this.at = null; }
  hands(now) {
    const K = this.keys, D = this.desk, s = this.ship(this.seats.get('desk')), c = { mx: 0, my: 0, ax: 0, ay: 0 }; if (!s) return c; const x = K.has('r') - K.has('l'), y = K.has('d') - K.has('u'); if (x || y) D.keyed = now; const twin = now - D.keyed < 9000, at = this.at, fight = this.game.fight;
    if (twin) { const m = hyp(x, y) || 1; c.mx = x / m; c.my = y / m; if (at && !D.touch) { c.ax = at[0] - s.x; c.ay = at[1] - s.y; c.fire = !!(D.buttons & 1) || K.has('fire'); } else { const a = this.prey(s); if (a !== null) { c.ax = Math.cos(a); c.ay = Math.sin(a); c.fire = fight || K.has('fire'); } } if (D.buttons & 1 && at && !D.touch) c.fire = true; }
    else Object.assign(c, this.follow(D, s, at, now)); c.dash ||= K.has('dash'); c.tether = K.has('tether') || !!(D.buttons & 2); c.nova ||= K.has('nova'); if (twin) c.nova ||= now < D.nova; return c;
  }
  // round whatever is in the way to where a hand points. D: what that hand presses, and its map of the way there
  follow(D, s, at, now) {
    const c = { mx: 0, my: 0, ax: 0, ay: 0 }, fight = this.game.fight; if (!s) return c;
    if (at) { let dx = at[0] - s.x, dy = at[1] - s.y; const d = hyp(dx, dy), m = clamp((d - .012) / .11); if (d > .05 && !this.W.A.sees(s.x, s.y, at[0], at[1])) { if (!(now < D.mapT)) { D.map = this.W.A.flow([{ x: at[0], y: at[1] }], D.map); D.mapT = now + 160; } const q = this.W.A.way(D.map, s.x, s.y); if (q && (q[0] || q[1])) { dx = q[0]; dy = q[1]; } } const l = hyp(dx, dy) || 1; c.mx = dx / l * m; c.my = dy / l * m; }
    const a = this.prey(s); if (a !== null && (fight || D.buttons & 1)) { c.ax = Math.cos(a); c.ay = Math.sin(a); c.fire = true; } else if (D.buttons & 1 && !fight) c.fire = true; if (D.buttons & 1 && now - D.down > 480 && !D.held) { D.held = true; D.nova = now + 90; } c.dash = now < D.dash; c.nova = now < D.nova; c.tether = !!(D.buttons & 2); return c;
  }

  // ---- what they feel
  feel(slot, strong, weak = strong, ms = 90) {
    for (const [id, s] of this.seats) { if (slot !== null && s.slot !== slot) continue; if (s.kind === 'pad') { const g = navigator.getGamepads()[+id.slice(3)]; if (this.pad?.live && this.pad.g?.index === g?.index) this.pad.rumble(strong, weak, ms); else try { g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) })?.catch?.(() => {}); } catch { /* not every one can */ } } else if (s.kind === 'phone') this.phones.get(id)?.buzz?.(Math.round(ms * clamp(.35 + strong)), strong); }
  }
}
