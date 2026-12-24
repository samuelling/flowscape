// Fire: a candle on its wick, and a hearth
const R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const CANDLE = `uniform vec4 uTip; // where the wick is, how large the flame, which way it leans
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec4 S=texture(uSurf,u); vec3 nw=frame(facing(u,k,1.5),k); float lum=.30+.70*S.a,sz=uTip.z,fl=.80+.26*vn(vec3(uT*7.,uSd*9.,0.))+.12*vn(vec3(uT*21.,uSd*3.,4.)),lit=uOn*fl*(.72+.40*uHit+.42*uLv); vec3 warm=mix(vec3(1.,.47,.14),lift(uPal[4]),.22),c=vec3(0); vec2 top=uTip.xy-vec2(0.,sz*.85);
  float d=length(top-p); c+=warm*lit*lum*(shine(p,nw,top,.085,34.)*.50+.040*exp(-d*6.))*smoothstep(.62,.18,d); float m=own(u),dn=p.y-uTip.y; c+=mix(warm,vec3(1.,.72,.42),.4)*m*exp(-max(0.,dn)*20.)*lit*.85*(.6+.4*nw.z);
  vec2 q=(p-uTip.xy)/sz; q.y=-q.y; float up=smoothstep(.15,1.6,q.y); q.x-=uTip.w*q.y*q.y*.30+(vn(vec3(q.y*1.5-uT*3.4,uSd*7.,uT*.7))-.5)*.62*up+(vn(vec3(q.y*4.-uT*7.,uSd*5.,2.))-.5)*.16*up; float h=1.80*(.72+.55*uOn*(.45+.30*uLv+.28*uHit)+.55*(fl-.9)),y=q.y/h;
  if(y>-.1&&y<1.15){ float w=.50*sqrt(max(0.,y+.07))*pow(max(0.,1.-y),.70)*1.42,x=abs(q.x),e=smoothstep(w*1.10,w*.62,x)*step(.001,w),core=smoothstep(w*.80,0.,x)*smoothstep(.02,.34,y)*smoothstep(1.,.42,y); vec3 f=mix(vec3(1.,.30,.045),vec3(1.,.78,.40),core)*e*(.42+1.45*core); f=mix(f,vec3(.12,.24,1.)*.80*e,smoothstep(.28,.0,y)*.9); f*=1.-.62*smoothstep(.19,.02,length(vec2(q.x,q.y-.17)*vec2(1.,.55))); c+=f*uOn*1.55; }
  c+=warm*exp(-length((p-top)/sz)*1.05)*.20*lit; o=vec4(c*uK,1); }`;
