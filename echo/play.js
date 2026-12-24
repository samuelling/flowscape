// Echo on this wall: who can sing here, whose baton is whose, what a phone, a mouse, a stick or a key means for it, and what everybody is told.
import { Soil } from '../js/soil.js';
import { contoursOf, Lay } from '../js/lay.js';
import { castOf } from './cast.js';
import { Choir, LIVES } from './choir.js';
import { View, CREW } from './view.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;

// What belongs to whom on the wall, cell by cell: which of the singers, and how far inside of its outline. And how fast sound runs there: slower in a thing, and swallowed where the light ends
export function owned(cast, R, asp) {
  const h = 360, w = Math.round(h * asp), D = new Float32Array(w * h * 4), M = new Float32Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ((i + .5) / w - .5) * asp, y = (j + .5) / h - .5, k = (j * w + i) * 4, e = R.rimd.at(x, y), t = R.thing.at(x, y); D[k + 1] = -1; D[k + 3] = M[k + 3] = 1; M[k] = .25 * (t < 0 ? .42 : 1); M[k + 1] = e < -.004 ? 0 : .88 + .1140 * Math.min(1, Math.max(0, e) / .055) ** .5; }
  cast.forEach((g, n) => { const N = g.P.length, F = g.P.map(p => hyp((p[0] - g.x) / g.a, (p[1] - g.y) / g.b)), far = Math.max(...F), s = Math.min(g.a, g.b); for (let j = Math.max(0, Math.floor((g.y - far * g.b + .5) * h)); j < Math.min(h, (g.y + far * g.b + .5) * h + 1); j++) for (let i = Math.max(0, Math.floor(((g.x - far * g.a) / asp + .5) * w)); i < Math.min(w, ((g.x + far * g.a) / asp + .5) * w + 1); i++) { const x = ((i + .5) / w - .5) * asp - g.x, y = (j + .5) / h - .5 - g.y, r = hyp(x / g.a, y / g.b), t = (((Math.atan2(y / g.b, x / g.a) + Math.PI / 2) / (2 * Math.PI) + 1) % 1) * N, q = Math.floor(t), f = t - q, e = (F[q % N] * (1 - f) + F[(q + 1) % N] * f - r) * s, k = (j * w + i) * 4; if (e > 0 && e > (D[k] ? D[k + 1] : 0)) { D[k] = n + 1; D[k + 1] = e; if (g.kind !== 2) M[k] = .25 * .42; } } });
  return { D, M, w, h };
}

