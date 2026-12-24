// What Play puts on the wall. First a menu: every game hangs in a free place between the things that are really there, one on each wall of a corner. Then, for a game that is flown on the wall itself, the game.
// To add a game: one more entry in GAMES. If it runs on the wall like Kessler or Carom it is started here; if it takes over the screen like Sanguine, app.js starts it.
import { contoursOf } from './lay.js';
import { Arena } from '../kessler/arena.js';
import { World, pilot, COLORS, NAMES } from '../kessler/world.js';
import { View } from '../kessler/view.js';
import { Players } from '../kessler/players.js';
import { Dealer } from '../carom/dealer.js';
export const GAMES = [
  { id: 'kessler', name: 'Kessler', line: 'Fly through the wall. Whatever stands on it is solid. One to four players', img: 'img/game-kessler.jpg', wall: true },
  { id: 'carom', name: 'Carom', line: 'Pinball. What stands on your wall is what the ball hits. One to four players', img: 'img/game-carom.jpg', wall: true, theme: 3 },
  { id: 'moths', name: 'Moths', line: 'One holds a light, the others are moths in the dark. A phone each, or alone. One to eight players', img: 'img/game-moths.jpg', wall: true, theme: 1 },
  { id: 'wanderers', name: 'Wanderers', line: 'They walk along your real edges with their lanterns. Bridges, ladders and umbrellas bring them home. One player, or everybody together', img: 'img/game-wanderers.jpg', wall: true, theme: 2 },
  { id: 'swing', name: 'Swing', line: 'One button. Hold, and her silk catches a real edge. Let go, and she flies. Through every hoop on the wall', img: 'img/game-swing.jpg', wall: true, theme: 3 },
  { id: 'prism', name: 'Prism', line: 'One ray of light, silver on your real edges, and a crystal for every turn it takes. A calm puzzle that never ends. One player', img: 'img/game-prism.jpg', wall: true, theme: 2 },
  { id: 'vines', name: 'Vines', line: 'Everybody grows a vine, and nobody may grow into one. Real edges are what they climb. A phone each, or alone. One to eight players', img: 'img/game-vines.jpg', wall: true, theme: 0 },
  { id: 'downhill', name: 'Downhill', line: 'A marble race down your shelves and frames. Tilt the phone to roll, tap to hop. Bumping encouraged. One to eight players', img: 'img/game-downhill.jpg', wall: true, theme: 3 },
  { id: 'lowtide', name: 'Low Tide', line: 'Fishing at night in front of your furniture. Swing the phone to cast, feel the bite, and hang what you catch on your real shelves. The calm one. One to six players', img: 'img/game-lowtide.jpg', wall: true, theme: 2 },
  { id: 'echo', name: 'Echo', line: 'Somebody lives in your clock, your vase and your picture frames, and they sing. Point, and give the tune back. Each round one more joins in, until the whole wall is a song. One to six players', img: 'img/game-echo.jpg', wall: true, theme: 3 },
  { id: 'fathom', name: 'Fathom', line: 'What stands on your wall is a ship under water. Glass tubes join the parts, and four of you work the guns, the wheel, the bubble and the torpedoes. Whoever has no player plays along alone. One to four players', img: 'img/game-fathom.jpg', wall: true, theme: 1 },
  { id: 'sanguine', name: 'Sanguine', line: 'Draw one line, and she dances it with blades. One player', img: 'img/game-sanguine.jpg', theme: 4 },
];
// a wall is worked out once, and again only if what is to be lit on it has changed
const made = new WeakMap(), arenaOf = (s, hub) => { let q = made.get(s); if (!q || q.mask !== s.mask) made.set(s, q = { mask: s.mask, A: new Arena(s, contoursOf(s), s.aspect, hub) }); return q.A; };
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class Arcade {
  // photo: how much of the wall itself to show, where no real one is under the light
  // remote: the phones, which belong to the whole app
  constructor(e, surface, { pad = null, photo = 0, best = 0, bests = {}, remote = null, gentle = false, bare = false } = {}) {
    Object.assign(this, { e, surface, pad, photo, bests: { kessler: best, ...bests }, C: null, mode: 'menu', focus: 0, paused: false, rule: 'together', gentle, bare, sound: null, remote, record: false, t: 0, pics: {} }); this.onchange = this.onpick = this.onbest = null;
    this.A = arenaOf(surface, e.hub || [0, 0]); this.players = new Players(this, pad); this.tiles = bare ? [] : this.hang(); this.attract(); e.s.layers = {}; e.begin(); e.order = []; this.host_(); this.look(); if (!bare) this.dealer = new Dealer(this.A, surface); if (!bare) import('../carom/view.js').then(m => { if (!this.dead) e.gl.warm(m.View.early); }).catch(() => {});
  }
  // the wall in the hands of the menu and Kessler, or of the machine
  host_() { const me = this, make = function (stage) { if (me.C) return me.V = me.C.view(stage); me.V = new View(stage, me); me.pics = {}; me.V.t = 9; me.look(); return me.V; }; make.early = me.C ? me.C.early : View.early; this.e.host(make); }
  get playing() { return this.C ? this.C.id : 'kessler'; } get best() { return this.bests[this.playing] || 0; } set best(v) { this.bests[this.playing] = v; }
  get calm() { return this.mode === 'menu'; }
  get fight() { return this.C ? this.C.fight : this.W.state === 'wave' || this.W.state === 'round'; } get lobby() { return this.C ? this.C.lobby : this.W.state === 'lobby'; } get over() { return this.W.state === 'over'; }
  // a place for every game: as large as the wall allows, clear of what stands there, and in a corner each on a wall of its own
  hang() {
    const A = this.A, F = A.folds.find(f => f.tall), at = y => F.a[0] + (F.b[0] - F.a[0]) * (y - F.a[1]) / ((F.b[1] - F.a[1]) || 1), n = GAMES.length, rows = n < 4 ? 1 : n < 9 ? 2 : 3, cols = Math.ceil(n / rows), spot = i => { const r = i / cols | 0, m = r < rows - 1 ? cols : n - cols * (rows - 1), c = i - r * cols; return [(c - (m - 1) / 2) * A.asp * (cols > 3 ? .225 : cols > 2 ? .29 : .34), (r - (rows - 1) / 2) * (rows > 2 ? .285 : .38)]; };
    // all the same size, so that none looks like the main one. In a corner no picture is folded
    const lay = (B, most, open) => { const L = []; for (let i = 0; i < n; i++) { const [x, y] = spot(i), side = !F || open || Math.abs(x) < .1 ? null : (X, Y) => (X < at(Y)) === (x < 0), b = B.box(1.6, (F ? at(0) * .6 : 0) + x, y, { pull: .10, most, taken: L.map(b => ({ ...b, w: b.w + .03, h: b.h + .03 })), wall: side }); if (!b) return null; L.push(b); } const h = Math.min(...L.map(b => b.h)); return L.map(b => ({ ...b, h: Math.min(b.h, h * 1.12), w: Math.min(b.h, h * 1.12) * 1.6 })); }, good = rows > 2 || cols > 3 ? .17 : rows > 1 ? .22 : .20;
    const try_ = B => { let best = null; for (const open of [false, true]) for (const most of [.40, .32, .26, .22, .18, .15, .125, .105]) { const L = lay(B, most, open), h = L ? Math.min(...L.map(b => b.h)) : 0; if (h > (best?.h || .095) + .008) best = { L, h }; if (best && best.h >= good) break; } return best; };
    // where there is too little room between the things, they hang over them, but always where the light falls
    let best = try_(A); if (!best || best.h < .135) { const B = Object.create(A); B.sum = null; B.sdf = Float32Array.from(A.inside, v => v ? 1 : -1); const b = try_(B); if (b && (!best || b.h > best.h * 1.3)) best = b; }
    return GAMES.map((g, i) => { const [x, y] = spot(i), w = Math.min(.34, A.asp * (cols > 3 ? .21 : cols > 2 ? .27 : .32)), h = Math.min(w / 1.6, rows > 2 ? .225 : rows > 1 ? .30 : 1); return { ...(best ? best.L[i] : { x: clamp(x, -A.asp * .34, A.asp * .34), y, w: h * 1.6, h }), g, k: 0 }; });
  }
  // two ships that fly by themselves, for whoever is choosing
  attract() { this.W = new World(this.A, { quiet: true }); this.W.join(0); this.W.join(1); if (this.bare) { this.W.join(2); this.W.relics = { fork: 1, bank: 1 }; } this.W.begin(this.bare ? 1 + (Math.random() * 3 | 0) : Math.random() * 3 | 0); if (this.bare) this.W.relics = { fork: 1, bank: 1 }; this.W.lives = 99; }
  look() { const t = this.bare ? Math.random() * 4 | 0 : GAMES[this.focus].theme; if (this.V && this.calm) this.V.goal = t ?? 0; }
  pick(i = this.focus) { this.focus = i; this.onpick?.(GAMES[i]); }
  select(i) { i = (i + GAMES.length) % GAMES.length; if (i === this.focus) return; this.focus = i; this.look(); this.sound?.hit('tap', { gain: .3, rate: 1.4 }); this.onchange?.(); }

  // ---- Kessler, on this wall
  fly(sound) { this.mode = 'kessler'; this.sound = sound; this.fresh(); if (this.V) { this.V.goal = 0; this.V.t = 0; } sound?.s('scene', 'title', 0); this.invite(); this.onchange?.(); }
  fresh() { this.W = new World(this.A, { mode: this.rule, gentle: this.gentle }); this.paused = this.record = false; this.players.again(); if (this.V) { this.V.say = null; this.V.overT = 0; } }
  // ---- Carom: the first table is usually laid by the time anybody asks for it
  async table(sound) {
    if (this.dealing || !this.dealer) return; this.dealing = true; this.sorry = null; this.onchange?.(); const no = why => { this.dealing = false; this.C = null; this.mode = 'menu'; this.sorry = { t: this.t, why }; this.onchange?.(); return false; }; let T = null, P = null;
    try { [T, P] = await Promise.all([this.dealer.take(), import('../carom/play.js')]); } catch (e) { console.warn('carom', e); return no('Pinball did not load'); } if (this.dead || !this.calm) { this.dealing = false; return; } if (!T) return no('Not enough lit wall for pinball');
    try { this.C = new P.Pinball(this, T, this.pad); } catch (e) { console.warn('carom', e); return no('Pinball did not start here'); } this.dealing = false; this.mode = 'carom'; this.sound = sound; this.players = this.C.hands; this.W = this.C.W; this.paused = false; this.host_(); sound?.s('scene', 'title', 0); this.invite(); this.onchange?.(); return true; }
  // ---- any other game that is played on the wall: a folder of its own with play.js in it, which makes a Game that answers to the same things as the pinball
  async enter(id, sound) {
    if (this.dealing || !this.calm) return; this.dealing = id; this.sorry = null; this.onchange?.(); const no = (why, e) => { console.warn(id, e || why); this.dealing = false; this.C = null; this.mode = 'menu'; this.sorry = { t: this.t, why, id }; this.onchange?.(); return false; }; let P = null; try { P = await import(`../${id}/play.js`); } catch (e) { return no('It did not load', e); } if (this.dead || !this.calm) { this.dealing = false; return; }
    try { this.C = new P.Game(this, this.pad); } catch (e) { return no(e.sorry || 'It did not start here', e); } this.dealing = false; this.mode = id; this.sound = sound; this.players = this.C.hands; this.W = this.C.W; this.paused = false; this.host_(); sound?.s('scene', 'title', 0); this.invite(); this.onchange?.(); return true;
  }
  // what the menu has to say about it, for the wall and for whoever is pointing with a phone
  get note() { return this.dealing ? this.dealing === true ? 'Laying the table' : 'One moment' : this.calm && this.sorry && this.t - this.sorry.t < 9 ? this.sorry.why : ''; }
  setRule(r) { if (r === this.rule) return; if (this.C) return this.C.setRule(r); this.rule = r; this.fresh(); this.sound?.s('scene', 'title', 0); this.onchange?.(); }
  setGentle(on) { this.gentle = on; if (this.C) return this.C.setGentle(on); const W = this.W; if (this.calm || W.gentle === on) return; if (W.state === 'lobby' || W.state === 'over') { this.fresh(); this.sound?.s('scene', 'title', 0); } this.onchange?.(); }
  pause(on = !this.paused) { if (this.calm || this.lobby || this.over || on === this.paused) return; this.paused = on; this.players.keys.clear(); if (this.C) this.players.key(null); this.sound?.dip(on ? .3 : 1, on ? 1e5 : 0, .3); this.sound?.wind?.(0); this.sound?.roll?.(0); this.onchange?.(); }
  back() { this.mode = 'menu'; this.paused = false; this.shut(); this.players.seats.clear(); this.players.phones.clear(); if (this.C) { this.C.close(); this.C = null; this.players = new Players(this, this.pad); this.attract(); this.host_(); } else this.attract(); if (this.V) this.V.say = null; this.look(); this.sound?.s('scene', 'off'); this.sound = null; this.onchange?.(); }
  // While a game is on, what the phones do goes to it. They take a seat like everybody else, by pressing something
  invite() {
    const R = this.remote, P = this.players; if (!R) return; const say = id => m => R.say(id, m), told = id => { const u = R.U.get(id); if (u) R.tell(u); }; if (this.C?.invite) { R.game = this.C.invite(R, told); return; }
    R.game = { sticks: (id, c) => { const had = P.seats.has(id); P.phone(id, say(id)).c = c; if (!this.C && !had && (c.fire || c.dash || c.tether || c.nova || hyp(c.mx, c.my) > .5) && P.sit(id, 'phone', 'Phone')) told(id); }, aim: (id, at, bits) => { if (!this.C) { const had = P.seats.has(id); P.aimed(id, at && this.e.spot(...at), bits, say(id)); if (had !== P.seats.has(id)) told(id); } }, gone: id => { P.rise(id); P.phones.delete(id); }, tell: u => { const s = P.seats.get(u.id); u.seat = s ? s.slot : -1; return { seat: u.seat, full: !s && P.free() < 0 && ![...P.seats.values()].some(q => q.kind === 'bot') ? 1 : 0, ...(this.C ? this.C.tell(s) : this.tell(s)) }; } };
  }
  // how their ship is, for whoever looks down at the phone
  tell(s) { const q = s && this.players.ship(s); return q ? { pips: q.pips, max: q.max, nova: Math.round(q.nova * 10) / 10, left: q.left, up: q.alive ? 1 : 0 } : {}; }
  shut() { this.qrOf = null; if (this.remote) this.remote.game = null; }

  // ---- each frame, from the view
  step(dt) {
    this.t += dt; const W = this.W; if (this.calm) { const c = new Map(); for (const s of W.ships) { s.inv = Math.max(s.inv, .1); c.set(s.slot, pilot(W, s, .6)); } W.step(Math.min(dt, .05), c); if (W.state === 'over' || W.wave > 4) this.attract(); for (const [i, t] of this.tiles.entries()) t.k += ((i === this.focus ? 1 : 0) - t.k) * Math.min(1, dt * 7); return; }
    const c = this.players.read(dt); if (W.state === 'over') { this.overT = (this.overT || 0) + dt; if (this.overT > 1.4 && [...c.values()].some(q => q.fire && (q.ax || q.ay || q.dash || q.fire))) { this.overT = 0; this.record = false; W.begin(0); this.V.overT = 0; this.onchange?.(); } } else this.overT = 0;
    if (!this.paused) W.step(Math.min(dt, .05), c); this.sound?.wind(this.paused ? 0 : clamp(W.ships.reduce((a, s) => a + (s.alive ? s.thrust || 0 : 0), 0) / 1.6));
  }
  // how to fly, a line at a time, for whatever people in the ring are holding
  tip() { const P = this.players, K = new Set([...P.seats.values()].map(s => s.kind)), sony = P.pad?.sony !== false, L = []; if (K.has('pad')) L.push('Left stick flies, right stick shoots', `${sony ? 'R1' : 'RB'} dashes, through anything`, `Hold ${sony ? 'L2' : 'LT'} to throw a line`); if (K.has('desk')) { const twin = performance.now() - P.desk.keyed < 2e4; L.push(...(twin ? ['W A S D flies, the mouse shoots', 'Space dashes, through anything', 'Hold the right button to throw a line'] : P.desk.touch ? ['The ship flies to your finger', 'Tap to dash, through anything'] : ['The ship flies to where you point', 'Click to dash, through anything', 'Or fly with W A S D and shoot with the mouse'])); } if (K.has('phone')) L.push(...([...P.phones.values()].some(p => p.D) ? ['Your ship flies to where the phone points', 'Press to dash, through anything', 'Hold for the nova, once it is full'] : ['Left thumb flies, right thumb shoots', 'Tap on the left to dash, through anything'])); if (!L.length) return null; const n = this.t / 3.4, i = Math.floor(n) % L.length, f = n % 1; return { t: L[i], k: Math.min(1, f * 6, (1 - f) * 6), on: Math.min(1, f * 4) }; }
  heard(ev) {
    if (this.calm) return; this.sound?.hear(ev, this.W, this.A.asp); const P = this.players; let tell = false; for (const [k, a, b, c, d, , g] of ev) switch (k) {
      case 'hurt': P.feel(a.slot, .9, .7, 260); break; case 'down': P.feel(a.slot, 1, 1, 520); break; case 'dash': P.feel(a.slot, .1, .45, 60); break; case 'nova': P.feel(null, 1, .8, 480); break; case 'smash': P.feel(a.slot, .7, .5, 110); break; case 'knock': if (b > .5) P.feel(a.slot, .3, .1, 50); break; case 'rope': P.feel(a.slot, 0, .35, 40); break; case 'sling': P.feel(a.slot, .2, .5, 90); break; case 'burst': if (g) P.feel(g.slot, .12 * d, .10 * d, 60); break; case 'novaready': P.feel(a.slot, .1, .6, 160); break; case 'gem': P.feel(a.slot, 0, .10, 22); break; case 'revive': P.feel(a.slot, .3, .6, 260); break; case 'warden': P.feel(null, .8, .2, 700); break;
      case 'over': if (b === null && a > this.best) { this.best = a; this.record = true; this.onbest?.(a); } tell = true; break; case 'join': case 'left': case 'wave': case 'begin': case 'round': case 'won': case 'gift': case 'take': case 'clear': tell = true; break;
    } if (tell) this.onchange?.();
  }

  // ---- the menu, and the code for phones, over the view
  pic(src) { const V = this.V, G = V.s.G; let p = this.pics[src]; if (p) return p; p = this.pics[src] = { x: null }; const im = new Image(); im.onload = () => { p.x = G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); G.image(p.x, im); p.asp = im.width / im.height; }; im.src = new URL(src, new URL('..', import.meta.url)).href; return p; }
  paint(V, U, c) {
    const T = V.th, white = [.92, .95, 1]; if (!this.calm) { if (this.W.state === 'lobby' && this.remote?.state === 'open') this.showCode(V, U, c, null, 'Or fly with a phone'); return; }
    if (this.bare) return; V.now(0, 0, this.A.asp * 1.2, 1.2, .42, .01, U, c);   // the game behind the menu stays behind it
    for (const [i, t] of this.tiles.entries()) {
      const k = t.k, z = 1 + .035 * k, b = { x: t.x, y: t.y, w: t.w * z * .94, h: t.h * z * .94 }, p = this.pic(t.g.img), col = i === this.focus ? T.line : white; V.now(b.x, b.y, b.w + .06, b.h + .06, .8, .03, U, c);
      if (p.x) { const want = b.w / b.h, q = want > p.asp ? [1, p.asp / want] : [want / p.asp, 1], zoom = 1 - .06 * k - .02 * Math.sin(this.t * .3 + i), m = .04 * Math.sin(this.t * .17 + i * 2) * (1 - q[0] * zoom); V.picture(p.x, b, U, c, { k: 1, tint: [1, 1, 1].map(v => v * (.20 + .95 * k)), crop: [(1 - q[0] * zoom) / 2 + m, (1 - q[1] * zoom) / 2, q[0] * zoom, q[1] * zoom] }); }
      const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2, w = .0013 + .0012 * k, g = .30 + 1.1 * k; V.line(x0, y0, x1, y0, col, w, g); V.line(x1, y0, x1, y1, col, w, g); V.line(x1, y1, x0, y1, col, w, g); V.line(x0, y1, x0, y0, col, w, g);
      const n = Math.min(b.h * .20, b.w / (t.g.name.length * 5.7) * 6 * .8); V.shade(b.x, y1 - n * .95, b.w * .9, n * 1.15, .55, .03); V.text(t.g.name, b.x, y1 - n * .95, n, k > .5 ? white : [.6, .64, .74], .55 + .85 * k, 1);
      if (t.g.id === (this.dealing ? this.dealing === true ? 'carom' : this.dealing : this.sorry?.id || 'carom') && this.note) { const w = this.note, z = Math.min(b.h * .125, b.w / (w.length * 5.7) * 6 * .86); V.shade(b.x, b.y - b.h * .10, b.w * .96, z * 2.6, .86, .03); V.text(w, b.x, b.y - b.h * .10, z, white, 1.25, 1); if (this.dealing) for (let q = 0; q < 14; q++) { const f = ((q / 14 + this.t * .16) % 1) * 2 * (b.w + b.h), X = f < b.w ? x0 + f : f < b.w + b.h ? x1 : f < 2 * b.w + b.h ? x1 - (f - b.w - b.h) : x0, Y = f < b.w ? y0 : f < b.w + b.h ? y0 + f - b.w : f < 2 * b.w + b.h ? y1 : y1 - (f - 2 * b.w - b.h); V.line(X, Y, X + .0001, Y, T.line, .0034, 2.2); } }   // bulbs run round it while the table is being laid
      if (k > .02) { const s = .5 + .5 * Math.sin(this.t * 2.6), d = .012 + .004 * s; for (const [X, Y, u, v] of [[x0, y0, -1, -1], [x1, y0, 1, -1], [x1, y1, 1, 1], [x0, y1, -1, 1]]) { V.line(X + u * d, Y + v * d, X + u * (d - .035), Y + v * d, col, .0018, 1.3 * k); V.line(X + u * d, Y + v * d, X + u * d, Y + v * (d - .035), col, .0018, 1.3 * k); } }
    }
    if (this.remote?.state === 'open' && !this.remote.count) this.showCode(V, U, c, this.tiles, 'Or point with your phone');
  }
  // near: what it hangs beside, as a box, or everything it must keep clear of. Without either, the ring in Kessler's lobby
  showCode(V, U, c, near, words) {
    const G = V.s.G, u = this.remote.url, by = near || this.W.ring; if (this.qrOf !== u || this.qrV !== V || this.qrR !== by) { this.qrR = by; this.qrOf = u; this.qrV = V; this.qrT = null; this.remote.qr().then(q => { if (q.of !== this.qrOf || this.V !== V) return; const g = G.g; this.qrT = G.tex({ w: 1, h: 1, data: new Uint8Array(4), filter: 'NEAREST' }); G.image(this.qrT, q.c); V.qr = this.qrT; }).catch(() => {}); const r = by, t = near ? null : V.name; this.qrB = Array.isArray(near) ? this.A.box(1, 0, .30, { pull: .30, most: .21, taken: near.map(b => ({ x: b.x, y: b.y, w: b.w + .07, h: b.h + .07 })) }) : this.A.box(1, r.x + (r.x > 0 ? -.4 : .4), r.y, { pull: .12, most: .30, taken: [near ? { ...near, h: near.h + .10, y: near.y + .04 } : { x: r.x, y: r.y + .02, w: Math.max(.26, r.r * 3.2), h: r.r * 3.4 }, ...(t ? [t] : [])] }); }
    const b = this.qrB; if (!this.qrT || !b || b.h < .10) return; const z = b.h * .80; V.now(b.x, b.y, b.w, b.h, .55, .03, U, c); V.picture(this.qrT, { x: b.x, y: b.y - b.h * .07, w: z, h: z }, U, c, { k: 1 }); V.text(words, b.x, b.y + b.h * .43, Math.min(.015, b.h * .06, b.w / (words.length * 5.7) * 6), [.92, .95, 1], .8, 1);
  }

  // ---- hands and keys. u, v: where in the scan's picture, 0..1
  point(what, u, v, how = {}) {
    const p = u === undefined || u === null ? null : [(u - .5) * this.A.asp, v - .5]; if (this.calm) { if (!p) return; const i = this.tiles.findIndex(t => Math.abs(p[0] - t.x) < t.w * .53 && Math.abs(p[1] - t.y) < t.h * .53); if (i >= 0) this.select(i); if (what === 'down') this.downOn = i; if (what === 'up' && i >= 0 && i === this.downOn) this.pick(i); return; }
    if (this.paused) { if (what === 'down') this.pause(false); return; } (this.C || this.players).point(what, p, how);
  }
  key(k, down, code = '') {
    if (k === null) { this.players.key(null); return true; } if (this.calm) { if (!down) return false; if (k === 'ArrowRight' || k === 'ArrowDown') { this.select(this.focus + 1); return true; } if (k === 'ArrowLeft' || k === 'ArrowUp') { this.select(this.focus - 1); return true; } if (k === 'Enter' || k === ' ') { this.pick(); return true; } return false; }
    if (down && (k === 'Escape' || k === 'p' || k === 'P')) { this.pause(); return true; } if (down && (k === 'm' || k === 'M')) { this.sound?.toggle(); this.onchange?.(); return true; } if (this.paused) return false; return (this.C || this.players).key(k, down, code);
  }
  unlit(on) { this.pause(on); }
  close() { this.dealer?.close(); this.C?.close(); this.shut(); this.sound?.s('scene', 'off'); this.sound = null; this.e.host(null); this.dead = true; }
}
