// The water, the ground and the ship itself, for every point of the wall. Three passes: the ground that goes by behind everything real, the ship with its lit rooms, its glass tubes and the water that rises in them, and at the end the wall, lit by whatever glows on it.
import { ROOM, NOISE } from '../js/show/stage.js';
import { LAY } from '../js/lay.js';
export const ROOMS = 8;
// each depth has a light of its own: near the top of the water, far from it, and what grows there
const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export const TINTS = [['#2fd0dc', '#0c3fae', '#5dffd0'], ['#5a78ff', '#2a0f8a', '#ff8ad8'], ['#c8407e', '#2a0a5c', '#ff7a4a'], ['#2fe08c', '#06404e', '#d8ff6a'], ['#c052ff', '#1a1a92', '#62e6ff'], ['#9ad8ff', '#123a86', '#ffffff']].map(t => t.map(lin));
export const tint = d => TINTS[(Math.max(1, d) - 1) % TINTS.length];

// the sea floor and the stacks that stand on it. The ground is the same sum of waves as in deep.js
export const LAND = ROOM + NOISE + `uniform sampler2D uF; uniform vec3 uG,uA_,uB_,uC_; uniform vec2 uP; uniform vec4 uS[8]; uniform float uSee; uniform int uNs; out vec4 o;
float ground(float x){ return 1.02+.10*sin(.9*x+uG.x)+.05*sin(2.3*x+uG.y)+.024*sin(5.7*x+uG.z); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u),X=p+uP; vec4 F=texture(uF,u); float bl=F.a,h=texture(uSurf,u).r;
  // what is real stands in front of it, and its relief bends the lines
  X.y+=h*.05; float g=ground(X.x),d=g-X.y,rough=vn(vec3(X*vec2(9.,14.),1.))*.6+vn(vec3(X*vec2(31.,40.),2.))*.25; d+=(rough-.42)*.030; float near=9.,sd=0.; for(int i=0;i<uNs;i++){ vec4 s=uS[i]; vec2 q=X-vec2(s.x,max(X.y,s.y+s.z)); float w=s.z*(1.+.5*clamp((X.y-s.y)/.6,0.,1.)); float e=length(q)-w+(rough-.42)*.030; if(e<near){ near=e; sd=s.w; } } float D=min(d,near); if(D>.05){ o=vec4(0); return; }
  float in_=smoothstep(uTx.y,-uTx.y,D),dp=max(0.,-D); float st=dp*30.+vn(vec3(X*vec2(5.,8.),4.))*1.9+(near<d?X.y*26.:0.),ln=pow(.5+.5*cos(st*6.2831853),14.); vec3 c=uC_*exp(-pow(D/.0016,2.))*1.05+mix(uC_,uA_,.5)*exp(-abs(D)/.010)*.16; c+=mix(uA_,uB_,clamp(dp*3.,0.,1.))*in_*(ln*.20*exp(-dp*4.5)+.030*exp(-dp*14.)); float gr=step(.985,h21(floor(X*vec2(230.,230.)))); c+=uC_*gr*in_*exp(-dp*9.)*(.35+.65*sin(uT*2.+h21(floor(X*230.))*40.))*.55;
  float real=smoothstep(-.0005,.004,bl+max(0.,-F.r)*0.); float k=uSee*real; o=vec4(max(c*k,vec3(0)),clamp(in_*.93*k,0.,1.)); }`;

