// A pretend room with a pretend projector and camera, so the whole pipeline runs with no hardware.
import { GL } from './gl.js';
import { buildSurface } from './decode.js';

const ROOM = `
uniform vec2 uRes; uniform float uPAsp; uniform int uOut; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
float gourd(vec3 p){ float a=length(p*vec3(1,.95,1))-.36; float b=length(p-vec3(.02,.44,0))-.21; float c=length(vec2(length(p.xz-vec2(.03,0))-.085,p.y-.68))-.03; return smin(smin(a,b,.16),c,.06); }
float arch(vec2 p,float a,float sp){ return p.y>sp?max(length(p-vec2(-a,sp)),length(p-vec2(a,sp)))-2.*a:abs(p.x)-a; }
float slab(float d,float z,float h){ vec2 q=vec2(d,abs(z)-h); return min(max(q.x,q.y),0.)+length(max(q,0.)); }
float tower(vec3 p,float top){ p.xz=abs(p.xz); float r=.098+.012*step(p.y,.18)+.012*step(p.y,-.45); float o=max(max(p.x,p.z),(p.x+p.z)*.7071)-r; float b=max(o,p.y-top);
  float k=max(o-.022,min(min(abs(p.y-top)-.022,abs(p.y-.18)-.02),abs(p.y+.45)-.024)); float c=max(max(max(p.x,p.z),(p.x+p.z)*.7071)*.93+(p.y-top-.36)*.36,top-p.y)*.9; float f=length((p-vec3(0,top+.37,0))*vec3(1,.8,1))-.032; return min(min(b,k),min(c,f)); }
vec2 chapel(vec3 p){ float f=p.y+1.02; vec2 r=vec2(f,0.); vec3 q=p-vec3(0,0,-.35); float ax=abs(q.x);
  float g=max(ax-.62,(q.y-.98+ax*.72)*.81); float w=slab(g,q.z,.16);
  vec2 c=q.xy-vec2(0,.30); float R=length(c); w=max(w,-slab(R-.275,q.z-.16,.07)); float d=arch(q.xy,.15,-.58); w=max(w,-slab(d,q.z-.16,.12));
  w=min(w,slab(abs((q.y-.98+ax*.72)*.81+.035)-.02,q.z-.17,.03)+step(.6,ax)*.05); w=min(w,slab(abs(length(q.xy-vec2(0,.80))-.062)-.012,q.z-.165,.014)); if(w<r.x) r=vec2(w,6.);
  float ring=min(length(vec2(R-.335,q.z-.165))-.036,length(vec2(R-.285,q.z-.15))-.018); if(ring<r.x) r=vec2(ring,7.);
  float an=atan(c.y,c.x),k=6.28318/12.; float am=mod(an+k*.5,k)-k*.5; vec2 e=R*vec2(cos(am),sin(am)); float t=min(min(abs(length(e-vec2(.215,0))-.04)-.007,abs(R-.085)-.008),max(abs(e.y)-.005,max(R-.17,.09-R))); t=slab(t,q.z-.10,.018); if(t<r.x) r=vec2(t,8.);
  float m=slab(abs(d-.028)-.022,q.z-.18,.04); float og=(q.y+.13+ax*1.75-.05*sin(ax*14.))*.5; m=min(m,slab(max(abs(og)-.018,q.y*-1.-.52),q.z-.19,.03)); m=min(m,length((q-vec3(0,-.12,.2))*vec3(1,.8,1))-.03); if(m<r.x) r=vec2(m,9.);
  vec3 a=p; a.x=abs(a.x)-.72; a.z+=.22; float o=min(tower(a,p.x>0.?.86:.72),1e3); a=vec3(abs(p.x)-.30,p.y+.42,p.z+.15); o=min(o,max(max(abs(a.x),abs(a.z))-.022,abs(a.y)-.14)); o=min(o,max(max(abs(a.x),abs(a.z))+(a.y-.24)*.22,.13-a.y)); if(o<r.x) r=vec2(o,10.);
  vec3 s=p-vec3(1.55,-.2,-.62); float v=slab(max(abs(s.x)-.76,abs(s.y)-.82),s.z,.14); float wa=arch(s.xy+vec2(.18,0),.16,-.05); v=max(v,-slab(max(wa,-s.y-.6),s.z-.14,.07)); v=min(v,slab(max(abs(wa-.022)-.016,-s.y-.62),s.z-.15,.025)); v=min(v,slab(abs(s.y-.66)-.03,s.z-.15,.035)+step(.76,abs(s.x))); if(v<r.x) r=vec2(v,6.);
  return r; }
uniform int uSet;
vec2 map(vec3 p){ if(uSet==0) return chapel(p); float w=p.z+.75+.012*sin(p.x*5.)*sin(p.y*4.+1.); float f=p.y+.8; vec2 r=vec2(min(w,f),0.);
  float g=gourd(p-vec3(-.05,-.45,.02)); if(g<r.x) r=vec2(g,1.);
  vec3 q=p-vec3(.92,-.5,-.05); q.xz=rot(q.xz,.55); float b=box(q,vec3(.27,.3,.24),.02); if(b<r.x) r=vec2(b,2.);
  q=p-vec3(.9,-.05,-.08); q.xz=rot(q.xz,-.25); b=box(q,vec3(.17,.15,.17),.015); if(b<r.x) r=vec2(b,3.);
  q=p-vec3(-.95,-.5,-.18); q.yz=rot(q.yz,.32); b=length(vec2(length(q.xy)-.23,q.z))-.075; if(b<r.x) r=vec2(b,4.);
  b=length(p-vec3(-.62,-.66,.32))-.14; if(b<r.x) r=vec2(b,5.); return r; }
vec3 nor(vec3 p){ vec2 e=vec2(.0012,0); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
void cam(vec3 ro,vec3 ta,out vec3 u,out vec3 v,out vec3 w){ w=normalize(ta-ro); u=normalize(cross(w,vec3(0,1,0))); v=cross(u,w); }
void main(){ vec2 p=vec2(gl_FragCoord.x/uRes.x*2.-1.,1.-gl_FragCoord.y/uRes.y*2.); p.x*=uRes.x/uRes.y; vec3 u,v,w;
  bool ch=uSet==0; vec3 C=ch?vec3(.95,-.86,2.75):vec3(.75,.42,3.1), T=ch?vec3(uRes.x>uRes.y*1.2?-.30:.06,.06,-.3):vec3(.0,-.08,-.3); cam(C,T,u,v,w); float A=uRes.x/uRes.y; float fit=ch?min(2.45,A*2.5):2.65*min(1.,A/1.6); vec3 rd=normalize(p.x*u+p.y*v+fit*w);
  float t=1.; vec2 h; for(int i=0;i<200;i++){ h=map(C+rd*t); if(h.x<.0004) break; t+=h.x*.8; if(t>9.) break; }
  vec3 P=C+rd*t,N=nor(P); vec3 L=ch?vec3(-.35,-.35,3.4):vec3(-.55,.25,3.3); cam(L,ch?vec3(.12,.08,-.3):vec3(0,-.02,-.3),u,v,w); vec3 d=P-L; float z=dot(d,w); vec2 q=vec2(dot(d,u),-dot(d,v))/z*(ch?2.75:2.3); q.x/=uPAsp; vec2 uv=q*.5;
  float D=length(d); vec3 ld=-d/D; float s=1.,k=.02; for(int i=0;i<70;i++){ float m=map(P+N*.004+ld*k).x; s=min(s,30.*m/k); if(m<.0006||k>D) break; k+=clamp(m,.006,.2); }
  float vis=clamp(s,0.,1.)*step(max(abs(uv.x),abs(uv.y)),.5)*max(dot(N,ld),0.)*(3.3*3.3)/(D*D);
  float ao=1.; for(int i=1;i<=4;i++){ float a=.05*float(i); ao-=.7*max(a-map(P+N*a).x,0.); }
  vec3 al=vec3(.80,.78,.74); if(h.y==1.) al=vec3(.86,.82,.76); if(h.y==2.) al=vec3(.74,.70,.66); if(h.y==3.) al=vec3(.86); if(h.y==4.) al=vec3(.70,.76,.76); if(h.y==5.) al=vec3(.88,.74,.66);
  if(ch){ vec3 b=vec3(P.x*7.,P.y*11.,P.z*7.); b.x+=.5*step(.5,fract(b.y*.5)); vec2 br=vec2(abs(N.x)>.7?b.z:b.x,b.y); vec2 fb=fract(br); float mo=smoothstep(.0,.05,fb.x)*smoothstep(.0,.07,fb.y); vec2 ib=floor(br); float rn=fract(sin(dot(ib,vec2(12.9,78.2)))*43758.5);
    al=vec3(.66,.63,.60)*(.82+.3*rn); if(h.y<9.5&&h.y>6.5) al=vec3(.80,.78,.75); else al*=mix(.72,1.,mo); if(h.y==0.) al=vec3(.16,.17,.18); if(h.y==8.) al=vec3(.62,.60,.62);
    float rr=length(P.xy-vec2(0,.30)); if(h.y==6.&&rr<.275&&P.z<-.2) al=vec3(.38,.10,.22); }
  if(t>9.){ vis=0.; al=vec3(.0); }
  float am=(.55+.45*N.y)*.5+.5; o0=vec4(uv,vis,1.); o1=vec4(sqrt(al),clamp(ao,0.,1.)*am); }`;

