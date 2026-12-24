// Low Tide on this wall: whose boat is whose, what a swing, a circling thumb, a stick or a mouse means for a line, and what everybody is told.
import { Sea, Soil, site } from './sea.js';
import { BOOK, NAMES, CREW } from './book.js';
import { View } from './view.js';
import { contoursOf } from '../js/lay.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;

// Everybody at the wall. Each comes down to a hand: lean, how fast it reels, whether it holds the line, a cast, and a flick
class Crew {
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), phones: new Map(), keys: new Set(), idle: new Map(), max: 6, W_: new Map() }); this.mouse = { at: null, down: 0, goal: null }; }
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; const i = this.free(); if (i < 0) return null; s = { slot: i, kind, what, since: performance.now(), tap: false, cast: null, load: 0, sink: true, side: 1 }; this.seats.set(id, s); this.idle.set(id, 0); this.game.W.join(i, CREW[i][0]); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.game.W.leave(s.slot); this.game.arc.onchange?.(); }
  again() { for (const s of [...this.seats.values()].sort((a, b) => a.slot - b.slot)) this.game.W.join(s.slot, CREW[s.slot][0]); }
  boat(s) { return this.game.W.B.find(b => b.slot === s.slot); }
  // the first press takes a boat, the next one begins, and from then on it is a flick of the rod. True if it was one
  press(id, kind, what) { const had = this.seats.get(id), s = this.sit(id, kind, what); if (!s || !had) return false; return this.game.pressed(s, performance.now() - s.since > 350); }
  read() {
    const out = this.W_, W = this.game.W, pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)), now = performance.now(); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id); out.clear(); const put = (s, o) => { out.set(s.slot, { lean: 0, reel: 0, hold: false, cast: s.cast, tap: s.tap, ...o }); s.tap = false; s.cast = null; };
    // a controller: hold the button and let go to cast, the way the stick points; the right trigger is the reel, stick down lets the lure sink
    for (const g of pads) { const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value, b.pressed ? 1 : 0)) : 0; }, down = [0, 1, 2, 3, 9].some(i => B(i) > .5), was = this.idle.get(id + '-'), x0 = (g.axes[0] || 0) + (B(15) > .5) - (B(14) > .5), y = clamp((g.axes[1] || 0) + (B(13) > .5) - (B(12) > .5), -1, 1), x = Math.abs(x0) < .12 ? 0 : clamp((x0 - Math.sign(x0) * .12) / .8, -1, 1); if (down && was === 0) { if (this.press(id, 'pad', g.id)) this.grip(this.seats.get(id), now); } this.idle.set(id + '-', down ? 1 : 0); const s = this.seats.get(id); if (!s) continue; if (x) s.side = Math.sign(x); if (!down && s.load) this.let_(s, x, now); const reel = Math.max(B(7), B(5)) * 2.3 + (y < -.35 ? (-y - .35) * 1.4 : 0); if (reel > .05) s.sink = false; else if (y > .3) s.sink = true; put(s, { lean: x, reel, hold: !s.sink }); }
    { const K = this.keys, s = this.seats.get('desk'), M = this.mouse; if (s) { const x = K.has('r') - K.has('l'), b = this.boat(s); if (x) s.side = x; const o = { lean: x, reel: K.has('up') ? 1.9 : 0 }; if (o.reel) s.sink = false; if (K.has('down')) s.sink = true; o.hold = !s.sink; if (x || o.reel || K.has('down')) M.goal = null;
      // the mouse: a click says where the lure should go, holding the button reels
      if (M.down && now - M.down > 240 && b && b.st !== 'in' && b.st !== 'fly') { o.reel = 1.9; M.goal = null; s.sink = false; } else if (M.goal && b) { const L = b.L, [gx, gy] = M.goal; if (b.st === 'in' || b.st === 'fly') o.hold = false; else if (b.st === 'sink' || b.st === 'rest') { o.lean = Math.abs(gx - L.x) < .012 ? 0 : clamp((gx - L.x) / .06, -1, 1); o.hold = L.y > gy - .006; if (L.y > gy + .035) o.reel = .7; if (b.st === 'rest' && gy > L.y + .045 && b.rest?.P && !b.c && now - (M.hop || 0) > 900) { M.hop = now; s.tap = true; } } } put(s, o); } }
    for (const [id, p] of this.phones) { const s = this.seats.get(id); if (s) put(s, { lean: p.lean, reel: p.reel, hold: p.hold }); } void W; return out;
  }
  // a rod that is drawn back for as long as the button is held: the longer, the further
  grip(s, now) { const b = this.boat(s); if (b?.st === 'in') s.load = now; else s.tap = true; }
  let_(s, x, now) { const k = clamp((now - s.load) / 900, .12, 1); s.load = 0; s.sink = true; s.cast = { x: (x || s.side) * k }; }
  // ---- phones. bits: 1 the thumb is on the reel, 2 a flick or a tap, 4 the button, 8 a cast, and then the two numbers are how far to a side and how hard
  phone(id) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { lean: 0, reel: 0, hold: false, b: 0 }); return p; }
  tilt(id, at, bits) { const p = this.phone(id), was = p.b, s = this.seats.get(id); p.b = bits; if (bits & 8) { if (!(was & 8) && s && at) s.cast = { x: clamp(at[0] * 2 - 1, -1, 1) }; } else { p.lean = at ? clamp(at[0] * 2 - 1, -1, 1) : 0; p.reel = at ? at[1] * 3 : 0; p.hold = !!(bits & 1); } if (bits & 4 && !(was & 4)) this.press(id, 'phone', 'Phone'); else if (bits & 2 && !(was & 2) && s) s.tap = true; }
  // ---- keyboard and mouse
  key(k, down) {
    if (k === null) { this.keys.clear(); return true; } const w = { arrowleft: 'l', arrowright: 'r', arrowup: 'up', arrowdown: 'down', a: 'l', d: 'r', w: 'up', s: 'down', ' ': 'go', enter: 'go' }[k.toLowerCase()]; if (!w) return false; const had = this.keys.has(w); if (down) this.keys.add(w); else this.keys.delete(w); if (down && !had && (w === 'go' || !this.seats.has('desk'))) { if (this.press('desk', 'desk', 'Keyboard') && w === 'go') this.grip(this.seats.get('desk'), performance.now()); } const s = this.seats.get('desk'); if (!down && w === 'go' && s?.load) this.let_(s, this.keys.has('r') - this.keys.has('l'), performance.now()); return true;
  }
  point(what, p, how = {}) {
    const M = this.mouse; if (how.phone) return; if (p) M.at = p; if (what === 'up' || what === 'out' || what === 'cancel') { M.down = 0; return; } if (what !== 'down') return; if (!this.press('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse')) return; M.down = performance.now(); const s = this.seats.get('desk'), b = s && this.boat(s), at = p || M.at; if (!b || !at) return; if (b.st === 'in') { s.cast = { at }; M.goal = at.slice(); s.sink = true; } else if (b.st === 'bite' || (b.c && b.st !== 'fight')) s.tap = true; else if (b.st === 'sink' || b.st === 'rest') { const big = this.game.W.C.some(c => c.kind === 'oar' && c.st === 'hook'); if (big) s.tap = true; M.goal = at.slice(); }
  }
  feel(slot, strong, weak, ms) { for (const [id, s] of this.seats) if (slot === null || s.slot === slot) { if (s.kind === 'pad') this.pad?.rumble?.(strong, weak, ms, id); } }
}

