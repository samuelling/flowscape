// Kessler, as light. The wall is a window onto deep space with a net of light stretched over it; what really stands on the wall is solid, and shows it.
// Everything is drawn where the wall is, corner and all. The picture itself never shakes: it has to stay on the edges it was measured from.
import { ROOM, NOISE } from '../js/show/stage.js';
import { COLORS, KINDS, RELICS, SIZE, NAMES } from './world.js';
import { wrap, icon, lengthOf } from './letters.js';
import { Brush, QUAD, R, clamp, hyp, mix } from './brush.js';
export const THEMES = [
  { deep: [.006, .010, .040], haze: [.040, .018, .15], grid: [.06, .22, .95], line: [.22, .80, 1], hot: [1, .32, .62] },
  { deep: [.020, .005, .032], haze: [.14, .015, .11], grid: [.70, .10, .75], line: [1, .36, .86], hot: [.28, .9, 1] },
  { deep: [.003, .020, .020], haze: [.008, .10, .085], grid: [.05, .62, .46], line: [.30, 1, .72], hot: [1, .66, .18] },
  { deep: [.028, .008, .003], haze: [.15, .042, .008], grid: [.95, .28, .05], line: [1, .58, .22], hot: [.35, .6, 1] },
  { deep: [.034, .001, .006], haze: [.17, .006, .018], grid: [.95, .05, .08], line: [1, .24, .24], hot: [1, .86, .55] },
];
const KEY = Object.keys(KINDS), THING = { crawler: 10, seeker: 11, saucer: 12, warden: 13, gem: 14, heart: 15, orb: 16, door: 17, lobby: 18, gift: 19, shock: 20, wisp: 21, sight: 22 };


const FIELD = NOISE + ROOM + `uniform sampler2D uSdf,uWave; uniform vec2 uWx; uniform vec4 uL[12]; uniform vec3 uLc[12]; uniform vec3 uDeep,uHaze,uGrid,uLine,uSun; uniform vec4 uPl,uFold[2]; uniform float uPhoto,uDim,uFk; out vec4 o;
vec3 space(vec3 d){ float n=fbm(d*2.1+vec3(uT*.006,0.,3.)),m=fbm(d*4.7+n*1.7+9.); vec3 c=uDeep*(.35+.8*n)+uHaze*smoothstep(.44,.86,n*.6+m*.5)*.55; float s=0.;
  for(int i=0;i<2;i++){ vec3 q=d*(i==0?31.:57.),j=floor(q),w=fract(q)-.5; float h=h31(j+float(i)*5.); if(h>.90){ vec3 v=vec3(h31(j+7.1),h31(j+3.3),h31(j+9.7))-.5; float r=length(w-v*.5); s+=(h-.90)*10.*exp(-r*r*(i==0?230.:120.))*(.6+.4*sin(uT*(1.+h*4.)+h*99.)); } } c+=vec3(.78,.88,1.)*s*.6;
  vec3 C=uPl.xyz*10.; float b=dot(d,C),q=b*b-dot(C,C)+uPl.w*uPl.w; if(q>0.){ float t=b-sqrt(q); vec3 N=(d*t-C)/uPl.w; float l=dot(N,uSun),f=pow(1.-max(0.,-dot(N,d)),3.2),w=fbm(N*2.6+vec3(uT*.004,0.,0.)),band=fbm(vec3(N.y*7.+w*2.4,N.x*1.3+uT*.004,N.z*1.3)); float day=smoothstep(-.08,.85,l);
    c=uDeep*.10+(mix(uHaze*.5,uLine*.10,smoothstep(.3,.72,band)))*day*day*(.35+.6*band)+uLine*f*smoothstep(-.30,.55,l)*.60; }
  else { float g=sqrt(max(0.,dot(C,C)-b*b))-uPl.w; vec3 N=normalize(d*b-C); c+=uLine*exp(-g*3.4)*.26*smoothstep(-.35,.7,dot(N,uSun)); } return c; }
float ln(float x,float px){ return smoothstep(.0007+px,.0007,x)*.85+.00040/(x+.0022); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec3 X=at3(p,k),d=normalize(X-uEye); vec2 sd=texture(uSdf,u).rg; float s=sd.r,lit=sd.g; vec2 wv=texture(uWave,u).rg; vec2 g=vec2(texture(uWave,u+vec2(uWx.x,0)).r-texture(uWave,u-vec2(uWx.x,0)).r,texture(uWave,u+vec2(0,uWx.y)).r-texture(uWave,u-vec2(0,uWx.y)).r);
  float open=smoothstep(-.001,.003,s),px=uTx.y; vec3 c=space(normalize(d+(uA[k]*g.x+uC[k]*g.y)*.20))*open;
  // the net, pulled about by whatever goes off on it
  vec2 q=p+g*.055,f=abs(fract(q/.05-.5)-.5)*.05; vec2 m=abs(fract(q/.2-.5)-.5)*.2; float near=smoothstep(.0,.035,s), h=abs(wv.r)*.9+length(g)*1.5; h=h/(1.+h*.55);
  c+=(uGrid*(.045+.44*h)+uLine*h*h*.34)*(ln(f.x,px)+ln(f.y,px))*open*(.55+.45*near); c+=uGrid*.050*(ln(m.x,px)+ln(m.y,px))*open; c+=mix(uGrid,uLine,.4)*max(0.,wv.r)*.030*open;
  // what is really there
  vec3 skin=pow(texture(uSkin,u).rgb,vec3(2.2)); skin/=max(max(skin.r,max(skin.g,skin.b)),.16); vec3 n=facing(u,k,1.5); float ed=texture(uSurf,u).g; vec3 body=skin*(.026+.055*max(0.,dot(n,normalize(-uC[k]*.8-uA[k]*.35+uN[k]*.6))))+uLine*ed*ed*.10; c+=body*(1.-open)*lit;
  // lamps: ships, shots that land, everything that bursts. They light the relief, and the other wall
  vec3 lamp=vec3(0); float hot=0.; for(int i=0;i<12;i++){ vec4 L=uL[i]; if(L.w<=0.) continue; vec3 l=L.xyz-X; float r2=dot(l,l); float a=L.w/(r2+.0012); lamp+=uLc[i]*a*max(0.,dot(n,l)/sqrt(r2)); hot+=a*(1./(1.+r2*90.)); }
  c+=lamp*(mix(uGrid*.10+.05,skin*.75,1.-open)+uLine*ed*.12)*lit;
  // the edge of everything solid
  float a=abs(s),run=.72+.42*vn(vec3(p*13.,uT*1.1)); float e=exp(-a*a/3.2e-6)*1.15+.0021/(a+.0034)*(s<0.?.62:.30)*smoothstep(.10,.0,a); c+=(uLine*e*run+vec3(1)*exp(-a*a/1.2e-6)*.35)*(1.+min(3.,hot*2.2))*lit*uK;
  for(int i=0;i<2;i++){ vec4 F=uFold[i]; vec2 A=F.xy,B=F.zw-F.xy; float L=dot(B,B); if(L<=0.) continue; float t=clamp(dot(p-A,B)/L,0.,1.),r=length(p-A-B*t),z=vn(vec3(t*26.,uT*2.7,float(i)*7.)); c+=(mix(uLine,vec3(1),.55)*exp(-r*r/5e-6)*(.45+z)+uLine*.0022/(r+.006)*(.35+.9*z))*(.65+uFk)*open; }
  c+=skin*skin*uPhoto*lit; o=vec4(c*uDim*mix(.35,1.,lit),1); }`;

