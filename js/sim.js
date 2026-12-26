// A pretend room with a pretend projector and camera, so the whole pipeline runs with no hardware.
import { GL } from './gl.js';
import { buildSurface } from './decode.js';
import { SPACES, ROOM } from './spaces.js';
import { surfaceOf, plainly, rebuild } from './net.js';
import { pointed } from './pointed.js';
import { stroll } from './stroll.js';
export { SPACES };

const LOOK = `
uniform sampler2D uG,uM,uProj; uniform vec2 uRes; uniform float uAmb,uNoise,uSeed,uGain,uFlip,uCont,uSoft,uLens,uTone,uMix; uniform vec3 uSky; out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// for the tests a room can be harder: a projector slightly out of focus, a soft lens, and a camera with its own idea of contrast
vec3 lamp(vec2 u){ if(uSoft<=0.) return pow(texture(uProj,u).rgb,vec3(2.2)); vec2 d=uSoft/vec2(textureSize(uProj,0)); vec3 c=vec3(0); float n=0.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ float w=exp(-float(x*x+y*y)*.5); c+=w*pow(texture(uProj,u+vec2(x,y)*d).rgb,vec3(2.2)); n+=w; } return c/n; }
// somebody between the projector and the wall, made of a few round pieces: uLimb as the projector sees them, uBody as the camera does (ends, in heights of the picture), uThick how thick each is for either
uniform vec4 uLimb[14],uBody[14]; uniform vec2 uThick[14]; uniform float uWho,uWideP,uWideC;
vec3 see(vec2 s){ vec4 g=texture(uG,s),m=texture(uM,s); vec3 l=lamp(g.xy+.5)*g.z; if(uWho<.5) return m.rgb*m.rgb*(l+uAmb*uSky*m.a);
  vec2 q=g.xy*vec2(uWideP,1.),c=(s-.5)*vec2(uWideC,1.); float dark=1.,best=1.; vec2 on=vec2(9.);
  for(int i=0;i<14;i++){ vec4 L=uLimb[i],B=uBody[i]; vec2 r=uThick[i]; if(r.x<=0.) continue; vec2 d=L.zw-L.xy; float t=clamp(dot(q-L.xy,d)/max(dot(d,d),1e-7),0.,1.); dark=min(dark,smoothstep(-.004,.004,length(q-L.xy-d*t)-r.x));
    vec2 e=B.zw-B.xy; float a=dot(c-B.xy,e)/max(dot(e,e),1e-7); t=clamp(a,0.,1.); vec2 o=c-B.xy-e*t; float x=length(o)/r.y; if(x<best){ best=x; on=L.xy+d*t+o*r.x/r.y; } }
  if(best<1.){ float z=sqrt(1.-best*best); return vec3(.30,.27,.25)*(lamp(on/vec2(uWideP,1.)+.5)*(.35+.65*z)*1.3+uAmb*uSky*.6); }
  return m.rgb*m.rgb*(l*dark+uAmb*uSky*m.a); }
void main(){ vec2 s=gl_FragCoord.xy/uRes; if(uFlip>.5) s.y=1.-s.y;
  if(uCont>0.){ s=(s-.5)*vec2(uCont>1.?1.:uCont,uCont>1.?1./uCont:1.)+.5; }
  vec3 c; if(uLens<=0.) c=see(s); else { c=vec3(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) c+=see(s+vec2(x,y)*uLens/uRes)*(x==0?.5:.25)*(y==0?.5:.25); }
  c=mix(c,vec3(dot(c,vec3(.74,.22,.04)),dot(c,vec3(.15,.71,.14)),dot(c,vec3(.03,.24,.73))),uMix); c=pow(c*uGain,vec3(1./2.2)); if(uTone>0.) c=mix(c,c*c*(3.-2.*min(c,1.)),uTone); c+=(h21(gl_FragCoord.xy+uSeed)+h21(gl_FragCoord.yx*1.3+uSeed*1.7)-1.)*uNoise; o=vec4(c,1); }`;

const FEW = `uniform sampler2D uSrc; uniform vec2 uTo; out vec4 o; void main(){ vec2 a=floor(gl_FragCoord.xy)/uTo; vec3 c=vec3(0); for(int y=0;y<4;y++) for(int x=0;x<4;x++) c+=pow(texture(uSrc,a+(vec2(x,y)+.5)/4./uTo).rgb,vec3(2.2)); o=vec4(pow(c/16.,vec3(1./2.2)),1); }`;

