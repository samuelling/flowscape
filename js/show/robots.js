// Small tin robots, as guests. Each sits on one of your real ledges, first as a plain tin box; then it unfolds, puts its lamps on and dances, all of them the same steps, stiffly and exactly on the beat.
// They are as large as the ledges leave room for, and never stand where something real stands. Whoever gives orders is obeyed: arms up, down on the knees, a step to the left, stop.
import { NOISE, ROOM } from './stage.js';
import { Solid } from './behind.js';
import { Ground } from './ground.js';
import { isles } from './sunday.js';
import { Reader } from './reader.js';
export const CREW = 7, PIECES = 29; const T5 = PIECES * 5, R = Math.random, { sin, cos, abs, min, max, floor, exp, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n;

// a few large soft lamps in the room, for everything here that is made of metal
export const LAMPS = `uniform vec4 uBr[3]; float box(vec2 a,vec2 c,vec2 h,float s){ vec2 d=abs(a-c)-h; return smoothstep(s,-s,max(d.x,d.y)); }
float env(vec2 a){ float t=uT*.05; vec2 g=vec2(a.x+.35*sin(t*3.1),a.y+.25*sin(t*2.3)); vec2 f=vec2(fract(g.x*.62+.25*floor(g.y*.8+.5))-.5,fract(g.y*.8+.5)-.5); float e=.10+.95*box(f,vec2(0),vec2(.22,.20),.10)+.25*smoothstep(-.2,1.6,-a.y); for(int i=0;i<3;i++){ vec4 b=uBr[i]; if(b.w<.01) continue; float x=(dot(a,b.xy)-b.z)/.16; e+=b.w*1.5*exp(-x*x); } return e; }
`;
// one piece of tin: a box with rounded edges, which is also a tube or a ball if the edges are round enough. Five numbers of four: how it lies (three), how large and how round it is, its color and how it glows
const VS = NOISE + ROOM + `uniform sampler2D uTin; uniform int uWl; flat out vec4 col; out vec3 nn,pp;
vec2 turn(int i,int q){ i=clamp(i,0,4); float c=i==0?1.:i==1?1.:i==2?.8660254:i==3?.5:0.,s=i<2?.0003*float(i):i==2?.5:i==3?.8660254:1.; if(i==4) c=.0003; for(int k=0;k<q;k++){ float t=c; c=-s; s=t; } return vec2(c,s); }
void main(){ int v=gl_VertexID/6,e=gl_VertexID%6,lo=v%16,la=v/16; int a=lo+((e==1||e==2||e==4)?1:0),b=la+((e==2||e==4||e==5)?1:0); a=a%16; int q=a/4,qi=a%4; vec2 L=turn(qi+1,q); if(qi==0) L=turn(1,q); int h=b<5?b:b-5; vec2 A; if(b==0) A=vec2(0.,-1.); else if(b==9) A=vec2(0.,1.); else { float t[8]=float[8](-1.5704,-1.0472,-.5236,-.0004,.0004,.5236,1.0472,1.5704); float x=t[b-1]; A=vec2(cos(x),sin(x)); }
  vec3 d=vec3(A.x*L.x,A.y,A.x*L.y); int o=gl_InstanceID,row=o/${PIECES},p0=(o%${PIECES})*5; vec4 m0=texelFetch(uTin,ivec2(p0,row),0),m1=texelFetch(uTin,ivec2(p0+1,row),0),m2=texelFetch(uTin,ivec2(p0+2,row),0),hs=texelFetch(uTin,ivec2(p0+3,row),0); col=texelFetch(uTin,ivec2(p0+4,row),0);
  vec4 rb=texelFetch(uTin,ivec2(${T5},row),0); int k=int(rb.x+.5); if(k!=uWl||hs.x<=0.){ gl_Position=vec4(9,9,9,1); return; } vec3 r=hs.w<0.?hs.xyz:min(vec3(hs.w),hs.xyz); vec3 sg=vec3(b==0||b==9?vec2(0.):sign(L),0.).xzy; sg.y=sign(A.y); vec3 p=sg*(hs.xyz-r)+r*d; vec3 n=normalize(d/r); mat3 M=mat3(m0.xyz,m1.xyz,m2.xyz); vec3 w=M*p+vec3(m0.w,m1.w,m2.w); nn=M*n; nn.y=-nn.y; pp=w;
  float u=length(uA[k]); vec3 X=uO[k]+uA[k]*(rb.y+w.x)+uC[k]*(rb.z-w.y)+uN[k]*(w.z+rb.w)*u; vec4 c=onto(X,k); gl_Position=c; }`;
const FS = NOISE + ROOM + LAMPS + `flat in vec4 col; in vec3 nn,pp; out vec4 o; void main(){ vec3 n=normalize(nn),v=vec3(0,0,1),r=2.*dot(n,v)*n-v; float f=pow(1.-max(0.,n.z),3.); vec2 a=r.xy/max(r.z,.25); a=clamp(a,vec2(-4),vec2(4)); float E=env(a*.8+vec2(.2,-.3)),l=max(0.,dot(n,normalize(vec3(-.45,-.75,.6)))); vec3 t=abs(col.rgb),c; if(col.a>0.) c=t*col.a*(.55+.65*max(0.,n.z)); else c=t*(.030+.42*l*l+.52*E*(.35+.65*l))+(t*.4+.6)*(max(0.,E-.7)*.55+f*.10); o=vec4(max(c,0.)*uK,1); }`;

// ---- small matrices, by rows of three
const mul = (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; }, Rz = a => { const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }, Ry = a => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Rx = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, to = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]], sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// what can be moved. sq: how low it goes, lean and tw: the body, nod tilt turn: the head, la ra: the arms from hanging (0) to straight up (pi), le re: the elbows, sw: how far the arms point at you, lf rf: feet off the ground, dx: a step aside
const REST = { sq: .12, lean: 0, tw: 0, nod: 0, tilt: 0, turn: 0, la: .18, ra: .18, le: .25, re: .25, sw: 0, lf: 0, rf: 0, dx: 0 }, KEYS = Object.keys(REST);
const STIFF = [[.2, 1.55, .1, 1.5, .5], [1.55, .2, 1.5, .1, -.5], [1.55, 1.55, 1.5, 1.5, 0], [1.55, 1.55, 0, 0, .6], [2.9, .2, 0, 1.4, -.4], [.2, 2.9, 1.4, 0, .4], [1.55, 1.55, 1.5, -1.5, -.6], [.5, .5, 1.6, 1.6, 0]];
const MOVES = {
  pump: (f, b, i, o) => { const s = b % 2 ? 1 : -1; o.sq = .12 + .5 * (.5 + .5 * cos(2 * PI * f)); o.la = o.ra = .45; o.le = 1.6 + .55 * s; o.re = 1.6 - .55 * s; o.sw = .9; o.lean = .05 * s; o.turn = .35 * s; o.nod = .12 * cos(2 * PI * f); },
  stiff: (f, b, i, o) => { const [la, ra, le, re, tu] = STIFF[mod(b * 3 + (b >> 3), 8)]; Object.assign(o, { la, ra, le, re, turn: tu, sq: .1 + .22 * (f < .2 ? 1 : 0), tilt: tu * .2 }); },
  side: (f, b, i, o) => { const s = (b >> 1) % 2 ? 1 : -1; o.dx = .12 * s; o.lean = -.12 * s; o.la = s > 0 ? .3 : 1.6; o.ra = s > 0 ? 1.6 : .3; o.sq = .12 + .3 * (.5 + .5 * cos(2 * PI * f)); o.turn = .7 * s; o.lf = s < 0 && b % 2 === 0 ? .06 * sin(PI * f) : 0; o.rf = s > 0 && b % 2 === 0 ? .06 * sin(PI * f) : 0; },
  hands: (f, b, i, o) => { const p = .5 + .5 * cos(2 * PI * f); o.la = o.ra = 2.75 - .5 * p; o.le = o.re = .1 + .5 * p; o.sq = .1 + .38 * p; o.lean = .07 * (b % 2 ? 1 : -1); o.nod = -.15; },
  round: (f, b, i, o) => { const k = mod(b, 4) + ease(f * 1.6); o.tw = k * PI / 2; o.la = o.ra = 1.57; o.sq = .12 + .25 * (.5 + .5 * cos(2 * PI * f)); },
  wave: (f, b, i, o) => { const a = sin(2 * PI * ((b + f) / 4 - i * .16)); o.la = 1.55 + 1.2 * a; o.ra = 1.55 - 1.2 * a; o.sq = .2 + .14 * a; o.lean = .10 * a; o.tilt = -.18 * a; },
}, ORDER = ['stiff', 'pump', 'side', 'hands', 'stiff', 'wave', 'round', 'pump'];
const HEAR = { up: o => { o.la = o.ra = 3.0; o.le = o.re = 0; o.sq = 0; o.nod = -.3; }, down: o => { o.sq = 1; o.la = o.ra = .3; o.le = o.re = .4; o.nod = .25; }, left: o => { o.dx = -.16; o.lean = .16; o.la = 1.57; o.le = 0; o.ra = .2; o.turn = -.9; }, right: o => { o.dx = .16; o.lean = -.16; o.ra = 1.57; o.re = 0; o.la = .2; o.turn = .9; }, yes: (o, f) => { o.nod = .35 * sin(f * 4 * PI); }, no: (o, f) => { o.turn = .7 * sin(f * 4 * PI); }, house: o => { o.la = o.ra = 2.45; o.le = o.re = -1.25; o.sq = .1; }, off: o => { o.nod = .55; o.sq = .3; o.la = o.ra = .1; }, on: o => { o.nod = -.1; o.sq = 0; o.la = o.ra = 1.2; o.le = o.re = -.4; }, go: o => { o.la = .3; o.ra = 2.6; o.re = 0; o.sq = 0; } };

