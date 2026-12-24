// A tide pool in the evening, on a real wall. The light of the surface comes down in moving nets and stops at the real shelves, so that it is dark under them; whoever lives there brings a light along.
// All that glows is drawn into a picture of its own first; blurred, the same picture is the light it throws on the relief.
import { ROOM, NOISE } from '../js/show/stage.js';
import { LAY } from '../js/lay.js';
import { Brush, clamp, hyp, R as rand, mix } from '../kessler/brush.js';
import { Zoo } from './zoo.js';
import { K } from './ribbon.js';
import { through } from './fish.js';
import { BOOK, NAMES, CREW } from './book.js';
import { yOn, SLAB, N, dice } from './sea.js';
const { sin, cos, PI, min, max, abs, sqrt, exp, floor, ceil, sign, atan2 } = Math, TAU = PI * 2, SEA = 220, CELL = 128;
const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2); export const INK = Object.fromEntries(NAMES.map(k => [k, rgb(BOOK[k].ink)]));
const WALL = ROOM + NOISE + LAY + `uniform sampler2D uImg,uSea,uMap; uniform float uPhoto,uLevel,uDeep,uDay; out vec4 o;
vec3 G(vec2 u){ return textureLod(uImg,u,3.).rgb*.24+textureLod(uImg,u,4.).rgb*.36+textureLod(uImg,u,5.).rgb*.50+textureLod(uImg,u,6.).rgb*.50+textureLod(uImg,u,7.).rgb*.40; }
// light that a moving surface gathers: where its waves bend it together the net is bright
const vec3 WV[7]=vec3[7](vec3(61.,23.,1.15),vec3(-49.,52.,1.35),vec3(17.,-79.,1.62),vec3(83.,-31.,1.76),vec3(-88.,-37.,1.9),vec3(33.,97.,2.1),vec3(-14.,-58.,1.));
vec2 bend(vec2 p,out vec3 h){ vec2 g=vec2(0); h=vec3(0); for(int i=0;i<7;i++){ vec2 k=WV[i].xy; float a=dot(k,p)+WV[i].z*uT*.8+float(i)*1.7,q=.37/dot(k,k),s=sin(a)*q,c=cos(a)*q; g+=k*c; h-=vec3(k.x*k.x,k.x*k.y,k.y*k.y)*s; } return g; }
vec3 net(vec2 p){ p+=.012*vec2(sin(p.y*31.+uT*.31),sin(p.x*27.-uT*.27)); vec3 h; vec2 g=bend(p,h); g=bend(p-g,h); bend(p-g,h); vec3 D=vec3(.95,1.,1.05),d=abs((1.+D*h.x)*(1.+D*h.z)-D*D*h.y*h.y); return min(vec3(2.6),.17/(d+.065)); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec3 n=facing(u,k,1.7),N=vec3(dot(n,uA[k]),dot(n,uC[k]),dot(n,uN[k])); Lie g=lie(u); vec3 sk=pow(texture(uSkin,u).rgb,vec3(2.2)); sk/=max(.12,max(sk.r,max(sk.g,sk.b))*.8+.10); vec3 al=mix(vec3(.82),sk,.22+.5*uPhoto);
  float edge=g.str*exp(-g.d*g.d*1.6e5),h=texture(uSurf,u).r; vec4 M=texture(uMap,u),S=texture(uSea,vec2(u.x,.5)); float y=p.y-(uLevel+S.r),in_=smoothstep(-.0012,.0012,y),deep=clamp(y/.85,0.,1.),up=max(0.,-N.y),lit=M.r; vec3 c=vec3(0);
  // under water
  if(in_>0.){ vec2 q=vec2(p.x+h*.10,p.y*.70-h*.22); vec3 w=net(q); float fall=exp(-y*1.9); vec3 tint=mix(vec3(.10,.66,.80),vec3(.03,.18,.66),smoothstep(0.,.62,deep)); float face=.42+1.9*up+.30*max(0.,dot(N,normalize(vec3(-.5,-.5,.5))));
    vec3 sea=al*tint*(w*w*.085+w*.10)*lit*fall*face+tint*edge*(.045+lit*(.05+.26*w)*(.35+.65*fall)); sea+=al*tint*(.0025+.007*fall*lit);
    float ray=vn(vec3((p.x+p.y*.20)*13.,uT*.16,1.))*vn(vec3((p.x-p.y*.13)*29.,uT*.23,7.)); sea+=mix(vec3(.10,.62,.86),vec3(.04,.22,.72),deep)*pow(ray,1.7)*lit*exp(-y*3.2)*.13; sea+=vec3(.16,.62,.78)*(exp(-y*95.)*.10+exp(-y*20.)*.030*(.4+.6*w.g))*smoothstep(-.002,.006,M.g); c+=sea*in_*uDay; }
  // above it: the night, and what has just come out of the water still shines
  if(in_<1.){ float wet=exp(y*7.),hi=pow(max(0.,dot(N,normalize(vec3(-.35,-.72,.55)))),14.); vec3 air=al*vec3(.09,.13,.30)*(.010+.030*max(0.,dot(N,normalize(vec3(-.4,-.8,.4)))))+vec3(.20,.34,.62)*edge*(.05+.20*wet*(.6+.4*vn(vec3(p*60.,uT*.6))))+vec3(.35,.55,.85)*hi*wet*.05; c+=air*(1.-in_); }
  // the line itself. It climbs a little on whatever stands in it
  { float t=abs(y),near=exp(-max(0.,M.g)*70.),o_=smoothstep(-.003,.003,M.g); vec3 sh=mix(vec3(.30,.80,.95),vec3(.85,1.,1.),clamp(abs(S.g)*9.,0.,1.)); c+=sh*o_*uDay*(exp(-t*t*3.2e5)*(.42+.5*clamp(abs(S.g)*7.,0.,1.)+.35*near)+exp(-t*150.)*.075); }
  // whatever glows lights the wall round it
  vec4 me=textureLod(uImg,u,0.); vec3 b=G(u); b/=1.+.5*max(b.r,max(b.g,b.b)); vec3 W=vec3(1.); vec2 e=vec2(.022/uAsp,.022),t=vec2(dot(G(u+vec2(e.x,0))-G(u-vec2(e.x,0)),W),dot(G(u+vec2(0,e.y))-G(u-vec2(0,e.y)),W)); float l0=dot(b,W); t/=length(t)+.003+.10*l0; float s=max(0.,dot(N,normalize(vec3(t*1.25,.50)))); c+=al*b*(s*s*.80+.05)*1.25+b*edge*1.2;
  c=c*(1.-me.a)+me.rgb; o=vec4(c*uK,1); }`;
