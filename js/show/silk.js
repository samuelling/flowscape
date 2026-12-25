// A silk sheet. It comes down over everything that is there, as large as the light, and settles: over the shelf and the vase and the back of the sofa, so that you see your own things the way one sees furniture in a house where nobody has been for years.
// It is really a cloth: some twenty thousand crossings of threads, each held by its neighbors, too heavy to float and too light to fall straight. It lies on your things and hangs down between them, it is wider than the wall, so it has folds, and air gets behind it.
// It is woven of two colors, one across and one down, and which of them you see depends on how it lies. The bass is a breath from behind. A note is a thread that lights up. When the music lets go somebody pulls it off, and there are your things. Then another one comes down.
import { NOISE, ROOM } from './stage.js';
import { Reader } from './reader.js';
import { Solid } from './behind.js';
import { ground } from './ground.js';
const { sin, cos, min, max, hypot, round, exp, PI } = Math, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n;
const ROWS = 108, TURNS = 16, PUFFS = 6, THREADS = 6, PINS = 9;

// Where a crossing is: its own place on the wall, and how far it is from there. uOrg: where the first one belongs. uCell: how far apart their places are
const NETS = `uniform ivec2 uN; uniform vec2 uOrg,uCell; uniform sampler2D uSurf; uniform float uAsp,uHigh; uniform vec4 uHand,uTop,uPin[${PINS}];
float under(vec2 p){ vec2 u=p/vec2(uAsp,1.)+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 0.; vec4 s=texture(uSurf,u); return s.b>0.?clamp(s.r,-.2,1.5)*uHigh:0.; }
// nothing of it is ever inside anything
vec3 out_(vec3 p){ p.z=max(p.z,under(p.xy)+.0035); if(uHand.w>.01){ vec3 c=vec3(uHand.xy,-uHand.z*.30),d=p-c; float l=length(d),r=uHand.z; if(l<r) p=c+d/max(l,1e-4)*r; p.z=max(p.z,.0035); } return p; }
// The places it hangs from: a few along its upper edge, and here and there a corner of something real. uPin: which crossing, and where that is held. uTop: how far it has been let down, whether it hangs at all, how firmly the corners of your things hold it
int pin(ivec2 c){ if(uTop.y<.5) return -1; for(int i=0;i<${PINS};i++){ if(uPin[i].x<0.) continue; ivec2 d=abs(c-ivec2(uPin[i].xy)); if(max(d.x,d.y)<2) return i; } return -1; }
vec3 hook(int i,ivec2 c){ vec4 q=uPin[i]; vec2 p=q.zw+(vec2(c)-q.xy)*uCell*.45; bool top=q.y<.5; return vec3(p.x,p.y-(top?uTop.x:0.),under(p)+(top?.030:.012)); }`;
// one moment: what it was doing goes on, slowed by the air most where it is broad, and it falls, and it is blown. uAir: towards the wall, down, how strong the wind is, time. uPf: a breath from behind: where, how wide, how strong
const GO = NOISE + NETS + `uniform sampler2D uP,uQ; uniform vec4 uAir,uPf[${PUFFS}]; uniform vec2 uDtt; out vec4 o; vec3 at(ivec2 c){ c=clamp(c,ivec2(0),uN-1); vec4 d=texelFetch(uP,c,0); return vec3(uOrg+vec2(c)*uCell+d.xy,d.z); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec3 p=at(c),q=vec3(uOrg+vec2(c)*uCell,0.)+texelFetch(uQ,c,0).xyz,v=(p-q)*uDtt.y; int h=pin(c); vec3 own=vec3(uOrg+vec2(c)*uCell,0.); if(h>=0){ vec3 k=hook(h,c); o=vec4(mix(p,k,uPin[h].y<.5?1.:uTop.z)-own,0); if(uPin[h].y<.5||uTop.z>.01) return; }
  vec3 n=normalize(cross(at(c+ivec2(1,0))-at(c-ivec2(1,0)),at(c+ivec2(0,1))-at(c-ivec2(0,1)))); float across=dot(v,n); v-=n*across*.075; v*=.9955; float dt=uDtt.x; vec3 a=vec3(0.,uAir.y,-uAir.x); float w=fbm(vec3(p.xy*1.7+vec2(uAir.w*.16,-uAir.w*.07),uAir.w*.23))-.47,w2=vn_(p,uAir.w); a+=n*sign(n.z+1e-3)*(w*2.2+w2*.5)*uAir.z; a.x+=w*uAir.z*.30;
  for(int i=0;i<${PUFFS};i++){ vec4 f=uPf[i]; if(abs(f.w)<.001) continue; vec2 e=p.xy-f.xy; float g=exp(-dot(e,e)/(f.z*f.z)); a.z+=f.w*g; a.xy+=e/max(length(e),.02)*f.w*g*.25; }
  p+=v+a*dt*dt; o=vec4(out_(p)-vec3(uOrg+vec2(c)*uCell,0.),0); }`.replace('vn_(p,uAir.w)', '(vn(vec3(p.xy*5.,uAir.w*.8))-.5)');