// A stone is what is left between sixteen planes, so its faces are exact and nothing has to be marched
const ROCK = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; uniform float uT; uniform vec3 uLine; out vec4 o;
mat3 rot(vec3 a,float t){ float c=cos(t),s=sin(t),k=1.-c; return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k); }
vec3 h3(float n){ return fract(sin(vec3(n,n+1.37,n+2.71)*vec3(12.9898,78.233,37.719))*43758.5453); }
void main(){ int kind=int(A.w+.5); float seed=C.x,heat=C.y,hurt=1.-C.z,hot=C.w; mat3 M=rot(B.xyz,B.w); vec3 ro=vec3(q,2.5)*M,rd=vec3(0,0,-1)*M; float tN=-1e9,tF=1e9,t2=-1e9,dN=1.; vec3 nN=vec3(0,0,1),nF=vec3(0,0,-1); int id=-1; float gone=0.;
  for(int i=0;i<16;i++){ float f=(float(i)+.5)/16.,z=1.-2.*f,r=sqrt(1.-z*z),w=float(i)*2.39996+seed; vec3 j=h3(seed+float(i)*1.7),n=normalize(vec3(r*cos(w),r*sin(w),z)+(j-.5)*(kind==3?.12:.62)); float e=kind==3?.93:kind==1?.70+.34*j.x:.80+.21*j.x; if(kind==4&&i==0) e=.34; float a=dot(n,rd),b=e-dot(n,ro); if(abs(a)<1e-4){ if(b<0.) gone=1.; continue; } float t=b/a; if(a<0.){ if(t>tN){ t2=tN; tN=t; nN=n; id=i; dN=-a; } else t2=max(t2,t); } else if(t<tF){ tF=t; nF=n; } }
  float T=tF-tN,cov=gone>.5?0.:clamp(T/max(fwidth(T),1e-4)+.5,0.,1.); float sh=.62*smoothstep(1.32,.62,length(q-vec2(.13,.20))); if(cov<.002){ o=vec4(0,0,0,sh); return; }
  vec3 P=ro+rd*tN,N=M*nN; float edge=(tN-t2)*dN,e1=smoothstep(.055,.0,edge); vec3 key=normalize(vec3(-.48,-.66,.58)),V=vec3(0,0,1); float al=1.; vec3 c;
  if(kind!=1&&kind!=3){ vec2 b=vec2(.03,0.); float v0=fbm(P*4.+seed); vec3 g=vec3(fbm((P+b.xyy)*4.+seed),fbm((P+b.yxy)*4.+seed),fbm((P+b.yyx)*4.+seed))-v0; N=normalize(N-M*(g-nN*dot(g,nN))*11.); }
  float dif=max(0.,dot(N,key)),rim=pow(1.-max(0.,N.z),2.6),fl=max(0.,dot(N,normalize(D.xyz+1e-5)))*length(D.xyz); vec3 alb;
  if(kind==0||kind==4){ float v=fbm(P*3.+seed); alb=kind==0?mix(vec3(.24,.21,.27),vec3(.62,.52,.45),v):mix(vec3(.17,.14,.20),vec3(.38,.31,.38),v); alb*=.72+.6*e1; c=alb*(dif*vec3(1.45,1.32,1.16)+vec3(.075,.085,.13));
    if(kind==4&&id==0){ float w=clamp(edge*2.2,0.,1.),z=.5+.5*sin(edge*95.); vec3 cr=fract(P*9.)-.5; float sp=h31(floor(P*9.+seed)); vec3 am=mix(vec3(.42,.08,.95),vec3(.95,.55,1.),sp); c=mix(mix(vec3(.75,.62,.95),vec3(.32,.12,.60),z)*(.5+dif),am*(.35+.8*sp+1.6*pow(sp,9.)*(.5+.5*sin(uT*3.+sp*40.))),smoothstep(.16,.24,w)); alb=am; }
    c+=vec3(1.,.40,.10)*hurt*(smoothstep(.10,.0,edge)*1.5+.16*fbm(P*7.)); c+=uLine*rim*.42; }
  else if(kind==1){ vec3 n2=M*nF; float in2=max(0.,dot(n2,vec3(.45,.60,-.5))),deep=clamp(T*.55,0.,1.); alb=vec3(.45,.8,1.); al=.70+.25*rim; c=vec3(.030,.16,.30)*deep+vec3(.25,.72,1.)*(.13+.62*pow(in2,3.)+.20*dif)+vec3(.70,.95,1.)*(e1*.60+pow(max(0.,dot(reflect(-key,N),V)),46.)*2.4)+vec3(.35,.80,1.)*rim*.8; c+=vec3(.6,.9,1.)*hurt*smoothstep(.55,.62,vn(P*9.+seed))*.7; }
  else if(kind==2){ float lv=fbm(P*3.4+vec3(0.,0.,uT*.25)+seed),pulse=.75+.35*sin(uT*5.+seed)+hurt; alb=vec3(.10,.07,.07); c=alb*(dif*1.3+.10); float g=smoothstep(.10,.0,edge)+smoothstep(.50,.66,lv)*.85; c+=mix(vec3(1.,.16,.02),vec3(1.,.72,.25),clamp(g*g*.55+hurt*.4,0.,1.))*g*pulse*1.25; c+=vec3(1.,.25,.05)*rim*.45; }
  else { vec3 rf=reflect(-V,N); float sky=smoothstep(-.3,.9,-rf.y); alb=vec3(.55,.60,.70); c=mix(vec3(.020,.024,.036),vec3(.34,.39,.50),sky*sky)*(1.-hot*.5)+vec3(1.)*pow(max(0.,dot(rf,key)),22.)*1.25+uLine*pow(max(0.,rf.y),3.)*.22+vec3(.75,.82,1.)*e1*.16; c+=mix(vec3(1.,.13,.02),vec3(1.,.80,.50),hot*hot)*hot*(1.15+.55*hurt)*(.65+.5*vn(P*5.+uT*.5)); c+=uLine*rim*.28; }
  c+=alb*E.rgb*fl; c=mix(c,vec3(1.35,1.25,1.15),heat*heat*.62); float a=cov*al; o=vec4(c*a,max(a,sh*(1.-cov))); }`;

const SHIP = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; uniform float uT; out vec4 o;
const vec2 S[12]=vec2[12](vec2(1.34,0.),vec2(.38,.25),vec2(-.18,.98),vec2(-.86,1.10),vec2(-.46,.42),vec2(-.74,.22),vec2(-.62,0.),vec2(-.74,-.22),vec2(-.46,-.42),vec2(-.86,-1.10),vec2(-.18,-.98),vec2(.38,-.25));
float hull(vec2 p){ float d=dot(p-S[0],p-S[0]),s=1.; for(int i=0,j=11;i<12;j=i,i++){ vec2 e=S[j]-S[i],w=p-S[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(b,b)); bvec3 c=bvec3(p.y>=S[i].y,p.y<S[j].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; } return s*sqrt(d); }
float arc(float r,float R,float w){ return exp(-pow((r-R)/w,2.)); }
void main(){ float a=B.x,bank=B.y,th=B.z,alive=B.w,ca=cos(a),sa=sin(a); vec2 v=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca); float r=length(q),px=max(fwidth(r),1e-4); vec3 col=E.rgb,c=vec3(0); float al=0.;
  vec2 w=vec2(v.x,v.y/mix(1.,.62,abs(bank))); float d=hull(w),in_=clamp(.5-d/px,0.,1.); vec2 e=vec2(.05,0.); vec2 g=vec2(hull(w+e)-d,hull(w+e.yx)-d)/.05; float hgt=smoothstep(0.,.26,-d); vec3 n=normalize(vec3(g*(1.-hgt)*1.25+vec2(0.,(w.y>0.?.55:-.55)*hgt*.6+bank*.8),.62)); vec3 L=normalize(vec3(-.48,-.66,.58)); vec3 lw=vec3(L.x*ca+L.y*sa,-L.x*sa+L.y*ca,L.z);
  float dif=max(0.,dot(n,lw)),sp=pow(max(0.,reflect(-lw,n).z),24.); vec3 body=mix(vec3(.80,.84,.92),col,.16)*(.14+.85*dif)+sp*.7; body=mix(body,col*1.25,smoothstep(.115,.035,-d)); body=mix(body,col*.30+vec3(.02),smoothstep(.02,-.01,abs(w.y)-.045)*smoothstep(-.5,-.3,w.x)*smoothstep(.95,.7,w.x)); float ck=length((w-vec2(.30,0.))*vec2(.62,1.55)); body=mix(body,mix(col,vec3(1),.6)*1.7,smoothstep(.20,.13,ck));
  if(alive>.5){ float blink=C.z>0.?.55+.45*sin(uT*26.):1.; c+=body*in_*blink; al=in_*blink;
    float x=-.60-v.x,fl=.35+1.5*th,z=vn(vec3(v.x*4.+uT*22.,v.y*7.,uT*5.)); float jet=x>0.?exp(-pow(abs(v.y)/(.17*(1.-.55*min(1.,x/fl))),2.))*smoothstep(fl*(.75+.5*z),0.,x):0.; c+=mix(col,vec3(1.),jet*.75)*jet*(1.-in_)*(.35+1.5*th);
    c+=col*exp(-max(0.,d)*4.2)*.16*(1.-in_);
    // shields: one arc each. The nova: a fine ring that closes as it fills
    float N=max(1.,C.y),an=fract(atan(q.y,q.x)/6.283185+.25+1./(2.*N)),sg=an*N,fr=abs(fract(sg)-.5),on=step(floor(sg)+.5,C.x),gap=smoothstep(.5,.42,fr); float hurt=exp(-C.w*3.5); c+=mix(col,vec3(1.,.25,.2),hurt)*arc(r,1.78,.060)*gap*(on*(.62+2.2*hurt)+.045);
    float nv=D.x,af=fract(atan(q.x,-q.y)/6.283185); float rd_=nv>=1.?1.:0.; c+=mix(vec3(1.,.80,.42),vec3(1.),.4)*arc(r,2.10,.038)*(af<nv?1.:.0)*(.55+rd_*(.9+.8*sin(uT*9.))); if(rd_>.5) c+=vec3(1.,.75,.35)*arc(r,2.10,.20)*.35*(.6+.4*sin(uT*9.));
    for(int i=0;i<3;i++){ if(float(i)>=D.z) break; vec2 t=vec2(-1.36,(float(i)-(D.z-1.)*.5)*.46); float k=length(v-t); c+=(float(i)<D.y?vec3(1.):col*.16)*smoothstep(.12,.05,k)*.9; }
    if(C.z>0.){ float bub=smoothstep(1.62,1.5,r)*(pow(r/1.6,5.)*.55+.05); c+=mix(col,vec3(1),.35)*bub*min(1.,C.z*2.); } }
  else { float f=.35+.35*step(.4,vn(vec3(uT*9.,A.x*50.,1.))); c+=body*in_*.35*f; al=in_*.6; float af=fract(atan(q.x,-q.y)/6.283185); c+=col*arc(r,1.9,.05)*(af<E.w?.8:.08); c+=vec3(1.)*arc(r,2.25,.09)*(af<D.w?1.6:.05); c+=col*.25*exp(-r*r*.6)*(.5+.5*sin(uT*7.)); }
  o=vec4(c,al); }`;

