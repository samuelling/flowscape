// The line she will dance. The player draws with this, and the level writer draws its own answers with it before offering them, so a way that is shown can always be done by hand.
// `w` holds the state of the board: the game itself, or the writer's copy of it.
import { TALL } from './terrain.js';
import { R, air } from './rules.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;
const body = p => p.on ? p.y + R.chest : p.y, mid = f => f.boss ? f.y : f.y + R.chest, reach = f => f.boss ? f.r * .85 : R.cut;

// where she can stand
export const under = (w, x, y, up = .30, down = .30) => { let best = null; for (const l of [...w.feet || [], ...w.white, ...w.red]) { const lily = l.kind === 'lily', pad = lily ? .10 : .06; if (x < l.x0 - pad || x > l.x1 + pad) continue; const g = l.y(clamp(x, l.x0, l.x1)), d = y - g; if (d > up || d < -down) continue; if (!best || Math.abs(d) < best.d) best = { d: Math.abs(d), f: l, y: g, kind: l.kind }; } return best; };
// which way everyone looks once these have fallen
export const faces = (w, cuts) => { const last = cuts.length ? w.foes[cuts.at(-1).i] : null; return w.foes.map(f => f.boss ? 0 : last && last !== f && Math.abs(last.x - f.x) > .15 ? Math.sign(last.x - f.x) : f.face); };
export const eyeLook = (w, cuts) => w.M.looks[Math.min(3, w.look + (cuts.some(c => w.foes[c.i].boss) ? 1 : 0))];
export const seers = (w, x, y, cuts) => {
  const F = faces(w, cuts), dead = new Set(cuts.map(c => c.i)); if (w.rules.hidden(x, y, w.red)) return []; if (w.foes.some(f => f.boss && f.hits + (dead.has(f.i) ? 1 : 0) >= 3)) return [];
  return w.foes.filter(f => { if (!f.alive) return false; if (f.boss) { const [face, tilt] = eyeLook(w, cuts); return w.rules.sees({ ...f, face, tilt }, x, y); } return !dead.has(f.i) && w.rules.sees({ ...f, face: F[f.i] }, x, y); });
};

