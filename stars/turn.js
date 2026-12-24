// A night in two minutes. The clock runs on from now to the same hour tomorrow: the stars wheel and leave their trails, the Moon goes over and its light slides across the relief,
// what is bright glints as it slips behind something real, the east goes blue, then red, the Sun comes up over the hills and a whole day of raking light and shadow crosses the wall in ten seconds. Then dusk, and here we are again.
import { HEAD, NOISE, QUAD, clamp, mix, D } from './sky.js';
import { Observer, MakeTime, Equator, Horizon, Body } from './vendor/astronomy.js';
const HOUR = 36e5, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, HILL = `(.9+1.7*vn2(vec2(az*3.2,1.))+.7*vn2(vec2(az*13.,4.))+.35*vn2(vec2(az*60.,9.)))`;
// heights of the Sun that data/day.png holds a sky for (made by make/day.c and make/day.py)
const ALT = [...Array(10)].map((_, i) => i - 18).concat([...Array(33)].map((_, i) => i / 2 - 8), [11, 16, 24, 38, 62]), at = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x < X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y.at(-1); }, slice = a => at(a, ALT, ALT.map((_, i) => i));
const col = (a, L) => { const X = L.map(q => q[0]); return [1, 2, 3].map(i => at(a, X, L.map(q => q[i]))); };
const lag = a => at(a, [-18, -3, 0, 3, 10, 30, 62], [-18, -3.2, -2.1, -1.1, 2.5, 9, 20]);
const SUNC = a => col(a, [[-1, 1, .20, .06], [0, 1, .30, .09], [1.5, 1, .44, .16], [4, 1, .62, .30], [9, 1, .78, .50], [20, 1, .90, .72], [40, 1, .95, .84]]), CLOUD = a => col(a, [[-6, 0, 0, 0], [-4.5, .20, .035, .10], [-3, .85, .20, .30], [-1.5, 1.1, .36, .34], [0, 1.15, .52, .34], [2.5, 1.1, .74, .52], [7, .9, .78, .70], [20, .62, .62, .64]]);

const DAY = HEAD + NOISE + `uniform mat3 uCam; uniform vec2 uRes,uHalf,uMid; uniform float uS,uT,uSlice,uDay,uHour,uCloud,uR,uSunK,uHills; uniform vec3 uSun,uSunC,uCloudC,uCore; uniform vec4 uLedge; uniform sampler2D uAir; out vec4 o;
vec3 one(float i,vec2 q){ vec3 v=texture(uAir,(vec2(mod(i,8.),floor(i/8.))*vec2(48.,32.)+.5+q*vec2(47.,31.))/vec2(384.,192.)).rgb; return pow((v+.055)/1.055,vec3(2.4))*1.3; }
vec3 air(float s,float al){ vec2 q=vec2(sqrt(acos(clamp(s,-1.,1.))/3.14159265),sqrt(clamp(al/90.,0.,1.))); float i=floor(uSlice); return mix(one(i,q),one(min(i+1.,47.),q),uSlice-i); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
void main(){ vec2 X=(gl_FragCoord.xy/uRes*2.-1.)*uHalf/uS*vec2(1,-1); float r=dot(X,X); vec3 v=vec3(4.*X,4.-r)/(4.+r), d=v*uCam; float al=asin(clamp(d.z,-1.,1.))*57.2958, az=atan(d.x,d.y); float s=dot(normalize(d.xy+1e-5),normalize(uSun.xy+1e-5)); vec3 c=air(s,max(al,0.));
  float g=acos(clamp(dot(d,uSun),-1.,1.)); vec3 low=air(s,1.5);
  // thin high cloud, drawn out along the wind and lit from below before anything down here is
  if(uCloud>.01&&al>0.){ vec2 P=d.xy/(d.z+.15); vec2 q=vec2(dot(P,vec2(.82,.57))*.50+uHour*.42,dot(P,vec2(-.57,.82))*1.9); float n=fb(q*1.15+vec2(fb(q*.75+uHour*.10),fb(q*.6-4.))*1.5), k=smoothstep(.44,.76,n)*smoothstep(.0,.07,d.z)*uCloud; float f=.45+1.7*exp(-g*2.2)+.35*smoothstep(.2,1.,s); c=mix(c,c*.7+uCloudC*f*.40*(.45+.9*smoothstep(.48,.88,n)),k*.9); }
  c+=uSunC*uSunK*(1.05*exp(-g*9.5)+.085*exp(-g*2.8)); float R=g/uR; c=mix(c,uCore*(1.+.35*R*R),smoothstep(1.04,.96,R)*min(uSunK*1.4,1.));
  // two lines of hills, the far one in haze
  float hill=${HILL}*uHills, far=(2.1+2.6*vn2(vec2(az*2.1+4.,2.))+.8*vn2(vec2(az*8.,6.)))*uHills; float fa=smoothstep(far+.10,far-.10,al); c=mix(c,low*.42,fa*.85); c*=smoothstep(hill-.12,hill+.12,al);
  // or the horizon is a real edge, and the Sun comes up from behind it
  if(uLedge.z>uLedge.x){ vec2 p=uMid+(gl_FragCoord.xy/uRes*2.-1.)*uHalf; float k=(p.x-uLedge.x)/(uLedge.z-uLedge.x); c*=1.-smoothstep(-.002,.003,p.y-mix(uLedge.y,uLedge.w,k)); } o=vec4(c*uDay,1); }`;