const THINGS = NOISE + `in vec2 q; flat in vec4 A,B,C,D,E; uniform float uBig; uniform float uT,uAsp; uniform vec3 uLine,uHot; out vec4 o; vec3 c=vec3(0); float al=0.;
void put(vec3 k,float a){ a=clamp(a,0.,1.); c=mix(c,k,a); al=max(al,a); } float ring(float r,float R,float w){ return exp(-pow((r-R)/w,2.)); } float ab(float d,float px){ return clamp(.5-d/px,0.,1.); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
void main(){ int k=int(A.w+.5); float r=length(q),px=max(fwidth(q.x),1e-4);
  if(k==10){ vec2 n=B.xy; vec2 v=vec2(dot(q,vec2(-n.y,n.x)),dot(q,n)); float t=B.z,ch=B.w; vec3 L=vec3(1.,.30,.24); for(int i=0;i<3;i++){ float s=float(i)-1.,w=sin(t*13.+s*2.1)*.22; for(int j=0;j<2;j++){ float m=float(j)*2.-1.; vec2 a=vec2(m*.32+s*.10,.10),b=vec2(m*(.92+.18*s)+w,.42-.1*abs(s)),e=vec2(m*(1.28+.30*s)+w*1.6,-.62); float d=min(seg(v,a,b),seg(v,b,e)); put(vec3(.13,.05,.08)+L*.22,ab(d-.085,px)); c+=L*exp(-d*d*180.)*.55; } }
    float d=length(v*vec2(.86,1.25)-vec2(0.,.12))-.60; float h=sqrt(max(0.,1.-pow(clamp(1.+d/.60,0.,1.),2.))); put(mix(vec3(.10,.045,.07),vec3(.62,.30,.30),pow(max(0.,dot(normalize(vec3(v.x*1.2,v.y-.1,h)),normalize(vec3(-.4,.6,.7)))),2.))+L*smoothstep(.10,.0,-d)*.8,ab(d,px)); vec2 ey=v-vec2(B.x*0.,.20); float eR=.17+.10*ch; put(mix(vec3(1.,.55,.30),vec3(1.,.95,.8),ch)*(1.1+1.8*ch),ab(length(ey)-eR,px)); c+=vec3(1.,.35,.15)*exp(-dot(ey,ey)*7.)*(.35+1.6*ch*ch); c=mix(c,vec3(1.4),C.x*.6*al); }
  else if(k==11){ float a=B.x,ca=cos(a),sa=sin(a); vec2 v=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca); float w=.5+.5*sin(uT*18.+C.z*9.); vec2 m=vec2(v.x,abs(v.y)); float d=max(dot(m,normalize(vec2(.55,1.)))-.44,-.62-v.x+.55*m.y*-1.); d=max(dot(m-vec2(1.25,0.),normalize(vec2(.62,1.))),dot(m-vec2(-.35,0.),normalize(vec2(-1.,.62)))); vec3 L=vec3(1.,.16,.50); put(mix(vec3(.16,.02,.09),L*1.3,smoothstep(.28,.02,-d)),ab(d,px)); c+=vec3(1.,.75,.85)*exp(-dot(v-vec2(.25,0.),v-vec2(.25,0.))*26.)*1.5; c+=L*exp(-max(0.,d)*3.6)*.32; float x=-.4-v.x; if(x>0.) c+=L*exp(-v.y*v.y*26.)*exp(-x*2.1)*(.5+.6*w); }
  else if(k==12){ vec2 v=vec2(q.x,q.y-.10*sin(uT*2.+C.z)); float d=length(v*vec2(1.,2.25))-1.12; vec3 n=normalize(vec3(v.x*.7,v.y*2.2,.75)); float dif=max(0.,dot(n,normalize(vec3(-.48,-.66,.58)))); put(vec3(.30,.34,.42)*(.10+dif)+vec3(.25,1.,.85)*smoothstep(.14,.0,-d)*.8,ab(d,px)); for(int i=0;i<7;i++){ float a=float(i)/7.*6.283185+uT*1.8,z=sin(a); if(z<-.1) continue; vec2 L=vec2(cos(a)*.86,z*.30+.02); c+=mix(vec3(.2,1.,.8),vec3(1.,.4,.2),step(.5,fract(float(i)*.5)))*exp(-dot(v-L,v-L)*95.)*1.5; } float dm=length((v-vec2(0.,-.26))*vec2(1.,1.12))-.50; if(v.y<.0) put(vec3(.06,.20,.24)+vec3(.45,1.,.95)*(pow(max(0.,1.+dm/.5),3.)*.55+exp(-dot(v-vec2(-.16,-.46),v-vec2(-.16,-.46))*60.)),ab(dm,px)*.9); float cg=B.w; c+=vec3(1.,.3,.15)*exp(-dot(v-vec2(0.,.34),v-vec2(0.,.34))*22.)*cg*cg*2.4; c+=vec3(.2,1.,.8)*exp(-max(0.,d)*3.)*.10; c=mix(c,vec3(1.4),C.x*.6*al); }
  else if(k==13){ float spin=B.x,hp=B.y,born=B.w,ph=E.w; float gr=clamp(1.-born/2.2,0.,1.); vec3 L=vec3(1.,.14,.12); float a=fract((atan(q.y,q.x)-spin)/6.283185)*9.; int i=int(a); float f=fract(a),hpv=i<4?C[i]:i<8?D[i-4]:E.x; float gp=smoothstep(.0,.05,f)*smoothstep(1.,.95,f); float inn=.76,out_=1.; float cv=ab(max(r-out_,inn-r),px)*gp; if(hpv>0.&&gr>float(i)/9.){ float bev=smoothstep(.0,.05,min(out_-r,r-inn))*smoothstep(0.,.09,min(f,1.-f)); float lt=.5+.5*dot(normalize(q),normalize(vec2(-.5,-.7))); put(mix(L*1.15,mix(vec3(.12,.10,.13),vec3(.55,.52,.58),lt*lt),bev)+L*(1.-clamp(hpv/3.,0.,1.))*.9*bev,cv); }
    float beat=pow(.5+.5*sin(uT*(3.+4.*(1.-hp))),6.); float z=fbm(vec3(q*4.,uT*.8)); float hr=.46+.035*beat; put(mix(vec3(.45,.01,.03),vec3(1.,.55,.30),pow(clamp(1.-r/hr,0.,1.),.7)+z*.35)*(1.+beat*.8),ab(r-hr,px)*gr); vec2 ey=q-normalize(vec2(E.z-.5,.35)+1e-4)*.0; float it=length(q*vec2(1.,1.+1.6*(1.-hp)*0.)); put(vec3(.03,0.,.01),ab(it-.20,px)*gr); put(vec3(1.,.92,.75)*1.8,ab(max(abs(q.x)*2.6+abs(q.y)*.72-.145,-1.),px)*gr); c+=L*exp(-max(0.,r-hr)*7.)*(.30+.5*beat)*gr; float hb=fract(atan(q.x,-q.y)/6.283185); c+=vec3(1.,.55,.45)*ring(r,1.14,.018)*(hb<hp?1.1:.10)*gr; c+=L*ring(r,1.06,.10)*.22*gr; if(born>0.) c+=mix(L,vec3(1),.5)*ring(r,2.0*(1.-gr)+.5,.05)*(1.-gr)*2.; c=mix(c,vec3(1.5),E.y*.55*al); }
  else if(k==14){ float w=abs(cos(uT*2.6+C.z*3.)); vec2 v=vec2(q.x/max(.24,w),q.y*.84); float d=abs(v.x)+abs(v.y)-1.; vec3 L=mix(vec3(.25,1.,.85),vec3(.85,.55,1.),fract(C.z*.37)); put(L*(.55+.9*step(0.,v.x*v.y))+.12,ab(d,px*1.4)); c+=L*exp(-r*r*.9)*.22; c+=vec3(1.)*exp(-dot(q-vec2(-.2,-.3),q-vec2(-.2,-.3))*16.)*.8; c*=B.x; al*=B.x; }
  else if(k==15){ vec2 v=q*vec2(1.,-1.)*.78+vec2(0.,-.02); v.x=abs(v.x); float d=v.x+v.y>1.?length(v-vec2(.25,.75))-.3535:sqrt(min(dot(v-vec2(0.,1.),v-vec2(0.,1.)),dot(v-.5*max(v.x+v.y,0.),v-.5*max(v.x+v.y,0.))))*sign(v.x-v.y); d-=.02; float bt=1.+.25*pow(.5+.5*sin(uT*6.),4.); put(vec3(1.,.24,.38)*(1.1*bt),ab(d,px)); c+=vec3(1.,.2,.35)*exp(-r*r*.8)*.35*bt; c*=B.x; al*=B.x; }
  else if(k==16){ float w=.5+.5*sin(uT*16.+C.z); c+=vec3(1.,.95,.80)*exp(-r*r*7.)*1.7+vec3(1.,.20,.10)*(exp(-r*r*1.5)*.95+ring(r,1.05+.12*w,.10)*.8); al=exp(-r*r*2.); }
  else if(k==17){ float t=B.x; vec2 n=B.yz,v=vec2(dot(q,n),dot(q,vec2(-n.y,n.x))); float op=smoothstep(0.,.35,t)*smoothstep(1.,.90,t); float z=vn(vec3(q*3.,uT*4.)); float w=length(v*vec2(1.9,1.)); put(vec3(0),ab(w-op*(.92+.10*z),.10)*.96); c+=mix(uHot,vec3(1.),.35)*ring(w,op*(1.+.10*z),.075)*1.7*step(.02,op)+uHot*ring(w,op*1.05,.30)*.45; float sw=fract(atan(v.y,v.x*1.9)/6.283185*3.+w*1.6-uT*1.4); c+=uHot*smoothstep(.75,1.,sw)*smoothstep(op,op*.25,w)*.55*op; }
  else if(k==18){ float pr=B.x,a=fract(atan(q.x,-q.y)/6.283185); c+=uLine*(ring(r,1.,.022)*.9+ring(r,1.,.12)*.16); c+=vec3(1.)*ring(r,1.,.05)*(a<pr?1.8:0.); float t=fract(r*3.2+uT*.45); c+=uLine*smoothstep(.12,0.,abs(t-.5)-.02)*.20*smoothstep(1.,.2,r); float ch=abs(fract(a*24.+uT*.35)-.5); c+=uLine*ring(r,1.13,.035)*smoothstep(.22,.16,ch)*.55; }
  else if(k==19){ float pr=B.x,t=B.y,gr=clamp(t*2.5,0.,1.); vec3 L=C.rgb; vec2 v=abs(q); float hx=max(v.x*.866+v.y*.5,v.y)-.92; put(L*.10,ab(hx,px)*.9*gr); c+=L*exp(-hx*hx*900.)*1.3*gr+L*exp(-abs(hx)*9.)*.20*gr; float a=fract(atan(q.x,-q.y)/6.283185); c+=vec3(1.)*ring(r,1.18,.045)*(a<pr?1.6:0.)*gr; c+=L*exp(-pow(fract(uT*.35+t*.1)*2.2-r,2.)*50.)*.14*gr; }
  else if(k==20){ float t=B.x,w=B.y; c+=C.rgb*(ring(r,t,.035*w)*1.5+smoothstep(t,t*.55,r)*0.+ring(r,t*.94,.13*w)*.38)*pow(1.-t,1.25)*C.w; }
  else if(k==21){ c+=mix(C.rgb,vec3(1.),.6)*(exp(-r*r*6.)*1.6+ring(r,1.,.10)*.4); }
  else if(k==22){ c+=C.rgb*(ring(r,1.,.10)*.7+exp(-r*r*30.)*1.2); }
  c*=smoothstep(1.,.90,max(abs(q.x),abs(q.y))/uBig); o=vec4(c,al); }`;