export class Room {
  constructor(canvas, engine, { w = 960, h = 540, set = 'chapel' } = {}) {
    this.canvas = canvas; this.e = engine; this.w = w; this.h = h; engine.offscreen = true;
    const G = this.gl = new GL(canvas), g = G.g, F = G.floatRT ? 'RGBA32F' : 'RGBA16F';
    const S = this.space = SPACES.find(x => x.id === set) || SPACES[0], asp = w / h; G.early([[LOOK], [ROOM(S)]]); this.look = G.prog(LOOK); const room = G.prog(ROOM(S));
    this.g0 = G.target({ w, h, ifmt: F, filter: 'NEAREST' }); this.g1 = G.tex({ w, h, filter: 'NEAREST' });
    g.bindFramebuffer(g.FRAMEBUFFER, this.g0.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, this.g1.t, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    this.stand = P => { this.told = null; this.stood = P; G.draw(room, this.g0, w, h, { uRes: [w, h], uPAsp: engine.canvas.width / engine.canvas.height, uCam: S.cam, uAt: asp > 1.2 ? S.at : S.atTall, uLamp: P.lamp, uAim: P.aim, uFit: Math.min(S.fov, asp * S.tall), uZoom: S.zoom }); }; this.stand(S);
    this.shot = G.target({ w, h }); this.proj = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.eye = { width: w, height: h, instant: true, pace: 90, luma: async (k, lut) => this.luma(k, lut), photo: async k => this.photo(k) };
  }
  render(tgt, w, h, amb, noise) {
    this.gl.image(this.proj, this.e.canvas);
    this.gl.draw(this.look, tgt, w, h, { uG: this.g0, uM: this.g1, uProj: this.proj, uRes: [w, h], uAmb: amb, uNoise: noise, uSeed: Math.random() * 9, uGain: 1.75, uSky: amb > .3 ? [1.02, .95, .86] : [.55, .6, 1], uFlip: tgt ? 0 : 1, uCont: tgt ? 0 : (w / h) / (this.w / this.h), uSoft: this.soft || 0, uLens: this.lens || 0, uTone: this.tone || 0, uMix: this.mix || 0, ...this.limbs() });
  }
  // ---- a pretend visitor, who strolls through the light, stops, waves, and goes again. For its shadow and for itself, every piece is put where the projector and the camera would really see it
  visit(on) { this.guest = on ? { t: 0, side: 1 } : null; }
  walk(dt) { const G = this.guest; if (!G || G.held) return; G.t += dt; if (G.t > 20) { G.t = 0; G.side *= -1; } }
  limbs() {
    const G = this.guest; if (!G) return { uWho: 0 }; const S = this.space, P = this.stood || S, asp = this.w / this.h, PA = this.e.canvas.width / this.e.canvas.height, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], view = (o, to) => { const w = unit(sub(to, o)), u = unit(cross(w, [0, 1, 0])); return [u, cross(u, w), w]; };
    const L = view(P.lamp, P.aim), C = view(S.cam, asp > 1.2 ? S.at : S.atTall), fit = Math.min(S.fov, asp * S.tall), z = Math.hypot(...sub(P.lamp, P.aim)) * .86;
    const B = stroll(G.t, G.side, PA, G);
    const zm = S.zoom, W = (px, py) => { const a = px * 2 / zm * z, b = -py * 2 / zm * z; return [0, 1, 2].map(i => P.lamp[i] + L[2][i] * z + L[0][i] * a + L[1][i] * b); }, see = q => { const d = sub(q, S.cam), Z = dot(d, C[2]); return [dot(d, C[0]) / Z * fit / 2, -dot(d, C[1]) / Z * fit / 2, Z]; }, limb = new Float32Array(56), body = new Float32Array(56), thick = new Float32Array(28);
    B.slice(0, 14).forEach((b, i) => { limb.set(b.slice(0, 4), i * 4); const p = see(W(b[0], b[1])), q = see(W(b[2], b[3])); body.set([p[0], p[1], q[0], q[1]], i * 4); thick.set([b[4], b[4] * 2 / zm * z / ((p[2] + q[2]) / 2) * fit / 2], i * 2); });
    return { uWho: 1, uLimb: limb, uBody: body, uThick: thick, uWideP: PA, uWideC: asp };
  }
  // the eye of js/company.js in this room: a small picture of the wall as it is now
  watcher() { let last = 0; return { instant: true, size: () => [this.w, this.h], fresh: () => { const t = performance.now(); if (t - last < 30) return false; last = t; return true; }, read: (a, b) => { const G = this.gl, g = G.g, d = new Uint8Array(a * b * 4); this.render(this.shot, this.w, this.h, .05, .02); if (this.tiny?.w !== a || this.tiny.h !== b) { G.free(this.tiny); this.tiny = G.target({ w: a, h: b }); } G.draw(this.few ||= G.prog(FEW), this.tiny, a, b, { uSrc: this.shot, uTo: [a, b] }); g.bindFramebuffer(g.FRAMEBUFFER, this.tiny.f); g.readPixels(0, 0, a, b, g.RGBA, g.UNSIGNED_BYTE, d); return d; } }; }
  // somebody walks into the projector: it turns by two or three degrees, and moves a little aside
  bump() { const S = this.space, d = Math.hypot(...S.lamp.map((v, i) => v - S.aim[i])), by = a => (.7 + .3 * Math.random()) * a * d * (Math.random() < .5 ? -1 : 1); this.stand({ lamp: S.lamp.map((v, i) => v + by([.012, .005, .010][i])), aim: S.aim.map((v, i) => v + by([.042, .022, 0][i])) }); }
  // where the light that lies on a place of this view (0 to 1) leaves the projector, or null where none does
  from(x, y) { const T = this.told ||= this.truth(), i = (Math.min(this.h - 1, Math.max(0, y * this.h | 0)) * this.w + Math.min(this.w - 1, Math.max(0, x * this.w | 0))) * 4; return T[i + 2] > .06 ? [T[i] + .5, T[i + 1] + .5] : null; }
  show(amb = .022) { this.render(null, this.canvas.width, this.canvas.height, amb, .010); }
  bytes(noise) { const g = this.gl.g, d = new Uint8Array(this.w * this.h * 4); this.render(this.shot, this.w, this.h, .05, noise); g.bindFramebuffer(g.FRAMEBUFFER, this.shot.f); g.readPixels(0, 0, this.w, this.h, g.RGBA, g.UNSIGNED_BYTE, d); return d; }
  luma(k, lut) { this.show(); const o = new Float32Array(this.w * this.h); for (let f = 0; f < k; f++) { const d = this.bytes(.05); for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (lut ? lut[d[j]] + lut[d[j + 1]] + lut[d[j + 2]] : d[j] + d[j + 1] + d[j + 2]) / (3 * k); } return o; }
  photo(k = 1) { if (k < 2) return this.bytes(.02); const n = this.w * this.h * 4, o = new Float32Array(n); for (let f = 0; f < k; f++) { const d = this.bytes(.02); for (let i = 0; i < n; i++) o[i] += d[i]; } return Uint8Array.from(o, v => v / k + .5); }
  // How much this camera sees, and where it looks, goes by the shape of the window. This gives the place of a point of its picture (0 to 1) in the picture of one that is 16 by 9, which is what the names of these rooms were found in (js/plans.js)
  wide() {
    const S = this.space, V = at => { const sub = (a, b) => a.map((v, i) => v - b[i]), n = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], w = n(sub(at, S.cam)), u = n(x(w, [0, 1, 0])); return [u, x(u, w), w]; }, asp = this.w / this.h, A = V(asp > 1.2 ? S.at : S.atTall), f = Math.min(S.fov, asp * S.tall), B = V(S.at), W = 16 / 9, g = Math.min(S.fov, W * S.tall), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return (x, y) => { const a = (2 * x - 1) * asp, b = 1 - 2 * y, d = [0, 1, 2].map(i => a * A[0][i] + b * A[1][i] + f * A[2][i]), z = dot(d, B[2]); return z > 0 ? [(dot(d, B[0]) / z * g / W + 1) / 2, (1 - dot(d, B[1]) / z * g) / 2] : [-1, -1]; };
  }
  // for tests: where each camera pixel really lands on the projector
  truth() { const g = this.gl.g, d = new Float32Array(this.w * this.h * 4); g.bindFramebuffer(g.FRAMEBUFFER, this.g0.f); g.readBuffer(g.COLOR_ATTACHMENT0); g.readPixels(0, 0, this.w, this.h, g.RGBA, g.FLOAT, d); return d; }
  // the exact answer, in the shape a scan would give it. lines: where walls, ceiling and floor meet, if somebody has drawn them (js/plans.js)
  known(lines = null) {
    const T = this.truth(), n = this.w * this.h, { width: W, height: H } = this.e.size(), d = { w: this.w, h: this.h, projW: W, projH: H, px: new Float32Array(n), py: new Float32Array(n), valid: new Uint8Array(n), light: new Float32Array(n), effCell: [2, 2], coverage: .5, peak: 200, exact: .05 };
    this.e.pattern({ kind: 'soft' }); const p = this.photo();
    for (let i = 0; i < n; i++) { d.px[i] = (T[i * 4] + .5) * W; d.py[i] = (T[i * 4 + 1] + .5) * H; d.valid[i] = T[i * 4 + 2] > .06 ? 1 : 0; d.light[i] = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3; }
    const build = (rel, q) => buildSurface(q.dec, q.photo, 480, rel ? { rel } : {}); if (lines) try { const O = pointed(d, lines), raw = { dec: d, photo: p }; if (O) return O.lies ? Object.assign(plainly(raw, build), { lies: O.lies }) : Object.assign(rebuild(raw, O.R, build), { net: O.net }); } catch (e) { console.warn('lines', e); } return this.space.corner ? surfaceOf(d, build, p) : plainly({ dec: d, photo: p }, build);
  }
}
