// Where the walls, the ceiling and the floor are. After a scan a grid of squares lies on every surface it found, on this screen and on the wall itself, so that anybody can see whether it fits.
// Where it does not, the seams between the surfaces are pulled into place, like keystoning in three dimensions: they stay sewn together, and each point catches on the real corner, because the scan knows where that is (js/net.js).
// A wall that was kept from another day has the same grid, to see whether the projector still stands as it did. If it was knocked, the whole picture is tugged back into place, held by a few pins (js/pin.js).
import { cellsOf, describe } from './planes.js';
import { copy, split, areaAt, inside, named, roomOf, swift, settled, plumb, grid, bend, drop, strike, draw, pointAt, seamAt, rebuild, plainly, carryMask, sketch } from './net.js';
import { prune, shaped, shapeOf, simpler } from './shape.js';
import { fit, push, pull, pinned } from './pin.js';
import { carry } from './named.js';
import { heights, deepSurface } from './deep.js';
import { buildSurface } from './decode.js';
import { ROOM } from './show/stage.js';
const hyp = Math.hypot, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), soon = () => new Promise(r => setTimeout(r, 30));
const TONE = { wall: ['#ffcf7a', '#ff9f5c'], ceiling: ['#8fd8ff', '#8fd8ff'], floor: ['#6ff0b0', '#6ff0b0'] }, CREAM = '#fff3d8', GREEN = '#6ff0b0', EDGE = .07;
export const CALLED = { wall: 'Wall', ceiling: 'Ceiling', floor: 'Floor' };
const empty = () => ({ p: [], l: [], f: [] }), cap = t => t[0].toUpperCase() + t.slice(1);

// The same scan, laid out by another drawing of the room. s: the wall as it was, raw: what the camera saw. Everything that was found or done on it comes along
export function relaid(s, raw, R, net) {
  const build = raw.deep ? (rel, q) => deepSurface(q.dec, q.photo, q.tint, rel || undefined) : (rel, q) => buildSurface(q.dec, q.photo, 480, rel ? { rel } : {}), n = R && R.m > 1 ? rebuild(raw, R, build) : plainly(raw, build); if (net) n.net = copy(net);
  for (const k of ['formed', 'lag', 'peak', 'drift', 'cell', 'mended', 'care', 'when', 'scan', 'exact']) if (s[k] !== undefined) n[k] = s[k]; try { if (s.touched) { carryMask(s, n); n.touched = 1; } if (s.things || s.plan) carry(s, n); } catch (e) { console.warn('not carried over', e); } return n;
}
export class Seams {
  // canvas: the picture on this screen. o: told() when what is said about it changed
  constructor(canvas, o) { Object.assign(this, { c: canvas, x: canvas.getContext('2d'), o, on: false, stage: 'look', net: null, R: null, G: null, pins: [], past: [], next: [], sel: -1, face: -1, over: null, p: null, down: null, draft: null, band: null, busy: false, stale: true, asked: 0, pulses: [] }); this.wire(); }

  // ---- coming and going. s: the wall as it is now, raw: what the camera saw { dec, photo, tint, deep }. kept: it comes from another day
  open(e, s, raw, { kept = false, pretend = false } = {}) {
    const fresh = this.s !== s || this.raw !== raw; Object.assign(this, { e, on: true, kept, stage: kept ? 'fit' : pretend || s.formed ? 'look' : 'form', vague: '', sel: -1, face: -1, over: null, p: null, down: null, draft: null, band: null });
    if (fresh) {
      this.s = s; this.raw = raw; this.past = []; this.next = []; const F = s.flatOf || (s.unfolded ? s : null), B = this.B = F || s, own = s.room || s.unfolded?.room, R = own?.drawn || own, net = s.net || s.unfolded?.net; this.box = F ? [0, 0, 1, 1] : s.box || [0, 0, 1, 1]; this.C = cellsOf(raw.dec, R && F ? { H: R.H, toward: R.E } : heights(raw.dec)); if (this.C) this.C.exact = raw.dec.exact; this.net = net ? copy(net) : empty(); this.R = R && F && net ? R : null; this.pins = (B.pins || []).map(q => ({ ...q }));
      if (R && F && !net) try { const N = sketch(raw.dec, R); if (N) this.net = prune(this.C, roomOf(raw.dec, this.C, N, { down: plumb(R) }).net, { down: plumb(R) }).net; } catch (x) { console.warn(x); }
      if (s.lies && !this.net.f.length) this.net.f.push({ x: .5, y: .5, kind: s.lies }); const f = B.fine?.photo ? B.fine : B, c = this.photo = sheet(f.mw, f.mh), x = c.getContext('2d'), im = x.createImageData(f.mw, f.mh); for (let j = 0; j < f.photo.length; j += 4) { const l = (f.photo[j] + f.photo[j + 1] + f.photo[j + 2]) / 3; for (let q = 0; q < 3; q++) im.data[j + q] = Math.min(255, (f.photo[j + q] * .72 + l * .28) * .8); im.data[j + 3] = 255; } x.putImageData(im, 0, 0);
      const m = this.lit = sheet(B.mw, B.mh), z = m.getContext('2d'), q = z.createImageData(B.mw, B.mh); for (let j = 0; j < B.mw * B.mh; j++) { q.data[j * 4] = q.data[j * 4 + 1] = q.data[j * 4 + 2] = 255; q.data[j * 4 + 3] = B.surf[j * 4 + 2] ? 255 : 0; } z.putImageData(q, 0, 0);
      // a room that was kept before walls were stood up straight is worked out once more
      const bent = this.R && this.R.m > 1 && !this.R.meas && this.net.l.length && !this.R.kind.includes('slope'); if (this.R && !bent) this.lie(); else if (this.C) this.work(); this.restood = !!bent && !!this.R?.meas; this.first = this.snap; this.held0 = this.shape; this.offs0 = this.offs; this.pins0 = JSON.stringify(this.pins);
    }
    this.was = { layers: e.s.layers, outside: e.s.outside, comp: e.s.comp, drift: e.s.drift, reveal: e.s.reveal, brightness: e.s.brightness, hush: e.s.hush }; Object.assign(e.s, { outside: 1, comp: 0, drift: false, reveal: 0, layers: {}, brightness: 1 }); if (e.surface !== this.B) e.setSurface(this.B); e.begin(); e.inn?.fill(0); const me = this, make = function (stage) { return me.wall = new OnRoom(stage, me); }; make.early = OnRoom.early; e.host(make); this.show();
  }
  close() { if (!this.on) return; this.on = false; const e = this.e; this.wall = null; this.p = this.over = this.down = this.draft = this.band = null; if (e?.surface) { e.host(null); Object.assign(e.s, this.was); e.begin(); } this.e = null; }
  forget() { this.s = this.raw = null; }
  // what decides how the walls are laid, and what is only left dark
  get shape() { const N = this.net; return JSON.stringify([N.p, N.l, this.many ? this.R.kind : []]); }
  get offs() { return JSON.stringify(this.said.map(q => !!q?.off)); }
  get changed() { return this.on && !!this.net && (this.shape !== this.held0 || this.restood || this.offs !== this.offs0 || JSON.stringify(this.pins) !== this.pins0); }
  get asp() { const d = this.raw.dec; return d.w / d.h; }
  get kinds() { return (this.live && this.down?.i ? this.live : this.R)?.kind || ['wall']; }
  get many() { return (this.R?.m || 1) > 1; }

