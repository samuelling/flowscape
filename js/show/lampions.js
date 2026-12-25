// Things made of red paper, for scenes about the new year: lanterns that hang from your real ledges and swing, strings of firecrackers, and the scraps those leave, which come down turning over and over and lie on whatever ledge is really there.
import { NOISE, ROOM } from './stage.js';
import { ground } from './ground.js';
import { isles } from './sunday.js';
export const MOST = 1024; const ROW = 128, R = Math.random, { sin, cos, abs, min, max, hypot, round, exp, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;

// One shader for all of it. Four numbers, three times, for each: where it is, how it is turned, how large; its color and how bright; and what it is (0 a lantern, 1 a firecracker, 2 a scrap, 3 a cord), how long its cord is, how it is tilted, and its own bit of chance
const VS = ROOM + `uniform sampler2D uBits; flat out vec4 A,B,C; out vec2 e; void main(){ int i=gl_InstanceID,v=gl_VertexID; ivec2 t=ivec2(i%${ROW}*3,i/${ROW}); A=texelFetch(uBits,t,0); B=texelFetch(uBits,t+ivec2(1,0),0); C=texelFetch(uBits,t+ivec2(2,0),0); vec2 q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); float s=A.w; int k=int(C.x+.5); vec2 lo,hi; if(k==0){ lo=vec2(-1.25*s,-1.35*s-C.y); hi=vec2(1.25*s,2.75*s); } else if(k==1){ lo=vec2(-.34*s,-s)-.0012; hi=vec2(.34*s,s)+.0012; } else if(k==2){ lo=vec2(-s,-s*.7*abs(C.z))-.0008; hi=-lo; } else { lo=vec2(-.0016,0.); hi=vec2(.0016,s); }
  e=mix(lo,hi,q*.5+.5); float c=cos(A.z),n=sin(A.z); vec2 p=A.xy+vec2(c*e.x+n*e.y,-n*e.x+c*e.y); gl_Position=s>0.?vec4(p.x*2./uAsp,p.y*2.,k==2?-.03:k==1?-.012:-.006,1.):vec4(9,9,9,1); }`;
const FS = NOISE + ROOM + `flat in vec4 A,B,C; in vec2 e; uniform vec3 uCg,uCw; uniform float uFl; out vec4 o; void main(){ int k=int(C.x+.5); float s=A.w,px=uTx.y*1.1; vec3 c=vec3(0); float a=0.;
  if(k==0){ vec2 q=e/s; q.y/=.86; float r=length(q),t=B.w; if(r<1.+px/s){ float z=sqrt(max(0.,1.-r*r)),w=sqrt(max(.02,1.-q.y*q.y)),lon=asin(clamp(q.x/w,-1.,1.))/3.14159*9.,f=abs(fract(lon+.5)-.5)*w*cos(asin(clamp(q.x/w,-1.,1.))),rib=smoothstep(.05,.14,f),hot=exp(-(q.x*q.x*2.2+(q.y-.12)*(q.y-.12)*2.6)); float pa=.86+.22*vn(vec3(q*9.,C.w*9.)); c=mix(B.rgb,uCg,.10+.52*hot)*(.26+.80*pow(z,.75))*mix(.50,1.,rib)*pa*t+uCw*hot*hot*.30*t*rib; c=mix(c,uCg*(.18+.65*t)*(.5+.5*z),smoothstep(.80,.84,abs(q.y))); a=smoothstep(1.+px/s,1.-px/s,r); }
    vec2 h=e/s; if(abs(abs(h.y)-.86)<.075&&abs(h.x)<.36){ float z=sqrt(max(0.,1.-h.x*h.x/.13)); c=uCg*(.10+.55*z*z)*(.35+.65*t); a=1.; } if(e.y<-.86*s&&abs(e.x)<.0011){ c=uCg*.16*(.3+t); a=max(a,.9); }
    if(h.y>.92&&h.y<2.7){ float y=(h.y-.92)/1.78,x=h.x-.10*sin(uT*2.1+C.w*20.+y*2.4)*y*y-C.z*y*y; if(y<.16){ float d=length(vec2(x,(y-.08)*1.78)); if(d<.13){ c=uCg*(.2+.8*t)*(1.-d*4.); a=1.; } } else { float w=.12+.05*y; if(abs(x)<w){ float l=.45+.55*abs(sin((x/w)*7.+C.w*9.)); c=B.rgb*l*(.20+.55*t)*(1.-.6*y); a=smoothstep(1.,.86,y+.1*l); } } } }
  else if(k==1){ float w=.24*s; vec2 q=e; q.y-=clamp(q.y,-s+w,s-w); float d=length(q); if(d<w+px){ float x=e.x/w,z=sqrt(max(0.,1.-x*x)); float cap=step(.80,abs(e.y)/s); c=mix(B.rgb,uCg*.8,cap)*(.10+.75*z*z+.35*pow(max(0.,1.-abs(x+.35)*2.4),3.))*B.w; a=smoothstep(w+px,w-px,d); } }
  else if(k==2){ float l=.35+.65*abs(C.z); c=B.rgb*l*B.w; a=1.; } else { c=uCg*.30*B.w; a=1.; }
  if(a<.02) discard; o=vec4(max(c,0.)*a,a); }`;

export class Papers {
  constructor(s) { this.s = s; this.D = new Float32Array(ROW * 3 * 4 * (MOST / ROW)); this.tex = s.G.tex({ w: ROW * 3, h: MOST / ROW, ifmt: 'RGBA32F', data: this.D, filter: 'NEAREST' }); this.n = 0; }
  static early = [[FS, VS]];
  free() { this.s.G.free(this.tex); }
  begin() { this.n = 0; }
  add(kind, x, y, turn, size, c, b, a1 = 0, a2 = 0, sd = 0) { if (this.n >= MOST) return; const i = this.n++ * 12, D = this.D; D[i] = x; D[i + 1] = y; D[i + 2] = turn; D[i + 3] = size; D[i + 4] = c[0]; D[i + 5] = c[1]; D[i + 6] = c[2]; D[i + 7] = b; D[i + 8] = kind; D[i + 9] = a1; D[i + 10] = a2; D[i + 11] = sd; }
  draw(U, tgt, w, h, col) { if (!this.n) return; const { s } = this, { G, g } = s, rows = Math.ceil(this.n / ROW); g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, ROW * 3, rows, g.RGBA, g.FLOAT, this.D.subarray(0, ROW * 12 * rows)); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); G.bind(s.prog('papers', FS, VS), tgt, w, h, { ...U, uTx: [1 / w, 1 / h], uBits: this.tex, uCg: col.g, uCw: col.w }); g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.n); g.disable(g.BLEND); }
}

