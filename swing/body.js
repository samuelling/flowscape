// Her body. A few bones that want to be somewhere and get there on springs, hands that never let go of the silk while it is tied, and ribbons that come after.
// Angles are counted from straight down; forwards, the way she faces, is positive.
const hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export const TALL = .112;
const Z = TALL, REST = { a: 0, bend: 0, s1: .3, e1: .2, s2: -.25, e2: .2, h1: 0, k1: 0, h2: 0, k2: .1, nod: 0 };

// something soft on a string. pin: the end that is held
export class Ribbon {
  constructor(n, len, { fall = .55, drag = 2.6, air = .5, wide = .004 } = {}) { Object.assign(this, { n, len, seg: len / (n - 1), fall, drag, air, wide, X: new Float32Array(n), Y: new Float32Array(n), U: new Float32Array(n), V: new Float32Array(n), F: new Float32Array(n), ph: Math.random() * 9, k: 1, on: false }); }
  put(x, y, dx = 0, dy = 1) { for (let i = 0; i < this.n; i++) { this.X[i] = this.U[i] = x + dx * this.seg * i; this.Y[i] = this.V[i] = y + dy * this.seg * i; } this.on = true; }
  step(dt, x, y, t, wind = 0, g = 1) {
    if (!this.on) this.put(x, y); const { n, X, Y, U, V, seg } = this, k = Math.exp(-this.drag * dt), G = this.fall * g * dt * dt; for (let i = 1; i < n; i++) { const q = i / n, a = Math.sin(t * 2.3 + i * .55 + this.ph) + .6 * Math.sin(t * 4.1 - i * .9 + this.ph * 2), vx = (X[i] - U[i]) * k, vy = (Y[i] - V[i]) * k; U[i] = X[i]; V[i] = Y[i]; X[i] += vx + (wind * .9 + a * .10 * this.air * q) * dt * dt * 6; Y[i] += vy + G + Math.cos(t * 1.7 + i * .7 + this.ph) * this.air * q * dt * dt * .35; }
    X[0] = x; Y[0] = y; for (let go = 0; go < 5; go++) for (let i = 1; i < n; i++) { const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], d = hyp(dx, dy) || 1e-6, e = (d - seg) / d; if (e < 0 && i > 1) continue; if (i === 1) { X[i] -= dx * e; Y[i] -= dy * e; } else { X[i] -= dx * e * .62; Y[i] -= dy * e * .62; X[i - 1] += dx * e * .38; Y[i - 1] += dy * e * .38; } }
    // satin doesn't crease: what is two apart stays nearly two apart
    for (let i = 2; i < n; i++) { const dx = X[i] - X[i - 2], dy = Y[i] - Y[i - 2], d = hyp(dx, dy) || 1e-6, w = seg * 1.72; if (d < w) { const e = (w - d) / d * .30; X[i] += dx * e; Y[i] += dy * e; if (i > 2) { X[i - 2] -= dx * e * .5; Y[i - 2] -= dy * e * .5; } } }
  }
}

