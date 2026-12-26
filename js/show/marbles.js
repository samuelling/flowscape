// Marbles. They drop from above the picture in strings, bounce off the tops of whatever is really on the wall, roll along it, fill every hollow and spill over; what has lain on a ledge for a while goes over its front.
// Each has a ribbon of colour inside and gives a little light, so the wall round it shows. Then gravity lets go of them all, they hang in the room and turn, and it comes back at once.
import { ROOM, NOISE } from './stage.js';
import { Ground } from './ground.js';
import { Pit } from './pit.js';
import { Bells } from './bells.js';
const MAX = 780, WAY = 5200, HANG = 6, GOLD = .3819660113, rnd = Math.random, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// the light a marble gives, thrown on a small picture of the wall
const GLOW_V = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; uniform float uAsp; uniform vec3 uCol[10]; out vec2 q; flat out vec3 c; void main(){ int v=gl_VertexID%6; q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); float R=aP.z*(6.2+3.*aQ.y); int h=int(aQ.x*10.); c=mix(uCol[h],vec3(1.),.10)*(.050+.30*aQ.y)*aQ.w; vec2 p=aP.xy+q*R; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const GLOW_F = `in vec2 q; flat in vec3 c; out vec4 o; void main(){ float d=dot(q,q), k=max(0.,1.-d); o=vec4(c*k*k*(.35+.65*exp(-d*5.)*2.2),1); }`;
// where they have been: light that hangs in the air for a moment
const FADE = `uniform sampler2D uSrc; uniform vec2 uTx; uniform float uKeep; out vec4 o; void main(){ o=vec4(max(vec3(0),texture(uSrc,gl_FragCoord.xy*uTx).rgb*uKeep-.0009),1); }`;
const WAY_V = `layout(location=0) in vec4 aL; layout(location=1) in vec4 aC; uniform float uAsp; out vec2 q; flat out float l; flat out vec3 c; void main(){ int v=gl_VertexID%6; vec2 e=vec2(v==1||v==2||v==4?1.:0.,v==2||v==4||v==5?1.:-1.), d=aL.zw-aL.xy; float L=length(d), w=aC.w; d=L>1e-6?d/L:vec2(1.,0.); float x=mix(-w,L+w,e.x); q=vec2(x,e.y*w)/w; l=L/w; c=aC.rgb; vec2 p=aL.xy+d*x+vec2(-d.y,d.x)*e.y*w; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const WAY_F = `in vec2 q; flat in float l; flat in vec3 c; out vec4 o; void main(){ float x=smoothstep(-1.,1.,q.x)-smoothstep(l-1.,l+1.,q.x); o=vec4(c*x*max(0.,exp(-q.y*q.y*3.6)-.027),1); }`;
const WALL = NOISE + ROOM + `uniform sampler2D uGlow,uWake; uniform vec4 uShock; uniform float uStir; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); float lit=smoothstep(0.,.6,S.a); vec3 L=texture(uGlow,u).rgb; L/=1.+1.5*max(L.r,max(L.g,L.b)); vec2 e=vec2(.020/uAsp,.020); float l0=dot(L,vec3(1.));
  vec2 g=vec2(dot(texture(uGlow,u+vec2(e.x,0)).rgb-texture(uGlow,u-vec2(e.x,0)).rgb,vec3(1.)),dot(texture(uGlow,u+vec2(0,e.y)).rgb-texture(uGlow,u-vec2(0,e.y)).rgb,vec3(1.))); float m=length(g); vec2 to=g/(m+.004+.10*l0);   // where the light comes from
  vec2 d=uSt*1.5; vec2 r=vec2(texture(uSurf,u+vec2(d.x,0)).r-texture(uSurf,u-vec2(d.x,0)).r,texture(uSurf,u+vec2(0,d.y)).r-texture(uSurf,u-vec2(0,d.y)).r)*sign(uTall); vec3 n=normalize(vec3(-r*1.5,.12)); float side=max(0.,dot(n,normalize(vec3(to*1.15,.55))));
  float skin=.55+.45*dot(texture(uSkin,u).rgb,vec3(.33)); vec3 c=L*(side*side*.85+.07)*skin+L*S.g*S.g*1.15;
  // a wave of light runs out over every real edge when gravity goes, and when it comes back
  float D=length(p-uShock.xy), w=D-uShock.z; vec3 tone=mix(lift(pal(D*.5+uT*.02)),vec3(1.),.45); c+=tone*uShock.w*exp(-w*w*160.)*(S.g*S.g*1.5+.05+.30*max(0.,dot(n.xy,normalize(p-uShock.xy+1e-4)))); c+=tone*uShock.w*exp(-max(0.,-w)*3.2)*step(w,0.)*S.g*S.g*.35;
  c+=texture(uWake,u).rgb; o=vec4(c*lit*uK,1); }`;
const BALL_V = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; layout(location=2) in vec4 aR; uniform float uAsp,uPx; out vec2 q; flat out vec4 vP; flat out vec4 vQ; flat out vec4 vR; flat out float vE; void main(){ int v=gl_VertexID%6; q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); vE=1./(aP.z*uPx); q*=1.+vE*1.5; vP=aP; vQ=aQ; vR=aR; vec2 p=aP.xy+q*aP.z; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const BALL_F = NOISE + `in vec2 q; flat in vec4 vP; flat in vec4 vQ; flat in vec4 vR; flat in float vE; uniform sampler2D uGlow; uniform vec3 uCol[10]; uniform float uK,uAsp,uT; out vec4 o;
mat3 turn(vec3 a){ vec3 s=sin(a),c=cos(a); return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y); }
// a dark room: a big soft window up on the left, a tall strip of light on the right, a pale floor
vec3 room(vec3 r){ vec2 s=vec2(r.x+.56,r.y+.62); s=vec2(s.x*.92+s.y*.18,s.y-s.x*.18); float box=smoothstep(.27,.20,abs(s.x))*smoothstep(.23,.165,abs(s.y))*step(-.35,r.z); box*=1.-.55*smoothstep(.030,.014,abs(s.x-.01)); float strip=smoothstep(.055,.025,abs(r.x-.80))*smoothstep(.62,.35,abs(r.y+.08))*step(-.2,r.z); return vec3(1.,.97,.92)*box*2.6+vec3(.72,.86,1.)*strip*1.15+vec3(.10,.12,.17)*smoothstep(.25,1.,r.y); }
void main(){ float rr=dot(q,q), rad=sqrt(rr), a=1.-smoothstep(1.-vE*.9,1.+vE*.7,rad); if(a<=.002) discard; rr=min(rr,.9995); float z=sqrt(1.-rr); vec3 n=vec3(q*min(1.,.9997/max(rad,1e-4)),z), v=vec3(0,0,-1); if(rad<.999) n=vec3(q,z);
  float seed=vR.x, heat=vQ.y; int h=int(vQ.x*10.); vec3 A=uCol[h], B2=uCol[(h+3+int(seed*4.))%10]; vec2 cs=vec2(cos(-vP.w),sin(-vP.w)); mat3 M=turn(vec3(seed*6.283,fract(seed*7.13)*6.283,fract(seed*13.7)*6.283)); float F=.045+.955*pow(1.-z,4.5);
  // what its neighbours throw on it
  vec2 at=(vP.xy+n.xy*vP.z*2.6)/vec2(uAsp,1.)+.5; vec3 near=texture(uGlow,at).rgb; near/=1.+1.7*max(near.r,max(near.g,near.b)); vec3 R=reflect(v,n), c;
  if(vR.y<.80){ // glass, with ribbons in it
    vec3 t=refract(v,n,.68); float way=-2.*dot(n,t); vec3 s=vec3(0); float clear=1.; float k=vR.z<.5?2.:3.; for(int i=0;i<7;i++){ vec3 p=n+t*way*((float(i)+.5)/7.); p.xy=vec2(p.x*cs.x-p.y*cs.y,p.x*cs.y+p.y*cs.x); p=M*p; float ax=length(p.xy), f=atan(p.y,p.x)+p.z*(1.5+1.6*vR.w)+.5*sin(p.z*3.+seed*20.), b=abs(sin(f*k*.5)); float d=smoothstep(.36,.10,b)*smoothstep(.90,.72,length(p))*smoothstep(.03,.16,ax); float id=floor(mod(f*k/6.2832+.5,k)); vec3 rib=id<.5?A:id<1.5?B2:mix(vec3(.95,.96,1.),A,.35); float edge=smoothstep(.10,.34,b); s+=clear*d*.62*mix(rib,mix(rib,vec3(1.),.30),edge)*(.55+.45*smoothstep(-1.,.9,-p.z+n.z)); clear*=1.-d*.62; }
    vec2 L2=normalize(vec2(.50,.80)); float cau=pow(max(0.,dot(q,L2)),2.2)*smoothstep(1.,.80,rad); vec3 tint=mix(A,vec3(1.),.05); c=s*(1.02+1.9*heat)+tint*(cau*(.62+1.3*heat)+.030)+tint*clear*exp(-rr*2.6)*(.035+.55*heat*heat);
    c+=room(vec3(-n.xy*.92,.4))*.10*clear*smoothstep(.95,.6,rad); c*=1.-.72*smoothstep(.80,.97,rad); c+=near*(.22+.95*pow(rad,3.)); c+=room(R)*(F*1.15+.085)+tint*pow(1.-z,3.2)*(.20+.8*heat); }
  else if(vR.y<.91){ // pearl
    float nl=max(0.,dot(n,normalize(vec3(-.52,-.70,.62)))); vec3 iri=.5+.5*cos(6.283*(vec3(.02,.35,.66)+z*.85+seed+.10*vn(vec3(q*2.,seed*9.)))); vec3 base=mix(vec3(.90,.89,.93),iri,.34)*mix(vec3(1.),A,.42); c=base*(nl*.86+.055)+near*base*.75+base*pow(1.-z,2.)*.16+A*heat*.55; c+=room(R)*(F*.7+.10); }
  else { // steel
    c=room(R)*.95+vec3(.055,.065,.09)*(1.-abs(R.y))+near*1.35*(.35+.65*rad)+vec3(.42,.50,.66)*exp(-abs(R.y-.06)*9.)*.30+A*heat*.40; }
  c=c/(1.+.12*max(c.r,max(c.g,c.b))); a*=vQ.w; o=vec4(c*a*uK,a*min(1.,uK)); }`;

export class Marbles {
  static early = [[GLOW_F, GLOW_V], [FADE], [WAY_F, WAY_V], [WALL], [BALL_F, BALL_V]];
  constructor(s) {
    this.s = s; const { G, g } = s; this.ground = new Ground(s.S, s.K, s.e.asp); const [x0, y0, x1, y1] = this.box = this.ground.box, big = this.big = Math.sqrt(Math.max(.02, (x1 - x0) * (y1 - y0)) / s.e.asp), U = this.unit = clamp(big / .92, .42, 1); this.pit = new Pit(this.ground, MAX); this.bells = new Bells(s.e); this.pit.unit = U; this.H = new Float32Array(MAX * 4); for (let i = 0; i < MAX; i++) this.dress(i);
    this.ox = new Float32Array(MAX); this.oy = new Float32Array(MAX); this.t = rnd() * 40; this.taps = []; this.rain = 0; this.fly = 99; this.spin = rnd() < .5 ? -1 : 1; this.turn = 0; this.order = 0; this.seat = new Int16Array(MAX); this.seats = 0; this.mid = s.e.hub.slice(); this.disc = .4; this.landed = true; this.shock = [0, 0, 9, 0]; this.kick = 0; this.wait = 0; this.curtain = 0; this.room = 200;
    const buf = (n, L) => { const b = g.createBuffer(), va = g.createVertexArray(); g.bindVertexArray(va); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, n * L * 16, g.DYNAMIC_DRAW); for (let i = 0; i < L; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, L * 16, i * 16); g.vertexAttribDivisor(i, 1); } g.bindVertexArray(s.vao); return { b, va, D: new Float32Array(n * L * 4), L }; }; this.balls = buf(MAX, 3); this.ways = buf(WAY, 2); this.nw = 0; this.resize();
  }
  // what a marble is like: which colour, its own number, glass or pearl or steel, and two more numbers of its own
  dress(i) { const H = this.H, k = i * 4; H[k] = rnd(); H[k + 1] = rnd(); H[k + 2] = rnd(); H[k + 3] = rnd(); }
  size() { return (rnd() < .035 ? .021 + .005 * rnd() : .0104 + .0080 * rnd() ** 1.7) * this.unit; }
  resize() { const { s } = this; this.drop(); const w = s.w >> 1, h = s.h >> 1; this.glow = s.target(Math.max(64, s.w >> 3), Math.max(36, s.h >> 3)); this.W = [s.target(w, h), s.target(w, h)]; }
  drop() { for (const x of [this.glow, ...(this.W || [])]) this.s.G.free(x); }
  free() { const { g } = this.s; this.drop(); this.bells.close(); for (const b of [this.balls, this.ways]) { g.deleteBuffer(b.b); g.deleteVertexArray(b.va); } }
  // from where a string of them falls: over something that can be hit from there, a little off its middle, so that they leave it to one side
  tap() { const P = this.ground.perch.filter(p => p.open > .25 && p.y > this.box[1] + .06), taken = x => this.taps.some(t => Math.abs(t.x - x) < .07 * this.unit); let x = 0; for (let k = 0; k < 12; k++) { if (P.length && rnd() < .86) { let sum = 0; for (const p of P) sum += Math.sqrt(p.l) * p.open; let q = rnd() * sum, p = P[0]; for (const c of P) if ((q -= Math.sqrt(c.l) * c.open) <= 0) { p = c; break; } x = p.x0 + (p.x1 - p.x0) * (.12 + .76 * rnd()); } else x = this.box[0] + (this.box[2] - this.box[0]) * (.06 + .88 * rnd()); if (!taken(x)) break; } const r = this.size(); return { x, r, every: (.105 + .07 * rnd()) * Math.sqrt(this.unit), t: rnd() * .5, left: 6 + 9 * rnd(), kind: rnd(), v: (rnd() - .5) * .10 * this.unit }; }
  put(x, y, r, vx, vy) { const i = this.pit.drop(x, y, r, vx, vy); if (i >= 0) { this.dress(i); this.ox[i] = x; this.oy[i] = y; } return i; }
  go(x, y, size) {
    const P = this.pit, U = this.unit; this.shock = [x, y, 0, size >= 1 ? 1 : .55]; if (size < 1) { P.burst(x, y, 1.5 * U, .15 * U, 0); return; }
    if (this.fly < HANG + 2.4) return; this.fly = 0; this.landed = false; const [x0, y0, x1, y1] = this.box, W = x1 - x0, T = y1 - y0, n0 = P.n;
    // Everything flies apart, and what is missing comes up from below
    for (let i = 0; i < n0; i++) if (P.on[i]) { const dx = P.x[i] - x, dy = P.y[i] - y, d = Math.hypot(dx, dy) + .02, k = (.55 + .75 * rnd()) * U * (.4 + .6 * Math.exp(-d * 1.6)); P.vx[i] = dx / d * k + (rnd() - .5) * .5 * U; P.vy[i] = dy / d * k - (.15 + .55 * rnd()) * U; P.w[i] = (rnd() - .5) * 24; P.pass[i] = 9; P.heat[i] = 1; }
    const foot = Math.min(.545, y1 + .045); for (let k = P.count; k < MAX * clamp(this.big * 1.25, .45, 1) * .62; k++) { const i = this.put(x0 + W * (.03 + .94 * rnd()), foot + rnd() * .012, this.size(), (rnd() - .5) * .2, -(.7 + 1.3 * rnd()) * U); if (i >= 0) { P.pass[i] = 9; P.heat[i] = 1; } }
    // and every one is given a seat, as seeds have in a sunflower: a turn of 137.5 degrees from one to the next. The arms take the colours round
    const R = this.disc = Math.min(.475 * T, .5 * W), [hx, hy] = this.s.e.hub; this.mid = [clamp((hx + (x0 + x1) / 2) / 2, x0 + R * .9, x1 - R * .9), clamp((hy + (y0 + y1) / 2) / 2, y0 + R * .97, y1 - R * .97)]; const pool = Array.from({ length: 10 }, () => []); let left = 0; for (let i = 0; i < n0; i++) if (P.on[i]) { pool[Math.min(9, this.H[i * 4] * 10 | 0)].push(i); left++; }
    const n = this.seats = left; for (let k = 0; k < n; k++) { const want = Math.floor((k % 21) * GOLD % 1 * 10); let c = -1; for (let q = 0; q < 10 && c < 0; q++) for (const e of [want + q, want - q]) { const z = (e + 20) % 10; if (pool[z].length) { c = z; break; } } this.seat[pool[c].pop()] = k; }
    this.bells.s('lift');
  }

  step(dt, real, M) {
    const { s } = this, P = this.pit, U = this.unit, wind = s.wind, [x0, y0, x1] = this.box; dt = Math.min(dt, .06); this.dt = dt; this.t += dt; this.fly += dt; this.shock[2] += dt * (1.25 - .2 * Math.min(1, this.shock[2])); this.shock[3] *= Math.exp(-dt * 1.15);
    // the wall leans a little to one side, and to the other: whatever lies on a level ledge starts to roll
    P.lean = (.075 + .085 * wind) * Math.sin(this.t * .37) + .02 * Math.sin(this.t * .93);
    // for a few seconds nothing weighs anything. They fly apart, find their seats, and turn as one great flower; then it draws together, and falls
    const hang = HANG, f = this.fly, fly = f < hang; P.pull = fly ? 0 : f < hang + 1 ? 1.45 - .45 * (f - hang) : 1; P.air = fly ? .9 : .05; P.soft = fly;
    if (fly) { this.bells.s('sing', dt, f, hang);
      const o = this.order = ease((f - .30) / 1.5), n = this.seats || 1, [cx, cy] = this.mid, close = ease((f - hang + .75) / .75), R = this.disc * (1 - .17 * close + .02 * M.kick), K = 34 * o * o, Q = 1.2 + 9.5 * o; this.turn += dt * this.spin * .62 * ease((f - .8) / 1.6) * (1 + 1.6 * close);
      for (let i = 0; i < P.n; i++) if (P.on[i]) { const k = this.seat[i], u = Math.sqrt((k + .5) / n), a = k * 6.2831853 * GOLD + this.turn, w = R * u * (1 + .022 * Math.sin(this.t * 2.1 - u * 9)), tx = cx + Math.cos(a) * w, ty = cy + Math.sin(a) * w; P.vx[i] += ((tx - P.x[i]) * K - P.vx[i] * Q) * dt; P.vy[i] += ((ty - P.y[i]) * K - P.vy[i] * Q) * dt; const wave = .5 + .5 * Math.sin(u * 13 - f * 6.5); P.heat[i] += ((.22 + .62 * wave * wave * o + .5 * M.kick + 1.1 * close) - P.heat[i]) * Math.min(1, dt * 7); P.w[i] += (this.spin * 1.6 - P.w[i]) * Math.min(1, dt * 1.8); }
    } else { this.order = Math.max(0, 1 - (f - hang) * 5); if (!this.landed) { this.landed = true; this.spin *= -1; this.bells.s('fall'); this.shock = [...this.mid, 0, 1]; for (let i = 0; i < P.n; i++) if (P.on[i]) { const dx = P.x[i] - this.mid[0], dy = P.y[i] - this.mid[1]; P.pass[i] = -9; P.lim[i] = 1.5 + 5 * rnd(); P.vx[i] += dx * 1.5 + (rnd() - .5) * .1 * U; P.vy[i] += dy * .6 + .12 * U; } } }
    // on the beat, whatever lies about jumps
    if ((this.kick -= dt) < 0 && M.kick > .5 && f > hang + 1) { this.kick = .24; P.hop((.10 + .20 * M.kick) * U); }
    const hd = s.e.hand; if (hd && hd.k > .04) { const o = this.was || [hd.x, hd.y], vx = (hd.x - o[0]) / Math.max(dt, .004), vy = (hd.y - o[1]) / Math.max(dt, .004), sp = Math.hypot(vx, vy), c = Math.min(1, 2.4 / Math.max(sp, 1e-3)); P.hand = { x: hd.x, y: hd.y, vx: vx * c, vy: vy * c, sp, k: hd.k, grip: hd.grip }; this.was = [hd.x, hd.y]; } else { P.hand = null; this.was = null; } P.men = s.e.company?.k > .3 && s.e.company.anybody ? s.e.company : null;

    // Where they come from: first a curtain that runs across, then strings, and rain as the tension grows
    const top = y0 - .035; this.curtain += dt; if (this.curtain < 1.5) { const n = Math.ceil(dt * 118); for (let k = 0; k < n; k++) this.put(x0 + (x1 - x0) * clamp(this.curtain / 1.4 + (rnd() - .5) * .10, .01, .99), top - rnd() * .05, this.size(), .10 * U, .1 * U); }
    else if (f > hang + 1.6) { const room = this.room, full = P.count > room, want = Math.round(2.4 + 4 * wind); this.taps = this.taps.filter(q => (q.left -= dt) > 0); if (this.taps.length < want && (this.wait -= dt) < 0) { this.wait = .25 + rnd() * .9; this.taps.push(this.tap()); }
      if (!full) { for (const q of this.taps) if ((q.t -= dt) < 0) { q.t += q.every; const i = this.put(q.x + (rnd() - .5) * .0016, top, q.r * (.94 + .12 * rnd()), q.v, .15 * U); if (i >= 0) { this.H[i * 4] = q.kind; } } this.rain += dt * (1.5 + 150 * wind * wind) * (.6 + .8 * M.level); while (this.rain > 1) { this.rain--; this.put(x0 + (x1 - x0) * (.02 + .96 * rnd()), top - rnd() * .06, this.size(), (rnd() - .5) * .2 * U, (.05 + .3 * rnd()) * U); } } else this.rain = 0; }

    // calm, a couple of hundred; before it breaks, all there are. When there are more than there should be, they don't lie about for long
    this.room = MAX * clamp(this.big * 1.25, .4, 1) * (.24 + .68 * wind ** 1.3); P.hurry = f < hang + 2 ? 0 : 1 + 7 * Math.max(0, P.count / this.room - 1); P.step(dt); this.trace(dt, M); this.bells.s('hear', dt, P, this.box, s.e.asp, f < hang + 3 ? 1 : wind);
  }
  // what the light remembers of the last moment: how far each has come, and which ledges were struck
  trace(dt, M) {
    const P = this.pit, D = this.ways.D, U = this.unit, C = this.colours || [], S = this.ground.G; let n = 0; const put = (a, b, c, d, r, g, e, w) => { if (n >= WAY) return; const k = n++ * 8; D[k] = a; D[k + 1] = b; D[k + 2] = c; D[k + 3] = d; D[k + 4] = r; D[k + 5] = g; D[k + 6] = e; D[k + 7] = w; };
    for (let i = 0; i < P.n; i++) if (P.on[i]) { const x = P.x[i], y = P.y[i], dx = x - this.ox[i], dy = y - this.oy[i], l = Math.sqrt(dx * dx + dy * dy); if (l > .0007 && l < .2 && C.length) { const v = l / Math.max(dt, .004), k = Math.min(1, v / (.7 * U)) * (.10 + .30 * P.heat[i]), h = Math.min(9, this.H[i * 4] * 10 | 0) * 3; put(this.ox[i], this.oy[i], x, y, C[h] * k, C[h + 1] * k, C[h + 2] * k, P.r[i] * .55); } this.ox[i] = x; this.oy[i] = y; } else this.ox[i] = P.x[i];
    if (C.length) for (const [x, y, v, i, q, nx, ny] of P.hits) { const k = Math.min(1.1, v * .62), h = Math.min(9, this.H[i * 4] * 10 | 0) * 3, l = (.008 + .034 * Math.min(1.3, v)) * U; if (v > .45 * U) put(x + ny * l, y - nx * l, x - ny * l, y + nx * l, (C[h] * .75 + .25) * k, (C[h + 1] * .75 + .25) * k, (C[h + 2] * .75 + .25) * k, .0030 * U); }
    if (this.ground.runs.some(r => r.made)) for (const r of this.ground.runs) if (r.made) for (let q = r.from; q < r.to; q++) { const k = q * 8; put(S[k], S[k + 1], S[k + 2], S[k + 3], .07, .08, .11, .0035); }
    this.nw = n;
  }
  draw(U, c) {
    const { s, balls, ways, pit: P } = this, { G, g } = s, D = balls.D, pal = U.uPal; if (!this.colours || this.pal !== pal[0] + pal[7] * 3) { this.pal = pal[0] + pal[7] * 3; this.colours = tones(pal); } let n = 0; const fit = Math.min(1.12, Math.sqrt(600 / (this.seats || 600)));
    for (const front of [0, 1]) for (let i = 0; i < P.n; i++) { if (!P.on[i] || (P.z[i] > .04 ? 1 : 0) !== front) continue; const k = n++ * 12, h = i * 4; D[k] = P.x[i]; D[k + 1] = P.y[i]; const o = this.order, own = P.r[i] * (1 + .12 * P.z[i]); D[k + 2] = (o > 0 ? own + ((.0098 + .0088 * Math.sqrt(this.seat[i] / (this.seats || 1))) * this.unit * fit - own) * o : own) * Math.min(1, .3 + P.age[i] * 9); D[k + 3] = P.a[i]; D[k + 4] = this.H[h] * .9999; D[k + 5] = P.heat[i]; D[k + 6] = P.z[i]; D[k + 7] = 1; D[k + 8] = this.H[h + 1]; D[k + 9] = this.H[h + 2]; D[k + 10] = this.H[h + 3]; D[k + 11] = (this.H[h + 1] * 7.7) % 1; }
    g.bindBuffer(g.ARRAY_BUFFER, balls.b); g.bufferSubData(g.ARRAY_BUFFER, 0, D.subarray(0, n * 12)); g.bindBuffer(g.ARRAY_BUFFER, ways.b); if (this.nw) g.bufferSubData(g.ARRAY_BUFFER, 0, ways.D.subarray(0, this.nw * 8)); const V = { ...U, uCol: this.colours, uGlow: this.glow, uPx: c.h };
    // the light they give
    G.bind(s.prog('mglow', GLOW_F, GLOW_V), this.glow, this.glow.w, this.glow.h, { ...V, uGlow: s.wall }); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); s.add(); g.bindVertexArray(balls.va); if (n) g.drawArraysInstanced(g.TRIANGLES, 0, 6, n); s.plain();
    // the light they leave
    const dt = this.dt || .016; G.draw(s.prog('mfade', FADE), this.W[1], this.W[1].w, this.W[1].h, { uSrc: this.W[0], uTx: [1 / this.W[1].w, 1 / this.W[1].h], uKeep: Math.exp(-dt * (this.fly < HANG ? 2.3 : 3.4)) }); this.W.reverse(); if (this.nw) { G.bind(s.prog('mway', WAY_F, WAY_V), this.W[0], this.W[0].w, this.W[0].h, V); s.add(); g.bindVertexArray(ways.va); g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.nw); s.plain(); }
    s.add(); G.draw(s.prog('mwall', WALL), c, c.w, c.h, { ...V, uWake: this.W[0], uShock: this.shock });
    // and themselves, in front of whatever else is lit
    if (n) { G.bind(s.prog('mball', BALL_F, BALL_V), c, c.w, c.h, V); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.bindVertexArray(balls.va); g.drawArraysInstanced(g.TRIANGLES, 0, 6, n); } s.plain();
  }
}
// ten colours out of the five of the palette: each at its brightest, and each leaning towards the next
export function tones(pal) { const up = i => { const a = [pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2]], m = Math.max(...a, .05); return a.map(v => (v / m) ** 1.2); }, out = new Float32Array(30); for (let i = 0; i < 5; i++) { const a = up(i), b = up((i + 1) % 5); for (let q = 0; q < 3; q++) { out[i * 6 + q] = a[q]; out[i * 6 + 3 + q] = a[q] * .55 + b[q] * .45; } } return out; }
