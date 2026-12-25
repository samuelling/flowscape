// Sound figures. In 1787 a man in Wittenberg strewed fine sand on a brass plate and drew a violin bow along its edge, and the sand walked to where the plate stood still. Here the plate is your wall, as large as the light.
// The figures are really worked out for this wall. First comes the one that a bare plate would show, and then it is allowed to keep only what a plate with your things on it could do: every strong real edge holds the wall fast there, so the lines bend towards it, run along it and go round.
// The higher the sound, the finer the figure. When the sound changes, a quarter of a million grains let go and find the new lines. A beat makes them jump, and what jumps glows. Part of the sand lies along your real edges all the time, and when it is quiet all of it falls down, and stays on your shelves.
// And if you put a finger on the wall there is a line through your finger, as there would be on the plate.
import { NOISE, ROOM } from './stage.js';
import { Reader } from './reader.js';
import { outlines } from './flight.js';
import { ground } from './ground.js';
const { sin, cos, abs, min, max, hypot, floor, round, exp, sqrt, PI } = Math, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const FW = 256, FH = 144, HOPS = 8;

// How a wall rings. A sound is a sum of cosines over the light; what holds it at the real edges is a wall that the sum has to pay for, and of everything that fits, only what has about the right pitch is kept: that is a filter, and it is worked out a term at a time, so nobody has to wait for it
export class Figures {
  constructor(s) {
    this.s = s; const [x0, y0, x1, y1] = s.box, W = outlines(s), w = this.w = x1 - x0, t = this.t = y1 - y0, gx = this.gx = 176, gy = this.gy = 104, asp = s.e.asp; this.list = new Map(); this.todo = []; this.hold = new Float32Array(gx * gy);
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const X = x0 + (i + .5) / gx * w, Y = y0 + (j + .5) / gy * t, a = clamp((X / asp + .5) * W.w | 0, 0, W.w - 1), b = clamp((Y + .5) * W.h | 0, 0, W.h - 1), d = max(0, W.D[b * W.w + a] - .002) / .0078; this.hold[j * gx + i] = exp(-d * d); }
  }
  free() { for (const f of this.list.values()) this.s.G.free(f.tex); this.list.clear(); }
  // two that sound the same on a bare plate, one of them lying and one standing, near a pitch K. Left and right are alike, above and below are not. None is used twice
  pair(K) {
    const { w, t } = this, used = this.used ||= new Set(); let best = null, low = 1e9; for (const o of [0, 1]) { const L = []; for (let m = o; m * PI / w < K + 4; m += 2) for (let n = 0; n * PI / t < K + 4; n++) if (m + n > 1) L.push([m, n, hypot(m * PI / w, n * PI / t), m / w > n / t]);
      for (const a of L) if (a[3]) for (const b of L) if (!b[3] && abs(a[0] - b[0]) > 1 && abs(a[1] - b[1]) > 1) { const c = abs(a[2] - b[2]) + abs((a[2] + b[2]) / 2 - K) * .8 + R() * .9 + (used.has(a.slice(0, 2) + '/' + b.slice(0, 2)) ? 9 : 0) + (b[0] === 0 ? .8 : 0) + (a[1] === 0 ? .5 : 0); if (c < low) { low = c; best = [a, b, R() < .5 ? 1 : -1]; } } } used.add(best[0].slice(0, 2) + '/' + best[1].slice(0, 2)); return best;
  }
  // K: how fine. Asked for by name, so that the same one is not made twice
  ask(key, K) { if (!this.list.has(key)) { const f = { K, tex: null, key }; this.list.set(key, f); this.todo.push({ f, go: this.make(f) }); } return this.list.get(key); }
  work(ms) { const t = performance.now(); while (this.todo.length && performance.now() - t < ms) if (this.todo[0].go.next().done) this.todo.shift(); }
  *make(f) {
    const { w, t, gx, gy, hold } = this, [A, B, sg] = this.pair(f.K), k0 = (A[2] + B[2]) / 2, top = k0 * 1.32 + 15, V0 = 70 * k0 + 2.4 * k0 * k0, wide = 3.1 + k0 * .02, a = [], b = []; for (let m = 0; m * PI / w <= top; m++) for (let n = 0; n * PI / t <= top; n++) if (hypot(m * PI / w, n * PI / t) <= top) { a.push(m); b.push(n); }
    const N = a.length, P = 2 * max(...a) + 1, Q = 2 * max(...b) + 1, M = new Float32Array(Q * P), H = new Float32Array(N * N), half = new Float32Array(gy * P), wave = (n, m) => { const T = new Float32Array(n * m); for (let i = 0; i < m; i++) for (let p = 0; p < n; p++) T[i * n + p] = cos((i + .5) / m * p * PI); return T; }, cx = wave(P, gx); yield;
    for (let j = 0; j < gy; j++) { for (let i = 0; i < gx; i++) { const v = hold[j * gx + i] / gx; if (v > 1e-6) for (let p = 0; p < P; p++) half[j * P + p] += v * cx[i * P + p]; } if (j % 40 === 39) yield; } yield;
    for (let q = 0; q < Q; q++) for (let j = 0; j < gy; j++) { const c = cos((j + .5) / gy * q * PI) / gy; for (let p = 0; p < P; p++) M[q * P + p] += half[j * P + p] * c; } yield;
    const n_ = i => (a[i] ? 1 : Math.SQRT1_2) * (b[i] ? 1 : Math.SQRT1_2), top2 = top * top + V0; for (let i = 0; i < N; i++) { for (let j = 0; j <= i; j++) { const am = abs(a[i] - a[j]), ap = a[i] + a[j], bm = abs(b[i] - b[j]) * P, bp = (b[i] + b[j]) * P, v = (M[bm + am] + M[bm + ap] + M[bp + am] + M[bp + ap]) * n_(i) * n_(j) * V0 + (i === j ? (a[i] * PI / w) ** 2 + (b[i] * PI / t) ** 2 : 0); H[i * N + j] = H[j * N + i] = v * 2 / top2 - (i === j ? 1 : 0); } if (i % 40 === 39) yield; }
    // the filter, as a sum of polynomials that are easy to go on with
    const C = [], G = 420, F = Array.from({ length: G }, (_, i) => exp(-(((sqrt((cos((i + .5) / G * PI) + 1) / 2 * top2) - k0) / wide) ** 2) / 2)); for (let j = 0; j < 160; j++) { let q = 0; for (let i = 0; i < G; i++) if (F[i] > 1e-6) q += F[i] * cos((i + .5) / G * j * PI); C.push(q / G * (j ? 2 : 1)); if (j % 40 === 39) yield; } let last = 159; while (last > 8 && abs(C[last]) < .0022) last--;
    let u0 = new Float32Array(N), u1 = new Float32Array(N); const o = new Float32Array(N), at = q => { for (let i = 0; i < N; i++) if (a[i] === q[0] && b[i] === q[1]) return i; return 0; }, mul = (x, y) => { for (let i = 0; i < N; i++) { let q = 0; const r = i * N; for (let j = 0; j < N; j++) q += H[r + j] * x[j]; y[i] = q; } }; u0[at(A)] = 1; u0[at(B)] = sg; mul(u0, u1); for (let i = 0; i < N; i++) o[i] = C[0] * u0[i] + C[1] * u1[i];
    for (let j = 2; j <= last; j++) { const u2 = new Float32Array(N); mul(u1, u2); for (let i = 0; i < N; i++) { u2[i] = 2 * u2[i] - u0[i]; o[i] += C[j] * u2[i]; } u0 = u1; u1 = u2; if (j % 3 === 0) yield; } yield;
    // as a picture; and everywhere it swings about as far, so that no place is left out
    const am = max(...a) + 1, bm = max(...b) + 1, S = new Float32Array(bm * am), row = new Float32Array(FH * am), U = new Float32Array(FW * FH); for (let i = 0; i < N; i++) S[b[i] * am + a[i]] = o[i] * n_(i); for (let y = 0; y < FH; y++) for (let n = 0; n < bm; n++) { const c = cos((y + .5) / FH * n * PI); for (let m = 0; m < am; m++) row[y * am + m] += S[n * am + m] * c; } yield; const px = wave(am, FW); for (let y = 0; y < FH; y++) { for (let x = 0; x < FW; x++) { let q = 0; for (let m = 0; m < am; m++) q += row[y * am + m] * px[x * am + m]; U[y * FW + x] = q; } if (y % 40 === 39) yield; } yield;
    let E = U.map(v => v * v), Z = new Float32Array(FW * FH), all = 0; for (const v of E) all += v; all /= E.length; const r = clamp(round(2.1 / k0 * FH), 3, 40); for (let q = 0; q < 2; q++) { for (let y = 0; y < FH; y++) { const o = y * FW; let c = 0; for (let x = -r; x <= r; x++) c += E[o + clamp(x, 0, FW - 1)]; for (let x = 0; x < FW; x++) { Z[o + x] = c / (2 * r + 1); c += E[o + min(FW - 1, x + r + 1)] - E[o + max(0, x - r)]; } } for (let x = 0; x < FW; x++) { let c = 0; for (let y = -r; y <= r; y++) c += Z[clamp(y, 0, FH - 1) * FW + x]; for (let y = 0; y < FH; y++) { E[y * FW + x] = max(0, c / (2 * r + 1)); c += Z[min(FH - 1, y + r + 1) * FW + x] - Z[max(0, y - r) * FW + x]; } } }
    for (let i = 0; i < U.length; i++) U[i] /= sqrt(max(0, E[i])) + .10 * sqrt(all) + 1e-9; const T = new Float32Array(FW * FH * 4), ex = FW / this.w / 2, ey = FH / this.t / 2; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const k = y * FW + x, l = max(0, x - 1), rr = min(FW - 1, x + 1), d = max(0, y - 1), e = min(FH - 1, y + 1); T[k * 4] = U[k]; T[k * 4 + 1] = (U[y * FW + rr] - U[y * FW + l]) * ex * 2 / (rr - l); T[k * 4 + 2] = (U[e * FW + x] - U[d * FW + x]) * ey * 2 / (e - d); const q = sqrt(max(0, E[k])); T[k * 4 + 3] = q / (q + .10 * sqrt(all) + 1e-9); }
    f.k0 = k0; f.half = PI / k0; f.tex = this.s.G.tex({ w: FW, h: FH, data: T, ifmt: 'RGBA16F' }); f.terms = last; f.n = N; f.pairs = [A, B, sg];
  }
}

