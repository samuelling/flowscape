// A stage, hung on your wall. Every real edge is a string of LEDs, moving lights stand on the real ledges, lasers sit at the ends of them, and the bare wall between things is a screen made of dots.
// There is no picture on it, only light with a job to do: two colors at a time, everything in mirror image, and black in between. It is worked like a real one, from a list of cues: a cue holds for four bars, then the next one is there on the beat.
// Beams pass behind what really stands out; a laser stops where it hits something real; and the lines that sweep the wall bend over every thing on it, the way a laser really does.
// It can be had whole (Rig), or one kind of light at a time.
import { NOISE, ROOM, Dust } from './stage.js';
import { Ground } from './ground.js';
import { Reader } from './reader.js';
import { columns, colOf } from './people.js';
const BM = 16, LS = 4, SC = 6, JET = 8, WV = 8, BAR = 64, TAU = Math.PI * 2, R = Math.random, { sin, cos, abs, min, max, exp, floor, hypot, atan2, PI } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mod = (a, n) => ((a % n) + n) % n, fr = x => x - floor(x), pick = a => a[R() * a.length | 0], tri = x => 1 - abs(mod(x, 2) - 1);

const AIR = NOISE + ROOM + `uniform sampler2D uOpen; uniform float uShut; uniform vec4 uBox,uMore; uniform vec3 uC1,uC2; out vec4 o;
// uMore: smoke, a flash, how much there is of the light the room itself keeps
#ifdef BEAMS
uniform vec4 uB[${BM}],uBw[${BM}]; uniform vec3 uBc[${BM}];
#endif
#ifdef LASERS
uniform highp sampler2D uShade; uniform vec4 uL[${LS}],uLm[${LS}],uSh[2]; uniform vec3 uLc[${LS}],uShc[2]; float shade(float an,int i){ return texelFetch(uShade,ivec2(int(fract(an/6.2831853+1.)*1024.),i),0).r; }
#endif
#ifdef SCAN
uniform vec4 uS[${SC}];
#endif
#ifdef PANEL
uniform highp sampler2D uBars; uniform vec4 uScr,uScq;
#endif
#ifdef JETS
uniform vec4 uJet[${JET}];
#endif
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); int k=wallOf(u); vec4 S=texture(uSurf,u),W=texture(uOpen,u); float m=W.r,lum=.42+.58*S.a,h=rise(u),ed=smoothstep(.15,.9,S.g),back=1.-.93*m*uShut,j=h21(gl_FragCoord.xy+fract(uT)*91.7); vec3 n=facing(u,k,1.5),nw=vec3(dot(n,uA[k]),dot(n,uC[k]),dot(n,uN[k])),c=vec3(0);
  float sm=fbm(vec3(p*vec2(2.1,3.)+vec2(uT*.05,uT*.03),uT*.10)),haze=uMore.x*(.30+1.9*sm*sm);
#ifdef BEAMS
  // uB: where a light stands, which way it points, how bright; uBw: how wide it starts, how fast it widens, how far it gets, how much of it lands there
  for(int i=0;i<${BM};i++){ vec4 b=uB[i]; if(b.w<=.004) continue; vec4 q=uBw[i]; vec2 d=vec2(cos(b.z),sin(b.z)),v=p-b.xy; float a=dot(v,d),x=dot(v,vec2(-d.y,d.x)),w=q.x+max(a,0.)*q.y,e=abs(x)/w; float body=smoothstep(1.,.55,e)*.55+exp(-e*e*7.)*.75+exp(-e*1.6)*.06,go=smoothstep(-.004,.014,a)*smoothstep(q.z+.05,q.z-.02,a); float st=.55+.9*vn(vec3(x/w*2.2+float(i)*7.,a*5.-uT*.35,uT*.25)); c+=uBc[i]*b.w*(q.x+.012)/(w+.007)*go*body*haze*st*back*exp(-max(a,0.)*.45)*2.6;
    vec2 g=p-(b.xy+d*q.z); float R=q.x*1.2+q.z*q.y*1.1; c+=uBc[i]*b.w*q.w*exp(-dot(g,g)/(R*R*1.6))*lum*(.10+1.05*max(0.,-dot(nw.xy,d)*.80+nw.z*.42))*1.7; float l2=dot(v,v); c+=(uBc[i]*.8+.35)*b.w*(exp(-l2*24000.)*3.+exp(-l2*2600.)*.30); }
#endif
#ifdef LASERS
  // uL: where a laser sits, which way its fan points, how far it opens; uLm: how many lines less one, how bright, which of them are on, when
  for(int i=0;i<${LS};i++){ vec4 L=uL[i],M=uLm[i]; if(M.y<=.004) continue; vec2 v=p-L.xy; float r=length(v),D=mod(atan(v.y,v.x)-L.z+3.14159265,6.2831853)-3.14159265,id=clamp(floor((D/max(L.w,1e-4)*.5+.5)*M.x+.5),0.,M.x),al=(id/max(M.x,1.)-.5)*2.*L.w,dl=D-al,ds=cos(dl)>0.?r*abs(sin(dl)):9.,th=L.z+al,end=shade(th,i); float on=M.z<.5?1.:M.z<1.5?mod(id+floor(M.w),2.):M.z<2.5?step(abs(id-mod(M.w,M.x+1.)),1.2):step(.45,h21(vec2(id,floor(M.w)+float(i)*3.)));
    float px=uTx.y,co=exp(-ds*ds/(px*px*1.1))*2.3+exp(-ds*210.)*.32+exp(-ds*46.)*.030; vec2 dr=vec2(cos(th),sin(th)); float wi=.34+1.15*vn(vec3(r*13.-uT*1.1,id*3.7,uT*.5))*(.4+1.3*sm); c+=uLc[i]*M.y*on*co*wi*step(r,end)*smoothstep(0.,.03,r)/(1.+r*.55); vec2 g=v-dr*end; float e2=dot(g,g); c+=(uLc[i]+.25)*M.y*on*step(end,1.55)*(exp(-e2*60000.)*1.6+exp(-e2*2600.)*.16*lum); c+=(uLc[i]*.7+.5)*M.y*(exp(-r*r*30000.)*1.4+exp(-r*r*1500.)*.10); }
  // a sheet of light, seen by the smoke that drifts through it
  for(int i=0;i<2;i++){ vec4 L=uSh[i]; float lv=length(uShc[i]); if(lv<=.004) continue; vec2 v=p-L.xy; float r=length(v),D=mod(atan(v.y,v.x)-L.z+3.14159265,6.2831853)-3.14159265,in1=smoothstep(L.w,L.w-.012,abs(D)),end=shade(L.z+D,i),q=fbm(vec3(r*4.2-uT*.22,D*5.5+uT*.05,uT*.12+float(i)*4.)),ri=pow(max(0.,1.-abs(2.*q-1.)*2.2),3.); c+=uShc[i]*in1*step(r,end)*(.035+.95*ri*(.3+sm))*exp(-r*.75)*smoothstep(0.,.05,r); float eg=r*abs(sin(abs(D)-L.w)); c+=uShc[i]*step(r,end)*step(abs(D),1.5)*(exp(-eg*eg/(uTx.y*uTx.y*1.2))*.9+exp(-eg*120.)*.10)*exp(-r*.5); }
#endif
#ifdef SCAN
  // lines that sweep across, thrown from one side: over whatever stands out they jump, by as much as it stands out
  for(int i=0;i<${SC};i++){ vec4 q=uS[i]; if(q.w<=.004) continue; float d=dot(p,q.xy)+h*1.9-q.z,px=uTx.y; c+=mix(uC1,uC2,float(i&1))*q.w*(exp(-d*d/(px*px*1.3))*2.2+exp(-abs(d)*150.)*.26+exp(-abs(d)*24.)*.035)*(.55+.55*lum+ed*.5); }
#endif
#ifdef PANEL
  // uScr: what is on the screen, how far along, how bright, how far apart its dots are; uScq: what else, the same again
  { float Q=uScr.w; vec2 g=p/Q,f=fract(g)-.5,pc=(floor(g)+.5)*Q; vec4 w=texture(uOpen,U2(pc)); float dt=smoothstep(.47,.27,length(f))*(1.-smoothstep(.25,.5,w.r)*uShut)*step(.02,texture(uSurf,U2(pc)).b); vec2 e=pc-uHub; for(int i=0;i<2;i++){ vec4 q=i==0?uScr:uScq; if(q.z<=.004) continue; int md=int(q.x+.5); float v=0.,hu=0.,ph=q.y;
    if(md==0){ float d=length(e),x=d*3.4-ph; v=smoothstep(.20,.06,abs(fract(x)-.5))*exp(-d*1.1); hu=mod(floor(x),2.); }
    else if(md==1){ int cl=int(clamp((pc.x-uBox.x)/(uBox.z-uBox.x),0.,.999)*${BAR}.); vec4 b=texelFetch(uBars,ivec2(cl,0),0); float t=(b.x-pc.y)/max(b.y,.0001); v=step(0.,t)*step(t,1.)*(.22+.78*t*t)*step(.004,b.y); v=max(v,exp(-pow((b.x-pc.y-b.z)/(Q*.6),2.))*.9*step(.004,b.z)); hu=smoothstep(.35,1.,t); }
    else if(md==2){ float x=(abs(e.x)+e.y*.75)*3.1-ph; v=smoothstep(.27,.15,abs(fract(x)-.5))*exp(-abs(e.x)*.7); hu=mod(floor(x),2.); }
    else if(md==3){ float d=w.b*.12,x=d*26.-ph; v=step(w.b,.985)*smoothstep(.30,.14,abs(fract(x)-.5))*exp(-d*11.); hu=mod(floor(x),2.); }
    else if(md==4){ float cl=floor(g.x),z=h21(vec2(cl,7.)),y=(pc.y-uBox.y)/(uBox.w-uBox.y),x=fract(z*17.+ph*(.55+.45*z)-y*.9); v=pow(x,7.)*step(.35,z); hu=step(.6,z); }
    else { vec2 B=floor((pc-uHub)/(Q*7.)); float z=h21(vec2(abs(B.x+.5),B.y)+floor(ph)*3.17); v=step(.70,z)*exp(-fract(ph)*2.4); hu=step(.85,z); }
    c+=mix(uC1,uC2,hu)*v*dt*q.z*1.75; } }
#endif
#ifdef JETS
  for(int i=0;i<${JET};i++){ vec4 q=uJet[i]; if(q.w<=.004) continue; vec2 v=p-q.xy; float up=-v.y,top=.44*(1.-exp(-q.z*4.2)),w=.0055+max(up,0.)*(.085+.05*q.z)+.014*q.z; if(up<-.01||abs(v.x)>w*3.2) continue; float hh=up-q.z*1.25,f=fbm(vec3(v.x*22.+float(i)*5.,hh*10.,q.z*1.1)),e=v.x+(vn(vec3(hh*16.,float(i)*3.,q.z*1.3))-.5)*w*1.3+(vn(vec3(hh*44.,v.x*40.,q.z*2.+float(i)))-.5)*w*.7,d=exp(-e*e/(w*w)*1.5)*smoothstep(-.004,.010,up)*smoothstep(top+.03,top*.45,up)*(.30+1.0*smoothstep(.22,.70,f)+.5*exp(-q.z*3.)); c+=(vec3(.75)+mix(uC1,uC2,float(i&1))*1.1)*.55*d*q.w*(.45+.8*f)*back; }
#endif
  c+=mix(uC1,vec3(1.,.95,.88),.7)*uMore.y*lum*(.10+ed*.55+.25*max(0.,-nw.y))*back; c+=(uC1+uC2)*.0035*haze*uMore.z*back; c*=1.+.10*(j-.5); o=vec4(max(c,0.)*uK,1); }`;
