// The light of Low Voltage. The wall is a case of modules. Sockets sit on its real edges, and for every voice of the piece a cable flies in, plugs itself in on the click one hears, and hangs there; where a real ledge is in its way it lies on it.
// Each note runs down its cable as a pulse of light and lands when it sounds. From there it goes on along the real outline it is plugged into, and the shape inside answers: a scope, a dial, a ladder of lamps, ripples.
// When the clock is stopped the echo chases itself round the cables in the dark, and when it starts again everything is lit. Then the cables come out and fall.
import { ROOM } from './stage.js';
import { LAY } from '../lay.js';
import { Ground } from './ground.js';
import { Reader } from './reader.js';
const N = 26, SUB = 3, MOST = 14, PIN = 24, RUN = 40, FACE = 10, NEAR = 12, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const TRAVEL = .32;   // seconds from one end of a cable to the other

const WALL = ROOM + LAY + `uniform vec4 uE[${RUN}],uEc[${RUN}],uM[${FACE}],uMb[${FACE}],uMq[${FACE}],uLt[${NEAR}]; uniform vec3 uMc[${FACE}],uLc[${NEAR}]; uniform vec4 uShock; uniform vec3 uOn; uniform sampler2D uWaveT; out vec4 o;
float wave(float x){ return texture(uWaveT,vec2(clamp(x,.01,.99),.5/9.)).r*2.-1.; }
// what a shape shows when something is plugged into it. b: where in its box, -1 to 1. m: which kind, how bright, and a value
vec3 face(vec4 m,vec4 box,vec4 h,vec3 q,vec2 p,Lie L){ vec2 b=(p-box.xy)/box.zw; float in1=smoothstep(.003,.016,L.d),k=m.y; vec3 pearl=mix(q,vec3(1),.55),c=vec3(0);
  if(k<.5){ float am=box.w*.78*(.25+.75*m.w),x0=p.x-box.x,d=9.; vec2 last=vec2(0); for(int i=-3;i<=3;i++){ float X=x0+float(i)*.0065,t=X/box.z*.5+.5; vec2 P=vec2(X,wave(t)*am*smoothstep(0.,.10,t)*smoothstep(1.,.90,t)); if(i>-3){ vec2 e=P-last,w=vec2(x0,p.y-box.y)-last; d=min(d,length(w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.))); } last=P; }
    vec2 n4=vec2(4.,4.*box.w/box.z),g=abs(fract(b*n4+.5)-.5)/n4*box.zw; c=pearl*exp(-d*d*1.5e5)*1.35+q*exp(-d*78.)*.34+q*exp(-dot(g,g)*2.2e5)*.30; }
  else if(k<1.5){ vec2 v=p-L.c; float r=length(v)/L.R,a=atan(v.x,-v.y)/2.6,t=(m.w*2.-1.)*.94,ti=abs(fract(a*13.)-.5)/13.*2.6*r*L.R; float ring=smoothstep(.035,.0,abs(r-.86)); c=q*ring*step(abs(a),.98)*(exp(-ti*ti*3e5))*(a<t?1.3:.16); float pt=abs(sin((a-t)*2.6))*r*L.R; c+=pearl*exp(-pt*pt*9e4)*step(cos((a-t)*2.6),2.)*step(0.,cos((a-t)*2.6))*smoothstep(.22,.30,r)*smoothstep(.74,.68,r)*1.3; c+=q*(exp(-fsSqr((r-.62)*L.R)*9e4)*.35+smoothstep(.62,.55,r)*.035*(1.+.8*sin(a*2.6*3.+1.))); }
  else if(k<2.5){ float y=1.-(b.y*.5+.5),n=max(6.,floor(box.w/.017)),i=floor(y*n),f=abs(fract(y*n)-.5); float on=smoothstep(m.w*n,m.w*n-1.,i+.0),bar=smoothstep(.40,.30,f)*smoothstep(1.,.86,abs(b.x)); c=mix(q,pearl,smoothstep(.55,.95,i/n))*bar*(on*1.05+.045); }
  else if(k<3.5){ float d=distance(p,h.xy),s=0.; for(int i=0;i<3;i++){ float a=h.z+float(i)*.16,w=.006+.010*a; s+=exp(-fsSqr((d-a*.42)/w))*exp(-a*1.7); } c=q*s*.9+q*exp(-d*26.)*.25; }
  else { float y=1.-(b.y*.5+.5); c=q*(exp(-L.d*24.)*.60+.09/(1.+box.z*box.w*60.))*(.55+.45*smoothstep(-.1,.3,m.w-y)); }
  return c*in1*m.z; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); Lie L=lie(u); vec4 S=texture(uSurf,u); vec3 n=facing(u,k,1.5); vec3 nw=vec3(dot(n,uA[k]),dot(n,uC[k]),dot(n,uN[k])); float lum=.45+.55*S.a,line=exp(-L.d*L.d*2.4e5)*L.str,soft=exp(-L.d*62.)*L.str; vec3 c=vec3(0),low=uPal[0]+uPal[1]*.7;
  // every outline is a wire: a little current in all of them, more once the patch has found its groove
  float ant=smoothstep(.80,.97,.5+.5*sin(L.t*105.-uT*(5.+3.*uOn.x)*(L.id>.5?1.:-1.)+L.id*60.)); c+=low*line*(.10+.30*uOn.x+.35*uOn.y)+mix(pal(L.id),low,.35)*line*ant*(.10+.85*uOn.x);
  // and what comes in at a socket goes on along the edge, both ways
  for(int i=0;i<${RUN};i++){ vec4 e=uE[i]; if(e.w<=0.||abs(e.x-L.id)>3e-4) continue; vec4 q=uEc[i]; float d=abs(L.t-e.y),r=e.z*.85,w=.012+.030*e.z; if(q.w<0.) d=min(d,-q.w-d); float b=exp(-fsSqr((d-r)/w)),tail=step(d,r)*exp(-(r-d)*7.); c+=mix(q.rgb,vec3(1),.35*b)*e.w*exp(-e.z*1.35)*(b*1.7+tail*.42)*(line*1.25+soft*.14); }
  for(int i=0;i<${FACE};i++){ vec4 m=uM[i]; if(m.z<=.003||abs(m.x-L.cid)>3e-4) continue; c+=face(m,uMb[i],uMq[i],uMc[i],p,L); }
  // the pulses light what they pass
  for(int i=0;i<${NEAR};i++){ vec4 q=uLt[i]; if(q.w<=0.) continue; vec3 l=vec3(q.xy-p,q.z); float r2=dot(l,l); c+=uLc[i]*q.w*max(0.,dot(nw,l)/sqrt(r2))*q.z*q.z/(r2+q.z*q.z*.6)*lum; }
  if(uShock.w>.004){ vec2 v=p-uShock.xy; float d=length(v),r=1.9*(1.-exp(-uShock.z*1.15)),w=.018+.040*uShock.z,b=exp(-fsSqr((d-r)/w))*uShock.w*exp(-uShock.z*1.5); c+=mix(uPal[2],vec3(1),.3)*b*(line*1.4+.40*max(0.,dot(nw,normalize(vec3(-v/max(d,1e-3),.45))))*lum); }
  c+=(low*.36+uPal[2]*.08)*uOn.z*(.05+.6*max(0.,dot(nw,normalize(vec3(-.4,-.8,.55)))))*lum; o=vec4(c*uK,1); }`;

