// A paper window as wide as the wall. In China windows used to be made of paper, glued to a lattice of sticks, and one of the loveliest kinds is called after cracks in ice: a stick is put in across the frame,
// then a shorter one across each half, and so on, never quite straight. Here the first sticks are put in along your real things, so every one of them ends up in a frame of its own, and only the wall between them is paper.
import { isles } from './sunday.js';
const R = Math.random, { sin, cos, abs, min, max, hypot, sqrt, floor, round, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
export const EDGES = 7, ROWS = EDGES + 2;
const area = V => { let a = 0; for (let i = 0; i < V.length; i++) { const [x, y] = V[i], [p, q] = V[(i + 1) % V.length]; a += x * q - p * y; } return a / 2; };
const middle = V => { let a = 0, x = 0, y = 0; for (let i = 0; i < V.length; i++) { const p = V[i], q = V[(i + 1) % V.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; } return [x / (3 * a), y / (3 * a)]; };
const inside = (V, x, y) => { for (let i = 0; i < V.length; i++) { const [a, b] = V[i], [c, d] = V[(i + 1) % V.length]; if ((c - a) * (y - b) - (d - b) * (x - a) < 0) return false; } return true; };

export class Lattice {
  constructor(s, { small = .0115 } = {}) {
    this.s = s; const I = this.I = isles(s), asp = s.e.asp, [x0, y0, x1, y1] = s.box, thing = (x, y) => { const u = (x / asp + .5) * I.W | 0, v = (y + .5) * I.H | 0; return u < 0 || v < 0 || u >= I.W || v >= I.H ? -1 : I.id[v * I.W + u]; };
    const B = I.L.map((q, i) => { let a = 9, b = 9, c = -9, d = -9; for (const j of q.J) { const x = I.X(j % I.W), y = I.Y(j / I.W | 0); a = min(a, x); b = min(b, y); c = max(c, x); d = max(d, y); } return { i, a, b, c, d, big: q.a > .05 }; });
    const room = (x1 - x0) * (y1 - y0), least = max(small, room / 210); const split = (V, d) => {
      const A = area(V), n = V.length, [mx, my] = middle(V); let xs = 0, ys = 0, xy = 0; for (const [x, y] of V) { xs += (x - mx) ** 2; ys += (y - my) ** 2; xy += (x - mx) * (y - my); } const long = .5 * Math.atan2(2 * xy, xs - ys); const has = B.filter(q => inside(V, clamp(mx, q.a, q.c), clamp(my, q.b, q.d)) || V.some(([x, y]) => x > q.a && x < q.c && y > q.b && y < q.d) || inside(V, q.a, q.b) || inside(V, q.c, q.d)); let best = null, low = 1e9;
      for (let t = 0; t < (has.length ? 90 : 34); t++) {
        let px, py, an, by = 0; if (has.length && t % 3) { const q = has[R() * has.length | 0], e = R() * 4 | 0, m = .010 + .010 * R(); px = e === 0 ? q.a - m : e === 1 ? q.c + m : mix(q.a, q.c, R()); py = e === 2 ? q.b - m : e === 3 ? q.d + m : mix(q.b, q.d, R()); an = (e < 2 ? PI / 2 : 0) + (R() - .5) * (q.big ? .10 : .42); by = 1; if (!inside(V, px, py)) continue; } else { px = mix(mx, V[R() * n | 0][0], .45 * R()); py = mix(my, V[R() * n | 0][1], .45 * R()); an = long + PI / 2 + (R() - .5) * .9; }
        const nx = -sin(an), ny = cos(an), c = nx * px + ny * py, P = [], Q = []; let cut = []; for (let i = 0; i < n; i++) { const a = V[i], b = V[(i + 1) % n], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c; (da >= 0 ? P : Q).push(a); if (da >= 0 !== db >= 0) { const k = da / (da - db), z = [mix(a[0], b[0], k), mix(a[1], b[1], k)]; P.push(z); Q.push(z); cut.push([z, i, k]); } }
        if (cut.length !== 2 || P.length > EDGES || Q.length > EDGES) continue; const a1 = abs(area(P)), a2 = abs(area(Q)), bal = min(a1, a2) / A; if (bal < .10) continue; const z0 = cut[0][0], z1 = cut[1][0], len = hypot(z0[0] - z1[0], z0[1] - z1[1]);
        let v = (.5 - bal) * 2.2 + len / sqrt(A) * .8 + R() * .35; for (const [, i, k] of cut) { const a = V[i], b = V[(i + 1) % n], e = hypot(b[0] - a[0], b[1] - a[1]), co = abs((b[0] - a[0]) * cos(an) + (b[1] - a[1]) * sin(an)) / e; v += max(0, co - .42) * 3.2; const end = min(k, 1 - k) * e; if (end < .022) v += (.022 - end) * 60; }
        let on = 0; const m = max(6, round(len / .014)); let was = -2; for (let i = 0; i <= m; i++) { const id = thing(mix(z0[0], z1[0], i / m), mix(z0[1], z1[1], i / m)); if (id >= 0) { on++; if (id !== was) v += .3; } was = id; } v += on / m * 5.5 - by * (on ? 0 : .55 + .5 * max(0, 1 - d / 5)); if (v < low) { low = v; best = [P, Q]; }
      } return best;
    };
    const m = .006, first = [[x0 + m, y0 + m], [x1 - m, y0 + m], [x1 - m, y1 - m], [x0 + m, y1 - m]], out = [], todo = [[first, 0]]; while (todo.length) {
      const [V, d] = todo.pop(), A = area(V); let c = 0, n = 0; const xs = V.map(p => p[0]), ys = V.map(p => p[1]), a = min(...xs), b = min(...ys), e = max(...xs), f = max(...ys), st = max(.006, sqrt(A) / 9); for (let y = b + st / 2; y < f; y += st) for (let x = a + st / 2; x < e; x += st) if (inside(V, x, y)) { n++; if (thing(x, y) >= 0) c++; } const cover = n ? c / n : 0;
      if (cover > .80 || A < least * .45 || d > 14) { if (cover < .72) out.push({ V, cover }); continue; } if (A < least * (1.0 + 1.1 * R()) && (cover < .02 || cover > .4 || A < least)) { out.push({ V, cover }); continue; } const q = split(V, d); if (!q) { if (cover < .72) out.push({ V, cover }); continue; } for (const p of q) todo.push([area(p) < 0 ? p.reverse() : p, d + 1]);
    }
    this.P = out.slice(0, 500).map(({ V, cover }, i) => { const A = area(V), [x, y] = middle(V), E = V.map(([a, b], j) => { const [c, d] = V[(j + 1) % V.length], l = hypot(c - a, d - b) || 1, nx = -(d - b) / l, ny = (c - a) / l; return [nx, ny, nx * a + ny * b]; }); return { i, V, E, A, x, y, cover, b: 0, to: 0, tone: .3, own: .04 + .42 * R(), hot: 0, open: 0, sd: R(), sway: R() * 6.28 }; });
    const N = this.n = this.P.length; this.D = new Float32Array(512 * ROWS * 4); this.P.forEach((p, i) => { p.E.forEach((e, j) => { const o = (j * 512 + i) * 4; this.D.set([e[0], e[1], e[2], 1], o); }); this.D.set([p.x, p.y, sqrt(p.A), p.sd], ((EDGES + 1) * 512 + i) * 4); }); this.tex = s.G.tex({ w: 512, h: ROWS, ifmt: 'RGBA32F', data: this.D, filter: 'NEAREST' }); this.row = new Float32Array(512 * 4);
    // which pane a place lies in: 0 for none
    const H = 420, W = round(H * asp), D = new Uint8Array(W * H * 4); this.P.forEach((p, i) => { const xs = p.V.map(v => v[0]), ys = p.V.map(v => v[1]), a = max(0, floor((min(...xs) / asp + .5) * W)), c = min(W - 1, Math.ceil((max(...xs) / asp + .5) * W)), b = max(0, floor((min(...ys) + .5) * H)), d = min(H - 1, Math.ceil((max(...ys) + .5) * H)); for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (inside(p.V, ((x + .5) / W - .5) * asp, (y + .5) / H - .5)) { const o = (y * W + x) * 4; D[o] = i + 1 & 255; D[o + 1] = i + 1 >> 8; } }); this.id = s.G.tex({ w: W, h: H, data: D, filter: 'NEAREST' }); void N;
    this.byX = this.P.slice().sort((a, b) => a.x - b.x); this.byX.forEach((p, i) => { p.col = floor(i / this.n * 8); });
  }
  free() { const { G } = this.s; G.free(this.tex); G.free(this.id); }
  // a pane near a place, of those that are not lit yet
  near(x, y, { spread = .10, dark = true } = {}) { let b = null, low = 1e9; for (const p of this.P) { if (p.cover > .5) continue; const v = hypot(p.x - x, (p.y - y) * 1.2) + spread * R() + (dark ? .30 * p.b : 0); if (v < low) { low = v; b = p; } } return b; }
  step(dt, fall = .9) { for (const p of this.P) { if (p.to > p.b) p.b += (p.to - p.b) * min(1, dt * 22); else p.b += (p.to - p.b) * min(1, dt * 6); p.to *= Math.exp(-dt * fall); p.tone += (p.own - p.tone) * min(1, dt * .8) * (p.b < .3 ? 1 : .15); p.hot *= Math.exp(-dt * 2.6); p.open *= Math.exp(-dt * .35); } }
  // how bright each is, sent along
  send(more = 0) { const { g } = this.s, D = this.row; this.P.forEach((p, i) => { D[i * 4] = p.b + more; D[i * 4 + 1] = p.tone; D[i * 4 + 2] = p.hot; D[i * 4 + 3] = p.open; }); g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, EDGES, 512, 1, g.RGBA, g.FLOAT, D); }
}
// for the shader: uPid which pane, uPan what there is to know about each. paperAt gives: how bright the paper is here, its tone, how far it is to the nearest stick, and how hot the pane is
export const PANES = `uniform sampler2D uPid,uPan; uniform float uStick;
vec4 paperAt(vec2 u,vec2 p,out float seam,out vec4 mid){ vec4 q=texture(uPid,u); int n=int(q.r*255.+.5)+int(q.g*255.+.5)*256; seam=0.; mid=vec4(0); if(n==0) return vec4(0); n--; float d=9.,d2=9.; for(int i=0;i<${EDGES};i++){ vec4 e=texelFetch(uPan,ivec2(n,i),0); if(e.w<.5) break; float t=dot(e.xy,p)-e.z; if(t<d){ d2=d; d=t; } else d2=min(d2,t); }
  vec4 v=texelFetch(uPan,ivec2(n,${EDGES}),0); mid=texelFetch(uPan,ivec2(n,${EDGES + 1}),0); float px=uTx.y,w=uStick; seam=smoothstep(w*2.4,w*.6,d); float a=smoothstep(w-px*.5,w+px*1.1,d),sh=1.-.55*exp(-max(0.,d-w)/.0075)-.22*exp(-max(0.,d2-w)/.012); return vec4(v.x*a*sh,v.y,d,v.z*a*sh); }
// the paper itself: long fibres, thicker here and thinner there
float fibre(vec2 p,float sd){ float a=sd*6.283; vec2 e=vec2(cos(a),sin(a)),q=vec2(dot(p,e),dot(p,vec2(-e.y,e.x))); return .74+.36*vn(vec3(q*vec2(26.,210.),sd*9.))+.20*vn(vec3(p*60.,sd*5.+3.))-.12; }
`;