// Every thread is as long as it is. uL: how long, across and down. It hardly gives when it is pulled; when it is pushed it folds. uKeep: how much each stays over its own place, so that there is too much of it everywhere, and it has to lie in folds
const HOLD = NETS + `uniform sampler2D uP; uniform vec2 uL; uniform float uGive,uKeep; out vec4 o; void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec2 r=uOrg+vec2(c)*uCell; vec4 d=texelFetch(uP,c,0); int h=pin(c); if(h>=0&&(uPin[h].y<.5||uTop.z>.01)){ o=d; return; } vec3 p=vec3(r+d.xy,d.z),s=vec3(0); float w=0.;
  for(int k=0;k<16;k++){ int far=k<12?2:4; ivec2 e=k<4?ivec2(k==0?1:k==1?-1:0,k==2?1:k==3?-1:0):k<8?ivec2((k&1)*2-1,((k>>1)&1)*2-1):ivec2((k&3)==0?far:(k&3)==1?-far:0,(k&3)==2?far:(k&3)==3?-far:0),q=c+e; if(q.x<0||q.y<0||q.x>=uN.x||q.y>=uN.y) continue; vec4 f=texelFetch(uP,q,0); vec3 v=vec3(uOrg+vec2(q)*uCell+f.xy,f.z)-p; float L=length(vec2(e)*uL)*(k<8?1.:k<12?.98:.92),l=max(length(v),1e-5),x=(l-L)/l,g=k<4?(x>0.?1.:k<2?.60:.18):k<8?(x>0.?.38:.09):(x>0.?0.:k<12?.10:.08); s+=v*x*g; w+=k<4?1.:k<8?.4:g; }
  p+=s/w*uGive; p.x-=d.x*uKeep; o=vec4(out_(p)-vec3(r,0.),0); }`;
// where it touches something it does not slip so easily
const REST = NETS + `uniform sampler2D uP,uQ; uniform float uRub; out vec4 o; void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec2 r=uOrg+vec2(c)*uCell; vec4 d=texelFetch(uP,c,0),q=texelFetch(uQ,c,0); float u=under(r+d.xy),on=(1.-smoothstep(.0035,.009,d.z-u))*(.45+.55*smoothstep(.008,.022,u)); o=vec4(mix(d.xy,q.xy,on*uRub),d.z,on); }`;

