// Fast water. Light flows over your wall like a river, and your real things are the stones in it: it parts in front of them, is quicker where it is narrow, and turns in circles behind them.
// It is drawn the way a camera sees water when it looks for a long time: every thread of light leaves its whole way behind for a moment. In still water that is silk, in fast water it is wire.
// On top of it, lights race along your real edges and jump from one thing to the next. When the drummer's record is cut and a piece of it comes twice, they run the same stretch twice, and when it runs backwards, so does the river.
// Down below it is slow. There the light lies on the bottom in a net, a low note goes through it like a wave, and every note of the piano is a drop that falls in.
import { NOISE, ROOM, DOWN, Dust } from './stage.js';
import { Reader } from './reader.js';
import { isles } from './sunday.js';
import { ground } from './ground.js';
import { traces } from './edges.js';
const RINGS = 8, R = Math.random, { sin, cos, abs, min, max, hypot, floor, ceil, exp, sqrt, PI } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n, pick = a => a[R() * a.length | 0];

const FADE = `uniform sampler2D uSrc; uniform vec2 uTx; uniform float uKeep; out vec4 o; void main(){ vec3 c=texture(uSrc,gl_FragCoord.xy*uTx).rgb; if(any(isnan(c))) c=vec3(0); o=vec4(max(c*uKeep-.0004,0.),1); }`;
// uRi: a drop: where, how far its ring has come, how high it still is. uLow: the low note, and how far its wave has risen
const FS = NOISE + ROOM + `out vec4 o; uniform sampler2D uTr,uBl; uniform vec4 uRi[${RINGS}]; uniform vec3 uCd,uCm,uCw; uniform vec2 uLow; uniform float uDeep,uFl,uFall,uMist;
float net(vec2 p,float t){ mat2 m=mat2(.80,.60,-.60,.80); float v=0.,a=1.,s=0.; vec2 q=p; for(int i=0;i<3;i++){ q=m*q*1.42+vec2(t*.21,-t*.16); float n=vn(vec3(q+v*.9,t*(.5+.2*float(i)))); v+=a*(1.-abs(2.*n-1.)); s+=a; a*=.72; } v/=s; return pow(smoothstep(.40,1.02,v),2.6); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } int k=wallOf(u); float lum=.5+.5*S.a,ed=smoothstep(.15,.9,S.g),up=rise(u); vec3 nn=facing(u,k,1.5),c=vec3(0);
  // a ring bends whatever is seen through it
  vec2 off=vec2(0); float hi=0.; for(int i=0;i<${RINGS};i++){ vec4 r=uRi[i]; if(r.w<.004) continue; vec2 e=p-r.xy; float l=length(e),w=.014+.05*r.z,q=(l-r.z)/w; if(abs(q)>3.) continue; float g=exp(-q*q)*r.w; off+=e/max(l,.01)*g*q*.055; hi+=g*(.35+.65*max(0.,q))+r.w*exp(-l*l*2600.)*smoothstep(.12,.0,r.z); }
  vec2 v=u+off/vec2(uAsp,1.); vec3 tr=texture(uTr,v).rgb,bl=texture(uBl,v).rgb; c+=tr*(.42+.58*lum);
  // what flows by lights what it flows round
  float dl=max(0.,dot(nn,normalize(-uC[k]*.75+uN[k]*.55))),sl=max(0.,dl-.62)*2.2,n1=uDeep>.004||uLow.x>.01?net(p*2.3+up*2.2+off*4.,uT*.11):0.; c+=bl*(ed*2.1+.55*dl)*lum;
  // the bottom: a net of light, slow, pushed aside by whatever stands out
  if(uDeep>.004){ vec3 dc=mix(uCd,uCm,.35+.5*n1)+uCw*n1*n1*n1*.45; c+=dc*uDeep*(.030+n1*.68)*(.35+.65*dl+ed*.35)*lum; }
  // the low note comes up from below
  float y=(p.y-(.62-uLow.y*1.25))/.20; c+=mix(uCd,uCm,.6)*uLow.x*exp(-y*y)*(.035+.95*n1+sl+ed*.9)*lum;
  c+=mix(uCm,uCw,.75)*hi*(.10+.45*dl+ed*.9)*lum; c+=uCw*uFl*(ed*.8+.10*dl)*lum;
  // what hangs in the air under a waterfall
  if(uMist>.004){ float m=fbm(vec3(p*vec2(2.1,2.8)-vec2(uT*.05,-uT*.07),uT*.13)); c+=mix(uCm,uCw,.55)*uMist*smoothstep(-.12,.55,p.y+.34*(m-.5))*(.25+.9*m)*.30*lum; }
  o=vec4(max(c,0.)*uK,1); }`;

