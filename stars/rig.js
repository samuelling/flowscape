// Bones. A figure at rest is a list of them; here they are turned, one after the other from the hips outwards, and what comes out is where each has gone: three rows of four numbers a bone.
// Everything is said in the figure's own space: x to the right, y up, z towards whoever is looking. A bone goes with the one it hangs from until it is told something else.
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, span = (a, b, x) => ease((x - a) / (b - a));
// a matrix is nine numbers, row by row
export const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], mm = (A, B) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; }, mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
export const spin = (u, a) => { const [x, y, z] = unit(u), c = Math.cos(a), s = Math.sin(a), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
// the shortest way from one direction to another
export const swing = (a, b) => { a = unit(a); b = unit(b); const c = dot(a, b), v = cross(a, b), l = len(v); if (l < 1e-6) return c > 0 ? ONE : spin(Math.abs(a[0]) < .8 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), Math.PI); return spin(v, Math.atan2(l, c)); };
// a curve through given values: K = [[time, value], …]
export const keys = (t, K) => { let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; if (t <= K[0][0]) return K[0][1]; if (i >= K.length - 1) return K[K.length - 1][1]; const [a, u] = K[i], [b, v] = K[i + 1], k = ease((t - a) / (b - a)); return Array.isArray(u) ? u.map((q, j) => q + (v[j] - q) * k) : u + (v - u) * k; };

export class Rig {
  constructor(j) { this.id = {}; this.B = j.bones.map(([n, p, ...q], i) => { this.id[n] = i; const h = q.slice(0, 3), t = q.slice(3, 6); return { n, p, h, t, d: unit(sub(t, h)), l: len(sub(t, h)) }; }); this.R = this.B.map(() => ONE); this.H = this.B.map(b => b.h.slice()); this.out = new Float32Array(this.B.length * 12); this.lift = [0, 0, 0]; this.set = new Uint8Array(this.B.length); }
  // everything back to rest, standing here
  rest(at = [0, 0, 0], R = ONE) { this.lift = at; this.base = R; this.set.fill(0); this.go(0); return this; }
  // where a bone hangs, and how it is turned if nobody says anything
  go(from = 0) { const { B, R, H, set } = this; for (let i = from; i < B.length; i++) { const b = B[i]; if (b.p < 0) { if (!set[i]) R[i] = this.base; H[i] = add(mv(this.base, b.h), this.lift); } else { if (!set[i]) R[i] = R[b.p]; H[i] = add(H[b.p], mv(R[b.p], sub(b.h, B[b.p].h))); } } }
  put(i, R) { this.R[i] = R; this.set[i] = 1; this.go(i); return this; }
  up(i) { const p = this.B[i].p; return p < 0 ? this.base : this.R[p]; }
  // turn it on its own joint, as seen from outside
  turn(n, axis, a) { const i = this.id[n]; return this.put(i, mm(spin(axis, a), this.set[i] ? this.R[i] : this.up(i))); }
  // or in its own body: the axis goes with what it hangs from
  bend(n, axis, a) { const i = this.id[n], U = this.up(i); return this.put(i, mm(spin(mv(U, axis), a), this.set[i] ? this.R[i] : U)); }
  // point it somewhere. twist: round itself
  aim(n, d, twist = 0) { const i = this.id[n], U = this.up(i); let R = mm(swing(mv(U, this.B[i].d), d), U); if (twist) R = mm(spin(d, twist), R); return this.put(i, R); }
  head(n) { return this.H[this.id[n]]; }
  at(n, p) { const i = this.id[n]; return add(this.H[i], mv(this.R[i], sub(p, this.B[i].h))); }
  tail(n) { return this.at(n, this.B[this.id[n]].t); }
  // two bones that reach for something; the joint between them goes towards pole
  reach(a, b, to, pole, tw = 0, tb = 0) { const A = this.head(a), l1 = len(sub(this.B[this.id[b]].h, this.B[this.id[a]].h)), l2 = this.B[this.id[b]].l; let v = sub(to, A), d = len(v); const m = (l1 + l2) * .9985; if (d > m) { d = m; } d = Math.max(d, Math.abs(l1 - l2) * 1.02 + 1e-4); v = unit(v); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = unit(sub(pole, mul(v, dot(pole, v)))), E = add(add(A, v, x), p, y), T = add(A, v, d); this.aim(a, sub(E, A), tw); this.aim(b, sub(T, E), tb); return E; }
  // three rows of four for each bone
  rows() { const { B, R, H, out } = this; for (let i = 0; i < B.length; i++) { const r = R[i], h = H[i], q = mv(r, B[i].h), o = i * 12; for (let k = 0; k < 3; k++) { out[o + k * 4] = r[k * 3]; out[o + k * 4 + 1] = r[k * 3 + 1]; out[o + k * 4 + 2] = r[k * 3 + 2]; out[o + k * 4 + 3] = h[k] - q[k]; } } return out; }
}