// Where something can hang: under the ledges that are really there, and from the top of the light; and how much room there is below
export function hooks(s) {
  const I = isles(s), asp = s.e.asp, [x0, y0, x1, y1] = s.box, thing = (x, y) => { const u = (x / asp + .5) * I.W | 0, v = (y + .5) * I.H | 0; return u < 0 || v < 0 || u >= I.W || v >= I.H ? 2 : I.id[v * I.W + u] >= 0 ? 1 : 0; }, L = ground(s).lines(s.box).filter(l => l.x1 - l.x0 > .10 && abs(l.y1 - l.y0) < .25 * (l.x1 - l.x0)), C = [];
  const below = (x, y) => { let d = 0, solid = 0; for (let k = .012; k < .62; k += .01) { if (y + k > y1 - .01) break; const next = L.some(l => x > l.x0 && x < l.x1 && abs(mix(l.y0, l.y1, (x - l.x0) / (l.x1 - l.x0)) - y - k) < .008); if (next && k > .03) break; if (thing(x, y + k)) solid += .01; d = k; } return { d, solid }; };
  for (const l of L) for (let x = l.x0 + .035; x <= l.x1 - .03; x += .05) { const y = mix(l.y0, l.y1, (x - l.x0) / (l.x1 - l.x0)) + .003, q = below(x, y); if (q.d > .10) C.push({ x, y, ...q, real: 1 }); } for (let x = x0 + .06; x < x1 - .05; x += .05) if (!thing(x, y0 + .02)) { const q = below(x, y0); if (q.d > .12) C.push({ x, y: y0 - .002, ...q, real: 0 }); }
  return { C, L, thing };
}

