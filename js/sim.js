// A pretend room with a pretend projector and camera, so the whole pipeline runs with no hardware.
import { GL } from './gl.js';
import { buildSurface } from './decode.js';
import { SPACES, ROOM } from './spaces.js';
export { SPACES };

const LOOK = `
uniform sampler2D uG,uM,uProj; uniform vec2 uRes; uniform float uAmb,uNoise,uSeed,uGain,uFlip,uCont; uniform vec3 uSky; out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 s=gl_FragCoord.xy/uRes; if(uFlip>.5) s.y=1.-s.y;
  if(uCont>0.){ s=(s-.5)*vec2(uCont>1.?1.:uCont,uCont>1.?1./uCont:1.)+.5; }
  vec4 g=texture(uG,s),m=texture(uM,s); vec2 uv=g.xy+.5; vec3 al=m.rgb*m.rgb;
  vec3 L=pow(texture(uProj,uv).rgb,vec3(2.2))*g.z; vec3 c=al*(L+uAmb*uSky*m.a);
  c=pow(c*uGain,vec3(1./2.2)); c+=(h21(gl_FragCoord.xy+uSeed)+h21(gl_FragCoord.yx*1.3+uSeed*1.7)-1.)*uNoise; o=vec4(c,1); }`;

export class Room {
  constructor(canvas, engine, { w = 960, h = 540, set = 'chapel' } = {}) {
    this.canvas = canvas; this.e = engine; this.w = w; this.h = h; engine.offscreen = true;
    const G = this.gl = new GL(canvas), g = G.g, F = G.floatRT ? 'RGBA32F' : 'RGBA16F';
    const S = this.space = SPACES.find(x => x.id === set) || SPACES[0], asp = w / h; this.look = G.prog(LOOK); const room = G.prog(ROOM(S));
    this.g0 = G.target({ w, h, ifmt: F, filter: 'NEAREST' }); this.g1 = G.tex({ w, h, filter: 'NEAREST' });
    g.bindFramebuffer(g.FRAMEBUFFER, this.g0.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, this.g1.t, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    G.draw(room, this.g0, w, h, { uRes: [w, h], uPAsp: engine.canvas.width / engine.canvas.height, uCam: S.cam, uAt: asp > 1.2 ? S.at : S.atTall, uLamp: S.lamp, uAim: S.aim, uFit: Math.min(S.fov, asp * S.tall), uZoom: S.zoom });
    this.shot = G.target({ w, h }); this.proj = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.eye = { width: w, height: h, instant: true, pace: 90, luma: async k => this.luma(k), photo: async () => this.photo() };
  }
  render(tgt, w, h, amb, noise) {
    this.gl.image(this.proj, this.e.canvas);
    this.gl.draw(this.look, tgt, w, h, { uG: this.g0, uM: this.g1, uProj: this.proj, uRes: [w, h], uAmb: amb, uNoise: noise, uSeed: Math.random() * 9, uGain: 1.75, uSky: amb > .3 ? [1.02, .95, .86] : [.55, .6, 1], uFlip: tgt ? 0 : 1, uCont: tgt ? 0 : (w / h) / (this.w / this.h) });
  }
  show(amb = .022) { this.render(null, this.canvas.width, this.canvas.height, amb, .010); }
  bytes(noise) { const g = this.gl.g, d = new Uint8Array(this.w * this.h * 4); this.render(this.shot, this.w, this.h, .05, noise); g.bindFramebuffer(g.FRAMEBUFFER, this.shot.f); g.readPixels(0, 0, this.w, this.h, g.RGBA, g.UNSIGNED_BYTE, d); return d; }
  luma(k) { this.show(); const o = new Float32Array(this.w * this.h); for (let f = 0; f < k; f++) { const d = this.bytes(.05); for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (d[j] + d[j + 1] + d[j + 2]) / (3 * k); } return o; }
  photo() { return this.bytes(.02); }
  // for tests: where each camera pixel really lands on the projector
  truth() { const g = this.gl.g, d = new Float32Array(this.w * this.h * 4); g.bindFramebuffer(g.FRAMEBUFFER, this.g0.f); g.readBuffer(g.COLOR_ATTACHMENT0); g.readPixels(0, 0, this.w, this.h, g.RGBA, g.FLOAT, d); return d; }
  // the exact answer, in the shape a scan would give it
  known() {
    const T = this.truth(), n = this.w * this.h, { width: W, height: H } = this.e.size(), d = { w: this.w, h: this.h, projW: W, projH: H, px: new Float32Array(n), py: new Float32Array(n), valid: new Uint8Array(n), light: new Float32Array(n), effCell: [2, 2], coverage: .5, peak: 200 };
    this.e.pattern({ kind: 'soft' }); const p = this.photo();
    for (let i = 0; i < n; i++) { d.px[i] = (T[i * 4] + .5) * W; d.py[i] = (T[i * 4 + 1] + .5) * H; d.valid[i] = T[i * 4 + 2] > .06 ? 1 : 0; d.light[i] = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3; }
    return buildSurface(d, p);
  }
}
