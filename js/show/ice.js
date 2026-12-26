// Black ice. The wall is a lake that has frozen so clear that it looks like nothing at all. Your real things are frozen into it, with a breath of frost where the ice touches them.
// Something very large moves underneath. One never sees what it is, only its light, and that the ice bends when it comes up: every stroke of the bass is a swell that runs through the whole sheet, and when the bass slides, everything that lies under the ice slides with it.
// On top the hats run as cracks. Each one sets out from the edge of a real thing, a step to a stroke, forks, and stops where it comes to the next one. A crack is not a line but a wall of white glass that goes down into the dark, and one sees that wall from the side. The tune leaves bubbles that froze on their way up, flat and round, one above another.
import { NOISE, ROOM, Dust } from './stage.js';
import { Reader } from './reader.js';
import { outlines } from './flight.js';
import { tracks } from './phase.js';
const { sin, cos, min, max, hypot, floor, exp, sign, abs, atan2, PI } = Math, TAU = PI * 2, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, pick = a => a[R() * a.length | 0], SEGS = 3072;

// uWv: a swell: where it began, how old it is, how strong. uUn: what is underneath: where, how near, how bright. uUd: which way it lies, how long it is. uSh: how far everything below has slid. uHow: frost, specks, how much light comes through from below, flash
const FS = NOISE + ROOM + `out vec4 o; uniform sampler2D uSdf; uniform vec4 uWv[6],uUn,uUd,uHow; uniform vec2 uSh; uniform vec3 uCa,uCb,uCc,uWh;
vec3 swell(vec2 p){ vec3 s=vec3(0); float bent=(vn(vec3(p*3.1,uT*.08))-.5)*.20+(vn(vec3(p*8.,4.))-.5)*.045; for(int i=0;i<6;i++){ if(uWv[i].w<.004) continue; vec2 d=p-uWv[i].xy; float r=length(d)+1e-3,a=uWv[i].z,f=r+bent*min(1.,a*2.5)-a*.62,w=.055+a*.05,e=exp(-f*f/(w*w)*.5)*uWv[i].w*smoothstep(.04,.42,a)*exp(-a*1.0)/(1.+r*.8),q=f/w; s.z+=e*(1.-q*q); s.xy+=d/r*e*q*(q*q-3.)/w*.05; } return s; }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; }
  float d=texture(uSdf,u).r,lum=.45+.55*S.a,ed=smoothstep(.12,.85,S.g),gr=h21(gl_FragCoord.xy+7.3); vec3 w=swell(p),c=vec3(0);
  vec2 st=uSt*1.5; vec3 n=normalize(vec3(texture(uSurf,u-vec2(st.x,0)).r-texture(uSurf,u+vec2(st.x,0)).r,texture(uSurf,u-vec2(0,st.y)).r-texture(uSurf,u+vec2(0,st.y)).r,.13));
  // looking down through it: what is below is moved by the bend of the sheet
  vec2 q=p+uSh-w.xy*.55-n.xy*.012; float dk=fbm(vec3(q*2.6+3.,uT*.035)),dv=fbm(vec3(q*6.5-uT*.05,uT*.05+9.));
  vec2 b=q-uUn.xy; b=vec2(dot(b,uUd.xy),dot(b,vec2(-uUd.y,uUd.x))); b.y+=.10*sin(b.x*4.+uT*.7)*uUd.z; b.y/=1.-.45*smoothstep(0.,uUd.z,abs(b.x)); float far=1.-uUn.z,wide=mix(.115,.30,far),m=length(vec2(max(0.,abs(b.x)-uUd.z*.75),b.y))/wide,body=exp(-m*m*1.6),rim=exp(-pow(abs(m-.92)/mix(.10,.42,far),2.));
  vec3 lit=mix(uCa,uCb,clamp(.5+b.x/uUd.z*.6+(dk-.5)*.9,0.,1.)); float rb=.5+.5*sin(b.x*46.-uT*1.3+dk*5.+b.y*9.),rib=mix(1.,.30+1.25*rb*rb*rb,(1.-far)*.85*smoothstep(1.35,.2,m)); c+=lit*(body*(.30+1.0*dv)*(.35+.9*dk)*rib+rim*.34*dv)*uUn.w; c+=uCc*pow(max(0.,1.-abs(dv-.5)*9.),2.)*body*uUn.w*.35*uUn.z;
  c+=lit*exp(-dot(p-uUn.xy,p-uUn.xy)*3.4)*uUn.w*.05; c*=uHow.z;
  // the swell itself, seen by the light that runs along its slope
  float sl=dot(w.xy,normalize(vec2(-.5,-.8))); c+=mix(uCa,uWh,.55)*(min(1.,pow(max(0.,sl)*2.0,2.4))*.42+max(0.,w.z)*.05)*(.35+1.1*dv)*lum;
  // where the ice holds on to something real: frost, and the edge of the thing caught by whatever passes under it
  float fn=vn(vec3(p*vec2(230.,210.),2.))*.6+vn(vec3(p*vec2(95.,120.),5.))*.6,fr=exp(-d*95.)*smoothstep(.50,1.0,fn)*.42+exp(-d*260.)*.5+exp(-d*22.)*.05; vec2 to=normalize(uUn.xy-p+1e-4); float near=exp(-dot(p-uUn.xy,p-uUn.xy)*5.); c+=mix(uWh,lit,.35)*fr*uHow.x*(.10+.55*near*uUn.w+.9*max(0.,w.z))*lum; c+=lit*ed*max(0.,.15+dot(n.xy,to))*(near*1.5+.10)*uUn.w*lum*(.5+uHow.x);
  // specks, at two depths
  for(int i=0;i<2;i++){ float k=i==0?74.:43.; vec2 z=(p+uSh*(i==0?.4:.8)-w.xy*.2)*k,f=fract(z)-.5; vec2 h=h22(floor(z)+float(i)*31.); float s=step(.90,h.x)*exp(-dot(f-(h-.5)*.6,f-(h-.5)*.6)*(i==0?160.:90.)); c+=mix(uWh,uCa,h.y)*s*uHow.y*(.35+.65*sin(uT*(.3+h.y)+h.x*90.))*(.35+near*1.4*uUn.w); }
  c+=(uWh*.75+uCa*.25)*(ed*.9+exp(-d*26.)*.22+.028)*uHow.w*lum; c*=1.+.10*(gr-.5); o=vec4(max(c,0.)*uK,1); }`;