  // ---- working it out
  lie() { const R = this.R; this.live = null; this.G = split(this.net, plumb(R)); this.lines = R && this.C ? grid(R, this.C, R.m > 1 ? .085 : .1) : []; this.tags = null; this.stale = true; }
  work() { const { dec } = this.raw, O = roomOf(dec, this.C, this.net, { down: plumb(this.R) }); if (O.R) { this.net = O.net; this.R = O.R; this.C = cellsOf(dec, { H: O.R.H, toward: O.R.E }) || this.C; this.C.exact = dec.exact; } this.loose = false; this.lie(); this.show(); return O; }
  // after a point was moved only its own corner is new. The whole room is gone over once more before the walls are laid. others: whether the points nobody touched may move, too
  quick(others = true) { if (!this.R || this.R.m < 2 || split(this.net, plumb(this.R)).F.length !== this.R.m) return this.work(); const down = plumb(this.R); if (others) this.net = settled(this.C, this.net, { down }); const O = swift(this.raw.dec, this.C, this.net, this.R, { down }); if (!O.R) return this.work(); const R = this.R, L = O.R; for (const k of ['fc', 'fp', 'cy', 'rho', 'base', 'asp', 'up', 'H', 'E']) L[k] ??= R[k]; this.R = L; this.loose = true; this.lie(); this.show(); return O; }
  // somebody is still pulling
  hurry() { const t = performance.now(); if (t - (this.last || 0) < Math.max(60, (this.took || 0) * 2.2) || !this.many) { this.G = split(this.net, plumb(this.R)); this.stale = true; return; } this.last = t; try { const O = swift(this.raw.dec, this.C, this.net, this.R, { down: plumb(this.R) }); if (O.R) { this.G = O.A; this.live = O.R; this.lines = grid(O.R, this.C, .085); this.tags = null; } } catch (e) { console.warn(e); } this.took = performance.now() - t; this.stale = true; }

  // ---- changes, and back again
  get snap() { return { net: copy(this.net), pins: this.pins.map(q => ({ ...q })), R: this.R, C: this.C, loose: this.loose }; }
  keep() { this.past.push(this.snap); if (this.past.length > 60) this.past.shift(); this.next = []; }
  put(q) { const moved = JSON.stringify(q.pins) !== JSON.stringify(this.pins); Object.assign(this, { net: copy(q.net), pins: q.pins.map(v => ({ ...v })), R: q.R, C: q.C, loose: q.loose, sel: -1, face: -1, draft: null }); this.lie(); if (moved) this.tie(); this.show(); this.o.told?.(); }
  undo() { if (this.draft) { this.draft.pop(); if (!this.draft.length) this.draft = null; this.show(); return this.o.told?.(); } const q = this.past.pop(); if (q) { this.next.push(this.snap); this.put(q); } }
  redo() { const q = this.next.pop(); if (q) { this.past.push(this.snap); this.put(q); } }
  again() { this.keep(); this.put(this.stage === 'pins' ? { ...this.snap, pins: [] } : { ...this.first, pins: this.pins }); }
  // a point has been let go, or put down: it catches on the real corner if there is one near, and stays where it is if not
  caught(i, at = this.net.p[i].slice(0, 2)) {
    const p = this.net.p[i], before = copy(this.net), room = this.R; p.length = 2; p[0] = at[0]; p[1] = at[1]; const O = this.quick(), q = this.net.p[i], far = q ? hyp(q[0] - at[0], (q[1] - at[1]) / this.asp) : 9; if (far > .026 || !O?.R || !this.bends(i)) { this.net = before; this.R = room; this.net.p[i] = [at[0], at[1], 1]; this.quick(false); this.pulse(i, false); return false; } this.pulse(i, true); return true;
  }
  // does anything really turn at this point?
  bends(i) { const L = (this.R?.folds || []).filter(f => { const l = this.net.l[f.l]; return l && (l.a === i || l.b === i); }), up = L.filter(f => f.tall); return (up.length ? up : L).some(f => f.deg > 6); }
  pulse(i, good) { const p = this.net.p[i]; if (p) this.ring(p, good); }
  ring(p, good) { this.pulses.push({ x: p[0], y: p[1], t: performance.now(), good }); const go = () => { this.stale = true; this.show(); if (this.pulses.length && this.on) requestAnimationFrame(go); }; requestAnimationFrame(go); }
  // which side of a seam its corners hang to: down into the wall under a ceiling, up from a floor, and not at all between two pieces of ceiling
  hang(q) { const K = q.s.f.map(i => this.R?.kind?.[i]); return K.includes('wall') ? K.includes('ceiling') ? 1 : K.includes('floor') ? -1 : 0 : 0; }
  // a new line: a corner if it runs straight up, the rim of a ceiling or a floor if it runs across
  line(pts) {
    const down = plumb(this.R), a = pts[0], z = pts.at(-1), mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2, d = down(mx, my), w = [z[0] - a[0], (z[1] - a[1]) / this.asp], n = [d[0], d[1] / this.asp], t = Math.abs(w[0] * n[0] + w[1] * n[1]) / (hyp(...w) * hyp(...n) || 1), post = pts.length === 2 && t > .93 ? 1 : 0, k = this.R?.tiles ? areaAt(this.G.F, mx, my) : -1, roof = k >= 0 && this.R.kind[k] !== 'wall';
    // what lies above it, and what below? The smaller part is ceiling, or floor
    let hang = 0; if (!post && !roof) { const L = this.C.live; let hi = 0, lo = 0; for (let q = 0; q < L.length; q += 7) { const j = L[q], x = (this.C.cu[j] + 1) / 2, y = (this.C.cv[j] + 1) / 2; if (k >= 0 && !inside(this.G.F[k].poly, x, y)) continue; let i = 0; while (i < pts.length - 2 && x > Math.max(pts[i][0], pts[i + 1][0])) i++; const p = pts[i], r = pts[i + 1], Y = p[1] + (r[1] - p[1]) * ((x - p[0]) / (r[0] - p[0] || 1e-6)); if (y < Y) hi++; else lo++; } hang = this.R?.kind?.includes('ceiling') ? -1 : this.R?.kind?.includes('floor') ? 1 : hi <= lo * 1.25 ? 1 : -1; }
    this.keep(); const D = draw(this.net, pts, { post, hang, asp: this.asp }); this.net = D.net; this.work(); for (const i of D.at) if (this.net.p[i]) this.pulse(i, true); this.sel = -1; this.o.told?.();
  }
  finishLine() { const L = this.draft; this.draft = null; if (L?.length > 1) this.line(L); this.show(); this.o.told?.(); }
  cancelLine() { this.draft = this.band = null; this.show(); this.o.told?.(); }
  removePoint() { if (this.sel < 0) return; this.keep(); this.net = drop(this.net, this.sel); this.sel = -1; this.work(); this.o.told?.(); }
  removeLine() { if (this.sel < 0) return; const k = this.net.l.findIndex(l => !l.up && (l.a === this.sel || l.b === this.sel)); if (k < 0) return; this.keep(); this.net = strike(this.net, k); this.sel = -1; this.work(); this.o.told?.(); }

