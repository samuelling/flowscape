// A marble run at night. Bars of glass hang on cords from one real ledge to the next, like those of a xylophone. Each lights up in the color of whoever rolls over it, and so do the real edges.
// All that glows is drawn into a picture of its own first; blurred, the same picture is the light it throws on the relief. The marbles come last, because one looks through them.
import { ROOM, NOISE } from '../js/show/stage.js';
import { LAY } from '../js/lay.js';
import { Brush, QUAD, clamp, hyp, R as rand, mix } from '../kessler/brush.js';
import { RAD, BAR } from './race.js';
import { inkOf, twoOf } from './marbles.js';
const TAU = 6.2831853, WIDE = 512, TAIL = 26;
const WALL = ROOM + NOISE + LAY + `uniform sampler2D uImg; uniform float uPhoto; uniform vec4 uRing[4]; uniform vec3 uRingC[4]; out vec4 o;
vec3 G(vec2 u){ return textureLod(uImg,u,3.).rgb*.26+textureLod(uImg,u,4.).rgb*.38+textureLod(uImg,u,5.).rgb*.50+textureLod(uImg,u,6.).rgb*.46+textureLod(uImg,u,7.).rgb*.34; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec3 n=facing(u,k,1.7),N=vec3(dot(n,uA[k]),dot(n,uC[k]),dot(n,uN[k])); Lie g=lie(u); vec3 sk=pow(texture(uSkin,u).rgb,vec3(2.2)); sk/=max(.12,max(sk.r,max(sk.g,sk.b))*.8+.10); vec3 al=mix(vec3(.82),sk,.20+.5*uPhoto);
  float edge=g.str*exp(-g.d*g.d*1.7e5); vec3 dusk=vec3(.12,.17,.40),c=al*dusk*(.006+.022*max(0.,dot(N,normalize(vec3(-.4,-.8,.4)))))+dusk*edge*(.11+.04*sin(uT*.33+g.t*13.));
  vec4 me=textureLod(uImg,u,0.); vec3 b=G(u); b/=1.+.55*max(b.r,max(b.g,b.b)); vec3 W=vec3(1.); vec2 e=vec2(.022/uAsp,.022),t=vec2(dot(G(u+vec2(e.x,0))-G(u-vec2(e.x,0)),W),dot(G(u+vec2(0,e.y))-G(u-vec2(0,e.y)),W)); float l0=dot(b,W); t/=length(t)+.003+.10*l0; float s=max(0.,dot(N,normalize(vec3(t*1.25,.50)))); c+=al*b*(s*s*.80+.05)*1.35+b*edge*1.5;
  // a knock goes out over the wall as a ring
  for(int i=0;i<4;i++){ vec4 q=uRing[i]; if(q.w<.004) continue; float r=length(p-q.xy),w=r-q.z; c+=uRingC[i]*q.w*exp(-w*w*900.)*(edge*2.4+.012+.22*max(0.,dot(N.xy,normalize(p-q.xy+1e-4)))); }
  c=c*(1.-me.a)+me.rgb; o=vec4(c*uK,1); }`;