export class Crew {
  constructor(s, most = CREW) { this.s = s; this.pic = new Solid(s); this.t = 0; this.D = new Float32Array((T5 + 1) * CREW * 4); this.tex = s.G.tex({ w: T5 + 1, h: CREW, ifmt: 'RGBA32F', data: this.D, filter: 'NEAREST' }); this.word = null; this.eye = 1; this.mouth = 0; this.hold = false; this.up = 0; this.show = false; this.L = this.places(most); }
  size() { this.pic.size(); } free() { this.pic.free(); this.s.G.free(this.tex); }
  // where there is a ledge, and air above it: as large as possible, as long as there are at least four of them, or as many as there will ever be
  places(most) {
    const { s } = this, I = isles(s), [x0, y0, x1, y1] = s.box, asp = s.e.asp, G = new Ground(s.S, s.K, asp).lines(s.box).filter(l => l.x1 - l.x0 > .05 && abs(l.y1 - l.y0) < (l.x1 - l.x0) * .20), thing = (x, y) => { const u = (x / asp + .5) * I.W | 0, v = (y + .5) * I.H | 0; return u < 0 || v < 0 || u >= I.W || v >= I.H || I.id[v * I.W + u] >= 0; }; let best = [], size = .1;
    for (let H = .20; H >= .075; H -= .0125) {
      const C = []; for (const l of G) { const w = l.x1 - l.x0, n = max(1, floor((w - H * .5) / (H * .85)) + 1); if (w < H * .5) continue; for (let i = 0; i < n; i++) { const x = n === 1 ? (l.x0 + l.x1) / 2 : mix(l.x0 + H * .27, l.x1 - H * .27, i / (n - 1)), y = mix(l.y0, l.y1, (x - l.x0) / w); if (x - H * .34 < x0 || x + H * .34 > x1 || y - H * 1.12 < y0 || y > y1 - .02) continue; let bad = 0; for (let a = -2; a <= 2; a++) for (let b = 1; b <= 8; b++) if (thing(x + a * H * .14, y - H * (.06 + b * .125))) bad++; if (bad < 3) C.push({ x, y, H, w: abs(x - (x0 + x1) / 2) + .4 * abs(y - .05) + .25 * R() }); } }
      C.sort((a, b) => a.w - b.w); const Q = []; for (const c of C) if (Q.length < most && Q.every(q => abs(q.x - c.x) > H * .82 || abs(q.y - c.y) > H * 1.15)) Q.push(c); if (Q.length > best.length + (best.length >= 4 ? 99 : 0)) { best = Q; size = H; } if (best.length >= 4) break;
    }
    if (!best.length) { size = .16; const n = 4, w = min(1.3, x1 - x0 - .2); best = Array.from({ length: n }, (_, i) => ({ x: (x0 + x1) / 2 + (i / (n - 1) - .5) * w, y: y1 - .015, H: size })); }
    return best.sort((a, b) => a.x - b.x).map((q, i) => { const p = { ...REST }, v = {}; for (const k of KEYS) v[k] = 0; return { ...q, k: s.kOf(q.x, clamp(q.y, -.49, .49)), p, v, f: 0, fv: 0, in: 0, wait: .25 * i, i, c: i % 5, eye: 0 }; });
  }
  say(w, d = .4) { this.mouth = 1; this.word = { w, a: 0, d: max(.3, d) }; if (w === 'stop') this.hold = true; else this.hold = false; if (w === 'off') this.eye = 0; if (w === 'on' || w === 'go') this.eye = 1; }
  sing(d = .3) { this.mouth = max(this.mouth, min(1, .6 + d)); }
  // show: they are there. open: they have unfolded
  step(real, beat, bps, show, open) {
    this.t += real; this.show = show; const b = floor(beat), f = beat - b, W = this.word; if (W) { W.a += real; if (W.a > (W.w === 'off' ? 1.1 : .85) / bps && W.w !== 'stop') { if (W.w === 'off') this.eye = 1; this.word = null; } } this.mouth *= exp(-real * 5);
    const move = MOVES[ORDER[mod(floor(beat / 8), ORDER.length)]], n = min(real, .05); for (const q of this.L) {
      q.in += ((show ? 1 : 0) - q.in) * min(1, real * 6); const late = q.i * .16; q.wait = open ? min(late, (q.wait ?? 0) + real) : max(0, (q.wait ?? 0) - real * .6); const go = open ? q.wait >= late ? 1 : 0 : q.wait > 0 && q.f > .5 ? 1 : 0; q.fv += ((go - q.f) * 90 - q.fv * 13) * n; q.f += q.fv * n; q.eye += ((open && q.f > .8 ? this.eye : 0) - q.eye) * min(1, real * 14); if (this.hold) continue;
      const o = { ...REST }; if (q.f > .7) { move(f, b, q.i, o); if (W) HEAR[W.w]?.(o, clamp(W.a * bps / .85)); } if (move === MOVES.round && !W) { /* it goes all the way round, and does not turn back */ if (o.tw < q.p.tw - PI) q.p.tw -= 2 * PI; } else { while (q.p.tw > PI) q.p.tw -= 2 * PI; } for (const k of KEYS) { q.v[k] += ((o[k] - q.p[k]) * 420 - q.v[k] * 27) * n; q.p[k] += q.v[k] * n; }
    }
  }
  // all the pieces of one robot, worked out from the feet up. Lengths are in heights of a robot
  build(q, tone, lit) {
    const { D } = this, { p, H, f: F } = q, base = q.i * (T5 + 1) * 4, g = clamp(q.in), un = clamp(F, 0, 1.12); let j = 0; const main = tone(q.c), dark = main.map(v => v * .40), other = tone(q.c + 2), eye = tone(2).map(v => .35 + .65 * v), box = [0, .17, 0];
    const put = (M, c, h, r, col, glow = -1, keep = false) => { const k = keep ? 1 : clamp(un * 1.25 - .25, 0, 1.1), z = base + j++ * 20, S = H * (keep ? 1 : max(.001, k)); const at = keep ? c : [mix(box[0], c[0], un), mix(box[1], c[1], un), mix(box[2], c[2], un)]; for (let i = 0; i < 3; i++) { D[z + i * 4] = M[i]; D[z + i * 4 + 1] = M[3 + i]; D[z + i * 4 + 2] = M[6 + i]; D[z + i * 4 + 3] = at[i] * H; } D[z + 12] = h[0] * S * g; D[z + 13] = h[1] * S * g; D[z + 14] = h[2] * S * g; D[z + 15] = r < 0 ? -1 : r * S * g; D[z + 16] = col[0]; D[z + 17] = col[1]; D[z + 18] = col[2]; D[z + 19] = glow; };
    const T = Ry(p.tw), hipY = .315 - .15 * clamp(p.sq, -.2, 1.2), hip = [p.dx, hipY, 0], B = mul(T, mul(Rz(p.lean), Rx(0))), on = v => sum(hip, to(B, v)), I = T;
    for (const s of [-1, 1]) { const lift = s < 0 ? p.lf : p.rf, foot = sum([p.dx * .9, .036 + lift, 0], to(T, [s * .115, 0, .03])), top = sum(hip, to(T, [s * .115, -.02, 0])), len = max(.02, (top[1] - foot[1] - .02) / 2); put(I, foot, [.088, .036, .125], .03, dark); put(I, [(foot[0] + top[0]) / 2, foot[1] + .02 + len, (top[2] + foot[2]) / 2 - .02], [.036, len + .02, .036], -1, [.55, .55, .58]); }
    put(B, hip, [.155, .036, .095], .02, dark); const bh = un < .999 ? mix(.17, .165, un) : .165; put(B, un > .02 ? [mix(0, on([0, .205, 0])[0], un), mix(.17, on([0, .205, 0])[1], un), 0] : box, [mix(.17, .195, un), bh, mix(.17, .125, un)], .028, main, -1, true); put(B, on([0, .235, .125]), [.078, .078, .022], -1, other, .25 + .75 * lit); put(B, on([0, .235, .140]), [.040, .040, .016], -1, eye, .15 + .5 * lit); for (const x of [-.09, 0, .09]) put(B, on([x, .095, .126]), [.020, .020, .012], -1, x ? dark : other, x ? -1 : .4 + .6 * this.mouth);
    put(B, on([0, .395, 0]), [.052, .035, .052], -1, [.5, .5, .55]); const N = mul(B, mul(Ry(p.turn), mul(Rz(p.tilt), Rx(p.nod)))), nk = on([0, .415, 0]), hd = v => sum(nk, to(N, v)); put(N, hd([0, .125, 0]), [.150, .112, .112], .034, main); put(N, hd([0, .125, .02]), [.128, .085, .100], .02, dark); for (const s of [-1, 1]) { put(N, hd([s * .058, .148, .118]), [.036, .036, .020], -1, eye, .04 + 2.3 * q.eye); put(N, hd([s * .162, .125, 0]), [.020, .042, .042], -1, other); } put(N, hd([0, .072, .118]), [.066, .013 + .012 * this.mouth, .012], .008, other, .05 + 1.9 * this.mouth * q.eye); put(N, hd([0, .275, 0]), [.007, .045, .007], -1, [.6, .6, .62]); put(N, hd([0, .332, 0]), [.022, .022, .022], -1, other, .15 + 1.4 * lit * q.eye);
    for (const s of [-1, 1]) { const a = s < 0 ? p.la : p.ra, e = s < 0 ? p.le : p.re, sh = on([s * .232, .305, 0]), U = mul(B, mul(Rz(s * a), Rx(-p.sw * .45))), el = sum(sh, to(U, [0, -.155, 0])), L = mul(U, mul(Rz(s * e * (1 - .6 * p.sw)), Rx(-p.sw * e * .85))), wr = sum(el, to(L, [0, -.150, 0])); put(B, sh, [.050, .050, .050], -1, dark); put(U, sum(sh, to(U, [0, -.080, 0])), [.029, .075, .029], -1, [.55, .55, .58]); put(L, sum(el, to(L, [0, -.075, 0])), [.036, .072, .036], .03, main); for (const c of [-1, 1]) put(L, sum(wr, to(L, [c * .024, -.020, 0])), [.010, .034, .026], .008, dark); }
    const z = base + T5 * 4; D[z] = q.k; D[z + 1] = q.x; D[z + 2] = q.y + .004 * H; D[z + 3] = H * .16; while (j < PIECES) { const y = base + j++ * 20; D[y + 12] = 0; }
  }
  // draws them all; what comes back is a picture of them with nothing round them
  draw(U, tone, bars, lit) {
    const { s, D } = this, { G, g } = s, L = this.L.filter(q => q.in > .01); if (!L.length) return null; D.fill(0); for (const q of L) this.build(q, tone, lit); g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, T5 + 1, CREW, g.RGBA, g.FLOAT, D); const p = this.pic; p.open(); for (let k = 0; k < s.m; k++) { G.bind(s.prog('robot', FS, VS), p.to, p.w, p.h, { ...U, uTin: this.tex, uWl: k, uBr: bars }); g.drawArraysInstanced(g.TRIANGLES, 0, 16 * 9 * 6, PIECES * CREW); } return p.shut();
  }
}