// Everybody at the wall. Each comes down to a place on it and a press
class Band {
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), phones: new Map(), keys: new Set(), idle: new Map(), max: 6 }); }
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; const i = this.free(); if (i < 0) return null; s = { slot: i, kind, what, since: performance.now(), at: null, held: false }; this.seats.set(id, s); this.game.W.join(i, CREW[i][0]); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.game.W.leave(s.slot); this.game.arc.onchange?.(); }
  again() { for (const s of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) this.game.W.join(s.slot, CREW[s.slot][0]); }
  // the first press takes a baton, the next one begins, and from then on it counts
  press(id, kind, what, at) { const had = this.seats.get(id), s = this.sit(id, kind, what); if (!s) return; if (at) s.at = at; if (this.game.pressed(s, had && performance.now() - s.since > 350)) this.game.W.tap(s.slot, ...(s.at || [])); }
  put(s) { if (s.at) this.game.W.aim(s.slot, s.at[0], s.at[1], s.held); else this.game.W.aim(s.slot, null, null, s.held); }
  // from one singer to the next in the direction a stick or a key says
  hop(s, dx, dy) { const S = this.game.W.S, a = s.at || [0, 0], l = hyp(dx, dy) || 1, now = this.game.W.under(...a); let b = null, v = 1e9; for (const q of S) { if (q.i === now) continue; const x = q.x - a[0], y = q.y - a[1], f = (x * dx + y * dy) / l, o = Math.abs(x * dy - y * dx) / l; if (f < .02 || o > f * 1.6 + .02) continue; const c = f + o * 1.8; if (c < v) { v = c; b = q; } } if (b) s.at = [b.x, b.y]; else if (now < 0) { const q = S.reduce((p, c) => hyp(c.x - a[0], c.y - a[1]) < hyp(p.x - a[0], p.y - a[1]) ? c : p); s.at = [q.x, q.y]; } }
  read() {
    const pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id);
    for (const g of pads) { const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : b.pressed ? 1 : b.value) : 0; }, down = [0, 1, 2, 3, 5, 7, 9].some(i => B(i) > .5), was = this.idle.get(id), x = (g.axes[0] || 0) + (B(15) > .5) - (B(14) > .5), y = (g.axes[1] || 0) + (B(13) > .5) - (B(12) > .5), on = hyp(x, y) > .55; if (was && down && !was.down) this.press(id, 'pad', g.id); const s = this.seats.get(id); if (s) { s.held = down; if (on && !(was?.on)) this.hop(s, x, y); } this.idle.set(id, { down, on: was?.on ? hyp(x, y) > .32 : on }); }
    for (const s of this.seats.values()) this.put(s);
  }
  // ---- phones. bits: 1 while the thumb is down
  aimed(id, at, bits) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { b: 0 }); const was = p.b; p.b = bits; const A = this.game.A, q = at ? [(at[0] - .5) * A.asp, at[1] - .5] : null, s = this.seats.get(id); if (s) { if (q) s.at = q; s.held = !!(bits & 1); this.put(s); } if (bits & 1 && !(was & 1)) this.press(id, 'phone', 'Phone', q); }
  // ---- keyboard and mouse. The number keys are the singers, from left to right
  key(k, down) {
    if (k === null) { this.keys.clear(); const s = this.seats.get('desk'); if (s) s.held = false; return true; } const K = k.toLowerCase(), d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[K], go = K === ' ' || K === 'enter', n = /^[1-9]$/.test(K) ? +K - 1 : -1; if (!d && !go && n < 0) return false; const had = this.keys.has(K); if (down) this.keys.add(K); else this.keys.delete(K); const s = this.seats.get('desk'); if (s) s.held = this.keys.size > 0 && [...this.keys].some(q => q === ' ' || q === 'enter' || /[1-9]/.test(q)); if (!down || had) return true;
    if (d) { if (s) this.hop(s, ...d); else this.press('desk', 'desk', 'Keyboard'); return true; } let at = null; if (n >= 0) { const q = [...this.game.W.S].sort((a, b) => a.x - b.x)[n]; if (!q) return true; at = [q.x, q.y]; } this.press('desk', 'desk', 'Keyboard', at); return true;
  }
  point(what, p, how = {}) { if (how.phone) return; const s = this.seats.get('desk'); if (s) { if (p) s.at = p; if (what === 'up' || what === 'cancel') s.held = false; if (what === 'out') { s.held = false; s.at = null; } } if (what === 'down') { this.press('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse', p); const q = this.seats.get('desk'); if (q) q.held = true; } }
  feel(slot, strong, weak, ms) { for (const [id, s] of this.seats) if (slot === null || slot === undefined || s.slot === slot) { if (s.kind === 'pad') this.pad?.rumble?.(strong, weak, ms, id); if (s.kind === 'phone') this.game.arc.remote?.say(id, { buzz: ms, thud: Math.round(strong * 10) }); } }
}

