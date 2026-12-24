// Everybody who lives in the water: where they are at home on this wall, what they make of a lure, and how they come, try, bite, pull and flee.
import { BOOK } from './book.js';
import { KINDS } from './fish.js';
import { yOn } from '../downhill/track.js';
const { hypot: hyp, abs, min, max, cos, sin, sign, floor, ceil, PI, exp, asin, atan2 } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const STEP = .012, SLAB = .012;   // from one point of a long body's way to the next; how thick a ledge counts
// at: where they are at home; sight; sp: how fast; m: where on them the mouth is; nib: how often they try first; bite: how long they hold on; pull, run: how hard they fight, for how long, and how long they rest; slow: how much of the winding they let through; w: how common, as the evening goes on
export const LIFE = {
  lantern: { at: 'open', sight: .25, sp: .070, m: [.50, .02], nib: [1, 2], bite: 1.3, pull: .22, run: [.5, 1.1], w: u => 2.3, school: [3, 5] },
  jelly: { at: 'open', sight: .10, sp: .030, m: [0, .42], nib: [0, 0], bite: 9, pull: .10, run: [.3, 2], w: u => 1.6 - u },
  seahorse: { at: 'on', sight: .21, sp: .034, m: [.215, -.30], nib: [2, 4], bite: 1.25, pull: .16, run: [.4, 1.2], w: u => 1.5 },
  angel: { at: 'open', sight: .23, sp: .050, m: [0, -.52], nib: [1, 3], bite: 1.1, pull: .16, run: [.4, .9], w: u => 1.2 },
  eel: { at: 'door', sight: .20, sp: .16, m: [.03, 0], nib: [0, 1], bite: 1.05, pull: .60, run: [1, .9], w: u => 1.4 },
  cuttle: { at: 'thing', sight: .25, sp: .060, m: [.56, 0], nib: [1, 2], bite: 1.1, pull: .46, run: [.8, 1], w: u => .6 + u },
  octopus: { at: 'on', sight: .30, sp: .050, m: [0, .12], nib: [1, 2], bite: 1.5, pull: .56, run: [1.3, 1.2], slow: .72, w: u => .5 + .9 * u },
  nautilus: { at: 'open', sight: .22, sp: .034, m: [.40, .26], nib: [2, 3], bite: 1.2, pull: .42, run: [.8, 1.1], w: u => .25 + u },
  manta: { at: 'open', sight: .36, sp: .085, m: [.24, 0], nib: [0, 1], bite: 1, pull: .72, run: [1.4, 1], slow: .74, w: u => .15 + 1.1 * u },
  dragon: { at: 'on', sight: .22, sp: .022, m: [.40, .05], nib: [2, 4], bite: 1.4, pull: .30, run: [.5, 1.3], w: u => .1 + .9 * u },
  angler: { at: 'dark', sight: .20, sp: .034, m: [.33, .08], nib: [0, 2], bite: 1, pull: .78, run: [1.3, 1], slow: .70, w: u => max(0, 1.5 * u - .25) },
  oar: { at: 'pass', sight: .17, sp: .092, m: [0, 0], nib: [0, 0], bite: 2.6, pull: 1, run: [1.8, 1.8], slow: .25 },
};
// How much somebody likes what this lure does just now, from 0 to about 1.5
const LIKES = {
  lantern: b => 1.1, seahorse: b => b.still > .35 ? 1.1 : b.speed < .06 ? .5 : 0, angel: b => b.go[1] > .05 ? 1.3 : b.go[1] < -.05 ? 0 : .22, eel: (b, d) => d < .16 && b.speed < .07 ? 2.6 : 0, cuttle: b => abs(b.go[0]) > .045 ? 1.4 : .12, octopus: b => b.st === 'rest' ? 1.3 : 0, nautilus: b => b.st === 'sink' && b.still > .4 ? 1.1 : 0, manta: b => b.go[1] < -.06 ? 2.2 : .08, dragon: b => b.still > 1 ? 1 : 0, angler: b => b.still > .3 ? 1 : .18, jelly: b => 0, oar: b => 2,
};

// ---- finding a way through the furniture. Returns the corners of it, or null
export function route(st, a, b, wide = .016, over = -9) {
  const { cw, ch, room, asp, swim } = st, I = (x, y) => clamp(floor((y + .5) * ch), 0, ch - 1) * cw + clamp(floor((x / asp + .5) * cw), 0, cw - 1), see = (p, q) => sees(st, p, q, wide, over); if (see(a, b)) return [b];
  const s = I(...a), e = I(...b), D = new Float32Array(cw * ch).fill(1e9), from = new Int32Array(cw * ch).fill(-1), H = [], X = k => ((k % cw + .5) / cw - .5) * asp, Y = k => (floor(k / cw) + .5) / ch - .5, push = (c, n) => { let i = H.length; H.push([c, n]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const r = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let m = i; const u = 2 * i + 1; if (u < H.length && H[u][0] < H[m][0]) m = u; if (u + 1 < H.length && H[u + 1][0] < H[m][0]) m = u + 1; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return r; };
  D[s] = 0; push(0, s); while (H.length) { const [d, k] = pop(); if (k === e) break; if (d > D[k]) continue; const i = k % cw, j = floor(k / cw); for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= cw || q >= ch) continue; const n = q * cw + p, r = room[n]; if ((r < wide && n !== e) || Y(n) < over) continue; const c = d + hyp(u, v) * (1 + 3.5 * exp(-r / .035)); if (c < D[n]) { D[n] = c; from[n] = k; push(c, n); } } }
  if (from[e] < 0) return null; const P = [b]; for (let k = from[e]; k >= 0 && k !== s; k = from[k]) P.push([X(k), Y(k)]); P.push(a); P.reverse(); void swim; const O = []; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !see(P[i], P[j])) j--; O.push(P[j]); i = j; } return O;
}
export const sees = (st, p, q, wide = .004, over = -9) => { const l = hyp(q[0] - p[0], q[1] - p[1]), m = ceil(l / .012); for (let i = 1; i < m; i++) { const x = mix(p[0], q[0], i / m), y = mix(p[1], q[1], i / m); if (y < over || st.swim.at(x, y) < wide) return false; } return true; };

