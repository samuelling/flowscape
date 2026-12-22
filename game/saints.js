// Marble saints with a lantern for an eye. They turn to look, they are cut along the line she drew, and inside they are garnet.
import * as T3 from './vendor/three.js';
import { rim } from './dancer.js';
import { NOISE } from './world.js';
import { R } from './rules.js';
const V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const GOLD = [1.35, .86, .32];

// ---- cut a closed mesh with a plane (n·p = c). Returns two halves, each with its wound closed by a cap.
export function slice(g, n, c) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, I = g.index.array, S = [{ p: [], n: [], u: [], c: [] }, { p: [], n: [], u: [], c: [] }], edge = [];
  const push = (o, v) => { o.p.push(v[0], v[1], v[2]); o.n.push(v[3], v[4], v[5]); o.u.push(v[6], v[7]); o.c.push(0); }, get = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]], lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), d = v => v[0] * n.x + v[1] * n.y + v[2] * n.z - c;
  for (let i = 0; i < I.length; i += 3) {
    const T = [get(I[i]), get(I[i + 1]), get(I[i + 2])], D = T.map(d), up = D.map(x => x >= 0); if (up[0] === up[1] && up[1] === up[2]) { const o = S[up[0] ? 0 : 1]; T.forEach(v => push(o, v)); continue; }
    const k = up[0] !== up[1] && up[0] !== up[2] ? 0 : up[1] !== up[0] && up[1] !== up[2] ? 1 : 2, a = T[k], b = T[(k + 1) % 3], e = T[(k + 2) % 3], da = D[k], db = D[(k + 1) % 3], de = D[(k + 2) % 3], ab = lerp(a, b, da / (da - db)), ae = lerp(a, e, da / (da - de)), lone = S[up[k] ? 0 : 1], pair = S[up[k] ? 1 : 0];
    push(lone, a); push(lone, ab); push(lone, ae); push(pair, ab); push(pair, b); push(pair, e); push(pair, ab); push(pair, e); push(pair, ae); edge.push([ab, ae]);
  }
  if (edge.length > 2) {   // the cap: a fan from the middle of each loop of the wound
    const cen = [0, 0, 0]; for (const [a, b] of edge) for (let i = 0; i < 3; i++) cen[i] += (a[i] + b[i]) / 2 / edge.length;
    for (const [a, b] of edge) for (const s of [0, 1]) { const o = S[s], sg = s ? 1 : -1, m = [n.x * sg, n.y * sg, n.z * sg], ux = (b[0] - a[0]), uy = (b[1] - a[1]), uz = (b[2] - a[2]), vx = cen[0] - a[0], vy = cen[1] - a[1], vz = cen[2] - a[2], f = (uy * vz - uz * vy) * m[0] + (uz * vx - ux * vz) * m[1] + (ux * vy - uy * vx) * m[2], Q = f > 0 ? [a, b, cen] : [b, a, cen]; for (const q of Q) { o.p.push(q[0], q[1], q[2]); o.n.push(...m); o.u.push(0, 0); o.c.push(q === cen ? 1 : .55); } }
  }
  return S.map(o => { if (o.p.length < 9) return null; const h = new T3.BufferGeometry(); h.setAttribute('position', new T3.Float32BufferAttribute(o.p, 3)); h.setAttribute('normal', new T3.Float32BufferAttribute(o.n, 3)); h.setAttribute('uv', new T3.Float32BufferAttribute(o.u, 2)); h.setAttribute('aCap', new T3.Float32BufferAttribute(o.c, 1)); h.computeBoundingBox(); return h; });
}