// One moment in the life of a grain. xy: where it is, zw: how fast. uBox: the light. uFg: from one figure to the next, how far, how much of the sand is up on the wall, how loose it is. uWd: how thick the lines lie, before and after
// uHit: a beat: how hard, and where from. uHop: notes that make the sand on the shelves jump: where, how hard, how wide. uFinger: a finger on the plate
const GO = NOISE + `uniform sampler2D uP,uA_,uB_,uSdf,uLand; uniform vec4 uBox,uFg,uHit,uHop[${HOPS}],uFinger,uLean,uAir; uniform vec2 uWd; uniform float uThick; uniform float uAsp,uStep,uT,uNew; uniform int uRow; out vec4 o;
vec2 U(vec2 p){ return p/vec2(uAsp,1.)+.5; }
// four numbers for every grain that are as good as thrown, and the same on every machine
vec4 rnd(uint n){ uvec4 v=uvec4(n,n^0x9e3779b9u,n*0x85ebca6bu+1u,n+0xc2b2ae35u)*1664525u+1013904223u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; v^=v>>16u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; return vec4(v>>8u)/16777216.; }
// how far the wall swings here, and which way that grows. Under a finger it cannot swing, so the line that is nearest comes over to it. uLean: which way that one lies, how far around the finger is felt, and how much the wall leans that way
vec3 figure(vec2 p,float k,float hw){ vec2 u=(p-uBox.xy)/uBox.zw; vec3 F=mix(texture(uA_,u).xyz,texture(uB_,u).xyz,k); if(uFinger.z>.01){ vec2 f=p-uFinger.xy; float w=uFinger.z*exp(-dot(f,f)/uLean.z),b=uFinger.w+uLean.w*dot(f,uLean.xy); F=vec3(F.x-b*w,F.yz-uLean.w*uLean.xy*w+b*2.*f/uLean.z*w); } return F; }
// which way it is away from the nearest real edge, and how far
vec3 rim(vec2 p){ vec2 x=vec2(1.5/360.,0.),b=U(p); vec2 g=vec2(texture(uSdf,U(p+x.xy)).r-texture(uSdf,U(p-x.xy)).r,texture(uSdf,U(p+x.yx)).r-texture(uSdf,U(p-x.yx)).r); return vec3(g/max(length(g),1e-4),texture(uSdf,b).r); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); float id=float(c.y*uRow+c.x); vec4 s=texelFetch(uP,c,0); vec4 t1=rnd(uint(c.y*uRow+c.x)),t2=rnd(uint(c.y*uRow+c.x)+0x20000000u); vec2 g1=t1.xy,g2=t1.zw,j=h22(gl_FragCoord.xy*.37+fract(uT*7.13)*97.)*2.-1.; vec2 home=uBox.xy+g1*uBox.zw; float dt=uStep;
  if(uNew>.5){ o=vec4(home.x,uBox.y-.02-g2.y*.3,0.,0.); vec2 l=texture(uLand,U(vec2(home.x,mix(uBox.y,uBox.y+uBox.w,g1.y)))).rg; if(l.r<2.) o.y=l.r-.0015-pow(g2.x,1.6)*.013*l.g; else o.y=2.; return; }
  vec2 p=s.xy,v=s.zw; float r=g2.x,edge=step(.80,g2.y);
  // ---- a few of them are only dust, and hang in the lamplight
  if(id<uAir.w){ vec2 w=vec2(vn(vec3(p*2.3,uT*.11+g1.x*3.)),vn(vec3(p*2.3+7.7,uT*.11+g1.y*3.)))-.5; vec2 f=w*.085+vec2(.004,.010-.018*g2.x)+uHit.x*.05*(p-uHit.yz)/(.08+dot(p-uHit.yz,p-uHit.yz)*4.); v+=(f-v)*min(1.,dt*1.6); p+=v*dt; vec2 q=(p-uBox.xy)/uBox.zw; if(q.x<-.02||q.x>1.02||q.y<-.02||q.y>1.02||abs(p.x)>8.) p=home; o=vec4(p,v); return; }
  if(r<uFg.w){
    // ---- up on the wall. Every grain has a place it comes from, and belongs to the line that is nearest to that
    float k=uFg.y,hw=mix(uWd.x,uWd.y,k),half_=max(.03,(hw-.0022)/.058/uThick),q=(t2.x+t2.y+t2.z+t2.w-2.)*.92; vec2 hu=(home-uBox.xy)/uBox.zw; float dh=texture(uSdf,U(home)).r; if(edge>.5&&dh>.075+.05*r) edge=0.; if(mix(texture(uA_,hu).w,texture(uB_,hu).w,k)<.50+.22*r) edge=1.;
    vec2 T=home; if(edge<.5){ vec3 f; float G; for(int i=0;i<6;i++){ f=figure(T,k,hw); G=max(length(f.yz),1e-3); if(i<5) T-=f.yz/G*(clamp(f.x/G,-half_*.5,half_*.5)-q*hw);
      // and once it is there it goes a little way along the line, or there would be less where two lines cross
      if(i==2) T+=vec2(-f.z,f.y)/G*(fract(t2.w*977.)-.5)*half_*1.5; }
      // here and there the wall hardly swings and yet has no line. Then it had better go to something real
      if(abs(f.x)/G>hw*2.2+half_*.08){ edge=1.; T=home; } }
    if(edge>.5) for(int i=0;i<4;i++){ vec3 e=rim(T); T-=e.xy*(e.z-abs(q)*.0042); }
    vec2 want=(T-p)*uFg.z; float loud=edge>.5?.6:abs(figure(p,k,hw).x); want*=min(1.,1.9/max(length(want),1e-3)); v+=(want-v)*(1.-exp(-dt*15.)); v+=j*(uHit.x*(.35+.9*fract(r*31.7))*(.35+.65*loud)*1.5+uFg.x*.020*(.3+loud)); p+=v*dt+j*(.00010+uFg.x*.0006*loud);
    if(p.y>.9||abs(p.x)>4.){ p=home; v=vec2(0); }
  } else {
    // ---- it falls, and lies where it falls
    vec2 l=texture(uLand,U(clamp(p,uBox.xy,uBox.xy+uBox.zw))).rg; float rest=l.r-.0015-pow(fract(r*13.7),1.6)*.013*l.g; bool lies=abs(p.y-rest)<.004&&abs(v.y)<.06; for(int i=0;i<${HOPS};i++){ vec4 h=uHop[i]; if(h.y<.001) continue; float x=(p.x-h.x)/h.z; if(p.y>rest-.02) v+=vec2(j.x*.10,-.62*(.25+.75*fract(r*57.3)))*h.y*exp(-x*x); lies=false; }
    if(!lies||abs(v.y)>.004){ v.y+=1.15*dt*(.8+.4*g1.x); v*=exp(-dt*vec2(1.5,.75)); v.x+=(vn(vec3(p*5.,uT*.5))-.5)*.22*dt; p+=v*dt; if(l.r<2.&&p.y>=rest&&v.y>=0.){ p.y=rest; v=vec2(0); } if(p.y>uBox.y+uBox.w+.03) p.y=min(p.y,uBox.y+uBox.w+.05); } else p.y+=(rest-p.y)*min(1.,dt*8.);
  }
  o=vec4(p,v); }`;
