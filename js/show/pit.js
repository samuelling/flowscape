// Hundreds of balls that really fall, knock into each other, roll and pile up. Small steps, each with one round of putting right whatever overlaps (after Macklin and Mueller's extended position-based dynamics);
// what the putting right did to them is their speed, and then come bounce and grip, so a ball that lands on a slope starts to turn and goes on turning.
import { CELL } from './ground.js';
const F = n => new Float32Array(n), rnd = Math.random, hyp = Math.hypot, B = .056, IN = .4, SKIN = 1 + 1 / IN;   // IN: how much of a ball's weight sits far out, for a solid one
export const FALL = 1.75;

export class Pit {
  constructor(ground, n) {
    this.g = ground; this.n = n; for (const k of ['x', 'y', 'vx', 'vy', 'ux', 'uy', 'px', 'py', 'w', 'a', 'r', 'im', 'heat', 'z', 'pass', 'still', 'lim', 'age']) this[k] = F(n); this.on = new Uint8Array(n); this.rest = new Uint8Array(n); this.count = 0; this.next = 0;
    this.cw = Math.ceil((ground.asp + .8) / B); this.ch = Math.ceil(2.2 / B); this.ox = ground.asp / 2 + .4; this.oy = 1.1; this.start = new Int32Array(this.cw * this.ch + 1); this.at = new Int32Array(n); this.item = new Int32Array(n);
    const m = n * 6; this.C = { n: 0, i: new Int32Array(m), j: new Int32Array(m), x: F(m), y: F(m), l: F(m) }; this.D = { n: 0, i: new Int32Array(m), x: F(m), y: F(m), l: F(m), s: new Int32Array(m) };
    this.pull = 1; this.hurry = 1; this.soft = false; this.lean = 0; this.air = .05; this.unit = 1; this.hand = null; this.hits = []; this.claps = [];
  }
  // one more, if there is room for it
  drop(x, y, r, vx = 0, vy = 0) { const n = this.n; for (let k = 0; k < n; k++) { const i = this.next = (this.next + 1) % n; if (this.on[i]) continue; this.on[i] = 1; this.count++; this.x[i] = this.px[i] = x; this.y[i] = this.py[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.r[i] = r; this.im[i] = (.013 / r) ** 2; this.w[i] = (rnd() - .5) * 8; this.a[i] = rnd() * 6.283; this.heat[i] = .25; this.z[i] = 0; this.pass[i] = -9; this.still[i] = 0; this.lim[i] = 3 + 5 * rnd(); this.age[i] = 0; return i; } return -1; }
  gone(i) { if (this.on[i]) { this.on[i] = 0; this.count--; } }
  step(dt) { const n = Math.max(1, Math.ceil(dt / .0043)); this.hits.length = this.claps.length = 0; for (let k = 0; k < n; k++) this.sub(dt / n); }
  // everything lying about jumps
  hop(v) { for (let i = 0; i < this.n; i++) if (this.on[i] && this.rest[i]) { this.vy[i] -= v * (.35 + .9 * rnd()); this.heat[i] = Math.min(1.4, this.heat[i] + v * .9); } }
  burst(x, y, v, wide, lift = 0) { for (let i = 0; i < this.n; i++) { if (!this.on[i]) continue; const dx = this.x[i] - x, dy = this.y[i] - y, d = hyp(dx, dy) + 1e-3, k = v * Math.exp(-d * d / (wide * wide)); this.vx[i] += dx / d * k * (.7 + .6 * rnd()); this.vy[i] += dy / d * k * (.7 + .6 * rnd()) - lift * (.6 + .8 * rnd()); this.w[i] += (rnd() - .5) * 30 * k; this.heat[i] = Math.min(1.5, this.heat[i] + k * 1.2 + lift * .8); this.still[i] = 0; } }

  sub(h) {
    const { n, on, x, y, vx, vy, ux, uy, px, py, w, a, r, im, heat, z, pass, still, rest, lim, age, C, D, cw, ch, start, at, item, unit: U } = this, g = this.g, S = g.G, asp = g.asp, G = FALL * U * this.pull, gx = G * Math.sin(this.lean), gy = G * Math.cos(this.lean), dr = 1 - this.air * h, H = this.hand, low = Math.max(.56, g.box[3] + .07), cool = Math.exp(-2.4 * h), soft = this.soft;
    // they go where they were going
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue; let X = vx[i] + gx * h, Y = vy[i] + gy * h;
      if (H && H.k > .05) { const dx = x[i] - H.x, dy = y[i] - H.y, d2 = dx * dx + dy * dy, R = .055 * U; if (d2 < R * R * 9) { const k = H.k * Math.exp(-d2 / (R * R)) * Math.min(1, 26 * h) * Math.min(1, H.sp * 4); X += (H.vx * 1.05 - X) * k; Y += (H.vy * 1.05 - Y) * k; }
        if (H.grip > .05) { const d = Math.sqrt(d2) + 1e-4, k = H.grip * Math.exp(-d2 / (.16 * U * U)), q = d - .05 * U; X += (-dx / d * q * 46 - dy * 9 - X * 3.2) * k * h; Y += (-dy / d * q * 46 + dx * 9 - Y * 3.2 - gy) * k * h; heat[i] += (1 - heat[i]) * k * h * 2; } }
      X *= dr; Y *= dr; const v = Math.sqrt(X * X + Y * Y); if (v > 2.7) { X *= 2.7 / v; Y *= 2.7 / v; } ux[i] = X; uy[i] = Y; px[i] = x[i]; py[i] = y[i]; x[i] += X * h; y[i] += Y * h; heat[i] *= cool; age[i] += h; if (y[i] > low || Math.abs(x[i]) > asp / 2 + .14 || y[i] < -1) this.gone(i);
    }
    // somebody in the light: they bounce off, and are shoved along
    const Z = this.men; if (Z) for (let i = 0; i < n; i++) { if (!on[i]) continue; const k = Z.touch(x[i], y[i]); if (k < .45) continue; const [nx, ny, bx, by] = Z.out(), deep = Math.min(.9, k - .4) * .5 * h; x[i] += nx * deep * 1.2; y[i] += ny * deep * 1.2; px[i] += nx * deep * 1.2; py[i] += ny * deep * 1.2; const q = (ux[i] - bx) * nx + (uy[i] - by) * ny; if (q < 0) { const J = -1.35 * q; ux[i] += nx * J; uy[i] += ny * J; x[i] += nx * J * h; y[i] += ny * J * h; heat[i] = Math.min(1.3, heat[i] + J * .25); still[i] = 0; } }
    // who is near whom
    start.fill(0); for (let i = 0; i < n; i++) { if (!on[i]) continue; const c = Math.max(0, Math.min(ch - 1, (y[i] + this.oy) / B | 0)) * cw + Math.max(0, Math.min(cw - 1, (x[i] + this.ox) / B | 0)); at[i] = c; start[c + 1]++; } for (let c = 0; c < cw * ch; c++) start[c + 1] += start[c]; for (let i = n - 1; i >= 0; i--) if (on[i]) item[--start[at[i] + 1]] = i;
    // (counted from behind, each cell now begins one place on)
    C.n = 0; const most = C.i.length, lo = c => c < 0 ? 0 : start[c + 1], hi = c => c + 2 <= cw * ch ? start[c + 2] : this.count;
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue; const c = at[i], cx = c % cw, cy = c / cw | 0, X0 = Math.max(0, cx - 1), X1 = Math.min(cw - 1, cx + 1), ri = r[i], front = pass[i] > y[i]; for (let v = cy; v <= Math.min(ch - 1, cy + 1); v++) for (let u = v === cy ? cx : X0; u <= X1; u++) { const q = v * cw + u; for (let k = lo(q), e = hi(q); k < e; k++) {
        const j = item[k]; if (q === c && j <= i) continue; const R = ri + r[j], dx = x[i] - x[j]; if (dx > R || dx < -R) continue; const dy = y[i] - y[j], d2 = dx * dx + dy * dy; if (d2 >= R * R || C.n >= most || front !== (pass[j] > y[j])) continue; const d = Math.sqrt(d2) || 1e-5, nx = d2 > 1e-10 ? dx / d : 0, ny = d2 > 1e-10 ? dy / d : -1, l = (R - d) / (im[i] + im[j]) * (soft ? .035 : 1); if (soft) { px[i] += nx * l * im[i]; py[i] += ny * l * im[i]; px[j] -= nx * l * im[j]; py[j] -= ny * l * im[j]; }   // in the air they pass before and behind each other, and only slowly make room
        x[i] += nx * l * im[i]; y[i] += ny * l * im[i]; x[j] -= nx * l * im[j]; y[j] -= ny * l * im[j]; if (soft) continue; const m = C.n++; C.i[m] = i; C.j[m] = j; C.x[m] = nx; C.y[m] = ny; C.l[m] = l / h; } }
    }
    // what is really on the wall. A piece of edge only stops what comes at it out of the air
    D.n = 0; const { gx: GX, gy: GY, start: st, list } = g; for (let i = 0; i < n; i++) {
      rest[i] = 0; if (!on[i] || pass[i] > y[i]) continue; const cx = (x[i] + asp / 2 + .1) / CELL | 0, cy = (y[i] + .6) / CELL | 0; if (cx < 0 || cy < 0 || cx >= GX || cy >= GY) continue; const c = cy * GX + cx, R = r[i];
      for (let k = st[c], e = st[c + 1]; k < e; k++) {
        const q = list[k] * 8, ax = S[q], ay = S[q + 1], nx = S[q + 4], ny = S[q + 5], l = S[q + 6]; let X = x[i] - ax, Y = y[i] - ay; const s = X * nx + Y * ny; if (s > R || s < -R * .8) continue; const sp = (px[i] - ax) * nx + (py[i] - ay) * ny; if (sp < -R * .15 || s > sp + 1e-5) continue; const t = X * ny - Y * nx;   // along the piece, from its beginning
        if (t >= 0 && t <= l) { const p = R - s; x[i] += nx * p; y[i] += ny * p; if (D.n < D.i.length) { const m = D.n++; D.i[m] = i; D.x[m] = nx; D.y[m] = ny; D.l[m] = p / h; D.s[m] = list[k]; } continue; }
        if (t < -R || t > l + R) continue; if (t > l) { X = x[i] - S[q + 2]; Y = y[i] - S[q + 3]; } const d = Math.sqrt(X * X + Y * Y); if (d >= R || d < 1e-6) continue; X /= d; Y /= d; if ((x[i] - px[i]) * X + (y[i] - py[i]) * Y > 1e-5) continue; const p = R - d; x[i] += X * p; y[i] += Y * p; if (D.n < D.i.length) { const m = D.n++; D.i[m] = i; D.x[m] = X; D.y[m] = Y; D.l[m] = p / h; D.s[m] = list[k]; }
      }
    }
    for (let i = 0; i < n; i++) if (on[i]) { vx[i] = (x[i] - px[i]) / h; vy[i] = (y[i] - py[i]) / h; }
    const th = 5 * FALL * U * h;
    for (let m = 0; m < C.n; m++) {
      const i = C.i[m], j = C.j[m], nx = C.x[m], ny = C.y[m], wi = im[i], wj = im[j], W = wi + wj, was = (ux[i] - ux[j]) * nx + (uy[i] - uy[j]) * ny, vn = (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny, to = was < -th ? -was * .62 : 0; let J = 0; if (vn < to) { J = (to - vn) / W; vx[i] += nx * J * wi; vy[i] += ny * J * wi; vx[j] -= nx * J * wj; vy[j] -= ny * J * wj; }
      const tx = -ny, ty = nx, vt = (vx[i] - vx[j]) * tx + (vy[i] - vy[j]) * ty - w[i] * r[i] - w[j] * r[j], cap = .22 * (C.l[m] + J); let K = -vt / (W * SKIN); K = K > cap ? cap : K < -cap ? -cap : K; vx[i] += tx * K * wi; vy[i] += ty * K * wi; vx[j] -= tx * K * wj; vy[j] -= ty * K * wj; w[i] -= K * wi / (IN * r[i]); w[j] -= K * wj / (IN * r[j]);
      if (was < -.45 * U) { const q = Math.min(.5, -was * .28); heat[i] = Math.min(1.5, heat[i] + q); heat[j] = Math.min(1.5, heat[j] + q); if (was < -.7 * U && this.claps.length < 24) this.claps.push([x[i] - nx * r[i], y[i] - ny * r[i], -was, i]); }
    }
    for (let m = 0; m < D.n; m++) {
      const i = D.i[m], nx = D.x[m], ny = D.y[m], was = ux[i] * nx + uy[i] * ny, vn = vx[i] * nx + vy[i] * ny, to = was < -th ? -was * .50 : 0; let J = 0; if (vn < to || vn > to + .02) { J = to - vn; vx[i] += nx * J; vy[i] += ny * J; }
      const tx = -ny, ty = nx, vt = vx[i] * tx + vy[i] * ty - w[i] * r[i], cap = .38 * (D.l[m] + Math.max(0, J)); let K = -vt / SKIN; K = K > cap ? cap : K < -cap ? -cap : K; vx[i] += tx * K; vy[i] += ty * K; w[i] -= K / (IN * r[i]); w[i] *= 1 - .22 * h;
      if (ny < -.35) { rest[i] = 1; if (vx[i] * vx[i] + vy[i] * vy[i] < .017 * U * U) still[i] += h * this.hurry; else still[i] = Math.max(0, still[i] - h); }
      if (was < -.30 * U) { heat[i] = Math.min(1.5, heat[i] - was * .55); if (this.hits.length < 64) this.hits.push([x[i] - nx * r[i], y[i] - ny * r[i], -was, i, D.s[m], nx, ny]); }
    }
    for (let i = 0; i < n; i++) { if (!on[i]) continue; a[i] += w[i] * h; const p = pass[i] > y[i]; z[i] += ((p ? 1 : 0) - z[i]) * Math.min(1, h * (p ? 9 : 4));
      if (rest[i] && still[i] > lim[i] && this.pull > .5) this.over(i); }   // it has lain there long enough, and goes over the front of the ledge
  }
  over(i) { this.pass[i] = this.y[i] + this.r[i] * 2 + .022 * this.unit; this.vy[i] = Math.max(this.vy[i], .10); this.still[i] = 0; this.lim[i] = 2.5 + 5 * rnd(); this.heat[i] = Math.min(1.2, this.heat[i] + .3); }
}
