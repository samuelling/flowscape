// Smoke that really flows. The air in front of the wall is worked out as a fluid: it is pushed by a wind, it can't go through your things, so it parts in front of them, tears off at their edges and rolls up behind them.
// Threads of smoke are let in on the side the wind comes from, and can be let in anywhere else. Two sorts are kept apart: r, what the wind brought, and g, what rises because it is hot.
const N = 8, { round, max, min } = Math;
const HEAD = `uniform sampler2D uV,uSol; uniform vec2 uPx; uniform float uDt,uAsp; out vec4 o; bool wall(vec2 u){ return texture(uSol,u).r>.5; }\n`;
const CURL = HEAD + `void main(){ vec2 u=gl_FragCoord.xy*uPx,x=vec2(uPx.x,0),y=vec2(0,uPx.y); o=vec4((texture(uV,u+x).y-texture(uV,u-x).y-texture(uV,u+y).x+texture(uV,u-y).x)*.5,0,0,1); }`;
const MOVE = HEAD + `uniform sampler2D uCl,uD; uniform vec2 uWi; uniform float uEps,uWob,uH,uUp; uniform vec4 uSp[${N}],uSv[${N}];
void main(){ vec2 u=gl_FragCoord.xy*uPx,s=vec2(1./uAsp,1.),x=vec2(uPx.x,0),y=vec2(0,uPx.y); if(wall(u)){ o=vec4(0,0,0,1); return; } vec2 a=texture(uV,u).xy,b=texture(uV,u-a*.5*uDt*s).xy,v=texture(uV,u-b*uDt*s).xy;
  float C=texture(uCl,u).r; vec2 g=vec2(abs(texture(uCl,u+x).r)-abs(texture(uCl,u-x).r),abs(texture(uCl,u+y).r)-abs(texture(uCl,u-y).r)); g/=length(g)+1e-5; v+=vec2(g.y,-g.x)*C*uEps; v.y-=uUp*texture(uD,u).g*uDt;
  vec2 p=(u-.5)*vec2(uAsp,1.); for(int i=0;i<${N};i++){ vec4 q=uSp[i]; if(q.z<=0.) continue; vec2 d=p-q.xy; float w=exp(-dot(d,d)/(q.z*q.z)); v+=uSv[i].xy*w+(uSv[i].z!=0.?d/max(length(d),.01)*uSv[i].z*w:vec2(0)); }
  float n=length(uWi)+1e-5; vec2 dir=uWi/n; float in1=dir.x>0.?u.x:1.-u.x; float k=smoothstep(.05,.0,in1)*abs(dir.x)+.35*smoothstep(.03,0.,min(u.y,1.-u.y)); v=mix(v,uWi+vec2(-dir.y,dir.x)*uWob*smoothstep(.0,.06,min(u.y,1.-u.y)),min(1.,k)); v+=(uWi-v)*uDt*.12; float l=length(v); v*=min(1.,3./max(l,1e-4)); o=vec4(v,0,1); }`;
const DIV = HEAD + `vec2 at(vec2 u){ return wall(u)?vec2(0):texture(uV,u).xy; } void main(){ vec2 u=gl_FragCoord.xy*uPx,x=vec2(uPx.x,0),y=vec2(0,uPx.y); o=vec4(wall(u)?0.:.5*(at(u+x).x-at(u-x).x+at(u+y).y-at(u-y).y),0,0,1); }`;
const PRES = HEAD + `uniform sampler2D uP,uDv; uniform float uOut; float p(vec2 u,float c){ if((uOut>0.&&u.x>1.)||(uOut<0.&&u.x<0.)) return 0.; return wall(u)?c:texture(uP,u).r; } void main(){ vec2 u=gl_FragCoord.xy*uPx,x=vec2(uPx.x,0),y=vec2(0,uPx.y); float c=texture(uP,u).r; o=vec4((p(u+x,c)+p(u-x,c)+p(u+y,c)+p(u-y,c)-texture(uDv,u).r)*.25,0,0,1); }`;
const FREE = HEAD + `uniform sampler2D uP; uniform float uOut; float p(vec2 u,float c){ if((uOut>0.&&u.x>1.)||(uOut<0.&&u.x<0.)) return 0.; return wall(u)?c:texture(uP,u).r; } void main(){ vec2 u=gl_FragCoord.xy*uPx,x=vec2(uPx.x,0),y=vec2(0,uPx.y); if(wall(u)){ o=vec4(0,0,0,1); return; } float c=texture(uP,u).r; o=vec4(texture(uV,u).xy-.5*vec2(p(u+x,c)-p(u-x,c),p(u+y,c)-p(u-y,c)),0,1); }`;
// the smoke itself is read with a finer pen than the wind, or its threads would soon be fog
const DYE = HEAD + `uniform sampler2D uD; uniform vec2 uWi,uSz; uniform float uFade,uRk,uRg,uT; uniform vec4 uSp[${N}],uSd[${N}]; float h1(float n){ return fract(sin(n*91.7)*43758.5); }
vec4 fine(vec2 u){ vec2 p=u*uSz-.5,f=fract(p),i=floor(p); vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2; vec2 t0=(i-.5)/uSz,t3=(i+2.5)/uSz,t12=(i+.5+w2/w12)/uSz; return max(vec4(0),texture(uD,vec2(t12.x,t0.y))*w12.x*w0.y+texture(uD,vec2(t0.x,t12.y))*w0.x*w12.y+texture(uD,t12)*w12.x*w12.y+texture(uD,vec2(t3.x,t12.y))*w3.x*w12.y+texture(uD,vec2(t12.x,t3.y))*w12.x*w3.y)/max(.2,w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y); }
void main(){ vec2 u=gl_FragCoord.xy*uPx,s=vec2(1./uAsp,1.); if(wall(u)){ o=vec4(0,0,0,1); return; } vec2 a=texture(uV,u).xy,b=texture(uV,u-a*.5*uDt*s).xy; vec4 d=fine(u-b*uDt*s)*vec4(uFade,uFade*uFade,uFade,1.);
  vec2 p=(u-.5)*vec2(uAsp,1.); float in1=(uWi.x>0.?u.x:1.-u.x)*uAsp; if(in1<.014&&uRk>0.){ float y=u.y*uRg,i=floor(y),f=abs(fract(y)-.5)/uRg,q=h1(i+3.); float w=.0016+.0050*q*q; d.r=max(d.r,uRk*(.35+.65*h1(i*1.7+floor(uT*7.7)*.37))*smoothstep(w,w*.35,f)*smoothstep(.0,.02,min(u.y,1.-u.y))); }
  for(int i=0;i<${N};i++){ vec4 q=uSp[i]; if(q.w<=0.) continue; vec2 e=p-q.xy; float w=exp(-dot(e,e)/(q.w*q.w)); d.rg+=uSd[i].xy*w; } o=vec4(min(d.rgb,vec3(1.6)),1); }`;

