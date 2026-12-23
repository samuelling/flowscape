// Three pierced lanterns turning in the room. Their patterns sweep across every wall, larger the farther they fall, and whatever really stands out throws a long shadow through them.
import { ROOM } from './stage.js';
const FS = ROOM + `
uniform vec4 uL[3]; uniform vec3 uLc[3]; uniform float uFlash; out vec4 o; float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float open(vec2 p,int k,vec3 d,float h0,float j){ float z=dot(d,uN[k]); if(z<=0.) return 0.; vec2 q=vec2(dot(d,uA[k]),dot(d,uC[k])); float reach=min(1.,(uTall*1.45-h0)/z); if(reach<=0.) return 1.; float s=1.;
  for(int i=0;i<20;i++){ float f=(float(i)+j)/20.; float t=reach*f*sqrt(f); float e=rise(U2(p+q*t))-(h0+z*t); s=min(s,1.-smoothstep(.0,.004+.05*t,e-.0025)); if(s<.02) return 0.; } return s; }
uniform mat3 uTurn[3];
// the holes in a lantern: a sphere folded onto one of its own corners, so a single star becomes a whole pierced ball
vec4 holes(vec3 d,int i,float w){ d=uTurn[i]*d; vec3 nc=vec3(-.5,-.809017,.309017), q=d; for(int j=0;j<5;j++){ q.xy=abs(q.xy); q-=2.*min(0.,dot(q,nc))*nc; } vec3 A=vec3(.5257311,0.,.8506508), B=vec3(0.,.35682,.93417), C=vec3(0.,0.,1.);   // where five, three and two of them meet
  float a=acos(clamp(dot(q,A),-1.,1.)), b=acos(clamp(dot(q,B),-1.,1.)), c=acos(clamp(dot(q,C),-1.,1.)); vec3 e1=normalize(vec3(-A.z,0.,A.x)); float t=atan(dot(q,vec3(0,1,0)),dot(q,e1)), t3=atan(dot(q,vec3(1,0,0)),dot(q,normalize(vec3(0.,-B.z,B.y))));
  float k5=abs(fract(t*5./6.2831853)-.5)*2., k3=abs(fract(t3*3./6.2831853)-.5)*2.; bool odd=(i&1)==1; if(odd){ k5=1.-k5; k3=1.-k3; }
  float star=smoothstep(w,-w,a-mix(.075,.265,k5*k5*k5)), core=smoothstep(w,-w,a-.042); star=max(star-smoothstep(w,-w,a-.066)*(1.-core),core);
  float leaf=smoothstep(w,-w,b-mix(.045,.150,k3*k3)); leaf*=1.-smoothstep(w,-w,abs(b-.036)-.008); float dia=smoothstep(w,-w,abs(q.x)*1.5+abs(q.y)*.9-.060); float slit=min(abs(q.x),abs(dot(q,nc))); float lace=smoothstep(w,-w,slit-.007)*step(.30,a)*step(.17,b)*step(.09,c); return vec4(star,lace,leaf,dia); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); float h=rise(u); vec3 P=at3(p,k)+uN[k]*h, n=facing(u,k,1.5), v=P-uEye; float far=length(v); v/=far; float j=h21(gl_FragCoord.xy); float ed=texture(uSurf,u).g; vec3 c=vec3(0);
  for(int i=0;i<3;i++){ vec4 L=uL[i]; vec3 d=L.xyz-P; float r2=dot(d,d); vec3 l=d/sqrt(r2); float r=sqrt(r2), f=L.w/(r2*.55+.10), a=max(dot(n,l),0.); if(a*f>.003){ float s=open(p,k,d,h,j); if(s>0.){ vec4 q=holes(-l,i,.004+.008*r); vec3 m=normalize(l-v), g2=uLc[(i+1)%3], w2=mix(uLc[i],vec3(1),.35); vec3 g=w2*q.x*1.5+uLc[i]*(q.y*.95+q.z*1.25)+mix(g2,uLc[i],.3)*q.w*1.2+uLc[i]*.045; c+=g*f*s*(a*a*.35+a*.65+.25*pow(max(dot(n,m),0.),24.)); } }
    // the lamp itself, and the haze it hangs in
    vec3 e=L.xyz-uEye; float b=dot(e,v), g=sqrt(max(dot(e,e)-b*b,1e-7)); c+=uLc[i]*L.w*((atan((far-b)/(g+.004))+atan(b/(g+.004)))/(g+.004))*.0016; if(b<far){ vec3 x=normalize(uEye+v*(b-sqrt(max(0.,.0004-g*g)))-L.xyz); float ball=smoothstep(.0205,.0185,g); vec4 q=holes(x,i,.05); c=mix(c,(uLc[i]+.3)*(.05+2.*max(q.x,max(q.y,max(q.z,q.w)))),ball); c+=uLc[i]*.00010/(g*g+.0004); } }
  c+=vec3(1.,.96,.9)*uFlash*(.35+.65*max(0.,dot(n,normalize(uN[k]+uA[k]*(uHub.x-p.x)*1.2+uC[k]*(uHub.y-p.y)*1.2)))); o=vec4(c*uK,1); }`;
