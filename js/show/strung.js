// Piano strings. The wall is strung like the inside of a piano: between the top of the light and the first real thing below it, between shelf and shelf, between a frame and the floor. Your things are what holds them, so where there is much room there is a long string and a low note, and where there is little, a short one and a high note.
// A string that is struck swells in the middle, the way one sees it when one looks into a piano: it moves too fast to be seen, only where it turns round it stays a moment, and there it is bright. The light goes down the string into the wood, and runs along the real edge it is fastened to.
// Then the felt comes down on it, and it is still. Draw your hand across, and they swing.
import { NOISE, ROOM } from './stage.js';
import { Reader } from './reader.js';
import { outlines } from './flight.js';
const { sin, cos, abs, min, max, floor, exp, PI } = Math, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const MOST = 96, LIT = 10;

// where strings can be drawn: for each a place, and where it begins and ends
export function wires(s) {
  s.lines ||= {}; if (s.lines.wi) return s.lines.wi; const [x0, y0, x1, y1] = s.box, W = outlines(s), asp = s.e.asp, inside = (x, y) => { const [X, Y] = s.px(x, y), S = s.S; return X >= 0 && Y >= 0 && X < S.mw && Y < S.mh && s.front.d[((Y | 0) * S.mw + (X | 0)) * 4] > 0; }, far = (x, y) => W.D[clamp((y + .5) * W.h | 0, 0, W.h - 1) * W.w + clamp((x / asp + .5) * W.w | 0, 0, W.w - 1)], runs = x => { const O = []; let a = null; for (let y = y0 + .012; y <= y1 - .008; y += .0025) { const ok = far(x, y) > .0075 && s.lit(x, y); if (ok) a ??= y; if (a !== null && (!ok || y + .0025 > y1 - .008)) { if (y - a > .13 && !inside(x, (a + y) / 2)) O.push([a, y]); a = null; } } return O.map(([a, b]) => [a <= y0 + .02 ? y0 : a - .006, b >= y1 - .012 ? y1 : b + .004]); };
  let L = [], open = 0, n = 0; const gap = max(.0215, (x1 - x0) / 76); for (let x = x0 + gap * .8; x < x1 - gap * .5; x += gap) { let best = null, top = 0; for (const o of [0, -.25, .25]) { const q = runs(x + o * gap).sort((a, b) => b[1] - b[0] - a[1] + a[0]).slice(0, 2), l = q.reduce((c, r) => c + r[1] - r[0], 0) - abs(o) * .03; if (l > top) { top = l; best = q.map(r => ({ x: x + o * gap, y0: r[0], y1: r[1], l: r[1] - r[0] })); } } n++; if (best) { L.push(...best); if (best[0].l > (y1 - y0) * .93) open++; } }
  // on an empty wall they hang from the curve that the inside of a piano has
  let arch = null; if (open > n * .72) { const c = k => y0 + (y1 - y0) * (.94 - .66 * ease(clamp(k * 1.12)) - .10 * k); arch = c; L = L.map(w => { const k = (w.x - x0) / (x1 - x0), e = min(w.y1, c(k)); return { ...w, y1: e, l: e - w.y0 }; }).filter(w => w.l > .08); }
  L.sort((a, b) => b.l - a.l); L = L.slice(0, MOST); L.forEach((w, i) => { w.k = i / max(1, L.length - 1); }); return s.lines.wi = { L, arch };
}

