// One point of light, and everything that comes out of it. It sits in one place on your wall and never leaves it.
// While there is only the note, each time it sounds a ring goes out from the point, over the wall and over your things: whatever stands out bends it, by as much as it stands out, the way a contour bends a line on a map.
// Struck harder, the rings are made of dots, thousands of them, each at its own place on its own circle, and what runs out through them is the music: the drum a wide one, the crack a thin one right behind it. Then they turn, they stand still in flowers, they rush by like the walls of a tunnel, and broad bars of light lean across the room and break on everything real.
// Before it opens, all of it goes back into the point. And where the drums stand still, the point is what it was all along, the hole of a pinhole camera: through it your own room falls onto the wall, upside down.
import { NOISE, ROOM, Dust } from './stage.js';
import { Reader } from './reader.js';
const WV = 12, TAU = Math.PI * 2, R = Math.random, { sin, cos, abs, min, max, exp, floor, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n, pick = a => a[R() * a.length | 0], shuffled = a => a.map(v => [R(), v]).sort((x, y) => x[0] - y[0]).map(q => q[1]);

const FS = NOISE + ROOM + `out vec4 o; uniform vec4 uPt,uWv[${WV}],uSp,uMa,uMb,uBr,uOb; uniform vec3 uP3,uC1,uC2; uniform float uZoom,uMx,uShock,uThing;
// uPt: where the point is, how bright, how large. uWv: rings on their way out: how far, how wide, how strong, which color. uSp: how far apart the dots are, how far out they go, how bright, 1 where the circles lie as in a tunnel
// uMa, uMb: two patterns the dots stand in, one going over into the other (uMx): which, how many arms, how close, how far along. uBr: bars: which way they lean, how many, how far they have moved, how bright. uOb: the room upside down: how bright, how blurred, and twice the middle it is turned round
float pattern(vec4 q,float r,float th){ int m=int(q.x+.5); if(m==0) return .20+.20*sin(r*q.z*6.2831-q.w); if(m==1) return pow(.5+.5*cos(q.y*th+q.z*log(r+.06)-q.w),3.)*.95; if(m==2){ float a=cos(q.y*th),b=cos(r*q.z*6.2831-q.w*.25),z=a*b+.35*cos(r*q.z*11.+q.w); return smoothstep(.12,.85,abs(z))*.95; } if(m==3){ float a=vn(vec3(cos(th)*r*q.z*1.3+4.,sin(th)*r*q.z*1.3,q.w*.13)); return smoothstep(.50,.80,a)*.95; } float s=fract(r*q.z-q.w*.12+.5*sin(q.y*th)*.12); return pow(s,4.)*.95; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u),e=p-uPt.xy; int k=wallOf(u); vec4 S=texture(uSurf,u); float h=rise(u),lum=.40+.60*S.a,ed=smoothstep(.15,.9,S.g); vec3 X=at3(p,k),c=vec3(0),n=facing(u,k,1.6),l3=uP3-uN[k]*-.045-(X+uN[k]*h); float d3=length(l3); l3/=d3;
  // how far it is from the point, as a ring sees it: over whatever stands out it has further to go
  float rr=length(X-uP3)+h*1.55,th=atan(e.y,e.x),px=uTx.y,lam=max(dot(n,l3),0.);
  float thing=smoothstep(.010,.045,h)*uThing;
  // ---- the rings
  float ring=0.,rim=0.,far=0.; vec3 rc=vec3(0); for(int i=0;i<${WV};i++){ vec4 w=uWv[i]; if(w.z<=.004) continue; float x=(rr-w.x)/w.y,g=exp(-x*x)+.30*exp(-abs(x)*.9)*step(x,0.); g*=w.z/(1.+w.x*.7); vec3 q=mix(uC1,uC2,w.w); ring+=g; rc+=q*g; }
  c+=rc*(.030+.10*lam+ed*1.15)*lum;
#ifdef LINE
  for(int i=0;i<${WV};i++){ vec4 w=uWv[i]; if(w.z<=.004) continue; float x=rr-w.x; c+=mix(uC1,uC2,w.w)*w.z*(exp(-x*x/(px*px*1.6))*.85+exp(-abs(x)*120.)*.10)/(1.+w.x*1.2)*uPt.w*lum; }
#endif
  // ---- the dots
#ifdef DOTS
  if(uSp.z>.004){ float Rr=max(rr*uZoom,1e-3),D,rc1,nn,du,sc; if(uSp.w<.5){ D=uSp.x; float i=floor(Rr/D); rc1=(i+.5)*D; nn=max(6.,floor(6.2831853*rc1/D)); sc=1.; du=(Rr-rc1)/D; far=i; } else { float q=uSp.x*1.75,i=floor(log(Rr)/q-uMa.w*.05); rc1=exp((i+.5+uMa.w*.05)*q); D=rc1*q; nn=floor(6.2831853/q); sc=1.; du=(log(Rr)/q-uMa.w*.05-i-.5); far=i; }
    float a=th/6.2831853*nn+(mod(far,2.)<.5?0.:.5),j=floor(a),tc=(j+.5-(mod(far,2.)<.5?0.:.5))/nn*6.2831853,dv=(a-j-.5)*6.2831853*rc1/nn/D; float r0=rc1/uZoom,see=smoothstep(uSp.y+.02,uSp.y-.16,r0)*smoothstep(.012,.05,r0);
    if(see>.003){ float v=0.,hu=0.,s0=0.; for(int i=0;i<${WV};i++){ vec4 w=uWv[i]; if(w.z<=.004) continue; float x=(r0-w.x)/w.y; float g=(exp(-x*x)+.42*exp(-abs(x)*.55)*step(x,0.))*w.z; v+=g; hu+=g*w.w; s0+=g; } float pt=uMx<.999?pattern(uMa,r0,tc):0.; if(uMx>.001) pt=mix(pt,pattern(uMb,r0,tc),uMx); hu=s0>.001?hu/s0:0.; float tw=.82+.18*h21(vec2(j,far+3.)); float I=v*1.2+pt*uSp.z*(.50+.9*v); hu=mix(hu,smoothstep(.45,.95,pt),.6*(1.-min(1.,v))); hu=mix(hu,1.-hu,thing);
      float w=clamp(.13+.27*sqrt(clamp(I,0.,1.4)),.10,.45),r=length(vec2(du,dv)),aa=max(px*uZoom/D,.02),dt=smoothstep(w+aa,w-aa,r),ha=exp(-r*r*7.)*.13; vec3 q=mix(uC1,uC2,clamp(hu,0.,1.)); c+=(mix(q,vec3(1.),.22*clamp(I-.5,0.,1.))*dt*1.15+q*ha)*I*uSp.z*see*tw*(.35+.65*lum)*smoothstep(.0,.5,D/px*.12); } }
#endif
#ifdef BARS
  if(uBr.w>.004){ vec2 nr=vec2(-sin(uBr.x),cos(uBr.x)); float s=dot(e,nr)+h*1.7,x=s*uBr.y-uBr.z,id=floor(x),f=abs(x-id-.5); float hh=h21(vec2(id,3.7)),on=step(.42,hh)*(.45+.55*fract(hh*7.)),wd=.13+.22*fract(hh*13.),q=(x-id-.5)/wd,aa=max(px*uBr.y/wd,.02),b=smoothstep(1.+aa,1.-aa,abs(q)),core=.16+.84*pow(clamp(.5+.5*q,0.,1.),3.),sm=fbm(vec3(e*1.6+vec2(uT*.05,0.),uT*.09)); float al=dot(e,vec2(cos(uBr.x),sin(uBr.x))); c+=mix(uC1,uC2,abs(step(.66,h21(vec2(id,9.1)))-thing))*(b*core*(.40+1.1*sm)+exp(-max(abs(q)-1.,0.)*wd*18.)*.045)*on*uBr.w*exp(-s*s*.9)*(.6+.4*lum+ed*1.1)*(.75+.25*sin(al*2.-uT*.3)); }
#endif
  // ---- the room, upside down
#ifdef OBS
  if(uOb.x>.004){ vec2 q=uOb.zw-p; vec4 t=vec4(0); float tn=h21(gl_FragCoord.xy+fract(uT*7.)*37.)*6.2831853; for(int i=0;i<16;i++){ float f=float(i),g=f*2.39996+tn,rd=uOb.y*sqrt((f+.3)/16.); vec2 w=U2(q+vec2(cos(g),sin(g))*rd),m=smoothstep(vec2(0.),vec2(.06),w)*smoothstep(vec2(1.),vec2(.94),w); vec4 z=texture(uSkin,w); float a=(smoothstep(.006,.035,rise(w))+smoothstep(.25,.8,texture(uSurf,w).g)*.55)*m.x*m.y; t+=vec4(z.rgb*z.rgb*a,a); } t/=16.; float g=dot(t.rgb,vec3(.3,.56,.14)); vec3 q2=mix(t.rgb*1.4,mix(uC1,vec3(1.,.93,.82),.25)*g*2.2,.7)+uC1*t.a*.030; c+=q2*uOb.x*(.60+.40*lum)*smoothstep(1.5,.3,length(e))*(.84+.16*vn(vec3(p*3.,uT*.4))); }
#endif
  // ---- the point itself, and what it lights
  float r2=dot(e,e),b=uPt.z; vec3 w=mix(uC1,vec3(1.,.96,.90),.72); c+=w*b*(exp(-r2/(uPt.w*uPt.w*.000060+px*px*1.6))*3.2+exp(-sqrt(r2)*mix(70.,14.,clamp(uPt.w*.32,0.,1.)))*.55+exp(-sqrt(r2)*9.)*.050); c+=mix(uC1,w,.35)*b*lum*lam*.0135/(d3*d3+.010)*(1.+ed*2.2);
  if(uShock>.004) c+=mix(uC1,vec3(1.,.95,.9),.6)*uShock*lum*(.05+.32*lam+ed*.6);
  c*=1.+.08*(h21(gl_FragCoord.xy+fract(uT)*61.)-.5); o=vec4(max(c,0.)*uK,1); }`;
const defs = L => '\n' + L.map(k => '#define ' + k).join('\n') + '\n', KIND = { rings: 0, spiral: 1, flower: 2, cells: 3, pulse: 4 }, ALL = ['line', 'dots', 'bars', 'obs'];

export class Pinhole {
  static parts = null;
  static get early() { return [[defs((this.parts || ALL).map(k => k.toUpperCase())) + FS]]; }
  constructor(s) {
    this.s = s; this.box = s.box; this.read = new Reader(s); this.parts = this.constructor.parts || ALL; this.solo = this.constructor.parts ? this.constructor.parts[0] : ''; this.key = this.parts.join(''); this.t = 0; this.W = []; this.dust = new Dust(s, 500); this.at = this.place(); this.b = 0; this.size = .6; this.reach = 0; this.dots = 0; this.zoom = 1; this.shock = 0; this.bar = 0; this.obs = 0; this.blur = .06; this.lean = pick([-1, 1]) * (.35 + R() * .5); this.go1 = 0; this.ph = 0; this.name = ''; this.cue = -1; this.A = [0, 3, 2.2, 0]; this.B = [1, 3, 5, 0]; this.mx = 0; this.gap = .034; this.log = 0; this.pair = [.05, .55]; this.order = []; this.edges(); this.thump = 0; this.other = 0; this.turn = 0;
  }
  // Where the hole is: near the middle of what is there to see, on a bare piece of wall if there is one, so that nothing hides it
  place() {
    const s = this.s, [x0, y0, x1, y1] = this.box, [hx, hy] = s.e.hub, O = s.open; let best = -1e9, at = [hx, hy]; for (let i = 0; i < 400; i++) { const x = mix(x0, x1, .24 + .52 * R()), y = mix(y0, y1, .22 + .50 * R()); if (!s.lit(x, y)) continue; const [X, Y] = s.px(x, y), S = s.S, j = (Y | 0) * S.mw + (X | 0); let rough = 0; for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6], [14, 0], [-14, 0], [0, 14], [0, -14]]) { const q = clamp((Y | 0) + b, 0, S.mh - 1) * S.mw + clamp((X | 0) + a, 0, S.mw - 1); rough += abs(S.surf[q * 4] - S.surf[j * 4]) + S.surf[q * 4 + 1] * .3; } const v = -rough * 2.2 - O.at(x, y) * O.shut * .5 - hypot(x - (x0 + x1) / 2, (y - mix(y0, y1, .42)) * 1.2) * 1.1; if (v > best) { best = v; at = [x, y]; } } return at;
  }
  // real edges, for whatever is small and dry and sharp
  edges() { const s = this.s, L = []; for (const c of s.K.curves) { if (c.len * min(1.2, c.str) < 15) continue; for (let i = 0; i < c.P.length; i += 5) { const [x, y] = s.p(c.P[i][0], c.P[i][1]); if (s.lit(x, y)) L.push([x, y]); } } this.E = L; }
  tone(k) { const P = this.pal; if (!P) return [1, 1, 1]; const f = mod(k, 1) * 5, i = f | 0, t = f - i, v = [0, 1, 2].map(q => mix(P[i * 3 + q], P[(i + 1) % 5 * 3 + q], t)), m = max(...v, .05), w = v.map(q => (q / m) ** 1.5), l = .25 * w[0] + .62 * w[1] + .13 * w[2], up = max(0, .30 - l) * .6; return w.map((q, i) => min(1, q + up * [.35, 1, .5][i])); }
  wave(o) { if (this.W.length >= WV) { let k = 0; this.W.forEach((w, i) => { if (w.s * exp(-w.r) < this.W[k].s * exp(-this.W[k].r)) k = i; }); this.W.splice(k, 1); } this.W.push({ r: 0, w: .03, s: 1, v: 1, h: 0, fall: .35, ...o }); }
  go(x, y, size = 1) { this.shock = max(this.shock, .8 * size); this.wave({ w: .10, s: 1.5 * size, v: 1.5, fall: .3 }); this.thump = 1; }
  // dry little sounds glint on a real edge, a little way ahead of the last ring
  glint(v) { const L = this.E; if (!L.length) return; const c = R() < .7 ? this.c1 : this.c2, q = pick(L); if (!c) return; for (let i = 0; i < 3; i++) { const dx = q[0] - this.at[0], dy = q[1] - this.at[1], l = hypot(dx, dy) || 1, sp = .05 + .25 * R(); this.dust.throw({ x: q[0] + (R() - .5) * .02, y: q[1] + (R() - .5) * .01, vx: dx / l * sp + (R() - .5) * .10, vy: dy / l * sp - .06 * R(), life: .22 + .35 * R(), r: .0016 + .0022 * R(), c: c.map(z => (z * .7 + .35) * v * 1.5), g: .35, drag: 2.2, streak: .05 }); } }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, fresh = n !== this.name || this.trip !== A.trip; this.t += dt; if (fresh) { this.name = n; this.trip = A.trip; if (n === 'arrive') { this.go(0, 0, 1.1); this.order = shuffled(['rings', 'spiral', 'flower', 'pulse', 'cells']); this.cue = -1; } if (n === 'drift' && !A.mine) this.lean = pick([-1, 1]) * (.35 + R() * .5); }
    // ---- what is heard
    let rest = false; for (const e of A.due) {
      const v = e.v ?? .5; if (e.k === 'one') { this.b = max(this.b, .55 + .6 * v); this.wave({ w: .022, s: .55 * v + .2, v: { drift: .30, glow: .26 }[n] || .55, h: .0, fall: .5, line: 1 }); } else if (e.k === 'hit') { const big = e.of === 'big', w = v > .5 ? v : .4; this.thump = max(this.thump, w); this.b = max(this.b, .7 * w); this.wave({ w: big ? .11 : .042, s: (big ? 1.6 : .95) * w, v: n === 'stir' ? .85 : 1.25, h: 0, fall: .55 }); if (big) this.shock = 1; } else if (e.k === 'snap') this.wave({ w: .018, s: .85 * v, v: 1.7, h: 1, fall: .6 }); else if (e.k === 'arp') { this.b = max(this.b, .30 + .35 * v); if (n !== 'arrive' || v > .8) this.wave({ w: .012, s: .30 * v, v: n === 'drift' ? .4 : 1.1, h: .35, fall: 1.0 }); } else if (e.k === 'grain') this.glint(v); else if (e.k === 'bass') this.fat = max(this.fat || 0, v); else if (e.k === 'bell') this.wave({ w: .05, s: .55 * v + .15, v: .34, h: .8, fall: .55, line: 1 }); else if (e.k === 'swell') this.air = 1; else if (e.k === 'chord') { this.pair = [mod(this.pair[0] + .2 * (1 + (R() * 2 | 0)), 1), mod(this.pair[1] + .2, 1)]; this.turn = 1 - this.turn; }
    }
    if (this.last !== undefined && !A.mine) this.quiet = A.due.some(e => e.k === 'hit') ? 0 : (this.quiet || 0) + real; this.last = 1; rest = n === 'arrive' && !A.mine && (this.quiet || 0) > 1.6;
    this.b *= exp(-real * ({ drift: 1.5, glow: 1.5, hold: .2 }[n] || (rest ? 1.5 : 5))); this.thump *= exp(-real * 5); this.shock *= exp(-real * 2.6); this.fat = (this.fat || 0) * exp(-real * 4); this.air = (this.air || 0) * exp(-real * .3); for (const w of this.W) { w.r += w.v * dt; w.s *= exp(-w.fall * dt * 1.6); w.w *= 1 + dt * .35; } this.W = this.W.filter(w => w.r < 2.4 && w.s > .012); if (n === 'hold') for (const w of this.W) w.r = max(0, w.r - dt * 2.4);

    // ---- where it all is. How far out the dots go, how far apart they are, and what they stand in
    const to = (k, v, r) => { this[k] += (v - this[k]) * min(1, real * r); }, solo = this.solo, far = hypot(this.box[2] - this.box[0], this.box[3] - this.box[1]) * .95; to('reach', { drift: solo === 'dots' ? .5 : .05, stir: mix(.10, .75, A.k) * far, climb: mix(.7, 1.05, A.k) * far, hold: .02, arrive: rest ? .16 : 1.1 * far, glow: mix(.9, .03, ease(A.k * 1.1)) * far }[n], n === 'hold' ? 6 : n === 'arrive' ? 9 : 1.6);
    to('dots', { drift: solo === 'dots' ? .5 : .15, stir: .75, climb: .95, hold: .9, arrive: rest ? .25 : 1, glow: .7 }[n], 3); to('bar', !this.parts.includes('bars') ? 0 : solo === 'bars' ? { drift: .35, stir: .55, climb: .8, hold: .05, arrive: 1, glow: .4 }[n] : { drift: 0, stir: 0, climb: .55 * clamp(A.k * 1.6 - .5), hold: 0, arrive: rest ? 0 : this.wide ? .85 : .16, glow: 0 }[n], n === 'arrive' ? 5 : n === 'hold' ? 9 : 2); to('obs', rest ? .95 : n === 'glow' ? .55 * sin(Math.PI * clamp(A.k * 1.1)) : 0, .7); to('blur', rest ? .008 : n === 'glow' ? .02 : .09, .5);
    to('zoom', n === 'hold' ? 7 : n === 'climb' ? mix(1, 1.25, A.k) : 1, n === 'hold' ? 3.2 : 9); to('size', { drift: .55, stir: .5, climb: .5, hold: 1.5, arrive: .4, glow: .6 }[n], 3); const run = { drift: .25, stir: .5, climb: mix(.6, 3.4, A.k ** 2), hold: -6, arrive: rest ? .15 : 1, glow: .3 }[n]; this.ph += dt * run * (1 + 1.6 * this.thump);
    // every eight bars in the open it stands in something else, and now and then the bars come across
    const cue = n === 'arrive' ? floor(A.beat / 32) : n === 'climb' ? 100 + (A.k > .45 ? 1 : 0) : n === 'stir' ? 200 : 300; if (cue !== this.cue) { this.cue = cue; const next = n === 'arrive' ? this.order[mod(cue, 5)] || 'rings' : n === 'climb' ? (A.k > .45 ? 'tunnel' : 'pulse') : n === 'stir' ? 'rings' : 'rings'; this.set(next); this.wide = n === 'arrive' && R() < .55; if (this.wide) this.lean += (R() - .5) * 1.2; }
    this.mx = min(1, this.mx + real / 1.6); to('other', n === 'arrive' && !rest ? this.turn : n === 'climb' ? A.k : 0, 4); this.lean += real * .035 * (1 + 3 * this.thump); this.A[3] = this.ph * 3.2; this.B[3] = this.ph * 3.2; this.dust.step(dt);
    if (n === 'hold') { const left = A.len - A.age; this.size = .6 + 2.6 * A.k ** 2; if (left < .16) this.b *= exp(-real * 40); else this.b = max(this.b, .6 + 1.7 * A.k ** 2); } if (rest || n === 'glow') this.b = max(this.b, .18); if (n === 'drift' || solo) this.b = max(this.b, .10 + .06 * sin(this.t * .9));
  }
  set(k) { this.A = this.B; this.mx = 0; this.log = k === 'tunnel' ? 1 : 0; this.B = k === 'tunnel' ? [4, 3, 1.3, 0] : [KIND[k], { spiral: pick([2, 3, 4, 5]), flower: pick([3, 4, 5, 6]) }[k] || 3, { rings: 2.2, spiral: pick([-6, 5, 8]), flower: pick([1.6, 2.4, 3.1]), cells: pick([4, 6]), pulse: pick([1.1, 1.8]) }[k], 0]; this.gap = k === 'tunnel' ? .060 : pick([.026, .032, .040]); }

  draw(U, c) {
    const { s } = this, { G } = s; this.pal = U.uPal; this.c1 = this.tone(this.pair[0]); this.c2 = this.tone(this.pair[1]); const W = new Float32Array(WV * 4); this.W.forEach((w, i) => W.set([w.r, w.w, w.s * (this.solo === 'bars' ? .35 : 1), w.h], i * 4)); const fat = 1 + .25 * (this.fat || 0);
    s.add(); G.draw(s.prog('pin' + this.key, defs(this.parts.map(k => k.toUpperCase())) + FS), c, c.w, c.h, { ...U, uPt: [...this.at, this.b, this.size], uP3: s.at3(...this.at), uWv: W, uSp: [this.gap, this.reach, this.parts.includes('dots') ? this.dots * fat : 0, this.log], uMa: this.A, uMb: this.B, uMx: this.mx, uZoom: this.zoom, uShock: this.shock, uThing: this.other, uBr: [this.lean, 5.2, this.ph * .22, this.bar * (.75 + .5 * this.thump)], uOb: [this.obs, this.blur, this.box[0] + this.box[2], this.box[1] + this.box[3]], uC1: this.c1, uC2: this.c2 }); s.plain();
    if (this.dust.L.length) this.dust.draw(U, c, U.uK);
  }
}
// one part of it at a time
export class Dots extends Pinhole { static parts = ['dots']; }
export class Bars extends Pinhole { static parts = ['bars']; }
