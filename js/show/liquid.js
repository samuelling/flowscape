// Liquid light. Coloured liquid pours in at the top, strikes the tops of whatever is really on the wall, runs along them, fills the hollows until it stands too deep, and goes over: off the ends, and over the front.
// The colours are carried by the drops, so they fold into each other without going to mud. Then everything runs back up, stands on its head under the top of the picture, and comes down as one.
import { ROOM, NOISE } from './stage.js';
import { Ground, Fluid, SIZE } from './fluid.js';
const rnd = Math.random, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, HANG = 5.4;

// The palette as one road without any mud on it: its colours in the order of the rainbow, broken where the widest gap is, so that whatever mixes only ever goes to something between them. The palest is left out; it is the shine.
// A drop carries nothing but how far along it is. (Between colours it goes round, not through the grey: Ottosson's OKLab, 2020)
const LANE = 16, lab = ([r, g, b]) => { const l = Math.cbrt(.4122 * r + .5363 * g + .0514 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .6300 * b), A = 1.9780 * l - 2.4286 * m + .4506 * s, B = .0259 * l + .7828 * m - .8087 * s; return [.2105 * l + .7936 * m - .0041 * s, Math.hypot(A, B), Math.atan2(B, A)]; };
const rgb = ([L, C, h]) => { const A = C * Math.cos(h), B = C * Math.sin(h), l = (L + .3963 * A + .2158 * B) ** 3, m = (L - .1056 * A - .0639 * B) ** 3, s = (L - .0895 * A - 1.2915 * B) ** 3; return [4.0767 * l - 3.3077 * m + .2310 * s, -1.2684 * l + 2.6098 * m - .3413 * s, -.0042 * l - .7034 * m + 1.7076 * s]; };
function road(pal) {
  let K = [0, 1, 2, 3, 4].map(i => { const c = [pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2]], m = Math.max(...c, .02); return lab(c.map(v => v / m)); }).sort((a, b) => b[1] - a[1]); if (K[4][1] < K[2][1] * .55) K.pop(); K.sort((a, b) => a[2] - b[2]); const n = K.length, TAU = Math.PI * 2; let cut = 0, wide = -1; for (let i = 0; i < n; i++) { const gap = (K[(i + 1) % n][2] - K[i][2] + TAU) % TAU; if (gap > wide) { wide = gap; cut = (i + 1) % n; } }
  K = [...K.slice(cut), ...K.slice(0, cut).map(([a, b, h]) => [a, b, h + TAU])]; const at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + .35 + K[i][2] - K[i - 1][2]); const o = new Float32Array(LANE * 3); for (let k = 0; k < LANE; k++) { const x = k / (LANE - 1) * at[n - 1]; let i = 0; while (i < n - 2 && x > at[i + 1]) i++; const f = (x - at[i]) / (at[i + 1] - at[i]), q = K[i].map((v, j) => v + (K[i + 1][j] - v) * f); q[1] = Math.max(q[1], .16); let c; for (let j = 0; j < 14; j++) { c = rgb(q); if (Math.min(...c) > -.004) break; q[1] *= .94; } const m = Math.max(...c); for (let j = 0; j < 3; j++) o[k * 3 + j] = Math.max(0, c[j] / m); } return o;
}
const INK = `uniform vec3 uInk[${LANE}]; vec3 ink(float t){ t=clamp(t,0.,1.)*${LANE - 1}.; int i=min(int(t),${LANE - 2}); return mix(uInk[i],uInk[i+1],t-float(i)); }`;
// each drop is drawn long in the way it goes, so that what pours is a ribbon and not a string of beads
const DROP_V = `uniform sampler2D uPA,uPB; uniform vec3 uMap; uniform float uAsp,uBig; flat out vec3 c; out vec2 q; void main(){ int d=gl_VertexID/6,k=gl_VertexID%6; ivec2 t=ivec2(d%${SIZE},d/${SIZE}); vec4 b=texelFetch(uPB,t,0); c=vec3(0); q=vec2(0); if(b.a<=0.){ gl_Position=vec4(9.,9.,9.,1.); return; } vec4 a=texelFetch(uPA,t,0); q=vec2(k==1||k==4||k==5?1.:-1.,k==2||k==3||k==5?1.:-1.);
  float v=length(a.zw), l=1.+clamp(v/150.-.12,0.,1.5), w=pow(l,-.30); vec2 e=v>1.?a.zw/v:vec2(1.,0.), p=uMap.xy+a.xy*uMap.z+(e*q.x*l+vec2(-e.y,e.x)*q.y*w)*uBig; c=vec3(b.rg,pow(l*w,-.75)); gl_Position=vec4(p.x*2./uAsp,p.y*2.,0.,1.); }`;