// a new line, starting at her feet. Whoever she already stands beside takes no notice until the line comes closer, or has been away
export const take = (w, p, touch = false) => {
  const { x, y } = w.at, by = []; for (const f of w.foes) if (f.alive) { const q = hyp(x - f.x, (y + R.chest - mid(f)) * .75); if (q < reach(f) + .15) by[f.i] = { q, out: Infinity }; }
  return { pts: [{ x, y, on: true, br: R.breath, len: 0 }], cuts: [], stop: null, ptr: p, touch, grab: { x: p.x - x, y: p.y - y }, by };
};
// the tip of the line follows the pointer, obeying breath, stone and shields as it goes
export const pull = (w, L, ptr) => {
  const P = L.pts, half = w.T.W / 2; L.ptr = ptr; let tip = P.at(-1); const k = Math.exp(-tip.len / 1.1), off = L.touch ? { x: L.grab.x * k, y: L.grab.y * k - (1 - k) * .85 } : { x: L.grab.x * k, y: L.grab.y * k }, tx = ptr.x - off.x, ty = ptr.y - off.y;
  // dragging back along the line rubs it out, as far as the last cut: a cut is a knot. A landing holds: a sharp turn off a ledge is not a change of mind
  const knot = L.stick ? P.length : L.cuts.length ? L.cuts.at(-1).n + 1 : 0, floor = Math.max(0, tip.len - 1.6); let back = -1, bd = hyp(tx - tip.x, ty - tip.y), tol = L.touch ? .20 : .13;
  for (let i = P.length - 2; i >= knot && P[i].len > floor - .01; i--) { if (P[i + 1].on && !P[i].on) tol *= .55; const d = hyp(tx - P[i].x, ty - P[i].y); if (d < bd - .06 && d < tol && tip.len - P[i].len > .30) { bd = d; back = i; } }
  if (back >= 0) { P.length = back + 1; L.stop = null; tip = P.at(-1); for (const b of L.by) if (b && b.out > back) b.out = Infinity; }
  const W = half - .3, step = .07;
  for (let n = 0; n < 90; n++) {
    let dx = tx - tip.x, dy = ty - tip.y, d = hyp(dx, dy); if (d < step * 1.3) break; dx /= d; dy /= d; let nx = clamp(tip.x + dx * step, -W, W), ny = clamp(tip.y + dy * step, .15, TALL - .35), on = false, foot = null;
    if (tip.on) { const f = tip.foot || under(w, tip.x, tip.y)?.f; if (f) { const gx = clamp(tx, f.x0, f.x1), gy = f.y(gx); if (nx >= f.x0 - .04 && nx <= f.x1 + .04 && ty - gy < .42 && ty - gy > -.55 && Math.abs(tx - tip.x) > .02) { nx = tip.x + Math.sign(tx - tip.x) * Math.min(step, Math.abs(tx - tip.x)); ny = f.y(clamp(nx, f.x0, f.x1)); on = true; foot = f; } } }
    if (!on) { // land only when heading for the stone, or when that is where the hand is; leaving it must feel free
      const near = d < .35 ? .24 : .10, g = under(w, nx, ny, near, near); if (g) { const l = g.f, want = Math.abs(ty - l.y(clamp(tx, l.x0, l.x1))) < .28 && tx > l.x0 - .15 && tx < l.x1 + .15, toward = (g.y - tip.y) * dy > 0 && Math.abs(g.y - tip.y) > .001; if (want || (toward && !(tip.on && l === tip.foot))) { on = true; foot = l; ny = g.y; } } }
    const len = tip.len + hyp(nx - tip.x, ny - tip.y); if (len - tip.len < .004) break; const br = on ? R.breath : tip.br - air(tip.x, tip.y, nx, ny); if (br < 0) { if (L.stop !== 'breath') w.s?.('gasp'); L.stop = 'breath'; break; }
    const p = { x: nx, y: ny, on, foot, br, len }; P.push(p); const hit = cross(w, L, P.length - 1);
    if (hit === 'shield') { P.pop(); while (P.length > 1 && P.at(-1).near) P.pop(); if (L.stop !== 'shield') w.s?.('clang', nx / half, .5); L.stop = 'shield'; L.cuts = L.cuts.filter(c => c.n < P.length); break; }
    if (on && !tip.on) w.s?.('touch', nx / half); L.stop = null; tip = p; if (P.length > 1300) break;
  }
  if (tip.len > (L.heard || 0)) { w.s?.('draw', tip.len - (L.heard || 0), tip.x / half); L.heard = tip.len; } else if (tip.len < (L.heard || 0) - .5) L.heard = tip.len;
};
// wind the line back in by a length, cuts and all
export const unwind = (w, L, len) => { const P = L.pts, to = P.at(-1).len - len; while (P.length > 1 && P.at(-1).len > to) P.pop(); L.cuts = L.cuts.filter(c => c.n < P.length); L.stop = null; L.heard = P.at(-1).len; for (const b of L.by) if (b && b.out >= P.length) b.out = Infinity; L.ptr = { x: P.at(-1).x, y: P.at(-1).y }; };
// what the newest bit of line does to whoever is near it
const cross = (w, L, n) => {
  const P = L.pts, b = P[n], a = P[n - 1], bx = b.x, by = body(b), ax = a.x, ay = body(a), F = faces(w, L.cuts); b.near = false;
  for (const f of w.foes) {
    if (!f.alive) continue; const cy = mid(f), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6, t = clamp(((f.x - ax) * dx + (cy - ay) * dy) / l2), q = hyp(ax + dx * t - f.x, (ay + dy * t - cy) * .75), h = L.by[f.i]; let rad = reach(f);
    if (h && n <= h.out) { if (q > rad + .15) h.out = n; else rad = Math.min(rad, Math.max(f.boss ? .3 : 0, h.q - .12)); }
    if (q > rad) continue; const mine = L.cuts.find(c => c.i === f.i);
    let m = n; while (m > 0 && P[n].len - P[m].len < .55) m--; let ux = bx - P[m].x, uy = by - body(P[m]); const ul = hyp(ux, uy) || 1; ux /= ul; uy /= ul;
    if (mine) { if (n - mine.n0 < 14) { mine.dx = ux; mine.dy = uy; if (!f.boss) mine.track = null; } continue; }
    if (f.shield && Math.abs(ux) > .25 && Math.sign(ux) === -F[f.i]) { b.near = true; L.block = f; return 'shield'; } if (L.cuts.length >= w.cuts) continue;
    L.cuts.push({ i: f.i, n, n0: n, dx: ux, dy: uy, track: null }); w.s?.('mark', L.cuts.length, f.x / w.T.W * 2);
  }
  return null;
};
// what would happen if she let go now: she comes to rest at the last place the line touched something
export const plan = (w, L) => { const P = L.pts; let rest = P.length - 1; while (rest > 0 && !P[rest].on) rest--; const cuts = L.cuts.filter(c => c.n <= rest); for (const c of L.cuts) if (!c.track) { const f = w.foes[c.i]; c.track = w.rules.bleed(f.x, f.boss ? f.y - R.chest : f.y, c.dx, c.dy); } return { rest, cuts, end: P[rest], seers: seers(w, P[rest].x, P[rest].y, cuts), tail: rest < P.length - 1 }; };
export const enough = (L, p) => p.rest >= 3 && L.pts[p.rest].len >= .35;