const SHEET_V = ROOM + `uniform sampler2D uP; uniform ivec2 uGd; uniform vec2 uOrg,uCell; out vec3 vP,vN,vA,vB; out vec2 vU; out float vD; vec3 at(ivec2 c){ c=clamp(c,ivec2(0),uGd-1); vec4 d=texelFetch(uP,c,0); return vec3(uOrg+vec2(c)*uCell+d.xy,d.z); }
void main(){ int q=gl_VertexID/6,v=gl_VertexID%6; ivec2 c=ivec2(q%(uGd.x-1),q/(uGd.x-1))+ivec2(v==1||v==2||v==4?1:0,v==2||v==4||v==5?1:0); vec3 p=at(c),e=at(c+ivec2(1,1)),f=at(c+ivec2(-1,1)),g=at(c+ivec2(1,-1)),h=at(c-ivec2(1,1)),a=2.*(at(c+ivec2(1,0))-at(c-ivec2(1,0)))+e-f+g-h,b=2.*(at(c+ivec2(0,1))-at(c-ivec2(0,1)))+e-g+f-h; float m=0.; for(int k=0;k<8;k++){ float t=float(k)*.7854; m+=at(c+ivec2(round(vec2(cos(t),sin(t))*3.4))).z/8.; } vP=p; vA=a; vB=b; vN=cross(a,b); vU=vec2(c)/vec2(uGd-1); vD=(m-p.z)/.030; gl_Position=vec4(p.x*2./uAsp,p.y*2.,.5-p.z*.9,1); }`;
// uC1, uC2: the threads that run across, and those that run down. uKy, uRm: a lamp from one side and one from the other, how bright. uTh: a thread that shines: which one, how bright, how far the light in it has come, and whether it runs across
const SHEET_F = NOISE + ROOM + `in vec3 vP,vN,vA,vB; in vec2 vU; in float vD; out vec4 o; uniform vec3 uC1,uC2,uCw; uniform vec4 uKy,uRm,uTh[${THREADS}]; uniform float uSeen; uniform ivec2 uGd;
void main(){ vec3 n=normalize(vN),a=normalize(vA),b=normalize(vB); float back=n.z<0.?1.:0.; if(n.z<0.) n=-n; vec3 V=normalize(vec3(-vP.xy*.30,1.)); float cave=clamp(1.-max(vD,0.)*.95,.06,1.),ridge=1.+clamp(-vD,0.,1.)*.35; vec3 c=vec3(0);
  float side=smoothstep(-.42,.42,n.x*1.05+n.y*.45); for(int i=0;i<2;i++){ vec4 K=i==0?uKy:uRm; vec3 L=normalize(K.xyz),H=normalize(L+V),q=mix(uC1,uC2,i==0?side*.65:.35+side*.65); float d=max(0.,dot(n,L)),h=max(0.,dot(n,H)),t=dot(b,H),wide=pow(h,11.)*pow(max(0.,1.-t*t),2.),I=K.w*smoothstep(0.,.42,d)*(wide*.92+.020); c+=pow(q,vec3(1.+.75*exp(-I*3.)))*I+mix(q,uCw,.72)*K.w*(pow(h,34.)*.55+pow(h,150.)*.60)*smoothstep(0.,.2,d); }
  float rim=pow(1.-max(0.,dot(n,V)),3.); c+=mix(uC2,uC1,back)*rim*.12; c*=cave*cave*ridge*mix(1.,.6,back);
  for(int i=0;i<${THREADS};i++){ vec4 t=uTh[i]; if(t.y<.004) continue; vec2 g=t.w>.5?vU.yx:vU; float e=(g.y-t.x)*float(t.w>.5?uGd.x:uGd.y),along=g.x-t.z; c+=mix(uCw,t.w>.5?uC2:uC1,.35)*t.y*(exp(-e*e*3.)*1.1+exp(-abs(e)*.9)*.10)*(along>0.?exp(-along*90.):exp(along*4.5))*mix(.35,1.,cave); }
  o=vec4(max(c,0.)*uSeen*uK,1.); }`;
// what was under it: your things, in the light that somebody has let in
const SHOWN = ROOM + `out vec4 o; uniform vec3 uCs,uCw; uniform float uSh; void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } int k=wallOf(u); vec3 n=facing(u,k,1.6); vec2 d=uHub-p; vec3 L=normalize(uA[k]*(d.x-.35)+uC[k]*(d.y-.45)+uN[k]*.30); float ed=smoothstep(.15,.9,S.g),l=length(d),a=max(0.,dot(n,L)); o=vec4((mix(uCs,uCw,.55)*(a*a*.95+ed*(.30+.9*a))*exp(-l*.9)*(.45+.55*S.a))*uSh*uK,1); }`;

