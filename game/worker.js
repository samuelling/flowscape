// Level writing happens here, off the main thread, so the dance never stutters.
import { Terrain } from './terrain.js';
import { Composer } from './compose.js';
import { R, air, points } from './rules.js';
let C, T;
const plain = m => ({ k: m.k, cuts: m.cuts, par: m.par, trap: m.trap, need: !!m.need, tried: m.tried, ms: m.ms, score: m.score, looks: m.looks, hint: m.hint, thorns: m.thorns, start: { x: m.start.x, y: m.start.y }, white: m.white.map(l => ({ x: l.x, y: l.cy })), foes: m.foes.map(({ x, y, face, shield, boss, r, tilt, half, range }) => ({ x, y, face, shield, boss, r, tilt, half, range })) });
// where a spot in the picture belongs: the ledge or lily under it
const under = (x, y, extra = []) => { let best = null; for (const l of [...C.rules.stone, ...C.white, ...extra]) { if (x < l.x0 - .15 || x > l.x1 + .15) continue; const d = Math.abs(l.y(Math.max(l.x0, Math.min(l.x1, x))) - y); if (d < .5 && (!best || d < best.d)) best = { d, l }; } return best && best.l; };
const make = {
  open({ s, seed }) { T = new Terrain(s); C = new Composer(T, seed, s.halo); return { ledges: T.ledges.length, white: C.white.map(l => ({ x: l.x, y: l.cy })), hero: C.hero, start: { x: C.start.x, y: C.start.y } }; },
  movement({ k, at, ms = 1200, keep = [] }) { for (const l of keep) if (!C.white.some(o => Math.hypot(o.x - l.x, o.cy - l.y) < .2)) C.white.push(C.rules.lily(l.x, l.y, true)); let st = C.start; if (at) { const f = under(at.x, at.y); if (f) st = { x: at.x, y: f.y(at.x), f }; } return plain(C.movement(k, st, ms)); },
  // can this still be finished from here? If not, where would one white lily make it possible again?
  check({ at, foes, red, white, thorns, cuts, eye }) {
    const rules = C.rules, W = white.map(l => rules.lily(l.x, l.y, true)), Rd = red.map(l => rules.lily(l.x, l.y)), F = [...W, ...Rd], f = under(at.x, at.y, F) || rules.lily(at.x, at.y), start = { x: at.x, y: at.y, f };
    if (eye) { const E = { ...foes[0] }, b = rules.board(F, foes, start, thorns), r = C.through(b, n => !rules.sees({ ...E, face: eye.next[0], tilt: eye.next[1] }, n.x, n.y) || rules.hidden(n.x, n.y, Rd)); if (r) return { ok: true, line: r.line }; const r2 = C.through(b, () => true); if (r2) return { ok: true, line: r2.line, risky: true }; }
    else { const b = rules.board(F, foes, start, thorns), r = rules.solve(b, { max: 4, cuts, budget: 3e6 }); if (r.solved) return { ok: true, par: r.par, line: rules.lines(b, r)[0] }; }
    // look for the kindest place to grow one
    const feet = [...rules.feet(thorns), ...F], N = []; for (const l of feet) for (const x of points(l)) N.push([x, l.y(x)]); const goals = foes.map(e => [e.x, e.y]), tries = []; for (const g of goals) for (const n of N) { const d = air(n[0], n[1], g[0], g[1]); if (d > R.breath * 1.9) continue; const x = (n[0] + g[0]) / 2, y = (n[1] + g[1]) / 2 + .2; if (!T.lit(x, y) || !T.lit(x, y + 1) || y < .5 || y > 8.5 || Math.abs(x) > T.W / 2 - .8) continue; tries.push([d, x, y]); } tries.sort((a, b) => a[0] - b[0]);
    const t0 = Date.now(); for (const [, x, y] of tries.slice(0, 60)) { if (Date.now() - t0 > 900) break; const F2 = [...F, rules.lily(x, y, true)], b = rules.board(F2, foes, start, thorns); if (eye) { const r = C.through(b, () => true); if (r) return { ok: false, lily: { x, y }, line: r.line }; } else { const r = rules.solve(b, { max: 4, cuts, budget: 1e6 }); if (r.solved) return { ok: false, lily: { x, y }, line: rules.lines(b, r)[0] }; } }
    return { ok: false };
  },
};
self.onmessage = ({ data }) => { try { self.postMessage({ id: data.id, r: make[data.do](data) }); } catch (e) { self.postMessage({ id: data.id, error: String(e && e.stack || e) }); } };
