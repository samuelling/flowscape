// What she is made of: bone china so thin that light comes through it, with ends that come apart into vapor, and the breath she leaves hanging behind a leap.
// One rule for color: she begins white. Red only soaks into her as she cuts, from the tips inward, and it drains away into the lilies when a movement is done.
import * as T3 from './vendor/three.js';

const NOISE3 = `
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float smoke3(vec3 p){ return vn3(p)*.54+vn3(p*2.03+3.7)*.30+vn3(p*4.1+9.1)*.16; }`;
// how far a point of her is from the heart: 0 for the face and body, 1 at the fingertips and the ends of the feet (places are in the sculpture's own rest pose)
const ENDS = `float ends(vec3 p){ float arm=smoothstep(.17,.55,abs(p.x))*step(.90,p.y), leg=smoothstep(.86,.02,p.y)*step(p.y,.90); return max(arm,leg); }`;

export const shared = () => ({ uT: { value: 0 }, uStain: { value: 0 }, uVeil: { value: 1 } });

// ---- her body
const SPLIT = .16;
export function china(m, U, part) {
  m.transparent = true; m.customProgramCacheKey = () => 'china' + part; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT,uStain,uVeil; varying vec3 vRest; ${NOISE3} ${ENDS}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float e_=ends(vRest); if(e_${part ? '<' : '>='}${SPLIT.toFixed(2)}) discard; float sm=smoke3(vRest*vec3(10.,6.5,10.)+vec3(0.,uT*.20,uT*.05)); vec3 b0=diffuseColor.rgb; float top=max(b0.r,max(b0.g,b0.b));
        float head=smoothstep(1.40,1.47,vRest.y), blade=smoothstep(-.035,-.055,vRest.y), dyed=smoothstep(.10,.46,1.-max(b0.g,b0.b)/max(top,.02))*step(.02,top)*(1.-head), dark=smoothstep(.10,.03,top)*head;
        float reach=max(e_,smoothstep(1.36,.94,vRest.y)*step(abs(vRest.x),.17)*.80), soak=smoothstep(0.,.22,uStain*1.45-(1.-reach)-sm*.30);
        float trunk=(1.-step(.17,abs(vRest.x)))*step(.86,vRest.y)*(1.-head), lace=smoothstep(.10,.30,top); vec3 pale=mix(vec3(.80,.85,.97),vec3(.93,.70,.74),.10+.16*sm), corset=mix(vec3(.115,.145,.27),vec3(.30,.36,.56),lace)*(.85+.4*smoothstep(1.02,1.26,vRest.y)); pale=mix(pale,corset,trunk);
        diffuseColor.rgb=mix(b0,mix(pale,vec3(.42,.006,.020)*mix(1.,.45+.8*lace,trunk),soak),dyed); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.45,.66),dark);`)
      .replace('#include <opaque_fragment>', `
        float fr=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.), far_=clamp((e_-.12)/.88,0.,1.), gone=smoothstep(far_*1.16-.56,far_*1.16-.16,sm+.12), thin=mix(1.,.17,pow(far_,.62))*gone;
        diffuseColor.a=mix(1.,mix(clamp(mix(thin,1.,pow(fr,1.55)*(.30+.70*gone)),0.,1.),1.,max(blade,max(head*.55,soak*dyed*.7))),uVeil);
        #include <opaque_fragment>`)
      .replace('#include <premultiplied_alpha_fragment>', `#include <premultiplied_alpha_fragment>
        vec3 q_=vRest-vec3(0.,1.27,.03); float heart=exp(-dot(q_*vec3(1.,.6,1.),q_*vec3(1.,.6,1.))*26.)*(.72+.28*sin(uT*2.1)*sin(uT*1.05)); gl_FragColor.rgb+=vec3(1.,.46,.42)*heart*pow(1.-fr,1.3)*.34*(1.-.55*dyed);
        gl_FragColor.rgb+=mix(vec3(.46,.62,1.25),vec3(1.2,.16,.24),soak*dyed*.8)*pow(fr,2.3)*(.42+.75*e_*gone)*(.35+.65*clamp(normal.y*.6+.6,0.,1.))+vec3(.55,.72,1.25)*blade*(.22+.9*pow(fr,1.5));`);
  }; return m;
}
// Drawn just before the thin ends, into depth only: then only their nearest side shows, and she reads as glass rather than as a tangle
export const front = skin => { const m = new T3.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); m.customProgramCacheKey = () => 'front'; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest; ${ENDS}`).replace('#include <map_fragment>', `if(ends(vRest)<${SPLIT.toFixed(2)}) discard;\n#include <map_fragment>`); }; const f = new skin.constructor(skin.geometry, m); f.bind(skin.skeleton, skin.bindMatrix); f.frustumCulled = false; return f; };

