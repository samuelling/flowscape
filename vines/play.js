// Vines on this wall: who grows which, with what in their hands, what each phone is told, and what the card says.
import { Garden, Soil, FLOWERS } from './garden.js';
import { NAMES, PLANTS } from './plants.js';
import { View } from './view.js';
import { contoursOf } from '../js/lay.js';
const hyp = Math.hypot;

// Everybody at the wall. Each comes down to a direction, or a place to grow towards, and a press
class Crew {
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), phones: new Map(), keys: new Set(), idle: new Map(), at: null, max: 8, W_: new Map() }); this.desk = { touch: false, on: false, moved: -1e9, tap: 0 }; }
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; const i = this.free(); if (i < 0) return null; s = { slot: i, kind, what, since: performance.now(), leap: false }; this.seats.set(id, s); this.idle.set(id, 0); this.game.W.join(i, NAMES[i]); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.game.W.leave(s.slot); this.game.arc.onchange?.(); }
  again() { for (const s of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) this.game.W.join(s.slot, NAMES[s.slot]); }
  // the first press takes a seat, the next one begins, and from then on it is the leap
  press(id, kind, what) { const had = this.seats.get(id), s = this.sit(id, kind, what); if (!s) return; if (!had) return; if (this.game.pressed(s, performance.now() - s.since > 350)) s.leap = true; }
  read() {
    const out = this.W_, pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id); out.clear(); const put = (s, w) => { w.leap = s.leap; s.leap = false; out.set(s.slot, w); }, stick = (x, y) => { const l = hyp(x, y); return l > .32 ? { on: true, x: x / l, y: y / l } : { on: false, x: 0, y: 0 }; };
    for (const g of pads) { const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; }, down = [0, 1, 2, 3, 4, 5, 6, 7].some(i => B(i) > .5), was = this.idle.get(id + '-'); if (down && was === 0) this.press(id, 'pad', g.id); this.idle.set(id + '-', down ? 1 : 0); const s = this.seats.get(id); if (s) put(s, stick((g.axes[0] || 0) + (B(15) > .5) - (B(14) > .5), (g.axes[1] || 0) + (B(13) > .5) - (B(12) > .5))); }
    { const s = this.seats.get('desk'), D = this.desk, K = this.keys, x = K.has('r') - K.has('l'), y = K.has('d') - K.has('u'); if (s) { if (x || y) D.moved = -1e9; put(s, x || y ? stick(x, y) : this.at && D.moved > 0 && (!D.touch || D.on) ? { on: true, to: this.at } : { on: false }); } }
    for (const [id, p] of this.phones) { const s = this.seats.get(id); if (s) put(s, p.on ? { on: true, x: p.x, y: p.y } : { on: false }); } return out;
  }
  // ---- phones. bits: 1 the thumb is down and says which way, 2 a tap, 4 the button
  phone(id) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { on: false, x: 0, y: 0, b: 0 }); return p; }
  thumb(id, at, bits) { const p = this.phone(id), was = p.b; p.b = bits; p.on = !!(bits & 1) && !!at; if (p.on) { const x = at[0] * 2 - 1, y = at[1] * 2 - 1, l = hyp(x, y); if (l > .05) { p.x = x / l; p.y = y / l; } else p.on = false; } if (bits & 6 && !(was & 6)) this.press(id, 'phone', 'Phone'); }
  // ---- keyboard and mouse. A hand on the wall: the vine grows to where it is, and two taps are a leap
  key(k, down) { if (k === null) { this.keys.clear(); return true; } const w = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', ' ': 'go', enter: 'go' }[k.toLowerCase()]; if (!w) return false; if (down) { if (!this.keys.has(w) && (w === 'go' || !this.seats.has('desk'))) this.press('desk', 'desk', 'Keyboard'); this.keys.add(w); } else this.keys.delete(w); return true; }
  point(what, p, how = {}) { const D = this.desk, t = performance.now(); if (how.phone) return; if (p) { this.at = p; D.moved = t; } D.touch = !!how.touch; if (what === 'up' || what === 'out' || what === 'cancel') D.on = false; if (what === 'down') { D.on = true; const s = this.seats.get('desk'), live = s && this.game.W.state === 'grow'; if (!how.touch || !live || t - D.tap < 330) this.press('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse'); D.tap = t; } }
  feel(slot, strong, weak, ms) { for (const [id, s] of this.seats) if (slot === null || s.slot === slot) { if (s.kind === 'pad') this.pad?.rumble?.(strong, weak, ms, id); if (s.kind === 'phone' && Math.max(strong, weak) > .12) this.game.arc.remote?.say(id, { buzz: Math.min(400, ms) }); } }
}

