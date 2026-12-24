// Everything soft in the water is made of ribbons: a row of points, each with its own width, drawn as one strip. Bodies, fins, arms, tentacles, blades of grass and the fishing lines, all in one go.
import { ROOM, NOISE } from '../js/show/stage.js';
export const MOST = 512, PTS = 20, WIDE = PTS + 4;
export const K = { body: 0, fin: 1, arm: 2, hair: 3, ring: 4, soft: 5, blade: 6, frill: 7, wing: 8, line: 9, band: 10 };
export const RIBV = ROOM + `uniform sampler2D uRow; uniform int uFrom; out float u,vw,s; out vec2 nr,pos; flat out vec4 H,A,B,Q; out float wd;
vec4 at(int i){ return texelFetch(uRow,ivec2(4+clamp(i,0,int(H.y)-1),gl_InstanceID+uFrom),0); }
void main(){ int R=gl_InstanceID+uFrom; H=texelFetch(uRow,ivec2(0,R),0); A=texelFetch(uRow,ivec2(1,R),0); B=texelFetch(uRow,ivec2(2,R),0); Q=texelFetch(uRow,ivec2(3,R),0); int i=min(gl_VertexID>>1,int(H.y)-1); vec4 a=at(i); vec2 t=at(i+1).xy-at(i-1).xy; t/=max(length(t),1e-6); nr=vec2(-t.y,t.x); float v=(gl_VertexID&1)==0?-1.:1.; wd=a.z; vw=v*wd; s=a.w; u=a.w/max(at(int(H.y)-1).w,1e-6); pos=a.xy+nr*v*a.z; gl_Position=vec4(pos.x*2./uAsp,pos.y*2.,0,1); }`;
// H: what it is, how many points, a number of its own, how much of it there is; A, B: its two colors, and with them how it glows and one number more; Q: which side is its back (1 or -1), three numbers more
export const RIBF = NOISE + `in float u,vw,s,wd; in vec2 nr,pos; flat in vec4 H,A,B,Q; uniform vec2 uTx; uniform float uT; out vec4 o;
vec3 hue(float x){ return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.67))); }
void main(){ int k=int(H.x+.5); float v=clamp(vw/max(wd,1e-5),-1.,1.),px=uTx.y/max(wd,1e-4),av=abs(v),y=v*Q.x,al=smoothstep(1.,1.-min(.9,px*1.6),av),z=sqrt(max(0.,1.-v*v)); vec3 a=A.rgb,b=B.rgb,c=vec3(0); float cov=0.,G=A.w,sd=H.z; vec3 n=normalize(vec3(nr*v,z+.06)); float L=max(0.,dot(n,normalize(vec3(-.30,-.80,.45)))),L2=L*L,rim=pow(av,3.2),sky=pow(max(0.,-n.y),2.)*rim; vec3 moon=vec3(.42,.66,1.);
  if(k==0){ // a fish: dark glass, brighter along its back, with a row of small lamps
    float bk=smoothstep(.55,-.75,y); vec2 q=vec2(s/max(wd,.002)*2.3,y*3.1); q.x+=mod(floor(q.y),2.)*.5; vec2 f=fract(q)-.5; float sc=smoothstep(.50,.36,length(f*vec2(1.,1.1))),ed=smoothstep(.30,.48,length((f-vec2(.12,-.14))*vec2(1.,1.1)))*sc,tw=.6+.8*vn(vec3(q*.7,uT*.35+sd)); vec3 ir=mix(a,hue(.55+.22*y+.10*sin(q.x*.5)+sd)*.7+.3*a,.35);
    c=mix(b*.05,ir*.34,bk)*(.10+1.25*L2)+ir*ed*bk*(.05+.42*L2)*tw+moon*sky*.42+b*rim*.16*(1.-bk); float gi=exp(-pow((u-.215-.05*y*y)/.012,2.)); c*=1.-.6*gi; c+=a*exp(-pow((u-.235-.05*y*y)/.008,2.))*.10*L; if(Q.z>0.) c*=1.-.85*exp(-pow((y-.16-u*4.6)/.13,2.))*smoothstep(.082,.055,u);
    float N=floor(8.+Q.y*10.),X=clamp((u-.22)/.62,0.,1.)*N,fx=fract(X)-.5,on=step(.22,u)*step(u,.84),d=length(vec2(fx*1.9,(y-.34)*2.9)),d2=length(vec2(fx*1.9,(y-.72)*3.4)),run=.40+.60*pow(.5+.5*sin(X*.8-uT*2.6+sd*9.),2.); c+=(b*exp(-d*d*9.)*1.5+mix(b,vec3(1.),.6)*exp(-d*d*50.)*1.8)*on*run*G+b*on*exp(-d2*d2*26.)*1.1*G*run; c+=vec3(1.)*pow(L,22.)*.16; cov=.92; }
  else if(k==1){ // a fin: thin rays with a skin between them. Q.w: how deep it is forked
    float n_=3.5+Q.y*4.,r=abs(fract((v*.5+.5)*n_)-.5)*2.,ray=smoothstep(.50,1.,r),ed=1.-Q.w*pow(1.-av,1.15)-.07*(1.-ray); al*=smoothstep(ed,ed-.05,u); c=a*(.035+.30*ray*(1.-.45*u))+b*(.05+.85*ray)*smoothstep(.25,1.,u)*G*.65+b*exp(-pow((u-ed+.05)/.05,2.))*.30*G+moon*sky*.25; cov=(.30+.45*ray)*(1.-.35*u); }
  else if(k==2){ // an arm, with suckers along one side of it (Q.y), or clouds of color that run over it (Q.z)
    float sk=smoothstep(.15,.45,y)*Q.y; vec2 f=vec2(fract(s/max(wd*1.15,.0012))-.5,(y-.62)*1.15); float d=length(f),w=smoothstep(.36,.28,d)*smoothstep(.10,.20,d)*sk*step(.0012,wd),g_=1./max(H.w>0.?B.w:0.,.02),sp=fbm(vec3(s*g_,vw*g_,sd*7.)),bl=.25+fbm(vec3(s*g_*.45,vw*g_*.45,sd*5.+uT*.12))*1.1; c=a*(.018+.62*L2)*(.45+.85*bl)*(1.-.35*sk)+mix(a,b,.55)*smoothstep(.50,.60,sp)*(.06+.50*L2)*(1.-sk)+moon*sky*.34+a*rim*.10+b*w*(.18+.75*G*(.6+.4*sin(s*70.-uT*3.)))+b*G*.05*(1.-u);
    if(Q.z>0.){ float cl=sin(u*19.-uT*2.6+2.2*vn(vec3(u*7.,v*1.4,sd*9.+uT*.3)))*.5+.5; c+=b*G*Q.z*pow(cl,5.)*z*.75+a*Q.z*pow(1.-cl,3.)*.08; float X=u*22.,g=abs(fract(X)-.5); c+=mix(b,vec3(1.),.35)*Q.z*G*exp(-pow((av-.80)/.07,2.)-g*g*22.)*1.3; } cov=.95; }
  else if(k==3){ float core=exp(-v*v*5.); c=mix(a,b,u)*core*(.55+.75*pow(.5+.5*sin(s*120.-uT*3.+sd*20.),6.)*G)*(1.-u*.75); cov=core*.12*(1.-u); }
  else if(k==4){ // rings of bone under a skin
    float R=s/max(wd*.62,.0018),f=abs(fract(R)-.5)*2.,g=smoothstep(.55,1.,f); c=a*(.02+.66*L2)*(1.-.62*g)+moon*sky*.30+mix(a,b,.6)*g*(.05+.30*L2)+b*G*(exp(-pow((y+.05)/.17,2.))*smoothstep(.55,.0,f)*.95*(.55+.45*sin(u*24.-uT*2.2+sd*9.))+exp(-pow((y-.80)/.15,2.))*(1.-f)*.75)+vec3(1.)*pow(L,20.)*.10; cov=.95; }
  else if(k==5){ // clear as jelly, with something alight inside
    float core=exp(-pow(v/(.34+.10*sin(u*9.+uT)),2.)),in_=smoothstep(.0,.16,u)*smoothstep(1.,.62,u); c=a*(.018+rim*.62+.05*L2)+b*core*in_*(.95+.45*sin(uT*1.7+sd*20.))*G+mix(b,vec3(1.),.4)*exp(-v*v*30.)*in_*.35*G+vec3(1.)*pow(L,20.)*.32; cov=.30+.30*rim+.45*core*in_; }
  else if(k==6){ // a blade: a rib in the middle, alight towards its tip
    float rib=exp(-v*v*22.),tw=.55+.45*nr.x,ve=pow(.5+.5*cos((s/max(wd,.001)*1.1-av*1.6)*6.28),8.); c=a*(.02+.30*tw*tw)*(.55+.6*vn(vec3(s*70.,v*1.5,sd*9.)))+a*(rib*.14+ve*.05)+b*G*pow(u,2.4)*(.40+.75*rib+.30*ve+.25*rim)+b*G*.02; cov=.93; }
  else if(k==7){ float w=vn(vec3(s*95.,v*2.4,uT*.7+sd*9.)),e=smoothstep(1.,.55,av+.42*w); c=(a*(.05+.26*w)+b*G*(.05+.75*w*w))*e+mix(a,b,.5)*smoothstep(.10,.0,abs(av+.42*w-.96))*.42; c*=1.-u*.6; cov=(.22+.35*w)*e*(1.-u*.6); }
  else if(k==8){ // the wing of a ray, from above
    float f=u; vec2 sp=vec2(s*52.,v*wd*52.)+sd*9.; vec2 id=floor(sp),fr=fract(sp)-.5-.55*(h22(id)-.5); float dot_=smoothstep(.24,.10,length(fr))*step(.42,h21(id+3.1)); c=a*(.03+.48*L2)*(1.-.35*f)*(.7+.5*vn(vec3(sp*.6,1.)))+a*rim*.22+moon*sky*.30+b*G*(exp(-pow((f-.90)/.07,2.))*.55)+b*G*dot_*(1.-.7*f)*(.55+.45*sin(uT*2.-s*30.)); cov=.94; }
  else if(k==9){ float core=exp(-v*v*4.5); c=a*core*(.8+G); cov=core*.35; }
  else { // a band of silver: long bodies without scales, darker bars on them
    float bar=smoothstep(.30,.62,vn(vec3(s*(14.+Q.y*30.),sd*30.,0.))); c=mix(a,a*.30,bar*.8)*(.03+.95*L2)+moon*sky*.25+b*G*exp(-pow((y-.35)/.14,2.))*(.35+.65*pow(.5+.5*sin(s*60.-uT*4.),3.))*.9+vec3(1.)*pow(L,18.)*.30; cov=.96; }
  o=vec4(max(c*al*H.w,vec3(0)),clamp(cov*al*H.w,0.,1.)); }`;

