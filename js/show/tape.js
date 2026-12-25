// A loop of tape. It runs round the whole wall, over a handful of rollers and past your real things, pulled tight, so that whatever stands in its way bends it: the way people who had no machine for it used to lead a loop round the bottles on the table.
// What is played is written on it as light, where the first head is, and travels. A little further on is a second head: there every note lights up once more, a little weaker, and is written again. That is all an echo is, and here one can see it. The more it feeds back, the fuller the tape gets, until it is one band of light.
// When the reel is switched off it runs slower and slower and stands still. Lead your hand past it and it gives way. Take hold of it, and you can pull it across the wall, and what runs under your finger is lit; let go, and it springs back.
import { NOISE, ROOM } from './stage.js';
import { Reader } from './reader.js';
import { signed, Grid } from '../things.js';
const { sin, cos, abs, min, max, hypot, floor, round, exp, sqrt, atan2, PI } = Math, TAU = PI * 2, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n;
const N = 384, LONG = 2048, WHEELS = 12;

// where it runs: rollers round the outside, two or three further in that it is led over, and pulled tight between them, never across anything that stands out
export function lead(s) {
  const [x0, y0, x1, y1] = s.box, asp = s.e.asp, O = s.open, gw = 192, gh = 108, B = new Uint8Array(gw * gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = ((i + .5) / gw - .5) * asp, y = (j + .5) / gh - .5; B[j * gw + i] = O.shut > .4 && O.at(x, y) > .5 ? 1 : 0; }
  let full = 0; for (const v of B) full += v; if (full > B.length * .5) B.fill(0); const F = new Grid(signed(B, gw, gh), gw, gh, asp), free = (x, y) => min(F.at(x, y), x - x0, x1 - x, y - y0, y1 - y), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, W = [], M = round(clamp((x1 - x0) / (y1 - y0) * 4, 5, 8)), turn = R() * 6;
  // the outer ones stand as far out as there is room
  for (let i = 0; i < M; i++) { let best = null, top = -9; for (let q = 0; q < 70; q++) { const a = (i + .5 * R()) / M * TAU + turn, k = .52 + .42 * R(), x = cx + cos(a) * (x1 - x0) / 2 * k * 1.08, y = cy + sin(a) * (y1 - y0) / 2 * k * 1.04, r = mix(.018, .044, R()), f = free(x, y); if (f < r + .016 || W.some(w => hypot(w.x - x, w.y - y) < .17)) continue; const v = k * 1.2 + r * 5 + R() * .3; if (v > top) { top = v; best = { x, y, r, out: 1, a }; } } if (best) W.push(best); }
  W.sort((a, b) => a.a - b.a); const all = []; W.forEach((w, i) => { all.push(w); const n = W[(i + 1) % W.length]; if (W.length > 3 && all.filter(q => q.out < 0).length < 3 && (i % 2 === 0 || R() < .3)) { let best = null, top = -9; for (let q = 0; q < 50; q++) { const k = .30 + .40 * R(), mx = (w.x + n.x) / 2 + (R() - .5) * .12, my = (w.y + n.y) / 2 + (R() - .5) * .10, x = mix(mx, cx, k), y = mix(my, cy, k), r = mix(.016, .034, R()), f = free(x, y); if (f < r + .016 || [...W, ...all].some(z => hypot(z.x - x, z.y - y) < .13)) continue; const v = k + R() * .4; if (v > top) { top = v; best = { x, y, r, out: -1 }; } } if (best) all.push(best); } });
  // from one to the next, on its outer side or its inner one
  const P = [], pts = all.map((w, i) => { const a = all[mod(i - 1, all.length)], b = all[(i + 1) % all.length]; let nx = -(b.y - a.y), ny = b.x - a.x; const l = hypot(nx, ny) || 1; nx /= l; ny /= l; const away = (w.x - cx) * nx + (w.y - cy) * ny > 0 ? 1 : -1, sg = w.out * away; return [w.x + nx * sg * (w.r + .004), w.y + ny * sg * (w.r + .004)]; }); let all_ = 0; const L = pts.map((p, i) => { const q = pts[(i + 1) % pts.length], l = hypot(q[0] - p[0], q[1] - p[1]); all_ += l; return l; }); for (let i = 0; i < N; i++) { let d = i / N * all_, k = 0; while (d > L[k] && k < L.length - 1) d -= L[k++]; const p = pts[k], q = pts[(k + 1) % pts.length], t = d / (L[k] || 1); P.push(mix(p[0], q[0], t), mix(p[1], q[1], t)); }
  // on every roller one point of it stays, or it would slip off
  let along = 0; const fix = new Int16Array(N).fill(-1); L.forEach((l, k) => { fix[round(along / all_ * N) % N] = k; along += l; });
  return { P: Float32Array.from(P), wheels: all, F, fix };
}