// the light of the Sun on the relief: every real thing throws its shadow away from it
const LIT = HEAD + NOISE + `uniform sampler2D uSurf; uniform vec2 uRes,uHalf,uMid,uTx; uniform float uAsp,uRelief,uOpen,uStone,uSlope,uK,uDown,uT,uRun,uFire; uniform vec2 uAt; uniform vec4 uLedge; uniform vec3 uCol,uFill; out vec4 o; float H(vec2 u){ return texture(uSurf,u).r*uRelief; }
void main(){ vec2 a=vec2(uAsp,1.), p=uMid+(gl_FragCoord.xy/uRes*2.-1.)*uHalf, u=p/a+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){ o=vec4(0,0,0,1); return; } vec4 S=texture(uSurf,u); float h=S.r*uRelief; vec2 d=uTx*1.5; vec3 n=normalize(vec3(H(u-vec2(d.x,0))-H(u+vec2(d.x,0)),H(u-vec2(0,d.y))-H(u+vec2(0,d.y)),.09)); vec2 to=uAt-p; float r=length(to); vec2 t=to/max(r,1e-4);
  float sh=1.,j=h21(gl_FragCoord.xy*.37),L=min(r,.62); for(int i=0;i<22;i++){ float x=(float(i)+j)/22.; x*=x*L; sh=min(sh,1.-smoothstep(.0,.09+x*.5,H((p+t*x)/a+.5)-h-x*uSlope-.05)); }
  float ed=smoothstep(.22,.95,S.g), up=smoothstep(uOpen-.14,uOpen+.14,h+.22*ed*step(.02,uStone)), lum=.45+.55*S.a, e=clamp(uSlope*.14,.12,.8); float la=max(dot(normalize(n*vec3(1.9,1.9,1.)),normalize(vec3(t*(1.-e*.6),e+.12))),0.), gr=max(dot(normalize(n.xy+1e-5),t),0.)*ed, fall=1./(1.+r*r*2.4), ray=.45+1.1*vn2(t*4.6+vec2(uT*.09,31.))*(.5+vn2(t*14.+vec2(7.,uT*.17)));
  float fire=0.; if(uLedge.z>uLedge.x){ float k=clamp((p.x-uLedge.x)/(uLedge.z-uLedge.x),0.,1.), y=p.y-mix(uLedge.y,uLedge.w,k), x=abs(p.x-uAt.x); fire=uFire*exp(-y*y*2500.)*smoothstep(uRun,uRun-.10,x)*(.25+.75*exp(-x*1.7))*(ed*1.5+.35*exp(-y*y*6e4)); sh*=mix(1.-smoothstep(.0,.03+.5*uDown,y-.012),1.,uDown*uDown); }
  vec3 c=uCol*sh*fall*(up*(.02+1.15*la*la)*lum+(1.-up)*(.62*exp(-r*3.)+.045)*ray+1.25*gr*gr*lum); c+=uFill*up*(.30+.5*max(-n.y,0.))*lum; o=vec4((c*uK+mix(uCol,vec3(1.,.8,.5),.4)*fire)*uStone,1); }`;