// How water goes round what is really there: once to the right, and once straight down. Worked out from lines that never cross a real thing, so nothing ever flows into one. And behind each of them eddies come off, now on one side, now on the other
export class Current {
  constructor(s) {
    const I = this.I = isles(s), { W, H, L, F } = I, gw = this.w = W >> 1, gh = this.h = H >> 1, n = gw * gh; this.asp = s.e.asp; this.s = s; const lines = [1, 0].map(v => { const f = new Float32Array(W * H); for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j++) { const q = v ? I.Y(y) : I.X(x); let a = q; for (let i = 0; i < L.length; i++) a += F[i][j] * (L[i].at[v] - q); f[j] = a; } return f; });
    const make = (f, down) => { const o = new Float32Array(n * 2), c = 1 / H; for (let y = 0, j = 0; y < gh; y++) for (let x = 0; x < gw; x++, j++) { const X = clamp(x * 2, 1, W - 3), Y = clamp(y * 2, 1, H - 3), at = (a, b) => (f[(Y + b) * W + X + a] + f[(Y + b + 1) * W + X + a] + f[(Y + b) * W + X + a + 1] + f[(Y + b + 1) * W + X + a + 1]) / 4, dx = (at(1, 0) - at(-1, 0)) / 2 / c, dy = (at(0, 1) - at(0, -1)) / 2 / c; let u = down ? -dy : dy, v = down ? dx : -dx; const l = hypot(u, v), m = l > 2.6 ? 2.6 / l : 1; o[j * 2] = u * m; o[j * 2 + 1] = v * m; } return o; };
    this.A = make(lines[0], false); this.B = make(lines[1], true); this.line = lines; this.G = new Float32Array(n * 2); this.free = new Float32Array(n); for (let y = 0, j = 0; y < gh; y++) for (let x = 0; x < gw; x++, j++) { let m = 0; for (const f of F) m = max(m, f[y * 2 * W + x * 2]); this.free[j] = 1 - m ** 1.5; }
    this.E = []; this.src = L.filter(q => q.a > .002 && q.a < .14).map(q => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const j of q.J) { const x = I.X(j % W), y = I.Y(j / W | 0); x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } return { q, x0, x1, y0, y1, side: 1 }; }); this.sx = [0, 1, 2].map(() => new Float32Array(gw * 2)); this.sy = [0, 1, 2].map(() => new Float32Array(gh * 2));
  }
  shed(fall = 0, v = 1) { if (!this.src.length) return; const q = pick(this.src), g = q.side *= -1, h = (q.y1 - q.y0) / 2, w = (q.x1 - q.x0) / 2; this.E.push(fall > .5 ? { x: (q.x0 + q.x1) / 2 + g * w * .8, y: q.y1 + .02, g: g * .020 * v, a: 0, r: clamp(w * .5, .025, .07) } : { x: q.x1 + .02, y: (q.y0 + q.y1) / 2 + g * h * (q.q.low ? -.8 : .8), g: -g * .020 * v, a: 0, r: clamp(h * .5, .025, .07) }); if (this.E.length > 12) this.E.shift(); }
  // speed: how fast it goes far from everything. hand: a stone that somebody holds in it
  step(dt, t, { speed, fall, turb, hand }) {
    const { w, h, A, B, G, free, asp, E } = this, a = 1 - fall; for (let i = 0; i < 3; i++) { const kx = [5.1, 8.7, 14.3][i], ky = [6.7, 11.9, 9.1][i], p = t * [.50, -.71, .93][i] + i * 2, q = t * [-.37, .59, .83][i] + i, m = turb * [.45, .35, .25][i]; for (let x = 0; x < w; x++) { const z = ((x + .5) / w - .5) * asp * kx + p; this.sx[i][x * 2] = sin(z) * m * ky / 9; this.sx[i][x * 2 + 1] = cos(z) * m * kx / 9; } for (let y = 0; y < h; y++) { const z = ((y + .5) / h - .5) * ky + q; this.sy[i][y * 2] = cos(z); this.sy[i][y * 2 + 1] = sin(z); } }
    for (const e of E) { e.a += dt; const [u, v] = this.at(e.x, e.y); e.x += u * dt * .7; e.y += v * dt * .7; e.r += dt * .012; } this.E = E.filter(e => e.a < 3.2 && abs(e.x) < asp * .6 && e.y < .6); const V = this.E, sg = min(1, abs(speed) * 2.2) * Math.sign(speed || 1);
    const [x0, x1, x2] = this.sx, [y0, y1, y2] = this.sy; for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) { const k = j * 2, f = free[j]; let u = (A[k] * a + B[k] * fall) * speed, v = (A[k + 1] * a + B[k + 1] * fall) * speed; if (f > .02) { u += f * (x0[x * 2] * y0[y * 2] + x1[x * 2] * y1[y * 2] + x2[x * 2] * y2[y * 2]); v -= f * (x0[x * 2 + 1] * y0[y * 2 + 1] + x1[x * 2 + 1] * y1[y * 2 + 1] + x2[x * 2 + 1] * y2[y * 2 + 1]); } G[k] = u; G[k + 1] = v; }
    for (const e of V) { const g = e.g * min(1, e.a * 4) * min(1, (3.2 - e.a) * 1.2) * sg * 5, r2 = e.r * e.r, X = (e.x / asp + .5) * w, Y = (e.y + .5) * h, m = ceil(.17 * h); for (let y = max(0, Y - m | 0); y < min(h, Y + m); y++) for (let x = max(0, X - m | 0); x < min(w, X + m); x++) { const dx = (x + .5 - X) / h, dy = (y + .5 - Y) / h, q = g / (dx * dx + dy * dy + r2), k = (y * w + x) * 2, f = free[y * w + x] * exp(-(dx * dx + dy * dy) * 90); G[k] -= dy * q * f; G[k + 1] += dx * q * f; } }
    if (hand) { const X = (hand.x / asp + .5) * w, Y = (hand.y + .5) * h, m = ceil(.30 * h), R2 = .075 * .075, sp = max(.25, abs(speed)); for (let y = max(0, Y - m | 0); y < min(h, Y + m); y++) for (let x = max(0, X - m | 0); x < min(w, X + m); x++) { const dx = (x + .5 - X) / h, dy = (y + .5 - Y) / h, q = dx * dx + dy * dy + 1e-5, k = (y * w + x) * 2; if (q < R2) { const l = sqrt(q); G[k] = dx / l * sp * 1.2; G[k + 1] = dy / l * sp * 1.2; } else { const z = R2 / q / q, c2 = (dx * dx - dy * dy) * z, s2 = 2 * dx * dy * z; G[k] -= speed * (a * c2 + fall * s2); G[k + 1] -= speed * (a * s2 - fall * c2); } } }
  }
  at(x, y) { const { w, h, G, asp } = this, X = clamp((x / asp + .5) * w - .5, 0, w - 1.01), Y = clamp((y + .5) * h - .5, 0, h - 1.01), i = X | 0, j = Y | 0, a = X - i, b = Y - j, k = (j * w + i) * 2, n = k + w * 2, c = (1 - a) * (1 - b), d = a * (1 - b), e = (1 - a) * b, f = a * b; return [G[k] * c + G[k + 2] * d + G[n] * e + G[n + 2] * f, G[k + 1] * c + G[k + 3] * d + G[n + 1] * e + G[n + 3] * f]; }
  solid(x, y) { const { I, asp } = this, u = (x / asp + .5) * I.W | 0, v = (y + .5) * I.H | 0; return u < 0 || v < 0 || u >= I.W || v >= I.H || I.id[v * I.W + u] >= 0; }
  lane(x, y, fall) { const { I, asp, line } = this, u = clamp((x / asp + .5) * I.W | 0, 0, I.W - 1), v = clamp((y + .5) * I.H | 0, 0, I.H - 1); return line[fall > .5 ? 1 : 0][v * I.W + u]; }
}