export class Life {
  // ---- who comes
  people() {
    if (this.state === 'out' || this.state === 'board') return; const { st, rnd } = this, area = clamp((st.deep - this.level) / (st.deep - st.high)), want = (6.5 + 1.4 * max(1, this.B.length)) * (.5 + .5 * area) * clamp((st.x1 - st.x0) / 1.4, .5, 1), L = this.C.filter(c => c.st !== 'gone' && c.kind !== 'oar'); let n = 0; for (const c of L) n += c.kind === 'lantern' ? .4 : 1; if (n >= want) return;
    const W = []; let all = 0; for (const kind in LIFE) { const q = LIFE[kind]; if (!q.w) continue; const m = L.filter(c => c.kind === kind).length / (q.school ? 3.5 : 1), w = q.w(this.u) * .28 ** m; if (w > .01) { W.push([kind, w]); all += w; } } for (let go = 0; go < 5; go++) { let r = rnd() * all, kind = W[0][0]; for (const [k, w] of W) { kind = k; if ((r -= w) < 0) break; } if (this.come(kind)) return; }
  }
  come(kind, at = null) {
    const q = LIFE[kind], [lo, hi] = KINDS[kind].S, S = mix(lo, hi, this.rnd() ** 1.4), h = at || this.place_(kind, S); if (!h) return false; const n = q.school ? q.school[0] + floor(this.rnd() * (q.school[1] - q.school[0] + 1)) : 1, sch = n > 1 ? { goal: null, t: 0 } : null; for (let i = 0; i < n; i++) this.put(kind, { ...h, x: h.x + (i ? (this.rnd() - .5) * .09 : 0), y: h.y + (i ? (this.rnd() - .5) * .06 : 0) }, i ? mix(lo, hi, this.rnd()) : h.S || S, sch); return true;
  }
  put(kind, home, S, sch = null) {
    const { rnd } = this, d = home.e || (rnd() < .5 ? -1 : 1), c = { id: ++this.ids, kind, S, x: home.x, y: home.y, vx: 0, vy: 0, fc: d, fd: d, pt: 0, ph: rnd() * 9, v: 0, seed: rnd(), k: 0, glow: 1, look: null, path: [], st: 'roam', t: rnd() * 2, home, b: null, want: 0, cool: 1.5, life: 45 + rnd() * 45, goal: null, way: null, sch, dash: 0, part: 1, drag: [0, 0], open: .3, off: [(rnd() - .5) * .09, (rnd() - .5) * .06] }; if (LIFE[kind].at === 'on') c.y = this.sits(c, home); if (kind === 'eel') { c.path = [[home.x, home.y]]; c.part = 0; c.reach = .24 + .10 * rnd(); } this.C.push(c); return c;
  }
  // how high over the ledge somebody is who sits on it
  sits(c, h) { return h.y - c.S * (c.kind === 'octopus' ? .36 : c.kind === 'dragon' ? .34 : .46); }
  // a place where somebody of this size can be at home
  place_(kind, S) {
    const { st, rnd, level } = this, q = LIFE[kind], up = KINDS[kind].up, far = (x, y, d = .11) => !this.C.some(c => c.st !== 'gone' && hyp(c.x - x, c.y - y) < d), under = max(.05, S * .62), half = up ? .50 : .34; let best = null, bv = -9; const take = (v, o) => { if (v > bv) { bv = v; best = o; } };
    if (q.at === 'on') { const G = []; for (const l of st.L) if (l.y > level + S * .9) G.push(l); for (let t = 0; t < 26; t++) { let x, y, l = null; if (G.length && rnd() < .75) { l = G[floor(rnd() * G.length)]; x = mix(l.x0 + .02, l.x1 - .02, rnd()); y = yOn(l.P, x); } else { x = mix(st.x0 + .05, st.x1 - .05, rnd()); y = st.floorAt(x) - .008; } if (y < level + S * .95 || !far(x, y - S * .4)) continue; const r = st.swim.at(x, y - S * .5), z = min(S, r / .30); if (z < KINDS[kind].S[0] * .72 || y - z * .9 < level + .02) continue; take(z / S + rnd() * .5 + (l ? .35 : 0), { x, y, l, S: z }); } return best; }
    if (q.at === 'door') { for (const l of st.L) { if (l.len < .07) continue; for (let t = 0; t < 4; t++) { const e = rnd() < .5 ? -1 : 1, end = rnd() < .7, x = end ? (e > 0 ? l.x1 - .014 : l.x0 + .014) : mix(l.x0 + .03, l.x1 - .03, rnd()), y = yOn(l.P, x) + SLAB + .010; if (y < level + .06 || !far(x, y, .16) || st.swim.at(x + e * .05, y + .022) < .016 || st.swim.at(x, y + .018) < .010) continue; take(rnd() + (end ? .4 : 0), { x, y, e, l, S }); } } return best; }
    for (let t = 0; t < 30; t++) {
      let x = mix(st.x0, st.x1, rnd()), y = mix(level + under, st.floorAt(x) - .03, rnd()), a = 0, i = -1; if (q.at === 'thing' && st.R.things.length && t < 20) { i = floor(rnd() * st.R.things.length); const T = st.R.things[i]; a = rnd() * PI * 2; x = T.x + cos(a) * (T.w / 2 + .05); y = T.y + sin(a) * (T.h / 2 + .05); } if (y < level + under || y > st.floorAt(x) - .02 || !far(x, y)) continue; const r = st.swim.at(x, y), z = min(S, r / (half * .8)); if (z < KINDS[kind].S[0] * .75) continue; const dark = 1 - st.light.at(x, y); take(rnd() * .6 + z / S * .5 + min(r, .12) * 3 + (q.at === 'dark' ? dark * 2.5 + (y - level) * 1.2 : 0) + (i >= 0 ? .8 : 0) - (i >= 0 ? 0 : 0), { x, y, S: z, i, a });
    } return best;
  }

