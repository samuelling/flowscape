// What a ceiling opens to, and what a floor turns into. The walls keep the scene that is on; overhead there is a sky, or snow that falls towards you, or a dome that isn't there, and underfoot there is water, or a dance floor.
// It is all seen from where the camera stood, so the pictures have depth: what is far up moves less than what is near, and a floor of water shows the walls that really stand round it.
// Real things that hang from the ceiling or stand on the floor stay in front of it all, and keep the light of the scene.
import { NOISE, ROOM } from './stage.js';
import { ROOFS, GROUNDS } from './beyonds.js';
const { min, max, abs, hypot, exp, random: R } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };
const KINDS = { roof: 'ceiling', ground: 'floor' };

// v: which way we look, as the room stands: to the right, ahead, and up (down, for a floor). q: where that way goes, counted in how high the ceiling is. c: the place on the ceiling itself. px: how wide a pixel is as an angle, ft: how wide it is on the ceiling
// mid: the middle of the ceiling there is to see, how far it reaches, how high it is. K: how large everything on it is drawn, so that a small piece of ceiling gets as much to see as a large one; c, mid and ft are counted in it. uPh: time, how far a wheel has turned, how much is going on, the flash of a drop. uStep: how many beats so far, and how long ago the last was. uHit: rings, where, how old, how strong
export const HEAD = NOISE + ROOM + `uniform vec3 uUp,uRt,uAh; uniform vec4 uMid,uPh,uStep,uFall[6],uHit[8],uBang[8],uReal[12]; uniform sampler2D uWhat,uWho,uOpen,uGrain; uniform float uSide,uShut,uCover; out vec4 o; const float TAU=6.2831853;
vec3 v,X; vec2 u,q,c; vec4 mid; float px,ft,rim,K;
vec3 real3(vec2 p,int k){ vec3 Y=at3(p,k); return uReal[k].w>0.?Y*(uReal[k].w/max(dot(uReal[k].xyz,Y),.02*length(Y))):Y; }
vec4 gr(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uGrain,(i+f+.5)/256.,0.); }
float fb(vec2 p){ return gr(p).x*.5+gr(p*2.03+7.3).y*.25+gr(p*4.1+3.1).z*.125+gr(p*8.3+1.7).w*.0625; }
vec3 P(int i){ return lift(uPal[i]); }
vec3 dim(int i,float k){ return lift(uPal[i])*k; }
float aa(float d,float w){ return clamp(.5-d/w,0.,1.); }
vec3 turn(vec3 a,float t){ const vec3 N=vec3(.1240,.5580,.8205); return a*cos(t)+cross(N,a)*sin(t)+N*dot(N,a)*(1.-cos(t)); }
vec3 stars(vec3 w,float many){ vec3 s=vec3(0); for(int i=0;i<3;i++){ float S=i==0?8.:i==1?17.:34.,z=float(i)*19.7; vec3 I=floor(w*S+z); float a=h31(I+float(i)*3.1),b=h31(I+41.3),d0=h31(I+77.7),e=h31(I+13.9); if(e>many) continue; vec3 at=I+.5+.36*(vec3(a,b,d0)*2.-1.)-z; float L=length(at); if(abs(L-S)>.30) continue; float mag=pow(fract(e*57.3+a),5.),r=px*(.75+1.5*mag)*(i==0?1.3:1.),d=length(cross(at/L,w))/r; vec3 h=mix(mix(vec3(1.,.72,.48),vec3(.62,.78,1.),fract(b*9.1+a)),vec3(1.,.97,.94),.45); s+=mix(h,P(2+int(d0*2.99)),.30)*(exp(-d*d)*1.5+exp(-d*.9)*.08)*(i==2?.34:.55+1.6*mag)*(.78+.22*sin(uT*(1.2+4.*a)+b*40.)); } return s; }
`;
const TAIL = `
void main(){ u=gl_FragCoord.xy*uTx; vec4 w=texture(uWhat,u); float on=smoothstep(.34,.66,uSide>0.?w.r:w.g); if(on<=.003){ o=vec4(0); return; } vec4 who=texelFetch(uWho,ivec2(clamp(u,vec2(0),vec2(.9999))*uWs),0); int k=int((uSide>0.?who.r:who.g)*255.+.5);
  X=at3(P2(u),k); vec3 d=X-uEye; float L=length(d); d/=L; X=real3(P2(u),k); v=vec3(dot(d,uRt),dot(d,uAh),max(dot(d,uUp)*uSide,.02)); q=v.xy/v.z; K=clamp(sqrt(uMid.z/.166),.6,2.2); mid=uMid/K; c=vec2(dot(X-uEye,uRt),dot(X-uEye,uAh))/K; ft=uTx.y/K; px=uTx.y*max(length(uA[k]-d*dot(d,uA[k])),length(uC[k]-d*dot(d,uC[k])))/L; rim=1.-smoothstep(.50,.86,uSide>0.?w.b:w.a);
  vec4 r=look(); float m=smoothstep(.30,.70,texture(uOpen,u).r)*uShut; r.rgb*=(1.-.45*rim)*(1.-m*.94); o=vec4(max(r.rgb,0.)*mix(.62,1.,uCover),r.a*(1.-m)*uCover)*on*uK; }`;
