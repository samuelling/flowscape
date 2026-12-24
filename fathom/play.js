// Fathom on this wall: the ship that this scan makes, whoever is in it, and what everybody is told.
import { Ship } from './hull.js';
import { Deep, CREW, FATHOMS } from './deep.js';
import { Hands } from './hands.js';
import { View } from './view.js';
import { contoursOf, Lay } from '../js/lay.js';
const JOBS = { gun: 'a harpoon gun', helm: 'the wheel', bubble: 'the bubble', torp: 'the torpedoes' }, SORT = ['gun', 'helm', 'bubble', 'torp'];

const walls = new WeakMap();   // a ship is built once for each scan
export class Game {
  constructor(arc, pad) {
    const S = arc.surface; let q = walls.get(S); if (!q || q.mask !== S.mask || q.things !== S.things) { const K = contoursOf(S); walls.set(S, q = { mask: S.mask, things: S.things, H: new Ship(S, arc.A, K, new Lay(S, K)) }); }
    Object.assign(this, { arc, A: arc.A, S, H: q.H, t: 0, record: false, acc: 0 }); if (this.H.R.length < 2 || !this.H.T.length) throw Object.assign(new Error('no ship'), { sorry: 'Not enough lit wall for a ship' }); this.fresh(); this.hands = new Hands(this, pad);
  }
  get id() { return 'fathom'; } get photo() { return this.arc.photo; } get paused() { return this.arc.paused; } get best() { return this.arc.best; } get mode() { return 'fathom'; }
  view(stage) { return this.V = new View(stage, this); } get early() { return View.early; }
  fresh() { const W = this.W = new Deep(this.H, { seed: 1 + Math.floor(Math.random() * 1e6), gentle: this.arc.gentle }); this.hands?.again(); if (this.arc.C === this) this.arc.W = W; return W; }
  get people() { return this.W.people; } get lobby() { return this.W.state === 'lobby'; } get over() { return this.W.state === 'over'; } get fight() { return this.W.playing; } take() { return this.W.take(); }
  setRule() {} setGentle(on) { this.arc.gentle = on; this.W.gentle = on; this.arc.onchange?.(); }
  // true if it was meant for the ship
  pressed(s, sure) { const W = this.W; if (this.paused) return false; if (W.playing) return true; if (!sure) return false; if (W.state === 'lobby' || (W.state === 'over' && W.st > 2.5)) { this.record = false; W.begin(); this.arc.onchange?.(); } return false; }
  // the rules go in steps of a sixtieth, however often the wall is drawn
  step(dt) { this.t += dt; const W = this.W; if (!this.paused) { this.acc = Math.min(.1, this.acc + dt); let n = 0; while (this.acc >= 1 / 90 && n++ < 6) { const d = Math.min(1 / 60, this.acc); this.acc -= d; W.step(d, this.hands.read(d)); } } if ((this.next = (this.next ?? 0) - dt) < 0) { this.next = .11; this.whisper(); } this.arc.sound?.air?.(this.paused ? null : W, this.A.asp, dt, this); }

