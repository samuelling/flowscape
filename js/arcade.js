// What Play puts on the wall. First a menu: every game hangs in a free place between the things that are really there, one on each wall of a corner. Then, for a game that is flown on the wall itself, the game.
// To add a game: one more entry in GAMES. If it runs on the wall like Kessler it is started here; if it takes over the screen like Sanguine, app.js starts it.
import { Contours } from './contours.js';
import { Arena } from '../kessler/arena.js';
import { World, pilot, COLORS, NAMES } from '../kessler/world.js';
import { View } from '../kessler/view.js';
import { Players } from '../kessler/players.js';
export const GAMES = [
  { id: 'kessler', name: 'Kessler', line: 'Fly through the wall. Whatever stands on it is solid. One to four players', img: 'img/game-kessler.jpg', wall: true },
  { id: 'sanguine', name: 'Sanguine', line: 'Draw one line, and she dances it with blades. One player', img: 'img/game-sanguine.jpg', theme: 4 },
];
// a wall is worked out once, and again only if what is to be lit on it has changed
const made = new WeakMap(), arenaOf = (s, hub) => { let q = made.get(s); if (!q || q.mask !== s.mask) made.set(s, q = { mask: s.mask, A: new Arena(s, new Contours(s), s.aspect, hub) }); return q.A; };
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export class Arcade {
  // photo: how much of the wall itself to show, where no real one is under the light
  constructor(e, surface, { pad = null, photo = 0, best = 0, phones = true, gentle = false, bare = false } = {}) {
    Object.assign(this, { e, surface, photo, best, mode: 'menu', focus: 0, paused: false, rule: 'together', gentle, bare, sound: null, host: null, record: false, t: 0, ask: phones, pics: {} }); this.onchange = this.onpick = this.onbest = null;
    this.A = arenaOf(surface, e.hub || [0, 0]); this.players = new Players(this, pad); this.tiles = bare ? [] : this.hang(); this.attract(); const me = this; e.s.layers = {}; e.begin(); e.order = []; e.host(function (stage) { me.V = new View(stage, me); me.pics = {}; me.V.t = 9; return me.V; }); this.look();
  }
  get calm() { return this.mode === 'menu'; }
  get fight() { return this.W.state === 'wave' || this.W.state === 'round'; }
  // a place for every game: as large as the wall allows, clear of what stands there, and in a corner each on a wall of its own
  hang() { const A = this.A, F = A.folds.find(f => f.tall), at = y => F.a[0] + (F.b[0] - F.a[0]) * (y - F.a[1]) / ((F.b[1] - F.a[1]) || 1), out = [], n = GAMES.length; GAMES.forEach((g, i) => { const x = F ? at(0) + (i - (n - 1) / 2) * 2 * A.asp * .24 : (i - (n - 1) / 2) * A.asp * .44, side = F && n === 2 ? (X, Y) => (X < at(Y)) === (i === 0) : null; let b = A.box(1.6, x, 0, { pull: .10, most: .46, taken: out, wall: side }); if (!b || b.h < .15) b = A.box(1.6, x, 0, { pull: .05, most: .46, taken: out }); if (!b || b.h < .13) b = { x: clamp(x, -A.asp * .27, A.asp * .27), y: 0, w: .36, h: .225, bold: true }; out.push({ ...b, g, k: 0 }); }); return out; }
  // two ships that fly by themselves, for whoever is choosing
  attract() { this.W = new World(this.A, { quiet: true }); this.W.join(0); this.W.join(1); if (this.bare) { this.W.join(2); this.W.relics = { fork: 1, bank: 1 }; } this.W.begin(this.bare ? 1 + (Math.random() * 3 | 0) : Math.random() * 3 | 0); if (this.bare) this.W.relics = { fork: 1, bank: 1 }; this.W.lives = 99; }
  look() { const t = this.bare ? Math.random() * 4 | 0 : GAMES[this.focus].theme; if (this.V && this.calm) this.V.goal = t ?? 0; }
  pick(i = this.focus) { this.focus = i; this.onpick?.(GAMES[i]); }
  select(i) { i = (i + GAMES.length) % GAMES.length; if (i === this.focus) return; this.focus = i; this.look(); this.sound?.hit('tap', { gain: .3, rate: 1.4 }); this.onchange?.(); }

  // ---- Kessler, on this wall
  fly(sound) { this.mode = 'kessler'; this.sound = sound; this.fresh(); this.V.goal = 0; this.V.t = 0; sound?.s('scene', 'title', 0); if (this.ask) this.invite(); this.onchange?.(); }
  fresh() { this.W = new World(this.A, { mode: this.rule, gentle: this.gentle }); this.paused = this.record = false; this.players.again(); this.V.say = null; this.V.overT = 0; }
  setRule(r) { if (r === this.rule) return; this.rule = r; this.fresh(); this.sound?.s('scene', 'title', 0); this.onchange?.(); }
  setGentle(on) { this.gentle = on; const W = this.W; if (this.calm || W.gentle === on) return; if (W.state === 'lobby' || W.state === 'over') { this.fresh(); this.sound?.s('scene', 'title', 0); } this.onchange?.(); }
  pause(on = !this.paused) { if (this.mode !== 'kessler' || this.W.state === 'lobby' || this.W.state === 'over' || on === this.paused) return; this.paused = on; this.players.keys.clear(); this.sound?.dip(on ? .3 : 1, on ? 1e5 : 0, .3); this.sound?.wind(0); this.onchange?.(); }
  back() { this.mode = 'menu'; this.paused = false; this.shut(); this.players.seats.clear(); this.players.phones.clear(); this.attract(); this.V.say = null; this.look(); this.sound?.s('scene', 'off'); this.sound = null; this.onchange?.(); }
  // phones. The room at the relay is only opened once somebody is about to fly
  async invite() {
    if (this.host || this.asking) return; this.asking = true; const { Host, newCode } = await import('../kessler/wire.js'), P = this.players; if (this.mode !== 'kessler') { this.asking = false; return; } this.code = newCode();
    this.host = new Host(this.code, { state: () => this.onchange?.(), phone: id => { P.phones.set(id, { c: {}, buzz: (ms, s) => { if (s > .22) this.host?.say(id, { buzz: Math.min(400, ms) }); } }); const s = P.sit(id, 'phone', 'Phone'); if (!s) P.phones.delete(id); return s ? s.slot : -1; }, gone: id => { P.rise(id); P.phones.delete(id); }, sticks: (id, c) => { const p = P.phones.get(id); if (!p) return; if (!P.seats.has(id)) { const s = P.sit(id, 'phone', 'Phone'); if (s) this.host?.say(id, { seat: s.slot }); } p.c = c; } }); this.asking = false; this.onchange?.();
  }
  get url() { return this.code ? new URL('join/', document.baseURI).href.replace(/^http:\/\/localhost[^/]*\//, 'https://linglab.org/flowscape/') + '#' + this.code : ''; }
  // the code as a picture: one byte a square, light round it
  async qr() { if (this.squares?.of === this.url) return this.squares; const { default: make } = await import('../kessler/vendor/qrcode.js'), q = make(0, 'M'); q.addData(this.url); q.make(); const n = q.getModuleCount(), c = document.createElement('canvas'), m = 3, x = c.getContext('2d'); c.width = c.height = n + m * 2; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect(b + m, a + m, 1, 1); return this.squares = { of: this.url, c }; }
  shut() { this.host?.close(); this.host = null; this.code = ''; this.squares = null; }

  // ---- each frame, from the view
  step(dt) {
    this.t += dt; const W = this.W; if (this.calm) { const c = new Map(); for (const s of W.ships) { s.inv = Math.max(s.inv, .1); c.set(s.slot, pilot(W, s, .6)); } W.step(Math.min(dt, .05), c); if (W.state === 'over' || W.wave > 4) this.attract(); for (const [i, t] of this.tiles.entries()) t.k += ((i === this.focus ? 1 : 0) - t.k) * Math.min(1, dt * 7); return; }
    const c = this.players.read(dt); this.host?.tick(); if (W.state === 'over') { this.overT = (this.overT || 0) + dt; if (this.overT > 1.4 && [...c.values()].some(q => q.fire && (q.ax || q.ay || q.dash || q.fire))) { this.overT = 0; this.record = false; W.begin(0); this.V.overT = 0; this.onchange?.(); } } else this.overT = 0;
    if (!this.paused) W.step(Math.min(dt, .05), c); this.sound?.wind(this.paused ? 0 : clamp(W.ships.reduce((a, s) => a + (s.alive ? s.thrust || 0 : 0), 0) / 1.6)); if (this.host && (this.tellT = (this.tellT || 0) + dt) > .3) { this.tellT = 0; for (const [id, s] of this.players.seats) if (s.kind === 'phone') { const q = this.players.ship(s); if (q) this.host.say(id, { seat: s.slot, pips: q.pips, max: q.max, nova: Math.round(q.nova * 10) / 10, left: q.left, up: q.alive ? 1 : 0 }); } }
  }
  // how to fly, a line at a time, for whatever people in the ring are holding
  tip() { const P = this.players, K = new Set([...P.seats.values()].map(s => s.kind)), sony = P.pad?.sony !== false, L = []; if (K.has('pad')) L.push('Left stick flies, right stick shoots', `${sony ? 'R1' : 'RB'} dashes, through anything`, `Hold ${sony ? 'L2' : 'LT'} to throw a line`); if (K.has('desk')) { const twin = performance.now() - P.desk.keyed < 2e4; L.push(...(twin ? ['W A S D flies, the mouse shoots', 'Space dashes, through anything', 'Hold the right button to throw a line'] : P.desk.touch ? ['The ship flies to your finger', 'Tap to dash, through anything'] : ['The ship flies to where you point', 'Click to dash, through anything', 'Or fly with W A S D and shoot with the mouse'])); } if (K.has('phone')) L.push('Left thumb flies, right thumb shoots', 'Tap on the left to dash, through anything'); if (!L.length) return null; const n = this.t / 3.4, i = Math.floor(n) % L.length, f = n % 1; return { t: L[i], k: Math.min(1, f * 6, (1 - f) * 6), on: Math.min(1, f * 4) }; }
  heard(ev) {
    if (this.calm) return; this.sound?.hear(ev, this.W, this.A.asp); const P = this.players; let tell = false; for (const [k, a, b, c, d, , g] of ev) switch (k) {
      case 'hurt': P.feel(a.slot, .9, .7, 260); break; case 'down': P.feel(a.slot, 1, 1, 520); break; case 'dash': P.feel(a.slot, .1, .45, 60); break; case 'nova': P.feel(null, 1, .8, 480); break; case 'smash': P.feel(a.slot, .7, .5, 110); break; case 'knock': if (b > .5) P.feel(a.slot, .3, .1, 50); break; case 'rope': P.feel(a.slot, 0, .35, 40); break; case 'sling': P.feel(a.slot, .2, .5, 90); break; case 'burst': if (g) P.feel(g.slot, .12 * d, .10 * d, 60); break; case 'novaready': P.feel(a.slot, .1, .6, 160); break; case 'gem': P.feel(a.slot, 0, .10, 22); break; case 'revive': P.feel(a.slot, .3, .6, 260); break; case 'warden': P.feel(null, .8, .2, 700); break;
      case 'over': if (b === null && a > this.best) { this.best = a; this.record = true; this.onbest?.(a); } tell = true; break; case 'join': case 'left': case 'wave': case 'begin': case 'round': case 'won': case 'gift': case 'take': case 'clear': tell = true; break;
    } if (tell) this.onchange?.();
  }

  // ---- the menu, and the code for phones, over the view
  pic(src) { const V = this.V, G = V.s.G; let p = this.pics[src]; if (p) return p; p = this.pics[src] = { x: null }; const im = new Image(); im.onload = () => { p.x = G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); G.image(p.x, im); p.asp = im.width / im.height; }; im.src = new URL(src, new URL('..', import.meta.url)).href; return p; }
  paint(V, U, c) {
    const T = V.th, white = [.92, .95, 1]; if (!this.calm) { if (this.W.state === 'lobby' && this.host?.state === 'open') this.showCode(V, U, c); return; }
    if (this.bare) return; V.now(0, 0, this.A.asp * 1.2, 1.2, .42, .01, U, c);   // the game behind the menu stays behind it
    for (const [i, t] of this.tiles.entries()) {
      const k = t.k, z = 1 + .035 * k, b = { x: t.x, y: t.y, w: t.w * z * .94, h: t.h * z * .94 }, p = this.pic(t.g.img), col = i === this.focus ? T.line : white; V.now(b.x, b.y, b.w + .06, b.h + .06, .8, .03, U, c);
      if (p.x) { const want = b.w / b.h, q = want > p.asp ? [1, p.asp / want] : [want / p.asp, 1], zoom = 1 - .06 * k - .02 * Math.sin(this.t * .3 + i), m = .04 * Math.sin(this.t * .17 + i * 2) * (1 - q[0] * zoom); V.picture(p.x, b, U, c, { k: 1, tint: [1, 1, 1].map(v => v * (.20 + .95 * k)), crop: [(1 - q[0] * zoom) / 2 + m, (1 - q[1] * zoom) / 2, q[0] * zoom, q[1] * zoom] }); }
      const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2, w = .0013 + .0012 * k, g = .30 + 1.1 * k; V.line(x0, y0, x1, y0, col, w, g); V.line(x1, y0, x1, y1, col, w, g); V.line(x1, y1, x0, y1, col, w, g); V.line(x0, y1, x0, y0, col, w, g);
      const n = Math.min(b.h * .20, b.w / (t.g.name.length * 5.7) * 6 * .8); V.shade(b.x, y1 - n * .95, b.w * .9, n * 1.15, .55, .03); V.text(t.g.name, b.x, y1 - n * .95, n, k > .5 ? white : [.6, .64, .74], .55 + .85 * k, 1);
      if (k > .02) { const s = .5 + .5 * Math.sin(this.t * 2.6), d = .012 + .004 * s; for (const [X, Y, u, v] of [[x0, y0, -1, -1], [x1, y0, 1, -1], [x1, y1, 1, 1], [x0, y1, -1, 1]]) { V.line(X + u * d, Y + v * d, X + u * (d - .035), Y + v * d, col, .0018, 1.3 * k); V.line(X + u * d, Y + v * d, X + u * d, Y + v * (d - .035), col, .0018, 1.3 * k); } }
    }
  }
  showCode(V, U, c) {
    const G = V.s.G, u = this.url; if (this.qrOf !== u || this.qrV !== V || this.qrR !== this.W.ring) { this.qrR = this.W.ring; this.qrOf = u; this.qrV = V; this.qrT = null; this.qr().then(q => { if (q.of !== this.qrOf || this.V !== V) return; const g = G.g; this.qrT = G.tex({ w: 1, h: 1, data: new Uint8Array(4), filter: 'NEAREST' }); G.image(this.qrT, q.c); V.qr = this.qrT; }).catch(() => {}); const r = this.W.ring, t = V.name; this.qrB = this.A.box(1, r.x + (r.x > 0 ? -.4 : .4), r.y, { pull: .12, most: .30, taken: [{ x: r.x, y: r.y + .02, w: Math.max(.26, r.r * 3.2), h: r.r * 3.4 }, ...(t ? [t] : [])] }); }
    const b = this.qrB; if (!this.qrT || !b || b.h < .10) return; const z = b.h * .80; V.picture(this.qrT, { x: b.x, y: b.y - b.h * .07, w: z, h: z }, U, c, { k: 1 }); V.text('Or fly with a phone', b.x, b.y + b.h * .43, Math.min(.015, b.h * .06), [.92, .95, 1], .8, 1);
  }

  // ---- hands and keys. u, v: where in the scan's picture, 0..1
  point(what, u, v, how = {}) {
    const p = u === undefined || u === null ? null : [(u - .5) * this.A.asp, v - .5]; if (this.calm) { if (!p) return; const i = this.tiles.findIndex(t => Math.abs(p[0] - t.x) < t.w * .53 && Math.abs(p[1] - t.y) < t.h * .53); if (i >= 0) this.select(i); if (what === 'down') this.downOn = i; if (what === 'up' && i >= 0 && i === this.downOn) this.pick(i); return; }
    if (this.paused) { if (what === 'down') this.pause(false); return; } this.players.point(what, p, how);
  }
  key(k, down) {
    if (k === null) { this.players.key(null); return true; } if (this.calm) { if (!down) return false; if (k === 'ArrowRight' || k === 'ArrowDown') { this.select(this.focus + 1); return true; } if (k === 'ArrowLeft' || k === 'ArrowUp') { this.select(this.focus - 1); return true; } if (k === 'Enter' || k === ' ') { this.pick(); return true; } return false; }
    if (down && (k === 'Escape' || k === 'p' || k === 'P')) { this.pause(); return true; } if (down && (k === 'm' || k === 'M')) { this.sound?.toggle(); this.onchange?.(); return true; } if (this.paused) return false; return this.players.key(k, down);
  }
  unlit(on) { this.pause(on); }
  close() { this.shut(); this.sound?.s('scene', 'off'); this.sound = null; this.e.host(null); this.dead = true; }
}