const ICON = `uniform sampler2D uSrc; uniform vec2 uTx; out vec4 o; void main(){ vec4 t=texture(uSrc,gl_FragCoord.xy*uTx); o=vec4(t.rgb,t.a); }`;

export class View extends Brush {
  static early = [...Brush.early, ...Zoo.early, [WALL]];
  constructor(stage, game) {
    super(stage, game, game.st.swim); const { G } = stage; Object.assign(this.P, G.lowtide ||= { wall: G.prog(WALL) }); this.Z = new Zoo(stage); this.max = 700; this.d = 0; this.bub = []; this.plank = []; this.rnd = dice(5); this.st = game.st; this.note = null; this.day = 0; this.warm = new Map();
    this.sea = G.tex({ w: SEA, h: 1, ifmt: 'RGBA16F' }); this.seaD = new Float32Array(SEA * 4); { const s = this.st, w = s.w, h = s.h, D = new Float32Array(w * h * 4), T = s.thing; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; D[k] = s.light.F[j * w + i]; D[k + 1] = T.at(((i + .5) / w - .5) * s.asp, (j + .5) / h - .5); D[k + 3] = 1; } this.map = G.tex({ w, h, ifmt: 'RGBA16F', data: D }); }
    this.plant(); this.icons(); for (let i = 0; i < 130; i++) this.plank.push({ x: rand(this.st.x0, this.st.x1), y: rand(this.st.high, this.st.deep), s: Math.random(), vx: 0, vy: 0 });
    this.room = { title: game.A.box(4.6, 0, -.14, { pull: .10, most: .28, gap: .004 }) || { x: 0, y: -.14, w: .8, h: .17 } };
  }
  free() { const { G } = this.s; for (const x of [this.img, this.sea, this.map, this.atlas]) G.free(x); this.Z.free(); super.free(); } resize() { this.s.G.free(this.img); this.img = null; }
  get W() { return this.game.W; }

  // ---- what grows here: blades of weed on real ledges, on real things and on the ground, and a few anemones
  plant() {
    const { st, rnd } = this, W = this.weed = [], ok = (x, y, l) => st.swim.at(x, y - l * .5) > .010 && st.swim.at(x, y - l) > .008 && y > st.high + .03, tuft = (x, y, c, big = 1) => { const n = 3 + floor(rnd() * 4), h = rnd(); for (let i = 0; i < n; i++) { const X = x + (rnd() - .5) * .022, l = mix_(.030, .085, rnd() ** 1.4) * big * (rnd() < .12 ? 1.5 : 1); if (ok(X, y, l)) W.push({ x: X, y, l, w: mix_(.0026, .0050, rnd()) * (l > .05 ? 1.2 : 1), a: (X - x) * 16 + (rnd() - .5) * .3, s: rnd(), c: c === undefined ? h : c, hot: 0, push: 0 }); } };
    for (const l of st.L) { const n = max(1, round_(l.len / .060)); for (let i = 0; i < n; i++) if (rnd() < .70) { const x = mix_(l.x0 + .012, l.x1 - .012, (i + rnd()) / n); tuft(x, yOn(l.P, x) + .001); } } for (let x = st.x0 + .02; x < st.x1; x += .035 + rnd() * .05) if (rnd() < .85) tuft(x, st.floorAt(x) - .004, undefined, 1.7);
    for (const T of st.R.things) for (let t = 0; t < 3; t++) { const x = T.x + (rnd() - .5) * T.w * .7; let y = T.y - T.h * .6; while (y < T.y && st.thing.at(x, y) > .001) y += .004; if (y < T.y - T.h * .15) tuft(x, y + .003, undefined, .8); } if (W.length > 170) { for (let i = W.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [W[i], W[j]] = [W[j], W[i]]; } W.length = 170; }
    this.anem = []; const S = []; for (const l of st.L) for (const x of [l.x0 + .016, l.x1 - .016, (l.x0 + l.x1) / 2]) S.push([x, yOn(l.P, x)]); for (let t = 0; t < 6; t++) { const x = mix_(st.x0 + .04, st.x1 - .04, rnd()); S.push([x, st.floorAt(x) - .004]); } for (let t = 0; t < 60 && this.anem.length < 6; t++) { const [x, y] = S[floor(rnd() * S.length)]; if (ok(x, y, .05) && !this.anem.some(a => hyp(a.x - x, a.y - y) < .22)) this.anem.push({ x, y, r: mix_(.020, .032, rnd()), s: rnd(), open: 1 }); }
  }
  // every kind once, small, as a shape: they are the shadows on the lanterns
  icons() {
    const { G, g } = this.s, w = CELL * 4, h = CELL * 3; this.atlas = G.target({ w, h, ifmt: 'RGBA8' }); const T = G.target({ w, h, ifmt: 'RGBA16F' }), Z = this.Z, asp = w / h; Z.begin(); Z.page();
    g.bindFramebuffer(g.FRAMEBUFFER, T.f); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); Z.draw({ uAsp: asp, uTx: [1 / w, 1 / h], uT: 1 }, T); this.s.plain(); G.draw(G.lowicon ||= G.prog(ICON), this.atlas, w, h, { uSrc: T, uTx: [1 / w, 1 / h] }); G.free(T); g.bindTexture(g.TEXTURE_2D, this.atlas.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  }

  on(e) {
    const ink = e.b ? CREW[max(0, e.b.slot) % 6][1] : [.6, .85, 1], W = this.W; switch (e.k) {
      case 'splash': this.spray(e.x, e.y, 16, [.6, .9, 1], .22 + e.v * .12, { life: .6, r: .0018, dir: -PI / 2, wide: 1.6, drag: 1 }); for (let i = 0; i < 9; i++) this.bubble(e.x + rand(-.008, .008), e.y + .01 + i * .006, rand(.0014, .0036)); this.lamp(e.x, e.y, ink, .5, .4, .06); break;
      case 'touch': for (let i = 0; i < 7; i++) this.dust({ x: e.x, y: e.y + .004, vx: rand(-.05, .05), vy: rand(-.05, -.01), life: rand(.5, 1.2), r: .0016, c: [.35, .55, .65], drag: 3, st: .01, hop: 0 }); break;
      case 'nibble': this.spray(e.x, e.y, 5, ink, .07, { life: .5, r: .0015 }); this.bubble(e.x, e.y, .0022); break; case 'bite': this.lamp(e.x, e.y, ink, 1.2, .5, .09); this.spray(e.x, e.y, 14, ink, .14, { life: .6, r: .0018 }); break;
      case 'hook': this.lamp(e.x, e.y, INK[e.c.kind], 1.0, .6, .09); this.spray(e.x, e.y, 26, INK[e.c.kind], .22, { life: .8, r: .0020 }); break; case 'run': for (let i = 0; i < 6; i++) this.bubble(e.x + rand(-.01, .01), e.y, rand(.0015, .003)); break;
      case 'slip': this.spray(e.x, e.y, 10, [1, .5, .4], .12, { life: .5, r: .0017 }); break; case 'miss': case 'away': case 'early': this.ink(e.x, e.y, e.c?.kind === 'octopus' || e.c?.kind === 'cuttle'); break;
      case 'help': this.lamp(e.x, e.y, ink, 1.4, .6, .10); break; case 'jig': this.bubble(e.x, e.y, .002); break;
      case 'catch': { const c = INK[e.kind]; this.lamp(e.x, e.y, c, 1.5, .9, .13); this.spray(e.x, e.y, 40, c, .30, { life: 1.1, r: .0022, dir: -PI / 2, wide: 2.4, drag: 1.2 }); this.spray(e.x, e.y, 20, [.6, .9, 1], .26, { life: .7, r: .0017, dir: -PI / 2, wide: 1.4, drag: 1 }); this.note = { t: 0, kind: e.kind, cm: e.cm, fresh: e.fresh, x: clamp(e.x, this.st.x0 + .16, this.st.x1 - .16), y: 0, c }; break; }
      case 'hung': this.lamp(e.x, e.y, INK[e.kind], .9, .7, .09); break; case 'begin': this.note = null; break;
    } void W;
  }
  bubble(x, y, r) { if (this.bub.length < 60) this.bub.push({ x, y, r, s: Math.random() * 9, t: 0 }); }
  ink(x, y, dark) { for (let i = 0; i < 12; i++) this.dust({ x, y, vx: rand(-.09, .09), vy: rand(-.07, .05), life: rand(.6, 1.6), r: rand(.002, .004), c: dark ? [.10, .06, .22] : [.30, .60, .70], drag: 3.5, st: .004, hop: 0 }); }
  step(st, dt, M) {
    const g = this.game; g.step(dt, M); const ev = g.take(); for (const e of ev) this.on(e); g.heard(ev); const d = g.paused ? 0 : min(dt, .05), W = g.W; this.d = d; this.t += d; this.age(d); if (this.note && (this.note.t += d) > 3.4) this.note = null; this.day += ((W.state === 'board' ? .35 : 1) - this.day) * min(1, d * 1.2);
    // plankton goes with the water, and round whoever comes through
    for (const q of this.plank) { const [fx, fy] = W.flow(q.x, q.y); q.vx += (fx * .9 - q.vx) * min(1, d * 1.5); q.vy += (fy + .0015 - q.vy) * min(1, d * 1.5); q.x += q.vx * d; q.y += q.vy * d; const s = this.A.at(q.x, q.y); if (s < .004) { const [nx, ny] = this.A.normal(q.x, q.y); q.x += nx * d * .05; q.y += ny * d * .05; } if (q.x < this.st.x0 || q.x > this.st.x1 || q.y > this.st.deep + .02 || q.y < W.level + .006) { q.x = rand(this.st.x0, this.st.x1); q.y = rand(W.level + .01, max(W.level + .02, this.st.deep)); q.vx = q.vy = 0; } }
    for (const c of W.C) if (c.v > .03 || c.st === 'hook') for (const q of this.plank) { const dx = q.x - c.x, dy = q.y - c.y, r = min(c.S * .55, .10) + .01; if (abs(dx) < r && abs(dy) < r && dx * dx + dy * dy < r * r) { q.vx = clamp(q.vx + (c.vx * .8 + dx * .8) * d * 6, -.12, .12); q.vy = clamp(q.vy + (c.vy * .8 + dy * .8) * d * 6, -.12, .12); q.hot = 1; } } for (const q of this.plank) q.hot = max(0, (q.hot || 0) - d * .9);
    for (const b of this.bub) { b.t += d; const [fx] = W.flow(b.x, b.y); b.y -= (.05 + b.r * 14) * d; b.x += (fx + .018 * sin(b.t * 7 + b.s)) * d; const s = this.A.at(b.x, b.y); if (s < .003) { const [nx, ny] = this.A.normal(b.x, b.y); b.x += nx * (.003 - s) + (abs(ny) > .8 ? (b.s > 4.5 ? .03 : -.03) * d : 0); b.y += ny * (.003 - s); } } this.bub = this.bub.filter(b => b.y > W.surf(b.x) + .001 && b.t < 14);
    if (this.anem.length && Math.random() < d * .7) { const a = this.anem[floor(Math.random() * this.anem.length)]; if (a.y - a.r > W.level) this.bubble(a.x, a.y - a.r * .8, rand(.0012, .003)); } for (const c of W.C) if (c.k > .8 && Math.random() < d * .10) { const m = W.mouth(c); this.bubble(m[0], m[1], rand(.001, .0024)); }
    // weed leans away from whoever swims by, and lights up
    const near = [...W.C.map(c => [c.x, c.y, c.S * .30 + .012, c.vx]), ...W.B.filter(b => b.st !== 'in').map(b => [b.L.x, b.L.y, .022, b.L.vx])]; for (const w of this.weed) { let p = 0, h = 0; for (const [x, y, r, vx] of near) { const dx = w.x - x, dy = w.y - w.l * .6 - y; if (abs(dx) < r + w.l * .3 && abs(dy) < r + w.l * .5) { const k = 1 - abs(dx) / (r + w.l * .3); p += (sign(dx) || 1) * k * .8 + clamp(vx * 6, -.5, .5); h = max(h, k); } } w.push += (clamp(p, -1.3, 1.3) - w.push) * min(1, d * 5); w.hot += (h - w.hot) * min(1, d * (h > w.hot ? 6 : 1.1)); }
    for (const a of this.anem) { let h = 0; for (const [x, y, r] of near) if (hyp(x - a.x, y - a.y + a.r * .5) < r + a.r * .9) h = 1; a.open += ((h || a.y - a.r * .6 < W.level ? .25 : 1) - a.open) * min(1, d * (h ? 5 : .8)); }
    // what has just come out of the water drips
    if (W.state === 'tide' || W.state === 'out') for (const l of this.st.L) { const out = W.level - l.y; if (out > .004 && out < .16 && Math.random() < d * l.len * 26 * exp(-out * 22)) { const x = rand(l.x0, l.x1); this.dust({ x, y: yOn(l.P, x) + SLAB + .003, vx: 0, vy: .02, life: 1.1, r: .0015, c: [.45, .80, 1], drag: .2, st: .035, hop: 0, fall: 1 }); } } for (const q of this.Q) if (q.fall) { q.vy += 1.1 * d; if (W.wet(q.x, q.y)) { W.poke(q.x, .06, .006); q.a = q.life; } } else if (W.wet(q.x, q.y)) { q.vx *= 1 - 2 * d; q.vy *= 1 - 2 * d; } else q.vy += .9 * d;
  }

  draw(U, c) {
    this.nl = 0; this.dark = []; const { s, t, Z } = this, { G, g } = s, game = this.game, W = game.W, st = this.st; if (!this.img || this.img.w !== c.w || this.img.h !== c.h) { G.free(this.img); this.img = G.target({ w: c.w, h: c.h, ifmt: 'RGBA16F' }); g.bindTexture(g.TEXTURE_2D, this.img.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); } const I = this.img, B = { ...U, uT: t };
    { const D = this.seaD; for (let i = 0; i < SEA; i++) { const x = ((i + .5) / SEA - .5) * st.asp; D[i * 4] = W.swell(x) + W.h[i]; D[i * 4 + 1] = W.v[i]; D[i * 4 + 3] = 1; } g.bindTexture(g.TEXTURE_2D, this.sea.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, SEA, 1, g.RGBA, g.FLOAT, D); }
    g.bindFramebuffer(g.FRAMEBUFFER, I.f); g.viewport(0, 0, I.w, I.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); Z.begin(); const R = Z.R, part = (kind, x, y, z, a, f, A, C, p = 0, q = 0, k = 1, seed = 0) => Z.pen.quads.push([kind, x, y, z, a, A, C, p, q, k, f, R.n, seed]);
    // ledges that are only light, where the wall has none
    for (const l of st.L) if (!l.real) { const P = Array.from({ length: 16 }, (_, i) => { const u = i / 15, x = mix_(l.x0, l.x1, u); return [x, yOn(l.P, x) + SLAB * .7, SLAB * .85 * (.35 + .65 * min(1, Math.min(u, 1 - u) * 7)) * (1 + .25 * sin(u * 23 + l.i))]; }); R.put(K.arm, P, { a: [.20, .26, .44], b: [.35, .75, .85], glow: .5, m: .016, seed: l.i * .13 }); }
    // doors, weed, anemones
    for (const e of W.C) if (e.kind === 'eel' && !e.gone_) part(9, e.home.x, e.home.y + .004, .022, 0, e.home.e, [.10, .16, .24], INK.eel, 0, 0, min(1, e.k * 2), e.seed);
    for (const w of this.weed) { const dry = clamp((W.level - w.y + .05) / .05), n = 9, P = [], sw = .26 * sin(t * .8 + w.x * 9 + w.s * 3) + .12 * sin(t * 1.7 + w.s * 20); let x = w.x, y = w.y, a = -PI / 2 + w.a * .5; const l = w.l * (1 - .25 * dry) / (n - 1), side = w.s < .5 ? -1 : 1; for (let i = 0; i < n; i++) { const u = i / (n - 1); P.push([x, y, w.w * (.55 + 1.3 * u * (1 - u * .95)) * (u > .98 ? .35 : 1)]); const b = a + (1 - dry) * u * (sw + w.push * 1.4) + dry * side * min(PI * .98, u * 7); x += cos(b) * l; y += sin(b) * l; } const h = w.c; R.put(K.blade, P, { a: [mix_(.05, .34, h), mix_(.34, .22, h), mix_(.26, .10, h)], b: h < .5 ? [.20, 1, .72] : [1, .55, .20], glow: (.16 + 1.5 * w.hot) * (1 - .8 * dry), seed: w.s, k: 1 - .35 * dry }); }
    for (const a of this.anem) part(8, a.x, a.y - a.r * .42, a.r * 1.5, .12 * sin(t * .7 + a.s * 9), 1, a.s < .5 ? [.60, .16, .85] : [.95, .26, .40], a.s < .5 ? [.45, .95, 1] : [1, .80, .45], a.open, 0, 1, a.s);
    // everybody who lives here, the deeper ones first
    const C = [...W.C].sort((a, b) => (a.st === 'hook') - (b.st === 'hook') || b.S - a.S); for (const e of C) if (e.k > .01) Z.animal(e, t + e.seed * 7);
    // lines, lures, boats
    for (const b of W.B) { const ink = CREW[max(0, b.slot) % 6][1], P = b.P, k = b.in * (b.slot < 0 ? .7 : 1), L = b.L, Q = []; const tip = b.tip, hand = [b.x + b.s * .026, b.y - .026], m = b.bend; Q.length = 0; for (let i = 0; i < 9; i++) { const u = i / 8, bx = mix_(hand[0], tip[0], u), by = mix_(hand[1], tip[1], u) - sin(u * PI) * .010 * m - u * (1 - u) * .010; Q.push([bx, by, .0019 * (1 - .75 * u) + .0004]); } R.put(K.arm, Q, { a: [.55, .40, .26], b: ink, glow: .2, m: .004, k });
      const F = []; const T = b.st === 'fight' ? b.T : 0; for (let i = 0; i < N; i++) F.push([P[i * 4], P[i * 4 + 1] + (T > .5 ? sin(t * 90 + i * 2) * .0008 * T : 0), .00105 + .0006 * T]); if (F.length > 19) { const A = F.slice(0, 12), Z_ = F.slice(11); for (const X of [A, Z_]) R.put(K.line, through(X, 20), { a: mix(mix(ink, [.8, .95, 1], .5), [1, .35, .25], T * T), glow: .15 + .9 * T, k: k * .75 }); }
      if (b.st !== 'fight') part(3, L.x, L.y, .014, 0, 1, ink, [1, 1, 1], b.st === 'bite' ? 1 : b.nib || 0, 0, k, b.slot * .17); }
    for (const b of W.B) { const ink = CREW[max(0, b.slot) % 6][1]; part(4, b.x, b.y - .024, .082, b.a, abs(b.s) < .08 ? .08 : b.s, ink, [.30, .20, .13], b.bend, 0, b.in * (b.slot < 0 ? .75 : 1), max(0, b.slot) * .13 + .1); }
    // lanterns, each on its cord
    for (const q of W.K) { const s_ = q.spot, r = q.r, al = q.go > 0 ? clamp(1.6 - q.go * .16) * clamp(q.t * 4) : clamp(q.t * 3); if (s_ && !q.move) R.put(K.line, [[s_.x, s_.y, .0006], [q.x, q.y - r, .0006]], { a: [.30, .26, .22], glow: .1, k: .8 }); part(5, q.x, q.y, r * 1.45, s_ && !q.move ? -q.a : .15 * sin(q.t * 3), 1, INK[q.kind], [NAMES.indexOf(q.kind), 0, 0], t * .22 + q.seed * 6.28, 0, al, q.seed); }
    for (const b of this.bub) part(6, b.x, b.y, b.r * 1.5, 0, 1, [.5, .85, 1], [1, 1, 1], 0, 0, .8, b.s);
    Z.draw({ ...B, uAtlas: this.atlas }, I); s.add();
    // small lights
    { const L = this.D; let n = 0; const add = (x, y, sx, sy, k, a, r) => { if (n * 8 + 8 > L.length) return; const j = n++ * 8; L[j] = x; L[j + 1] = y; L[j + 2] = sx; L[j + 3] = sy; L[j + 4] = k[0] * a; L[j + 5] = k[1] * a; L[j + 6] = k[2] * a; L[j + 7] = min(.99, r * 10); }; for (const [x, y, r, col, k] of Z.pen.dots) add(x, y, 0, 0, col, k, r); for (const b of W.B) { const ink = CREW[max(0, b.slot) % 6][1], k = b.in * (b.slot < 0 ? .6 : 1), p = .75 + .25 * sin(t * 3 + b.slot); if (b.st !== 'fight') { add(b.L.x, b.L.y, 0, 0, ink, k * .30 * p * (1 + (b.nib || 0)), .030); add(b.L.x, b.L.y, 0, 0, [1, 1, 1], k * .35, .004); } }
      for (const q of this.plank) { const w = .5 + .5 * sin(t * (1 + q.s * 2) + q.s * 40), l = st.light.at(q.x, q.y); add(q.x, q.y, q.vx * .012, q.vy * .012, [.45, .95, 1], (.05 + .30 * w * w * (.3 + .7 * l)) * (1 + 5 * (q.hot || 0)) * this.day, .0013 + .0012 * q.s + .0008 * (q.hot || 0)); } { const f = 1 - this.day; for (const q of W.K) { const k = clamp(q.t * 2) * (q.go > 0 ? clamp(1.6 - q.go * .16) : 1); add(q.x, q.y, 0, 0, mix(INK[q.kind], [1, .70, .36], .35), k * (.10 + .24 * f), .085); } } for (const l of this.lamps) add(l.x, l.y, 0, 0, l.c, l.k * (1 - l.a / l.life) ** 2, l.z); for (const q of this.Q) { const e = 1 - q.a / q.life; add(q.x, q.y, q.vx * q.st, q.vy * q.st, q.c, e * 1.1, q.r); } g.colorMask(true, true, true, false); s.sparks(L, n, I, U); g.colorMask(true, true, true, true); }
    s.plain(); g.bindTexture(g.TEXTURE_2D, I.t); g.generateMipmap(g.TEXTURE_2D);
    G.draw(this.P.wall, c, c.w, c.h, { ...U, ...s.e.lie(), uT: t, uImg: I, uSea: this.sea, uMap: this.map, uPhoto: game.photo ? 1 : 0, uLevel: W.level, uDeep: st.deep, uDay: this.day }); s.plain(); this.words(); game.paint(this, U, c); this.flush(U, c);
  }

  // ---- what is written on the wall
  words() {
    const g0 = this.game, W = g0.W, b = this.room.title, z = b.h * .40, white = [.86, .95, 1], fit = (t, size, most = b.w) => min(size, most / (t.length * 5.7) * 6), line = (t, y, size, col, k = 1, on = 1, x = b.x, most = b.w, dim = .62) => { const q = fit(t, size, most); this.shade(x, y, min(most * 1.05, t.length * q * .95 + .04), q * 1.9, dim * min(1, k), .025); this.text(t, x, y, q, col, k * (q > .05 ? .95 : .85), on, max(.0011, q * .040)); return q; }, S = W.state, st = W.st_;
    if (g0.paused) return line('Paused', b.y, z, white); if (S === 'lobby') { line('Low Tide', b.y - b.h * .10, min(.085, z * 1.25), [.50, .92, 1], 1, clamp(this.t * .7), b.x, b.w, .30); line(g0.word, b.y + b.h * .42, min(.021, z * .30), white, .8); return; }
    const say = this.say_ || (this.say_ = { x: b.x, y: b.y }); if (S === 'rise') return line(`Evening ${W.n}`, say.y, .040, [.62, .95, 1], clamp(3 - st), clamp(st * 1.2), say.x, .6); if (S === 'tide' && st < 3.4) line('The tide goes out', say.y, .032, white, clamp(3.4 - st), clamp(st * 1.1), say.x, .7);
    if (S === 'tide' && this.keep_ !== undefined) { const a = this.t - this.keep_; if (a < 4.2) line('The Tidekeeper', say.y, .046, [1, .42, .40], clamp(4.2 - a), clamp(a * .8), say.x, .9); }
    const tip = g0.tip; if (tip && !(this.note?.t < 3)) line(tip, b.y + b.h * .30, .0150, white, .62);
    const n = this.note; if (n) { const top = this.st.box[1], y = (W.level - .158 > top + .012 ? W.level - .152 : W.level + .055) - .008 * clamp(n.t), k = clamp((3.4 - n.t) * 2) * clamp(n.t * 5), col = n.c.map(v => v * .7 + .35); line(BOOK[n.kind].name, y, .0225, col, k, clamp(n.t * 2.4), n.x, .34); this.text(n.fresh ? `${n.cm} cm. Never seen before` : `${n.cm} cm`, n.x, y + .023, .0105, white, .8 * k, clamp(n.t * 2 - .5), .0011); }
    if (S === 'board' || (S === 'out' && st > 5.5)) { const left = 1 - .999 * clamp((st - 16) / 3), on = S === 'board' ? clamp(st * 1.2) : 0, L = g0.table, B = this.board_ ||= this.box_(.32, .10 + .036 * L.length); if (on <= 0) return; line(`${W.light} ${W.light === 1 ? 'light' : 'lights'} on your wall`, B.y - .030 - .018 * L.length, .034, [.75, .97, 1], 1.05 * left, on, B.x, .66); if (left < .01) return; L.forEach((q, i) => { const e = clamp((st - .7 - i * .15) * 2.4); if (e <= 0) return; const y = B.y + .020 + (i - (L.length - 1) / 2) * .036, c = CREW[q.slot % 6][1].map(v => v * .7 + .32); this.shade(B.x, y, .40, .034, .6 * e * left, .02); this.text(q.name, B.x - .10, y, .0155, c, .95 * e * left, e, .0013); this.text(`${q.n} caught`, B.x + .040, y, .0125, white, .75 * e * left, e, .0012); this.text(String(q.light), B.x + .150, y, .0165, c, e * left, e, .0014); }); if (st > 3) { const y = B.y + .060 + .018 * L.length; line(`${W.kept.size} of 12 kinds seen here`, y, .0125, white, .7 * left, clamp(st - 3), B.x, .5); line('Press for another evening', y + .030, .0135, white, (.5 + .2 * sin(this.t * 3)) * left, 1, B.x, .5); } } else this.board_ = null;
  }
  box_(w, h) { const A = this.game.A, b = A.box(w / h, 0, 0, { pull: .06, most: w * 2, gap: .01 }) || { x: 0, y: 0 }; const { x0, x1 } = this.st; return { x: clamp(b.x, x0 + w + .02, max(x0 + w + .02, x1 - w - .02)), y: clamp(b.y, -.26, .26) }; }
}
const mix_ = (a, b, t) => a + (b - a) * t, round_ = Math.round; void ceil; void sqrt; void atan2; void TAU;