const ROPE_V = ROOM + `uniform sampler2D uRope; uniform vec4 uCol[${MOST}]; uniform float uLen[${MOST}],uFat; uniform vec2 uOff; out vec4 q; flat out vec4 col; out vec2 side;
vec4 at(int c,int i){ return texelFetch(uRope,ivec2(clamp(i,0,${N - 1}),c),0); }
void main(){ int c=gl_InstanceID,i=gl_VertexID>>1,a=i/${SUB}; float t=float(i%${SUB})/${SUB}.,s=float(gl_VertexID&1)*2.-1.; vec4 A=at(c,a-1),B=at(c,a),C=at(c,a+1),D=at(c,a+2); if(a==0) A=B*2.-C; if(a>=${N - 2}) D=C*2.-B; vec4 p=B+.5*t*(C-A+t*(2.*A-5.*B+4.*C-D+t*(3.*(B-C)+D-A))); vec2 d=.5*(C-A+2.*t*(2.*A-5.*B+4.*C-D)+3.*t*t*(3.*(B-C)+D-A)).xy; d/=max(length(d),1e-5); side=vec2(-d.y,d.x);
  float L=uLen[c],l=p.w*L,e=min(l,L-l),r=(.0044+.0026*smoothstep(.040,.034,e)-.0012*smoothstep(.0085,.0065,e))*uFat; q=vec4(s,e,max(0.,p.z),l); col=uCol[c]; vec2 P=p.xy+side*s*r+uOff; gl_Position=col.a>0.?vec4(P.x*2./uAsp,P.y*2.,0,1):vec4(9,9,9,1); }`;