// ---- lanterns
export class Lampions {
  constructor(s, { most = 11, hk = null } = {}) {
    this.s = s; this.box = s.box; const { C, thing } = hk || hooks(s); this.thing = thing; this.t = 0; const A = [], W = C.filter(c => c.d > .15).map(c => ({ ...c, w: R() + c.real * .55 - c.solid / max(.05, c.d) * .5 })).sort((a, b) => b.w - a.w); for (const c of W) { if (A.length >= most) break; const sz = mix(.030, .043, R()), room = min(c.d - sz * 3.6, c.real ? .10 : .24), cord = room < .012 ? 0 : mix(.012, max(.014, room), c.real ? R() ** 1.4 : R()); if (!cord) continue; const y = c.y + cord + sz; if (A.some(q => hypot(q.x - c.x, (q.y - y) * .8) < .125 || abs(q.x - c.x) < .055)) continue; A.push({ x: c.x, y0: c.y, y, cord, sz, a: 0, v: 0, b: 0, on: 0, fly: 0, sd: R(), dx: 0, dy: 0 }); }
    this.L = A.sort((a, b) => a.x - b.x); this.gone = false;
  }
  // light the next one that is still dark, near a place if there is one
  light(x) { const D = this.L.filter(q => q.on < .5 && !q.fly); if (!D.length) return null; const q = x === undefined ? D[R() * D.length | 0] : D.sort((a, b) => abs(a.x - x) - abs(b.x - x))[0]; q.on = 1; q.b = 1.7; return q; }
  shake(v) { for (const q of this.L) q.v += (R() - .5) * v * 2.2 + v * .4 * sin(q.sd * 20); }
  // level: how bright those are that are lit. rise: they have let go, and drift up
  step(dt, { level = 1, rise = false, wind = 0 } = {}) {
    dt = min(dt, .05); this.t += dt; const [x0, y0, x1, y1] = this.box; for (const q of this.L) {
      const g = 6.5 / (q.cord + q.sz * 2) * .11; q.v += (-q.a * g * 9 - q.v * .9 + wind * sin(this.t * 1.3 + q.sd * 9)) * dt; q.a = clamp(q.a + q.v * dt, -.7, .7); const to = q.on * level * (.90 + .10 * sin(this.t * 7.3 + q.sd * 50) * sin(this.t * 4.1 + q.sd * 20)); q.b += (to - q.b) * min(1, dt * (to > q.b ? 9 : 2.2));
      if (rise && !q.fly) { q.wait = (q.wait ?? q.sd * 5) - dt; if (q.wait < 0) { q.fly = .001; q.X = q.x + sin(q.a) * (q.cord + q.sz); q.Y = q.y0 + cos(q.a) * (q.cord + q.sz); q.vy = 0; q.vx = 0; } } if (!rise && q.fly) { q.back = (q.back || 0) + dt; if (q.back > 1.2) { q.fly = 0; q.back = 0; q.on = 0; q.b = 0; q.wait = undefined; q.a = 0; q.v = 0; } else q.b *= exp(-dt * 5); }
      if (q.fly) { q.fly = min(1, q.fly + dt * .5); const sz = q.sz * 1.4; let push = 0; for (const s of [-1, 1]) for (const d of [.05, .10]) if (this.thing(q.X + s * sz * .8, q.Y - d) === 1) push -= s; if (!push && this.thing(q.X, q.Y - .06) === 1) push = q.sd < .5 ? -1 : 1; q.vx += (push * .05 + .012 * sin(this.t * .5 + q.sd * 30) - q.vx) * min(1, dt * 1.6); q.vy += (-(.040 + .030 * q.sd) * (push ? .55 : 1) - q.vy) * min(1, dt * .7); q.X = clamp(q.X + q.vx * dt, x0 + q.sz, x1 - q.sz); q.Y += q.vy * dt; if (q.Y < y0 - q.sz * 3) { q.Y = y1 + q.sz * 1.2 + .1 * R(); q.X = clamp(mix(x0, x1, R()), x0 + .05, x1 - .05); q.small = (q.small || 1) * .84; } }
    }
  }
  at(q) { return q.fly ? [q.X, q.Y] : [q.x + sin(q.a) * (q.cord + q.sz), q.y0 + cos(q.a) * (q.cord + q.sz)]; }
  draw(P, col, dim = 0) { this.L.forEach((q, i) => { const [x, y] = this.at(q), b = max(q.b, dim); if (b < .012) return; const z = q.sz * (q.fly ? q.small || 1 : 1); P.add(0, x, y, q.fly ? .06 * sin(this.t * .8 + q.sd * 9) : q.a, z, i % 3 === 2 ? col.o : col.l, b, q.fly ? 0 : q.cord, q.fly ? q.vx * 4 : -q.v * .10, q.sd); }); }
}