// ---- skirt, hair and the vapor at her wrists and ankles. aC holds: along, across, which one
const SILK_V = 'attribute vec3 aC; varying vec3 vC,vN,vV; void main(){ vC=aC; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }';
const over = { transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor };
export const petal = (U, ghost = null) => new T3.ShaderMaterial({ ...over, uniforms: { ...U, uAge: ghost || { value: 0 } }, vertexShader: SILK_V, fragmentShader: `uniform float uT,uStain,uVeil,uAge; varying vec3 vC,vN,vV; ${NOISE3}
  void main(){ float u=clamp(vC.x,0.,1.),v=clamp(vC.y,-1.,1.),s=vC.z; vec3 N=normalize(vN+vec3(0.,0.,1e-5)),V=normalize(vV); float fr=clamp(1.-abs(dot(N,V)),0.,1.); float n=smoke3(vec3(v*1.7+s*31.,u*3.1-uT*.16,s*17.+uT*.10+uAge*2.)), thread=.5+.5*sin(v*11.+s*50.+n*7.);
    float calyx=step(1.5,s); float hem=smoothstep(1.02,.70,abs(v)+.10*n), gone=smoothstep(u*1.02-.42+uAge*.8,u*1.02-.02+uAge*.8,n*.92+.14*thread); float a=(.62-.30*u+.36*exp(-u*u*14.))*(.58+.42*thread)*hem*gone; a=mix(a,(.96-.30*u)*(.80+.20*thread)*hem*smoothstep(u*1.02-.75,u*1.02-.40,n),calyx); a=mix(a,min(1.,a*1.7),pow(fr,1.6)); a*=smoothstep(1.,.90,u);
    float soak=smoothstep(0.,.28,uStain*1.5-(1.-u)*1.02-n*.34); vec3 c=mix(vec3(.13,.165,.31),vec3(.70,.78,.98),smoothstep(mix(.02,.30,calyx),mix(.46,1.25,calyx),u+.10*(thread-.5)+.08*(n-.5)))*(.70+.42*thread); c=mix(c,vec3(.96,.62,.70),.16*smoothstep(.25,.7,u)*n); vec3 red=mix(vec3(.34,.004,.014),vec3(.80,.022,.05),fr*.7+.3*thread); a=mix(a,min(1.,a*1.75),soak*.8);
    vec3 L=normalize(vec3(-.42,.62,.66)); float d=abs(dot(N,L)); c=mix(c*(.34+.62*d),red*(.30+.95*d),soak); vec3 g=mix(vec3(.40,.54,1.05),vec3(1.,.10,.16),soak)*pow(fr,2.)*hem*gone*(.26+.30*u); float w=mix(1.,1.-uAge,step(.0001,uAge)); 
    ${ghost ? 'gl_FragColor=vec4((c*.5+g*2.)*a*w*sqrt(max(w,0.))*.85,0.);' : 'a=mix(min(1.,a*1.6),a,uVeil); gl_FragColor=vec4(c*a+g,a*.92);'} }` });
export const vapor = U => new T3.ShaderMaterial({ ...over, uniforms: U, vertexShader: SILK_V, fragmentShader: `uniform float uT,uStain; varying vec3 vC,vN,vV; ${NOISE3}
  void main(){ float u=clamp(vC.x,0.,1.),v=clamp(vC.y,-1.,1.),s=vC.z; float n=smoke3(vec3(v*1.3+s*23.,u*5.5-uT*.55,s*11.+uT*.12)), m=smoke3(vec3(v*3.1-s*9.,u*13.-uT*.9,s*5.)); float body=exp(-v*v*(2.6+1.2*u))*smoothstep(1.,.70,abs(v)), hair=.35+.65*smoothstep(.25,.75,.5+.5*sin(v*9.+n*9.+s*40.)); float a=body*hair*smoothstep(u*.86-.06,u*.86+.40,n*.75+m*.35)*pow(1.-u,.8)*smoothstep(0.,.10,u);
    vec3 c=mix(vec3(.52,.62,.98),vec3(.98,.98,1.),pow(1.-u,2.)*.8); c=mix(c,vec3(.95,.10,.16),uStain*.35*smoothstep(.15,.9,u)); gl_FragColor=vec4(c*a*.52,a*.24); }` });