// ---- ribbons: turns, real edges, the lift, cords and the tails of light. A row of points each, and how brightly each of them is lit
const RIBV = ROOM + `uniform sampler2D uPts,uHot; uniform vec4 uRib; out float s,v,age; out vec3 hot; out vec2 nr;
vec4 at(int i){ i=clamp(i,0,int(uRib.y)-1)+int(uRib.x); return texelFetch(uPts,ivec2(i&511,i>>9),0); }
void main(){ int i=gl_VertexID>>1,j=clamp(i,0,int(uRib.y)-1)+int(uRib.x); vec4 a=at(i); vec2 t=at(i+1).xy-at(i-1).xy; t/=max(length(t),1e-6); nr=vec2(-t.y,t.x); v=(gl_VertexID&1)==0?-1.:1.; s=a.z; age=a.w; hot=texelFetch(uHot,ivec2(j&511,j>>9),0).rgb; vec2 p=a.xy+nr*v*uRib.z; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const RIBF = NOISE + `in float s,v,age; in vec3 hot; in vec2 nr; uniform float uT; uniform vec2 uTx; uniform vec4 uWay,uRib; uniform vec3 uTint; out vec4 o;
// uWay: what it is, which way it leads, how much of it there is, how long it is
void main(){ int k=int(uWay.x); float a=abs(v),px=uTx.y/uRib.z,h=max(hot.r,max(hot.g,hot.b)); vec3 c=vec3(0); float cov=0.;
  if(k==0){ // a turn: a half pipe of glass
    float in_=smoothstep(1.,1.-px*1.6,a); float wall=exp(-pow((a-.80)/.13,2.)),gl=pow(max(0.,dot(normalize(nr*v+vec2(0.,1e-4)),normalize(vec2(-.5,-.85)))),3.); c=vec3(.16,.23,.46)*(wall*.62+.05)+vec3(.55,.70,1.)*wall*gl*.50+hot*(.55*exp(-v*v*1.6)+wall*.9)+mix(hot,vec3(h),.5)*exp(-v*v*14.)*.8; cov=in_*(.55*wall+.14); c*=in_; }
  else if(k==1){ // a real edge that is part of the way: light runs along it, the way one has to go
    float core=exp(-v*v*26.),glow=exp(-v*v*3.2)*(1.-a*a); float q=pow(.5+.5*sin(s*46.*uWay.y-uT*5.),10.); c=uTint*(core*(.34+.75*q)+glow*.10)+hot*(core*1.5+glow*.75)+mix(hot,vec3(h),.6)*core*.9; }
  else if(k==2){ float f=1.-age; float core=exp(-v*v*9.),glow=exp(-v*v*2.6)*(1.-a*a); c=hot*(core*1.15+glow*.45)*f*f+mix(hot,vec3(h),.5)*exp(-v*v*40.)*f*f*f*.7; }
  else if(k==3){ // the lift: a glass tube with light climbing in it
    float in_=smoothstep(1.,1.-px*1.6,a),wall=exp(-pow((a-.86)/.10,2.)),y=s*30.-uT*7.,r=pow(.5+.5*cos(y+v*v*1.4),14.),d=smoothstep(1.,.2,a); c=vec3(.18,.25,.48)*(wall*.75+.05)+vec3(.6,.75,1.)*exp(-pow((v+.58)/.10,2.))*.10+uTint*r*d*.38+hot*(exp(-v*v*2.2)*1.2+wall*.7); cov=in_*(.5*wall+.16); c*=in_; }
  else if(k==4){ c=vec3(.40,.44,.58)*.20*exp(-v*v*5.); }
  else { float core=exp(-v*v*30.),glow=exp(-v*v*3.)*(1.-a*a); float q=pow(.5+.5*sin(s*40.*uWay.y-uT*7.),8.); c=uTint*(core*(.22+.70*q)+glow*.08)+hot*(core*1.8+glow*1.0)+mix(hot,vec3(h),.6)*core; }
  o=vec4(c*uWay.z,cov*uWay.z); }`;
// ---- bars, and the flaps of the tray, which are only longer
const BARF = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; uniform vec2 uTx; uniform float uT; out vec4 o;
// B: how it hangs, how lit it is, what it is (0 a bar, 1 thin glass, 2 one that pushes, 3 a flap), a number of its own; C: the color of that light, how much of it is there; D: half its length and height, which way it leads
float box(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){ vec2 p=q*A.z; float cs=cos(B.x),sn=sin(B.x); p=vec2(cs*p.x+sn*p.y,-sn*p.x+cs*p.y); float px=uTx.y*.75,d=box(p,D.xy,D.y*.62),a=smoothstep(px,-px,d),y=p.y/D.y,x=p.x/D.x,h=B.y; vec3 T=C.rgb,W=mix(T,vec3(max(T.r,max(T.g,T.b))),.55),c; float cov=.94; int k=int(B.z);
  float top=exp(-pow((y+.70)/.22,2.)),low=exp(-pow((y-.86)/.20,2.)),end=smoothstep(.80,1.,abs(x));
  if(k==0||k==3){ float g=.5+.5*vn(vec3(p.x*150.+B.w*40.,y*1.2,B.w*9.)); c=mix(vec3(.054,.080,.185),vec3(.018,.026,.066),smoothstep(-1.,1.,y))*(.75+.5*g)+vec3(.32,.45,.86)*top*(.56+.20*g)+vec3(.13,.19,.40)*low*.42+vec3(.25,.34,.65)*end*.14; float r=length(vec2(abs(p.x)-D.x*(k==3?.93:.68),p.y))/.00165; if(k==0) c=mix(c,vec3(.75,.50,.22)*(.35+.65*smoothstep(.8,-.8,(p.x*sign(p.x)-D.x*.68+p.y)/.00165)),smoothstep(1.15,.85,r)); }
  else if(k==1){ vec2 z=p*vec2(130.,190.)+B.w*30.; float cr=abs(vn(vec3(z,1.))-.5)+.6*abs(vn(vec3(z*2.1,4.))-.5),tw=pow(.5+.5*sin(uT*2.3+B.w*50.+p.x*160.),24.); c=vec3(.10,.17,.27)*.55+vec3(.75,.92,1.)*(top*.75+low*.30+end*.22)+vec3(.8,.95,1.)*smoothstep(.055,.0,cr)*.30+vec3(1.)*tw*top*1.1; cov=.42; }
  else { float w=fract((p.x*D.z+abs(p.y)*1.15)*52.-uT*2.6),v=smoothstep(.0,.12,w)*smoothstep(.62,.45,w); c=vec3(.05,.03,.012)+vec3(1.,.50,.10)*(v*.62+top*.30+.05); }
  c+=T*h*(.42+.55*exp(-x*x*1.4)*(1.-.25*y))+W*h*h*(exp(-x*x*2.2-y*y*1.3)*.85)+W*h*top*.6;
  float out_=max(0.,d); vec3 halo=T*h*exp(-out_*170.)*.30*(1.-a); o=vec4((c*a*mix(1.,cov,k==1?.55:0.)+halo)*C.w,a*cov*C.w); }`;
