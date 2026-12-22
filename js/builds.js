// Procedural pieces that take the scanned structure as their drawing: what stands gets built and falls, what closes blooms, what lies flat carries, what is blank gets a skin.
import { Figures } from './figures.js';
import { Structure } from './structure.js';

const TAU = Math.PI * 2, R = Math.random, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, any = a => a[(R() * a.length) | 0];
const F = Figures.prototype;
Object.defineProperty(F, 'Z', { get() { if (this._zk !== this.K) { this._zk = this.K; this._z = new Structure(this.K, this.s); this.grow = null; this.geoNew = true; } return this._z; } });

// ---- pillars: every upright is a building site. It goes up storey by storey, sways, and comes down
F.pillars = function (L, dt, m, w, plan) {
  const Z = this.Z, sc = cl(this.o.scale, .5, 2); L.B ||= []; const want = plan?.n ?? this.crowd(2, 4, 7);
  if (L.length < want && (L.wait = (L.wait || 0) - dt) <= 0 && Z.towers.length) {
    const busy = T => L.some(t => { const a = t.T, x = Math.min(a.r[a.n >> 1], T.r[T.n >> 1]) - Math.max(a.l[a.n >> 1], T.l[T.n >> 1]); return a === T || (x > 2 && Math.min(a.y1, T.y1) > Math.max(a.y0, T.y0)); }), free = Z.towers.filter(T => !busy(T)); let T = free.length && (plan || R() < .8 || !L.length) ? (R() < .6 ? free[0] : any(free)) : null; if (!T) { const e = Z.echo(any(Z.towers)); if (e && e.n > 45 && !busy(e) && !Z.towers.some(t => Math.min(t.r[t.n >> 1], e.r[e.n >> 1]) - Math.max(t.l[t.n >> 1], e.l[e.n >> 1]) > 2 && Math.min(t.y1, e.y1) > Math.max(t.y0, e.y0))) T = e; }
    if (T) { const sh = (5 + R() * 4.5) * sc, n = Math.max(3, Math.round(T.n / sh)); L.push({ T, n, sh: T.n / n, g: 0, v: 0, to: 1.5, st: 'rise', a: 0, style: (R() * 5) | 0, hue: R(), lit: new Float32Array(n + 1), seed: R() * 99 }); } L.wait = plan ? .5 : .7 + this.o.hush * 1.5 * R();
  }
  for (const t of L) {
    t.a += dt; const T = t.T; if (t.st === 'rise') { t.to += dt * (.5 + 2 * m.level) * this.o.build; if (this.hit) t.to += (1.5 + t.n * .09 * (.5 + m.bass)) * this.o.build; t.to = Math.min(t.to, t.n); t.v += ((t.to - t.g) * 46 - t.v * 8) * dt; const was = t.g | 0; t.g = cl(t.g + t.v * dt, 0, t.n); for (let i = was; i < (t.g | 0); i++) t.lit[i] = 1; if (t.g > t.n - .3 && t.to >= t.n) { t.st = 'hold'; t.a = 0; const p = [(T.l[0] + T.r[0]) / 2, T.y0]; this.spark(p[0], p[1], .8, t.hue, 2, 30); } }
    else if (t.st === 'hold' && !plan?.stand) { const long = 3 + (t.seed % 4); if ((t.a > long && this.hit) || t.a > long + 4 || plan?.crash) this.crash(L, t); }
    else if (t.st === 'hold' && plan?.crash) this.crash(L, t); if (plan?.crash && t.st === 'rise' && t.g > 2) this.crash(L, t);
    if (this.snap && t.st !== 'fall') t.lit[(R() * t.g) | 0] = 1; for (let i = 0; i <= t.n; i++) t.lit[i] *= Math.exp(-dt * 2.2);
    if (t.st === 'fall') { t.rel += dt * (t.n * 1.1 + 14); while (t.k < t.rel && t.k < t.top) { const i = t.k++, q = this.floorOf(T, t.n, i); this.block(L.B, q, i, t); } if (t.k >= t.top) t.gone = 1; }
    this.tower(t, w, m);
  }
  for (let i = L.length; i--;) if (L[i].gone) L.splice(i, 1);
  this.blocks(L.B, dt, w);
};
F.floorOf = function (T, n, i) { const a = T.n * (1 - i / n), b = T.n * (1 - (i + 1) / n), A = Math.round(a), B = Math.max(0, Math.round(b)); return [T.l[A], T.r[A], T.y0 + a, T.l[B], T.r[B], T.y0 + b]; };
F.crash = function (L, t) { if (t.st === 'fall') return; t.st = 'fall'; t.k = 0; t.rel = 0; t.top = Math.ceil(t.g); t.lean = (R() < .5 ? -1 : 1) * (.4 + R()); const T = t.T, x = (T.l[T.n] + T.r[T.n]) / 2; this.wave(x, T.y1, t.hue > .6 ? 1 : 0, 4, .9); for (let k = 0; k < 5; k++) this.spark(x + (R() - .5) * 60, T.y1 + (R() - .5) * 20, .9, t.hue, 2, 70); };
F.tower = function (t, w, m) {
  const { x } = this, T = t.T, from = t.st === 'fall' ? t.k : 0, sway = t.st === 'hold' ? Math.sin(this.t * 31) * .5 * ss(2, 5, t.a) : 0, dim = T.echo ? .62 : 1, c = (r, g, b) => this.col(cl(r), cl(g * (1 - t.hue * .75)), cl(b + g * t.hue * .8));
  const g = t.g, top = Math.min(t.n, Math.ceil(g)); if (top <= from) return; const a = this.floorOf(T, t.n, from), z = this.floorOf(T, t.n, top - 1);
  const G = x.createLinearGradient(0, a[2], 0, z[5]); G.addColorStop(0, c(0, .10, 0)); G.addColorStop(.75, c(.04, .22, .02)); G.addColorStop(1, c(.25, .5, .05)); x.globalAlpha = w * dim * (.55 + .45 * m.bass); x.fillStyle = G; x.beginPath(); // the shaft of light itself
  for (let i = from; i < top; i++) { const f = this.floorOf(T, t.n, i); x.lineTo(f[0], f[2]); x.lineTo(f[3], f[5]); } for (let i = top - 1; i >= from; i--) { const f = this.floorOf(T, t.n, i); x.lineTo(f[4], f[5]); x.lineTo(f[1], f[2]); } x.fill();
  for (let i = from; i < top; i++) {
    const f = this.floorOf(T, t.n, i), u = cl(g - i), [l0, r0, y0] = f, l1 = l0 + (f[3] - l0) * u, r1 = r0 + (f[4] - r0) * u, y1 = y0 + (f[5] - y0) * u, s = sway * i / t.n, hot = Math.max(t.lit[i], Math.exp(-(g - i) * .55) * (t.st === 'rise' ? 1 : 0)), W = r0 - l0, h = y0 - y1; x.globalAlpha = w * dim; x.strokeStyle = c(.15 + .85 * hot, .42 + .5 * hot, .05); x.lineWidth = .7 + .5 * hot; x.beginPath(); x.moveTo(l0 + s, y0); x.lineTo(l1 + s, y1); x.lineTo(r1 + s, y1); x.lineTo(r0 + s, y0);
    if (t.style === 0) { x.moveTo(l0 + s, y0); x.lineTo(r1 + s, y1); x.moveTo(r0 + s, y0); x.lineTo(l1 + s, y1); } else if (t.style === 3) { x.moveTo(l0 + s, y0); x.lineTo((l1 + r1) / 2 + s, y1); x.lineTo(r0 + s, y0); } else if (t.style === 4) { x.moveTo(l0 + s, y0); x.quadraticCurveTo((l0 + r0) / 2 + s, y0 + h * .7, r0 + s, y0); } else if (t.style === 2) { const k = Math.max(2, W / 4 | 0); for (let j = 1; j < k; j++) { x.moveTo(l0 + W * j / k + s, y0); x.lineTo(l1 + (r1 - l1) * j / k + s, y1); } } x.stroke();
    if (t.style === 1 || t.style === 3) { const k = Math.max(1, W / 5.5 | 0); for (let j = 0; j < k; j++) { const q = Math.sin(i * 12.9 + j * 78.2 + t.seed) * 43758.5, v = q - Math.floor(q); if (v < .42) continue; const on = cl(.25 + .9 * (Math.sin(this.t * (.4 + v) + v * 40) > .1) + hot); x.fillStyle = c(.9 * on, .6 * on, .12 * on); x.fillRect(l0 + W * (j + .22) / k + s, y0 - h * .78, W * .56 / k, h * .52); } }
  }
  if (t.st === 'rise') { const f = this.floorOf(T, t.n, Math.min(t.n - 1, g | 0)), u = g % 1, y = f[2] + (f[5] - f[2]) * u; x.globalAlpha = w * dim; x.strokeStyle = this.col(1, .7, .2); x.lineWidth = 1.6; x.beginPath(); x.moveTo(f[0] - 3, y); x.lineTo(f[1] + 3, y); x.stroke(); x.lineWidth = .6; x.strokeStyle = this.col(.35, .5, .1); for (const X of [f[0], f[1]]) { x.beginPath(); x.moveTo(X, y); x.lineTo(X, y - 9 - 10 * m.kick); x.stroke(); } }
};
F.block = function (B, q, i, t) { if (B.length > 260) B.splice(0, 12); const W = (q[1] - q[0]), k = Math.max(1, Math.min(4, W / 9 | 0)), h = q[2] - q[5]; for (let j = 0; j < k; j++) B.push({ x: q[0] + W * (j + .5) / k, y: (q[2] + q[5]) / 2, w: W / k, h, a: 0, va: (R() - .5) * 5 + t.lean * i / t.n * 2, vx: t.lean * (6 + 46 * i / t.n) + (j - (k - 1) / 2) * 14 + (R() - .5) * 26, vy: -R() * 30, fl: t.T.y1 + (R() - .3) * 9, hue: t.hue, on: 1, n: 0, life: 2.6 + R() * 2.4, age: 0, win: t.style }); };
F.blocks = function (B, dt, w) {
  const { x, Z, K } = this, add = []; for (const b of B) {
    b.age += dt; b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.on *= Math.exp(-dt * 1.4); const X = b.x | 0, Y = b.y + b.h * .5 | 0, j = Y * Z.w + X, hit = b.y > b.fl || (b.age > .25 && b.vy > 40 && X > 0 && X < Z.w && Y > 0 && Y < Z.h && Z.raster[j] && R() < .5);
    if (hit) { if (b.y > b.fl) b.y = b.fl; if (b.vy > 70 && b.n < 2 && b.w > 3.4 && B.length + add.length < 300) { b.w /= 2; add.push({ ...b, vx: b.vx * .5 + 26 + R() * 24, vy: -b.vy * (.2 + R() * .2), va: R() * 9, n: b.n + 1, on: 1 }); b.vx = b.vx * .5 - 26 - R() * 24; } if (b.vy > 130 && R() < .12) this.spark(b.x, b.y, .5, b.hue, 2, 24); b.on = Math.max(b.on, Math.min(1, b.vy / 200)); b.vy *= -.28; b.vx *= .62; b.va *= .5; b.n++; if (Math.abs(b.vy) < 14) { b.vy = 0; b.va *= .4; } }
    const o = 1 - ss(b.life * .5, b.life, b.age); if (o <= 0 || !K.lit(b.x, b.y)) continue; x.save(); x.globalAlpha = w * o; x.translate(b.x, b.y); x.rotate(b.a); x.fillStyle = this.col(.5 * b.on, (.10 + .35 * b.on) * (1 - b.hue * .7), .3 * b.hue * b.on + .06); x.strokeStyle = this.col(.2 + .8 * b.on, .55 * (1 - b.hue * .7), .1 + .6 * b.hue); x.lineWidth = .7; x.beginPath(); x.rect(-b.w / 2, -b.h / 2, b.w, b.h); x.fill(); x.stroke(); x.restore();
  } B.push(...add); for (let i = B.length; i--;) if (B[i].age > B[i].life) B.splice(i, 1);
};