// Lights that race along the real edges. Where a line ends they jump to the next one, if there is one close by, and if not, they fly off
export class Racers {
  constructor(s, most = 110) {
    this.s = s; this.gap = .006; this.most = most; const T = this.T = traces(s, { gap: this.gap, most: 3200, few: 36 }).filter(t => t.n > 18); this.L = []; this.sum = T.reduce((v, t) => v + t.n, 0);
    for (const t of T) t.on = [0, t.n - 1].map(e => { const x = t.P[e * 2], y = t.P[e * 2 + 1], L = []; for (const o of T) { if (o === t) continue; let b = 9, at = 0; for (let i = 0; i < o.n; i += 2) { const d = hypot(o.P[i * 2] - x, o.P[i * 2 + 1] - y); if (d < b) { b = d; at = i; } } if (b < .12) L.push({ o, at, b }); } return L.sort((p, q) => p.b - q.b).slice(0, 3); });
  }
  any() { let r = R() * this.sum; for (const t of this.T) if ((r -= t.n) <= 0) return t; return this.T[0]; }
  launch(k, o = {}) { if (!this.T.length) return; const t = o.t || this.any(), i = o.i ?? (R() < .5 ? 0 : t.n - 1), d = o.d || (t.shut ? (R() < .5 ? 1 : -1) : i < t.n * .06 ? 1 : i > t.n * .94 ? -1 : R() < .5 ? 1 : -1); this.L.push({ t, i, d, k, v: (o.v || 1) * mix(.8, 1.25, R()), a: 0, life: (o.life || 1) * mix(.7, 1.3, R()), w: o.w || 0, c: o.c || 0, off: (R() - .5) * .011, x: null, y: null }); if (this.L.length > this.most) this.L.shift(); }
  // one stroke of the snare drum: from one place on an edge to both sides
  burst(k, o = {}) { if (!this.T.length) return; const t = this.any(), i = R() * (t.n - 1) | 0; this.launch(k, { ...o, t, i, d: 1, w: 1 }); this.launch(k, { ...o, t, i, d: -1, w: 1 }); return [t.P[i * 2], t.P[i * 2 + 1]]; }
  // back to where they were, so many heights of the picture ago
  again(far) { for (const r of this.L) { r.i -= r.d * far * r.v / this.gap; if (r.t.shut) r.i = mod(r.i, r.t.n); else r.i = clamp(r.i, 0, r.t.n - 1); r.x = null; r.a = max(.02, r.a - far * .5); } }
  // seg: draws a piece of the way. off: somebody left the last edge
  step(dt, speed, seg, fly) {
    for (const r of this.L) {
      r.a += dt; let m = abs(speed) * r.v * dt / this.gap; const dir = speed < 0 ? -r.d : r.d; let guard = 0; const e = min(1, r.a * 14) * clamp((r.life - r.a) * 3.5) * r.k; while (m > 0 && guard++ < 24 && r.a < r.life) {
        const t = r.t, q = min(m, 2.5); m -= q; let i = r.i + dir * q; if (t.shut) i = mod(i, t.n - 1); else if (i < 0 || i > t.n - 1) { const N = t.on[i < 0 ? 0 : 1]; if (N.length && R() < .85) { const { o, at } = N[R() * R() * N.length | 0]; r.t = o; i = at; r.d = (at < o.n * .12 ? 1 : at > o.n * .88 ? -1 : R() < .5 ? 1 : -1) * (speed < 0 ? -1 : 1); } else { fly?.(r); r.a = r.life; break; } }
        const j = min(r.t.n - 2, floor(i)), f = i - j, P = r.t.P, ax = P[j * 2], ay = P[j * 2 + 1], bx = P[j * 2 + 2], by = P[j * 2 + 3], tx = bx - ax, ty = by - ay, l = hypot(tx, ty) || 1, x = ax + tx * f - ty / l * r.off, y = ay + ty * f + tx / l * r.off; if (r.x !== null && hypot(x - r.x, y - r.y) < .14) seg(r.x, r.y, x, y, e, r); r.vx = (x - (r.x ?? x)) / max(dt, .004); r.vy = (y - (r.y ?? y)) / max(dt, .004); r.x = x; r.y = y; r.i = i;
      }
    } this.L = this.L.filter(r => r.a < r.life);
  }
}

