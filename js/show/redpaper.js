// Red paper. First your wall is one wide paper window with the lamps lit behind it: every note of the zither lights a pane, high notes high up, and a phrase goes from left to right. Then something very long goes past behind the paper, and you only see its shadow.
// The strokes of the drum come closer and closer, and stop. A spark runs along one of your real edges to a string of firecrackers. They go off, each one when you hear it, and the scraps come down and lie on your real ledges. And out comes the dragon, and winds itself round your things.
// Lanterns are lit one after the other while the fiddle plays, and at the end they let go and drift up past everything.
import { NOISE, ROOM } from './stage.js';
import { Reader } from './reader.js';
import { Solid } from './behind.js';
import { Lattice, PANES } from './lattice.js';
import { Dragon } from './dragon.js';
import { hooks, Papers, Lampions, Strings, Scraps } from './lampions.js';
import { traces } from './edges.js';
const LIGHTS = 18, R = Math.random, { sin, cos, abs, min, max, hypot, floor, exp, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n, pick = a => a[R() * a.length | 0];

// the paper with the light behind it, and everything else on the wall that lamps, sparks and flashes light up
const AIR = NOISE + ROOM + `out vec4 o; uniform sampler2D uPic,uShd,uIc; uniform vec4 uLi[${LIGHTS}]; uniform vec3 uLc[${LIGHTS}],uCr,uCg,uCw; uniform int uLn; uniform float uShade,uWin; uniform vec4 uBack;
#ifdef WINDOW
` + PANES + `#endif
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec4 S=texture(uSurf,u); vec2 cv=texture(uIc,u).rg; float in1=smoothstep(.35,.65,max(cv.r,cv.g)),lum=.55+.45*S.a,ed=smoothstep(.15,.9,S.g); vec3 c=vec3(0),nn=facing(u,k,1.5);
#ifdef WINDOW
  if(in1<.99&&uWin>.003){ float seam; vec4 mid; vec4 q=paperAt(u,p,seam,mid); float sh=1.-uShade*texture(uShd,u).r; if(q.x+q.w>.0015){ float f=fibre(p,mid.w),d=length(p-mid.xy)/mid.z,in2=smoothstep(uStick,uStick*1.5,q.z)*(1.-.5*exp(-max(0.,q.z-uStick)/.0075)),b=(q.x*(1.18-.5*d*d)+uBack.w*in2*exp(-dot(p-uBack.xy,p-uBack.xy)*uBack.z))*f; vec3 t=mix(uCr,uCg,q.y),g=t*b+uCw*b*b*.24*q.y+(uCg*.95+uCw*.12)*q.w*f; c+=g*sh*(1.-in1)*(.62+.38*lum)*uWin; } }
#endif
  for(int i=0;i<uLn;i++){ vec4 l=uLi[i]; vec2 e=l.xy-p; float q=dot(e,e),w=l.z*l.z; vec3 L=normalize(uA[k]*e.x+uC[k]*e.y+uN[k]*(l.z*.9+.02)); float dl=max(0.,dot(nn,L)); c+=uLc[i]*l.w*(.16+.95*dl+ed*.45)*lum*w/(q+w)*exp(-q*7.); }
  c*=1.-.94*texture(uPic,u).a; o=vec4(max(c,0.)*uK,1); }`;
const WIN = '\n#define WINDOW\n', BLUR = `uniform sampler2D uSrc; uniform vec2 uTx,uDir; uniform float uFirst; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; float s=0.,w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)*.085); vec4 t=texture(uSrc,u+uDir*float(i)); s+=g*(uFirst>.5?t.a:t.r); w+=g; } o=vec4(vec3(s/w),1); }`;

export class RedPaper {
  static parts = null;
  static get early() { return [[WIN + AIR], [BLUR], ...Dragon.early, ...Papers.early]; }
  constructor(s) {
    this.s = s; this.box = s.box; this.read = new Reader(s); this.parts = this.constructor.parts || ['panes', 'dragon', 'lamps', 'crackers']; this.solo = this.constructor.parts ? this.constructor.parts[0] : ''; const on = k => this.parts.includes(k), hk = on('lamps') || on('crackers') ? hooks(s) : null; this.t = 0; this.name = ''; this.beat = 0; this.bps = 1.9; this.kick = 0; this.win = 0; this.shade = 0; this.li = new Float32Array(LIGHTS * 4); this.lc = new Float32Array(LIGHTS * 3); this.sp = new Float32Array(2048 * 8); this.dim = 0; this.warm = 0; this.pic = new Solid(s); this.size();
    this.P = on('panes') ? new Lattice(s) : null; this.D = on('dragon') ? new Dragon(s) : null; this.B = hk ? new Papers(s) : null; this.L = on('lamps') ? new Lampions(s, { hk }) : null; this.F = on('crackers') ? new Strings(s, { hk }) : null; this.Z = on('crackers') ? new Scraps(s, { hk }) : null; this.dg = 0; this.lag = []; this.strokes = 0; if (this.solo === 'lamps') for (const q of this.L.L) q.on = 1;
  }
  size() { const { s } = this, w = max(64, s.w >> 2), h = max(36, s.h >> 2); for (const k of ['s1', 's2']) { s.G.free(this[k]); this[k] = this.parts.includes('panes') && this.parts.includes('dragon') ? s.target(w, h) : null; } }
  resize() { this.pic.size(); this.size(); }
  free() { this.pic.free(); this.P?.free(); this.D?.free(); this.B?.free(); this.s.G.free(this.s1); this.s.G.free(this.s2); }
  tone(k) { const P = this.pal; if (!P) return [1, 1, 1]; const i = mod(k, 5) | 0, v = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = max(...v, .04), up = (.6 + .4 * m) / m; return v.map(q => q * up); }
  // red, a lighter red, orange, gold, white: whatever comes nearest to that in the palette, from the darkest to the lightest
  colors() { const c = [0, 1, 2, 3, 4].map(i => this.tone(i)).sort((a, b) => a[0] * .3 + a[1] * .6 + a[2] * .1 - b[0] * .3 - b[1] * .6 - b[2] * .1); return { r: c[0], l: c[1], o: c[2], g: c[3], w: c[4].map(v => mix(v, 1, .15)) }; }
  go(x, y, size = 1) { const [hx, hy] = this.s.e.hub, X = x ?? hx, Y = y ?? hy; this.kick = 1; this.ring = { x: X, y: Y, r: 0, v: 1.5, b: .9 * size, w: size >= 1 ? 3 : .3 }; this.L?.shake(size); this.Z?.hop(1); this.D?.beatIt(.8 * size); if (this.F && this.solo && size >= 1) { this.F.hang(); this.burn = 1; } }
  // a note, as a lit pane: high notes high up, and time from left to right
  note(m, v, x) { const [x0, y0, x1, y1] = this.box, X = x ?? mix(x0 + .05, x1 - .05, mod(this.beat, 8) / 8), y = mix(y1 - .05, y0 + .05, clamp((m - 44) / 46)), p = this.P.near(X, y, { spread: .05 }); if (p) { p.to = max(p.to, .30 + .85 * v); p.tone = clamp(.30 + .55 * v + .15 * (R() - .5)); } return p; }
  // the way of the spark: along the longest real edge there is, and up to the nearest string
  fuse(len) {
    const T = traces(this.s, { most: 1600, few: 12 }).filter(e => !e.shut).sort((a, b) => b.n - a.n)[0], S = this.F?.L || [], [x0, , , y1] = this.box, P = []; let end = null; if (T) { const a = [T.P[0], T.P[1]], b = [T.P[T.n * 2 - 2], T.P[T.n * 2 - 1]]; let best = 9, back = false; for (const q of S) for (const [e, r] of [[b, false], [a, true]]) { const d = hypot(q.x - e[0], q.y + q.len - e[1]); if (d < best) { best = d; back = r; end = q; } } for (let i = 0; i < T.n; i++) { const j = back ? T.n - 1 - i : i; P.push([T.P[j * 2], T.P[j * 2 + 1]]); } } else { P.push([x0 + .05, y1 - .04]); end = S[0]; }
    if (end) { const [ax, ay] = P.at(-1), bx = end.x, by = end.y + end.len, n = max(4, floor(hypot(bx - ax, by - ay) / .01)); for (let i = 1; i <= n; i++) { const k = i / n; P.push([mix(ax, bx, k), mix(ay, by, k) + .05 * sin(PI * k)]); } } let l = 0; const Q = [[...P[0], 0]]; for (let i = 1; i < P.length; i++) { l += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); Q.push([...P[i], l]); } this.fz = { Q, l, t: 0, len, i: 0, x: P[0][0], y: P[0][1], E: [] };
  }
  // the windows fly open: every pane that is there throws its light and some of its paper into the street
  burst() { if (!this.P) return; for (const p of this.P.P) { if (p.cover > .5) continue; p.hot = 1.1; p.to = 0; p.b = .5; if (this.Z) for (let i = 0; i < 2; i++) this.Z.add(p.x + (R() - .5) * .05, p.y + (R() - .5) * .05, (R() - .5) * .7, -.05 - .5 * R()); } }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, mine = !A.mine && !this.solo, solo = this.solo, part = A.part || 0, [x0, y0, x1, y1] = this.box, { P, D, L, F, Z } = this; this.t += real; const t = this.t; if (A.beat > this.beat && A.beat < this.beat + 1) this.bps += ((A.beat - this.beat) / max(.001, real) - this.bps) * min(1, real * 2); this.beat = A.beat; this.bps = clamp(this.bps, .8, 7); const fresh = n !== this.name || A.trip !== this.trip, turn = part !== this.part; this.part = part; this.kick *= exp(-real * 5); const paged = mine && (part > 0 || n !== 'arrive');
    if (fresh) { this.name = n; this.trip = A.trip; if (n === 'drift' && L && mine) for (const q of L.L) { q.on = 0; } if (n === 'climb' && F && mine) F.hang(); if (n === 'arrive') { this.kick = 1; if (mine) { this.burst(); if (F && !F.any) F.hang(); } this.fz = null; } if (n !== 'hold') this.fz = null; if (F && mine && (n === 'glow' || n === 'drift')) for (const q of F.L) q.left = 0; if (P) for (const p of P.P) p.stay = 0; } if (turn && mine && P) for (const p of P.P) p.stay = 0; if (mine && n === 'arrive' && part === 3 && F && !F.any && A.k > .60) F.hang();

    // ---- what is heard
    for (const e of A.due) {
      const v = e.v ?? .5, k = e.k, of = e.of; if (k === 'pluck' || k === 'bell' && e.m !== undefined || k === 'arp' && (e.m !== undefined && !(mine && e.b === 'dg' || mine && e.b === 'dh')) || (k === 'tune' || k === 'blow') && !mine) { if (P) this.note(e.m ?? 60, v * (n === 'arrive' && mine ? part === 3 ? .4 : .62 : 1), mine ? undefined : mix(x0, x1, .5 + .45 * sin(t * .37 + (e.m ?? 60) * .31))); if (!mine && L && R() < .4) { const q = L.L[R() * L.L.length | 0]; if (q) q.b = 1.6; } }
      else if (k === 'hit') { this.kick = max(this.kick, of === 'big' ? 1 : .8 * v); D?.beatIt(of === 'big' ? 1 : .55 * v); L?.shake(.5 * v); Z?.hop(v); if (mine && P && (n === 'climb' || part === 4 || n === 'stir' && A.k > .4)) this.stroke(n === 'climb' ? .75 + .55 * A.k : .55, n === 'climb'); if (!mine && P && !solo) this.stroke(.4); if (solo === 'panes') this.stroke(.5 * v); if (solo === 'crackers' && F.any) for (let i = 0; i < 3; i++) F.pop(.8, Z, R() * 2 - 1); if (of === 'big' && !fresh) this.go(undefined, undefined, 1); }
      else if (k === 'snap') { if (P) for (let i = 0; i < 5; i++) { const p = P.P[R() * P.P.length | 0]; if (p.cover < .4) p.hot = max(p.hot, .26 * v); } D && (D.bark = max(D.bark || 0, v)); } else if (k === 'rim') { if (P && mine) { const p = P.P[R() * P.P.length | 0]; if (p.cover < .4) { p.to = max(p.to, .16); p.tone = .1; } } }
      else if (k === 'sweep') this.sw = { t: 0, len: clamp(e.len || 1.2, .4, 5), up: (e.on || 1) > 0, x: mod(this.beat, 8) / 8, v }; else if (k === 'bell') this.ring = { x: mix(x0, x1, .2 + .6 * R()), y: mix(y0, y1, .3), r: 0, v: .42, b: .5 * v, w: 3 };
      else if (k === 'swell') this.glowTo = .10; else if (k === 'tune') { if (L && n === 'arrive') { const x = mix(x0, x1, mod(this.beat, 8) / 8); if ((e.d || 0) > .5 && !L.light(x)) { const q = L.L.slice().sort((a, b) => abs(a.x - x) - abs(b.x - x))[0]; if (q) q.b = max(q.b, 1.5); } } }
      else if (k === 'count') { if (P) { if (e.x === 0) for (const p of P.P) p.stay = 0; for (const p of P.P) if (p.col === e.x && p.cover < .5) { p.stay = .34; p.to = 1.05; p.tone = e.side ? .88 : .12; } } } else if (k === 'fuse') this.fuse(e.len || 3.6);
      else if (k === 'pop') { if (v < .15 || !F) { if (P && v < .15) for (let i = 0; i < 5; i++) { const p = P.near(mix(x0, x1, .5 + .45 * (e.who || 0)), mix(y0, y1, .12 + .2 * R()), { spread: .25 }); if (p) p.hot = max(p.hot, .30 * R()); } } else { if (F.any) F.pop(v, Z, e.who || 0); if (n === 'arrive') this.kick = max(this.kick, .35 * v); } }
    }
    // ---- with other music: a string is hung up now and then, and burns
    if (solo === 'crackers') { this.wait = (this.wait ?? 1) - real; if (!F.any && this.wait < 0) { F.hang(); this.wait = .8 + 1.6 * R(); this.burn = 0; } if (F.any && this.wait < 0 && !this.burn && (M.kick > .35 || this.wait < -2.5)) this.burn = 1; if (this.burn && F.any && R() < real * (9 + 34 * M.level)) F.pop(.4 + .6 * R(), Z, R() * 2 - 1); if (!F.any && this.burn) { this.burn = 0; this.wait = 1 + 1.6 * R(); } if (R() < real * 3) Z.rain(1); if (Z.B.length > 500) for (const b of Z.B) if (b.lies && R() < .002) b.s *= .9; }

    // ---- panes
    if (P) {
      const sw = this.sw; if (sw) { const k0 = sw.t / sw.len; sw.t += real; const k1 = min(1, sw.t / sw.len); for (let k = k0; k < k1; k += .035) { const h = sw.up ? k : 1 - k, p = P.near(mix(x0, x1, mod(sw.x + .35 * k, 1)), mix(y1 - .04, y0 + .04, h), { spread: .05 }); if (p) { p.to = max(p.to, .75 * sw.v + .2); p.tone = .35 + .4 * h; } } if (k1 >= 1) this.sw = null; }
      const r = this.ring; if (r) { const a = r.r; r.r += r.v * real; r.b *= exp(-real * .5); for (const p of P.P) { const d = hypot(p.x - r.x, p.y - r.y); if (d >= a && d < r.r && d < r.w && p.cover < .5) { p.to = max(p.to, r.b); p.tone = mix(p.tone, .55, .5); } } if (r.r > 2.4 || r.r > r.w) this.ring = null; }
      this.glowTo = (this.glowTo || 0) * exp(-real * .25); const quiet = mine ? { drift: .085, stir: .10 + .12 * this.shade, climb: .07, hold: 0, arrive: .045, glow: .07 }[n] : .06 + .08 * M.level; for (const p of P.P) { const z = quiet * (.55 + .45 * sin(t * .6 + p.sway)) + (this.glowTo || 0) * (.4 + .6 * p.sd) * (n === 'climb' || n === 'hold' ? 0 : 1); if (p.to < z) p.to = z; if (p.stay && p.to < p.stay) p.to = p.stay; } P.step(real, mine ? { climb: 2.4 + 5 * A.k * A.k, hold: 9, arrive: part === 3 ? 1.6 : 1.9, drift: .62, glow: .7 }[n] ?? 1.1 : 1.2); const w = n === 'hold' && mine ? 0 : 1; this.win += (w - this.win) * min(1, real * (w ? 6 : 14));
    }
    // ---- the dragon: behind the paper first, then in the street
    if (D) {
      const real_ = solo ? 1 : mine ? n === 'arrive' && part !== 3 ? 1 : 0 : n === 'arrive' || n === 'glow' ? 1 : 0, sh = solo || !P ? 0 : mine ? n === 'stir' && A.k > .30 || n === 'climb' ? 1 : 0 : n === 'stir' || n === 'climb' ? 1 : 0; if (!solo && P) { if (sh && !D.roam) { const L = P.P.filter(p => p.cover < .2); if (L.length > 8) { D.roam = () => { const p = pick(L); return [p.x, p.y]; }; if (max(this.dg, this.shade) < .05) { const e = pick(L.slice().sort((a, b) => abs(b.x) - abs(a.x)).slice(0, 8)); D.start([e.x + (e.x > 0 ? .25 : -.25), e.y, .06]); } } } else if (real_ && D.roam) D.roam = null; } this.dg += clamp(real_ - this.dg, -real * 1.1, real * .8); this.shade += clamp(sh - this.shade, -real * 2.4, real * .5); const fast = solo ? .22 + .5 * M.level : mine ? { stir: .30, climb: mix(.40, 1.0, A.k), hold: .1, arrive: { 1: .52, 2: .33, 3: .3, 4: .64 }[part] ?? .5 }[n] ?? .3 : { arrive: .5, climb: mix(.3, .8, A.k) }[n] ?? .28; this.bark = 0; D.bark = (D.bark || 0) * exp(-real * 7); D.step(real, { speed: fast, on: ease(max(this.dg, this.shade)), swing: mine && part === 4 ? 1.35 : 1, bite: .75 * D.bark, long: 1.75 * clamp((x1 - x0) / 1.6, .7, 1.1) });
    }
    // ---- lanterns
    if (L) { const rise = mine ? n === 'glow' : solo ? n === 'glow' || n === 'drift' && L.L.some(q => q.fly) : n === 'glow'; if (mine && n === 'glow' && fresh) for (const q of L.L) if (q.on < .5) q.on = 1; if (!mine && !solo && fresh && n === 'arrive') for (const q of L.L) q.on = 1; if (solo && !rise) for (const q of L.L) if (q.on < .5 && R() < real * 1.4) { q.on = 1; q.b = 1.5; } const lv = mine ? { arrive: part === 3 ? .30 : part === 4 ? .95 : .85, glow: .95 * min(1, (1 - A.k) * 5) }[n] ?? 0 : solo ? .45 + .7 * M.level : { arrive: .9, glow: .8 }[n] ?? 0; L.step(real, { level: lv * (1 + .25 * this.kick), rise, wind: .25 + .5 * M.level }); }
    F?.step(real); Z?.step(real, { wind: .03 * sin(t * .3), clear: mine ? n === 'drift' && A.k > .3 || n === 'stir' : n === 'drift' });
    const f = this.fz; if (f) { f.t += real; const l = f.l * clamp(f.t / f.len), Q = f.Q; while (f.i < Q.length - 1 && Q[f.i + 1][2] < l) { f.i++; f.E.push([Q[f.i][0], Q[f.i][1], 0]); } for (const e of f.E) e[2] += real; if (f.t > f.len) f.dead = min(1, (f.dead || 0) + real * 12); const a = Q[f.i], b = Q[min(Q.length - 1, f.i + 1)], k = clamp((l - a[2]) / max(1e-5, b[2] - a[2])); f.x = mix(a[0], b[0], k); f.y = mix(a[1], b[1], k); }
    const wm = (this.L ? this.L.L.reduce((a, q) => a + q.b, 0) / 14 : 0) + .5 * this.kick; this.warm += (wm - this.warm) * min(1, real * 4); void dt; void paged;
  }
  // one stroke: a third of the panes, first in red, then in gold
  stroke(v, both = false) { const { P } = this; this.strokes++; const g = this.strokes % 3, s = this.strokes; for (const p of P.P) if (p.cover < .5 && (p.i * 7 + (both ? s * 5 : 0)) % 3 === g) { p.to = max(p.to, v * (.5 + .7 * p.sd)); p.tone = s % 2 ? .03 + .10 * p.sd : both ? .62 : .22; } }

  draw(U, c) {
    const { s, pic, B, D, L, F, Z, P } = this, { G, g } = s; this.pal = U.uPal; const col = this.colors(), tx = [1 / c.w, 1 / c.h], k = U.uK, I = (P || D)?.I || L?.thing && null;
    if (this.s1 && this.shade > .01 && this.dg < .5) { const S = this.s1, T = this.s2; g.bindFramebuffer(g.FRAMEBUFFER, S.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); s.plain(); D.draw(U, S, S.w, S.h, col, { shade: true }); for (const [a, b, d, f] of [[S, T, [1, 0], 1], [T, S, [0, 1], 0]]) G.draw(s.prog('rpblur', BLUR), b, b.w, b.h, { uSrc: a, uTx: [1 / b.w, 1 / b.h], uDir: [d[0] * .42 / b.w, d[1] * .42 / b.h], uFirst: f }); }
    const solid = this.dg > .01 || B; if (solid) { pic.open(); if (B) { B.begin(); const near = F ? (x, y) => F.near(x, y) : null, lit = .10 + .55 * this.warm + (this.fz ? .05 : 0) + (this.solo === 'crackers' ? .42 : 0); L?.draw(B, col, 0); F?.draw(B, col, lit + (this.name === 'climb' ? .16 : 0)); Z?.draw(B, col, .10 + .60 * this.warm + (this.solo === 'crackers' ? .40 : 0), near); B.draw(U, pic.to, pic.w, pic.h, col); g.enable(g.DEPTH_TEST); } if (this.dg > .01) D.draw(U, pic.to, pic.w, pic.h, col, { warm: .25 + .55 * min(1, this.warm) }); pic.shut(); }
    else { pic.open(); pic.shut(); }
    // ---- the lamps there are
    const warmW = col.w.map((v, i) => mix(v, col.g[i], .35) * [1, .84, .60][i]), spark = col.g.map((v, i) => mix(v, col.o[i], .55)); let n = 0; const lamp = (x, y, r, b, c3) => { if (n >= LIGHTS || b < .004) return; this.li.set([x, y, r, b], n * 4); this.lc.set(c3, n * 3); n++; }; if (D && this.dg > .02) { const p = D.pearl; lamp(p[0], p[1], .045, .62 * this.dg * (1 + .5 * this.kick), warmW); } if (this.fz && !this.fz.dead) lamp(this.fz.x, this.fz.y, .034, .50 + .25 * R(), spark); if (F) for (const h of F.hot.slice(-4)) lamp(h.x, h.y, .070, 1.25 * h.v * (1 - h.a / .16) ** 1.5, warmW); if (L) for (const q of L.L) { const [x, y] = L.at(q); lamp(x, y, q.sz * 1.7, .36 * q.b, q.sd < .33 ? col.o : col.l.map((v, i) => mix(v, col.o[i], .45))); }
    s.add(); const V = { ...U, uTx: tx, uPic: pic.R, uShd: this.s1 || pic.R, uShade: this.s1 && this.dg < .5 ? .94 * this.shade : 0, uIc: (P || D)?.I.c || s.lines.I.c, uLi: this.li, uLc: this.lc, uLn: n, uCr: col.r, uCg: col.g, uCw: col.w, uWin: this.win * 1.5, uBack: D && this.shade > .01 ? [D.pearl[0], D.pearl[1], 7, .62 * this.shade * (1 - this.dg)] : [0, 0, 1, 0] }; if (P) { P.send(); Object.assign(V, { uPid: P.id, uPan: P.tex, uStick: .0036 }); } G.draw(s.prog(P ? 'rpair' : 'rpair0', (P ? WIN : '') + AIR), c, c.w, c.h, V); if (solid) G.draw(s.prog('copy'), c, c.w, c.h, { uSrc: pic.R, uTx: tx, uGain: k, uPow: 1, uFit: [1, 1] });
    // ---- strokes of light
    let m = 0; const Q = this.sp, put = (x, y, dx, dy, c3, b, r) => { if (m >= 2040 || b < .003) return; const i = m++ * 8; Q[i] = x; Q[i + 1] = y; Q[i + 2] = dx; Q[i + 3] = dy; Q[i + 4] = c3[0] * b * k; Q[i + 5] = c3[1] * b * k; Q[i + 6] = c3[2] * b * k; Q[i + 7] = min(.99, r * 10); }; if (D && this.dg > .02) D.strokes(put, col, this.dg);
    if (F) for (const h of F.hot) { const e = (1 - h.a / .16) ** 2 * h.v; put(h.x, h.y, 0, .0001, col.w, 2.4 * e, .010); put(h.x, h.y, 0, .0001, col.g, .7 * e, .034); for (let i = 0; i < 6; i++) { const a = h.r + i * 1.05, l = .012 + .05 * h.a / .16; put(h.x + cos(a) * l, h.y + sin(a) * l, cos(a) * .009, sin(a) * .009, col.g, 1.1 * e, .0013); } }
    const f = this.fz; if (f) { for (const e of f.E) { const T = exp(-e[2] * 1.5); if (T > .04) put(e[0], e[1], 0, .0001, [1.3, .34 * T, .05], .55 * T, .0026); } if (!f.dead) { put(f.x, f.y, 0, .0001, col.w, 2.2 + R(), .0062); put(f.x, f.y, 0, .0001, col.g, .5, .022); for (let i = 0; i < 14; i++) { const a = R() * 6.283, l = .008 + .040 * R() ** 2; put(f.x + cos(a) * l, f.y + sin(a) * l - .004, cos(a) * .0045, sin(a) * .0045, R() < .5 ? col.g : col.w, 1.2 * R(), .0010); } } }
    if (m) s.sparks(Q, m, c, U); s.plain(); void I; void floor;
  }
}
// one of it at a time
export class Windows extends RedPaper { static parts = ['panes']; }
export class Serpent extends RedPaper { static parts = ['dragon']; static get early() { return [[AIR], ...Dragon.early]; } }
export class Lanterns extends RedPaper { static parts = ['lamps']; static get early() { return [[AIR], ...Papers.early]; } }
export class Crackers extends RedPaper { static parts = ['crackers']; static get early() { return [[AIR], ...Papers.early]; } }
