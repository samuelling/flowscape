// Moths on this wall: who is playing and with what, what each phone is told, and what it sounds like.
import { Night, Relief, NAMES } from './night.js';
import { View } from './view.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;

// Everybody at the wall: controllers, the mouse and the keys, one hand on the wall, and phones. Each comes down to a place, and whether something is pressed
class Crew {
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), phones: new Map(), keys: new Set(), idle: new Map(), at: null, max: 8 }); this.desk = { buttons: 0, touch: false, moved: -1e9, p: [0, 0], x: 0, y: 0 }; }
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; const i = this.free(); if (i < 0) return null; s = { slot: i, kind, what, p: [0, 0], since: performance.now(), press: false }; this.seats.set(id, s); this.idle.set(id, 0); this.game.W.join(i, NAMES[i]); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.game.W.leave(s.slot); this.game.arc.onchange?.(); }
  again() { for (const s of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) this.game.W.join(s.slot, NAMES[s.slot]); }
  // somebody pressed: that takes a seat, and the next one starts the night
  press(id, kind, what) { const had = this.seats.get(id), s = this.sit(id, kind, what); if (!s) return; this.idle.set(id, 0); if (had && performance.now() - s.since > 350) this.game.pressed(s.slot); }
  mine(s) { return this.game.W.moths.find(m => m.slot === s.slot); }
  // what everybody wants just now, by seat
  read(dt) {
    const W = this.game.W, out = new Map(), pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id);
    // a stick carries the light about, or says which way to fly
    const lead = (s, x, y, press) => { const l = hyp(x, y), k = l > .16 ? Math.min(1, (l - .16) / .74) / l : 0, m = this.mine(s), [x0, y0, x1, y1] = this.game.R.box; x *= k; y *= k; if (W.role(s.slot) === 1) { s.p = [clamp(s.p[0] + x * dt * .95, x0, x1), clamp(s.p[1] + y * dt * .95, y0, y1)]; return { on: true, x: s.p[0], y: s.p[1], press }; } return m && (x || y) ? { on: true, x: m.x + x * .20, y: m.y + y * .20, press } : { on: false, press }; };
    for (const g of pads) { const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; }, down = [0, 1, 2, 3, 5, 7].some(i => B(i) > .5), was = this.idle.get(id + '-'); if (down && was === 0) this.press(id, 'pad', g.id); this.idle.set(id + '-', down ? 1 : 0); const s = this.seats.get(id); if (s) out.set(s.slot, lead(s, (g.axes[0] || 0) + (B(15) > .5) - (B(14) > .5), (g.axes[1] || 0) + (B(13) > .5) - (B(12) > .5), down)); }
    { const s = this.seats.get('desk'), D = this.desk, K = this.keys, x = K.has('r') - K.has('l'), y = K.has('d') - K.has('u'), press = !!(D.buttons & 1) || K.has('go'); if (s) { if (x || y) D.moved = -1e9; if (x || y || (D.moved < 0 && W.role(s.slot) === 1)) out.set(s.slot, lead(s, x, y, press)); else if (this.at) { s.p = this.at.slice(); out.set(s.slot, { on: !D.touch || !!(D.buttons & 1) || W.role(s.slot) === 1, x: this.at[0], y: this.at[1], press: D.touch ? false : press }); } else out.set(s.slot, { on: false, press }); } }
    for (const [id, p] of this.phones) { const s = this.seats.get(id); if (!s) continue; out.set(s.slot, W.role(s.slot) === 1 ? { on: !!p.at, x: p.at?.[0] ?? 0, y: p.at?.[1] ?? 0, press: !!(p.bits & 1) } : { on: !!(p.fb & 1) && !!p.f, x: p.f?.[0] ?? 0, y: p.f?.[1] ?? 0, press: !!(p.fb & 2) }); }
    return out;
  }
  // ---- phones. One that points, for whoever holds the light
  phone(id, say) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { at: null, bits: 0, f: null, fb: 0, map: 0, sent: 0, buzz: (ms, s) => { if (s > .22) this.game.arc.remote?.say(id, { buzz: Math.min(400, ms) }); } }); return p; }
  aimed(id, at, bits) { const p = this.phone(id), was = p.bits; p.at = at ? [(at[0] - .5) * this.game.A.asp, at[1] - .5] : null; p.bits = bits; if (bits & 1 && !(was & 1)) this.press(id, 'phone', 'Phone'); }
  // and a finger on a drawing of the wall, for a moth. bits: 1 down, 2 a call, 4 the button, 8 it has the drawing
  finger(id, at, bits) { const p = this.phone(id), was = p.fb; p.f = at ? [(at[0] - .5) * this.game.A.asp, at[1] - .5] : null; p.fb = bits; p.map = bits & 8; if (bits & 4 && !(was & 4)) this.press(id, 'phone', 'Phone'); }
  // ---- keyboard and mouse
  key(k, down) { if (k === null) { this.keys.clear(); return true; } const w = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r', ' ': 'go', enter: 'go' }[k.toLowerCase()]; if (!w) return false; if (down) { if (!this.keys.has(w)) { if (w === 'go' || !this.seats.has('desk')) this.press('desk', 'desk', 'Keyboard'); } this.keys.add(w); } else this.keys.delete(w); return true; }
  point(what, p, how = {}) { const D = this.desk, was = D.buttons; if (how.phone) return; if (p) { this.at = p; D.moved = performance.now(); } D.touch = !!how.touch; D.buttons = what === 'up' || what === 'out' || what === 'cancel' ? 0 : how.buttons ?? (what === 'down' ? 1 : was); if (what === 'down' || (D.buttons & 1 && !(was & 1))) this.press('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse'); }
  feel(slot, strong, weak, ms) { for (const [id, s] of this.seats) if (slot === null || s.slot === slot) { if (s.kind === 'pad') this.pad?.rumble?.(strong, weak, ms, id); if (s.kind === 'phone') this.phones.get(id)?.buzz(ms, Math.max(strong, weak)); } }
}

