// The crew plays along. Whoever has nobody holding their phone or controller decides alone what needs doing most, walks there and does it: a little slower and a little less exactly than a person would.
// No picture and no sound in here. Units as in deep.js.
import { SHOT, REACH } from './hull.js';
import { KIND, HOLDS } from './brood.js';
const { min, max, abs, hypot: hyp, sin, cos, atan2, sign } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), turn = a => atan2(sin(a), cos(a));
const NOTHING = { mx: 0, my: 0 };

export function think(W, c, dt) {
  const m = c.mind; c.wait -= dt; if (!W.playing) { m.want = NOTHING; if (c.wait <= 0 && !c.go && !c.ride) { c.wait = 2.5 + W.rnd() * 5; const L = W.Q.filter(q => q.who < 0 && !W.C.some(o => o.go?.post === q.i)); if (L.length) go(W, c, L[L.length * W.rnd() | 0]); } return; }
  if (c.wait <= 0 && !c.ride && c.stun <= 0) { c.wait = .42 + W.rnd() * .40; choose(W, c); }
  const q = c.post >= 0 ? W.Q[c.post] : null; m.want = q ? WORK[q.kind](W, c, q, m, dt) || NOTHING : NOTHING;
}
function go(W, c, q) { if (c.post === q.i) return; if (c.post >= 0) W.off(c); if (c.go?.post !== q.i) W.send(c, q.x, q.y, q.i, q.F); }

