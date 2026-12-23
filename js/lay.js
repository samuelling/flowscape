// The lie of the wall: what a picture has to know to belong to it. For every point, which real edge is nearest, how far off it is and how far along that edge; and which of the shapes between the edges the point is in, a door panel, a clock face, the gap beside a vase, with its middle and how wide it is.
// A pattern laid out in these terms cannot help fitting: lace runs along the shelf, a tunnel opens inside each panel, rings go out from every outline.
import { Contours } from './contours.js';
const known = new WeakMap();
// traced once for a wall, and again only if what is to be lit on it has changed
export const contoursOf = s => { let q = known.get(s); if (!q || q.mask !== s.mask) known.set(s, q = { mask: s.mask, C: new Contours(s) }); return q.C; };

export class Lay {
  // near: x, y of the nearest point on an edge (heights of the picture, from its middle), how far along that edge, which way it runs there
  // edge: how long it is, a number of its own, how strong, whether it closes on itself
  // cell: the middle of the shape, how far that is from any edge, a number of its own
  // soft: distance, the way away from the edge, and how deep into the shape (0 at its edge, 1 at its middle); for anything that has to be smooth
  constructor(s, C = contoursOf(s)) {
    const w = this.w = s.mw, h = this.h = s.mh, n = w * h, asp = this.asp = s.aspect, k = 1 / h, X = x => (x + .5) * k - asp / 2, Y = y => (y + .5) * k - .5;
    // the edges worth keeping: long or clear ones. The middles of columns are not edges
    const L = C.curves.filter(c => c.len * Math.min(1.2, c.str) > 15), own = new Int32Array(n).fill(-1), at = new Int32Array(n), D = new Float32Array(n).fill(1e9); this.lines = L.length;
    const put = (j, c, i, d) => { if (d < D[j]) { D[j] = d; own[j] = c; at[j] = i; return true; } return false; }, dist = (j, c, i) => { const p = L[c].P[i], u = j % w - p[0], v = (j / w | 0) - p[1]; return u * u + v * v; };
    L.forEach((c, ci) => { let a = 0; c.arc = c.P.map((p, i) => { if (i) a += Math.hypot(p[0] - c.P[i - 1][0], p[1] - c.P[i - 1][1]); return a * k; }); c.all = (a + (c.closed ? Math.hypot(c.P[0][0] - c.P.at(-1)[0], c.P[0][1] - c.P.at(-1)[1]) : 0)) * k; c.P.forEach((p, i) => { const x = Math.round(p[0]), y = Math.round(p[1]); if (x >= 0 && y >= 0 && x < w && y < h) { const j = y * w + x; put(j, ci, i, dist(j, ci, i)); } }); });
    // the nearest edge is handed on from neighbour to neighbour, four times over the whole wall
    const N8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]], look = (j, x, y) => { for (const [u, v] of N8) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (own[q] >= 0) put(j, own[q], at[q], dist(j, own[q], at[q])); } };
    if (L.length) for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) look(y * w + x, x, y); for (let x = w - 1; x >= 0; x--) look(y * w + x, x, y); } for (let y = h - 1; y >= 0; y--) { for (let x = w - 1; x >= 0; x--) look(y * w + x, x, y); for (let x = 0; x < w; x++) look(y * w + x, x, y); } }
    const near = this.near = new Float32Array(n * 4), edge = this.edge = new Float32Array(n * 4), dd = this.d = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const x = j % w, y = j / w | 0; if (own[j] < 0) { near[j * 4] = X(x) + 9; near[j * 4 + 1] = Y(y); dd[j] = .5; edge[j * 4] = 1; continue; }
      // the closest place on the line itself, not just the closest of its points
      const c = L[own[j]], P = c.P, m = P.length; let best = 1e9, bx = 0, by = 0, bt = 0, ba = 0; for (let q = -2; q < 2; q++) { let a = at[j] + q, b = a + 1; if (c.closed) { a = (a + m) % m; b = (b + m) % m; } if (a < 0 || b >= m) continue; const A = P[a], B = P[b], ex = B[0] - A[0], ey = B[1] - A[1], l = ex * ex + ey * ey; if (!l || l > 30) continue; const t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (y - A[1]) * ey) / l)), u = A[0] + ex * t, v = A[1] + ey * t, d = (x - u) ** 2 + (y - v) ** 2; if (d < best) { best = d; bx = u; by = v; bt = c.arc[a] + Math.sqrt(l) * t * k; const p0 = P[c.closed ? (a - 2 + m) % m : Math.max(0, a - 2)], p1 = P[c.closed ? (b + 2) % m : Math.min(m - 1, b + 2)]; ba = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); } }
      if (best > 1e8) { [bx, by] = P[at[j]]; bt = c.arc[at[j]]; best = D[j]; }
      near[j * 4] = X(bx); near[j * 4 + 1] = Y(by); near[j * 4 + 2] = bt; near[j * 4 + 3] = ba; dd[j] = Math.sqrt(best) * k; edge[j * 4] = c.all; edge[j * 4 + 1] = (own[j] * .61803) % 1; edge[j * 4 + 2] = Math.min(1, c.str); edge[j * 4 + 3] = c.closed ? 1 : 0;
    }
    this.shapes(dd, s.mask);
  }
  // Water poured from the deepest places outwards: where two pools meet over a ridge that is clearly lower than both, there are two shapes; where they hardly notice, it is one. So a gap in a traced outline doesn't let one run into the next
  shapes(d, mask) {
    const { w, h } = this, n = w * h, B = 512, top = d.reduce((a, b) => Math.max(a, b), 1e-6), head = new Int32Array(B).fill(-1), next = new Int32Array(n), lab = new Int32Array(n).fill(-1), up = [], peak = [], where = [], size = [], find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    for (let j = n - 1; j >= 0; j--) { const b = Math.min(B - 1, d[j] / top * B | 0); next[j] = head[b]; head[b] = j; }
    for (let b = B - 1; b >= 0; b--) for (let j = head[b]; j >= 0; j = next[j]) {
      if (mask && mask[j] < 128) continue; const x = j % w, y = j / w | 0; let me = -1; for (const q of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y ? j - w : -1, y < h - 1 ? j + w : -1]) { if (q < 0 || lab[q] < 0) continue; const a = find(lab[q]); if (me < 0) { me = a; continue; } if (a === me) continue; const [hi, lo] = peak[a] > peak[me] ? [a, me] : [me, a]; if (d[j] > peak[lo] * (peak[lo] > .1 ? .42 : .66) || peak[lo] < .011 || size[lo] < 40) { up[lo] = hi; size[hi] += size[lo]; me = hi; } else if (size[a] > size[me] && peak[a] - d[j] < peak[me] - d[j]) me = a; }
      if (me < 0) { me = up.length; up.push(me); peak.push(d[j]); where.push(j); size.push(0); } lab[j] = me; size[me]++;
    }
    const id = new Map(), S = this.cells = []; const cell = this.cell = new Float32Array(n * 4), soft = this.soft = new Float32Array(n * 4), k = 1 / h;
    for (let j = 0; j < n; j++) { if (lab[j] < 0) continue; const r = find(lab[j]); let c = id.get(r); if (c === undefined) { id.set(r, c = S.length); S.push({ x: 0, y: 0, m: 0, R: peak[r], n: 0 }); } const q = S[c], f = Math.max(0, d[j] / q.R - .55); q.n++; q.x += (j % w) * f; q.y += (j / w | 0) * f; q.m += f; lab[j] = c + 1e6; }
    for (const [i, q] of S.entries()) { if (q.m) { q.x = (q.x / q.m + .5) * k - this.asp / 2; q.y = (q.y / q.m + .5) * k - .5; } q.a = q.n * k * k; q.id = (i * .7548777 + .13) % 1; }
    for (let j = 0; j < n; j++) { const q = lab[j] >= 1e6 ? S[lab[j] - 1e6] : null; cell[j * 4] = q ? q.x : 0; cell[j * 4 + 1] = q ? q.y : 0; cell[j * 4 + 2] = q ? q.R : .3; cell[j * 4 + 3] = q ? q.id : 0; }
    // smooth enough to push things about with
    const b = Float32Array.from(d), t = new Float32Array(n); for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; t[j] = (b[y * w + Math.max(0, x - 1)] + 2 * b[j] + b[y * w + Math.min(w - 1, x + 1)]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x; b[j] = (t[Math.max(0, y - 1) * w + x] + 2 * t[j] + t[Math.min(h - 1, y + 1) * w + x]) / 4; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x, gx = b[y * w + Math.min(w - 1, x + 1)] - b[y * w + Math.max(0, x - 1)], gy = b[Math.min(h - 1, y + 1) * w + x] - b[Math.max(0, y - 1) * w + x], m = Math.hypot(gx, gy) || 1, f = Math.min(1, m / k / .8); soft[j * 4] = b[j]; soft[j * 4 + 1] = gx / m * f; soft[j * 4 + 2] = gy / m * f; soft[j * 4 + 3] = Math.min(1, d[j] / Math.max(cell[j * 4 + 2], 1e-3)); }
  }
}

