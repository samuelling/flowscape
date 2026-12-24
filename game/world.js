// The scanned surface as a drawing: chalk on dark paper, strokes that follow the relief, shown only where light falls. Blood is the one thing with gloss.
import * as T3 from './vendor/three.js';
import { TALL, blur } from './terrain.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const QUAD = new T3.PlaneGeometry(2, 2), FLAT = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return v => { f[0] = v; const x = u[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112; if (e <= 0) return s; if (e > 30) return s | 0x7bff; return s | (e << 10) | ((x >> 13) & 0x3ff); }; })();
export function noiseTex(n = 256, seed = 1) { let s = seed * 16807 % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647, d = new Uint8Array(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = r() * 256; const t = new T3.DataTexture(d, n, n); t.wrapS = t.wrapT = T3.RepeatWrapping; t.minFilter = T3.LinearMipmapLinearFilter; t.magFilter = T3.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
export const rt = (w, h, o = {}) => new T3.WebGLRenderTarget(w, h, { type: T3.HalfFloatType, format: T3.RGBAFormat, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: false, ...o });
export const NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2+1.); }`;

export class World {
  constructor(gl, T, { quality = 1 } = {}) {
    this.gl = gl; this.T = T; const w = T.w, h = T.h, n = w * h; this.noise = noiseTex(256, 5); this.time = 0;
    // slopes, hollows and a direction for the hand to follow
    { const m0 = Float32Array.from(T.ok), near = blur(blur(m0, w, h, 9), w, h, 6), fill = this.fill = new Uint8Array(n), Zf = Float32Array.from(T.zs); let a = Zf.map((v, j) => v * m0[j]), c = m0; for (const r of [3, 6, 12, 20]) { const za = blur(a, w, h, r), ca = blur(c, w, h, r); for (let j = 0; j < n; j++) if (!T.ok[j] && !fill[j] && near[j] > .30 && ca[j] > .04) { Zf[j] = za[j] / ca[j]; fill[j] = 1; } } this.Z = Zf; }
    const Z = this.Z, ok = T.ok.map((v, j) => v || this.fill[j]);
    const sx = w / T.W * TALL / 10, sy = h / 10, gx = new Float32Array(n), gy = new Float32Array(n), b1 = blur(Z, w, h, 5), b2 = blur(Z, w, h, 14), m = Float32Array.from(ok), soft = blur(m, w, h, 3), lit = blur(Float32Array.from(T.ok), w, h, 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x, l = x ? j - 1 : j, r = x < w - 1 ? j + 1 : j, u = y ? j - w : j, d = y < h - 1 ? j + w : j; gx[j] = (Z[r] - Z[l]) * .5 * sx; gy[j] = (Z[u] - Z[d]) * .5 * sy; }
    const xx = gx.map(v => v * v), yy = gy.map(v => v * v), xy = gx.map((v, i) => v * gy[i]), mix = r => [xx, yy, xy].map(a => blur(blur(a, w, h, r), w, h, r)), A = mix(3), B = mix(16); let lm = 0, lc = 0; for (let j = 0; j < n; j += 3) if (T.ok[j]) { lm += T.L[j]; lc++; } lm = lm / (lc || 1) || .5;
    const g1 = new Uint16Array(n * 4), g2 = new Uint8Array(n * 4), g3 = new Uint8Array(n * 4), Lb = blur(T.L, w, h, 1), Ld = blur(T.L, w, h, 6);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const j = y * w + x, q = ((h - 1 - y) * w + x) * 4, a = A[0][j] + B[0][j] * .3 + .0008, b = A[1][j] + B[1][j] * .3 + .0016, c = A[2][j] + B[2][j] * .3 + .0010, th = .5 * Math.atan2(2 * c, a - b) + Math.PI / 2;
      g1[q] = half(Z[j]); g1[q + 1] = half(gx[j]); g1[q + 2] = half(gy[j]); g1[q + 3] = half(lit[j]);
      const ao = clamp(1 - 1.5 * Math.max(0, b1[j] - Z[j]) - .9 * Math.max(0, b2[j] - Z[j])), L1 = x > 1 && x < w - 2 && y > 1 && y < h - 2 ? Math.hypot(Lb[j + 2] - Lb[j - 2], Lb[j + 2 * w] - Lb[j - 2 * w]) : 0, e = clamp(Math.hypot(gx[j], gy[j]) * .55), sh = clamp((soft[j] - .5) * 2);
      g2[q] = 255 * Math.max(e, clamp(L1 * 2.4) * .75) * sh; g2[q + 1] = 255 * clamp(.5 + .55 * (T.L[j] - Ld[j]) + .28 * (T.L[j] / lm - 1)); g2[q + 2] = 255 * ao; g2[q + 3] = 255 * sh; g3[q] = 127.5 + 127 * Math.cos(2 * th); g3[q + 1] = 127.5 + 127 * Math.sin(2 * th); g3[q + 2] = 255 * clamp(Math.sqrt(A[0][j] + A[1][j]) * 1.4); g3[q + 3] = 255;
    }
    const tex = (d, type) => { const t = new T3.DataTexture(d, w, h, T3.RGBAFormat, type); t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; return t; };
    this.geo = tex(g1, T3.HalfFloatType); this.mis = tex(g2, T3.UnsignedByteType); const dir = tex(g3, T3.UnsignedByteType), k = quality < 1 ? 2 : 4;
    this.light = rt(w, h); this.shade = rt(w, h, { type: T3.UnsignedByteType, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }); this.blood = rt(w * 2, h * 2); this.ink = rt(w * k, h * k, { type: T3.UnsignedByteType });
    // the strokes: noise smeared along the contours, once
    this.strokes = rt(w * k, h * k, { type: T3.UnsignedByteType, generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }); this.strokes.texture.anisotropy = 4;
    this.pass(new T3.ShaderMaterial({ vertexShader: VS, uniforms: { uDir: { value: dir }, uNoise: { value: this.noise }, uPx: { value: new T3.Vector2(1 / (w * k), 1 / (h * k)) }, uN: { value: new T3.Vector2(w * k / 256, h * k / 256) } }, fragmentShader: `varying vec2 vUv; uniform sampler2D uDir,uNoise; uniform vec2 uPx,uN; ${NOISE}
      vec2 dirAt(vec2 p,float a){ vec2 c=texture2D(uDir,p).xy*2.-1.; float t=.5*atan(c.y,c.x)+a+(vn(p*vec2(17.,11.))-.5)*.35; return vec2(cos(t),sin(t)); }
      float lic(vec2 p0,float a,float scale,float len){ float s=0.,w=0.; for(int k=-1;k<=1;k+=2){ vec2 p=p0, d=dirAt(p,a)*float(k); for(int i=0;i<22;i++){ float f=1.-float(i)/22.; float n=texture2D(uNoise,p*uN*scale).r; s+=n*f; w+=f; vec2 e=dirAt(p,a); if(dot(e,d)<0.) e=-e; d=e; p+=d*uPx*len; } } return s/w; }
      void main(){ float a=lic(vUv,0.,.46,1.5), b=lic(vUv+.13,.72,.40,1.35), c=lic(vUv+.37,0.,.22,2.2); float sp=smoothstep(.36,.64,a),sq=smoothstep(.36,.64,b),sr=smoothstep(.38,.62,c); float tooth=.5*texture2D(uNoise,vUv*uN*.8).g+.3*texture2D(uNoise,vUv*uN*.37+.3).g+.2*texture2D(uNoise,vUv*uN*.17+.6).g; gl_FragColor=vec4(sp,sq,sr,tooth); }` }), this.strokes); dir.dispose();
    for (const t of [this.blood, this.ink, this.light, this.shade]) this.clear(t);
    // the wall itself
    const step = quality < 1 ? 2 : 1, cw = Math.floor((w - 1) / step), ch = Math.floor((h - 1) / step), g = new T3.BufferGeometry(), P = new Float32Array((cw + 1) * (ch + 1) * 3), U = new Float32Array((cw + 1) * (ch + 1) * 2), I = new Uint32Array(cw * ch * 6); let i = 0;
    for (let y = 0; y <= ch; y++) for (let x = 0; x <= cw; x++) { const a = y * (cw + 1) + x, X = x * step, Y = y * step; P[a * 3] = T.wx(X); P[a * 3 + 1] = T.wy(Y); P[a * 3 + 2] = Z[Y * w + X]; U[a * 2] = (X + .5) / w; U[a * 2 + 1] = 1 - (Y + .5) / h; }
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const a = y * (cw + 1) + x, X = x * step, Y = y * step; if (!ok[Y * w + X] && !ok[Math.min(h - 1, Y + step) * w + Math.min(w - 1, X + step)]) continue; I[i++] = a; I[i++] = a + cw + 1; I[i++] = a + 1; I[i++] = a + 1; I[i++] = a + cw + 1; I[i++] = a + cw + 2; }
    g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('uv', new T3.BufferAttribute(U, 2)); g.setIndex(new T3.BufferAttribute(I.slice(0, i), 1));
    this.uni = { uGeo: { value: this.geo }, uMis: { value: this.mis }, uStroke: { value: this.strokes.texture }, uLight: { value: this.light.texture }, uShade: { value: this.shade.texture }, uBlood: { value: this.blood.texture }, uInk: { value: this.ink.texture }, uNoise: { value: this.noise }, uT: { value: 0 }, uDry: { value: -1 }, uPaper: { value: 1 }, uMoon: { value: 1 }, uPx: { value: new T3.Vector2(1 / w, 1 / h) }, uSize: { value: new T3.Vector2(T.W, TALL) }, uWash: { value: 0 } };
    this.mat = new T3.ShaderMaterial({ uniforms: this.uni, vertexShader: 'varying vec2 vUv; varying vec3 vV; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vV=-p.xyz; vec4 q=projectionMatrix*p, r=projectionMatrix*vec4(p.xy,p.z-.42,1.); q.z=r.z/r.w*q.w; gl_Position=q; }', fragmentShader: `varying vec2 vUv; varying vec3 vV; uniform sampler2D uGeo,uMis,uStroke,uLight,uShade,uBlood,uInk,uNoise; uniform float uT,uDry,uPaper,uMoon,uWash; uniform vec2 uPx,uSize; ${NOISE}
      float lum(vec3 c){ return dot(c,vec3(.3,.5,.2)); }
      void main(){
        vec4 g=texture2D(uGeo,vUv), m=texture2D(uMis,vUv), K=texture2D(uStroke,vUv); if(m.a<.02&&uPaper>.5) discard;
        vec3 L=texture2D(uLight,vUv).rgb; vec2 e=uPx*4.; float l=lum(L), lx=lum(texture2D(uLight,vUv+vec2(e.x,0.)).rgb)-lum(texture2D(uLight,vUv-vec2(e.x,0.)).rgb), ly=lum(texture2D(uLight,vUv+vec2(0.,e.y)).rgb)-lum(texture2D(uLight,vUv-vec2(0.,e.y)).rgb);
        vec3 N=normalize(vec3(-g.yz*.95,1.)), D=normalize(vec3(vec2(lx,ly)*(9./(l+.12)),1.)); float ao=m.b, sh=1.-.72*(.6*textureLod(uShade,vUv,2.2).r+.4*textureLod(uShade,vUv,3.6).r);
        float mo=dot(N,normalize(vec3(-.62,.66,.52))); float moon=uMoon*sh*(.46*pow(max(mo,0.),2.2)+.10*max(mo+.35,0.))*(.35+.65*ao); float near=l*(.30+.95*max(dot(N,D),0.))*(.45+.55*ao);
        float tone=(moon+near*.62)*(.45+1.1*m.g)*(.25+.75*g.a); float t=1.-exp(-tone*1.55);
        // white chalk: more of the stroke catches as the light grows; a second direction joins it in the brightest places
        float tooth=K.a, s1=K.r*.72+K.b*.28; float c1=smoothstep(1.02-t*1.02,1.22-t*.94,s1*.78+tooth*.42), c2=smoothstep(1.34-t,1.5-t*.9,K.g*.75+tooth*.4); float edge=smoothstep(.20,.62,m.r)*smoothstep(.30,.60,tooth+.25*K.r)*(.10+.95*t);
        float chalk=clamp(c1*.80+c2*.42+edge*.65,0.,1.25);
        // a dark blue stroke in the half shadow, with a breath of red chalk where it is warmest
        float mid=smoothstep(.05,.18,t)*smoothstep(.62,.26,t); float red=mid*smoothstep(.50,.80,K.g*.7+tooth*.42)*.55;
        vec3 paper=mix(vec3(.0060,.0045,.0200),vec3(.0200,.0135,.0600),smoothstep(0.,.9,t)+.10*(tooth-.5))*(.72+.5*fbm(vUv*uSize*1.7)); vec3 tint=mix(vec3(.62,.68,1.),L/max(l,.001),clamp(near*1.6/(tone+.02),0.,1.)*.86);
        vec3 col=paper*uPaper; col+=mix(vec3(.055,.052,.185),vec3(.20,.035,.050),smoothstep(.55,.95,K.b)*.35)*red*(.30+1.3*t)*(uPaper*.6+.4); col+=tint*chalk*(.035+.62*t*t+.22*t);
        // what she has drawn stays on the wall
        vec4 I=texture2D(uInk,vUv); float ik=I.a*smoothstep(.22,.62,tooth+.30*I.a); col=mix(col,I.rgb*(.30+.9*t),ik*.8);
        // blood
        vec2 bp=vUv; vec4 B=texture2D(uBlood,bp); vec2 q=uPx*.75; float hx=texture2D(uBlood,bp+vec2(q.x,0.)).r-texture2D(uBlood,bp-vec2(q.x,0.)).r, hy=texture2D(uBlood,bp+vec2(0.,q.y)).r-texture2D(uBlood,bp-vec2(0.,q.y)).r; float th=smoothstep(.10,.34,B.r+.10*(tooth-.5));
        if(th>.002){ float age=uT-B.g, dry=max(smoothstep(6.,38.,age)*.75,step(B.g,uDry)); vec3 n=normalize(vec3(-g.yz*.6-vec2(hx,hy)*(2.6-1.6*dry),1.)), v=normalize(vV); vec3 h1=normalize(normalize(vec3(-.62,.75,.62))+v), h2=normalize(normalize(vec3(.8,.25,.5))+v), h3=normalize(D+v);
          float wet=1.-dry; float sp=wet*smoothstep(.25,.8,B.r)*(1.6*pow(max(dot(n,h1),0.),120.)+.8*pow(max(dot(n,h2),0.),70.)+l*1.2*pow(max(dot(n,h3),0.),60.)); float body=.10+.75*t+.35*l; vec3 deep=mix(vec3(.30,.004,.016),vec3(.085,.001,.008),smoothstep(.25,.95,B.r)*wet); vec3 bl=deep*(.35+1.5*body)+vec3(1.,.72,.70)*sp; vec3 dr=vec3(.30,.035,.022)*(.25+t)*smoothstep(.30,.72,tooth+.35*K.r); col=mix(col,mix(bl,mix(col,dr,.75),dry*.85),th); }
        gl_FragColor=vec4(col*m.a*(1.-uWash),1.); }` });
    this.mesh = new T3.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    // sprites that paint light, blood and ink into the maps, in world units
    this.cam = new T3.OrthographicCamera(-T.W / 2, T.W / 2, TALL, 0, -10, 10); this.cam.position.z = 5; this.cam.updateMatrixWorld();
    this.lamps = this.sprites(96, T3.AdditiveBlending, 'float d=length(vP); float a=max(0.,1.-d); gl_FragColor=vec4(vC.rgb*(a*a*(.35+.65*a)+.6*exp(-d*d*26.)),1.);');
    this.drops = this.sprites(700, T3.CustomBlending, 'float d=length(vP); float a=smoothstep(1.,.15,d); if(a<.01) discard; gl_FragColor=vec4(a*vC.r,vC.g,0.,1.);'); Object.assign(this.drops.mesh.material, { blendEquation: T3.MaxEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor });
    this.dots = this.sprites(900, T3.CustomBlending, 'float d=length(vP); float a=smoothstep(1.,.35,d)*vC.a; gl_FragColor=vec4(vC.rgb*a,a);'); Object.assign(this.dots.mesh.material, { blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor });
    this.scene = new T3.Scene(); this.scene.add(this.lamps.mesh); this.extra = new T3.Group(); this.scene.add(this.extra); this.bs = new T3.Scene(); this.bs.add(this.drops.mesh); this.is = new T3.Scene(); this.is.add(this.dots.mesh);
  }
  sprites(max, blending, body) {
    const g = new T3.InstancedBufferGeometry(), q = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]); g.setAttribute('position', new T3.BufferAttribute(q, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4), C = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4); A.setUsage(T3.DynamicDrawUsage); C.setUsage(T3.DynamicDrawUsage); g.setAttribute('aA', A); g.setAttribute('aC', C); g.instanceCount = 0;
    const m = new T3.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending, vertexShader: 'attribute vec4 aA,aC; varying vec2 vP; varying vec4 vC; void main(){ vP=position.xy; vC=aC; float c=cos(aA.w),s=sin(aA.w); vec2 p=position.xy*aA.z; gl_Position=projectionMatrix*viewMatrix*vec4(aA.xy+mat2(c,s,-s,c)*p,0.,1.); }', fragmentShader: `varying vec2 vP; varying vec4 vC; void main(){ ${body} }` });
    const mesh = new T3.Mesh(g, m); mesh.frustumCulled = false; let n = 0; return { mesh, max, reset() { n = 0; }, add(x, y, r, c0, c1 = 0, c2 = 0, c3 = 1, rot = 0) { if (n >= max) return; A.array.set([x, y, r, rot], n * 4); C.array.set([c0, c1, c2, c3], n * 4); n++; }, flush() { g.instanceCount = n; A.needsUpdate = C.needsUpdate = true; return n; } };
  }
  pass(mat, target) { const q = this.q ||= new T3.Mesh(QUAD), s = this.qs ||= new T3.Scene().add(this.q); q.material = mat; q.frustumCulled = false; const old = this.gl.getRenderTarget(); this.gl.setRenderTarget(target); this.gl.render(s, FLAT); this.gl.setRenderTarget(old); }
  clear(t, c = 0, a = 0) { const old = this.gl.getRenderTarget(), oc = this.gl.getClearColor(new T3.Color()), oa = this.gl.getClearAlpha(); this.gl.setRenderTarget(t); this.gl.setClearColor(c, a); this.gl.clear(true, true, false); this.gl.setRenderTarget(old); this.gl.setClearColor(oc, oa); }
  drawInto(scene, target, clear) { const g = this.gl, old = g.getRenderTarget(), ac = g.autoClear; g.autoClear = false; g.setRenderTarget(target); if (clear) { const oc = g.getClearColor(new T3.Color()), oa = g.getClearAlpha(); g.setClearColor(0, 0); g.clear(true, true, false); g.setClearColor(oc, oa); } g.render(scene, this.cam); g.setRenderTarget(old); g.autoClear = ac; }
  // once a frame: lights are repainted, blood and ink only add
  update(t) { this.uni.uT.value = t; this.lamps.flush(); this.drawInto(this.scene, this.light, true); this.lamps.reset(); if (this.drops.flush()) this.drawInto(this.bs, this.blood, false); this.drops.reset(); if (this.dots.flush()) this.drawInto(this.is, this.ink, false); this.dots.reset(); }
  lamp(x, y, r, c, k = 1) { this.lamps.add(x, y, r, c[0] * k, c[1] * k, c[2] * k); }
  wet(x, y, r, a = 1) { this.drops.add(x, y, r, a, this.uni.uT.value); }
  mark(x, y, r, c, a = 1) { this.dots.add(x, y, r, c[0], c[1], c[2], a); }
  dispose() { for (const t of [this.light, this.shade, this.blood, this.ink, this.strokes, this.geo, this.mis, this.noise]) t.dispose(); this.mesh.geometry.dispose(); this.mat.dispose(); }
}
