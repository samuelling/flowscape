// Writes the four movements of a level for whatever was scanned. Every one is played through by the solver before it is offered.
import { TALL } from './terrain.js';
import { Rules, R, air, DIRS, points } from './rules.js';
import { copy, rehearse, settle } from './pen.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), B = () => R.breath * R.slack, fits = n => !n.f.room || n.f.room(n.x) >= .9, roomy = L => { const o = L.filter(fits); return o.length > 7 ? o : L; };

export class Composer {
  constructor(T, seed = 1, halo = null) {
    this.T = T; this.rules = new Rules(T); let s = (seed * 7919 + 13) % 2147483647 || 1; this.rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.white = []; this.connect(); this.hero = this.findEye(halo); this.start = this.firstStep(); this.approach();
  }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  // where a spot in the picture belongs: the ledge or lily under it
  under(x, y, lilies = []) { let best = null; for (const l of [...this.rules.stone, ...lilies]) { if (x < l.x0 - .15 || x > l.x1 + .15) continue; const d = Math.abs(l.y(clamp(x, l.x0, l.x1)) - y); if (d < .5 && (!best || d < best.d)) best = { d, l }; } return best && best.l; }
  // The next phrase from here. The solver writes it, then it is drawn by hand: once cleanly, twice with an unsteady hand. A step that does not come out as written is struck off and the solver asked again.
  way(w, { tries = 8, budget = 3e6, ms = 900, max = 4, risky = null } = {}) {
    const rules = this.rules, foes = w.foes, boss = foes[0]?.boss ? foes[0] : null, F = [...w.white, ...w.red], at = w.at, b = rules.board(F, foes, { x: at.x, y: at.y, f: this.under(at.x, at.y, F) || rules.lily(at.x, at.y) }, w.thorns), t0 = Date.now(); let loose = null;
    const last = boss && boss.hits >= 2, next = boss && w.M.looks[Math.min(3, w.look + 1)], safe = n => last || !rules.sees({ ...boss, face: next[0], tilt: next[1] }, n.x, n.y) || rules.hidden(n.x, n.y, w.red);
    for (const bold of boss ? risky === null ? [false, true] : [risky] : [false]) {
      for (const m of b.N) for (const l of [m.nx, m.fly]) for (const e of l) e.bad = false;
      for (let n = 0; n < tries && Date.now() - t0 < ms; n++) {
        const r = boss ? this.through(b, bold ? () => true : safe, last) : rules.solve(b, { max, cuts: w.cuts, budget }); if (!r || (!boss && !r.solved)) break;
        const steps = boss ? r.steps : r.phrases[0], h = rehearse(w, rules, b, steps, { risky: bold }), out = { line: rules.trace(b, steps), par: boss ? 3 - boss.hits : r.par, risky: bold, sure: !h.bad, p: h.p }; if (h.bad) { h.bad.bad = true; loose ||= out; continue; }
        const s = [1, 2].map(seed => rehearse(w, rules, b, steps, { risky: bold, shake: .09, seed: seed * 977 + n })), f = s.find(x => x.bad); if (!f) return { ...out, firm: true, p: s[0].p }; if (!loose?.sure) loose = out; f.bad.bad = true;
      }
      if (loose?.sure) return loose;
    }
    return loose;
  }
  // Play a level through to the end, phrase by phrase, exactly as it will be asked for in the game. Nothing that fails this is ever offered.
  prove(m, ms = 1200) {
    const t0 = Date.now(), w = Object.assign(copy(this.rules, { at: m.start, foes: m.foes, white: m.white, thorns: m.thorns, cuts: m.cuts, looks: m.looks }), { thorns: m.thorns }); let n = 0, firm = 0;
    while (w.foes.length) { if (n++ >= 6 || Date.now() - t0 > ms) return null; const r = this.way(w, { risky: false }); if (!r || !r.sure) return null; firm += r.firm ? 1 : 0; settle(w, r.p); w.foes = w.foes.filter(f => f.alive).map((f, i) => ({ ...f, i })); }
    return { par: n, firm: firm / n };
  }
  points(F) { const N = []; for (const f of F) for (const x of points(f)) N.push({ f, x, y: f.y(x) }); return N; }
  // everything that can be reached from a ledge and got back from (the best ledge, unless told which)
  web(F, root = null) {
    const N = this.points(F), n = N.length; if (!n) return { N, in: new Set(), feet: new Set(), len: 0 };
    const go = (from, fwd) => { const s = new Set(from), q = [...from]; while (q.length) { const a = N[q.pop()]; for (let j = 0; j < n; j++) if (!s.has(j)) { const b = N[j]; if (a.f === b.f || (fwd ? air(a.x, a.y, b.x, b.y) : air(b.x, b.y, a.x, a.y)) <= B()) { s.add(j); q.push(j); } } } return s; };
    let best = null; const tried = new Set(), roots = root ? [root] : [...F].sort((p, q) => q.len - p.len).slice(0, 8);
    for (const f of roots) { if (tried.has(f)) continue; const i = N.findIndex(m => m.f === f); if (i < 0) continue; const a = go([i], true), b = go([i], false), both = new Set([...a].filter(k => b.has(k))), feet = new Set([...both].map(k => N[k].f)); let len = 0; for (const x of feet) { tried.add(x); len += x.len; } if (!best || len > best.len) best = { N, in: both, out: a, feet, len }; }
    return best || { N, in: new Set(), feet: new Set(), len: 0 };
  }
  // the web she lives in: the one round her feet, or, if that is a perch she can leave but not get back to, the big one below it
  home(F, f) { const w = this.web(F, f); if (w.in.size > 5) return w; const big = this.web(F); return big.in.size > w.in.size && [...w.out || []].some(i => big.in.has(i)) ? big : w; }
  okLily(x, y, gap = .85) { const T = this.T; if (Math.abs(x) > T.W / 2 - .9 || y < .5 || y > TALL - 1.5 || !T.lit(x, y) || !T.lit(x, y + 1.1) || !T.lit(x - .5, y) || !T.lit(x + .5, y)) return false; for (const l of this.white) if (Math.hypot(l.x - x, l.cy - y) < 1.5) return false; for (const l of this.rules.stone) if (x > l.x0 - .3 && x < l.x1 + .3 && Math.abs(l.y(x) - y) < gap) return false; return true; }
  // White lilies already growing here: just enough that no part of the scene is cut off, and a scatter where there is little to stand on
  connect() {
    const S = this.rules.stone, T = this.T; let area = 0; for (let j = 0; j < T.ok.length; j += 5) area += T.ok[j] ? 1 : 0; area *= 5 * T.k * T.k;
    const poor = S.reduce((s, l) => s + l.len, 0) < area * .11, max = poor ? 13 : 6;
    if (poor) { let tries = 0; const want = Math.min(11, Math.round(area / 12)); while (this.white.length < want - S.length * .4 && tries++ < 600) { const x = (this.rnd() - .5) * (T.W - 2), y = .8 + this.rnd() * (TALL - 2.8); if (this.okLily(x, y, 1.2) && !this.white.some(l => Math.hypot(l.x - x, l.cy - y) < 2.3)) this.white.push(this.rules.lily(x, y, true)); } }
    for (let guard = 0; guard < 14 && this.white.length < max; guard++) {
      const F = [...S, ...this.white], w = this.web(F), out = F.filter(f => !w.feet.has(f) && f.len > .45).sort((a, b) => b.len - a.len); if (!out.length) break; let done = false;
      for (const f of out) {
        const A = [...w.in].map(i => w.N[i]), C = w.N.filter(n => n.f === f), pairs = []; for (const a of A) for (const b of C) pairs.push([Math.max(air(a.x, a.y, b.x, b.y), air(b.x, b.y, a.x, a.y)), a, b]); pairs.sort((p, q) => p[0] - q[0]);
        for (const [c, a, b] of pairs.slice(0, 60)) { if (c > 2 * B() + .6) break; let best = null; for (let t = .3; t <= .71; t += .05) for (const off of [0, .5, -.5, 1, -1]) { const x = a.x + (b.x - a.x) * t + off * .6, y = a.y + (b.y - a.y) * t + Math.abs(off) * .3; if (!this.okLily(x, y)) continue; const m = Math.max(air(a.x, a.y, x, y), air(x, y, a.x, a.y), air(x, y, b.x, b.y), air(b.x, b.y, x, y)); if (m <= B() && (!best || m < best.m)) best = { x, y, m }; } if (best) { const l = this.rules.lily(best.x, best.y, true); l.bridge = f; this.white.push(l); done = true; break; } }
        if (done) break;
      }
      if (!done) break;
    }
  }
  findEye(halo) {
    const T = this.T; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; if (halo) for (let j = 0; j < halo.length; j++) if (halo[j]) { const x = j % T.w, y = (j / T.w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const place = (x, y, r, found) => ({ x: clamp(x, -T.W / 2 + r + .4, T.W / 2 - r - .4), y: clamp(y, 1.6, TALL - r - .35), r, found });
    if (x1 > x0) { const r = Math.min(x1 - x0, y1 - y0) / 2 * T.k; if (r > .45) return place(T.wx((x0 + x1) / 2), T.wy((y0 + y1) / 2), clamp(r, .85, Math.min(2.4, 1.7 * TALL / 10)), true); }
    // nothing round here: open it in the emptiest lit patch, high up
    let best = null; for (let y = TALL * .4; y < TALL - 1.8; y += .4) for (let x = -T.W / 2 + 2; x < T.W / 2 - 2; x += .5) { let ok = 0; for (let a = 0; a < 8; a++) if (T.lit(x + 1.2 * Math.cos(a * .785), y + 1.2 * Math.sin(a * .785))) ok++; if (ok < 7) continue; let near = 9; for (const l of this.rules.stone) near = Math.min(near, Math.abs(clamp(x, l.x0, l.x1) - x) + Math.abs(l.y(clamp(x, l.x0, l.x1)) - y)); const sc = Math.min(near, 2) + y * .12 - Math.abs(x) * .16; if (!best || sc > best.sc) best = { x, y, sc }; }
    return best ? place(best.x, best.y, 1.15, false) : place(0, TALL * .6, 1, false);
  }
  // make sure the finale can be danced: she must be able to get through the eye and down again on both sides
  approach() {
    const h = this.hero, spots = [[-1, -.2], [1, -.2], [-.8, -1], [.8, -1], [0, -1.25], [-1.1, .5], [1.1, .5]]; const ways = () => { const b = this.rules.board(this.white, [this.eye(1, 0)], this.start), r = this.through(b, () => true); return r ? r.all : 0; };
    let have = ways();
    if (have < 3) { let best = null; for (const p of this.points([...this.rules.stone, ...this.white])) for (const dx of [-1.6, 0, 1.6]) { const x = p.x + dx, y = p.y + 2.3; if (Math.abs(x) > this.T.W / 2 - 1.5 || y > TALL - 1.4 || y < 2.4 || Math.hypot(x - this.start.x, y - this.start.y) < 3 || !this.T.lit(x, y) || !this.T.lit(x - .7, y) || !this.T.lit(x + .7, y)) continue; Object.assign(h, { x, y, r: 1 }); const n = ways(); if (!best || n > best.n) best = { n, x, y }; } if (best) Object.assign(h, { x: best.x, y: best.y, r: 1, found: false }); have = ways(); }
    for (const [ax, ay] of spots) { if (have >= 9) break; const x = h.x + ax * (h.r + .75), y = h.y + ay * (h.r + .75) - .3; if (!this.okLily(x, y, .7)) continue; const l = this.rules.lily(x, y, true); this.white.push(l); let now = ways(); if (now <= have) { // a step on the way up may be missing
        const w = this.web([...this.rules.stone, ...this.white.filter(o => o !== l)], this.start.f); let best = null; for (const i of w.in) { const a = w.N[i], mx = (a.x + x) / 2, my = (a.y + y) / 2; if (!this.okLily(mx, my, .7)) continue; const c = Math.max(air(a.x, a.y, mx, my), air(mx, my, x, y), air(x, y, mx, my), air(mx, my, a.x, a.y)); if (c < B() && (!best || c < best.c)) best = { c, mx, my }; } if (best) { this.white.push(this.rules.lily(best.mx, best.my, true)); now = ways(); } }
      if (now <= have) this.white = this.white.filter(o => o !== l); have = Math.max(have, now); }
  }
  firstStep() { const w = this.web([...this.rules.stone, ...this.white]), c = [...w.in].map(i => w.N[i]).filter(n => Math.abs(n.f.slope(n.x)) < .4 && n.y < TALL * .82); let best = null; for (const n of c) { const s = Math.min(n.f.len, 5) * .5 + (fits(n) ? 1.5 : 0) - Math.abs(n.y / TALL - .32) * 5 - Math.abs(Math.abs(n.x) / (this.T.W / 2) - .55) * 2; if (!best || s > best.s) best = { s, n }; } let n = best ? best.n : c[0] || w.N[0]; if (!n) { const l = this.rules.lily(0, 2.5, true); this.white.push(l); n = { x: 0, y: 2.5, f: l }; } return { x: n.x, y: n.y, f: n.f }; }

  // somebody who stands still has to fit there
  stands(near, w, gap = 2.1, all = false) { const out = []; for (let i = 0; i < w.N.length; i++) { const n = w.N[i]; if (!all && !w.in.has(i)) continue; if ((n.f.kind !== 'stone' && this.rules.stone.length > 6) || Math.abs(n.x) > this.T.W / 2 - .8 || Math.abs(n.f.slope(n.x)) > .6 || n.y > TALL - 1.6 || Math.hypot(n.x - near.x, n.y - near.y) < gap || n.f.len < .5) continue; out.push(n); } return roomy(out); }
  // the same, but every spot along the way rather than a few per ledge
  shore(w, near) { const o = []; for (const f of w.feet) for (let x = f.x0 + .2; x <= f.x1 - .2 || (f.kind === 'lily' && !o.some(p => p.f === f)); x += .33) { const q = f.kind === 'lily' ? f.x : x, y = f.y(q); if (Math.abs(q) < this.T.W / 2 - .8 && Math.abs(f.slope(q)) < .6 && y < TALL - 1.6 && Math.hypot(q - near.x, y - near.y) > 1.2) o.push({ f, x: q, y }); if (f.kind === 'lily') break; } return roomy(o); }
  spaced(list, n, gap, first = []) { const a = list.slice(), o = first.slice(); while (a.length && o.length < n) { const p = a.splice(Math.floor(this.rnd() * a.length), 1)[0]; if (o.every(q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.2) > gap)) o.push(p); } return o.length === n ? o : null; }
  foe(n, o = {}) { return { x: n.x, y: n.y, f: n.f, face: this.rnd() < .5 ? -1 : 1, shield: false, ...o }; }
  look2(foes, start) { for (const e of foes) if (this.rules.sees(e, start.x, start.y)) e.face *= -1; return !foes.some(e => this.rules.sees(e, start.x, start.y)); }
  // Cut a ledge off: thorns on every stretch from which it could be reached. Returns null if that would take over the scene.
  siege(T, start) {
    const out = []; let sum = 0; const goal = points(T.f, .5).map(x => [x, T.f.y(x)]);
    for (const l of this.rules.stone) { if (T.f.kind === 'stone' && l.id === T.f.id) continue; let a = null; const end = x => { if (a === null) return; const t = { id: l.id, x0: Math.max(l.x0, a - .25), x1: Math.min(l.x1, x + .25) }; sum += t.x1 - t.x0; out.push(t); a = null; }; for (let x = l.x0; x <= l.x1; x += .1) { const y = l.y(x), hit = goal.some(g => air(x, y, g[0], g[1]) < R.breath * 1.03); if (hit) { if (a === null) a = x; } else end(x); } end(l.x1); }
    for (const t of out) if (start.f.kind === 'stone' && t.id === start.f.id && start.x > t.x0 - .1 && start.x < t.x1 + .1) return null;
    if (sum > Math.max(11, this.T.W * 1.15) || out.length > 18) return null; return { thorns: out, white: this.white.filter(l => l === T.f || l === start.f || !goal.some(g => air(l.x, l.cy, g[0], g[1]) < R.breath * 1.03)), sum };
  }
  weigh(b, r, foes) { let len = 0, turns = 0; const feet = new Set(); for (const w of r.phrases) for (let i = 0; i < w.length; i++) { const q = b.N[w[i].i]; feet.add(q.f); if (!i) continue; const p = b.N[w[i - 1].i]; len += Math.hypot(p.x - q.x, p.y - q.y); if (i > 1 && (q.x - p.x) * (p.x - b.N[w[i - 2].i].x) < 0) turns++; } let spread = 0; for (const p of foes) for (const q of foes) spread = Math.max(spread, Math.hypot(p.x - q.x, p.y - q.y)); return { len, feet: feet.size, turns, spread }; }

  movement(k, start = this.start, ms = 1500) {
    if (k === 3) return this.finale(start, ms);
    const t0 = Date.now(), cuts = k === 0 ? 3 : R.cuts, small = this.T.W < 9; let best = null, tried = 0, solved = 0, failed = 0, lean = 0, far = null;
    const good = [9, 9.6, 12.6][k];
    while (Date.now() - t0 < ms && tried < 400) {
      tried++; let thorns = [], white = this.white, first = [], plan = null;
      if (k === 2 && tried < 300 && (best || Date.now() - t0 < ms * .5)) {   // somewhere only blood can reach; if this place will not have it, an ordinary knot will do
        if (!far) { const w0 = this.web([...this.rules.stone, ...this.white], start.f), one = new Map(); for (const p of this.stands(start, w0, small ? 2.5 : 3.2)) if (p.f.len < 5.5) { const g = this.siege(p, start); if (g && (!one.has(p.f) || this.rnd() < .5)) one.set(p.f, { T: p, ...g }); } far = [...one.values()].sort((a, b) => a.sum - b.sum).slice(0, 9); if (!far.length) { tried = 300; continue; } }
        const { T, ...sg } = this.pick(far); thorns = sg.thorns; white = sg.white;
        const F = [...this.rules.feet(thorns), ...white], w = this.web(F, F.find(l => l.id === start.f.id && l.kind === start.f.kind && start.x >= l.x0 - .05 && start.x <= l.x1 + .05) || start.f); if (w.feet.has(T.f)) continue; const goal = w.N.filter(n => n.f === T.f || (T.f.kind === 'stone' && n.f.id === T.f.id)), ways = [];
        for (const a of this.shore(w, start)) for (let d = 0; d < 4; d++) { const b = this.rules.bleed(a.x, a.y, ...DIRS[d]); if (goal.some(g => air(b.x, b.y, g.x, g.y) <= B()) && [...w.in].some(i => air(w.N[i].x, w.N[i].y, b.x, b.y) <= B())) ways.push(a); }
        if (!ways.length) continue; first = [this.pick(ways), T]; if (Math.hypot(first[0].x - T.x, first[0].y - T.y) < 1.5) continue; plan = w;
      }
      const w = plan || this.home([...this.rules.stone, ...white], start.f); let S = this.stands(start, w, k === 0 ? 2 : 1.8); if (S.length < 3) S = this.stands(start, w, 1.2); if (S.length < 2) { if (plan) { far = far.filter(q => q.T !== first[1]); if (!far.length) tried = 300; } else if (++lean > 30) break; continue; }
      const want = k === 0 ? 3 : k === 1 ? 4 : this.rnd() < .5 ? 5 : 4, P = this.spaced(S, want, 1.7, first) || this.spaced(S, want - 1, 1.4, first) || this.spaced(S, Math.max(2, first.length), 1.1, first); if (!P) continue;
      const foes = P.map((p, i) => this.foe(p, { shield: k === 1 ? i === 0 || this.rnd() < .2 : k === 2 ? i > 1 && this.rnd() < .35 : false }));
      if (!this.look2(foes, start)) continue;
      const b = this.rules.board(white, foes, start, thorns), r = this.rules.solve(b, { max: k === 0 ? 1 : 4, cuts, budget: 1.5e6 }); if (!r.solved) continue; solved++;
      const m = this.weigh(b, r, foes), trap = r.stats.ends ? r.stats.seen / r.stats.ends : 0, safe = r.stats.safe.size, tense = 1 - Math.abs(trap - .55) * 1.8; let sc, need = false;
      if (k === 0) sc = m.feet * .9 + Math.min(m.spread, 9) * .4 - Math.abs(m.len - 11) * .14 - m.turns * .3 + foes.length;
      else { sc = (r.par === 2 ? 3 : r.par === 3 ? 2.6 : 1) + 3.2 * tense + (safe >= 3 ? 1 : safe - 2) + Math.min(m.feet, 7) * .18 + Math.min(m.spread, 9) * .1 + foes.length * .25; if (k === 2 && thorns.length && sc + 4 > (best ? best.score : 0)) { const dry = this.rules.solve(b, { max: 4, blooms: false, cuts }); need = !dry.solved && !dry.gave; if (need) sc += 4; } }
      if (best && sc + .5 <= best.score) continue; const lv = { score: sc, foes, white, thorns, start, cuts, par: r.par, trap, safe, need, m, hint: this.rules.lines(b, r) }, ok = this.prove(lv); if (!ok) { failed++; continue; } lv.score += ok.firm * .5; lv.par = ok.par; lv.firm = ok.firm; if (!best || lv.score > best.score) best = lv;
      if (best.score > good && tried > 12) break;
    }
    if (!best) best = this.fallback(start); return Object.assign(best, { tried, solved, failed, ms: Date.now() - t0, k, cuts });
  }
  // nothing clever fits: one saint, somewhere she can certainly reach
  fallback(start) {
    const done = (foes, r, b) => ({ score: 0, foes, white: this.white, thorns: [], start, par: 1, m: {}, trap: 0, safe: 0, hint: r ? this.rules.lines(b, r) : [] });
    for (let gap = 2; gap >= .8; gap -= .4) { const w = this.home([...this.rules.stone, ...this.white], start.f); for (const p of this.stands(start, w, gap)) for (const face of [-1, 1]) { const foes = [this.foe(p, { face })]; if (this.rules.sees(foes[0], start.x, start.y)) continue; const b = this.rules.board(this.white, foes, start), r = this.rules.solve(b, { max: 1 }); if (r.solved) return done(foes, r, b); } }
    const x = clamp(start.x + (start.x > 0 ? -2.4 : 2.4), -this.T.W / 2 + 1, this.T.W / 2 - 1), l = this.rules.lily(x, clamp(start.y, .6, 7.5), true); this.white.push(l); const foes = [this.foe({ x, y: l.cy, f: l }, { face: x > start.x ? 1 : -1 })], b = this.rules.board(this.white, foes, start), r = this.rules.solve(b, { max: 1 }); return done(foes, r.solved ? r : null, b);
  }

  // The Regard: a great eye in the roundest thing here. Three cuts. It looks somewhere new after each, and there is always a place it cannot see.
  eye(face, tilt) { const h = this.hero; return { boss: true, x: h.x, y: h.y, r: h.r, face, tilt, half: .6, range: 14, shield: false }; }
  finale(start, ms) {
    const t0 = Date.now(), h = this.hero; let best = null, tried = 0, failed = 0; const looks = [[1, -.95], [-1, -.95], [1, -.3], [-1, -.3], [1, -1.5708], [1, .45], [-1, .45]], F = [...this.rules.stone, ...this.white];
    while (tried < 120 && Date.now() - t0 < ms) {
      tried++; const w = this.home(F, start.f), S = this.stands(start, w).filter(p => Math.hypot(p.x - h.x, p.y + .6 - h.y) > h.r + 1), P = (tried < 80 && this.spaced(S, 2, 2)) || this.spaced(S, 1, 1) || [], guards = P.map((p, i) => this.foe(p, { shield: i === 1 })); if (!this.look2(guards, start)) continue;
      const order = looks.slice().sort(() => this.rnd() - .5).slice(0, 4); if (this.rules.sees(this.eye(...order[0]), start.x, start.y)) continue; let ok = true, sc = 0, at = start, hint = [], alive = guards.slice();
      for (let i = 0; i < 3 && ok; i++) { // from here, through the eye (and a guard if one is near), to somewhere the next look misses
        const foes = [this.eye(1, 0), ...alive], b = this.rules.board(this.white, foes, at), run = this.through(b, n => i === 2 || (!this.rules.sees(this.eye(...order[i + 1]), n.x, n.y) )); if (!run) { ok = false; break; }
        const share = run.safe / run.all; sc += share < .1 ? .2 : 1 - Math.abs(share - .4); at = { x: run.end.x, y: run.end.y, f: run.end.f }; hint.push(run.line); const last = foes[run.last]; alive = alive.filter((_, q) => !run.cut.has(q + 1)).map(e => ({ ...e, face: last.x > e.x ? 1 : -1 }));
      }
      if (ok) { const s = sc + guards.length * .35 + (guards.length - alive.length) * .2; if (!best || s > best.score) { const lv = { score: s, foes: [this.eye(...order[0]), ...guards], looks: order, white: this.white, thorns: [], start, cuts: R.cuts, par: 3, m: {}, trap: 0, safe: 0, hint }, ok = this.prove(lv); if (ok) best = lv; else failed++; } if (best && tried > 20) break; }
    }
    if (!best) best = { score: 0, foes: [this.eye(1, -1.5708)], looks: [[1, -1.5708], [1, .45], [1, -1.5708], [-1, .45]], white: this.white, thorns: [], start, par: 3, m: {}, trap: 0, safe: 0, weak: true, hint: [] }; return Object.assign(best, { k: 3, tried, failed, ms: Date.now() - t0, cuts: R.cuts });
  }
  // shortest way through foe 0 that ends out of sight of the others still standing
  through(b, okEnd, last = false) {
    const { N, foes, vis } = b, n = foes.length, key = (i, m, l) => (i * 8 + m) * 4 + l, face = foes.map(e => [...foes.map(o => o.x > e.x ? 1 : -1), e.face]), s0 = { i: b.start, m: 0, l: n, from: null }, seen = new Set([key(b.start, 0, n)]), q = [s0]; let all = 0, safe = 0, end = null; const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
    for (let h = 0; h < q.length; h++) { const c = q[h], a = N[c.i]; for (const list of [a.nx, a.fly]) for (const e of list) { if (e.bad || N[e.to].on >= 0) continue; let m = c.m, l = c.l, ok = true; for (const [x, , side, graze] of e.cuts) if (!(m >> x & 1)) { if (graze || (side && side === -face[x][l])) { ok = false; break; } if (bits(m) < R.cuts) { m |= 1 << x; l = x; } } if (!ok) continue; const k = key(e.to, m, l); if (seen.has(k)) continue; seen.add(k); q.push({ i: e.to, m, l, from: c, edge: e }); } }
    for (const c of q) { if (!(c.m & 1)) continue; all++; let ex = !okEnd(N[c.i]); for (let e = 1; e < n && !ex && !last; e++) if (!(c.m >> e & 1) && vis[e][face[e][c.l] > 0 ? 1 : 0][c.i]) ex = true; if (ex && !b.veil[c.i]) continue; safe++; if (!end || bits(c.m) > bits(end.m)) end = c; }
    if (!end) return null; const w = []; for (let x = end; x; x = x.from) w.unshift(x); const line = this.rules.trace(b, w), cut = new Set(), steps = w.map(x => ({ i: x.i, edge: x.edge, got: new Set(foes.map((_, e) => e).filter(e => x.m >> e & 1)) })); for (let e = 0; e < n; e++) if (end.m >> e & 1) cut.add(e); return { end: N[end.i], line, steps, cut, last: end.l, all, safe };
  }
}
