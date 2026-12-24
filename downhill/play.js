// Downhill on this wall: whose marble is whose, what tilts it, which course comes next, and what everybody is told.
import { Race, Soil, site, choose } from './race.js';
import { GLASS } from './marbles.js';
import { View } from './view.js';
import { contoursOf } from '../js/lay.js';
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ORD = n => ['first', 'second', 'third'][n - 1] || `number ${n}`;

// Everybody at the wall. Each comes down to a lean, and a press
class Crew {
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), phones: new Map(), keys: new Set(), idle: new Map(), at: null, max: 8, W_: new Map() }); this.desk = { on: false, moved: -1e9 }; }
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; const i = this.free(); if (i < 0) return null; s = { slot: i, kind, what, since: performance.now(), tap: false }; this.seats.set(id, s); this.idle.set(id, 0); this.game.W.join(i, GLASS[i].name); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.game.W.leave(s.slot); this.game.arc.onchange?.(); }
  again() { for (const s of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) this.game.W.join(s.slot, GLASS[s.slot].name); }
  // the first press takes a marble, the next one begins, and from then on it is a hop. hop: it is one in any case, for whoever has a button of its own to begin with
  press(id, kind, what, hop = false) { const had = this.seats.get(id), s = this.sit(id, kind, what); if (!s || !had) return; if (hop && this.game.W.state === 'lobby') { s.tap = true; return; } if (this.game.pressed(s, performance.now() - s.since > 350)) s.tap = true; }
  read() {
    const out = this.W_, pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id); out.clear(); const put = (s, lean) => { out.set(s.slot, { lean, tap: s.tap }); s.tap = false; };
    for (const g of pads) { const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; }, down = [0, 1, 2, 3, 4, 5, 6, 7].some(i => B(i) > .5), was = this.idle.get(id + '-'); if (down && was === 0) this.press(id, 'pad', g.id); this.idle.set(id + '-', down ? 1 : 0); const s = this.seats.get(id); if (s) { const x = (g.axes[0] || 0) + (B(15) > .5) - (B(14) > .5); put(s, Math.abs(x) < .10 ? 0 : clamp((x - Math.sign(x) * .10) / .75, -1, 1)); } }
    { const K = this.keys, D = this.desk, a = this.seats.get('desk'), b = this.seats.get('left'); if (a) { const x = K.has('r') - K.has('l'), m = this.game.W.M.find(m => m.slot === a.slot); if (x) D.moved = -1e9; put(a, x || (this.at && m && D.moved > 0 ? clamp((this.at[0] - m.x) / .16, -1, 1) : 0)); } if (b) put(b, K.has('d') - K.has('a')); }
    for (const [id, p] of this.phones) { const s = this.seats.get(id); if (s) put(s, p.lean); } return out;
  }
  // ---- phones. bits: 1 it says how it is held, 2 a tap, 4 the button
  phone(id) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { lean: 0, b: 0 }); return p; }
  tilt(id, at, bits) { const p = this.phone(id), was = p.b; p.b = bits; p.lean = bits & 1 && at ? clamp(at[0] * 2 - 1, -1, 1) : 0; if (bits & 4 && !(was & 4)) this.press(id, 'phone', 'Phone'); else if (bits & 2 && !(was & 2)) this.press(id, 'phone', 'Phone', true); }
  // ---- keyboard and mouse. Two can share the keyboard: the arrows, and A, D and W
  key(k, down) {
    if (k === null) { this.keys.clear(); return true; } const w = { arrowleft: 'l', arrowright: 'r', arrowup: 'go', ' ': 'go', enter: 'go', arrowdown: 'go', a: 'a', d: 'd', w: 'up', s: 'up' }[k.toLowerCase()]; if (!w) return false; const left = w === 'a' || w === 'd' || w === 'up', id = left && (this.seats.has('left') || this.seats.has('desk')) ? 'left' : 'desk';
    if (left && id === 'desk') { const q = { a: 'l', d: 'r', up: 'go' }[w]; return this.key({ l: 'arrowleft', r: 'arrowright', go: 'enter' }[q], down); } if (down) { if (!this.keys.has(w) && (w === 'go' || w === 'up' || !this.seats.has(id))) this.press(id, 'desk', left ? 'Keyboard, left' : 'Keyboard'); this.keys.add(w); } else this.keys.delete(w); return true;
  }
  point(what, p, how = {}) { const D = this.desk; if (how.phone) return; if (p) { this.at = p; D.moved = performance.now(); } if (how.touch && (what === 'up' || what === 'out' || what === 'cancel')) this.at = null; if (what === 'down') this.press('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse'); }
  feel(slot, strong, weak, ms) { for (const [id, s] of this.seats) if (slot === null || s.slot === slot) { if (s.kind === 'pad') this.pad?.rumble?.(strong, weak, ms, id); if (s.kind === 'phone' && Math.max(strong, weak) > .12) this.game.arc.remote?.say(id, { buzz: Math.min(400, ms) }); } }
}

