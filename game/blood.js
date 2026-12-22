// Blood and dust. Drops fly in three dimensions, land on the stone where they meet it, and the main run follows the path the rules worked out.
import * as T3 from './vendor/three.js';
import { R } from './rules.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
export class Blood {
  constructor(world, max = 900) {
    this.w = world; this.T = world.T; this.max = max; this.runs = []; this.p = []; const g = this.g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const mk = n => { const a = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.A = mk('aA'); this.B = mk('aB'); this.C = mk('aC'); g.instanceCount = 0;
    // aA: place + size, aB: stretch direction + kind, aC: colour + alpha. kind 0 blood, 1 dust, 2 spark, 3 petal
    this.mesh = new T3.Mesh(g, new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 aA,aB,aC; varying vec2 vP; varying vec4 vC; varying float vK; void main(){ vP=position.xy; vC=aC; vK=aB.w; vec4 c=viewMatrix*vec4(aA.xyz,1.); vec2 d=(viewMatrix*vec4(aB.xyz,0.)).xy; float l=length(d); vec2 u=l>1e-4?d/l:vec2(0.,1.); float s=1.+min(l,3.2); vec2 q=vec2(position.x,position.y*s)*aA.w; if(vK>2.5){ float a=aB.x; q=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(.62*aB.y,1.))*aA.w; u=vec2(0.,1.); } c.xy+=vec2(u.y,-u.x)*q.x+u*q.y; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vK; void main(){ float d=length(vP); if(vK<.5){ if(d>1.) discard; float z=sqrt(1.-d*d); vec3 n=vec3(vP,z); float s=pow(max(dot(n,normalize(vec3(-.45,.60,.66))),0.),26.); vec3 c=mix(vec3(.060,.0006,.005),vec3(.40,.004,.018),z*.8+.2*n.y)+vec3(1.,.70,.68)*s*.9; float a=smoothstep(1.,.86,d); gl_FragColor=vec4(c*a,a); } else if(vK<1.5){ float a=exp(-d*d*3.2)*(1.-d)*vC.a; if(d>1.) discard; gl_FragColor=vec4(vC.rgb*a,a*.75); } else if(vK<2.5){ float a=max(0.,1.-abs(vP.x))*max(0.,1.-abs(vP.y)); gl_FragColor=vec4(vC.rgb*a*a*vC.a*3.,0.); } else { float e=length(vP*vec2(1.+.45*vP.y,1.)); if(e>1.) discard; vec3 c=vC.rgb*(.28+.72*(.5+.5*vP.y))*(1.-.45*smoothstep(.0,.12,.12-abs(vP.x))); float a=smoothstep(1.,.9,e)*vC.a; gl_FragColor=vec4(c*a,a); } }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  spawn(o) { if (this.p.length < this.max) this.p.push(o); }
  // one cut: a fan of streaks along the blade's direction, a mist, and the run that will bloom
  spill(x, y, z, dx, dy, track, power = 1) {
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const cy = y + R.chest, n = Math.round(70 * power);
    for (let i = 0; i < n; i++) { const a = (Math.random() + Math.random() - 1) * .62, c = Math.cos(a), s = Math.sin(a), v = (2.2 + 7.5 * Math.random() ** 1.7) * Math.cos(a * 1.4); this.spawn({ k: 0, x: x + dx * .1, y: cy + rnd(.22, -.22), z: z + rnd(.12, -.05), vx: (dx * c - dy * s) * v, vy: (dy * c + dx * s) * v + rnd(1.5), vz: rnd(1.0, -.9), r: .012 + .042 * Math.random() ** 2.6, g: 9, life: 2.6, t: 0 }); }
    // the fling itself: a few long tapering strokes laid straight on the stone
    for (let q = 0; q < 6; q++) { const a = (q - 2.5) * .13 + rnd(.12, -.12), c = Math.cos(a), s = Math.sin(a), L = R.fling * (.45 + .75 * Math.random()) * (1 - Math.abs(q - 2.5) * .10), w = .030 + .038 * Math.random(); this.runs.push({ kind: 'streak', x, y: cy, dx: dx * c - dy * s, dy: dy * c + dx * s, L, w, s: 0, v: 13, seed: rnd(20), at: .02 * q }); }
    if (track) this.runs.push({ kind: 'track', P: track.P, fl: track.fl, i: 0, f: 0, seed: rnd(20), done: false, at: .06, on: track });
    return this.runs.at(-1);
  }
  // extra runs that find their own way down the relief
  weep(x, y, w = .05, len = 2) { this.runs.push({ kind: 'weep', x, y, vx: 0, w, len, s: 0, seed: rnd(20), at: rnd(.3), v: rnd(1.6, .5) }); }
  dust(x, y, z, n = 14, c = [.75, .76, .92], sp = 1.2) { for (let i = 0; i < n; i++) { const a = rnd(6.283), v = rnd(sp); this.spawn({ k: 1, x: x + rnd(.2, -.2), y: y + rnd(.15, -.05), z: z + rnd(.2), vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v * .7, vz: rnd(.4), r: rnd(.22, .07), g: -.15, life: rnd(1.1, .5), t: 0, c, a: .30, drag: 2.5, grow: .35 }); } }
  sparks(x, y, z, dx = 0, n = 8, c = [1.6, 1.25, .8]) { for (let i = 0; i < n; i++) this.spawn({ k: 2, x, y, z, vx: -dx * rnd(3) + rnd(1.4, -1.4), vy: rnd(3.2, .5), vz: rnd(1.5), r: rnd(.022, .008), g: 9, life: rnd(.45, .15), t: 0, c, a: 1 }); }
  petals(x, y, z, n = 16, up = 1.6) { for (let i = 0; i < n; i++) this.spawn({ k: 3, x: x + rnd(.35, -.35), y: y + rnd(.3), z: z + rnd(.35), vx: rnd(1.5, -1.5), vy: rnd(up, .2), vz: rnd(.8), r: rnd(.075, .035), g: .55, life: rnd(4.5, 2), t: 0, a: 1, rot: rnd(6.28), w: rnd(3, -3), sway: rnd(6), drag: 1.1, c: [.62, .012, .032] }); }
  chips(x, y, z, dx, dy, n = 12) { for (let i = 0; i < n; i++) this.spawn({ k: 3, x: x + rnd(.15, -.15), y: y + rnd(.3, -.3), z: z + rnd(.2), vx: dx * rnd(2.5) + rnd(1.4, -1.4), vy: dy * rnd(2) + rnd(2.4, .2), vz: rnd(1.6), r: rnd(.045, .014), g: 8, life: rnd(1.1, .5), t: 0, a: 1, rot: rnd(6.28), w: rnd(16, -16), sway: rnd(6), drag: .3, c: [.62, .60, .64] }); }
  update(dt, t) {
    const { T, w: W } = this;
    for (let i = this.runs.length - 1; i >= 0; i--) {
      const r = this.runs[i]; if ((r.at -= dt) > 0) continue;
      if (r.kind === 'streak') { let go = r.v * dt; while (go > 0 && r.s < r.L) { r.s += .022; go -= .022; const f = r.s / r.L, x = r.x + r.dx * r.s, y = r.y + r.dy * r.s - .16 * r.s * r.s / R.fling, br = Math.sin(r.s * 31 + r.seed) + Math.sin(r.s * 13 + r.seed * 3); if (f > .45 && br < -.3 - (1 - f)) continue; W.wet(x, y, r.w * (1.15 - .85 * f) * (1 + .22 * br), .85); if (f > .98) W.wet(x, y, r.w * .85, 1); } if (r.s >= r.L) { if (Math.random() < .5) this.weep(r.x + r.dx * r.L * rnd(.9, .4), r.y + r.dy * r.L * .7 - .1, r.w * .5, rnd(.9, .3)); this.runs.splice(i, 1); } }
      else if (r.kind === 'track') { const P = r.P; let go = (r.i < r.fl ? 9 : 2.6) * dt; while (go > 0 && r.i < P.length - 1) { const a = P[r.i], b = P[r.i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || .001; r.f += .02 / L; go -= .02; if (r.f >= 1) { r.f = 0; r.i++; continue; } const x = a[0] + (b[0] - a[0]) * r.f, y = a[1] + (b[1] - a[1]) * r.f, fly = r.i < r.fl, k = r.i / P.length; if (fly) { if (Math.sin(k * 60 + r.seed) > -.2) W.wet(x, y, .034 + .022 * Math.sin(k * 23 + r.seed), .8); } else W.wet(x, y, .052 + .014 * Math.sin(y * 9 + r.seed) - .012 * k, 1); r.x = x; r.y = y; } if (r.i >= P.length - 1) { for (let q = 0; q < 14; q++) W.wet(P.at(-1)[0] + rnd(.30, -.30) * (r.on.on === 'stone' ? 1 : .5), P.at(-1)[1] + rnd(.05, -.05), rnd(.11, .04), 1); r.done = true; this.runs.splice(i, 1); } }
      else { let go = r.v * dt * (1 - .6 * r.s / r.len); while (go > 0 && r.s < r.len) { const g = (T.z(r.x + .1, r.y) - T.z(r.x - .1, r.y)) / .2; r.vx = r.vx * .85 + clamp(-g * .5, -.8, .8) * .15; r.x += r.vx * .02; r.y -= .02; r.s += .02; go -= .02; if (!T.lit(r.x, r.y)) { r.s = r.len; break; } W.wet(r.x, r.y, r.w * (1.1 - .5 * r.s / r.len) * (1 + .15 * Math.sin(r.y * 17 + r.seed)), .95); } if (r.s >= r.len) { W.wet(r.x, r.y - .01, r.w * 1.25, 1); this.runs.splice(i, 1); } }
    }
    let n = 0; const { A, B, C } = this;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i]; p.t += dt; const dr = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.g * dt; if (p.k === 3) { p.rot += p.w * dt; p.vx += Math.sin(p.t * 2.3 + p.sway) * dt * 1.6; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.t > p.life || p.y < -1) { this.p[i] = this.p.at(-1); this.p.pop(); continue; }
      if (p.k === 0 && p.t > .05 && T.lit(p.x, p.y) && p.z < T.z(p.x, p.y) + .02) { const v = Math.hypot(p.vx, p.vy), k = Math.min(4, 1 + Math.floor(v * .28)); for (let q = 0; q < k; q++) W.wet(p.x + p.vx / (v || 1) * q * p.r * .9, p.y + p.vy / (v || 1) * q * p.r * .9, p.r * (1.5 - .28 * q), .9); if (p.r > .036 && Math.random() < .5) this.weep(p.x, p.y, p.r * .62, rnd(.8, .15)); this.p[i] = this.p.at(-1); this.p.pop(); continue; }
      if (p.k === 0) p.vz -= 2.2 * dt; const f = p.t / p.life, fade = p.k === 0 ? 1 : p.k === 3 ? clamp((1 - f) * 3) : 1 - f;
      A.array.set([p.x, p.y, p.z, p.r + (p.grow || 0) * p.t], n * 4); if (p.k === 3) B.array.set([p.rot, Math.cos(p.t * 2.1 + p.sway) * .8 + .35, 0, 3], n * 4); else { const q = p.k === 0 ? .20 : p.k === 2 ? .9 : 0; B.array.set([p.vx * q, p.vy * q, p.vz * q, p.k], n * 4); } const c = p.c || [1, 1, 1]; C.array.set([c[0], c[1], c[2], (p.a ?? 1) * fade], n * 4); n++;
    }
    this.g.instanceCount = n; A.needsUpdate = B.needsUpdate = C.needsUpdate = true;
  }
  clear() { this.p.length = 0; this.runs.length = 0; }
}