export class Candle {
  constructor(a, i) { const f = i.f, w = Math.max(.010, Math.min(.05, f.mouth[1] - f.mouth[0])); this.size = clamp(w * 2.1, .027, .066); this.lean = 0; this.v = 0; }
  go() { this.v += (R() - .5) * 9; }
  note(e) { this.v += (e.pan || R() - .5) * 2.2 * e.v; }
  step(dt, i) { const h = Math.min(dt, .04); this.v += (-this.lean * 60 - this.v * 5) * h; this.lean += this.v * h; this.smoke = i.on < .05 ? 0 : 1; }
  draw(a, i) { const [x, y] = i.f.tip, s = this.size, r = .64; if (i.lv > .95 && i.on > .5 && R() < .25) a.dust.throw({ x: x + (R() - .5) * s * .4, y: y - s * 1.2, vx: (R() - .5) * .08, vy: -.10 - .14 * R(), life: .7 + .8 * R(), r: .0013, c: [1, .62, .25], g: -.02, drag: .8, hop: 0, streak: .02, tw: 14 }); a.quad('candle', CANDLE, [x - r, y - r - s, x + r, y + r], i, { uTip: [x, y, s, clamp(this.lean, -1.4, 1.4)] }); }
}
// The hearth. Flames stand on the lowest edge of the opening, behind whatever lies in front of it, and light the room
const FIRE = `uniform vec4 uF; // middle, bottom, half as wide as it is, how high it is
vec3 heat(float t){ return vec3(1.55,.62,.13)*smoothstep(0.,.55,t)*t+vec3(.30,.62,.22)*smoothstep(.35,.95,t)+vec3(.10,.30,.42)*smoothstep(.75,1.25,t); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec4 S=texture(uSurf,u); vec3 nw=frame(facing(u,k,1.5),k); float lum=.30+.70*S.a,m=own(u),fl=.74+.36*vn(vec3(uT*5.,uSd,0.))+.16*vn(vec3(uT*15.,uSd,3.)),lit=uOn*fl*(.66+.45*uHit+.40*uLv+.35*uBig); vec3 warm=mix(vec3(1.,.40,.10),lift(uPal[4]),.18),c=vec3(0); vec2 at=vec2(uF.x+.06*uF.z*sin(uT*3.1),uF.y-uF.w*.26);
  c+=warm*lit*lum*(shine(p,nw,at,.20,9.)*.36+shine(p,nw,at+vec2(uF.z*.5*sin(uT*2.3),0.),.10,30.)*.22)*(1.-m*.55)*smoothstep(.98,.30,length(p-at));
  float X=(p.x-uF.x)/uF.z,Y=(uF.y-p.y)/uF.w; if(abs(X)<1.2&&Y>-.30&&Y<1.7){ float in0=mix(own(u),1.,.40*smoothstep(.40,.05,Y))*smoothstep(-.035,.02,Y),t=uT*1.25,z=5.4/max(.10,uF.w); vec2 q=vec2(X*uF.z,Y*uF.w)*z; q.x+=.26*sin(q.y*1.7-t*3.+uSd*9.)*Y+(vn(vec3(q.y*.9-t*2.1,uSd*4.,t*.5))-.5)*1.5*Y; float a=fbm(vec3(q.x*.95,q.y*.55-t*1.9,t*.45+uSd*7.)),b=fbm(vec3(q.x*2.3+a*1.6,q.y*1.25-t*3.6,t*.8));
    float hi=(.62+.42*uOn*(uLv*.7+uHit*.45+uBig*.75))*(.62+.62*vn(vec3(X*2.1+uSd*5.,t*.9,1.)))*(1.-.38*X*X),v=a*.75+b*.55-.24-.66*pow(max(0.,Y)/max(.05,hi),1.35); v=smoothstep(.0,.48,v)*smoothstep(1.10,.78,abs(X)); c+=heat(v*(1.12-.30*Y))*(.35+.65*v)*v*uOn*1.75*in0;
    c+=vec3(1.,.22,.04)*exp(-max(0.,Y)*7.)*(.25+.75*vn(vec3(p*vec2(60.,34.),uT*.9)))*uOn*(.40+.4*uHit)*in0*smoothstep(1.1,.85,abs(X)); c+=vec3(1.,.30,.06)*S.g*smoothstep(.45,.05,Y)*smoothstep(1.15,.9,abs(X))*smoothstep(-.10,.0,Y)*(.4+.6*fl)*uOn*.6;
    // and once more, faintly, in the stone in front
    if(Y<0.) c+=vec3(1.,.42,.12)*exp(Y*11.)*(.20+.55*vn(vec3(p.x*26.,uT*1.6,p.y*9.)))*smoothstep(1.05,.55,abs(X))*lit*.30*lum; }
  o=vec4(c*uK,1); }`;
export class Fire {
  go() { this.burst = 26; }
  step(dt, i, A) { this.rate = (this.rate || 0) + dt * i.on * (3 + 16 * i.lv + (A.name === 'arrive' ? 10 : 0)); }
  draw(a, i) {
    const f = i.f, x = (f.x0 + f.x1) / 2, w = (f.x1 - f.x0) / 2, h = f.y1 - f.y0, y = f.y1; let n = Math.floor(this.rate || 0) + (this.burst || 0); this.rate %= 1; this.burst = 0; for (; n > 0; n--) a.dust.throw({ x: x + (R() - .5) * w * 1.5, y: y - h * (.1 + .3 * R()), vx: (R() - .5) * .10, vy: -.14 - .30 * R(), life: 1.1 + 1.6 * R(), r: .0012 + .0008 * R(), c: [1, .50 + .2 * R(), .16], g: -.05, drag: .7, hop: 0, streak: .018, tw: 9 + 8 * R() }); const r = 1; a.quad('fire', FIRE, [x - r, y - r - h * .3, x + r, y + r], i, { uF: [x, y, w, h] });
  }
}