const walls = new WeakMap();   // what a wall offers is worked out once
export class Game {
  constructor(arc, pad) {
    const S = arc.surface; let q = walls.get(S); if (!q || q.mask !== S.mask) { const R = new Soil(S, arc.A, contoursOf(S)); walls.set(S, q = { mask: S.mask, st: site(R, arc.A), kept: [] }); }
    Object.assign(this, { arc, A: arc.A, S, st: q.st, kept: q.kept, t: 0, side: 'us', record: false, maker: null, ready: null, none: false }); this.seed = 1 + Math.floor(Math.random() * 1e6); this.fresh(); this.hands = new Crew(this, pad);
  }
  get id() { return 'downhill'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return 'downhill'; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh() { const W = this.W = new Race(this.st, { seed: this.seed, gentle: this.arc.gentle, bots: 3 }); W.wild = this.side === 'wild'; W.skill = this.arc.gentle ? .3 : .5; this.hands?.again(); if (this.kept.length) { W.use(this.kept.at(-1)); this.crowd(); } if (this.arc.C === this) this.arc.W = W; return W; }
  // before anybody is there, the wall lets its own marbles roll
  crowd() { const W = this.W; for (const n of ['Slate', 'Moss', 'Copper', 'Frost'].slice(0, Math.max(0, 4 - W.M.length))) W.enter(-1 - W.M.length, n, .55 + Math.random() * .3); }
  get lobby() { return this.W.state === 'lobby'; } get over() { return this.W.state === 'cup'; } get fight() { return !this.lobby && !this.over; } take() { return this.W.take(); }
  setRule(r) { if (r === this.side || !['us', 'wild'].includes(r)) return; this.side = r; this.W.wild = r === 'wild'; this.arc.onchange?.(); }
  setGentle(on) { this.arc.gentle = on; this.W.gentle = on; this.arc.onchange?.(); }
  // ---- the next course is laid while everybody is still on this one, a little of the work in every frame
  work(most) { if (this.ready || this.none) return; if (!this.maker) this.maker = choose(this.st, this.seed += 7); const t = performance.now(); do { const q = this.maker.next(); if (!q.done) continue; this.maker = null; if (q.value) { this.ready = q.value; this.kept.push(q.value); if (this.kept.length > 4) this.kept.shift(); } else if ((this.tries = (this.tries || 0) + 1) > 3) this.none = true; return; } while (performance.now() - t < most); }
  // true if it was a press in the middle of a race
  pressed(s, sure) { const W = this.W; if (this.paused) return false; if (W.state === 'race' || W.state === 'grid') return true; if (!sure || !W.course) return false; if (W.state === 'lobby' || (W.state === 'cup' && W.st_ > 2.5)) { this.record = false; if (W.state === 'cup') this.turn(); W.begin(); this.arc.onchange?.(); } else if (W.state === 'board' && W.st_ > 2) W.st_ = 99; return false; }
  turn() { const W = this.W; if (!this.ready) return false; W.use(this.ready); this.ready = null; return true; }
  step(dt) {
    this.t += dt; const W = this.W, w = this.hands.read(); this.work(!W.course ? 13 : W.state === 'race' ? 3 : 5); if (!W.course && this.ready) { this.turn(); for (const m of W.M) { m.x = W.course.tray.x; m.y = W.course.tray.y + .02; } this.crowd(); this.arc.onchange?.(); }
    if (!this.paused) { W.step(Math.min(dt, .05), w); if (W.state === 'board' && W.st_ > 6.4) { if (this.turn() || W.st_ > 12) W.grid(); } if (W.state === 'lobby' && W.course) this.fill(dt); }
    if ((this.next = (this.next ?? 0) - dt) < 0) { this.next = .10; this.whisper(); } this.arc.sound?.air?.(this.paused ? null : W, this.A.asp, dt, this);
  }
  // in the lobby somebody new comes along when there is room, and now and then the course is another one
  fill(dt) { const W = this.W; if ((this.wait = (this.wait ?? 2) - dt) > 0) return; this.wait = 2.5; if (!W.men.size && this.ready && W.st_ > 26) { W.st_ = 0; W.M = []; this.turn(); } if (W.M.length < (W.men.size ? W.men.size : 4)) this.crowd(); if (W.men.size) for (const m of W.M.filter(m => m.slot < 0).slice(0, 1)) W.drop(m); }
  // each phone hears how its own marble is
  whisper() { const Q = this.arc.remote, W = this.W; if (!Q) return; for (const id of this.hands.phones.keys()) { const s = this.hands.seats.get(id), m = s && W.M.find(m => m.slot === s.slot), p = s && W.men.get(s.slot); Q.say(id, { dh: { s: W.state, c: s ? s.slot : -1, n: W.men.size, p: m?.place || 0, m: W.M.length, l: m ? Math.min(W.laps, m.lap + 1) : 0, L: W.laps, a: !m ? 0 : m.done ? 3 : m.ride ? 2 : 1, f: p?.score || 0, k: W.count, w: W.champ ? W.champ.slot : -9 } }); } }
  tell() { return { role: 0, up: this.W.state === 'cup' ? 0 : 1 }; }
  invite(R, told) { const H = this.hands; return { sticks: () => {}, aim: () => {}, raw: (id, a) => { const had = H.seats.has(id); H.tilt(id, a.held ? null : a.at, a.held ? (a.bits & 1 ? 4 : 0) : a.bits); if (had !== H.seats.has(id)) told(id); return true; }, gone: id => { H.rise(id); H.phones.delete(id); }, tell: u => { const s = H.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && H.free() < 0 ? 1 : 0, ...this.tell() }; } }; }
  // ---- what the card on the computer says
  get stage_() { return this.W.state + this.W.n + (this.W.men.size > 1) + this.side + !!this.W.course; }
  said({ touch, pad, phones }) {
    const W = this.W, n = W.men.size; if (this.none && !W.course) return 'This wall leaves no room for a course. Scan a larger one, or give it more light.'; if (!W.course) return 'Laying the course.'; if (W.state === 'lobby') return n ? n > 1 ? `${n} are in. Press again to begin.` : 'Press again to begin. Anybody else can join first.' : touch ? 'Touch the wall, and you have a marble.' : `Press ${phones ? 'the phone, ' : ''}${pad ? 'a button on the controller, ' : ''}a key or the mouse on the wall, and you have a marble.`;
    const T = [...W.table].sort((a, b) => b.score - a.score).slice(0, 4).map(q => `${q.name} ${q.score}`).join(', '); if (W.state === 'cup') return `${W.champ.name} wins the cup. ${T}. ${this.record ? 'Your best yet. ' : ''}Press for another.`; if (W.state === 'board') return `${W.table[0].name} wins race ${W.n}. ${T}.`; return `Race ${W.n}, ${W.laps} laps. Ten points win the cup.`;
  }
  get card() { const one = this.W.men.size < 2; return { title: 'Downhill', inks: GLASS.map(g => g.css), phone: 'Tilt a phone', who: i => ', ' + GLASS[i % 8].name, rules: one ? null : [['us', 'Only us'], ['wild', 'The wall races, too']], gentle: 'Gentle: the wall’s own marbles are slower', how: () => `<p class="small">Everybody has a marble. <b>Tilt the phone</b> like a tray, and yours rolls that way. With a controller it is the left stick, on the keyboard the arrows, with the mouse you point where it should go.</p><p class="small"><b>The course hangs from your real wall.</b> Shelves, frames, handrails and the backs of sofas are the track wherever they can be, and bars of light lead from one to the next. At the bottom the lift takes you up again for the next lap. After every race there is a new course.</p><p class="small"><b>Tap to hop</b>, over a marble or over a bell: bells cost you speed. <b>Tap again in the air to slam.</b> It throws everybody near you about, and it breaks the thin glass: under it is a short cut. Golden bars push you.</p><p class="small">Five points for the first, three, two and one for the next. <b>Ten points win the cup.</b> Alone, you race three marbles that belong to the wall, and with every cup you win they get better.</p><p class="small">Two can share the keyboard: the arrows, and A, D and W.</p>` }; }
  // a line for the wall while people arrive
  get word() { if (!this.W.course) return this.none ? 'No room for a course here' : 'Laying the course'; const n = this.W.men.size, L = n ? ['Press again to begin', 'Tilt to roll, tap to hop', 'Tap again in the air to slam', 'Anybody else can still join'] : ['Press, and you have a marble', 'Your shelves are the track', 'Tilt to roll, tap to hop', 'Bumping encouraged']; return L[Math.floor(this.t / 3.4) % L.length]; }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; for (const e of ev) { const s = e.m ? e.m.slot : -1; switch (e.k) {
      case 'clack': for (const m of [e.a, e.b]) if (m.slot >= 0) H.feel(m.slot, .3 + .5 * clamp(e.v), .3, 16 + 40 * clamp(e.v)); break; case 'hop': if (s >= 0) H.feel(s, 0, .3, 14); break; case 'shock': if (s >= 0) H.feel(s, .7, .5, 60); break; case 'hit': if (s >= 0) H.feel(s, .9, .6, 110); break; case 'glass': if (s >= 0) H.feel(s, .5, 1, 90); break; case 'bell': if (s >= 0) H.feel(s, .4, .8, 70); break; case 'boost': if (s >= 0) H.feel(s, .2, .6, 45); break; case 'knock': if (s >= 0) H.feel(s, .5, .2, 30); break;
      case 'count': H.feel(null, 0, .3, 25); break; case 'go': H.feel(null, .5, .8, 90); tell = true; break; case 'finish': if (s >= 0) H.feel(s, .6, 1, e.place === 1 ? 420 : 160); tell = true; break;
      case 'cup': if (W.men.size < 2 && W.champ.slot >= 0) { if (W.cup > arc.best) { arc.best = W.cup; this.record = true; arc.onbest?.(W.cup); } W.cup++; W.skill = Math.min(1, W.skill + .11); W.wall = Math.min(5, 3 + (W.cup >> 1)); } tell = true; break; case 'board': case 'join': case 'leave': case 'grid': case 'course': tell = true; break;
    } } if (tell) { arc.onchange?.(); if (arc.remote) for (const u of arc.remote.U.values()) arc.remote.tell(u); }
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, V.room.title, 'A phone for every marble'); }
  key(k, down) { return this.hands.key(k, down); } point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); this.maker = null; this.none = true; void hyp; void ORD; }
}