// ---- what needs doing most. Every place has a worth, and every step on the way there takes some of it away
function choose(W, c) {
  const { H } = W, m = c.mind; let best = null, bv = -9; const far = F => H.way(F, c.x, c.y)?.[2] ?? 3, D = danger(W);
  for (const q of W.Q) { if (q.who >= 0 && q.who !== c.i) continue; if (W.C.some(o => o !== c && o.go?.post === q.i)) continue; const here = c.post === q.i, v = need(W, q, D) - (here ? 0 : far(q.F) * .8) + (here ? .42 : c.go?.post === q.i ? .3 : 0); if (v > bv) { bv = v; best = { q }; } }
  for (const R of W.R) { if (!R.cracks.length) continue; let n = 0; for (const o of W.C) if (o !== c && (o.hum ? o.fix?.r === R.i : o.mind.leak && !o.mind.leak.done && o.mind.leak.r === R.i)) n++; const mine = m.leak && !m.leak.done && m.leak.r === R.i, v = .80 + .24 * R.cracks.length + 1.7 * max(0, R.w - .18) - .85 * n - (R.w >= .97 ? .35 : 0) - far(R.r.W) * .8 + (mine ? .7 : 0); if (v > bv) { bv = v; best = { R }; } }
  if (best?.q) { m.leak = null; go(W, c, best.q); } else if (best) { let e = m.leak && !m.leak.done && m.leak.r === best.R.i ? m.leak : null; if (!e) { let b = 9; for (const k of best.R.cracks) { const d = hyp(k.x - c.x, k.y - c.y) + (W.C.some(o => o !== c && o.mind.leak === k) ? .3 : 0) - k.k * .02; if (d < b) { b = d; e = k; } } } if (c.post >= 0) W.off(c); if (m.leak !== e || (!c.go && c.fix !== e)) { m.leak = e; W.send(c, e.sx, e.sy, -1, e.F ||= H.walk(e.sx, e.sy)); } }
}
function need(W, q, D) {
  if (q.dead) return -1; const S = W.state; if (q.kind === 'gun') { let t = 0; for (const f of targets(W, q)) t += f.w; return .62 + min(1.15, t * .34); }
  if (q.kind === 'helm') { let h = 0; for (const f of W.F) if (HOLDS[f.st] && f.kind !== 'eel') h++; return S === 'go' ? (W.near ? .62 : 1.22) + min(.5, h * .16) : S === 'dive' ? .95 : .1; }
  if (q.kind === 'bubble') return .42 + min(1.25, max(...D) * .55) - (W.bub.E < .22 ? .35 : 0);
  const big = W.prey().reduce((s, f) => s + (hyp(f.x, f.y) < 1.2 && (f.hp >= 3 || f.boss) ? min(8, f.hp) : 0), 0); return .30 + (W.torp.load >= 1 ? min(1.4, big * .11) : .15);
}
// how much trouble each room is in at this moment
export function danger(W) {
  if (W.dt === W.t) return W.dz; W.dt = W.t; const { H } = W, Z = W.dz = W.R.map(() => 0); for (const o of W.O) { if (o.mine) continue; const vx = o.vx - W.V[0], vy = o.vy - W.V[1]; for (let k = 1; k <= 8; k++) { const t = k * .16, x = o.x + vx * t, y = o.y + vy * t; if (abs(x) > W.asp / 2 || abs(y) > .5) break; if (H.look(H.D, x, y) < .012) { Z[H.who[H.cell(x, y)] - 1] += 1.5 - t * .7; break; } } }
  for (const f of W.F) { const r = f.on ?? (f.school ? f.school.room : f.room); if (f.kind === 'urchin') { if (abs(f.x) < W.asp / 2 && abs(f.y) < .5 && H.look(H.D, f.x, f.y) < .075) Z[H.who[H.cell(f.x, f.y)] - 1] += .8; } else if (r >= 0) Z[r] += f.st === 'gnaw' ? .55 : f.st === 'dart' ? .4 : f.st === 'cling' ? .7 : f.st === 'aim' && f.kind === 'borer' ? 1.7 : f.st === 'ram' ? 2 : ['open', 'lunge', 'clamp'].includes(f.st) ? 2 : 0; } for (const a of W.boss?.arms || []) if (a.st === 'reach' || a.st === 'hold') Z[a.room] += 1.1; for (const R of W.R) if (R.w > .97) Z[R.i] *= .2; return Z;
}
// what a gun can hit from where it is, and how much it matters
function targets(W, g) {
  if (g.seen_ === W.t) return g.list; g.seen_ = W.t; const { H } = W, L = g.list = [], add = (f, w, r) => { const dx = f.x - g.mx, dy = f.y - g.my, d = hyp(dx, dy); if (d > REACH || abs(turn(atan2(dy, dx) - g.a0)) > 2) return; if (H.clear(g.mx + g.nx * .01, g.my + g.ny * .01, dx / d, dy / d, d) < d - r - .03) return; const e = H.look(H.D, f.x, f.y); L.push({ f, w: w * (.55 + 1.3 * clamp(1 - e / .28)), d }); };
  for (const f of W.prey()) if (!f.dead) add(f, f.boss ? f.part === 'eye' ? 3 : 1.7 : f.kind === 'urchin' ? (H.look(H.D, f.x, f.y) < .15 ? 1 : .15) : KIND[f.kind].worth * (f.st === 'gnaw' ? 2.4 : f.st === 'cling' || f.st === 'clamp' ? 1.8 : 1) * (f.kind === 'borer' && !(f.flip > 0) ? .6 : 1) * (f.dark > .5 ? .2 : 1), f.r); for (const o of W.O) if (!o.mine) add(o, 1.1, .012); return L;
}