export class Ribbons {
  constructor(stage) { this.s = stage; const { G } = stage; this.T = G.tex({ w: WIDE, h: MOST, ifmt: 'RGBA32F', filter: 'NEAREST' }); this.D = new Float32Array(WIDE * MOST * 4); this.n = 0; }
  free() { this.s.G.free(this.T); } begin() { this.n = 0; }
  // P: [x, y, half its width] each. back: which side of the way it runs is its back. s0: how far along it already is, for one that goes on from another
  put(kind, P, { a = [1, 1, 1], b = a, glow = 1, seed = 0, k = 1, back = -1, p = 0, q = 0, r = 0, m = 0, s0 = 0 } = {}) {
    if (this.n >= MOST || P.length < 2 || k < .004) return; const D = this.D, o = this.n++ * WIDE * 4, n = Math.min(PTS, P.length); D.set([kind, n, seed, k, a[0], a[1], a[2], glow, b[0], b[1], b[2], m, back, p, q, r], o); let s = s0; for (let i = 0; i < n; i++) { const c = P[n === P.length ? i : Math.round(i * (P.length - 1) / (n - 1))], j = o + 16 + i * 4; if (i) s += Math.hypot(c[0] - D[j - 4], c[1] - D[j - 3]); D[j] = c[0]; D[j + 1] = c[1]; D[j + 2] = Math.max(.0002, c[2]); D[j + 3] = s; }
  }
  // all of them go over at once; then they can be drawn in any stretches
  load() { if (!this.n) return; const { g } = this.s; g.bindTexture(g.TEXTURE_2D, this.T.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, WIDE, this.n, g.RGBA, g.FLOAT, this.D.subarray(0, this.n * WIDE * 4)); }
  draw(prog, U, tgt, from = 0, to = this.n) { const n = to - from; if (n < 1) return; const { G, g } = this.s; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); G.bind(prog, tgt, tgt.w, tgt.h, { ...U, uRow: this.T, uFrom: from }); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, PTS * 2, n); }
}