// the robots by themselves
const LAY = `uniform sampler2D uTop; uniform vec2 uTx; out vec4 o; void main(){ vec4 c=texture(uTop,gl_FragCoord.xy*uTx); o=vec4(c.rgb,1); }`;
export class Robots {
  static early = [[FS, VS], [LAY]];
  constructor(s) { this.s = s; this.read = new Reader(s); this.crew = new Crew(s); this.beat = 0; this.bps = 2; this.bars = []; this.lit = 0; this.next = 3; }
  resize() { this.crew.size(); } free() { this.crew.free(); }
  go() { this.crew.say('up', .6); }
  tone(k) { const P = this.pal; if (!P) return [1, 1, 1]; const i = mod(k, 5) | 0, v = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = max(...v, .04), up = (.55 + .45 * m) / m; return v.map(q => q * up); }
  step(dt, real, M) {
    const A = this.read.read(real, M), mine = !A.mine; if (A.beat > this.beat && A.beat < this.beat + 1) this.bps += ((A.beat - this.beat) / max(.001, real) - this.bps) * min(1, real * 2); this.beat = A.beat; this.bps = clamp(this.bps, 1, 4); this.lit *= exp(-real * 5); for (const e of A.due) { if (e.k === 'hit') this.lit = 1; else if (e.k === 'say') this.crew.say(e.who, e.d); else if (e.k === 'tune' || e.k === 'choir') this.crew.sing(e.d); else if (e.k === 'snap' && this.bars.length < 3) this.bars.push({ c: 1, s: .2, at: -2.6, v: 4.4, a: .8 }); } for (const b of this.bars) b.at += b.v * real; this.bars = this.bars.filter(b => b.at < 2.8);
    if (!mine) { this.next -= real; if (this.next < 0) { this.next = 4 + 5 * R(); this.crew.say(['up', 'left', 'right', 'house', 'down', 'yes', 'no'][R() * 7 | 0], .5); } } this.crew.step(real, A.beat, this.bps, true, A.name !== 'drift' || A.k < .2 && A.trip > 1);
  }
  draw(U, c) { const { s } = this, { G } = s; this.pal = U.uPal; const f = new Float32Array(12); this.bars.forEach((b, i) => f.set([b.c, b.s, b.at, b.a], i * 4)); const R0 = this.crew.draw(U, k => this.tone(k), f, this.lit); if (!R0) return; s.add(); G.draw(s.prog('robotLay', LAY), c, c.w, c.h, { uTop: R0, uTx: [1 / c.w, 1 / c.h] }); s.plain(); }
}