export class Lamps {
  static early = [[FS]];
  constructor(s) { this.s = s; this.t = Math.random() * 60; this.L = [0, 1, 2].map(i => ({ i, x: s.e.hub[0], y: s.e.hub[1], z: .3, vx: 0, vy: 0, vz: 0 })); this.flash = 0; this.lit = 0; this.a = 0; }
  step(dt, real, M) {
    const { s, t } = this, [x0, y0, x1, y1] = s.box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 * .94, ry = (y1 - y0) / 2 * .88, w = s.wind ** 2, [hx, hy] = s.e.hub; this.t += dt * (1 + w * 2.6); this.flash *= Math.exp(-dt * 3.4); this.lit = Math.min(1, this.lit + dt * .5); this.a += dt * (.22 + .10 * M.level + .45 * s.e.aud[1] + 1.5 * w + 2.4 * this.flash);
    for (const L of this.L) { const i = L.i, a = t * (.23 + .041 * i) + i * 2.1, q = t * 2.2 + i * 2.094; let x = cx + rx * Math.sin(a), y = cy + ry * Math.sin(a * 1.37 + i * 1.7 + .6), z = .13 + .42 * (.5 + .5 * Math.sin(t * (.17 + .03 * i) + i * 2.4)) ** 1.5; x += (hx + .13 * Math.cos(q) - x) * w; y += (hy + .13 * Math.sin(q) - y) * w; z += (.16 + .05 * Math.sin(q * .7) - z) * w;
      const f = 5, d = 3.4; L.vx += ((x - L.x) * f - L.vx * d) * dt; L.vy += ((y - L.y) * f - L.vy * d) * dt; L.vz += ((z - L.z) * f - L.vz * d) * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.z = Math.max(.075, Math.min(.8, L.z + L.vz * dt)); }
  }
  go(x, y, size) { this.flash = Math.max(this.flash, .55 * size); this.L.forEach((L, i) => { const a = Math.random() * 6.283, v = (1.5 + Math.random()) * size, dx = L.x - x, dy = L.y - y, d = Math.hypot(dx, dy) + .05, k = size < 1 ? .25 / d : 0; L.vx += Math.cos(a) * v * (size < 1 ? .2 : 1) + dx / d * k; L.vy += Math.sin(a) * v * (size < 1 ? .2 : .7) + dy / d * k; L.vz += .7 * size; }); }
  draw(U, c) { const { s } = this, P = U.uPal, up = i => { const a = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = Math.max(...a, .05); return a.map(v => (v / m) ** 1.15); }, col = [up(2).map((v, i) => v * [1, .84, .62][i]), up(0), up(4)], b = this.lit * (1 + .5 * s.wind + .35 * U.uKick); s.add(); s.G.draw(s.prog('lamps', FS), c, c.w, c.h, { ...U, uL: new Float32Array(this.L.flatMap(L => [...s.at3(L.x, L.y, L.z), .115 * b * (.70 + .85 * s.e.aud[L.i % 3])])),   // each lantern burns to a part of the sound of its own: low, middle, high
      uLc: new Float32Array(col.flat()), uTurn: new Float32Array([0, 1, 2].flatMap(i => turn(this.a * [1, -.8, .62][i] + i * 2, .5 + .35 * Math.sin(this.a * .31 + i * 2)))), uFlash: this.flash }); s.plain(); }
}
const turn = (a, b) => { const c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b); return [c, s * e, -s * d, 0, d, e, s, -c * e, c * d]; };