  // ---- off, away from where it hurt
  bolt(c, k = 1) { const L = c.b?.L || c.at || { x: c.x - c.fc * .1, y: c.y }; c.b = null; c.want = 0; c.cool = 2.5 + 4 * k; c.way = null; if (c.kind === 'oar') { c.st = 'roam'; c.way = c.trip || null; c.cool = 3; if (!c.way) this.leave_(c); return; } c.st = 'flee'; c.t = .35 + .7 * k; const a = atan2(c.y - L.y, c.x - L.x || 1e-3) + (this.rnd() - .5) * .8; c.dir = [cos(a) || c.fc, sin(a) * .7]; }
  leave_(c) { if (c.st === 'gone') return; const b = c.b; if (b && b.c === c) { b.c = null; if (b.st === 'fight' || b.st === 'bite') b.st = 'sink'; } c.b = null; c.st = 'gone'; }
  mouth(c) { const m = LIFE[c.kind].m, cp = cos(c.pt), sp = sin(c.pt); return [c.x + c.S * c.fc * (cp * m[0] - sp * m[1]), c.y + c.S * (sp * m[0] + cp * m[1])]; }
  // what it can see of the lures, and whether it cares
  eye(c, dt) {
    const q = LIFE[c.kind], { st } = this; let near = null, nd = q.sight; for (const b of this.B) { if ((b.st !== 'sink' && b.st !== 'rest') || b.c || !this.wet(b.L.x, b.L.y)) continue; const L = b.L;
      if (c.kind === 'jelly') { const dx = (L.x - c.x) / c.S, dy = (L.y - c.y) / c.S; if (abs(dx) < .34 && dy > .10 && dy < 1.15) { c.b = b; b.c = c; c.hx = L.x - c.x; c.hy = L.y - c.y; this.bites(c, b); return; } continue; }
      const d = hyp(L.x - c.x, L.y - c.y); if (d < nd && sees(st, [c.x, c.y], [L.x, L.y], -.0025)) { nd = d; near = b; } } if (!near) { c.want = max(0, c.want - dt * .5); c.look = null; return; } const L = near.L, w = LIKES[c.kind](near, nd); c.look = [clamp((L.x - c.x) / .1, -1, 1), clamp((L.y - c.y) / .1, -1, 1)]; if (c.kind === 'dragon' && nd < .11 && near.speed > .14) { c.at = { x: L.x, y: L.y }; this.bolt(c, .6); return; }
    c.want = clamp(c.want + (w > 0 ? w * (1.25 - nd / q.sight) * 1.15 : -.35) * dt, 0, 2); if (c.want > 1) { c.b = near; near.c = c; c.st = 'come'; c.t = 0; c.dull = 0; c.late = 0; this.say('notice', { b: near, c, x: c.x, y: c.y }); }
  }
  bites(c, b) { c.st = 'bite'; b.st = 'bite'; c.t = LIFE[c.kind].bite * (this.gentle ? 1.5 : 1); c.hold = 0; c.dir = [-(sign(b.x - c.x) || 1), .5]; this.say('bite', { b, c, x: b.L.x, y: b.L.y }); }