// a piece of a crack: its line on top, and the wall of glass that hangs from it. a: from, to. b: how bright its line is, its wall, how deep, how much of the second color
const CRACK_V = ROOM + `uniform sampler2D uSeg; uniform vec2 uSh; out vec3 q; flat out vec4 b; out vec2 g; void main(){ int i=gl_VertexID/12,v=gl_VertexID%12,w=v/6; v%=6; vec4 a=texelFetch(uSeg,ivec2(i,0),0); b=texelFetch(uSeg,ivec2(i,1),0); float s=v==1||v==2||v==4?1.:0.,t=v==2||v==4||v==5?1.:0.; vec2 p=mix(a.xy,a.zw,s),d=normalize(a.zw-a.xy+1e-6),n=vec2(-d.y,d.x),x; g=p*vec2(1.)+float(i)*.013;
  if(w==0){ float r=.0062; x=p+n*(t*2.-1.)*r+d*(s*2.-1.)*r*.5; q=vec3(t*2.-1.,0.,0.); } else { vec2 dn=((p-uHub)*.24+vec2(.022,.070))*b.z; x=p+dn*t+uSh*t*.35; q=vec3(0.,t,1.); } bool on=max(b.x,b.y)>.004; gl_Position=on?vec4(x.x*2./uAsp,x.y*2.,0,1):vec4(9,9,9,1); }`;
