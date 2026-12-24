// What Ambit does to the sky. Satellites are dots in Orbitakt's colors and flash as its beam strikes them, stars swell as Aether sings them,
// constellations light with Bellweathered's bells, and the satellites Leitmotif names have their names beside them.
import { HEAD, VIEW, QUAD } from './sky.js';
import { FAM, STATIONS } from './overhead.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, D = Math.PI / 180;
// the families as light, by Orbitakt's hex colors: navigation, low orbit, Starlink, the geostationary belt, crewed, other
export const HUE = [[1, .29, .06], [.19, .74, .30], [.20, .56, 1], [.74, .34, 1], [1, .70, .15], [.5, .5, .55]]; const SKYBLUE = [.26, .68, 1], AMBER = [1, .52, .20], PINK = [1, .19, .44];

const DOT_V = HEAD + VIEW + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; out vec3 vC; out vec2 vP;
void main(){ vec3 v=look(a.xyz); if(v.z<-.86||a.z<.005||a.w<.002){ gl_Position=vec4(9); gl_PointSize=0.; return; } float s=b.w*uK, R=ceil(s*3.6); gl_PointSize=2.*R+1.; vC=b.rgb*a.w*smoothstep(.028,.12,a.z); vP=vec2(s,R+.5); gl_Position=vec4(flat_(v)/uHalf,0,1); }`;
const DOT_F = HEAD + `in vec3 vC; in vec2 vP; out vec4 o; void main(){ vec2 q=(gl_PointCoord-.5)*2.*vP.y; float g=exp(-dot(q,q)/(2.*vP.x*vP.x)); vec3 c=vC*g; float x=max(c.r,max(c.g,c.b)); o=vec4(mix(c,vec3(x),clamp((x-.6)*.6,0.,.6)),1.); }`;
const TAIL_V = HEAD + VIEW + `layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec4 c; layout(location=3) in vec3 k; uniform float uWide; out vec3 vI; out float vS,vT;
void main(){ vec3 A=look(a),B=look(b); if(A.z<-.7||B.z<-.7||a.z<0.||b.z<0.){ gl_Position=vec4(9); return; } vec2 p=flat_(A),q=flat_(B),t=q-p; t/=max(length(t),1e-6); vS=c.x; vT=mix(c.z,c.w,c.y); vI=k*smoothstep(0.,.10,min(a.z,b.z)); gl_Position=vec4((mix(p,q,c.y)+vec2(-t.y,t.x)*c.x*uWide)/uHalf,0,1); }`;
const TAIL_F = HEAD + `in vec3 vI; in float vS,vT; out vec4 o; void main(){ o=vec4(vI*exp(-vS*vS*4.5)*vT*vT,1.); }`;
// round lights: 0 a swelling star, 1 and a bit a ring spreading (the bit is how thin its line is), 2 a glint
const GLOW_V = HEAD + VIEW + `layout(location=0) in vec4 a; layout(location=1) in vec4 c; out vec2 vQ; flat out vec4 vC;
void main(){ int i=gl_VertexID%6; vec3 v=look(a.xyz); if(v.z<-.8){ gl_Position=vec4(9); return; } vec2 k=vec2(i==1||i==2||i==4?1.:-1.,i==2||i==4||i==5?1.:-1.); vQ=k; vC=vec4(c.rgb*smoothstep(-.01,.08,a.z),c.w); gl_Position=vec4((flat_(v)+k*a.w*2./max(1.+v.z,.1)*uS)/uHalf,0,1); }`;
const GLOW_F = HEAD + `in vec2 vQ; flat in vec4 vC; out vec4 o; void main(){ float r=length(vQ); if(r>1.) discard; float g; if(vC.w<.5) g=(.75*exp(-r*r*26.)+.34*exp(-r*r*6.)+.10*exp(-r*2.4))*smoothstep(1.,.55,r); else if(vC.w<1.5){ float d=(r-.90)/(vC.w-1.); g=exp(-d*d)+.10*exp(-max(.90-r,0.)*6.)*step(r,.90)*r*r; } else { vec2 q=abs(vQ); g=(max(exp(-q.x*4.5-q.y*46.),exp(-q.y*4.5-q.x*46.))+.6*exp(-r*r*90.))*smoothstep(1.,.5,r); } o=vec4(vC.rgb*g,1.); }`;
// the beam: a line from straight up to the horizon with a wedge of light behind it, and the horizon itself while the echo is thrown open
const BEAM_F = HEAD + `uniform mat3 uCam; uniform vec2 uRes,uHalf; uniform float uS,uPix; uniform vec4 uBeam; uniform vec3 uRim; out vec4 o;
void main(){ vec2 X=(gl_FragCoord.xy/uRes*2.-1.)*uHalf/uS*vec2(1,-1); float r=dot(X,X); vec3 d=vec3(4.*X,4.-r)/(4.+r)*uCam; float a=mod(uBeam.x-atan(d.x,d.y),6.2831853), s=length(d.xy), e=min(a,6.2831853-a)*s/uPix, up=smoothstep(-.005,.03,d.z);
  vec3 c=vec3(.34,.52,1.)*uBeam.w*(.030*exp(-a/uBeam.y)*smoothstep(0.,.25,s)+.17*exp(-e*e*.5)*(.10+.90*s*s)); c+=uRim*exp(-max(d.z-.05,0.)*9.)*smoothstep(.02,.075,d.z)*.13; o=vec4(c*up,1); }`;

export class Lights {
  constructor(sky, over) { const g = sky.g; this.k = sky; this.over = over; this.cue = () => null; this.show = true; this.idle = 0; this.low = 1; this.crewed = 0; this.P = { dot: sky.prog(DOT_V, DOT_F), tail: sky.prog(TAIL_V, TAIL_F), glow: sky.prog(GLOW_V, GLOW_F), beam: sky.prog(QUAD, BEAM_F) }; this.B = { dot: sky.mk([4, 4]), tail: sky.mk([3, 3, 4, 3]), glow: sky.mk([4, 4]), tag: sky.mk([3, 4, 4]) };
    const c = this.pic = document.createElement('canvas'); c.width = 1024; c.height = 512; this.ink = c.getContext('2d'); this.at = sky.G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); sky.G.image(this.at, c); this.rows = new Map(); }
  // names are written into a small picture as they are needed; the one unused the longest makes room
  word(t) {
    let r = this.rows.get(t); if (r) { this.rows.delete(t); this.rows.set(t, r); return r; } let n = this.rows.size; if (n > 23) { const [old, q] = this.rows.entries().next().value; n = q.n; this.rows.delete(old); } const X = n % 2 * 512, y = (n >> 1) * 42;
    const x = this.ink; x.clearRect(X, y, 512, 42); x.font = '600 26px Figtree, system-ui, sans-serif'; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(t, X + 6, y + 21, 498); const w = Math.min(510, Math.ceil(x.measureText(t).width) + 12); r = { n, uv: [X / 1024, y / 512, w / 1024, 42 / 512] }; this.rows.set(t, r); this.fresh = true; return r;
  }
  // gather everything for this frame; false when there is nothing to draw
  sort(limit, dt) {
    const o = this.over, k = this.k, c = this.c = this.cue(); if (this.show || c?.hits) o.step(k.clock, (k.pace ?? k.o.rate)); const live = o.k !== null && o.k !== undefined && !o.far, on = this.show && live && !k.turning?.on; this.idle += ((on ? 1 : 0) - this.idle) * Math.min(1, dt * 1.5); this.low += ((Math.abs((k.pace ?? k.o.rate)) > 700 ? 0 : 1) - this.low) * Math.min(1, dt * 3);
    const dots = this.dots_ = [], tails = this.tails = [], G = this.G = [], T = this.T = [], put = (d, r, col, l, kind) => { if (kind === 1) kind = 1 + clamp(.0042 / r, .009, .07); if (l > .003) for (let i = 0; i < 6; i++) G.push(...d, r, col[0] * l, col[1] * l, col[2] * l, kind); }, say = (d, text, l, ink, dy = .1) => { if (l < .01) return; const w = this.word(text); for (let i = 0; i < 6; i++) T.push(...d, ...w.uv, .56, dy, l, ink); };
    if (!c && this.idle < .004) return false;
    const hit = new Map((c?.hits || []).filter(h => !h.d).map(h => [h.i, h])), sung = new Map((c?.sung || []).filter(s => s.i !== undefined).map(s => [s.i, s])), hush = new Map((c?.whispers || []).map(w => [w.i, w.age])), dark = smooth(3.4, 5.6, limit), S = k.S, turn = Math.min(3, 1 + Math.abs((k.pace ?? k.o.rate)) / 40);
    if (live) o.each((i, x, y, z, sun) => {
      const f = o.fam[i], h = hit.get(i), s = sung.get(i), crew = STATIONS[o.ids[i]] && f === FAM.CREW, hue = HUE[f], lowly = f === FAM.LEO || f === FAM.SWARM || f === FAM.CREW ? this.low : 1; let l = this.idle * lowly * (.055 + .17 * sun) * (.35 + .65 * dark) * (f === FAM.SWARM ? .72 : f === FAM.OTHER ? .6 : 1), sz = f === FAM.SWARM ? .74 : .86;
      if (h) { const e = Math.exp(-h.age * 5.2) * h.vel; l = Math.max(l, (.62 + .30 * sun) * h.on * lowly) + 2.4 * e * h.on; sz = 1.18 + .8 * e; const d = [x, y, z];
        if (e > .01) { put(d, (2.2 + 3.4 * h.vel) * D, hue, 1.25 * e * h.on, 2); if (f === FAM.NAV) put(d, (1.2 + 7.5 * (1 - Math.exp(-h.age * 1.9))) * D, hue, .42 * Math.exp(-h.age * 2.1) * h.vel * h.on, 1); if (f === FAM.LEO) put(d, (.8 + 4 * (1 - Math.exp(-h.age * 3))) * D, hue, .5 * Math.exp(-h.age * 3.2) * h.vel * h.on, 1); if (f === FAM.BELT) put(d, 3.2 * D, hue, .55 * Math.exp(-h.age * 7) * h.vel * h.on, 0); } }
      if (crew) { l = Math.max(l, this.idle * .95); sz = 1.35; if (this.idle > .05) { put([x, y, z], 1.7 * D, hue, .30 * this.idle, 0); say([x, y, z], STATIONS[o.ids[i]], this.idle * .9 * smooth(.03, .10, z), 0); } if (c?.gong < 9) put([x, y, z], (2 + 16 * (1 - Math.exp(-c.gong * .45))) * D, hue, .34 * Math.exp(-c.gong * .55) * c.on.orbit, 1); }
      if (s) { l = Math.max(l, .9 * s.level); sz = Math.max(sz, 1.25); put([x, y, z], 1.8 * D, PINK, .30 * s.level, 0); for (const a of s.ages) if (a < 3) put([x, y, z], (.7 + 3.1 * (1 - Math.exp(-a * 1.5))) * D, PINK, .46 * Math.exp(-a * 1.7) * s.level, 1); if (!crew) say([x, y, z], s.text, s.level * smooth(.02, .09, z), 1); } else if (h && k.o.names && !crew) say([x, y, z], o.names[i].replace(/\s*(\[.*\])?\s*$/, ''), .55 * h.on * lowly, 2);
      const wh = hush.get(i); if (wh !== undefined) { const e = Math.exp(-wh * 3.4); l = Math.max(l, 1.1 * e); put([x, y, z], 1.7 * D, PINK, .8 * e, 2); } if (l < .004) return; const mix_ = s ? s.level : 0, col = hue.map((v, j) => v * (1 - mix_) + PINK[j] * mix_); dots.push(x, y, z, l, ...col, sz);
      if ((h || crew || s) && f !== FAM.BELT && f !== FAM.NAV && lowly > .1) { const n = 6, span = (crew ? 34 : 20) * turn; let p = [x, y, z]; for (let q = 1; q <= n; q++) { const b = o.dir(i, span * q / n); if (!b) break; const a = Math.min(l, .8) * .5; k.seg.call({}, this.row(tails, col.map(v => v * a)), b, p, 1 - q / n, 1 - (q - 1) / n); p = b; } }
    });
    for (const p of c?.pings || []) { const d = [Math.sin(p.az * D) * Math.cos(p.el * D), Math.cos(p.az * D) * Math.cos(p.el * D), Math.sin(p.el * D)]; put(d, (1 + p.age * 5.4) * D, [.72, .88, 1], .5 * (1 - p.age / 6) ** 2 * c.on.orbit, 1); if (p.age < 1) put(d, 4 * D, [.72, .88, 1], .8 * Math.exp(-p.age * 4) * c.on.orbit, 2); }
    const m = k.sky, enu = v => [0, 1, 2].map(j => m[j] * v[0] + m[3 + j] * v[1] + m[6 + j] * v[2]);
    for (const s of c?.stars || []) { const d = s.e || enu(s.d); put(d, (1.5 + 2.6 * s.level) * D, SKYBLUE, .95 * s.level, 0); }
    // with no satellites to play, or to name, it is stars
    for (const h of c?.hits || []) if (h.d) { const d = h.d.e || enu(h.d.d), e = Math.exp(-h.age * 4.6) * h.vel * h.on; put(d, (2 + 3 * h.vel) * D, [.8, .9, 1], 1.1 * e, 2); put(d, (1 + 5 * (1 - Math.exp(-h.age * 2))) * D, [.8, .9, 1], .3 * e, 1); }
    for (const s of c?.sung || []) if (s.d) { const d = enu(s.d); put(d, 2 * D, PINK, .5 * s.level, 0); for (const a of s.ages) if (a < 3) put(d, (.7 + 3.1 * (1 - Math.exp(-a * 1.5))) * D, PINK, .46 * Math.exp(-a * 1.7) * s.level, 1); if (!k.o.names) say(d, s.text, s.level, 1); }
    this.lit = []; for (const f of c?.figs || []) { const F = k.figs[f.k]; if (!F || f.level < .01) continue; this.lit.push([F, f.level]); for (const p of F.pts) { const d = enu(p); if (d[2] > 0) put(d, 1.25 * D, AMBER, .42 * f.level, 0); } }
    return dots.length || G.length || this.lit.length || !!c?.beam;
  }
  row(V, col) { return { push: (...v) => V.push(...v, ...col) }; }
  dots(V, K, px) {
    const k = this.k, g = k.g; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); if (this.tails.length) { k.fill(this.B.tail, this.tails, 13); k.use(this.P.tail, { ...V, uWide: 1.15 / px * K }); k.run(this.B.tail); } if (this.dots_.length) { k.fill(this.B.dot, this.dots_, 8); k.use(this.P.dot, V); k.run(this.B.dot, undefined, g.POINTS); }
  }
  glow(V, K, px, tg) {
    const k = this.k, g = k.g, c = this.c; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    if (c && c.beam !== null && (c.on.orbit > .01 || c.thrown > .01)) { k.use(this.P.beam, { uCam: V.uCam, uHalf: V.uHalf, uS: V.uS, uRes: [k.W, k.H], uPix: 1.5 * K / (px * V.uS), uBeam: [c.beam, .62, 0, c.on.orbit], uRim: HUE[1].map(v => v * c.thrown * c.on.orbit) }); k.run(k.B.star, 3); }
    for (const [F, l] of this.lit) { k.use(k.P.line, { ...V, uFixed: 0, uWide: 1.9 / px * K, uKind: 0, uCol: AMBER.map(v => v * .85 * l), uGrow: 1 }); k.run(k.B.line, F.n, 4, F.first); }
    if (this.G.length) { k.fill(this.B.glow, this.G, 8); k.use(this.P.glow, V); k.run(this.B.glow); }
    if (this.T.length) { if (this.fresh) { k.G.image(this.at, this.pic); this.fresh = false; } k.fill(this.B.tag, this.T, 11); k.use(k.P.tag, { ...tg, uAtlas: this.at, uPx: tg.uPx.map(v => v / 2), uFixed: 1, uOn: [1, 1, .8, 0] }); g.uniform3fv(k.P.tag.u.uInk.l, [1, .80, .38, 1, .45, .66, .66, .78, .95, 1, 1, 1]); k.run(this.B.tag); }
  }
}
