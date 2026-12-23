// Carom, as light and paint. Every real thing on the wall is hung with a string of fairground bulbs and ringed with stripes, the way the big machines of 1970 were painted.
// Finish a thing and its stripes run out over the wall until they meet the next one's; finish them all and the whole wall flows.
import { ROOM, NOISE } from '../js/show/stage.js';
import { Brush, QUAD, clamp, hyp, mix } from '../kessler/brush.js';
import { write, lengthOf } from '../kessler/letters.js';
import { COLORS } from '../kessler/world.js';
import { R, LONG, REST } from './table.js';
const hex = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a), WHITE = [.92, .95, 1];
// four paints and the enamel under them
export const LOOKS = [['#F4E3BE', '#E2412B', '#F0A62C', '#1E9C96', '#0A1236'], ['#FBE9D2', '#EE4F86', '#F58B3C', '#25AFC0', '#250A34'], ['#E9F1FF', '#2F6BF2', '#FF7A2E', '#8FD0FF', '#060A20'], ['#F6EDD0', '#D3301E', '#E9B93A', '#2E7C48', '#07190F'], ['#EFE2FF', '#8B45E8', '#F2C14E', '#E9457A', '#10082A']].map(L => L.map(hex));
const GLASS = [1, .58, .19], BAND = .0132, FIRST = .0125;

const FIELD = NOISE + ROOM + `uniform sampler2D uSide,uWave,uLm,uN0,uN1,uN2,uN3; uniform vec2 uWx,uSeat,uSk; uniform vec4 uTh[16],uSl[4]; uniform vec3 uInk[5]; uniform float uPhoto,uDim,uFlow,uWild,uShow; out vec4 o;
const float BAND=${BAND},FIRST=${FIRST};
float tri(vec2 p,vec2 a,vec2 b,vec2 c){ vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c; vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.); float s=sign(e0.x*e2.y-e0.y*e2.x); vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x))); return -sqrt(d.x)*sign(d.y); }
vec3 ink(float n){ int i=int(mod(n+.5,4.)); return uInk[i]; }
float lum(vec3 c){ return dot(c,vec3(.3,.5,.2)); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); float px=uTx.y; vec4 S=texture(uSide,u); float s=S.r,lit=S.g,real=clamp(S.b*1.6-.3,0.,1.),low=S.a; vec2 wv=texture(uWave,u).rg, g=vec2(texture(uWave,u+vec2(uWx.x,0)).r-texture(uWave,u-vec2(uWx.x,0)).r,texture(uWave,u+vec2(0,uWx.y)).r-texture(uWave,u-vec2(0,uWx.y)).r); vec2 pw=p+g*.030*smoothstep(.002,.030,s),uw=U2(pw);
  vec2 e=vec2(1.8/480.,0.); vec3 L=texture(uLm,u).rgb; vec2 lg=vec2(lum(texture(uLm,u+vec2(e.x,0)).rgb)-lum(texture(uLm,u-vec2(e.x,0)).rgb),lum(texture(uLm,u+vec2(0,e.x*uAsp)).rgb)-lum(texture(uLm,u-vec2(0,e.x*uAsp)).rgb)); float lm=lum(L);
  // whose is this place, and how far from it
  vec4 A=texture(uN0,uw),B=texture(uN1,uw),C=texture(uN2,uw),D=texture(uN3,uw); float d0=9.,d1=9.; int id=0; for(int i=0;i<16;i++){ float v=(i<4?A:i<8?B:i<12?C:D)[i&3]; if(v<d0){ d1=d0; d0=v; id=i; } else if(v<d1) d1=v; } vec4 T=uTh[id];
  // the enamel: rays out of the flippers, and flakes of metal in it
  vec2 q=pw-uSeat; float an=atan(q.x,-q.y)*4.7746+uT*.03, ra=length(q), fr=abs(fract(an)-.5), aw=px*5./max(ra,.04); float ray=smoothstep(.25-aw,.25+aw,fr); vec3 enamel=uInk[4]*(.34+.95*ray*exp(-ra*1.1)*(1.+1.6*uAud.x))+uInk[4]*max(0.,wv.r)*2.2;
  vec2 fc=floor(p*540.); float fh=h21(fc), fl=step(.965,fh)*(.4+.6*sin(fh*900.+uT*(1.+fh*3.)+p.x*40.)); vec3 c=enamel*(1.+L*9.)+uInk[4]*L*3.+mix(uInk[0],uInk[3],step(.98,fh))*max(0.,fl)*(L*.55+.012+max(0.,wv.r)*.05);
  // the stripes round it
  float b=(d0-FIRST-uFlow*uWild)/BAND, n=floor(b), f=fract(b), a1=px*1.1/BAND, line=smoothstep(.07-a1,.07+a1,f)*smoothstep(.93+a1,.93-a1,f), reach=T.x, on=smoothstep(FIRST-px,FIRST+px,d0)*smoothstep(reach+px,reach-px,d0)*smoothstep(.0012,.0012+px*2.,d1-d0), full=T.z; vec3 paint=ink(n+T.w); float level=mix(.030+.075*T.y,.27+.06*sin(d0*60.-uT*2.4),full); vec3 st=paint*line*(level+L*.62*(.35+.65*max(full,T.y))+max(0.,wv.r)*.22); c=mix(c,st+enamel*.4*(1.-line),on*uShow); c+=mix(paint,vec3(1),.35)*exp(-pow((d0-reach)*95.,2.))*uTh[id].z*step(FIRST,d0)*max(0.,1.-reach*2.6)*.55*uShow;
  float open=smoothstep(-.0008,.0016,s); vec3 play=c;
  // what is really there: lit by its own bulbs
  vec3 skin=pow(texture(uSkin,u).rgb,vec3(2.2)); skin/=max(max(skin.r,max(skin.g,skin.b)),.16); vec3 nr=facing(u,k,1.5); vec2 ld=lg/(length(lg)+.004); float dif=.42+.75*max(0.,nr.x*0.+dot(vec2(dot(nr,uA[k]),dot(nr,uC[k])),ld))+.35*max(0.,dot(nr,uN[k])); float ed=texture(uSurf,u).g; vec3 body=skin*(.020+L*1.15*dif)+uInk[0]*ed*(.012+L*.40);
  // under the guides: the same paint, following them down
  float dg=-s; vec3 ap=uInk[4]*(.30+L*3.); ap=mix(ap,uInk[1]*(.17+L*.8),smoothstep(.0055-px,.0055+px,dg)*smoothstep(.0165+px,.0165-px,dg)); ap=mix(ap,uInk[2]*(.15+L*.8),smoothstep(.0195-px,.0195+px,dg)*smoothstep(.0265+px,.0265-px,dg)); ap=mix(ap,uInk[0]*(.13+L*.8),smoothstep(.0295-px,.0295+px,dg)*smoothstep(.0335+px,.0335-px,dg)); vec3 fill=mix(uInk[4]*(.22+L*2.),ap,smoothstep(.35,.65,low)); body=mix(fill,body,max(real,smoothstep(.05,.02,d0)*step(d0,.012))); c=mix(body,play,open);
  // steel round everything that is not real
  float r1=exp(-pow(s/.00125,2.)), r2=exp(-pow((s+.0040)/.0008,2.)), gl=.45+.55*vn(vec3(p*21.,uT*.25)); c+=(vec3(.62,.70,.85)*r1*(.10+.24*gl+lm*2.2)+vec3(.62,.70,.85)*r2*(.02+lm*.7)+L*r1*.8)*(1.-real)*lit;
  // two wedges over the lanes: rubber, and a painted face
  for(int i=0;i<2;i++){ vec2 a=uSl[i*2].xy,b2=uSl[i*2].zw,cc=uSl[i*2+1].xy; if(uSl[i*2+1].z<.5) continue; float t=tri(p,a,b2,cc),h=uSk[i]; float in1=smoothstep(px,-px,t+.0015); vec3 face=mix(uInk[1],uInk[0],smoothstep(-.0115-px,-.0115+px,t)*0.+smoothstep(px,-px,t+.0125)); face=mix(face,uInk[1],smoothstep(px,-px,t+.0205)); vec3 w=face*(.13+L*.85+h*.75); c=mix(c,w,in1); c+=mix(uInk[0],vec3(1.,.8,.5),h)*exp(-pow((t-.0035)/.0022,2.))*(.22+1.5*h+lm); c+=uInk[2]*exp(-max(0.,t)*42.)*h*.45; }
  c+=skin*skin*uPhoto*lit; o=vec4(c*uDim*mix(.30,1.,lit),1); }`;