export class Saints {
  constructor(gltf, env) {
    this.geo = {}; gltf.scene.updateMatrixWorld(true); let m0; gltf.scene.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); this.geo[o.name] = g; m0 = o.material; } });
    const P = { color: new T3.Color(.66, .60, .53), map: m0.map, normalMap: m0.normalMap, normalScale: m0.normalScale, roughnessMap: m0.roughnessMap, metalnessMap: m0.metalnessMap, aoMap: m0.roughnessMap, roughness: 1, metalness: 1, envMap: env, envMapIntensity: .42 }; this.mat = rim(new T3.MeshStandardMaterial(P), [.42, .52, 1.], .75, 2.8);
    // the broken stone: same marble outside, seeds of garnet inside, crumbling to chalk at the end
    this.cutMat = () => { const m = new T3.MeshStandardMaterial({ ...P, side: T3.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uGone = m.userData.gone = { value: 0 }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCap; varying float vCap; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCap=aCap; vO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vCap; varying vec3 vO; uniform float uGone; ${NOISE} vec2 seeds(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),q=o+.5+.36*vec2(h21(i+o)-.5,h21(i+o+7.)-.5)*2.-f; float d=dot(q,q); if(d<a){b=a;a=d;} else if(d<b) b=d; } return vec2(sqrt(a),sqrt(b)-sqrt(a)); }`)
        .replace('#include <opaque_fragment>', `if(fbm(vO.xy*9.+vO.z*7.)*1.15<uGone) discard; float ember=smoothstep(uGone+.07,uGone,fbm(vO.xy*9.+vO.z*7.)*1.15)*step(.001,uGone); if(vCap>.01){ vec2 s=seeds(vO.xz*46.+vO.y*13.); float rind=smoothstep(.56,.66,vCap); vec3 seed=mix(vec3(.20,.001,.010),vec3(.62,.012,.040),smoothstep(.62,.05,s.x)); vec3 pith=vec3(.62,.36,.30); vec3 g=mix(pith*.55,seed,smoothstep(.04,.16,s.y)); g=mix(vec3(.72,.62,.55)*.6,g,rind); float gl=pow(max(0.,1.-s.x*2.2),6.)*rind; outgoingLight=g*(.55+.5*length(directLightSum()))+vec3(1.,.55,.5)*gl*.75; } outgoingLight+=vec3(1.2,.12,.16)*ember;\n#include <opaque_fragment>`).replace(/directLightSum\(\)/g, 'reflectedLight.directDiffuse'); }; return m; };
    // the eye and the halo
    this.eyeMat = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'attribute float aS; varying vec2 vP; varying float vS; void main(){ vP=uv*2.-1.; vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vP; void main(){ float d=length(vP*vec2(1.,1.55)); float a=exp(-d*d*9.)*1.2+exp(-d*d*60.)*4.; gl_FragColor=vec4(vec3(1.5,.95,.36)*a,1.); }' });
    this.haloGeo = new T3.TorusGeometry(.165, .0085, 8, 40); this.haloMat = rim(new T3.MeshStandardMaterial({ color: new T3.Color(1., .66, .24), metalness: 1, roughness: .22, envMap: env, envMapIntensity: 1.3, emissive: new T3.Color(.55, .30, .06), emissiveIntensity: .8 }), [1., .7, .3], .6); this.discGeo = new T3.CircleGeometry(.055, 20); this.dark = new T3.MeshBasicMaterial({ color: 0x050308 }); this.list = []; this.group = new T3.Group(); this.debris = [];
  }
  add(e, z) {
    const g = new T3.Group(), body = new T3.Mesh(this.geo[e.shield ? 'bearer' : 'votary'], this.mat), turn = new T3.Group(); turn.add(body); if (e.shield) { const s = new T3.Mesh(this.geo.shield, this.mat); turn.add(s); e.shieldMesh = s; }
    const hole = new T3.Mesh(this.discGeo, this.dark), eye = new T3.Mesh(new T3.PlaneGeometry(.34, .34), this.eyeMat.clone()), halo = new T3.Mesh(this.haloGeo, this.haloMat); hole.position.set(0, 1.236, .094); hole.scale.set(.9, 1.35, 1); eye.position.set(0, 1.244, .125); halo.position.set(0, 1.262, -.075); halo.rotation.x = -.12; turn.add(hole, eye, halo); g.add(turn); g.position.set(e.x, e.y, z); g.scale.setScalar(1.06); this.group.add(g);
    const s = { e, g, turn, body, eye, halo, alive: true, face: e.face, t: e.face, rise: 0, flare: 0, calm: 0, x: e.x, y: e.y, z }; turn.rotation.y = e.face * 1.02; g.scale.y = .001; this.list.push(s); return s;
  }
  // facing eases round when they turn
  update(dt, t) {
    for (const s of this.list) { if (!s.alive) continue; s.rise = Math.min(1, s.rise + dt * 1.1); const k = 1 - Math.pow(1 - s.rise, 3); s.g.scale.y = 1.06 * Math.max(.001, k); s.t += clamp(s.face - s.t, -dt * 7, dt * 7); s.turn.rotation.y = s.t * 1.02; s.flare = Math.max(0, s.flare - dt * 1.6); const pulse = 1 + .10 * Math.sin(t * 3.1 + s.x * 2) + s.flare * 1.6; s.eye.scale.setScalar(k * pulse * (1 - .75 * s.calm)); s.eye.lookAt(s.g.position.x, s.g.position.y + 1.24, 60); s.halo.rotation.z = t * .15; s.halo.position.y = 1.262 + .010 * Math.sin(t * 1.4 + s.x); }
    for (let i = this.debris.length - 1; i >= 0; i--) { const d = this.debris[i]; d.t += dt; const m = d.m; if (d.t > d.wait) { d.v.y -= 7.5 * dt; m.position.addScaledVector(d.v, dt); m.rotateOnWorldAxis(d.ax, d.w * dt); const f = d.floor; if (m.position.y < f && d.v.y < 0) { m.position.y = f; d.v.y *= -.24; d.v.x *= .6; d.w *= .5; if (!d.hit) { d.hit = true; d.land?.(d); } } } const u = m.material.userData.gone; if (u) u.value = clamp((d.t - d.life) / 1.1); if (d.t > d.life + 1.2) { this.group.remove(m); m.geometry.dispose(); m.material.dispose(); this.debris.splice(i, 1); } }
  }
  // cut one along a direction in the picture. Returns where the wound is.
  fell(s, dx, dy, land) {
    s.alive = false; s.g.updateMatrixWorld(true); const l = Math.hypot(dx, dy) || 1, tilt = clamp(Math.abs(dy / l) < .25 ? .18 : 0), n = V(-dy / l, dx / l, 0); if (n.y < 0) n.negate(); n.add(V(tilt * Math.sign(dx || 1) * -.6, 0, .16)).normalize(); const at = V(s.x, s.y + R.chest + .10, s.z), parts = [s.body, ...(s.e.shieldMesh ? [s.e.shieldMesh] : [])];
    for (const b of parts) { const g = b.geometry.clone(); g.applyMatrix4(b.matrixWorld); const [A, B] = slice(g, n, n.dot(at)); g.dispose(); [A, B].forEach((h, i) => { if (!h) return; const c = h.boundingBox.getCenter(V()), h0 = c.y - h.boundingBox.min.y; h.translate(-c.x, -c.y, -c.z); const m = new T3.Mesh(h, this.cutMat()); m.position.copy(c); m.castShadow = true; this.group.add(m); const top = i === 0; this.debris.push({ m, t: 0, wait: top ? .05 : .42 + Math.random() * .2, life: top ? 1.25 : 1.6, v: V((dx / l) * (top ? 1.5 : .25) + n.x * .5, top ? .9 + Math.max(0, dy / l) * 1.6 : 0, .5), ax: V(0, 0, 1).applyAxisAngle(V(1, 0, 0), .5), w: (top ? -2.6 : -.5) * Math.sign(dx || 1), floor: s.y + h0 * (top ? .5 : 1), land }); }); }
    const halo = new T3.Mesh(this.haloGeo, this.haloMat.clone()); halo.applyMatrix4(s.halo.matrixWorld); this.group.add(halo); this.debris.push({ m: halo, t: 0, wait: 0, life: 1.7, v: V(dx / l * 2.2 + (Math.random() - .5), 2.2, .8), ax: V(.3, 1, .4).normalize(), w: 9, floor: s.y + .05 }); this.group.remove(s.g); return at;
  }
  clear() { for (const s of this.list) this.group.remove(s.g); for (const d of this.debris) { this.group.remove(d.m); d.m.geometry.dispose(); } this.list = []; this.debris = []; }
}

