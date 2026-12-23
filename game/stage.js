// Renderer, cameras and the darkroom: bloom, grain, vignette and colour.
import * as T3 from './vendor/three.js';
import { VS, QUAD, FLAT, rt, noiseTex } from './world.js';
import { TALL } from './terrain.js';
export class Stage {
  constructor(canvas, { samples = 4, pr = Math.min(globalThis.devicePixelRatio || 1, 2) } = {}) {
    const gl = this.gl = new T3.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.toneMapping = T3.NoToneMapping; gl.outputColorSpace = T3.LinearSRGBColorSpace; gl.setClearColor(0x000000, 1); this.pr = pr; this.samples = samples;
    this.scene = new T3.Scene(); this.cam = new T3.PerspectiveCamera(30, 1, .1, 80); this.noise = noiseTex(128, 9); this.q = new T3.Mesh(QUAD); this.q.frustumCulled = false; this.qs = new T3.Scene(); this.qs.add(this.q);
    const M = (u, f) => new T3.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false });
    this.down = M({ t: { value: null }, p: { value: new T3.Vector2() }, k: { value: 0 } }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float k; vec3 S(vec2 o){ vec3 c=min(texture2D(t,vUv+o*p).rgb,vec3(24.)); if(k>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(k,k+1.1,l); } return c; } void main(){ vec3 a=S(vec2(-1,-1))+S(vec2(1,-1))+S(vec2(-1,1))+S(vec2(1,1)), b=S(vec2(-2,0))+S(vec2(2,0))+S(vec2(0,-2))+S(vec2(0,2)); gl_FragColor=vec4(a*.17+b*.05+S(vec2(0))*.12,1.); }');
    this.up = M({ t: { value: null }, p: { value: new T3.Vector2() }, a: { value: 1 } }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float a; void main(){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float h=float(i)*.7854; c+=texture2D(t,vUv+vec2(cos(h),sin(h))*p*1.4).rgb; } gl_FragColor=vec4((c*.1+texture2D(t,vUv).rgb*.2)*a,1.); }'); this.up.blending = T3.AdditiveBlending; this.up.transparent = true;
    this.fin = M({ t: { value: null }, b: { value: null }, n: { value: this.noise }, uT: { value: 0 }, uRes: { value: new T3.Vector2() }, uFade: { value: 1 }, uFlash: { value: 0 }, uTilt: { value: 1 }, uHurt: { value: 0 }, uSat: { value: 1 } }, `varying vec2 vUv; uniform sampler2D t,b,n; uniform float uT,uFade,uFlash,uTilt,uHurt,uSat; uniform vec2 uRes;
      vec3 film(vec3 x){ x=max(vec3(0.),x-.0015); return (x*(6.2*x+.5))/(x*(6.2*x+1.7)+.06); }
      void main(){ vec2 c=vUv-.5; float r=dot(c,c); vec2 o=c*r*.010*uTilt; vec3 col=vec3(texture2D(t,vUv+o).r,texture2D(t,vUv).g,texture2D(t,vUv-o).b); vec3 g=texture2D(b,vUv).rgb; col+=g*.62; col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,uSat);
        col*=mix(1.,smoothstep(1.15,.22,r*2.1),.85*uTilt); col+=vec3(.55,.0,.03)*uHurt*smoothstep(.12,.55,r)*1.2; col=film(col*1.05); col=pow(col,vec3(1./1.06)); col+=(texture2D(n,vUv*uRes/128.+fract(uT*vec2(7.13,3.71))).r-.5)*.030*uTilt; col=mix(col,vec3(1.,.96,.95),uFlash); gl_FragColor=vec4(col*uFade,1.); }`);
    this.size(canvas.clientWidth || 1280, canvas.clientHeight || 720);
  }
  // a set of darkroom trays: one for the screen, and a second for the wall when a projector is on
  pipe(W, H, samples = this.samples) { const hdr = rt(W, H, { samples, depthBuffer: true }), mips = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { mips.push(rt(a, b)); a >>= 1; b >>= 1; } return { W, H, hdr, mips, free() { hdr.dispose(); mips.forEach(m => m.dispose()); } }; }
  size(w, h, pr = this.pr) { this.pr = pr; const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)); if (this.W === W && this.H === H) return; this.W = W; this.H = H; this.gl.setSize(W, H, false); this.main?.free(); this.main = this.pipe(W, H); this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); }
  // Every program is asked for at once, and the page stays awake until they are there. On Windows that takes a few seconds the first time
  async ready() { const gl = this.gl, all = [gl.compileAsync(this.scene, this.cam)]; for (const m of [this.down, this.up, this.fin]) { this.q.material = m; all.push(gl.compileAsync(this.qs, FLAT)); } await Promise.all(all); }
  blit(m, to) { this.q.material = m; this.gl.setRenderTarget(to); this.gl.render(this.qs, FLAT); }
  render(t, cam = this.cam, { pipe = this.main, tilt = 1 } = {}) {
    const gl = this.gl, { hdr, mips: M } = pipe; gl.setRenderTarget(hdr); gl.clear(); gl.render(this.scene, cam); const D = this.down.uniforms, U = this.up.uniforms; let src = hdr; gl.autoClear = false;
    for (let i = 0; i < M.length; i++) { D.t.value = src.texture; D.p.value.set(1 / src.width, 1 / src.height); D.k.value = i ? 0 : .85; this.blit(this.down, M[i]); src = M[i]; } for (let i = M.length - 1; i > 0; i--) { U.t.value = M[i].texture; U.p.value.set(1 / M[i].width, 1 / M[i].height); U.a.value = [0, .75, .8, .85, .9, .95][i]; this.blit(this.up, M[i - 1]); }
    const F = this.fin.uniforms; F.t.value = hdr.texture; F.b.value = M[0].texture; F.uT.value = t; F.uTilt.value = tilt; F.uRes.value.set(pipe.W, pipe.H); gl.setRenderTarget(null); if (pipe !== this.main) gl.setViewport(0, 0, pipe.W, pipe.H); this.blit(this.fin, null); if (pipe !== this.main) gl.setViewport(0, 0, this.W, this.H); gl.autoClear = true; gl.setRenderTarget(null);
  }
  // frame a point of the picture; zoom 1 shows all of it
  frame(x, y, zoom, T, sway = [0, 0]) { const c = this.cam, a = c.aspect, f = Math.tan(c.fov * Math.PI / 360), fit = Math.max(TALL / 2 / f, T.W / 2 / f / a) * 1.09, d = fit / zoom, hw = d * f * a, hh = d * f; const X = T.W / 2 + .5, lim = (v, lo, hi) => lo > hi ? Math.max(hi, Math.min(lo, v)) : Math.max(lo, Math.min(hi, v)); x = lim(x, -X + hw, X - hw); y = lim(y, hh - 1.1, TALL + .5 - hh); c.position.set(x + sway[0], y + sway[1], d); c.lookAt(x + sway[0] * .25, y + sway[1] * .25, 0); return { x, y, d }; }
}
