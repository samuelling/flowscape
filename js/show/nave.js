// The wall is gone. Where it stood you look down a hall that has no end, in the perspective of the place you are looking from, and whatever hangs on the wall hangs in the air in front of it.
import { ROOM, NOISE } from './stage.js';
const FS = NOISE + ROOM + `uniform vec3 uAx[3]; uniform float uGone,uPulse[4],uRush; out vec4 o; const float B=1.5,W=.80; const vec3 SUN=vec3(.76,.62,.16);
float zc(float z){ return mod(z+B*.5,B)-B*.5; }
float vault(vec2 q){ q.x=abs(q.x); return q.y>.30?W*1.55-length(vec2(q.x+W*.55,q.y-.30)):W-q.x; }                    // room left under the pointed roof
float gate(float z,float y){ z=abs(z); return y>-.02?1.02-length(vec2(z+.50,y+.02)):.52-z; }                       // and in the arches between the pillars
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
vec2 hall(vec3 p){ float z=zc(p.z), ax=abs(p.x), nv=vault(p.xy), g=gate(z,p.y); float d=max(nv,max(min(g,1.55-ax),min(.36-abs(ax-1.22),.52-p.y))); vec2 r=vec2(d,2.); if(ax>1.50) r.y=4.;
  float zb=B*.5-abs(z); float s=length(vec2(ax-W,zb))-.075; s=min(s,length(vec2(ax-W+.085,zb))-.030); s=min(s,length(vec2(ax-W,zb-.085))-.030); s=min(s,max(length(vec2(ax-W,zb))-.125,abs(p.y-.30)-.035)); s=min(s,max(length(vec2(ax-W,zb))-.135,p.y+.52)); r=U(r,vec2(s,1.));
  if(p.y>.22){ float r1=max(.050-nv,0.)*0.+nv-.060, q=abs(zb)-.042; r=U(r,vec2(max(r1,q),3.)); float dg=abs(ax*(B*.5)/W-(B*.5-abs(abs(z)-0.)))*.72-.030; r=U(r,vec2(max(r1+.012,abs(ax/W-abs(z)/(B*.5))*.52-.030),3.)); r=U(r,vec2(max(nv-.050,ax-.030),3.)); }
  return U(r,vec2(p.y+.62,0.)); }
vec3 nor(vec3 p){ vec2 e=vec2(.0025,0); return normalize(vec3(hall(p+e.xyy).x-hall(p-e.xyy).x,hall(p+e.yxy).x-hall(p-e.yxy).x,hall(p+e.yyx).x-hall(p-e.yyx).x)); }
float beats(float z){ float s=0.; for(int i=0;i<4;i++){ float d=z-uPulse[i]; s+=exp(-d*d*1.8); } return s; }
// does the sun reach here? Follow it back out through the arches on that side
float sun(vec3 X){ float t=(W-X.x)/SUN.x; vec3 Y=X+SUN*t; float a=t>0.?smoothstep(.0,.07,gate(zc(Y.z),Y.y)):1.; t=(1.56-X.x)/SUN.x; Y=X+SUN*t; float z=zc(Y.z); float w=smoothstep(.0,.05,.33-abs(z))*smoothstep(.0,.05,abs(abs(z)-.165)*1.4+.02-.022)*smoothstep(-.10,.0,Y.y); return a*w; }
vec3 glass(vec2 q){ vec2 g=floor(q*vec2(9.,11.)); vec3 c=lift(pal(h21(g+3.)*1.9)); return c*c*(.4+.7*h21(g+9.)); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec3 P=at3(p,k), v=normalize(P-uEye); vec3 d=vec3(dot(v,uAx[0]),dot(v,uAx[1]),dot(v,uAx[2])); vec3 ro=vec3(.02,-.14,uT*.14+uRush); vec3 c=vec3(0),thru=vec3(1); vec3 hot=mix(lift(uPal[2]),vec3(1.,.74,.40),.62), cold=lift(uPal[0])*.8+.05; hot*=hot; cold*=cold; float j=h21(gl_FragCoord.xy);
  for(int bounce=0;bounce<2;bounce++){ float t=.02; vec2 h=vec2(1.); int n=bounce==0?90:38; for(int i=0;i<90;i++){ if(i>=n) break; h=hall(ro+d*t); if(h.x<.0011*(1.+t)) break; t+=h.x*.94; if(t>24.) break; } vec3 X=ro+d*t; float far=min(t,24.), g=exp(-far*.115); vec3 col=vec3(0);
    if(t<24.){ vec3 n2=nor(X); float bz=beats(X.z); float ao=clamp(hall(X+n2*.09).x/.09,0.,1.)*.75+.25; vec3 alb=h.y<.5?vec3(.55,.50,.46):vec3(.80,.74,.66); float w1=max(0.,dot(n2,SUN))*sun(X+n2*.01); vec3 lt=hot*w1*2.3+cold*(.045+.055*n2.y)+hot*.035*max(0.,-n2.z+.4); lt+=hot*bz*(.30+.70*max(0.,dot(n2,normalize(vec3(-X.x,.2-X.y,.0001)))))*.95; col=alb*lt*ao*g;
      if(h.y>3.5){ float z=zc(X.z); float win=smoothstep(.0,.03,.33-abs(z))*smoothstep(-.10,-.07,X.y)*smoothstep(.0,.02,abs(abs(z)-.165)-.010); col+=glass(vec2(z,X.y))*win*g*(1.1+bz*1.6); }
      if(h.y<.5){ vec2 f=X.xz*2.6; vec2 tl=abs(fract(f)-.5); float ln=smoothstep(.465,.49,max(tl.x,tl.y)), chk=mod(floor(f.x)+floor(f.y),2.); col*=(.55+.75*chk)*(1.-.6*ln); } }
    // light hanging in the air, and the glow at the far end
    vec3 fog=vec3(0); for(int i=0;i<12;i++){ float f=(float(i)+j)/12., tt=min(far,9.)*f*f; vec3 Y=ro+d*tt; fog+=(hot*sun(Y)*.42+hot*beats(Y.z)*.30*exp(-dot(Y.xy,Y.xy)*2.))*exp(-tt*.17)*f; } fog*=min(far,9.)/12.*.44; fog+=mix(hot,cold,.15)*pow(max(d.z,0.),46.)*(1.-g)*.62+cold*(1.-g)*.022; c+=thru*(col+fog);
    if(t<24.&&h.y<.5&&bounce==0){ thru*=(.10+.55*pow(1.-abs(d.y),4.))*g; d=reflect(d,normalize(vec3((vn(X*vec3(9.,1.,9.))-.5)*.03,1.,(vn(X*vec3(9.,1.,9.)+5.)-.5)*.03))); ro=X+vec3(0,.004,0); continue; } break; }
  // what is really there stays, dark against the light, with the light coming round its edges
  float h=texture(uSurf,u).r, ed=texture(uSurf,u).g; float solid=smoothstep(.16,.30,abs(h))*uGone; vec3 n=facing(u,k,1.5); c=mix(c,hot*(.012+.25*pow(max(0.,1.-abs(dot(n,uN[k]))),1.5)),solid*.90); c+=mix(hot,cold,.3)*ed*ed*.16*(.6+.6*uKick); o=vec4(c*uK*1.25,1); }`;
