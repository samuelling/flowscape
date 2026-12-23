// The picture of the night. The hand lamp lights the wall as it really stands, with every real shadow; flames throw a little light of their own, and the shadow of whatever flutters in front of them, twice as large.
import { ROOM, NOISE } from '../js/show/stage.js';
import { Brush, QUAD, clamp, hyp, R as rand, mix, TAU } from '../kessler/brush.js';
export const INKS = [[.35, 1, .72], [1, .50, .20], [.55, .62, 1], [1, .40, .85], [1, .88, .30], [.31, .85, 1], [1, .35, .35], [.78, 1, .35]];
const WALL = ROOM + NOISE + `uniform sampler2D uHt; uniform vec2 uHs; uniform vec3 uLp,uMore; uniform vec4 uBeam,uF[6],uMo[6]; uniform float uTop,uPhoto,uMood; out vec4 o;
// uLp: where the hand lamp is; uBeam: where it points, how wide, how bright; uF: the flames; uMo: what flutters nearest to each; uMore: a flash, dawn, how far the night has got
float hi(vec2 p){ return texture(uHt,U2(p)).r; }
float sees(vec2 p,float z0,float j){ float dz=uLp.z-z0, far=clamp((uTop+.004-z0)/dz,.02,1.), s=1.; for(int i=1;i<=22;i++){ float t=far*pow((float(i)-j)/22.,1.3); s=min(s,.5+(z0+dz*t-hi(mix(p,uLp.xy,t)))/(.0030+t*.030)); } return clamp(s,0.,1.); }
float wing(vec2 q,vec4 m){ float c=cos(m.w),s=sin(m.w); q=vec2(q.x*c+q.y*s,-q.x*s+q.y*c)/m.z; q.y=abs(q.y); vec2 a=(q-vec2(.18,.42))/vec2(.42,.50),b=(q-vec2(-.36,.30))/vec2(.34,.36),e=q/vec2(.55,.10); return smoothstep(1.35,.75,min(min(dot(a,a),dot(b,b)),dot(e,e))); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u),d=1.3/uHs; float h=hi(p), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec4 H=texture(uHt,u); float gx=hi(p+vec2(d.x*uAsp,0.))-hi(p-vec2(d.x*uAsp,0.)),gy=hi(p+vec2(0,d.y))-hi(p-vec2(0,d.y)); vec2 fine=vec2(texture(uSurf,u+vec2(uSt.x,0)).r-texture(uSurf,u-vec2(uSt.x,0)).r,texture(uSurf,u+vec2(0,uSt.y)).r-texture(uSurf,u-vec2(0,uSt.y)).r);
  vec3 n=normalize(vec3(-gx*1.5-fine.x*.022,-gy*1.5-fine.y*.022,.020)); vec3 sk=pow(texture(uSkin,u).rgb,vec3(2.2)); sk/=max(.12,max(sk.r,max(sk.g,sk.b))*.8+.10); vec3 al=mix(vec3(.86),sk,.25+.5*uPhoto); vec3 c=vec3(0);
  // the dark: a little blue from above, and the real edges only just there
  float edge=H.a*exp(-H.g*H.g*2.2e5); c+=al*vec3(.10,.15,.38)*(.0045+.016*max(0.,-n.y*.7+n.z*.25))*uMood+vec3(.20,.30,.62)*edge*(.012+.010*sin(uT*.4+p.x*5.));
  // the hand lamp: a hot middle, a soft ring, and a little that strays
  float bd=length(p-uBeam.xy)/uBeam.z, r1=smoothstep(1.10,.60,bd), k=uBeam.w*(r1*(.62+.75*exp(-bd*bd*3.2)+.16*exp(-pow((bd-.80)/.10,2.))-.10*exp(-pow((bd-.52)/.10,2.)))+.020*exp(-bd*.75)); float sh=1.; if(k>.004||uMore.x>.01) sh=sees(p,h+.0015,j);
  vec3 L=normalize(vec3(uLp.xy-p,uLp.z-h)); float flat_=max(.16,normalize(vec3(uLp.xy-p,uLp.z)).z), la=clamp(max(0.,dot(n,L))/flat_,0.,2.4), far=dot(vec3(uBeam.xy,0.)-uLp,vec3(uBeam.xy,0.)-uLp)/dot(vec3(p,0.)-uLp,vec3(p,0.)-uLp);
  float grain=.93+.07*vn(vec3((p-uBeam.xy)*60.,uT*.2)); vec3 warm=mix(vec3(1.,.90,.72),vec3(.80,.88,1.),smoothstep(.62,1.05,bd)*.6); c+=al*warm*k*sh*la*far*grain*.92; c+=warm*r1*uBeam.w*.012*pow(vn(vec3(p*70.+uT*.4,uT*.7)),6.)*9.;
  c+=al*vec3(.62,.78,1.)*uMore.x*uMore.x*sh*la*(.34+.10*vn(vec3(p*9.,uT*20.)));
  // flames, with what is in front of them
  for(int i=0;i<6;i++){ vec4 F=uF[i]; if(F.z<.004) continue; float fl=F.z*(.84+.16*vn(vec3(uT*7.,F.w*40.,1.))+.10*sin(uT*13.+F.w*9.)); vec3 q=vec3(F.xy-p,.055-h); float r2=dot(q,q), w=1.; if(uMo[i].z>0.) w=1.-.80*wing((F.xy+p)*.5-uMo[i].xy,uMo[i]); c+=al*mix(vec3(1.,.50,.16),vec3(1.,.72,.36),.4)*fl*w*max(0.,dot(n,q/sqrt(r2)))*(.00155/(r2+.0030)+.0022/(r2*r2*30.+.03)*.12); }
  // the night runs out along the foot of the wall
  float up=.5-p.y, da=uMore.y; vec3 sky=mix(vec3(1.,.42,.22),mix(vec3(.95,.50,.62),vec3(.34,.46,.95),smoothstep(.2,.9,up)),smoothstep(0.,.45,up)); c+=al*sky*max(0.,dot(n,normalize(vec3(-.35,.75,.55)))+.25)*(da*(.42*exp(-up*(2.6-1.7*da))+.10*da)+uMore.z*uMore.z*.085*exp(-up*16.)); o=vec4(c*uK,1); }`;