  // ---- its shape, said instead of drawn
  get form() { return shapeOf(this.many ? this.R : null); }
  async think(f) { if (this.busy || !this.C) return; this.busy = 'seek'; this.vague = ''; this.show(); this.o.told?.(); await soon(); await soon(); try { f(); } catch (e) { console.warn(e); this.vague = 'That did not work out. Try another shape, or draw the lines yourself.'; } this.busy = false; this.sel = this.face = -1; if (this.on) { this.show(); this.o.told?.(); } }
  take(net) { this.keep(); this.net = copy(net); this.work(); this.net.p.forEach((_, i) => this.pulse(i, true)); }
  // o: walls, ceiling or floor, whatever is different now
  sought(want) { const now = { net: this.net, R: this.R, C: this.C }, a = this.first; return shaped(this.raw.dec, this.C, a && a.net !== this.net && a.R !== this.R ? [now, a] : [now], want); }
  as(o) { const want = { ...this.form, ...o }; return this.think(() => { const Q = this.sought(want); if (!Q || Q.off) { this.vague = 'The scan cannot make that out here. Take the nearest shape, and put the lines right yourself in the next step.'; return; } this.take(Q.net); if (!Q.sure) this.vague = 'The scan hardly sees that line, so this is a guess. You can pull it into place in the next step.'; }); }
  // one corner fewer: the one that explains the least. And one more, where it explains the most
  less() { return this.think(() => { const Q = simpler(this.C, this.net, { down: plumb(this.R) }); if (Q) this.take(Q.net); else { this.keep(); this.net = empty(); this.work(); } }); }
  more() { return this.think(() => { const F = this.form, Q = this.sought({ ...F, walls: F.walls + 1 }); if (Q && !Q.off && Q.sure) this.take(Q.net); else this.vague = 'The scan sees no further corner. If there is one, choose “Fix a corner” and draw it.'; }); }