// ---- the writer's hand
export const copy = (rules, { at, foes, white, red = [], thorns = [], cuts, look = 0, looks = null }) => ({ T: rules.T, rules, at: { x: at.x, y: at.y }, foes: foes.map((f, i) => ({ hits: 0, ...f, i, alive: true })), white, red: red.slice(), feet: rules.feet(thorns), cuts, look, M: { looks } });
// Draw one phrase of a written answer, step by step, and say which step (if any) does not come out as written. `shake` is how unsteady the hand is.
export const rehearse = (w, rules, b, steps, { shake = 0, seed = 1, risky = false } = {}) => {
  const L = take(w, { ...w.at }), at = i => [b.N[i].x, b.N[i].y]; let s = seed, jx = 0, jy = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647 - .5, first = steps[0].got || new Set();
  for (let q = 1; q < steps.length; q++) {
    const e = steps[q].edge, way = [at(steps[q - 1].i), ...e.pts.slice(1, -1), at(steps[q].i)];
    for (let i = 1; i < way.length; i++) { const [ax, ay] = way[i - 1], [bx, by] = way[i], n = Math.max(1, Math.ceil(hyp(bx - ax, by - ay) / .12)); for (let k = 1; k <= n; k++) { jx = jx * .9 + r() * shake; jy = jy * .9 + r() * shake; pull(w, L, { x: ax + (bx - ax) * k / n + jx, y: ay + (by - ay) * k / n + jy }); } }
    const tip = L.pts.at(-1), end = at(steps[q].i), got = steps[q].got; if (hyp(tip.x - end[0], tip.y - end[1]) > .40 + shake * 2) return { bad: e, why: L.stop || 'lost' };
    for (const c of L.cuts) if (!got.has(c.i) || first.has(c.i)) return { bad: e, why: 'extra' }; for (const i of got) if (!first.has(i) && !L.cuts.some(c => c.i === i)) return { bad: e, why: 'missed' };
  }
  const p = plan(w, L), last = steps.at(-1).edge; if (!enough(L, p) || p.cuts.length !== L.cuts.length) return { bad: last, why: 'air' }; if (p.seers.length && !risky) return { bad: last, why: 'seen' }; return { p, L };
};
// let the phrase happen: who falls, where the rest look, what grows, where she stands
export const settle = (w, p) => { const F = faces(w, p.cuts); w.foes.forEach((f, i) => { if (!f.boss) f.face = F[i]; }); for (const c of p.cuts) { const f = w.foes[c.i]; if (f.boss) { f.hits++; w.look = Math.min(3, w.look + 1); if (f.hits >= 3) w.foes.forEach(o => { o.alive = false; }); } else f.alive = false; w.red.push(w.rules.lily(c.track.x, c.track.y)); } w.at = { x: p.end.x, y: under(w, p.end.x, p.end.y, .4, .4)?.y ?? p.end.y }; };