// ---- a bell that stands in the way
const BELLF = `in vec2 q; flat in vec4 A,B,C,D,E; uniform vec2 uTx; uniform float uT; out vec4 o;
// B: how far it has fallen over and which way, how it rings, how lit it is
void main(){ vec2 p=q*A.z; p.y+=0.; float px=uTx.y*.8,cs=cos(B.x),sn=sin(B.x); p=vec2(cs*p.x+sn*p.y,-sn*p.x+cs*p.y); float y=-p.y/.030,w=mix(.0125,.0058,smoothstep(.10,.62,y))*(1.-smoothstep(.60,.80,y))+.0022*smoothstep(.16,.0,y); w+=.0; float body=max(abs(p.x)-w,max(p.y,-.024-p.y)),knob=length(p-vec2(0.,-.0262))-.0030,d=min(body,knob),a=smoothstep(px,-px,d); float x=p.x/max(w,.001); vec3 n=vec3(clamp(x,-1.,1.),0.,sqrt(max(0.,1.-x*x))); float L=max(0.,dot(n,normalize(vec3(-.55,-.1,.6)))); vec3 c=vec3(.66,.38,.11)*(.10+.62*L*L)+vec3(1.,.82,.48)*pow(L,18.)*.9+vec3(.95,.62,.22)*exp(-pow((x-.62)/.12,2.))*.16; c+=vec3(1.,.75,.35)*smoothstep(.0025,.0,abs(p.y+.0030))*.18; c+=vec3(1.,.72,.30)*C.x*(.35+.7*L);
  float r=length(q*A.z+vec2(0.,.013)); vec3 ring=vec3(1.,.70,.28)*C.x*exp(-pow((r-.012-.034*(1.-C.x))/.0016,2.))*.8; o=vec4((c*a+ring)*C.w,a*C.w); }`;