// laid over what is there: a is how much of it is hidden. A little of the light spills past the edge
const LAY = `uniform sampler2D uSrc,uWide; uniform vec2 uTx; uniform float uSpill; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 c=texture(uSrc,u); vec3 w=texture(uWide,u).rgb; if(any(isnan(c))||any(isinf(c))) c=vec4(0); o=vec4(c.rgb+w*uSpill*(1.-clamp(c.a,0.,1.)),clamp(c.a,0.,1.)); }`;
const all = { roof: ROOFS, ground: GROUNDS }, source = (side, id) => HEAD + all[side][id].glsl + TAIL;

// which surfaces of a scan are ceiling and which are floor: { roof: [...], ground: [...] } by number
export const sides = S => { const kind = S?.wall && S.room ? S.room.kind : S?.lies ? [S.lies] : []; return { roof: kind.flatMap((k, i) => k === 'ceiling' ? [i] : []), ground: kind.flatMap((k, i) => k === 'floor' ? [i] : []) }; };

export class Beyond {
  constructor(s) { this.s = s; this.on = { roof: [], ground: [] }; this.t = 40 + R() * 200; this.wheel = 0; this.go = 0; this.flash = 0; this.step = 0; this.since = 9; this.quiet = 0; this.rings = Array.from({ length: 8 }, () => [0, 0, 99, 0]); this.bangs = Array.from({ length: 8 }, () => [0, 0, 99, 0]); this.falls = [0, 1, 2].map(() => ({ a: 9, len: 1 })); this.wait = 4; this.nextRing = 0; this.nextBang = 0; this.survey(); }
  static early = [...Object.keys(ROOFS).map(id => [source('roof', id)]), ...Object.keys(GROUNDS).map(id => [source('ground', id)]), [LAY]];
  // where the ceiling and the floor are, how high, and which way is ahead
  survey() {
    const s = this.s, S = s.S, W = s.where, w = S.mw, h = S.mh, has = this.has = sides(S), many = !!(S.wall && S.room), kinds = many ? S.room.kind : S.lies ? [S.lies] : [], up = this.up = many ? unit(S.room.up || [0, -1, 0]) : S.lies === 'floor' ? [0, 0, -1] : [0, 0, 1]; this.alone = !many;
    const n = w * h, size = new Array(12).fill(0); for (let j = 0; j < n; j += 3) size[W[j * 4]]++;
    // ahead is where the camera looked, turned to stand square to a wall if one faces it more or less
    const flat = v => { const k = dot(v, up); return v.map((q, i) => q - up[i] * k); }; let ahead = [0, -1, 0]; if (many) { const P = [0, 0, 0]; for (let j = 0; j < n; j += 97) { if (S.surf[j * 4 + 2] <= 0) continue; const x = ((j % w + .5) / w - .5) * s.e.asp, y = ((j / w | 0) + .5) / h - .5, q = unit(s.at3(x, y)); for (let i = 0; i < 3; i++) P[i] += q[i]; } ahead = unit(flat(P)); let best = 0; const f = ahead; kinds.forEach((k, i) => { if (k !== 'wall') return; const N = unit(flat(s.walls[i].n.map(v => -v))), a = dot(N, f), m = a > .62 ? Math.sqrt(size[i]) * a ** 3 : 0; if (m > best) { best = m; ahead = N; } }); }
    this.ah = unit(flat(ahead)); this.rt = cross(this.ah, up);
    this.mid = {}; for (const side of ['roof', 'ground']) { const A = [], sign = side === 'roof' ? 1 : -1; if (!has[side].length) continue; const mine = new Uint8Array(12); for (const i of has[side]) mine[i] = 1; for (let y = 2; y < h; y += 5) for (let x = 2; x < w; x += 5) { const j = y * w + x; if (!mine[W[j * 4]] || S.surf[j * 4 + 2] <= 0 || S.mask[j] < 128) continue; let X = s.at3(((x + .5) / w - .5) * s.e.asp, (y + .5) / h - .5); const F = s.walls[W[j * 4]].real; if (F) { const q = F[3] / max(.02 * hypot(...X), dot(F, X)); X = X.map(v => v * q); } A.push([dot(X, this.rt), dot(X, this.ah), dot(X, up) * sign]); } if (A.length < 12) { this.mid[side] = [0, 1, .6, 1]; continue; }
      const mid = i => { const L = A.map(a => a[i]).sort((a, b) => a - b), at = k => L[min(L.length - 1, L.length * k | 0)]; return [(at(.04) + at(.96)) / 2, (at(.96) - at(.04)) / 2, at(.5)]; }, a = mid(0), b = mid(1), z = mid(2); this.mid[side] = [a[0], b[0], max(.12, min(a[1], b[1] * 1.15)), max(.12, z[2])]; }
    // soft: ceiling, floor, and the same again blurred wide. who: the nearest piece of ceiling, and of floor, for the pixels just past the edge
    const T = new Uint8Array(n * 4), Q = new Uint8Array(n * 4), blur = (A, r) => { const B = new Float32Array(n); for (let y = 0; y < h; y++) { let t = 0; const o = y * w; for (let x = -r; x <= r; x++) t += A[o + min(w - 1, max(0, x))]; for (let x = 0; x < w; x++) { B[o + x] = t / (2 * r + 1); t += A[o + min(w - 1, x + r + 1)] - A[o + max(0, x - r)]; } } const C = new Float32Array(n); for (let x = 0; x < w; x++) { let t = 0; for (let y = -r; y <= r; y++) t += B[min(h - 1, max(0, y)) * w + x]; for (let y = 0; y < h; y++) { C[y * w + x] = t / (2 * r + 1); t += B[min(h - 1, y + r + 1) * w + x] - B[max(0, y - r) * w + x]; } } return C; };
    for (const [side, o] of [['roof', 0], ['ground', 1]]) { if (!has[side].length) continue; const mine = new Uint8Array(256); for (const i of has[side]) mine[i] = 1; const A = new Float32Array(n), near = new Int16Array(n).fill(-1), L = []; for (let j = 0; j < n; j++) if (mine[W[j * 4]]) { A[j] = 1; near[j] = W[j * 4]; L.push(j); } for (let i = 0; i < L.length; i++) { const j = L[i], x = j % w; for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < n && near[k] < 0) { near[k] = near[j]; L.push(k); } }
      const f = max(1, Math.round(h / 270)), a = blur(blur(A, f), f), r = max(3, Math.round(h * .022)), b = blur(blur(A, r), r); for (let j = 0; j < n; j++) { T[j * 4 + o] = a[j] * 255; T[j * 4 + 2 + o] = b[j] * 255; Q[j * 4 + o] = near[j]; } }
    const G = s.G; G.free(this.what); G.free(this.who); this.what = G.tex({ w, h, data: T }); this.who = G.tex({ w, h, data: Q, filter: 'NEAREST' }); this.real = new Float32Array(48); if (many) s.walls.forEach((q, i) => { if (q.real && i < 12) this.real.set(q.real, i * 4); }); this.kind = new Float32Array(12); kinds.forEach((k, i) => this.kind[i] = k === 'ceiling' ? 1 : k === 'floor' ? 2 : 0);
    if (!this.grain) { const g = new Uint8Array(256 * 256 * 4); for (let i = 0; i < g.length; i++) g[i] = R() * 256; this.grain = G.tex({ w: 256, h: 256, data: g, wrap: 'REPEAT' }); }
    this.ring(true);
  }
  free() { const G = this.s.G; for (const k of ['what', 'who', 'grain']) { G.free(this[k]); this[k] = null; } }
  // a ring on the floor, a burst overhead
  ring(first) { const m = this.mid.ground; if (!m) return; const r = m[2] * .85, a = R() * 6.283, d = Math.sqrt(R()) * r; this.rings[this.nextRing++ % 8] = first ? [m[0], m[1], 99, 0] : [m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, 0, .5 + .5 * R()]; }
  bang(k = 1) { const m = this.mid.roof; if (!m) return; const H = 1.7 + R() * 1.5, x = m[0] + (R() * 2 - 1) * m[2] * 1.3, y = m[1] + (R() * 2 - 1) * m[2] * .8; this.bangs[this.nextBang++ % 8] = [x / m[3], y / m[3], 0, Math.floor(R() * 900) + clamp(k * .9 / H * 1.7, .1, .95)]; }
  // what the music is doing, as the ceiling and the floor want to know it
  hear(st, dt, M) {
    const e = this.s.e, A = M.arc, lots = clamp(max(e.aud[3] * 1.2, e.aud[0] * .8, this.s.wind * .5, A ? A.open : 0)); this.go += (lots - this.go) * min(1, dt * (lots > this.go ? 1.6 : .5)); this.t += st * (.75 + .5 * this.go); this.since += dt; this.quiet += dt; this.flash = max(0, this.flash - dt / 1.6);
    const hit = this.was !== undefined && M.hits !== this.was; this.was = M.hits; if ((hit && this.since > .16) || this.quiet > 2.6) { this.step++; this.since = 0; this.quiet = 0; if (this.step % 2 || R() < .4) this.ring(); if (hit ? R() < .22 + .5 * this.go : R() < .5) this.bang(.7); }
    if (this.s.ago < this.ago) { this.flash = 1; for (let i = 0; i < 3; i++) { this.ring(); this.bang(1); } this.wait = 0; } this.ago = this.s.ago; this.wheel += st * (.35 + .5 * this.go);
    for (const q of this.rings) q[2] += st; for (const q of this.bangs) q[2] += st; this.wait -= dt; for (const f of this.falls) f.a += st / f.len;
    if (this.wait < 0 && this.mid.roof) { const f = this.falls.find(f => f.a > 1.3); if (f) { const m = this.mid.roof, p = k => unit([m[0] + (R() * 2 - 1) * m[2] * k, m[1] + (R() * 2 - 1) * m[2] * k, m[3]]), a = p(1.3), an = R() * 6.283, l = .35 + .4 * R(); f.a = 0; f.len = .7 + R() * .6; f.A = a; f.B = unit([a[0] + Math.cos(an) * l, a[1] + Math.sin(an) * l, a[2]]); f.k = .5 + .5 * R(); } this.wait = this.flash > .5 ? .25 : 5 + R() * 9; }
  }
  // whether the floor that is on shows the walls
  get mirrors() { return this.on.ground.length > 0; }
  // wanted: { roof, ground }: which of them there should be, '' for none. into: the picture so far, which gets them laid over it
  frame(dt, st, M, U, wanted, into) {
    const s = this.s, { G, g } = s, e = s.e; this.hear(st, dt, M); let any = false; const fall = new Float32Array(24); this.falls.forEach((f, i) => { if (f.a < 1.28 && f.A) fall.set([...f.A, min(1, f.a), ...f.B, f.k * (f.a < 1 ? 1 : 1 - (f.a - 1) / .28)], i * 8); });
    for (const side of ['roof', 'ground']) {
      const L = this.on[side], w = this.has[side].length ? wanted[side] : ''; if (w && all[side][w] && !L.some(q => q.id === w)) { if (!e.patient || G.ready([[source(side, w)], [LAY]])) L.push({ id: w, k: 0 }); }
      for (const q of L) q.k = e.offscreen || this.now ? +(q.id === w) : clamp(q.k + (q.id === w ? dt : -dt) / 2.6); this.on[side] = L.filter(q => q.k > 0 || q.id === w); if (!this.on[side].some(q => q.k > 0)) continue; any = true;
      g.bindFramebuffer(g.FRAMEBUFFER, s.c.f); g.viewport(0, 0, s.w, s.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const m = this.mid[side], V = { ...U, uOpen: s.open.tex, uShut: s.open.shut, uUp: this.up, uRt: this.rt, uAh: this.ah, uMid: m, uPh: [this.t, this.wheel, this.go, this.flash], uStep: [this.step % 4096, this.since, 0, 0], uFall: fall, uHit: new Float32Array(this.rings.flat()), uBang: new Float32Array(this.bangs.flat()), uWhat: this.what, uWho: this.who, uGrain: this.grain, uSide: side === 'roof' ? 1 : -1, uPic: into, uLow: e.low || e.none, uKind: this.kind, uReal: this.real, uM: s.m, uAlone: this.alone ? 1 : 0, uCover: this.alone ? 0 : 1 };   // where a ceiling is all there is, it lies behind the scene and hides nothing
      for (const q of this.on[side]) if (q.k > 0) G.draw(s.prog('far-' + side + q.id, source(side, q.id)), s.c, s.w, s.h, { ...V, uK: q.k * q.k * (3 - 2 * q.k) });
      s.plain(); g.colorMask(true, true, true, false); s.glow(.5); g.colorMask(true, true, true, true); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); G.draw(s.prog('far', LAY), into, into.w, into.h, { uSrc: s.c, uWide: s.b2, uTx: [1 / into.w, 1 / into.h], uSpill: .55 }); s.plain();
    }
    this.now = false; return any;
  }
}
