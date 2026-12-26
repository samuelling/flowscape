// A hand in the light. The wall behaves like shallow water: whatever moves across it drags the light along, and that curls away behind and settles again.
// Nothing here knows which scene is showing. `drift` says, for every spot on the wall, how far the light lying there has been carried, and the engine looks every scene up through it.
// All in the scan's own picture: x across from -aspect/2, y down from -.5. `z` is how big a hand is there: smaller where the light covers only a part of the camera's view.

const SEG = `float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float h=clamp(dot(p-a,d)/max(dot(d,d),1e-7),0.,1.); vec2 q=p-a-d*h; return dot(q,q); }`;

// Water, one step on. x and y: how fast it moves; z: pressure; w: how much too much is flowing in
const PUSH = SEG + `
uniform sampler2D uPrev,uSurf,uMen; uniform vec2 uTx; uniform float uDt,uAsp,uRelief,uDrag,uMenK; uniform vec4 uSeg,uPush,uGrip; out vec4 o;
vec2 V(vec2 u){ return texture(uPrev,u).xy; } float H(vec2 u){ return texture(uSurf,u).r*uRelief; }
float curl(vec2 u){ return .5*(V(u+vec2(uTx.x,0)).y-V(u-vec2(uTx.x,0)).y-V(u+vec2(0,uTx.y)).x+V(u-vec2(0,uTx.y)).x); }
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.); vec2 v=V(uv-V(uv)*uDt/vec2(uAsp,1.));
  vec2 g=.5*vec2(abs(curl(uv+vec2(0,uTx.y)))-abs(curl(uv-vec2(0,uTx.y))),abs(curl(uv+vec2(uTx.x,0)))-abs(curl(uv-vec2(uTx.x,0)))); g/=length(g)+1e-4; v+=vec2(g.x,-g.y)*curl(uv)*uDt*7.;   // small whirls keep their spin
  v*=exp(-uDt*uDrag);
  v=mix(v,uPush.xy,min(1.,exp(-seg(p,uSeg.xy,uSeg.zw)/(uPush.w*uPush.w))*uPush.z));   // the hand itself
  vec2 q=p-uGrip.xy; v+=vec2(-q.y,q.x)*exp(-dot(q,q)/(uGrip.w*uGrip.w))*uGrip.z*uDt;   // held still, it turns
  vec2 d=uTx*2.5,G=vec2(H(uv+vec2(d.x,0))-H(uv-vec2(d.x,0)),H(uv+vec2(0,d.y))-H(uv-vec2(0,d.y))); float m=length(G); if(m>.03){ vec2 t=vec2(-G.y,G.x)/m; v=mix(v,t*dot(v,t)*1.1,smoothstep(.03,.35,m)*.7); }   // along a ledge, not through it
  if(uMenK>0.){ vec4 k=texture(uMen,uv); float a=length(k.yz); v=mix(v,k.yz,min(1.,a*4.)*smoothstep(.08,.5,k.x)*uMenK); v*=1.-.12*smoothstep(.75,1.,k.x)*uMenK; }   // somebody in the light, and what they push along
  vec2 b=smoothstep(vec2(0),vec2(.03),uv)*smoothstep(vec2(0),vec2(.03),1.-uv); o=vec4(v*b.x*b.y,texture(uPrev,uv).z,0); }`;
// uWell: places where it wells up, or drains away: x, y, how strongly, how wide
const WELL = `
uniform sampler2D uPrev; uniform vec2 uTx; uniform float uAsp; uniform vec4 uWell[4]; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.); vec4 c=texture(uPrev,uv);
  float d=.5*(texture(uPrev,uv+vec2(uTx.x,0)).x-texture(uPrev,uv-vec2(uTx.x,0)).x+texture(uPrev,uv+vec2(0,uTx.y)).y-texture(uPrev,uv-vec2(0,uTx.y)).y);
  for(int i=0;i<4;i++){ vec4 w=uWell[i]; if(w.z==0.) continue; vec2 q=p-w.xy; d-=w.z*uTx.y*exp(-dot(q,q)/(w.w*w.w)); } o=vec4(c.xy,c.z*.86,d); }`;
