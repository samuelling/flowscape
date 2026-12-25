// Little people for a scene: where on a real wall they can stand, how they get from one move into the next, and how they look when the light on them comes from somewhere.
import { HID } from './stage.js';
import { joints, SIZE, MAN_V, BODY } from './dancer.js';
const { min, max, abs, sin, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, TAU = PI * 2, mod = (a, n) => ((a % n) + n) % n;

// The tops of the wall, column by column: [height, the ledge it belongs to if it is a long one]. L: the ledges, from Ground.lines
export const BIN = 192;
export function columns(ground, L, box) {
  const [x0, , x1] = box, G = ground; for (const l of L) l.at ||= x => mix(l.y0, l.y1, clamp((x - l.x0) / (l.x1 - l.x0)));
  return Array.from({ length: BIN }, (_, i) => { const x = mix(x0, x1, (i + .5) / BIN), T = []; for (const l of L) if (x > l.x0 && x < l.x1) T.push([l.at(x), l]); for (let q = 0; q < G.n; q++) { const g = q * 8, a = min(G.G[g], G.G[g + 2]), b = max(G.G[g], G.G[g + 2]); if (x < a || x > b || G.G[g + 5] > -.6) continue; const y = mix(G.G[g + 1], G.G[g + 3], clamp((x - G.G[g]) / ((G.G[g + 2] - G.G[g]) || 1))); if (!T.some(t => abs(t[0] - y) < .02)) T.push([y, null]); } return T.sort((a, b) => a[0] - b[0]); });
}
export const colOf = (box, x) => clamp((x - box[0]) / (box[2] - box[0]) * BIN | 0, 0, BIN - 1);

// The clear stretches of every ledge, between what stands on it, and how tall somebody can be there. Where there is little room people are smaller; nobody stands in front of a thing or over the end of a ledge
export function floors(s, L, top, { most = .128, least = .046, share = .66, all = true, not = () => false } = {}) {
  const S = s.S, dep = (x, y) => { const [X, Y] = s.px(x, y); return S.surf[(clamp(Y | 0, 0, S.mh - 1) * S.mw + clamp(X | 0, 0, S.mw - 1)) * 4]; }, who = (x, y) => { const [X, Y] = s.px(x, y); return s.front.d[(clamp(Y | 0, 0, S.mh - 1) * S.mw + clamp(X | 0, 0, S.mw - 1)) * 4]; }, F = [];
  for (const l of L) {
    const W = l.x1 - l.x0, v = []; for (let i = 0; i < 11; i++) { const x = mix(l.x0, l.x1, (i + .5) / 11); let y = s.box[1] + .01; for (const [Y] of top[colOf(s.box, x)]) if (Y < l.at(x) - .035) y = max(y, Y); v.push(l.at(x) - y); } const room = v.sort((a, b) => a - b)[4], tall = clamp(min(room * share, W * .30), 0, most); if (tall < least) continue;
    for (const h of [tall, tall * .8, tall * .64, tall * .5]) {
      if (h < least) break; const D = []; for (let i = 0; i <= 60; i++) { const x = mix(l.x0, l.x1, i / 60); D.push(dep(x, l.at(x) - h * .5)); } const base = D.slice().sort((a, b) => a - b)[18], open = x => [.2, .55, .9].every(q => dep(x, l.at(x) - h * q) - base < .06 && s.lit(x, l.at(x) - h * q) && !not(x, l.at(x) - h * q)); let a = -1; const R = []; for (let i = 0; i <= 60; i++) { const x = mix(l.x0, l.x1, i / 60), k = i < 60 && open(x); if (k && a < 0) a = x; if (!k && a >= 0) { if (x - a > h * 1.1) R.push([a, x]); a = -1; } } if (!R.length) continue;
      R.sort((p, q) => q[1] - q[0] - p[1] + p[0]); for (const [r0, r1] of all ? R : R.slice(0, 1)) { const x = (r0 + r1) / 2; if (F.some(q => min(q.r1, r1) - max(q.r0, r0) > .02 && abs(q.l.at(x) - l.at(x)) < max(.05, q.h * .8))) continue; F.push({ l, h, r0, r1, w: r1 - r0, base, of: who(x, l.at(x) - .012) }); } break;
    }
  } return F.sort((a, b) => b.w * b.h - a.w * a.h);
}

// what the graphics card gets for each of them, four numbers at a time: 0-7 the joints; 8 where they stand, how tall, how deep the wall is; 9 hue, hair, skirt, what they stand before; 10 light of their own, how much of them there is; 11 where the light comes from, how much; 12 its colour, and how solid they are
export const COLS = 13;
const LIT = HID + `in vec2 q; flat in int id; uniform sampler2D uJ; uniform vec3 uPal[5],uSkin3; uniform float uK; out vec4 o; vec4 J[8]; vec4 look;` + BODY + `void main(){ for(int i=0;i<8;i++) J[i]=texelFetch(uJ,ivec2(i,id),0); vec4 a=texelFetch(uJ,ivec2(8,id),0),l=texelFetch(uJ,ivec2(10,id),0),x=texelFetch(uJ,ivec2(11,id),0),y=texelFetch(uJ,ivec2(12,id),0); look=texelFetch(uJ,ivec2(9,id),0); float K=uK*l.w*hid(gl_FragCoord.xy,vec2(a.w,look.w)); if(K<=.002) discard; float d=body(q); if(d>.10) discard; float px=uTx.y/a.z*.9,A=smoothstep(px,-px,d); vec2 e=vec2(.007,0.),g=vec2(body(q+e.xy)-d,body(q+e.yx)-d)/.007; g/=max(length(g),.2);
  vec2 s=(x.xy-a.xy)/a.z*vec2(1.,-1.)-q; s/=max(length(s),.05); float in1=max(-d,0.),edge=exp(-in1*62.),f=.5+.5*dot(g,s); vec3 hue=mix(uSkin3,lift(pal(look.x)),.30),c=hue*(.34+.50*edge)*l.x; c+=y.rgb*x.z*(edge*(.10+1.25*f*f)+.14*f*f); c*=A; c+=(hue*.10*l.x+y.rgb*x.z*.16*f)*exp(-max(d,0.)*48.)*(1.-A); o=vec4(c*K,A*K*y.w); }`;

export class Crowd {
  static early = [LIT, MAN_V];
  constructor(s, most) { this.s = s; this.most = most; this.tex = s.G.tex({ w: COLS, h: most, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.D = new Float32Array(COLS * most * 4); this.n = 0; }
  free() { this.s.G.free(this.tex); }
  static person(o = {}) { const R = Math.random; return { x: 0, H: .1, al: 0, on: 1, hue: R(), hair: [0, 0, 1, 2, 3, 4, 5, 5][R() * 8 | 0], skirt: R() < .35 ? 1 : 0, sd: R(), lag: (R() - .5) * .06, amp: mix(.75, 1.15, R()), side: R() < .5 ? 0 : 1, Q: new Float32Array(SIZE), first: true, ...o }; }
  begin() { this.n = 0; }
  // one of them, this frame. P: how the move says they stand (22 numbers), x and y: the ground under their feet, light: [x, y, how much, r, g, b], self: how much they shine by themselves, quick: how fast they get into a new position
  put(q, P, x, y, { light, self = .7, solid = .96, quick = 14, dt = 1 / 60, base = 0, of = 0 } = {}) {
    if (this.n >= this.most || q.al < .008) return null; const r = q.first ? 1 : min(1, dt * quick); for (let c = 0; c < SIZE; c++) { if (c === 6) q.Q[6] = q.first ? P[6] : q.Q[6] + (mod(P[6] - q.Q[6] + PI, TAU) - PI) * min(1, dt * quick * 1.6); else q.Q[c] += (P[c] - q.Q[c]) * r; } q.first = false;
    const D = this.D, o = this.n++ * COLS * 4; joints(q.Q, D, o); D.set([x, y, q.H, base], o + 32); D.set([q.hue, q.hair, q.skirt, of], o + 36); D.set([self, 0, q.sd, q.al], o + 40); const L = light || [x, y - 1, 0, 1, 1, 1]; D.set([L[0], L[1], L[2], 0], o + 44); D.set([L[3], L[4], L[5], solid], o + 48);
    return { hand: [x + D[o + 10] * q.H, y - D[o + 11] * q.H], other: [x + D[o + 16] * q.H, y - D[o + 17] * q.H], head: [x + D[o + 4] * q.H, y - D[o + 5] * q.H], hip: [x + D[o] * q.H, y - D[o + 1] * q.H], o };
  }
  draw(U, c, skin = [.8, .9, 1]) { if (!this.n) return; const { G, g } = this.s; g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, COLS, this.most, g.RGBA, g.FLOAT, this.D); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); G.bind(this.s.prog('lit', LIT, MAN_V), c, c.w, c.h, { ...U, uJ: this.tex, uFront: this.s.front.tex, uSkin3: skin }); g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.n); g.blendFunc(g.ONE, g.ONE); }
}
// standing about, talking, with a glass in one hand
export const STAND = (f, side = 1, sd = 0) => { const w = sin(f * .9 + sd * 9), v = sin(f * .53 + sd * 20); return [.018 * w, .487, 0, -.02, .02 * w, .06 * v, 1.0 * side + .12 * v, .05 * w, -.10 + .05 * v, .058, 0, .02, -.050, 0, -.015, .11, -.10 + .05 * max(0, sin(f * .37 + sd * 13)) ** 6 * 2.4, .16, -.10, -.235, .04, 0]; };