const MOTHF = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; out vec4 o;
// B: how open, where in its beat, a number of its own, how much of it shows; C: the light that falls on it; D: its color; E: a gleam, how much it melts into the wall, how far it is burnt up
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(v.x*c-v.y*s,v.x*s+v.y*c); }
float side(vec2 p,vec2 a,vec2 b){ vec2 e=b-a; return ((p.x-a.x)*e.y-(p.y-a.y)*e.x)/length(e); }
float quad(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){ return max(max(side(p,a,b),side(p,b,c)),max(side(p,c,d),side(p,d,a))); }
void main(){ vec2 v=rot(q,-A.w-1.5708); v.y=-v.y; float sd=B.z, open=B.x, bt=cos(B.y), sq=mix(1.,.24+.76*abs(bt),open); vec2 w=vec2(abs(v.x)/sq,v.y); float left=step(v.x,0.), fold=mix(.86,0.,open);
  // fore wing and hind wing, folded back like a tent when it sits
  vec2 f=rot(w-vec2(.05,.16),fold)+vec2(.05,.16); float n1=vn(vec3(f*5.,sd*40.))-.5, fw=quad(f,vec2(.06,-.06),vec2(.98,.18),vec2(.90,.66),vec2(.02,.24))-.03+.018*sin(f.y*46.+sd*9.)*smoothstep(.7,.95,f.x); vec2 hc=vec2(.40,-.30)*mix(.72,1.,open), hv=(w-hc)/mix(vec2(.30,.34),vec2(.44,.40),open); float ha=atan(hv.y,hv.x), hw=(length(hv)-1.-.05*sin(ha*13.+sd*20.))*.40+.02;
  float aa=fwidth(v.y)*1.4+.004, mf=smoothstep(aa,-aa,fw), mh=smoothstep(aa,-aa,hw)*(1.-mf), t=clamp((f.x-.02)/.95,0.,1.);
  vec3 ink=D.rgb, dark=mix(vec3(.10,.065,.05),ink*.16,.45), base=mix(vec3(.52,.40,.30),ink,.30+.30*step(.5,sd))*(.75+.5*n1), pale=mix(vec3(.95,.88,.74),ink,.35);
  float vein=smoothstep(.10,.0,abs(fract(atan(f.y-.12,f.x)*7.+.3)-.5)*t), band=smoothstep(.05,.02,abs(t-.40-.05*sin(f.y*16.+sd*30.))), band2=smoothstep(.035,.01,abs(t-.74-.03*sin(f.y*24.+sd*11.))); vec3 cf=mix(base,dark,.55*vein+.45*smoothstep(.2,.0,t)); cf=mix(cf,pale,band*.75); cf=mix(cf,dark,band2*.8); cf=mix(cf,dark,smoothstep(-.09,-.02,fw)*.75);
  vec2 ec=f-vec2(.60,.33); float er=length(ec*vec2(1.,1.15)); vec3 eye=mix(dark,vec3(1.,.78,.32),smoothstep(.115,.10,er)*smoothstep(.070,.085,er)); eye=mix(eye,ink*1.2,smoothstep(.060,.048,er)*smoothstep(.020,.030,er)); eye+=vec3(1.)*smoothstep(.018,.008,length(ec-vec2(-.015,.02))); cf=mix(cf,eye,smoothstep(.135,.120,er)*step(.25,fract(sd*3.7)));
  vec3 ch=mix(mix(base,ink,.45),dark,smoothstep(.75,1.,length(hv))*.8); float hr=length(hv-vec2(.1,-.15)); ch=mix(ch,dark,smoothstep(.42,.36,hr)); ch=mix(ch,mix(ink,vec3(1),.25),smoothstep(.30,.24,hr)*smoothstep(.12,.18,hr)); ch=mix(ch,pale,smoothstep(.06,.02,abs(length(hv)-.70))*.55); cf*=1.-.18*open*bt*(left*2.-1.); ch*=.86-.18*open*bt*(left*2.-1.);
  // the body, furred, and feathers to smell with
  vec2 b=v/vec2(.115,.40); b.y+=.10; float fur=.12*vn(vec3(v*34.,sd*9.)), bo=length(b)-1.+fur-.25*smoothstep(.1,.6,b.y); float mb=smoothstep(.10,-.06,bo); vec3 cb=mix(mix(pale,ink,.3)*.72,dark,.5+.5*sin(v.y*46.))*(.7+.5*v.y); float an=9.; { vec2 g=vec2(abs(v.x),v.y)-vec2(.03,.36); float l=clamp(g.y/.30,0.,1.); an=abs(g.x-.05-.20*l*l)-.030*sin(l*3.14)*step(.4,fract(g.y*34.)); an=max(an,max(-g.y,g.y-.30)); } float ma=smoothstep(.016,-.004,an)*(1.-mb);
  float a=max(max(mf,mh),max(mb,ma)); if(a<.004) discard; vec3 c=cf*mf+ch*mh; c=mix(c,cb,mb); c=mix(c,pale*.6,ma); float lines=vein*mf*.6+band*mf+smoothstep(.02,.0,abs(fw+.012))*mf*1.2+smoothstep(.02,.0,abs(hw+.012))*mh;
  vec3 lit=c*C.rgb*(.85+.3*bt*open); lit+=mix(ink,vec3(.75,.86,1.),.5)*(E.x*(.05+.50*lines)*a+B.w*(.030+.16*lines)*a); a*=(1.-E.y*.62); lit*=1.-E.y*.35; if(E.z>0.){ float g=vn(vec3(q*9.,sd*30.))*.7+vn(vec3(q*23.,3.))*.3, k=smoothstep(E.z*1.25-.12,E.z*1.25,g+.08); float rim=smoothstep(.10,.0,abs(g+.08-E.z*1.25))*a; a*=k; lit=lit*k*(1.+2.*E.z)+mix(ink,vec3(1.,.9,.7),.6)*rim*2.2; }
  o=vec4(lit,a); }`;
const FLAMEF = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; uniform float uT; out vec4 o;
// B: how bright, a number of its own, since when it has been out, whether it hangs
void main(){ vec2 v=q; v.y=-v.y; float t=uT+B.y*50., k=B.x; vec3 c=vec3(0); float a=0.; float wx=.030*sin(v.y*3.+t*3.1)*smoothstep(-.2,1.,v.y)+.05*(vn(vec3(v.y*2.-t*2.2,t*.6,B.y*9.))-.5)*smoothstep(-.3,.8,v.y);
  // wax, or a glass on a thread
  if(B.w<.5){ vec2 b=vec2(abs(v.x)-.105,abs(v.y+.80)-.24); float d=length(max(b,0.))-.02+.014*vn(vec3(v*9.,B.y*20.)); float m=smoothstep(.02,-.01,d); vec3 wax=vec3(.95,.80,.58)*(.035+k*(.10+.95*exp(-(-.56-v.y)*5.)*(1.-.5*abs(v.x)/.1))); c=mix(c,wax,m); a=max(a,m); } else { float r=length((v+vec2(0,.12))*vec2(1.,.80)), g=smoothstep(.035,.0,abs(r-.62))*step(v.y,.50); c+=vec3(.55,.72,1.)*g*(.10+.35*k)*(.4+.6*smoothstep(-.6,.5,v.x)); float th=smoothstep(.022,.0,abs(v.x))*step(.36,v.y); c+=vec3(.5,.6,.9)*th*(.10+.2*k); }
  float wick=smoothstep(.022,.0,abs(v.x-wx*.2))*step(-.56,v.y)*step(v.y,-.44); c=mix(c,vec3(.02)+vec3(1.,.25,.04)*exp(-max(0.,B.z)*1.1)*1.4*step(k,.5),wick); a=max(a,wick);
  if(k>.01){ float y=(v.y+.50)/(1.02*(.80+.20*k)*(1.+.10*(vn(vec3(t*4.,2.,B.y))-.5))), x=(v.x-wx)/(.205*k+.001); float wd=sqrt(max(0.,y))*(1.-smoothstep(.12,1.02,y))*1.55, f=y<=0.||y>=1.||wd<=.001?0.:smoothstep(wd,wd*.25,abs(x)); vec3 fc=mix(vec3(1.,.36,.05),vec3(1.,.80,.42),smoothstep(.0,.55,f)); fc=mix(fc,vec3(1.,.96,.84),smoothstep(.45,1.,f)*smoothstep(.05,.30,y)); fc=mix(fc,vec3(.16,.32,1.)*.8,smoothstep(.22,.02,y)*.8); c+=fc*f*k*1.9; a=max(a,f*.5); float r=length(vec2(v.x,v.y-.02)); c+=vec3(1.,.55,.20)*k*(.030/(r*r+.09)-.027)*step(r,1.); }
  o=vec4(max(c,vec3(0)),a); }`;
