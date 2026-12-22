// The line she will dance, and the small chalk signs around it.
import * as T3 from './vendor/three.js';
import { NOISE } from './world.js';
export class Stroke {
  constructor(max = 1400) {
    this.max = max; const g = this.g = new T3.BufferGeometry(), I = []; g.setAttribute('position', new T3.BufferAttribute(new Float32Array(max * 6), 3).setUsage(T3.DynamicDrawUsage)); g.setAttribute('aL', new T3.BufferAttribute(new Float32Array(max * 8), 4).setUsage(T3.DynamicDrawUsage)); for (let i = 0; i < max - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); g.setDrawRange(0, 0);
    this.uni = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new T3.Vector3(1.15, 1.25, 1.75) }, uHead: { value: 0 } };
    this.mesh = new T3.Mesh(g, new T3.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T3.DoubleSide, uniforms: this.uni, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 aL; varying vec4 vL; varying vec2 vW; void main(){ vL=aL; vW=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vL; varying vec2 vW; uniform float uT,uA,uHead; uniform vec3 uC; ${NOISE} void main(){ float v=abs(vL.y), l=vL.x; float tooth=vn(vW*46.)*.6+vn(vW*21.)*.4; float body=smoothstep(1.,.45,v+.55*(tooth-.35)); float core=smoothstep(.42,.0,v); float flow=.75+.25*sin(l*5.-uT*7.); vec3 c=mix(uC,vec3(1.9,.20,.26),vL.w); float dim=vL.z; float a=clamp(body*.85+core*.5,0.,1.)*dim*uA; gl_FragColor=vec4(c*a*(.55+.75*core)*flow,a*.55); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  // pts: {x, y, len, w (half width), dim, red}
  set(pts, zf) {
    const n = Math.min(pts.length, this.max), P = this.g.attributes.position, L = this.g.attributes.aL; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)], p = pts[i]; let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const w = p.w, z = zf(p.x, p.y); P.setXYZ(i * 2, p.x - ty * w, p.y + tx * w, z); P.setXYZ(i * 2 + 1, p.x + ty * w, p.y - tx * w, z); L.setXYZW(i * 2, p.len, 1, p.dim, p.red || 0); L.setXYZW(i * 2 + 1, p.len, -1, p.dim, p.red || 0); }
    this.g.setDrawRange(0, Math.max(0, n - 1) * 6); P.needsUpdate = L.needsUpdate = true;
  }
}
export const K = { ring: 0, dot: 1, slash: 2, shut: 3, open: 4, lily: 5, clang: 6, hand: 7, glow: 8, heart: 9 };
export class Marks {
  constructor(max = 260) {
    this.max = max; const g = this.g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const mk = n => { const a = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.A = mk('aA'); this.B = mk('aB'); this.C = mk('aC'); this.uni = { uT: { value: 0 } }; this.n = 0;
    this.mesh = new T3.Mesh(g, new T3.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.uni, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 aA,aB,aC; varying vec2 vP; varying vec4 vB,vC; varying vec2 vW; void main(){ vP=position.xy; vB=aB; vC=aC; float c=cos(aB.y),s=sin(aB.y); vec2 q=mat2(c,s,-s,c)*(position.xy*vec2(aA.w*aB.z,aA.w)); vW=aA.xy+q; gl_Position=projectionMatrix*viewMatrix*vec4(aA.xy+q,aA.z,1.); }',
      fragmentShader: `varying vec2 vP; varying vec4 vB,vC; varying vec2 vW; uniform float uT; ${NOISE}
      float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
      void main(){ vec2 p=vP; int k=int(vB.x+.5); float a=0., t=vB.w; float tooth=.70+.45*vn(vW*40.);
        if(k==0){ float r=length(p); a=smoothstep(.10,.03,abs(r-.86))*.95+smoothstep(.9,.2,r)*.10; }
        else if(k==1) a=smoothstep(1.,.35,length(p));
        else if(k==2){ float w=.16*pow(max(0.,1.-p.x*p.x),1.5); a=smoothstep(w+.02,w*.35,abs(p.y))*step(abs(p.x),1.); }
        else if(k==3){ float y=p.y+.10-.42*(p.x*p.x*1.15-.36)*1.; a=smoothstep(.10,.03,abs(p.y+.05+.42*(1.-p.x*p.x*1.35)))*step(abs(p.x),.86); for(int i=-2;i<=2;i++){ float x=float(i)*.32; float b=-.05-.42*(1.-x*x*1.35); a=max(a,smoothstep(.09,.03,seg(p,vec2(x,b),vec2(x*1.35,b-.30+.05*abs(float(i))))));} }
        else if(k==4){ float e=max(length(p-vec2(0.,-.62))-1.10,length(p-vec2(0.,.62))-1.10); a=smoothstep(.09,.02,abs(e+.05)); float r=length(p); a=max(a,smoothstep(.09,.02,abs(r-.30))); a=max(a,smoothstep(.17,.10,r)); }
        else if(k==5){ float r=length(p),h=atan(p.x,p.y); float pet=abs(sin(h*3.)); a=smoothstep(.10,.02,abs(r-(.30+.55*pow(pet,.7)))*(.6+.4*r))*.9+smoothstep(.12,.05,r)*.8; }
        else if(k==6){ float r=length(p); float s=pow(max(0.,cos(atan(p.y,p.x)*4.)),18.); a=smoothstep(1.,.2,r)*s+smoothstep(.22,.05,r); }
        else if(k==7){ float r=length(p); a=smoothstep(.10,.03,abs(r-.55-.35*fract(t)))*(1.-fract(t))+smoothstep(.34,.22,r); }
        else if(k==8){ float r=length(p); a=exp(-r*r*3.5)*(1.-smoothstep(.8,1.,r)); }
        else { float r=length(p); a=smoothstep(1.,.8,r); }
        if(k!=8) a*=clamp(tooth,0.,1.15); a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb*a,k==8?0.:a*.6); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  begin() { this.n = 0; }
  add(kind, x, y, z, r, c, a = 1, rot = 0, sx = 1, t = 0) { if (this.n >= this.max) return; const i = this.n * 4; this.A.array.set([x, y, z, r], i); this.B.array.set([kind, rot, sx, t], i); this.C.array.set([c[0], c[1], c[2], a], i); this.n++; }
  end(t) { this.uni.uT.value = t; this.g.instanceCount = this.n; this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; }
}