// a grain as light: how much of it lies still, and how much is on its way
const DOT_V = NOISE + `uniform sampler2D uP; uniform float uAsp,uSz,uT; uniform int uRow; uniform vec4 uAir,uBox; flat out vec4 c; void main(){ ivec2 i=ivec2(gl_VertexID%uRow,gl_VertexID/uRow); vec4 s=texelFetch(uP,i,0); float id=float(gl_VertexID),sp=length(s.zw),r=h21(vec2(id*.017+1.1,mod(id,613.)*.31)),hot=smoothstep(.05,.55,sp),gl=h21(vec2(mod(id,1009.)*.13,floor(uT*9.+r*40.)*.37)); bool dust=id<uAir.w; float fl=step(.9935,gl)*7.; c=dust?vec4(0,0,0,uAir.z*(.35+1.3*r)*(1.+fl*.5)):vec4((1.-hot)*(1.+fl*.8),hot*(1.+fl*.5),fl*.10,0.); gl_Position=vec4(s.x*2./uAsp,s.y*2.,0,1); gl_PointSize=dust?uSz*(1.+1.4*r*r):uSz*(.8+.45*r); if(abs(s.x)>uAsp*.52||abs(s.y)>.52) gl_Position=vec4(9,9,9,1); }`;
const DOT_F = `flat in vec4 c; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); o=c*max(0.,1.-d*.85); }`;
// Sand in the light of a lamp that stands low, so that every line has a bright side and a dark one. uC1: what lies still, uC2: what is moving, uCw: what glints. uLp: where the lamp is, how bright. uHow: how much a grain counts, what light there is without the lamp, how round the lines look, the wall itself
const SHOW_ = NOISE + ROOM + `uniform sampler2D uDen,uSoft; uniform vec3 uC1,uC2,uCw,uC3; uniform vec4 uLp,uHow,uAir; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } vec4 d=texture(uDen,u)*uHow.x,b=texture(uSoft,u)*uHow.x; vec2 e=uTx*2.; float dx=(texture(uSoft,u+vec2(e.x,0)).r+texture(uSoft,u+vec2(e.x,0)).g-texture(uSoft,u-vec2(e.x,0)).r-texture(uSoft,u-vec2(e.x,0)).g)*uHow.x,dy=(texture(uSoft,u+vec2(0,e.y)).r+texture(uSoft,u+vec2(0,e.y)).g-texture(uSoft,u-vec2(0,e.y)).r-texture(uSoft,u-vec2(0,e.y)).g)*uHow.x;
  vec3 n=normalize(vec3(-dx*uHow.z,-dy*uHow.z,1.)),L=vec3(uLp.xy-p,uLp.z); float l2=dot(L,L); L/=sqrt(l2); float far=uLp.w/(.55+l2*.80),k=max(0.,dot(n,L)),lum=.42+.58*S.a; float q=1.-exp(-(d.r+b.r*.35)*1.15),m=1.-exp(-(d.g+b.g*.30)*1.25);
  float rim=max(0.,dot(n,normalize(vec3(-L.xy,.42)))); vec3 c=uC1*q*(far*(pow(k,2.6)*1.9+.05)+uHow.y)+uC2*m*(uHow.y*1.7+far*(.42+.75*k))+uCw*(d.b*(.4+far)); c+=mix(uC1,uCw,.5)*q*q*pow(max(0.,k),14.)*far*1.1;
  // what comes in at the window, from the other side
  c+=uC3*q*rim*rim*uAir.w;
  // the dust, only where the lamp reaches
  c+=mix(uC3,uCw,.4)*d.a*exp(-l2*2.1)*uAir.y;
  // and a little of the lamp on what is really there
  { int w=wallOf(u); vec3 f=facing(u,w,1.5),D=normalize(uA[w]*(uLp.x-p.x)+uC[w]*(uLp.y-p.y)+uN[w]*uLp.z); float a=max(0.,dot(f,D)-.35-uLp.z*.5),ed=smoothstep(.15,.9,S.g); c+=(mix(uC1,uC2,.5)*(a*a*.9*(.25+ed)+ed*.10)*min(far,1.4)+uC3*ed*max(0.,dot(f,normalize(-uA[w]*(uLp.x-p.x)-uC[w]*(uLp.y-p.y)+uN[w]*.5))-.3)*.35)*uHow.w; }
  o=vec4(max(c,0.)*lum*uK,1.); }`;
