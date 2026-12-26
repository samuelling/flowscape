// The big scenes. Everything here happens in the room, not on a picture of it: each wall knows where it stands, so lamps hang in the air, pieces fall out towards you,
// and whatever is drawn "behind" the wall is seen through it from where the camera stood, round a corner too.
import { contoursOf } from '../lay.js';
import { Structure } from '../structure.js';

export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+17.3)); }
float h31(vec3 p){ return h21(p.xy+p.z*17.17); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec3(3.1,1.7,.9); a*=.5; } return s; }
`;
// uO + x*uA + y*uC is where a point of the flattened picture stands in the room (x, y from its middle, in heights of the picture), uN looks into the room, uEye is where it is all seen from
export const ROOM = `
uniform sampler2D uSurf,uSkin,uWall; uniform vec3 uO[12],uA[12],uC[12],uN[12],uEye; uniform vec2 uTx,uSt,uWs,uHub; uniform float uT,uDt,uAsp,uTall,uK,uGo,uWind,uKick; uniform vec4 uAud; uniform vec3 uPal[5];
vec3 pal(float t){ t=fract(t)*5.; int i=int(t); float f=smoothstep(0.,1.,fract(t)); return mix(uPal[i],uPal[(i+1)%5],f); }
vec3 lift(vec3 c){ return c/max(max(c.r,max(c.g,c.b)),.05); }
vec2 P2(vec2 u){ return (u-.5)*vec2(uAsp,1.); } vec2 U2(vec2 p){ return p/vec2(uAsp,1.)+.5; }
int wallOf(vec2 u){ return int(texelFetch(uWall,ivec2(clamp(u,vec2(0),vec2(.9999))*uWs),0).r*255.+.5); }
vec3 at3(vec2 p,int k){ return uO[k]+uA[k]*p.x+uC[k]*p.y; }
float rise(vec2 u){ return clamp(texture(uSurf,u).r,-.6,1.5)*uTall; }
vec3 facing(vec2 u,int k,float s){ vec2 d=uSt*1.5; float gx=texture(uSurf,u+vec2(d.x,0)).r-texture(uSurf,u-vec2(d.x,0)).r, gy=texture(uSurf,u+vec2(0,d.y)).r-texture(uSurf,u-vec2(0,d.y)).r; vec3 n=normalize(vec3(-gx*s,-gy*s,.12)); return n.x*uA[k]+n.y*uC[k]+n.z*uN[k]; }
// a thing in the room, as it falls on wall k when seen from the eye
vec4 onto(vec3 X,int k){ vec3 d=X-uEye; float D=-dot(uO[k]-uEye,uN[k]), w=-dot(d,uN[k])/D; vec3 e=uEye-uO[k]; return vec4((dot(e,uA[k])*w+dot(d,uA[k]))*2./uAsp,(dot(e,uC[k])*w+dot(d,uC[k]))*2.,w*1.0067-.0801,w); }
`;
// What is hidden by the real things in front of it. w: how deep the wall is where it stands, and which thing it belongs to itself. uFront is the stage's front map
export const HID = `uniform sampler2D uSurf,uFront; uniform vec2 uTx; float hid(vec2 fc,vec2 w){ vec2 u=fc*uTx; float r=texture(uSurf,u).r-w.x,f=texture(uFront,u).r*255.; return (1.-smoothstep(.045,.085,r))*(f>.5&&abs(f-w.y)>.5&&r>.008?0.:1.); }`;
export const DOWN = `uniform sampler2D uSrc; uniform vec2 uTx,uPx; uniform float uCut; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec3 c=vec3(0); for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec3 s=texture(uSrc,u+(vec2(x,y)*2.-1.)*uPx).rgb; if(any(isnan(s))||any(isinf(s))) s=vec3(0); if(uCut>0.){ float l=max(s.r,max(s.g,s.b)); s*=smoothstep(uCut*.4,uCut*1.6,l)/(1.+l*.12); } c+=s; } c*=.5; c+=texture(uSrc,u).rgb*(uCut>0.?0.:2.)*.5*.0; o=vec4(c*.5,1); }`;
export const UP = `uniform sampler2D uSrc; uniform vec2 uTx,uPx; uniform float uGain; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec3 c=texture(uSrc,u).rgb*4.; for(int i=0;i<4;i++){ vec2 a=i<2?vec2(float(i)*2.-1.,0):vec2(0,float(i)*2.-5.); c+=texture(uSrc,u+a*uPx).rgb*2.; vec2 b=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); c+=texture(uSrc,u+b*uPx).rgb; } o=vec4(c/16.*uGain,1); }`;
const COPY = `uniform sampler2D uSrc; uniform vec2 uTx,uFit; uniform float uGain,uPow; out vec4 o; void main(){ vec2 u=(gl_FragCoord.xy*uTx-.5)*uFit+.5; vec3 c=texture(uSrc,u).rgb; if(any(isnan(c))) c=vec3(0); if(uPow!=1.) c=pow(c,vec3(uPow)); o=vec4(c*uGain,1); }`;
// sparks: short strokes of light, each drawn along the way it is going
const SPARK_V = ROOM + `uniform sampler2D uDots; uniform int uRow; out vec2 q; out vec4 c; void main(){ int i=gl_VertexID/6, v=gl_VertexID%6; vec4 a=texelFetch(uDots,ivec2(i%uRow*2,i/uRow),0), b=texelFetch(uDots,ivec2(i%uRow*2+1,i/uRow),0); vec2 e=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); float L=length(a.zw), r=fract(b.w)*.1; vec2 d=L>1e-5?a.zw/L:vec2(1,0); float s=r+L; q=e; q.x*=s/r; c=vec4(b.rgb,s/r); vec2 p=a.xy+d*e.x*s+vec2(-d.y,d.x)*e.y*r; gl_Position=r>0.?vec4(p.x*2./uAsp,p.y*2.,0,1):vec4(9,9,9,1); }`;
const SPARK_F = `in vec2 q; in vec4 c; out vec4 o; void main(){ float x=max(0.,abs(q.x)-(c.w-1.)); float d=x*x+q.y*q.y; o=vec4(c.rgb*(exp(-d*7.)*1.2+max(0.,1.-d)*.10),1); }`;

export class Stage {
  constructor(e) { this.e = e; this.G = e.gl; this.g = e.gl.g; this.P = {}; this.on = new Map(); this.q = 1; this.ms = 12; this.since = 26; this.wind = 0; this.ago = 99; this.vao = this.g.getParameter(this.g.VERTEX_ARRAY_BINDING); this.prog('copy', COPY); }
  static early = [[COPY], [DOWN], [UP], [SPARK_F, SPARK_V]];
  close() { this.B?.free(); this.B = null; for (const s of this.on.values()) s.free?.(); for (const k of ['wall', 'c', 'b1', 'b2', 'b3', 'b4', 'dots']) this.G.free(this[k]); this.G.free(this.lines?.B?.tex); this.G.free(this.lines?.F?.tex); this.G.free(this.lines?.O?.tex); return null; }
  prog(name, fs, vs) { return (this.G.made ||= {})[name] ||= this.G.prog(fs, vs); }   // kept with the canvas, so coming back costs nothing
  // the wall, as this needs it
  meet() {
    const e = this.e, S = e.surface; if (this.S === S) return; for (const s of this.on.values()) s.free?.(); this.on.clear(); this.S = S; const G = this.G, n = S.mw * S.mh, w = new Uint8Array(n * 4), R = this.R = S.wall ? S.room : null;
    if (R) { const W = S.wall.slice(), Q = []; for (let j = 0; j < n; j++) if (W[j] !== 255) Q.push(j); for (let h = 0; h < Q.length; h++) { const j = Q[h], x = j % S.mw; for (const k of [x ? j - 1 : -1, x < S.mw - 1 ? j + 1 : -1, j - S.mw, j + S.mw]) if (k >= 0 && k < n && W[k] === 255) { W[k] = W[j]; Q.push(k); } } for (let j = 0; j < n; j++) w[j * 4] = W[j] === 255 ? 0 : W[j]; }
    G.free(this.wall); this.wall = G.tex({ w: S.mw, h: S.mh, data: w, filter: 'NEAREST' }); const L = R?.place || [{ O: [0, 0, 1.7], A: [1, 0, 0], C: [0, 1, 0], n: [0, 0, -1], d: 1.7 }], f = k => new Float32Array(Array.from({ length: 12 }, (_, i) => (L[i] || L[0])[k]).flat()); this.walls = L; this.m = L.length; this.where = w;
    this.U = { uWall: this.wall, uWs: [S.mw, S.mh], uSt: [1 / S.mw, 1 / S.mh], uO: f('O'), uA: f('A'), uC: f('C'), uN: f('n'), uEye: [0, 0, 0] }; this.tall = R ? Math.max(.02, Math.min(.35, R.tall || .1)) : .085; G.free(this.lines?.B?.tex); G.free(this.lines?.F?.tex); G.free(this.lines?.O?.tex); this.lines = null;
    const { lo, hi } = e.way; this.box = [lo[0], lo[1], hi[0], hi[1]]; this.cn = null;
  }
  // the lines on the wall and the shapes they make, worked out when somebody first asks
  get K() { this.lines ||= {}; return this.lines.K ||= contoursOf(this.S); }
  get Z() { this.lines ||= {}; return this.lines.Z ||= this.e.figs?.Z || new Structure(this.K, this.S); }
  // Things with an outline of their own that stand out, however little: a clock, a frame, a plate. Each pixel says which one it belongs to (0: none), the smallest on top, so that what grows or flies behind them is hidden by them
  get front() {
    this.lines ||= {}; if (this.lines.F) return this.lines.F; const S = this.S, w = S.mw, h = S.mh, d = new Uint8Array(w * h * 4), T = Math.PI * 2; let n = 0;
    for (const l of [...this.Z.loops].sort((a, b) => b.m - a.m)) { const at = a => { const k = ((a / T * 96) % 96 + 96) % 96, i = k | 0; return l.r[i] + (l.r[(i + 1) % 96] - l.r[i]) * (k - i); }, deep = q => { const L = []; for (let i = 0; i < 48; i++) { const a = i / 48 * T, r = at(a) * q, x = Math.round(l.x + Math.cos(a) * r), y = Math.round(l.y + Math.sin(a) * r), j = (y * w + x) * 4; if (x >= 0 && y >= 0 && x < w && y < h && S.surf[j + 2] > 0) L.push(S.surf[j]); } L.sort((a, b) => a - b); return L.length > 8 ? L[L.length >> 1] : null; }, a = deep(.82), b = deep(1.22); if (a === null || b === null || a - b < .014) continue; n++; const R = Math.max(...l.r) + 1; for (let y = Math.max(0, l.y - R | 0); y < Math.min(h, l.y + R); y++) for (let x = Math.max(0, l.x - R | 0); x < Math.min(w, l.x + R); x++) { const dx = x - l.x, dy = y - l.y; if (Math.hypot(dx, dy) < at(Math.atan2(dy, dx)) + .6) d[(y * w + x) * 4] = n * 20; } }
    return this.lines.F = { d, n, tex: this.G.tex({ w, h, data: d, filter: 'NEAREST' }) };
  }
  // What stands before what. For every place: whether something real stands in front of the deepest there is around it (r, and the same with soft edges: g), and how far it is to the nearest such thing (b, .12 and more is 1). So light can come from behind it all
  get open() {
    this.lines ||= {}; if (this.lines.O) return this.lines.O; const S = this.S, asp = this.e.asp, h = 180, w = Math.round(h * asp), F = this.front.d, gw = 40, gh = 22, B = new Float32Array(gw * gh).fill(NaN), at = (x, y) => { const X = Math.min(S.mw - 1, Math.max(0, x * S.mw | 0)), Y = Math.min(S.mh - 1, Math.max(0, y * S.mh | 0)); return Y * S.mw + X; };
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const L = []; for (let a = 0; a < 260; a++) { const q = a * 2.39996, r = .30 * Math.sqrt((a + .5) / 260), x = (i + .5) / gw + Math.cos(q) * r / asp, y = (j + .5) / gh + Math.sin(q) * r; if (x < 0 || y < 0 || x >= 1 || y >= 1) continue; const k = at(x, y) * 4; if (S.surf[k + 2] > 0) L.push(S.surf[k]); } if (L.length > 12) { L.sort((a, b) => a - b); B[j * gw + i] = L[L.length * .16 | 0]; } }
    for (let k = 0; k < 40 && B.some(v => v !== v); k++) { const Q = B.slice(); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (Q[j * gw + i] !== Q[j * gw + i]) { let s = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, v = x >= 0 && y >= 0 && x < gw && y < gh ? Q[y * gw + x] : NaN; if (v === v) { s += v; n++; } } if (n) B[j * gw + i] = s / n; } } for (let i = 0; i < B.length; i++) if (B[i] !== B[i]) B[i] = 0;
    for (let k = 0; k < 2; k++) { const Q = B.slice(); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < gw && y < gh) { s += Q[y * gw + x]; n++; } } B[j * gw + i] = s / n; } }
    const base = (x, y) => { const X = Math.min(gw - 1.001, Math.max(0, (x / asp + .5) * gw - .5)), Y = Math.min(gh - 1.001, Math.max(0, (y + .5) * gh - .5)), i = X | 0, j = Y | 0, a = X - i, b = Y - j, k = j * gw + i; return (B[k] * (1 - a) + B[k + 1] * a) * (1 - b) + (B[k + gw] * (1 - a) + B[k + gw + 1] * a) * b; };
    let m = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = at((x + .5) / w, (y + .5) / h) * 4, d = S.surf[k] - base(((x + .5) / w - .5) * asp, (y + .5) / h - .5); if (S.surf[k + 2] <= 0) continue; const t = Math.min(1, Math.max(0, (d - .030) / .035)); m[y * w + x] = Math.max(t * t * (3 - 2 * t), F[k] && d > .010 ? .9 : 0); }
    // a chimney breast is wall, too: one flat face that goes on past the top of the picture, and of which only the rims seem to stand in front. Those are taken back
    { const Z = new Float32Array(w * h), ok = new Uint8Array(w * h), id = new Int32Array(w * h), off = new Uint8Array(w * h); let top = h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = at((x + .5) / w, (y + .5) / h) * 4, j = y * w + x; Z[j] = S.surf[k]; if (S.surf[k + 2] > 0) top = Math.min(top, y); ok[j] = F[k] ? 2 : S.surf[k + 2] > 0 && S.surf[k + 1] < .5 ? 1 : 0; } let n = 0, any = false; for (let k = 0; k < id.length; k++) { if (id[k] || ok[k] !== 1) continue; const Q = [k]; id[k] = ++n; let up = 0, on = 0; for (let i = 0; i < Q.length; i++) { const j = Q[i], x = j % w, y = j / w | 0; if (m[j] > .25) on++; if (y < top + 3) up++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !id[q] && ok[q] === 1 && Math.abs(Z[q] - Z[j]) < .010) { id[q] = n; Q.push(q); } } } if (on && on < Q.length * .6 && up > h * .45) { any = true; for (const j of Q) { off[j] = 1; m[j] = 0; } } }
      for (let r = 0; any && r < 6; r++) { const L = []; for (let j = 0; j < m.length; j++) if (!off[j] && !ok[j] && m[j] > .25) for (const q of [j - 1, j + 1, j - w, j + w]) if (q >= 0 && q < m.length && off[q] && Math.abs(Z[q] - Z[j]) < .035) { L.push(j); break; } for (const j of L) { off[j] = 1; m[j] = 0; } } }
    { const seen = new Uint8Array(w * h); for (let k = 0; k < m.length; k++) { if (seen[k] || m[k] <= .25) continue; const Q = [k]; seen[k] = 1; let most = 0; for (let i = 0; i < Q.length; i++) { const j = Q[i], x = j % w, y = j / w | 0; most = Math.max(most, m[j]); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !seen[q] && m[q] > .25) { seen[q] = 1; Q.push(q); } } } if (Q.length < 46 || most < .5) for (const j of Q) m[j] = 0; } }   // a grain in the plaster is not a thing
    const D = new Float32Array(w * h); for (let i = 0; i < D.length; i++) D[i] = m[i] > .5 ? 0 : 99; const rel = (j, k, c) => { if (k >= 0 && k < D.length && D[k] + c < D[j]) D[j] = D[k] + c; }; for (let j = 0; j < D.length; j++) { rel(j, j - 1, 1); rel(j, j - w, 1); rel(j, j - w - 1, 1.41); rel(j, j - w + 1, 1.41); } for (let j = D.length - 1; j >= 0; j--) { rel(j, j + 1, 1); rel(j, j + w, 1); rel(j, j + w + 1, 1.41); rel(j, j + w - 1, 1.41); }
    const T = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h) { const v = a || b ? 1 : 3; s += m[Y * w + X] * v; n += v; } } const k = (y * w + x) * 4; T[k] = s / n * 255; T[k + 2] = Math.min(1, D[y * w + x] / h / .12) * 255; T[k + 3] = 255; }
    { let a = m.slice(), b = new Float32Array(w * h); const N = 3; for (let q = 0; q < 2; q++) { for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { let t = 0; for (let i = -N; i <= N; i++) t += a[y * w + Math.min(w - 1, Math.max(0, x + i))]; b[y * w + x] = t / (2 * N + 1); } } for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let t = 0; for (let i = -N; i <= N; i++) t += b[Math.min(h - 1, Math.max(0, y + i)) * w + x]; a[y * w + x] = t / (2 * N + 1); } } for (let i = 0; i < a.length; i++) T[i * 4 + 1] = a[i] * 255; }
    // where nearly all there is stands in front, a house against the sky, that is the wall: nothing could be seen behind it. shut: 1 if things hide what is behind them, 0 if it is thrown right onto them
    let on = 0, al = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (S.surf[at((x + .5) / w, (y + .5) / h) * 4 + 2] > 0) { al++; on += m[y * w + x] > .5 ? 1 : 0; } const share = al ? on / al : 0, shut = Math.min(1, Math.max(0, (.78 - share) / .22));
    return this.lines.O = { w, h, m, base, share, shut, at: (x, y) => { const X = (x / asp + .5) * w | 0, Y = (y + .5) * h | 0; return X >= 0 && Y >= 0 && X < w && Y < h ? m[Y * w + X] : 0; }, tex: this.G.tex({ w, h, data: T }) };
  }
  // surface pixels to p, and back
  p(x, y) { return [(x / this.S.mw - .5) * this.e.asp, y / this.S.mh - .5]; }
  px(x, y) { return [(x / this.e.asp + .5) * this.S.mw, (y + .5) * this.S.mh]; }
  kOf(x, y) { const [X, Y] = this.px(x, y); return this.where[(Math.max(0, Math.min(this.S.mh - 1, Y | 0)) * this.S.mw + Math.max(0, Math.min(this.S.mw - 1, X | 0))) * 4]; }
  lit(x, y) { const [X, Y] = this.px(x, y), S = this.S; return X >= 0 && Y >= 0 && X < S.mw && Y < S.mh && S.mask[(Y | 0) * S.mw + (X | 0)] > 127; }
  at3(x, y, off = 0) { const W = this.walls[this.kOf(x, y)], P = W.O.map((v, i) => v + W.A[i] * x + W.C[i] * y); return off ? P.map(v => v * (1 - off / Math.hypot(...P))) : P; }   // off: this far in front of it, towards the eye
  // How things go: tension gathers, then it breaks. A score that says where it is going leads; otherwise it breathes by itself, and goes on a beat
  direct(dt, M) {
    const A = M.arc, to = (v, r) => { this.wind += (v - this.wind) * Math.min(1, dt * r); }; this.since += dt; this.ago += dt;
    if (A) { to(A.name === 'climb' ? .15 + .7 * A.k : A.name === 'hold' ? .85 + .15 * A.k : A.name === 'stir' ? .15 * A.k : 0, 3); if (A.name === 'arrive' && this.was !== 'arrive') this.go(); this.was = A.name; }
    else { const every = this.e.s.every || 42, x = Math.min(1, this.since / every); to(x * x * (3 - 2 * x) * (x > .35 ? 1 : x / .35), 2); if (this.since > every && (M.kick > .4 || this.since > every + 2.5)) this.go(); }
  }
  go(x, y, size = 1) { if (x === undefined) { [x, y] = this.e.hub; this.since = 0; this.ago = 0; this.wind = 0; } for (const s of this.on.values()) s.go?.(x, y, size); }
  target(w, h, o = {}) { return this.G.target({ w, h, ifmt: 'RGBA16F', ...o }); }
  // one frame. on: [scene class, level, how far in] for each that is showing. Adds itself to into, which already holds what lies beneath
  frame(dt, st, sm, M, on, into, beneath) {
    this.meet(); const { G, g, e, S } = this, s = e.s; this.ms += (dt * 1000 - this.ms) * .02; this.hot = (this.hot || 0) + 1; if (this.hot > 150 && !e.offscreen) { this.hot = 0; if (this.ms > (e.guest ? 21 : 27) && this.q > .5) { this.q = Math.max(.5, this.q * .82); this.size = null; } }
    const w = Math.round((e.guest ? Math.min(1920, Math.max(960, e.canvas.width)) : Math.min(1280, Math.max(720, e.canvas.width * .8))) * (e.asp > 1.9 ? Math.sqrt(e.asp / 1.78) : 1) * this.q / 8) * 8, h = Math.max(8, Math.round(w / e.asp / 8) * 8); if (this.size !== w + 'x' + h + S.mw) { this.size = w + 'x' + h + S.mw; for (const k of ['c', 'b1', 'b2', 'b3', 'b4']) { G.free(this[k]); this[k] = null; } this.w = w; this.h = h; this.c = this.target(w, h); let a = w, b = h; for (const k of ['b1', 'b2', 'b3', 'b4']) { a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); this[k] = this.target(a, b); } for (const x of this.on.values()) x.resize?.(); }
    if (!e.guest) this.direct(dt * Math.min(2, s.speed), M); const hd = e.hand; if (hd?.opened) { const [x, y] = hd.opened; hd.opened = null; this.go(x, y, .55); }
    const U = Object.assign(this.U, { uSurf: e.surf, uSkin: e.skin, uTx: [1 / w, 1 / h], uAsp: e.asp, uHub: e.hub, uT: e.t, uDt: st, uTall: this.tall * s.relief * (s.flip ? -1 : 1), uPal: sm.uPal, uAud: e.aud, uKick: M.kick, uGo: this.ago, uWind: this.wind });
    const keep = new Set(on.map(o => o[0])); for (const [C, x] of this.on) if (!keep.has(C)) { x.free?.(); this.on.delete(C); }
    g.bindFramebuffer(g.FRAMEBUFFER, this.c.f); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT);
    for (const [C, k, inn] of on) { let x = this.on.get(C); if (!x) { if (C.early && e.patient && !this.G.ready(C.early)) continue; this.on.set(C, x = new C(this)); } x.step?.(st, dt, M); U.uK = k * inn * inn * (3 - 2 * inn); x.draw(U, this.c); }
    this.plain(); this.glow(); if (!into) return; this.sheer(true);
    if (beneath !== undefined && beneath) G.draw(this.prog('copy', COPY), into, into.w, into.h, { uSrc: e.vid, uTx: [1 / into.w, 1 / into.h], uGain: beneath, uPow: 2.2, uFit: e.vidAsp > e.asp ? [e.asp / e.vidAsp, 1] : [1, e.vidAsp / e.asp] });
    if (on.length) { this.add(); G.draw(this.prog('copy', COPY), into, into.w, into.h, { uSrc: this.c, uTx: [1 / into.w, 1 / into.h], uGain: 1, uPow: 1, uFit: [1, 1] }); this.plain(); } this.sheer(false);
  }
  // the fourth channel of the picture says how much of what lies under it is hidden, and the scenes hide nothing
  sheer(on) { this.g.colorMask(true, true, true, !on); }
  add() { const g = this.g; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); } plain() { const g = this.g; g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.bindVertexArray(this.vao); }
  // light spills a little from whatever is bright
  glow(cut = .8) { const { G } = this, L = [this.c, this.b1, this.b2, this.b3, this.b4]; for (let i = 1; i < 5; i++) G.draw(this.prog('down', DOWN), L[i], L[i].w, L[i].h, { uSrc: L[i - 1], uTx: [1 / L[i].w, 1 / L[i].h], uPx: [.5 / L[i - 1].w, .5 / L[i - 1].h].map(v => v * 1.6), uCut: i === 1 ? cut : 0 }); this.add(); for (let i = 4; i > 0; i--) G.draw(this.prog('up', UP), L[i - 1], L[i - 1].w, L[i - 1].h, { uSrc: L[i], uTx: [1 / L[i - 1].w, 1 / L[i - 1].h], uPx: [1 / L[i].w, 1 / L[i].h], uGain: i === 1 ? .30 * Math.min(1.8, this.e.s.glow) : .72 }); this.plain(); }
  // D: x, y, streak x, streak y, r, g, b, size/.1 (below 1) for each spark
  sparks(D, n, tgt, U) { if (!n) return; const { G, g } = this, row = 512, h = Math.ceil(n / row); if (!this.dots || this.dots.h < h) { G.free(this.dots); this.dots = G.tex({ w: row * 2, h: Math.max(h, 4), ifmt: 'RGBA32F', filter: 'NEAREST' }); } g.bindTexture(g.TEXTURE_2D, this.dots.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, row * 2, h, g.RGBA, g.FLOAT, D.subarray(0, row * 8 * h)); this.add(); G.bind(this.prog('sparks', SPARK_F, SPARK_V), tgt, tgt.w, tgt.h, { ...U, uDots: this.dots, uRow: row }); g.drawArrays(g.TRIANGLES, 0, n * 6); }
}

// Sparks, drops, embers, dust: thrown, pulled down, and turned back by the ledges that are really there
export class Dust {
  constructor(stage, max = 1024) { this.s = stage; this.max = max; this.L = []; this.D = new Float32Array(Math.ceil(max / 512) * 512 * 8); }
  throw(o) { if (this.L.length >= this.max) this.L.shift(); this.L.push({ x: 0, y: 0, vx: 0, vy: 0, life: 1, a: 0, r: .004, c: [1, 1, 1], g: .9, drag: .4, hop: .35, streak: .03, ...o }); }
  step(dt) {
    const s = this.s, S = s.S, asp = s.e.asp, w = S.mw, h = S.mh, C = s.e.company?.k > .3 && s.e.company.anybody ? s.e.company : null; for (const q of this.L) { if (C && C.touch(q.x, q.y) > .5) { const [nx, ny, bx, by] = C.out(), v = (q.vx - bx) * nx + (q.vy - by) * ny; if (v < 0) { q.vx -= 1.5 * v * nx; q.vy -= 1.5 * v * ny; } q.x += nx * .004; q.y += ny * .004; } q.a += dt; q.vy += q.g * dt; const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy *= k; q.x += q.vx * dt; q.y += q.vy * dt; if (q.hop && q.vy > .05) { const X = (q.x / asp + .5) * w | 0, Y = (q.y + .5) * h | 0; if (X > 1 && Y > 2 && X < w - 2 && Y < h - 3) { const j = Y * w + X, up = S.surf[(j + 2 * w) * 4] - S.surf[(j - 2 * w) * 4]; if (S.surf[j * 4 + 1] > .5 && up > .05) { q.vy *= -q.hop * (.6 + Math.random() * .8); q.vx += (Math.random() - .5) * .12; q.y -= .004; } } } }
    this.L = this.L.filter(q => q.a < q.life && q.y < .7);
  }
  draw(U, tgt, k = 1) { const D = this.D; let n = 0; for (const q of this.L) { const e = 1 - q.a / q.life, b = k * (q.fade ? q.fade(e) : e) * (q.tw ? .55 + .45 * Math.sin(q.a * q.tw + q.x * 90) : 1), i = n++ * 8; D[i] = q.x; D[i + 1] = q.y; D[i + 2] = q.vx * q.streak; D[i + 3] = q.vy * q.streak; D[i + 4] = q.c[0] * b; D[i + 5] = q.c[1] * b; D[i + 6] = q.c[2] * b; D[i + 7] = Math.min(.99, q.r * 10); } this.s.sparks(D, n, tgt, U); }
}
