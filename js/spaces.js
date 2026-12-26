// Pretend physical spaces, each a distance field: map() gives distance and material, tint() its colour.
// cam/at/fov: where the camera stands. lamp/aim/zoom: the projector.
const LIB = `
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p,float r,float h,float e){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e; return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float disc(vec3 p,float r,float h,float e){ return cyl(p.xzy,r,h,e); }
float ring(vec3 p,float R,float r){ return length(vec2(length(p.xy)-R,p.z))-r; }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float cone(vec3 p,float r0,float r1,float h){ float t=clamp(p.y/h,0.,1.); float a=(r1-r0)/h; float d=(length(p.xz)-mix(r0,r1,t))/sqrt(1.+a*a); return max(d,max(-p.y,p.y-h)); }
vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
float h1(float n){ return fract(sin(n*91.345)*47453.5453); }
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.25+vn(p*4.3+7.)*.125+vn(p*8.7+1.)*.0625; }
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
`;

export const SPACES = [
{ id: 'chapel', name: 'Chapel front', note: 'Columns, gables and a rose window', cam: [.95, -.86, 2.75], at: [-.30, .06, -.3], atTall: [.06, .06, -.3], fov: 2.45, tall: 2.5, lamp: [-.35, -.35, 3.4], aim: [.12, .08, -.3], zoom: 2.75, glsl: `
float arch(vec2 p,float a,float sp){ return p.y>sp?max(length(p-vec2(-a,sp)),length(p-vec2(a,sp)))-2.*a:abs(p.x)-a; }
float slab(float d,float z,float h){ vec2 q=vec2(d,abs(z)-h); return min(max(q.x,q.y),0.)+length(max(q,0.)); }
float tower(vec3 p,float top){ p.xz=abs(p.xz); float r=.098+.012*step(p.y,.18)+.012*step(p.y,-.45); float o=max(max(p.x,p.z),(p.x+p.z)*.7071)-r; float b=max(o,p.y-top);
  float k=max(o-.022,min(min(abs(p.y-top)-.022,abs(p.y-.18)-.02),abs(p.y+.45)-.024)); float c=max(max(max(p.x,p.z),(p.x+p.z)*.7071)*.93+(p.y-top-.36)*.36,top-p.y)*.9; float f=length((p-vec3(0,top+.37,0))*vec3(1,.8,1))-.032; return min(min(b,k),min(c,f)); }
vec2 map(vec3 p){ float f=p.y+1.02; vec2 r=vec2(f,0.); vec3 q=p-vec3(0,0,-.35); float ax=abs(q.x);
  float g=max(ax-.62,(q.y-.98+ax*.72)*.81); float w=slab(g,q.z,.16);
  vec2 c=q.xy-vec2(0,.30); float R=length(c); w=max(w,-slab(R-.275,q.z-.16,.07)); float d=arch(q.xy,.15,-.58); w=max(w,-slab(d,q.z-.16,.12));
  w=min(w,slab(abs((q.y-.98+ax*.72)*.81+.035)-.02,q.z-.17,.03)+step(.6,ax)*.05); w=min(w,slab(abs(length(q.xy-vec2(0,.80))-.062)-.012,q.z-.165,.014)); if(w<r.x) r=vec2(w,6.);
  float rg=min(length(vec2(R-.335,q.z-.165))-.036,length(vec2(R-.285,q.z-.15))-.018); if(rg<r.x) r=vec2(rg,7.);
  float an=atan(c.y,c.x),k=6.28318/12.; float am=mod(an+k*.5,k)-k*.5; vec2 e=R*vec2(cos(am),sin(am)); float t=min(min(abs(length(e-vec2(.215,0))-.04)-.007,abs(R-.085)-.008),max(abs(e.y)-.005,max(R-.17,.09-R))); t=slab(t,q.z-.10,.018); if(t<r.x) r=vec2(t,8.);
  float m=slab(abs(d-.028)-.022,q.z-.18,.04); float og=(q.y+.13+ax*1.75-.05*sin(ax*14.))*.5; m=min(m,slab(max(abs(og)-.018,q.y*-1.-.52),q.z-.19,.03)); m=min(m,length((q-vec3(0,-.12,.2))*vec3(1,.8,1))-.03); if(m<r.x) r=vec2(m,9.);
  vec3 a=p; a.x=abs(a.x)-.72; a.z+=.22; float o=min(tower(a,p.x>0.?.86:.72),1e3); a=vec3(abs(p.x)-.30,p.y+.42,p.z+.15); o=min(o,max(max(abs(a.x),abs(a.z))-.022,abs(a.y)-.14)); o=min(o,max(max(abs(a.x),abs(a.z))+(a.y-.24)*.22,.13-a.y)); if(o<r.x) r=vec2(o,10.);
  vec3 s=p-vec3(1.55,-.2,-.62); float v=slab(max(abs(s.x)-.76,abs(s.y)-.82),s.z,.14); float wa=arch(s.xy+vec2(.18,0),.16,-.05); v=max(v,-slab(max(wa,-s.y-.6),s.z-.14,.07)); v=min(v,slab(max(abs(wa-.022)-.016,-s.y-.62),s.z-.15,.025)); v=min(v,slab(abs(s.y-.66)-.03,s.z-.15,.035)+step(.76,abs(s.x))); if(v<r.x) r=vec2(v,6.);
  return r; }
vec3 tint(float m,vec3 P,vec3 N){ vec3 b=vec3(P.x*7.,P.y*11.,P.z*7.); b.x+=.5*step(.5,fract(b.y*.5)); vec2 br=vec2(abs(N.x)>.7?b.z:b.x,b.y); vec2 fb2=fract(br); float mo=smoothstep(.0,.05,fb2.x)*smoothstep(.0,.07,fb2.y); vec2 ib=floor(br); float rn=fract(sin(dot(ib,vec2(12.9,78.2)))*43758.5);
  vec3 al=vec3(.66,.63,.60)*(.82+.3*rn); if(m<9.5&&m>6.5) al=vec3(.80,.78,.75); else al*=mix(.72,1.,mo); if(m==0.) al=vec3(.16,.17,.18); if(m==8.) al=vec3(.62,.60,.62);
  float rr=length(P.xy-vec2(0,.30)); if(m==6.&&rr<.275&&P.z<-.2) al=vec3(.38,.10,.22); return al; }` },

{ id: 'mantel', name: 'Mantelpiece', note: 'One long ledge, a clock, candlesticks', cam: [.62, .30, 3.25], at: [-.12, -.20, -.3], atTall: [.02, -.18, -.3], fov: 2.75, tall: 2.35, lamp: [-.62, .20, 3.3], aim: [0, -.18, -.3], zoom: 2.5, glsl: `
float stick(vec3 p,float h){ float d=cone(p,.085,.05,.03); d=min(d,length((p-vec3(0,.05,0))*vec3(1,1.4,1))-.042); d=min(d,cyl(p-vec3(0,h*.5,0),.014,h*.5,.004)); d=min(d,length((p-vec3(0,h*.45,0))*vec3(1,1.2,1))-.032); d=min(d,length((p-vec3(0,h*.72,0))*vec3(1,2.2,1))-.03); return min(d,cone(p-vec3(0,h-.03,0),.028,.058,.045)); }
vec2 map(vec3 p){
  vec2 r=vec2(min(p.z+.66,p.y+1.10),0.); r.y=p.z+.66<p.y+1.10?0.:1.;
  r=U(r,vec2(box(p-vec3(0,.35,-.66),vec3(1.16,1.75,.09),.004),2.));
  float s=box(p-vec3(0,-.58,-.45),vec3(1.0,.52,.14),.008); s=max(s,-box(p-vec3(0,-.72,-.30),vec3(.55,.48,.38),.012)); 
  float k=box(p-vec3(0,-.72,-.32),vec3(.60,.53,.035),.012); s=min(s,max(k,-box(p-vec3(0,-.72,-.32),vec3(.55,.48,.2),.012)));
  vec3 q=vec3(abs(p.x)-.83,p.y+.60,p.z+.295); float pl=box(q,vec3(.095,.44,.045),.008); pl=max(pl,-(length(vec2(abs(mod(q.x+.0225,.045)-.0225),q.z-.05))-.013)*max(1.,0.)); pl=min(pl,box(q-vec3(0,.43,.01),vec3(.12,.028,.06),.008)); pl=min(pl,box(q+vec3(0,.43,-.01),vec3(.125,.055,.062),.008)); s=min(s,pl);
  s=min(s,ring(p-vec3(0,-.13,-.305),.045,.014)); s=min(s,length((p-vec3(0,-.13,-.305))*vec3(1,1,1.5))-.022);
  s=min(s,box(p-vec3(0,-.022,-.33),vec3(1.24,.030,.27),.010)); s=min(s,box(p-vec3(0,-.072,-.36),vec3(1.15,.022,.23),.012)); r=U(r,vec2(s,3.));
  r=U(r,vec2(box(p-vec3(0,-1.07,-.05),vec3(1.18,.045,.42),.008),4.));
  float lg=cap(p,vec3(-.30,-.98,-.42),vec3(.32,-.96,-.36),.052); lg=min(lg,cap(p,vec3(-.24,-.97,-.28),vec3(.27,-.99,-.27),.046)); lg=min(lg,cap(p,vec3(-.22,-.90,-.36),vec3(.20,-.86,-.30),.05)); r=U(r,vec2(lg,5.));
  vec3 c=p-vec3(0,.52,-.53); float R=length(c.xy); float ck=disc(c,.285,.04,.012); ck=max(ck,-disc(c-vec3(0,0,.05),.245,.03,.004)); ck=min(ck,ring(c-vec3(0,0,.035),.268,.026)); r=U(r,vec2(ck,6.));
  float a=atan(c.y,c.x),kk=6.28318/12.,am=mod(a+kk*.5,kk)-kk*.5; vec2 e=R*vec2(cos(am),sin(am)); float mk=box(vec3(e-vec2(.205,0),c.z-.028),vec3(.022,.006,.008),.002); vec2 h=rot(c.xy,-.6); mk=min(mk,box(vec3(h-vec2(.06,0),c.z-.036),vec3(.075,.007,.004),.002)); h=rot(c.xy,-2.35); mk=min(mk,box(vec3(h-vec2(.085,0),c.z-.044),vec3(.105,.005,.004),.002)); mk=min(mk,disc(c-vec3(0,0,.04),.017,.012,.003)); r=U(r,vec2(mk,7.));
  float cs=min(stick(p-vec3(-1.02,.008,-.27),.40),stick(p-vec3(1.03,.008,-.28),.27)); r=U(r,vec2(cs,8.));
  float cd=min(cyl(p-vec3(-1.02,.505,-.27),.030,.105,.006),cyl(p-vec3(1.03,.345,-.28),.030,.065,.006)); r=U(r,vec2(cd,9.));
  vec3 b=p-vec3(-.60,.048,-.28); b.xz=rot(b.xz,.12); float bk=box(b,vec3(.20,.040,.135),.006); r=U(r,vec2(bk,10.)); b=p-vec3(-.58,.118,-.28); b.xz=rot(b.xz,-.10); r=U(r,vec2(box(b,vec3(.17,.030,.12),.006),11.)); b=p-vec3(-.61,.182,-.27); b.xz=rot(b.xz,.2); r=U(r,vec2(box(b,vec3(.145,.034,.105),.006),12.));
  b=p-vec3(-.60,.27,-.27); r=U(r,vec2(max(length(b*vec3(1,1.15,1))-.062,-b.y-.05),13.));
  vec3 v=p-vec3(.60,.16,-.28); float vs=length(v*vec3(1,.92,1))-.135; vs=smin(vs,cyl(v-vec3(0,.17,0),.032,.07,.01),.07); vs=smin(vs,length(vec2(length(v.xz)-.045,v.y-.245))-.012,.03); vs=max(vs,-v.y-.148); r=U(r,vec2(vs,14.));
  return r; }
vec3 tint(float m,vec3 P,vec3 N){
  if(m==0.||m==2.){ vec2 q=P.xy*vec2(5.2,3.9); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; float d=abs(length(f*vec2(1.,.8))-.22+.05*sin(atan(f.y,f.x)*6.)); float o=smoothstep(.035,.0,d)+smoothstep(.07,.04,length(f)); vec3 c=mix(vec3(.56,.62,.60),vec3(.72,.76,.70),o*.7); return c*(.94+.06*vn(P.xy*40.)); }
  if(m==1.) return mix(vec3(.30,.20,.13),vec3(.40,.27,.17),fb(P.xz*vec2(3.,30.)));
  if(m==3.){ if(abs(P.x)<.56&&P.y<-.24&&P.z<-.34){ vec2 q=vec2(P.x*9.,P.y*16.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); float g=smoothstep(.0,.06,f.x)*smoothstep(.0,.1,f.y); return mix(vec3(.20,.17,.16),vec3(.33,.17,.13)*(.7+.6*h2(floor(q))),g); } return vec3(.84,.82,.78)*(.93+.1*fb(P.xy*6.+P.z*4.)); }
  if(m==4.) return vec3(.42,.43,.46)*(.8+.35*fb(P.xz*9.)); if(m==5.) return mix(vec3(.25,.17,.11),vec3(.45,.33,.22),fb(vec2(P.x*4.,P.y*40.))); 
  if(m==6.) return length(P.xy-vec2(0,.52))<.246?vec3(.88,.86,.79):vec3(.50,.36,.18); if(m==7.) return vec3(.07,.06,.06); if(m==8.) return vec3(.70,.54,.26); if(m==9.) return vec3(.90,.87,.79);
  if(m<13.){ vec3 c=m==10.?vec3(.36,.14,.13):m==11.?vec3(.20,.29,.36):vec3(.66,.58,.40); return c; } if(m==13.) return vec3(.80,.74,.66); return mix(vec3(.50,.66,.70),vec3(.80,.84,.82),smoothstep(.35,.65,fb(P.xy*vec2(9.,14.)))); }` },

{ id: 'bookcase', name: 'Bookcase', note: 'Shelves full of uneven books', cam: [-.55, .28, 3.35], at: [.10, .0, -.3], atTall: [0, .0, -.3], fov: 2.75, tall: 2.3, lamp: [.62, .10, 3.4], aim: [0, 0, -.3], zoom: 2.55, glsl: `
float books(vec3 p,float seed,float span,out float id){ float w=.074,c=floor(p.x/w),best=1e3; id=0.;
  for(int i=-1;i<=1;i++){ float k=c+float(i),n=k*3.17+seed*17.3,a=h1(n),b=h1(n+5.1),g=h1(floor((k+seed*3.)/4.)*7.7+seed*2.1); if(abs((k+.5)*w)>span) continue;
    if(g>.80) continue; float hh=.135+.095*a*a+.03*b, dz=.105+.028*h1(n+9.); vec3 q=p-vec3((k+.5)*w,hh,-.02+dz*.25); if(g>.62&&g<.7) q.xy=rot(q.xy,.14); float d=box(q,vec3(w*.5-.004,hh,dz),.007); if(d<best){ best=d; id=fract(a*7.3+b*3.1); } }
  return best; }
vec2 map(vec3 p){ vec2 r=vec2(min(p.z+.72,p.y+1.14),0.); r.y=p.z+.72<p.y+1.14?0.:1.;
  float f=box(p-vec3(0,.0,-.62),vec3(1.42,1.08,.03),.004); vec3 q=p-vec3(0,0,-.42); f=min(f,box(vec3(abs(q.x)-1.42,q.y,q.z),vec3(.035,1.12,.21),.006)); f=min(f,box(vec3(abs(q.x)-.475,q.y,q.z),vec3(.022,1.06,.19),.004));
  f=min(f,box(p-vec3(0,1.10,-.41),vec3(1.48,.032,.24),.010)); f=min(f,box(p-vec3(0,-1.09,-.42),vec3(1.44,.05,.21),.006));
  float y=clamp(floor(p.y/.52+.5),-2.,2.)*.52; for(int i=-1;i<=1;i++){ float yy=clamp(y+float(i)*.52,-1.04,1.04); f=min(f,box(p-vec3(0,yy,-.42),vec3(1.40,.019,.20),.004)); } r=U(r,vec2(f,2.));
  float row=floor((p.y+1.04)/.52),bay=floor((p.x+1.425)/.95); 
  for(int j=0;j<=1;j++){ float rw=clamp(row-float(j),0.,3.),by=clamp(bay,0.,2.); vec3 b=p-vec3(-.95+by*.95,-1.02+rw*.52,-.40); bool globe=by==1.&&rw==2.,vase=by==0.&&rw==0.,bx=by==2.&&rw==1.;
    float id; if(globe){ vec3 g=b-vec3(0,.245,.03); float d=length(g)-.165; r=U(r,vec2(d,5.)); vec3 t=g; t.xy=rot(t.xy,.41); d=ring(t,.197,.010); d=min(d,cap(g,vec3(0,-.20,0),vec3(0,-.235,0),.018)); d=min(d,cone(g+vec3(0,.246,0),.10,.03,.03)); r=U(r,vec2(d,6.)); float bk=books(b+vec3(.0),rw*3.+by+1.,.42,id); bk=max(bk,.225-abs(b.x)); r=U(r,vec2(bk,10.+id)); }
    else if(bx){ float d=box(b-vec3(-.12,.10,.02),vec3(.24,.10,.14),.01); r=U(r,vec2(d,7.)); d=box(b-vec3(-.12,.215,.02),vec3(.25,.018,.15),.006); r=U(r,vec2(d,7.)); d=cone(b-vec3(.30,0.,.02),.075,.095,.17); d=max(d,-cone(b-vec3(.30,.02,.02),.065,.085,.17)); r=U(r,vec2(d,8.)); }
    else if(vase){ float bk=books(b,rw*3.+by+1.,.42,id); bk=max(bk,-(b.x+.12)); r=U(r,vec2(bk,10.+id)); vec3 v=b-vec3(-.28,.13,.02); float d=smin(length(v*vec3(1,1.1,1))-.115,cyl(v-vec3(0,.16,0),.034,.09,.01),.06); r=U(r,vec2(d,8.)); }
    else { float bk=books(b,rw*3.+by+1.,.43,id); r=U(r,vec2(bk,10.+id)); } }
  return r; }
vec3 tint(float m,vec3 P,vec3 N){ if(m==0.) return vec3(.66,.63,.58)*(.95+.07*fb(P.xy*5.)); if(m==1.) return vec3(.32,.22,.15); if(m==2.) return mix(vec3(.50,.34,.21),vec3(.66,.48,.31),fb(abs(N.y)>.6?P.xz*vec2(2.,26.):P.yx*vec2(2.,26.)));
  if(m==5.) return mix(vec3(.36,.55,.66),vec3(.78,.70,.48),smoothstep(.48,.54,fb(P.xy*7.+P.z*5.))); if(m==6.) return vec3(.72,.56,.28); if(m==7.) return vec3(.62,.50,.36)*(.85+.2*step(.5,fract(P.x*14.))); if(m==8.) return vec3(.80,.78,.72);
  float k=m-10.; vec3 c=k<.18?vec3(.52,.16,.14):k<.36?vec3(.18,.30,.38):k<.52?vec3(.24,.38,.27):k<.68?vec3(.74,.62,.40):k<.84?vec3(.78,.75,.69):vec3(.36,.24,.34); if(N.y>.7) return vec3(.86,.82,.72); float yy=fract((P.y+1.02)/.52)*.52; float bd=smoothstep(.006,.003,abs(yy-.05))+smoothstep(.006,.003,abs(yy-.24)); return mix(c,vec3(.80,.66,.36),bd*.75); }` },

{ id: 'corner', name: 'Room corner', note: 'Two walls that meet, a door, frames, a cabinet', corner: true, cam: [.34, .04, 3.05], at: [-.02, -.02, -1.0], atTall: [-.02, -.02, -1.0], fov: 2.55, tall: 2.2, lamp: [-.42, -.10, 3.2], aim: [.0, .0, -1.1], zoom: 2.42, glsl: `
// each wall has its own frame: how far along from where they meet, how high, how far out
const vec2 A=vec2(-.7547,.6561),B=vec2(.6561,.7547),F0=vec2(-.08,-1.30);
vec3 onA(vec3 p){ vec2 q=p.xz-F0; return vec3(dot(q,A),p.y,dot(q,B)); }
vec3 onB(vec3 p){ vec2 q=p.xz-F0; return vec3(dot(q,B),p.y,dot(q,A)); }
float frame(vec3 q,vec2 h,float w,float t){ float o=box(q,vec3(h+w,t),.006); return max(o,-box(q-vec3(0,0,t),vec3(h,t*1.25),.004)); }
vec2 map(vec3 p){ vec3 a=onA(p),b=onB(p); float up=1.20,dn=-1.26;
  vec2 r=vec2(min(a.z,b.z),a.z<b.z?0.:1.); r=U(r,vec2(up-p.y,2.)); r=U(r,vec2(p.y-dn,3.));
  // a moulding along the ceiling and a board along the floor, on both walls
  float e=min(max(a.z,0.),1e3),f=max(b.z,0.),k=min(e,f); r=U(r,vec2(max(max(k-.050,up-.085-p.y),k*.8+(up-.105-p.y)*.9-.02),4.)); r=U(r,vec2(max(k-.022,p.y-dn-.15),4.));
  // left: a wide picture, a round mirror, and a cabinet standing on the floor with a lamp and books on it
  vec3 q=a-vec3(1.36,.34,.03); r=U(r,vec2(frame(q,vec2(.42,.30),.055,.030),5.)); r=U(r,vec2(box(q,vec3(.42,.30,.012),.002),6.));
  q=a-vec3(.46,.40,.03); r=U(r,vec2(ring(q,.175,.026),5.)); r=U(r,vec2(disc(q,.17,.010,.003),7.));
  q=a-vec3(1.36,-.86,.19); float c=box(q,vec3(.66,.40,.18),.010); vec3 d=vec3(abs(q.x)-.325,q.y,q.z-.18); c=max(c,-max(box(d,vec3(.295,.335,.014),.004),-box(d,vec3(.255,.295,.03),.004))); c=min(c,length(vec3(abs(q.x)-.06,q.y-.06,q.z-.195))-.018); r=U(r,vec2(c,8.)); r=U(r,vec2(box(q-vec3(0,.415,.01),vec3(.70,.018,.20),.006),8.));
  q=a-vec3(1.84,-.43,.17); float l=min(cone(q,.075,.05,.03),cyl(q-vec3(0,.14,0),.013,.14,.003)); r=U(r,vec2(l,9.)); r=U(r,vec2(abs(cone(q-vec3(0,.22,0),.135,.085,.18))-.004,10.));
  q=a-vec3(1.02,-.33,.15); r=U(r,vec2(min(box(q-vec3(-.10,0,0),vec3(.026,.105,.08),.004),min(box(q-vec3(-.04,-.012,0),vec3(.028,.093,.075),.004),box(q-vec3(.025,.008,0),vec3(.032,.113,.082),.004))),11.));
  // right: a panelled door in its casing, and a shelf beyond it
  q=b-vec3(.98,-.285,.0); float dr=box(q,vec3(.385,.975,.022),.003); vec3 z=vec3(abs(q.x)-.175,q.y,q.z-.022); float pn=min(box(z-vec3(0,.60,0),vec3(.125,.27,.012),.003),min(box(z-vec3(0,-.02,0),vec3(.125,.27,.012),.003),box(z-vec3(0,-.62,0),vec3(.125,.23,.012),.003))); dr=max(dr,-pn); r=U(r,vec2(dr,12.));
  float cs=max(box(q-vec3(0,.03,.0),vec3(.475,1.035,.042),.006),-box(q-vec3(0,-.03,0),vec3(.392,1.010,.09),.002)); r=U(r,vec2(cs,4.)); r=U(r,vec2(length((q-vec3(.32,-.05,.055)))-.030,13.));
  q=b-vec3(1.92,-.02,.11); r=U(r,vec2(box(q,vec3(.34,.018,.11),.004),8.)); r=U(r,vec2(length((q-vec3(.14,.115,0))*vec3(1,1,1))-.098,14.)); r=U(r,vec2(max(cyl(q-vec3(-.14,.13,0),.060,.112,.01),-cyl(q-vec3(-.14,.20,0),.045,.10,.01)),15.)); r=U(r,vec2(cap(q,vec3(-.14,.22,0),vec3(-.20,.46,.03),.010),16.)); r=U(r,vec2(cap(q,vec3(-.14,.22,0),vec3(-.06,.50,-.02),.009),16.));
  return r; }
vec3 tint(float m,vec3 P,vec3 N){ vec3 a=onA(P),b=onB(P);
  if(m==0.||m==1.) return vec3(.70,.69,.66)*(.95+.07*fb(vec2(m<.5?a.x:b.x+7.,P.y)*5.)); if(m==2.) return vec3(.80,.80,.79); if(m==3.){ float s=P.x*.7071+P.z*.7071; return vec3(.36,.24,.15)*(.72+.4*h1(floor(s*9.)))*(.9+.2*fb(vec2(s*60.,P.x*3.))); }
  if(m==4.) return vec3(.86,.85,.83); if(m==5.) return vec3(.42,.28,.13); if(m==6.){ vec2 q=a.xy-vec2(1.36,.34); float h=q.y+.05*sin(q.x*9.)+.03*sin(q.x*21.); vec3 s=mix(vec3(.75,.55,.38),vec3(.32,.42,.52),smoothstep(-.05,.28,q.y)); return h<-.06?mix(vec3(.13,.19,.17),vec3(.26,.31,.20),fb(q*16.)):s; }
  if(m==7.) return vec3(.55,.60,.63); if(m==8.) return vec3(.46,.33,.22)*(.85+.25*fb(vec2(P.x*4.,P.y*40.))); if(m==9.) return vec3(.55,.45,.25); if(m==10.) return vec3(.82,.76,.62); if(m==11.) return .25+.5*fract(vec3(.9,.35,.6)*floor(a.x*17.)*.37); if(m==12.) return vec3(.80,.80,.78); if(m==13.) return vec3(.65,.52,.28); if(m==14.) return vec3(.66,.34,.22); if(m==15.) return vec3(.32,.42,.46); return vec3(.25,.36,.18); }` },

{ id: 'bay', name: 'Bay window', note: 'Five walls that turn four times, under one ceiling', corner: true, cam: [.34, -.04, .42], at: [-.04, .70, -2.8], atTall: [-.04, .70, -2.8], fov: 2.0, tall: 1.75, lamp: [-.42, -.22, .55], aim: [-.02, .72, -2.8], zoom: 2.05, glsl: `
// the room from above: the wall with the doorway, a narrow return, then the three sides of the bay, and round behind the camera
const vec2 V[8]=vec2[8](vec2(-2.519,-1.110),vec2(-.800,-3.060),vec2(-.622,-2.903),vec2(.402,-2.967),vec2(1.444,-2.048),vec2(1.583,.148),vec2(1.583,1.60),vec2(-2.519,1.60));
const float UP=1.35,DN=-1.69;
// how far into the room, how far along the nearest wall, and which wall that is
vec3 plan(vec2 p){ float d=1e9,s=1.; vec2 at=vec2(0); for(int i=0;i<8;i++){ vec2 a=V[i],e=V[(i+1)%8]-a,w=p-a; float l=length(e),t=dot(w,e)/l; vec2 b=w-e/l*clamp(t,0.,l); float q=dot(b,b); if(q<d){ d=q; at=vec2(t,float(i)); } bvec3 c=bvec3(p.y>=a.y,p.y<V[(i+1)%8].y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) s=-s; } return vec3(-s*sqrt(d),at); }
vec3 on(vec3 p,int i){ vec2 a=V[i],e=normalize(V[i+1]-a),w=p.xz-a; return vec3(dot(w,e),p.y,dot(w,vec2(-e.y,e.x))); }
// a sash window: the casing with its corner blocks, the two sashes and the glass. h: half its opening
vec2 sash(vec3 q,vec2 h){ vec2 r=vec2(max(box(q,vec3(h+.095,.030),.004),-box(q,vec3(h,.09),.002)),4.); vec3 k=vec3(abs(q.x)-h.x-.047,q.y-h.y-.047,q.z); r=U(r,vec2(box(k,vec3(.055,.055,.040),.004),4.)); r=U(r,vec2(ring(k-vec3(0,0,.040),.030,.008),4.));
  r=U(r,vec2(box(q-vec3(0,-h.y-.02,.03),vec3(h.x+.13,.018,.055),.004),4.)); float f=max(box(q,vec3(h,.016),.002),-box(vec3(q.x,abs(q.y)-h.y*.5,q.z),vec3(h.x-.035,h.y*.5-.030,.09),.002)); f=min(f,box(q-vec3(0,h.y*.62,.006),vec3(h.x,.009,.008),.001)); f=min(f,box(vec3(abs(q.x)-h.x*.68,q.y-h.y*.5,q.z-.006),vec3(.009,h.y*.5,.008),.001)); r=U(r,vec2(f,4.)); return U(r,vec2(box(q,vec3(h,.004),.001),5.)); }
float star(vec2 p,float r){ const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-k1.x,k1.y); p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=r; vec2 ba=.45*vec2(-k1.y,k1.x)-vec2(0,1); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r); return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y); }
vec2 map(vec3 p){ vec3 w=plan(p.xz); vec2 r=vec2(w.x,20.+w.z); r=U(r,vec2(UP-p.y,2.)); r=U(r,vec2(p.y-DN,3.));
  vec3 q=on(p,2)-vec3(.505,-.10,0); if(abs(q.z)<.4) r=U(r,sash(q,vec2(.265,.78))); q=on(p,3)-vec3(.715,-.05,0); if(abs(q.z)<.4) r=U(r,sash(q,vec2(.475,.74))); q=on(p,4)-vec3(.62,-.10,0); if(abs(q.z)<.4) r=U(r,sash(q,vec2(.265,.78)));
  // the doorway, dark behind, and a clock cut from a tree trunk beside it
  q=on(p,0)-vec3(1.52,-.70,0); r=U(r,vec2(max(box(q,vec3(.655,1.255,.030),.004),-box(q-vec3(0,-.02,0),vec3(.560,1.180,.09),.002)),4.)); r=U(r,vec2(box(q,vec3(.560,1.17,.004),.001),6.));
  q=on(p,0)-vec3(2.395,-.03,.05); r=U(r,vec2(cyl(q*vec3(1,1,1.1),.062+.008*sin(q.y*26.+1.),.17,.012),7.)); r=U(r,vec2(disc(q-vec3(.004,.095,.056),.042,.006,.002),8.));
  // the lamp under the ceiling
  q=p-vec3(-.86,UP,-1.62); r=U(r,vec2(cyl(q+vec3(0,.030,0),.150,.030,.018),9.)); for(int i=0;i<3;i++){ float a=2.0944*float(i)+.5; vec3 c=q-vec3(cos(a)*.165,-.21-.035*float(i),sin(a)*.165); c.xz=rot(c.xz,a); float g=max(length(c*vec3(1,.92,1))-.100,box(c-vec3(0,.02,0),vec3(.082,.100,.082),.020)); r=U(r,vec2(g,10.)); r=U(r,vec2(cap(q,vec3(cos(a)*.10,-.05,sin(a)*.10),vec3(cos(a)*.165,-.13,sin(a)*.165),.010),9.)); }
  // the tree, its star and a few balls
  q=p-vec3(.50,.74,-2.36); float y=-q.y; if(length(q.xz)<.95&&y>-.4){ float a=atan(q.z,q.x),l=length(q.xz),R=.02+.300*y,b=fract(y*4.6); float t=l-R*(.78+.30*b)-.050*(vn(vec2(a*7.,y*17.))-.4)*smoothstep(0.,.5,y); r=U(r,vec2(max(t*.55,max(-y,y-2.2)),11.)); r=U(r,vec2(max(star((q-vec3(0,.085,.02)).xy,.105),abs(q.z-.02)-.014)*.8,12.));
    for(int i=0;i<11;i++){ float f=float(i),h=.30+.135*f,n=2.4*f+.3; if(sin(n)<-.2) n=-n; vec3 c=q-vec3(cos(n)*(.03+.300*h),-h,sin(n)*(.03+.300*h)); r=U(r,vec2(length(c)-.040,13.+mod(f,3.))); } }
  return r; }
vec3 tint(float m,vec3 P,vec3 N){
  if(m>=20.) return vec3(.80,.71,.57)*(.95+.07*fb(vec2(P.x+P.z,P.y)*6.)); if(m==2.) return vec3(.84,.83,.81)*(.93+.10*fb(P.xz*13.)); if(m==3.) return vec3(.36,.24,.15); if(m==4.) return vec3(.87,.86,.84); if(m==5.) return vec3(.012,.014,.020); if(m==6.) return vec3(.014,.012,.010);
  if(m==7.) return vec3(.78,.76,.71)*(.8+.3*fb(vec2(P.x*30.,P.y*6.))); if(m==8.) return vec3(.86,.85,.82); if(m==9.) return vec3(.55,.40,.16); if(m==10.) return vec3(.86,.85,.82)*(.86+.2*fb(vec2(P.x*9.,P.y*22.))); if(m==11.) return vec3(.10,.23,.12)*(.6+.9*fb(P.xy*22.)); if(m==12.) return vec3(.80,.58,.34); if(m==13.) return vec3(.62,.14,.18); if(m==14.) return vec3(.72,.52,.20); return vec3(.20,.42,.52); }` },
{ id: 'hall', name: 'Hall', note: 'Three walls, a ceiling and a floor', corner: true, cam: [.30, .08, 1.45], at: [-.03, .03, -3.2], atTall: [-.03, .03, -3.2], fov: 1.95, tall: 1.7, lamp: [-.36, -.10, 1.55], aim: [.0, .04, -3.2], zoom: 2.0, glsl: `
float arch(vec2 p,float a,float s){ return p.y>s?length(p-vec2(0,s))-a:abs(p.x)-a; }
float frame(vec3 q,vec2 h,float w,float d){ return max(box(q,vec3(h,d),.006),-box(q,vec3(h-w,.2),.004)); }
vec2 map(vec3 p){ vec2 r=vec2(p.z+3.2,20.); r=U(r,vec2(1.9-p.x,21.)); r=U(r,vec2(p.x+1.9,22.)); r=U(r,vec2(1.35-p.y,2.)); r=U(r,vec2(p.y+1.25,3.));
  float w=min(1.9-abs(p.x),p.z+3.2); r=U(r,vec2(max(w-.022,p.y+1.12),4.));
  // an arched doorway at the end, dark behind
  vec3 q=p-vec3(-.10,-1.25,-3.2); float a=arch(q.xy,.50,1.42); r=U(r,vec2(max(max(abs(a-.055)-.055,-q.y),abs(q.z)-.045),4.)); r=U(r,vec2(max(max(a,-q.y),abs(q.z)-.004),6.)); r=U(r,vec2(max(box(q-vec3(0,1.98,.0),vec3(.075,.10,.075),.008),-1.),4.));
  // pictures on the left, a round mirror and a shelf on the right
  q=vec3(p.z+1.05,p.y-.22,p.x+1.9); r=U(r,vec2(frame(q,vec2(.34,.46),.045,.028),7.)); r=U(r,vec2(box(q,vec3(.30,.42,.010),.002),8.)); q=vec3(p.z+2.25,p.y-.22,p.x+1.9); r=U(r,vec2(frame(q,vec2(.34,.46),.045,.028),7.)); r=U(r,vec2(box(q,vec3(.30,.42,.010),.002),9.));
  q=vec3(p.z+2.10,p.y-.40,1.9-p.x); r=U(r,vec2(ring(q-vec3(0,0,.02),.36,.030),10.)); r=U(r,vec2(disc(q,.35,.008,.002),11.)); q=vec3(p.z+2.05,p.y+.36,1.9-p.x); r=U(r,vec2(box(q-vec3(0,0,.11),vec3(.62,.022,.11),.004),12.)); for(int i=0;i<6;i++){ float f=float(i),h=.10+.045*h1(f+2.); r=U(r,vec2(box(q-vec3(-.46+.075*f,.022+h,.095),vec3(.030,h,.075),.004),13.+mod(f,3.))); } r=U(r,vec2(length((q-vec3(.36,.125,.11))*vec3(1,.9,1))-.095,16.));
  // a lamp on a cord
  q=p-vec3(.32,1.35,-1.75); r=U(r,vec2(cap(q,vec3(0),vec3(0,-.42,0),.008),10.)); r=U(r,vec2(cyl(q+vec3(0,.012,0),.060,.012,.004),10.)); { vec3 c=q+vec3(0,.56,0); float g=max(abs(length(c*vec3(1,1.15,1))-.215)-.006,-c.y-.02); r=U(r,vec2(g*.8,17.)); r=U(r,vec2(length(c-vec3(0,.02,0))-.055,18.)); }
  // a stool and a pot with a plant, on the floor
  q=p-vec3(.98,-1.25,-2.05); r=U(r,vec2(cyl(q-vec3(0,.19,0),.27,.19,.06),19.)); q=p-vec3(-1.42,-1.25,-2.72); r=U(r,vec2(cone(q,.125,.175,.32),16.)); for(int i=0;i<7;i++){ float f=float(i),g=f*2.4+.3,l=.52+.26*h1(f); vec3 e=vec3(cos(g)*.24,l,sin(g)*.20); r=U(r,vec2(max(cap(q-vec3(0,.28,0),vec3(0),e,.030+.022*sin(3.14*clamp((q.y-.28)/l,0.,1.))),-1.)*.9,1.)); }
  return r; }
vec3 tint(float m,vec3 P,vec3 N){ if(m>=20.) return vec3(.74,.76,.72)*(.95+.07*fb(vec2(P.x+P.z,P.y)*6.)); if(m==1.) return vec3(.16,.34,.17)*(.7+.5*fb(P.xy*20.)); if(m==2.) return vec3(.86,.85,.83)*(.95+.06*fb(P.xz*9.)); if(m==3.){ float b=floor(P.x/.135),e=fract(P.x/.135); vec3 c=mix(vec3(.44,.30,.18),vec3(.56,.40,.25),h1(b+3.))*(.82+.34*fb(vec2(P.x*30.,P.z*2.+b*7.))); return c*mix(.55,1.,smoothstep(.0,.05,e)*smoothstep(1.,.95,e)); }
  if(m==4.) return vec3(.88,.87,.85); if(m==6.) return vec3(.014,.013,.012); if(m==7.) return vec3(.30,.19,.10); if(m==8.) return mix(vec3(.16,.28,.40),vec3(.76,.56,.36),smoothstep(-.1,.2,P.y-.2+.1*sin(P.z*7.))); if(m==9.) return mix(vec3(.62,.22,.16),vec3(.86,.74,.52),smoothstep(.12,.10,length(vec2(P.z+2.25,P.y-.28)))); if(m==10.) return vec3(.56,.42,.18); if(m==11.) return vec3(.30,.34,.37); if(m==12.) return vec3(.42,.27,.15);
  if(m==13.) return vec3(.60,.18,.14); if(m==14.) return vec3(.18,.32,.46); if(m==15.) return vec3(.78,.62,.30); if(m==16.) return vec3(.70,.42,.28); if(m==17.) return vec3(.80,.52,.24); if(m==18.) return vec3(.92,.90,.84); return vec3(.46,.24,.30)*(.8+.3*fb(vec2(atan(P.x-.98,P.z+2.05)*6.,P.y*30.))); }` },
{ id: 'stairs', name: 'Staircase', note: 'A climb, with balusters and frames', cam: [.15, -.06, 3.45], at: [.02, .06, -.3], atTall: [.05, .04, -.3], fov: 2.75, tall: 2.3, lamp: [-.85, .15, 3.4], aim: [0, .05, -.3], zoom: 2.5, glsl: `
vec2 map(vec3 p){ vec2 r=vec2(min(p.z+.75,p.y+1.08),0.); r.y=p.z+.75<p.y+1.08?0.:1.;
  float run=.29,rise=.175; float k=clamp(floor((p.x+1.18)/run),0.,7.); float st=1e3; 
  for(int i=-1;i<=1;i++){ float n=clamp(k+float(i),0.,7.); float top=-1.08+rise*(n+1.); vec3 q=p-vec3(-1.18+run*(n+.5),(top-1.08)*.5-.0,-.45); st=min(st,box(q,vec3(run*.5+.001,(top+1.08)*.5,.29),.004)); }
  r=U(r,vec2(st,2.)); float td=1e3; for(int i=-1;i<=1;i++){ float n=clamp(k+float(i),0.,7.); float top=-1.08+rise*(n+1.); td=min(td,box(p-vec3(-1.18+run*(n+.5)-.012,top+.010,-.435),vec3(run*.5+.020,.013,.315),.008)); } r=U(r,vec2(td,3.));
  r=U(r,vec2(box(p-vec3(1.60,.16,-.45),vec3(.46,.15,.29),.004),2.)); r=U(r,vec2(box(p-vec3(1.59,.33,-.435),vec3(.48,.014,.315),.008),3.));
  float hw=run*.5; float b=clamp(floor((p.x+1.18)/hw),0.,15.); float bl=1e3; for(int i=-1;i<=1;i++){ float n=clamp(b+float(i),0.,15.); float s=floor(n*.5); float top=-1.08+rise*(s+1.)+.02; float x=-1.18+hw*(n+.5); float h=.43+(x+1.18-run*(s+.5))*rise/run; vec3 q=p-vec3(x,top,-.19); float d=cyl(q-vec3(0,h*.5,0),.0135,h*.5,.003); d=min(d,length((q-vec3(0,h*.36,0))*vec3(1,.45,1))-.028); d=min(d,length((q-vec3(0,h*.72,0))*vec3(1,.7,1))-.022); d=min(d,box(q-vec3(0,.03,0),vec3(.019,.03,.019),.003)); bl=min(bl,d*.8); } r=U(r,vec2(bl,4.));
  vec2 dr=normalize(vec2(run,rise)); vec3 hr=p-vec3(-.02,.155,-.19); hr.xy=vec2(dot(hr.xy,dr),dot(hr.xy,vec2(-dr.y,dr.x))); float hd=box(hr,vec3(1.36,.022,.036),.016); r=U(r,vec2(hd,5.));
  vec3 np=p-vec3(-1.26,-1.08,-.19); float nw=box(np-vec3(0,.34,0),vec3(.052,.34,.052),.006); nw=min(nw,box(np-vec3(0,.69,0),vec3(.068,.018,.068),.006)); nw=min(nw,length(np-vec3(0,.775,0))-.072); np=p-vec3(1.215,.34,-.19); nw=min(nw,box(np-vec3(0,.29,0),vec3(.050,.29,.050),.006)); nw=min(nw,box(np-vec3(0,.59,0),vec3(.066,.018,.066),.006)); nw=min(nw,length(np-vec3(0,.67,0))-.068); r=U(r,vec2(nw,5.));
  vec3 w=p-vec3(-.62,.60,-.73); float R=length(w.xy); float o=ring(w,.265,.034); o=min(o,box(w,vec3(.255,.011,.018),.004)); o=min(o,box(w,vec3(.011,.255,.018),.004)); o=min(o,ring(w,.12,.012)); r=U(r,vec2(o,6.)); r=U(r,vec2(disc(w+vec3(0,0,.012),.255,.010,.002),7.));
  vec3 g=p-vec3(-1.36,.18,-.735); float fr=max(box(g,vec3(.17,.21,.022),.004),-box(g-vec3(0,0,.02),vec3(.135,.175,.02),.002)); g=p-vec3(.16,.99,-.735); fr=min(fr,max(box(g,vec3(.20,.14,.022),.004),-box(g-vec3(0,0,.02),vec3(.165,.105,.02),.002))); g=p-vec3(.60,.72,-.735); fr=min(fr,max(box(g,vec3(.13,.16,.022),.004),-box(g-vec3(0,0,.02),vec3(.10,.13,.02),.002))); r=U(r,vec2(fr,8.));
  r=U(r,vec2(box(p-vec3(0,-1.0,-.74),vec3(3.,.08,.02),.004),3.)); return r; }
vec3 tint(float m,vec3 P,vec3 N){ if(m==0.){ float s=smoothstep(.42,.58,abs(fract(P.x*4.5)-.5)*2.); return mix(vec3(.70,.66,.60),vec3(.78,.75,.68),s)*(.96+.05*fb(P.xy*6.)); } if(m==1.) return mix(vec3(.34,.23,.15),vec3(.44,.31,.2),fb(P.xz*vec2(2.,24.)));
  if(m==2.) return vec3(.82,.80,.76); if(m==3.) return mix(vec3(.40,.25,.15),vec3(.55,.37,.23),fb(P.xz*vec2(24.,3.)+P.y)); if(m==4.) return vec3(.84,.83,.80); if(m==5.) return mix(vec3(.36,.21,.13),vec3(.50,.32,.2),fb(P.yx*vec2(3.,26.))); if(m==6.) return vec3(.80,.78,.73);
  if(m==7.){ vec2 q=P.xy-vec2(-.62,.60); float a=floor(atan(q.y,q.x)/.7854); vec3 c=mod(a,2.)==0.?vec3(.40,.58,.66):vec3(.74,.60,.36); return length(q)<.12?vec3(.68,.28,.26):c; }
  vec2 q=P.xy; if(P.z>-.722) return vec3(.42,.29,.16); return mix(vec3(.55,.60,.58),vec3(.82,.74,.60),smoothstep(.4,.6,fb(q*9.))); }` },

{ id: 'garden', name: 'Rock garden', note: 'Boulders and a stone lantern, nothing level', cam: [-.50, .22, 3.3], at: [.06, -.16, -.2], atTall: [.12, -.12, -.2], fov: 2.7, tall: 2.35, lamp: [.70, .25, 3.35], aim: [.02, -.15, -.2], zoom: 2.5, glsl: `
float rock(vec3 p,vec3 r,float s){ vec3 q=p; q.xz=rot(q.xz,s*2.1); q.xy=rot(q.xy,(h1(s)-.5)*.5); float k=length(q/r); float d=(k-1.)*min(r.x,min(r.y,r.z)); float n=vn(q.xy*5.+s*7.)+vn(q.zy*5.+s*3.); d+=(.05-.05*n)*min(r.x,r.y)*2.; vec3 a=normalize(vec3(h1(s+1.)-.5,.55,h1(s+2.)-.2)); d=max(d,dot(q,a)-min(r.x,r.y)*.80); return d*.7; }
vec2 map(vec3 p){ vec2 r=vec2(p.z+.95+.03*vn(p.xy*3.),0.); float g=p.y+.98-.05*vn(p.xz*2.)-.010*sin((length(p.xz-vec2(.55,.0))-.0)*42.)*smoothstep(-.35,.1,p.z)*smoothstep(1.4,.2,length(p.xz-vec2(.55,.0))); r=U(r,vec2(g*.8,1.));
  float d=rock(p-vec3(-1.18,-.66,-.42),vec3(.42,.40,.34),1.); d=min(d,rock(p-vec3(-.52,-.74,-.30),vec3(.36,.30,.30),2.)); d=min(d,rock(p-vec3(-.82,-.20,-.50),vec3(.38,.24,.28),3.)); d=min(d,rock(p-vec3(-1.36,-.13,-.52),vec3(.32,.25,.26),4.)); d=min(d,rock(p-vec3(-.32,-.36,-.50),vec3(.27,.23,.25),5.)); d=min(d,rock(p-vec3(-.70,.045,-.54),vec3(.29,.20,.24),6.));
  d=min(d,rock(p-vec3(1.35,-.72,-.38),vec3(.36,.30,.30),7.)); d=min(d,rock(p-vec3(1.52,-.30,-.55),vec3(.30,.24,.26),8.)); d=min(d,rock(p-vec3(1.20,-.10,-.70),vec3(.22,.18,.2),9.)); d=min(d,rock(p-vec3(-.02,-.90,-.02),vec3(.20,.13,.17),10.)); d=min(d,rock(p-vec3(1.02,-.92,.05),vec3(.15,.10,.13),11.)); d=min(d,rock(p-vec3(-1.06,.17,-.56),vec3(.23,.15,.18),12.)); r=U(r,vec2(d,2.));
  vec3 q=p-vec3(.55,-.98,-.32); vec3 h=q; float an=atan(h.z,h.x),k=6.28318/6.; an=mod(an+k*.5,k)-k*.5; float R=length(h.xz); vec2 hx=R*vec2(cos(an),sin(an));
  float t=box(vec3(hx.x-.0,q.y-.05,hx.y),vec3(.25,.05,.25),.01); t=min(t,max(hx.x-.19,abs(q.y-.13)-.035)); t=min(t,cyl(q-vec3(0,.42,0),.082,.28,.01)); t=min(t,length(vec2(length(q.xz)-.082,q.y-.42))-.022); t=min(t,max(hx.x-mix(.12,.23,clamp((q.y-.68)/.09,0.,1.)),abs(q.y-.725)-.045)*.8);
  float fb1=max(hx.x-.165,abs(q.y-.875)-.105); fb1=max(fb1,-max(max(abs(hx.y)-.075,abs(q.y-.875)-.075),.115-hx.x)); fb1=max(fb1,-(length(q-vec3(0,.875,0))-.13)); t=min(t,fb1);
  float ry=(q.y-.98); float roof=max(hx.x*.42+ry*.9-.165+.05*smoothstep(.2,.36,hx.x),-ry+.0-.05*smoothstep(.22,.36,hx.x)*1.6); t=min(t,max(roof,hx.x-.36)*.75); t=min(t,cyl(q-vec3(0,1.20,0),.045,.03,.01)); t=min(t,length((q-vec3(0,1.285,0))*vec3(1,.8,1))-.062); r=U(r,vec2(t,3.));
  float bm=1e3; for(int i=0;i<5;i++){ float n=float(i); vec3 b=p-vec3(.98+n*.135+.03*sin(n*2.),0.,-.86+.02*sin(n*4.)); b.x+=.06*b.y*(h1(n)-.5); float y=mod(b.y+n*.13,.34)-.17; bm=min(bm,max(length(b.xz)-.030-.006*smoothstep(.155,.17,abs(y)),b.y-.95)); } r=U(r,vec2(bm*.8,4.)); return r; }
vec3 tint(float m,vec3 P,vec3 N){ if(m==0.){ vec2 q=P.xy*vec2(7.,1.); float s=smoothstep(.0,.06,fract(q.x)); return vec3(.42,.34,.25)*(.75+.3*fb(vec2(q.x*8.,P.y*2.)))*mix(.5,1.,s); } if(m==1.) return vec3(.74,.70,.62)*(.88+.2*vn(P.xz*60.)); if(m==4.) return mix(vec3(.45,.55,.28),vec3(.62,.64,.36),vn(P.xy*vec2(20.,3.)));
  float n=fb(P.xy*7.+P.z*5.); if(m==3.) return vec3(.66,.65,.61)*(.75+.4*n); vec3 c=mix(vec3(.44,.45,.47),vec3(.66,.64,.60),n); float ms=smoothstep(.50,.62,fb(P.xy*4.+11.))*smoothstep(.1,.7,N.y+.2); return mix(c,vec3(.40,.50,.24),ms*.8); }` },

{ id: 'sofa', name: 'Sofa corner', note: 'All curves, hardly a flat edge', cam: [.42, .36, 3.4], at: [-.02, -.18, -.2], atTall: [-.1, -.16, -.2], fov: 2.75, tall: 2.3, lamp: [-.75, .30, 3.4], aim: [0, -.16, -.2], zoom: 2.5, glsl: `
float pill(vec3 p,vec3 b){ vec3 q=p/b; float k=pow(pow(abs(q.x),3.6)+pow(abs(q.y),3.6),1./3.6); float th=b.z*pow(max(1.-pow(min(k,1.),3.),0.),.55)+.004; return max((k-1.)*min(b.x,b.y),abs(p.z)-th)*.55; }
vec2 map(vec3 p){ vec2 r=vec2(min(p.z+.85,p.y+1.08),0.); r.y=p.z+.85<p.y+1.08?0.:1.;
  vec3 q=p-vec3(-.28,0,-.35); float b=box(q-vec3(0,-.80,0),vec3(1.10,.16,.42),.05); b=smin(b,box(q-vec3(0,-.30,-.32),vec3(1.06,.42,.13),.11),.04); vec3 a=vec3(abs(q.x)-1.10,q.y+.56,q.z-.02); float ar=box(a,vec3(.135,.36,.43),.12); b=smin(b,ar,.03); r=U(r,vec2(b,2.));
  float cs=1e3; for(int i=-1;i<=1;i++){ vec3 c=q-vec3(float(i)*.64,-.565,.06); cs=min(cs,box(c,vec3(.315,.095,.36),.075)-.010*cos(c.x*4.5)*cos(c.z*4.)); vec3 k=q-vec3(float(i)*.64,-.20,-.17); k.yz=rot(k.yz,-.16); cs=min(cs,box(k,vec3(.312,.275,.085),.080)-.022*cos(k.x*4.6)*cos(k.y*5.)); } r=U(r,vec2(cs*.9,3.));
  vec3 u=q-vec3(-.70,-.235,.10); u.yz=rot(u.yz,-.35); u.xy=rot(u.xy,.24); r=U(r,vec2(pill(u,vec3(.23,.23,.10)),4.)); u=q-vec3(.60,-.25,.10); u.yz=rot(u.yz,-.35); u.xy=rot(u.xy,-.16); r=U(r,vec2(pill(u,vec3(.25,.21,.10)),5.)); u=q-vec3(.02,-.27,.12); u.yz=rot(u.yz,-.3); r=U(r,vec2((length(u*vec3(1,1,2.1))-.19)*.6,6.));
  vec3 bl=q-vec3(1.10,-.18,.06); float bk=box(bl,vec3(.165,.020,.30),.016); bk=min(bk,box(bl-vec3(-.155,-.13,0),vec3(.016,.14,.29),.012)); bk=min(bk,box(bl-vec3(.155,-.20,0),vec3(.016,.22,.29),.012)); r=U(r,vec2(bk-.004*sin(p.z*60.),7.));
  vec3 t=p-vec3(1.33,0,-.38); float tb=cyl(t-vec3(0,-.42,0),.28,.017,.008); tb=min(tb,cyl(t-vec3(0,-.75,0),.024,.32,.004)); tb=min(tb,cyl(t-vec3(0,-1.05,0),.17,.018,.008)); r=U(r,vec2(tb,8.)); vec3 l=t-vec3(-.02,-.40,-.06); float lm=length((l-vec3(0,.10,0))*vec3(1,.85,1))-.092; lm=min(lm,cyl(l-vec3(0,.23,0),.012,.07,.002)); r=U(r,vec2(lm,9.)); float sh=cone(l-vec3(0,.29,0),.215,.135,.27); sh=max(sh,-cone(l-vec3(0,.28,0),.203,.123,.30)); r=U(r,vec2(sh,10.)); vec3 mg=t-vec3(.16,-.355,.12); float mu=cyl(mg,.042,.046,.008); mu=max(mu,-cyl(mg-vec3(0,.02,0),.034,.046,.004)); r=U(r,vec2(mu,11.));
  vec3 g=p-vec3(-.55,.62,-.84); float fr=max(box(g,vec3(.40,.28,.022),.004),-box(g-vec3(0,0,.02),vec3(.36,.24,.02),.002)); g=p-vec3(.28,.70,-.84); fr=min(fr,max(box(g,vec3(.19,.24,.022),.004),-box(g-vec3(0,0,.02),vec3(.155,.205,.02),.002))); r=U(r,vec2(fr,12.)); return r; }
vec3 tint(float m,vec3 P,vec3 N){ float wv=.93+.09*sin(P.x*420.)*sin(P.y*420.+P.z*420.); if(m==0.) return vec3(.72,.69,.63)*(.96+.05*fb(P.xy*4.)); if(m==1.) return mix(vec3(.40,.29,.2),vec3(.52,.39,.27),fb(P.xz*vec2(2.,22.))); if(m==2.||m==3.) return (m==2.?vec3(.45,.52,.55):vec3(.52,.59,.61))*wv; if(m==4.) return mix(vec3(.72,.42,.26),vec3(.82,.70,.50),step(.5,fract((P.x+P.y)*9.)))*wv; if(m==5.) return vec3(.76,.71,.60)*wv; if(m==6.) return vec3(.58,.22,.24)*wv; if(m==7.) return mix(vec3(.80,.76,.68),vec3(.55,.30,.28),step(.72,fract(P.z*7.)))*wv; if(m==8.) return mix(vec3(.36,.24,.16),vec3(.48,.33,.22),fb(P.xz*vec2(3.,20.))); if(m==9.) return vec3(.62,.70,.68); if(m==10.) return vec3(.86,.80,.68); if(m==11.) return vec3(.84,.82,.78); if(P.z>-.83) return vec3(.26,.20,.15); return mix(vec3(.62,.66,.62),vec3(.80,.64,.48),smoothstep(.42,.6,fb(P.xy*5.+3.))); }` },

{ id: 'shelf', name: 'Tabletop', note: 'A gourd, boxes and a hoop', cam: [.75, .42, 3.1], at: [0, -.08, -.3], atTall: [0, -.08, -.3], fov: 2.65, tall: 1.66, lamp: [-.55, .25, 3.3], aim: [0, -.02, -.3], zoom: 2.3, glsl: `
float gourd(vec3 p){ float a=length(p*vec3(1,.95,1))-.36; float b=length(p-vec3(.02,.44,0))-.21; float c=length(vec2(length(p.xz-vec2(.03,0))-.085,p.y-.68))-.03; return smin(smin(a,b,.16),c,.06); }
vec2 map(vec3 p){ float w=p.z+.75+.012*sin(p.x*5.)*sin(p.y*4.+1.); vec2 r=vec2(min(w,p.y+.8),0.); r=U(r,vec2(gourd(p-vec3(-.05,-.45,.02)),1.)); vec3 q=p-vec3(.92,-.5,-.05); q.xz=rot(q.xz,.55); r=U(r,vec2(box(q,vec3(.27,.3,.24),.02),2.)); q=p-vec3(.9,-.05,-.08); q.xz=rot(q.xz,-.25); r=U(r,vec2(box(q,vec3(.17,.15,.17),.015),3.)); q=p-vec3(-.95,-.5,-.18); q.yz=rot(q.yz,.32); r=U(r,vec2(ring(q,.23,.075),4.)); return U(r,vec2(length(p-vec3(-.62,-.66,.32))-.14,5.)); }
vec3 tint(float m,vec3 P,vec3 N){ return m==1.?vec3(.86,.82,.76):m==2.?vec3(.74,.70,.66):m==3.?vec3(.86):m==4.?vec3(.70,.76,.76):m==5.?vec3(.88,.74,.66):vec3(.80,.78,.74); }` },

{ id: 'vault', name: 'Vaulted ceiling', note: 'Looking straight up at Gothic ribs', up: true, not: 'play', cam: [.42, -.34, 3.35], at: [.0, .0, -.35], atTall: [.0, .0, -.35], fov: 2.75, tall: 2.3, lamp: [-.55, .30, 3.45], aim: [0, 0, -.35], zoom: 2.45, glsl: `
// up is away from the camera: two crossing barrels, ribs where they meet, bosses where ribs meet
vec2 bay(vec2 p){ return mod(p+vec2(.80,.72),vec2(1.60,1.44))-vec2(.80,.72); }
float roof(vec2 q){ vec2 u=clamp(abs(q)/vec2(.80,.72),0.,.9995); float a=pow(max(1.-pow(u.x,1.7),0.),.62), b=pow(max(1.-pow(u.y,1.7),0.),.62); return -.78*max(a,b)+.05; }
float ln(vec2 q,vec2 a,vec2 b){ vec2 d=b-a; return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.)); }
vec2 map(vec3 p){ vec2 q=bay(p.xy),m=abs(q); float z=roof(q); vec2 r=vec2((p.z-z)*.42,0.);
  float di=abs(m.x*.72-m.y*.80)/length(vec2(.72,.80)); float t1=min(ln(m,vec2(.80,.72),vec2(.30,0.)),ln(m,vec2(.80,.72),vec2(0.,.28))); float rid=min(m.y+step(.42,m.x)*9.,m.x+step(.40,m.y)*9.), tr=min(.80-m.x,.72-m.y);
  float h=p.z-z; float d=max(di-.030,h-.075); d=min(d,max(di-.016,h-.105)); d=min(d,max(t1-.020,h-.060)); d=min(d,max(rid-.016,h-.050)); d=min(d,max(tr-.050,h-.085)); d=min(d,max(tr-.026,h-.120)); r=U(r,vec2(d*.42,1.));
  float R=length(q), an=atan(q.y,q.x); float bs=max(R-.112-.014*cos(an*8.),h-.130); bs=max(bs,-max(abs(R-.072)-.010,.110-h)); bs=min(bs,length(vec3(q*1.,(h-.13)*1.2))-.045); float b2=min(length(m-vec2(.30,0.)),length(m-vec2(0.,.28))); bs=min(bs,max(b2-.048,h-.100)); r=U(r,vec2(bs*.45,2.));
  float cl=length(m-vec2(.80,.72)), ca=cos(atan(m.y-.72,m.x-.80)*8.); float cr=mix(.165,.050,smoothstep(-.10,.24,p.z)); float col=max((cl-cr-.008*ca)*.7,p.z-.24); col=min(col,length(vec2(cl-.135,p.z-.02))-.026); col=min(col,length(vec2(cl-.092,p.z-.13))-.018); r=U(r,vec2(length(vec3(m-vec2(.80,.72),(p.z-.265)*.9))-.058,2.)); r=U(r,vec2(col*.7,1.)); return r; }
vec3 tint(float m,vec3 P,vec3 N){ vec2 q=bay(P.xy); if(m==2.) return vec3(.80,.66,.38)*(.85+.3*vn(P.xy*60.)); if(m==1.) return vec3(.80,.77,.71)*(.90+.14*fb(P.xy*9.)); float c=abs(q.x)/.80>abs(q.y)/.72?q.y:q.x; float jo=smoothstep(.0,.10,fract(c*13.))*.10+.90; return vec3(.70,.69,.68)*jo*(.90+.16*fb(P.xy*5.)); }` },
];
export const ROOM = s => LIB + `uniform vec2 uRes; uniform float uPAsp; uniform vec3 uCam,uAt,uLamp,uAim; uniform float uFit,uZoom; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
` + s.glsl + `
vec3 nor(vec3 p){ vec2 e=vec2(.0012,0); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
void view(vec3 ro,vec3 ta,out vec3 u,out vec3 v,out vec3 w){ w=normalize(ta-ro); u=normalize(cross(w,vec3(0,1,0))); v=cross(u,w); }
void main(){ vec2 p=vec2(gl_FragCoord.x/uRes.x*2.-1.,1.-gl_FragCoord.y/uRes.y*2.); p.x*=uRes.x/uRes.y; vec3 u,v,w; view(uCam,uAt,u,v,w); vec3 rd=normalize(p.x*u+p.y*v+uFit*w);
  float t=1.; vec2 h=vec2(1.,0.); for(int i=0;i<220;i++){ h=map(uCam+rd*t); if(h.x<.0004) break; t+=h.x*.8; if(t>9.) break; }
  vec3 P=uCam+rd*t,N=nor(P); view(uLamp,uAim,u,v,w); vec3 d=P-uLamp; float z=dot(d,w); vec2 q=vec2(dot(d,u),-dot(d,v))/z*uZoom; q.x/=uPAsp; vec2 uv=q*.5;
  float D=length(d); vec3 ld=-d/D; float s=1.,k=.02; for(int i=0;i<80;i++){ float m=map(P+N*.004+ld*k).x; s=min(s,30.*m/k); if(m<.0006||k>D) break; k+=clamp(m,.006,.2); }
  float vis=clamp(s,0.,1.)*step(max(abs(uv.x),abs(uv.y)),.5)*max(dot(N,ld),0.)*(3.3*3.3)/(D*D);
  float ao=1.; for(int i=1;i<=5;i++){ float a=.045*float(i); ao-=.62*max(a-map(P+N*a).x,0.); }
  vec3 al=clamp(tint(h.y,P,N),0.,1.); if(t>9.){ vis=0.; al=vec3(0.); }
  float key=clamp(dot(N,normalize(vec3(-.45,.75,.55))),0.,1.); float am=.45+.25*N.y+.55*key; o0=vec4(uv,vis,P.z); o1=vec4(sqrt(al),clamp(ao,0.,1.)*am*.8); }`;
