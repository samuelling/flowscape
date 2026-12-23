// A liquid of tens of thousands of drops, moved by the graphics card. The drops carry the speed; a grid under them sees to it that nothing is squeezed and nothing flows through what is really on the wall (FLIP, after Zhu and Bridson 2005,
// with edges that cut through a cell counted by how much of it they leave open, after Batty, Bertails and Bridson 2007). One length here is one cell of the grid. y goes down.
import { Ground } from './ground.js';
const SIZE = 256, T = 2.9;   // drops in a row, and how thick the top of a thing is, in cells
const AT = `uniform ivec2 uN; ivec2 in_(ivec2 i){ return clamp(i,ivec2(0),uN-1); } uniform sampler2D uFace; uniform float uLid; vec2 face(ivec2 i){ if(i.x<0||i.y<0||i.x>=uN.x||i.y>=uN.y) return vec2(1.); vec2 f=texelFetch(uFace,i,0).xy; if(float(i.y)<=uLid) f.y=0.; return f; }`;
// every drop hands its speed to the cells round it
const GIVE_V = `uniform sampler2D uPA,uPB; uniform ivec2 uN; flat out vec4 a; flat out vec3 c; void main(){ ivec2 t=ivec2(gl_VertexID%${SIZE},gl_VertexID/${SIZE}); a=texelFetch(uPA,t,0); vec4 b=texelFetch(uPB,t,0); c=b.rgb; vec2 q=(floor(a.xy)+.5)/vec2(uN)*2.-1.; gl_Position=b.a>0.?vec4(q,0.,1.):vec4(9.,9.,9.,1.); gl_PointSize=3.; }`;
const GIVE_F = `flat in vec4 a; flat in vec3 c; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){ vec2 i=floor(gl_FragCoord.xy), x=max(vec2(0),1.-abs(a.xy-vec2(i.x,i.y+.5))), y=max(vec2(0),1.-abs(a.xy-vec2(i.x+.5,i.y))), z=max(vec2(0),1.-abs(a.xy-i-.5)); float u=x.x*x.y,v=y.x*y.y,w=z.x*z.y; o0=vec4(u*a.z,v*a.w,u,v); o1=vec4(c*w,w); }`;
// what it weighs, what a hand does to it, and what a beat does
const PUSH = AT + `uniform sampler2D uSum,uHandV,uSol; uniform vec2 uG,uO,uSpan; uniform float uDt,uStir,uHop; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec4 s=texelFetch(uSum,i,0); vec2 ok=step(vec2(1e-4),s.zw), v=vec2(ok.x>0.?s.x/s.z:0.,ok.y>0.?s.y/s.w:0.); o0=vec4(v,ok); vec2 u=uO+(vec2(i)+.5)*uSpan; v+=uG*uDt+texture(uHandV,u).xy*uStir*uDt; if(uHop>0.){ vec4 S=texture(uSol,(vec2(i)+1.)/(vec2(uN)+1.)); v.y-=uHop*smoothstep(7.,1.,S.r)*S.g; } vec2 f=face(i); if(f.x<.02) v.x=0.; if(f.y<.02) v.y=0.; o1=vec4(v,ok); }`;
// how much too much flows into a cell, and through which of its sides anything can flow at all
const TOO = AT + `uniform sampler2D uVel,uCell; uniform float uFull,uEase; out vec4 o; vec4 V(ivec2 i){ return texelFetch(uVel,in_(i),0); }
void main(){ ivec2 i=ivec2(gl_FragCoord.xy); float c=texelFetch(uCell,i,0).a; vec2 a=face(i); float r=face(i+ivec2(1,0)).x,b=face(i+ivec2(0,1)).y,s=a.x+r+a.y+b; if(c<.30||s<.03){ o=vec4(0.,-1.,0.,0.); return; } vec4 v=V(i),x=V(i+ivec2(1,0)),y=V(i+ivec2(0,1)); float l=v.z>0.?v.x:x.x, e=x.z>0.?x.x:v.x, t=v.w>0.?v.y:y.y, d=y.w>0.?y.y:v.y; float q=r*e-a.x*l+b*d-a.y*t-uEase*max(0.,c/uFull-1.); o=vec4(q/s,a.x/s,r/s,a.y/s); }`;
const EVEN = `uniform sampler2D uP,uDiv; uniform ivec2 uN; out vec4 o; float P(ivec2 i){ return i.x<0||i.y<0||i.x>=uN.x||i.y>=uN.y?0.:texelFetch(uP,i,0).r; } void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec4 d=texelFetch(uDiv,i,0); if(d.y<0.){ o=vec4(0); return; } o=vec4(d.y*P(i-ivec2(1,0))+d.z*P(i+ivec2(1,0))+d.w*P(i-ivec2(0,1))+(1.-d.y-d.z-d.w)*P(i+ivec2(0,1))-d.x,0.,0.,1.); }`;
const FLOW = AT + `uniform sampler2D uVel,uP,uDiv; out vec4 o; void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec4 v=texelFetch(uVel,i,0); float c=texelFetch(uP,i,0).r; bool F=texelFetch(uDiv,i,0).y>=0., L=i.x>0&&texelFetch(uDiv,i-ivec2(1,0),0).y>=0., U=i.y>0&&texelFetch(uDiv,i-ivec2(0,1),0).y>=0.; vec2 f=face(i); if(F||L){ v.x-=c-(i.x>0?texelFetch(uP,i-ivec2(1,0),0).r:0.); v.z=1.; } if(F||U){ v.y-=c-(i.y>0?texelFetch(uP,i-ivec2(0,1),0).r:0.); v.w=1.; } if(f.x<.02) v.x=0.; if(f.y<.02) v.y=0.; o=v; }`;
// the drops: they take back what changed, go on, stop at what is solid, and those that have left come in again at the top
const MOVE = `uniform sampler2D uPA,uPB,uVel,uOld,uSol,uCell; uniform ivec2 uN; uniform float uDt,uKeep,uLid,uOver,uSign,uMix,uCur,uNew,uTot,uSeed,uBrim; uniform vec4 uSrc[8]; uniform vec3 uInk[8]; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 grab(sampler2D t,vec2 p,vec2 own){ vec2 r=own; { vec2 q=p-vec2(0.,.5); ivec2 b=ivec2(floor(q)); vec2 f=q-vec2(b); float s=0.,w=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec4 e=texelFetch(t,clamp(b+ivec2(x,y),ivec2(0),uN-1),0); float k=(x>0?f.x:1.-f.x)*(y>0?f.y:1.-f.y)*e.z; s+=k*e.x; w+=k; } if(w>1e-4) r.x=s/w; } { vec2 q=p-vec2(.5,0.); ivec2 b=ivec2(floor(q)); vec2 f=q-vec2(b); float s=0.,w=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec4 e=texelFetch(t,clamp(b+ivec2(x,y),ivec2(0),uN-1),0); float k=(x>0?f.x:1.-f.x)*(y>0?f.y:1.-f.y)*e.w; s+=k*e.y; w+=k; } if(w>1e-4) r.y=s/w; } return r; }
vec4 S(vec2 p){ return texture(uSol,(p+.5)/(vec2(uN)+1.)); }
void main(){ ivec2 t=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(uPA,t,0),b=texelFetch(uPB,t,0); vec2 id=vec2(t); float h=hash(id*.0131+uSeed),g=hash(id*.0277+uSeed*1.7+3.1);
  if(b.a<=0.){ float n=mod(float(t.x+t.y*${SIZE})-uCur,uTot); if(n<uNew){ int k=0; for(;k<7;k++) if(h<uSrc[k].w) break; vec4 s=uSrc[k]; float e=hash(id*.071+uSeed*2.3); e=(e+g-1.); a=vec4(s.x+e*s.y,1.2+(n+g)/uNew*s.z*uDt,(hash(id*.053+uSeed)-.5)*s.z*.05,s.z); b=vec4(uInk[k],1.); } o0=a; o1=b; return; }
  vec2 p=a.xy,v=a.zw,w=grab(uVel,p,v),was=grab(uOld,p,v); v=w+uKeep*(v-was); vec2 m=grab(uVel,p+.5*uDt*w,w); p+=uDt*m;
  vec4 s=S(p); if(s.r<.55){ vec2 n=vec2(S(p+vec2(.6,0.)).r-S(p-vec2(.6,0.)).r,S(p+vec2(0.,.6)).r-S(p-vec2(0.,.6)).r); n/=max(length(n),1e-3); p+=n*(.55-s.r); float c=dot(v,n); if(c<0.) v-=n*c; v*=1.-min(1.,uDt*1.1); }
  // where it stands deep on a ledge, some of it goes over the front
  if(s.r<1.6&&s.g*uSign>.6){ vec4 deep=texelFetch(uCell,clamp(ivec2(p-vec2(0.,uSign*uBrim)),ivec2(0),uN-1),0); float k=deep.a>1.6?3.4:.05; if(g<k*uOver*uDt){ vec2 q=p+vec2(0.,uSign*${(T + 1.9).toFixed(2)}); if(S(q).r>.5){ p=q; v=vec2(v.x*.4,uSign*8.); } } }
  if(p.y<uLid+1.05&&uLid>0.){ p.y=uLid+1.05+.2*h; v.y=max(v.y,0.); }
  if(p.y>float(uN.y)-1.2||p.x<1.||p.x>float(uN.x)-1.||p.y<.6) b.a=0.;
  { vec4 c=texelFetch(uCell,clamp(ivec2(p),ivec2(0),uN-1),0); if(c.a>.05) b.rgb=mix(b.rgb,c.rgb/c.a,1.-exp(-uDt*uMix)); } float q=length(v); if(q>620.) v*=620./q; o0=vec4(p,v); o1=b; }`;