const LOOK = `
uniform sampler2D uG,uM,uProj; uniform vec2 uRes; uniform float uAmb,uNoise,uSeed,uGain,uFlip,uCont; out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 s=gl_FragCoord.xy/uRes; if(uFlip>.5) s.y=1.-s.y;
  if(uCont>0.){ s=(s-.5)*vec2(uCont>1.?1.:uCont,uCont>1.?1./uCont:1.)+.5; }
  vec4 g=texture(uG,s),m=texture(uM,s); vec2 uv=g.xy+.5; vec3 al=m.rgb*m.rgb;
  vec3 L=pow(texture(uProj,uv).rgb,vec3(2.2))*g.z; vec3 c=al*(L+uAmb*vec3(.55,.6,1.)*m.a);
  c=pow(c*uGain,vec3(1./2.2)); c+=(h21(gl_FragCoord.xy+uSeed)+h21(gl_FragCoord.yx*1.3+uSeed*1.7)-1.)*uNoise; o=vec4(c,1); }`;

export class Room {
  constructor(canvas, engine, { w = 960, h = 540, set = 0 } = {}) {
    this.canvas = canvas; this.e = engine; this.w = w; this.h = h; engine.offscreen = true;
    const G = this.gl = new GL(canvas), g = G.g, F = G.floatRT ? 'RGBA32F' : 'RGBA16F';
    this.look = G.prog(LOOK); const room = G.prog(ROOM);
    this.g0 = G.target({ w, h, ifmt: F, filter: 'NEAREST' }); this.g1 = G.tex({ w, h, filter: 'NEAREST' });
    g.bindFramebuffer(g.FRAMEBUFFER, this.g0.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, this.g1.t, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    G.draw(room, this.g0, w, h, { uRes: [w, h], uPAsp: engine.canvas.width / engine.canvas.height, uSet: set });
    this.shot = G.target({ w, h }); this.proj = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.eye = { width: w, height: h, instant: true, pace: 90, luma: async k => this.luma(k), photo: async () => this.photo() };
  }
  render(tgt, w, h, amb, noise) {
    this.gl.image(this.proj, this.e.canvas);
    this.gl.draw(this.look, tgt, w, h, { uG: this.g0, uM: this.g1, uProj: this.proj, uRes: [w, h], uAmb: amb, uNoise: noise, uSeed: Math.random() * 9, uGain: 1.75, uFlip: tgt ? 0 : 1, uCont: tgt ? 0 : (w / h) / (this.w / this.h) });
  }
  show() { this.render(null, this.canvas.width, this.canvas.height, .022, .010); }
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
