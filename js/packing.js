// Circles packed into every shape on the wall: the largest that fits first, then the largest that fits beside it, and so on, each touching a real edge or another circle. (A shape full of circles is still never full.)
export class Packing {
  constructor(lay, mask, seed = 1) { this.L = lay; this.mask = mask; this.seed = seed; this.t = 0; this.data = new Float32Array(lay.w * lay.h * 4); this.again(); }
  rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  again() { const { L, mask } = this, n = L.w * L.h; this.f = Float32Array.from(L.d, (d, j) => mask && mask[j] < 128 ? 0 : d - .0016); this.list = []; this.full = false; this.data.fill(0); this.born = this.t; this.fresh = true; }
  // a few more each frame, so that they are seen to come
  step(dt, most = 9) {
    this.t += dt; if (this.full) return; const { L, f, data } = this, { w, h, asp } = L, n = w * h, k = 1 / h; for (let q = 0; q < most; q++) {
      let top = 0; for (let j = 0; j < n; j++) if (f[j] > top) top = f[j]; if (top < .0075 || this.list.length > 900) { this.full = true; break; }
      // one of the largest, not always the very same one
      let at = -1; const want = top * (.90 + .1 * this.rnd()), from = this.rnd() * n | 0; for (let i = 0; i < n; i++) { const j = (i + from) % n; if (f[j] >= want) { at = j; break; } } if (at < 0) at = f.indexOf(top); const r = Math.min(f[at], .26), x = at % w, y = at / w | 0, cx = (x + .5) * k - asp / 2, cy = (y + .5) * k - .5, c = { x: cx, y: cy, r, s: this.rnd(), t: this.t }; this.list.push(c);
      const R = Math.ceil((r * 2 + top) * h) + 2; for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(w - 1, x + R); u++) { const j = v * w + u, d = Math.hypot(u - x, v - y) * k - r; if (d - .0016 < f[j]) f[j] = d - .0016; if (d < k * 1.5 && (data[j * 4 + 2] === 0 || d < 0)) { data[j * 4] = cx; data[j * 4 + 1] = cy; data[j * 4 + 2] = r; data[j * 4 + 3] = Math.floor((this.t - this.born) * 16) + c.s * .98; } } this.fresh = true;
    }
  }
}