// ---- rosettes: whatever closes on itself fills with tracery, bent to the shape of its own outline
F.rosettes = function (L, dt, m, w, plan) {
  const { x, Z } = this; if (L.length < (plan?.n ?? this.crowd(1, 2, 4)) && (L.wait = (L.wait || 0) - dt) <= 0) { const free = Z.loops.filter(l => !L.some(q => Math.hypot(q.o.x - l.x, q.o.y - l.y) < q.o.m + l.m)); if (free.length) L.push(this.rose(any(free))); L.wait = .6 + R() * 2; }
  for (const q of L) {
    q.a += dt; if (this.hit) { q.go += .055 + .07 * m.bass; q.turn += .16 * (R() < .5 ? -1 : 1) * m.kick; q.rip.push(1); } q.go += dt * .085 * (.6 + m.level) * this.o.build; q.ph += (q.turn - q.ph) * Math.min(1, dt * 3) + dt * .05 * q.dir; if (q.go > 1.05) q.old += dt; const cut = ss(q.stay, q.stay + 5, q.old) * 1.1; if (cut >= 1.09) { q.gone = 1; continue; }
    const { o, n } = q, P = (th, r) => { const f = (((th / TAU) % 1) + 1) % 1 * 96, i = f | 0, k = o.r[i % 96] + (o.r[(i + 1) % 96] - o.r[i % 96]) * (f - i); return [o.x + Math.cos(th) * k * r, o.y + Math.sin(th) * k * r]; }, line = (f, k) => { x.beginPath(); for (let i = 0; i <= k; i++) { const p = f(i / k); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } };
    for (const l of q.rings) {
      const g = ss(l.r0, l.r0 + .28, q.go), out = ss(l.r0 - .1, l.r1 + .1, cut); if (g <= 0 || out >= 1) continue; const N = n * l.k, rot = q.ph * l.spin + l.off, tip = 1 - ss(0, .5, q.go - l.r0 - .1), hot = cl(tip + .55 * m.kick * l.b + .15); x.globalAlpha = w * (1 - out); x.lineWidth = l.lw; x.strokeStyle = this.col(l.c === 0 ? .35 + .65 * hot : .12 + .5 * hot, l.c === 1 ? .7 + .3 * hot : .22, l.c === 2 ? .6 + .4 * hot : .06);
      for (let i = 0; i < N; i++) { const th = rot + i / N * TAU, d = TAU / N, r0 = l.r0, r1 = l.r0 + (l.r1 - l.r0) * g;
        if (l.t === 0) { line(u => P(th + Math.sin(u * TAU) * d * .46 * (.3 + .7 * Math.sin(u * Math.PI)), r0 + (r1 - r0) * Math.sin(u * Math.PI)), 18); if (l.fill) { x.fillStyle = this.col(.1 * hot, l.c === 1 ? .16 + .2 * hot : .05, l.c === 2 ? .2 + .3 * hot : .02); x.fill(); } x.stroke(); }
        else if (l.t === 1) { line(u => P(th, r0 + (r1 - r0) * u), 2); x.stroke(); }
        else if (l.t === 2) { line(u => P(th + d * u * g, r1 - (r1 - r0) * .5 * Math.abs(Math.sin(u * Math.PI))), 9); x.stroke(); }
        else if (l.t === 3) { const p = P(th, (r0 + r1) / 2), k = o.m * (l.r1 - l.r0) * .42 * g; x.beginPath(); x.arc(p[0], p[1], k, 0, TAU); x.stroke(); if (l.fill) { x.fillStyle = this.col(.8 * hot, .5 * hot, .1); x.beginPath(); x.arc(p[0], p[1], k * .4, 0, TAU); x.fill(); } }
        else { line(u => P(th + d * (u * 2 - .5), r0 + (r1 - r0) * u), 10); x.stroke(); line(u => P(th - d * (u * 2 - .5), r0 + (r1 - r0) * u), 10); x.stroke(); } }
    }
    for (let i = 0; i < q.rip.length; i++) { const r = q.rip[i] += dt * .42, a = (1 - ss(1, 1.75, r)) * .7 * Math.min(1, q.go) * (1 - cl(cut)); x.globalAlpha = w * a; x.strokeStyle = this.col(.5, .4, .2); x.lineWidth = 1; line(u => P(u * TAU, r), 72); x.stroke(); } q.rip = q.rip.filter(r => r < 1.75); // its outline, carrying on outwards
  } for (let i = L.length; i--;) if (L[i].gone) L.splice(i, 1);
};
F.rose = function (o) { const n = any([5, 6, 7, 8, 10, 12]), rings = []; let r = .05 + R() * .06; while (r < .93) { const d = Math.min(1 - r, .13 + R() * .24), t = [0, 0, 2, 3, 3, 4, 1][(R() * 7) | 0], big = r > .45; rings.push({ r0: r, r1: r + d, t, k: big && o.m > 22 ? 2 : 1, spin: (R() < .5 ? -1 : 1) * (.4 + R()), off: R() * TAU, b: R(), c: [0, 1, 1, 2][(R() * 4) | 0], lw: .7 + R() * .7, fill: R() < .55 }); r += d * (R() < .25 ? .5 : 1); } return { o, n, rings, go: 0, a: 0, ph: 0, turn: 0, dir: R() < .5 ? -1 : 1, old: 0, stay: 2 + R() * 4, rip: [] }; };