export class Fluid {
  static early = [[GIVE_F, GIVE_V], [PUSH], [TOO], [EVEN], [FLOW], [MOVE]];
  // ground: what is solid; box: the part of the picture that is lit; rows: how fine
  constructor(s, ground, box, { rows = 196, drops = 256 } = {}) {
    this.s = s; const { G, g } = s, [x0, y0, x1, y1] = box; this.top = y0 - .055; const low = Math.min(.5, y1) + .035, per = this.per = Math.min(rows / Math.max(.2, low - this.top) * 1.0, 330), w = this.w = Math.min(640, Math.ceil((x1 - x0 + .05) * per)), h = this.h = Math.ceil((low - this.top) * per); this.x0 = (x0 + x1) / 2 - w / per / 2; this.N = [w, h]; this.n = SIZE * drops; this.rows = drops; this.cur = 0; this.lid = (y0 - this.top) * per | 0;
    this.solid(ground); const V = o => G.target({ w, h, ifmt: 'RGBA16F', filter: 'NEAREST', ...o }), P = () => G.tex({ w: SIZE, h: drops, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.sum = V(); this.cell = G.tex({ w, h, ifmt: 'RGBA16F', filter: 'NEAREST' }); this.old = V(); this.vel = V(); this.new = V({ filter: 'LINEAR' }); this.div = V({ ifmt: 'RGBA32F' }); this.p = [V({ ifmt: 'RGBA32F' }), V({ ifmt: 'RGBA32F' })]; this.a = [P(), P()]; this.b = [P(), P()];
    const two = (a, b) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, a.t, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, b.t, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return { f }; };
    this.fSum = two(this.sum, this.cell); this.fPush = two(this.old, this.vel); this.f = [two(this.a[0], this.b[0]), two(this.a[1], this.b[1])]; this.src = new Float32Array(32); this.ink = new Float32Array(24); this.U = { uN: this.N, uFace: this.face, uSol: this.sol };
  }
  // the tops and the upright sides of things, as bars a few cells thick that lie just inside their edges
  solid(ground) {
    const { w, h, per } = this, X = v => (v - this.x0) * per, Y = v => (v - this.top) * per, W = w + 1, H = h + 1, D = new Float32Array(W * H).fill(9), up = new Float32Array(W * H), S = ground.G; for (let k = 0; k < ground.n; k++) {
      const q = k * 8, nx = S[q + 4], ny = S[q + 5]; if (ny > .35) continue; const ax = X(S[q]) - nx * T / 2, ay = Y(S[q + 1]) - ny * T / 2, bx = X(S[q + 2]) - nx * T / 2, by = Y(S[q + 3]) - ny * T / 2, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1e-9;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - 9)); y <= Math.min(h, Math.max(ay, by) + 9); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - 9)); x <= Math.min(w, Math.max(ax, bx) + 9); x++) { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)), d = Math.hypot(x - ax - dx * t, y - ay - dy * t) - T / 2, j = y * W + x; if (d < D[j]) { D[j] = d; up[j] = -ny; } } }
    const A = new Float32Array(W * H * 4); for (let j = 0; j < W * H; j++) { A[j * 4] = D[j]; A[j * 4 + 1] = up[j]; } const open = (a, b) => a >= 0 && b >= 0 ? 1 : a < 0 && b < 0 ? 0 : Math.max(a, b) / (Math.abs(a) + Math.abs(b)), F = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4, q = y * W + x; F[j] = open(D[q], D[q + W]); F[j + 1] = open(D[q], D[q + 1]); }
    const { G } = this.s; this.sol = G.tex({ w: W, h: H, ifmt: 'RGBA16F', data: A }); this.face = G.tex({ w, h, ifmt: 'RGBA16F', data: F, filter: 'NEAREST' });
  }
  free() { const { G, g } = this.s; for (const x of [this.sum, this.cell, this.old, this.vel, this.new, this.div, ...this.p, ...this.a, ...this.b, this.sol, this.face]) G.free(x); for (const f of [this.fSum, this.fPush, ...this.f]) g.deleteFramebuffer(f.f); }
  // o: { g: [x, y] how it falls, in picture heights a second a second; from: [{ x, wide, v, much, ink }] where it comes in; lid: closed at the top; hand: how a hand moves the air there, or null; hop: how hard a beat strikes from below; steps, rounds }
  step(dt, o) {
    const { s, per, w, h } = this, { G, g } = s, n = o.steps || 3, d = dt / n, U = this.U, lid = o.lid ? this.lid : -1, span = [1 / per / s.e.asp, 1 / per], O = [this.x0 / s.e.asp + .5, this.top + .5], draw = (name, fs, to, u) => G.draw(s.prog(name, fs), to, w, h, { ...U, uLid: lid, ...u });
    let all = 0; for (const f of o.from) all += f.much; let c = 0; for (let i = 0; i < 8; i++) { const f = o.from[i]; if (f) { c += f.much / (all || 1); this.src.set([(f.x - this.x0) * per, f.wide * per, f.v * per, i === o.from.length - 1 ? 9 : c], i * 4); this.ink.set(f.ink, i * 3); } else this.src.set([-99, 0, 0, 9], i * 4); }
    for (let i = 0; i < n; i++) {
      G.bind(s.prog('fgive', GIVE_F, GIVE_V), this.fSum, w, h, { ...U, uPA: this.a[0], uPB: this.b[0] }); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); s.add(); g.drawArrays(g.POINTS, 0, this.n); s.plain();
      draw('fpush', PUSH, this.fPush, { uSum: this.sum, uHandV: o.hand || s.e.none, uG: [o.g[0] * per, o.g[1] * per], uO: O, uSpan: span, uDt: d, uStir: o.hand ? per * 7 : 0, uHop: i ? 0 : (o.hop || 0) * per });
      draw('ftoo', TOO, this.div, { uVel: this.vel, uCell: this.cell, uFull: 4, uEase: 24 });
      for (let k = 0; k < (o.rounds || 22); k++) { draw('feven', EVEN, this.p[1], { uP: this.p[0], uDiv: this.div }); this.p.reverse(); }
      draw('fflow', FLOW, this.new, { uVel: this.vel, uP: this.p[0], uDiv: this.div });
      const fresh = all * per * per * 4 * d; this.cur = (this.cur + fresh) % this.n; G.draw(s.prog('fmove', MOVE), this.f[1], SIZE, this.rows, { ...U, uLid: lid, uPA: this.a[0], uPB: this.b[0], uVel: this.new, uOld: this.old, uCell: this.cell, uDt: d, uKeep: o.keep ?? .955, uOver: o.over ?? 1, uSign: o.g[1] < 0 ? -1 : 1, uMix: o.mix ?? .5, uCur: (this.cur - fresh + this.n) % this.n, uNew: fresh, uTot: this.n, uSeed: Math.random() * 10, uBrim: o.brim || 6, uSrc: this.src, uInk: this.ink }); for (const k of ['a', 'b', 'f']) this[k].reverse();
    }
  }
}
export { SIZE, Ground };