const walls = new WeakMap();   // who can sing here is worked out once
export class Game {
  constructor(arc, pad) {
    const S = arc.surface; let q = walls.get(S); if (!q || q.mask !== S.mask) { const K = contoursOf(S), L = arc.e.lying?.s === S && arc.e.lying.A ? arc.e.lying.A : new Lay(S, K), R = new Soil(S, arc.A, K), cast = castOf(S, arc.A, K, L); if (cast.length < 4) throw Object.assign(new Error('choir'), { sorry: 'There is too little room for a choir here' }); walls.set(S, q = { mask: S.mask, R, cast, own: owned(cast, R, R.asp) }); }
    Object.assign(this, { arc, A: arc.A, asp: q.R.asp, S, R: q.R, cast: q.cast, own: q.own, t: 0, record: false, turns: false }); this.fresh(); this.hands = new Band(this, pad);
  }
  get id() { return 'echo'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return this.turns ? 'turns' : 'song'; } get side() { return this.mode; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh() { const W = this.W = new Choir(this.A, this.cast, { seed: 1 + Math.floor(Math.random() * 1e6), gentle: this.arc.gentle, rule: this.mode }); this.hands?.again(); if (this.arc.C === this) this.arc.W = W; return W; }
  get lobby() { return this.W.state === 'lobby'; } get over() { return this.W.state === 'board'; } get fight() { return !this.lobby && !this.over; } take() { return this.W.take(); }
  setRule(r) { const t = r === 'turns'; if (t === this.turns) return; this.turns = t; this.fresh(); this.arc.sound?.hush?.(); this.arc.onchange?.(); } setGentle(on) { this.arc.gentle = on; if (this.W.gentle !== on) { this.W.gentle = on; } this.arc.onchange?.(); }
  get table() { return [...this.W.men.values()].sort((a, b) => this.turns ? b.lives - a.lives || b.right - a.right : b.roses - a.roses); }
  // true if it was meant for a singer
  pressed(s, sure) { const W = this.W; if (this.paused) return false; if (W.state !== 'lobby' && W.state !== 'board') return true; if (!sure) return W.state === 'lobby'; if (W.state === 'lobby' || W.st_ > 1.5) { this.record = false; W.begin(); this.arc.onchange?.(); } return false; }
  step(dt) { this.t += dt; const W = this.W, s = this.arc.sound; this.hands.read(); if (!this.paused) { let d = s?.sync ? s.sync(W.T, Math.min(dt, .25)) : Math.min(dt, .25); while (d > 1e-6) { const q = Math.min(d, 1 / 50); W.step(q); d -= q; } } else if (s?.base !== undefined && s.base !== null) s.base = null; s?.air?.(this.paused ? null : W, this.A.asp, dt); const r = this.role; if (r !== this.role_) { this.role_ = r; this.told_(); } }
  told_() { const Q = this.arc.remote; if (Q) for (const u of Q.U.values()) Q.tell(u); }
  // what everybody's phone has to know: 0 before a song, 1 listen, 2 whose turn it is (and who), 3 the wall sings by itself, 4 hold the last chord
  get role() { const W = this.W, s = W.state; return s === 'lobby' || s === 'board' || s === 'bow' ? 0 : s === 'answer' ? 20 + (W.cue && !W.cue.bad && W.cue.N[W.got] ? W.slotOf(W.cue.N[W.got]) + 1 : 9) : s === 'turn' ? 20 + W.who + 1 : s === 'glad' || s === 'finale' ? 3 : s === 'last' ? 4 : 1; }
  tell(s) { const r = this.role; return { role: r >= 20 ? (r === 29 ? 1 : s && s.slot === r - 21 ? 2 : 5) : r, up: this.over ? 0 : this.lobby ? 2 : 1, name: r >= 20 && r < 29 && s && s.slot !== r - 21 ? CREW[r - 21]?.[0] || '' : '' }; }
  invite(R, told) { const H = this.hands; return { sticks: () => {}, aim: (id, at, bits) => { const had = H.seats.has(id); H.aimed(id, at && this.arc.e.spot(...at), bits); if (had !== H.seats.has(id)) told(id); }, gone: id => { H.rise(id); H.phones.delete(id); }, tell: u => { const s = H.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && H.free() < 0 ? 1 : 0, ...this.tell(s) }; } }; }
  // ---- what the card on the computer says
  get stage_() { const W = this.W; return W.state + W.n + W.round + (W.men.size > 1); }
  said({ touch, pad, phones }) {
    const W = this.W, n = W.men.size; if (W.state === 'lobby') return n ? n > 1 ? `${n} batons. Press again, and it begins.` : 'Press again, and it begins. Anybody else can join first.' : touch ? 'Touch the wall, and you have a baton.' : `Press ${phones ? 'the phone, ' : ''}${pad ? 'a button on the controller, ' : ''}a key or the mouse on the wall, and you have a baton.`;
    if (this.turns) { const T = [...W.men.values()].map(m => `${m.name} ${m.out ? 'is out' : m.lives + (m.lives === 1 ? ' life' : ' lives')}`).join(', '); return W.state === 'board' ? `${W.len} in a row${W.whole ? ', all of it, by heart' : ''}. ${this.record ? 'Your longest yet. ' : ''}Press for another.` : `${W.chain?.length || 0} in the row. ${T}.`; } const T = this.table.map(m => `${m.name} ${m.roses}`).join(', ');
    if (W.state === 'board') return `${W.roses} roses. ${W.first} of ${W.tunes} tunes at the first try. ${n > 1 ? T + '. ' : ''}${this.record ? 'Your best evening yet. ' : ''}Press for another song.`; return W.state === 'finale' || W.state === 'last' ? 'All of them are awake. This is your song.' : `${W.mood}. Tune ${Math.min(W.round + 1, W.tunes)} of ${W.tunes}.`;
  }
  get card() { return { title: 'Echo', inks: CREW.map(c => c[2]), phone: 'A phone is a baton', who: i => ', ' + CREW[i % 6][0], rules: [['song', 'Learn a song'], ['turns', 'In turns']], gentle: 'Gentle: slower, a slip doesn’t matter, and they look at whoever comes next', how: () => `<p class="small">Somebody lives in your clock, in your vase and in your picture frames, and they can sing. A tune goes from one of them to the next. <b>Give it back:</b> point at the same ones, in the same order, and press each time. If you keep their time, you get a rose for every note.</p><p class="small"><b>What you gave back goes on by itself,</b> and one more of them wakes up. Large things have low voices, small ones high voices, and the largest sleeps longest. When everybody is awake, the wall sings your song. Point at somebody then, and they sing out. Hold the last chord for as long as you like.</p><p class="small">If you get stuck, watch their eyes. They know who is next.</p><p class="small"><b>In turns:</b> repeat all of it, then add one of your own. Three slips, and you are out. At twenty in a row it is whole, and everybody still in has won. Alone, the wall adds one each time.</p><p class="small">With a phone, point and press. With the mouse, click them. With a controller, the stick goes from one to the next and any button is a press. On the keyboard the arrows and the space bar do the same, and the keys 1 to 9 are the singers from left to right.</p>` }; }
  get word() { const n = this.W.men.size, L = n ? ['Press again, and it begins', 'Give the tune back: point and press', 'Stuck? Watch their eyes', 'Anybody else can still join'] : ['Press, and you have a baton', 'Somebody lives in your things', 'The largest sleeps longest', 'They sing, you answer']; return L[Math.floor(this.t / 3.4) % L.length]; }
  get tip() { const W = this.W, c = W.cue; if (W.round === 1) return 'They go on singing what you gave back'; if (W.round === 2) return 'Point at somebody and press: they sing out'; if (W.round === 3) return 'Large things sing low, small ones high'; return c || W.round < 5 ? null : 'And now the largest'; }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; for (const e of ev) switch (e.k) {
      case 'right': H.feel(e.slot, 0, .5, 28); break; case 'wrong': H.feel(e.slot, .9, .3, 200); break; case 'others': case 'early': H.feel(e.slot, 0, .3, 60); break; case 'solo': H.feel(e.slot, .1, .3, 40); break; case 'over': H.feel(e.slot, 0, .12, 8); break; case 'yours': case 'turn': H.feel(W.men.size > 1 ? e.slot : null, .2, .5, 90); tell = true; break; case 'last': H.feel(null, .5, .5, 500); break; case 'well': H.feel(null, .3, .8, 160); tell = true; break;
      case 'board': { const v = this.turns ? 0 : W.roses; if (v > arc.best) { arc.best = v; this.record = true; arc.onbest?.(v); } tell = true; break; } case 'join': case 'leave': case 'begin': case 'call': case 'finale': case 'sleep': case 'gone': case 'cut': tell = true; break;
    } if (tell) { arc.onchange?.(); this.told_(); }
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, [V.room.title, ...this.cast.map(s => ({ x: s.x, y: s.y, w: s.a * 2, h: s.b * 2 }))], 'A phone for every baton'); }
  key(k, down) { return this.hands.key(k, down); } point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); this.arc.sound?.hush?.(); void LIVES; void clamp; }
}