export class View extends Brush {
  static early = [...Brush.early, [WALL], [MOTHF, QUAD], [FLAMEF, QUAD]];
  constructor(stage, game) {
    super(stage, game, game.A); const { G } = stage, Q = game.R; Object.assign(this.P, G.moths ||= { wall: G.prog(WALL), moth: G.prog(MOTHF, QUAD), flame: G.prog(FLAMEF, QUAD) }); this.ht = G.tex({ w: Q.w, h: Q.h, ifmt: 'RGBA16F', data: Q.data }); this.dawnK = 0; this.dimK = 1; this.words = null; this.max = 1500; this.plan();
  }
  free() { super.free(); this.s.G.free(this.ht); }
  resize() {}
  // where there is room for words: a line for the name of the night, and under it the rest
  plan() { const A = this.game.A, F = this.game.R.flames.map(f => ({ x: f.x, y: f.y - .035, w: .07, h: .10 })), t = A.box(4.6, 0, -.12, { pull: .10, most: .30, gap: .004, taken: F }) || A.box(5.4, 0, -.12, { pull: .16, most: .26, gap: .004 }) || { x: 0, y: -.14, w: .8, h: .15 }; this.room = { title: t }; }
  // ---- what happens, as light
  on(e) {
    const W = this.game.W, ink = s => s >= 0 ? INKS[s % 8] : [.85, .78, .62]; switch (e.k) {
      case 'light': case 'relit': this.spray(e.x, e.y - .035, 14, [1, .62, .22], .22, { life: .7, r: .0018, dir: -1.57, wide: 2.2 }); this.lamp(e.x, e.y - .035, [1, .7, .35], 1.2, .5); break;
      case 'snuff': for (let i = 0; i < 26; i++) this.dust({ x: e.x + rand(-.004, .004), y: e.y - .04, vx: rand(-.012, .012), vy: rand(-.13, -.04), life: rand(1.2, 2.8), r: rand(.004, .012), c: [.030, .034, .045], drag: .55, st: .01, hop: 0 }); this.spray(e.x, e.y - .035, 22, ink(e.slot), .30, { life: .9, r: .0022 }); if (e.slot >= 0) this.pop('+3', e.x, e.y - .09, INKS[e.slot % 8], .024); break;
      case 'caught': { const c = mix(ink(e.slot), [1, .92, .72], .35); this.spray(e.x, e.y, 70, c, .20, { life: 1.9, r: .0022, drag: 1.5 }); this.spray(e.x, e.y, 24, [1, .95, .8], .42, { life: .8, r: .0016 }); this.shock?.(e.x, e.y, .09, c, .6); if (e.close) this.pop('Just in time', e.x, e.y - .07, [1, .9, .7], .016); break; }
      case 'join': this.wave = 1; break; case 'dawn': case 'night': case 'over': this.wt = 0; break;
    }
  }
  step(st, dt, M) {
    const g = this.game, W = g.W; g.step(dt, M); const ev = W.take(); for (const e of ev) this.on(e); g.heard?.(ev); const d = g.paused ? 0 : Math.min(dt, .05); this.dt = dt; this.t += d; this.age(d); this.wt = (this.wt ?? 9) + d;
    // powder off the wings of whoever is in a hurry
    if (d) for (const m of W.moths) if (m.st === 'in' && m.v > .13 && Math.random() < d * 46 * (m.v / .3)) this.dust({ x: m.x + rand(-.010, .010), y: m.y + rand(-.010, .010), vx: -m.vx * .10 + rand(-.01, .01), vy: rand(.004, .030), life: rand(.5, 1.5), r: rand(.0009, .0019), c: mix(m.slot >= 0 && W.state !== 'night' ? INKS[m.slot % 8] : [.62, .66, .86], [.9, .85, .7], .3).map(v => v * (.10 + .55 * m.ex + (W.state === 'night' ? 0 : .3))), drag: 1.2, st: .004, hop: 0 });
    this.dawnK += ((W.state === 'score' ? 1 : W.state === 'over' ? .55 : 0) - this.dawnK) * Math.min(1, dt * (W.state === 'score' ? .9 : .7));
  }
  draw(U, c) {
    this.nl = 0; this.dark = []; const { s, t } = this, { G, g } = s, g0 = this.game, W = g0.W, T = W.torch, R = g0.R, F = new Float32Array(24), Mo = new Float32Array(24), night = W.state === 'night'; U = { ...U, uT: t };
    const show = W.state === 'lobby' || W.state === 'over'; W.flames.slice(0, 6).forEach((f, i) => { F.set([f.x, f.y - .040, Math.max(0, f.k), f.seed], i * 4); let b = null, bs = .17; for (const m of W.moths) { if (m.st === 'out' || m.st === 'caught') continue; const d = hyp(m.x - f.x, m.y - f.y + .04); if (d < bs && (m.open > .3 || m.st === 'drink')) { bs = d; b = m; } } if (b) Mo.set([b.x, b.y, b.size * .80 * (.45 + .55 * Math.abs(Math.cos(b.flap))), b.a], i * 4); });
    s.plain(); s.add(); G.draw(this.P.wall, c, c.w, c.h, { ...U, uHt: this.ht, uHs: [R.w, R.h], uTop: R.top, uLp: T.L, uBeam: [T.bx, T.by, T.r, T.k * (g0.paused ? .4 : 1)], uF: F, uMo: Mo, uMore: [T.flash, this.dawnK, night ? clamp(W.st / W.last) : 0], uPhoto: g0.photo ? 1 : 0, uMood: 1 }); s.plain();
    const L = []; for (const f of W.flames) { if (f.hung !== undefined && f.hung < f.y - .10) this.line(f.x, f.hung, f.x, f.y - .080, [.30, .38, .60], .0008, .10 + .16 * Math.max(0, f.k)); L.push([f.x, f.y - .036, .040, 0, Math.max(0, f.k), f.seed, f.out, f.hung === undefined ? 0 : 1]); } this.batch('flame', L, { ...U }, c, 1);
    // everybody with wings
    const near = (x, y) => W.flames.reduce((a, f) => a + Math.max(0, f.k) * .0032 / ((f.x - x) ** 2 + (f.y - .04 - y) ** 2 + .0045), 0), Q = []; for (const m of W.moths) {
      if (m.st === 'out') continue; const lamp = Math.min(1.1, near(m.x, m.y)), b = m.st === 'caught' ? 1.2 : W.beam(m.x, m.y) * (m.dark ?? 1), da = this.dawnK, tame = show ? .55 : 0, fl = T.flash * T.flash * m.dark * .5, ink = m.slot >= 0 ? INKS[m.slot % 8] : [[.80, .66, .46], [.66, .72, .60], [.78, .60, .66]][m.id % 3];
      const lr = 1.05 * b + 1.0 * lamp + .75 * da + fl, lg = .95 * b + .62 * lamp + .58 * da + fl, lb = .80 * b + .32 * lamp + .55 * da + 1.2 * fl; Q.push([m.x, m.y, m.size, m.a, m.open, m.flap, m.r, night || W.state === 'intro' ? m.show * .55 : tame + da * .2, lr, lg, lb, 0, ...ink, 0, Math.max(m.glint, m.lit * .5 * (m.ex > .1 ? 1 : 0)), night && m.st === 'in' ? clamp(m.still / .9) * (1 - m.glint) : 0, m.st === 'caught' ? clamp(m.t / .9) : 0, 0]);
    } this.batch('moth', Q, U, c, 1.12);
    // powder, sparks and smoke
    { const D = this.D; let n = 0; for (const q of this.Q) { const e = 1 - q.a / q.life, i = n++ * 8; D[i] = q.x; D[i + 1] = q.y; D[i + 2] = q.vx * q.st; D[i + 3] = q.vy * q.st; D[i + 4] = q.c[0] * e; D[i + 5] = q.c[1] * e; D[i + 6] = q.c[2] * e; D[i + 7] = Math.min(.99, q.r * 10); } s.sparks(D, n, c, U); s.plain(); }
    for (const h of this.shocks) { const a = h.a / h.life, r = h.r * (1 - (1 - a) ** 3), k = (1 - a) ** 2 * .5; let x0 = h.x + r, y0 = h.y; for (let i = 1; i <= 28; i++) { const q = i / 28 * TAU, x = h.x + Math.cos(q) * r, y = h.y + Math.sin(q) * r; this.line(x0, y0, x, y, h.c, .0012, k); x0 = x; y0 = y; } }
    for (const p of this.pops) this.text(p.t, p.x, p.y, p.size, p.c, 1.1 * Math.min(1, (.9 - p.a) * 4), Math.min(1, p.a * 6)); g0.paint?.(this, U, c); this.tell(U, c); this.flush(U, c);
  }
  // ---- what is written on the wall
  tell(U, c) {
    const g0 = this.game, W = g0.W, b = this.room.title, z = b.h * .40, white = [.90, .92, 1], soft = [.55, .60, .80], w = this.wt ?? 9, fit = (t, size, most = b.w) => Math.min(size, most / (t.length * 5.7) * 6), line = (t, y, size, col, k = 1, on = 1) => { const q = fit(t, size); this.shade(b.x, y, Math.min(b.w * 1.05, t.length * q * .95 + .04), q * 1.9, .55, .025); this.text(t, b.x, y, q, col, k * (q > .05 ? .95 : .85), on, Math.max(.0011, q * .040)); }, name = s => W.men.get(s)?.name || NAMES_[s]; if (g0.paused) return line('Paused', b.y, z, white);
    if (W.state === 'lobby') { line('Moths', b.y - b.h * .10, z * 1.35, [1, .78, .46], 1.1, clamp(this.t * .7)); const n = W.men.size, tip = g0.word; line(tip, b.y + b.h * .42, z * .30, white, .8); [...W.men.values()].forEach((m, i) => { const x = b.x + (i - (n - 1) / 2) * Math.min(.13, b.w / n); this.text(m.name, x, b.y + b.h * .70, Math.max(.016, z * .24), INKS[m.slot % 8], .95, 1, .0012); }); }
    if (W.state === 'intro') { const k = Math.min(1, W.st * 2, (3.4 - W.st) * 2); line(`Night ${W.n}`, b.y - b.h * .06, z, white, k, clamp(W.st)); if (W.st > .7) line(W.men.size > 1 ? `${name(W.keeper)} holds the light` : W.keeper >= 0 ? TALE[Math.min(TALE.length, W.n) - 1] : 'Put out the flames', b.y + b.h * .40, z * .34, W.keeper >= 0 && W.men.size > 1 ? INKS[W.keeper % 8] : [1, .80, .50], k, clamp((W.st - .7) * 1.4)); }
    if (W.state === 'score') { const k = clamp(w * 1.4), L = W.left; line(W.how === 'dark' ? 'The dark has it' : W.how === 'clear' ? 'Not a wing left' : 'Dawn', b.y - b.h * .08, z * .9, W.how === 'dark' ? soft : [1, .72, .50], k, k); line(L ? `${L} ${L === 1 ? 'flame' : 'flames'} left, ${W.got} caught` : `${W.got} caught`, b.y + b.h * .34, z * .30, white, .9 * clamp((w - .8) * 2), clamp((w - .8) * 1.5)); if (W.men.size > 1) this.board(b.y + b.h * .66, z * .28, clamp((w - 1.6) * 1.5)); else line(`${W.score.toLocaleString()}`, b.y + b.h * .68, z * .40, [1, .86, .55], clamp((w - 1.6) * 2), 1); }
    if (W.state === 'over') { const top = W.table[0]; line(W.men.size > 1 && top ? `${top.name} wins` : `${W.score.toLocaleString()} points`, b.y - b.h * .06, z * .85, W.men.size > 1 && top ? INKS[top.slot % 8] : [1, .82, .52], 1.1, clamp(w)); if (W.men.size > 1) this.board(b.y + b.h * .36, z * .30, clamp((w - .8) * 1.5)); else line(g0.record ? `${W.n} nights. Your best yet` : `${W.n} nights. Best ${g0.best.toLocaleString()}`, b.y + b.h * .36, z * .30, white, .9, clamp((w - .6) * 1.5)); if (w > 2) line('Press to play again', b.y + b.h * .68, z * .24, soft, .7 + .3 * Math.sin(this.t * 3)); }
  }
  board(y, size, on) { const W = this.game.W, b = this.room.title, T = W.table, n = T.length, w = Math.min(.20, b.w * 1.1 / n); T.forEach((m, i) => this.text(`${m.name} ${m.score}`, b.x + (i - (n - 1) / 2) * w, y, Math.min(size, w / ((m.name.length + 4) * 5.7) * 6), INKS[m.slot % 8], .95, clamp(on * 1.6 - i * .15), .0013)); }
}
const NAMES_ = ['Green', 'Amber', 'Blue', 'Pink', 'Yellow', 'Sky', 'Red', 'Lime'];
// what the wall's moths learn, night after night
export const TALE = ['They fly straight for the flames', 'They have found the shadows', 'They sit still when the light comes', 'They go where you are not looking', 'One of them only wants you to look', 'There are more of them, and some are large', 'They know the wall better than you'];
