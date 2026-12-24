// A mirror is water standing upright. Notes fall into it and rings run out; what it reflects is not this room
const R = Math.random;
const GLASS = `uniform vec4 uRing[8]; uniform mat3 uIn; // where a drop fell, how long ago, how hard. uIn: onto a square from -1 to 1
float wave(vec2 p){ float h=.0; for(int i=0;i<8;i++){ vec4 q=uRing[i]; if(q.w<=0.) continue; float d=length(p-q.xy),x=d-q.z*.13; h+=q.w*sin(x*210.)*exp(-x*x*900.)*exp(-q.z*1.1)*exp(-d*3.5); } h+=.10*sin(p.x*40.+uT*.9+sin(p.y*31.-uT*.6)*1.6)*.5+.09*sin(p.y*53.-uT*1.1+sin(p.x*27.+uT*.5)*2.)*.5; return h; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); float m=own(u),d=deep(u),a=away(u),lum=.35+.65*S.a; vec3 A=hue(0.),B=hue(.2),pearl=mix(uPal[2],vec3(1),.35),low=uPal[0]+uPal[1]*.6,c=vec3(0);
  if(m>0.){ float e=.0016,h=wave(p); vec2 g=vec2(wave(p+vec2(e,0))-h,wave(p+vec2(0,e))-h)/e*.010; vec3 n=normalize(vec3(-g,1.)); vec3 z=uIn*vec3(p,1.); vec2 q=z.xy/z.z; vec2 v=q+n.xy*2.3; // the other room: a sky with a long evening in it, and its own moon
    float hz=v.y*.9+.16*sin(v.x*1.7+uSd*6.)*.3; vec3 sky=mix(low*.22,A*.30,exp(-pow((hz-.12)*2.6,2.)))+B*.26*exp(-pow((hz-.22)*7.,2.)); sky+=low*.10*smoothstep(-.2,-1.,v.y); vec2 mo=v-vec2(.34*sin(uSd*9.),-.42); float md=length(mo); sky+=pearl*(smoothstep(.17,.155,md)*.95+exp(-md*4.2)*.20); vec2 st=v*17.; vec2 i=floor(st),f=fract(st)-.5; vec2 r=h22(i+uSd*40.); sky+=pearl*step(.80,r.x)*exp(-dot(f-(r-.5)*.6,f-(r-.5)*.6)*150.)*(.4+.6*sin(uT*2.*r.y+r.x*30.))*smoothstep(.1,-.4,v.y); float hill=smoothstep(.0,.03,v.y-.30-.10*fbm(vec3(v.x*2.2+uSd*5.,1.,1.))); sky*=1.-.86*hill; sky+=pearl*hill*.18*exp(-abs(v.x-mo.x+v.x*.0)*3.)*(.4+.6*vn(vec3(v.x*8.,v.y*60.,uT*1.5)));
    vec3 L=normalize(vec3(-.4,-.6,.7)); float sp=pow(max(0.,dot(reflect(-L,n),vec3(0,0,1))),60.); c=(sky*1.15+pearl*sp*1.1+(A*.6+pearl*.4)*clamp(h*.55,0.,1.)*(.35+.6*uLv))*m; c+=low*.05*m; c+=pearl*exp(-d*300.)*(.35+.5*uHit)*m; }
  else { c+=mix(A,pearl,.35)*(exp(-a*330.)*.42+air(u,26.)*(.05+.13*uLv+.07*uBig)*lum); } o=vec4(c*uOn*uK,1); }`;
export class Mirror {
  constructor(a, i) { this.rings = []; const f = i.f; this.m = [1 / f.a, 0, 0, 0, 1 / f.b, 0, -f.x / f.a, -f.y / f.b, 1]; if (f.square > .8 && f.square > f.oval) { const w = (f.x1 - f.x0) / 2, h = (f.y1 - f.y0) / 2; this.m = [1 / w, 0, 0, 0, 1 / h, 0, -(f.x0 + f.x1) / 2 / w, -(f.y0 + f.y1) / 2 / h, 1]; } this.f = f; }
  drop(v) { const f = this.f, a = R() * 6.283, r = Math.sqrt(R()) * .8; this.rings.push([f.x + Math.cos(a) * r * f.a, f.y + Math.sin(a) * r * f.b, 0, v]); if (this.rings.length > 8) this.rings.shift(); }
  go() { for (let i = 0; i < 4; i++) this.drop(1); } note(e) { this.drop(.35 + .75 * e.v); }
  step(dt, i) { for (const q of this.rings) q[2] += dt; this.rings = this.rings.filter(q => q[2] < 4.5); if (R() < dt * .35) this.drop(.4); void i; }
  draw(a, i) { const f = i.f, r = .15, D = new Float32Array(32); this.rings.forEach((q, k) => D.set(q, k * 4)); a.quad('mirror', GLASS, [f.x0 - r, f.y0 - r, f.x1 + r, f.y1 + r], i, { uRing: D, uIn: this.m }); }
}