const DROP_F = `flat in vec3 c; in vec2 q; out vec4 o; void main(){ float k=max(0.,1.-dot(q,q)); k*=k*c.z; o=vec4(c.xy*k,0.,k); }`;
const SOFT = `uniform sampler2D uSrc; uniform vec2 uTx,uWay; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; o=texture(uSrc,u)*.375+(texture(uSrc,u+uWay)+texture(uSrc,u-uWay))*.3125; }`;
const LESS = `uniform sampler2D uSrc; uniform vec2 uTx,uPx; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; o=(texture(uSrc,u-uPx)+texture(uSrc,u+uPx)+texture(uSrc,u+uPx*vec2(1,-1))+texture(uSrc,u+uPx*vec2(-1,1)))*.25; }`;
// where it has been, the wall stays wet for a while
const WET = `uniform sampler2D uSrc,uField; uniform vec2 uTx; uniform float uKeep; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 w=texture(uSrc,u)*uKeep,f=texture(uField,u); float m=smoothstep(.5,2.2,f.a); vec4 n=vec4(f.rg/max(f.a,.001),0.,1.)*m; o=max(w-.0008,mix(w,n,m)); }`;
const FS = NOISE + ROOM + INK + `uniform sampler2D uField,uWide,uNear,uWet,uGrid; uniform highp sampler2D uPress; uniform vec2 uFx,uGn; uniform float uPk; uniform vec3 uMap; uniform float uFull,uBright; uniform vec4 uShock; out vec4 o;
vec4 F(vec2 u){ vec4 a=texture(uField,u),b=texture(uWide,u); return mix(a,b,smoothstep(.10,.55,b.a/uFull)); }
// small waves, carried along by what flows: two copies of them, each starting afresh while the other is seen
float waves(vec2 p,vec2 v){ float a=fract(uT*1.3),b=fract(uT*1.3+.5),w=abs(1.-2.*a); return mix(vn(vec3((p-v*(a-.5)*.77)*vec2(46.),floor(uT*1.3)*3.7)),vn(vec3((p-v*(b-.5)*.77)*vec2(46.),floor(uT*1.3+.5)*3.7+50.)),w); }
// how far under its surface this is, in heights of the picture: the solver knows, because that is what presses
float under(vec2 p){ vec2 q=(p-uMap.xy)*uMap.z-.5; ivec2 i=ivec2(floor(q)),n=textureSize(uPress,0)-1; vec2 f=fract(q); f=f*f*(3.-2.*f); float s=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++) s+=texelFetch(uPress,clamp(i+ivec2(x,y),ivec2(0),n),0).r*(x>0?f.x:1.-f.x)*(y>0?f.y:1.-f.y); return max(0.,s)*uPk; }
float H(float a){ float x=clamp((a-.42)/(uFull-.42),0.,1.); return sqrt(x*(2.-x)); }
// what shines in it: a tall soft window up on the left, a dimmer one low on the right, and a floor in its own colour
vec3 room(vec3 r,vec3 own){ vec2 s=vec2(r.x+.38,r.y+.50); s=vec2(s.x*.94+s.y*.20,s.y-s.x*.20); float box=smoothstep(.30,.12,abs(s.x))*smoothstep(.32,.12,abs(s.y)), low=smoothstep(.30,.05,length(vec2(r.x-.55,(r.y-.35)*.7))); return vec3(1.,.98,.95)*box*2.6+mix(own,vec3(.75,.88,1.),.5)*low*.9+own*smoothstep(.30,.95,r.y)*.6; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); float lit=smoothstep(0.,.6,S.a); vec4 f=F(u); float a=f.a,m=smoothstep(.30,.58,a); vec3 c=vec3(0);
  vec2 d=uSt*1.5; vec2 r=vec2(texture(uSurf,u+vec2(d.x,0)).r-texture(uSurf,u-vec2(d.x,0)).r,texture(uSurf,u+vec2(0,d.y)).r-texture(uSurf,u-vec2(0,d.y)).r)*sign(uTall); vec3 n=normalize(vec3(-r*1.5,.12));
  // the light it throws on the wall round it, and the shine it leaves
  vec4 q=texture(uNear,u); vec3 L=ink(q.r/max(q.a,.001))*q.a/uFull; L/=1.+1.1*q.a/uFull; vec2 e2=vec2(.022/uAsp,.022); vec2 to=vec2(texture(uNear,u+vec2(e2.x,0)).a-texture(uNear,u-vec2(e2.x,0)).a,texture(uNear,u+vec2(0,e2.y)).a-texture(uNear,u-vec2(0,e2.y)).a); to/=length(to)+.25; float side=max(0.,dot(n,normalize(vec3(to*1.2,.5)))); c+=L*(side*side*.55+.05+S.g*S.g*.95);
  vec4 w=texture(uWet,u); float gleam=pow(max(0.,dot(n,normalize(vec3(-.42,-.55,.72)))),22.); c+=ink(w.r/max(w.a,.001))*w.a*(.008+S.g*S.g*.34+gleam*.14*vn(vec3(p*vec2(70.,12.)-vec2(0.,uT*.9),3.)))*(1.-m);
  if(m>.003){ vec2 e=uFx*1.2; float hx=H(F(u+vec2(e.x,0)).a)-H(F(u-vec2(e.x,0)).a), hy=H(F(u+vec2(0,e.y)).a)-H(F(u-vec2(0,e.y)).a); vec2 b=uFx*5.; float wx=F(u+vec2(b.x,0)).a-F(u-vec2(b.x,0)).a, wy=F(u+vec2(0,b.y)).a-F(u-vec2(0,b.y)).a; vec2 V=texture(uGrid,(p-uMap.xy)*uMap.z*uGn).xy/uMap.z; float z0=waves(p,V),zx=waves(p+vec2(.004,0),V),zy=waves(p+vec2(0,.004),V); vec3 b0=vec3(p*vec2(8.,11.)-V*.0+vec2(0.,-uT*.25),uT*.30); float y0=vn(b0),yx=vn(b0+vec3(.12,0.,0.)),yy=vn(b0+vec3(0.,.12,0.)); vec2 g=vec2(hx,hy)*1.35+vec2(wx,wy)/uFull*.45+vec2(zx-z0,zy-z0)*.9*smoothstep(.15,1.,length(V))*smoothstep(.2,.8,a/uFull)+vec2(yx-y0,yy-y0)*1.7*smoothstep(.45,1.,a/uFull); vec3 N=normalize(vec3(-g,1.)); float x=clamp(a/uFull,0.,1.25);
    float h=min(.6,under(p)), t=f.r/max(a,.001)+.05*(N.y-N.x)+1.1*h; vec3 dye=ink(1.-abs(1.-abs(t))), deep=pow(dye,vec3(1.+.45*x)); float key=max(0.,dot(N,normalize(vec3(-.45,-.68,.58)))), fr=.035+.965*pow(1.-N.z,2.6); vec3 R=reflect(vec3(0,0,-1),N);
    vec2 v=u+N.xy*vec2(1./uAsp,1.)*.030*x; float ed=texture(uSurf,v).g, skin=dot(texture(uSkin,v).rgb,vec3(.33));   // the wall, seen through it
    vec2 A2=normalize(vec2(.46,.72)); float far=max(0.,dot(N.xy,A2)), near=max(0.,-dot(N.xy,A2)); vec3 cream=mix(dye,vec3(1.),.10);
    vec3 l=deep*(.07+.18*x*exp(-h*7.)+.55*key*key*exp(-h*4.)+.55*exp(-h*26.)*x+.12*skin)+deep*ed*ed*.45;   // light comes in from its surface, and gets less the deeper it is
    l+=cream*pow(far,1.25)*1.25; l*=1.-.45*pow(near,1.5);   // and gathers on the far side of every rounded edge
    vec3 film=.5+.5*cos(6.2832*(x*1.7+N.x*.6-N.y*.4+uT*.05+vec3(0.,.33,.67))); l+=mix(film,dye,.62)*pow(1.-N.z,.9)*.55*x;   // colours of a thin skin where it curves
    l+=room(R,dye)*(fr*.85+.15)*(.25+.75*min(1.,x)); l*=uBright; c=mix(c,l,m); }
  float D=length(p-uShock.xy), z=D-uShock.z; vec3 tone=mix(lift(pal(D*.5+uT*.02)),vec3(1.),.45); c+=tone*uShock.w*exp(-z*z*160.)*(S.g*S.g*1.4+.04);
  o=vec4(c*lit*uK,1); }`;