const defs = L => '\n' + L.map(k => '#define ' + k).join('\n') + '\n';

// the strings of LEDs: one little light every so often along each real edge. uTw: up to three things that run through all of them at once (which, how far along, how bright, how much of the second color); uWv: rings that go out from a place, through every edge they meet
const LED_V = `uniform highp sampler2D uLed; uniform float uAsp,uT,uSize; uniform vec2 uHub; uniform vec4 uBox,uTw[3],uWv[${WV}]; uniform vec3 uC1,uC2; out vec2 q; flat out vec3 col; flat out float big;
float h1(float a,float b){ return fract(sin(a*12.9898+b*78.233)*43758.5453); }
void main(){ int i=gl_InstanceID,v=gl_VertexID%6; vec4 a=texelFetch(uLed,ivec2(i%512*2,i/512),0),b=texelFetch(uLed,ivec2(i%512*2+1,i/512),0); vec2 e=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.); vec2 P=a.xy,H=P-uHub; float d=length(H),y=(uBox.w-P.y)/(uBox.w-uBox.y); vec3 c=vec3(0);
  for(int j=0;j<3;j++){ vec4 w=uTw[j]; if(w.z<=.004) continue; int md=int(w.x+.5); float z=0.; if(md==0) z=1.; else if(md==1){ float x=fract(d*1.35-w.y); z=pow(x,5.); } else if(md==2){ float x=fract(abs(H.x)*1.15-w.y); z=pow(x,6.); } else if(md==3) z=smoothstep(w.y+.02,w.y-.02,y)*(.35+.65*smoothstep(w.y-.22,w.y,y)); else if(md==4){ float x=fract(b.z/14.-w.y+b.x*.37); z=pow(x,4.); } else if(md==5) z=step(.80,h1(b.x*31.+b.z,floor(w.y))); else if(md==6) z=mod(b.x+floor(w.y),2.)<.5?1.:.0; else z=step(.5,h1(b.x,floor(w.y))); c+=mix(uC1,uC2,w.w)*z*w.z; }
  for(int j=0;j<${WV};j++){ vec4 w=uWv[j]; if(w.w<=.004) continue; float x=(length(P-w.xy)-w.z)/.045; c+=mix(uC2,uC1,float(j&1))*exp(-x*x)*w.w; }
  float l=max(c.r,max(c.g,c.b)); col=c; big=clamp(l,0.,1.); float s=.030; q=e*s; vec2 p=P+vec2(a.z,a.w)*q.x+vec2(-a.w,a.z)*q.y; gl_Position=l>.006?vec4(p.x*2./uAsp,p.y*2.,0,1):vec4(9,9,9,1); }`;