// uF: how far to the edge of a room (below 0 inside one), how far from the middle of a tube, how far along it, how far to anything solid. uId: whose place it is, which tube. uRm: for every room its water, how full it is, whether it is jammed and hurt; then whether somebody points at it, the drowning, the light in it and a number of its own; where its lamp hangs, how far that shines, how long its cord is; and the color of it
export const HULL = ROOM + NOISE + `uniform sampler2D uF,uId,uRm; uniform vec4 uBub,uHit; uniform float uSee_,uPhoto,uTube,uZap[12]; uniform vec3 uRim,uSea; out vec4 o; const float TAU=6.2831853;
vec3 film(vec2 p,float d,float s){ float th=d*62.+1.6*vn(vec3(p*7.,uT*.25+s))+.8*vn(vec3(p*17.,uT*.35)); return .5+.5*cos(TAU*(th+vec3(0.,.33,.67))); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 F=texture(uF,u); float D=F.r,td=F.g,ts=F.b; if(D>.075&&td>uTube*1.6){ o=vec4(0); return; } ivec2 at=ivec2(clamp(u,vec2(0),vec2(.9999))*vec2(textureSize(uId,0))); vec4 I=texelFetch(uId,at,0); int r=int(I.r*255.+.5)-1,t=int(I.g*255.+.5)-1; vec4 Q=texelFetch(uRm,ivec2(max(r,0),0),0),Z=texelFetch(uRm,ivec2(max(r,0),1),0),Y=texelFetch(uRm,ivec2(max(r,0),2),0),T=texelFetch(uRm,ivec2(max(r,0),3),0); float px=uTx.y; vec3 c=vec3(0); float a=0.;
  vec3 sk=pow(texture(uSkin,u).rgb,vec3(2.2)); sk/=max(.12,max(sk.r,max(sk.g,sk.b))*.8+.10); vec3 al=mix(vec3(.9),sk,.35+.35*uPhoto); vec3 warm=mix(uRim,vec3(1.,.70,.42),.35),hot=mix(uRim,vec3(1.,.12,.08),clamp(Q.w*1.2,0.,1.));
  // ---- the tubes: glass, with a ring of brass every so often
  if(td<uTube*1.5&&t>=0){ float x=td/uTube,g=smoothstep(1.+px/uTube,1.-px/uTube,x)*smoothstep(-uTube*.55,-uTube*.05,D),wall=smoothstep(.70,.95,x); vec3 gl=mix(vec3(.35,.85,.95),uSea,.35); vec3 q=gl*(wall*.62+.030+.10*exp(-pow((x-.52)/.10,2.)))+vec3(1.)*exp(-pow((x-.88)/.055,2.))*.50; float rb=abs(fract(ts/.034+.5)-.5)*.034; float rg=smoothstep(.0021+px,.0013,rb); q=mix(q,uRim*(.34+.50*sqrt(max(0.,1.-x*x))),rg); float bb=pow(vn(vec3(ts*60.-uT*2.1,x*3.,float(t)*7.)),9.); q+=vec3(.6,1.,1.)*bb*1.4*(1.-wall); float zp=t<12?uZap[t]:0.; if(zp>0.){ float n=vn(vec3(ts*70.,uT*24.,float(t))),ar=exp(-pow((x-abs(n-.5)*2.)/.13,2.)); q+=mix(vec3(.75,.55,1.),vec3(1.),.35)*(ar*2.6+.25)*zp; } c=q*g; a=g*.72; c+=gl*exp(-max(0.,x-1.)*9.)*.10*(1.-g)*step(0.,D); }
  // ---- the rooms: warm and dry, or full of the sea
  if(D<.0012&&r>=0){ float in_=smoothstep(px*.7,-px*.7,D),e=max(0.,-D),fl=1.-.75*Z.y; fl*=1.-.35*step(.5,Q.z)*step(.35,fract(uT*7.+Z.w*3.)); float wave=sin(p.x*74.+uT*2.3+Z.w*9.)*.0010+sin(p.x*37.-uT*1.5)*.0013+(vn(vec3(p.x*60.,uT*2.,Z.w))-.5)*.0030*clamp(Q.w,0.,1.); float y=p.y-Q.x-wave,wet=smoothstep(-px*.7,px*.7,y)*step(.004,Q.y);
    // a lamp under the ceiling. What it falls on has a color by what is done in there
    vec2 lm=p-Y.xy; float ld=length(lm)/Y.z,cone=exp(-ld*ld*1.5),up=smoothstep(.10,-.30,lm.y/Y.z); vec3 li=mix(warm,T.rgb,.55); vec3 air=al*li*(.010+(.10+.10*Z.z)*cone*(1.-.55*up)+.020*exp(-e*30.))*fl; air+=li*exp(-dot(lm,lm)*52000.)*1.6*fl+li*exp(-length(lm)*62.)*.16*fl; air+=li*smoothstep(.0011+px,.0004,abs(lm.x))*step(lm.y,0.)*step(-Y.w,lm.y)*.22; vec3 sea=mix(vec3(.04,.62,.72),vec3(.02,.20,.70),clamp(y*4.5,0.,1.)); float n1=vn(vec3(p*vec2(38.,52.)+vec2(uT*.5,uT*.3),uT*.45)),n2=vn(vec3(p*vec2(61.,44.)-vec2(uT*.4,0.),uT*.5+7.)),net=pow(1.-abs(n1-n2)*1.9,9.); vec3 w=al*sea*(.15+.40*net*exp(-max(0.,y)*7.)+.10*exp(-e*40.))+sea*.05; w*=1.-.45*Z.y*(.6+.4*sin(uT*1.6+Z.w*6.)); vec3 q=mix(air,w,wet); if(Q.y>.004&&Q.y<.995) q+=vec3(.65,1.,1.)*(exp(-abs(y)/.0011)*1.0+exp(-abs(y)/.0060)*.16);
    // the inside of the hull: a second, thinner line, and light that lies along the wall
    q+=mix(hot,vec3(.3,.8,1.),wet*.55)*(exp(-e/.0100)*.10+exp(-pow((e-.0052)/.0009,2.))*.20)*fl; q+=vec3(1.,.9,.75)*Z.x*(.05+.35*exp(-e/.006)); float door=smoothstep(uTube*.92,uTube*.70,td)*step(td,uTube)*smoothstep(-uTube*1.3,-uTube*.2,D); q+=vec3(.30,.75,.85)*door*.07; c=mix(c,q,in_); a=mix(a,.96,in_); }
  // the outline itself: real, and therefore the brightest line there is
  if(r>=0&&D<.03){ float open=1.-smoothstep(uTube*.95,uTube*.72,td); vec3 lc=mix(hot,vec3(.35,.80,1.),.65*Z.y)+vec3(1.,.9,.7)*Z.x*.6; c+=lc*(exp(-pow(D/.00115,2.))*1.05*mix(.25,1.,open)+exp(-abs(D)/.0060)*.10)*(1.-.45*Z.y); }
  // ---- the bubble: a skin of soap round one room
  if(uBub.w>.004&&r>=0&&D>-.002&&D<.062){ float on=float(r)==uBub.x?1.-smoothstep(.0,1.,uBub.z):float(r)==uBub.y?smoothstep(.0,1.,uBub.z):0.; if(on>.003){ float R=.0205+.0022*sin(p.x*31.+uT*2.1)+.0022*sin(p.y*27.-uT*1.7),hd=length(p-uHit.xy),rip=exp(-pow((hd-uHit.z*.55)/.030,2.))*exp(-uHit.z*3.2); R+=.006*rip; float f=exp(-pow((D-R)/.0021,2.)),fb=smoothstep(R+.002,.0,D)*step(0.,D); vec3 ir=film(p,D,float(r)); float k=uBub.w*on; c+=(mix(vec3(.6,.95,1.),ir,.62)*f*(.80+2.2*rip)+ir*fb*(.045+.55*rip)+vec3(.5,.9,1.)*exp(-abs(D-R)/.012)*.055)*k; a=max(a,fb*.10*k); } }
  o=vec4(max(c,vec3(0))*uSee_,clamp(a*uSee_,0.,1.)); }`;