// ---- a marble. Looking into it: light is bent at its face, goes through the colored fins inside, and brings the picture behind it along, upside down
const BALLF = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; uniform sampler2D uImg; uniform vec2 uTx; uniform float uT,uAsp; out vec4 o;
// B: how far it has turned, a number of its own, stone or glass, whether it was just hit; C, D: its colors; E: how much of it is there, how fast it goes
void main(){ vec2 p=q*A.z/${RAD}; float r=length(p),px=uTx.y*.8/${RAD}; vec3 K=C.rgb,T=D.rgb; float a=smoothstep(1.+px,1.-px,r); vec3 c=vec3(0);
  if(r<1.+px){ vec3 n=vec3(p,sqrt(max(0.,1.-min(1.,r*r)))),d=refract(vec3(0,0,-1),n,1./1.48); float te=-2.*dot(n,d); vec3 l=normalize(vec3(-.45,-.66,.60)); float cs=cos(B.x),sn=sin(B.x),ti=.55+.35*sin(B.y*17.)+.10*sin(uT*.4+B.y*9.),ct=cos(ti),st=sin(ti); float F=.04+.96*pow(1.-n.z,5.);
    if(B.z<.5){ float left=1.; for(int i=0;i<8;i++){ vec3 x=n+d*te*(float(i)+.5)/8.; x=vec3(cs*x.x+sn*x.y,-sn*x.x+cs*x.y,x.z); x=vec3(x.x,ct*x.y-st*x.z,st*x.y+ct*x.z); float R=length(x.yz),th=atan(x.y,x.z)+x.x*1.5,f=smoothstep(.35,.86,cos(th*3.))*smoothstep(.80,.60,R)*smoothstep(1.,.62,abs(x.x)),core=smoothstep(.20,.08,R)*smoothstep(.85,.6,abs(x.x)); vec3 m=mix(K,T,.5+.5*sin(th*1.5+x.x*3.))*(.45+.75*max(0.,-x.z*.4+.6)); c+=left*(m*f*.42+mix(T,vec3(1.),.4)*core*.30); left*=1.-.34*f-.26*core; }
      vec2 z=A.xy-p*${RAD}*1.9; vec3 bg=textureLod(uImg,z/vec2(uAsp,1.)+.5,1.3).rgb; c+=left*(bg*(.55+.45*K)*.9+K*.055); c+=K*pow(max(0.,dot(n,normalize(vec3(.42,.62,.55)))),3.5)*.62+K*.05; }
    else { vec3 x=vec3(cs*n.x+sn*n.y,-sn*n.x+cs*n.y,n.z); x=vec3(x.x,ct*x.y-st*x.z,st*x.y+ct*x.z); float w=fbm(x*2.6+B.y*30.),b=.5+.5*sin((x.x*2.2+w*2.6)*5.+B.y*20.); vec3 m=mix(T,K,smoothstep(.2,.8,b)); m*=.7+.6*w; c=m*(.10+.85*max(0.,dot(n,l))+.14*max(0.,dot(n,normalize(vec3(.5,.6,.4)))))+K*.02; }
    c+=vec3(1.)*pow(max(0.,dot(reflect(vec3(0,0,-1),n),l)),46.)*1.5+vec3(.55,.68,1.)*smoothstep(.80,.92,dot(reflect(vec3(0,0,-1),n),normalize(vec3(-.35,-.80,.30))))*.16+(vec3(.35,.45,.75)*.55+K*.5)*F; c+=mix(K,vec3(1.),.4)*B.w*(.25+.8*pow(1.-n.z,2.)); }
  vec3 halo=K*exp(-max(0.,r-1.)*5.5)*(.16+.35*B.w)*(1.-a)*(B.z<.5?1.:.35); o=vec4((c*a+halo)*E.x,a*E.x); }`;

export class View extends Brush {
  static early = [...Brush.early, [WALL], [RIBF, RIBV], [BARF, QUAD], [BELLF, QUAD], [BALLF, QUAD]];
  constructor(stage, game) {
    super(stage, game, game.A); const { G } = stage; Object.assign(this.P, G.downhill ||= { wall: G.prog(WALL), rib: G.prog(RIBF, RIBV), bar: G.prog(BARF, QUAD), bell: G.prog(BELLF, QUAD), ball: G.prog(BALLF, QUAD) }); this.max = 1100; this.d = 0; this.pts = this.hot = null; this.tails = new Map(); this.rings = []; this.open = 1; this.lamps3 = 0; this.up = 0; this.of = null; this.fall = null; this.note = null;
    this.room = { title: game.A.box(4.6, 0, -.14, { pull: .10, most: .28, gap: .004 }) || { x: 0, y: -.14, w: .8, h: .17 } }; this.where = null;
  }
  free() { const { G } = this.s; for (const x of [this.pts, this.hot, this.img]) G.free(x); super.free(); } resize() { this.s.G.free(this.img); this.img = null; }
  get W() { return this.game.W; }

  // ---- a new course: everything that doesn't move is put into rows of points once
  meet(c) {
    if (this.of) { this.fall = { bars: this.bars, t: 0 }; } this.of = c; this.up = 0; this.rib = []; this.bars = []; const { G } = this.s, pts = []; const add = (kind, P, o) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.rib.push({ kind, at: pts.length, n: P.length, S, P, ...o }); P.forEach((p, i) => pts.push([p[0], p[1], S[i], 0])); return this.rib.at(-1); };
    // a turn is drawn with round, even steps
    const fine = (P, step) => { const L = [P[0]]; for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.ceil(hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / step)); for (let k = 1; k <= n; k++) L.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / n]); } return L; }, soft = (P, t) => { let L = P.map(p => p.slice()); for (let k = 0; k < t; k++) L = L.map((p, i) => i && i < L.length - 1 ? [(L[i - 1][0] + 2 * p[0] + L[i + 1][0]) / 4, (L[i - 1][1] + 2 * p[1] + L[i + 1][1]) / 4] : p); return L; };
    for (const p of c.P) {
      p.cell = Array.from({ length: Math.ceil(p.len / BAR) + 1 }, () => [0, 0, 0, 0, 0]); if (p.kind === 'none' || p.P[0][0] > 5) continue; if (p.kind === 'turn') { add(0, soft(fine(p.P, .012), 2).map((q, i, L) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, m = c.mid(p); let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; if ((m[0] - q[0]) * nx + (m[1] - q[1]) * ny > 0) { nx = -nx; ny = -ny; } return [q[0] + nx * .0042, q[1] + ny * .0042]; }), { p, w: .0062, d: p.d }); continue; }
      if (p.kind === 'loop') { const T = c.R.thing; add(5, soft(fine(p.P, .010).map(q => { const [a, b] = T.normal(q[0], q[1]), s = T.at(q[0], q[1]); return [q[0] - a * s, q[1] - b * s]; }), 2), { p, w: .0075, d: p.d }); continue; }
      // stretches of light and stretches of real edge
      let a = 0; for (let i = 1; i <= p.real.length; i++) if (i === p.real.length || p.real[i] !== p.real[a]) { const Q = p.P.slice(a, i + 1); if (p.real[a]) add(1, soft(Q, 1), { p, from: p.S[a], w: .0075, d: p.d, quiet: p.kind === 'ledge' }); else { add(4, Q, { p, from: p.S[a], w: .0022, d: p.d }); const l0 = p.S[a], l1 = p.S[i], n = Math.max(1, Math.round((l1 - l0) / BAR)), step = (l1 - l0) / n; for (let k = 0; k < n; k++) { const s = l0 + (k + .5) * step, [x, y, tx, ty] = c.on(p, s), g = c.glass.find(g => g.p === p && s > g.a && s < g.b), b = c.boosts.find(g => g.p === p && s > g.a && s < g.b); this.bars.push({ x: x - ty * -.0046 * Math.sign(tx || 1), y: y + .0046, a: Math.atan2(ty * Math.sign(tx || 1), Math.abs(tx)), p, c: Math.floor(s / BAR), l: step * .43, g, b, r: Math.random(), dip: 0, vd: 0 }); } } a = i; }
    }
    { const L = c.lift.P.filter((p, i) => i % 2 === 0); this.lift = add(3, L, { w: RAD + .0045, d: 1, p: { cell: Array.from({ length: Math.ceil(c.lift.l / BAR) + 1 }, () => [0, 0, 0, 0, 0]) } }); }
    // they come in from the top of the way to its end
    const T = c.P.map(p => p.t0); this.bars.forEach(b => { const s = (b.c + .5) * BAR / b.p.len; b.in = T[b.p.i] * .10 + s * .10 * Math.max(.3, b.p.t1 - b.p.t0); }); this.tail0 = pts.length; const n = pts.length + 8 * TAIL, h = Math.ceil(n / WIDE); if (!this.pts || this.pts.h < h) { G.free(this.pts); G.free(this.hot); this.pts = G.tex({ w: WIDE, h, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.hot = G.tex({ w: WIDE, h, ifmt: 'RGBA32F', filter: 'NEAREST' }); } this.pd = new Float32Array(WIDE * this.pts.h * 4); this.hd = new Float32Array(WIDE * this.pts.h * 4); pts.forEach((p, i) => this.pd.set(p, i * 4)); this.tails.clear(); this.where = null;
  }

  on(e) {
    const ink = m => inkOf(m); switch (e.k) {
      case 'course': this.meet(e.course); break;
      case 'bar': { const q = e.p.cell?.[e.b]; if (q) { const k = clamp(.35 + e.v * .55, 0, 1.15); this.light(q, ink(e.m), k); for (const b of this.bars) if (b.p === e.p && b.c === e.b) b.vd += .035 * Math.min(1, e.v); } break; }
      case 'clack': this.spray(e.x, e.y, 5 + Math.round(e.v * 14), mix(ink(e.a), ink(e.b), .5), .12 + e.v * .22, { life: .45, r: .0016 }); this.lamp(e.x, e.y, [1, .95, .9], .5 * e.v, .16); break;
      case 'land': if (e.v > .5) this.spray(e.x, e.y, 4, ink(e.m), .10 + .1 * e.v, { life: .4, r: .0014, dir: -Math.PI / 2, wide: 2.4 }); break;
      case 'knock': this.ring(e.x, e.y, ink(e.m), .8); this.spray(e.x, e.y, 9, ink(e.m), .18, { life: .5, r: .0016 }); break;
      case 'hop': this.spray(e.x, e.y + RAD, 5, ink(e.m), .08, { life: .35, r: .0014, dir: Math.PI / 2, wide: 2.2 }); break;
      case 'slam': this.spray(e.x, e.y - RAD, 7, ink(e.m), .10, { life: .35, r: .0015, dir: -Math.PI / 2, wide: .8 }); break;
      case 'shock': this.ring(e.x, e.y, ink(e.m), 1.4); this.spray(e.x, e.y, 26, ink(e.m), .34, { life: .6, r: .0020 }); break;
      case 'glass': this.spray(e.x, e.y, 46, [.65, .88, 1], .34, { life: 1.1, r: .0020 }); this.ring(e.x, e.y, [.6, .85, 1], 1); this.lamp(e.x, e.y, [.8, .95, 1], 1.2, .4); break;
      case 'bell': this.ring(e.x, e.y, [1, .70, .30], .7); this.spray(e.x, e.y, 10, [1, .75, .35], .16, { life: .5, r: .0015 }); break;
      case 'boost': this.spray(e.x, e.y, 12, [1, .60, .16], .16, { life: .5, r: .0016 }); break;
      case 'lap': case 'lift': this.spray(e.x, e.y, 16, ink(e.m), .20, { life: .7, r: .0018 }); if (e.lap && e.m.slot >= 0) this.pop(e.last ? 'last lap' : `lap ${e.lap + 1}`, e.x + (this.of.e || 1) * .10, e.y - .05, ink(e.m), .015); break;
      case 'finish': this.ring(e.x, e.y, ink(e.m), e.place === 1 ? 2.4 : 1); this.spray(e.x, e.y, e.place === 1 ? 120 : 40, ink(e.m), .5, { life: 1.5, r: .0022 }); this.pop(['1st', '2nd', '3rd'][e.place - 1] || `${e.place}th`, e.x + (this.of.e || 1) * .09, e.y - .06, ink(e.m), .024); break;
      case 'out': this.spray(e.x, e.y, 6, ink(e.m), .10, { life: .4, r: .0014 }); break; case 'go': this.open0 = 0; break; case 'puff': this.spray(e.x, e.y, 10, [.7, .8, 1], .14, { life: .6, r: .0018 }); break;
    }
  }
  light(q, c, k) { const a = q[3]; if (a < .02) { q[0] = c[0]; q[1] = c[1]; q[2] = c[2]; } else for (let j = 0; j < 3; j++) q[j] += (c[j] - q[j]) * .75; q[3] = Math.max(a, k); }
  ring(x, y, c, k) { this.rings.push({ x, y, c, k, a: 0 }); if (this.rings.length > 4) this.rings.shift(); }
  step(st, dt, M) {
    const g = this.game; g.step(dt, M); const ev = g.take(); if (g.W.course && this.of !== g.W.course) this.meet(g.W.course); for (const e of ev) this.on(e); g.heard(ev); const d = g.paused ? 0 : Math.min(dt, .05), W = g.W, c = W.course; this.d = d; this.t += d; this.up += d; this.age(d); if (this.fall && (this.fall.t += d) > 1.4) this.fall = null; for (const r of this.rings) r.a += d; this.rings = this.rings.filter(r => r.a < 1.1); if (!c) return;
    // light stays for a moment where somebody has been, and bars swing on their cords
    const cool = Math.exp(-d * 2.1); for (const p of c.P) if (p.cell) for (const q of p.cell) q[3] *= cool; for (const q of this.lift.p.cell) q[3] *= Math.exp(-d * 3.5); for (const b of this.bars) { b.vd += (-b.dip * 620 - b.vd * 9) * d; b.dip += b.vd * d; }
    for (const m of W.M) {
      const ink = inkOf(m); if (m.ride && !m.ride.park) { const p = m.ride.up ? this.lift.p : m.ride.p, q = p.cell?.[Math.floor(m.ride.s / BAR)]; if (q) this.light(q, ink, .9); } else for (const p of c.P) if (p.kind === 'turn' && Math.abs(m.x - c.mid(p)[0]) < .11 && Math.abs(m.y - c.mid(p)[1]) < .26) { let b = -1, e = RAD * 1.5; p.P.forEach((q, i) => { const l = hyp(q[0] - m.x, q[1] - m.y); if (l < e) { e = l; b = i; } }); if (b >= 0) this.light(p.cell[Math.min(p.cell.length - 1, Math.floor(p.S[b] / BAR))], ink, .85); }
      let L = this.tails.get(m.id); if (!L) this.tails.set(m.id, L = { P: [], n: 0 }); L.seen = this.t; const v = L.P[0]; if (!v || hyp(v[0] - m.x, v[1] - m.y) > .09) L.P = [[m.x, m.y, 0]]; else if (hyp(v[0] - m.x, v[1] - m.y) > .007) L.P.unshift([m.x, m.y, 0]); for (const q of L.P) q[2] += d / .42; L.P = L.P.filter((q, i) => q[2] < 1 && i < TAIL - 1);
    } for (const [k, L] of this.tails) if (this.t - L.seen > .5) this.tails.delete(k);
    const shut = W.state === 'grid' || ((W.state === 'race' || W.state === 'board' || W.state === 'cup') && W.M.some(m => m.done)); this.open += ((shut ? 0 : 1) - this.open) * (1 - Math.exp(-d * (shut ? 9 : 13)));
  }

  draw(U, c) {
    this.nl = 0; this.dark = []; const { s, t } = this, { G, g } = s, game = this.game, W = game.W, C = this.of; if (!this.img || this.img.w !== c.w || this.img.h !== c.h) { G.free(this.img); this.img = G.target({ w: c.w, h: c.h, ifmt: 'RGBA16F' }); g.bindTexture(g.TEXTURE_2D, this.img.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } const I = this.img, B = { ...U, uT: t };
    g.bindFramebuffer(g.FRAMEBUFFER, I.f); g.viewport(0, 0, I.w, I.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); if (C) {
      // ribbons
      const H = this.hd, D = this.pd, all = clamp(this.up * .9); for (const r of this.rib) { const q = r.p?.cell; if (!q) continue; for (let i = 0; i < r.n; i++) { const j = (r.at + i) * 4, f = clamp(((r.from || 0) + r.S[i]) / BAR - .5, 0, q.length - 1.001), n = Math.floor(f), a = q[n], b = q[n + 1] || a, u = (1 - f + n) * a[3], w = (f - n) * b[3]; for (let c = 0; c < 3; c++) H[j + c] = a[c] * u + b[c] * w; } }
      let at = this.tail0; const tails = []; for (const [id, L] of this.tails) { const m = W.M.find(m => m.id === id); if (!m || L.P.length < 2 || tails.length > 7) continue; const k = inkOf(m), b = m.slot >= 0 ? .75 : .22, P = [[m.x, m.y, 0], ...L.P]; tails.push({ at, n: P.length }); P.forEach((q, i) => { D.set([q[0], q[1], i * .01, q[2]], (at + i) * 4); H.set([k[0] * b, k[1] * b, k[2] * b, 0], (at + i) * 4); }); at += P.length; }
      for (const [T, A] of [[this.pts, D], [this.hot, H]]) { g.bindTexture(g.TEXTURE_2D, T.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, WIDE, T.h, g.RGBA, g.FLOAT, A); }
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const real = [.42, .60, 1], rib = (r, kind, k) => { G.bind(this.P.rib, I, I.w, I.h, { ...B, uPts: this.pts, uHot: this.hot, uRib: [r.at, r.n, r.w, 0], uWay: [kind, r.d || 1, k, r.S?.at(-1) || 1], uTint: kind === 5 ? [1, .62, .25] : real }); g.drawArrays(g.TRIANGLE_STRIP, 0, r.n * 2); };
      for (const r of this.rib) if (r.kind === 4) rib(r, 4, all); for (const r of this.rib) if (r.kind !== 4) rib(r, r.kind, all * (r.quiet ? .22 : 1));
      // bars
      const rows = [], put = (b, k, drop = 0, spin = 0) => { const q = b.p.cell?.[b.c] || [0, 0, 0, 0], kind = b.g ? 1 : b.b ? 2 : 0; rows.push([b.x, b.y + b.dip * .5 + drop, b.l + .014, 0, b.a + spin, q[3], kind, b.r, q[0], q[1], q[2], k, b.l * (k < 1 ? .4 + .6 * k : 1), .0044, b.p.d, 0]); }; if (this.fall) for (const b of this.fall.bars) { const u = Math.max(0, this.fall.t - b.r * .35); put(b, 1 - clamp(this.fall.t / 1.2), 1.3 * u * u, (b.r - .5) * 6 * u); }
      for (const b of this.bars) { if (b.g?.open > .35) continue; const e = clamp((this.up - b.in) * 3.2), k = e * e * (3 - 2 * e) * (b.g?.open > 0 ? 1 - b.g.open / .35 : 1); if (k > .01) put(b, k, (1 - k) * -.03); } this.batch('bar', rows, B, I, 1); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      // the tray, whose floor opens in the middle
      { const T = C.tray, o = this.open, F = [], half = T.w / 2 + .008; for (const e of [-1, 1]) { const a = o * 1.32 * e, hx = T.x + e * (T.w + .016), x = hx - e * half * Math.cos(a), y = T.y + half * Math.abs(Math.sin(a)); F.push([x, y + .0046, half + .012, 0, -a * 1, 0, 3, .3 + e * .2, 0, 0, 0, all * (1 - o) ** 1.5, half, .0044, 1, 0]); } this.batch('bar', F, B, I, 1); }
      this.batch('bell', C.bells.map(b => { const f = b.up ? (b.t === 0 && !b.was ? 0 : 0) : clamp(b.t * 5) * (1 - clamp((b.t - 2.2) * 2.6)), glow = b.up ? 0 : Math.exp(-b.t * 2.4); return [b.x, b.y - .001, .050, 0, f * 1.45 * b.p.d + (b.up ? 0 : Math.sin(b.t * 40) * .10 * Math.exp(-b.t * 5)), 0, 0, 0, glow, 0, 0, clamp((this.up - .6) * 2)]; }), B, I, 1);
      s.add(); for (const r of tails) rib({ ...r, w: RAD * .80, d: 1, S: null }, 2, 1);
      // what the marbles themselves give off
      { const L = this.D; let n = 0; const add = (x, y, sx, sy, k, a, r) => { if (n * 8 + 8 > L.length) return; const j = n++ * 8; L[j] = x; L[j + 1] = y; L[j + 2] = sx; L[j + 3] = sy; L[j + 4] = k[0] * a; L[j + 5] = k[1] * a; L[j + 6] = k[2] * a; L[j + 7] = Math.min(.99, r * 10); }; for (const m of W.M) { const k = inkOf(m), b = m.slot >= 0 ? .62 : .16; add(m.x, m.y, 0, 0, k, b + m.flash * .5, .034); } for (const l of this.lamps) add(l.x, l.y, 0, 0, l.c, l.k * (1 - l.a / l.life) ** 2, .05); for (const q of this.Q) { const e = 1 - q.a / q.life; add(q.x, q.y, q.vx * q.st, q.vy * q.st, q.c, e * 1.1, q.r); } g.colorMask(true, true, true, false); s.sparks(L, n, I, U); g.colorMask(true, true, true, true); }
    } s.plain(); g.bindTexture(g.TEXTURE_2D, I.t); g.generateMipmap(g.TEXTURE_2D);
    const R = [...this.rings]; while (R.length < 4) R.push(null); G.draw(this.P.wall, c, c.w, c.h, { ...U, ...s.e.lie(), uT: t, uImg: I, uPhoto: game.photo ? 1 : 0, uRing: R.flatMap(r => r ? [r.x, r.y, .02 + r.a * .62, r.k * (1 - r.a / 1.1) ** 2] : [0, 0, 0, 0]), uRingC: R.flatMap(r => r ? r.c : [0, 0, 0]) });
    if (C) { this.batch('ball', W.M.map(m => [m.x, m.y, RAD * 1.9, 0, m.a, (m.id * .61803) % 1, m.slot >= 0 ? 0 : 1, m.flash, ...inkOf(m), 0, ...twoOf(m), 0, 1, hyp(m.vx, m.vy)]), { ...U, uT: t, uImg: I }, c, 1); s.plain(); }
    this.words(); game.paint(this, U, c); this.flush(U, c);
  }

  // ---- what is written on the wall
  // the emptiest place for words on this course
  spot(w, h) {
    if (this.where) return this.where; const C = this.of, R = C.R, lim = R.asp / 2, O = []; for (const p of C.P) if (p.P[0][0] < 5 && p.kind !== 'ledge') for (let i = 0; i < p.P.length; i += 2) O.push(p.P[i]); for (const q of C.lift.P) O.push(q); const T = C.tray; for (let i = -3; i <= 3; i++) O.push([T.x + T.w * i / 3, T.y]); let b = null, bv = 1e9; for (let y = -.44; y <= .44; y += .02) for (let x = -lim + w; x <= lim - w; x += .03) { let v = 0; for (const [a, d] of [[-1, 0], [-.5, 0], [0, 0], [.5, 0], [1, 0]]) if (R.rimd.at(x + a * w, y + d) < .02) v += 40; for (const q of O) if (Math.abs(q[0] - x) < w + .02 && Math.abs(q[1] - y) < h + .02) v++; v += .5 * hyp(x * .5, y); if (v < bv) { bv = v; b = { x, y }; } } return this.where = b || { x: 0, y: 0 };
  }
  words() {
    const g0 = this.game, W = g0.W, b = this.room.title, z = b.h * .40, white = [.90, .94, 1], fit = (t, size, most = b.w) => Math.min(size, most / (t.length * 5.7) * 6), line = (t, y, size, col, k = 1, on = 1, x = b.x, most = b.w) => { const q = fit(t, size, most); this.shade(x, y, Math.min(most * 1.05, t.length * q * .95 + .04), q * 1.9, .66 * Math.min(1, k), .025); this.text(t, x, y, q, col, k * (q > .05 ? .95 : .85), on, Math.max(.0011, q * .040)); return q; }, S = W.state, st = W.st_;
    for (const p of this.pops) this.text(p.t, p.x, p.y, p.size, p.c.map(v => v * .8 + .25), clamp((.9 - p.a) * 3), clamp(p.a * 8), .0014);
    if (g0.paused) return line('Paused', b.y, z, white); if (S === 'lobby') { line('Downhill', b.y - b.h * .10, z * 1.25, [.86, .92, 1], 1.1, clamp(this.t * .7)); line(g0.word, b.y + b.h * .42, z * .30, white, .8); return; } if (!this.of) return;
    const q = this.spot(.17, .05); if (S === 'grid' || (S === 'race' && W.clock < 1)) {
      const go = S === 'race', n = W.count, k = go ? clamp(2.2 - W.clock * 2.2) : clamp(1 - ((st - 1.1) % .75) * .7), L = W.M.filter(m => m.slot >= 0); if (go) line('Go', q.y, .062, [.35, 1, .55], k, 1, q.x, .3); else if (n < 4) line(String(n), q.y, .062, [1, .80 - .12 * (3 - n), .45 - .12 * (3 - n)], .55 + .6 * k, 1, q.x, .3); else line(`Race ${W.n}`, q.y - .012, .030, white, 1, clamp(st * 2), q.x, .3);
      // whose marble is which
      if (!go && L.length > 1 || (st < 2.2 && !go)) { const per = Math.min(4, L.length); L.forEach((m, i) => { const r = Math.floor(i / per), w = Math.min(.082, .34 / per), x = q.x + (i % per - (Math.min(per, L.length - r * per) - 1) / 2) * w, y = q.y + .050 + r * .021; this.shade(x, y, w, .018, .5, .01); this.text(m.name, x, y, .0098, inkOf(m).map(v => v * .75 + .3), .95, clamp((st - .3) * 2), .0011); }); } return;
    } if (S === 'race') { const lead = W.M.reduce((a, m) => m.far > (a?.far ?? -1) ? m : a, null), lap = Math.min(W.laps, 1 + Math.max(...W.M.map(m => m.lap))), last = lap === W.laps; if (last && !this.lastly) this.lastly = this.t; if (!last) this.lastly = 0; const big = last && this.t - this.lastly < 2.4; line(last ? 'Last lap' : `Lap ${lap} of ${W.laps}`, q.y - .014, big ? .034 : .017, last ? [1, .82, .45] : white, big ? 1 : .55, 1, q.x, .34); void lead; const L = W.M.slice().sort((a, b) => a.place - b.place), n = L.length; L.forEach((m, i) => { const x = q.x + (i - (n - 1) / 2) * .030, c = inkOf(m); this.line(x - .0001, q.y + .026, x + .0001, q.y + .026, c, i ? .0046 : .0068, m.slot >= 0 ? 1.1 : .6); }); return; }
    // who came in how, and how the cup stands
    if (S === 'board' || S === 'cup') { const L = W.table, n = Math.min(8, L.length), top = W.champ, zz = .020, y0 = -zz * 1.9 * (n - 1) / 2, B = this.board_ ||= this.box_(.30, .05 + zz * .95 * n); const on = clamp((st - .5) * 1.6); if (S === 'cup' && top) line(`${top.name} wins the cup`, B.y + y0 - .062, .040, inkOf(top).map(v => v * .7 + .35), 1.05, on, B.x, .78); else line(`${L[0].name} wins`, B.y + y0 - .055, .032, inkOf(L[0]).map(v => v * .7 + .35), 1, on, B.x, .6);
      L.slice(0, n).forEach((q, i) => { const e = clamp((st - .8 - i * .12) * 2.5); if (e <= 0) return; const y = B.y + y0 + i * zz * 1.9, c = inkOf(q).map(v => v * .7 + .32); this.shade(B.x, y, .44, zz * 1.9, .6 * e, .02); this.text(q.name, B.x - .11, y, zz * .72, c, .95 * e, e, .0013); this.text(q.points ? `+${q.points}` : '', B.x + .055, y, zz * .62, white, .7 * e, e, .0012); this.text(String(q.score), B.x + .135, y, zz * .80, c, e, e, .0015); }); if (st > 3.2) line(S === 'cup' ? 'Press for another cup' : 'Next course soon', B.y + y0 + n * zz * 1.9 + .012, .0135, white, .5 + .2 * Math.sin(this.t * 3), 1, B.x, .5); } else this.board_ = null;
  }
  box_(w, h) { const A = this.game.A, b = A.box(w / h, 0, 0, { pull: .06, most: w * 2, gap: .01 }) || { x: 0, y: 0 }; return { x: b.x, y: clamp(b.y, -.30, .30) }; }
}