export class View extends Brush {
  static early = [...Brush.early, [FIELD], [ROCK, QUAD], [SHIP, QUAD], [THINGS, QUAD]];
  // game: { W (the world), step(dt, M), calm (no words, for the menu), photo (how much of the wall itself to show, on a screen), words }
  constructor(stage, game) {
    super(stage, game, game.W.A); const { G } = stage, A = this.A; Object.assign(this.P, G.kessler ||= { field: G.prog(FIELD), rock: G.prog(ROCK, QUAD), ship: G.prog(SHIP, QUAD), thing: G.prog(THINGS, QUAD) });
    const n = A.w * A.h, d = new Float32Array(n * 4); for (let j = 0; j < n; j++) { d[j * 4] = A.sdf[j]; d[j * 4 + 1] = A.lit[j]; } this.sdf = G.tex({ w: A.w, h: A.h, ifmt: 'RGBA16F', data: d });
    this.fk = 0; this.th = { ...THEMES[0] }; this.goal = 0; this.dim = 1; this.say = null; this.seed = Math.random() * 100;
    const F = A.folds.filter(f => f.tall).slice(0, 2); this.fold = new Float32Array([0, 1].flatMap(i => F[i] ? [...F[i].a, ...F[i].b] : [0, 0, 0, 0])); const [hx, hy] = A.heart; this.planet(); const top = A.box(7, 0, -.42, { pull: .30, most: .10 }); this.room = { top, title: A.box(5.2, hx * .4, -.02, { pull: .16, taken: top ? [top] : [], gap: .004 }) };
  }
  planet() { const side = Math.random() < .5 ? -1 : 1, a = R(.38, .62) * side, b = R(.10, .34), m = Math.hypot(a, b, 1); this.pl = [a / m, b / m, 1 / m, R(3.2, 4.6)]; const s = [-side * R(.5, .9), -R(.4, .8), -R(.05, .5)], q = Math.hypot(...s); this.sun = s.map(v => v / q); }

