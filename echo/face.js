// A face that comes out of a clock, a vase or a cushion, as the masks do on old facades. It is a relief, worked out for every frame: what bone, eyes, nose, lips and hair there are, and what the voice is doing with them.
// Two pictures, one tile for every singer: first how far each place stands out and what it is made of, then the light on it.
export const TW = 256, TH = 320, COLS = 4, ROWS = 3, WIDE = 1.16, TALL = 1.45, ROW = 14;   // a tile in pixels; how much of face space it shows, from its middle; how many vec4 a face takes
const VS = `uniform vec2 uGrid; flat out int vI; out vec2 vP; uniform float uCount;
void main(){ int c=gl_VertexID%6; vec2 q=vec2(c==1||c==2||c==4?1.:0.,c==2||c==4||c==5?1.:0.); vI=gl_InstanceID; vec2 t=vec2(float(vI%int(uGrid.x)),float(vI/int(uGrid.x))); vP=(q*2.-1.)*vec2(${WIDE.toFixed(3)},${TALL.toFixed(3)}); gl_Position=vec4((t+q)/uGrid*2.-1.,0,1); }`;
const GET = `uniform sampler2D uD; flat in int vI; in vec2 vP; vec4 F(int k){ return texelFetch(uD,ivec2(k,vI),0); }
float sq(float x){ return x*x; } float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; } float smin(float a,float b,float k){ return -smax(-a,-b,k); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;
// How far it stands out. Face space: x across, y down, the cheeks at one to each side, the chin at 1.2
//   o: height, what it is made of (0..1 lips, 1..2 hair, 2..3 inside of the mouth, 3..4 the eye), a number that belongs to that, how much of this is face at all
const BONE = GET + `out vec4 o;
float ball(vec2 p,vec2 r){ return sqrt(max(0.,1.-dot(p/r,p/r))); } float hump(vec2 p,vec2 r){ float d=max(0.,1.-dot(p/r,p/r)); return d*d*(3.-2.*d); }
void main(){
  vec4 L=F(0),M=F(1),B=F(2),T=F(3),a=F(4),e=F(5),n=F(6),l=F(7),b=F(8),h=F(9),x=F(10); vec2 p=vP; float open=L.z,wide=L.w,smile=M.x,pout=M.y,age=b.w,puff=B.w,jaw=open*.30;
  // where the face ends, and the head turns: whatever stands out further moves further
  float w0=mix(1.,.90,smoothstep(-.35,-1.1,p.y))*mix(1.,mix(.66,.98,a.x),smoothstep(.05,1.15,p.y-jaw*.6)),R=1.22+jaw*.62; vec2 q0=vec2(p.x/w0,(p.y+.02)/(p.y>0.?R:1.24)); float dm=max(0.,1.-dot(q0,q0)); p-=T.xy*.16*smoothstep(0.,.6,dm);
  float z=.02*smoothstep(0.,1.,dm),mat=0.,aux=0.,X=abs(p.x),sd=p.x<0.?0.:1.,base=z;
  float br=sd<.5?M.z:M.w,tilt=B.x,ex=.40*e.x,ey=-.15+a.w*.07; vec2 E=vec2(X-ex,p.y-ey); E.y+=e.z*(X-ex);
  // a soft forehead, and what thinking does to it
  z+=.034*hump(vec2(X-.20,p.y+.74),vec2(.32,.24)); z-=(.030*max(0.,br)+.022*age)*smoothstep(.60,.10,X)*exp(-sq((p.y+.80)/.15))*sq(.5+.5*sin(p.y*44.+X*X*9.));
  // cheeks: one round shape each, and it rises with a smile. The mouth has a hill of its own, and where the two meet is the fold
  float my=.56+l.w,mw=(.17+.21*wide)*l.z*(1.-.38*pout); { vec2 c=vec2(X-.545-.03*smile,p.y-.25+.075*smile-.05*open); float hc=.085+.050*a.z+.075*smile+.17*puff-.030*open; float cq=max(0.,1.-dot(c/vec2(.37,.32),c/vec2(.37,.32))),ck=hc*mix(sqrt(cq),cq*cq*(3.-2.*cq),.55); vec2 m=vec2(p.x,p.y-my-.02-jaw*.45); float mz=(.070+.055*pout)*sqrt(max(0.,1.-dot(m/vec2(.27+mw*.55,.33+jaw*.5),m/vec2(.27+mw*.55,.33+jaw*.5)))); z=smax(z,base+ck,.06); z=smax(z,base+mz,.05); z-=(.010+.030*age+.014*max(0.,smile))*exp(-sq((ck-mz)/.020))*step(.012,min(ck,mz)); z-=.045*open*hump(vec2(X-.60,p.y-.62),vec2(.22,.34)); }
  float cy=.99+jaw*1.02; z=smax(z,base+(.055+.10*a.y)*ball(vec2(p.x,p.y-cy),vec2(.25+.12*a.y,.19)),.06); z-=.016*a.y*hump(vec2(p.x,p.y-cy),vec2(.05,.13));
  // the hollows of the eyes
  z-=(.050+.085*e.w)*hump(E+vec2(-.01,.02),vec2(.36,.25)); z-=.045*e.w*hump(vec2(X-.17,p.y-ey+.02),vec2(.11,.15));
  // brows: a ridge of bone that runs into the nose, and hair on it
  float by=-.45+b.z-.15*br,u=(X-ex)/.34,yb=by-b.y*(.10-.10*u*u)-tilt*.20*(.28-u*.55),bw=(.046+.050*b.x)*(1.-.45*smoothstep(.1,1.1,u)),in_=smoothstep(-1.02,-.72,u)*smoothstep(1.18,.62,u); z=smax(z,base+(.060+.050*e.w)*sqrt(max(0.,1.-sq((p.y-yb+.01)/.115)))*smoothstep(-1.35,-.6,u)*smoothstep(1.25,.45,u),.05);
  float hb=smoothstep(1.,.30,abs(p.y-yb)/bw)*in_,st=.5+.5*sin((X*50.-(p.y-yb)*(40.+30.*u))+4.*vn(vec2(X*9.,p.y*9.)+x.x*7.)); z+=hb*(.026+.045*b.x)*(.66+.34*st); if(hb>.22){ mat=1.+clamp(hb*1.2,0.,.98); aux=st; }
  z-=(.045*max(0.,-tilt)+.014*age)*exp(-sq((X-.075)/.022))*exp(-sq((p.y+.40)/.11));
  // eyes: a ball in a lid that is a little larger
  { float r=.205*e.y,zc=base+.012-r*.88,lid=sd<.5?L.x:L.y; vec2 g=E/r; float bl=dot(g,g); if(bl<1.75){ float zb=zc+r*sqrt(max(0.,1.-bl)),zl=zc+(r+.030)*sqrt(max(0.,1.-dot(E,E)/sq(r+.030)));
    float s=clamp(1.-g.x*g.x*.86,0.,1.),low=r*(.42*s*(1.-.60*max(0.,smile)*smoothstep(.1,.5,lid))-.05),top=mix(low-.006,-r*(.74*s-.03),clamp(lid,0.,1.3)); float dy=max(top-E.y,E.y-low),eye=smoothstep(.004,-.006,dy)*step(bl,.985);
    float zz=mix(zl+.020*exp(-sq(dy/.018)),zb,eye),k=smoothstep(1.62,1.02,bl); z=mix(z,smax(z,zz,.05),k*(1.-eye)); if(eye>.5){ z=zb; vec2 gz=vec2(sd<.5?-B.y:B.y,B.z),i=g-gz*vec2(.42,.34); aux=length(i); mat=3.+clamp(.5-.5*(top-E.y)/r,0.,.98); }
    float lash=h.w*exp(-sq((E.y-top+.004)/.013))*step(bl,1.35)*smoothstep(-.9,.2,g.x)*(1.-eye); if(lash>.3&&eye<.5){ mat=1.6; aux=.15; z+=.012; }
    z-=.024*exp(-sq((E.y+r*(1.02+.10*lid))/.020))*smoothstep(1.15,.7,abs(g.x))*(1.-eye); z-=(.006+.030*age)*exp(-sq((E.y-r*(.95+.25*g.x*g.x))/.030))*smoothstep(1.1,.6,abs(g.x)); } }
  // the nose
  { float ny=.20*n.x+.02+a.w*.07,rt=-.34+a.w*.16,v=clamp((p.y-rt)/(ny-rt),0.,1.),vis=smoothstep(rt-.10,rt+.16,p.y)*smoothstep(ny+.13,ny+.03,p.y); vec2 t=T.xy*.16; float px=p.x-t.x*v,wd=mix(.075,.105+.05*n.y,v*v),am=mix(.060+.075*n.w,.20+.17*n.w,pow(v,1.25)); float zn=smax(z,base+am*exp(-sq(px/wd)*.9)*vis,.05); vec2 c=vec2(px,p.y-t.y-ny); zn=smax(zn,base+(.20+.18*n.w)*ball(c,vec2(.125+.06*n.z,.115+.045*n.z)*1.12),.08); vec2 w=vec2(abs(px)-(.125+.045*n.y),p.y-t.y-ny-.035); zn=smax(zn,base+(.10+.05*n.w)*ball(w,vec2(.086,.080)),.05); vec2 f=vec2(abs(px)-(.066+.02*n.y),p.y-t.y-ny-.105); zn-=.09*hump(f,vec2(.055,.036)); z=zn; z-=.020*exp(-sq(p.x/.036))*smoothstep(.28,.36,p.y)*smoothstep(my-.06,my-.13,p.y); }
  // lips and what is between them
  { float k=clamp(1.-sq(p.x/mw),0.,1.),s=sqrt(k),yc=my-smile*.12*sq(p.x/max(mw,.1))+.02*smile,oh=open*.30,up=yc-oh*.42*s,lo=yc+oh*1.30*s,tu=(.060+.040*l.x)*(1.+.55*pout),tl=(.072+.050*l.y)*(1.+.55*pout),bow=1.+.30*exp(-sq((X-.075)/.05))-.34*exp(-sq(p.x/.034))*(1.-pout*.6),ks=pow(max(0.,1.-sq(p.x/(mw+.055))),.55),su=(up-p.y)/(tu*bow*ks+.002),sl=(p.y-lo)/(tl*ks+.002);
    float U=su>-.0&&su<1.?sqrt(max(0.,1.-sq(2.*su-1.05)))*step(.001,ks):0.,W=sl>=0.&&sl<1.?sqrt(max(0.,1.-sq(2.*sl-.95)))*step(.001,ks):0.; z+=.05*pout*hump(vec2(p.x,p.y-yc),vec2(mw*2.2,.30)); z+=(.055+.035*l.x)*U*pow(ks,.5)+(.065+.045*l.y)*W*pow(ks,.5); float lp=max(U,W); if(lp>.02&&mat<1.) { mat=clamp(lp*2.,0.,.98); aux=lp; }
    z-=.030*exp(-sq((X-mw-.045)/.032))*exp(-sq((p.y-yc+.06*smile)/.040)); z-=.030*hump(vec2(p.x,p.y-lo-tl-.055),vec2(.26,.075));
    float in2=min(p.y-up,lo-p.y); if(X<mw&&in2>0.){ float dp=smoothstep(0.,.05,in2); z-=dp*.16; mat=2.+clamp((p.y-up)/max(.02,lo-up),0.,.98); aux=dp; } else if(open<.03&&X<mw+.02) z-=.045*exp(-sq((p.y-yc)/.013)); }
  // a moustache and a beard, in locks
  { float m=h.x; if(m>.01){ float yy=my-.115-open*.05,s=X/(.40+.12*m),cu=yy+(h.y<.5?.17*s*s:.055*sin(s*3.6)-.20*max(0.,s-.45)*max(0.,s-.45)*2.4)+.015,th=(.078+.030*m)*pow(max(0.,1.-s*s*s),.8)*(.55+.45*smoothstep(0.,.25,s)),k=th>.008?smoothstep(1.,.30,abs(p.y-cu)/th):0.; if(k>.02){ float g=.5+.5*sin((p.y-cu)*95.+2.*vn(vec2(X*6.,p.y*6.)+x.x)); z+=sqrt(k)*(.050+.040*m)*(.80+.20*g); if(k>.3){ mat=1.+clamp(k,0.,.98); aux=g; } } }
    float f=h.z; if(f>.01){ float yy=.80+jaw*.9,edge=smoothstep(.0,.26,p.y-yy+.34*X),k=edge*smoothstep(0.,.10,dm); if(mat>=1.&&mat<3.) k=0.; if(mat>0.&&mat<1.) k=0.; if(k>.02){ float g=.5+.5*sin(p.x*30.+6.*sin(p.y*4.+p.x*3.)+3.*vn(p*5.+x.x)); z+=k*f*(.05+.075*g); if(k>.4){ mat=1.+clamp(k*.9,0.,.98); aux=g; } } } }
  if(x.w>.5){ vec2 s=p-vec2(.42,.50); z+=.030*hump(s,vec2(.032)); }
  float on=smoothstep(0.,.42,dm); o=vec4(z,mat,aux,on);
}`;
// The light on it. A lamp that can stand anywhere, a cool glow from the other side, and what comes out of the mouth
const LIGHT = GET + `uniform sampler2D uZ; uniform vec2 uGrid; out vec4 o; vec2 at(vec2 p){ vec2 t=vec2(float(vI%int(uGrid.x)),float(vI/int(uGrid.x))),q=clamp(p/vec2(${WIDE.toFixed(3)},${TALL.toFixed(3)})*.5+.5,.004,.996); return (t+q)/uGrid; } float Z(vec2 p){ return textureLod(uZ,at(p),0.).r; }
void main(){
  vec4 L=F(0),M=F(1),B=F(2),T=F(3),h=F(9),K=F(11),C=F(12),G=F(13); vec2 p=vP,uv=at(p); vec4 s=textureLod(uZ,uv,0.); if(s.a<=0.){ o=vec4(0); return; } float e=2.4*${(2 * WIDE / TW).toFixed(6)},z=s.r; float mat=s.g,aux=s.b;
  vec2 g=vec2(Z(p+vec2(e,0))-Z(p-vec2(e,0)),Z(p+vec2(0,e))-Z(p-vec2(0,e)))/(2.*e); vec3 N=normalize(vec3(-g*1.15,1.)); float soft=textureLod(uZ,uv,4.2).r,ao=clamp(1.+(z-soft)*3.1,.18,1.25);
  vec3 D=normalize(K.xyz); float sh=0.,t=.030; for(int i=0;i<12;i++){ float q=Z(p+D.xy*t)-(z+D.z*t*1.05+.006); sh=max(sh,q/t*3.2); t*=1.27; } sh=1.-clamp(sh,0.,1.)*.88;
  float key=max(0.,dot(N,D)-D.z*.86)/(1.-D.z*.86); key=key*sh*K.w; vec3 H=normalize(D+vec3(0,0,1)); float gl=pow(max(0.,dot(N,H)),38.)*sh*K.w; vec3 back=normalize(vec3(-D.x*1.4,-D.y*.5+.25,-.10)); float rim=pow(max(0.,dot(N,back)),1.7);
  vec3 hue=C.rgb,ivory=mix(vec3(1.,.93,.84),hue,.30),deep=hue*hue*.22+hue*.05; float open=L.z,sing=G.x;
  // the light in the mouth falls on the lips, under the nose and on the cheeks
  vec3 from=vec3(0.,.60+open*.06,.62)-vec3(p,z); float r2=dot(from,from),m=max(0.,dot(N,from/sqrt(r2))-.35)/.65/(r2*r2*16.+.30)*sing*smoothstep(.02,.35,open+.12);
  vec3 skin=ivory; float lips=mat<1.?mat:0.,hair=mat>=1.&&mat<2.?mat-1.:0.; skin=mix(skin,mix(vec3(.95,.42,.36),hue,.35),lips*.55); skin=mix(skin,mix(hue,vec3(1.,.96,.9),C.w)*(.45+.55*aux),smoothstep(.1,.5,hair)*.92);
  vec3 ramp=mix(hue*.55,skin,smoothstep(.10,.75,key)); vec3 c=ramp*(key*1.15+.022)*ao+hue*rim*.34*ao+gl*mix(vec3(1.),hue,.2)*.20*(1.-.7*step(.01,hair)); c+=mix(vec3(1.,.72,.40),hue,.45)*m*1.5*skin;
  if(mat>=3.){ float r=aux,v=(mat-3.)*2.-1.; vec3 w=vec3(.92,.90,.88)*(key*.75+.20)*smoothstep(-.02,.28,v+.0)*ao; float ir=smoothstep(.56,.50,r),pu=smoothstep(.27,.22,r); vec3 ic=hue*(1.15-.9*smoothstep(.22,.54,r))*(.55+.9*G.y)+hue*.22*smoothstep(.44,.52,r)*0.; w=mix(w,ic,ir); w=mix(w,vec3(.004),pu); vec2 q=p-vec2(p.x<0.?-1.:1.,1.)*vec2(.40*F(5).x,-.15+.07*F(4).w)-vec2(-.050,-.055)*F(5).y; w+=vec3(1.)*smoothstep(.034,.020,length(q))*.95; c=w; }
  else if(mat>=2.){ float v=mat-2.; vec3 f=mix(vec3(1.,.66,.30),hue,.42); float X=abs(p.x)/max(.05,(.17+.21*L.w)*F(7).z*(1.-.38*M.y)),d=length(vec2(X*.95,(v-.50)*1.75)); float te=smoothstep(.27-.07*X*X,.22-.07*X*X,v)*step(.12,open)*(1.-M.y)*smoothstep(1.,.86,X); float tg=smoothstep(.62,.80,v+.16*X*X)*step(.2,open);
    vec3 in_=f*(.02+1.55*sing)*(.10+1.2*exp(-d*d*2.4)); in_=mix(in_,mix(vec3(.75,.22,.16),f,.4)*(.05+.80*sing)*(1.-.5*X),tg*.7); in_=mix(in_,vec3(1.,.94,.84)*(.05+.42*key+.40*sing)*(.75+.25*smoothstep(.0,.12,abs(fract(p.x*15.)-.5))),te*.85); c=in_*aux; }
  // bright faces are exposed for, as an eye would do it, so the relief stays
  c*=G.z/(1.+.80*max(0.,G.z*K.w-.72)); c/=1.+.36*max(c.r,max(c.g,c.b)); o=vec4(c,1.)*smoothstep(.10,1.,s.a);
}`;
export class Faces {
  static early = [[BONE, VS], [LIGHT, VS]];
  constructor(G, scale = 1) { const g = G.g; this.G = G; this.P = G.echoface ||= { bone: G.prog(BONE, VS), light: G.prog(LIGHT, VS) }; this.size(scale); this.D = new Float32Array(ROW * COLS * ROWS * 4); this.data = G.tex({ w: ROW, h: COLS * ROWS, ifmt: 'RGBA32F', data: this.D, filter: 'NEAREST' }); }
  size(k) { const G = this.G; if (this.k === k) return; this.free(); this.k = k; const o = { w: Math.round(TW * k) * COLS, h: Math.round(TH * k) * ROWS, ifmt: 'RGBA16F' }; this.z = this.mip(G.target(o)); this.c = this.mip(G.target(o)); }
  mip(x) { const g = this.G.g; g.bindTexture(g.TEXTURE_2D, x.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); return x; }
  free() { for (const x of [this.z, this.c]) this.G.free(x); this.z = this.c = null; } close() { this.free(); this.G.free(this.data); }
  // L: one list of numbers for each face, ROW times four of them
  draw(L) {
    const { G, D } = this, g = G.g, n = L.length; if (!n) return; L.forEach((f, i) => D.set(f, i * ROW * 4)); g.bindTexture(g.TEXTURE_2D, this.data.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, ROW, n, g.RGBA, g.FLOAT, D.subarray(0, n * ROW * 4)); g.disable(g.BLEND); const U = { uD: this.data, uGrid: [COLS, ROWS] };
    G.bind(this.P.bone, this.z, this.z.w, this.z.h, U); g.drawArraysInstanced(g.TRIANGLES, 0, 6, n); g.bindTexture(g.TEXTURE_2D, this.z.t); g.generateMipmap(g.TEXTURE_2D); G.bind(this.P.light, this.c, this.c.w, this.c.h, { ...U, uZ: this.z }); g.drawArraysInstanced(g.TRIANGLES, 0, 6, n); g.bindTexture(g.TEXTURE_2D, this.c.t); g.generateMipmap(g.TEXTURE_2D);
  }
}