const CRACK_F = NOISE + ROOM + `in vec3 q; flat in vec4 b; in vec2 g; out vec4 o; uniform vec3 uCa,uCb,uWh; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 S=texture(uSurf,u); if(S.b<=0.) discard; vec3 c=mix(uCa,uCb,b.w); float hide=1.-.8*smoothstep(.04,.3,S.r); if(q.z<.5){ float r=abs(q.x)*.0062/uTx.y; o=vec4((mix(c,uWh,.75)*exp(-r*r*mix(2.6,1.0,min(1.,b.x)))*1.25+c*exp(-r*.55)*.12)*b.x*uK*hide,1); } else { float f=1.-q.y,z=.35+.9*vn(vec3(g*210.,q.y*3.))*vn(vec3(g*58.,q.y*7.+4.))*1.7; o=vec4(mix(c,uWh,.30*f)*f*sqrt(f)*z*b.y*.95*uK*hide,1); } }`;
// a bubble that froze: a flat round thing seen a little from the side. a: where, how large, how bright. b: color
const BUB_V = ROOM + `uniform sampler2D uSeg; out vec2 q; flat out vec4 a,b; void main(){ int i=gl_VertexID/6,v=gl_VertexID%6; a=texelFetch(uSeg,ivec2(i,0),0); b=texelFetch(uSeg,ivec2(i,1),0); q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.)*2.2; vec2 p=a.xy+q*a.z; gl_Position=a.w>.004?vec4(p.x*2./uAsp,p.y*2.,0,1):vec4(9,9,9,1); }`;
const BUB_F = NOISE + ROOM + `in vec2 q; flat in vec4 a,b; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; if(texture(uSurf,u).b<=0.) discard; float px=uTx.y/a.z,wb=1.+.07*sin(atan(q.y,q.x)*3.+a.x*40.)+.04*sin(atan(q.y,q.x)*5.+a.y*70.),r=length(q)/wb,in_=smoothstep(1.+px,1.-px,r); float e=exp(-pow((r-.90)/max(.055,px*1.2),2.)),hl=exp(-dot(q-vec2(-.38,-.46),q-vec2(-.38,-.46))*16.); vec3 c=b.rgb*(in_*(.10+.30*r*r)+e*.75*(.55+.45*dot(normalize(q+1e-4),normalize(vec2(-.5,-.8))))+exp(-max(0.,r-.9)*3.4)*.09*(1.-in_))+vec3(1)*(hl*.55*in_+e*.14); o=vec4(c*a.w*uK,1); }`;