const LED_F = `in vec2 q; flat in vec3 col; flat in float big; uniform float uK,uSize; out vec4 o; void main(){ vec2 a=abs(q)/vec2(uSize*.40,uSize*.26); float d=length(max(a-.55,0.)),co=smoothstep(.62,.20,d),r2=dot(q,q); vec3 c=(col*1.9+max(max(col.r,col.g),col.b)*.55)*co+col*(exp(-r2*6500.)*.20+exp(-r2*1500.)*.060*max(0.,1.-r2/.0009)); o=vec4(c*uK,1); }`;

// where a moving light points (from straight up, for one at u, -1 the left end of the row and 1 the right), and how bright each is
const AIM = {
  fan: (u, b) => u * (.62 + .20 * sin(b * TAU / 16)), cross: (u, b) => -u * (.55 + .18 * sin(b * TAU / 16)), sweep: (u, b) => .60 * sin(b * TAU / 8), wave: (u, b) => .60 * sin(b * TAU / 8 + u * 2.4), mirror: (u, b) => Math.sign(u || 1) * .60 * sin(b * TAU / 8), open: (u, b) => u * mix(.05, 1.05, ease(tri(b / 4))),
  flick: (u, b) => { const L = [.12, .85, .40, 1.15], i = floor(b / 2), k = ease(fr(b / 2) * 7); return u * mix(L[mod(i - 1, 4)], L[mod(i, 4)], k); }, slow: (u, b) => u * .34 + .22 * sin(b * TAU / 32 + u * 1.5), still: u => u * .20,
};
const DIM = {
  all: () => 1, pulse: (i, n, u, b) => .12 + .88 * exp(-fr(b) * 2.4), alt: (i, n, u, b) => mod(i + floor(b), 2) ? exp(-fr(b) * 1.5) : .04, half: (i, n, u, b) => mod(i + floor(b * 2), 2) ? exp(-fr(b * 2) * 1.2) : .03, out: (i, n, u, b) => { const k = floor(abs(u) * n / 2 * .999), a = mod(floor(b * 2) - k, max(2, Math.ceil(n / 2))); return exp(-(a + fr(b * 2)) * 1.1); }, run: (i, n, u, b) => exp(-mod(floor(b * 4) - i, n) * .8 - fr(b * 4) * .5), slow: (i, n, u, b) => .55 + .45 * sin(b * TAU / 16 + i * 1.7),
};
// how the lasers stand: [which way from straight up towards the middle, how far open, how many lines, which are on]
const FAN = {
  lattice: b => [.62 + .14 * sin(b * TAU / 16), .52 + .10 * sin(b * TAU / 8), 13, 0, 0], comb: b => [.30 + .75 * tri(b / 4), .11, 5, 0, 0], burst: b => { const k = 1 - exp(-fr(b / 2) * 6); return [.60, mix(.02, .72, k), 15, 0, 0]; }, blink: b => [.62, .60, 15, 1, b * 2], pickets: b => [.55 + .25 * sin(b * TAU / 16), .62, 17, 3, b * 2], walk: b => [.62, .62, 15, 2, b * 4], cut: b => [.72 * tri(b), .001, 1, 0, 0], slow: b => [.55 + .22 * sin(b * TAU / 32), .30 + .10 * sin(b * TAU / 24), 7, 0, 0],
};
const PANELS = { rings: 0, bars: 1, chevron: 2, outline: 3, rain: 4, blocks: 5 };
// The cues. Not everything at once: a stage where all of it is on is only bright
const CUES = {
  drift: [{ beams: ['slow', 'slow', .34], leds: 'breath', sheet: .0 }, { beams: ['slow', 'slow', .20], sheet: .55 }, { leds: 'breath', panel: ['outline', .16], beams: ['still', 'slow', .22] }],
  stir: [{ beams: ['wave', 'alt', .62], leds: 'rings' }, { panel: ['bars', .60], leds: 'breath', beams: ['slow', 'slow', .20] }, { panel: ['outline', .42], leds: 'rings', scan: 'pass' }, { beams: ['mirror', 'pulse', .55], panel: ['bars', .34] }],
  climb: [{ laser: ['grow', 1], leds: 'fill', beams: ['open', 'pulse', .5] }, { laser: ['grow', 1], scan: 'rise', leds: 'fill' }, { laser: ['grow', 1], beams: ['mirror', 'half', .5], leds: 'fill', panel: ['chevron', .26] }],
  hold: [{ leds: 'heart', laser: ['cut', .8] }],
  arrive: [{ laser: ['lattice', 1], leds: 'hit', beams: ['fan', 'pulse', .55] }, { beams: ['cross', 'alt', 1], truss: ['fan', 'alt', .8], leds: 'hit' }, { laser: ['burst', 1], panel: ['rings', .50], leds: 'sides' }, { panel: ['chevron', .55], leds: 'hit', beams: ['flick', 'out', .75] }, { laser: ['pickets', 1], scan: 'rise', leds: 'spark' }, { beams: ['sweep', 'all', .9], truss: ['sweep', 'all', .6], leds: 'rings' }, { laser: ['blink', 1], beams: ['open', 'half', .6], leds: 'chase' }, { panel: ['bars', .8], laser: ['comb', .9], leds: 'rings' }, { panel: ['blocks', .7], leds: 'lots', scan: 'pass' }, { laser: ['walk', 1], truss: ['wave', 'pulse', .8], leds: 'sides' }],
  glow: [{ sheet: .8, beams: ['slow', 'slow', .24], leds: 'breath' }, { sheet: .6, laser: ['slow', .35], leds: 'breath' }],
};
// one kind of light by itself has something to do in every part
const SOLO = {
  beams: { drift: ['slow', 'slow', .5], stir: ['wave', 'alt', .8], climb: ['open', 'half', .8], hold: ['still', 'slow', .10], arrive: null, glow: ['slow', 'slow', .45] }, lasers: { drift: ['slow', .5], stir: ['comb', .6], climb: ['grow', 1], hold: ['cut', .8], arrive: null, glow: ['slow', .5] }, panel: { drift: ['outline', .30], stir: ['bars', .6], climb: ['chevron', .5], hold: ['rain', .12], arrive: null, glow: ['rain', .35] }, scan: { drift: 'float', stir: 'pass', climb: 'rise', hold: 'none', arrive: null, glow: 'float' },
};
const ALL = { beams: 'BEAMS', lasers: 'LASERS', scan: 'SCAN', panel: 'PANEL', jets: 'JETS', leds: 'LEDS' };