const LEVEL = `
uniform sampler2D uPrev; out vec4 o;
void main(){ ivec2 i=ivec2(gl_FragCoord.xy),m=textureSize(uPrev,0)-1,z=ivec2(0); vec4 c=texelFetch(uPrev,i,0);
  float s=texelFetch(uPrev,min(i+ivec2(1,0),m),0).z+texelFetch(uPrev,max(i-ivec2(1,0),z),0).z+texelFetch(uPrev,min(i+ivec2(0,1),m),0).z+texelFetch(uPrev,max(i-ivec2(0,1),z),0).z; o=vec4(c.xy,(s-c.w)*.25,c.w); }`;
const EVEN = `
uniform sampler2D uPrev; out vec4 o;
void main(){ ivec2 i=ivec2(gl_FragCoord.xy),m=textureSize(uPrev,0)-1,z=ivec2(0); vec4 c=texelFetch(uPrev,i,0);
  vec2 g=.5*vec2(texelFetch(uPrev,min(i+ivec2(1,0),m),0).z-texelFetch(uPrev,max(i-ivec2(1,0),z),0).z,texelFetch(uPrev,min(i+ivec2(0,1),m),0).z-texelFetch(uPrev,max(i-ivec2(0,1),z),0).z); o=vec4(clamp(c.xy-g,-6.,6.),c.z,0); }`;
// What the water carries. x and y: where the light here came from, as a step from here; z: light the hand left behind; w: its color
const CARRY = SEG + `
uniform sampler2D uPrev,uVel,uMen; uniform vec2 uTx; uniform float uDt,uAsp,uHeal,uLast,uMenK; uniform vec4 uSeg,uInk,uWell[4]; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.),v=texture(uVel,uv).xy; vec4 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.));
  vec2 z=uTx*1.6; c.xy=mix(c.xy,.25*(texture(uPrev,uv-v*uDt/vec2(uAsp,1.)+vec2(z.x,0)).xy+texture(uPrev,uv-v*uDt/vec2(uAsp,1.)-vec2(z.x,0)).xy+texture(uPrev,uv-v*uDt/vec2(uAsp,1.)+vec2(0,z.y)).xy+texture(uPrev,uv-v*uDt/vec2(uAsp,1.)-vec2(0,z.y)).xy),min(1.,uDt*7.));   // a little thick, so it folds rather than frays
  vec2 D=(c.xy-v*uDt)*exp(-uDt/uHeal); D*=min(1.,.55/max(length(D),1e-4));
  float wide=0.; for(int i=0;i<4;i++){ vec4 w=uWell[i]; if(w.z<=0.) continue; vec2 q=p-w.xy; wide+=w.z*exp(-dot(q,q)/(w.w*w.w)); }   // where it wells up it is spread thinner
  float a=c.z*exp(-uDt*(1./uLast+wide*.6)),d=seg(p,uSeg.xy,uSeg.zw),r=uInk.y*uInk.y,w=uInk.x*(.86*exp(-d/r)+.16*exp(-d/(r*16.))),h=w>a?mix(c.w,uInk.z,(w-a)/max(w,1e-3)):c.w; if(uMenK>0.){ vec4 k=texture(uMen,uv); float q=k.a*min(1.,length(k.yz)*1.5)*.62*uMenK; if(q>max(a,w)) h=mix(h,uInk.z+p.y*.35,.5); w=max(w,q); } o=vec4(D,max(a,w),h); }`;