  // ---- one of them, a moment later
  live(c, dt) {
    const q = LIFE[c.kind], K = KINDS[c.kind], { st, rnd } = this, S = c.S; c.t -= dt; c.cool = max(0, c.cool - dt); c.dash = max(0, c.dash - dt * 3.2); c.k = clamp(c.k + (c.st === 'gone' ? -1.4 : c.kind === 'oar' ? 3 : .8) * dt); if (c.st === 'gone' && c.k <= 0) return; const eager = c.st === 'come' || c.st === 'nib' ? .55 : c.st === 'bite' ? 1.1 : c.st === 'hook' ? .8 : clamp(c.want) * .35; c.glow += (.75 + eager - c.glow) * min(1, dt * 4);
    if (c.st === 'roam') { c.life -= dt; if (c.k > .8 && !c.cool) this.eye(c, dt); if (c.life < 0 && c.kind !== 'oar' && c.st === 'roam' && c.want < .2) this.leave_(c); } const b = c.b, L = b?.L;
    // where it wants to be, and how fast
    let X = c.x, Y = c.y, sp = q.sp, r = 2.4, face = 0; const hover = () => { const g = c.home; if (q.at === 'on') { X = g.x + S * .16 * sin(this.t * .35 + c.seed * 20); Y = this.sits(c, g) + S * .035 * sin(this.t * .9 + c.seed * 9); } else if (q.at === 'dark') { X = g.x + .02 * sin(this.t * .3 + c.seed * 9); Y = g.y + .012 * sin(this.t * .5 + c.seed * 5); } };
    if (c.kind === 'eel') return this.eel(c, dt); if (c.kind === 'oar' && c.st !== 'hook' && c.st !== 'bite') return this.pass(c, dt);
    switch (c.st) {
      case 'roam': case 'gone':
        if (c.way) { const p = c.way[0]; [X, Y] = p; sp = q.sp * 1.3; if (hyp(X - c.x, Y - c.y) < .02) { c.way.shift(); if (!c.way.length) c.way = null; } }
        else if (q.at === 'on' || q.at === 'dark') hover();
        else if (c.sch) { const s = c.sch; if ((s.t -= dt / 4) < 0 || !s.goal) { s.t = 4 + rnd() * 5; s.goal = this.near_(c, .15, .55) || s.goal || [c.x, c.y]; } X = s.goal[0] + c.off[0]; Y = s.goal[1] + c.off[1]; for (const o of this.C) if (o !== c && o.sch === s) { const d = hyp(o.x - c.x, o.y - c.y); if (d < .045 && d > 1e-5) { X += (c.x - o.x) / d * .05; Y += (c.y - o.y) / d * .04; } } }
        else if (q.at === 'thing' && c.home.i >= 0) { const T = st.R.things[c.home.i]; c.home.a += dt * .22 * (c.seed < .5 ? -1 : 1); X = T.x + cos(c.home.a) * (T.w / 2 + .055 + S * .2); Y = T.y + sin(c.home.a) * (T.h / 2 + .055 + S * .2); if (st.swim.at(X, Y) < S * .22 || Y < this.level + S * .5) c.home.a += dt * 1.6 * (c.seed < .5 ? -1 : 1); }
        else { if (!c.goal || c.t < 0 || hyp(c.goal[0] - c.x, c.goal[1] - c.y) < .03) { c.t = 5 + rnd() * 7; c.goal = this.near_(c, .10, c.kind === 'manta' ? .8 : .4) || c.goal; } if (c.goal) [X, Y] = c.goal; } break;
      case 'come': case 'nib': {
        if (!L || (b.st !== 'sink' && b.st !== 'rest') || b.c !== c) { c.b = null; c.st = 'roam'; c.cool = 1.5; c.want = 0; break; } const m = LIFE[c.kind].m, f = up_(K) ? c.fc : sign(L.x - c.x) || c.fc, back = c.st === 'nib' ? S * .10 + .010 - .030 * c.dash : 0; face = abs(L.x - c.x) > S * .12 ? f : c.fd; X = L.x - face * (m[0] * S + back); Y = L.y - m[1] * S; sp = q.sp * (c.st === 'nib' ? 2.2 + 3 * c.dash : 2.0); r = 4.5; c.look = [clamp((L.x - c.x) / .1, -1, 1), clamp((L.y - c.y) / .1, -1, 1)];
        const [mx, my] = this.mouth(c), d = hyp(mx - L.x, my - L.y); if (b.speed > (c.kind === 'manta' ? .45 : .20) || LIKES[c.kind](b, d) <= .05) c.dull += dt; else c.dull = max(0, c.dull - dt); if (c.dull > 1.6 || d > q.sight * 1.7) { this.say('bored', { b, c, x: c.x, y: c.y }); b.c = null; c.b = null; c.st = 'roam'; c.cool = 3; c.want = 0; break; }
        c.late = (c.st === 'come' || c.st === 'nib') ? (c.late || 0) + dt : 0; if (c.late > 9) { this.say('bored', { b, c, x: c.x, y: c.y }); b.c = null; c.b = null; c.st = 'roam'; c.cool = 5; c.want = 0; c.late = 0; break; } if (c.st === 'come' && d < .014 + S * (c.late > 3.5 ? .5 : .10)) { c.late = 0; c.st = 'nib'; c.n = q.nib[0] + floor(rnd() * (q.nib[1] - q.nib[0] + 1)); c.t = .25 + rnd() * .35; } else if (c.st === 'nib' && c.t < 0 && d < .05 + S * (c.late > 3 ? .6 : .22)) { if (c.n-- > 0) { c.dash = 1; const v = .35 + .4 * rnd(); L.vy += .05 * v; L.vx += (rnd() - .5) * .05; b.nib = 1; c.t = .38 + rnd() * .75; this.say('nibble', { b, c, x: L.x, y: L.y, v }); } else this.bites(c, b); } break;
      }
      case 'bite': {
        if (!L || b.st !== 'bite') { c.b = null; this.bolt(c, .3); break; } if (b.reel > .5) c.hold += dt; if (c.hold > .22) { this.strike(b); break; } if (c.t < 0) { b.st = 'sink'; b.c = null; const at = { x: L.x, y: L.y }; if (this.gentle && rnd() < .5) { b.c = c; b.st = 'bite'; this.strike(b); break; } this.say('miss', { b, c, x: L.x, y: L.y }); c.b = null; c.at = at; this.bolt(c, .5); break; } this.held(c, L, b, dt, .4); return;
      }
      case 'hook': if (!L || b.st !== 'fight') { c.b = null; this.bolt(c, 1); break; } this.held(c, L, b, dt, c.run ? 1 : .35); return;
      case 'flee': X = c.x + c.dir[0] * .2; Y = c.y + c.dir[1] * .2; sp = max(.16, q.sp * 3.4); r = 7; if (c.t < 0) { c.st = 'roam'; c.goal = null; if (q.at === 'on' || q.at === 'dark') { const w = route(st, [c.x, c.y], [c.home.x, q.at === 'on' ? this.sits(c, c.home) : c.home.y], .010); if (w) c.way = w; else this.leave_(c); } } break;
    }
    // swimming there
    const dx = X - c.x, dy = Y - c.y, d = hyp(dx, dy), slow = clamp(d / (.03 + sp * .35)), beat = K.up ? 1 : .75 + .5 * max(0, sin(c.ph * .22 + c.seed * 9)); let wx = d > 1e-6 ? dx / d * sp * slow * beat : 0, wy = d > 1e-6 ? dy / d * sp * slow * beat : 0; const [fx, fy] = this.flow(c.x, c.y); wx += fx * .35; wy += fy * .35; const room = st.swim.at(c.x, c.y), need = S * (K.up ? .26 : .20) + .006; if (room < need && q.at !== 'on') { const [nx, ny] = st.swim.normal(c.x, c.y), k = (need - room) * 2.6; wx += nx * k; wy += ny * k; }
    if (c.kind === 'jelly' && c.st !== 'gone') { const puls = max(0, sin(c.ph)); r = 1.6; wx = fx * 1.5 + clamp(dx, -.1, .1) * .10; wy = .016 - .062 * puls * clamp(.55 - dy * 5, .15, 1.3); } c.vx += (wx - c.vx) * min(1, r * dt); c.vy += (wy - c.vy) * min(1, r * dt); c.x += c.vx * dt; c.y += c.vy * dt; this.within(c, dt);
    const v = hyp(c.vx, c.vy); c.v += (v - c.v) * min(1, dt * 6); c.ph += dt * (K.up ? { jelly: 1.9, angel: 5.2 + v * 30, octopus: 1.6 }[c.kind] || 2 : c.kind === 'manta' ? 1.9 + v * 9 : 3.4 + v * 78); c.jet = (c.jet || 0) + ((c.st === 'flee' && c.kind === 'octopus' ? 1 : c.way ? .6 : 0) - (c.jet || 0)) * min(1, dt * 4); c.drag[0] += (c.vx * 5 - c.drag[0]) * min(1, dt * 2); c.drag[1] += (c.vy * 5 - c.drag[1]) * min(1, dt * 2);
    // it turns round like a leaf, not like a mirror
    if (face) c.fd = face; else if (abs(c.vx) > (K.up ? .012 : .008)) c.fd = sign(c.vx) * (c.kind === 'nautilus' ? -1 : 1); const turn = (K.up ? 3 : 4.4) * dt; c.fc = clamp(c.fc + clamp(c.fd - c.fc, -turn, turn), -1, 1); const want = K.up ? clamp(c.vx * c.fd * 2.2, -.35, .35) + (c.kind === 'octopus' ? (c.jet || 0) * -1.1 * sign(c.vx * c.fd || 1) : 0) : clamp(atan2(c.vy, abs(c.vx) + .02) * .8, -.9, .9); c.pt += (want - c.pt) * min(1, dt * 3.5); c.open = .3 + .5 * (c.st === 'nib' || c.st === 'come' ? .8 : 0) + .4 * c.dash;
  }
  // it can't leave the water, or go through what is really there
  within(c, dt) { const { st } = this, K = KINDS[c.kind], head = c.S * (K.up ? c.kind === 'jelly' ? .34 : .52 : .20) + .006, s = this.surf(c.x) + head; if (c.y < s) { c.y += (s - c.y) * min(1, dt * 9); c.vy = max(c.vy, .02); } c.x = clamp(c.x, st.x0 + .01, st.x1 - .01); const f = st.floorAt(c.x) - c.S * .12; if (c.y > f) c.y = f; const d = st.swim.at(c.x, c.y); if (d < .006) { const [nx, ny] = st.swim.normal(c.x, c.y); c.x += nx * min(.006 - d, .3 * dt); c.y += ny * min(.006 - d, .3 * dt); }
    // the tide has left it no room here: it goes, along a way if there is one
    if (c.st === 'roam' && !c.way) { const q = LIFE[c.kind], dry = q.at === 'on' ? this.sits(c, c.home) - head < this.level + .012 : c.y - head * .7 < this.level && c.y > f - .03 || (c.home.y < this.level + .03 && (q.at === 'dark' || q.at === 'thing')); if (dry) { const h = this.place_(c.kind, c.S), w = h && route(st, [c.x, c.y], [h.x, q.at === 'on' ? this.sits(c, h) : h.y], .008, this.level + .03); if (w) { c.home = h; c.way = w; c.S = min(c.S, h.S || c.S); } else this.leave_(c); } } }
  // a place it can see from where it is
  near_(c, lo, hi) { const { st, rnd } = this; let b = null, bv = -9; for (let t = 0; t < 12; t++) { const a = rnd() * PI * 2, d = mix(lo, hi, rnd()), x = clamp(c.x + cos(a) * d, st.x0 + .02, st.x1 - .02), y = c.y + sin(a) * d * .7, top = this.level + max(.05, c.S * .6); if (y < top || y > st.floorAt(x) - .03 || st.swim.at(x, y) < c.S * .22 + .008 || !sees(st, [c.x, c.y], [x, y], .010)) continue; const v = rnd() + min(st.swim.at(x, y), .1) * 4 + (sign(x - c.x) === c.fd ? .3 : 0); if (v > bv) { bv = v; b = [x, y]; } } return b; }
  // it hangs on the line, by its mouth
  held(c, L, b, dt, wild) {
    const K = KINDS[c.kind], P = b.P, e = P.length - 4; let tx = P[e - 8] - L.x, ty = P[e - 7] - L.y; const l = hyp(tx, ty) || 1; tx /= l; ty /= l; c.ph += dt * (4 + 14 * wild) * (K.up ? .55 : 1); c.v = .03 + .06 * wild; c.open = .4 + .5 * wild * abs(sin(c.ph * .5)); c.look = null;
    if (c.path.length || K.long) { c.x = L.x; c.y = L.y; this.trail(c); return; }
    if (c.kind === 'jelly') { c.hx *= 1 - dt * 1.5; c.x += (L.x - c.hx - c.x) * min(1, dt * 6); c.y += (L.y - c.S * .34 - c.y) * min(1, dt * 6); c.drag = [L.vx * 4, L.vy * 4]; c.pt = .2 * sin(this.t * 2.2 + c.seed * 9) * wild; return; }
    const w = wild * .55 * sin(this.t * 9 + c.seed * 9); if (K.up) { if (abs(tx) > .25) c.fd = sign(tx); c.fc = clamp(c.fc + clamp(c.fd - c.fc, -5 * dt, 5 * dt), -1, 1); c.pt += (clamp(tx * c.fd * -.35 + w * .6, -.8, .8) - c.pt) * min(1, dt * 7); } else { if (abs(tx) > .18) c.fd = sign(tx); c.fc = clamp(c.fc + clamp(c.fd - c.fc, -6 * dt, 6 * dt), -1, 1); c.pt += (clamp(asin(clamp(ty, -1, 1)) + w, -1.45, 1.45) - c.pt) * min(1, dt * 9); }
    const m = LIFE[c.kind].m, cp = cos(c.pt), sp = sin(c.pt), X = L.x - c.S * c.fc * (cp * m[0] - sp * m[1]), Y = L.y - c.S * (sp * m[0] + cp * m[1]), k = min(1, dt * 26); c.vx = 0; c.vy = 0; c.x += (X - c.x) * k; c.y += (Y - c.y) * k;
  }
  // a long body lies where its head has been
  trail(c) { const P = c.path; if (!P.length) P.push([c.x, c.y]); let d = hyp(c.x - P[0][0], c.y - P[0][1]), g = 0; while (d > STEP && g++ < 9) { const a = P[0], t = STEP / d; P.unshift([a[0] + (c.x - a[0]) * t, a[1] + (c.y - a[1]) * t]); d = hyp(c.x - P[0][0], c.y - P[0][1]); } const most = ceil(c.S / STEP) + 3; if (P.length > most) { P.length = most; c.free = true; } const k = c.kind === 'oar' ? .16 : .05; for (let i = 2; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], d = P[i + 1]; b[0] += (a[0] + d[0] - 2 * b[0]) * k; b[1] += (a[1] + d[1] - 2 * b[1]) * k; } c.part = clamp((P.length - 1) * STEP / c.S); const a = P[min(c.kind === 'oar' ? 6 : 3, P.length - 1)], l = hyp(c.x - a[0], c.y - a[1]) || 1; if (P.length > 2) { c.fc = (c.x - a[0]) / l; c.fs = (c.y - a[1]) / l; } const z = c.x - P[P.length >> 1][0]; if (abs(z) > c.S * .06) c.up = sign(z); }

  // ---- the eel looks out of its door under a ledge. It comes out as far as it is long, and draws back the way it came
  eel(c, dt) {
    const q = LIFE.eel, h = c.home, b = c.b, L = b?.L, P = c.path, out = (P.length - 1) * STEP, rest = c.S * c.reach; c.ph += dt * 3.2; if (c.st === 'roam' && (h.y < this.level + .035)) this.leave_(c); let X = c.x, Y = c.y, sp = 0, back = 0; const sway = sin(this.t * .8 + c.seed * 9);
    if (c.st === 'come' || c.st === 'nib') { if (!L || (b.st !== 'sink' && b.st !== 'rest') || b.c !== c) { c.b = null; c.st = 'roam'; c.cool = 1.5; c.want = 0; } else { X = L.x; Y = L.y; sp = q.sp * (c.st === 'nib' ? 1.6 : 1.5); const d = hyp(X - c.x, Y - c.y); c.late = (c.late || 0) + dt; if (out > c.S * .82 || b.speed > .22 || c.late > 6) c.dull += dt * 2; if (c.dull > 1.4) { this.say('bored', { b, c, x: c.x, y: c.y }); b.c = null; c.b = null; c.st = 'roam'; c.cool = 3; c.want = 0; c.late = 0; c.dull = 0; } else if (d < .016 && c.st === 'come') { c.st = 'nib'; c.n = q.nib[0] + floor(this.rnd() * 2); c.t = .2; } else if (c.st === 'nib') { if (d < .02) sp = 0; if (c.t < 0) { if (c.n-- > 0) { c.t = .4 + this.rnd() * .5; b.nib = 1; L.vy += .04; this.say('nibble', { b, c, x: L.x, y: L.y, v: .6 }); } else this.bites(c, b); } } } }
    else if (c.st === 'bite') { if (!L || b.st !== 'bite') { this.bolt(c, .4); return; } if (b.reel > .5) c.hold += dt; if (c.hold > .22) { this.strike(b); return; } if (c.t < 0) { b.st = 'sink'; b.c = null; this.say('miss', { b, c, x: L.x, y: L.y }); c.b = null; this.bolt(c, .5); return; } c.x += (L.x - c.x) * min(1, dt * 20); c.y += (L.y - c.y) * min(1, dt * 20); this.trail(c); c.free = false; return; }
    else if (c.st === 'hook') { if (!L || b.st !== 'fight') { this.bolt(c, 1); return; } c.ph += dt * 9; c.open = .8; c.x = L.x; c.y = L.y; this.trail(c); return; }
    else if (c.st === 'flee' || c.st === 'gone' || out > rest * 1.25) { if (c.free) { if (c.st !== 'gone') this.leave_(c); X = c.x + c.fc * .2; Y = c.y + .1; sp = .2; } else { back = c.st === 'flee' ? .55 : .22; if (c.st === 'flee' && out < rest * .4 && c.t < 0) { c.st = 'roam'; c.want = 0; } } }
    else { X = h.x + h.e * rest * (.95 + .05 * sway); Y = h.y + .012 + .010 * sway + (h.e > 0 ? 0 : .002); sp = hyp(X - c.x, Y - c.y) > .006 ? .035 : 0; }
    if (back) { let l = back * dt; while (l > 0 && P.length > 1) { const d = hyp(c.x - P[0][0], c.y - P[0][1]); if (d <= l) { l -= d; c.x = P[0][0]; c.y = P[0][1]; P.shift(); } else { c.x += (P[0][0] - c.x) * l / d; c.y += (P[0][1] - c.y) * l / d; l = 0; } } if (!P.length) P.push([h.x, h.y]); c.part = clamp((P.length - 1) * STEP / c.S); const a = P[min(3, P.length - 1)], l2 = hyp(c.x - a[0], c.y - a[1]); if (l2 > .004) { c.fc = (c.x - a[0]) / l2; c.fs = (c.y - a[1]) / l2; } return; }
    if (sp) { const d = hyp(X - c.x, Y - c.y) || 1, s = min(sp * dt, d), wig = .35 * sin(c.ph * 1.6) * sp * dt; let nx = c.x + (X - c.x) / d * s - (Y - c.y) / d * wig, ny = c.y + (Y - c.y) / d * s + (X - c.x) / d * wig; const r = this.st.swim.at(nx, ny); if (r < .009 && c.st !== 'roam') { const [ux, uy] = this.st.swim.normal(nx, ny); nx += ux * (.009 - r); ny += uy * (.009 - r); } c.x = nx; c.y = ny; const free = c.free; this.trail(c); c.free = free; } c.open = .25 + .25 * max(0, sin(this.t * 1.1 + c.seed * 9)) + (c.st === 'come' ? .3 : 0);
  }

  // ---- the Tidekeeper comes once, from one end of the light to the other, in and out between the real things
  keep() {
    const { st, rnd } = this, c0 = rnd() * 9; this.keeper = 1; const e = rnd() < .5 ? 1 : -1, a = e > 0 ? st.x0 : st.x1, z = e > 0 ? st.x1 : st.x0, over = this.level + .06, pick = (u, k) => { let b = null, bv = -9; for (let t = 0; t < 40; t++) { const x = mix(a, z, u + (rnd() - .5) * .10), y = mix(over + .02, st.floorAt(x) - .05, rnd()), r = st.swim.at(x, y); if (r < .016) continue; const v = min(r, .05) * 6 + rnd() * .8 + k * (y - over); if (v > bv) { bv = v; b = [x, y]; } } return b; }; const Q = [pick(.02, .4), pick(.26, -1), pick(.50, 1.4), pick(.74, -1), pick(.98, .5)].filter(Boolean); let W = Q.length ? [Q[0]] : []; for (let i = 1; i < Q.length; i++) { const w = route(st, W.at(-1), Q[i], .012, over); if (w) W.push(...w); } if (W.length < 2 || abs(W.at(-1)[0] - W[0][0]) < abs(z - a) * .6) { W = []; let y = mix(over, st.deep, .4); for (let i = 0; i <= 14; i++) { const x = mix(a + e * .01, z - e * .01, i / 14); let b = y, bv = -9; for (let v = over + .02; v < st.floorAt(x) - .04; v += .02) { const r = min(st.thing.at(x, v), .06, (st.floorAt(x) - v) * .6), k = r * 14 - abs(v - y) * 2.2 + .35 * sin(i * 1.7 + c0) * (v - over) * 2; if (k > bv) { bv = k; b = v; } } y = b; W.push([x, y]); } }
    // round the corners
    let R = W; for (let k = 0; k < 3; k++) { const O = [R[0]]; for (let i = 0; i + 1 < R.length; i++) { const p = R[i], q = R[i + 1]; O.push([mix(p[0], q[0], .25), mix(p[1], q[1], .25)], [mix(p[0], q[0], .75), mix(p[1], q[1], .75)]); } O.push(R.at(-1)); R = O; } const S = mix(...KINDS.oar.S, rnd()) * clamp((st.x1 - st.x0) / 1.5, .55, 1), c = this.put('oar', { x: R[0][0], y: R[0][1], e }, S); c.way = [...R, [z + e * .04, R.at(-1)[1]], [z + e * (S + .14), R.at(-1)[1]]]; c.x = a - e * .03; c.path = Array.from({ length: ceil(S / STEP) + 3 }, (_, i) => [c.x - e * i * STEP, c.y + .02 * sin(i * .08)]); c.fc = e; c.fs = 0; c.up = e; c.k = 1; c.cool = 1; this.say('keeper', { c, x: c.x, y: c.y });
  }
  pass(c, dt) {
    const q = LIFE.oar, P = c.way; c.ph += dt * 3.4; c.k = 1; c.look = null; if (c.st === 'come' && (!c.b || (c.b.st !== 'sink' && c.b.st !== 'rest'))) { if (c.b?.c === c) c.b.c = null; c.b = null; c.st = 'roam'; } let X, Y, sp = q.sp; if (c.st === 'come') { X = c.b.L.x; Y = c.b.L.y; sp *= 1.5; if (hyp(X - c.x, Y - c.y) < .016) { c.trip = c.way; this.bites(c, c.b); return; } } else if (c.st === 'gone' || !P?.length) {
      // it has gone out at the other side, or the water is leaving
      c.st = 'gone'; c.k = max(0, (c.fade = (c.fade ?? 1) - dt * 1.2)); return;
    } else { [X, Y] = P[0]; if (hyp(X - c.x, Y - c.y) < .03) { P.shift(); return; } if (!c.cool) for (const b of this.B) { if ((b.st !== 'sink' && b.st !== 'rest') || b.c) continue; const L = b.L, d = hyp(L.x - c.x, L.y - c.y); if (d < q.sight && (L.x - c.x) * c.fc > -.03 && sees(this.st, [c.x, c.y], [L.x, L.y], -.004)) { c.st = 'come'; c.b = b; b.c = c; this.say('notice', { b, c, x: c.x, y: c.y }); break; } } }
    const d = hyp(X - c.x, Y - c.y) || 1; c.vx += ((X - c.x) / d * sp - c.vx) * min(1, dt * 3.2); c.vy += ((Y - c.y) / d * sp - c.vy) * min(1, dt * 3.2); c.x += c.vx * dt; c.y += c.vy * dt; this.trail(c); c.free = false;
  }

  // ---- somebody who fishes by themselves, while nobody else is there. skill: 0 to 1
  ghost_(b, dt, skill = .75) {
    const g = b.g ||= { t: 1 + this.rnd(), y: 0, r: 0 }, o = { lean: 0, reel: 0, hold: false, cast: null, tap: false }; g.t -= dt; const L = b.L, { st, rnd } = this;
    if (b.st === 'in') { if (g.t < 0) { let best = null, bv = -9; for (const c of this.C) if (c.st === 'roam' && !c.cool && c.kind !== 'oar') { const v = rnd() - abs(c.x - b.x) * .8; if (v > bv) { bv = v; best = c; } } const x = best && rnd() < .4 + .6 * skill ? best.x + (best.kind === 'eel' ? best.fc * .03 : (rnd() - .5) * .10) : mix(st.x0, st.x1, rnd()); g.y = best ? best.y + (best.kind === 'octopus' ? 1 : 0) + (best.kind === 'jelly' ? best.S * .6 : 0) : mix(this.level + .1, st.deep, rnd()); g.for = best; o.cast = { at: [clamp(x, b.x - .85, b.x + .85), g.y] }; g.t = 9 + rnd() * 4; g.wait = .2 + (1 - skill) * .8 * rnd(); } }
    else if (b.st === 'sink' || b.st === 'rest') { const k = g.for?.kind; o.hold = L.y > g.y - .01; if (k === 'cuttle') o.lean = sin(this.t * 1.3); if (k === 'manta' && o.hold) o.reel = .6; if (k === 'angel') o.hold = false; if (b.st === 'rest' && g.t < 6 && !b.c && b.rest?.P && g.y > L.y + .05) { o.tap = true; g.t = 8; } if (g.t < 0 && !b.c) o.reel = 2.2; if (b.c) g.t = max(g.t, 3); }
    else if (b.st === 'bite') { g.wait -= dt; if (g.wait < 0) o.tap = true; } else if (b.st === 'fight') { if (b.T > .55 + .35 * skill) g.r = .5; g.r -= dt; o.reel = g.r > 0 ? 0 : 1.3 + .7 * skill; g.t = 1.2 + 1.6 * rnd(); g.wait = .2 + (1 - skill) * .8 * rnd(); } return o;
  }
}
const up_ = K => !!K.up;