export class Smoke {
  static early = [[CURL], [MOVE], [DIV], [PRES], [FREE], [DYE]];
  constructor(s, { vh = 160, dh = 540 } = {}) {
    this.s = s; const { G } = s, asp = s.e.asp, w = this.w = round(vh * asp), h = this.h = vh; this.dw = round(dh * asp); this.dh = dh; const T = (a, b, f = 'LINEAR') => G.target({ w: a, h: b, ifmt: 'RGBA16F', filter: f }); this.V = [T(w, h), T(w, h)]; this.P = [T(w, h), T(w, h)]; this.C = T(w, h); this.Dv = T(w, h); this.D = [T(this.dw, dh), T(this.dw, dh)]; this.sol = null; this.L = [];
  }
  free() { const { G } = this.s; for (const x of [...this.V, ...this.P, this.C, this.Dv, ...this.D, this.sol]) G.free(x); }
  // what the smoke can't go through: one byte for every cell of a grid, 255 where there is something
  solid(M, w, h) { const { G, g } = this.s; if (!this.sol || this.sol.w !== w) { G.free(this.sol); this.sol = G.tex({ w, h, ifmt: 'RGBA8', data: M, filter: 'LINEAR' }); } else { g.bindTexture(g.TEXTURE_2D, this.sol.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, M); } }
  // a push (vx, vy, or out in all directions: push), and smoke let in (d0 of the one sort, d1 of the other), over a place of this size
  puff(q) { if (this.L.length < 40) this.L.push({ vx: 0, vy: 0, push: 0, r: .03, d0: 0, d1: 0, dr: q.r || .03, ...q }); }
  step(dt, { wind = [.4, 0], wob = 0, eps = .22, up = .9, rake = .8, lines = 26, fade = .10, turns = 18, t = 0 } = {}) {
    const { s, w, h } = this, { G } = s, px = [1 / w, 1 / h], asp = s.e.asp, out = wind[0] >= 0 ? 1 : -1, L = this.L.splice(0, N), Sp = new Float32Array(N * 4), Sv = new Float32Array(N * 4), Sd = new Float32Array(N * 4); L.forEach((q, i) => { Sp.set([q.x, q.y, q.vx || q.vy || q.push ? q.r : 0, q.d0 || q.d1 ? q.dr : 0], i * 4); Sv.set([q.vx, q.vy, q.push, 0], i * 4); Sd.set([q.d0, q.d1, 0, 0], i * 4); }); dt = min(dt, .034); const U = { uSol: this.sol, uPx: px, uDt: dt, uAsp: asp, uWi: wind, uOut: out }, swap = k => { const a = this[k]; [a[0], a[1]] = [a[1], a[0]]; };
    s.plain(); G.draw(s.prog('smCurl', CURL), this.C, w, h, { ...U, uV: this.V[0] }); G.draw(s.prog('smMove', MOVE), this.V[1], w, h, { ...U, uV: this.V[0], uCl: this.C, uD: this.D[0], uEps: eps * dt * 60 * .12, uWob: wob, uUp: up, uSp: Sp, uSv: Sv }); swap('V'); G.draw(s.prog('smDiv', DIV), this.Dv, w, h, { ...U, uV: this.V[0] }); const pr = s.prog('smPres', PRES); for (let i = 0; i < turns; i++) { G.draw(pr, this.P[1], w, h, { ...U, uP: this.P[0], uDv: this.Dv }); swap('P'); } G.draw(s.prog('smFree', FREE), this.V[1], w, h, { ...U, uV: this.V[0], uP: this.P[0] }); swap('V');
    G.draw(s.prog('smDye', DYE), this.D[1], this.dw, this.dh, { ...U, uPx: [1 / this.dw, 1 / this.dh], uSz: [this.dw, this.dh], uV: this.V[0], uD: this.D[0], uFade: Math.exp(-dt * fade), uRk: rake, uRg: lines, uT: t, uSp: Sp, uSd: Sd }); swap('D');
  }
  get tex() { return this.D[0]; }
}
void max;