export class Rig {
  static parts = null;
  static get early() { const P = this.parts || Object.keys(ALL), D = P.filter(k => k !== 'leds').map(k => ALL[k]); return [...(D.length ? [[defs(D) + AIR]] : []), ...(P.includes('leds') ? [[LED_F, LED_V]] : [])]; }
  constructor(s) {
    this.s = s; this.box = s.box; this.read = new Reader(s); this.t = 0; this.parts = new Set(this.constructor.parts || Object.keys(ALL)); this.solo = this.constructor.parts?.length === 1 ? this.constructor.parts[0] : null; this.key = [...this.parts].join(''); this.D = [...this.parts].filter(k => k !== 'leds').map(k => ALL[k]);
    this.dust = new Dust(s, 700); this.lv = { beams: 0, truss: 0, laser: 0, sheet: 0, scan: 0, panel: 0, leds: 0 }; this.pump = this.snap = this.flash = this.blind = 0; this.jets = []; this.waves = []; this.bar = new Float32Array(BAR * 4); this.vu = new Float32Array(BAR); this.top_ = new Float32Array(BAR); this.name = ''; this.phr = -1; this.Q = {}; this.pair = [.0, .5]; this.haze = 1; this.stage();
    this.shadeT = s.G.tex({ w: 1024, h: LS, ifmt: 'RGBA32F', filter: 'NEAREST', data: this.dark }); this.barT = s.G.tex({ w: BAR, h: 1, ifmt: 'RGBA32F', filter: 'NEAREST' });
  }
  free() { for (const k of ['shadeT', 'barT', 'ledT']) this.s.G.free(this[k]); }
  tone(k, white = 0) { const P = this.pal; if (!P) return [1, 1, 1]; const f = mod(k, 1) * 5, i = f | 0, t = f - i, v = [0, 1, 2].map(q => mix(P[i * 3 + q], P[(i + 1) % 5 * 3 + q], t)), m = max(...v, .05); const w = v.map(q => (q / m) ** 1.7), l = .25 * w[0] + .62 * w[1] + .13 * w[2], up = max(0, .34 - l) * .62; return w.map((q, i) => mix(min(1, q + up * [.35, 1, .5][i]), 1, white)); }
  // the two colors of a cue
  duo() { const w = this.white ? .85 : 0, a = this.tone(this.pair[0], w); let b = this.tone(this.pair[1], this.white === 2 ? .9 : w); if (this.pair[0] !== this.pair[1] && !w) { const d = abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]); if (d < .75) { const k = this.twist || 0; b = k ? [b[1], b[2], b[0]] : [b[2], b[0], b[1]]; const l = .25 * b[0] + .62 * b[1] + .13 * b[2], up = max(0, .34 - l) * .6; b = b.map((q, i) => min(1, q + up * [.35, 1, .5][i])); } } return [a, b]; }

  // Where everything hangs: on the real ledges, at their ends, along every real edge
  stage() {
    const { s } = this, [x0, y0, x1, y1] = this.box, W = x1 - x0, H = y1 - y0, O = s.open, g = this.ground = new Ground(s.S, s.K, s.e.asp), L = g.lines(s.box).sort((a, b) => b.x1 - b.x0 - a.x1 + a.x0), at = (l, x) => mix(l.y0, l.y1, clamp((x - l.x0) / (l.x1 - l.x0))), hub = s.e.hub[0], free = (x, y) => s.lit(x, y - .03) && O.at(x, y - .035) < .5 && O.at(x, y - .08) < .5; this.top = columns(g, L, s.box);
    // the lights that stand on ledges, the same number to the left and to the right
    const up = [], worth = l => min(l.x1 - l.x0, 1.2) * (at(l, (l.x0 + l.x1) / 2) > y1 - H * .16 ? .38 : 1); for (const l of [...L].sort((a, b) => worth(b) - worth(a)).slice(0, 5)) { const w = l.x1 - l.x0, n = clamp(Math.round(w / .15), 2, 8); if (up.length > 5) break; for (let i = 0; i < n; i++) { const x0_ = mix(l.x0, l.x1, (i + .5) / n); let b = null; for (const d of [0, .015, -.015, .03, -.03, .05, -.05]) { const x = x0_ + d; if (x > l.x0 && x < l.x1 && free(x, at(l, x)) && !up.some(q => hypot(q.x - x, q.y - at(l, x)) < .05)) { b = x; break; } } if (b !== null) up.push({ x: b, y: at(l, b) - .008 }); } }
    while (up.length < 4) up.push({ x: mix(x0, x1, (up.length + .5) / 4), y: y1 - .004 }); const spread = (Q, n) => { Q.sort((a, b) => a.x - b.x); while (Q.length > n) Q.splice(1 + (R() * (Q.length - 2) | 0), 1); const m = max(...Q.map(q => abs(q.x - hub)), .1); for (const q of Q) q.u = (q.x - hub) / m; return Q; }; this.up = spread(up, 8); this.down = spread(Array.from({ length: 8 }, (_, i) => ({ x: mix(x0 + W * .06, x1 - W * .06, i / 7), y: y0 - .012 })), 8);
    // the lasers sit in pairs, one left and one right: at the ends of ledges, or down in the corners, wherever a fan has the most air in front of it
    const far = (x, y, a) => { const dx = cos(a), dy = sin(a); let r = .012, inn = true; for (; r < 1.9; r += .02) { const X = x + dx * r, Y = y + dy * r; if (X < x0 - .02 || X > x1 + .02 || Y < y0 - .02 || Y > y1 + .02) break; const m = O.at(X, Y) > .5; if (inn && (!m || r > .10)) inn = false; if (!inn && m) break; } return min(r, .9); }, airy = q => { let v = 0; for (let i = 0; i < 24; i++) v += far(q.x, q.y, (q.y < y0 + H * .30 ? PI / 2 + q.side * mix(-.1, 1.3, i / 23) : -PI / 2 - q.side * mix(-.1, 1.3, i / 23))); return v / 24; }, duos = [[{ x: x0 + W * .05, y: y1 - H * .05, side: -1 }, { x: x1 - W * .05, y: y1 - H * .05, side: 1 }], [{ x: x0 + W * .03, y: y0 + H * .06, side: -1 }, { x: x1 - W * .03, y: y0 + H * .06, side: 1 }]]; for (const l of L) if (l.x1 - l.x0 > .22) duos.push([{ x: l.x0 + .014, y: l.y0 - .012, side: -1 }, { x: l.x1 - .014, y: l.y1 - .012, side: 1 }]); for (const c of s.S.creases || []) { const [a, b] = [c.P[0], c.P.at(-1)].map(q => s.p(q[0], q[1])); if (abs(a[0] - b[0]) < abs(a[1] - b[1]) * .4) for (const k of [.22, .78]) { const [t, u] = a[1] < b[1] ? [a, b] : [b, a], x = mix(t[0], u[0], k), y = mix(max(t[1], y0), min(u[1], y1), k); duos.push(Object.assign([{ x: x + .008, y, side: -1 }, { x: x - .008, y, side: 1 }], { fold: 1 })); } }   // where two walls meet, a pair of them back to back throws one fan along each
    for (const d of duos) { const g = d.map(airy); d.v = min(...g) * 1.4 + g[0] + g[1] + (abs(d[0].x + d[1].x - x0 - x1) < W * .16 ? .35 : 0) + (d.every(q => s.lit(q.x, q.y)) ? .25 : 0) + (d.fold ? .45 : 0); } duos.sort((a, b) => b.v - a.v); const one = duos[0], two = duos.slice(1).find(d => abs(d[0].y - one[0].y) > H * .16) || duos[1]; this.src = [...one, ...two].map(q => ({ ...q, high: q.y < y0 + H * .30 }));
    // how far a line gets from each of them before something real is in its way
    this.dark = new Float32Array(1024 * LS * 4); this.src.forEach((q, i) => { for (let j = 0; j < 1024; j++) { const an = (j + .5) / 1024 * TAU, dx = cos(an), dy = sin(an); let r = .012, inn = true; for (; r < 1.9; r += .0055) { const x = q.x + dx * r, y = q.y + dy * r; if (x < x0 - .03 || x > x1 + .03 || y < y0 - .03 || y > y1 + .03) { r = 1.9; break; } const m = O.at(x, y) > .5; if (inn && (!m || r > .10)) inn = false; if (!inn && m && O.shut > .3) break; } this.dark[(i * 1024 + j) * 4] = r; } });
    // the strings of LEDs
    const { mw: w, mh: h } = s.S, P = (x, y) => [((x + .5) / w - .5) * s.e.asp, (y + .5) / h - .5], pitch = this.pitch = .0125, D = [], used = new Set(), key = (x, y) => Math.round(x / .009) + ',' + Math.round(y / .009), C = [...(s.S.creases || []).map(c => ({ P: c.P, len: 400, str: 1, crease: true })), ...[...s.K.curves].sort((a, b) => b.len * min(1.2, b.str) - a.len * min(1.2, a.str))]; let id = 0;
    for (const c of C) { if (c.len * min(1.2, c.str) < 22 || D.length > 2300 * 8) break; const Q = c.P.map(q => P(q[0], q[1])); if (c.closed) Q.push(Q[0]); const T = []; let acc = 0; for (let i = 1; i < Q.length; i++) { const [ax, ay] = Q[i - 1], [bx, by] = Q[i], l = hypot(bx - ax, by - ay); if (l > .05 || l < 1e-6) continue; while (acc <= l) { const k = acc / l; T.push([mix(ax, bx, k), mix(ay, by, k), i]); acc += pitch; } acc -= l; } if (T.length < 5) continue; const keep = []; for (const [x, y, i] of T) { if (x < x0 + .004 || x > x1 - .004 || y < y0 + .004 || y > y1 - .004 || !s.lit(x, y)) continue; let near = false; for (let u = -1; u < 2 && !near; u++) for (let v = -1; v < 2; v++) if (used.has(key(x + u * .009, y + v * .009))) { near = true; break; } if (near && !c.crease) continue; const p = Q[max(0, i - 3)], q = Q[min(Q.length - 1, i + 2)], a = atan2(q[1] - p[1], q[0] - p[0]); keep.push([x, y, cos(a), sin(a)]); } if (keep.length < 5) continue; for (const q of keep) used.add(key(q[0], q[1])); keep.forEach((q, i) => D.push(...q, id, i / keep.length, i, keep.length)); id++; }
    this.leds = D.length / 8; if (this.parts.has('leds')) { const rows = max(1, Math.ceil(this.leds / 512)), F = new Float32Array(rows * 512 * 8); F.set(D); this.ledT = s.G.tex({ w: 1024, h: rows, ifmt: 'RGBA32F', filter: 'NEAREST', data: F }); }
    // the bars of the screen stand on what is widest under them
    this.floor = new Float32Array(BAR); for (let i = 0; i < BAR; i++) { const x = mix(x0, x1, (i + .5) / BAR), T = this.top[colOf(this.box, x)].filter(q => q[1] && q[0] > y0 + H * .30).sort((a, b) => b[1].x1 - b[1].x0 - a[1].x1 + a[1].x0); this.floor[i] = T.length ? T[0][0] - .003 : y1 - .004; } this.lane = this.up.map(q => q.x);
  }
  go(x, y, size = 1) { this.flash = max(this.flash, .8 * size); this.wave(x, y, 1.1); if (size >= 1) { this.blind = 1; this.blow(6); this.paper(120); this.cue(this.name || 'arrive', true); } else { this.point = { x, y, t: this.t }; this.blow(1, x); } }
  wave(x, y, v) { this.waves.push({ x, y, r: 0, v }); if (this.waves.length > WV) this.waves.shift(); }
  // smoke, straight up out of the ledges
  blow(n, x) { const Q = [...this.up].sort((a, b) => x === undefined ? R() - .5 : abs(a.x - x) - abs(b.x - x)); for (const q of Q.slice(0, n)) { this.jets.push({ x: q.x, y: q.y, a: 0, v: mix(.8, 1.1, R()) }); if (this.jets.length > JET) this.jets.shift(); } }
  paper(n) { if (this.solo) return; const [x0, y0, x1] = this.box; for (let i = 0; i < n; i++) { const c = R() < .2 ? [1, 1, 1] : this.tone(pick(this.pair)); this.dust.throw({ x: mix(x0, x1, R()), y: y0 - .02 - .5 * R(), vx: (R() - .5) * .12, vy: .06 + .12 * R(), life: 7 + 6 * R(), r: .0028 + .0016 * R(), c: c.map(q => q * .85), g: .040, drag: .75, hop: .10, streak: .012, tw: 7 + 10 * R(), fade: e => min(1, e * 3) }); } }
  // the next cue: which lights work, how they move, and in which two colors
  cue(n, fresh) {
    const S = this.solo, L = CUES[n] || CUES.stir; let q; if (S && S !== 'leds' && S !== 'jets') { const a = SOLO[S]?.[n]; q = {}; const f = { beams: 'beams', lasers: 'laser', panel: 'panel', scan: 'scan' }[S]; if (a) q[f] = a; else { const T = CUES.arrive.filter(v => v[f] && v !== this.last); const c = pick(T); this.last = c; q[f] = c[f]; if (S === 'beams' && c.truss) q.truss = c.truss; } if (S === 'lasers' && (n === 'drift' || n === 'glow')) q.sheet = .8; }
    else { const T = L.filter(v => v !== this.Q); q = n === 'arrive' && fresh ? { ...pick(L.filter(v => v.laser)), truss: ['cross', 'pulse', .7] } : pick(T.length ? T : L); } this.Q = q; this.at = this.t;
    // two colors that lie apart; now and then only one, now and then plain white
    const a = pick([0, .2, .4, .6, .8].filter(v => abs(v - this.pair[0]) > .05)), r = R(); this.pair = r < .22 ? [a, a] : [a, mod(a + pick([.4, .6, .2]), 1)]; this.white = R() < .10 ? 1 : 0; this.twist = R() < .5 ? 1 : 0;
  }
  // how far a beam gets before it lands on something real
  reach(x, y, a) { const O = this.s.open, [x0, y0, x1, y1] = this.box, dx = cos(a), dy = sin(a); let r = .02, inn = true; for (; r < 1.6; r += .014) { const X = x + dx * r, Y = y + dy * r; if (X < x0 - .02 || X > x1 + .02 || Y < y0 - .03 || Y > y1 + .02) return [r, 0]; const m = O.at(X, Y) > .5; if (inn && (!m || r > .08)) inn = false; if (!inn && m) return [r + .012, 1]; } return [r, 0]; }

  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, b = A.beat ?? this.t * 2.1; this.t += dt; const [x0, y0, x1, y1] = this.box, W = x1 - x0, left = A.len - A.age, fresh = n !== this.name, ph = floor(b / 16 + .02); this.b = b;
    if (fresh) { this.name = n; this.cue(n, true); this.phr = ph; if (n === 'arrive') { this.flash = 1; this.blind = 1; this.blow(8); this.paper(150); this.wave(...this.s.e.hub, 1.4); } } else if (ph !== this.phr) { this.phr = ph; if (n !== 'climb' && n !== 'hold') { this.cue(n); if (n === 'arrive') { this.flash = max(this.flash, .45); if (R() < .5) this.blow(4); if (R() < .3) this.paper(60); } } }
    for (const e of A.due) { const v = e.v ?? .6, by = e.by; if (e.k === 'chord' || e.k === 'tone') continue;
      if (by === 'kick' || (e.k === 'hit' && by !== 'fx')) { this.pump = max(this.pump, .3 + .7 * v); if ((n === 'arrive' || n === 'stir') && this.Q.leds === 'rings') this.wave(...this.s.e.hub, .8 * v); if (e.k === 'hit' && e.of !== 'far' && v > .7) this.flash = max(this.flash, .4 * v); } else if (by === 'clap' || e.k === 'snap') { this.snap = max(this.snap, v); } else if (e.m !== undefined) { const q = clamp((e.m - 36) / 52), i = clamp(q * BAR | 0, 0, BAR - 1); for (let j = -2; j <= 2; j++) { const k = clamp(i + j, 0, BAR - 1); this.vu[k] = max(this.vu[k], v * (1 - abs(j) * .22)); } if (v > .3 && R() < (n === 'arrive' ? .12 : .45) && this.waves.length < WV - 2) { const f = this.floor[i]; this.wave(mix(x0, x1, q), f, .75 * v); } } }
    if (M.snaps !== this.sn && this.read.mine) this.snap = max(this.snap, .6); this.sn = M.snaps; if (M.kick > .6) this.pump = max(this.pump, M.kick); for (let i = 0; i < 6; i++) { const k = R() * BAR | 0, v = [M.bass, M.mid, M.high][min(2, k / BAR * 3 | 0)] || 0; this.vu[k] = max(this.vu[k], v * mix(.5, 1, R())); }
    this.pump *= exp(-dt * 7); this.snap *= exp(-dt * 9); this.flash *= exp(-dt * 6); this.blind *= exp(-dt * 2.6); for (const q of this.waves) { q.r += dt * .95; q.v *= exp(-dt * 1.7); } this.waves = this.waves.filter(q => q.v > .02); for (const q of this.jets) q.a += dt; this.jets = this.jets.filter(q => q.a < 2.2);
    for (let i = 0; i < BAR; i++) { this.vu[i] *= exp(-dt * 4.5); const v = (this.vu[max(0, i - 1)] + 2 * this.vu[i] + this.vu[min(BAR - 1, i + 1)]) / 4, h = v * .24; this.top_[i] = max(h, this.top_[i] - dt * .12); this.bar.set([this.floor[i], h, this.top_[i], 0], i * 4); }
    const Q = this.Q, kk = n === 'climb' ? A.k : 1, to = (k, v, r = 6) => { this.lv[k] += (v - this.lv[k]) * min(1, dt * r); }, rush = n === 'climb' ? clamp(1 - left / 4) : 0, off = n === 'climb' && left < .5 ? 0 : 1, one = this.solo ? 1.35 : 1; this.rush = rush;
    to('beams', (Q.beams?.[2] || 0) * off * (n === 'climb' ? .5 + .6 * kk : 1) * one, n === 'hold' ? 20 : 7); to('truss', (Q.truss?.[2] || 0) * off, 8); to('laser', (Q.laser?.[1] || 0) * (n === 'climb' ? ease(kk * 1.6 - .15) * off : 1) * one, n === 'hold' ? 14 : 9); to('sheet', Q.sheet || 0, 1.6); to('scan', Q.scan && Q.scan !== 'none' ? one : 0, 6); to('panel', (Q.panel?.[1] || 0) * one, 7); to('leds', Q.leds || this.solo === 'leds' ? one : 0, 6); this.haze += ({ drift: .8, stir: .9, climb: 1.05, hold: .6, arrive: 1.15, glow: 1 }[n] - this.haze) * min(1, dt * 1.5); void y1; void W; this.dust.step(dt); this.k = kk; this.n = n;
  }
  draw(U, c) {
    const { s, b, n, Q, lv, t } = this, { G, g } = s; this.pal = U.uPal; const [x0, , x1] = this.box, [, y0, , y1] = this.box, [C1, C2] = this.duo(), pump = this.pump, V = { ...U, uBox: this.box, uC1: C1, uC2: C2, uOpen: s.open.tex, uShut: s.open.shut }, hub = s.e.hub, P = this.parts;
    if (this.D.length) {
      if (P.has('beams')) { const B = new Float32Array(BM * 4), Bw = new Float32Array(BM * 4), Bc = new Float32Array(BM * 3); let k = 0; for (const [set, q, dir, l0] of [[this.up, Q.beams, -1, lv.beams], [this.down, Q.truss, 1, lv.truss]]) { if (l0 < .005) continue; const aim = AIM[q?.[0]] || AIM.slow, dim = DIM[q?.[1]] || DIM.slow, N = set.length; set.forEach((f, i) => { if (k >= BM) return; const want = aim(f.u, b), l = l0 * dim(i, N, f.u, b) * (.75 + .5 * pump); f.a = f.a === undefined ? want : f.a + clamp(want - f.a, -.16, .16); if (l < .006) return; const a = dir < 0 ? -PI / 2 + f.a : PI / 2 - f.a, [r, on] = this.reach(f.x, f.y, a); B.set([f.x, f.y, a, l], k * 4); Bw.set([.0055, .026, r, on ? .55 : 0], k * 4); Bc.set(i % 2 ? C2 : C1, k * 3); k++; }); } Object.assign(V, { uB: B, uBw: Bw, uBc: Bc }); }
      if (P.has('lasers')) { const L = new Float32Array(LS * 4), Lm = new Float32Array(LS * 4), Lc = new Float32Array(LS * 3), Sh = new Float32Array(8), Sc = new Float32Array(6), grow = Q.laser?.[0] === 'grow', f = grow ? [.62 + .10 * sin(b * TAU / 8), mix(.03, .66, ease(this.k)), 1 + 2 * Math.round(mix(0, 8, this.k)), this.rush > .3 ? 1 : 0, b * (this.rush > .6 ? 8 : 4)] : (FAN[Q.laser?.[0]] || FAN.slow)(b), hit = this.point && t - this.point.t < 1.8 ? this.point : null; if (!hit) this.point = null; this.src.forEach((q, i) => { const two = n === 'arrive' || n === 'climb' && this.k > .5 ? 1 : i < 2 ? 1 : 0, l = lv.laser * two * (i < 2 ? 1 : .8) * (.70 + .55 * pump) * (hit ? 1 : 1); if (l < .005 && !hit) return; let th = i < 2 || !q.high ? -PI / 2 - q.side * f[0] : PI / 2 + q.side * f[0], w = f[1], N = f[2]; if (hit) { th = atan2(hit.y - q.y, hit.x - q.x); w = .05; N = 3; } L.set([q.x, q.y, th, w], i * 4); Lm.set([max(0, N - 1), max(l, hit ? .9 : 0), f[3], f[4]], i * 4); Lc.set(i % 2 ? C2 : C1, i * 3); }); if (lv.sheet > .005) this.src.slice(0, 2).forEach((q, i) => { Sh.set([q.x, q.y, -PI / 2 - q.side * (.75 + .28 * sin(t * .17 + i * 2)), .30 + .16 * sin(t * .23 + i * 1.3)], i * 4); Sc.set((i ? C2 : C1).map(v => v * lv.sheet * .95), i * 3); }); Object.assign(V, { uShade: this.shadeT, uL: L, uLm: Lm, uLc: Lc, uSh: Sh, uShc: Sc }); }
      if (P.has('scan')) { const Z = new Float32Array(SC * 4), l = lv.scan, md = Q.scan; if (l > .005) for (let i = 0; i < SC; i++) { let a = [0, 1], x = 0, v = 0; if (md === 'rise') { const sp = n === 'climb' ? mix(1 / 8, 1 / 2, ease(this.k)) : 1 / 4, z = fr(b * sp + i / SC); x = mix(y1 + .02, y0 - .02, z); v = .85 * sin(PI * z) ** .4; } else if (md === 'pass') { const z = fr(b / 8 + (i % 3) / 3 * .12 + (i > 2 ? .5 : 0)); a = [i > 2 ? -1 : 1, 0]; x = mix(i > 2 ? -x1 : x0, i > 2 ? -x0 : x1, z); v = .8 * sin(PI * z) ** .5; } else { const z = .5 + .5 * sin(t * (.10 + .023 * i) + i * 2.1); x = mix(y0, y1, z); v = .45; } Z.set([a[0], a[1], x, v * l * (.7 + .5 * pump)], i * 4); } V.uS = Z; }
      if (P.has('panel')) { g.bindTexture(g.TEXTURE_2D, this.barT.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, BAR, 1, g.RGBA, g.FLOAT, this.bar); const md = Q.panel?.[0] || this.was || 'outline'; if (Q.panel) this.was = md; const ph = md === 'rings' ? b / 2 + .25 * (1 - exp(-fr(b) * 5)) : md === 'chevron' ? b / 2 : md === 'outline' ? b / 2 : md === 'rain' ? b / 4 : b * 2, l = lv.panel * (md === 'bars' ? 1 : .55 + .75 * pump); Object.assign(V, { uBars: this.barT, uScr: [PANELS[md], ph, l, .0118], uScq: [0, 0, 0, 0] }); }
      if (P.has('jets')) { const J = new Float32Array(JET * 4); this.jets.forEach((q, i) => J.set([q.x, q.y, q.a, q.v * clamp((2.2 - q.a) / 1.3) * min(1, q.a * 12)], i * 4)); V.uJet = J; }
      s.add(); G.draw(s.prog('rig' + this.D.join(''), defs(this.D) + AIR), c, c.w, c.h, { ...V, uMore: [this.haze, this.flash * (this.solo ? .25 : .55), n === 'hold' ? 0 : 1, 0] });
    }
    if (P.has('leds') && this.leds) {
      // what runs through the strings
      const T = [], m = Q.leds || (this.solo ? { drift: 'breath', stir: 'chase', climb: 'fill', hold: 'heart', glow: 'breath' }[n] : ''), l = lv.leds, add = (md, ph, v, hu) => { if (v * l > .004 && T.length < 12) T.push(md, ph, v * l, hu); }, sn = this.snap; if (this.solo && n === 'arrive') { const K = ['hit', 'sides', 'rings', 'chase', 'lots', 'spark']; this.sm = K[mod(floor(b / 16) * 5 + 2, K.length)]; } const md = this.solo && n === 'arrive' ? this.sm : m;
      if (md === 'breath') add(0, 0, .10 + .06 * sin(t * .7), .5 + .5 * sin(t * .21)); else if (md === 'rings') { add(1, b / 2, .75, 1); add(0, 0, .05 + .25 * sn, 0); } else if (md === 'hit') { add(0, 0, .05 + 1.0 * pump * pump, 0); add(6, b * .5, .9 * sn, 1); } else if (md === 'sides') { add(2, b, .95, 0); add(0, 0, .30 * sn, 1); } else if (md === 'spark') { add(5, b * 8, .8, 1); add(0, 0, .35 * pump, 0); } else if (md === 'chase') { add(4, b, .85, 0); add(0, 0, .35 * sn, 1); } else if (md === 'lots') { add(7, b * 2, .85 * exp(-fr(b * 2) * 1.3), 0); add(0, 0, .3 * sn, 1); } else if (md === 'fill') { const k = this.k; add(3, clamp(k * 1.08), .55 + .4 * pump, .3); if (this.rush > .02) add(6, b * (this.rush > .5 ? 8 : 4), .8 * this.rush, 1); else add(4, b, .30, 1); } else if (md === 'heart') add(0, 0, .05 + .22 * exp(-fr(b / 2) * 3), 0);
      while (T.length < 12) T.push(0); const Wv = new Float32Array(WV * 4); this.waves.forEach((q, i) => Wv.set([q.x, q.y, q.r, q.v * l], i * 4)); s.add(); G.bind(s.prog('rigled', LED_F, LED_V), c, c.w, c.h, { ...V, uLed: this.ledT, uSize: this.pitch, uTw: new Float32Array(T), uWv: Wv }); g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.leds); }
    // the big warm lamps that look straight at you
    if (this.blind > .01 && !this.solo) { const D = this.S_ ||= new Float32Array(512 * 8); let k = 0; for (const f of this.up) for (const [r, v] of [[.045, .16], [.012, .9]]) D.set([f.x, f.y - .006, 0, 0, 1.0 * v * this.blind, .80 * v * this.blind, .52 * v * this.blind, r * 10], k++ * 8); s.plain(); s.sparks(D, k, c, U); }
    s.plain(); this.dust.draw(U, c, .8); s.plain(); void hub;
  }
}
// and each kind of light by itself
export class Beams extends Rig { static parts = ['beams']; }
export class Lasers extends Rig { static parts = ['lasers']; }
export class Strings extends Rig { static parts = ['leds']; }
export class Screen extends Rig { static parts = ['panel']; }
export class Scanner extends Rig { static parts = ['scan']; }
export class Jets extends Rig { static parts = ['jets']; }