const SOFT = `uniform sampler2D uSrc; uniform vec2 uTx,uPx; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 c=texture(uSrc,u)*4.; for(int i=0;i<4;i++){ vec2 a=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); c+=texture(uSrc,u+a*uPx*1.3)*2.+texture(uSrc,u+vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)*uPx*2.6); } o=c/16.; }`;

// For every place: how far down the next thing is that something can lie on, and how much room there is on it
export function landing(s) {
  s.lines ||= {}; if (s.lines.L7) return s.lines.L7; const w = 480, h = 270, asp = s.e.asp, T = new Float32Array(w * h * 4), L = ground(s).lines(s.box), y1 = s.box[3], floor_ = L.some(l => l.x1 - l.x0 > (s.box[2] - s.box[0]) * .5 && min(l.y0, l.y1) > y1 - .16);
  for (let i = 0; i < w; i++) { const x = ((i + .5) / w - .5) * asp, on = []; for (const l of L) if (x > l.x0 - .002 && x < l.x1 + .002) { const q = (x - l.x0) / (l.x1 - l.x0), y = mix(l.y0, l.y1, clamp(q)), room = min(1, min(x - l.x0, l.x1 - x) / .02 + .15); on.push([y, room]); } if (!floor_) on.push([y1 - .004, 1]); on.sort((a, b) => a[0] - b[0]); for (let j = 0; j < h; j++) { const y = (j + .5) / h - .5, f = on.find(q => q[0] > y - .002), k = (j * w + i) * 4; T[k] = f ? f[0] : 3; T[k + 1] = f ? f[1] : 0; } }
  return s.lines.L7 = s.G.tex({ w, h, data: T, ifmt: 'RGBA16F', filter: 'NEAREST' });
}