const soils = new WeakMap();   // what a wall offers a vine is worked out once
export class Game {
  constructor(arc, pad) { const S = arc.surface; let q = soils.get(S); if (!q || q.mask !== S.mask) soils.set(S, q = { mask: S.mask, R: new Soil(S, arc.A, contoursOf(S)) }); Object.assign(this, { arc, A: arc.A, S, R: q.R, t: 0, record: false, side: 'us' }); this.fresh(); this.hands = new Crew(this, pad); }
  get id() { return 'vines'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return 'vines'; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh() { const W = this.W = new Garden(this.R, { seed: 1 + Math.floor(Math.random() * 1e6), gentle: this.arc.gentle, wild: this.side === 'wild' }); this.record = false; this.hands?.again(); if (this.arc.C === this) this.arc.W = W; return W; }
  get lobby() { return this.W.state === 'lobby'; } get over() { return this.W.state === 'over'; } get fight() { return !this.lobby && !this.over; } take() { return this.W.take(); }
  setRule(r) { if (r === this.side || !['us', 'wild'].includes(r)) return; this.side = r; this.W.wild = r === 'wild'; this.arc.onchange?.(); }
  setGentle(on) { this.arc.gentle = on; this.W.gentle = on; this.arc.onchange?.(); }
  // true if it was a press in the middle of growing
  pressed(s, sure) { const W = this.W; if (this.paused) return false; if (W.state === 'grow') return true; if (!sure) return false; if (W.state === 'lobby' || (W.state === 'over' && W.st > 1.4)) { this.record = false; W.begin(); this.arc.onchange?.(); } else if (W.state === 'bloom' && W.st > 2.6) W.st = 99; return false; }
  step(dt) { this.t += dt; const w = this.hands.read(); if (!this.paused) this.W.step(Math.min(dt, .05), w); if ((this.next = (this.next ?? 0) - dt) < 0) { this.next = .09; this.whisper(); } this.arc.sound?.air?.(this.paused ? null : this.W, this.A.asp, dt); }
  // each phone hears how its own vine is
  whisper() { const Q = this.arc.remote, W = this.W; if (!Q) return; const n = W.men.size; for (const id of this.hands.phones.keys()) { const s = this.hands.seats.get(id), v = s && W.vines.find(v => v.slot === s.slot), m = s && W.men.get(s.slot); Q.say(id, { vi: { s: W.state, c: s ? s.slot : -1, n, k: W.n, f: m?.flowers || 0, m: FLOWERS, l: W.lives, a: v ? (v.live || v.st === 'seed' ? 1 : v.st === 'won' ? 2 : 0) : 0, sap: v ? Math.round(v.sap * 20) / 20 : 0, r: v?.ride ? 1 : 0, h: v ? Math.round(v.a * 100) / 100 : 0, w: W.winner ? W.winner.slot : -9 } }); } }
  tell() { return { role: 0, up: this.W.state === 'over' ? 0 : 1 }; }
  invite(R, told) { const H = this.hands; return { sticks: () => {}, aim: () => {}, raw: (id, a) => { const had = H.seats.has(id); H.thumb(id, a.held ? null : a.at, a.held ? (a.bits & 1 ? 4 : 0) : a.bits); if (had !== H.seats.has(id)) told(id); return true; }, gone: id => { H.rise(id); H.phones.delete(id); }, tell: u => { const s = H.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && H.free() < 0 ? 1 : 0, ...this.tell() }; } }; }
  // ---- what the card on the computer says
  get stage_() { return this.W.state + this.W.n + this.W.lives + (this.W.men.size > 1) + this.side; }
  said({ touch, pad, phones }) {
    const W = this.W, n = W.men.size; if (W.state === 'lobby') return n ? n > 1 ? `${n} are in. Press again to begin.` : 'Press again to begin. Anybody else can join first.' : touch ? 'Touch the wall, and you are in.' : `Press ${phones ? 'the phone, ' : ''}${pad ? 'a button on the controller, ' : ''}a key or the mouse on the wall, and you are in.`;
    if (W.state === 'over') return n > 1 ? W.table.map(m => `${m.name} ${m.flowers}`).join(', ') + '. Press to play again.' : `${W.score} ${W.score === 1 ? 'garden' : 'gardens'} won. ${this.record ? 'Your best yet.' : `Your best is ${this.best}.`} Press to play again.`; if (n < 2) return `Garden ${W.n}, against ${W.thorns} ${W.thorns === 1 ? 'bramble' : 'brambles'}. ${W.lives} ${W.lives === 1 ? 'life' : 'lives'} left.`; return `Round ${W.n}. ${[...W.men.values()].map(m => `${m.name} ${m.flowers}`).join(', ')}.`;
  }
  get card() { const one = this.W.men.size < 2; return { title: 'Vines', inks: PLANTS.map(p => p.css), phone: 'A phone for every vine', who: i => ', ' + PLANTS[i % 8].full, rules: one ? null : [['us', 'Only us'], ['wild', 'Brambles grow too']], gentle: 'Gentle: slower, and the first crash is forgiven', how: () => `<p class="small">Everybody grows a vine, and it never stops. Say which way it should go: with a thumb on the phone, the left stick, the arrow keys, or just by pointing at the wall.</p><p class="small"><b>Grow into a vine</b>, anybody’s or your own, and yours withers. <b>The last one growing bursts into bloom.</b> Three flowers win.</p><p class="small"><b>Real edges are what you climb.</b> Come close to a shelf, a frame or the corner of the room at a slant, and your vine takes hold and runs along it nearly twice as fast. There is room for three beside each other. Steer away and it lets go. What stands out from the wall it goes round.</p><p class="small"><b>The leap.</b> Climbing fills your vine with sap. When three sparks circle its tip, press, and it lets go of the wall for a moment and crosses anything. Others can grow through under the arch.</p><p class="small">Alone, you grow against the brambles that belong to the wall. There is one more in every garden, they get cleverer, and you have three lives.</p>` }; }
  // a line for the wall while people arrive
  get word() { const n = this.W.men.size, L = n ? ['Press again to begin', 'Never grow into a vine', 'Real edges make you faster', 'Last one growing bursts into bloom', 'Anybody else can still join'] : ['Press, and you are in', 'Everybody grows a vine', 'Real edges make you faster', 'Last one growing bursts into bloom']; return L[Math.floor(this.t / 3.4) % L.length]; }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; for (const e of ev) { const s = e.v && e.v.slot >= 0 ? e.v.slot : -1; switch (e.k) {
      case 'cling': if (s >= 0) H.feel(s, .1, .30, 16); break; case 'ripe': if (s >= 0) H.feel(s, .1, .5, 45); break; case 'leap': if (s >= 0) H.feel(s, .4, .7, 60); break; case 'land': if (s >= 0) H.feel(s, .5, .3, 40); break; case 'bump': if (s >= 0) H.feel(s, .4, .2, 30); break; case 'mercy': if (s >= 0) H.feel(s, .7, .7, 160); break; case 'wither': if (s >= 0) H.feel(s, 1, .7, 340); break; case 'go': H.feel(null, .3, .6, 70); tell = true; break; case 'bloom': if (s >= 0) H.feel(s, .5, 1, 400); tell = true; break;
      case 'over': if (W.men.size < 2 && W.score > arc.best) { arc.best = W.score; this.record = true; arc.onbest?.(W.score); } tell = true; break; case 'join': case 'leave': case 'begin': case 'sprout': tell = true; break;
    } } if (tell) { arc.onchange?.(); if (arc.remote) for (const u of arc.remote.U.values()) arc.remote.tell(u); }
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, V.room.title, 'A phone for every vine'); }
  key(k, down) { return this.hands.key(k, down); } point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); }
}