  // ---- what happens, as light
  on(e) {
    const [k, a, b, c, d, f, g] = e, W = this.game.W, my = s => COLORS[(s?.slot ?? 0) % 4]; switch (k) {
      case 'fire': this.lamp(a.x + Math.cos(a.a) * .02, a.y + Math.sin(a.a) * .02, my(a), .0011, .09, .02); break;
      case 'ping': this.spray(a, b, g ? 7 : 5, g ? [1, .85, .6] : this.th.line, .34, { dir: Math.atan2(d, c), wide: 2.4, life: .28, r: .0022, st: .035 }); this.lamp(a, b, g ? [1, .8, .5] : this.th.line, .0016, .16, .02); this.push(a, b, .016, .10); if (f > 1) this.shock(a, b, .03, this.th.hot, .22, .8, .7); break;
      case 'plate': this.shock(a, b, .10, [1, .5, .3], .4); this.spray(a, b, 34, [1, .45, .25], .7, { life: .8 }); this.lamp(a, b, [1, .4, .2], .012, .4); this.push(a, b, .05, .5); break;
      case 'fizz': this.spray(a, b, 2, this.th.line, .10, { life: .2, r: .002 }); break;
      case 'fold': this.fk = Math.min(1.4, this.fk + .5); this.spray(a, b, 5, my(c), .3, { life: .3, r: .0022 }); this.lamp(a, b, my(c), .0018, .2, .02); break;
      case 'hit': this.spray(a, b, c.kind === 'iron' || c.k ? 5 : 7, KINDS[c.kind]?.c || [1, .4, .3], .36, { dir: Math.atan2(f || 0, d || 0), wide: 2.2, life: .35, r: .0025 }); this.lamp(a, b, KINDS[c.kind]?.c || [1, .4, .3], .0022, .12, .03); break;
      case 'thud': if (c > .12) { this.spray(a, b, Math.min(9, 2 + c * 14 | 0), [.7, .62, .55], .14 + c * .3, { life: .5, r: .0026 }); this.push(a, b, d.r * 1.1, Math.min(.5, c * .7)); } break;
      case 'clack': this.spray(a, b, Math.min(14, 4 + c * 14 | 0), [1, .78, .5], .3 + c * .4, { life: .35, r: .0024 }); this.push(a, b, .03, Math.min(.4, c * .4)); if (c > .4) this.lamp(a, b, [1, .7, .4], .004, .2); break;
      case 'burst': this.burst(a, b, c, d, f, g); break;
      case 'blast': { const col = d ? this.th.hot : [1, .42, .10]; this.shock(a, b, c * 1.25, col, .46, 1.4, d ? .6 : 1.3); this.lamp(a, b, col, d ? .010 : .030, .5, .06); this.push(a, b, c * .55, d ? .5 : 1.3); if (!d) { this.spray(a, b, 46, [1, .45, .12], .95, { life: .9, r: .0042 }); this.spray(a, b, 18, [1, .85, .5], .4, { life: .5, r: .0065, st: .01 }); } break; }
      case 'nova': { const q = my(a); this.shock(a.x, a.y, .46, q, .75, 2.2, 1.6); this.shock(a.x, a.y, .34, [1, 1, 1], .5, 1.2, 1.3); this.lamp(a.x, a.y, mix(q, [1, 1, 1], .4), .10, .9, .10); this.push(a.x, a.y, .16, 2.6); this.spray(a.x, a.y, 120, q, 1.7, { life: 1.1, r: .004 }); this.fk = 2; break; }
      case 'dash': { const q = my(a), an = Math.atan2(a.vy, a.vx); this.spray(a.x, a.y, 26, q, .5, { dir: an + Math.PI, wide: 1.1, life: .5, r: .0036 }); this.shock(a.x, a.y, .05, q, .3); this.push(a.x, a.y, .03, .45); break; }
      case 'smash': this.shock(b.x, b.y, .10, my(a), .35, 1.4); this.lamp(b.x, b.y, my(a), .010, .3); break;
      case 'knock': this.spray(a.x, a.y, 6, my(a), .25, { life: .3 }); this.push(a.x, a.y, .03, .25); break;
      case 'near': this.pop('+ close', a.x, a.y - .035, my(a), .013); break;
      case 'rope': this.spray(b, c, 9, my(a), .24, { life: .3, r: .0024 }); this.lamp(b, c, my(a), .002, .2, .02); break;
      case 'sling': this.spray(a.x, a.y, 16, my(a), .3, { dir: Math.atan2(a.vy, a.vx) + Math.PI, wide: .8, life: .5 }); this.shock(a.x, a.y, .045, my(a), .25); break;
      case 'cut': this.spray(a, b, 3, [1, .95, .8], .3, { life: .25, r: .0024 }); break;
      case 'score': this.pop('+' + c, a, b - .02, d ? my(d) : [1, 1, 1], clamp(.013 + Math.log10(c) * .004, .014, .032)); break;
      case 'chain': if (a > 1) { this.chainT = 1; } break;
      case 'gem': this.lamp(a.x, a.y, [.4, 1, .9], .0010, .12, .02); break;
      case 'heart': this.shock(a.x, a.y, .06, [1, .3, .45], .4); this.spray(a.x, a.y, 14, [1, .4, .5], .2, { life: .6 }); break;
      case 'novaready': this.shock(a.x, a.y, .07, [1, .8, .4], .5, 1.2); break;
      case 'hurt': this.shock(a.x, a.y, .09, [1, .25, .2], .4, 1.6, 1.2); this.lamp(a.x, a.y, [1, .2, .15], .012, .4); this.push(a.x, a.y, .05, .8); this.spray(a.x, a.y, 24, [1, .35, .3], .6, { life: .6 }); break;
      case 'down': this.shock(a.x, a.y, .22, my(a), .8, 2, 1.5); this.lamp(a.x, a.y, my(a), .05, .9, .08); this.push(a.x, a.y, .10, 1.6); this.spray(a.x, a.y, 90, my(a), .95, { life: 1.3, r: .0042 }); break;
      case 'revive': this.shock(a.x, a.y, .16, my(a), .6, 1.6, 1.3); this.lamp(a.x, a.y, [1, 1, 1], .02, .5); break;
      case 'dies': { const col = a === 'warden' ? [1, .3, .15] : a === 'saucer' ? [.3, 1, .85] : [1, .25, .45], n = { warden: 300, saucer: 60, crawler: 40, seeker: 16 }[a]; this.spray(b, c, n, col, a === 'warden' ? 1.6 : .7, { life: a === 'warden' ? 1.8 : .7, r: a === 'warden' ? .005 : .0034 }); this.shock(b, c, a === 'warden' ? .6 : .09, col, a === 'warden' ? 1.1 : .35, a === 'warden' ? 2.6 : 1, a === 'warden' ? 1.8 : 1); this.lamp(b, c, col, a === 'warden' ? .16 : .007, a === 'warden' ? 1.4 : .3, .08); this.push(b, c, a === 'warden' ? .22 : .04, a === 'warden' ? 3 : .5); break; }
      case 'spit': this.lamp(a, b, [1, .3, .15], .0028, .18, .03); this.spray(a, b, 5, [1, .35, .2], .2, { life: .25 }); break;
      case 'ring': this.shock(a, b, .16, [1, .2, .15], .5, 1.4); this.push(a, b, .08, .6); break;
      case 'shut': this.shock(a, b, .12, [1, .4, .3], .5); break;
      case 'pop': this.spray(a, b, 8, [1, .4, .2], .25, { life: .3 }); break;
      case 'out': this.shock(a, b, c * 1.8, this.th.hot, .4); this.push(a, b, c * 1.4, .6); break;
      case 'wave': if (this.game.calm) break; this.goal = b === 'The Warden' || b === 'Two Wardens' ? 4 : (a - 1) % 4; this.say = { big: b, small: 'Wave ' + a, a: 0, life: 2.9 }; if (a % 3 === 1) this.next = .01; break;
      case 'warden': this.lamp(a, b, [1, .1, .1], .05, 1.8, .1); this.push(a, b, .12, -1.2); break;
      case 'clear': this.say = { big: 'Clear', small: '', a: 0, life: 1.7 }; for (const s of W.up) this.shock(s.x, s.y, .10, my(s), .6); break;
      case 'gift': this.say = null; break;
      case 'take': { const r = RELICS[a.id], q = b ? my(b) : [1, 1, 1]; this.shock(a.x, a.y, .22, q, .7, 2, 1.4); this.lamp(a.x, a.y, q, .03, .6); this.spray(a.x, a.y, 70, q, .7, { life: 1 }); this.push(a.x, a.y, .08, 1.2); break; }
      case 'begin': this.push(...this.A.heart, .12, 1.2); this.shock(...this.A.heart, .5, this.th.line, 1, 2.4, 1.4); break;
      case 'round': this.goal = (a - 1) % 4; this.say = { big: 'Round ' + a, small: 'First to five', a: 0, life: 1.9 }; break;
      case 'won': this.say = { big: a ? NAMES[a.slot % 4] : 'Nobody', small: a ? a.wins + (a.wins === 1 ? ' win' : ' wins') : 'Everyone is down', a: 0, life: 2.8, c: a ? my(a) : null }; break;
      case 'join': this.shock(a.x, a.y, .14, my(a), .6, 1.6, 1.4); this.spray(a.x, a.y, 50, my(a), .6, { life: .8 }); this.lamp(a.x, a.y, my(a), .02, .5); break;
      case 'again': this.say = { big: a === 1 ? 'Last life' : a + ' lives left', small: '', a: 0, life: 1.6 }; break;
    }
  }
  burst(x, y, r, kind, size, by) { const c = KINDS[kind].c, n = [0, 18, 34, 60, 110][size] || 30; this.spray(x, y, n, c, .30 + r * 9, { life: .55 + r * 9, r: .0030 + r * .02 }); if (kind === 'ice') this.spray(x, y, n * .7 | 0, [.9, 1, 1], .5, { life: .5, r: .0022, st: .05 }); this.spray(x, y, n * .4 | 0, mix(c, [.3, .25, .3], .5), .16 + r * 3, { life: .9, r: .0055, st: .012, drag: 1.2 }); this.shock(x, y, r * 2.2, c, .32, 1.1, .9); this.lamp(x, y, c, .0035 + r * .16, .30, .05); this.push(x, y, r * 1.1 + .012, .25 + r * 9); }