export class Sand {
  constructor(s, { many = 480 } = {}) {
    this.s = s; const { G } = s; this.N = many; const F = G.floatRT ? 'RGBA32F' : 'RGBA16F'; this.P = [0, 1].map(() => G.target({ w: many, h: many, ifmt: F, filter: 'NEAREST' })); this.F = new Figures(s); this.land = landing(s); this.new = 1; this.t = R() * 60; this.a = this.b = null; this.k = 1; this.up = 0; this.want = 0; this.loose = 0; this.hit = [0, 0, 0, 0]; this.hops = []; this.resize(); this.rate = 7.5; this.left = 0; this.dust = 0; this.thick = 1; this.finger = [9, 9, 0, 0]; this.lean = [1, 0, 1, 0];
  }
  resize() { const { G, w, h } = this.s; G.free(this.D); G.free(this.S); this.D = this.s.target(w, h); this.S = this.s.target(max(8, w >> 1), max(8, h >> 1)); }
  free() { const { G } = this.s; for (const p of this.P) G.free(p); G.free(this.D); G.free(this.S); this.F.free(); }
  // the next figure. Until it has been worked out the old one stays
  to(f, over = .55) { if (!f || this.next === f || this.b === f && !this.next) return; this.next = f; this.over = over; }
  jump(v, x = 0, y = 0) { this.hit = [max(this.hit[0], v), x, y, 0]; }
  hop(x, v, r = .13) { this.hops.push([x, v, r, 0]); if (this.hops.length > HOPS) this.hops.shift(); }
  // want: how much of it is up on the wall
  step(dt, real) { this.t += real; this.F.work(this.b ? 3 : 14); if (this.next?.tex && this.k > .6) { this.a = this.b || this.next; this.b = this.next; this.next = null; this.k = this.a === this.b ? 1 : 0; } if (this.k < 1) this.k = min(1, this.k + real / (this.over || .5)); const d = (this.b ? this.want : 0) - this.up; this.up += clamp(d, -real * .55, real * .34); this.left = min(this.left + real, .05); }
  simulate() {
    const { s } = this, { G, g } = s, [x0, y0, x1, y1] = s.box, N = this.N; g.disable(g.BLEND); const one = this.a?.tex || this.blank(), two = this.b?.tex || one, H = s.e.hand, hp = new Float32Array(HOPS * 4); this.hops.forEach((q, i) => hp.set(q, i * 4)); let n = clamp(round(this.left * 60), 1, 3); const h = min(1 / 40, this.left / n); this.left = 0; const ef = f => f ? .0022 + f.half * .058 * this.thick : .02, wv = ease(this.k); if (H && this.b?.tex) this.touch(H.x, H.y, ease(H.k), ef(this.b)); else this.finger[2] = 0;
    for (let i = 0; i < n; i++) { G.draw(s.prog('sandGo', GO), this.P[1], N, N, { uP: this.P[0], uA_: one, uB_: two, uSdf: outlines(s).tex, uLand: this.land, uBox: [x0, y0, x1 - x0, y1 - y0], uFg: [this.loose, wv, this.rate, this.up], uHit: i ? [0, 0, 0, 0] : this.hit, uHop: i ? new Float32Array(HOPS * 4) : hp, uFinger: this.finger, uLean: this.lean, uAir: [0, 0, 0, this.dust ? 2600 : 0], uWd: [ef(this.a), ef(this.b)], uThick: this.thick, uAsp: s.e.asp, uStep: h, uT: this.t + i * h, uNew: this.new, uRow: N }); this.P.reverse(); this.new = 0; } this.hit = [0, 0, 0, 0]; this.hops = [];
  }
  blank() { return this.none ||= this.s.G.tex({ w: 1, h: 1, data: new Float32Array([1, .001, .001, 1]), ifmt: 'RGBA16F' }); }
  // a finger: how far the wall would swing there, and where the nearest line is
  touch(x, y, k, hw) {
    const v = this.value(x, y), was = this.lean, fresh = this.finger[2] < .02; let far = .5, dx = was[0], dy = was[1]; for (let i = 0; i < 32; i++) { const c = cos(i / 16 * PI), q = sin(i / 16 * PI); for (let r = .008; r < far; r += .008) if (this.value(x + c * r, y + q * r) * v <= 0) { far = r; dx = c; dy = q; break; } }
    const to = [dx, dy, max(far * .9, hw * 3) ** 2, v / max(far, .02) * .40]; this.lean = fresh ? to : was.map((a, i) => mix(a, to[i], .35)); this.finger = [x, y, k, v];
  }
  // how far the wall swings at a place, read off the picture that was drawn for it. (Kept small: only for a finger)
  value(x, y) { const f = this.b, [x0, y0, x1, y1] = this.s.box; if (!f.cpu) { const { g } = this.s, fb = g.createFramebuffer(), D = new Float32Array(FW * FH * 4); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, f.tex.t, 0); if (g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE) g.readPixels(0, 0, FW, FH, g.RGBA, g.FLOAT, D); g.deleteFramebuffer(fb); f.cpu = D; } const X = clamp((x - x0) / (x1 - x0) * FW - .5, 0, FW - 1.001), Y = clamp((y - y0) / (y1 - y0) * FH - .5, 0, FH - 1.001), i = X | 0, j = Y | 0, D = f.cpu, k = (j * FW + i) * 4; return mix(mix(D[k], D[k + 4], X - i), mix(D[k + FW * 4], D[k + FW * 4 + 4], X - i), Y - j) || 0; }
  // C: what lies still, what moves, what glints, the lamp on the wall. lamp: x, y, height, how bright. how: light without the lamp, how round, how much of the wall itself, dust
  draw(U, c, C, lamp, { amb = .12, round: rd = 1, wall = 0, dust = 0, window: wn = .5 } = {}) {
    const { s } = this, { G, g } = s, N = this.N; this.dust = dust > 0; this.simulate(); g.bindFramebuffer(g.FRAMEBUFFER, this.D.f); g.viewport(0, 0, c.w, c.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); s.add(); const px = max(1.5, c.h * .0021); G.bind(s.prog('sandDots', DOT_F, DOT_V), this.D, c.w, c.h, { uP: this.P[0], uAsp: s.e.asp, uSz: px, uT: this.t, uRow: N, uAir: [0, 0, dust, dust > 0 ? 2600 : 0], uBox: s.box }); g.drawArrays(g.POINTS, 0, N * N); s.plain();
    G.draw(s.prog('sandSoft', SOFT), this.S, this.S.w, this.S.h, { uSrc: this.D, uTx: [1 / this.S.w, 1 / this.S.h], uPx: [1 / c.w, 1 / c.h] }); s.add(); G.draw(s.prog('sandShow', SHOW_), c, c.w, c.h, { ...U, uDen: this.D, uSoft: this.S, uC1: C[0], uC2: C[1], uCw: C[2], uC3: C[3] || C[0], uLp: lamp, uHow: [.62 * (230400 / (N * N)) * (c.h / 720) ** 2 * (1.5 / px) ** 2 * 1, amb, rd * .9, wall], uAir: [0, 1, 0, wn] }); s.plain();
  }
}
Sand.early = [[GO], [DOT_F, DOT_V], [SOFT], [SHOW_]];