  // ---- names
  get said() { return this.G ? named(this.net, this.G.F) : []; }
  get what() { const k = this.face; return k < 0 ? null : { kind: this.said[k]?.kind || this.kinds[k] || 'wall', off: !!this.said[k]?.off }; }
  say(o) { if (this.face < 0) return; this.keep(); const F = this.G.F, k = this.face, at = this.spot(k), q = { ...(this.said[k] || {}), ...o, x: at[0], y: at[1] }; this.net.f = (this.net.f || []).filter(z => areaAt(F, z.x, z.y) !== k); this.net.f.push(q); if ('kind' in o) { this.work(); this.face = areaAt(this.G.F, at[0], at[1]); } this.show(); this.o.told?.(); }
  // a place well inside the part of an area that light falls on
  spot(k) { return this.middles()[k] || (() => { const P = this.G.F[k].poly; return [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length]; })(); }
  middles() {
    if (this.tags) return this.tags; const { C, G } = this, M = G.F.map(() => []); for (let q = 0; q < C.live.length; q += 3) { const j = C.live[q], x = (C.cu[j] + 1) / 2, y = (C.cv[j] + 1) / 2; M[areaAt(G.F, x, y)]?.push([x, y]); }
    return this.tags = M.map((L, k) => { if (!L.length) return null; const m = L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]), room = p => { let d = 9; for (const s of G.S) if (s.f.includes(k)) { const a = s.a, b = s.b, ex = b[0] - a[0], ey = (b[1] - a[1]) / this.asp, t = clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) / this.asp * ey) / (ex * ex + ey * ey || 1e-9), 0, 1); d = Math.min(d, hyp(a[0] + ex * t - p[0], a[1] / this.asp + ey * t - p[1] / this.asp)); } return Math.min(d, .16); }; let best = null, v = -9; for (let i = 0; i < L.length; i += Math.max(1, L.length / 90 | 0)) { const p = L[i], s = room(p) * 1.6 - hyp(p[0] - m[0], (p[1] - m[1]) / this.asp) * .55; if (s > v) { v = s; best = p; } } return best; });
  }

  // ---- a projector that was knocked
  // where the light that lies on a place of the picture leaves the projector, by the scan alone
  leaves(uv) { const B = this.B, W = B.warp0 || B.warp, { gw, gh } = B; let b = null, d = 1e-3; for (let j = 0; j < gw * gh; j++) { if (W[j * 4 + 2] < .5) continue; const e = (W[j * 4] - uv[0]) ** 2 + (W[j * 4 + 1] - uv[1]) ** 2; if (e < d) { d = e; b = j; } } return b === null ? null : [(b % gw + .5) / gw, ((b / gw | 0) + .5) / gh]; }
  // and the place of the picture that lies under a place of the projector's own
  under(p) { const B = this.B, W = B.warp0 || B.warp, x = clamp(p[0] * B.gw | 0, 0, B.gw - 1), y = clamp(p[1] * B.gh | 0, 0, B.gh - 1), k = (y * B.gw + x) * 4; return W[k + 2] > .5 ? [W[k], W[k + 1]] : null; }
  get lamp() { const d = this.raw.dec; return d.projW / d.projH; }
  tie() { const M = fit(this.pins, this.lamp); pinned(this.B, M); this.B.pins = this.pins.map(q => ({ ...q })); this.e?.rewarp?.(); this.stale = true; }
  tug(what, uv, raw) {
    const M = this.B.pin, D = this.down, at = raw || (uv && (q => q && push(M, ...q))(this.leaves(uv))); if (what === 'cancel') { if (D?.was) { this.pins = D.was; this.tie(); } this.down = null; return this.show(); } if (what === 'down') { if (!at) return; const near = q => hyp((q[0] - at[0]) * this.lamp, q[1] - at[1]); let k = -1; this.pins.forEach((q, i) => { if (near(q.q) < .035 && (k < 0 || near(q.q) < near(this.pins[k].q))) k = i; }); this.down = { at, k, far: 0, was: this.pins.map(q => ({ ...q })), t: performance.now(), uv, from: k < 0 ? at : this.pins[k].q.slice() }; return this.show(); }
    if (!D || !at && what !== 'up') return; const now = at || D.last || D.at; D.last = now; const go = [now[0] - D.at[0], now[1] - D.at[1]]; D.far = Math.max(D.far, hyp(go[0] * this.lamp, go[1]));
    if (D.far > .003 && what !== 'up' || D.moving) { if (!D.moving) { D.moving = true; this.keep(); if (D.k < 0) { const p = pull(M, ...D.at); D.k = this.pins.push({ p, q: D.at.slice(), uv: this.under(p) }) - 1; } } this.pins[D.k].q = [clamp(D.from[0] + go[0], -.2, 1.2), clamp(D.from[1] + go[1], -.2, 1.2)]; this.tie(); this.sel = D.k; }
    if (what !== 'up') return this.show(); this.down = null; if (!D.moving) { this.keep(); if (D.k >= 0) { this.pins.splice(D.k, 1); this.sel = -1; } else { const p = pull(M, ...D.at), at = this.under(p); this.sel = this.pins.push({ p, q: D.at.slice(), uv: at }) - 1; if (at) this.ring(this.full(at), true); } this.tie(); } this.show(); this.o.told?.();
  }
  // by a hair, with the arrow keys
  nudge(x, y) { if (!this.pins.length) { const p = pull(this.B.pin, .5, .5); this.pins.push({ p, q: [.5, .5], uv: this.under(p) }); this.sel = 0; } const t = performance.now(); if (t - (this.nudged || 0) > 1200) this.keep(); this.nudged = t; const k = this.pins[this.sel] ? this.sel : this.pins.length - 1, d = this.raw.dec; this.pins[k].q = [this.pins[k].q[0] + x / d.projW, this.pins[k].q[1] + y / d.projH]; this.tie(); this.show(); }
  // a place of the surface's own picture, in the camera's whole one
  full(q) { const b = this.box; return [b[0] + q[0] * (b[2] - b[0]), b[1] + q[1] * (b[3] - b[1])]; }

  // ---- what is under the pointer
  hit(p, r) { const i = pointAt(this.net, p[0], p[1], r, this.asp); if (i >= 0) return { i }; const S = (this.G?.S || []).filter(s => s.f[0] !== s.f[1]), q = seamAt(S, p[0], p[1], r * .8, this.asp); return q ? { q } : null; }
  shone(p) { const B = this.B, b = this.box, x = Math.floor((p[0] - b[0]) / (b[2] - b[0]) * B.mw), y = Math.floor((p[1] - b[1]) / (b[3] - b[1]) * B.mh); return x >= 0 && y >= 0 && x < B.mw && y < B.mh && B.surf[(y * B.mw + x) * 4 + 2] > 0; }
  // is there still light round this place, on all sides? If not, a line that comes here has come to its end
  near(p) { const r = .022; return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([x, y]) => this.shone([p[0] + x, p[1] + y * this.asp])); }
  // uv: the place in the surface's picture. raw: in the projector's own, if the pointer is on the wall
  at(what, uv, { touch = false, wall = false, raw = null } = {}) {
    if (!this.on || this.busy) return; this.touched = touch || wall; const p = uv ? this.full(uv) : null, r = touch || wall ? .026 : .015;
    if (this.stage === 'pins') { if (p) this.p = p; else if (!this.down) this.p = null; if (!uv && !raw && what !== 'up' && what !== 'cancel') return this.show(); return this.tug(what, uv, raw); }
    if (!p || what === 'out') { if (!this.down) { this.p = this.over = null; this.show(); } if (what !== 'up' && what !== 'cancel') return; } const P = p || this.p; if (!P) return; this.p = P;
    if (what === 'cancel') { if (this.down?.net) { this.net = this.down.net; this.lie(); } this.down = this.band = null; return this.show(); } if (this.stage === 'fit') return this.show();
    if (this.stage === 'names') { this.over = null; if (what === 'down') this.down = { p: P, far: 0 }; else if (this.down) this.down.far = Math.max(this.down.far, hyp(P[0] - this.down.p[0], P[1] - this.down.p[1])); if (what === 'up' && this.down) { const far = this.down.far; this.down = null; if (far < .02 && this.shone(P)) this.pick(areaAt(this.G.F, P[0], P[1])); } return this.show(); }
    if (what === 'down') { this.down = { p: P, h: this.draft ? null : this.hit(P, r), far: 0, net: null }; return this.show(); }
    if (!this.down) { this.over = this.draft ? null : this.hit(P, r); return this.show(); }
    const D = this.down, edge = q => clamp(q, -EDGE, 1 + EDGE); D.far = Math.max(D.far, hyp(P[0] - D.p[0], (P[1] - D.p[1]) / this.asp)); const looks = this.stage === 'look' || this.stage === 'form';
    // pulling: a point that is there, or a new bend in the line that was taken hold of
    if (D.far > (touch || wall ? .014 : .006) && D.h && !D.i && what !== 'up') { this.keep(); D.net = copy(this.net); if (D.h.i !== undefined) D.i = { n: D.h.i, from: this.net.p[D.h.i].slice() }; else { const l = this.net.l[D.h.q.l]; if (l.up || l.post) { D.h = null; this.past.pop(); } else { const N = bend(this.net, D.h.q.l, D.h.q.x, D.h.q.y, this.hang(D.h.q)); this.net = N.net; D.i = { n: N.i, from: [D.h.q.x, D.h.q.y] }; } } this.sel = D.i ? D.i.n : -1; if (D.i && looks) { this.stage = 'seams'; this.o.told?.(); } }
    if (D.i && what !== 'up') { this.net.p[D.i.n] = [edge(P[0]), edge(P[1]), 1]; this.hurry(); return this.show(); }
    if (!D.h && D.far > .03 && !this.draft && !looks && what !== 'up') { this.band = [D.p, P]; return this.show(); }
    if (what !== 'up') return this.show();
    this.down = null; if (D.i) { const at = [edge(P[0]), edge(P[1])], near = hyp(at[0] - D.i.from[0], (at[1] - D.i.from[1]) / this.asp); if (near < .02 && !D.i.from[2] && D.h.i !== undefined) { this.net.p[D.i.n] = [at[0], at[1], 1]; this.quick(false); this.pulse(D.i.n, false); } else this.caught(D.i.n, at); this.sel = D.i.n; this.show(); return this.o.told?.(); }   // it had caught, and somebody moved it a little all the same: then they know better
    if (looks) { if (D.far < .02 && this.shone(P)) { if (D.h) { this.stage = 'seams'; this.sel = D.h.i ?? -1; this.o.told?.(); } else { this.stage = 'names'; this.pick(areaAt(this.G.F, P[0], P[1])); } } return this.show(); }
    if (this.band) { const L = this.band; this.band = null; return this.line(L); }
    if (this.draft) { const L = this.draft, z = L.at(-1), twice = performance.now() - (this.tapped || 0) < 380 && hyp(P[0] - z[0], P[1] - z[1]) < .02; this.tapped = performance.now(); if (hyp(P[0] - z[0], (P[1] - z[1]) / this.asp) < r * .8 || twice) return this.finishLine(); L.push(P); if (!this.near(P)) return this.finishLine(); this.show(); return this.o.told?.(); }
    if (D.h?.i !== undefined) { this.sel = this.sel === D.h.i ? -1 : D.h.i; this.show(); return this.o.told?.(); }
    if (D.h?.q) { const l = this.net.l[D.h.q.l]; if (l.up || l.post) this.sel = l.a; else { this.keep(); const N = bend(this.net, D.h.q.l, D.h.q.x, D.h.q.y, this.hang(D.h.q)); this.net = N.net; this.caught(N.i); this.sel = N.i; } this.show(); return this.o.told?.(); }
    if (this.sel >= 0) { this.sel = -1; this.show(); return this.o.told?.(); } this.tapped = performance.now(); this.draft = [P]; this.show(); this.o.told?.();
  }
  pick(k) { this.face = this.face === k ? -1 : k; this.show(); this.o.told?.(); }
  key(k, big) { const step = big ? 10 : 1; if (this.stage === 'pins' && k.startsWith('Arrow')) { this.nudge({ ArrowLeft: -step, ArrowRight: step }[k] || 0, { ArrowUp: -step, ArrowDown: step }[k] || 0); return true; } if (k === 'Enter' && this.draft) { this.finishLine(); return true; } if (k === 'Escape' && (this.draft || this.band)) { this.cancelLine(); return true; } if ((k === 'Delete' || k === 'Backspace') && this.sel >= 0) { if (this.stage === 'pins') { this.keep(); this.pins.splice(this.sel, 1); this.sel = -1; this.tie(); this.show(); this.o.told?.(); } else this.removePoint(); return true; } return false; }
  go(stage) { this.stage = stage; this.vague = ''; this.sel = this.face = -1; this.draft = this.band = this.over = this.down = null; this.show(); this.o.told?.(); }

  // ---- done: the same scan, laid out by these seams
  async finish() {
    const t0 = performance.now();
    const { raw, s } = this, laid = (this.shape !== this.held0 || this.restood) && (this.many || !!s.flatOf || !!s.unfolded), M = this.B.pin || null, pins = this.pins.map(q => ({ ...q })); let n = s;
    if (laid) { this.busy = true; this.show(); this.o.told?.(); await soon(); await soon(); try { if (this.loose) this.work(); n = relaid(s, raw, this.R); } catch (e) { console.warn('not laid out', e); n = s; } this.busy = false; }
    if (this.stage !== 'form') n.formed = 1; n.net = copy(this.net); if (!this.many) { const k = this.said[0]?.kind; if (k && k !== 'wall') n.lies = k; else delete n.lies; } if (this.offs !== this.offs0 || laid) this.darken(n); if (M || s.pin) for (const q of [n, n.flatOf, n.unfolded]) if (q) { pinned(q, M); q.pins = pins; } this.forget(); this.took_ = performance.now() - t0; return n;
  }
  // the surfaces that are to stay dark, and those that were
  darken(n) { const now = this.said.map(q => !!q?.off), W = n.wall; if (!W || !now.some(v => v) && !JSON.parse(this.offs0).some(v => v)) return; const m = n.mask = n.mask.slice(), old = JSON.parse(this.offs0); for (let j = 0; j < m.length; j++) { const k = W[j]; if (k === 255) continue; if (now[k]) m[j] = 0; else if (old[k] && old.length === now.length && n.surf[j * 4 + 2]) m[j] = 255; } }

  // the shape, to be tapped
  chips() { const F = this.form, chip = (v, t, on) => `<button data-form="${v}" aria-pressed="${on}">${t}</button>`; return `<p class="small">How many walls does the light fall on?</p><div class="kinds" role="group" aria-label="How many walls">${[1, 2, 3, 4, 5].map(n => chip(n, n === 1 ? 'One' : n === 2 ? 'Two, a corner' : ['Three', 'Four', 'Five'][n - 3], F.walls === n)).join('')}</div><p class="small">And does it reach these?</p><div class="kinds" role="group" aria-label="Ceiling and floor">${chip('ceiling', 'Ceiling', F.ceiling)}${chip('floor', 'Floor', F.floor)}</div>`; }
  // ---- what the card says. h: a heading and what goes under it
  card(h, { pretend = false, back = '', put = null, can = true, claude = '' } = {}) {
    const st = this.stage, R = this.R, many = this.many, one = this.said[0]?.kind || 'wall', btn = (a, t, on = true, c = 'alt') => `<button class="${c}" data-a="${a}" ${on ? '' : 'disabled'}>${t}</button>`, wall = pretend ? 'the wall' : 'your wall', undo = `<div class="row four">${btn('undo', 'Undo', this.past.length || this.draft)}${btn('redo', 'Redo', this.next.length)}${btn('seamsagain', 'Start over', st === 'pins' ? this.pins.length : this.shape !== this.held0)}</div>`;
    if (this.busy === 'seek') return h('Finding the lines', '<p>Looking through the scan for the place where they fit best.</p>');
    if (this.busy) return h('Laying it out', '<p>Working out how the light has to bend for every surface. This takes a few seconds.</p>');
    if (st === 'fit' && put) return h('Back in place', `<p>${put} The careful scan was moved along by that, with everything on it. Do the white lines run along the real edges again?</p>`, `<div class="row">${btn('fits', 'It fits', true, 'go')}${btn('undoback', 'Undo it')}</div><p class="small after">Still a hair off somewhere? <button class="link" data-a="pins">Tug it</button> the rest of the way.</p>`);
    if (st === 'fit') return h('Does it still fit?', `<p>The grid lies where the scan put it, and the edges of everything it found are drawn in white. On ${wall}, they should run along the real corners and edges.</p>`, `<div class="row">${btn('fits', 'It fits', true, 'go')}${btn('scanback', 'Scan it back', can)}${btn('pins', 'Tug it')}</div><p class="small after">Was the projector bumped? A short scan finds how far it slipped and puts everything back. The camera can stand anywhere. Tugging does the same by hand. If the projector stands somewhere else altogether, <button class="link" data-a="rescan">scan again</button>.</p>`);
    if (st === 'pins') return h('Tug it back', `<p>${this.pins.length ? 'Every spot you let go of is pinned. Now find the place that is still furthest off, and pull that. Three or four pins, far apart, are enough.' : `Take hold of a white edge where it is off, right on ${wall}, and pull it onto the real one. The first tug moves everything.`}</p>`, undo, `<div class="row">${btn('fits', this.pins.length ? 'It fits now' : 'It fits', true, 'go')}</div><p class="small after">The arrow keys move the last pin by a hair. Click a pin to take it out.</p>`);
    const tools = `<div class="tools"><button data-seam="seams" aria-pressed="${st === 'seams'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.500 12 9l8-4.500M12 9v11"/><circle cx="12" cy="9" r="2.300" fill="currentColor"/></svg><b>Corners</b><span>Pull them into place</span></button><button data-seam="names" aria-pressed="${st === 'names'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500 12 5l8 4.500-8 4.500zM4 14.500l8 4.500 8-4.500"/></svg><b>Surfaces</b><span>Which is the ceiling?</span></button></div>`;
    if (st === 'seams') { const n = this.sel, d = this.draft; return h('Put the corners right', `<p id="seamsay" role="status">${d ? d.length > 1 ? 'Click wherever it turns. Click the last point again, and the line is done.' : 'Now click where it turns next, or where it ends.' : n >= 0 ? 'Drag this point onto the real corner. It catches by itself when it is close.' : many ? `Drag a point onto the real corner${pretend ? '' : ', here or on your wall'}, and it catches. Click a bright line to give it one more bend. Is a line missing? Click where it begins, then wherever it turns.` : 'Is there a corner after all? Click where the ceiling, or another wall, begins. Then click wherever that line turns, and the last point once more.'}</p>`, tools, d ? `<div class="row tight">${btn('lineend', 'The line is done', d.length > 1, 'go')}${btn('linestop', 'Never mind')}</div>` : n >= 0 ? `<div class="row tight">${btn('pointout', 'Take this point out')}${btn('lineout', 'Take the whole line out')}</div>` : '', undo, `<div class="row">${btn('fits', back || 'It fits now', !d, d ? 'alt' : 'go')}</div>`); }
    if (st === 'names') { const w = this.what; return h('What is what?', `<p id="seamsay" role="status">${w ? 'Light can open a ceiling to the sky and turn a floor to water. So it has to know which is which.' : `Tap a surface${pretend ? '' : ', here or on your wall'}, and say what it is.`}</p>`, tools, w ? `<div class="kinds" role="group" aria-label="What this surface is">${Object.entries(CALLED).map(([k, n]) => `<button data-lies="${k}" aria-pressed="${w.kind === k}">${n}</button>`).join('')}</div>${many ? `<label class="ck"><input type="checkbox" id="leavedark" ${w.off ? 'checked' : ''}>Leave this one dark</label>` : ''}` : '', undo, `<div class="row">${btn('fits', back || 'That’s right', true, 'go')}</div>`); }
    const vague = this.vague ? `<p class="small" role="status">${this.vague}</p>` : '';
    if (st === 'form') return h('What shape is it here?', `<p>${this.past.length ? `Now it is ${describe(R) || 'a wall'}. Do the bright lines run along the real corners?` : `The scan thinks: ${describe(R) || 'a wall'}. You know better. Put it right here, and it finds the lines for that shape.`}</p>`, this.chips(), vague, `<div class="row">${btn('formed', 'That’s the shape', true, 'go')}${btn('undo', 'Undo', this.past.length)}</div>`);
    const trim = `<div class="row four">${btn('simpler', 'Simpler', many)}${btn('finer', 'More detail')}${btn('undo', 'Undo', this.past.length)}</div>${vague}`;
    return h('Does the grid fit?', `<p>${many ? cap(describe(R)) : claude && one !== 'wall' ? 'One flat surface' : `One flat ${one}`}${claude ? `. ${claude}` : ': that is what the scan found.'} ${pretend ? many ? 'The squares should lie on them like tiles, and the bright lines should run along the corners.' : 'The squares should lie on it like tiles.' : many ? 'On your wall, the squares should look square, and the bright lines should run along the real corners.' : 'On your wall, the squares should look square.'}</p>`, `<div class="row">${btn('fits', back || 'It fits', true, 'go')}${btn('fixseams', many ? 'Fix a corner' : 'There is a corner')}</div>${trim}<p class="small after">${many ? 'Tap a surface if it is called by the wrong name.' : one === 'wall' ? 'Is it a ceiling? Tap it, and say so.' : 'If it is something else, tap it and say so.'}${pretend ? ' What if somebody bumps the projector later? <button class="link" data-a="bumpit">Bump it</button>' : ' Is it another shape altogether? <button class="link" data-a="reform">Say which</button>. Does all of it lie a little beside where it should? <button class="link" data-a="pins">Tug it back</button>'}</p>`);
  }

  // ---- drawing
  wire() {
    const c = this.c, uv = e => { const r = c.getBoundingClientRect(), B = this.B; if (!B) return null; const k = Math.min(r.width / B.mw, r.height / B.mh), x = (e.clientX - r.left - (r.width - B.mw * k) / 2) / k / B.mw, y = (e.clientY - r.top - (r.height - B.mh * k) / 2) / k / B.mh; return x >= -.06 && y >= -.06 && x < 1.06 && y < 1.06 ? [x, y] : null; }, how = e => ({ touch: e.pointerType === 'touch' });
    c.addEventListener('pointerdown', e => { if (!this.on || e.button) return; const q = uv(e); if (!q) return; try { c.setPointerCapture(e.pointerId); } catch { /* fine */ } this.at('down', q, how(e)); }); c.addEventListener('pointermove', e => { if (this.on) this.at('move', uv(e), how(e)); }); c.addEventListener('pointerup', e => { if (!this.on) return; this.at('up', uv(e), how(e)); if (e.pointerType === 'touch') this.at('out', null); }); c.addEventListener('pointercancel', () => { if (this.on) this.at('cancel', null); }); c.addEventListener('pointerleave', () => { if (this.on && !this.down) this.at('out', null); });
  }
  show() { this.stale = true; if (this.asked) return; this.asked = requestAnimationFrame(() => { this.asked = 0; if (this.on) this.draw(); }); }
  // what a click would do now
  get word() { if (!this.p || this.down || this.busy) return ''; const st = this.stage; if (st === 'fit') return ''; if (st === 'pins') return 'Pull it, or click to pin it'; if (!this.shone(this.p)) return ''; if (st === 'names') return 'What is this?'; if (this.draft) return this.draft.length > 1 ? 'Click the last point again to finish' : 'Now the next bend'; const h = this.over; if (h?.i !== undefined) return 'Drag this point'; if (h?.q) return this.net.l[h.q.l]?.up || this.net.l[h.q.l]?.post ? 'A corner' : 'Drag it, or click to add a bend'; return st === 'look' ? 'What is this?' : this.sel >= 0 ? '' : 'Click to begin a new line'; }
  // from the camera's whole picture to a sheet that holds this surface's own
  to(k) { const { B } = this, b = this.box, W = B.mw * k, H = B.mh * k; return { W, H, X: v => (v - b[0]) / (b[2] - b[0]) * W, Y: v => (v - b[1]) / (b[3] - b[1]) * H }; }
  // the net itself. k: pixels per pixel of the scan, wall: on the wall, where there is only light
  paint(x, k, wall, u = 1) {
    const { G, net } = this, { W, H, X, Y } = this.to(k), z = wall ? k * .95 : u, kind = this.kinds, said = this.said; x.lineCap = x.lineJoin = 'round'; if (!G) return; let odd = 0;
    G.F.forEach((f, i) => { const K = said[i]?.kind || kind[i] || 'wall', c = TONE[K][K === 'wall' ? odd++ % 2 : 0], dark = said[i]?.off, pick = this.stage === 'names' && this.face === i, L = this.lines?.[i] || []; x.save(); x.beginPath(); f.poly.forEach((p, n) => n ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.closePath(); x.clip(); x.fillStyle = c; x.globalAlpha = dark ? 0 : pick ? wall ? .5 : .30 : wall ? .10 : .07; x.fillRect(0, 0, W, H); x.strokeStyle = c; for (const main of [0, 1]) { x.globalAlpha = (dark ? .12 : main ? 1 : wall ? .72 : .66) * (this.busy ? .4 : 1); x.lineWidth = (main ? 2 : 1.15) * z; x.beginPath(); for (const l of L) if ((l[4] || 0) === main) { x.moveTo(X(l[0]), Y(l[1])); x.lineTo(X(l[2]), Y(l[3])); } x.stroke(); } x.restore(); });
    x.globalAlpha = 1; for (const s of G.S) { if (s.f[0] === s.f[1]) continue; const l = net.l[s.l], hot = this.over?.q?.l === s.l && ['look', 'seams'].includes(this.stage); x.strokeStyle = hot ? GREEN : CREAM; x.lineWidth = (l?.up ? 3 : 4.4) * z; if (!wall) { x.save(); x.shadowColor = 'rgba(6,4,22,.9)'; x.shadowBlur = 5 * u; } x.beginPath(); x.moveTo(X(s.a[0]), Y(s.a[1])); x.lineTo(X(s.b[0]), Y(s.b[1])); x.stroke(); if (!wall) x.restore(); }
  }
  // the points, the line that is being drawn, and the names
  marks(x, k, wall, u = 1) {
    const { G, net, stage: st } = this, { W, H, X, Y } = this.to(k), z = wall ? k * .95 : u, back = wall ? '#000' : 'rgba(10,8,30,.86)', ring = (p, r, c, w, fill) => { x.beginPath(); x.arc(X(p[0]), Y(p[1]), r * z, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } x.strokeStyle = c; x.lineWidth = w * z; x.stroke(); };
    if (st === 'look' || st === 'seams') { const over = this.over, l = over?.q && net.l[over.q.l]; if (l && !l.up && !l.post) ring([over.q.x, over.q.y], 8, GREEN, 2.5, back); net.p.forEach((p, i) => { const on = i === this.sel || over?.i === i || this.down?.i?.n === i; ring(p, on ? 12 : 9, on ? GREEN : '#fff', on ? 4 : 3, back); if (p[2]) ring(p, 3, on ? GREEN : '#fff', 3, on ? GREEN : '#fff'); }); }
    if (st === 'pins') this.pins.forEach((q, i) => { if (!q.uv) return; const p = this.full(q.uv), on = i === this.sel; ring(p, on ? 13 : 10, on ? GREEN : '#fff', on ? 4 : 3, back); ring(p, 3.5, on ? GREEN : '#fff', 3, on ? GREEN : '#fff'); });
    const L = this.draft ? [...this.draft, ...(this.p ? [this.p] : [])] : this.band; if (L) { x.strokeStyle = GREEN; x.lineWidth = 4 * z; x.setLineDash([10 * z, 8 * z]); x.beginPath(); L.forEach((p, i) => i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.stroke(); x.setLineDash([]); (this.draft || [L[0]]).forEach(p => ring(p, 8, GREEN, 3, back)); }
    const now = performance.now(); this.pulses = this.pulses.filter(q => now - q.t < 620); for (const q of this.pulses) { const t = (now - q.t) / 620; x.globalAlpha = 1 - t; ring([q.x, q.y], 10 + 34 * t, q.good ? GREEN : '#ffcf7a', 5 * (1 - t) + 1); x.globalAlpha = 1; }
    if (st === 'pins' || st === 'fit' || !this.C || !G || st === 'seams' && (this.down || this.draft)) return; const kind = this.kinds, said = this.said, M = this.middles(), size = wall ? 10 * k : 13.5 * u; x.font = `600 ${size}px Figtree,system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; M.forEach((p, i) => { if (!p) return; const K = said[i]?.kind || kind[i] || 'wall', t = said[i]?.off ? `${CALLED[K]}, dark` : CALLED[K], w = x.measureText(t).width + size * 1.2, h = size * 1.9, on = st === 'names' && this.face === i, P = G.F[i].poly, wide = Math.max(...P.map(q => X(q[0]))) - Math.min(...P.map(q => X(q[0]))); if (wide < w * .8) return; const cx = clamp(X(p[0]), w / 2 + 3, W - w / 2 - 3), cy = clamp(Y(p[1]), h / 2 + 3, H - h / 2 - 3); x.fillStyle = wall ? '#000' : 'rgba(12,9,34,.86)'; x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h * .45); x.fill(); x.fillStyle = on ? GREEN : wall ? '#fff' : TONE[K][0]; x.fillText(t, cx, cy + size * .05); }); x.textAlign = 'left';
  }
  draw() {
    const B = this.B, c = this.c, x = this.x, r = c.getBoundingClientRect(); if (!r.width || !B) return; const u = Math.min(2, devicePixelRatio || 1), k = Math.min(r.width / B.mw, r.height / B.mh) * u, W = Math.max(64, Math.round(B.mw * k)), H = Math.max(36, Math.round(B.mh * k)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(this.photo, 0, 0, W, H); const g = this.veil ||= sheet(2, 2); if (g.width !== W || g.height !== H) { g.width = W; g.height = H; } const z = g.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-over'; z.globalAlpha = 1; z.clearRect(0, 0, W, H); this.paint(z, k, false, u); z.globalAlpha = 1; z.globalCompositeOperation = 'destination-in'; z.imageSmoothingEnabled = true; z.drawImage(this.lit, 0, 0, W, H); z.globalCompositeOperation = 'source-over'; x.drawImage(g, 0, 0); this.marks(x, k, false, u);
    const t = this.touched ? '' : this.word; if (t) { const { X: Px, Y: Py } = this.to(k); x.font = `600 ${15 * u}px Figtree,system-ui,sans-serif`; const px = Px(this.p[0]), py = Py(this.p[1]), w = x.measureText(t).width + 26 * u, h = 34 * u; let X = px + 18 * u, Y = py + 20 * u; if (X + w > W) X -= w + 36 * u; if (Y + h > H) Y -= h + 38 * u; x.fillStyle = 'rgba(12,9,34,.94)'; x.beginPath(); x.roundRect(X, Y, w, h, 15 * u); x.fill(); x.fillStyle = '#e9eefc'; x.textBaseline = 'middle'; x.fillText(t, X + 13 * u, Y + h / 2 + u); }
  }
}

// The same on the wall: nothing but the net, in light, and a ring where the pointer is. To see whether an old scan still fits, the edges of everything it found are there, too
const F = ROOM + `uniform sampler2D uNet; uniform vec4 uAt; uniform float uThings; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec3 c=pow(texture(uNet,u).rgb,vec3(2.2))*1.5; if(uThings>0.){ vec4 s=texture(uSurf,u); c=c*.55+vec3(1.,.97,.9)*smoothstep(.35,.8,s.g)*s.b*uThings; } if(uAt.z>0.){ float r=length(p-uAt.xy); c+=vec3(1.)*(exp(-pow((r-uAt.z)/.0024,2.))+exp(-r*r*2.6e4)); } o=vec4(c*uK,1); }`;
class OnRoom {
  static early = [[F]];
  constructor(stage, me) { this.s = stage; this.me = me; const { G } = stage; this.P = G.netted ||= G.prog(F); this.a = sheet(2, 2); this.t = G.tex({ w: 2, h: 2, data: new Uint8Array(16) }); me.stale = true; }
  free() { this.s.G.free(this.t); } resize() {} step() {}
  draw(U, c) {
    const me = this.me, B = me.B; if (!B) return; if (me.stale) { me.stale = false; const k = Math.min(3, 1440 / B.mw), a = this.a, w = Math.round(B.mw * k), h = Math.round(B.mh * k); if (a.width !== w || a.height !== h) { a.width = w; a.height = h; } const x = a.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); me.paint(x, k, true); me.marks(x, k, true); this.s.G.image(this.t, a); }
    const p = me.p, b = me.box, asp = this.s.e.asp, on = p && me.stage !== 'fit'; this.s.add(); this.s.G.draw(this.P, c, c.w, c.h, { ...U, uNet: this.t, uThings: ['fit', 'pins'].includes(me.stage) ? 1 : 0, uAt: on ? [((p[0] - b[0]) / (b[2] - b[0]) - .5) * asp, (p[1] - b[1]) / (b[3] - b[1]) - .5, .013, 0] : [0, 0, 0, 0] }); this.s.plain();
  }
}