  step(st, dt, M) {
    const g = this.game, W = g.W; g.step(dt, M); for (const e of W.ev) this.on(e); g.heard?.(W.ev); W.ev.length = 0; const d = g.paused ? 0 : Math.min(dt, .05) * W.slow; this.t += d; this.d = d; this.dt = dt; const A = this.A;
    this.age(d, A); this.fk *= Math.exp(-d * 3); if (this.chainT > 0) this.chainT -= d; if (this.say && (this.say.a += d) > this.say.life) this.say = null;
    if (W.state === 'lobby') this.goal = 0; const T = THEMES[this.goal]; for (const k in T) this.th[k] = mix(this.th[k], T[k], Math.min(1, dt * 1.4)); if (this.next) { this.next = 0; this.planet(); this.dawn = 0; } this.dawn = Math.min(1, (this.dawn ?? 1) + dt * .5);
    // ships leave light behind them, and hunters do
    for (const s of W.ships) if (s.alive && s.thrust > .1 && Math.random() < d * 60) this.dust({ x: s.x - Math.cos(s.a) * .013, y: s.y - Math.sin(s.a) * .013, vx: -Math.cos(s.a) * .16 + s.vx * .3 + R(-.04, .04), vy: -Math.sin(s.a) * .16 + s.vy * .3 + R(-.04, .04), life: R(.25, .5), r: .0034, c: COLORS[s.slot % 4], st: .02 }); for (const r of W.rocks) if (r.kind === 'ember' && Math.random() < d * 9 * r.size) this.dust({ x: r.x + R(-r.r, r.r) * .6, y: r.y + R(-r.r, r.r) * .6, vx: R(-.04, .04), vy: R(-.09, .01), life: R(.4, .9), r: .0026, c: [1, .35, .08], st: .01 });
    this.sway(d);
  }