export class Nave {
  constructor(s) { const { S } = s; this.s = s; this.P = [-9, -9, -9, -9]; this.i = 0; this.rush = 0; this.z = 0; let n = 0, m = 0; for (let j = 0; j < S.mask.length; j += 7) if (S.mask[j]) { m++; if (Math.abs(S.surf[j * 4]) > .25) n++; } this.gone = n / (m || 1) < .45 ? 1 : 0; const X = s.at3(...s.e.hub), l = Math.hypot(...X), w = X.map(v => v / l), up = [0, -1, 0], a = [up[1] * w[2] - up[2] * w[1], up[2] * w[0] - up[0] * w[2], up[0] * w[1] - up[1] * w[0]], q = Math.hypot(...a); a.forEach((v, i) => a[i] = -v / q); const b = [w[1] * a[2] - w[2] * a[1], w[2] * a[0] - w[0] * a[2], w[0] * a[1] - w[1] * a[0]], f = b[1] > 0 ? -1 : 1; this.ax = new Float32Array([...a, ...b.map(v => v * f), ...w]); }
  go(x, y, size) { if (size >= 1) { this.rush = 1; [0, 1, 2, 3].forEach(i => this.P[i] = this.here + 24 + i * 5); } else this.P[this.i++ % 4] = this.here + 1; }
  step(dt, real, M) { this.here = this.s.e.t * .16 + this.z; this.rush *= Math.exp(-dt * .5); this.z += dt * (this.rush * 3.2 + .5 * this.s.wind); if (M.kick > .45 && !(this.beat > 0)) { this.beat = .3; this.P[this.i++ % 4] = this.here + .2; } this.beat -= dt; this.P.forEach((z, i) => { this.P[i] += dt * (this.rush > .15 ? -14 : 7.5); }); }
  draw(U, c) { const { s } = this; s.add(); s.G.draw(s.prog('nave', FS), c, c.w, c.h, { ...U, uAx: this.ax, uGone: this.gone, uPulse: this.P, uRush: this.z }); s.plain(); }
}