// The same, for a shader. Each of the four nearest samples says where its own edge is, and the pixel measures for itself, so lines stay sharp however large they are thrown
export const LAY = `
uniform sampler2D uLayA,uLayB,uLayC,uLayD; uniform vec2 uLayS;
struct Lie { float d,s,t,L,id,str,R,x,cid; vec2 n,T,c,q; };   // how far from the edge, and on which side; how far along it, its length and number; the shape's half width, how deep in it, its number; away from the edge, along it, the shape's middle, and where in the shape
Lie lie(vec2 u){ Lie o; vec2 g=u*uLayS-.5,P=(u-.5)*vec2(uLayS.x/uLayS.y,1.); ivec2 b=ivec2(floor(g)),m=ivec2(uLayS)-1,at=ivec2(0); float px=1./uLayS.y; o.d=1e3; o.s=1.; o.t=0.; o.n=vec2(0,1); o.T=vec2(1,0);
  for(int k=0;k<4;k++){ ivec2 i=clamp(b+ivec2(k&1,k>>1),ivec2(0),m); vec4 A=texelFetch(uLayA,i,0); vec2 v=P-A.xy,T=vec2(cos(A.w),sin(A.w)); float al=dot(v,T),ac=T.x*v.y-T.y*v.x,l=length(v),d=abs(al)<px*1.7?abs(ac):l; if(d<o.d){ o.d=d; o.s=ac<0.?-1.:1.; o.t=A.z+clamp(al,-px*1.7,px*1.7); o.T=T; o.n=l>px*.5?v/l:vec2(-T.y,T.x)*o.s; at=i; } }
  vec4 E=texelFetch(uLayB,at,0),C=texelFetch(uLayC,clamp(ivec2(u*uLayS),ivec2(0),m),0); o.L=E.x; o.id=E.y; o.str=E.z; o.c=C.xy; o.R=max(C.z,.004); o.cid=C.w; o.x=clamp(o.d/o.R,0.,1.); o.q=(P-o.c)/o.R; return o; }
vec4 deep(vec2 u){ return texture(uLayD,u); }   // distance, the way out, how deep: smooth
`;