// ---- firecrackers, in strings that burn from the bottom up
export class Strings {
  constructor(s, { most = 5, hk = null } = {}) { this.s = s; const { C } = hk || hooks(s); this.t = 0; const A = [], W = C.filter(c => c.d > .20).map(c => ({ ...c, w: c.d * 1.6 - c.solid * 1.1 + R() * .5 - .15 * c.real })).sort((a, b) => b.w - a.w); for (const c of W) { if (A.length >= most) break; if (A.some(q => abs(q.x - c.x) < .17)) continue; const len = min(c.d - .03, .30 + .16 * R()); A.push({ x: c.x, y: c.y, len, n: round(len / .0074), left: 0, a: 0, v: 0, sd: R() }); } this.L = A; this.hot = []; }
  hang() { for (const q of this.L) { q.left = q.n; q.in = 0; } }
  get any() { return this.L.some(q => q.left > 0); }
  // where on a string its k-th cracker is
  spot(q, k) { const t = (k + .5) / q.n, a = q.a * t + .10 * q.v * t * t; return [q.x + sin(a) * q.len * t, q.y + cos(a) * q.len * t]; }
  // one goes off: a flash, and scraps. bits: where the scraps go
  pop(v, bits, who = 0) { const on = this.L.filter(q => q.left > 0); if (!on.length) return null; const q = on.sort((a, b) => abs(a.x - who * .8) * .5 - a.left / a.n - abs(b.x - who * .8) * .5 + b.left / b.n)[R() < .5 ? 0 : R() * on.length | 0], [x, y] = this.spot(q, q.left - 1); q.left = max(0, q.left - (1 + (R() < .5 ? 1 : 0) + (q.n > 50 ? 1 : 0))); q.v += (R() - .5) * 2.6 * v; const X = x + (R() - .5) * .012, Y = y + (R() - .3) * .014; this.hot.push({ x: X, y: Y, a: 0, v, r: R() * 6 }); if (this.hot.length > 14) this.hot.shift(); bits?.burst(X, Y, 2 + (v * 5 | 0), .5 + .5 * v); return [X, Y]; }
  step(dt) { this.t += dt; for (const q of this.L) { q.in = min(1, (q.in || 0) + dt * 1.5); q.v += (-q.a * 26 - q.v * 2.2) * dt; q.a = clamp(q.a + q.v * dt, -.5, .5); } for (const h of this.hot) h.a += dt; this.hot = this.hot.filter(h => h.a < .16); }
  draw(P, col, lit) { for (const q of this.L) { if (q.left <= 0) continue; const [ex, ey] = this.spot(q, q.left - 1), l = hypot(ex - q.x, ey - q.y); P.add(3, q.x, q.y, Math.atan2(ex - q.x, ey - q.y), l, col.g, lit * q.in); for (let k = 0; k < q.left; k++) { const [x, y] = this.spot(q, k), s = k % 2 ? 1 : -1; P.add(1, x + s * .0052, y + .002, s * (.62 + .18 * sin(k * 2.3 + q.sd * 9)) + q.a, .0078, k % 9 === 8 ? col.g : col.l, (lit + this.near(x, y)) * q.in, 0, 0, 0); } } }
  near(x, y) { let b = 0; for (const h of this.hot) b += h.v * (1 - h.a / .16) * .0035 / ((h.x - x) ** 2 + (h.y - y) ** 2 + .0016); return min(1.6, b); }
}