// ---- cascade: light poured from the tops, running along whatever will carry it, spilling at the ends
F.cascade = function (L, dt, m, w, plan) {
  const { x, Z, K } = this, D = L.D ||= [], max = plan?.max ?? this.crowd(170, 320, 520); if (!L.src || (L.next = (L.next || 0) - dt) < 0) { L.next = 4 + R() * 6; const all = [...Z.towers.map(t => [(t.l[0] + t.r[0]) / 2, t.y0, t.wid / 2]), ...Z.loops.map(o => [o.x, o.y - o.r[72], o.m * .5]), ...Z.ledges.map(P => [P[P.length >> 1][0], P[P.length >> 1][1] - 3, P.length * .3])].filter(p => p[1] < Z.h * .7), n = this.crowd(1, 2, 4); L.src = Array.from({ length: Math.min(n, all.length) }, () => any(all)); }
  let n = dt * (14 + 95 * m.level ** 1.5) + (this.hit ? 26 : 0); while (n > R() && D.length < max && L.src.length && !plan?.dry) { n--; const s = any(L.src); D.push({ x: s[0] + (R() - .5) * 2 * s[2], y: s[1], vx: (R() - .5) * 7, vy: this.hit ? -R() * 34 : 0, run: 0, a: 0, hue: R() < .13 ? 1 : 0, z: .35 + R() * .65, tr: [] }); }
  for (const d of D) {
    d.a += dt; if (d.run) { const P = Z.ledges[d.run - 1]; d.i += d.d * d.v * dt; d.v += ((P[cl(d.i + d.d * 6 | 0, 0, P.length - 1)][1] - P[cl(d.i | 0, 0, P.length - 1)][1]) * 9 - d.v * .35) * dt; if (d.i < 0 || d.i >= P.length - 1 || d.v < 4) { d.vx = d.d * Math.max(6, d.v) * .7; d.vy = 6; d.from = d.run; d.run = 0; d.y += 4; } else { const p = P[d.i | 0]; d.x = p[0]; d.y = p[1] - 1.6; } }
    else { d.vy = Math.min(150, d.vy + 170 * dt); const y0 = d.y; d.x += d.vx * dt; d.y += d.vy * dt; const X = d.x | 0; for (let y = y0 | 0; y <= d.y; y++) { const k = Z.raster[y * Z.w + X] || 0; if (k && k !== d.from && d.a > .1 && R() < .93) { d.run = k; const P = Z.ledges[k - 1]; let b = 0, bd = 1e9; for (let i = 0; i < P.length; i += 2) { const q = Math.abs(P[i][0] - d.x); if (q < bd) { bd = q; b = i; } } d.i = b; const tilt = P[Math.min(P.length - 1, b + 12)][1] - P[Math.max(0, b - 12)][1]; d.d = Math.abs(tilt) > 2.5 ? Math.sign(tilt) * Math.sign(P[P.length - 1][0] - P[0][0] || 1) * Math.sign(P[P.length - 1][0] - P[0][0] || 1) : R() < .5 ? -1 : 1; d.v = 18 + R() * 30 + d.vy * .12; if (R() < .1) this.spark(d.x, d.y, .3, d.hue, 1, 12); break; } } }
    d.tr.push([d.x, d.y]); const len = d.run ? 9 : 7; if (d.tr.length > len) d.tr.shift(); if (!K.lit(d.x, d.y)) { d.dark = (d.dark || 0) + dt; } if (d.dark > .25 || d.y > Z.h || d.a > 9) { d.gone = 1; continue; }
    const f = d.z * (1 - ss(6, 9, d.a)) * ss(0, .15, d.a), T = d.tr; x.globalAlpha = w * f; x.strokeStyle = d.hue ? this.col(.3, .1, 1) : this.col(.25 + .6 * (d.run ? .2 : d.z) + .4 * m.kick, .75, .04); x.lineWidth = .7 + d.z * .9; x.beginPath(); T.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
  } for (let i = D.length; i--;) if (D[i].gone) D.splice(i, 1);
};