const walls = new WeakMap();   // what a wall offers is worked out once
export class Game {
  constructor(arc, pad) {
    const S = arc.surface; let q = walls.get(S); if (!q || q.mask !== S.mask) { const R = new Soil(S, arc.A, contoursOf(S)); walls.set(S, q = { mask: S.mask, st: site(R, arc.A), kept: new Set() }); }
    Object.assign(this, { arc, A: arc.A, S, st: q.st, kept: q.kept, t: 0, record: false }); this.fresh(); this.hands = new Crew(this, pad);
  }
  get id() { return 'lowtide'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return 'lowtide'; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh() { const W = this.W = new Sea(this.st, { seed: 1 + Math.floor(Math.random() * 1e6), gentle: this.arc.gentle }); W.kept = this.kept; this.hands?.again(); if (this.arc.C === this) this.arc.W = W; return W; }
  get lobby() { return this.W.state === 'lobby'; } get over() { return this.W.state === 'board'; } get fight() { return !this.lobby && !this.over; } take() { return this.W.take(); }
  setRule() {} setGentle(on) { this.arc.gentle = on; this.W.gentle = on; this.arc.onchange?.(); }
  // who brought up how much, the most first
  get table() { return [...this.W.men.values()].sort((a, b) => b.light - a.light || b.n - a.n); }
  // true if it was meant for the rod
  pressed(s, sure) { const W = this.W; if (this.paused) return false; if (W.state === 'tide' || W.state === 'rise') return true; if (!sure) return false; if (W.state === 'lobby' || (W.state === 'board' && W.st_ > 2.5)) { this.record = false; W.begin(); this.arc.onchange?.(); } return false; }
  step(dt) { this.t += dt; const W = this.W, w = this.hands.read(); if (!this.paused) W.step(Math.min(dt, .05), w); if ((this.next = (this.next ?? 0) - dt) < 0) { this.next = .10; this.whisper(); } this.arc.sound?.air?.(this.paused ? null : W, this.A.asp, dt, this); }
  // each phone hears how its own line is
  whisper() { const Q = this.arc.remote, W = this.W; if (!Q) return; for (const id of this.hands.phones.keys()) { const s = this.hands.seats.get(id), b = s && this.hands.boat(s), m = s && W.men.get(s.slot), c = b?.c, r = v => Math.round(v * 100) / 100; Q.say(id, { lt: { s: W.state, c: s ? s.slot : -1, n: W.men.size, m: !b ? 0 : { in: 0, fly: 1, sink: 2, rest: 3, bite: 4, fight: 5, help: 6 }[b.st], w: c && (c.st === 'come' || c.st === 'nib') ? 1 : 0, r: b?.rest?.P ? 1 : 0, T: b ? r(b.T) : 0, o: b ? r(b.out) : 0, p: c?.run ? 1 : 0, k: c && b.st === 'fight' ? NAMES.indexOf(c.kind) : -1, l: m?.light || 0, f: m?.n || 0, u: r(W.u), B: [...this.kept].map(k => NAMES.indexOf(k)), big: W.C.some(c => c.kind === 'oar' && c.st === 'hook') ? 1 : 0 } }); } }
  // what can't wait
  tell_(slot, m) { const Q = this.arc.remote; if (!Q) return; for (const [id, s] of this.hands.seats) if (s.kind === 'phone' && s.slot === slot) Q.say(id, { lt: { e: m } }); }
  tell() { return { role: 0, up: this.W.state === 'board' ? 0 : 1 }; }
  invite(R, told) { const H = this.hands; return { sticks: () => {}, aim: () => {}, raw: (id, a) => { const had = H.seats.has(id); H.tilt(id, a.held ? null : a.at, a.held ? (a.bits & 1 ? 4 : 0) : a.bits); if (had !== H.seats.has(id)) told(id); return true; }, gone: id => { H.rise(id); H.phones.delete(id); }, tell: u => { const s = H.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && H.free() < 0 ? 1 : 0, ...this.tell() }; } }; }
  // ---- what the card on the computer says
  get stage_() { return this.W.state + this.W.n + (this.W.men.size > 1) + (this.W.state === 'tide' ? this.W.caught : 0); }
  said({ touch, pad, phones }) {
    const W = this.W, n = W.men.size; if (W.state === 'lobby') return n ? n > 1 ? `${n} boats are out. Press again, and the tide begins.` : 'Press again, and the tide begins. Anybody else can join first.' : touch ? 'Touch the wall, and you have a boat.' : `Press ${phones ? 'the phone, ' : ''}${pad ? 'a button on the controller, ' : ''}a key or the mouse on the wall, and you have a boat.`;
    const T = this.table.map(q => `${q.name} ${q.light}`).join(', '); if (W.state === 'board') return `${W.light} ${W.light === 1 ? 'light' : 'lights'} on your wall, from ${W.caught} ${W.caught === 1 ? 'animal' : 'animals'}. ${this.W.men.size > 1 ? T + '. ' : ''}${this.record ? 'The brightest evening here so far. ' : ''}Press for another.`; if (W.state === 'tide' && W.caught < 2 && this.hands.seats.has('desk')) return 'Click where the lure should go. When it pulls, click, then hold the button to reel. With keys: hold the space bar and let go, then the arrows.'; return W.state === 'out' ? 'The water goes. What you caught stays.' : `${W.light} ${W.light === 1 ? 'light' : 'lights'} so far${W.men.size > 1 ? ': ' + T : ''}.`;
  }
  get card() { return { title: 'Low Tide', inks: CREW.map(c => c[2]), phone: 'Swing a phone', who: i => ', ' + CREW[i % 6][0], rules: null, gentle: 'Gentle: they hold on longer, and the evening is longer', how: () => `<p class="small">Everybody has a boat and a line. <b>With a phone:</b> keep a thumb on it, swing it like a rod, and let go. The line flies the way you swung.</p><p class="small"><b>Then feel.</b> While your thumb rests on the reel, the lure stays where it is. Lift it, and the lure sinks. Tilt, and it drifts to that side. When something knocks, wait. <b>When it pulls, flick the phone up</b> or tap, and circle your thumb to reel it in. If it runs, let it.</p><p class="small"><b>Your real wall is the sea floor.</b> Ledges and things are solid, and the line bends round them. The light of the water does not reach under a shelf, and that is where some of them live. A lure that lies on a ledge goes over its edge with a tap.</p><p class="small">With the mouse, click where the lure should go, click when it pulls, and hold the button to reel. With a controller, hold the button and let go to cast, the right trigger is the reel, and stick down lets it sink. On the keyboard it is the space bar and the arrows.</p><p class="small">All evening the water sinks. Whatever you bring up hangs as a lantern from your real ledges, and at the end nothing else lights the wall.</p>${this.kept.size ? `<p class="small"><b>Seen here so far:</b> ${NAMES.filter(k => this.kept.has(k)).map(k => BOOK[k].name).join(', ')}.</p>` : ''}` }; }
  get word() { const n = this.W.men.size, L = n ? ['Press again, and the tide begins', 'Swing to cast, circle to reel', 'When it pulls, flick', 'Anybody else can still join'] : ['Press, and you have a boat', 'Something lives under your shelves', 'Swing to cast, circle to reel', 'What you catch will light the wall']; return L[Math.floor(this.t / 3.4) % L.length]; }
  // how to go about it, a line at a time, for whatever people have in their hands, until the first few are up
  get tip() { const W = this.W; if (W.state !== 'tide' || W.caught > 1 || W.st_ > 80 || W.st_ < 4) return null; const K = new Set([...this.hands.seats.values()].map(s => s.kind)), L = []; if (K.has('phone')) L.push('Thumb on the phone, swing it, let go', 'Thumb on the reel, and the lure stays there', 'When it pulls, flick up and circle your thumb'); if (K.has('desk')) L.push('Click where the lure should go', 'When it pulls, click, then hold to reel'); if (K.has('pad')) L.push('Hold a button and let go: it flies where the stick points', 'Right trigger reels, stick down lets it sink'); return L.length ? L[Math.floor(this.t / 4.4) % L.length] : null; }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; for (const e of ev) { const s = e.b ? e.b.slot : -1; if (s >= 0) switch (e.k) {
      case 'nibble': H.feel(s, 0, .25 + .35 * e.v, 45); this.tell_(s, ['n', Math.round(e.v * 10)]); break; case 'bite': H.feel(s, .9, .6, 420); this.tell_(s, ['b']); break; case 'hook': H.feel(s, .5, .9, 160); this.tell_(s, ['h', NAMES.indexOf(e.c.kind)]); break; case 'run': H.feel(s, .45, .3, 380); this.tell_(s, ['r']); break; case 'slip': H.feel(s, .8, .2, 120); this.tell_(s, ['s']); break; case 'miss': case 'away': case 'early': H.feel(s, 0, .3, 60); this.tell_(s, [e.k === 'early' ? 'e' : 'm']); break;
      case 'catch': H.feel(s, .4, .9, 300); for (const i of e.crew) this.tell_(i, ['c', NAMES.indexOf(e.kind), e.cm, i === s ? e.light : e.light >> 1, e.fresh ? 1 : 0, e.count ? 1 : 0]); tell = true; break; case 'touch': H.feel(s, 0, .2, 25); this.tell_(s, ['t']); break; case 'splash': H.feel(s, .1, .3, 50); this.tell_(s, ['p']); break; case 'help': H.feel(s, .5, .7, 200); this.tell_(s, ['h', 11]); break; case 'click': if (e.T > .75) H.feel(s, .25, .1, 25); break;
    } switch (e.k) { case 'keeper': if (this.V) this.V.keep_ = this.V.t; H.feel(null, .3, .2, 600); break; case 'board': if (W.light > arc.best) { arc.best = W.light; this.record = true; arc.onbest?.(W.light); } tell = true; break; case 'join': case 'leave': case 'begin': case 'tide': case 'out': tell = true; if (e.k === 'begin' && this.V) this.V.keep_ = undefined; break; } }
    if (tell) { arc.onchange?.(); if (arc.remote) for (const u of arc.remote.U.values()) arc.remote.tell(u); }
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, V.room.title, 'A phone for every boat'); }
  key(k, down) { return this.hands.key(k, down); } point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); void hyp; }
}