// ---- scraps of paper
export class Scraps {
  constructor(s, { most = 620, hk = null } = {}) { this.s = s; this.most = most; this.box = s.box; const { L } = hk || hooks(s); this.L = L; this.B = []; this.t = 0; this.fill = new Map(); }
  add(x, y, vx, vy, gold = R() < .14) { if (this.B.length >= this.most) { const i = this.B.findIndex(b => b.lies); this.B.splice(i < 0 ? 0 : i, 1); } this.B.push({ x, y, vx, vy, a: R() * 6, w: (R() - .5) * 9, f: R() * 6, vf: (R() < .5 ? -1 : 1) * (5 + 9 * R()), s: .0030 + .0030 * R(), gold, front: R() < .25, sd: R(), age: 0 }); }
  burst(x, y, n, v) { for (let i = 0; i < n; i++) { const a = R() * PI * 2, p = v * (.15 + .75 * R()); this.add(x, y, cos(a) * p, sin(a) * p - .12); } }
  // from above, a few at a time
  rain(n) { const [x0, y0, x1] = this.box; for (let i = 0; i < n; i++) this.add(mix(x0, x1, R()), y0 - .02 - .3 * R(), 0, .1); }
  hop(v) { for (const b of this.B) if (b.lies && R() < .22 * v) { b.lies = null; b.vy = -.16 - .22 * R() * v; b.vx = (R() - .5) * .12; b.vf = (R() - .5) * 20; b.front = false; } }
  step(dt, { wind = 0, clear = false } = {}) {
    dt = min(dt, .04); this.t += dt; const [, , , y1] = this.box; for (const b of this.B) { b.age += dt; if (b.lies) { if (clear) b.s -= dt * .0011; continue; } const was = b.y, k = exp(-dt * (b.vy > 0 ? 5.2 : 2.6)); b.vx = b.vx * exp(-dt * 2.6) + (wind + .10 * sin(b.f * .5 + b.sd * 20)) * dt * 1.6; b.vy = b.vy * k + 1.15 * dt * (.75 + .5 * abs(sin(b.f))); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.f += b.vf * dt; if (b.vy > 0 && !b.front) for (const l of this.L) { if (b.x < l.x0 || b.x > l.x1) continue; const y = mix(l.y0, l.y1, (b.x - l.x0) / (l.x1 - l.x0)); if (was <= y && b.y >= y - .001) { const c = l.n = (l.n || 0) + 1; b.y = y - .0018 - R() * min(.012, .010 * c / max(12, (l.x1 - l.x0) * 160)); b.lies = l; b.vx = b.vy = 0; b.a = (R() - .5) * .7; b.f = R() < .6 ? .35 + .5 * R() : 1.1; break; } } }
    this.B = this.B.filter(b => b.y < y1 + .05 && b.s > .0006);
  }
  draw(P, col, lit, near) { for (const b of this.B) P.add(2, b.x, b.y, b.a, b.s, b.gold ? col.g : b.sd < .75 ? col.l : col.o, lit * (b.lies ? .80 : 1) + (near ? near(b.x, b.y) * .8 : 0), 0, b.lies ? sin(b.f) * .8 : sin(b.f), 0); }
}