// By itself, to any music: the louder and the higher, the finer the figure
export const FINE = [8, 11.5, 15.5, 19.5, 24, 29, 35, 45];
export class SoundFigures {
  static soft = .25;
  static get early() { return Sand.early; }
  constructor(s) { this.s = s; this.read = new Reader(s); this.sand = new Sand(s); this.t = 0; this.at = R() * 6.28; this.high = .3; this.lv = .3; this.since = 0; this.n = 0; this.name = ''; const F = this.sand.F; this.set = FINE.map((K, i) => F.ask('a' + i, K)); this.now = this.set[2]; this.sand.to(this.now, .8); this.sand.want = 1; this.beat = 0; }
  free() { this.sand.free(); } resize() { this.sand.resize(); }
  go(x, y, size = 1) { this.sand.jump(.6 + .7 * size, x, y); this.other(); }
  // another one of about the same fineness. New ones are made while the old ones are shown
  other(by = 0) { const F = this.sand.F, k = clamp(round(this.high * 7 + by + (R() - .5) * 2.2), 0, 7); let f = this.set[k]; if (f === this.now) f = this.set[clamp(k + (R() < .5 ? -1 : 1), 0, 7)]; if (!f.tex) return; this.now = f; this.sand.to(f, .45); this.since = 0; if (F.todo.length < 2 && R() < .7) { const i = this.set.indexOf(f), nf = F.ask('n' + this.n++, FINE[i] * (.93 + .14 * R())); this.swap = [i, nf]; } }
  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, lv = M.level ?? .4, to = (k, v, r) => { this[k] += (v - this[k]) * min(1, real * r); }; this.t += real; this.since += real; to('lv', lv, 3); let hi = 0, c = 0, turn = false;
    for (const e of A.due) { const v = e.v ?? .5; if (e.k === 'hit') this.sand.jump(.16 + .50 * v, ...this.s.e.hub); else if (e.k === 'snap') this.sand.jump(.10 * v, ...this.s.e.hub); else if (e.k === 'tone' || e.k === 'chord' || e.k === 'cue') turn = true; if (e.m) { hi += e.m; c++; if (e.k === 'tune' || e.k === 'bell') this.sand.jump(.05 + .10 * v, ...this.s.e.hub); } }
    if (c) to('high', clamp((hi / c - 44) / 40) * .55 + .45 * clamp(this.lv * 1.2) * ({ climb: .5 + .5 * A.k, hold: 1.1, arrive: 1 }[n] ?? .7), .9); if (this.swap?.[1].tex) { const [i, f] = this.swap, old = this.set[i]; this.set[i] = f; this.swap = null; this.old = old; }
    if (this.old && this.old !== this.sand.a && this.old !== this.sand.b && this.old !== this.sand.next) { const F = this.sand.F; this.s.G.free(this.old.tex); F.list.delete(this.old.key); this.old = null; } const b = floor((A.beat || 0) / 8); if (turn && this.since > 1.6 || b !== this.beat && this.since > 5 || this.since > 14) this.other(); this.beat = b;
    this.sand.loose = .08 + .34 * this.lv; this.sand.want = n === 'hold' ? 1 : clamp(.30 + this.lv * 2.6); if (n !== this.name) { if (n === 'arrive' && this.name) { this.sand.jump(1.3, ...this.s.e.hub); this.other(); } this.name = n; } this.sand.step(dt, real);
  }
  tone(P) { const C = [0, 1, 2, 3, 4].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), y = c => c[0] * .3 + c[1] * .6 + c[2] * .1, S = C.slice().sort((a, b) => y(b) - y(a)), up = (c, k = 0) => { const m = max(...c, .04); return c.map(v => mix(v / m, 1, k)); }; return [up(S[1], .10), up(S[2]), up(S[0], .45), up(S[3])]; }
  draw(U, c) { this.at += .0008; const a = this.at + this.t * .05, [x0, y0, x1, y1] = this.s.box; this.sand.draw(U, c, this.tone(U.uPal), [(x0 + x1) / 2 + cos(a) * (x1 - x0) * .42, (y0 + y1) / 2 + sin(a) * (y1 - y0) * .40, .17, 1.0 + .6 * this.lv], { amb: .10 + .10 * this.lv, wall: .6, window: .45 }); }
}
