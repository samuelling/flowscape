// The wall is black basalt: hundreds of six-sided columns, with light somewhere behind them. They rise and sink in slow waves, carry the shape of what is really there,
// and squeeze the light out between them. As it gathers they close up and swell; then the middle caves in, and the light comes through in beams.
import { ROOM, NOISE, DOWN, UP } from './stage.js';
const FS = NOISE + ROOM + `
uniform sampler2D uCells; uniform vec2 uG0,uNc; uniform float uCs,uDeep,uOpen; uniform vec3 uKey,uSee; out vec4 o; const float Q=.8660254; const vec2 N0=vec2(1,0),N1=vec2(.5,Q),N2=vec2(-.5,Q);
vec4 cell(vec2 c){ float j=floor(c.y/Q+.5), i=floor(c.x-.5*mod(j,2.)+.5); return texelFetch(uCells,ivec2(clamp(vec2(i,j),vec2(0),uNc-1.)),0); }
vec2 home(vec2 q){ float j=floor(q.y/Q+.5), bd=9.; vec2 b=q; for(int k=-1;k<=1;k++){ float J=j+float(k), s=.5*mod(J,2.); vec2 c=vec2(floor(q.x-s+.5)+s,J*Q); float d=dot(q-c,q-c); if(d<bd){ bd=d; b=c; } } return b; }
// what is behind: slow fire, white where it is hottest
vec3 lava(vec2 p){ float f=fbm(vec3(p*2.6+vec2(0.,uT*.05),uT*.10)), g=fbm(vec3(p*6.5-f*2.4,uT*.17)), h=smoothstep(.30,.78,f*.62+g*.5); vec3 gold=mix(lift(uPal[2]),vec3(1.,.62,.22),.62), low=mix(lift(uPal[1]),vec3(1.,.20,.05),.45); gold*=gold; low*=low; return mix(low*.62,gold*1.75,h)+vec3(1.,.86,.62)*smoothstep(.70,1.,h)*1.2; }
float vein(vec2 p){ return smoothstep(.50,.74,fbm(vec3(p*1.9+vec2(uT*.03,-uT*.02),uT*.07))); }                                      // where it seeps through just now
// the way out of a column, going along dq: how far, and through which side
float leave(vec2 f,vec2 dq,out vec2 n){ vec3 d=vec3(dot(dq,N0),dot(dq,N1),dot(dq,N2)), s=sign(d), t=(.5*s-vec3(dot(f,N0),dot(f,N1),dot(f,N2)))/(abs(d)+1e-5)*s; if(t.x<=t.y&&t.x<=t.z){ n=N0*s.x; return t.x; } if(t.y<=t.z){ n=N1*s.y; return t.y; } n=N2*s.z; return t.z; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec3 e=uEye-uO[k]; vec3 E=vec3(dot(e,uA[k]),dot(e,uC[k]),dot(e,uN[k])); E.xy+=uSee.xy*E.z; vec2 S=(E.xy-p)/E.z; float z=uDeep,zo=-uDeep; vec2 q=(p+S*z-uG0)/uCs, dq=-S/uCs, c=home(q), n2=vec2(0); vec4 H=cell(c); int hit=0; float zh=zo;
  for(int i=0;i<26;i++){ H=cell(c); if(z<=H.x){ hit=i>0?2:1; zh=z; break; } vec2 nx; float m=max(0.,leave(q-c,dq,nx)); if(z-m<=H.x){ hit=1; q+=dq*(z-H.x); zh=H.x; break; } if(z-m<=zo){ q+=dq*(z-zo); break; } z-=m; q+=dq*m; c+=nx; n2=-nx; }
  vec2 f=q-c, xy=uG0+q*uCs, ce=uG0+c*uCs; vec3 X=vec3(xy,zh), V=normalize(E-X), L=uKey-X, cl=vec3(0); float r2=dot(L,L); L/=sqrt(r2); float glow=0.; vec3 deep=lava(xy), id=vec3(H.z,h22(c+7.));
  if(hit==1){ vec3 a=vec3(dot(f,N0),dot(f,N1),dot(f,N2)), b=abs(a)*2.; float ed=max(b.x,max(b.y,b.z)); vec2 en=b.x>=ed?N0*sign(a.x):b.y>=ed?N1*sign(a.y):N2*sign(a.z); float w=fwidth(ed)+.004, be=smoothstep(.86,.95,ed), gap=smoothstep(.965-w,.985,ed);
    vec2 gr=vec2(vn(vec3(xy*95.,H.z*9.)),vn(vec3(xy*95.+31.,H.z*9.)))-.5, ru=vec2(vn(vec3(xy*30.,3.)),vn(vec3(xy*30.+9.,3.)))-.5; vec3 n=normalize(vec3((id.yz-.5)*.20+f*.22+gr*.10+ru*.16+en*be*1.1,1.));
    float ao=1., rim=0.; for(int i=0;i<6;i++){ vec2 d=i<2?N0:i<4?N1:N2; if((i&1)==1) d=-d; float g=cell(c+d).x-H.x, s=dot(f,d)*2.; ao*=1.-.72*smoothstep(0.,.14,g)*smoothstep(-.2,1.,s); rim+=smoothstep(.004,.085,-g)*smoothstep(.70,1.,s); }
    float sh=1.; { vec2 sp=L.xy/uCs, sq=q, sc=c, nx; float sz=zh+.002; for(int i=0;i<9;i++){ float m=max(0.,leave(sq-sc,sp,nx)); sz+=L.z*m; sq+=sp*m; if(sz>uDeep) break; sc+=nx; float g=cell(sc).x; if(g>sz){ sh=smoothstep(.05,.0,g-sz)*.7; break; } } }
    float la=max(0.,dot(n,L)); vec3 R=reflect(-V,n); float sheen=pow(max(0.,dot(R,L)),14.)*.55+pow(max(0.,dot(R,L)),90.)*1.4; vec3 cold=mix(vec3(.55,.68,1.),lift(uPal[0]),.35), rock=vec3(.058,.060,.068)*(.6+.9*id.y)*(.65+.7*vn(vec3(xy*55.,1.)));
    float band=exp(-pow((R.y+.34-.10*sin(uT*.13))*5.,2.))*(.4+.6*vn(vec3(R.xy*6.,uT*.1))); cl=rock*(la*sh*2.1/(r2*1.7+.18)+.008)*ao*cold+cold*sheen*sh*.17*ao/(r2*1.5+.26)+mix(cold,deep,.4)*band*.030*ao;   // black glass, with something pale moving in it
    float ve=vein(ce), joint=gap*(.010+.55*ve*(.35+.65*uWind)+.50*H.y+.10*uOpen)*(.35+.65*ao), up=(H.x-zo)/(uDeep*2.); vec3 hot=lava(ce); cl*=1.-gap*.95; cl+=hot*rim*(.03+.24*ve+.24*H.y+.22*uOpen)*exp(-up*1.4)+hot*joint+hot*H.y*.10*exp(-(1.-ed)*4.5); cl+=hot*pow(max(0.,1.-up*2.4),2.)*(1.-ao*.75)*.8; glow=max(max(joint,rim*.25*uOpen),0.); }
  else if(hit==2){ vec3 n=vec3(n2,0.); vec2 tg=vec2(-n2.y,n2.x); float w=dot(f,tg)*1.732, ch=vn(vec3(zh*190.+id.y*40.,w*1.5,id.z*20.)); n=normalize(n+vec3(0,0,(ch-.5)*.9)+vec3(tg*w*.5,0.)); float a=max(dot(n,L),0.), dn=(zh-zo)/(uDeep*2.), top=H.x-zh; vec3 cold=mix(vec3(.55,.68,1.),lift(uPal[0]),.35); float eg=smoothstep(1.,.90,abs(w)); cl=vec3(.05,.052,.06)*(.35+1.1*ch)*cold*(a*1.3/(r2*1.7+.18)+.006)*eg; float li=(exp(-dn*5.2)*1.7+exp(-dn*14.)*1.4)*(.20+.60*vein(ce)+.70*H.y+.55*uOpen); cl+=mix(deep,deep*deep*vec3(1.,.8,.7),smoothstep(.05,.45,dn)*.6)*li*(.40+1.05*ch)*mix(.45,1.,eg); cl+=deep*exp(-top*90.)*.12*(H.y+uOpen); glow=li*.55; }
  else { cl=deep*(1.0+.9*uOpen); glow=1.; }
  float real=texture(uSurf,u).g; cl+=vec3(1.,.92,.8)*real*real*.030; o=vec4(cl*uK,1); }`;