const BULB = ROOM + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform float uSz; out vec2 q; out vec4 c; out float ht; void main(){ int v=gl_VertexID%6; q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); vec2 p=aP.xy+q*(uSz>0.?uSz*(.6+.4*aC.w):aP.z*3.4); c=aC; ht=aP.w; gl_Position=vec4(p.x*2./uAsp,p.y*2.,0,1); if(uSz>0.&&ht<.02) gl_Position=vec4(9,9,9,1); }`;
const BULBF = `in vec2 q; in vec4 c; in float ht; out vec4 o; void main(){ vec2 p=q*3.4; float r=length(p),w=fwidth(r)+1e-4,g=smoothstep(1.+w,1.-w,r); vec3 n=vec3(p,sqrt(max(0.,1.-r*r))); float sp=pow(max(0.,dot(n,normalize(vec3(-.50,-.62,.60)))),36.); vec3 dark=c.rgb*(.030+.045*n.z)+vec3(.30,.32,.36)*sp*.55+c.rgb*pow(1.-n.z,3.)*.10; float fil=exp(-(p.x*p.x*3.2+p.y*p.y*9.)); vec3 lit=c.rgb*(.55+.75*n.z)+mix(c.rgb,vec3(1.,.90,.70),.72)*fil*1.9; vec3 body=dark*(1.-min(1.,ht)*.6)+lit*ht; float rim=smoothstep(1.32,1.10,r)*(1.-g); vec3 k=body*g+vec3(.02,.018,.02)*rim; float h=max(0.,1.-r/3.4); k+=c.rgb*ht*(.26/(1.+r*r*1.1)*h*h*2.2)*(1.-g); o=vec4(k,g*.96+rim*.55); }`;
// how much each lit bulb throws on the wall round it
const HALOF = `in vec2 q; in vec4 c; in float ht; out vec4 o; void main(){ float r=length(q); if(r>1.) discard; float f=1.-r; o=vec4(c.rgb*ht*(f*f*.055+exp(-r*r*26.)*.20)*c.w,1); }`;
const PARTS = NOISE + ROOM + `in vec2 q; flat in vec4 A,B,C,D,E; uniform sampler2D uLm; uniform vec3 uInk[5]; uniform vec2 uSeat; out vec4 o; vec3 c=vec3(0); float al=0.;
void put(vec3 k,float a){ a=clamp(a,0.,1.); c=mix(c,k,a); al=al+(1.-al)*a; } float ab(float d,float px){ return clamp(.5-d/px,0.,1.); } vec3 ink(float n){ return uInk[int(mod(n+.5,4.))]; }
float bat(vec2 p,float a,float s,float L,float r0,float r1){ float ca=cos(a)*s,sa=sin(a); vec2 v=vec2(p.x*ca+p.y*sa,-p.x*sa*s+p.y*cos(a)*1.); v=vec2(p.x*ca+p.y*sa,p.y*ca-p.x*sa); float t=clamp(v.x/L,0.,1.); return length(v-vec2(t*L,0.))-mix(r0,r1,t); }
void main(){ int k=int(A.w+.5); float r=length(q),px=max(fwidth(q.x),1e-4); vec2 u=gl_FragCoord.xy*uTx; vec3 L=texture(uLm,u).rgb; float lm=dot(L,vec3(.3,.5,.2)); vec3 key=normalize(vec3(-.45,-.62,.64));
  if(k==1){ // a bumper: skirt, ring, and a painted cap with a lamp under it
    float h=B.x,sq=B.y; vec2 v=q/(1.-.05*sq); float rr=length(v),an=atan(v.x,-v.y); put(vec3(.0),ab(length(q-vec2(.03,.07))-.98,.24)*.55); put(vec3(.55,.60,.70)*(.10+.30*(.5-.5*v.y)+lm*1.6+h*1.2),ab(abs(rr-.975)-.030,px)); put(uInk[4]*(.8+L*4.),ab(rr-.945,px)); float st=.60+.16*cos(an*8.); vec3 cap=mix(ink(B.z+1.),ink(B.z),ab(rr-st,px)); cap=mix(cap,ink(B.z+2.),ab(rr-.30,px)); cap=mix(cap,uInk[0],ab(abs(rr-.80)-.020,px)); float dome=sqrt(max(0.,1.-rr*rr*.92)); vec3 n=normalize(vec3(v*.75,dome)); float sh=.35+.65*max(0.,dot(n,key)); put(cap*(sh*(.24+L*.9)+h*(1.15-.55*rr)),ab(rr-.88,px)); c+=vec3(1.)*pow(max(0.,dot(reflect(-key,n),vec3(0,0,1))),50.)*(.35+h)*al; float ha=max(0.,1.-max(0.,rr-.9)/.30); c+=mix(uInk[2],vec3(1.,.8,.5),.5)*h*ha*ha*.45; }
  else if(k==2){ // a flipper. B: angle now, side, length; angle before
    vec2 p=q*A.z; float s=B.y,L0=B.z,cv=0.,in1=0.,hl=0.; float px2=px*A.z; for(int i=0;i<5;i++){ float a=mix(B.w,B.x,float(i)/4.); float d=bat(p,a,s,L0,C.x,C.y); cv+=ab(d,px2); in1+=ab(d+.0026,px2); float ca=cos(a)*s,sa=sin(a); vec2 v=vec2(p.x*ca+p.y*sa,p.y*ca-p.x*sa); float w=v.y*(s>0.?1.:-1.); hl+=smoothstep(.0045,.0,abs(w+.0036*(1.-v.x/L0*.4)))*ab(d+.0040,px2); } cv/=5.; in1/=5.; hl/=5.; float ds=bat(p-vec2(.0035,.0075),B.x,s,L0,C.x,C.y); put(vec3(0),clamp(.5-ds/.010,0.,1.)*.60); vec3 rub=D.rgb; put(rub*(.30+L*1.1+C.z*.5),cv); put(uInk[0]*(.42+L*1.1+C.z*.45),in1); c+=vec3(1.)*hl*(.18+C.z*.35); float ph=length(p); put(vec3(.62,.66,.74)*(.22+.5*(.5-.5*p.y/C.x)+lm*1.2),ab(ph-C.x*.50,px2)); put(D.rgb*.35,ab(ph-C.x*.20,px2)); }
  else if(k==3){ // the ball: steel, with the wall in it
    put(vec3(0),clamp(1.25-length((q-vec2(.42,.62))*vec2(.92,1.05)),0.,1.)*.72); if(r<1.+px){ float z=sqrt(max(0.,1.-r*r)); vec3 n=vec3(q,z); vec3 rf=vec3(2.*z*n.xy,2.*z*z-1.); vec2 at=A.xy+rf.xy*(.10+.30*(1.-max(0.,rf.z))); vec2 au=clamp(at/vec2(uAsp,1.)+.5,0.,1.); vec3 seen=textureLod(uLm,au,0.).rgb; vec3 wall=pow(texture(uSkin,au).rgb,vec3(2.2)); float hz=smoothstep(-.12,.10,-rf.y+.10*sin(rf.x*3.)); vec3 sky=mix(vec3(.012,.014,.022),mix(vec3(.16,.19,.27),vec3(.50,.56,.68),clamp(-rf.y,0.,1.)),hz); vec3 m=sky*(.55+B.x*.4)+seen*(2.6+wall*2.)+uInk[2]*.05*smoothstep(.2,1.,rf.y); m+=vec3(1.,.98,.94)*(pow(max(0.,dot(n,normalize(vec3(-.42,-.55,.72)))),70.)*2.6+pow(max(0.,dot(n,normalize(vec3(.50,.48,.55)))),24.)*.16); m*=mix(1.,.35,pow(r,7.)); m+=B.y*mix(uInk[2],vec3(1),.4)*.8; put(m,ab(r-1.,px)); } }
  else if(k==4){ // a lamp under the playfield, for a letter
    float h=B.x,fl=B.y; vec3 col=ink(B.z); put(vec3(.45,.50,.60)*(.08+lm+.2*h),ab(abs(r-.95)-.05,px)); put(col*(.060+L*.35+h*(.30-.10*r)+fl*.9),ab(r-.88,px)); float ha=max(0.,1.-max(0.,r-.9)/.32); c+=col*(h*.22+fl*.5)*ha*ha*(1.-al); }
  else if(k==5){ float t=B.x; c+=C.rgb*(exp(-pow((r-t)/(.035*B.y),2.))*1.3+exp(-pow((r-t*.93)/(.12*B.y),2.))*.32)*pow(1.-t,1.2)*C.w; }
  else if(k==6){ put(vec3(.55,.60,.70)*(.3+.4*(.5-.5*q.y)+lm),ab(abs(r-.72)-.20,px)); }
  o=vec4(c,al); }`;

// a heap of small things, drawn in one go: eight numbers each
class Heap {
  constructor(s, max) { const { g } = s; this.s = s; this.D = new Float32Array(max * 8); this.max = max; this.n = 0; this.vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferData(g.ARRAY_BUFFER, this.D.byteLength, g.DYNAMIC_DRAW); this.va = g.createVertexArray(); g.bindVertexArray(this.va); for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16); g.vertexAttribDivisor(i, 1); } g.bindVertexArray(s.vao); }
  put(a, b, c, d, e, f, g, h) { if (this.n >= this.max) return; const j = this.n++ * 8, D = this.D; D[j] = a; D[j + 1] = b; D[j + 2] = c; D[j + 3] = d; D[j + 4] = e; D[j + 5] = f; D[j + 6] = g; D[j + 7] = h; }
  send() { const { g } = this.s; g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferSubData(g.ARRAY_BUFFER, 0, this.D.subarray(0, this.n * 8)); }
  draw() { const { g } = this.s; g.bindVertexArray(this.va); g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.n); g.bindVertexArray(this.s.vao); }
  free() { this.s.g.deleteBuffer(this.vb); this.s.g.deleteVertexArray(this.va); }
}

export class View extends Brush {
  static early = [...Brush.early, [FIELD], [PARTS, QUAD], [BULBF, BULB], [HALOF, BULB]];
  // game: { W: the pinball (world.js), A: the arena of this wall, step(dt), heard(events), paint?(view, U, c), paused, photo, record, tip() }
  constructor(stage, game) {
    super(stage, game, game.A); const { G } = stage; Object.assign(this.P, G.carom ||= { field: G.prog(FIELD), parts: G.prog(PARTS, QUAD), bulb: G.prog(BULBF, BULB), halo: G.prog(HALOF, BULB) });
    this.heap = new Heap(stage, 1500); this.flow = 0; this.wild = 0; this.score = 0; this.show = 1; this.sayT = null; this.say = null; this.ink = LOOKS[0].map(c => c.slice()); this.seen = 0; this.nt = [0, 1, 2, 3].map(() => null); this.paint = game.paint ? (...a) => game.paint(...a) : null; this.signs = new Map(); this.onto(game.W.T); this.resize();
  }
  free() { super.free(); const { G } = this.s; for (const t of [...this.nt, this.lm]) G.free(t); this.heap.free(); }
  resize() { const { s } = this; s.G.free(this.lm); this.lm = s.target(Math.max(8, s.w >> 2), Math.max(8, s.h >> 2)); }
  // another table on the same wall
  onto(T) {
    const { G } = this.s; this.T = T; this.A = Object.assign(Object.create(this.game.A), { sdf: T.sdf, at: (x, y) => T.at(x, y), normal: (x, y) => T.normal(x, y) }); if (!T.side) T.dress(this.game.A, this.game.S); G.free(this.sdf); this.sdf = G.tex({ w: T.w, h: T.h, ifmt: 'RGBA16F', data: T.side }); this.nt.forEach((t, i) => { G.free(t); this.nt[i] = G.tex({ w: T.w, h: T.h, ifmt: 'RGBA16F', data: T.near[i] }); });
    this.reach = T.things.map(() => 0); this.full = T.things.map(() => 0); this.glow = T.things.map(() => 0); this.plan();
  }
  // Places for what has to be read. The numbers go on the apron, left and right of the flippers, as large as they fit; where there is none, high on the wall
  plan() {
    const T = this.T, { w, h } = T, n = w * h, ok = new Uint8Array(n); for (let j = 0; j < n; j++) ok[j] = T.inside[j] && T.under[j] && T.side[j * 4] < -.034 ? 1 : 0; for (const t of T.things) for (const j of t.J) ok[j] = 0;
    const find = (ratio, most) => { const I = new Int32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += ok[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } } for (let b = Math.round(most * h); b > h * .026; b--) { const a = Math.ceil(b * ratio); let best = null; for (let y = 0; y + b <= h; y++) for (let x = 0; x + a <= w; x++) { if (I[(y + b) * (w + 1) + x + a] - I[y * (w + 1) + x + a] - I[(y + b) * (w + 1) + x] + I[y * (w + 1) + x] !== a * b) continue; let dim = 0; for (let i = 0; i < 9; i++) dim += 1 - T.tone[(y + ((i / 3 | 0) + .5) / 3 * b | 0) * w + (x + (i % 3 + .5) / 3 * a | 0)]; const v = Math.abs((x + a / 2) / h - T.asp / 2 - T.fx) + (y + b / 2) / h * .3 + dim / 9 * .8; if (!best || v < best.v) best = { v, x: (x + a / 2) / h - T.asp / 2, y: (y + b / 2) / h - .5, w: a / h, h: b / h, X: x, Y: y, a, b }; } if (best) { for (let y = best.Y; y < best.Y + b; y++) for (let x = Math.max(0, best.X - 3); x < Math.min(w, best.X + a + 3); x++) ok[y * w + x] = 0; return best; } } return null; };
    const A = this.game.A, num = find(6.9, .066), bal = find(3.4, .042), hung = T.pops.map(p => ({ x: p.x, y: p.y, w: p.r * 2.3, h: p.r * 2.3 })), top = num ? null : A.box(8, 0, -.42, { pull: .30, most: .10, taken: hung }), keep = [{ x: T.fx, y: T.fy - .02, w: .46, h: .26 }, num, bal].filter(Boolean), title = A.box(5.2, T.fx * .5, -.08, { pull: .20, gap: .004, taken: [...keep, ...hung] }) || { x: T.fx * .4, y: -.05, w: .7, h: .14 }; this.room = { num: num || top, bal, title };
  }

  // ---- what happens, as light
  on(e) {
    const T = this.T, W = this.game.W, I = this.ink, warm = [1, .72, .38]; switch (e.k) {
      case 'hit': this.push(e.x, e.y, .024, .28 + .35 * Math.min(1.4, e.v)); this.lamp(e.x, e.y, warm, .5 + e.v * .5, .22, .10); if (T.things[e.id]) this.glow[e.id] = Math.min(1.4, (this.glow[e.id] || 0) + .35 + .4 * e.v); if (e.v > .5) this.spray(e.x, e.y, 5 + e.v * 5 | 0, warm, .32, { dir: Math.atan2(e.ny, e.nx), wide: 2.2, life: .32, r: .0022, st: .03 }); break;
      case 'knock': if (e.v > .5) { this.push(e.x, e.y, .018, .12 * e.v); this.spray(e.x, e.y, 3, [.8, .85, 1], .22, { life: .22, r: .0018, st: .03 }); } break;
      case 'pop': this.push(e.x, e.y, .045, 1.0); this.shock(T.pops[e.i].x, T.pops[e.i].y, .10, I[2], .34, 1.2, .8); this.lamp(e.x, e.y, warm, 1.6, .28, .16); break;
      case 'sling': this.push(e.x, e.y, .040, .8); this.lamp(e.x, e.y, warm, 1.3, .24, .15); this.spray(e.x, e.y, 7, I[0], .4, { dir: Math.atan2(e.ny, e.nx), wide: 1.8, life: .3, r: .0022 }); break;
      case 'bat': if (e.live) { this.push(e.x, e.y, .022, .35); this.lamp(e.x, e.y, WHITE, .35, .14, .08); } break;
      case 'clack': if (e.v > .2) { this.spray(e.x, e.y, 6, WHITE, .3, { life: .25, r: .0020 }); this.push(e.x, e.y, .018, .3); } break;
      case 'hop': this.push(e.x, e.y, .020, .3); break;
      case 'tick': this.push(e.x, e.y, .012, .16); break;
      case 'ride': this.shock(e.x, e.y, .07, warm, .4, 1.2); this.lamp(e.x, e.y, warm, 1.2, .5, .14); break;
      case 'off': this.shock(e.x, e.y, .05, I[0], .3); break;
      case 'hot': this.shock(e.x, e.y, .13, I[2], .6, 1.2, .7); break;
      case 'done': this.push(e.x, e.y, .10, 2.4); this.lamp(e.x, e.y, warm, 2.4, .9, .34); this.shock(e.x, e.y, .34, I[0], .9, 1.6, .55); this.glow[e.id] = 1.6; break;
      case 'letter': { const l = T.letters.find(q => q.i === e.i); if (l) { this.shock(l.x, l.y, .05, I[l.i % 4], .4, 1.2); this.push(l.x, l.y, .02, .5); } break; }
      case 'word': this.tell('×' + e.mult, 'Every letter lit'); for (const l of T.letters) this.shock(l.x, l.y, .09, I[l.i % 4], .7, 1.4); break;
      case 'rung': this.lamp(e.x, e.y, warm, .9, .3, .12); this.push(e.x, e.y, .02, .5); break;
      case 'ladder': this.tell('Corner', 'The save is back on'); for (const l of T.ladders) for (const r of l.rungs) this.lamp(r.x, r.y, warm, 1.4, .9, .18); break;
      case 'chain': this.pop(e.n + ' in a row', e.x, e.y - .04, I[2], .017); break;
      case 'pts': this.pop('+' + e.n.toLocaleString('en-US'), e.x, e.y - .02, I[0], clamp(.012 + Math.log10(e.n) * .0035, .018, .030)); break;
      case 'multi': this.tell('Multiball', 'Another one is coming'); break;
      case 'blaze': this.tell('All alight', 'Everything counts now'); for (const t of T.things) this.shock(t.x, t.y, .34, I[t.id % 4], 1.3, 1.4, .32); this.push(T.fx, T.fy - .3, .2, 2.6); break;
      case 'again': this.tell('Again', 'That one was too quick to count', 1.6); break;
      case 'drain': this.shock(e.x, e.y, .07, I[1], .5); break;
      case 'lost': break;
      case 'tilt': this.tell('Tilt', 'That was one shove too many'); break;
      case 'nudge': this.push(T.fx + e.dx * .2, T.fy - .2, .20, .8); break;
      case 'turn': this.tell(['Green', 'Amber', 'Blue', 'Pink'][e.slot % 4], 'Your ball', 2, COLORS[e.slot % 4]); break;
      case 'deal': this.tell('Table ' + e.level, 'The same wall, dealt again', 2.6); break;
      case 'serve': if (!e.again) { const m = W.me; if (m.left < 3 && W.rule !== 'versus') this.tell(m.left === 1 ? 'Last ball' : 'Ball ' + (4 - m.left), '', 1.6); } break;
      case 'begin': this.say = null; this.score = 0; this.shock(T.fx, T.fy, .5, I[2], 1, 2.4, .8); this.push(T.fx, T.fy - .1, .12, 1.4); break;
    }
  }
  tell(big, small = '', life = 2.2, c = null) { this.say = { big, small, a: 0, life, c }; }

  step(st, dt, M) {
    const g = this.game, W = g.W; g.step(dt, M); if (W.T !== this.T) this.onto(W.T); const ev = W.ev.splice(0); for (const e of ev) this.on(e); g.heard?.(ev); const d = g.paused ? 0 : Math.min(dt, .05); this.dt = dt; this.t += d; this.age(d); this.sway(d, .985); const T = this.T, L = LOOKS[(W.level - 1) % LOOKS.length]; this.ink.forEach((c, i) => { this.ink[i] = mix(c, L[i], Math.min(1, dt * 2)); });
    if (this.say && (this.say.a += d) > this.say.life) this.say = null; const s = W.me.score; this.score = Math.abs(s - this.score) < 12 ? s : this.score + (s - this.score) * Math.min(1, dt * 9);
    // the paint: three rings while there is work to do, and out over the wall when it is done
    T.things.forEach((t, i) => { const part = t.n ? t.on / t.n : 0, f = t.done || W.blaze > 0 ? 1 : 0; this.full[i] += (f - this.full[i]) * Math.min(1, d * 5); const want = f ? .62 : FIRST + BAND * (t.n > 2 ? 3 : 1); this.reach[i] += (want - this.reach[i]) * Math.min(1, d * (f ? 1.1 : 6)); this.glow[i] *= Math.exp(-d * 3.4); }); this.wild += ((W.blaze > 0 ? 1 : 0) - this.wild) * Math.min(1, d * 2); this.flow = (this.flow + d * .055) % (BAND * 4); const idle = W.state === 'idle' || W.state === 'over'; this.show += ((W.state === 'deal' ? 0 : 1) - this.show) * Math.min(1, d * 4); this.idle = (this.idle ?? 1) + ((idle ? 1 : 0) - (this.idle ?? 1)) * Math.min(1, d * 3);
  }

  // a word in bulbs: where they sit is worked out once
  sign(t, size, gap = 1) { const k = t + '|' + gap; let S = this.signs.get(k); if (!S) { S = []; write(t, 0, 0, 6, (a, b, X, Y, f) => { const n = Math.max(1, Math.round(hyp(X - a, Y - b) / gap)); for (let i = 0; i <= n; i++) { const x = a + (X - a) * i / n, y = b + (Y - b) * i / n; if (!S.some(q => hyp(q[0] - x, q[1] - y) < gap * .55)) S.push([x, y, f]); } }); if (this.signs.size > 60) this.signs.clear(); this.signs.set(k, S); } return S; }
  // heat(f, i): how bright the i-th of them is, f from left to right
  spell(t, x, y, size, c, heat, gap = 1) { const S = this.sign(t, size, gap), k = size / 6, r = Math.max(.0016, k * gap * .40); S.forEach((q, i) => this.heap.put(x + q[0] * k, y + q[1] * k, r, heat(q[2], i), c[0], c[1], c[2], Math.min(1, r / .0052))); }

  draw(U, c) {
    const { s, T, ink: I, heap } = this, { G, g } = s, g0 = this.game, W = g0.W, t = this.t, now = W.t, warm = GLASS, dim = g0.paused ? .35 : 1; heap.n = 0; U = { ...U, uT: t, uInk: I.flat(), uSeat: [T.fx, T.fy] };
    // every bulb on the wall
    const blaze = W.blaze > 0, r = .0054; for (const b of T.bulbs) { const q = T.things[b.g], a = now - (b.t ?? -9); let h = b.on ? 1 + 1.3 * Math.exp(-a * 6) : .02; if (b.on && q.done) h = .62 + .38 * Math.sin(t * 7 - b.at * .22) + 1.3 * Math.exp(-a * 6); else if (!b.on && q.hot) h = .10 + .16 * Math.max(0, Math.sin(t * 5 - b.at * .30)); if (blaze) h = .35 + .95 * Math.max(0, Math.sin(t * 9 - b.at * .35 + b.g)); if (this.idle > .02) h = Math.max(h * (1 - this.idle), this.idle * (.05 + .95 * Math.max(0, Math.sin(t * 2.6 - b.at * .11 + b.g * 2)) ** 5)); if (b.on && a >= 0 && a < .02) h = 2; heap.put(b.x + b.nx * .0012, b.y + b.ny * .0012, r, h * dim, warm[0], warm[1], warm[2], 1); }
    for (const l of T.ladders) l.rungs.forEach((q, i) => { const a = now - q.t, won = q.won ? Math.max(0, 1 - (now - q.won) / 1.6) : 0, h = q.on ? 1 + 1.2 * Math.exp(-a * 6) : .03 + .10 * this.idle * Math.max(0, Math.sin(t * 3 - i)) + won * (.5 + .5 * Math.sin(t * 24 + i)); for (const o of [-.016, 0, .016]) heap.put(q.x + o, q.y, .0046, h * dim, warm[0], warm[1], warm[2], 1); });
    // the lamp under each pair of flippers: while it burns, a ball that falls through comes back
    const under = (x, y, z, on, a) => { const h = on ? .85 + .25 * Math.sin(t * 2.6 + x * 9) + 1.4 * Math.exp(-a * 5) : .04 + 1.8 * Math.exp(-a * 3); for (const [o, k] of [[0, 1], [-.017 * z, .55], [.017 * z, .55]]) heap.put(x + o, y, .0062 * (.5 + .5 * z) * (o ? .8 : 1), h * k * dim, warm[0], warm[1], warm[2], 1); }; for (const p of T.perch || []) under(p.fx, p.floor - .010, p.k, p.safe && W.state !== 'over', now - (p.t ?? -9)); if (W.state === 'play' || W.state === 'aim') under(T.fx, T.fy + .034 + .046 * T.k, T.k, W.state === 'aim' || W.save > 2 || (W.save > 0 && W.save * 5 % 1 > .5), 9);
    this.words(W, t, dim); heap.send();
    // what they throw on the wall
    const lm = this.lm; g.bindFramebuffer(g.FRAMEBUFFER, lm.f); g.viewport(0, 0, lm.w, lm.h); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); s.add(); G.bind(this.P.halo, lm, lm.w, lm.h, { ...U, uSz: .085 }); heap.draw(); const n0 = heap.n; const extra = this.extra ||= new Heap(s, 200); extra.n = 0; for (const q of this.lamps) { const k = (1 - q.a / q.life) ** 2; extra.put(q.x, q.y, .01, q.k * k * 1.6 * dim, ...q.c, clamp(q.z * 11, .4, 3)); } for (const p of T.pops) { const k = Math.exp(-(now - p.t) * 5); extra.put(p.x, p.y, .01, (.10 + 2.6 * k) * dim, ...mix(I[2], warm, .5), 1.7); } T.slings.forEach((q) => { const k = Math.exp(-(now - q.t) * 6), P = q.P; extra.put((P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3, .01, (.05 + 2.2 * k) * dim, ...mix(I[0], warm, .5), 1.7); }); for (const b of W.balls) extra.put(b.x, b.y, .01, .16 * dim, .75, .85, 1, .6); T.things.forEach((q, i) => { if (this.glow[i] > .05) extra.put(q.x, q.y, .01, this.glow[i] * .8 * dim, ...warm, clamp(Math.sqrt(q.a) * 4.5, .8, 3)); }); extra.send(); extra.draw(); void n0;
    // the wall
    const Th = new Float32Array(64); T.things.slice(0, 16).forEach((q, i) => Th.set([this.reach[i], q.n ? q.on / q.n : 0, this.full[i] + this.glow[i] * .25, q.id % 4], i * 4)); const Sl = new Float32Array(16); T.slings.forEach((q, i) => Sl.set([...q.P[0], ...q.P[1], ...q.P[2], 1, 0], i * 8)); s.plain();
    G.draw(this.P.field, c, c.w, c.h, { ...U, uSide: this.sdf, uWave: this.w0, uWx: [1 / this.ww, 1 / this.wh], uLm: lm, uN0: this.nt[0], uN1: this.nt[1], uN2: this.nt[2], uN3: this.nt[3], uTh: Th, uSl: Sl, uSk: [0, 1].map(i => T.slings[i] ? Math.exp(-(now - T.slings[i].t) * 7) : 0), uPhoto: g0.photo || 0, uDim: dim, uFlow: this.flow, uWild: this.wild, uShow: this.show });
    // what stands on it
    const Q = []; for (const l of T.letters) { const a = now - l.t, won = l.won ? Math.max(0, 1 - (now - l.won) / 1.4) : 0; Q.push([l.x, l.y, .0185, 4, l.on ? 1 : .0 + .22 * this.idle * Math.max(0, Math.sin(t * 2.2 - l.i * .9)), Math.max(l.on ? Math.exp(-a * 5) : 0, won * (.5 + .5 * Math.sin(t * 22 - l.i))), l.i]); } T.pops.forEach((p, i) => { const k = Math.exp(-(now - p.t) * 6); Q.push([p.x, p.y, p.r, 1, Math.max(k, .10 + .3 * this.idle * Math.max(0, Math.sin(t * 2 + i * 2))), k, i]); });
    if (W.balls.some(b => b.held)) Q.push([T.hook.x, T.hook.y, .0065, 6]); const col = i => { const O = W.order, n = O.length; if (n < 2) return I[1]; if (W.rule === 'versus') return COLORS[(W.now ?? 0) % 4]; const L = O.filter((k, j) => (j % 2) === (i % 2)); return COLORS[(L[0] ?? 0) % 4]; };
    W.flips.forEach((f, i) => { const was = f.shown ?? f.a; f.shown = f.a; const L = W.long * f.k, z = .4 + .6 * f.k; Q.push([f.x, f.y, L * 1.16, 2, f.a, f.s, L, Math.abs(f.a - was) < .9 ? was : f.a, .0125 * z, .0078 * z, f.down ? .55 : 0, 0, ...col(i)]); }); this.batch('parts', Q, { ...U, uLm: lm }, c, 1.22);
    for (const b of W.balls) if (b.held) { const n = 7; let x0 = T.hook.x, y0 = T.hook.y; for (let i = 1; i <= n; i++) { const f = i / n, x = T.hook.x + (b.x - T.hook.x) * f, y = T.hook.y + (b.y - T.hook.y) * f; this.line(x0, y0, x, y, [.7, .75, .9], .0011, .5); x0 = x; y0 = y; } }
    // An opening in a line that parts the wall: two posts, and a thread of light a ball pushes through. And where a hot thing can be jumped, arrows running over it
    for (const q of T.gates || []) { let near = 9; for (const b of W.balls) near = Math.min(near, Math.hypot(b.x - q.x, b.y - q.y)); q.k = Math.max((q.k || 0) * .92, near < .05 ? 1 : 0); for (let i = -3; i <= 3; i++) { const a = (i - .32) / 3.6 * q.r, c2 = (i + .32) / 3.6 * q.r, bow = q.k * .010 * (1 - (i / 3.5) ** 2) * Math.sin(t * 26); this.line(q.x + q.tx * a - q.ty * bow, q.y + q.ty * a + q.tx * bow, q.x + q.tx * c2 - q.ty * bow, q.y + q.ty * c2 + q.tx * bow, mix(I[0], WHITE, .4), .0011, (.16 + .10 * Math.sin(t * 2 + i) + q.k * 1.1) * dim); } }
    if (W.state === 'play') for (const q of T.things) if (q.hot) for (const d of q.doors || []) { const p = T.walks[d.walk].P[d.at], nx = -p[2], ny = -p[3]; for (let i = 0; i < 3; i++) { const f = (i / 3 + t * .7) % 1, u = -.030 + f * (d.deep + .034), k = Math.sin(Math.PI * f) * 1.1 * dim, x = p[0] + nx * u, y = p[1] + ny * u, z = .011; for (const e of [-1, 1]) this.line(x, y, x - nx * z - ny * z * e, y - ny * z + nx * z * e, warm, .0016, k); } }
    for (const [x, y, w, h, soft, k] of this.darker) this.now(x, y, w, h, k, soft, U, c); this.darker = [];
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); G.bind(this.P.bulb, c, c.w, c.h, { ...U, uSz: 0 }); heap.draw(); g.disable(g.BLEND);
    for (const l of T.letters) this.text(l.c, l.x, l.y, .0165, l.on ? WHITE : I[l.i % 4], l.on ? 1.5 : .50 + .25 * this.idle, 1, l.on ? .0014 : .0011);
    // light the ball leaves behind it
    { const D = this.D; let n = 0; const put = (x, y, vx, vy, q, k, z) => { if (n >= 2040) return; const i = n++ * 8; D[i] = x; D[i + 1] = y; D[i + 2] = vx; D[i + 3] = vy; D[i + 4] = q[0] * k; D[i + 5] = q[1] * k; D[i + 6] = q[2] * k; D[i + 7] = Math.min(.99, z * 10); }; for (const b of W.balls) { const L = b.tail; if (!g0.paused) { L.push([b.x, b.y]); if (L.length > 12) L.shift(); } const v = hyp(b.vx, b.vy); if (v > .5 && !b.held) for (let i = 1; i < L.length; i++) { const k = i / L.length, p = L[i - 1], q = L[i]; put((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / 2, (q[1] - p[1]) / 2, b.ride || b.lift ? warm : mix(I[0], WHITE, .5), k * k * (b.lift ? .55 : .30) * Math.min(1, (v - .5) / 1.2), R * .55 * k + .001); } } for (const q of this.Q) { const e = 1 - q.a / q.life; put(q.x, q.y, q.vx * q.st, q.vy * q.st, q.c, e * 1.1, q.r); } s.sparks(D, n, c, U); }
    this.batch('parts', [...this.shocks.map(q => { const e = q.a / q.life; return [q.x, q.y, q.r, 5, 1 - (1 - e) ** 2.4, q.w, 0, 0, ...q.c, q.k]; }), ...W.balls.map(b => [b.x, b.y, b.lift ? R * (1 + .30 * Math.min(1, b.lift.at * 14, (b.lift.len - b.lift.at) * 14)) : R, 3, .5 + .5 * Math.min(1, hyp(b.vx, b.vy)), b.ride || b.lift ? .5 : 0])], { ...U, uLm: lm }, c, 1.9);
    this.dark = []; this.paint?.(this, U, c); this.flush(U, c); this.nl = 0; this.dark = [];
  }

  // ---- what there is to read
  words(W, t, dim) {
    const { num, bal, title } = this.room, I = this.ink, T = this.T, cream = mix(I[0], [1, .72, .36], .35), m = W.me, idle = W.state === 'idle', over = W.state === 'over'; this.nl = 0; this.darker = []; const shade = (...a) => { const d = this.dark; this.dark = this.darker; this.shade(...a); this.dark = d; };
    if (num && !idle) { const v = String(Math.round(this.score)), z = Math.min(num.h * .80, num.w / lengthOf(v.padStart(6, '0')) * 6 * .96), hot = this.score < m.score ? 1.25 : .95; this.spell(v, num.x, num.y, z, cream, (f, i) => hot * dim * (.92 + .08 * Math.sin(i * 7 + t * 3))); }
    if (bal && !idle) { const z = Math.min(bal.h * .62, .024), n = m.left, w = z * 1.05, x0 = bal.x - (m.mult > 1 ? w * 1.4 : 0); for (let i = 0; i < Math.max(3, n); i++) this.heap.put(x0 + (i - (Math.max(3, n) - 1) / 2) * w, bal.y, z * .34, i < n ? .95 * dim : .02, .80, .88, 1, .5); if (m.mult > 1) this.spell('×' + m.mult, x0 + w * 3.1, bal.y, z * 1.05, I[2], () => 1.1 * dim); }
    for (const q of this.pops) this.text(q.t, q.x, q.y, q.size * (1 + .5 * Math.exp(-q.a * 14)), q.c, clamp((.9 - q.a) * 3) * 1.15, 1);
    const fit = (s, most) => Math.min(most, title.h * .74, title.w / lengthOf(s) * 6 * .96), run = (f, on) => clamp((on * 1.5 - f) * 7) * (1 + .5 * Math.max(0, 1 - Math.abs(on * 1.5 - f) * 9)), big = (s, small, on, k, c, most = .125) => { const z = fit(s, most), w = lengthOf(s) * z / 6; shade(title.x, title.y, w + z * .5, z * (small ? 2.05 : 1.5), .80 * k * Math.min(1, on * 2), .05); this.spell(s, title.x, title.y - (small ? z * .10 : 0), z, c, (f, i) => run(f, on) * k * dim * (.80 + .28 * Math.sin(t * 9 - f * 14))); if (small) this.text(small, title.x, title.y + z * .78, Math.min(.0165, z * .22), WHITE, k * .95, on); return z; };
    if (idle) { const z = big('Carom', '', clamp(t / 1.1), 1, cream, .15); const q = this.game.tip?.(), y = title.y + z * .92; shade(title.x, y + .016, Math.max(.26, q ? lengthOf(q.t) * .0128 / 6 : 0), .066, .62, .03); this.text(W.men.size ? 'Press to start' : 'Press a flipper to play', title.x, y, .0165, WHITE, .75 + .2 * Math.sin(t * 3), 1); if (q) this.text(q.t, title.x, y + .032, .0128, I[2], 1.05 * q.k, q.on); }
    else if (over) { this.overT = (this.overT || 0) + this.dt; const O = W.rule === 'versus' && W.men.size > 1 ? [...W.men.values()].reduce((a, b) => b.score > a.score ? b : a) : null, s = O ? ['Green', 'Amber', 'Blue', 'Pink'][O.slot % 4] + ' wins' : Math.round(m.score).toLocaleString('en-US'); const z = big(s, O ? O.score.toLocaleString('en-US') : this.game.record ? 'New record' : W.level > 1 ? 'Table ' + W.level : 'Game over', clamp(this.overT / .7), 1, O ? COLORS[O.slot % 4] : cream, .13); if (this.overT > 1.4) this.text('Press to play again', title.x, title.y + z * 1.12, .0150, WHITE, .55 + .3 * Math.sin(t * 4), 1); } else this.overT = 0;
    if (this.say && !over && !idle) { const q = this.say; big(q.big, q.small, clamp(q.a / .35), clamp((q.life - q.a) * 3), q.c || cream); }
    if (W.state === 'aim' && !this.say) this.text('Press to let go', T.hook.x, T.hook.y + T.cord + .050, .0135, WHITE, clamp(W.st - 1) * (.6 + .3 * Math.sin(t * 4)), 1);
    if (this.game.paused) { shade(title.x, title.y, .5, .14, .8, .04); this.text('Paused', title.x, title.y, fit('Paused', .08), WHITE, 1.1, 1); }
  }
}
void REST; void LONG; void rnd; void ease;