const STRIP_V = ROOM + `uniform sampler2D uPath; uniform float uWide; uniform int uN_; out vec2 q; flat out float gone; void main(){ int i=gl_VertexID/6,v=gl_VertexID%6,k=i+(v==1||v==2||v==4?1:0); float side=v==2||v==4||v==5?1.:-1.; vec4 a=texelFetch(uPath,ivec2(k%uN_,0),0),b=texelFetch(uPath,ivec2(k%uN_,1),0); q=vec2(k==uN_?1.:b.x,side); vec2 p=a.xy+(uWide>.03?b.yz:a.zw)*side*uWide; gone=0.; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
// uRun: how far it has come, how long it is, how bright it is where nothing is written, how fast. uHd: where the heads are, how much there is under them
const TAPE_F = NOISE + ROOM + `in vec2 q; out vec4 o; uniform sampler2D uTape; uniform vec4 uRun,uHd; uniform vec3 uBrown,uSheen; uniform float uWide; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 S=texture(uSurf,u); float at=q.x,t=fract(at-uRun.x),c=abs(q.y),px=uTx.y/uWide,edge=smoothstep(1.,1.-px*1.6,c),L=uRun.y; vec4 w=texture(uTape,vec2(t,.5)); float a=max(w.r,max(w.g,w.b)),wave=.5+.5*sin(t*L*2300.),h=clamp(a*1.15,0.,.94)*(.55+.45*wave),mark=smoothstep(h+px*1.2,h-px*.6,c)*step(.012,a);
  float tw=sin(at*L*2.1+uT*.16)+.5*sin(at*L*5.3-uT*.10),sheen=pow(max(0.,1.-abs(tw)*1.6),3.),rim=smoothstep(1.-px*2.6,1.-px*.9,c); vec3 col=uBrown*(.55+.45*vn(vec3(t*L*60.,c*2.,3.)))*uRun.z+uSheen*(sheen*.30+rim*.22)*uRun.z+w.rgb*mark*1.5+mix(w.rgb,uSheen,.5)*mark*a*.7;
  for(int i=0;i<2;i++){ float d=abs(at-(i==0?uHd.x:uHd.y))*L; float on=i==0?uHd.z:uHd.w; col+=uSheen*exp(-d*d*90000.)*(.20*uRun.z+on*.9); } o=vec4(col*edge*step(.001,S.b)*uK,1); }`;
// what it throws on the wall as it passes
const SPILL = NOISE + ROOM + `in vec2 q; out vec4 o; uniform sampler2D uTape; uniform vec4 uRun,uHd; uniform float uWide; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 S=texture(uSurf,u); if(S.b<=0.) discard; float at=q.x,t=fract(at-uRun.x),c=abs(q.y),L=uRun.y; vec3 w=vec3(0); for(int i=-3;i<=3;i++){ float k=float(i); w+=texture(uTape,vec2(fract(t+k*.17*uWide/L),.5)).rgb*(1.-abs(k)*.22); } w*=.29; float fall=(1.-c)*(1.-c); fall*=fall; vec2 e=uSt*1.5; float g=length(vec2(texture(uSurf,u+vec2(e.x,0)).r-texture(uSurf,u-vec2(e.x,0)).r,texture(uSurf,u+vec2(0,e.y)).r-texture(uSurf,u-vec2(0,e.y)).r)); vec3 col=w*fall*(.10+1.1*S.g+min(1.,g*7.)*.7)*(.4+.6*S.a); float dh=abs(at-uHd.y)*L; col+=w*fall*exp(-dh*dh*160.)*uHd.w*.35; o=vec4(col*uK,1); }`;
// the rollers
const WHEEL = ROOM + `out vec4 o; uniform vec4 uWh[${WHEELS}]; uniform vec3 uSheen; uniform float uDim; void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); if(texture(uSurf,u).b<=0.){ o=vec4(0,0,0,1); return; } float px=uTx.y; vec3 c=vec3(0); for(int i=0;i<${WHEELS};i++){ vec4 w=uWh[i]; if(w.z<.001) continue; vec2 d=p-w.xy; float r=length(d); if(r>w.z*1.3) continue; float R=w.z-.0035,ring=exp(-pow((r-R)/(px*.9),2.)),a=atan(d.y,d.x)+w.w,sp=abs(sin(a*1.5))*r,hub=exp(-pow((r-R*.24)/(px*.9),2.)); c+=uSheen*(ring*.55+hub*.5+smoothstep(px*1.6,px*.4,sp)*step(R*.28,r)*step(r,R*.92)*.30+step(r,R)*.012); } o=vec4(c*uDim*uK,1); }`;

export class Tape {
  constructor(s, { wide = .0072 } = {}) {
    // laid out a few times, and the way that lies best is kept: few folds, nothing twice in the same place, not too short
    this.s = s; let way = null, most = -1e9; for (let q = 0; q < 4; q++) { this.L = lead(s); this.P = this.L.P; this.wheels = this.L.wheels; for (let i = 0; i < 90; i++) this.pull(null, -1, i < 34 ? .85 : i < 80 ? 1.72 : 1); const v = this.lies(); if (v > most) { most = v; way = this.L; } } const { G } = s; this.L = way; this.P = way.P; this.wheels = way.wheels; this.wide = wide; this.V = new Float32Array(N * 8); this.path = G.tex({ w: N, h: 2, ifmt: 'RGBA32F', data: this.V, filter: 'NEAREST' }); this.T = new Float32Array(LONG * 4); this.tex = G.tex({ w: LONG, h: 1, ifmt: 'RGBA16F', data: this.T, wrap: 'REPEAT' }); this.run = 0; this.v = 0; this.want = 1; this.in = []; this.fb = .5; this.echo = .44; this.fade = 6; this.turn = 0; this.hot = [0, 0]; this.spare(); for (let i = 0; i < 220; i++) this.pull(null, -1, i < 200 ? 1.8 : 1); this.spare(); for (let i = 0; i < 90; i++) this.pull(null, -1, i < 60 ? 1.8 : 1); this.measure(); this.rest = this.P.slice(); this.grab = -1; this.missed = this.bent = false; this.off = null; this.long = this.len; this.speed = clamp(this.long / 11, .28, .55);
    // the first head is where one sees it well: on a straight stretch, low down on the left
    let best = 0, top = -9; for (let i = 0; i < N; i++) { const x = this.P[i * 2], y = this.P[i * 2 + 1], b = mod(i + 14, N), c = mod(i - 14, N), bend = abs((this.P[b * 2] - x) * (y - this.P[c * 2 + 1]) - (this.P[b * 2 + 1] - y) * (x - this.P[c * 2])), v = -x * .4 + y * .35 - bend * 900; if (v > top && s.lit(x, y)) { top = v; best = i; } } this.h0 = this.V[N * 4 + best * 4];
  }
  free() { const { G } = this.s; G.free(this.path); G.free(this.tex); }
  lies() { const { P, wheels } = this; let bend = 0, twice = 0, long = 0; for (let i = 0; i < N; i++) { const a = mod(i - 3, N) * 2, b = (i + 3) % N * 2, k = i * 2, ux = P[k] - P[a], uy = P[k + 1] - P[a + 1], vx = P[b] - P[k], vy = P[b + 1] - P[k + 1], l = hypot(ux, uy) * hypot(vx, vy) || 1, c = (ux * vx + uy * vy) / l; if (c < .8 && !wheels.some(w => hypot(w.x - P[k], w.y - P[k + 1]) < w.r + .03)) bend += .8 - c; long += hypot(P[(i + 1) % N * 2] - P[k], P[(i + 1) % N * 2 + 1] - P[k + 1]); if (i % 4 === 0) for (let j = i + 24; j < N && j < i + N - 24; j += 4) if (hypot(P[j * 2] - P[k], P[j * 2 + 1] - P[k + 1]) < .040) twice++; } return -bend * .5 - twice * .8 - abs(long - 4.1) * 1.2 + R() * .6; }
  // it wants to be as short as possible, and things are in its way. w: above 1 it goes a little further than it would have to, and is taut much sooner
  pull(hand, held = -1, w = .85, lo = 0, many = N) {
    const { P, L } = this, { fix, wheels, F } = L; let hit = 0;
    for (const o of [0, 1]) for (let q = o; q < many; q += 2) {
      const i = (lo + q) % N, k = i * 2; if (i === held) continue;
      // on a roller it lies on the side away from where it is pulled
      if (fix[i] >= 0) { const z = wheels[fix[i]], a = mod(i - 12, N) * 2, b = (i + 12) % N * 2, ax = P[a] - z.x, ay = P[a + 1] - z.y, bx = P[b] - z.x, by = P[b + 1] - z.y, la = sqrt(ax * ax + ay * ay) || 1, lb = sqrt(bx * bx + by * by) || 1, fx = ax / la + bx / lb, fy = ay / la + by / lb, l = sqrt(fx * fx + fy * fy); if (l > .12) { P[k] = mix(P[k], z.x - fx / l * z.r, .5); P[k + 1] = mix(P[k + 1], z.y - fy / l * z.r, .5); } continue; }
      const a = (i ? i - 1 : N - 1) * 2, b = (i === N - 1 ? 0 : i + 1) * 2; let x = mix(P[k], (P[a] + P[b]) / 2, w), y = mix(P[k + 1], (P[a + 1] + P[b + 1]) / 2, w); const d = F.at(x, y); if (d < .012) { const [nx, ny] = F.normal(x, y); x += nx * (.012 - d); y += ny * (.012 - d); }
      for (const z of wheels) { const ex = x - z.x, ey = y - z.y, r2 = ex * ex + ey * ey; if (r2 < z.r * z.r) { const r = sqrt(r2) || 1; x = z.x + ex / r * z.r; y = z.y + ey / r * z.r; } }
      if (hand) { const ex = x - hand[0], ey = y - hand[1], r2 = ex * ex + ey * ey, r = hand[2]; if (r2 < r * r) { const l = sqrt(r2) || 1; hit++; x = hand[0] + ex / l * r; y = hand[1] + ey / l * r; } } P[k] = x; P[k + 1] = y;
    }
    return hit;
  }
  // a roller that it goes straight past is taken off again
  spare() { const { P, L } = this; for (let i = 0; i < N; i++) if (L.fix[i] >= 0) { const z = L.wheels[L.fix[i]], a = mod(i - 14, N) * 2, b = (i + 14) % N * 2, ax = P[a] - P[i * 2], ay = P[a + 1] - P[i * 2 + 1], bx = P[b] - P[i * 2], by = P[b + 1] - P[i * 2 + 1], la = hypot(ax, ay) || 1, lb = hypot(bx, by) || 1; if (hypot(ax / la + bx / lb, ay / la + by / lb) < .5) { z.r = 0; L.fix[i] = -1; } } this.wheels = L.wheels.filter(z => z.r > 0); }
  // from the roller before a place to the one after it: only that much of it gives when somebody pulls
  span(i) { const { fix } = this.L; let a = 1, b = 1; while (a < N / 2 && fix[mod(i - a, N)] < 0) a++; while (b < N / 2 && fix[(i + b) % N] < 0) b++; return [mod(i - a, N), a + b + 1]; }
  measure() { const { P, V } = this; let l = 0; const at = new Float32Array(N + 1); for (let i = 0; i < N; i++) { const j = (i + 1) % N; at[i] = l; l += hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]); } this.len = l; for (let i = 0; i < N; i++) { const a = mod(i - 1, N), b = (i + 1) % N, tx = P[b * 2] - P[a * 2], ty = P[b * 2 + 1] - P[a * 2 + 1], q = hypot(tx, ty) || 1; V.set([P[i * 2], P[i * 2 + 1], -ty / q, tx / q], i * 4); V[(N + i) * 4] = at[i] / l; }
    // the light beside it turns more slowly than the tape itself, or it would fan out at every roller
    const Q = 9; let sx = 0, sy = 0; for (let k = -Q; k <= Q; k++) { sx += V[mod(k, N) * 4 + 2]; sy += V[mod(k, N) * 4 + 3]; } for (let i = 0; i < N; i++) { const q = hypot(sx, sy) || 1; V[(N + i) * 4 + 1] = sx / q; V[(N + i) * 4 + 2] = sy / q; const o = mod(i - Q, N) * 4, z = mod(i + Q + 1, N) * 4; sx += V[z + 2] - V[o + 2]; sy += V[z + 3] - V[o + 3]; } }
  // something is played: c its color, v how loud, d how long
  write(c, v, d = .09) { this.in.push({ c, v, d, a: 0 }); if (this.in.length > 12) this.in.shift(); }
  step(real) {
    this.v += (this.want - this.v) * min(1, real * (this.want < this.v ? 6 : 2.4)); const go = this.v * this.speed * real, { T } = this, n = go / this.long * LONG, D = this.echo * this.speed / this.long * LONG, keep = exp(-real / this.fade), was = this.run * LONG; this.run += go / this.long; this.turn += go; const now = this.run * LONG, h0 = this.h0 * LONG; for (let i = 0; i < T.length; i++) T[i] *= keep; let k = 0; const m = Math.max(1, Math.floor(now) - Math.floor(was));
    for (let q = floor(was) + 1; q <= floor(now); q++, k++) { const j = mod(round(h0) - q, LONG) * 4, p = mod(round(h0 + D) - q, LONG) * 4, x = (k + .5) / m * real; let r = 0, g = 0, b = 0; for (const z of this.in) { const a = z.a + x; if (a > z.d) continue; const e = min(1, a / .006) * (1 - .55 * a / z.d) * z.v; r += z.c[0] * e; g += z.c[1] * e; b += z.c[2] * e; } r += T[p] * this.fb; g += T[p + 1] * this.fb; b += T[p + 2] * this.fb; const top = 1 / max(1, r, g, b); T[j] = r * top; T[j + 1] = g * top; T[j + 2] = b * top; T[j + 3] = 1; } void n;
    for (const z of this.in) z.a += real; this.in = this.in.filter(z => z.a < z.d); const under = x => { const j = mod(round(x * LONG - now), LONG) * 4; return max(T[j], T[j + 1], T[j + 2]); }, h1 = this.h0 + D / LONG; this.hot = [under(this.h0 + .001), under(h1)]; this.h1 = mod(h1, 1);
    this.touch(this.s.e.hand, real);
  }
  // a hand on it. Somebody who presses close to it has hold of it; whoever only goes past pushes it aside. It gives until it slips away
  touch(H, real) {
    const { P, rest, L } = this, on = H && H.k > .05, down = on && H.held > 0; let busy = false; this.calm = max(0, (this.calm || 0) - real); if (!down) { if (this.grab >= 0) this.calm = .8; this.grab = -1; this.missed = false; } else if (this.grab < 0 && !this.missed) { let best = -1, low = .06; for (let i = 0; i < N; i++) { const d = hypot(P[i * 2] - H.x, P[i * 2 + 1] - H.y); if (d < low) { low = d; best = i; } } this.grab = best; this.missed = best < 0; }
    if (this.grab >= 0) {
      const g = this.grab, k = g * 2; let x = H.x, y = H.y; const d = L.F.at(x, y); if (d < .012) { const [nx, ny] = L.F.normal(x, y); x += nx * (.012 - d); y += ny * (.012 - d); } if (hypot(x - rest[k], y - rest[k + 1]) > .42) { this.grab = -1; this.missed = true; this.calm = .8; } else {
        const dx = (x - P[k]) * .6, dy = (y - P[k + 1]) * .6, [lo, many] = this.span(g), before = mod(g - lo, N), after = many - 1 - before; for (let j = 1 - before; j < after; j++) { const q = mod(g + j, N) * 2, w = 1 - (j < 0 ? -j / before : j / after); P[q] += dx * w; P[q + 1] += dy * w; } for (let i = 0; i < 16; i++) this.pull(null, g, i < 13 ? 1.7 : 1, lo, many); busy = true; this.off = null;
        // the finger is a head as well: what passes under it is lit
        const { T } = this, c = this.ink || [1, .9, .7], o = mod(round(this.V[(N + g) * 4] * LONG - this.run * LONG), LONG); for (let i = -4; i <= 4; i++) { const j = mod(o + i, LONG) * 4, w = .8 * (1 - abs(i) / 6); for (let q = 0; q < 3; q++) T[j + q] = max(T[j + q], c[q] * w); } }
    } else if (on && !this.calm) { const q = [H.x, H.y, .055 * ease(H.k)]; const S = new Map(); for (let i = 0; i < N; i++) if (hypot(P[i * 2] - q[0], P[i * 2 + 1] - q[1]) < q[2] + .004) { const [lo, many] = this.span(i); S.set(lo, many); } for (const [lo, many] of S) for (let i = 0; i < 9; i++) this.pull(q, -1, i < 7 ? 1.5 : 1, lo, many); if (S.size) { busy = true; this.off = null; } }
    if (busy) { this.bent = true; this.measure(); return; } if (!this.bent) return;
    // let go: it swings past where it belongs, once or twice, and lies still
    const o = this.off ||= { D: P.map((v, i) => v - rest[i]), t: 0 }; o.t += real; const end = o.t > .8, f = end ? 0 : exp(-8 * o.t) * cos(19 * o.t); for (let k = 0; k < N * 2; k++) P[k] = rest[k] + o.D[k] * f; if (end) { this.bent = false; this.off = null; } this.measure();
  }
  draw(U, c, C, { body = 1, spill = 1, wheels = 1, reach = .070 } = {}) {
    const { s } = this, { G, g } = s, w = new Float32Array(WHEELS * 4), run = [mod(this.run, 1), this.long, body, this.v], hd = [this.h0, this.h1 ?? 0, this.hot[0], this.hot[1]]; this.wheels.slice(0, WHEELS).forEach((q, i) => w.set([q.x, q.y, q.r, this.turn / q.r * (q.out > 0 ? 1 : -1)], i * 4)); g.bindTexture(g.TEXTURE_2D, this.path.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N, 2, g.RGBA, g.FLOAT, this.V); g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, LONG, 1, g.RGBA, g.FLOAT, this.T); s.add(); this.ink = C[1]; const X = { ...U, uPath: this.path, uTape: this.tex, uN_: N, uRun: run, uHd: hd, uBrown: C[0], uSheen: C[1] };
    if (spill > .01) { G.bind(s.prog('tapeSpill', SPILL, STRIP_V), c, c.w, c.h, { ...X, uWide: reach, uK: U.uK * spill }); g.drawArrays(g.TRIANGLES, 0, N * 6); } if (wheels > .01) G.draw(s.prog('tapeWheel', WHEEL), c, c.w, c.h, { ...U, uWh: w, uSheen: C[1], uDim: wheels }); G.bind(s.prog('tape', TAPE_F, STRIP_V), c, c.w, c.h, { ...X, uWide: this.wide }); g.drawArrays(g.TRIANGLES, 0, N * 6); s.plain();
  }
}
Tape.early = [[SPILL, STRIP_V], [WHEEL], [TAPE_F, STRIP_V]];

export class TapeLoop {
  static soft = .10;
  static get early() { return Tape.early; }
  constructor(s) { this.s = s; this.read = new Reader(s); this.t = new Tape(s, { wide: .0085 }); this.lv = .3; this.n = 0; this.t.v = 1; }
  free() { this.t.free(); } resize() { }
  go(x, y, size = 1) { for (let i = 0; i < 3; i++) this.t.write(this.C?.[2] || [1, .9, .7], .6 + .4 * size, .30 + .1 * i); void x; void y; }
  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, C = this.C || [[1, .6, .2], [1, .8, .5], [1, .9, .7], [.5, .6, 1], [1, .4, .2]], lv = M.level ?? .4, T = this.t; this.lv += (lv - this.lv) * min(1, real * 3); let k = 0;
    for (const e of A.due) { const v = e.v ?? .5; if (e.k === 'hit') T.write(C[4], .35 + .6 * v, .16); else if (e.k === 'snap') T.write(C[2], .3 + .5 * v, .04); else if (e.m && e.k !== 'tone' && k++ < 5) T.write(C[mod(round(e.m / 2), 4)], (e.k === 'arp' ? .30 : .45) + .55 * v, clamp((e.len || e.d || .1), .05, e.k === 'swell' ? 1.2 : e.k === 'arp' ? .10 : .26)); else if (e.k === 'spin') T.want = e.to; }
    // and under it all, faintly, simply how loud it is
    if (lv > .05) T.write(C[0], .10 + .30 * lv * (.5 + M.kick), real);
    T.fb = { drift: .45, stir: .5, climb: mix(.5, .74, A.k), hold: .84, arrive: .60, glow: mix(.5, .3, A.k) }[n]; T.fade = { drift: 5, stir: 6, climb: mix(6, 14, A.k), hold: 16, arrive: 9, glow: 6 }[n]; if (!A.due.some(e => e.k === 'spin') && T.want > .9) T.want = { hold: 1.25, arrive: 1.1 }[n] ?? 1; T.step(real);
  }
  tone(P) { const C = [0, 1, 2, 3, 4].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), up = (c, k = 0) => { const m = max(...c, .04); return c.map(v => mix(v / m, 1, k)); }; return C.map(c => up(c, .06)); }
  draw(U, c) { const C = this.C = this.tone(U.uPal), y = c => c[0] * .3 + c[1] * .6 + c[2] * .1, S = C.slice().sort((a, b) => y(b) - y(a)), low = S[3].map(v => v * .10); this.t.draw(U, c, [low, S[0]], { body: .8 + .4 * this.lv, reach: .13, spill: 1.5 }); }
}
void atan2; void sqrt;