export class Liquid {
  static early = [...Fluid.early, [DROP_F, DROP_V], [SOFT], [LESS], [WET], [FS]];
  constructor(s) {
    this.s = s; this.ground = new Ground(s.S, s.K, s.e.asp); const [x0, y0, x1, y1] = this.box = this.ground.box, big = Math.sqrt(Math.max(.02, (x1 - x0) * (y1 - y0)) / s.e.asp); this.unit = clamp(big / .92, .42, 1); this.fluid = new Fluid(s, this.ground, this.box, { rows: 240 }); this.t = rnd() * 40; this.taps = []; this.wait = 0; this.fly = 99; this.shock = [0, 0, 9, 0]; this.kick = 0; this.age = 0; this.down = 1; this.bright = 1; this.hop = 0; this.hue = rnd() * 6.28; this.resize();
  }
  resize() { const { s } = this; this.drop(); const w = s.w >> 1, h = s.h >> 1, f = { ifmt: 'RGBA16F' }; this.F = [0, 1, 2, 3].map(() => s.target(w, h, f)); this.W = [s.target(w, h, f), s.target(w, h, f)]; this.N = [1, 2, 3, 3].map(k => s.target(w >> k, h >> k, f)); const { g } = s; g.clearColor(0, 0, 0, 0); for (const x of this.W) { g.bindFramebuffer(g.FRAMEBUFFER, x.f); g.clear(g.COLOR_BUFFER_BIT); } }
  drop() { for (const x of [...(this.F || []), ...(this.W || []), ...(this.N || [])]) this.s.G.free(x); }
  free() { this.drop(); this.fluid.free(); }
  // one more stream: over something it can strike, in a colour of its own
  tap(wide) { const P = this.ground.perch.filter(p => p.open > .25 && p.y > this.box[1] + .06), U = this.unit, taken = x => this.taps.some(t => Math.abs(t.x - x) < .10 * U); let x = 0; for (let k = 0; k < 12; k++) { if (P.length && rnd() < .85) { let sum = 0; for (const p of P) sum += Math.sqrt(p.l) * p.open; let q = rnd() * sum, p = P[0]; for (const c of P) if ((q -= Math.sqrt(c.l) * c.open) <= 0) { p = c; break; } x = p.x0 + (p.x1 - p.x0) * (.15 + .7 * rnd()); } else x = this.box[0] + (this.box[2] - this.box[0]) * (.06 + .88 * rnd()); if (!taken(x)) break; }
    const hue = clamp(.5 + .27 * Math.sin(this.hue) + (rnd() - .5) * .52, 0, 1); return { x, wide: (wide || .006 + .010 * rnd()) * U, v: .36 * U, age: 0, left: 7 + 9 * rnd(), hue, way: (rnd() - .5) * .02 * U }; }
  go(x, y, size) { this.shock = [x, y, 0, size >= 1 ? 1 : .5]; if (size < 1) { this.puff = [x, y, 1]; return; } if (this.fly < HANG + 3) return; this.fly = 0; this.landed = false; }
  step(dt, real, M) {
    const { s, unit: U } = this, wind = s.wind, [x0, , x1] = this.box; dt = Math.min(dt, .04); this.dt = dt; this.t += dt; this.hue += dt * .085; this.age += dt; this.fly += dt; this.shock[2] += dt * 1.15; this.shock[3] *= Math.exp(-dt * 1.15); const f = this.fly, up = f < HANG;
    // which way is down: a little to one side and to the other, and for a while the other way altogether
    const down = f < .55 ? 1 - 1.85 * ease(f / .55) : f < HANG - .15 ? -.85 : f < HANG + .10 ? -.85 + 2.6 * ease((f - HANG + .15) / .25) : 1 + .75 * Math.exp(-(f - HANG - .10) * 2.2), lean = (.07 + .08 * wind) * Math.sin(this.t * .41) + .02 * Math.sin(this.t * 1.03), G = 1.5 * U * down; if (!up && !this.landed && f < 90) { this.landed = true; const [hx, hy] = s.e.hub; this.shock = [hx, hy, 0, 1]; }
    this.bright += ((up ? 1.30 : 1 + .25 * wind) + .22 * M.kick - this.bright) * Math.min(1, dt * 5); if ((this.kick -= dt) < 0 && M.kick > .5 && !up) { this.kick = .24; this.hop = .055 * M.kick * U; }
    // the streams: a few thin ones while it is calm, more and wider as the tension grows
    const want = this.age < 3 ? 5 : Math.round(2.4 + 4 * wind); for (const q of this.taps) { q.age += dt; q.left -= dt; q.x += q.way * dt * Math.sin(this.t * .7 + q.hue * 9); } this.taps = this.taps.filter(q => q.left > 0); if (this.taps.length < want && (this.wait -= dt) < 0) { this.wait = this.age < 3 ? .12 : .4 + rnd() * .9; this.taps.push(this.tap(wind > .6 && rnd() < .5 ? .03 + .03 * rnd() : 0)); }
    const open = up ? 0 : f < HANG + 1.6 ? 0 : 1, from = open ? this.taps.slice(0, 7).map(q => { const k = ease(q.age / .5) * ease(q.left / .8) * (1 + .7 * wind + .25 * M.kick), wide = q.wide * (.35 + .65 * k); return { x: clamp(q.x, x0 + .01, x1 - .01), wide, v: q.v, much: 2 * wide * q.v * k, ink: [q.hue, 0, 0] }; }).filter(q => q.much > 1e-5) : [];
    const hd = s.e.hand; this.press = 1 / (Math.max(.3, Math.abs(G)) * dt / 3 * this.fluid.per ** 2); this.fluid.step(dt, { mix: .14, g: [G * Math.sin(lean), G * Math.cos(lean)], from, lid: up, hand: hd && (hd.k > .02 || hd.men) && hd.v0 ? hd.v0 : null, hop: this.hop, over: up ? .25 : 1 + 1.5 * wind }); this.hop = 0;
  }
  draw(U, c) {
    const { s, fluid: L } = this, { G, g } = s, pal = U.uPal; if (!this.road || this.pal !== pal[0] + pal[7] * 3) { this.pal = pal[0] + pal[7] * 3; this.road = road(pal); } const [A, B, D, E] = this.F, tx = [1 / A.w, 1 / A.h], big = Math.max(3, 4.8 / L.per * A.h) / 2 / A.h, full = 4 * (big * L.per) ** 2 * Math.PI / 3;
    G.bind(s.prog('ldrop', DROP_F, DROP_V), A, A.w, A.h, { uPA: L.a[0], uPB: L.b[0], uMap: [L.x0, L.top, 1 / L.per], uAsp: s.e.asp, uBig: big }); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); s.add(); g.drawArrays(g.TRIANGLES, 0, L.n * 6); s.plain();
    const soft = s.prog('lsoft', SOFT), less = s.prog('lless', LESS); G.draw(soft, B, B.w, B.h, { uSrc: A, uTx: tx, uWay: [tx[0] * 1.2, 0] }); G.draw(soft, A, A.w, A.h, { uSrc: B, uTx: tx, uWay: [0, tx[1] * 1.2] }); G.draw(soft, B, B.w, B.h, { uSrc: A, uTx: tx, uWay: [tx[0] * 2.6, 0] }); G.draw(soft, D, D.w, D.h, { uSrc: B, uTx: tx, uWay: [0, tx[1] * 2.6] }); G.draw(soft, E, E.w, E.h, { uSrc: D, uTx: tx, uWay: [tx[0] * 4.2, 0] }); G.draw(soft, D, D.w, D.h, { uSrc: E, uTx: tx, uWay: [0, tx[1] * 4.2] });
    const W = this.W; G.draw(s.prog('lwet', WET), W[1], W[1].w, W[1].h, { uSrc: W[0], uField: A, uTx: tx, uKeep: Math.exp(-(this.dt || .016) * .62) }); W.reverse();
    const N = this.N; let P = A; for (const x of N.slice(0, 3)) { G.draw(less, x, x.w, x.h, { uSrc: P, uTx: [1 / x.w, 1 / x.h], uPx: [.8 / P.w, .8 / P.h] }); P = x; } const l = N[3]; G.draw(soft, l, l.w, l.h, { uSrc: N[2], uTx: [1 / l.w, 1 / l.h], uWay: [1.6 / l.w, 0] }); G.draw(soft, N[2], l.w, l.h, { uSrc: l, uTx: [1 / l.w, 1 / l.h], uWay: [0, 1.6 / l.h] });
    s.add(); G.draw(s.prog('liquid', FS), c, c.w, c.h, { ...U, uInk: this.road, uField: A, uWide: D, uNear: N[2], uWet: W[0], uGrid: L.new, uPress: L.p[0], uPk: this.press || 0, uGn: [1 / L.w, 1 / L.h], uMap: [L.x0, L.top, L.per], uFx: tx, uFull: full, uBright: this.bright, uShock: this.shock }); s.plain();
  }
}