// a: where it is, how long, how thick. b: how far it swings in three ways at once, and where it is in that. c: its color, how bright it is when nobody plays
const WIRE_V = ROOM + `uniform sampler2D uW; out vec2 q; flat out vec4 a,b,c; void main(){ int i=gl_VertexID/6,v=gl_VertexID%6; a=texelFetch(uW,ivec2(i,0),0); b=texelFetch(uW,ivec2(i,1),0); c=texelFetch(uW,ivec2(i,2),0); float w=.0032+abs(b.x)*1.25+abs(b.y)+abs(b.z)+uTx.y*2.; vec2 e=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:0.); q=vec2(e.x*w,e.y); vec2 p=vec2(a.x+e.x*w,mix(a.y,a.z,e.y)); gl_Position=a.w>0.?vec4(p.x*2./uAsp,p.y*2.,0,1):vec4(9,9,9,1); }`;
const WIRE_F = ROOM + `in vec2 q; flat in vec4 a,b,c; out vec4 o; uniform vec3 uWhite; uniform vec4 uLp; uniform float uGn; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 S=texture(uSurf,u); float s=q.y,px=uTx.y,th=max(a.w,px*.62),s1=sin(3.14159*s),s2=sin(6.28318*s),s3=sin(9.42478*s),E=abs(b.x*s1)+abs(b.y*s2)+abs(b.z*s3),now=b.x*s1*cos(b.w)+b.y*s2*cos(b.w*2.03+.4)+b.z*s3*cos(b.w*3.07+1.1);
  // what one sees of something that swings: most where it turns round, least in the middle, and a trace of where it is just now
  float d=q.x-now,l=exp(-d*d/(th*th)),k=q.x/max(E,1e-5),in_=smoothstep(1.+px/max(E,px),1.-px/max(E,px)*.5,abs(k)),blur=in_*min(1.9,.30/sqrt(max(1.-k*k,.012)))*smoothstep(px*.6,px*3.,E),on=smoothstep(0.,.0035,E); vec2 p=vec2(a.x+q.x,mix(a.y,a.z,s)),e=uLp.xy-p; float lamp=uLp.w*(exp(-dot(e,e)*2.1)*2.1+.10),wind=.86+.14*sin((a.z-a.y)*s*2400.)*step(.0011,a.w);
  vec3 col=mix(c.rgb,uWhite,.25+.35*on); o=vec4((c.rgb*l*c.a*lamp*wind*(1.-on*.6)+(col*l*on*1.15+mix(c.rgb,uWhite,.22)*blur*on*1.35)*uGn)*step(.001,S.b)*uK,1); }`;
// the light of those that sound, on the wall and into the wood. uL1: a string: where, from, to, how bright. uL2: its color, and how long ago it was struck
const GLOW = ROOM + `out vec4 o; uniform vec4 uL1[${LIT}],uL2[${LIT}]; uniform float uBody; void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } int w=wallOf(u); vec3 n=facing(u,w,1.5); float ed=smoothstep(.12,.85,S.g),lum=.45+.55*S.a; vec3 c=vec3(0);
  for(int i=0;i<${LIT};i++){ vec4 a=uL1[i],b=uL2[i]; if(a.w<.004) continue; float y=clamp(p.y,a.y+.02,a.z-.02); vec2 e=vec2(a.x,y)-p; float l=length(e),g=max(0.,1.-l/.26); g=g*g*g*g; vec3 L=normalize(uA[w]*e.x+uC[w]*e.y+uN[w]*.07); float f=max(0.,dot(n,L)); c+=b.rgb*a.w*g*(.055+f*f*.30+ed*.60*f)*(1.-exp(-l*l*2600.));
    // where it is fastened
    for(int j=0;j<2;j++){ vec2 z=p-vec2(a.x,j==0?a.y:a.z); float r=length(z),wave=abs(z.x)-b.a*.62,near=exp(-z.y*z.y*900.); c+=b.rgb*a.w*ed*(exp(-r*r*700.)*1.3+near*exp(-wave*wave*260.)*exp(-b.a*2.1)*.95+near*exp(-abs(z.x)*9.)*.30)*uBody; } }
  o=vec4(c*lum*uK,1); }`;