// what is bright, dragged outwards from the middle: light coming through, seen in the air
const RAY = NOISE + `uniform sampler2D uSrc; uniform vec2 uTx,uMid; uniform float uLen,uGain; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx, d=(uMid-u)*uLen; float j=h21(gl_FragCoord.xy)-.5, w=0.; vec3 c=vec3(0); for(int i=0;i<18;i++){ float k=(float(i)+.5+j*step(.2,uLen))/18., a=1.-k*.78; c+=texture(uSrc,u+d*k).rgb*a; w+=a; } o=vec4(c/w*uGain,1); }`;
export class Organ {
  static early = [[FS], [DOWN], [RAY], [UP]];
  constructor(s) {
    const { S } = s, asp = s.e.asp; this.s = s; const cs = this.cs = 1 / 13.8, Q = .8660254; this.g0 = [-asp / 2 - cs, -.5 - cs]; this.nx = Math.ceil(asp / cs) + 4; this.ny = Math.ceil(1 / (cs * Q)) + 4; const n = this.nx * this.ny; this.C = new Float32Array(n * 4); this.V = new Float32Array(n); this.B = []; this.rings = []; this.t = Math.random() * 40; this.since = 99; this.open = 0; this.at = s.e.hub.slice();
    for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) { const x = this.g0[0] + (i + .5 * (j & 1)) * cs, y = this.g0[1] + j * Q * cs; let h = 0, m = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const [X, Y] = s.px(x + u * cs * .2, y + v * cs * .2), J = ((Y | 0) * S.mw + (X | 0)) * 4; if (X >= 0 && Y >= 0 && X < S.mw && Y < S.mh) { h += Math.max(-.5, Math.min(1.2, S.surf[J])); m++; } } let near = 9; for (const c of S.creases || []) near = Math.min(near, ...[0, .25, .5, .75, 1].map(t => { const p = s.p(...c.P[Math.round(t * (c.P.length - 1))]); return c.tall ? Math.abs(p[0] - x) : Math.abs(p[1] - y); })); this.B.push({ x, y, base: m ? h / m : 0, r: Math.random(), give: Math.min(1, near / cs / 2.2 + .10) }); this.C[(j * this.nx + i) * 4 + 2] = Math.random(); }
    this.T = s.G.tex({ w: this.nx, h: this.ny, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.deep = .34; this.resize();
  }
  resize() { const { s } = this; this.drop(); this.A = s.target(s.w, s.h); this.b = s.target(s.w >> 1, s.h >> 1); this.d = [0, 1].map(() => s.target(s.w >> 2, s.h >> 2)); }
  drop() { const { G } = this.s; G.free(this.A); G.free(this.b); this.d?.forEach(x => G.free(x)); }
  free() { this.s.G.free(this.T); this.drop(); }
  go(x, y, size) { this.rings.push({ x, y, t: 0, a: .20 * Math.min(1, size * .9 + .1), v: .95, w: .09 + .05 * size }); if (size >= 1) { this.rings.push({ x, y, t: -.5, a: -.26, v: .95, w: .13 }, { x, y, t: -1.1, a: .18, v: 1, w: .10 }); this.since = 0; this.at = [x, y]; } }
  step(dt, real, M) {
    const { s, C, V } = this; dt = Math.min(dt, .05); const t = this.t += dt, w = s.wind, [hx, hy] = s.e.hub, tall = Math.min(.12, s.tall * 1.1), a = s.e.aud, hd = s.e.hand; this.since += dt; const since = this.since; for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < 4.5); if (M.kick > .5 && !(this.beat > 0)) { this.beat = .24; this.rings.push({ x: hx, y: hy, t: 0, a: .060 * M.kick, v: .8, w: .08 }); } this.beat -= dt;
    const cave = Math.min(1, since / .22) * Math.exp(-Math.max(0, since - 3.4) * .42), reach = .16 + .40 * (1 - Math.exp(-since * 1.1)), [ax, ay] = this.at; this.open += (Math.max(cave, .10 + .10 * Math.sin(t * .23)) - this.open) * Math.min(1, dt * 9);
    this.B.forEach((b, i) => {
      const dx = b.x - hx, dy = b.y - hy, d = Math.hypot(dx, dy); let h = b.base * tall + .085 * Math.sin(b.x * 2.7 + t * .37 + 1.7 * Math.sin(b.y * 2.1 - t * .17)) + .060 * Math.sin(b.y * 4.6 - t * .53 + b.x * 1.9) + (b.r - .5) * .11 + (b.r > .9 ? .05 : 0), g = 0; h += (.05 * a[0] * Math.cos(d * 7 - t * 2.2) + .035 * a[1] * Math.sin(b.x * 9 + t * 1.3)) * 1.2;
      h += w * w * (.24 * Math.exp(-d * d * 7) + .02 + (b.r - .5) * .05); const D = Math.hypot(b.x - ax, b.y - ay), hole = cave * Math.exp(-((D / reach) ** 4)); h -= hole * (b.r > .80 ? .06 : .20 + .20 * b.r); g += hole * (b.r > .80 ? .25 : .55);
      for (const r of this.rings) if (r.t > 0) { const q = Math.hypot(b.x - r.x, b.y - r.y), e = Math.exp(-(((q - r.t * r.v) / r.w) ** 2)) * Math.exp(-r.t * .5); h += r.a * e; g += Math.abs(r.a) * e * 3.6; }
      if (hd?.k > .05) { const q = Math.hypot(b.x - hd.x, b.y - hd.y), e = hd.k * Math.exp(-q * q * 55); h -= (.13 + .12 * (hd.grip || 0)) * e; g += e * .55; }
      h = Math.max(-this.deep * .97, Math.min(this.deep * .97, h * b.give)); const j = i * 4; V[i] += ((h - C[j]) * 120 - V[i] * 15) * dt; C[j] += V[i] * dt; C[j + 1] += (Math.min(1.2, g) - C[j + 1]) * Math.min(1, dt * (g > C[j + 1] ? 16 : 2.2)); C[j + 2] = b.r;
    });
  }
  draw(U, c) {
    const { s, A, b, d } = this, { g, G } = s, [x0, , x1] = s.box, t = this.t, px = T => [1 / T.w, 1 / T.h], [hx, hy] = this.since < 9 ? this.at : s.e.hub; g.bindTexture(g.TEXTURE_2D, this.T.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, this.nx, this.ny, g.RGBA, g.FLOAT, this.C);
    s.plain(); G.draw(s.prog('organ', FS), A, A.w, A.h, { ...U, uCells: this.T, uG0: this.g0, uNc: [this.nx, this.ny], uCs: this.cs, uDeep: this.deep, uOpen: this.open, uSee: [.62 * Math.sin(t * .11), .46 + .14 * Math.sin(t * .15 + 1), 0], uKey: [(x0 + x1) / 2 + (x1 - x0) * .55 * Math.sin(t * .17), -.60 + .16 * Math.sin(t * .23), .40] });
    G.draw(s.prog('down', DOWN), b, b.w, b.h, { uSrc: A, uTx: px(b), uPx: px(A).map(v => v * .8), uCut: .8 }); G.draw(s.prog('down', DOWN), d[0], d[0].w, d[0].h, { uSrc: b, uTx: px(d[0]), uPx: px(b).map(v => v * .8), uCut: 0 });
    const mid = [hx / s.e.asp + .5, hy + .5], R = s.prog('ray', RAY); G.draw(R, d[1], d[1].w, d[1].h, { uSrc: d[0], uTx: px(d[1]), uMid: mid, uLen: .62, uGain: 1 }); G.draw(R, d[0], d[0].w, d[0].h, { uSrc: d[1], uTx: px(d[0]), uMid: mid, uLen: .09, uGain: 1 });
    s.add(); G.draw(s.prog('copy'), c, c.w, c.h, { uSrc: A, uTx: px(c), uFit: [1, 1], uGain: 1, uPow: 1 }); G.draw(s.prog('up', UP), c, c.w, c.h, { uSrc: d[0], uTx: px(c), uPx: px(d[0]), uGain: .22 + 1.15 * this.open }); s.plain();
  }
}