// a spark where something bright goes behind something real, or comes out again
const GLINT_V = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec3 b; out vec3 vC; void main(){ vC=b*a.z; gl_PointSize=a.w; gl_Position=vec4(a.xy,0,1); }`, GLINT_F = HEAD + `in vec3 vC; out vec4 o; void main(){ vec2 q=abs(gl_PointCoord*2.-1.); float r=length(q), k=smoothstep(1.,.4,r); float s=exp(-q.x*26.-q.y*3.4)+exp(-q.y*26.-q.x*3.4)+.9*exp(-r*r*60.)+.16*exp(-r*5.); o=vec4(vC*s*k,1.); }`;

let airP = null; const loadAir = () => airP ||= fetch(new URL('./data/day.png', import.meta.url)).then(r => { if (!r.ok) throw new Error('day sky ' + r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { airP = null; throw e; });
export class Turn {
  constructor(sky) { this.s = sky; this.on = false; this.k = 0; this.wide = 0; this.trail = 0; this.day = 0; this.flash = 0; this.glints = []; this.seen = new Map(); }
  async ready() {
    if (this.P) return this; const s = this.s, g = s.g; await s.talk(); const img = await loadAir(); this.P = Object.fromEntries(Object.entries({ day: [QUAD, DAY], lit: [QUAD, LIT], glint: [GLINT_V, GLINT_F] }).map(([k, q]) => [k, s.prog(...q)])); const T = this.air = { t: g.createTexture() }; g.bindTexture(g.TEXTURE_2D, T.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, img); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    this.v = s.mk([4, 3]); const S = s.dat; this.bright = []; for (let i = 0; i < 60 && S.mag[i] < 1.7; i++) { const c = S.S[i * 6 + 4]; this.bright.push({ id: i, j: [S.S[i * 6], S.S[i * 6 + 1], S.S[i * 6 + 2]], c: c < .2 ? [.72, .86, 1.2] : c < .9 ? [1, .96, .88] : [1.15, .78, .5], m: 1 - .3 * S.mag[i] }); } return this;
  }
  // How fast the clock is to run: slowly through dusk and dawn, quickly through the dark, and through the day in a blink. until: seconds until the music arrives, which is when the Sun comes up
  start(until = 0) {
    if (this.on) return; const s = this.s, o = s.o, N = 480, ob = new Observer(clamp(o.lat, -89.9, 89.9), o.lon, 0), t0 = this.t0 = s.clock, H = this.H = [], AZ = [], W = this.W = [0]; for (let i = 0; i <= N; i++) { const T = MakeTime(new Date(t0 + i / N * 24 * HOUR)), q = Equator(Body.Sun, T, ob, true, true); const h = Horizon(T, ob, q.ra, q.dec, 'normal'); H.push(h.altitude); AZ.push(h.azimuth); }
    let r = -1; for (let i = 1; i <= N; i++) if (H[i - 1] < -1.9 && H[i] >= -1.9) { r = i; break; } if (r < 0) r = H.indexOf(Math.max(...H)); r = clamp(r, 8, N - 8); this.r = r; this.sunAz = AZ[r]; this.edge(); const w = i => at(H[i], [-19, -14, -9, -4, 0, 4, 9, 16, 30], [1.7, 2.4, 4.2, 6.5, 7.5, 5.2, 2.2, .85, .7]) + 26 * Math.exp(-i / N * 24 / .16) + 20 * Math.exp(-(N - i) / N * 24 / .22); for (let i = 1; i <= N; i++) W.push(W[i - 1] + (w(i - 1) + w(i)) / 2);
    this.A = until > 16 ? until : clamp(W[r] / W[N] * 124, 30, 78); this.B = clamp((1 - W[r] / W[N]) * 124, 38, 60); let n = r; for (let i = r; i <= N; i++) if (H[i] > H[n]) n = i; this.noon = n; this.N = N; this.sync = until > 16; this.t = 0; this.x = 0; this.on = true; this.over = false; this.flash = 0; this.rose = false; this.told = 0; this.seen.clear(); this.glints = []; s.wipe = true; this.clock = t0; this.pace = 1; this.k = 0; this.day = 0; this.wide = this.trail = this.east = 0; this.sat = H[0]; this.veil = 0;
    let r0 = r; while (r0 < N && H[r0] < -.8) r0++; const f = i => this.hm(t0 + i / N * 24 * HOUR), up = Math.max(...H) > 0 && Math.min(...H) < -2; s.say.put('The night goes by', up ? `Sunrise is at ${f(r0)}` : '', 6.5); this.rise = up ? f(r0) : ''; return true;
  }
  hm(t) { return new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  // straight on to the end of it: the rest of the way home in a few seconds
  stop() { if (!this.on || this.over) return; this.over = true; this.left = 2.6; this.s.say.hush(); }
  // where the clock stands after so much of the way, out of 480
  seek(w) { const W = this.W; let a = 0, b = this.N; while (b - a > 1) { const m = a + b >> 1; if (W[m] <= w) a = m; else b = m; } return a + (w - W[a]) / Math.max(1e-9, W[b] - W[a]); }
  step(dt, A) {
    if (!this.on) return; const s = this.s, N = this.N, was = this.x, f = r => 1 - Math.exp(-dt * r); this.t += dt;
    if (!this.rose) { // up to sunrise, which is there when the music is
      if (this.sync && A && Number.isFinite(A.until) && A.until < 200 && A.name !== 'arrive') { const left = Math.max(.02, A.until); this.x = Math.min(this.r, this.seek(this.W[this.r] * Math.max((this.u || 0), this.u = Math.max(this.t > .05 ? this.u || 0 : 0, this.t / (this.t + left))))); } else this.x = this.seek(this.W[this.r] * clamp(this.t / this.A)); if (this.sync && A?.name === 'arrive' && this.t > 8 || this.t >= this.A && !(this.sync && A && A.until < 30)) { this.x = this.r; this.rose = true; this.ta = 0; this.flash = 1; this.u = 0; if (this.rise) s.say.put('Sunrise', this.date(), 7); } }
    else { this.ta += dt; this.x = this.seek(mix(this.W[this.r], this.W[N], clamp(this.ta / this.B))); if (this.ta > this.B - 7 && this.told < 1) { this.told = 1; s.say.put('And here we are again', '', 5); } if (this.ta >= this.B) return this.end(); }
    if (this.over) { this.left -= dt; if (this.left <= 0) return this.end(); }
    const x = this.x, i = Math.min(N - 1, Math.floor(x)); this.pace = Math.max(1, (x - was) / N * 24 * 3600 / Math.max(dt, 1e-4)); this.clock = this.t0 + x / N * 24 * HOUR - (x > this.noon ? 24 * HOUR : 0); this.sat = mix(this.H[i], this.H[i + 1], x - i);
    // blue belongs to it only while it runs: at both ends the sky is as it was
    const end = this.rose ? this.B - this.ta : 9, out = this.over ? ease(this.left / 2.4) : 1; this.veil = ease(this.t / 3.5) * ease(end / 4) * out; const hold = A?.name === 'hold' ? 1 - .9 * ease(A.k / .8) : 1; this.day = this.veil * hold; this.hide = at(this.sat, [-18, -14, -10, -7, -4, -1, 3], [0, .3, 1.3, 3, 5.4, 8, 11]) * this.veil; const dark = clamp(1 - this.hide / 3.2);
    this.trail += ((this.rose ? 0 : ease((this.t - 7.2) / 3.5) * dark * at(this.sat, [-17, -12.5], [1, 0]) * out) - this.trail) * f(3); this.wide += (((this.rose ? 1 - ease((this.ta - 9) / 14) : ease((this.t - .3) / 7)) * out) - this.wide) * f(3); this.east += ((this.rose ? 1 - ease((this.ta - 7) / 15) : ease((this.sat + 12.5) / 9) * (this.H[Math.min(N, Math.ceil(x) + 4)] > this.sat ? 1 : 0)) * out - this.east) * f(3); this.flash *= Math.exp(-dt * .9); this.lines = this.rose ? ease((this.ta - this.B + 9) / 6) : 1 - ease(this.t / 5); if (this.over) this.lines = Math.max(this.lines, 1 - out);
  }
  // the real edge that the Sun is to come up behind: the longest line of tops, and on it the widest place that is free
  edge() {
    this.ledge = null; this.x0 = 0; const s = this.s, L = s.land, h = s.half, m = s.mid; if (!L || s.o.tilt > 80 || s.o.life) return; const P = L.perch.filter(p => !L.runs[p.q].made && p.l > .03 && p.y > m[1] - h[1] * .28 && p.y < m[1] + h[1] * .72), worth = p => p.l * Math.max(.08, 1 - 1.5 * Math.max(0, (p.y - m[1] - .04) / h[1])); let best = null;
    // pieces that lie on one straight line are one edge, with things standing on it
    for (const a of P) for (const b of P) { const k = a === b ? 0 : (b.y - a.y) / (b.x - a.x); if (a !== b && (Math.abs(b.x - a.x) < .12 || Math.abs(k) > .09)) continue; const Q = P.filter(q => Math.abs(q.y - a.y - k * (q.x - a.x)) < .011), x0 = Math.min(...Q.map(q => q.x0)), x1 = Math.max(...Q.map(q => q.x1)), l = Q.reduce((n, q) => n + q.l, 0), v = Q.reduce((n, q) => n + worth(q), 0) * Math.sqrt(clamp(l / (x1 - x0))) * (1 - 5.5 * Math.abs(k)); if (!best || v > best.v) best = { v, Q, k, c: a.y - k * a.x, x0, x1 }; }
    if (!best || best.v < .17 || best.x1 - best.x0 < .3) return; const { Q, k, c, x0, x1 } = best, hub = s.e.hub || m, free = Q.map(q => [q.x, q.l - .35 * Math.abs(q.x - hub[0])]).sort((a, b) => b[1] - a[1])[0][0]; this.ledge = [x0, c + k * x0, x1, c + k * x1]; this.x0 = clamp(free - m[0], -h[0] * .7, h[0] * .7); this.y0 = c + k * free - m[1];
  }
  // which way the window looks: wide open through the night, turned to where the Sun will come up, and then back as it was
  look(o) {
    const w = this.wide, q = this.east, up = o.tilt > 80; if (o.life || w + q < .001) return o; const S = this.s.S, F = 88, S1 = Math.max(...this.s.half) / (2 * Math.tan(F * D / 4)), y = this.ledge ? this.y0 + .006 : this.s.half[1] * .62, tilt = 2 * Math.atan(y / (2 * S1)) / D, off = 2 * Math.atan(this.x0 / (2 * S1)) / D, az = this.sunAz - off, d = ((az - o.az + 540) % 360) - 180;
    return { ...o, fov: mix(mix(o.fov, Math.max(o.fov, 158), w), up ? Math.max(o.fov, 158) : F, q), tilt: up ? o.tilt : mix(mix(o.tilt, Math.max(o.tilt, 50), w), tilt, q), az: up ? o.az : (o.az + d * q + 360) % 360 };
  }
  date() { return `${new Date(this.t0 + this.r / this.N * 24 * HOUR).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}, ${this.rise}`; }
  end() { this.on = false; this.pace = 1; this.trail = this.wide = this.day = this.hide = this.veil = 0; this.lines = 1; this.over = false; const s = this.s; if (s.o.when !== null || s.o.rate !== 1) s.clock = this.t0 + (this.t || 0) * 1000; s.last = null; s.wipe = true; this.onend?.(); }
  get where() { const a = this.sat; return this.rose && this.ta < 7 ? 'The Sun is coming up.' : a > 0 ? 'The day is going by.' : a > -9 ? (this.rose ? 'It is getting dark.' : `It is getting light. ${this.hm(this.clock)}.`) : `The night is going by. It is ${this.hm(this.clock)}.`; }

  // ---- drawing. The sky by day, over what the night left of it
  back(V) {
    if (this.day * at(this.sat, [-18, -15], [0, 1]) < .003) return; const s = this.s, g = s.g, u = s.sun.d, l = Math.hypot(...u); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); const a = this.sat; s.use(this.P.day, { ...V, uRes: [s.W >> 1, s.H >> 1], uT: s.t, uSlice: Math.min(46.999, slice(lag(a))), uDay: this.day * at(a, [-18, -15], [0, 1]) * (1 + .5 * this.flash), uHour: (this.x / this.N * 24) % 24, uCloud: at(a, [-13, -8, 4, 14], [0, 1, 1, .35]), uR: .040, uSunK: at(a, [-3, -1.9, .6], [0, .35, 1]) * (1 + 1.2 * this.flash), uHills: this.ledge ? .3 : 1, uMid: s.mid, uLedge: this.ledge && this.east > .02 ? this.ledge.map((v, i) => i % 2 ? v + (1 - this.east) * 1.2 : v) : [0, 0, -1, 0], uCore: SUNC(a).map((v, i) => mix(v, [1.1, 1, .86][i], at(a, [-2, 3, 10], [.12, .45, .8])) * 1.25), uSun: u.map(v => v / l), uSunC: SUNC(a), uCloudC: CLOUD(lag(a) + .4), uAir: this.air }); s.run(s.B.star, 3); g.disable(g.BLEND);
  }
  // sunlight on whatever stands out of the wall, and the sparks
  over_(V, F, px, K) {
    const s = this.s, g = s.g, e = s.e, S = e.surface, a = this.sat, k = this.day * at(a, [-2.2, .8], [0, 1]) * (1 + 1.1 * this.flash); if (k > .003 && !e.ident) {
      const q = s.see(s.sun.d); let x = q.x, y = q.y; if (q.z < .1) { const v = [dot3(s.sun.d, s.rt), -dot3(s.sun.d, s.up)], l = Math.hypot(...v) || 1, m = Math.hypot(...s.half) * 1.5; x = v[0] / l * m; y = v[1] / l * m; } else { const l = Math.hypot(x, y), m = Math.hypot(...s.half) * 1.7; if (l > m) { x *= m / l; y *= m / l; } }
      const st = e.s; s.use(this.P.lit, { uSurf: e.surf, uRes: [s.W, s.H], uHalf: s.half, uMid: s.mid, uTx: [1 / S.mw, 1 / S.mh], uAsp: e.asp, uRelief: st.relief * (st.flip ? -1 : 1), uOpen: mix(1.3, s.deep(), clamp(s.o.stone) ** .7), uStone: Math.min(1, s.o.stone * 1.6), uSlope: at(a, [-1, 2, 8, 20, 40], [.55, .8, 1.5, 2.8, 4.5]), uK: k * at(a, [7, 20], [1, .62]), uT: s.t, uRun: this.rose ? this.ta * .75 : 0, uFire: this.rose ? this.day * (1.5 * Math.exp(-this.ta / 3.2) + .25) * at(a, [3, 9], [1, 0]) * ease(this.ta / .25) : 0, uAt: [x + s.mid[0], y + s.mid[1]], uCol: SUNC(a), uFill: [.03, .05, .09].map(v => v * at(a, [-2, 6], [.3, 1.2])), uDown: at(a, [0, 9], [0, 1]) * 1, uLedge: this.ledge && this.east > .5 ? this.ledge : [0, 0, -1, 0] }); s.run(s.B.star, 3);
    }
    this.sparks(px, K);
  }
  sparks(px, K) {
    const s = this.s, e = s.e, S = e.surface, g = s.g, m = s.sky, h = s.half, T = s.t, open = mix(1.3, s.deep(), clamp(s.o.stone) ** .7), rel = e.s.relief * (e.s.flip ? -1 : 1), L = this.bright.concat(s.bodies.filter(b => b.mag < 1.6 && b.alt > 1).map(b => ({ id: b.n, d: b.d, c: b.c, m: 1.3 }))); if (this.trail > .3 && !e.ident) for (const b of L) { const j = b.j, d = b.d || [0, 1, 2].map(i => m[i] * j[0] + m[3 + i] * j[1] + m[6 + i] * j[2]); if (d[2] < .03) { this.seen.delete(b.id); continue; } const q = s.see(d); if (q.z < -.5 || Math.abs(q.x) > h[0] * .97 || Math.abs(q.y) > h[1] * .97) { this.seen.delete(b.id); continue; } const x = q.x + s.mid[0], y = q.y + s.mid[1], X = Math.round((x / e.asp + .5) * (S.mw - 1)), Y = Math.round((y + .5) * (S.mh - 1)); if (X < 0 || Y < 0 || X >= S.mw || Y >= S.mh) continue; const o = (Y * S.mw + X) * 4, behind = S.surf[o] * rel + .22 * clamp((S.surf[o + 1] - .22) / .73) > open, had = this.seen.get(b.id); this.seen.set(b.id, behind); if (had !== undefined && had !== behind && this.glints.length < 24 && !this.glints.some(z => z.id === b.id && T - z.t < .5)) { this.glints.push({ id: b.id, x: q.x / h[0], y: q.y / h[1], t: T, c: b.c, m: b.m }); s.onglint?.(b, x, y); } }
    this.glints = this.glints.filter(z => T - z.t < 1.6); if (!this.glints.length) return; const V = []; for (const z of this.glints) { const t = T - z.t, k = Math.min(1, t / .06) * Math.exp(-t * 3.1) * (.6 + .6 * z.m); V.push(z.x, z.y, k * 1.5, Math.min(220, (46 + 60 * z.m) * K * (.7 + .5 * Math.exp(-t * 6))), ...z.c); } s.fill(this.v, V, 7); g.useProgram(this.P.glint.p); s.run(this.v, undefined, g.POINTS);
  }
}
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
