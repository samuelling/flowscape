// What every game on the wall draws with: strokes of light and letters made of them, shade, pictures, sparks, lamps, and a skin over the wall that passes every knock on.
import { ROOM } from '../js/show/stage.js';
import { write } from './letters.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hyp = Math.hypot, R = (a, b) => a + Math.random() * (b - a), TAU = 6.283185, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const WAVE = `uniform sampler2D uPrev,uSdf; uniform vec2 uTx; uniform float uAsp,uDamp; uniform vec4 uHit[8]; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy*uTx,a=texture(uPrev,u).rg; if(texture(uSdf,u).r<0.){ o=vec4(0); return; } float L=0.; for(int i=0;i<4;i++){ vec2 v=u+uTx*(i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.)); L+=(texture(uSdf,v).r<0.?a.r:texture(uPrev,v).r)-a.r; }
  a.g=(a.g+L*.25)*uDamp; a.r=(a.r+a.g)*.988; vec2 p=(u-.5)*vec2(uAsp,1.); for(int i=0;i<8;i++) if(uHit[i].z>0.){ float r=length(p-uHit[i].xy)/uHit[i].z; a.g+=uHit[i].w*exp(-r*r*3.); } o=vec4(clamp(a,-3.,3.),0,1); }`;
export const QUAD = ROOM + `uniform sampler2D uDat; uniform float uBig; out vec2 q; flat out vec4 A,B,C,D,E; void main(){ int i=gl_VertexID/6,v=gl_VertexID%6; ivec2 t=ivec2((i%64)*5,i/64); A=texelFetch(uDat,t,0); B=texelFetch(uDat,t+ivec2(1,0),0); C=texelFetch(uDat,t+ivec2(2,0),0); D=texelFetch(uDat,t+ivec2(3,0),0); E=texelFetch(uDat,t+ivec2(4,0),0); q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.)*uBig; vec2 p=A.xy+q*A.z; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const LINES = ROOM + `uniform sampler2D uSeg; out vec2 q; flat out vec4 c; flat out float L; void main(){ int i=gl_VertexID/6,v=gl_VertexID%6; ivec2 t=ivec2(i%256*2,i/256); vec4 a=texelFetch(uSeg,t,0); c=texelFetch(uSeg,t+ivec2(1,0),0); vec2 d=a.zw-a.xy; L=length(d); d=L>1e-6?d/L:vec2(1,0); float r=c.w*9.; vec2 e=vec2(v==1||v==2||v==4?1.:0.,v==2||v==4||v==5?1.:-1.); q=vec2(e.x*(L+2.*r)-r,e.y*r); vec2 p=a.xy+d*q.x+vec2(-d.y,d.x)*q.y; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const LINEF = `in vec2 q; flat in vec4 c; flat in float L; out vec4 o; void main(){ float x=q.x-clamp(q.x,0.,L),d2=x*x+q.y*q.y,w=c.w*c.w,m=max(c.r,max(c.g,c.b)); o=vec4(mix(c.rgb,vec3(m),.38)*exp(-d2/w*1.3)*1.7+c.rgb*max(0.,w/(d2+w*1.6)-.0122)*.50,0); }`;
const PICT = ROOM + `uniform vec4 uBox; out vec2 q; void main(){ int v=gl_VertexID; q=vec2(v==1||v==2||v==4?1.:0.,v==2||v==4||v==5?1.:0.); vec2 p=uBox.xy+(q-.5)*uBox.zw; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); }`;
const SHADEF = `in vec2 q; uniform vec4 uBox,uTint; out vec4 o; void main(){ vec2 d=abs(q-.5)*uBox.zw,h=uBox.zw*.5-uTint.x; float r=length(max(d-h,0.)); o=vec4(0,0,0,uTint.w*smoothstep(uTint.x,uTint.x*.1,r)); }`;
const PICTF = `in vec2 q; uniform sampler2D uImg; uniform vec4 uTint,uCrop; out vec4 o; void main(){ vec3 c=pow(texture(uImg,uCrop.xy+q*uCrop.zw).rgb,vec3(2.2)); o=vec4(c*uTint.rgb*uTint.a,uTint.a); }`;

export class Brush {
  static early = [[WAVE], [LINEF, LINES], [PICTF, PICT], [SHADEF, PICT]];
  // A: what is solid, as { asp, at(x, y), normal(x, y) }. Whoever draws with this puts it into this.sdf as a texture too, below 0 inside
  constructor(stage, game, A) {
    this.s = stage; this.game = game; this.A = A; const { G } = stage; this.P = { ...(G.brush ||= { wave: G.prog(WAVE), line: G.prog(LINEF, LINES), pict: G.prog(PICTF, PICT), shade: G.prog(SHADEF, PICT) }) }; this.wh = 168; this.ww = Math.round(168 * A.asp); this.w0 = G.target({ w: this.ww, h: this.wh, ifmt: 'RGBA16F' }); this.w1 = G.target({ w: this.ww, h: this.wh, ifmt: 'RGBA16F' });
    this.dat = {}; this.L = new Float32Array(512 * 14 * 4); this.lt = G.tex({ w: 512, h: 14, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.max = 1900; this.D = new Float32Array(4 * 512 * 8 + 4096); this.Q = []; this.lamps = []; this.hits = []; this.shocks = []; this.pops = []; this.t = 0; this.nl = 0; this.dark = [];
  }
  free() { const { G } = this.s; for (const x of [this.sdf, this.w0, this.w1, this.lt, ...Object.values(this.dat).map(d => d.T), this.qr, ...Object.values(this.game.pics || {}).map(p => p.x)]) G.free(x); }
  // ---- what happens, as light
  lamp(x, y, c, k, life = .35, z = .05) { this.lamps.push({ x, y, z, c, k, life, a: 0 }); }
  push(x, y, r, k) { this.hits.push([x, y, r, k]); }
  shock(x, y, r, c, life = .5, w = 1, k = 1) { this.shocks.push({ x, y, r, c, life, a: 0, w, k }); }
  dust(o) { if (this.Q.length >= this.max) this.Q.splice(0, 40); this.Q.push({ x: 0, y: 0, vx: 0, vy: 0, a: 0, life: .7, r: .0032, c: [1, 1, 1], drag: 2.2, hop: .55, st: .030, ...o }); }
  spray(x, y, n, c, v, { life = .7, r = .0032, dir = null, wide = TAU, st = .03, drag = 2.2, vx = 0, vy = 0 } = {}) { for (let i = 0; i < n; i++) { const a = dir === null ? Math.random() * TAU : dir + (Math.random() - .5) * wide, u = v * (.15 + Math.random() ** .7), w = Math.random(); this.dust({ x, y, vx: Math.cos(a) * u + vx, vy: Math.sin(a) * u + vy, life: life * R(.45, 1.15), r: r * R(.6, 1.4), c: mix(c, [1, 1, 1], w * w * .7), st, drag }); } }
  pop(t, x, y, c, size = .020) { this.pops.push({ t, x, y, c, size, a: 0 }); if (this.pops.length > 14) this.pops.shift(); }
  // everything that was thrown, a moment later
  age(d, A = this.A) {
    for (const q of this.Q) { q.a += d; const k = Math.exp(-q.drag * d); q.vx *= k; q.vy *= k; q.x += q.vx * d; q.y += q.vy * d; const s = A.at(q.x, q.y); if (s < .002) { const [nx, ny] = A.normal(q.x, q.y), v = q.vx * nx + q.vy * ny; q.x += nx * (.002 - s); q.y += ny * (.002 - s); if (v < 0) { q.vx -= nx * v * (1 + q.hop); q.vy -= ny * v * (1 + q.hop); } } } this.Q = this.Q.filter(q => q.a < q.life);
    const old = L => { for (const q of L) q.a += d; return L.filter(q => q.a < q.life); }; this.lamps = old(this.lamps); this.shocks = old(this.shocks); for (const q of this.pops) { q.a += d; q.y -= d * .035; } this.pops = this.pops.filter(q => q.a < .9);
  }
  // the wave on the skin
  sway(d, damp = .988) { const { G } = this.s, H = this.hits.splice(0, 8).flat(); while (H.length < 32) H.push(0); const n = Math.max(1, Math.min(6, Math.round(d * 190))); if (d > 0) for (let i = 0; i < n; i++) { G.draw(this.P.wave, this.w1, this.ww, this.wh, { uPrev: this.w0, uSdf: this.sdf, uTx: [1 / this.ww, 1 / this.wh], uAsp: this.A.asp, uDamp: damp, uHit: i ? new Float32Array(32) : new Float32Array(H) }); [this.w0, this.w1] = [this.w1, this.w0]; } }
  // a list of things of five times four numbers each, drawn as squares
  batch(name, L, U, c, big) { if (!L.length) return; const { G, g } = this.s, n = L.length, h = Math.ceil(n / 64); let q = this.dat[name]; if (!q || q.h < h) { if (q) G.free(q.T); q = this.dat[name] = { h: Math.max(2, h), T: G.tex({ w: 320, h: Math.max(2, h), ifmt: 'RGBA32F', filter: 'NEAREST' }), D: new Float32Array(320 * Math.max(2, h) * 4) }; } let i = 0; for (const o of L) { for (let j = 0; j < 20; j++) q.D[i * 20 + j] = o[j] || 0; i++; } g.bindTexture(g.TEXTURE_2D, q.T.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 320, h, g.RGBA, g.FLOAT, q.D.subarray(0, 1280 * h)); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); G.bind(this.P[name], c, c.w, c.h, { ...U, uDat: q.T, uBig: big }); g.drawArrays(g.TRIANGLES, 0, n * 6); }
  line(x0, y0, x1, y1, c, w, k = 1) { if (this.nl >= 256 * 14) return; const j = this.nl++ * 8, L = this.L; L[j] = x0; L[j + 1] = y0; L[j + 2] = x1; L[j + 3] = y1; L[j + 4] = c[0] * k; L[j + 5] = c[1] * k; L[j + 6] = c[2] * k; L[j + 7] = w; }
  // a line of text that draws itself on, left to right, and goes out again
  text(t, x, y, size, c, k = 1, on = 1, w = 0) { write(t, x, y, size, (a, b, X, Y, f) => { const e = clamp((on * 1.35 - f) * 5); if (e > 0) this.line(a, b, a + (X - a) * e, b + (Y - b) * e, c, w || Math.max(.0011, size * .045), k * (e < 1 ? 1.8 : 1)); }); }
  // take the light down behind something that is to be read
  shade(x, y, w, h, k = .75, soft = .02) { this.dark.push([x, y, w + soft * 2, h + soft * 2, soft, k]); }
  now(x, y, w, h, k, soft, U, c) { const { G, g } = this.s; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); G.bind(this.P.shade, c, c.w, c.h, { ...U, uBox: [x, y, w, h], uTint: [soft, 0, 0, k] }); g.drawArrays(g.TRIANGLES, 0, 6); g.disable(g.BLEND); }
  // a picture on the wall, in a box: { x, y, w, h }
  picture(img, b, U, c, { tint = [1, 1, 1], k = 1, crop = [0, 0, 1, 1], over = true } = {}) { const { G, g } = this.s; g.enable(g.BLEND); g.blendFunc(g.ONE, over ? g.ONE_MINUS_SRC_ALPHA : g.ONE); G.bind(this.P.pict, c, c.w, c.h, { ...U, uImg: img, uBox: [b.x, b.y, b.w, b.h], uTint: [...tint, k], uCrop: crop }); g.drawArrays(g.TRIANGLES, 0, 6); s_plain(g); }
  // what was shaded and written since the frame began goes on last, over everything
  flush(U, c) { const { s } = this, { G, g } = s; if (this.dark.length) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); for (const [x, y, w, h, soft, k] of this.dark) { G.bind(this.P.shade, c, c.w, c.h, { ...U, uBox: [x, y, w, h], uTint: [soft, 0, 0, k] }); g.drawArrays(g.TRIANGLES, 0, 6); } } if (this.nl) { const h = Math.ceil(this.nl / 256); g.bindTexture(g.TEXTURE_2D, this.lt.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 512, h, g.RGBA, g.FLOAT, this.L.subarray(0, 2048 * h)); s.add(); G.bind(this.P.line, c, c.w, c.h, { ...U, uSeg: this.lt }); g.drawArrays(g.TRIANGLES, 0, this.nl * 6); } s.plain(); }
}
const s_plain = g => g.disable(g.BLEND);