// ---- the breath she leaves: her last few moments, held in the air, thinning out as they rise
export class Breath {
  constructor(skin, skirt, U, n = 5) {
    this.group = new T3.Group(); this.i = 0; this.gap = 0; this.skin = skin; this.skirt = skirt; const K = skin.skeleton;
    this.all = Array.from({ length: n }, (_, k) => {
      const age = { value: 1 }, u = { ...U, uAge: age, uSeed: { value: k * 3.7 } }, m = new T3.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, vertexShader: `#include <common>
#include <skinning_pars_vertex>
uniform float uAge,uSeed; varying vec3 vRest,vN,vV; void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vRest=position; vec3 q=transformed; float k=uAge; vec3 w=vec3(sin(q.y*4.3+uSeed+k*2.6)+.6*sin(q.y*9.+q.x*5.),.9+.5*sin(q.x*5.+k*2.+uSeed),cos(q.x*3.7+q.y*3.1+uSeed)); q+=normalize(objectNormal)*.045*k+w*vec3(.13,.20,.08)*k*k; vec4 p=viewMatrix*vec4(q,1.); vN=mat3(viewMatrix)*objectNormal; vV=-p.xyz; gl_Position=projectionMatrix*p; }`,
        fragmentShader: `uniform float uAge,uSeed,uStain; varying vec3 vRest,vN,vV; ${NOISE3} void main(){ float fr=clamp(1.-abs(dot(normalize(vN+vec3(0.,0.,1e-5)),normalize(vV))),0.,1.), age=clamp(uAge,0.,1.); float n=smoke3(vRest*vec3(8.,5.,8.)+vec3(uSeed,-age*1.7,age)); float trunk=(1.-smoothstep(.13,.20,abs(vRest.x)))*smoothstep(.66,.86,vRest.y)*(1.-smoothstep(1.28,1.42,vRest.y)); float a=(.015+pow(fr,2.1))*(1.-.88*trunk)*pow(1.-age,1.5)*smoothstep(age*.80+.12,age*.80+.52,n)*smoothstep(0.,.10,age); gl_FragColor=vec4(mix(vec3(.34,.46,.92),vec3(.95,.12,.20),uStain*.55)*a*.85,1.); }` });
      const S = new K.constructor(K.bones, K.boneInverses); S.update = () => {}; const body = new skin.constructor(skin.geometry, m); body.bindMode = 'attached'; body.bind(S, skin.bindMatrix); body.frustumCulled = false; body.visible = false; body.renderOrder = -4;
      const src = skirt.g, g = new T3.BufferGeometry(), P = new Float32Array(src.attributes.position.array.length), N = new Float32Array(P.length); g.setAttribute('position', new T3.BufferAttribute(P, 3).setUsage(T3.DynamicDrawUsage)); g.setAttribute('normal', new T3.BufferAttribute(N, 3).setUsage(T3.DynamicDrawUsage)); g.setAttribute('aC', src.attributes.aC); g.setIndex(src.index); const cloth = new T3.Mesh(g, petal(U, age)); cloth.frustumCulled = false; cloth.visible = false; cloth.renderOrder = -4;
      this.group.add(body, cloth); return { age, S, body, cloth, g };
    });
  }
  // leave one behind every little way she travels, faster ones closer together in time
  step(dt, speed, on) {
    for (const o of this.all) { if (!o.body.visible) continue; o.age.value += dt / .95; if (o.age.value >= 1) { o.age.value = 1; o.body.visible = o.cloth.visible = false; } }
    this.gap += speed * dt; if (!on || speed < 2.2 || this.gap < .62) return; this.gap = 0; const o = this.all[this.i = (this.i + 1) % this.all.length], K = this.skin.skeleton; o.S.boneMatrices.set(K.boneMatrices.subarray(0, K.bones.length * 16)); if (o.S.boneTexture) o.S.boneTexture.needsUpdate = true;
    const A = this.skirt.g.attributes, B = o.g.attributes; B.position.array.set(A.position.array); B.normal.array.set(A.normal.array); B.position.needsUpdate = B.normal.needsUpdate = true; o.age.value = 0; o.body.visible = o.cloth.visible = true;
  }
  clear() { for (const o of this.all) { o.age.value = 1; o.body.visible = o.cloth.visible = false; } }
  dispose() { for (const o of this.all) { o.g.dispose(); o.S.dispose?.(); } }
}