// the felt, for the moment in which it hits. And on an empty wall, the curved piece of wood that the strings go over
const FELT_ = ROOM + `out vec4 o; uniform vec4 uH[${LIT}]; uniform vec3 uCf; uniform float uArch,uPts[33]; uniform vec4 uBx; void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); if(texture(uSurf,u).b<=0.){ o=vec4(0,0,0,1); return; } vec3 c=vec3(0); for(int i=0;i<${LIT};i++){ vec4 h=uH[i]; if(h.z<.004) continue; vec2 d=(p-h.xy)/vec2(.0125,.0062); c+=uCf*h.z*exp(-dot(d,d)*.9); } if(uArch>.001){ float k=clamp((p.x-uBx.x)/(uBx.z-uBx.x),0.,.9999)*32.; int i=int(k); float y=mix(uPts[i],uPts[i+1],fract(k)),d=p.y-y; c+=uCf*uArch*(exp(-d*d*60000.)+exp(-abs(d-.012)*220.)*.25*step(0.,d)); } o=vec4(c*uK,1); }`;

export class Wires {
  constructor(s) { this.s = s; const { L, arch } = wires(s); this.L = L.map(w => ({ ...w, a: 0, t: 9, v: 0, off: 9e9, ph: R() * 6, f: mix(3.2, 8.5, w.k) * 6.28, p: .10 + .04 * R(), hit: 9 })); this.arch = arch; this.by = new Map(); this.D = new Float32Array(MOST * 12); this.tex = s.G.tex({ w: MOST, h: 3, ifmt: 'RGBA32F', data: this.D, filter: 'NEAREST' }); this.last = 0; this.hx = null; if (arch) { const [x0, , x1] = s.box; this.pts = Float32Array.from({ length: 33 }, (_, i) => arch(i / 32)); void x0; void x1; } }
  free() { this.s.G.free(this.tex); }
  // the same note is always the same string. The longer, the lower
  of(m) { const n = this.L.length; if (!n) return null; if (!this.by.has(m)) { const k = clamp((m - 29) / 60) ** .92 * (n - 1); let best = null, low = 1e9; for (let i = max(0, floor(k) - 4); i <= min(n - 1, floor(k) + 4); i++) { const w = this.L[i], used = [...this.by.values()].includes(w) ? 1.6 : 0, c = abs(i - k) * .35 + used - min(.5, abs(w.x - this.last)) * 3 + R() * .5; if (c < low) { low = c; best = w; } } this.by.set(m, best); } const w = this.by.get(m); this.last = w.x; return w; }
  strike(m, v, len = 1.2) { const w = this.of(m); if (!w) return; this.hit(w, v, len); }
  hit(w, v, len, hand = false) { w.v = max(w.a, v); w.a = w.v; w.t = 0; w.off = len; w.hit = hand ? 9 : 0; }
  // the foot lifts: all of them stop
  still() { for (const w of this.L) w.off = min(w.off, w.t + .02); }
  step(real) {
    const H = this.s.e.hand; if (H && H.k > .3) { if (this.hx !== null && abs(H.x - this.hx) > .0004) { const a = min(H.x, this.hx), b = max(H.x, this.hx), v = clamp(abs(H.x - this.hx) / max(.008, real) * .22, .22, .62); for (const w of this.L) if (w.x > a && w.x <= b && H.y > w.y0 && H.y < w.y1) this.hit(w, v, 1.6, true); } this.hx = H.x; } else this.hx = null;
    for (const w of this.L) { w.t += real; w.hit += real; w.a *= exp(-real * (w.t > w.off ? 9 : mix(.42, 1.5, w.k))); if (w.a < .003) w.a = 0; }
  }
  // C: long ones, short ones, what they turn into when they sound. idle: how much one sees of those that are still
  draw(U, c, C, lamp, { idle = .5, wash = 1, body = 1, felt = .8, k = 1, gain = 1 } = {}) {
    const { s, D } = this, { G, g } = s; D.fill(0); this.L.forEach((w, i) => { const col = [0, 1, 2].map(j => mix(C[0][j], C[1][j], ease(w.k * 1.15))), A = w.a * k * mix(.0165, .0074, w.k) * min(1, w.l / .3 + .3); D.set([w.x, w.y0, w.y1, mix(.00155, .00072, w.k)], i * 4); D.set([A, A * .55 * exp(-w.t * 1.7), A * .42 * exp(-w.t * 3.1), w.ph + w.t * w.f], (MOST + i) * 4); D.set([...col, idle], (MOST * 2 + i) * 4); });
    g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, MOST, 3, g.RGBA, g.FLOAT, D); s.add(); const on = this.L.filter(w => w.a > .02).sort((a, b) => b.a - a.a).slice(0, LIT), a = new Float32Array(LIT * 4), b = new Float32Array(LIT * 4), h = new Float32Array(LIT * 4); on.forEach((w, i) => { a.set([w.x, w.y0, w.y1, w.a * k * wash * gain], i * 4); b.set([0, 1, 2].map(j => mix(mix(C[0][j], C[1][j], w.k), C[2][j], .22)).concat(w.t), i * 4); }); let n = 0; for (const w of this.L) if (w.hit < .3 && n < LIT) h.set([w.x, mix(w.y0, w.y1, w.p), w.v * exp(-w.hit * 16) * felt * k, 0], n++ * 4);
    if (on.length) G.draw(s.prog('strungGlow', GLOW), c, c.w, c.h, { ...U, uL1: a, uL2: b, uBody: body }); if (n || this.arch) G.draw(s.prog('strungFelt', FELT_), c, c.w, c.h, { ...U, uH: h, uCf: C[1], uArch: this.arch ? idle * .7 : 0, uPts: this.pts || new Float32Array(33), uBx: s.box });
    G.bind(s.prog('strung', WIRE_F, WIRE_V), c, c.w, c.h, { ...U, uW: this.tex, uWhite: C[2], uLp: lamp, uGn: gain }); g.drawArrays(g.TRIANGLES, 0, this.L.length * 6); s.plain();
  }
}
Wires.early = [[WIRE_F, WIRE_V], [GLOW], [FELT_]];