export class Silk {
  static get early() { return [[GO], [HOLD], [REST], [SHEET_F, SHEET_V], [SHOWN]]; }
  constructor(s) {
    this.s = s; this.read = new Reader(s); const { G } = s, asp = s.e.asp, [x0, y0, x1, y1] = s.box, wide = x1 - x0 + .10, tall = y1 - y0 + .10; this.M = round(ROWS * min(1, tall / 1.05)); this.cell = tall / (this.M - 1); this.N = min(260, round(wide / this.cell) + 1); this.cx = wide / (this.N - 1); this.org = [x0 - .05, y0 - .05]; const F = G.floatRT ? 'RGBA32F' : 'RGBA16F', T = () => G.target({ w: this.N, h: this.M, ifmt: F, filter: 'NEAREST' }); this.T = [T(), T(), T(), T()]; this.solid = new Solid(s); this.t = R() * 50; this.left = 0; this.puffs = []; this.threads = []; this.lv = .3; this.shown = 0; this.inks = 0; this.tall = tall; this.wind = .4; this.press = 1; this.name = ''; void asp; this.fresh(true);
  }
  free() { for (const t of this.T) this.s.G.free(t); this.solid.free(); } resize() { this.solid.size(); }
  // another sheet, still above the light
  fresh(now = false) {
    const { N, M } = this, P = this.pins = new Float32Array(PINS * 4).fill(-1), [x0, y0, x1, y1] = this.s.box, X = c => this.org[0] + c * this.cx, cols = [1, N - 2], n = 2 + (R() * 3 | 0); for (let i = 1; i <= n; i++) cols.push(round(N * ((i + (R() - .5) * .55) / (n + 1)))); cols.forEach((c, i) => P.set([c, 0, X(c), this.org[1]], i * 4));
    // corners of real things that stand out far enough to hold it
    const L = []; for (const l of ground(this.s).lines(this.s.box)) for (const [x, y] of [[l.x0, l.y0], [l.x1, l.y1]]) if (x > x0 + .06 && x < x1 - .06 && y > y0 + .16 && y < y1 - .12) L.push([x, y]); let k = cols.length; for (let q = 0; q < 24 && k < min(PINS, cols.length + 3) && L.length; q++) { const [x, y] = L[R() * L.length | 0], c = round((x - this.org[0]) / this.cx), r = round((y - this.org[1]) / this.cell) - 3; let ok = r > 8 && r < M - 6 && c > 4 && c < N - 5; for (let i = 0; i < k; i++) if (hypot((P[i * 4] - c) * this.cx, (P[i * 4 + 1] - r) * this.cell) < .22) ok = false; if (ok) P.set([c, r, x, y - .004], k++ * 4); }
    this.state = 'down'; this.age = now ? 1.1 : 0; this.phase = R() * 20; this.wipe = now ? .55 : 1.25; this.inks++; }
  let_() { if (this.state !== 'hangs') return; this.state = 'falls'; this.age = 0; this.shown = 1; this.gust = 1; }
  go(x, y, size = 1) { if (size > .8 && this.state === 'hangs' && this.age > 6) this.let_(); else this.puff(x, y, .16 + .10 * size, 9 + 9 * size); }
  puff(x, y, r, v, len = .16) { this.puffs.push({ x, y, r, v, a: 0, len }); if (this.puffs.length > PUFFS) this.puffs.shift(); }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, lv = M.level ?? .4, [x0, y0, x1, y1] = this.s.box, to = (k, v, r) => { this[k] += (v - this[k]) * min(1, real * r); }; this.t += real; this.age += real; to('lv', lv, 3);
    for (const e of A.due) {
      const v = e.v ?? .5; if (e.k === 'hit' || e.k === 'bass') { const L = this.spots ||= this.where(), q = L[R() * L.length | 0]; this.puff(q[0], q[1], .13 + .10 * R(), (e.k === 'hit' ? 13 : 8) * (.35 + .65 * v), e.k === 'hit' ? .14 : .30); } else if (e.k === 'snap') this.puff(mix(x0, x1, R()), mix(y0, y1, R()), .07, 7 * v, .09);
      else if ((e.k === 'tune' || e.k === 'arp' || e.k === 'bell' || e.k === 'pluck' || e.k === 'blow') && !(e.k === 'arp' && R() < .55)) { const m = clamp(((e.m ?? 66) - 48) / 44), across = e.k !== 'arp'; this.threads.push({ x: across ? mix(.93, .07, m) : mod(m * 1.7 + R() * .2, 1), v: (e.k === 'arp' ? .45 : .9) * (.4 + .6 * v), a: 0, down: !across, u: 0 }); if (this.threads.length > THREADS) this.threads.shift(); if (e.k === 'tune') this.puff(mix(x0, x1, .12 + .76 * R()), mix(y1, y0, m), .06, 3.5 * v, .12); }
    }
    // ---- the music lets go of it. And after a while there is another one
    if (n !== this.name) { if (n === 'arrive' && this.name) this.let_(); this.name = n; } if (this.state === 'down') { const k = clamp(this.age / 3.0); this.wipe = (1 - ease(k) ** .8) * 1.25; if (k >= 1) { this.state = 'hangs'; this.age = 0; } } if (this.state === 'falls' && this.age > 2.9) this.fresh();
    to('wind', { drift: .42, stir: .6, climb: mix(.6, 1.5, A.k), hold: .10, arrive: 1.1, glow: .5 }[n] * (.7 + .7 * this.lv), 1.5); to('press', { drift: .55, stir: .52, climb: .45, hold: 2.4, arrive: .40, glow: .55 }[n], 1.6); this.shown = this.state === 'falls' ? 1 : this.shown * exp(-real * (this.state === 'down' ? .9 : 1.5)); for (const q of this.puffs) q.a += real; this.puffs = this.puffs.filter(q => q.a < q.len); for (const q of this.threads) { q.a += real; q.u += real * 1.5; } this.threads = this.threads.filter(q => q.a < 1.1); this.gust = (this.gust || 0) * exp(-real * 2.2); this.left = min(this.left + real, .067);
  }
  // where a breath comes from: out of the middle of things, and between them
  where() { const L = [[...this.s.e.hub]], Z = [...this.s.Z.loops].sort((a, b) => b.m - a.m).slice(0, 5); for (const z of Z) L.push(this.s.p(z.x, z.y)); return L; }
  tone(P) { const C = [0, 1, 2, 3, 4].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), y = c => c[0] * .3 + c[1] * .6 + c[2] * .1, W = C.slice().sort((a, b) => y(b) - y(a))[0], up = c => { const m = max(...c, .04); return c.map(v => v / m); }, L = C.filter(c => c !== W).map(up), k = this.inks % 6, pair = [[0, 2], [3, 1], [2, 1], [0, 3], [1, 2], [3, 0]][k]; return [L[pair[0]], L[pair[1]], up(W).map(v => mix(v, 1, .4))]; }

  simulate(U) {
    const { s } = this, { G, g } = s, { N, M } = this, h = 1 / 60, X = { uN: new Int32Array([N, M]), uOrg: this.org, uCell: [this.cx, this.cell], uSurf: s.e.surf, uAsp: s.e.asp, uHigh: U.uTall * 1.35, uTop: [this.wipe, this.state === 'falls' ? 0 : 1, this.state === 'hangs' ? .10 * ease((this.age - .4) / 1.5) : 0, 0], uPin: this.pins }, H = s.e.hand; X.uHand = H ? [H.x, H.y, .085, ease(H.k)] : [9, 9, .01, 0]; g.disable(g.BLEND); let k = 0;
    if (this.made !== this.inks) { this.made = this.inks; this.left = h * 4; for (const T of this.T) G.draw(s.prog('silkNew', `uniform vec2 uOff; out vec4 o; void main(){ vec2 c=floor(gl_FragCoord.xy); o=vec4(0.,-uOff.x,.036+(.016*sin(c.x*.43+uOff.y+c.y*.02)+.009*sin(c.x*.91+uOff.y*2.3-c.y*.05)),0); }`), T, N, M, { uOff: [this.wipe, this.phase] }); }
    const pf = new Float32Array(PUFFS * 4); while (this.left >= h && k++ < 4) { this.left -= h; this.puffs.forEach((q, i) => pf.set([q.x, q.y, q.r, q.v * sin(PI * clamp(q.a / q.len))], i * 4)); const [P, Q, A] = this.T, off = this.state === 'falls'; let B = this.T[3], C = A;
      G.draw(s.prog('silkGo', GO), C, N, M, { ...X, uP: P, uQ: Q, uAir: [off ? -.4 - 3.0 * this.gust : this.press, off ? 1.55 : 1.15, this.wind + (off ? 1 : 0), this.t], uPf: pf, uDtt: [h, 1] });
      for (let i = 0; i < TURNS; i++) { G.draw(s.prog('silkHold', HOLD), B, N, M, { ...X, uP: C, uL: [this.cx * 1.15, this.cell * 1.03], uGive: 1.12, uKeep: off ? 0 : .006 }); [B, C] = [C, B]; } G.draw(s.prog('silkRest', REST), B, N, M, { ...X, uP: C, uQ: P, uRub: off ? 0 : .22 }); this.T = [B, P, C, Q]; }
  }
  draw(U, c) {
    const { s } = this, { G, g } = s, [A, B, W] = this.tone(U.uPal), { N, M } = this; if (this.shown > .01) { s.add(); G.draw(s.prog('silkShown', SHOWN), c, c.w, c.h, { ...U, uCs: A, uCw: W, uSh: this.shown * 1.35 }); } this.simulate(U); const a = this.t * .11, th = new Float32Array(THREADS * 4); this.threads.forEach((q, i) => th.set([q.x, q.v * min(1, q.a * 20) * exp(-q.a * 2.4), q.u - .05, q.down ? 1 : 0], i * 4));
    this.solid.open(); G.bind(s.prog('silk', SHEET_F, SHEET_V), this.solid.to, c.w, c.h, { ...U, uP: this.T[0], uGd: new Int32Array([N, M]), uOrg: this.org, uCell: [this.cx, this.cell], uC1: A, uC2: B, uCw: W, uKy: [-.75 + .35 * sin(a), -.70, .62, .85 + .5 * this.lv], uRm: [.95, -.05 + .4 * cos(a * .7), .34, .42], uTh: th, uSeen: 1 }); g.drawArrays(g.TRIANGLES, 0, (N - 1) * (M - 1) * 6); const X = this.solid.shut(); s.add(); G.draw(s.prog('copy', ''), c, c.w, c.h, { uSrc: X, uTx: [1 / c.w, 1 / c.h], uGain: 1, uPow: 1, uFit: [1, 1] }); s.plain();
  }
}