// ---- drafting: the building drawn again, with the lines a draughtsman would leave in
F.drafting = function (L, dt, m, w, plan) {
  const { x, K, Z } = this, C = K.curves; if (L.length < (plan?.n ?? this.crowd(6, 11, 20)) && (L.wait = (L.wait || 0) - dt * (1 + 2 * m.level) - (this.hit ? .5 : 0)) <= 0 && !plan?.done) { L.wait = .28 + this.o.hush * .5; const k = R();
    if (k < .55) { const c = K.pick(18, 0); if (c.kind === 'curve' && !L.some(q => q.c === c)) L.push({ t: 0, c, P: R() < .5 ? c.P : [...c.P].reverse(), n: c.len, v: 90 + R() * 90 }); } else if (k < .78 && Z.towers.length) { const T = any(Z.towers); L.push({ t: 1, T, n: T.n + 90, v: 160 }); } else if (Z.loops.length) { const o = any(Z.loops); L.push({ t: 2, o, n: 260, v: 110, th: R() * TAU }); } }
  const seg = (a, b) => { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }, thin = () => { x.lineWidth = .55; x.strokeStyle = this.col(.1, .5, .05); }, pen = (p, on) => { if (on) { x.fillStyle = this.col(1, .8, .3); x.beginPath(); x.arc(p[0], p[1], 1.5 + m.kick, 0, TAU); x.fill(); } };
  for (const q of L) {
    q.g = (q.g || 0) + dt * q.v * this.pace(); q.a = (q.a || 0) + (q.g > q.n ? dt : 0); const o = 1 - ss(2.5, 5.5, q.a); if (o <= 0) { q.gone = 1; continue; } x.globalAlpha = w * o;
    if (q.t === 0) { const P = q.P, n = P.length, g = Math.min(n - 1, q.g) | 0; for (const [k, lw, r, gg] of [[0, 1.15, .55, .8], [1.3, .5, .15, .5]]) { x.lineWidth = lw; x.strokeStyle = this.col(r, gg, .08); x.beginPath(); for (let i = 0; i <= g; i += 2) x.lineTo(P[i][0] + k * Math.sin(i * .05 + n), P[i][1] + k * Math.cos(i * .037)); x.stroke(); } pen(P[g], q.g < n);
      const e = cl((q.g - n * .8) / (n * .4)); if (e > 0 && !q.c.closed) { thin(); x.setLineDash([5, 2, 1, 2]); for (const [a, b] of [[P[0], P[Math.min(n - 1, 9)]], [P[n - 1], P[Math.max(0, n - 10)]]]) { const X = a[0] - b[0], Y = a[1] - b[1], M = Math.hypot(X, Y) || 1, l = e * (30 + n * .45); seg(a, [a[0] + X / M * l, a[1] + Y / M * l]); } x.setLineDash([]); } }
    else if (q.t === 1) { const T = q.T, g = cl(q.g / q.n), l0 = T.l[T.n], r0 = T.r[T.n], y = T.y1 + 24 - (T.n + 70) * g; thin(); for (const [a, b] of [[l0, T.l[0]], [r0, T.r[0]], [(l0 + r0) / 2, (T.l[0] + T.r[0]) / 2]]) { const s = (b - a) / T.n; if (a !== l0 && a !== r0) x.setLineDash([7, 2, 1, 2]); seg([a - s * 24, T.y1 + 24], [a + s * (T.y1 - y), y]); x.setLineDash([]); } const X = r0 + 9; x.strokeStyle = this.col(.4, .3, .5); seg([X, T.y1], [X, T.y1 - T.n * g]); for (let i = 0; i <= 10 * g; i++) seg([X - (i % 5 ? 1.5 : 3), T.y1 - T.n * i / 10], [X + (i % 5 ? 1.5 : 3), T.y1 - T.n * i / 10]); pen([(l0 + r0) / 2, y], g < 1); }
    else { const { o: O } = q, g = cl(q.g / q.n); thin(); x.setLineDash([7, 2, 1, 2]); const R1 = O.m * 1.7; seg([O.x - R1 * g, O.y], [O.x + R1 * g, O.y]); seg([O.x, O.y - R1 * g], [O.x, O.y + R1 * g]); x.setLineDash([]); for (const [k, d] of [[1, 1], [1.32, -1], [.62, -1]]) { x.lineWidth = k === 1 ? 1 : .6; x.strokeStyle = this.col(k === 1 ? .6 : .1, .55, .1); x.beginPath(); for (let i = 0; i <= 80 * g; i++) { const th = q.th + d * i / 80 * TAU, j = (((th / TAU) % 1 + 1) % 1 * 96) | 0; x.lineTo(O.x + Math.cos(th) * O.r[j] * k, O.y + Math.sin(th) * O.r[j] * k); } x.stroke(); } const th = q.th + g * TAU; x.lineWidth = .8; x.strokeStyle = this.col(.8, .3, .4); if (g < 1) { const p = [O.x + Math.cos(th) * O.m, O.y + Math.sin(th) * O.m]; seg([O.x, O.y], p); pen(p, 1); } }
  } for (let i = L.length; i--;) if (L[i].gone) L.splice(i, 1);
};