export class Body {
  constructor() { this.q = { ...REST }; this.v = Object.fromEntries(Object.keys(REST).map(k => [k, 0])); this.to = { ...REST }; this.t = 0; this.run = 0; this.d = 1; this.face = 1; this.hold = 0; this.reach = 0; this.trick = null; this.n = 0; this.spin = 0; this.J = null; this.silk = new Ribbon(22, .30, { fall: .5, drag: 2.0, air: 1.1, wide: .0036 }); this.tail = new Ribbon(13, .15, { fall: .6, drag: 2.4, air: .9, wide: .0036 }); this.sash = [new Ribbon(15, .17, { fall: .30, drag: 3.2, air: 1.2, wide: .0040 }), new Ribbon(13, .135, { fall: .36, drag: 3.0, air: 1.1, wide: .0034 })]; this.hair = new Ribbon(9, .062, { fall: .3, drag: 3.4, air: 1, wide: .0028 }); this.old = []; this.shot = 0; this.loose = 9; }
  jump(F) { this.d = F.dir; this.face = F.dir; this.silk.on = this.tail.on = this.hair.on = false; for (const s of this.sash) s.on = false; this.old = []; this.J = null; this.spin = 0; this.trick = null; Object.assign(this.q, REST); this.loose = 9; }
  // what just happened, for how she carries herself
  hear(e, F) {
    if (e.k === 'let') { this.n++; const up = F.vy < -.38, fast = hyp(F.vx, F.vy) > .72; this.trick = up && fast ? ['tuck', 'split', 'swan', 'twist'][this.n % 4] : F.vy < -.2 ? ['swan', 'split'][this.n % 2] : 'swan'; if (F.chain > 3 && up && this.n % 2) this.trick = 'tuck'; this.spin = 0; this.loose = 0; } if (e.k === 'leap') { this.trick = 'split'; this.spin = 0; this.loose = 9; } if (e.k === 'net') { this.trick = this.n++ % 2 ? 'tuck' : 'star'; this.spin = 0; } if (e.k === 'catch') { this.shot = 0; this.loose = 9; }
  }
  step(dt, F, wind = 0, g = 1) {
    this.t += dt; const q = this.q, T = this.to, t = this.t, st = F.st, sp = hyp(F.vx, F.vy); Object.assign(T, REST); let stiff = 230, hold = 0, reach = 0; if (F.dir !== this.d) { this.d = F.dir; for (const k of ['a']) { q[k] = -q[k]; this.v[k] = -this.v[k]; } } this.face += (this.d - this.face) * Math.min(1, dt * 13); const d = this.d;
    if (st === 'hang') {
      // she beats with the swing: legs behind on the way down, thrown forward on the way up
      const ux = (F.h.x - F.x) / F.L, uy = (F.h.y - F.y) / F.L, a = Math.atan2(ux * d, -uy), k = ease((-a + .55) / 1.25), v = clamp(sp / .9); T.a = a; hold = 1; stiff = 170; T.bend = mix(-.42, .34, k) * v; T.h1 = mix(-.62, 1.12, k) * v; T.k1 = mix(.55, .10, k) * v + .04; T.h2 = mix(-.18, .62, k) * v; T.k2 = mix(.95, .30, k) * v + .06; T.nod = mix(.30, -.18, k); this.trick = null;
    } else if (st === 'fly') {
      const air = F.air, head = Math.atan2(F.vx * d, -F.vy), down = ease((F.vy + .05) / .5); reach = F.want ? ease((air - .16) / .2) * ease((F.vy + .22) / .35) : 0; if (this.trick === 'tuck' && air < .66) { const w = ease(air / .62); this.spin = w * 6.2832; T.a = clamp(head, -.4, 1.2) * .5; const c = Math.sin(clamp(air / .62) * 3.1416); T.h1 = 1.9 * c; T.h2 = 1.7 * c; T.k1 = 2.2 * c; T.k2 = 2.1 * c; T.s1 = .9; T.e1 = 1.3 * c; T.s2 = .7; T.e2 = 1.4 * c; T.bend = .5 * c; T.nod = .4 * c; stiff = 330; }
      else if (this.trick === 'split' && down < .7) { T.a = .30 + .25 * Math.sin(air * 3); T.h1 = 1.38; T.h2 = -1.30; T.k1 = .05; T.k2 = .10; T.s1 = 1.85; T.s2 = -1.75; T.e1 = .1; T.e2 = .1; T.bend = -.22; T.nod = -.25; }
      else if (this.trick === 'star' && down < .8) { T.a = -.2 + air * .9; T.h1 = .75; T.h2 = -.6; T.k1 = .5; T.k2 = .5; T.s1 = 2.3; T.s2 = -2.2; T.bend = -.35; }
      else { const lie = this.trick === 'twist' ? .7 : 1; T.a = mix(clamp(head, .1, 1.55) * lie, .28, down); T.bend = mix(-.42, -.12, down); T.h1 = mix(-.12, .35, down); T.h2 = mix(-.30, -.35, down); T.k1 = mix(.06, .55, down); T.k2 = mix(.14, .35, down); T.s1 = mix(2.5, 2.2, down); T.s2 = mix(-.9, 1.6, down); T.e1 = .12; T.e2 = .2; T.nod = mix(-.45, -.2, down); }
      if (F.vy > .72) { T.s1 = 2.5 + .3 * Math.sin(t * 13); T.s2 = 2.2 + .3 * Math.sin(t * 13 + 2); T.k1 = .8 + .4 * Math.sin(t * 11); T.k2 = .8 + .4 * Math.sin(t * 11 + 2); T.a = .1; }
    } else if (st === 'run') {
      this.run += dt * F.sp * 6.2832 / .150; const w = this.run, c = Math.cos(w), s = Math.sin(w); T.a = .22 + .2 * clamp(F.sp - .4); T.h1 = .22 + .80 * s; T.h2 = .22 - .80 * s; T.k1 = .25 + 1.05 * Math.max(0, c); T.k2 = .25 + 1.05 * Math.max(0, -c); T.s1 = -1.0 * s - .2; T.s2 = 1.0 * s - .2; T.e1 = .5; T.e2 = .5; T.bend = -.12; stiff = 520;
    } else { const b = Math.sin(t * 1.6); T.a = -.02 + .02 * b; T.h1 = .30; T.k1 = .62; T.h2 = -.04; T.k2 = .02; T.s1 = 1.9 + .10 * b; T.e1 = .42; T.s2 = -.62 - .05 * b; T.e2 = .35; T.bend = -.10; T.nod = -.12 + .05 * b; stiff = 90; }
    if (this.trick !== 'tuck' || st !== 'fly') this.spin = this.spin > 6.2 || this.spin < .01 ? 0 : this.spin + (6.2832 - this.spin) * Math.min(1, dt * 10);
    const n = Math.max(1, Math.ceil(dt / .006)), h = dt / n; for (let i = 0; i < n; i++) for (const k in q) { let e = T[k] - q[k]; if (k === 'a') e = turn(e); const c = 2 * Math.sqrt(stiff) * (st === 'hang' && k !== 'a' ? .50 : .72); this.v[k] += (e * stiff - this.v[k] * c) * h; q[k] += this.v[k] * h; }
    this.hold += (hold - this.hold) * Math.min(1, dt * (hold ? 26 : 16)); this.reach += (reach - this.reach) * Math.min(1, dt * 14); this.shot += dt; this.loose += dt; this.bones(F); const J = this.J;
    // ribbons
    const m = Math.max(1, Math.min(4, Math.round(dt / .008))), e = dt / m; for (let i = 0; i < m; i++) { this.sash[0].step(e, J[4][0] - d * .003, J[4][1], t + i * e, wind, g); this.sash[1].step(e, J[4][0] - d * .004, J[4][1] + .001, t + i * e + 3, wind, g); this.hair.step(e, J[15][0], J[15][1], t + i * e, wind, g); this.tail.step(e, J[8][0], J[8][1], t + i * e, wind, g); if (this.loose < .9) this.silk.step(e, J[6][0], J[6][1], t + i * e, wind, g); }
    if (st === 'hang') { // the silk between her hand and what it is tied to: it flies there, and trembles for a moment
      const S = this.silk, a = J[6], h = F.h, r = ease(this.shot / .075), dx = h.x - a[0], dy = h.y - a[1], l = hyp(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = .020 * Math.exp(-this.shot * 7), w = 34 * this.shot; for (let i = 0; i < S.n; i++) { const u = i / (S.n - 1), b = Math.sin(u * 3.1416 * 2.5 - w) * Math.sin(u * 3.1416) * A + Math.sin(u * 3.1416) * .0016 * Math.sin(t * 7 + u * 9); S.U[i] = S.X[i]; S.V[i] = S.Y[i]; S.X[i] = a[0] + dx * u * r + nx * b; S.Y[i] = a[1] + dy * u * r + ny * b; } S.seg = l / (S.n - 1); S.on = true; }
    this.old.unshift({ J, t, face: this.face }); while (this.old.length > 40) this.old.pop();
  }
  // where everything is. 0 head, 1 neck, 2 chest, 3 waist, 4 hip, 5 6 near elbow and hand, 7 8 far ones, 9 10 near knee and ankle, 11 12 far ones, 13 14 toes, 15 where her hair is tied
  bones(F) {
    const q = this.q, f = Math.abs(this.face) < .12 ? .12 * (Math.sign(this.face) || 1) : this.face, a = q.a - this.spin, D = w => [Math.sin(w) * f, Math.cos(w)], P = [F.x, F.y], go = (p, w, l) => { const v = D(w); return [p[0] + v[0] * l * Z, p[1] + v[1] * l * Z]; }; const chest = go(P, Math.PI - (-a) - 0, 0), up = Math.PI + (-a), J = this.J = []; void chest;
    // up along the body is the other way from down along it
    const dn = -a, hipA = dn - q.bend * .55, chestP = go(P, dn, -.105), waist = go(P, dn, .045), hip = go(waist, hipA, .115), neck = go(chestP, dn + q.bend * .25, -.085), head = go(neck, dn - q.nod * .8, -.070), bun = go(head, dn - q.nod - .95, -.075), sh = go(chestP, dn, -.030); void up;
    // arms: where the hands want to be, and the elbows follow
    const L1 = .165, L2 = .160, S = 1.0, arm = (s, e, on, far) => { let h = go(go(sh, dn + s, L1), dn + s + e, L2); if (this.hold > .01 && F.h) { const r = hyp(F.h.x - F.x, F.h.y - F.y) || 1, k = (far ? .405 : .47) * Z, x = F.x + (F.h.x - F.x) / r * k, y = F.y + (F.h.y - F.y) / r * k, w = ease(this.hold); h = [mix(h[0], x, w), mix(h[1], y, w)]; } else if (on > .01 && F.want) { const r = hyp(F.want.x - sh[0], F.want.y - sh[1]) || 1, k = (L1 + L2) * .97 * Z, w = ease(on) * (far ? .55 : 1); h = [mix(h[0], sh[0] + (F.want.x - sh[0]) / r * k, w), mix(h[1], sh[1] + (F.want.y - sh[1]) / r * k, w)]; }
      let dx = h[0] - sh[0], dy = h[1] - sh[1], l = hyp(dx, dy) || 1e-6; const m = (L1 + L2) * .995 * Z * S; if (l > m) { h = [sh[0] + dx / l * m, sh[1] + dy / l * m]; dx = h[0] - sh[0]; dy = h[1] - sh[1]; l = m; } const b = Math.sqrt(Math.max(0, (L1 * Z) ** 2 - (l / 2) ** 2)), side = (far ? -1 : 1) * Math.sign(f); return [[(sh[0] + h[0]) / 2 + dy / l * b * side * -.8, (sh[1] + h[1]) / 2 - dx / l * b * side * -.8], h]; };
    const [e1, w1] = arm(q.s1, q.e1, this.reach, false), [e2, w2] = arm(q.s2, q.e2, this.reach, true), n1 = go(hip, hipA + q.h1, .245), n2 = go(hip, hipA + q.h2, .245), f1 = go(n1, hipA + q.h1 - q.k1, .235), f2 = go(n2, hipA + q.h2 - q.k2, .235), onto = F.st === 'run' || F.st === 'stand', t1 = go(f1, hipA + q.h1 - q.k1 + (onto ? .55 : .12), .078), t2 = go(f2, hipA + q.h2 - q.k2 + (onto ? .55 : .12), .078);
    J.push(head, neck, chestP, waist, hip, e1, w1, e2, w2, n1, f1, n2, f2, t1, t2, bun); this.dn = dn;
  }
}