  draw(U, c) {
    const { s } = this, { G, g } = s, g0 = this.game, W = g0.W, A = this.A, t = this.t, T = this.th, quiet = g0.calm; U = { ...U, uT: this.seed + this.t, uDeep: T.deep, uHaze: T.haze.map(v => v * this.dawn), uGrid: T.grid, uLine: T.line, uHot: T.hot }; const dim = this.dim * (g0.paused ? .35 : 1);
    // lamps: whatever is brightest just now, and the ships themselves
    const lamps = this.lamps.map(l => ({ ...l, k: l.k * (1 - l.a / l.life) ** 2 })); for (const q of W.ships) if (q.alive) lamps.push({ x: q.x, y: q.y, z: .045, c: COLORS[q.slot % 4], k: .0011 + .0006 * (q.thrust || 0) }); for (const f of W.foes) if (f.k === 'warden') lamps.push({ x: f.x, y: f.y, z: .08, c: [1, .1, .08], k: .006 + .003 * Math.sin(t * 6) }); lamps.sort((a, b) => b.k - a.k); const uL = new Float32Array(48), uLc = new Float32Array(36); lamps.slice(0, 12).forEach((l, i) => { uL.set([...s.at3(l.x, l.y, l.z), l.k], i * 4); uLc.set(l.c, i * 3); });
    G.draw(this.P.field, c, c.w, c.h, { ...U, uSdf: this.sdf, uWave: this.w0, uWx: [1 / this.ww, 1 / this.wh], uL, uLc, uSun: this.sun, uPl: this.pl, uFold: this.fold, uPhoto: g0.photo || 0, uDim: dim, uFk: this.fk, uK: 1 });
    const near = (x, y) => { let X = 0, Y = 0, k = 0, c = [0, 0, 0]; for (const l of lamps.slice(0, 8)) { const dx = l.x - x, dy = l.y - y, a = l.k / (dx * dx + dy * dy + .002), m = hyp(dx, dy, .04); X += dx / m * a; Y += dy / m * a; k += a; for (let i = 0; i < 3; i++) c[i] += l.c[i] * a; } const m = Math.max(k, 1e-4); return [X, Y, k * .35, c.map(v => v / m)]; };
    this.nl = 0; const things = [], under = [];
    for (const d of W.doors) under.push([d.x, d.y, Math.max(.03, d.r * 1.15), THING.door, 1 - d.t / 1.15, d.nx, d.ny]); if (W.state === 'lobby' && !quiet) under.push([W.ring.x, W.ring.y, W.ring.r, THING.lobby, W.ring.k]);
    this.batch('thing', under, U, c, 1.35);
    this.batch('rock', W.rocks.map(r => { const [X, Y, Z, q] = near(r.x, r.y); return [r.x, r.y, r.r, KEY.indexOf(r.kind), ...r.ax, r.an, r.seed, r.heat, clamp(r.hp / r.full), r.hot || 0, X, Y, Z, 0, ...q]; }), U, c, 1.36);
    // lines: tethers, words
    for (const q of W.ships) if (q.rope && q.alive) { const r = q.rope, X = r.to ? r.to.x : r.x, Y = r.to ? r.to.y : r.y, col = COLORS[q.slot % 4], n = 10, D = hyp(X - q.x, Y - q.y) || 1, ox = -(Y - q.y) / D, oy = (X - q.x) / D, sl = Math.max(0, 1 - D / Math.max(.01, r.len || D)) * .05 + .0016, z = clamp(r.t / .10); let px = q.x, py = q.y; for (let i = 1; i <= n; i++) { const f = i / n * z, w = Math.sin(f * Math.PI) * Math.sin(f * 17 + t * 34) * sl; const x = q.x + (X - q.x) * f + ox * w, y = q.y + (Y - q.y) * f + oy * w; this.line(px, py, x, y, col, .0016, 1.15); px = x; py = y; } things.push([X, Y, .011, THING.sight, 0, 0, 0, 0, ...col]); }
    for (const f of W.foes) things.push(f.k === 'crawler' ? [f.x, f.y, f.r * 1.0, 10, f.nx || 0, f.ny || -1, f.t, clamp(1 - f.cd / .5) * (f.cd < .5 ? 1 : 0), f.heat || 0] : f.k === 'seeker' ? [f.x, f.y, f.r * 1.25, 11, Math.atan2(f.vy, f.vx), 0, 0, 0, 0, 0, f.seed] : f.k === 'saucer' ? [f.x, f.y, f.r * 1.15, 12, 0, 0, 0, clamp(1 - f.cd / .45), f.heat || 0, 0, f.seed] : [f.x, f.y, f.R, 13, f.spin, f.hp / f.full, f.t, Math.max(0, f.born), ...f.plates, Math.max(f.heat || 0, 0), .5, f.phase]);
    for (const q of W.gems) { const e = clamp((13 - q.t) / 2.5) * (q.t > 10 ? .55 + .45 * Math.sin(q.t * 18) : 1); things.push([q.x, q.y, q.k === 'heart' ? .0125 : .0088, q.k === 'heart' ? 15 : 14, e, 0, 0, 0, 0, 0, q.seed]); } for (const o of W.orbs) things.push([o.x, o.y, o.r * 1.15, 16, 0, 0, 0, 0, 0, 0, o.t]);
    for (const q of W.gifts) if (q.t > 0) things.push([q.x, q.y, .036, THING.gift, q.k, q.t, 0, 0, ...T.line]);
    if (W.has('wisp')) for (const q of W.up) { const [x, y] = W.wispAt(q, 0); things.push([x, y, .0075, THING.wisp, 0, 0, 0, 0, ...COLORS[q.slot % 4]]); }
    this.batch('thing', things, U, c, 1.62);
    this.batch('ship', W.ships.map(q => { q.bank = (q.bank || 0) + (clamp(Math.sin((q.pa ?? q.a) - q.a) * -9, -1, 1) - (q.bank || 0)) * .18; q.pa = q.a; return [q.x, q.y, q.r * 1.24, q.slot, q.a, q.bank, clamp((q.thrust || 0) + (q.dash > 0 ? 1 : 0), 0, 1.6), q.alive ? 1 : 0, q.pips, q.max, q.alive ? q.inv : 0, q.hurtT, q.nova, q.left, q.dashes, q.help || 0, ...COLORS[q.slot % 4], clamp(q.down / 9)]; }), U, c, 2.6);
    // the way to what is left, for a ship that can see none of it
    for (const q of W.ships) if (q.alive && q.lead != null && !quiet) { const c1 = COLORS[q.slot % 4], k = .55 + .45 * Math.sin(t * 7), r = .050 + .004 * Math.sin(t * 7), x = q.x + Math.cos(q.lead) * r, y = q.y + Math.sin(q.lead) * r; for (const o of [2.5, -2.5]) this.line(x, y, x + Math.cos(q.lead + o) * .014, y + Math.sin(q.lead + o) * .014, c1, .0016, k * clamp(q.blind - 1.5)); }
    // shots and sparks
    { const D = this.D; let n = 0; const put = (x, y, vx, vy, c, k, r) => { const i = n++ * 8; D[i] = x; D[i + 1] = y; D[i + 2] = vx; D[i + 3] = vy; D[i + 4] = c[0] * k; D[i + 5] = c[1] * k; D[i + 6] = c[2] * k; D[i + 7] = Math.min(.99, r * 10); }; for (const b of W.shots) { const q = COLORS[(b.by?.slot ?? 0) % 4], k = Math.min(1, b.life * 7), z = b.n ? 1.35 : 1; put(b.x, b.y, b.vx * .011, b.vy * .011, mix(q, [1, 1, 1], .18), 1.5 * k * z, .0056 * z); put(b.x, b.y, b.vx * .006, b.vy * .006, [1, 1, 1], 1.6 * k, .0026); } for (const q of this.Q) { if (n >= 2040) break; const e = 1 - q.a / q.life; put(q.x, q.y, q.vx * q.st, q.vy * q.st, q.c, e * (1.05 + .5 * e), q.r); } s.sparks(D, n, c, U); }
    this.batch('thing', this.shocks.map(q => { const e = q.a / q.life; return [q.x, q.y, q.r, THING.shock, 1 - (1 - e) ** 2.4, q.w, 0, 0, ...q.c, q.k]; }), U, c, 1.15);
    this.dark = []; if (!quiet) this.words(W, T, t); g0.paint?.(this, U, c); this.flush(U, c);
  }