const ROPE_F = `in vec4 q; flat in vec4 col; in vec2 side; uniform float uK,uFat; out vec4 o;
void main(){ float v=q.x; if(uFat>1.5){ o=vec4(0,0,0,.62*uK*col.a*smoothstep(1.,.1,abs(v))); return; } float z=sqrt(max(0.,1.-v*v)); vec3 n=vec3(side*v,z),l=normalize(vec3(-.42,-.78,.55)); float df=max(0.,dot(n,l)),sp=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),42.),boot=smoothstep(.040,.036,q.y),tip=smoothstep(.0085,.0070,q.y),em=q.z; vec3 b=col.rgb;
  vec3 c=b*(.045+.42*df)+vec3(1)*sp*.42+b*.10*pow(1.-z,2.); c=mix(c,b*(.03+.24*df)*(.7+.3*sin(q.y*1500.))+vec3(1)*sp*.16,boot); c=mix(c,vec3(.80,.82,.88)*(.05+.75*df*df)+sp*.9,tip); c+=(b*em*1.25+vec3(1)*em*em*.40)*(.45+.70*z)*(1.-.75*tip); float a=(1.-smoothstep(.80,1.,abs(v)))*uK*col.a; o=vec4(c*a,a); }`;
// sockets, and the lamps of the sequencer
const PIN_V = `uniform vec4 uAt[${PIN + 16}],uTint[${PIN + 16}]; uniform float uAsp; out vec2 q; flat out vec4 a,t; void main(){ int v=gl_VertexID%6; vec2 e=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); a=uAt[gl_InstanceID]; t=uTint[gl_InstanceID]; q=e*1.25; vec2 p=a.xy+e*1.25*a.w; gl_Position=a.w>0.?vec4(p.x*2./uAsp,p.y*2.,0,1):vec4(9,9,9,1); }`;
const PIN_F = `in vec2 q; flat in vec4 a,t; uniform float uK; out vec4 o; void main(){ float r=length(q),an=atan(q.y,q.x); if(t.a>.5){ float h=sqrt(max(0.,1.-r*r)); vec3 c=t.rgb*(.05+a.z*(.45+.9*h))+vec3(1)*a.z*a.z*.35*h+vec3(1)*exp(-dot(q-vec2(-.3,-.35),q-vec2(-.3,-.35))*26.)*(.10+.3*a.z)+t.rgb*exp(-fsSqr((r-.92)*9.))*(.10+.3*a.z); float m=1.-smoothstep(.86,1.02,r); o=vec4(c*m*uK,m*uK); return; }
  float hx=max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y)),nut=1.-smoothstep(.93,.99,hx),hole=smoothstep(.46,.40,r),rim=exp(-fsSqr((r-.60)*11.)); float sh=.34+.30*cos(an*2.+.9)+.22*cos(an*3.-1.2); vec3 c=vec3(.74,.77,.84)*sh*sh*(.35+.65*smoothstep(1.,.62,hx))*.62; c=mix(c,vec3(.006),hole)+t.rgb*rim*(.10+1.5*a.z)+vec3(1)*rim*a.z*a.z*.5; o=vec4(c*nut*uK,nut*uK); }`;

// one cable: a string of points that hang from two ends
class Rope {
  constructor() { this.x = new Float32Array(N); this.y = new Float32Array(N); this.px = new Float32Array(N); this.py = new Float32Array(N); this.st = 'out'; this.p = []; this.em = 0; this.lie = []; }
  lay(ax, ay, bx, by) { for (let i = 0; i < N; i++) { const k = i / (N - 1); this.x[i] = this.px[i] = mix(ax, bx, k); this.y[i] = this.py[i] = mix(ay, by, k); } }
  step(dt, wind) {
    const { x, y, px, py } = this, n = 3, h = dt / n, seg = this.len / (N - 1); for (let q = 0; q < n; q++) {
      const damp = Math.exp(-h * (this.st === 'fall' ? .5 : 2.4)); for (let i = 0; i < N; i++) { const vx = (x[i] - px[i]) * damp, vy = (y[i] - py[i]) * damp; px[i] = x[i]; py[i] = y[i]; x[i] += vx + wind * Math.sin(i * .6 + this.no) * h * h; y[i] += vy + 2.3 * h * h; }
      for (let it = 0; it < 14; it++) { if (this.a) { x[0] = this.a[0]; y[0] = this.a[1]; } if (this.b) { x[N - 1] = this.b[0]; y[N - 1] = this.b[1]; } for (let j = 0; j < N - 1; j++) { const i = it & 1 ? N - 2 - j : j, dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], d = Math.sqrt(dx * dx + dy * dy) || 1e-6; if (d <= seg * .55) continue; const f = (d - seg) / d * .5, wa = this.a && i === 0 ? 0 : this.b && i === N - 2 ? 2 : 1, wb = 2 - wa; x[i] += dx * f * wa; y[i] += dy * f * wa; x[i + 1] -= dx * f * wb; y[i + 1] -= dy * f * wb; } }
      if (this.lie.length && this.st === 'in') for (let i = 1; i < N - 1; i++) for (const s of this.lie) { if (x[i] < s[0] || x[i] > s[2]) continue; const k = (x[i] - s[0]) / (s[2] - s[0] || 1), Y = s[1] + (s[3] - s[1]) * k - .0052; if (y[i] > Y && y[i] < Y + .05) { y[i] = Y; py[i] = Y; px[i] += (x[i] - px[i]) * .55; } }
    }
  }
  at(k) { const f = clamp(k) * (N - 1), i = Math.min(N - 2, f | 0), t = f - i; return [mix(this.x[i], this.x[i + 1], t), mix(this.y[i], this.y[i + 1], t)]; }
}