// The part that belongs to the picture itself: every scene is read where its light came from, and the hand has a light of its own
export const TOUCH = `
uniform sampler2D uHand,uMen; uniform float uMenK,uHandOn,uBend,uHold,uUnit,uSoft; uniform vec4 uLamp,uRing[4],uPetal;
// a ripple bends what it passes. uSoft: how much of all this the scene follows. Light does, a string or a tape hardly: they are held, and answer the hand in their own way
vec2 carried(vec2 p,vec4 hd){ vec2 D=hd.xy; for(int k=0;k<4;k++){ vec4 w=uRing[k]; if(w.w<.003) continue; vec2 q=(p-w.xy)/uUnit; float r=length(q),x=(r-w.z*.50)/(.032+.040*w.z); D+=q/max(r,1e-3)*x*exp(-x*x)*w.w*.05*uUnit; } return D*uHandOn*uSoft; }
// what opens where it lets go: three rows of petals drawn in light, one inside the other
float flower(vec2 q,float t,float amp){ float r=length(q),S=(.040+.115*amp)*(1.-exp(-t*2.4)); if(r>S*1.1+.03) return 0.; float n=floor(5.5+3.*amp),th=atan(q.y,q.x)+.30*t+amp*9.,wd=.0016+.0045*t,v=0.;
  for(int j=0;j<3;j++){ float f=float(j),c=abs(cos((th+f*1.5708/n*2.)*n*.5)),R=S*(1.-.30*f)*(.40+.60*pow(c,.62)),d=(r-R)/wd; v+=exp(-d*d)*(1.-.2*f)+.20*exp(-abs(d)*.16)*step(r,R); } return v; }
// rgb: its light. a: how much of the scene is left under it, so that a flower still shows on a bright wall
vec4 hand(vec2 u,vec2 p,vec3 n,vec2 D,vec4 hd){ float under=1.; vec4 s=texture(uSurf,u); float ed=s.g*s.g,lum=.45+.55*s.a; vec3 A=lift(uPal[2]),N=normalize(n*vec3(1.7,1.7,1.)),c=vec3(0);
  if(uLamp.z>.002){ vec2 d=(uLamp.xy-p)/uUnit; float r2=dot(d,d),near=.0032/(r2+.0032),side=max(dot(N,normalize(vec3(d,.050))),0.); c+=mix(A,lift(pal(uLamp.w)),.45)*uLamp.z*(near*(side*side*.55+.12)+sqrt(near)*ed*.42+near*near*near*.30);   // held close to the stone, so every ledge catches it
    if(uHold>.01){ float r=sqrt(r2)+1e-4,b=atan(d.y,d.x),R=.05+.09*uHold; vec2 e=vec2(b*5.-log(r)*7.-uT*5.,b*3.-log(r)*11.-uT*7.5); c+=mix(lift(pal(uLamp.w+.3)),A,exp(-r*22.))*(pow(.5+.5*cos(e.x),9.)+.6*pow(.5+.5*cos(e.y),14.))*exp(-r2/(R*R))*smoothstep(.006,.03,r)*uHold*.5; under-=.45*uHold*exp(-r2/(R*R)); } }   // held there, threads of light wind in
  if(hd.z>.003){ float a=hd.z*(.30+1.35*smoothstep(.30,.70,fbm(vec3((p+D)*9.,uT*.05)))); c+=mix(lift(pal(hd.w)),A,smoothstep(.55,1.1,a)*.8)*a*(.42+.9*ed); }   // what it trails, drawn out into threads by the water
  if(uMenK>.01){ vec4 k=texture(uMen,u); if(k.a>.004){ float t=fbm(vec3(p*8.+vec2(0,uT*.22),uT*.16)),th=pow(max(0.,1.-abs(t-.5)*7.),2.); c+=mix(lift(pal(p.y*.55+p.x*.18+uT*.03)),A,.30)*k.a*uMenK*(.16+.85*th+.5*ed+.9*min(1.,length(k.yz)*1.2)); } }   // all round somebody, the light gathers
  for(int k=0;k<4;k++){ vec4 w=uRing[k]; if(w.w<.003) continue; vec2 q=(p-w.xy)/uUnit; float r=length(q),x=(r-w.z*.50)/(.020+.030*w.z); vec3 T=lift(pal(uLamp.w+.25+.2*float(k))); float rip=exp(-x*x); c+=mix(A,T,.4)*w.w*(rip*ed*1.7+rip*pow(.5+.5*cos(x*5.2),5.)*(.10+.45*max(0.,dot(N,normalize(vec3(-q,.10)))))); float S=.040+.115*uPetal[k]; under-=.62*exp(-w.z*1.5)*smoothstep(0.,.12,w.z)*exp(-r*r/(S*S*1.1)); c+=mix(T,A,.35+.65*smoothstep(.16,.0,r))*flower(q+D*.4/uUnit,w.z,uPetal[k])*exp(-w.z*1.5)*.62; }
  c*=lum; float on=min(1.,uHandOn); return vec4(c*on/(1.+.55*max(c.r,max(c.g,c.b))),mix(1.,max(under,.2),on)); }`;