// ---- overgrowth: patterned skins that spread through the form. The timing lives here, the patterns in the engine
F.overgrowth = function (L, dt, m, w, plan) {
  const Z = this.Z, G = this.grow ||= [null, null]; if (this.grown) { for (const g of G) if (g?.max) g.w = Math.max(g.w, w); return; } this.grown = true; G.forEach((g, k) => {
    if (!g || g.wait > 0) { if (g) g.wait -= dt; else G[k] = { wait: k * 6 }; return; } if (plan?.stop && !g.max) return;
    if (!g.max) { const o = [...Z.loops.map(l => [l.x, l.y]), ...Z.towers.map(t => [(t.l[t.n] + t.r[t.n]) / 2, t.y1 - 4]), ...Z.towers.map(t => [(t.l[0] + t.r[0]) / 2, t.y0 + 4])], p = any(o); g.max = Z.spread(k, p[0], p[1]); this.geoNew = true; if (g.max < 12) { g.max = 0; g.wait = .3; return; } g.f = -8; g.b = -70; g.seed = R() * 9 | 0; g.surge = 0; g.far = Math.min(g.max, 60 + (1 - this.o.hush) * 230 + R() * 50); this.spark(p[0], p[1], .8, R(), 2, 40); }
    if (this.hit) g.surge += 14 + 12 * m.bass; const s = g.surge * Math.min(1, dt * 5); g.surge -= s; g.f += (dt * g.max / 17 * (.4 + m.level * 1.1) * this.o.build + s); if (g.f > g.far) { g.f = g.far + (g.f - g.far) * .3; g.b += dt * g.far / 6 * (.6 + m.level) + s * .4; } else if (g.f > g.far * .45) g.b += dt * 11; g.w = w;
    if (g.b > g.far + 45) { g.max = 0; g.f = g.b = 0; g.w = 0; g.wait = .5 + this.o.hush * 5 * R(); }
  });
};