export class Patch {
  static early = [[WALL], [ROPE_F, ROPE_V], [PIN_F, PIN_V]];
  constructor(s) {
    this.s = s; s.e.lie(); const A = this.A = s.e.lying.A; this.read = new Reader(s); this.ground = new Ground(s.S, s.K, s.e.asp); this.t = 0; this.C = Array.from({ length: MOST }, (_, i) => Object.assign(new Rope(), { no: i })); this.runs = []; this.shock = [0, 0, 9, 0]; this.on = [0, 0, 0]; this.voices = new Map(); this.hum = 0; this.loop = 0; this.lights = [];
    this.tex = s.G.tex({ w: N, h: MOST, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.D = new Float32Array(N * MOST * 4); this.boxes(A); this.sockets(A); this.lamps();
  }
  free() { this.s.G.free(this.tex); }
  // the box round every shape, for what is drawn in it
  boxes(A) { const no = new Map(A.cells.map((c, i) => [Math.fround(c.id), i])), B = this.box = A.cells.map(() => [9, 9, -9, -9]); for (let y = 0; y < A.h; y += 2) for (let x = 0; x < A.w; x += 2) { const j = y * A.w + x; if (!A.cell[j * 4] && !A.cell[j * 4 + 3]) continue; const b = B[no.get(A.cell[j * 4 + 3])]; if (!b) continue; const X = (x + .5) / A.h - A.asp / 2, Y = (y + .5) / A.h - .5; if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X > b[2]) b[2] = X; if (Y > b[3]) b[3] = Y; } this.no = no; }
  // the lie of the wall at a point
  lieAt(x, y) { const A = this.A, X = clamp((x + A.asp / 2) * A.h | 0, 0, A.w - 1), Y = clamp((y + .5) * A.h | 0, 0, A.h - 1), j = (Y * A.w + X) * 4; return { t: A.near[j + 2], id: A.edge[j + 1], len: A.edge[j], shut: A.edge[j + 3], cell: this.no.get(A.cell[j + 3]) ?? -1, d: A.d[j / 4] }; }
  // Sockets: corners and ends of real edges first, then along them, never two close together
  sockets(A) {
    const s = this.s, C = [], u = s.S.mh / 270, [x0, y0, x1, y1] = s.box; for (const c of s.K.curves) { const P = c.P, m = P.length; if (c.len * Math.min(1.2, c.str) < 15 || m < 8) continue; const st = Math.max(2, Math.round(5 * u)); for (let i = 0; i < m; i += st) { const q = d => P[c.closed ? (i + d + m) % m : clamp(i + d, 0, m - 1)], a = q(-Math.round(7 * u)), b = q(Math.round(7 * u)), p = P[i], ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1], l = Math.hypot(ux, uy) * Math.hypot(vx, vy), turn = l > 1 ? 1 - (ux * vx + uy * vy) / l : c.closed ? 0 : .8, [x, y] = s.p(p[0], p[1]); if (x < x0 + .03 || x > x1 - .03 || y < y0 + .035 || y > y1 - .05 || !s.lit(x, y)) continue; C.push({ x, y, w: .35 + Math.min(1, turn) * .9 + .3 * c.str + .5 * R() }); } }
    while (C.length < 60) { const x = mix(x0 + .05, x1 - .05, R()), y = mix(y0 + .06, y1 - .08, R()); if (s.lit(x, y) || C.length > 40) C.push({ x, y, w: .1 + .1 * R() }); }
    const J = this.J = []; while (J.length < PIN) { let b = null, top = 0; for (const q of C) { let d = 9; for (const j of J) d = Math.min(d, Math.hypot(j.x - q.x, (j.y - q.y) * 1.1)); if (d < .085) continue; const v = q.w * Math.min(1, d / .24) ** .8; if (v > top) { top = v; b = q; } } if (!b) break; const L = this.lieAt(b.x, b.y), cells = [[.02, 0], [-.02, 0], [0, .02], [0, -.02], [.05, 0], [-.05, 0], [0, .05], [0, -.05]].map(([a, c]) => this.lieAt(b.x + a, b.y + c).cell).filter(c => c >= 0); J.push({ x: b.x, y: b.y, ...L, cells: [...new Set(cells)], use: 0, lvl: 0, col: [.8, .85, 1] }); }
  }
  // sixteen lamps along the longest real ledge: the clock runs along them, and what has just been struck stays lit
  lamps() { const G = this.ground, P = G.perch.filter(p => p.x1 - p.x0 > .22 && p.y < .44).sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0))[0] || { x0: -this.s.e.asp * .3, x1: this.s.e.asp * .3, y: .36 }, l = Math.min(P.x1 - P.x0 - .03, .86), c = (P.x0 + P.x1) / 2; this.L16 = Array.from({ length: 16 }, (_, i) => { const x = c + (i / 15 - .5) * l; let y = P.y; if (P.q !== undefined) { let b = 9; for (let q = G.runs[P.q].from; q < G.runs[P.q].to; q++) { const g = q * 8, a = Math.min(G.G[g], G.G[g + 2]), e = Math.max(G.G[g], G.G[g + 2]); if (x >= a - .002 && x <= e + .002 && G.G[g + 5] < -.6) { const k = (x - G.G[g]) / ((G.G[g + 2] - G.G[g]) || 1), Y = mix(G.G[g + 1], G.G[g + 3], clamp(k)); if (Math.abs(Y - P.y) < Math.abs(b - P.y)) b = Y; } } if (b < 9) y = b; } return { x, y: y + .0145, hit: 0, col: [1, 1, 1] }; }); }

  tone(k) { const P = this.pal; if (!P) return [1, 1, 1]; const f = ((k % 1) + 1) % 1 * 5, i = f | 0, t = f - i, v = [0, 1, 2].map(q => mix(P[i * 3 + q], P[(i + 1) % 5 * 3 + q], t)), m = Math.max(...v, .05); return v.map(q => (q / m) ** 1.15); }
  // two sockets for a cable: far enough apart to hang, on things that have no cable yet if possible
  pair() { const J = this.J; let b = null, top = -9; for (let i = 0; i < 60; i++) { const p = J[R() * J.length | 0], q = J[R() * J.length | 0]; if (p === q) continue; const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < .16 || p.busy || q.busy) continue; let v = -Math.abs(d - .46) * 1.3 - .5 * (p.use + q.use) + .35 * R(); if (q.cells.some(c => this.C.some(r => r.cell === c && r.st === 'in'))) v -= .6; else if (q.cells.some(c => { const S = this.A.cells[c]; return S && S.a > .004 && S.a / (Math.PI * S.R * S.R) < 1.42; })) v += .3; if (Math.abs(p.x - q.x) < .07) v -= .3; if (v > top) { top = v; b = [p, q]; } } return b || [J[0], J[J.length - 1]]; }
  // which kind of face a shape wears, by its own form and by who plays into it
  dress(r) {
    let c = -1, a = 0; for (const q of r.to.cells) { const S = this.A.cells[q]; if (S && S.a > a && S.a < .55 && !this.C.some(o => o !== r && o.cell === q && o.st !== 'out')) { a = S.a; c = q; } } r.cell = c; if (c < 0) return; const S = this.A.cells[c], b = this.box[c], w = (b[2] - b[0]) / 2, h = (b[3] - b[1]) / 2, round = S.a / (Math.PI * S.R * S.R); r.boxed = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(.01, w), Math.max(.01, h)];
    r.kind = round < 1.42 && Math.abs(w / h - 1) < .3 ? 1 : h > w * 2.3 ? 2 : r.by === 'bass' || r.by === 'kick' ? 4 : r.by === 'bongo' || r.by === 'c' || h < .03 ? 3 : 0;
  }
  // plug it in so that the second end clicks at the moment when
  plug(by, wait = .9, slow = false) {
    let r = this.voices.get(by); if (r && (r.st === 'in' || r.st === 'come')) return r; r = this.C.find(q => q.st === 'out') || this.C.find(q => q.st === 'fall'); if (!r) return null; const [p, q] = this.pair(), side = R() < .5 ? -1 : 1, x = clamp((p.x + q.x) / 2 + side * .3 * R(), -this.s.e.asp / 2 + .1, this.s.e.asp / 2 - .1); Object.assign(r, { by, from: p, to: q, st: 'come', t: 0, wait: Math.max(.12, wait), len: Math.hypot(p.x - q.x, p.y - q.y) * (1.10 + .30 * R()) + .03, p: [], em: 0, lvl: 0, val: R(), age: 9, still: 0, lie: [], slow, hue: { a: .60, b: .82, c: .42, bass: .22, kick: .46, tick: .72, bongo: .92 }[by] ?? (r.no * .381 + .1) % 1, click: false });
    p.use++; q.use++; p.busy = q.busy = true; r.sa = [x - .05, -.62 - .1 * R()]; r.sb = [x + .05 * side, -.70 - .1 * R()]; r.lay(...r.sa, ...r.sb); r.a = r.sa.slice(); r.b = r.sb.slice(); this.voices.set(by, r); this.dress(r); return r;
  }
  pull(by) { const r = this.voices.get(by); if (!r || r.st === 'fall' || r.st === 'out') return; r.st = 'fall'; r.t = 0; r.b = null; r.loose = .10 + .25 * R(); r.from.use--; r.to.use--; r.from.busy = r.to.busy = false; r.to.lvl = .7; const k = (R() - .5) * .02; for (let i = N >> 1; i < N; i++) { r.px[i] -= k; r.py[i] += .012 * i / N; } this.voices.delete(by); }
  drape(r) { const G = this.ground, a = r.from, b = r.to, lo = Math.max(a.y, b.y); r.lie = []; for (let i = 0; i < G.n; i++) { const g = i * 8; if (G.G[g + 5] > -.7) continue; const x0 = Math.min(G.G[g], G.G[g + 2]), x1 = Math.max(G.G[g], G.G[g + 2]), y0 = G.G[g] < G.G[g + 2] ? G.G[g + 1] : G.G[g + 3], y1 = G.G[g] < G.G[g + 2] ? G.G[g + 3] : G.G[g + 1]; if (Math.min(y0, y1) < lo + .008 || x1 < Math.min(a.x, b.x) - .15 || x0 > Math.max(a.x, b.x) + .15) continue; r.lie.push([x0, y0, x1, y1]); } }

  // a note is on its way down a cable. in: seconds until it lands
  send(r, v, left, m, back) { if (r.st !== 'in') return; if (r.p.length > 7) r.p.shift(); r.p.push({ left, all: Math.max(.05, Math.max(left, TRAVEL * (left < .02 ? .5 : 1))), v, m, back }); }
  // it has landed
  land(r, v, m, back) {
    const j = back ? r.from : r.to, c = this.tone(r.hue); j.lvl = Math.max(j.lvl, .35 + .65 * v); j.col = c; r.age = 0; r.lvl = Math.max(r.lvl, .35 + .65 * v); if (m) r.val = clamp((m - (r.by === 'bass' || r.by === 'kick' ? 26 : 48)) / (r.by === 'bass' || r.by === 'kick' ? 26 : 46)); this.runs.push({ j, t: 0, v: .35 + .65 * v, c }); if (this.runs.length > RUN) this.runs.shift();
  }
  go(x, y, size = 1) { if (size < 1) { const j = this.J.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a); j.lvl = 1; for (let i = 0; i < 3; i++) this.runs.push({ j, t: -.09 * i, v: 1, c: this.tone(R()) }); this.shock = [x, y, 0, .6]; while (this.runs.length > RUN) this.runs.shift(); return; } this.burst = 1; }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, mine = this.read.mine; this.t += dt; const to = (i, v, a) => { this.on[i] += (v - this.on[i]) * Math.min(1, dt * a); };
    to(0, n === 'arrive' ? .85 + .15 * M.level : n === 'glow' ? .35 * (1 - A.k) : n === 'climb' ? .30 * A.k : 0, n === 'arrive' ? 5 : 1.2); to(1, n === 'hold' ? 0 : .3 + .5 * M.level, 1.5); to(2, n === 'hold' ? 0 : n === 'arrive' ? .24 : .13, 1.2);
    if (A.trip !== this.trip) { if (this.trip !== undefined) for (const [by, r] of [...this.voices]) if (r.slow || mine) this.pull(by); this.trip = A.trip; this.extra = 2 + (R() * 3 | 0); this.nextHum = 5; }
    // what is coming: cables set off in time for their click, pulses in time for their note
    for (const e of A.soon) { const left = e.t - A.now; if (left > 1.1) break; if (e.sent) continue; if (e.who) { if (e.on) { if (left < 1) { e.sent = true; this.plug(e.who, left); } } continue; } if (left <= TRAVEL) { e.sent = true; const r = this.voices.get(e.by); if (r) this.send(r, e.v, left, e.m); } }
    for (const e of A.due) {
      if (e.who) { if (!e.on && n !== 'hold' && !(A.soon.some(q => q.who === e.who && q.on && q.t - A.now < .2))) this.pull(e.who); else if (e.on) { const r = this.voices.get(e.who); if (!r) this.plug(e.who, .12); else if (r.st === 'in') { r.to.lvl = 1; this.land(r, .6); } } continue; }
      if (e.k === 'chord' || e.k === 'tone') { if (e.first && e.of === 'arrive') this.burst = 1; continue; } if (e.m === undefined && e.k !== 'hit') continue; let r = this.voices.get(e.by); const known = e.by === 'drone' || e.by === 'plug' || e.by === undefined;
      if (!r && !known && this.voices.size < (mine ? 3 + 6 * (A.tension + A.open) : 9)) r = this.plug(e.by, .5); if (r && !e.sent) this.send(r, e.v, .02, e.m); if (e.k === 'hit' && e.by) this.shock = [r ? r.to.x : 0, r ? r.to.y : 0, 0, .30 + .45 * e.v];
      if (A.beat !== undefined && (e.by === 'tick' || e.by === 'kick' || e.by === 'bongo' || e.by === 'a' || mine)) { const L = this.L16[((Math.round(A.beat * 4) % 16) + 16) % 16]; L.hit = Math.max(L.hit, e.by === 'tick' ? .55 : .9); L.col = this.tone(r ? r.hue : .5); }
    }
    // cables that belong to nobody in particular, and only hum
    if ((this.nextHum -= dt) < 0 && (n === 'climb' || n === 'arrive' || n === 'stir')) { this.nextHum = 4 + 5 * R(); const hums = [...this.voices.keys()].filter(k => k.startsWith?.('hum')); if (hums.length < this.extra) this.plug('hum' + (this.hum++), 1.2, true); }
    if (mine && n === 'glow' && A.k > .3 && this.voices.size > 2 && R() < dt * 1.2) this.pull([...this.voices.keys()][0]); if (!mine && n === 'glow' && R() < dt * .5) { const h = [...this.voices].find(([, r]) => r.slow); if (h) this.pull(h[0]); }
    // the clock stands still, and the echo runs round and round
    if (n === 'hold') { this.loop -= dt; if (this.loop < 0) { this.loop = mix(.17, .085, A.k); const L = this.C.filter(r => r.st === 'in'); if (L.length) { const r = L[this.ring = ((this.ring || 0) + 1) % L.length]; this.send(r, mix(.3, 1, A.k), .2, 0, R() < .3); } } }
    if (this.burst) { this.burst = 0; const [hx, hy] = this.s.e.hub; this.shock = [hx, hy, 0, 1.25]; for (const j of this.J) { j.lvl = 1; this.runs.push({ j, t: 0, v: 1, c: this.tone(R()) }); } while (this.runs.length > RUN) this.runs.shift(); for (const r of this.C) if (r.st === 'in') { r.em = 1; const w = 1 + (R() * 2.99 | 0), up = R() < .5 ? .007 : -.007; for (let i = 1; i < N - 1; i++) r.py[i] += up * Math.sin(Math.PI * w * i / (N - 1)); } }

    const near = []; for (const r of this.C) {
      if (r.st === 'out') continue; r.t += dt; r.em *= Math.exp(-dt * 1.7); r.lvl *= Math.exp(-dt * (r.kind === 3 ? 1.6 : r.kind === 4 ? 2.4 : 2.9)); r.age += dt;
      if (r.st === 'come') { const u = r.t / r.wait, fly = (s, p, k, w) => { const e = ease(k), over = Math.sin(clamp(k) * Math.PI) * w; return [mix(s[0], p.x, e) + over * .10, mix(s[1], p.y, e ** .8) + over * .06]; }; r.a = fly(r.sa, r.from, u / .62, r.no % 2 ? 1 : -1); r.b = fly(r.sb, r.to, (u - .22) / .78, r.no % 2 ? -1 : 1); if (u >= .62 && !r.click) { r.click = true; r.from.lvl = Math.max(r.from.lvl, r.slow ? .4 : .9); r.from.col = this.tone(r.hue); } if (u >= 1) { r.st = 'in'; r.t = 0; r.a = [r.from.x, r.from.y]; r.b = [r.to.x, r.to.y]; this.drape(r); this.land(r, r.slow ? .3 : .8); } }
      else if (r.st === 'fall') { if (r.a && r.t > r.loose) { r.a = null; r.from.lvl = .5; } let y = 9; for (let i = 0; i < N; i++) y = Math.min(y, r.y[i]); if (y > .62 || r.t > 5) { r.st = 'out'; continue; } }
      r.step(Math.min(dt, .034), (r.st === 'in' ? .5 : 0) * Math.sin(this.t * .7 + r.no)); for (const q of r.p) { q.left -= dt; if (q.left <= 0) { this.land(r, q.v, q.m, q.back); q.done = true; } else if (near.length < NEAR) { const k = 1 - q.left / q.all, [x, y] = r.at(q.back ? 1 - k : k); near.push([x, y, .05, .42 * q.v, r.hue]); } } r.p = r.p.filter(q => !q.done);
    }
    for (const q of this.runs) q.t += dt; this.runs = this.runs.filter(q => q.t < 2.4); for (const j of this.J) j.lvl *= Math.exp(-dt * 3.2); for (const l of this.L16) l.hit *= Math.exp(-dt * (n === 'hold' ? .4 : 1.15)); this.step16 = n === 'hold' ? -1 : ((Math.floor(A.beat * 4) % 16) + 16) % 16; this.shock[2] += dt; this.lights = near;
  }
  draw(U, tgt) {
    const { s, D } = this, { G, g } = s; this.pal = U.uPal; const E = new Float32Array(RUN * 4), Ec = new Float32Array(RUN * 4), m = new Float32Array(FACE * 4), mb = new Float32Array(FACE * 4), mq = new Float32Array(FACE * 4), mc = new Float32Array(FACE * 3), lt = new Float32Array(NEAR * 4), lc = new Float32Array(NEAR * 3), col = new Float32Array(MOST * 4), len = new Float32Array(MOST); this.runs.forEach((q, i) => { if (q.t < 0) return; E.set([q.j.id, q.j.t, q.t, q.v], i * 4); Ec.set([...q.c, q.j.shut ? -q.j.len : q.j.len], i * 4); });
    let f = 0; for (const r of this.C) { if ((r.st !== 'in' && r.st !== 'fall') || r.cell < 0 || f >= FACE) continue; const show = r.st === 'fall' ? r.lvl * .6 : r.slow ? .16 + .10 * Math.sin(this.t * 1.3 + r.no) : clamp(r.lvl + .10); m.set([this.A.cells[r.cell].id, r.kind, show, r.kind === 2 || r.kind === 4 ? clamp(r.lvl) * (.45 + .55 * r.val) : r.kind === 1 ? (r.slow ? .5 + .45 * Math.sin(this.t * .8 + r.no) : r.val) : clamp(.25 + r.lvl)], f * 4); mb.set(r.boxed, f * 4); mq.set([r.to.x, r.to.y, r.age, 0], f * 4); mc.set(this.tone(r.hue), f * 3); f++; }
    this.lights.forEach(([x, y, z, k, h], i) => { lt.set([x, y, z, k], i * 4); lc.set(this.tone(h), i * 3); });
    for (const r of this.C) { const i = r.no, c = this.tone(r.hue || 0); if (r.st === 'out') continue; col.set([...c.map(v => .10 + .90 * v), 1], i * 4); len[i] = r.len || .5; for (let j = 0; j < N; j++) { const k = j / (N - 1), o = (i * N + j) * 4; let e = r.em * .8 + (r.slow && r.st === 'in' ? .10 + .16 * Math.max(0, Math.sin(k * 11 - this.t * 2.1 + r.no)) ** 3 : 0); for (const q of r.p) { const h = 1 - q.left / q.all, d = (q.back ? 1 - k : k) - h, L = r.len; e += q.v * 1.25 * (Math.exp(-((d * L / .030) ** 2)) + (d < 0 ? .45 * Math.exp(d * L / .10) : 0)); } D[o] = r.x[j]; D[o + 1] = r.y[j]; D[o + 2] = Math.min(1.8, e); D[o + 3] = k; } }
    g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N, MOST, g.RGBA, g.FLOAT, D); const lay = s.e.lie(), V = { ...U, ...lay, uRope: this.tex, uCol: col, uLen: len };
    s.add(); G.draw(s.prog('pwall', WALL), tgt, tgt.w, tgt.h, { ...V, uE: E, uEc: Ec, uM: m, uMb: mb, uMq: mq, uMc: mc, uLt: lt, uLc: lc, uShock: this.shock, uOn: this.on, uWaveT: s.e.waveT });
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const at = new Float32Array((PIN + 16) * 4), ti = new Float32Array((PIN + 16) * 4); this.J.forEach((j, i) => { at.set([j.x, j.y, j.lvl, .0125], i * 4); ti.set([...j.col, 0], i * 4); }); this.L16.forEach((l, i) => { at.set([l.x, l.y, clamp(l.hit + (i === this.step16 ? .75 : 0)), .0056], (PIN + i) * 4); ti.set([...(l.hit > .05 ? l.col : this.tone(.45)), 1], (PIN + i) * 4); });
    G.bind(s.prog('ppin', PIN_F, PIN_V), tgt, tgt.w, tgt.h, { ...U, uAt: at, uTint: ti }); g.drawArraysInstanced(g.TRIANGLES, 0, 6, PIN + 16);
    const strip = ((N - 1) * SUB) * 2, P = s.prog('prope', ROPE_F, ROPE_V); for (const [fat, off] of [[3.4, [.006, .011]], [1, [0, 0]]]) { G.bind(P, tgt, tgt.w, tgt.h, { ...V, uFat: fat, uOff: off }); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, strip, MOST); } s.plain();
  }
}
