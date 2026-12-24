// Level writing happens here, off the main thread, so the dance never stutters.
import { Terrain, TALL, setTall } from './terrain.js';
import { Composer } from './compose.js';
import { R, air, points } from './rules.js';
import { copy } from './pen.js';
let C, T;
const plain = m => ({ k: m.k, cuts: m.cuts, par: m.par, trap: m.trap, need: !!m.need, tried: m.tried, solved: m.solved, failed: m.failed, why: m.why, ms: m.ms, score: m.score, looks: m.looks, hint: m.hint, thorns: m.thorns, start: { x: m.start.x, y: m.start.y }, white: m.white.map(l => ({ x: l.x, y: l.cy })), foes: m.foes.map(({ x, y, face, shield, boss, r, tilt, half, range }) => ({ x, y, face, shield, boss, r, tilt, half, range })) });
const make = {
  open({ s, seed, tall = 10 }) { setTall(tall); T = new Terrain(s); C = new Composer(T, seed, s.halo); return { ledges: T.ledges.length, white: C.white.map(l => ({ x: l.x, y: l.cy })), hero: C.hero, start: { x: C.start.x, y: C.start.y } }; },
  movement({ k, at, ms = 1200, keep = [] }) { for (const l of keep) if (!C.white.some(o => Math.hypot(o.x - l.x, o.cy - l.y) < .2)) C.white.push(C.rules.lily(l.x, l.y, true)); let st = C.start; if (at) { const f = C.under(at.x, at.y, C.white); if (f) st = { x: at.x, y: f.y(at.x), f }; } return plain(C.movement(k, st, ms)); },
  // can this still be finished from here? If not, where would one white lily make it possible again?
  check({ at, foes, red, white, thorns, cuts, look, looks }) {
    const rules = C.rules, W = white.map(l => rules.lily(l.x, l.y, true)), Rd = red.map(l => rules.lily(l.x, l.y)), F = [...W, ...Rd], board = more => Object.assign(copy(rules, { at, foes, white: more ? [...W, more] : W, red: Rd, thorns, cuts, look, looks }), { thorns });
    const r = C.way(board()); if (r) return { ok: true, par: r.par, line: r.line, risky: r.risky, sure: r.sure };
    // look for the kindest place to grow one
    const feet = [...rules.feet(thorns), ...F], N = []; for (const l of feet) for (const x of points(l)) N.push([x, l.y(x)]); const goals = foes.map(e => [e.x, e.y]), tries = []; for (const g of goals) for (const n of N) { const d = air(n[0], n[1], g[0], g[1]); if (d > R.breath * 1.9) continue; const x = (n[0] + g[0]) / 2, y = (n[1] + g[1]) / 2 + .2; if (!T.lit(x, y) || !T.lit(x, y + 1) || y < .5 || y > TALL * .85 || Math.abs(x) > T.W / 2 - .8) continue; tries.push([d, x, y]); } tries.sort((a, b) => a[0] - b[0]);
    const t0 = Date.now(); for (const [, x, y] of tries.slice(0, 60)) { if (Date.now() - t0 > 900) break; const r = C.way(board(rules.lily(x, y, true)), { tries: 3, budget: 1e6, risky: true }); if (r?.sure) return { ok: false, lily: { x, y }, line: r.line }; }
    return { ok: false };
  },
};
self.onmessage = ({ data }) => { try { self.postMessage({ id: data.id, r: make[data.do](data) }); } catch (e) { self.postMessage({ id: data.id, error: String(e && e.stack || e) }); } };
