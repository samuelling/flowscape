// A round thing is a world: it turns, has seas and weather and a night side with lights on, and a small moon that goes round it, behind it and in front
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const WORLD = `uniform mat2 uOval; uniform vec4 uMoon; uniform vec2 uTurn; // uMoon: where it is, seen from the middle, in radii; w: how large
float land(vec3 d){ return fbm(d*2.1+uSd*9.)+.35*(vn(d*8.+uSd*5.)-.5); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec4 S=texture(uSurf,u); float m=own(u),a=away(u),lum=.35+.65*S.a; vec2 q=uOval*(p-uMe.xy); float r=length(q); vec3 A=hue(0.),B=hue(.2),pearl=mix(uPal[2],vec3(1),.35),c=vec3(0),L=normalize(vec3(cos(uTurn.y)*.9,-.35,sin(uTurn.y)*.9)); float al=0.;
  if(r<1.&&m>0.){ vec3 n=vec3(q,sqrt(1.-r*r)); float t=uTurn.x,ct=cos(t),st=sin(t); vec3 w=vec3(n.x,n.y*.94+n.z*.34,n.z*.94-n.y*.34),d=vec3(w.x*ct+w.z*st,w.y,-w.x*st+w.z*ct); float h=land(d),e=.02,sea=smoothstep(.53,.49,h),day=smoothstep(-.10,.35,dot(n,L)); vec3 g=vec3(land(d+vec3(e,0,0))-h,land(d+vec3(0,e,0))-h,land(d+vec3(0,0,e))-h)/e; float sh=clamp(dot(n,L)+(1.-sea)*dot(g,L)*-.30,0.,1.); float ice=smoothstep(.72,.86,abs(d.y)+.12*(h-.5));
    vec3 lnd=mix(B*.55,pearl*.8,smoothstep(.56,.74,h)),wat=mix(uPal[0]+uPal[1]*.8,A*.42,smoothstep(.36,.52,h)); vec3 s=mix(lnd,wat,sea); s=mix(s,pearl,ice*.85); c=s*(.02+1.05*sh); c+=pearl*sea*pow(max(0.,dot(reflect(-L,n),vec3(0,0,1))),30.)*.9; float cl=smoothstep(.52,.72,fbm(vec3(d.x*ct*1.4+d.z,d.y*4.2,d.z*1.4-uT*.04)*1.7+uSd*3.)); c=mix(c,pearl*(.03+.95*max(0.,dot(n,L))),cl*.72); float city=step(.62,vn(d*26.))*smoothstep(.55,.60,h)*smoothstep(.75,.6,h); c+=vec3(1.,.66,.28)*city*(1.-day)*(.55+.8*uLv); c+=A*pow(r,5.)*(.10+.75*smoothstep(-.35,.5,dot(n,L)))*(.8+.5*uHit); c*=smoothstep(0.,.10,m); al=m; }
  // its air, and the ring that some have
  float o1=max(0.,r-1.); c+=A*exp(-o1*9.)*(1.-smoothstep(.99,.96,r))*(.10+.30*smoothstep(-.5,.6,dot(normalize(vec3(q,.3)),L)))*(.7+.6*uHit+.5*uLv)*lum;
  if(fract(uSd*7.3)>.42){ vec2 z=mat2(.94,.34,-.34,.94)*q; z.y*=3.6; float R1=length(z),ring=smoothstep(1.32,1.38,R1)*smoothstep(2.02,1.94,R1)*(.55+.45*sin(R1*34.)*sin(R1*61.)); bool front=(mat2(.94,.34,-.34,.94)*q).y>0.; float back=front?1.:smoothstep(.98,1.02,r); vec2 sh=q-L.xy*dot(q,L.xy); float shade=dot(q,L.xy)<0.&&length(sh)<1.?.12:1.; c+=mix(pearl,B,.45)*ring*back*shade*.42*(.7+.6*uLv); }
  vec2 z=(q-uMoon.xy)/uMoon.w; float rr=length(z); if(rr<1.&&(uMoon.z>0.||r>1.)){ vec3 n=vec3(z,sqrt(1.-rr*rr)); float cr=.75+.35*vn(n*5.+3.); c=mix(c,pearl*(.03+cr*max(0.,dot(n,L))),smoothstep(1.,.93,rr)); }
  o=vec4(c*uOn*uK,1); }`;
export class Ball {
  constructor(a, i) { const f = i.f, c = Math.cos(f.turn), s = Math.sin(f.turn), A = 1.02 / f.a, B = 1.02 / f.b; this.oval = [c * c * A + s * s * B, c * s * (A - B), c * s * (A - B), s * s * A + c * c * B]; this.t = i.sd * 6; this.l = i.sd * 9; this.v = 0; }
  go() { this.v += 3; } note(e) { this.v += .5 * e.v; }
  step(dt, i, A) { this.v *= Math.exp(-dt * 1.4); this.t += dt * (.16 + this.v * .5 + (A.name === 'arrive' ? .5 : 0)); this.l += dt * .10; }
  draw(a, i) { const f = i.f, r = Math.max(f.a, f.b) * 1.35, b = (a.beat || 0) * Math.PI / 8 + i.sd * 6, R = 1.75, x = Math.cos(b) * R, z = Math.sin(b), y = Math.sin(b) * .42 - x * .22; a.quad('world', WORLD, [f.x - r - f.a, f.y - r - f.b, f.x + r + f.a, f.y + r + f.b], i, { uOval: this.oval, uTurn: [this.t, this.l], uMoon: [x, y, z, .17 * (1 + .25 * z)] }); }
}