// the wall behind and around it all: a dark sea with a little light from far above, and the real relief, lit by whatever is there
export const WALL = ROOM + NOISE + LAY + `uniform sampler2D uImg,uF; uniform vec3 uA_,uB_,uC_; uniform vec2 uP,uV; uniform vec4 uWave[6]; uniform vec3 uWc[6]; uniform vec4 uHead; uniform float uPhoto,uDepth,uDay,uFlood; out vec4 o;
vec3 Gl(vec2 u){ return textureLod(uImg,u,3.).rgb*.22+textureLod(uImg,u,4.).rgb*.34+textureLod(uImg,u,5.).rgb*.50+textureLod(uImg,u,6.).rgb*.50+textureLod(uImg,u,7.).rgb*.34; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec3 n=facing(u,k,1.7),N=vec3(dot(n,uA[k]),dot(n,uC[k]),dot(n,uN[k])); Lie g=lie(u); vec3 sk=pow(texture(uSkin,u).rgb,vec3(2.2)); sk/=max(.12,max(sk.r,max(sk.g,sk.b))*.8+.10); vec3 al=mix(vec3(.82),sk,.22+.5*uPhoto); float edge=g.str*exp(-g.d*g.d*1.6e5),h=texture(uSurf,u).r; vec4 F=texture(uF,u); vec3 c=vec3(0);
  // the sea itself goes by: slow clouds of living light, each belonging to its place in it
  { vec2 q=p*.9+uP*.55+h*.12; float a=vn(vec3(q*2.1,uT*.05)),b=vn(vec3(q*4.7+3.,uT*.08)),m=smoothstep(.52,.95,a*.65+b*.42); vec3 cl=mix(uA_,uB_,b)*m; float up=.30+.70*max(0.,-N.y)+.25*max(0.,N.x*.6); c+=al*cl*.085*up+cl*.012+cl*edge*.28;
    vec2 v=p+uP*.35; float ry=vn(vec3((v.x+p.y*.22)*9.,uT*.12,1.))*vn(vec3((v.x-p.y*.10)*21.,uT*.19,7.)),hi=exp(-max(0.,uDepth-.15)*2.2); c+=(al*.7+.3)*mix(uA_,vec3(.5,.9,1.),.4)*pow(ry,1.8)*exp(-(p.y+.5)*2.4)*.30*hi*(.4+1.2*max(0.,-N.y)); c+=al*uA_*(.0035+.004*max(0.,-N.y))+uA_*edge*.020; }
  // rings of light that run over the relief: the sonar, a lamp that takes, a blast
  for(int i=0;i<6;i++){ vec4 w=uWave[i]; if(w.w<=0.) continue; vec2 d=p-w.xy; float r=length(d),x=(r-w.z)/.030; if(abs(x)>4.&&r>w.z) continue; vec2 e=d/max(r,1e-4); float s=max(0.,dot(N,normalize(vec3(-e*1.2,.45)))),f=exp(-x*x),tail=r<w.z?exp(-(w.z-r)*7.)*.30:0.; c+=uWc[i]*w.w*(al*s*s*(f*1.2+tail)+edge*(f*2.6+tail)); }
  // whatever glows lights the wall round it
  vec4 me=textureLod(uImg,u,0.); vec3 b=Gl(u); b/=1.+.5*max(b.r,max(b.g,b.b)); vec3 W=vec3(1.); vec2 e=vec2(.022/uAsp,.022),t=vec2(dot(Gl(u+vec2(e.x,0))-Gl(u-vec2(e.x,0)),W),dot(Gl(u+vec2(0,e.y))-Gl(u-vec2(0,e.y)),W)); float l0=dot(b,W); t/=length(t)+.003+.10*l0; float s=max(0.,dot(N,normalize(vec3(t*1.25,.50)))); c+=al*b*(s*s*.95+.06)*1.35+b*edge*1.25;
  // behind the eye the whole head can be guessed at
  if(uHead.w>0.){ vec2 q=(p-uHead.xy)/uHead.z; float r=length(q*vec2(.62,1.)),m=exp(-r*r*.42),f=fbm(vec3(q*2.3,uT*.06)); c+=(al*.75+.25)*mix(uB_,uA_,f)*m*pow(f,2.2)*.62*uHead.w*(.4+.9*max(0.,dot(N,normalize(vec3(-q,.8))))); }
  c*=uDay; c=c*(1.-clamp(me.a,0.,1.))+me.rgb;
  // she is going down: the color goes out of things, and the dark closes in from outside
  if(uFlood>0.){ float l=dot(c,vec3(.3,.5,.2)),q=length(p*vec2(1./max(1.,uAsp),1.))*1.7; c=mix(c,l*vec3(.30,.62,1.10),uFlood*.62); c*=1.-uFlood*.88*smoothstep(1.02-.85*uFlood,1.45-.75*uFlood,q); }
  o=vec4(c*uK,1); }`;