const THREADS = 2600, MAX = 9000;
export class FastWater {
  static parts = null;
  static get early() { return [[FS], [FADE], [DOWN]]; }
  constructor(s) {
    this.s = s; this.box = s.box; this.read = new Reader(s); this.parts = this.constructor.parts || ['river', 'racers', 'deep']; this.solo = this.constructor.parts ? this.parts[0] : ''; const on = k => this.parts.includes(k); this.t = 0; this.name = ''; this.C = new Current(s); this.W = on('racers') ? new Racers(s) : null; this.dust = new Dust(s, 420); this.D = new Float32Array(ceil(MAX / 512) * 512 * 8); this.n = 0; this.adt = 0; this.ring = Array.from({ length: RINGS }, () => ({ x: 0, y: 0, r: 9, b: 0 })); this.rn = 0;
    this.N = on('river') || on('falls') ? THREADS : 0; const N = this.N; this.x = new Float32Array(N); this.y = new Float32Array(N); this.a = new Float32Array(N).fill(9); this.life = new Float32Array(N).fill(1); this.b = new Float32Array(N); this.k = new Uint8Array(N); this.hot = new Float32Array(N); this.ledge = ground(s).lines(s.box).filter(l => l.x1 - l.x0 > .06);
    Object.assign(this, { speed: .1, many: .2, stay: 1, fall: this.solo === 'falls' ? 1 : 0, deep: 0, mist: 0, push: 0, foam: 0, low: 0, lowA: 1, back: 0, wait: 0, fl: 0, bps: 2.8, beat: 0 }); this.size();
  }
  size() { const { s } = this, { G } = s; this.drop(); this.w = s.w; this.h = s.h; this.A = s.target(this.w, this.h); this.Z = s.target(this.w, this.h); this.Q = [2, 4, 8].map(k => s.target(max(8, this.w / k | 0), max(8, this.h / k | 0))); void G; this.clean = true; }
  drop() { const { G } = this.s; for (const q of [this.A, this.Z, ...(this.Q || [])]) if (q) G.free(q); this.A = this.Z = this.Q = null; }
  resize() { this.size(); } free() { this.drop(); }
  // the darkest color is the bottom, the palest is foam, what is between them is water, and one that is warm is a light that somebody carries
  colors() { const P = this.pal, c = [0, 1, 2, 3, 4].map(i => { const v = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = max(...v, .04), up = (.55 + .45 * m) / m; return v.map(q => q * up); }), y = v => v[0] * .3 + v[1] * .6 + v[2] * .1, o = c.slice().sort((a, b) => y(a) - y(b)), warm = c.slice().sort((a, b) => (b[0] - b[2]) - (a[0] - a[2])); const w = o[4].map(v => mix(v, 1, .25)), rest = c.filter(v => v !== o[4] && v !== warm[0]).sort((a, b) => (b[2] + b[1] - b[0]) - (a[2] + a[1] - a[0])); return { d: rest[0], m: rest[1] || rest[0], w, a: warm[0], b: warm[1] === o[4] ? warm[2] : warm[1] }; }
  drip(x, y, v, r = 0) { Object.assign(this.ring[this.rn++ % RINGS], { x, y, r, b: v }); }
  spray(n, v = 1) { if (!this.ledge.length) return; for (let i = 0; i < n; i++) { const l = pick(this.ledge), k = R(), x = mix(l.x0, l.x1, k), y = mix(l.y0, l.y1, k), c = this.P5?.w || [1, 1, 1], h = .25 + .45 * R(); this.dust.throw({ x, y: y - .004, vx: (R() - .5) * .28, vy: -(.10 + .34 * R()) * v, life: .5 + .7 * R(), r: .0009 + .0012 * R(), c: c.map(q => q * h), g: 1.1, drag: .5, hop: .1, streak: .012 }); } }
  go(x, y, size = 1) { const [hx, hy] = this.s.e.hub, X = x ?? hx, Y = y ?? hy; this.drip(X, Y, 1.4 * min(1, size)); this.fl = .5 * size; this.push = 1.4; if (this.W) for (let i = 0; i < 6; i++) this.W.burst(1); for (let i = 0; i < 26; i++) { const a = R() * TAU, v = .15 + .5 * R(), c = this.P5?.w || [1, 1, 1]; this.dust.throw({ x: X, y: Y, vx: cos(a) * v, vy: sin(a) * v - .2, life: .6 + .7 * R(), r: .0012 + .0014 * R(), c: c.map(q => q * .7), g: 1.2, drag: .6, hop: .15, streak: .012 }); } }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, mine = !A.mine && !this.solo, solo = this.solo, part = A.part || 0, [x0, y0, x1, y1] = this.box, { C, W } = this; this.t += real; this.adt += real; const t = this.t; if (A.beat > this.beat && A.beat < this.beat + 1) this.bps += ((A.beat - this.beat) / max(.001, real) - this.bps) * min(1, real * 2); this.beat = A.beat; this.bps = clamp(this.bps, .6, 4); if (n !== this.name) { this.name = n; if (n === 'arrive') { this.fl = .8; this.push = 1.6; if (W) for (let i = 0; i < 14; i++) W.burst(1.1); this.spray(60, 1.3); } }
    for (const e of A.due) {
      const v = e.v ?? .5, k = e.k, m = e.m ?? 64; if (k === 'hit') { this.push = max(this.push, .5 + .8 * v); C.shed(this.fall, 1); if (W) for (let i = 0; i < 1 + (v > .6) + (v > .9); i++) W.launch(.55 + .6 * v, { c: R() < .7 ? 1 : 2, v: 1.1 }); if (e.of) { this.low = max(this.low, v); } } else if (k === 'snap' || k === 'clap') { this.foam = 1; if (W) { for (let i = 0; i < 2 + 2 * v; i++) { const q = W.burst(.7 + .5 * v, { v: 1.25, life: .7 }); if (q && i === 0) this.drip(q[0], q[1], .5 * v, .01); } } this.spray(5 + 9 * v | 0, .8 + .5 * v); if (R() < .5) C.shed(this.fall, 1.3); } else if (k === 'wire') { if (W && R() < .8) W.launch(.30 + .4 * v, { v: .9, life: .55, w: .5 }); }
      else if (k === 'cut') { const s = e.len || .1; if (e.rev) { this.back = s; W?.again(-.02); } else if (e.roll) { W?.again(.9 * s * 1.4); this.wait = s * .35; } else if (e.jump < 0) W?.again(min(.5, abs(e.jump) * .25 / this.bps * 1.1)); else if (R() < .5) W?.again(.1); }
      else if (k === 'bass') { this.low = max(this.low, .35 + .65 * v); this.lowA = 0; this.lowV = 1 / clamp(e.d || e.len || 1, .7, 3); } else if (k === 'bell' || k === 'pluck' || k === 'arp' && R() < .5) { if (this.parts.includes('deep') || solo) this.drip(mix(x0, x1, .06 + .88 * R()), clamp(mix(y0, y1, .5) - (m - 66) / 40 * (y1 - y0) + (R() - .5) * .1, y0 + .03, y1 - .03), .35 + .55 * v); } else if (k === 'tune' || k === 'blow') { const [hx] = this.s.e.hub; this.sx = mod((this.sx ?? .2) + .13, 1); this.drip(mix(mix(x0, x1, this.sx), hx, .2), clamp(mix(y0, y1, .42) - (m - 72) / 34 * (y1 - y0), y0 + .04, y1 - .04), (k === 'blow' ? .9 : .7) * (.5 + .6 * v)); } else if (k === 'cheer') { this.drip(...this.s.e.hub, 1.2); this.spray(30, 1.2); }
    }
    // ---- how it goes
    const to = (k, v, r) => { this[k] += (v - this[k]) * min(1, real * r); }, lv = M.level ?? .4, K = A.k; if (mine) {
      const S = { drift: [.07, .30, 1.7, 0, .85, 0], stir: [mix(.18, .40, K), mix(.40, .60, K), 1.1, 0, .6, 0], climb: [mix(.42, 1.0, K), mix(.6, 1, K), mix(.8, .34, K), .30 * ease(K * 1.6 - .6), mix(.5, .1, K), .25 * K], hold: [mix(.25, 1.7, K * K), .75, .5, 1, .7, .7], arrive: [0, [1.0, 1, .36, 0, .10, 0], [.72, .95, .66, 0, .22, 0], [.46, 1, 1.2, 1, .55, .8], [1.15, 1, .42, 0, .14, 0], [1.0, .8, .34, 0, .08, 0]][part || 1], glow: [mix(.7, .07, ease(K * 1.5)), mix(.8, .3, K), mix(.6, 1.8, K), 0, mix(.4, .85, K), 0] }[n] || [.5, .7, .6, 0, .4, 0]; this.aim = S; to('speed', S[0], n === 'hold' ? 20 : n === 'arrive' ? 5 : 1.6); to('many', S[1], 2); to('stay', S[2], 2); to('fall', S[3], n === 'hold' ? 9 : 1.6); to('deep', S[4], 1.5); to('mist', S[5], 1.2);
    } else { const go = clamp(.25 + .55 * lv + .5 * (A.tension || 0) + .35 * (A.open || 0)); to('speed', solo === 'falls' ? .25 + .6 * go : .12 + 1.0 * go, 1.2); to('many', solo === 'racers' || solo === 'deep' ? 0 : .35 + .65 * go, 1); to('stay', mix(1.3, .42, go), 1); to('fall', solo === 'falls' ? 1 : 0, 2); to('deep', solo === 'deep' ? 1.35 : solo ? .10 : .4, 1); to('mist', solo === 'falls' ? .7 : 0, 1); }
    this.push *= exp(-real * 5.5); this.foam *= exp(-real * 9); this.fl *= exp(-real * 6); this.low *= exp(-real * 1.7); this.lowA = min(1.4, this.lowA + real * (this.lowV || 1)); this.back = max(0, this.back - real); this.wait = max(0, this.wait - real); for (const q of this.ring) { q.r += real * (.16 + .10 * exp(-q.r * 5)); q.b *= exp(-real * 1.9); }
    const hd = this.s.e.hand, sp = this.speed * (mine || solo ? .74 + .62 * this.push : .8 + .5 * this.push) * (this.back > 0 ? -1.15 : this.wait > 0 ? .1 : 1) * (dt > 0 && real > 0 ? clamp(dt / real, .2, 2.5) : 1); const h = min(real, .05); C.step(h, t, { speed: sp, fall: this.fall, turb: .030 + .085 * min(1, abs(this.speed)), hand: hd?.k > .3 ? hd : null });
    // ---- the threads. What they are drawn with lies in D: strokes that are added to a picture which fades
    const { D } = this; let N = this.n; const seg = (ax, ay, bx, by, r, g, b, w) => { if (N >= MAX) return; const i = N++ * 8, dx = (bx - ax) / 2, dy = (by - ay) / 2, l = hypot(dx, dy) * 2, f = min(1, l / (w * .9)), s = max(0, 1 - w * .72 / max(l, 1e-6)); D[i] = (ax + bx) / 2; D[i + 1] = (ay + by) / 2; D[i + 2] = dx * s; D[i + 3] = dy * s; D[i + 4] = r * f; D[i + 5] = g * f; D[i + 6] = b * f; D[i + 7] = w * 10; }, P = this.P5; if (P && this.N) {
      const { x, y, a, life, b, k, hot } = this, on = this.N * this.many | 0, steps = clamp(ceil(abs(sp) * h / .020), 1, 3), e = h / steps, col = [P.d.map(v => v * 1.5), P.m, P.w, P.a, P.b], free = this.fall, base = max(.05, abs(sp)); for (let i = 0; i < this.N; i++) {
        if (a[i] >= life[i] || x[i] > x1 + .06 || x[i] < x0 - .06 || y[i] > y1 + .06 || y[i] < y0 - .06) { if (i >= on) { a[i] = 9; continue; } const edge = R() < .28; for (let q = 0; q < 4; q++) { x[i] = edge && free < .5 ? (sp < 0 ? x1 : x0 - .03) : mix(x0, x1, R()); y[i] = edge && free >= .5 ? y0 - .02 : mix(y0, y1, R()); if (!C.solid(clamp(x[i], x0, x1), clamp(y[i], y0, y1))) break; } a[i] = 0; life[i] = mix(.8, 2.6, R()) * mix(1.5, 1, min(1, base)); const l = C.lane(x[i], y[i], free), z = .5 + .5 * sin(l * 21 + 2.2 * sin(l * 8.3 + t * .13) + t * .05), dark = clamp((.5 + .5 * sin(l * 34 - t * .21 + 1.7 * sin(l * 13))) * 1.5 - .25) ** 1.4, warm = .5 + .5 * sin(l * 15.7 + t * .17 + 4 + 1.3 * sin(l * 6.1)); b[i] = (.10 + .90 * R() * R()) * (.08 + .92 * dark); k[i] = R() < warm ** 5 * .85 ? (z < .5 ? 3 : 4) : z < .34 ? 0 : z < .84 ? 1 : 2; hot[i] = 0; }
        a[i] += h; const c = col[k[i]], E = b[i] * min(1, a[i] * 5) * clamp((life[i] - a[i]) * 2.4); let X = x[i], Y = y[i]; for (let q = 0; q < steps; q++) { const [u, v] = C.at(X, Y), nx = X + u * e, ny = Y + v * e, q2 = hypot(u, v) / base, w = clamp((q2 - 1.35) * 1.1) * min(1, base * 2) * .75; hot[i] += (max(w, this.foam * .35) - hot[i]) * min(1, e * 14); const f = hot[i], g = E * (.28 + .26 * f) * (1 + (solo ? .9 : .4) * free) / max(1, q2) ** .7; if (E > .02) seg(X, Y, nx, ny, mix(c[0], P.w[0], f) * g, mix(c[1], P.w[1], f) * g, mix(c[2], P.w[2], f) * g, .0021 + .0011 * b[i]); X = nx; Y = ny; if (C.solid(X, Y) && X > x0 && X < x1) { a[i] = life[i]; break; } } x[i] = X; y[i] = Y;
      } }
    if (W && P) W.step(h, (mine ? { drift: .5, stir: .8, climb: mix(.9, 1.5, K), hold: .5, arrive: part === 3 ? .55 : 1.55, glow: mix(1.2, .4, K) }[n] ?? 1 : .55 + 1.0 * clamp(.3 + lv)) * (this.back > 0 ? -1 : 1), (ax, ay, bx, by, e, r) => { const c = r.c === 1 ? P.a : r.c === 2 ? P.b : P.m, w = r.w; seg(ax, ay, bx, by, mix(c[0], P.w[0], w) * e * 1.15, mix(c[1], P.w[1], w) * e * 1.15, mix(c[2], P.w[2], w) * e * 1.15, .0042); }, r => { if (r.vx === undefined) return; const l = hypot(r.vx, r.vy) || 1, c = r.w > .5 ? P.w : P.a; for (let i = 0; i < 4; i++) this.dust.throw({ x: r.x, y: r.y, vx: r.vx / l * (.3 + .5 * R()) + (R() - .5) * .2, vy: r.vy / l * (.3 + .5 * R()) + (R() - .5) * .2, life: .4 + .5 * R(), r: .001 + .001 * R(), c: c.map(v => v * .6 * r.k), g: .9, drag: .8, hop: .2, streak: .014 }); });
    this.n = N; if (this.fall > .6 && R() < real * 26 * this.many) this.spray(2, .7); if ((mine && n === 'arrive' || solo) && R() < real * this.speed * 1.6) C.shed(this.fall, 1); this.dust.step(real);
  }

  draw(U, c) {
    const { s } = this, { G } = s; this.pal = U.uPal; const P = this.P5 = this.colors(), f = L => new Float32Array(L.flat()); if (this.w !== s.w || this.h !== s.h) this.size(); const { w, h } = this;
    // the long exposure: what was there before fades, and the new strokes are added
    s.plain(); const keep = this.clean ? 0 : exp(-min(.1, this.adt) / max(.08, this.stay * (this.solo === 'racers' ? .30 : .42))); this.clean = false; this.adt = 0; G.draw(s.prog('longer', FADE), this.Z, w, h, { uSrc: this.A, uTx: [1 / w, 1 / h], uKeep: keep }); [this.A, this.Z] = [this.Z, this.A]; s.sparks(this.D, this.n, this.A, U); this.n = 0; s.plain(); let a = this.A; for (const q of this.Q) { G.draw(s.prog('fwDown', DOWN), q, q.w, q.h, { uSrc: a, uTx: [1 / q.w, 1 / q.h], uPx: [.5 / q.w, .5 / q.h], uCut: 0 }); a = q; }
    s.add(); G.draw(s.prog('fastwater', FS), c, c.w, c.h, { ...U, uTr: this.A, uBl: a, uRi: f(this.ring.map(q => [q.x, q.y, q.r, q.b])), uCd: P.d, uCm: P.m, uCw: P.w, uLow: [this.low * (this.solo && this.solo !== 'deep' ? .25 : .55), this.lowA], uDeep: this.deep * (.55 + .45 * min(1, this.low + .3)), uFl: this.fl * .7 + this.foam * (this.W || this.solo === 'falls' ? .10 : 0), uFall: this.fall, uMist: this.mist }); this.dust.draw(U, c, U.uK); s.plain();
  }
}
// one thing at a time, for any music
export class Rapids extends FastWater { static parts = ['river']; }
export class RacingEdges extends FastWater { static parts = ['racers']; }
export class UnderWater extends FastWater { static parts = ['deep']; }
export class Waterfall extends FastWater { static parts = ['falls']; }