export class BlackIce {
  static parts = null;
  static get early() { const P = this.parts || ['deep', 'cracks', 'bubbles']; return [...(P.includes('deep') ? [[FS]] : []), ...(P.includes('cracks') ? [[CRACK_F, CRACK_V]] : []), ...(P.includes('bubbles') ? [[BUB_F, BUB_V]] : [])]; }
  constructor(s) {
    this.s = s; this.read = new Reader(s); this.parts = this.constructor.parts || ['deep', 'cracks', 'bubbles']; this.solo = this.constructor.parts ? this.parts[0] : ''; this.W = outlines(s); this.tr = tracks(s); this.box = s.box; this.t = R() * 50; this.waves = []; this.segs = []; this.runs = []; this.bubs = []; this.wells = []; this.dust = new Dust(s, 400); this.buf = new Float32Array(SEGS * 8); this.bb = new Float32Array(SEGS * 8); this.flash = 0; this.sh = [0, 0]; this.sv = [0, 0]; const [x0, y0, x1, y1] = this.box; this.size = [x1 - x0, y1 - y0]; this.b = { x: x0 - .2, y: mix(y0, y1, .7), tx: mix(x0, x1, .3), ty: mix(y0, y1, .6), vx: .02, vy: 0, z: .1, l: 0, a: 0 }; this.go_ = 0; this.last = 0; this.heal = 1; this.name = ''; this.near = .2; this.up = .4;
  }
  free() { this.s.G.free(this.st); this.s.G.free(this.sb); } resize() { }
  away(x, y) { const { D, w, h } = this.W, X = (x / this.s.e.asp + .5) * w | 0, Y = (y + .5) * h | 0; return X < 0 || Y < 0 || X >= w || Y >= h ? 0 : D[Y * w + X]; }
  lit(x, y) { const S = this.s.S, X = (x / this.s.e.asp + .5) * S.mw | 0, Y = (y + .5) * S.mh | 0; return X > 0 && Y > 0 && X < S.mw && Y < S.mh && S.mask[Y * S.mw + X] > 127; }
  any() { const [x0, y0, x1, y1] = this.box; for (let i = 0; i < 40; i++) { const x = mix(x0, x1, R()), y = mix(y0, y1, R()); if (this.lit(x, y)) return [x, y]; } return [...this.s.e.hub]; }
  // a place on the edge of something real, and which way is out
  edge() { if (!this.tr.length || R() < .12) { const p = this.any(); return [p[0], p[1], R() * TAU]; } const T = pick(this.tr), i = 2 + (R() * (T.P.length - 4) | 0), a = T.P[i - 2], b = T.P[i + 2], [x, y] = T.P[i]; let n = atan2(b[0] - a[0], -(b[1] - a[1])); if (this.away(x + cos(n) * .02, y + sin(n) * .02) < this.away(x - cos(n) * .02, y - sin(n) * .02)) n += PI; return [x, y, n + (R() - .5) * 1.3]; }
  // a crack, made in one go and shown piece by piece. steps: how many pieces, over: how long it takes, v: how bright
  crack(at, o = {}) {
    const { steps = 9, over = .2, v = 1, len = .030, fork = .20, turn = .55, wait = 0, deep = 1, gen = 0 } = o; let [x, y, a] = at, home = a, free = 0; const room = gen ? 1 : clamp(.35 + this.space(x, y) * 7, .35, 1); const hue = R() < .7 ? R() * .3 : .6 + R() * .4;
    const N = max(3, steps * 2.3 * room | 0); for (let i = 0; i < N; i++) { a = home + (R() - .5) * 2 * turn * (R() < .12 ? 2.2 : .9); home += (R() - .5) * .20; const l = len / 2.3 * (.4 + R() * 1.2), X = x + cos(a) * l, Y = y + sin(a) * l; if (!this.lit(X, Y)) break; const d = this.away(X, Y); free = max(free, d); if (free > .02 && d < .0045) { this.push(x, y, X, Y, wait + over * i / N, v, hue, deep); break; }
      this.push(x, y, X, Y, wait + over * i / N, v * (1 - .6 * i / N), hue, deep * (.7 + .5 * R())); if (gen < 2 && R() < fork / 2.1) this.crack([X, Y, a + (R() < .5 ? -1 : 1) * (.5 + R() * .6)], { ...o, steps: max(2, (N - i) / 2.3 * .55 | 0), over: over * .6, wait: wait + over * i / N, v: v * .7, gen: gen + 1, deep: deep * .8 }); x = X; y = Y; }
    return [x, y, home];
  }
  // how much room there is round a place
  space(x, y) { let m = 0; for (let i = 0; i < 8; i++) { const a = i * PI / 4; m = max(m, this.away(x + cos(a) * .05, y + sin(a) * .05)); } return m; }
  push(x0, y0, x1, y1, wait, v, hue, deep) { if (this.segs.length >= SEGS) this.segs.shift(); this.segs.push({ x0, y0, x1, y1, a: -wait, v, hue, deep, h: .7 + R() * .6 }); }
  // the whole sheet gives: from one place in all directions, and once round it
  star(x, y, v = 1, n = 9) { const a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + TAU * i / n + (R() - .5) * .4; this.crack([x, y, a], { steps: 12 + R() * 16 * v | 0, over: .16 + .12 * R(), v, len: .034, fork: .16, turn: .30, deep: 1.25 }); } for (const r of [.075, .17]) { if (R() > v * .8 || this.space(x, y) < r * .4) continue; const m = 44; let p = null, w = 1, on = 1; for (let i = 0; i <= m; i++) { const a = a0 + TAU * i / m; w += (R() - .5) * .09; w += (1 - w) * .2; if (i % 5 === 0) on = R() < .62; const q = [x + cos(a) * r * w, y + sin(a) * r * w]; if (p && on && this.lit(...q) && this.lit(...p) && this.away(...q) > .004) this.push(...p, ...q, .05 + r * .5, v * .5, .1, .8); p = q; } } }
  go(x, y, size = 1) { this.star(x, y, .5 + .5 * size, 5 + 5 * size | 0); this.wave(x, y, size); }
  wave(x, y, v) { this.waves.push({ x, y, a: 0, v }); if (this.waves.length > 6) this.waves.shift(); }
  bubble(m, v, pan = 0) {
    const [x0, y0, x1, y1] = this.box; let w = this.wells.find(q => abs(q.m - m) < .6); if (!w) { const y = mix(y1, y0, .12 + .76 * clamp((m - 62) / 32)); let b = null; for (let i = 0; i < 26; i++) { const x = mix(x0, x1, clamp(.5 + pan * .5 + (R() - .5) * .9, .04, .96)), Y = y + (R() - .5) * (this.solo ? .34 : .16); if (!this.lit(x, Y)) continue; const aw = this.away(x, Y), d = (this.solo ? -abs(aw - .036) - (aw < .018 ? .3 : 0) : aw) - (this.wells.some(q => hypot(q.x - x, q.y - Y) < .09) ? .2 : 0); if (!b || d > b.d) b = { x, y: Y, d }; } if (!b) return; w = { x: b.x, y: b.y, m, n: 0 }; this.wells.push(w); if (this.wells.length > 14) this.wells.shift(); }
    const k = w.n++ % 7; this.bubs.push({ x: w.x + (R() - .5) * .012, y: w.y - k * .017, r: (.010 + .017 * v) * (1 - k * .06) * (.8 + .4 * R()), v, a: 0, h: R() }); if (this.bubs.length > 90) this.bubs.shift();
  }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, part = A.part || 0, lv = M.level ?? .4, P = this.parts, has = k => P.includes(k), own = A.word !== '' && !this.read.mine && !this.solo, hub = this.s.e.hub, B = this.b; this.t += real; this.since = (this.since ?? 9) + real;
    // ---- what is played
    for (const e of A.due) {
      const v = e.v ?? .5; if (e.k === 'tick') this.tick(1, .5 * v, .10); else if (e.k === 'roll') { this.tick(e.n, .55 + .45 * v, e.d || .3); } else if (e.k === 'crack') { const q = this.any(); if (has('cracks')) this.star(q[0], q[1], .30 + .3 * v, 3 + 3 * v | 0); this.wave(q[0], q[1], .35 * v); }
      else if (e.k === 'snap') { if (e.big || !own) this.snare(v); else this.flash = max(this.flash, .22 * v); } else if (e.k === 'bass') this.rise(v, e.m); else if (e.k === 'slide') { const w = sign((e.m ?? 0) - (e.from ?? 0)) || 1; this.sv[0] += w * (.55 + .5 * v); this.sv[1] -= .10 * w; } else if (e.k === 'hit' && !own && this.since > .16) { this.since = 0; this.rise(v, 36 + R() * 8); } else if ((e.k === 'tune' || e.k === 'bell' || e.k === 'arp' && !own) && e.m) { if (has('bubbles')) this.bubble(e.m, clamp(v), e.pan || 0); if (e.k === 'arp') this.tick(1, .5 * v, .1); }
      else if (e.k === 'swell') this.up = min(1.2, this.up + .12); else if (e.k === 'stop') { this.flash = 1; this.hush = 1; }
    }
    if (n !== this.name || part !== this.pt) { const was = this.name; this.name = n; this.pt = part; if (n === 'arrive' && was && part < 2) { const q = this.lit(...hub) ? hub : this.any(); if (has('cracks')) this.star(q[0], q[1], 1.3, 13); this.wave(q[0], q[1], 1.6); this.flash = 1.6; this.hush = 0; } else if (n === 'arrive' && part === 3) { const q = this.any(); if (has('cracks')) this.star(...q, 1.1, 10); this.flash = 1.2; } if (n === 'drift' || n === 'glow') this.hush = 0; }
    // ---- cracks close again, slowly, the way ice heals. More slowly when it is quiet
    const life = n === 'arrive' ? part === 2 ? 8 : 3.3 : n === 'hold' ? 3 : n === 'glow' ? 6.5 : 5.5; for (const q of this.segs) { q.a += real; if (q.a > 0) q.v *= exp(-real / life * q.h); } this.segs = this.segs.filter(q => q.a < 0 || q.v > .02);
    for (const b of this.bubs) { b.a += real; b.v *= exp(-real / (n === 'arrive' ? 7 : 12)); } this.bubs = this.bubs.filter(b => b.v > .025); for (const w of this.waves) w.a += real; this.waves = this.waves.filter(w => w.a < 3.4); this.flash *= exp(-real * 7.5);
    // ---- everything below slides, and comes back
    for (const i of [0, 1]) { this.sv[i] += (-this.sh[i] * 26 - this.sv[i] * 7) * real; this.sh[i] = clamp(this.sh[i] + this.sv[i] * real, -.3, .3); }
    // ---- what is underneath. It takes its time, turns towards wherever it is going, and comes up when it is called
    const [x0, y0, x1, y1] = this.box; if (hypot(B.tx - B.x, B.ty - B.y) < .16 || (this.go_ -= real) < 0) { this.go_ = 7 + R() * 6; const q = this.any(); B.tx = mix(q[0], hub[0], .2); B.ty = mix(q[1], hub[1], .2); } const sp = own ? { drift: .05, stir: .08, climb: mix(.10, .34, A.k), hold: .02, arrive: part === 2 ? .09 : .16, glow: .05 }[n] : .06 + .12 * lv, dx = B.tx - B.x, dy = B.ty - B.y, L = hypot(dx, dy) + 1e-4; B.vx += (dx / L * sp - B.vx) * min(1, real * .8); B.vy += (dy / L * sp - B.vy) * min(1, real * .8); B.x += B.vx * real; B.y += B.vy * real; { let a = atan2(B.vy, B.vx) - B.a; a -= TAU * Math.round(a / TAU); B.a += a * min(1, real * .7); }
    const z = this.hush ? .0 : own ? { drift: .10, stir: .30, climb: mix(.35, .85, A.k), hold: 0, arrive: part === 2 ? .9 : .55, glow: mix(.5, .05, A.k) }[n] : .28 + .5 * lv; this.near += (z - this.near) * min(1, real * (this.hush ? 9 : .9)); this.up *= exp(-real * 1.5); B.l *= exp(-real * 2.1);
    this.dust.step(real);
  }
  // hats: every stroke lets a crack go on by a step, a roll is one that runs
  tick(n, v, d) { if (!this.parts.includes('cracks')) return; if (n > 1) { const at = this.edge(); this.crack(at, { steps: n * 2 + 3, over: d, v: min(1.2, v), len: .032, fork: .14, turn: .42 }); if (n >= 8) this.crack([at[0], at[1], at[2] + .5], { steps: n + 2, over: d, v: v * .8, len: .026, fork: .2 }); return; } let r = this.run; if (!r || r.n++ > 7 || !r.at || !this.lit(r.at[0], r.at[1]) || this.away(r.at[0], r.at[1]) < .004 && r.n > 2) r = this.run = { at: this.edge(), n: 0 }; r.at = this.crack(r.at, { steps: 2, over: .06, v, len: .027, fork: .10, turn: .5, deep: .8 }); }
  snare(v) { const at = this.edge(), [x, y] = at; this.flash = max(this.flash, .55 * v); if (this.parts.includes('cracks')) this.star(x, y, .75 * v, 6 + 3 * v | 0); this.wave(x, y, .4 * v); const c = this.cw || [1, 1, 1]; for (let i = 0; i < 26 * v; i++) { const a = R() * TAU, q = .15 + R() * .75; this.dust.throw({ x, y, vx: cos(a) * q, vy: sin(a) * q - .1, life: .5 + R() * 1.1, r: .0011 + .0010 * R(), c, g: .55, drag: 2.2, streak: .03, hop: .3, tw: 9 + 14 * R() }); } }
  rise(v, m = 34) { const B = this.b; B.l = max(B.l, v); this.wave(B.x, B.y, 1.05 * v); B.vx += (R() - .5) * .10 * v; B.vy += (R() - .5) * .08 * v; }

  inks(P) { const C = [0, 1, 2, 3, 4].map(i => { const c = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = max(...c, .04); return c.map(v => v / m); }), y = i => P[i * 3] * .3 + P[i * 3 + 1] * .6 + P[i * 3 + 2] * .1, O = [0, 1, 2, 3, 4].sort((a, b) => y(b) - y(a)), sat = i => 1 - min(...C[i]), K = O.slice(1).sort((a, b) => sat(b) - sat(a)), W = C[O[0]].map(v => mix(v, 1, .62)); return [C[K[0]], C[K[1]], C[K[2]], W]; }
  draw(U, c) {
    const { s, b: B, parts: P } = this, { G, g } = s, [Ca, Cb, Cc, W] = this.inks(U.uPal), inks = { uCa: Ca, uCb: Cb, uCc: Cc, uWh: W }, wv = new Float32Array(24); this.cw = W.map(v => v * .9); this.waves.forEach((w, i) => wv.set([w.x, w.y, w.a, w.v], i * 4)); const H = s.e.hand; if (H && H.k > .1 && R() < .02) this.wave(H.x, H.y, .25);
    s.add(); if (P.includes('deep')) G.draw(s.prog('blackice', FS), c, c.w, c.h, { ...U, ...inks, uSdf: this.W.tex, uWv: wv, uUn: [B.x, B.y, clamp(this.near + .22 * B.l), (this.hush ? .0 : .16) + .72 * this.near + .85 * B.l + .3 * this.up], uUd: [cos(B.a), sin(B.a), mix(.26, .40, this.near), 0], uSh: this.sh, uHow: [.8, .55, .82, this.flash * .75] });
    // bubbles on their own: frost on every real edge, and the edges catch whatever passes, but it stays unseen
    else if (P.includes('bubbles')) G.draw(s.prog('blackice', FS), c, c.w, c.h, { ...U, ...inks, uSdf: this.W.tex, uWv: wv.map((v, i) => i % 4 === 3 ? v * .3 : v), uUn: [B.x, B.y, clamp(this.near + .22 * B.l), .3 + .6 * this.near + .7 * B.l], uUd: [1, 0, .3, 0], uSh: this.sh, uHow: [2.4, .5, 0, this.flash * .35] });
    else if (this.flash > .02 || this.waves.length) G.draw(s.prog('blackice', FS), c, c.w, c.h, { ...U, ...inks, uSdf: this.W.tex, uWv: wv.map((v, i) => i % 4 === 3 ? v * .1 : v), uUn: [9, 9, 0, 0], uUd: [1, 0, .3, 0], uSh: [0, 0], uHow: [0, 0, 0, this.flash * .35] });
    // on their own, the cracks and the bubbles have nothing behind them, so they shine more
    const bo = this.solo ? 1.8 : 1, put = (name, D, n, F, V, per, k) => { if (!n) return; this[k] ||= G.tex({ w: SEGS, h: 2, ifmt: 'RGBA32F', filter: 'NEAREST' }); g.bindTexture(g.TEXTURE_2D, this[k].t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, SEGS, 2, g.RGBA, g.FLOAT, D); s.add(); G.bind(s.prog(name, F, V), c, c.w, c.h, { ...U, ...inks, uSeg: this[k], uSh: this.sh }); g.drawArrays(g.TRIANGLES, 0, n * per); };
    if (P.includes('cracks')) { const D = this.buf, r = SEGS * 4; let n = 0; for (const q of this.segs) { if (q.a < 0) continue; const i = n++ * 4, f = exp(-q.a * 7); D[i] = q.x0; D[i + 1] = q.y0; D[i + 2] = q.x1; D[i + 3] = q.y1; D[r + i] = q.v * bo * (.34 + .95 * f); D[r + i + 1] = q.v * bo * (.55 + .9 * f) * min(1, q.a * 12); D[r + i + 2] = q.deep * ease(q.a * 3.2); D[r + i + 3] = q.hue; } put('icecracks', D, n, CRACK_F, CRACK_V, 12, 'st'); }
    if (P.includes('bubbles')) { const D = this.bb, r = SEGS * 4; let n = 0; for (const q of this.bubs) { const i = n++ * 4, k = ease(min(1, q.a * 5)), C = q.h < .5 ? Ca : q.h < .8 ? Cb : Cc; D[i] = q.x + this.sh[0] * .3; D[i + 1] = q.y + this.sh[1] * .3 + (1 - k) * .03; D[i + 2] = q.r * (.4 + .6 * k); D[i + 3] = q.v * bo * (.55 + 1.1 * exp(-q.a * 3)) * k; D[r + i] = mix(C[0], W[0], .35); D[r + i + 1] = mix(C[1], W[1], .35); D[r + i + 2] = mix(C[2], W[2], .35); D[r + i + 3] = 0; } put('icebubbles', D, n, BUB_F, BUB_V, 6, 'sb'); }
    this.dust.draw(U, c, .9); s.plain();
  }
}
export class CrackedIce extends BlackIce { static parts = ['cracks']; }
export class Beneath extends BlackIce { static parts = ['deep']; }
export class FrozenBreath extends BlackIce { static parts = ['bubbles']; }