const WORK = {
  gun(W, c, g, m, dt) {
    m.re = (m.re || 0) - dt; if (m.re <= 0 || !m.f || m.f.dead || m.f.gone) { m.re = .26 + W.rnd() * .22; let b = null, bv = 0; for (const t of targets(W, g)) { const v = t.w + (t.f === m.f ? .3 : 0) - abs(turn(atan2(t.f.y - g.my, t.f.x - g.mx) - g.a)) * .16; if (v > bv || !b) { bv = v; b = t.f; } } if (b !== m.f) m.ea = (W.rnd() - .5) * .30; m.f = b; }
    m.ea = (m.ea || 0) * (1 - dt * 1.6) + (W.rnd() - .5) * dt * 1.1; m.b = ((m.b || W.rnd()) + dt / 1.5) % 1; if (!m.f) { const a = g.a0 + sin(W.t * .5 + g.i * 2) * .7; return { at: [g.mx + cos(a) * .3, g.my + sin(a) * .3], slow: true }; }
    const a = W.lead(g, m.f) + m.ea / m.nerve; return { at: [g.mx + cos(a) * .3, g.my + sin(a) * .3], fire: abs(turn(a - g.a)) < .14 && m.b < (m.duty || .64) };
  },
  helm(W, c, q, m, dt) {
    const { P, V, H, box } = W, S = W.state; if (S !== 'go' && S !== 'dive') return { mx: -V[0] * 2, my: -V[1] * 2 }; const [tx, ty] = W.berth, dx = tx - P[0], dy0 = ty - P[1]; let dy = dy0, slow = 1; const dir = sign(dx) || 1, lead = dir > 0 ? P[0] + box[2] : P[0] + box[0];
    // over whatever stands between here and there
    for (const g of W.G) { const at = (g.x - lead) * dir, past = (g.x - (dir > 0 ? P[0] + box[0] : P[0] + box[2])) * dir, end = dir > 0 ? tx + box[2] : tx + box[0]; if ((g.x - end) * dir > .02 || past < -g.r * 1.6 - .06 || at > .85) continue; const y = g.top - .045 - box[3]; if (y < P[1] + dy) dy = y - P[1]; if (P[1] > y + .02 && at < .32) slow = min(slow, clamp((at - .02) / .3, -.4, 1)); }
    // and not into the ground
    { const x = P[0] + V[0] * .7, y = P[1] + V[1] * .7; let low = 9; for (const p of W.pts) low = min(low, W.ground(x + p[0]) - (y + p[1])); if (low < .05) dy = min(dy, -.12); }
    const vx = clamp(dx * 1.4, -.34, .34) * slow, vy = clamp(dy * 1.7, -.30, .30); let h = 0; for (const f of W.F) if (HOLDS[f.st] && f.kind !== 'eel') h++; m.hold = h > 1 || (h && W.near) ? (m.hold || 0) + dt : 0; const press = W.helm.ready >= 1 && m.hold > .9 / m.nerve; if (press) m.hold = 0; return { mx: clamp(vx * 2.7 + (vx - V[0]) * 3, -1, 1), my: clamp(vy * 3.1 + (vy - V[1]) * 3, -1, 1), press };
  },
  bubble(W, c, q, m, dt) { m.re = (m.re || 0) - dt; if (m.re <= 0) { m.re = .22 + W.rnd() * .16; const Z = danger(W); let b = W.bub.on, bv = Z[b] + .35; Z.forEach((v, i) => { if (v > bv) { bv = v; b = i; } }); m.room = b; } let n = 0; const e = W.H.R[W.bub.on]; for (const f of W.F) if (hyp(f.x - e.x, f.y - e.y) < e.r + .13 && ['ring', 'dart', 'gnaw', 'cling', 'open'].includes(f.st) && W.edge(e, f.x, f.y).d < .10) n++; return { room: m.room ?? W.bub.on, press: n >= 3 && W.bub.E > .8 }; },
  torp(W, c, q, m, dt) { m.re = (m.re || 0) - dt; if (m.re <= 0) { m.re = .30; let b = null, bv = 0; const L = W.prey().filter(f => !f.dead && abs(f.x) < W.asp / 2 && abs(f.y) < .5 && !(f.dark > .5)); for (const f of L) { let v = 0; for (const o of L) if (hyp(o.x - f.x, o.y - f.y) < .11) v += min(9, o.hp) * (o.boss ? 1.5 : 1); if (v > bv) { bv = v; b = f; } } m.f = b; m.v = bv; } m.hold = m.f && m.v >= 6 ? (m.hold || 0) + dt : 0; return { at: m.f ? [m.f.x, m.f.y] : null, press: W.torp.load >= 1 && m.hold > .45 / m.nerve }; },
};
void SHOT;