  // ---- phones: the plan of the ship once, and after that how things stand
  plan() { const { H } = this, r = v => Math.round(v * 1000) / 1000, thin = (P, n) => Array.from({ length: n }, (_, i) => P[Math.floor(i / n * P.length)]).flatMap(p => [r(p[0]), r(p[1])]); return { a: r(H.asp), R: H.R.map(q => [thin(q.P, 36), q.name, r(q.x), r(q.y)]), T: H.T.map(t => thin(t.P, 9).concat(r(t.P.at(-1)[0]), r(t.P.at(-1)[1]))), Q: this.W.Q.map(q => [SORT.indexOf(q.kind), r(q.x), r(q.y), q.r]) }; }
  whisper(all = false) {
    const Q = this.arc.remote, W = this.W; if (!Q) return; const r = v => Math.round(v * 100) / 100, L = W.lamp, on = W.playing; let way = null; if (W.state === 'go' && L) { const [x, y] = W.on(L.x, L.y); way = [r(Math.atan2(y, x)), r(Math.hypot(x, y)), r(L.k), W.near ? 1 : 0]; } const all_ = { s: W.state, d: W.depth, f: FATHOMS(W.depth), l: W.light, n: W.people, C: W.C.map(c => [r(c.x), r(c.y), c.post, c.hum ? 1 : 0]), R: W.R.map(q => [r(q.w), q.cracks.length, q.jam > 0 ? 1 : 0]), w: way, o: W.offer ? W.offer.map(o => [o.name, o.says]) : 0, k: W.pickAt || 0, v: [r(W.torp.load), r(W.bub.E), W.bub.on, r(W.helm.ready), W.bub.down ? 1 : 0] };
    for (const id of this.hands.phones.keys()) { const s = this.hands.seats.get(id), p = this.hands.phones.get(id), c = s && W.C[s.slot]; if (!p.map || all) { p.map = 1; Q.say(id, { fm: { map: this.plan() } }); } Q.say(id, { fm: { ...all_, c: s ? s.slot : -1, q: c ? c.post : -1, g: c?.go || c?.ride ? 1 : 0, x: c?.fix ? r(c.fix.fix) : -1, on: on ? 1 : 0 } }); }
  }
  tell() { return { role: 0, up: this.W.state === 'over' ? 0 : 1 }; }
  invite(R, told) { const H = this.hands; return { sticks: () => {}, aim: () => {}, raw: (id, a) => { const had = H.seats.has(id); H.glass(id, a.held ? null : a.at, a.held ? (a.bits & 1 ? 4 : 0) : a.bits); if (had !== H.seats.has(id)) told(id); return true; }, cmd: (id, k, v) => { if (k === 9) { H.phone(id).map = 0; return; } H.tap(id, k, v); }, gone: id => { H.rise(id); H.phones.delete(id); }, tell: u => { const s = H.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && H.free() < 0 ? 1 : 0, ...this.tell() }; } }; }

  // ---- what the card on the computer says
  get stage_() { const W = this.W; return W.state + W.depth + W.lit + W.people + (W.boss?.phase ?? ''); }
  said({ touch, pad, phones }) {
    const W = this.W, n = W.people, alone = n === 1, me = [...this.hands.seats.values()][0]; if (W.state === 'lobby') return n ? alone ? `You are ${CREW[me.slot][0]}. The other three play along. Press again, and you go down.` : `${n} of you, and ${4 - n ? `${4 - n} more who ${n === 3 ? 'plays' : 'play'} along` : 'nobody else is needed'}. Press again, and you go down.` : touch ? 'Touch the wall, and you are one of the crew.' : `Press ${phones ? 'the phone, ' : ''}${pad ? 'a button on the controller, ' : ''}a key or the mouse on the wall, and you are one of the crew.`;
    if (W.state === 'over') return `${W.light} light, ${W.lit} ${W.lit === 1 ? 'lamp' : 'lamps'} lit, down to ${FATHOMS(W.depth)} fathoms. ${this.record ? 'The most light down here so far. ' : ''}Press, and you go down again.`; if (W.state === 'gift') return 'The sea gives something back. Choose one of the three.'; if (W.boss) return `The Kraken, ${FATHOMS(W.depth)} fathoms down.`; return `${FATHOMS(W.depth)} fathoms. ${W.lamps.filter(l => l.on).length} of ${W.lamps.length} lamps are lit. ${W.light} light.`;
  }
  get card() {
    const H = this.H, L = H.P.map(p => [p, H.R[p.r]]).filter(([, r]) => r.name), at = kind => L.find(([p]) => p.kind === kind)?.[1].name.toLowerCase(), where = SORT.map(k => at(k) && `${JOBS[k]} in the ${at(k)}`).filter(Boolean);
    return { title: 'Fathom', inks: CREW.map(c => c[1]), phone: 'Join with a phone', who: i => ', ' + CREW[i % 4][0], rules: null, gentle: 'Gentle: fewer of them, and the water rises slowly', how: () => `<p class="small"><b>Your wall is the ship.</b> What really stands there are its rooms, glass tubes join them, and each has something to do in it${where.length ? `: ${where.join(', ')}` : ''}. The ship stays where it is, and the sea goes by.</p><p class="small"><b>There are always four of you.</b> Whoever has nobody plays along alone. By yourself, click any post, and you are whoever sits there. Or press Tab, or 1 to 4.</p><p class="small"><b>Point at a room</b>, and your diver goes there and takes its post. <b>Point at the water</b> to use it. Guns: hold the button. The wheel: she goes where you point, and a click is a surge that shakes off whatever holds on. The bubble goes to the room you point at, and a click in the water bursts it. Torpedoes: wait until the rack is full, then click.</p><p class="small"><b>Leaks let the sea in.</b> Stand beside one, and it gets mended. A room that is full of water does nothing any more, and when nearly all are, she sinks.</p><p class="small">Follow the gold arrow from lamp to lamp, and hold her beside each until it burns.</p><p class="small">With keys: W A S D or the arrows walk, aim and steer, the space bar uses what is there, Q lets go of it. With a controller: the left stick, A and B, and the shoulders to be somebody else. A phone shows the plan of the ship: tap a room to go there.</p>` };
  }
  get word() { const n = this.W.people, L = n ? ['Press again, and you go down', 'Point at a room to go there', 'Point at the water to use what is there', 'Whoever has nobody plays along alone'] : ['Your wall is the ship', 'Press, and you are one of the crew', 'One to four, and four always play', 'The sea goes by. You stay where you are']; return L[Math.floor(this.t / 3.4) % L.length]; }
  // the first two lamps come with a word or two for whatever people have in their hands
  get tip() {
    const W = this.W; if (W.state !== 'go' || W.depth > 1 || W.lit > 1) return null; const S = [...this.hands.seats.values()], one = S[0]; if (!one) return null; const c = W.C[one.slot], q = c.post >= 0 ? W.Q[c.post] : null, K = one.kind, many = S.length > 1, L = [], leak = W.R.some(r => r.cracks.length); if (leak && W.st > 6) L.push('A leak! Whoever stands beside it mends it');
    if (!many && q) L.push(...{ gun: K === 'desk' ? ['Hold the button and sweep the water'] : ['Aim, and keep it up'], helm: K === 'desk' ? ['She goes where you point. Follow the gold arrow', 'A click is a surge. It shakes them off'] : ['Steer for the gold arrow', 'Use it, and she surges. That shakes them off'], bubble: K === 'desk' ? ['Point at the room that needs the bubble', 'Click in the water, and it bursts'] : K === 'phone' ? ['Tap the room that needs the bubble', 'Tap below the plan, and it bursts'] : ['Lean, and the bubble goes to the next room', 'Use it, and it bursts'], torp: ['Wait for the rack to fill', 'Then aim at the worst of them, and let go'] }[q.kind]); if (K === 'desk') L.push('Click another room to go there', 'Tab makes you somebody else'); else if (K === 'pad') L.push('B lets go. A takes a post', 'The shoulders make you somebody else'); else L.push('Tap a room on the phone to go there', 'Tap a face to be somebody else'); return L.length ? L[Math.floor(this.t / 4.2) % L.length] : null;
  }
  heard(ev) {
    const arc = this.arc, W = this.W, H = this.hands; try { arc.sound?.hear?.(ev, W, this.A.asp); } catch (e) { if (!this.moaned) console.warn('sound', e); this.moaned = true; } let tell = false; for (const e of ev) switch (e.k) {
      case 'shot': H.feel(e.c.i, .06, .16, 26); break; case 'crack': H.feel(null, .5, .3, 120); break; case 'slam': case 'chomp': case 'boom': H.feel(null, .8, .5, 200); break; case 'surge': case 'burst_': H.feel(null, .4, .7, 180); break; case 'knock': H.feel(null, .6, .2, 110); break; case 'whoosh': H.feel(e.c.i, .05, .3, 60); break; case 'man': H.feel(e.c.i, 0, .4, 45); break; case 'patch': H.feel(null, 0, .2, 30); break; case 'lit': H.feel(null, .6, .9, 420); break; case 'boss': case 'roar': H.feel(null, 1, .3, 900); break; case 'sinks': H.feel(null, .9, .2, 700); break; case 'pearl': H.feel(null, 0, .08, 18); break; case 'shock': H.feel(e.c.i, .9, .9, 300); break; case 'salvo': H.feel(null, .3, .5, 160); break;
    } for (const e of ev) if (['join', 'leave', 'begin', 'dive', 'lit', 'gift', 'take', 'boss', 'won', 'over', 'swap'].includes(e.k)) { tell = true; if (e.k === 'over' && W.light > arc.best) { arc.best = W.light; this.record = true; arc.onbest?.(W.light); } }
    if (tell) { arc.onchange?.(); if (arc.remote) for (const u of arc.remote.U.values()) arc.remote.tell(u); }
  }
  paint(V, U, c) { if (this.lobby && this.arc.remote?.state === 'open') this.arc.showCode(V, U, c, V.room.title, 'A phone for everybody aboard'); }
  key(k, down) { return this.hands.key(k, down); } point(what, p, how) { this.hands.point(what, p, how); }
  close() { this.hands.seats.clear(); this.hands.phones.clear(); }
}