export class PianoStrings {
  static soft = .10;
  static get early() { return Wires.early; }
  constructor(s) { this.s = s; this.read = new Reader(s); this.w = new Wires(s); this.t = R() * 60; this.lv = .3; this.name = ''; }
  free() { this.w.free(); } resize() { }
  go(x, y, size = 1) { const L = this.w.L; for (const w of L) if (abs(w.x - x) < .10 + .25 * size) this.w.hit(w, .4 + .5 * R(), 1.4 + R(), true); void y; }
  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name; this.t += real; this.lv += ((M.level ?? .4) - this.lv) * min(1, real * 3); let k = 0;
    for (const e of A.due) { const v = e.v ?? .5; if (!e.m || e.k === 'tone') continue; if (k++ > 5) break; this.w.strike(clamp(e.k === 'bass' ? min(e.m, 45) : e.m, 24, 100), clamp((e.k === 'arp' ? .30 : .5) + .55 * v), clamp(e.len || e.d || .6, .25, 6)); }
    for (const e of A.due) if (e.k === 'hit' && (e.v ?? .5) > .35) { const L = this.w.L; if (L.length) this.w.hit(L[R() * min(6, L.length) | 0], .35 + .6 * (e.v ?? .5), .5); }
    if (n !== this.name) { if (n === 'arrive' && this.name) for (const w of this.w.L) this.w.hit(w, .5 + .4 * R(), .4 + 1.6 * w.k + R()); this.name = n; } this.w.step(real);
  }
  tone(P) { const C = [0, 1, 2, 3, 4].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), y = c => c[0] * .3 + c[1] * .6 + c[2] * .1, S = C.slice().sort((a, b) => y(b) - y(a)), up = (c, k = 0) => { const m = max(...c, .04); return c.map(v => mix(v / m, 1, k)); }; return [up(S[2]), up(S[1], .15), up(S[0], .4)]; }
  draw(U, c) { const [x0, y0, x1, y1] = this.s.box, a = this.t * .06; this.w.draw(U, c, this.tone(U.uPal), [(x0 + x1) / 2 + cos(a) * (x1 - x0) * .4, (y0 + y1) / 2 + sin(a * 1.3) * (y1 - y0) * .3, .2, .8], { idle: .34 + .25 * this.lv }); }
}
void NOISE; void PI;