  // ---- what is written on the wall, where there is room for it
  words(W, T, t) {
    const { title, top } = this.room, white = [.92, .95, 1], fit = (s, box, most) => Math.min(most, box.h * .72, box.w / lengthOf(s) * 6 * .96);
    for (const q of this.pops) this.text(q.t, q.x, q.y, q.size * (1 + .5 * Math.exp(-q.a * 14)), q.c, clamp((.9 - q.a) * 3) * 1.1, 1);
    if (this.say && title && W.state !== 'over') { const q = this.say, on = clamp(q.a / .45), k = clamp((q.life - q.a) * 2.6), z = fit(q.big, title, .085); this.shade(title.x, title.y - z * .12, lengthOf(q.big) * z / 6, z * (q.small ? 1.9 : 1.2), .62 * k * on, .035); this.text(q.big, title.x, title.y + (q.small ? z * .18 : 0), z, q.c || T.line, k * 1.15, on); if (q.small) this.text(q.small, title.x, title.y - z * .78, z * .34, white, k * .8, on); }
    if (W.state === 'lobby') return this.lobby?.(W, T, t);
    if (top && W.state !== 'over') { const s = this.game.W.mode === 'versus' ? null : W.score.toLocaleString('en-US'), z = Math.min(.034, top.h * .62); if (s) { this.text(s, top.x, top.y, z, white, .62, 1); const m = 1 + Math.min(7, Math.floor(W.chain / 5)); if (m > 1) { const x = top.x + (lengthOf(s) / 2 + 5) * z / 6; this.text('×' + m, x + z * .6, top.y, z * (1 + .5 * Math.max(0, this.chainT || 0)), T.hot, .7 + clamp(W.chainT) * .5, 1); } for (let i = 0; i < W.lives; i++) { const x = top.x - (lengthOf(s) / 2 + 4) * z / 6 - i * z * .72, r = z * .26; this.line(x, top.y - r, x + r * .8, top.y + r, white, .0011, .5); this.line(x + r * .8, top.y + r, x - r * .8, top.y + r, white, .0011, .5); this.line(x - r * .8, top.y + r, x, top.y - r, white, .0011, .5); } } else { const n = W.ships.length; W.ships.forEach((q, i) => { const x = top.x + (i - (n - 1) / 2) * z * 3.2; for (let j = 0; j < 5; j++) this.line(x + (j - 2) * z * .42, top.y - z * .3, x + (j - 2) * z * .42, top.y + z * .3, COLORS[q.slot % 4], .0015, j < q.wins ? 1.1 : .12); }); } }
    for (const q of W.gifts) if (q.t > 0) { const r = RELICS[q.id], on = clamp(q.t / .4), L = wrap(r.say, 88), hgt = .040 + L.length * .020, dy = q.y + .05 + hgt < .40 || q.y < .05 ? 1 : -1, y0 = q.y + dy * (.054 + hgt / 2) - hgt / 2; this.shade(q.x, y0 + hgt / 2, .19, hgt, .72 * on, .022); icon(q.id, q.x, q.y, .032, (a, b, X, Y) => this.line(a, b, X, Y, white, .0016, 1.2 * on)); this.text(r.n, q.x, y0 + .014, .022, T.line, 1.25, on); L.forEach((l, i) => this.text(l, q.x, y0 + .044 + i * .020, .0125, white, .95, on)); }
    if (W.state === 'over' && title) { const w = W.mode === 'versus' ? W.ships.reduce((a, b) => !a || b.wins > a.wins ? b : a, null) : null, big = w ? NAMES[w.slot % 4] + ' wins' : W.score.toLocaleString('en-US'), z = fit(big, title, .10); this.overT = (this.overT || 0) + this.dt; const on = clamp(this.overT / .6); this.text(big, title.x, title.y, z, w ? COLORS[w.slot % 4] : T.line, 1.2, on); this.text(w ? 'First to five' : this.game.record ? 'New record' : 'Wave ' + W.wave, title.x, title.y - z * .92, z * .30, white, .85, on); if (this.overT > 1.2) this.text('Fire to fly again', title.x, title.y + z * .95, z * .26, white, .55 + .3 * Math.sin(t * 4), 1); } else this.overT = 0;
    if (this.game.paused && title) this.text('Paused', title.x, title.y, fit('Paused', title, .08), white, 1.1, 1);
  }
  lobby(W, T, t) { const r = W.ring, white = [.92, .95, 1]; if (this.nameOf !== r) { this.nameOf = r; this.name = this.A.box(4.6, r.x, r.y - .1, { pull: .10, taken: [{ x: r.x, y: r.y + .02, w: Math.max(.26, r.r * 3.2), h: r.r * 3.4 }] }); } const title = this.name; if (title) { const z = Math.min(.14, title.h * .72, title.w / lengthOf('Kessler') * 6 * .96); this.text('Kessler', title.x, title.y, z, T.line, 1.25, clamp(this.t / 1.1)); } const n = W.ships.length, say = n ? (n > 1 ? 'Everyone into the ring' : 'Fly into the ring') : 'Press anything to join', dy = this.A.at(r.x, r.y + r.r * 1.45) > .008 ? 1 : -1; this.text(say, r.x, r.y + dy * r.r * 1.45, .0145, white, .75 + .2 * Math.sin(t * 3), 1); const q = this.game.tip?.(); if (q) this.text(q.t, r.x, r.y + dy * (r.r * 1.45 + .030), .0118, T.line, 1.05 * q.k, q.on); }
}