// ---- the whole piece: drawn, built, grown over, brought down, washed away, dark
F.opus = function (L, dt, m, w) {
  const S = L.S ||= { t: 0, d: [], p: [], r: [], c: [], g: [] }; const old = S.t; S.t = (S.t + dt * (.75 + .5 * m.level)) % 96; const t = S.t, part = (a, b, f = 3) => ss(a, a + f, t) * (1 - ss(b - f, b, t)); if (S.t < old) { S.p = []; S.d = []; }
  const run = (v, f) => { if (v > .004) { this.w = w * v; this.x.globalAlpha = this.w; f(); } };
  run(part(0, 30, 2), () => this.drafting(S.d, dt, m, w * part(0, 30, 2), { n: 16, done: t > 22 }));
  run(part(12, 78, 2), () => this.pillars(S.p, dt, m, w * part(12, 78, 2), { n: t < 60 ? 7 : 0, stand: t < 60, crash: t > 60 && this.hit }));
  run(part(38, 74), () => this.rosettes(S.r, dt, m, w * part(38, 74), { n: t < 64 ? 3 : 0 }));
  if (t > 28 && t < 74) this.overgrowth(S.g, dt, m, w * part(28, 74), { stop: t > 50 });
  run(part(62, 90, 4), () => this.cascade(S.c, dt, m, w * part(62, 90, 4), { max: 460, dry: t > 84 })); this.w = w;
};