const R = Math.random;
export class Hand {
  static early = [[PUSH], [WELL], [LEVEL], [EVEN], [CARRY]];
  constructor(e) { this.e = e; this.x = this.y = this.tx = this.ty = 0; this.k = 0; this.rest = 9; this.quiet = 99; this.held = 0; this.grip = 0; this.rings = []; this.wells = []; this.hue = R(); this.trip = 0; this.flash = 0; this.z = 1; this.bump = 0; this.clear = true; this.lamp = [0, 0, 0, 0]; }
  // what a pointer did there, 0..1 across and down the scan's picture. at: it is somewhere new, and drew nothing on the way
  feel(what, u, v) {
    if (what === 'cancel') this.held = 0; if (what === 'out') this.rest = Math.max(this.rest, 1.2); if (what === 'cancel' || what === 'out') return 0; if (!Number.isFinite(u) || !Number.isFinite(v)) { if (what === 'up') this.held = 0; return 0; }
    const x = (u - .5) * this.e.asp, y = v - .5, far = Math.hypot(x - this.tx, y - this.ty); this.tx = x; this.ty = y; if (what === 'at' || (what === 'down' ? far > .02 : this.k < .03 || (far > .22 && this.rest > .12))) { this.x = x; this.y = y; }   // it came down somewhere else
    this.rest = 0; this.quiet = 0; if (what === 'down') this.held = 1e-3; if (what !== 'up' || !this.held) return 0; const amp = .42 + .58 * Math.min(1, this.held / 1.3); this.held = 0; this.bloom(x, y, amp); return amp;
  }
  // let go, and what it had gathered goes outward
  bloom(x, y, amp) {
    this.opened = [x, y];
    this.rings.push({ x, y, a: 0, amp }); if (this.rings.length > 4) this.rings.shift(); this.wells.push({ x, y, s: 34 + 80 * amp, r: (.040 + .035 * amp) * this.z, t: .15 }); if (this.wells.length > 3) this.wells.shift(); this.flash = .25 + .6 * amp; this.hue += .17; this.quiet = 0;
    const F = this.e.figs, S = this.e.surface; if (F) { const X = (x / this.e.asp + .5) * S.mw, Y = (y + .5) * S.mh; for (let i = 0; i < 3 + 6 * amp; i++) { const a = R() * 6.283, r = R() * 34 * this.z * (S.mw / 480); F.spark(X + Math.cos(a) * r, Y + Math.sin(a) * r, .45 + .5 * amp * R(), R() < .35 ? 1 : 0, 2, 46 * (S.mw / 480)); } F.scare = { x: X, y: Y, k: amp }; }
  }
  // one step on. False once the light has settled and there is nothing left to draw
  step(dt, sm) {
    const e = this.e, G = e.gl, S = e.surface, C = e.company, men = C?.tex && C.S === S && C.k > .01 && C.busy ? C.k * Math.min(1, C.busy * 2) : 0; this.men = men; this.rest += dt; this.quiet += dt; if (men && C.anybody) this.quiet = 0; const here = this.held || this.rest < 1.3; if (here || this.rings.length || this.k > .02) this.quiet = Math.min(this.quiet, .02); if (this.quiet > 9) { if (this.v0) this.free(); return false; }
    const { lo, hi } = e.way, z1 = this.z = Math.max(.4, Math.min(1, Math.sqrt(Math.max(.01, (hi[0] - lo[0]) * (hi[1] - lo[1])) / e.asp) / .6));
    const f = 1 - Math.exp(-dt * 40), ox = this.x, oy = this.y; this.x += (this.tx - ox) * f; this.y += (this.ty - oy) * f; const go = Math.hypot(this.x - ox, this.y - oy), sp = go / dt / z1, cap = Math.min(1, 2.6 / Math.max(sp, 1e-3)), vx = (this.x - ox) / dt * cap, vy = (this.y - oy) / dt * cap;
    this.k += ((here ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (here ? 10 : 2.1))); if (this.held) this.held += dt; this.grip += ((this.held > .12 ? Math.min(1, .35 + this.held * .6) : 0) - this.grip) * (1 - Math.exp(-dt * 5)); this.hue += go * .30 + dt * .012;
    for (const r of this.rings) r.a += dt; this.rings = this.rings.filter(r => r.a < 3.6); for (const w of this.wells) w.t -= dt; const wells = this.wells.map(w => [w.x, w.y, w.s * Math.min(1, w.t / .05 + .4), w.r]); this.wells = this.wells.filter(w => w.t > 0); this.flash *= Math.exp(-dt * 5);
    // a ledge under it, for a controller to feel
    if (go > .0012) { let m = 0; for (let i = 1; i <= 8; i++) { const X = Math.max(0, Math.min(S.mw - 1, ((ox + (this.x - ox) * i / 8) / e.asp + .5) * S.mw | 0)), Y = Math.max(0, Math.min(S.mh - 1, (oy + (this.y - oy) * i / 8 + .5) * S.mh | 0)); m = Math.max(m, S.surf[(Y * S.mw + X) * 4 + 1]); } if (m > .5 && this.clear) { this.bump = m; this.clear = false; } else if (m < .28) this.clear = true; }
    // sparks run off along the ledges it brushes
    const F = e.figs, mw = S.mw, q = mw / 480; if (F) { const X = (this.x / e.asp + .5) * mw, Y = (this.y + .5) * S.mh; this.trip += go; if (this.trip > .055 * z1 && this.k > .2) { this.trip = 0; F.spark(X, Y, Math.min(.85, .24 + sp * .28), R() < .3 ? 1 : 0, 1 + (R() < .5), 15 * q * z1); } F.hand = this.k > .06 ? { x: X, y: Y, k: this.k, held: !!this.held && this.held > .25, sp } : null; const f = men && C.folk[0]; if (f && !F.hand) F.hand = { x: (f.x / e.asp + .5) * mw, y: (f.y + .5) * S.mh, k: .7 * men, held: f.still > 2, sp: f.sp }; if (men && C.fright) F.scare = { x: (C.fright.x / e.asp + .5) * mw, y: (C.fright.y + .5) * S.mh, k: .7 }; }
    if (!this.v0) { const h = 144, w = Math.round(h * e.asp), W = Math.min(640, e.simW), T = (w, h) => G.target({ w, h, ifmt: 'RGBA16F' }); this.v0 = T(w, h); this.v1 = T(w, h); this.m0 = T(W, Math.round(W / e.asp)); this.m1 = T(W, Math.round(W / e.asp)); }
    const P = this.P ||= { push: G.prog(PUSH), well: G.prog(WELL), level: G.prog(LEVEL), even: G.prog(EVEN), carry: G.prog(CARRY) }, { w, h } = this.v0, tx = [1 / w, 1 / h], run = (p, u) => { G.draw(p, this.v1, w, h, { uPrev: this.v0, ...u }); [this.v0, this.v1] = [this.v1, this.v0]; }, seg = [ox, oy, this.x, this.y], z = [0, 0, 0, 1], uWell = new Float32Array([this.grip > .01 ? [this.x, this.y, -26 * this.grip, .05 * z1] : z, ...wells, z, z, z].slice(0, 4).flat());
    run(P.push, { uSurf: e.surf, uTx: tx, uDt: dt, uAsp: e.asp, uRelief: sm.uRelief, uDrag: 1.05, uSeg: seg, uPush: [vx, vy, Math.min(1, sp * 6) * this.k, .046 * z1], uGrip: [this.x, this.y, 46 * this.grip, .13 * z1], uMen: men ? C.tex : e.none, uMenK: men });
    run(P.well, { uTx: tx, uAsp: e.asp, uWell }); for (let i = 0; i < 14; i++) run(P.level, {}); run(P.even, {});
    G.draw(P.carry, this.m1, this.m1.w, this.m1.h, { uPrev: this.m0, uVel: this.v0, uTx: [1 / this.m1.w, 1 / this.m1.h], uDt: dt, uAsp: e.asp, uWell, uHeal: this.quiet > 2 ? .7 : 1.8, uLast: 1.15, uSeg: seg, uInk: [Math.min(1, sp * .8) * this.k * (this.held ? 1 : .85), .0135 * z1, this.hue, 0], uMen: men ? C.tex : e.none, uMenK: men }); [this.m0, this.m1] = [this.m1, this.m0];
    this.lamp = [this.x, this.y, this.k * (.70 + .55 * this.grip) + this.flash, this.hue]; return true;
  }
  // what the picture needs to know
  uniforms() { return { uMen: this.men ? this.e.company.tex : this.e.none, uMenK: this.men || 0, uHand: this.m0, uHandOn: this.e.s.stir, uHold: this.grip, uUnit: this.z, uLamp: this.lamp, uRing: new Float32Array([0, 1, 2, 3].flatMap(i => { const r = this.rings[i]; return r ? [r.x, r.y, r.a, r.amp * Math.exp(-r.a * 1.15) * Math.min(1, r.a * 14)] : [0, 0, 0, 0]; })), uPetal: [0, 1, 2, 3].map(i => this.rings[i]?.amp || 0) }; }
  free() { for (const k of ['v0', 'v1', 'm0', 'm1']) { this.e.gl.free(this[k]); this[k] = null; } if (this.e.figs) this.e.figs.hand = null; }
}