export class Game {
  constructor(arc, pad) { Object.assign(this, { arc, A: arc.A, S: arc.surface, t: 0, record: false }); this.R = new Relief(arc.surface, arc.A.asp, arc.e.hub || [0, 0]); this.side = 'light'; this.fresh(); this.hands = new Crew(this, pad); }
  get id() { return 'moths'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return 'moths'; } get pics() { return null; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh() { const W = this.W = new Night(this.R, { seed: 1 + Math.floor(Math.random() * 1e6), gentle: this.arc.gentle, side: this.side }); this.record = false; this.hands?.again(); if (this.arc.C === this) this.arc.W = W; return W; }
  get lobby() { return this.W.state === 'lobby'; } get over() { return this.W.state === 'over'; } get fight() { return !this.lobby && !this.over; }
  setRule(r) { if (r === this.side || !['light', 'moth'].includes(r)) return; this.side = r; this.fresh(); this.arc.onchange?.(); }
  setGentle(on) { this.arc.gentle = on; this.W.gentle = on; this.arc.onchange?.(); }
  pressed() { const W = this.W; if (this.paused) return; if (W.state === 'lobby' || (W.state === 'over' && W.st > 1.4)) { this.record = false; W.begin(); this.arc.onchange?.(); } else if (W.state === 'score' && W.st > 2.4) W.st = 99; }
  // while whoever has the light is still being shown how to aim, the night waits
  get waits() { const W = this.W; if (W.state !== 'intro' || W.keeper < 0) return false; for (const [id, s] of this.hands.seats) if (s.slot === W.keeper && s.kind === 'phone') { const u = this.arc.remote?.U.get(id); return !!u && (u.step > 0 || (u.kind === 'ray' && !this.hands.phones.get(id)?.at)); } return false; }
  step(dt, M) {
    const W = this.W, H = this.hands; this.t += dt; const w = H.read(dt); if (!this.paused) { if (this.waits) W.st = Math.min(W.st, 2.0); let t = Math.min(dt, .05); while (t > 1e-5) { const h = Math.min(t, 1 / 60); W.step(h, w); t -= h; } } if ((this.next = (this.next ?? 0) - dt) < 0) { this.next = 1 / 14; this.whisper(); } this.arc.sound?.air?.(this.paused ? null : W, this.A.asp, dt);
  }
  // Each moth sees the wall on its own phone, and itself on it. Nobody else can
  whisper() {
    const R = this.arc.remote, W = this.W; if (!R) return; const q = v => Math.round(v * 1000) / 1000, X = x => q(x / this.A.asp + .5), Y = y => q(y + .5), T = W.torch; for (const [id, p] of this.hands.phones) { const s = this.hands.seats.get(id); if (s && W.role(s.slot) === 1) continue; if (!p.map && this.t - p.sent > 1.3) { p.sent = this.t; R.say(id, { map: { a: q(this.A.asp), l: this.R.lines, f: W.flames.map(f => [X(f.x), Y(f.y - .035)]), b: this.R.box.map((v, i) => i % 2 ? Y(v) : X(v)) } }); }
      const m = s && W.moths.find(m => m.slot === s.slot); R.say(id, { mo: { s: W.state, c: s ? s.slot : -1, n: W.men.size, t: W.state === 'night' ? q(W.st / W.last) : 0, w: s ? W.men.get(s.slot)?.score || 0 : 0, k: W.keeper, l: W.flames.reduce((a, f, i) => a | (f.on ? 1 << i : 0), 0), b: [X(T.bx), Y(T.by), q(T.r), q(T.k), q(T.flash)], m: m && m.st !== 'out' ? [X(m.x), Y(m.y), q(m.lit), m.dark < .5 ? 1 : 0, q(Math.min(2, m.still)), m.st === 'caught' ? 2 : m.st === 'drink' ? 1 : 0, q(m.a), q(m.open)] : 0, o: W.moths.filter(o => o !== m && o.slot >= 0 && o.st === 'in').map(o => [X(o.x), Y(o.y), o.slot]) } }); }
  }
  // for a phone that points: 1 has the light, 2 is a moth, 0 is waiting. up: 2 before the first night, 0 at the end
  tell(s) { const W = this.W; return { role: s ? W.role(s.slot) : 0, nova: W.torch.charge >= 1 ? 1 : 0, up: W.state === 'over' ? 0 : W.state === 'lobby' ? 2 : 1 }; }
  invite(R, told) {
    const H = this.hands; return { sticks: () => {}, aim: (id, at, bits) => { const had = H.seats.has(id); H.aimed(id, at && this.arc.e.spot(...at), bits); if (had !== H.seats.has(id)) told(id); }, raw: (id, a) => { const s = H.seats.get(id); if (s && this.W.role(s.slot) === 1) return false; const had = !!s; if (a.held) { if (!s && a.bits & 1) H.finger(id, null, 4 | (H.phones.get(id)?.map || 0)); else H.finger(id, null, a.bits & 1 ? 4 | (H.phones.get(id)?.map || 0) : H.phones.get(id)?.map || 0); } else H.finger(id, a.at, a.bits); if (had !== H.seats.has(id)) told(id); return true; }, gone: id => { H.rise(id); H.phones.delete(id); }, tell: u => { const s = H.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && H.free() < 0 ? 1 : 0, ...this.tell(s) }; } };
  }
  // ---- what the card on the computer says
  get stage_() { return this.W.state + this.W.n + (this.W.men.size > 1); }
  said({ touch, pad, phones }) { const W = this.W, n = W.men.size, pts = v => Math.round(v).toLocaleString(), who = s => W.men.get(s)?.name; if (W.state === 'lobby') return n ? (n > 1 ? `${n} are in. Press again to begin.` : 'Press again to begin. Anybody else can join first.') : touch ? 'Touch the wall, and you are in.' : `Press ${phones ? 'the phone, ' : ''}${pad ? 'a button on the controller, ' : ''}a key or the mouse on the wall, and you are in.`;
    if (this.waits) return `${who(W.keeper)} has the light, and aims at the two rings on the wall first.`; if (W.state === 'over') return n > 1 ? W.table.map(m => `${m.name} ${m.score}`).join(', ') + '. Press to play again.' : `${pts(W.score)} points in ${W.n} nights. ${this.record ? 'Your best yet.' : `Your best is ${pts(this.best)}.`} Press to play again.`; const left = `${W.left} of ${W.flames.length} flames burn.`; if (this.side === 'moth' && n < 2) return `Night ${W.n}. ${left} ${W.lives} ${W.lives === 1 ? 'life' : 'lives'} left. ${pts(W.score)} points.`; return n > 1 ? `Night ${W.n} of ${W.nights}. ${who(W.keeper) || 'Nobody'} has the light. ${left}` : `Night ${W.n}. ${left} ${pts(W.score)} points.`; }
  get card() { const W = this.W, one = W.men.size < 2; return { title: 'Moths', phone: 'A phone for every moth', who: i => { const r = W.role(i); return r === 1 ? ', the light' : r === 2 ? ', a moth' : ''; }, rules: one ? [['light', 'I hold the light'], ['moth', 'I am the moth']] : null, gentle: 'Gentle: a wider light, and slower moths', how: () => `<p class="small">Flames burn on the real ledges of your wall. Moths want to put them out, and whoever holds the light has to stop them until dawn.</p><p class="small"><b>The light</b> is one lamp in one hand, so everything that really stands on your wall throws a shadow, and the shadows swing when you aim to one side. Hold it on a moth until it falls in. In the dark you can only see the powder off the wings of those in a hurry. A press is a flash that lights the whole wall once; then it has to fill up again.</p><p class="small"><b>A moth</b> flies where you touch the drawing of the wall on your phone. Go slowly and nobody sees your wings. Sit still when the light comes, or behind something real, where it can’t reach.</p><p class="small">With two or more players the light goes round, and everybody has it as often. Alone, you hold the light against the wall’s own moths, which learn something new every night, or you are the moth, with three lives, and the light hunts by itself. The mouse, a finger on the wall, the left stick of a controller and a phone can all hold the light. Pause with P.</p>` }; }
  // a line for the wall while people arrive
  get word() { const n = this.W.men.size, L = n ? ['Press again to begin', n > 1 ? 'You take turns with the light' : this.side === 'light' ? 'You hold the light. Catch them before they reach the flames' : 'You are the moth. Put out the flames', 'Anybody else can still join'] : ['Press, and you are in', 'One holds the light, the others are moths', 'A phone each is best']; return L[Math.floor(this.t / 3.4) % L.length]; }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; for (const e of ev) switch (e.k) {
      case 'lit': if (e.slot >= 0) H.feel(e.slot, .5, .8, 60); break; case 'caught': H.feel(e.slot, 1, 1, 320); H.feel(W.keeper, .5, .8, 120); break; case 'drink': if (e.slot >= 0) H.feel(e.slot, .2, .6, 120); break; case 'snuff': H.feel(e.slot, .5, 1, 260); H.feel(W.keeper, 1, .3, 200); break; case 'flash': H.feel(null, .8, .4, 90); break;
      case 'over': if (W.men.size < 2 && W.score > arc.best) { arc.best = W.score; this.record = true; arc.onbest?.(W.score); } tell = true; break; case 'join': case 'leave': case 'begin': case 'night': case 'dawn': case 'go': tell = true; break;
    } if (tell) { arc.onchange?.(); if (arc.remote) for (const u of arc.remote.U.values()) arc.remote.tell(u); }
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, V.room.title, 'A phone for every moth'); }
  key(k, down, code) { return this.hands.key(k, down, code); }
  point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); }
}
