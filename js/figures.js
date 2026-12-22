// Things that live on the contours. Everything else stays dark.
// Drawn into a small canvas whose red, green and blue mean "pearl", "main colour" and "accent"; the engine tints and lights them.
import { Contours } from './contours.js';

const TAU = Math.PI * 2, R = Math.random, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const KIND = { 8: 'serpent', 9: 'ghosts', 10: 'ivy', 11: 'strider', 12: 'shoal', 13: 'struck', 14: 'codered', 18: 'opus', 19: 'pillars', 20: 'overgrowth', 21: 'rosettes', 22: 'cascade', 23: 'drafting', 25: 'ascent' };

export class Figures {
  constructor(w, s) {
    this.k = w / s.mw; this.c = document.createElement('canvas'); this.c.width = w; this.c.height = Math.round(s.mh * this.k); this.x = this.c.getContext('2d'); this.s = s;
    this.live = {}; this.sparks = []; this.waves = []; this.swell = -1; this.t = 0; this.blobs = new Float32Array(64); this.blobv = new Float32Array(64); this.remap();
  }
  remap() { this.K = new Contours(this.s); this.live = {}; this.sparks = []; this.waves = []; const h = Float32Array.from(this.K.H).sort(); this.h0 = h[(h.length * .3) | 0]; this.h1 = h[(h.length * .97) | 0]; }
  get empty() { return !this.K.all.length; }
  // m: what the music is doing. on: { sceneId: weight }
  step(dt, m, o, on) {
    const { x, c, k } = this; this.t += dt; this.m = m; this.o = o; this.grown = false; if (this.grow && !on[18] && !on[20]) this.grow = null; this.dt = dt; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); this.blobs.fill(0); this.bn = 0; if (this.empty) return;
    this.hit = this.hits !== undefined && m.hits !== this.hits; this.snap = this.snaps !== undefined && m.snaps !== this.snaps; this.hits = m.hits; this.snaps = m.snaps;
    x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = x.lineJoin = 'round';
    for (const id in KIND) { const w = on[id] || 0; if (!w) { delete this.live[id]; continue; } const L = this.live[id] ||= []; x.globalAlpha = this.w = w; this[KIND[id]](L, dt, m, w); }
    this.scare = null; this.runSparks(dt); for (const v of this.waves) v.a += dt; this.waves = this.waves.filter(v => v.a < v.life);
  }
  col(r, g, b) { return `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`; }
  crowd(a, b, c) { const h = this.o.hush; return h > .85 ? a : h > .45 ? b : c; }  // darker means fewer
  rest() { return .4 + this.o.hush * (2 + R() * 5); }                                  // and longer gaps between them
  pace() { const m = this.m; return .35 + 1.25 * m.level + .9 * m.kick; }

  // ---- light running along a line from a touch, jumping to the next line at its end
  spark(x, y, amp = 1, hue = 0, n = 2, r = 40) { const e = this.K.near(x, y, r); if (e) for (let s = 0; s < n; s++) this.run(e.c, e.i, s % 2 ? 1 : -1, amp, hue); }
  run(c, i, d, amp, hue, v = 70 + R() * 70) { if (this.sparks.length < 90) this.sparks.push({ c, i, d, amp, hue, v, a: 0, life: .7 + amp * 1.5, w: this.w, tail: [] }); }
  runSparks(dt) {
    const { x, K } = this;
    for (const s of this.sparks) {
      s.a += dt; let go = s.v * dt * (.6 + .8 * this.m.level + this.m.kick); const e = 1 - s.a / s.life;
      while (go > 0 && !s.dead) { const q = K.all[s.c], n = q.len, st = Math.min(1.5, go); go -= st; s.i += st * s.d; if (q.closed) s.i = ((s.i % n) + n) % n; else if (s.i < 0 || s.i > n - 1) { const p = q.P[s.d > 0 ? n - 1 : 0], z = K.near(p[0], p[1], 16, ci => ci !== s.c && K.all[ci].kind === 'curve'); if (z) { s.c = z.c; s.i = z.i; s.d = z.i < K.all[z.c].len / 2 ? 1 : -1; } else s.dead = 1; continue; } s.tail.push(K.all[s.c].P[s.i | 0]); }
      const max = 14 + 34 * s.amp; if (s.tail.length > max) s.tail.splice(0, s.tail.length - max); if (e <= 0) s.dead = 1; if (s.dead && s.tail.length) s.tail.splice(0, 3);
      const T = s.tail, h = s.hue; for (let i = 3; i < T.length; i += 3) { const f = i / T.length, a = f * f * (s.dead ? .6 : ss(0, .4, e)) * s.amp; if (Math.hypot(T[i][0] - T[i - 3][0], T[i][1] - T[i - 3][1]) > 18) continue; x.globalAlpha = cl(a) * s.w; x.strokeStyle = this.col(f * f * .9, h < .5 ? .8 : .15, h < .5 ? .1 : 1); x.lineWidth = .5 + 1.5 * f * (.5 + s.amp * .5); x.beginPath(); x.moveTo(T[i - 3][0], T[i - 3][1]); x.lineTo(T[i][0], T[i][1]); x.stroke(); }
    } this.sparks = this.sparks.filter(s => !s.dead || s.tail.length > 3); x.globalAlpha = this.w || 1;
  }
  wave(x, y, hue = 0, life = 4, amp = 1) { this.waves.push({ x, y, hue, a: 0, life, amp }); if (this.waves.length > 6) this.waves.shift(); }

  // ---- a snake: the body goes exactly where the head went, so it pours along ledges and winds round columns
  serpent(L, dt, m, w) {
    const { x, K } = this, sc = cl(this.o.scale, .4, 2.2);
    while (L.length < this.crowd(1, 2, 3)) L.push({ wait: L.length * 3.2 + (L.length ? R() * 2 : 0) });
    L.length = Math.min(L.length, 3);
    for (const s of L) {
      if (s.wait > 0) { s.wait -= dt * (1 + m.level); continue; }
      if (!s.J) { s.r = (3.4 + R() * 2.1) * sc; s.len = s.r * (34 + R() * 12); s.J = K.journey({ wind: 1.7, legs: 5 + (R() * 4 | 0), slither: s.r * 1.55, wave: s.r * 10.5, r: s.r, max: 1500 }); if (!s.J) { s.wait = 1; continue; } s.h = 0; s.pulse = []; s.acc = R(); s.tongue = 1; s.sh = R() * 9; }
      s.v = (s.v || 0) + ((26 + 6 * sc) * this.pace() * 1.25 - (s.v || 0)) * Math.min(1, dt * 5); s.h += s.v * dt; const J = s.J, N = J.length; if (s.h - s.len > N) { s.J = null; s.wait = this.rest(); continue; }
      if (this.hit) { s.pulse.push(0); const p = J[Math.min(N - 1, s.h | 0)]; if (s.h < N) this.spark(p[0], p[1], .35 + .4 * m.bass, s.acc, 2, 26); } for (let i = 0; i < s.pulse.length; i++) s.pulse[i] += dt * 150; s.pulse = s.pulse.filter(p => p < s.len + 20); if (this.snap || R() < dt * .5) s.tongue = 0; s.tongue += dt * 2.6;
      const wid = d => { const t = d / s.len; let b = 0; for (const p of s.pulse) b += Math.exp(-(((d - p) / (s.r * 3)) ** 2)); return [s.r * (t < .06 ? .62 + t * 6.3 : 1) * Math.pow(1 - t, .62) * (1 + .5 * Math.min(1, b)), Math.min(1, b)]; };
      const st = 2.2; for (let d = s.len - 1; d > s.r * .8; d -= st) {
        const i = s.h - d; if (i < 0 || i >= N - 1) continue; const p = J[i | 0], q = J[Math.min(N - 1, (i + st + 1) | 0)], v = Math.min(p[2], q[2]); if (v < .04) continue; const [rr, b] = wid(d), f = 1 - d / s.len, end = ss(0, 10, i) * ss(0, 10, N - i);
        x.globalAlpha = w * v * (.35 + .65 * end); x.lineWidth = rr * 2; x.strokeStyle = this.col(.16 + .75 * b + .25 * f * f, (.30 + .55 * f) * (1 - s.acc * .6), .06 + s.acc * .6 * f); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke();
      }
      const gap = s.r * 2.5; for (let d = s.len * .97 - (s.len * .97 % gap); d > s.r * 3; d -= gap) { // saddles down the back
        const i = s.h - d; if (i < 1 || i >= N - 3) continue; const p = J[i | 0], q = J[(i + 2) | 0]; if (p[2] < .3) continue; const [rr, b] = wid(d), a = Math.atan2(q[1] - p[1], q[0] - p[0]); x.globalAlpha = w * p[2];
        x.save(); x.translate(p[0], p[1]); x.rotate(a); x.fillStyle = '#000'; x.beginPath(); x.moveTo(-rr * .95, 0); x.lineTo(0, -rr * .74); x.lineTo(rr * .95, 0); x.lineTo(0, rr * .74); x.fill(); x.fillStyle = this.col(.8, .5, .3 + .5 * s.acc); x.globalAlpha *= .35 + .65 * Math.max(b, m.high * .8); x.beginPath(); x.arc(0, 0, rr * .24, 0, TAU); x.fill(); x.restore();
      }
      const i = s.h; if (i > 3 && i < N - 1) { const p = J[i | 0], q = J[Math.max(0, i - 5) | 0]; if (p[2] > .1) { const a = Math.atan2(p[1] - q[1], p[0] - q[0]), r = s.r * (1.22 + .15 * m.kick); x.save(); x.globalAlpha = w * p[2]; x.translate(p[0], p[1]); x.rotate(a);
        if (s.tongue < 1) { const l = Math.sin(s.tongue * Math.PI) * r * 2.4; x.strokeStyle = this.col(.5, 0, 1); x.lineWidth = r * .17; x.beginPath(); x.moveTo(r * 1.2, 0); x.lineTo(r * 1.2 + l * .65, 0); x.lineTo(r * 1.2 + l, r * .4); x.moveTo(r * 1.2 + l * .65, 0); x.lineTo(r * 1.2 + l, -r * .4); x.stroke(); }
        x.fillStyle = this.col(.62, .78 * (1 - s.acc * .5), .1 + s.acc * .5); x.beginPath(); x.moveTo(r * 1.5, 0); x.bezierCurveTo(r * 1.4, -r * .75, r * .3, -r * 1.25, -r * .7, -r * .95); x.bezierCurveTo(-r * 1.3, -r * .6, -r * 1.3, r * .6, -r * .7, r * .95); x.bezierCurveTo(r * .3, r * 1.25, r * 1.4, r * .75, r * 1.5, 0); x.fill();
        x.fillStyle = '#000'; for (const y of [-1, 1]) { x.beginPath(); x.ellipse(r * .45, y * r * .58, r * .24, r * .17, y * .4, 0, TAU); x.fill(); } x.restore(); } }
    }
  }

  // ---- ghosts: soft Gaussians that hover off the edges. The engine draws them, so they can slip behind what stands out
  ghosts(L, dt, m, w, n = this.crowd(4, 7, 10), red = 0) {
    const { K } = this, sc = cl(this.o.scale, .4, 2.2); while (L.length < n) L.push({ wait: L.length * .9 * R(), i: L.length }); if (L.length > n) for (let i = n; i < L.length; i++) L[i].leave = 1;
    for (const g of L) {
      if (g.wait > 0) { g.wait -= dt; continue; }
      if (!g.J) { if (g.leave) { g.gone = 1; continue; } g.J = K.journey({ legs: 4, slither: 12 + R() * 14, wave: 110 + R() * 90, r: 9, max: 900, jump: 130, wind: .8 }); if (!g.J) { g.wait = 1; continue; } g.h = 0; g.r = (4.2 + R() * R() * 9) * sc; g.v = 13 + R() * 14; g.hue = R(); g.z = .25 + R() * .85; g.ph = R() * 9; g.life = 9 + R() * 12; g.age = 0; const p = g.J[0]; g.x = p[0]; g.y = p[1]; g.vx = g.vy = 0; }
      g.h += g.v * dt * this.pace() * 1.3; g.age += dt * (g.leave ? 4 : 1); const N = g.J.length, p = g.J[Math.min(N - 1, g.h | 0)], t = this.t; if (g.h >= N) g.age = Math.max(g.age, g.life - 2);
      const Q = this.hand, Z = this.scare, near = Q ? Math.max(0, 1 - Math.hypot(Q.x - g.x, Q.y - g.y) / (K.w * .36)) * Q.k * (Q.held ? .85 : .5) : 0; if (Z) { const hx = g.x - Z.x, hy = g.y - Z.y, d = Math.hypot(hx, hy) || 1, k = Math.max(0, 1 - d / (K.w * .4)) * Z.k * 170; g.vx += hx / d * k; g.vy += hy / d * k; }
      const X = mix(p[0] + Math.sin(t * .7 + g.ph) * 4, Q ? Q.x + Math.cos(g.ph * 3 + t) * 22 : 0, near), Y = mix(p[1] + Math.cos(t * .53 + g.ph * 2) * 5, Q ? Q.y + Math.sin(g.ph * 3 + t) * 22 : 0, near), ax = (X - g.x) * 5 - g.vx * 3.4, ay = (Y - g.y) * 5 - g.vy * 3.4; g.vx += ax * dt; g.vy += ay * dt; g.x += g.vx * dt; g.y += g.vy * dt;
      const a = ss(0, 3, g.age) * (1 - ss(g.life - 3.5, g.life, g.age)); if (g.age > g.life) { g.J = null; g.wait = this.rest() * .6; continue; }
      if (this.bn < 16) { const i = this.bn++ * 4, A = K.w / K.h, near = p[2]; this.blobs.set([(g.x / K.w - .5) * A, g.y / K.h - .5, g.r * (1 + .5 * m.kick + .25 * m.bass + .08 * Math.sin(t * 1.7 + g.ph)) / K.h, a * w * (.45 + .4 * m.level + .5 * m.kick)], i); this.blobv.set([g.vx / K.h, g.vy / K.h, red ? 1 + g.hue * .99 : g.hue, near > .5 ? this.h0 + (this.h1 - this.h0) * g.z + .12 : -.5 + this.h0], i); }
      if (this.snap && R() < .3) this.spark(g.x, g.y, .3, g.hue, 2, 34);
    } this.live9 = L; for (let i = L.length; i--;) if (L[i].gone) L.splice(i, 1);
  }

  // ---- ivy: grows along the lines and round the columns, flowers on the beat, then lets go
  ivy(L, dt, m, w) {
    const { x, K } = this, sc = cl(this.o.scale, .4, 2.2); while (L.length < this.crowd(2, 3, 5)) L.push({ wait: L.length * 1.7 }); L.length = Math.min(L.length, 5);
    for (const s of L) {
      if (s.wait > 0) { s.wait -= dt; continue; }
      if (!s.J) { s.J = K.journey({ legs: 4, slither: 2.4, wave: 64, r: 2, max: 460, jump: 70 }); if (!s.J) { s.wait = 1; continue; } s.h = 0; s.cut = 0; s.old = 0; s.leaf = []; s.next = 6; s.side = 1; }
      const J = s.J, N = J.length; if (s.h < N) s.h += dt * 30 * this.pace(); else s.old += dt; if (s.old > 3) s.cut += dt * 60;
      while (s.next < Math.min(N - 2, s.h) - 2) { const i = s.next, p = J[i], q = J[Math.min(N - 1, i + 3)], a = Math.atan2(q[1] - p[1], q[0] - p[0]); if (p[2] > .5) s.leaf.push({ i, x: p[0], y: p[1], a: a + s.side * (.7 + R() * .6), g: 0, r: (3.6 + R() * 3.6) * sc, curl: R() < .16, ph: R() * 9, hue: R() }); s.side *= -1; s.next += (6 + R() * 7) * sc | 0 || 1; }
      if (this.hit) { const c = s.leaf.filter(l => !l.fl && !l.off && !l.curl && l.i > s.h - 150 && !s.leaf.some(q => q.fl && Math.hypot(q.x - l.x, q.y - l.y) < 26 * sc)); if (c.length) { const l = c[(R() * c.length) | 0]; l.fl = .01; l.g = Math.max(l.g, .6); } }
      const w0 = 1.7 * sc; for (let i = Math.max(0, s.cut | 0); i < Math.min(N - 3, s.h); i += 3) { if (J[i][2] < .1) continue; const f = cl((s.h - i) / 160); x.globalAlpha = w * J[i][2] * ss(0, 24, i - s.cut + 4); x.strokeStyle = this.col(.12 + .8 * (1 - ss(0, 22, s.h - i)), .55, .05); x.lineWidth = .7 + w0 * f; x.beginPath(); x.moveTo(J[i][0], J[i][1]); x.lineTo(J[i + 3][0], J[i + 3][1]); x.stroke(); }
      if (s.h < N) { const p = J[s.h | 0], q = J[Math.max(0, (s.h | 0) - 4)], a = Math.atan2(p[1] - q[1], p[0] - q[0]); x.globalAlpha = w * p[2]; x.strokeStyle = this.col(.9, .8, 0); x.lineWidth = .9; x.beginPath(); for (let k = 0; k < 20; k++) { const r = 5 * sc * (1 - k / 22), b = a - 1.6 + k * .42; x.lineTo(p[0] + Math.cos(a) * 4 + Math.cos(b) * r, p[1] + Math.sin(a) * 4 + Math.sin(b) * r); } x.stroke(); }
      for (const l of s.leaf) {
        if (!l.off) { l.g += (1 - l.g) * dt * (1.1 + 2 * m.kick); if (s.cut > l.i) { l.off = .01; l.vx = 0; l.vy = 0; } } else { l.off += dt; const X = cl(l.x, 1, K.w - 2), Y = cl(l.y, 1, K.h - 2); l.vx += (Math.sin(l.off * 3 + l.ph) * 22 - K.at(K.gx, X, Y) * 260 - l.vx * 1.5) * dt; l.vy += (26 - l.vy) * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.a += dt * Math.sin(l.off * 2.3 + l.ph) * 2; }
        const o = l.off ? 1 - ss(1, 4.5, l.off) : 1; if (o <= 0) continue; const r = l.r * l.g, a = l.a + .12 * Math.sin(this.t * 1.6 + l.ph) * (1 + 2 * m.mid); x.save(); x.globalAlpha = w * o; x.translate(l.x, l.y); x.rotate(a);
        if (l.curl && !l.fl) { x.strokeStyle = this.col(.3, .7, .1); x.lineWidth = .7; x.beginPath(); for (let k = 0; k < 24; k++) { const f = k / 24, q = r * 1.5 * (1 - f), b = k * .4; x.lineTo(r * 1.4 - Math.cos(b) * q, Math.sin(b) * q); } x.stroke(); }
        else { x.fillStyle = this.col(.10, .42 + .3 * l.hue, .04); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * .5, -r * .85, r * 1.3, -r * .55, r * 1.9, 0); x.bezierCurveTo(r * 1.3, r * .55, r * .5, r * .85, 0, 0); x.fill(); x.strokeStyle = '#000'; x.lineWidth = .5; x.beginPath(); x.moveTo(r * .2, 0); x.lineTo(r * 1.6, 0); x.stroke(); }
        if (l.fl) { l.fl = Math.min(1, l.fl + dt * 1.9); const f = 1 - (1 - l.fl) ** 3, b = (2.6 + l.hue * 2) * sc * f * (1 + .22 * m.kick); x.rotate(l.ph); for (let k = 0; k < 5; k++) { x.rotate(TAU / 5); x.fillStyle = this.col(.32, .08, 1); x.beginPath(); x.ellipse(b * .85, 0, b * .72, b * .46, 0, 0, TAU); x.fill(); } x.fillStyle = this.col(1, .5, 0); x.beginPath(); x.arc(0, 0, b * .34, 0, TAU); x.fill(); }
        x.restore();
      }
      if (s.cut > N + 90) { s.J = null; s.wait = this.rest() * .5; }
    }
  }

  // ---- striders: long legs, and every foot has to find a ledge
  strider(L, dt, m, w) {
    const { x, K } = this, sc = cl(this.o.scale, .4, 2.2); while (L.length < this.crowd(1, 2, 4)) L.push({ wait: L.length * 2.5 }); L.length = Math.min(L.length, 4);
    for (const s of L) {
      if (s.wait > 0) { s.wait -= dt; continue; }
      if (!s.J) { s.J = K.journey({ legs: 6, slither: 3, wave: 150, r: 3, max: 520, jump: 120, wind: 0 }); if (!s.J) { s.wait = 1; continue; } s.R = (25 + R() * 17) * sc; s.h = 2; s.age = 0; s.hue = R(); s.ph = R() * 9; s.g = 0; s.b = [s.J[0][0], s.J[0][1] - 5]; s.a = 0; s.legs = [0, 1, 2, 3, 4, 5].map(i => ({ q: (i % 2 ? 1 : -1) * (.55 + (i >> 1) * .95), u: 1, x: s.b[0], y: s.b[1], fx: s.b[0], fy: s.b[1], tx: s.b[0], ty: s.b[1], n: 0 })); s.legs.forEach((l, i) => { l.grp = (i + (i >> 1)) % 2; }); }
      const N = s.J.length; s.age += dt; if (s.h < N - 1) s.h += dt * 17 * this.pace(); else s.out = (s.out || 0) + dt; const p = s.J[Math.min(N - 1, s.h | 0)], q = s.J[Math.min(N - 1, (s.h | 0) + 8)], e = ss(0, 1.8, s.age) * (1 - ss(1, 3, s.out || 0)), rr = s.R * (.25 + .75 * e);
      if (e <= 0 && s.out) { s.J = null; s.out = 0; s.wait = this.rest(); continue; }
      if (s.h < N - 9) s.a += wrap(Math.atan2(q[1] - p[1], q[0] - p[0]) - s.a) * Math.min(1, dt * 2); s.b[0] += (p[0] - s.b[0]) * Math.min(1, dt * 4); s.b[1] += (p[1] - rr * .16 * (1 + Math.sin(this.t * 2.1 + s.ph) * .3) + rr * .22 * m.kick - s.b[1]) * Math.min(1, dt * 7);
      if (this.hit) s.g = 1 - s.g; const [bx, by] = s.b; let up = 0; for (const l of s.legs) up += l.u < 1;
      for (const l of s.legs) {
        const A = s.a + l.q, hx = bx + Math.cos(A) * rr, hy = by + Math.sin(A) * rr, off = Math.hypot(hx - l.x, hy - l.y), far = Math.hypot(l.x - bx, l.y - by);
        if (l.u >= 1 && ((far > rr * 1.55 && up < 4) || (this.hit && l.grp === s.g && off > rr * .22) || (off > rr * .8 && up < 2))) { const z = K.near(hx, hy, rr * .75, (c, i, P) => K.all[c].kind === 'curve' && Math.hypot(P[0] - bx, P[1] - by) > rr * .45); l.fx = l.x; l.fy = l.y; l.tx = z ? z.x : hx; l.ty = z ? z.y : hy; l.on = !!z; l.u = 0; up++; }
        if (l.u < 1) { l.u = Math.min(1, l.u + dt * (3.6 + 3 * m.level)); const f = ss(0, 1, l.u); l.x = l.fx + (l.tx - l.fx) * f; l.y = l.fy + (l.ty - l.fy) * f - Math.sin(f * Math.PI) * rr * .3; if (l.u >= 1 && l.on && e > .8) { l.n = 1; this.spark(l.x, l.y, .32 + .4 * m.bass, s.hue, 2, 6); } } l.n = Math.max(0, l.n - dt * 1.6);
        const dx = l.x - bx, dy = l.y - by, d = Math.hypot(dx, dy) || 1, seg = Math.max(d * .515, rr * .82), kx = bx + dx * .46, ky = by + dy * .46, hgt = Math.sqrt(Math.max(0, seg * seg - (d / 2) ** 2)), sgn = dx >= 0 ? 1 : -1, nx = dy / d * sgn, ny = -dx / d * sgn, X = kx + nx * hgt, Y = ky + ny * hgt; // knees up
        x.globalAlpha = w * e; x.strokeStyle = this.col(.3 + .4 * l.n, .75 - s.hue * .4, s.hue * .7); x.lineWidth = 1.5 * Math.sqrt(sc); x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo((bx + X) / 2 + nx * 2, (by + Y) / 2 + ny * 2, X, Y); x.stroke(); x.lineWidth = 1 * Math.sqrt(sc); x.beginPath(); x.moveTo(X, Y); x.lineTo(l.x, l.y); x.stroke();
        x.fillStyle = this.col(1, .7, .3); x.beginPath(); x.arc(X, Y, .8 * sc, 0, TAU); x.fill(); x.beginPath(); x.arc(l.x, l.y, (.8 + 1.8 * l.n) * sc, 0, TAU); x.fill();
      }
      x.save(); x.globalAlpha = w * e; x.translate(bx, by); x.rotate(Math.cos(s.a) < 0 ? s.a + Math.PI : s.a); const f = Math.cos(s.a) < 0 ? -1 : 1, r = rr * .17 * (1 + .25 * m.kick); x.fillStyle = this.col(.35 + .5 * m.bass, .7 - s.hue * .3, .1 + s.hue * .7); x.beginPath(); x.ellipse(-f * r * .9, -r * .1, r * 1.55, r, f * .15, 0, TAU); x.fill(); x.beginPath(); x.arc(f * r * 1.05, -r * .1, r * .66, 0, TAU); x.fill();
      x.fillStyle = '#000'; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(-f * r * (.1 + k * .75), -r * .1, r * (.3 - k * .06), 0, TAU); x.fill(); } x.fillStyle = this.col(1, .9, .4); x.beginPath(); x.arc(f * r * 1.3, -r * .25, r * .2, 0, TAU); x.fill(); x.restore();
    }
  }

  // ---- a shoal that parts round whatever sticks out, and swims behind the tallest of it
  shoal(L, dt, m, w) {
    const { x, K } = this, sc = cl(this.o.scale, .4, 2.2), S = L.S ||= { wait: 0 }, n = this.crowd(24, 44, 70); if (S.wait > 0) { S.wait -= dt; return; }
    if (!S.J) { S.J = K.journey({ legs: 7, slither: 14, wave: 190, r: 8, max: 1000, jump: 150, wind: .5 }); if (!S.J) { S.wait = 1; return; } S.h = 0; S.t = 0; L.length = 0; const [a, b] = S.J[0]; for (let i = 0; i < n; i++) L.push({ x: a + (R() - .5) * 8, y: b + (R() - .5) * 8, vx: R() - .5, vy: R() - .5, born: i * .09, z: this.h0 + (this.h1 - this.h0) * (.2 + R()), l: (4.2 + R() * 3.4) * sc, hue: R() < .16 ? 1 : 0, ph: R() * 9, a: 0 }); }
    const J = S.J, N = J.length; S.t += dt; S.h += dt * 34 * this.pace(); const lead = J[Math.min(N - 1, S.h | 0)], end = S.h > N; if (S.h > N + 260) { S.J = null; S.wait = this.rest(); return; }
    let live = 0; for (const f of L) {
      if (S.t < f.born || f.gone) continue; live++; let ax = 0, ay = 0, cx = 0, cy = 0, ux = 0, uy = 0, c = 0;
      for (const g of L) { if (g === f || S.t < g.born || g.gone) continue; const dx = g.x - f.x, dy = g.y - f.y, d = dx * dx + dy * dy; if (d > 1100) continue; c++; cx += dx; cy += dy; ux += g.vx; uy += g.vy; if (d < 90 * sc) { const q = 1 - d / (90 * sc); ax -= dx * q * 9; ay -= dy * q * 9; } }
      if (c) { ax += cx / c * .9 + (ux / c - f.vx) * 1.6; ay += cy / c * .9 + (uy / c - f.vy) * 1.6; }
      const tx = lead[0] - f.x, ty = lead[1] - f.y, td = Math.hypot(tx, ty) || 1; ax += tx / td * Math.min(td, 70) * 1.3; ay += ty / td * Math.min(td, 70) * 1.3; const Q = this.hand, Z = this.scare; f.fear = (f.fear || 0) * Math.exp(-dt * 1.4);
      if (Q) { const hx = f.x - Q.x, hy = f.y - Q.y, d = Math.hypot(hx, hy) || 1, far = K.w * (Q.held ? .34 : .17); if (d < far) { const k = (1 - d / far) ** 1.4 * Q.k; if (Q.held) { ax -= (hx / d * 300 + hy / d * 260) * k; ay -= (hy / d * 300 - hx / d * 260) * k; } else { ax += hx / d * k * 1100; ay += hy / d * k * 1100; f.fear = Math.max(f.fear, k); } } }
      if (Z) { const hx = f.x - Z.x, hy = f.y - Z.y, d = Math.hypot(hx, hy) || 1, k = Math.max(0, 1 - d / (K.w * .42)) * Z.k; f.vx += hx / d * k * 190; f.vy += hy / d * k * 190; f.fear = Math.max(f.fear, k); }
      if (this.hit) { const k = 46 * (.5 + m.bass); f.vx += (-tx / td + (R() - .5) * 1.6) * k; f.vy += (-ty / td + (R() - .5) * 1.6) * k; }
      const X = cl(f.x + f.vx * .22, 1, K.w - 2), Y = cl(f.y + f.vy * .22, 1, K.h - 2), gx = K.at(K.gx, X, Y), gy = K.at(K.gy, X, Y), g = Math.hypot(gx, gy); if (g > .015 && K.at(K.H, X, Y) > f.z - .15) { const side = f.vx * -gy + f.vy * gx >= 0 ? 1 : -1, k = Math.min(1, g * 12); ax += (-gy / g * side * 150 - gx / g * 90) * k; ay += (gx / g * side * 150 - gy / g * 90) * k; } // turn along the edge
      f.vx += ax * dt; f.vy += ay * dt; const v = Math.hypot(f.vx, f.vy) || 1, top = (44 + 30 * m.level + 60 * m.kick) * (.8 + .4 * Math.sin(f.ph) ** 2) * (1 + 2.2 * f.fear), k = v > top ? top / v : v < 16 ? 16 / v : 1; f.vx *= k; f.vy *= k; f.x += f.vx * dt; f.y += f.vy * dt; f.a += wrap(Math.atan2(f.vy, f.vx) - f.a) * Math.min(1, dt * 9); if (end && td < 9) f.gone = 1;
      if (!K.lit(f.x, f.y)) continue; const hid = K.at(K.H, f.x, f.y) > f.z ? .0 : 1; f.o = (f.o || 0) + (hid * ss(0, .8, S.t - f.born) - (f.o || 0)) * Math.min(1, dt * 14); if (f.o < .02) continue;
      const l = f.l, sw = Math.sin(this.t * (7 + v * .09) + f.ph) * .5; x.save(); x.globalAlpha = w * f.o; x.translate(f.x, f.y); x.rotate(f.a); x.fillStyle = this.col(.42 + .4 * m.kick, f.hue ? .12 : .62, f.hue ? 1 : .05); x.beginPath(); x.moveTo(l, 0); x.quadraticCurveTo(l * .2, -l * .52, -l * .8, sw * l * .25); x.quadraticCurveTo(l * .2, l * .52, l, 0); x.fill(); x.globalAlpha *= .75; x.beginPath(); x.moveTo(-l * .65, sw * l * .2); x.lineTo(-l * 1.5, sw * l - l * .42); x.quadraticCurveTo(-l * 1.15, sw * l * .7, -l * 1.5, sw * l + l * .42); x.fill(); x.fillStyle = '#000'; x.globalAlpha = w * f.o; x.beginPath(); x.arc(l * .55, -l * .1, l * .12, 0, TAU); x.fill(); x.restore();
    } if (!live && S.t > 8) { S.J = null; S.wait = this.rest(); }
  }

  // ---- struck: nothing at all until a note lands, then the building rings
  struck(L, dt, m) {
    const { K } = this; L.p ||= [K.w / 2, K.h / 2]; if (this.hit) { const c = K.pick(50), p = c.P[(R() * c.len) | 0]; L.p = p; const h = R() < .3 ? 1 : 0; this.wave(p[0], p[1], h, 3.6, .55 + .6 * m.bass); for (let k = 0; k < 6; k++) { const a = R() * TAU, r = R() * 60; this.spark(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, .7 + .5 * R(), h, 2, 60); } }
    if (this.snap) for (let k = 0; k < 3; k++) { const c = K.pick(16), p = c.P[(R() * c.len) | 0]; this.spark(p[0], p[1], .4, R(), 1); }
    if (R() < dt * m.mid * 5) { const c = K.pick(40), p = c.P[(R() * c.len) | 0]; this.spark(p[0], p[1], .5 + m.mid * .6, .2, 1); }
  }

  // ---- Code Red: chords gather ghosts, bells strike the ledges, the live rain runs along them
  codered(L, dt, m, w) {
    const { K } = this, C = m.code; this.ghosts(L, dt, m, w, C ? cl((C.chord.length || 3) + 2, 3, 8) : 5, 1);
    for (const e of C?.take() || []) {
      if (e.t === 'b') { const c = K.pick(40), p = c.P[(R() * c.len) | 0], h = e.low ? 1 : 0; this.wave(p[0], p[1], h, e.low ? 7 : 5, e.low ? 1.3 : 1); for (let k = 0; k < 5; k++) { const a = R() * TAU, r = R() * 70; this.spark(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, .8, h, 2, 60); } }
      else if (e.t === 'g') { const c = K.pick(16), p = c.P[(R() * c.len) | 0]; this.spark(p[0], p[1], .38, R() < C.ground ? 1 : 0, 1); }
      else if (e.t === 's') this.swell = 0;
    }
  }
}