// ---- what they can see, as light in the air: a fan of rays that stop where the stone does
export class Gazes {
  constructor(max = 6, rays = 40) {
    this.max = max; this.rays = rays; const n = max * (rays + 1) * 2, g = this.g = new T3.BufferGeometry(), I = []; g.setAttribute('position', new T3.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T3.DynamicDrawUsage)); g.setAttribute('aG', new T3.BufferAttribute(new Float32Array(n * 4), 4).setUsage(T3.DynamicDrawUsage)); for (let m = 0; m < max; m++) for (let i = 0; i < rays; i++) { const a = (m * (rays + 1) + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I);
    this.uni = { uT: { value: 0 }, uK: { value: 1 } }; this.mesh = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: this.uni, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, vertexShader: 'attribute vec4 aG; varying vec4 vG; varying vec3 vW; void main(){ vG=aG; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vG; varying vec3 vW; uniform float uT,uK; ${NOISE} void main(){ float d=vG.x, side=1.-abs(vG.y); float a=smoothstep(0.,.10,side)*(.55+.45*side)*exp(-d*.30)*smoothstep(0.,.25,d)*smoothstep(1.,.72,vG.w); float dust=fbm(vW.xy*1.6+vec2(uT*.10,-uT*.06)); vec2 mp=vW.xy*7.+vec2(uT*.30,uT*.17), mi=floor(mp), mf=fract(mp)-.5; vec2 mo=vec2(h21(mi)-.5,h21(mi+3.)-.5)*.7; float mote=smoothstep(.060,.0,length(mf-mo)-.012*h21(mi+9.))*step(.62,h21(mi+5.))*(.5+.5*sin(uT*1.5+h21(mi)*30.))*2.6; float rim=smoothstep(.12,.0,side)*.35*smoothstep(1.,.8,vG.w); vec3 c=mix(vec3(1.35,.80,.26),vec3(1.8,.30,.16),clamp(vG.z-1.,0.,1.)); gl_FragColor=vec4(c*(a*(.055+.15*dust+mote*.30)+rim*.08)*vG.z*uK,1.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; g.setDrawRange(0, 0); this.n = 0;
  }
  // distances are remembered per facing: the stone does not move
  reach(T, rules, e, face) { const key = `${e.x.toFixed(2)},${e.y.toFixed(2)},${face},${(e.tilt ?? R.tilt).toFixed(2)}`; this.memo ||= new Map(); let r = this.memo.get(key); if (r) return r; r = new Float32Array(this.rays + 1); r.soft = new Uint8Array(this.rays + 1); const ex = e.x + face * .08, ey = e.y + (e.boss ? 0 : R.eye), ez = e.boss ? T.z(e.x, e.y) + .9 : rules.zAt(e.x, e.y) + .24, H = e.half || R.half, L = e.range || R.range; for (let i = 0; i <= this.rays; i++) { const a = (e.tilt ?? R.tilt) + H * (i / this.rays * 2 - 1), cx = Math.cos(a) * face, sy = Math.sin(a); let d = .4, run = 0, off = 0; for (; d < L; d += .1) { const x = ex + cx * d, y = ey + sy * d, zt = ez - d * .02; if (Math.abs(x) > T.W / 2 || y < 0 || y > 10) { r.soft[i] = 1; break; } if (!T.lit(x, y)) { if (++off > 5) { r.soft[i] = 1; break; } } else off = 0; if (d > .5 && T.z(x, y) > zt + .09) { if (++run >= 3) break; } else run = 0; } r[i] = d; } this.memo.set(key, r); return r; }
  begin() { this.n = 0; }
  add(T, rules, e, turn, power, z) {
    if (this.n >= this.max || power <= 0) return; const face = turn >= 0 ? 1 : -1, sq = Math.max(.02, Math.abs(turn)), r = this.reach(T, rules, e, face), P = this.g.attributes.position, G = this.g.attributes.aG, H = e.half || R.half, L = e.range || R.range, ex = e.x + face * .08, ey = e.y + (e.boss ? 0 : R.eye), o = this.n * (this.rays + 1) * 2;
    for (let i = 0; i <= this.rays; i++) { const s = i / this.rays * 2 - 1, a = (e.tilt ?? R.tilt) + H * s, cx = Math.cos(a) * face * sq, sy = Math.sin(a), d = r[i]; P.setXYZ(o + i * 2, ex + cx * .05, ey + sy * .05, z); P.setXYZ(o + i * 2 + 1, ex + cx * d, ey + sy * d, z - .05 * d); G.setXYZW(o + i * 2, .05, s, power * sq, .0); G.setXYZW(o + i * 2 + 1, d, s, power * sq, r.soft[i] ? 1 : d / L); } this.n++;
  }
  end(t) { this.uni.uT.value = t; this.g.setDrawRange(0, this.n * this.rays * 6); this.g.attributes.position.needsUpdate = this.g.attributes.aG.needsUpdate = true; }
}

// ...and as light on the wall. Every lit point is exactly a place where they would see her, because the same rule paints it.
export class Sight {
  constructor(T, rules, group) { this.T = T; this.rules = rules; this.group = group; this.memo = new Map(); this.pool = []; this.n = 0; this.w = Math.round(T.W * 7); this.h = 70; }
  tex(e, face) {
    const key = `${e.x.toFixed(2)},${e.y.toFixed(2)},${face},${(e.tilt ?? R.tilt).toFixed(2)}`; let t = this.memo.get(key); if (t) return t; const { w, h, T, rules } = this, d = new Uint8Array(w * h), f = { ...e, face }, L = e.range || R.range, ey = e.y + (e.boss ? 0 : R.eye);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ((i + .5) / w - .5) * T.W, y = (j + .5) / h * 10; if (face > 0 ? x < e.x - .1 && !e.boss : x > e.x + .1 && !e.boss) continue; if (!rules.sees(f, x, y - R.chest)) continue; const q = Math.hypot(x - e.x, y - ey) / L; d[j * w + i] = 255 * Math.min(1, 1.15 - .72 * q); }
    t = new T3.DataTexture(d, w, h, T3.RedFormat); t.minFilter = t.magFilter = T3.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.memo.set(key, t); return t;
  }
  begin() { this.n = 0; }
  add(e, turn, power, hot = 0) {
    let m = this.pool[this.n]; if (!m) { m = new T3.Mesh(new T3.PlaneGeometry(this.T.W, 10), new T3.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { t: { value: null }, c: { value: V() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec3 c; void main(){ float a=texture2D(t,vUv).r; gl_FragColor=vec4(c*a*(.45+.55*a),1.); }' })); m.position.y = 5; m.frustumCulled = false; this.group.add(m); this.pool.push(m); }
    m.visible = power > .01 && Math.abs(turn) > .02; m.material.uniforms.t.value = this.tex(e, turn >= 0 ? 1 : -1); const k = power * Math.min(1, Math.abs(turn) * 1.2); m.material.uniforms.c.value.set(1.10 + .5 * hot, .70 - .45 * hot, .25 - .1 * hot).multiplyScalar(k); this.n++;
  }
  end() { for (let i = this.n; i < this.pool.length; i++) this.pool[i].visible = false; }
}
