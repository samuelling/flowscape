// The light source: draws scan stripes, then the flowing visuals, bent to fit the surface.
import { DAWN, Dawn, breath } from './dawn.js';
import { TOUCH, Hand } from './hand.js';
import { GL } from './gl.js';
import { blur, findHero } from './decode.js';
import { crisp } from './deep.js';
import { Figures, KIND } from './figures.js';
import './builds.js';
import { Stage } from './show/stage.js';
import { SHOW } from './show/index.js';

export const SCENES = [
  { id: 'undertow', name: 'Undertow', note: 'Dye that drifts around whatever sticks out' },
  { id: 'slick', name: 'Oil slick', note: 'Thin-film colour, lit from a slowly circling lamp' },
  { id: 'cortex', name: 'Cortex', note: 'Plane waves on V1, seen from the retina' },
  { id: 'tide', name: 'Tide lines', note: 'Contours breathing in and out of the relief' },
  { id: 'lichen', name: 'Lichen', note: 'Reaction and diffusion, creeping along edges' },
  { id: 'bubbles', name: 'Bubble book', note: 'Little circles filling in from a corner' },
  { id: 'video', name: 'Your video', note: 'Any clip, wrapped onto the surface' },
  { id: 'vespers', name: 'Vespers', note: 'Near dark, a halo, stars on the edges, then wisps' },
  { id: 'serpent', name: 'Serpents', note: 'Snakes that pour along the ledges and wind round the columns' },
  { id: 'ghosts', name: 'Ghosts', note: 'Soft blobs that hover off the edges, trail, and slip behind what stands out' },
  { id: 'ivy', name: 'Ivy', note: 'Creeps along the lines, flowers on the beat, then lets go' },
  { id: 'striders', name: 'Striders', note: 'Long legs. Every foot has to find a ledge' },
  { id: 'shoal', name: 'Shoal', note: 'Fish that part round the relief and pass behind it' },
  { id: 'struck', name: 'Struck', note: 'Nothing until a note lands, then the edges ring' },
  { id: 'codered', name: 'Code Red', note: 'Ghosts with live cameras inside, and bells that strike the ledges' },
  { id: 'afterglow', name: 'Afterglow', note: 'Rings of light that bend over the relief, echoing outward without end' },
  { id: 'filigree', name: 'Filigree', note: 'A Julia set in glowing wire, bent by whatever sticks out' },
  { id: 'infinite', name: 'Infinite stone', note: 'Your surface as a slice through a solid fractal' },
  { id: 'opus', name: 'Opus', note: 'The whole piece: drawn, built, grown over, brought down, washed away, dark' },
  { id: 'pillars', name: 'Pillars', note: 'Every upright becomes a tower of light that climbs on the beat, sways, and comes crashing down' },
  { id: 'overgrowth', name: 'Overgrowth', note: 'Patterned skins that spread through each form, filling it before they spill over the edge' },
  { id: 'rosettes', name: 'Rosettes', note: 'Shapes that close on themselves fill with turning tracery, bent to their own outline' },
  { id: 'cascade', name: 'Cascade', note: 'Light poured from the tops, carried by the ledges, spilling at the ends' },
  { id: 'drafting', name: 'Drafting', note: 'The structure drawn again, construction lines and all' },
  { id: 'megaclouds', name: 'Mega-Clouds', note: 'Clouds that lie in the hollows, slide round whatever stands out and spill off the ledges' },
  { id: 'ascent', name: 'Ascent', note: 'Every note draws a little more of the wall. It climbs, closes to one point of light, and opens' },
  ...SHOW.map(({ id, name, note }) => ({ id, name, note })),
];
export const ASCENT = 25, BUILDS = [18, 25, 19, 20, 21, 22, 23], FIGURES = [8, 9, 10, 11, 12, 13, 14], FRACTALS = [15, 16, 17], WASHES = [7, 0, 1, 2, 3, 4, 5, 6], CLOUDS = 24, SHOWS = SHOW.map((_, i) => 26 + i), ORDER = [...SHOWS, ...BUILDS, ...FIGURES, ...FRACTALS, ...WASHES, CLOUDS];   // index into SCENES, as shown
export const PALETTES = {                                // Vespers reads these as: wash, wash, pearl, wisp, ember
  'Night chapel': ['#2408c8', '#5b1391', '#dbeaff', '#3fe58f', '#d3185f'],
  'Overhead projector': ['#f2356d', '#ff9a1f', '#fbe36a', '#14b8a6', '#5b2bd9'],
  'Tidepool': ['#053b50', '#0fa3a3', '#c8f2d0', '#ff7f6b', '#6a2c91'],
  'Moss light': ['#12331f', '#5c8f2f', '#e6e27a', '#e0703a', '#4a1e3d'],
  'Night bloom': ['#140a3c', '#4127c9', '#e14fc0', '#ffc7a8', '#1c7ed6'],
  'Embers': ['#2a0612', '#a5141f', '#ff6a1a', '#ffe08a', '#6d1a5c'],
};
const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

export const DEFAULTS = {
  layers: { 26: 1 }, palette: 'Night chapel', speed: 1, scale: 1, relief: 1, flip: false, edges: .5,
  brightness: 1, gamma: 1, comp: 0, hush: .6, reveal: .6, trail: 1, build: 1, stars: 1, glow: 1, react: 1, nudgeX: 0, nudgeY: 0, zoom: 1, feather: .35, outside: 0, drift: false, driftEvery: 75, every: 42, follow: true, stir: 1, ring: true, cloud: { id: 'volumetric-cumulus', p: {}, wrap: .8 },
};

const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ return h21(p.xy+p.z*17.17); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec3(3.1,1.7,.9); a*=.5; } return s; }
`;
const PAL = `
uniform vec3 uPal[5];
vec3 pal(float t){ t=fract(t)*5.; int i=int(t); float f=smoothstep(0.,1.,fract(t)); return mix(uPal[i],uPal[(i+1)%5],f); }
`;

// projector to camera. Where a deep scan found an edge, the four corners are not blended across it
export const WARP = `uniform float uSharp; vec4 warpAt(vec2 q){ vec2 g=clamp(q*uGrid-.5,vec2(0),uGrid-1.); ivec2 i=ivec2(g),m=ivec2(uGrid)-1; vec2 f=g-vec2(i); vec4 a=texelFetch(uWarp,i,0),b=texelFetch(uWarp,min(i+ivec2(1,0),m),0),c=texelFetch(uWarp,min(i+ivec2(0,1),m),0),d=texelFetch(uWarp,min(i+1,m),0);
  if(uSharp>0.){ vec2 lo=min(min(a.xy,b.xy),min(c.xy,d.xy)),hi=max(max(a.xy,b.xy),max(c.xy,d.xy)); if(max(hi.x-lo.x,hi.y-lo.y)>uSharp) return f.y<.5?(f.x<.5?a:b):(f.x<.5?c:d); }
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }`;

const PATTERN = `
uniform vec2 uRes; uniform int uKind,uAxis,uBit,uInv; uniform float uCell,uT,uSlide,uPow; uniform vec3 uInk; out vec4 o;
void main(){ vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float v=0.;
  if(uKind==0) v=0.; else if(uKind==1) v=1.; else if(uKind==2) v=mod(floor(p.x/4.)+floor(p.y/4.),2.); else if(uKind==3) v=.72;
  else if(uKind==4){ int c=int(floor((uAxis==0?p.x:p.y)/uCell)); int g=c^(c>>1); v=float((g>>uBit)&1); if(uInv==1) v=1.-v; }
  else if(uKind==7) v=.5+.25*cos(6.2831853*p.x/uCell)+.25*cos(6.2831853*p.y/uCell);   // a quilt, to see whether anything is still moving
  else if(uKind==6){ o=vec4(uInk*pow(.5+.5*cos(6.2831853*((uAxis==0?p.x:p.y)/uCell-uSlide)),uPow),1); return; }   // a wave of light, slid along by a part of its length
  else { // aim: a soft frame and rings, to help point the camera
    vec2 q=abs(p/uRes-.5)*2.; float e=max(q.x,q.y); vec2 c=(p-.5*uRes)/uRes.y; float r=length(c);
    v=smoothstep(.965,.97,e)*.9; v=max(v,.5*smoothstep(.006,.0,abs(fract(r*4.-uT*.15)-.5)*.25)*step(e,.95));
    o=vec4(mix(vec3(1.,.45,.25),vec3(.2,.8,.75),r)*v+.03,1); return; }
  o=vec4(vec3(v),1); }`;

const FLOW = NOISE + PAL + `
uniform sampler2D uPrev,uSurf,uStir; uniform float uStirK; uniform vec2 uTx; uniform float uT,uDt,uAsp,uRelief,uEdges; out vec4 o;
float psi(vec2 p){ return fbm(vec3(p*1.7,uT*.05))*1.1+.35*vn(vec3(p*5.,uT*.09+9.)); }
void main(){ vec2 uv=gl_FragCoord.xy*uTx, p=(uv-.5)*vec2(uAsp,1.); float e=.004;
  vec2 v=vec2(psi(p+vec2(0,e))-psi(p-vec2(0,e)),-(psi(p+vec2(e,0))-psi(p-vec2(e,0))))/(2.*e);
  vec2 d=uTx*2.; float hx=texture(uSurf,uv+vec2(d.x,0)).r-texture(uSurf,uv-vec2(d.x,0)).r, hy=texture(uSurf,uv+vec2(0,d.y)).r-texture(uSurf,uv-vec2(0,d.y)).r;
  vec2 g=vec2(hx,hy)*uRelief; vec2 slide=vec2(g.y,-g.x)*2.2+vec2(g.x,g.y)*.5;   // round the shapes, and a little downhill
  v=v*.055+clamp(slide,-.25,.25)*.5+vec2(0,.012)+texture(uStir,uv).xy*uStirK;
  vec3 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.)).rgb;
  float inj=0.; vec3 add=vec3(0);
  for(int i=0;i<6;i++){ float f=float(i); vec2 q=vec2(sin(uT*(.05+.013*f)+f*2.1)*uAsp*.48,cos(uT*(.043+.011*f)+f*1.3)*.46);
    float w=exp(-dot(p-q,p-q)*(55.+25.*sin(uT*.1+f)))*.10; add+=pal(f*.2+uT*.012)*w; inj+=w; }
  float ed=texture(uSurf,uv).g*uEdges*.05; add+=pal(uT*.02+uv.x*.6+uv.y*.3)*ed; inj+=ed;
  inj*=min(uDt*60.,2.); add*=min(uDt*60.,2.);
  c=mix(c,add/max(inj,1e-4),clamp(inj,0.,1.)); o=vec4(c,1); }`;

const RD = NOISE + `
uniform sampler2D uPrev,uSurf; uniform vec2 uTx; uniform float uT,uSeed,uEdges; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uTx; vec2 c=texture(uPrev,uv).rg, s=vec2(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; s+=texture(uPrev,uv+vec2(x,y)*uTx).rg*((x==0||y==0)?.2:.05); }
  vec4 f=texture(uSurf,uv); float n=fbm(vec3(uv*3.,uT*.02));
  float F=mix(.030,.052,n)+.004*f.r, K=mix(.0595,.0635,n); float r=c.x*c.y*c.y;
  vec2 q=c+vec2(.2097*(s.x-c.x)-r+F*(1.-c.x), .105*(s.y-c.y)+r-(F+K)*c.y);
  float sp=step(.9975,h21(floor(uv/uTx/5.)+uSeed*71.3));
  if(uSeed>1.) q=vec2(1.,0.); if(uSeed>0.) q=mix(q,vec2(.5,.35),clamp(sp+step(.75,f.g)*step(.6,h21(floor(uv/uTx/4.)+uSeed))*uEdges*2.,0.,1.));
  o=vec4(clamp(q,0.,1.),0,1); }`;

// ---- what the projector shows. Every wash and every fractal has a program of its own, and all of them add up in one picture; the last program lays that under whatever is alive, and fits it to the stone.
// They used to be one program. Windows took more than a minute to get that ready, and a Mac had to carry all of it about for the sake of one
const BASE = NOISE + PAL + `
uniform sampler2D uWarp,uSurf,uDye,uRd,uBub,uVid; uniform vec2 uRes,uGrid,uCen,uNudge,uTx;   // sixteen pictures at once is all that many computers will read
uniform float uLay[24],uIn[24],uCr,uFigOn,uPic; uniform sampler2D uAcc,uTrail; uniform vec4 uWisp[4]; uniform vec4 uPh; uniform float uHush,uStars,uGlow; uniform sampler2D uEcho; uniform vec4 uAud; uniform vec2 uEx,uHub;
uniform sampler2D uFig,uSmoke,uAura,uCams,uGeo; uniform vec4 uGrow[2]; uniform vec2 uGs; uniform vec4 uWave[6]; uniform float uWamp[6]; uniform float uSwell,uReveal,uCamOn,uKick;
uniform float uT,uAsp,uScale,uRelief,uBright,uGamma,uComp,uZoom,uFeather,uOut,uVidAsp,uIdent; uniform sampler2D uTint,uSum; uniform float uSumOn; out vec4 o;
${WARP}
float H(vec2 u){ return texture(uSurf,u).r*uRelief; }
vec3 normalAt(vec2 u){ vec2 d=uTx*1.5; return normalize(vec3(H(u-vec2(d.x,0))-H(u+vec2(d.x,0)),H(u-vec2(0,d.y))-H(u+vec2(0,d.y)),.09)); }
// figures: only what is drawn, what it leaves behind, and the stone it happens to light
vec3 lift(vec3 c){ return c/max(max(c.r,max(c.g,c.b)),.05)*.9; }
${TOUCH}
// where a pixel of the projector lies on the surface (at), and where its light is read from once a hand has moved it (u, p). The stone stays where it is
struct Spot { vec2 u,p,at,p0,D; vec4 hd; float h,on; vec3 n; };
Spot spot(){ Spot s; vec2 q=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes; vec4 w=uIdent>.5?vec4(q,1,1):warpAt(q); s.u=(w.xy-.5)/uZoom+.5+uNudge; s.on=w.z;
  s.p=(s.u-.5)*vec2(uAsp,1.); s.h=H(s.u); s.n=normalAt(s.u); s.at=s.u; s.p0=s.p; s.D=vec2(0); s.hd=vec4(0);
  if(uHandOn>.01){ s.hd=texture(uHand,s.u); s.D=carried(s.p,s.hd); s.p+=s.D; s.u=s.p/vec2(uAsp,1.)+.5; } return s; }
`;
const LIGHTS = BASE + `
vec3 undertow(vec2 u,vec3 n){ vec3 c=texture(uDye,u).rgb; vec2 d=uTx*2.5; vec3 w=vec3(.4,.5,.3);
  float gx=dot(texture(uDye,u+vec2(d.x,0)).rgb-texture(uDye,u-vec2(d.x,0)).rgb,w), gy=dot(texture(uDye,u+vec2(0,d.y)).rgb-texture(uDye,u-vec2(0,d.y)).rgb,w);
  vec3 m=normalize(vec3(-gx*1.6,-gy*1.6,.18)+n*vec3(.5,.5,.2)); float s=pow(max(dot(m,normalize(vec3(.5*sin(uT*.1),-.6,.75))),0.),26.);
  return c*(.75+.45*m.z)+s*.22; }
vec3 slick(vec2 u,vec2 p,vec3 n,float h){ vec2 q=p*uScale; float a=fbm(vec3(q*1.6,uT*.04)), b=fbm(vec3(q*1.6+4.,uT*.035)); float t=fbm(vec3(q*1.3+2.4*vec2(a,b),uT*.03));
  float th=t*2.6+h*1.1+uT*.015; vec3 film=pal(th); float an=uT*.12; vec3 L=normalize(vec3(cos(an),sin(an)*.7,.55));
  float l=max(dot(n,L),0.), sp=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),40.); float bands=.5+.5*cos(th*37.);
  return film*(.25+1.05*l)*(.72+.28*bands)+sp*.35*pal(th+.4); }
vec3 cortex(vec2 u,vec2 p,float h){ vec2 q=(p-uCen)*1.6/uScale; float r=length(q),th=atan(q.y,q.x);
  vec2 w=vec2(log(r+.045),th); float m=uT*.022; float k=8.; vec2 c=w*k; c.x-=uT*.28; c.x+=h*2.2;
  // three gratings on the cortical sheet; their mix wanders between tunnels, spirals, fans and honeycomb
  float a1=.5+.5*sin(m*6.2), a2=.5+.5*sin(m*4.7+2.), a3=.5+.5*sin(m*5.3+4.);
  float g1=cos(c.x*1.7320508*1.1547), g2=cos(c.x+c.y), g3=cos(c.x-c.y), g4=cos(c.y*2.+uT*.11);
  float s=(g1*a1+g2*a2+g3*a3+.6*g4*(1.-a1))/(a1+a2+a3+.6*(1.-a1)+.2);
  float fine=smoothstep(.0,.09,r); float e=smoothstep(-.16,.16,s*fine);
  vec3 A=pal(uT*.013+r*.35+.08*s),B=pal(uT*.013+r*.35+.52); return mix(B*.32,A*1.1,e)*(.8+.3*s); }
vec3 tide(vec2 u,vec2 p,float h){ vec2 q=p*uScale; float f=h*1.3+.9*fbm(vec3(q*1.2+.6*fbm(vec3(q*2.,uT*.03)),uT*.025)); float x=f*7.-uT*.16; float d=fwidth(x);
  float b=abs(fract(x)-.5)*2.; float ln=smoothstep(.62-d,.62+d,b); float br=.6+.4*sin(uT*.35+f*5.);
  return pal(floor(x)*.17+uT*.01)*(.28+.25*b)*(1.-ln)+pal(floor(x)*.17+.3+uT*.01)*ln*(.55+.6*br); }
vec3 lichen(vec2 u,vec3 n,float h){ vec2 c=texture(uRd,u).rg; float b=smoothstep(.12,.30,c.y); vec2 d=uTx; float gx=texture(uRd,u+vec2(d.x,0)).g-texture(uRd,u-vec2(d.x,0)).g, gy=texture(uRd,u+vec2(0,d.y)).g-texture(uRd,u-vec2(0,d.y)).g;
  float l=.7+.9*dot(normalize(vec3(-gx,-gy,.12)),normalize(vec3(-.5,-.6,.6))); float t=u.x*.35+u.y*.25+h*.3+uT*.01; return mix(pal(t+.5)*.10,pal(t+c.y*.9)*l,b); }
vec3 bubbles(vec2 u,vec2 p){ vec4 b=texture(uBub,u); return pal(p.x*.3+p.y*.25+uT*.012+b.g*.5)*b.r*1.15+pal(uT*.01+.55)*.035; }
vec3 video(vec2 u){ vec2 s=uVidAsp>uAsp?vec2(uAsp/uVidAsp,1.):vec2(1.,uVidAsp/uAsp); return pow(texture(uVid,(u-.5)*s+.5).rgb,vec3(2.2)); }
float stars(vec2 u,vec2 p){ float s=0.; for(int L=0;L<2;L++){ float k=L==0?30.:47.; vec2 g=p*k+float(L)*7.3,i=floor(g); float a=h21(i+3.1),b=h21(i+9.7),c=h21(i+5.5);
    vec2 q=(i+.22+.56*vec2(a,b)-float(L)*7.3)/k; vec2 su=q/vec2(uAsp,1.)+.5; float e=max(texture(uSurf,su).g,step(.93,c)*.8); if(e<.32) continue;
    vec2 d=(p-q)*k; float tw=pow(.5+.5*sin(uT*(.5+1.1*c)+a*40.),6.); float pt=exp(-dot(d,d)*260.)*1.5; vec2 ad=abs(d); float fl=(exp(-ad.x*60.-ad.y*7.)+exp(-ad.y*60.-ad.x*7.))*step(.7,b)*.8; s+=(pt*(.25+tw)+fl*tw)*smoothstep(.32,.75,e)*step(.6,c); } return s; }
vec3 vespers(vec2 u,vec2 p,vec3 n,float h){ float lum=.45+.55*texture(uSurf,u).a; float low=smoothstep(-.35,.62,p.y+.12*fbm(vec3(p*2.,uT*.04)));
  vec3 cool=mix(uPal[0],uPal[3]*vec3(.10,.42,.75)+uPal[0]*.3,uPh.z*.55);
  vec3 c=(cool*low*low*.34+uPal[1]*(.03+.055*(1.-low)))*lum*(.75+.5*n.z); 
  c+=uPal[4]*.05*smoothstep(.55,.8,fbm(vec3(p*3.,uT*.03+5.)));
  // the halo: pearl, with colour turning slowly round it
  vec4 A=texture(uAcc,u); vec2 q=p-(A.ba-.5)*vec2(uAsp,1.); float an=atan(q.y,q.x); float sw=.5+.5*sin(an*2.-uT*.33), s2=.5+.5*sin(an*3.+uT*.21+1.);
  vec3 pearl=mix(uPal[2],mix(uPal[3],uPal[2],.55),sw*.55); pearl=mix(pearl,mix(uPal[1]*2.2,vec3(1.,.86,.62),s2),.28*s2);
  float glint=pow(max(dot(n,normalize(vec3(cos(uT*.33),sin(uT*.33),.9))),0.),7.); c+=pearl*uPh.x*(A.r*(.42+.45*sw+.5*glint)+max(A.g-A.r,0.)*.11);
  c+=mix(uPal[2],vec3(1),.4)*stars(u,p)*uPh.y*uStars;
  // the wisps: pale heart, green tail, and light thrown on whatever is close by
  vec4 tr=texture(uTrail,u); vec3 gl=mix(uPal[3],uPal[2],.18); c+=gl*tr.g*.95+mix(uPal[2],vec3(1.,.95,.82),.6)*tr.r*1.35;
  for(int i=0;i<4;i++){ vec4 w=uWisp[i]; if(w.z<.002) continue; vec2 d=w.xy-p; float r2=dot(d,d); vec3 L=normalize(vec3(d,.13)); c+=mix(gl,uPal[0]*1.4+gl*.4,smoothstep(.0,.35,r2))*w.z*max(dot(normalize(n*vec3(1.5,1.5,1.)),L),0.)*(.020/(r2+.022))*.30*lum; }
  return c; }
vec3 hush(vec3 c,vec2 p,float h,vec2 u){ float f=fbm(vec3(p*1.5,uT*.035+20.)); float k=smoothstep(.40,.66,f+.10*texture(uSurf,u).g); return mix(c,c*k*1.15+uPal[0]*.02,uHush); }
// ---- fractals. A pulse travels outward along whatever has an edge.
vec3 rim(vec2 u,vec2 p){ float e=smoothstep(.45,.95,texture(uSurf,u).g),r=length(p-uHub); return pal(uT*.02+r*.7+.45)*e*(.06+(.5+.6*uAud.x)*pow(.5+.5*sin(r*9.-uT*.9),6.)); }
vec3 afterglow(vec2 u,vec2 p){ vec3 c=texture(uEcho,u).rgb,b=vec3(0); for(int k=0;k<12;k++){ float a=float(k)*2.39996,s=sqrt(float(k)+.6)*4.2; b+=texture(uEcho,u+vec2(cos(a),sin(a))*uEx*s).rgb; } return c*c*1.6+c*.15+b/12.*.55*uGlow+rim(u,p)*.35; }
mat2 turn(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec3 filigree(vec2 u,vec2 p,vec3 n,float h){ mat2 R=turn(uT*.021); vec2 q=R*(p-uHub)*(2.3+.5*sin(uT*.047)-.12*uAud.x)/uScale; q+=R*n.xy*.14+q*h*.16; float r0=dot(q,q); if(r0>2.4) q*=2.4/r0;   // turned inside out beyond its rim, so it covers everything
 
  float a=uT*.031; vec2 k=.7885*vec2(cos(a+2.1),sin(a+2.1))+h*.028*vec2(cos(uT*.09),sin(uT*.07)); vec2 z=q,dz=vec2(1,0); float m=dot(z,z),i=0.,tr=9.,t2=9.;
  for(int j=0;j<72;j++){ dz=2.*vec2(z.x*dz.x-z.y*dz.y,z.x*dz.y+z.y*dz.x); z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+k; m=dot(z,z); tr=min(tr,abs(length(z-.35)-.28)); t2=min(t2,min(abs(z.x),abs(z.y))); if(m>256.) break; i+=1.; }
  if(m>256.){ float sm=i-log2(log2(m)*.125), d=.5*sqrt(m)*log(m)/max(length(dz),1e-6), g=.0070/(d+.0045); g*=sqrt(min(g,1.5)); return pal(sm*.045+uT*.018)*g*(.75+.5*uAud.y)*uGlow+vec3(1)*pow(min(g,1.6),4.)*.05+rim(u,p)*.7; }
  return pal(tr*.9+uT*.02+.3)*(.004/(tr*tr*1.2+.006)*.12+.0014/(t2+.004))*.6*uGlow+rim(u,p)*.7; }
// a solid fractal of nested spheres, seen where the scanned surface cuts through it: tracery that slides as the slice moves
vec3 infinite(vec2 u,vec2 p,vec3 n,float h){ vec2 q=turn(.35*sin(uT*.017))*(p-uHub)*(1.75+.25*sin(uT*.031))/uScale; vec3 z=vec3(q+n.xy*.10,.38+.26*sin(uT*.045)+h*.34);
  vec3 k=vec3(.66+.14*sin(uT*.023),.66+.14*sin(uT*.019+2.),.40+.08*sin(uT*.029+4.)); float sc=1.,px=1.1/uRes.y*1.75; vec3 c=vec3(0); float r=length(p-uHub);
  for(int j=0;j<7;j++){ float f=float(j),r2=max(dot(z,z),1e-3); z=abs(z)/r2-k; sc/=r2; float d=min(abs(z.x),abs(z.y))/max(sc,.25); float wide=.0042*exp(-f*.30);
    float g=wide/(d+px*.6); g*=min(g,1.4); float beat=mix(uAud.x,uAud.z,f/6.); float w=.5+.5*sin(r*6.-uT*.5+f*1.1+h*2.); c+=pal(f*.17+uT*.018+r*.25)*g*(.10+.75*w*w+.55*beat)*exp(-f*.16)*smoothstep(26.,5.,sc*px*22.); }
  return c*uGlow*1.1+rim(u,p)*.6; }
`;
const RAW = { 0: 'undertow(u,n)', 1: 'slick(u,p,n,h)', 2: 'cortex(u,p,h)', 3: 'tide(u,p,h)', 4: 'lichen(u,n,h)', 5: 'bubbles(u,p)', 6: 'video(u)', 7: 'vespers(u,p,n,h)', 15: 'afterglow(u,p)', 16: 'filigree(u,p,n,h)', 17: 'infinite(u,p,n,h)' };
// one of them. A new one seeps in along the relief
const light = i => LIGHTS + `void main(){ Spot s=spot(); vec2 u=s.u,p=s.p; float h=s.h,k=1.; vec3 n=s.n; if(uIn[${i}]<1.){ float seep=fbm(vec3(p*2.2,uT*.02))*.75+.25*texture(uSurf,u).g; k=smoothstep(seep-.12,seep+.12,uIn[${i}]*1.24-.12); } vec3 c=${RAW[i]}; ${i < 5 ? 'c=hush(c,p,h,u);' : ''} o=vec4(c*uLay[${i}]*k,1.); }`;
const LIGHT = Object.fromEntries(Object.keys(RAW).map(i => [i, light(+i)]));
const FINAL = BASE + `
// A skin that grows. Each cell waits for the front to reach its own centre, then opens; uGrow is front, back, weight, seed
vec3 growth(vec2 u,vec2 p,vec3 n,vec3 A,vec3 B,vec3 C){ vec3 sum=vec3(0); float id=texelFetch(uGeo,ivec2(clamp(u,vec2(0),vec2(.9999))*uGs),0).b, e=texture(uGeo,u).a; vec2 q0=p+n.xy*.018; float clear=smoothstep(.4,2.2,e)*step(.0005,id);
  for(int k=0;k<2;k++){ vec4 G=uGrow[k]; if(G.z<=0.) continue; vec4 gg=texture(uGeo,u); float a0=k==0?gg.r:gg.g; if(a0>G.x+60.||a0<G.y-60.) continue;
    int kind=int(mod(floor(id*5.)+G.w,5.)); float hs=fract(id*7.31+G.w*.37), S=(kind==4?20.:26.)/uScale*(.8+.5*hs); vec2 q=q0*S; float v=0.,pop=0.,ca=a0,cid=0.;
    #define AT(c) (k==0?texture(uGeo,(c)/S/vec2(uAsp,1.)+.5).r:texture(uGeo,(c)/S/vec2(uAsp,1.)+.5).g)
    if(kind==0||kind==4){ vec2 c0=vec2(0); float d1=9.,d2=9.; vec2 iq=floor(q); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c=iq+vec2(x,y); c+=.5+.38*vec2(sin(h21(c+3.)*6.3+uT*.35),cos(h21(c+8.)*6.3+uT*.31)); float d=distance(q,c); if(d<d1){ d2=d1; d1=d; c0=c; } else if(d<d2) d2=d; }
      ca=AT(c0); cid=h21(floor(c0)); pop=smoothstep(0.,22.,G.x-ca)*(1.-smoothstep(0.,30.,G.y-ca)); float bd=(d2-d1); float wall=smoothstep(.16,.04,abs(bd-.16-.5*(1.-pop))); float rings=smoothstep(.35,.0,abs(fract(d1*(kind==4?3.6:2.)-uT*.12+cid)-.5)*2.-.1)*step(.2,bd)*step(kind==4?-1.:.62,cid); v=(wall+rings*(kind==4?.7:.28)+smoothstep(.16,.05,d1)*.9)*step(.001,pop); }
    else if(kind==1){ ca=a0; cid=hs; pop=smoothstep(0.,30.,G.x-ca)*(1.-smoothstep(0.,30.,G.y-ca)); float x=e/(3.4*uScale)-uT*.10, d=fwidth(x); float w=.16+.16*sin(ca*.09-uT*.8); v=smoothstep(w+d,w-d,abs(fract(x)-.5))*(.5+.5*smoothstep(.5,1.5,e)); }
    else if(kind==2){ vec2 z=vec2(q.x*.8,q.y*1.35); float best=0.; for(int j=1;j>=0;j--){ float row=floor(z.y)+float(j)-1.; float off=mod(row,2.)*.5; vec2 c=vec2(floor(z.x-off)+.5+off,row+.0); vec2 d=vec2(z.x-c.x,(z.y-c.y)*.62); float r=length(d); if(r<.62&&z.y>c.y){ vec2 cu=vec2(c.x/.8,(c.y+.5)/1.35); ca=AT(cu); cid=h21(c); pop=smoothstep(0.,20.,G.x-ca)*(1.-smoothstep(0.,30.,G.y-ca)); float rr=.60*pop; best=smoothstep(.07,.02,abs(r-rr))+.55*smoothstep(.05,.01,abs(r-rr*.68))+.4*smoothstep(.04,.01,abs(d.x))*step(r,rr*.6); if(r<rr+.03) break; } } v=best; }
    else { vec2 iq=floor(q*.8),f=fract(q*.8); vec2 cu=(iq+.5)/.8; ca=AT(cu); float hh=h21(iq+G.w); cid=hh; if(hh>.5) f.x=1.-f.x; pop=smoothstep(0.,18.,G.x-ca)*(1.-smoothstep(0.,30.,G.y-ca)); float r1=length(f),r2=length(f-1.); float r=min(abs(r1-.5),abs(r2-.5)); v=(smoothstep(.13*pop+.03,.13*pop-.03,r)-.75*smoothstep(.06*pop+.03,.06*pop-.02,r))*1.1; float run=fract(atan(f.y,f.x)*.637+ca*.02-uT*.25); v*=.55+.8*smoothstep(.75,1.,run); }
    float edge=exp(-max(0.,G.x-ca)/13.)*step(ca,G.x+2.), leave=exp(-max(0.,ca-G.y)/16.); float beat=exp(-pow((ca-(G.x-mod(uT*46.,240.)))/16.,2.))*.5+uKick*.25; vec3 t=mix(B,mix(C,A,.15),smoothstep(.70,.74,fract(hs+cid*.42))); vec3 c=t*v*(.34+.75*beat)+(A*.8+t*.6)*v*edge*1.5+C*v*leave*.5;
    sum+=c*pop*clear*G.z*(.55+.6*max(0.,dot(n,normalize(vec3(.5*sin(uT*.2),-.6,.7)))))+mix(t,A,.5)*exp(-pow((a0-G.x)/1.8,2.))*.22*G.z*step(a0,900.); }
  return sum; }
vec3 figs(vec2 u,vec2 p,vec3 n,float h){ vec3 A=mix(lift(uPal[2]),vec3(1.,.84,.68),uCr),B=mix(lift(uPal[3]),vec3(1.,.30,.10),uCr),C=mix(lift(uPal[4]),vec3(1.,.035,.03),uCr); float cr=uLay[14]*uIn[14], ring=max(max(cr,uLay[13]*uIn[13]),max(uLay[18]*uIn[18],uLay[19]*uIn[19]));
  vec3 f=texture(uFig,u).rgb; f*=f; vec4 s=texture(uSmoke,u); vec2 d=uTx*5.; vec3 g=texture(uAura,u).rgb; float gx=dot(texture(uAura,u+vec2(d.x,0)).rgb-texture(uAura,u-vec2(d.x,0)).rgb,vec3(1)), gy=dot(texture(uAura,u+vec2(0,d.y)).rgb-texture(uAura,u-vec2(0,d.y)).rgb,vec3(1));
  float ed=texture(uSurf,u).g, lum=.4+.6*texture(uSurf,u).a; vec3 smoke=A*s.r*1.2+B*s.g+C*s.b*1.1;
  if(uCr*uCamOn>.01){ float sm=max(s.r,max(s.g,s.b)); vec3 v=texture(uCams,u+n.xy*.02).rgb; v=v*v; float l=dot(v,vec3(.35,.5,.15)); smoke=mix(smoke,(v*1.5+C*.25*l)*smoothstep(.0,.35,sm)*1.6,uCamOn*uCr*.85); }
  float side=max(0.,dot(normalize(n*vec3(1.6,1.6,1.)),normalize(vec3(gx,gy,.10)))); vec3 aura=A*g.r+B*g.g+C*g.b;
  vec3 c=A*f.r*1.15+B*f.g*1.1+C*f.b*1.2+smoke+aura*(side*side*.30+ed*ed*1.5)*lum*uReveal;
  if(uGrow[0].z+uGrow[1].z>0.) c+=growth(u,p,n,A,B,C);
  if(ring>.001) for(int k=0;k<6;k++){ vec4 w=uWave[k]; if(uWamp[k]<=0.) continue; float D=distance(p,w.xy),x=(D-w.z*.34)/(.035+.03*w.z); float b=exp(-x*x)*exp(-w.z*.75)*uWamp[k]*ring; c+=(w.w>.5?C:mix(A,B,.35))*b*(ed*ed*2.2+.10*max(0.,dot(n,normalize(vec3(p-w.xy,.25)))))*uReveal*1.6; }
  if(cr>.001&&uSwell>=0.){ float b=(1.-u.y-mix(-.2,1.2,uSwell))/.12; c+=cr*A*exp(-b*b)*sin(3.14159*uSwell)*(ed*ed*1.6+.05*max(0.,-n.y))*uReveal*1.5; }
  return c; }
void main(){ Spot s=spot(); vec2 u=s.u,p=s.p,at=s.at,p0=s.p0,D=s.D; vec4 hd=s.hd; float h=s.h; vec3 n=s.n;
  vec3 c=vec3(0); if(uSumOn>.5) c=texelFetch(uSum,ivec2(gl_FragCoord.xy),0).rgb;   // every layer is light, so layers simply add
  if(uPic>.5) c+=texture(uVid,u).rgb;   // clouds, made ready beforehand
  if(uFigOn>.001){ vec2 g=uHandOn>.01?p0+D*uBend:p; c+=figs(g/vec2(uAsp,1.)+.5,g,n,h)*uFigOn; }   // what is alive keeps more of its shape than what is only drawn
  if(uHandOn>.01){ vec4 l=hand(at,p0,n,D,hd); c=c*l.a+l.rgb; }
  vec4 skin=texture(uTint,at); float m=skin.a; float lo=.5-uFeather*.5; m=smoothstep(lo,lo+uFeather+.02,m); m=mix(uOut,1.,m)*smoothstep(.2,.8,s.on);
  vec3 alb=pow(skin.rgb,vec3(2.2)); alb/=max(max(alb.r,max(alb.g,alb.b)),.15); c/=mix(vec3(1),max(alb,vec3(.25)),uComp);
  c*=m*uBright; float pk=max(c.r,max(c.g,c.b)); if(pk>.6) c*=(.6+.4*(1.-exp((.6-pk)/.55)))/pk; o=vec4(pow(max(c,0.),vec3(uGamma/2.2)),1); }`;

// The old visualizer trick: redraw the last frame slightly moved. Here the relief decides which way it moves.
const ECHO = NOISE + PAL + `
uniform sampler2D uPrev,uSurf,uWaveT,uStir; uniform float uStirK; uniform vec2 uTx,uSd,uHub; uniform vec4 uAud; uniform float uT,uDt,uAsp,uRelief,uEdges,uScale; out vec4 o;
float H(vec2 u){ return texture(uSurf,u).r*uRelief; }
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.),q=p-uHub; float r=length(q),an=atan(q.y,q.x),h=H(uv);
  vec2 g=vec2(H(uv+vec2(uSd.x*2.,0))-H(uv-vec2(uSd.x*2.,0)),H(uv+vec2(0,uSd.y*2.))-H(uv-vec2(0,uSd.y*2.))); vec2 gn=g/max(length(g),.05);
  vec2 v=q*(.20+.16*uAud.x+.06*sin(uT*.13))+vec2(-q.y,q.x)*.22*sin(uT*.07+r*3.);            // fall outward, turn
  v+=-gn*.030*(1.+.8*uAud.x)+vec2(-gn.y,gn.x)*.040*sin(uT*.11+1.);                          // peel off the contours, run along them
  v+=.018*vec2(sin(p.y*9.+uT*.31),cos(p.x*8.-uT*.27))+texture(uStir,uv).xy*uStirK;
  vec3 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.)).rgb; c=mix(c,c.gbr,uDt*.10)*exp(-uDt*4.2);
  // and several shrunken copies of itself: the surface's own outline, nested inside itself without end
  for(int k=0;k<4;k++){ float b=float(k)*1.5708+uT*.045,S=2.25+.25*sin(uT*.06+float(k)); vec2 o2=vec2(cos(b)*.62,sin(b)*.34),t=q-o2; float ca=cos(b*.5+uT*.03),sa=sin(b*.5+uT*.03); t=mat2(ca,-sa,sa,ca)*t*S+gn*.012; vec2 s2=(t+uHub)/vec2(uAsp,1.)+.5; vec2 in2=smoothstep(vec2(0),vec2(.05),s2)*smoothstep(vec2(0),vec2(.05),1.-s2);
    vec3 e2=texture(uPrev,s2).rgb; float l2=max(e2.r,max(e2.g,e2.b)); vec3 tn=pal(uT*.02+.19*float(k)+r*.3); tn/=max(max(tn.r,max(tn.g,tn.b)),.05); c=max(c,mix(e2,tn*l2,.30)*max(0.,.93-.07/max(l2,.07))*in2.x*in2.y); }
  float w=texture(uWaveT,vec2(abs(an)/3.14159,.5)).r*2.-1.;
  float x=r*2.4*uScale+h*1.7+.30*fbm(vec3(p*2.,uT*.05))-uT*.10; float ring=.6*exp(-pow((fract(x)-.5)/max(fwidth(x),1e-4)*.8,2.));
  float R=.20+.04*sin(uT*.17)+.10*w+h*.05; float wav=exp(-pow((r-R)/uTx.y*.6,2.));
  float e=texture(uSurf,uv).g; float run=pow(.5+.5*sin(r*11.-uT*1.1+an*2.),10.);
  vec3 add=pal(uT*.021+r*.55)*ring*(.30+.55*uAud.y)+mix(pal(uT*.03+.4),vec3(1),.12)*wav*(.5+.5*uAud.w)+pal(uT*.017+r*.8+.2)*smoothstep(.45,.95,e)*(.18+run)*uEdges*(.9+.9*uAud.x);
  o=vec4(min(max(c,add),vec3(2.)),1); }`;

const TRAIL = NOISE + `
uniform sampler2D uPrev,uStir; uniform float uStirK; uniform vec2 uTx; uniform vec4 uSeg[4]; uniform vec4 uAmt; uniform float uT,uDt,uAsp; out vec4 o;
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float h=clamp(dot(p-a,d)/max(dot(d,d),1e-7),0.,1.); vec2 q=p-a-d*h; return dot(q,q); }
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.); float e=.01; 
  vec2 v=vec2(vn(vec3(p*6.+vec2(0,e*6.),uT*.4))-vn(vec3(p*6.-vec2(0,e*6.),uT*.4)),vn(vec3(p*6.-vec2(e*6.,0),uT*.4))-vn(vec3(p*6.+vec2(e*6.,0),uT*.4)))/(2.*e)*.006+vec2(0,-.006)+texture(uStir,uv).xy*uStirK;
  vec4 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.)); c.r*=exp(-uDt*3.2); c.g*=exp(-uDt*.62);
  for(int i=0;i<4;i++){ float d=seg(p,uSeg[i].xy,uSeg[i].zw),a=uAmt[i]; c.r=max(c.r,a*exp(-d*2600.)); c.g=max(c.g,a*(.7*exp(-d*1700.)+.16*exp(-d*260.))); } o=c; }`;

// What figures and ghosts leave behind: smoke that bends round the relief. Ghosts are added here as Gaussians, hidden where the surface stands in front of them.
const SMOKE = NOISE + `
uniform sampler2D uPrev,uFig,uSurf,uStir; uniform float uStirK; uniform vec2 uTx; uniform vec4 uBlob[16],uBlobV[16]; uniform float uT,uDt,uAsp,uKeep,uFigK; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.); float e=.01; vec2 d=uTx*2.; float h=texture(uSurf,uv).r;
  vec2 g=vec2(texture(uSurf,uv+vec2(d.x,0)).r-texture(uSurf,uv-vec2(d.x,0)).r,texture(uSurf,uv+vec2(0,d.y)).r-texture(uSurf,uv-vec2(0,d.y)).r);
  #define N(q) vn(vec3((q)*4.5,uT*.22))
  vec2 v=vec2(N(p+vec2(0,e))-N(p-vec2(0,e)),N(p-vec2(e,0))-N(p+vec2(e,0)))/(2.*e)*.0075+vec2(0,-.012); float m=length(g);
  if(m>.004){ vec2 t=vec2(-g.y,g.x)/m; float k=min(1.,m*9.); v=mix(v,t*dot(v,t)*1.7,k); }                            // along the edge, never through it
  v+=texture(uStir,uv).xy*uStirK; vec3 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.)).rgb*exp(-uDt/uKeep); vec3 f=texture(uFig,uv).rgb; c=max(c,f*f*uFigK);
  vec3 add=vec3(0); for(int i=0;i<16;i++){ vec4 b=uBlob[i],w=uBlobV[i]; if(b.w<.003) continue; vec2 q=p-b.xy+clamp(g*.35,-.02,.02); float s=length(w.xy); vec2 a=s>1e-4?w.xy/s:vec2(1,0); float st=1.+min(1.1,s*9.); q=vec2(dot(q,a)/st,dot(q,vec2(-a.y,a.x))*sqrt(st)); float r2=dot(q,q)/(b.z*b.z);
    if(r2>9.) continue; float x=(exp(-r2*1.6)*.75+exp(-r2*7.)*.55)*b.w*smoothstep(.14,-.02,h-w.w); float u=fract(w.z); vec3 k=w.z>=1.?(u<.3?vec3(.75,.25,.15):u<.5?vec3(.08,.8,.15):vec3(.03,.06,1.05)):u<.6?vec3(.30,.75,.05):u<.85?vec3(.85,.3,.1):vec3(.2,.1,.95); add+=k*x; }
  c+=add*(1.-exp(-uDt*2.6/uKeep*1.6)); c/=max(1.,max(c.r,max(c.g,c.b))/1.15); o=vec4(c,1); }`;
const AURA = `
uniform sampler2D uPrev,uSrc,uFig; uniform vec2 uTx; uniform float uDt; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uTx; vec3 c=vec3(0),s=vec3(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.)/16.; c+=texture(uPrev,uv+vec2(x,y)*uTx*1.6).rgb*w; }
  for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 q=uv+(vec2(x,y)-1.5)*uTx*.25; vec3 f=texture(uFig,q).rgb; s+=texture(uSrc,q).rgb*.55+f*f; } o=vec4(mix(c,s/16.*3.2,1.-exp(-uDt*5.)),1); }`;

// ---- Matt Crump's Mega-Clouds, brought to the wall. His picture arrives flat; here it is made to belong to the surface.
// Mist: whatever cloud touches an edge is carried along it and spills over, a little behind the picture itself.
const MIST = NOISE + `
uniform sampler2D uPrev,uSky,uSurf,uStir; uniform float uStirK; uniform vec2 uTx; uniform float uT,uDt,uAsp,uSkyAsp,uRelief,uHush,uWrap; out vec4 o;
vec2 fit(vec2 u){ return (u-.5)*(uSkyAsp>uAsp?vec2(uAsp/uSkyAsp,1.):vec2(1.,uSkyAsp/uAsp))+.5; }
void main(){ vec2 uv=gl_FragCoord.xy*uTx,p=(uv-.5)*vec2(uAsp,1.),d=uTx*2.; float e=.01;
  vec2 g=vec2(texture(uSurf,uv+vec2(d.x,0)).r-texture(uSurf,uv-vec2(d.x,0)).r,texture(uSurf,uv+vec2(0,d.y)).r-texture(uSurf,uv-vec2(0,d.y)).r)*uRelief; float m=length(g);
  #define N(q) vn(vec3((q)*3.6,uT*.13))
  vec2 v=vec2(N(p+vec2(0,e))-N(p-vec2(0,e)),N(p-vec2(e,0))-N(p+vec2(e,0)))/(2.*e)*.016+vec2(.010,.016);       // drifting, and a little heavy
  if(m>.004){ vec2 t=vec2(-g.y,g.x)/m; t*=t.y<0.?-1.:1.; float k=min(1.,m*8.); v=mix(v,t*(abs(dot(v,t))+.020)-g/m*.006,k); }   // along an edge and down it, never through
  v+=texture(uStir,uv).xy*uStirK; vec3 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.)).rgb*exp(-uDt*.55); vec3 s=pow(textureLod(uSky,fit(uv),2.).rgb,vec3(2.2)); vec3 w=vec3(.2126,.7152,.0722); float l=dot(s,w),a=dot(pow(textureLod(uSky,vec2(.5),12.).rgb,vec3(2.2)),w);
  float k=mix(1.,smoothstep(a*.75,a*1.7+.03,l),max(1.-pow(1.-uHush,2.2),.35))*smoothstep(.10,.75,texture(uSurf,uv).g+m*3.); o=vec4(max(c,s*k*.85),1); }`;
const CLOUD = NOISE + `
uniform sampler2D uSky,uSurf,uMist,uVid; uniform vec2 uTx,uSt; uniform float uT,uAsp,uSkyAsp,uVidAsp,uRelief,uHush,uWrap,uK,uKv,uIn; uniform vec4 uAud; out vec4 o; const vec3 W=vec3(.2126,.7152,.0722);
vec2 fit(vec2 u,float a){ return (u-.5)*(a>uAsp?vec2(uAsp/a,1.):vec2(1.,a/uAsp))+.5; }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); } float H(vec2 u){ return texture(uSurf,u).r*uRelief; } float far(vec2 u){ return dot(lin(textureLod(uSky,u,5.).rgb),W); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,d=uSt*1.5,D=uSt*5.; vec4 S=texture(uSurf,u); float h=clamp(S.r*uRelief,-.6,1.5),ed=smoothstep(.15,.9,S.g);
  vec3 n=normalize(vec3(H(u-vec2(d.x,0))-H(u+vec2(d.x,0)),H(u-vec2(0,d.y))-H(u+vec2(0,d.y)),.09)), b=normalize(vec3(H(u-vec2(D.x,0))-H(u+vec2(D.x,0)),H(u-vec2(0,D.y))-H(u+vec2(0,D.y)),.22));
  vec2 su=fit(u+(b.xy*.040+n.xy*.008-(u-.5)*h*.075)*uWrap,uSkyAsp); vec3 c=lin(texture(uSky,su).rgb); float l=dot(c,W), a=dot(lin(textureLod(uSky,vec2(.5),12.).rgb),W);   // what stands out carries the clouds with it, and they slide round its shoulders
  float dk=1.-pow(1.-uHush,2.2), key=mix(1.,smoothstep(a*.62,a*1.55+.03,l),dk);                          // the empty sky goes dark, and what is left is cloud
  float tide=l/(a*2.+.03)*.55+.30+.22*(fbm(vec3(u*vec2(uAsp,1.)*3.,uT*.05))-.5)*2.+.12*uAud.x-h*.80; float in_=mix(1.,smoothstep(-.16,.30,tide),uWrap);   // it lies in the hollows, and whatever is raised stands clear of all but the thickest of it
  vec2 q=fit(u,uSkyAsp); vec3 sky=lin(textureLod(uSky,q+n.xy*.16,4.6).rgb); vec2 g=vec2(far(q+vec2(.07,0))-far(q-vec2(.07,0)),far(q+vec2(0,.10))-far(q-vec2(0,.10)))/(a+.05); vec3 L=normalize(vec3(g*.9+vec2(0.,-.25),.55)); float s=max(0.,dot(n,L));   // bare stone is lit by the sky that is passing
  vec3 bare=sky*(s*s*s*.55+ed*ed*(.75+.8*uAud.x)); vec3 mist=texture(uMist,u).rgb;
  c=c*key*in_+(bare*(1.-.6*in_)+mist*(.70-.40*in_))*uWrap; c*=1.18*(1.+.35*uAud.x);
  float k=1.; if(uIn<1.){ float e=fbm(vec3(u*vec2(uAsp,1.)*2.2,uT*.02))*.75+.25*S.g; k=smoothstep(e-.12,e+.12,uIn*1.24-.12); }
  c*=uK*k; if(uKv>.001) c+=lin(texture(uVid,fit(u,uVidAsp)).rgb)*uKv; o=vec4(c,1); }`;

const LAYERS = SCENES.length, DAY = NOISE + PAL + DAWN, FIRST = [PATTERN, FLOW, RD, FINAL, TRAIL, SMOKE, AURA, ECHO].map(q => [q]);
// the programs that each layer needs besides
const NEEDS = i => i >= 26 ? SHOW[i - 26].kind.early || [] : i === ASCENT ? [[DAY]] : i === CLOUDS ? [[MIST], [CLOUD]] : LIGHT[i] ? [[LIGHT[i]]] : [];
const PATS = { black: 0, white: 1, mid: 2, soft: 3, gray: 4, aim: 5, wave: 6, weave: 7 };

export class Engine {
  constructor(canvas, { simW = 480, bubW = 1024, state = {} } = {}) {
    this.canvas = canvas; this.gl = new GL(canvas); this.s = { ...DEFAULTS, ...state };
    const G = this.gl; G.early(FIRST); this.fit = new Set(); this.patient = true; this.P = { pat: G.prog(PATTERN), flow: G.prog(FLOW), rd: G.prog(RD), fin: G.prog(FINAL), tr: G.prog(TRAIL), smoke: G.prog(SMOKE), aura: G.prog(AURA), echo: G.prog(ECHO) }; this.skyK = 0; this.aud = [0, 0, 0, 0]; this.waveB = new Uint8Array(256).fill(128); this.waveT = G.tex({ w: 256, h: 1, ifmt: 'R8', data: this.waveB }); this.cycle = 0; this.wisps = [0, 1, 2, 3].map(i => ({ i, x: 0, y: 0, px: 0, py: 0, a: 0 }));
    this.simW = simW; this.bubW = bubW; this.t = 40 + Math.random() * 200; this.mode = 'idle'; this.lay = new Float32Array(LAYERS); this.inn = new Float32Array(LAYERS); this.figOn = 0; this.order = []; this.hold = 0; this.snap();
    this.music = { level: .4, bass: .2, mid: .2, high: .2, kick: 0, hits: 0, snaps: 0 }; this.cams = G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); this.camK = 0; this.geo = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.vid = G.tex({ w: 1, h: 1, data: new Uint8Array([0, 0, 0, 255]) }); this.vidAsp = 1.6;
    this.none = G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); this.setSurface(plainSurface()); this.ident = true;
  }
  size() { return { width: this.canvas.width, height: this.canvas.height }; }
  setSurface(s) {
    this.hand?.free(); this.hand = null; if (this.stage) this.stage = this.stage.close(); const G = this.gl; for (const k of ['surf', 'photo', 'tint', 'mask', 'skin', 'warp', 'd0', 'd1', 'r0', 'r1', 't0', 't1', 's0', 's1', 'a0', 'a1', 'e0', 'e1', 'fig', 'bub', 'm0', 'm1', 'cl']) { G.free(this[k]); this[k] = null; }
    this.surface = s; this.ident = !!s.ident; this.asp = s.aspect;
    const f = s.fine || s; this.surf = G.tex({ w: f.mw, h: f.mh, ifmt: 'RGBA16F', data: f.surf }); this.photo = G.tex({ w: f.mw, h: f.mh, data: f.photo }); if (f.tint) this.tint = G.tex({ w: f.mw, h: f.mh, data: f.tint });
    this.maskTex(s); this.warp = G.tex({ w: s.gw, h: s.gh, ifmt: 'RGBA32F', data: s.warp, filter: 'NEAREST' });
    const w = this.simW, h = Math.round(w / s.aspect); this.sw = w; this.sh = h;
    for (const k of ['d0', 'd1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F', wrap: 'MIRRORED_REPEAT' });
    for (const k of ['t0', 't1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F' });
    for (const k of ['s0', 's1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F' }); this.aw = 120; this.ah = Math.round(120 / s.aspect); for (const k of ['a0', 'a1']) this[k] = G.target({ w: this.aw, h: this.ah, ifmt: 'RGBA16F' });
    this.ew = Math.round(w * 2.4); this.eh = Math.round(h * 2.4); this.figs = null; this.fig = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    if (!s.halo) s.halo = findHero(s); this.setHalo(s.halo); const fold = s.creases?.filter(c => c.tall && !c.cut).sort((a, b) => b.P.length - a.P.length)[0]; if (fold && !s.picked) { const p = fold.P[fold.P.length * .42 | 0]; this.hub = [(p[0] / s.mw - .5) * s.aspect, p[1] / s.mh - .5]; }   // in a corner, everything that has a middle has it on the fold
    for (const k of ['r0', 'r1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F', wrap: 'MIRRORED_REPEAT' });
    this.rdSeed = 2; this.dyeWarm = 0; this.bubbles = new Bubbles(this.bubW, Math.round(this.bubW / s.aspect), s); this.bub = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.centre();
  }
  // skin: the wall's own color, with what is to be lit in its fourth channel, so that the picture has one less to read
  maskTex(s) { const G = this.gl, f = s.fine || s, w = f.mw, h = f.mh, m = s.fine ? crisp(s, s.mask) : s.mask, d = Uint8Array.from(f.tint || f.photo); for (let j = 0; j < w * h; j++) d[j * 4 + 3] = m[j]; G.free(this.mask); G.free(this.skin); this.mask = G.tex({ w, h, ifmt: 'R8', data: m }); this.skin = G.tex({ w, h, data: d }); }
  setMask(mask) {
    const s = this.surface; s.mask = mask; this.maskTex(s); this.centre(); this.bubbles.reset(); this.figs?.remap();
  }
  centre() {
    const { mask, mw, mh } = this.surface; let x = 0, y = 0, n = 0;
    for (let j = 0; j < mask.length; j += 3) if (mask[j] > 127) { x += j % mw; y += (j / mw) | 0; n++; }
    this.cen = n ? [(x / n / mw - .5) * this.asp, y / n / mh - .5] : [0, 0]; this.routes();
  }
  // where wisps can run: the upright pieces that stand out most, and the bounds of the lit area
  routes() {
    const { mask, mw, mh, surf } = this.surface, col = new Float32Array(mw), top = new Float32Array(mw).fill(mh), bot = new Float32Array(mw); let x0 = mw, x1 = 0, y0 = mh, y1 = 0;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const j = y * mw + x; if (mask[j] < 128) continue; col[x] += .3 + Math.max(0, surf[j * 4]) + surf[j * 4 + 1] * .6; top[x] = Math.min(top[x], y); bot[x] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const c = blur(col, mw, 1, Math.round(mw / 60)), pick = [], P = (x, y) => [(x / mw - .5) * this.asp, y / mh - .5];
    for (let k = 0; k < 4; k++) { let b = -1; for (let x = x0; x <= x1; x++) if (pick.every(q => Math.abs(q - x) > (x1 - x0) * .16) && (b < 0 || c[x] > c[b])) b = x; if (b >= 0 && c[b] > 0) pick.push(b); }
    this.way = { cols: pick.map(x => ({ a: P(x, top[x]), b: P(x, bot[x]) })), lo: P(x0, y0), hi: P(x1, y1) };
  }
  setHalo(m) {
    const { mw, mh } = this.surface, n = mw * mh, f = Float32Array.from(m, v => v / 255), r = Math.round(mw / 34), b = blur(blur(f, mw, mh, r), mw, mh, r), d = new Uint8Array(n * 4); let x0 = mw, x1 = 0, y0 = mh, y1 = 0;
    for (let j = 0; j < n; j++) if (m[j]) { const x = j % mw, y = (j / mw) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    this.hub = x1 >= x0 ? [((x0 + x1) / 2 / mw - .5) * this.asp, (y0 + y1) / 2 / mh - .5] : [0, 0];
    const soft = blur(f, mw, mh, 1), cx = x1 >= x0 ? (x0 + x1) / 2 / mw * 255 : 127, cy = x1 >= x0 ? (y0 + y1) / 2 / mh * 255 : 127;
    for (let j = 0; j < n; j++) { d[j * 4] = soft[j] * 255; d[j * 4 + 1] = Math.min(255, b[j] * 460); d[j * 4 + 2] = cx; d[j * 4 + 3] = cy; }
    this.surface.halo = m; this.gl.free(this.acc); this.acc = this.gl.tex({ w: mw, h: mh, data: d });
  }
  // One evening, 96 seconds long: stars and halo, dark, wisps descend, hover, swoop, gone
  vespers(dt) {
    this.cycle = (this.cycle + dt) % 96; const t = this.cycle, up = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    this.phase = [up(3, 12) * (1 - up(33, 42)), .25 + .75 * up(0, 8) * (1 - .8 * up(42, 48)) * (t < 48 ? 1 : .27) + .55 * up(84, 95), up(46, 60) * (1 - up(84, 95)), 0];
    const { cols, lo, hi } = this.way, cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2, rx = (hi[0] - lo[0]) / 2, ry = (hi[1] - lo[1]) / 2;
    for (const w of this.wisps) {
      const c = cols[w.i % Math.max(1, cols.length)]; if (!c) continue; w.px = w.x; w.py = w.y;
      const s = 43 + w.i * 2.1, fall = up(s, s + 9), y0 = c.a[1], y1 = c.a[1] + (c.b[1] - c.a[1]) * (.72 + .05 * w.i), wob = .012 * Math.sin(this.t * 1.3 + w.i * 2);
      let x = c.a[0] + wob * 1.5, y = y0 + (y1 - y0) * fall + wob + .012 * Math.sin(this.t * .9 + w.i);
      const g = up(66 + w.i, 71 + w.i), k = (t - 66 - w.i) * (.55 + .05 * w.i); // swooping figure
      if (g > 0) { const X = cx + rx * .78 * Math.sin(k + w.i * 1.7), Y = cy + ry * .55 * Math.sin(k * 1.63 + w.i * 2.4) - ry * .1; x += (X - x) * g; y += (Y - y) * g; }
      const a = up(s, s + 1.5) * (1 - up(83 + w.i, 88 + w.i)); if (w.a < .01) { w.px = x; w.py = y; } w.x = x; w.y = y; w.a = a * (w.i ? .85 : 1);
    }
  }
  set(o) { Object.assign(this.s, o); if ('layers' in o) this.begin(); }
  // layers: { sceneId: level 0..1 }. Anything not listed fades out.
  begin() {
    const L = this.s.layers; this.order = [...this.order.filter(i => L[i] > 0), ...Object.keys(L).map(Number).filter(i => L[i] > 0 && !this.order.includes(i))];
    for (const i of this.order) if (!this.inn[i]) { this.lay[i] = L[i]; if (i === 7) this.cycle = 0; if (i === 5) this.bubbles?.reset(); }
  }
  snap() { this.inn.fill(0); this.begin(); for (const i of this.order) { this.inn[i] = 1; this.lay[i] = this.s.layers[i]; } this.figOn = 1; }
  fade(dt) {
    const L = this.s.layers;
    for (let i = 0; i < LAYERS; i++) { const on = L[i] > 0 && this.has(i); this.inn[i] = Math.max(0, Math.min(1, this.inn[i] + (on ? dt / 5 : -dt / 3.5))); if (on) this.lay[i] += (L[i] - this.lay[i]) * Math.min(1, dt * 5); }
  }
  // drift: the layer that has been up longest gives way to another of its kind
  wander() {
    const old = this.order[0]; if (old === undefined) return; if (old === CLOUDS) return this.onwander?.(); const kind = [SHOWS, BUILDS.slice(1), FIGURES.filter(i => i !== 14), FRACTALS, WASHES.filter(i => i !== 6)].find(k => k.includes(old)) || FIGURES.slice(0, 6), pick = kind.filter(i => !(this.s.layers[i] > 0)); if (!pick.length) return;
    const n = pick[Math.floor(Math.random() * pick.length)], L = { ...this.s.layers }; L[n] = L[old]; delete L[old]; this.set({ layers: L }); this.onscene?.(L);
  }
  setVideo(el) { this.video = el; }
  // resolves once the pattern has really been handed to the display
  pattern(p) {
    this.mode = 'pattern'; this.pat = p; this.drawPattern();
    if (this.offscreen) return Promise.resolve();
    const w = this.canvas.ownerDocument.defaultView; return new Promise(r => { const f = () => w.requestAnimationFrame(r); w.requestAnimationFrame(f); setTimeout(r, 400); });
  }
  play() { this.mode = 'play'; }
  // a pointer on the wall, 0..1 across and down the scan's picture. what: move, down, up, cancel, out. Says how big a flower opened, if one did
  touch(what, u, v) { return this.s.stir > 0 ? (this.hand ||= new Hand(this)).feel(what, u, v) : 0; }
  // Which point of the scan's picture lies under a point of the projector's own (0..1 across and down). The scan is read the same way round as when it draws. Spots it never saw borrow the nearest it did
  spot(x, y) {
    const S = this.surface, s = this.s; let u = x, v = y; if (!this.ident) {
      const { gw, gh, warp: W } = S, X = Math.max(0, Math.min(gw - 1, x * gw - .5)), Y = Math.max(0, Math.min(gh - 1, y * gh - .5)), i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, C = []; for (const [a, b, k] of [[0, 0, (1 - f) * (1 - g)], [1, 0, f * (1 - g)], [0, 1, (1 - f) * g], [1, 1, f * g]]) { const q = (Math.min(gh - 1, j + b) * gw + Math.min(gw - 1, i + a)) * 4; if (W[q + 2] > .5) C.push([W[q], W[q + 1], k]); }
      if (!C.length) { let best = null, far = 1e9; const R = Math.round(gw / 24); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const p = i + a, r = j + b, d = a * a + b * b; if (p < 0 || r < 0 || p >= gw || r >= gh || d >= far || W[(r * gw + p) * 4 + 2] <= .5) continue; far = d; best = (r * gw + p) * 4; } if (best === null) return null; u = W[best]; v = W[best + 1]; }
      else { const near = C.reduce((a, b) => b[2] > a[2] ? b : a), wide = Math.max(...C.map(a => Math.hypot(a[0] - near[0], a[1] - near[1]))), L = wide > (S.sharp || 6 / gw) ? [near] : C; let n = 0; u = v = 0; for (const [a, b, k] of L) { const w = k + 1e-6; u += a * w; v += b * w; n += w; } u /= n; v /= n; }
    }
    return [(u - .5) / s.zoom + .5 - s.nudgeX, (v - .5) / s.zoom + .5 - s.nudgeY];
  }
  // and which point of a flat picture laid over it: a video, the game
  where(x, y) { const q = this.spot(x, y); if (!q) return null; const wide = this.vidAsp > this.asp; return [(q[0] - .5) * (wide ? this.asp / this.vidAsp : 1) + .5, (q[1] - .5) * (wide ? 1 : this.vidAsp / this.asp) + .5]; }
  drawPattern() {
    const { width: w, height: h } = this.canvas, p = this.pat;
    this.gl.draw(this.P.pat, null, w, h, { uRes: [w, h], uKind: PATS[p.kind], uAxis: p.axis | 0, uBit: p.bit | 0, uInv: p.inv | 0, uCell: p.cell || 4, uT: this.t, uSlide: p.slide || 0, uInk: p.ink || [1, 1, 1], uPow: p.pow || 1 });
  }
  // Quick up, slow down, so the fractals swell with the music and never strobe
  hear(dt) {
    const M = this.music, t = this.t, r = this.s.react, B = this.waveB, want = [Math.max(M.bass, M.kick * .8), M.mid, M.high, M.level];
    for (let i = 0; i < 4; i++) { const d = want[i] * r - this.aud[i]; this.aud[i] += d * (1 - Math.exp(-dt * (d > 0 ? 9 : 2.2))); }
    for (let i = 0; i < 256; i++) { const x = i / 255 * Math.PI, v = M.wave ? M.wave[i] * r * (.4 + .6 * M.level) : Math.sin(x * 3 + t * .5) * Math.sin(t * .19) * .24 + Math.sin(x * 7 - t * .33) * .14 * Math.sin(t * .13 + 1) + Math.sin(x * 13 + t * .21) * .09; const to = 128 + 127 * Math.max(-1, Math.min(1, v)); B[i] += (to - B[i]) * .5; }
    const g = this.gl.g; g.bindTexture(g.TEXTURE_2D, this.waveT.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 256, 1, g.RED, g.UNSIGNED_BYTE, B);
  }
  uses(i) { return this.inn[i] > 0 && this.has(i); }
  // A layer comes in once its programs are there. Making them takes Windows a second or two the first time, and meanwhile everything else goes on. (patient: false, and it waits for them on the spot)
  has(i) { if (this.fit.has(i)) return true; if (this.patient && !this.gl.ready(NEEDS(i))) return false; this.fit.add(i); return true; }
  // the others, while there is time
  prepare() { if (this.prepared) return; this.prepared = true; this.gl.warm([...ORDER.filter(i => i !== 6).flatMap(NEEDS), ...Stage.early, ...Hand.early]); }
  // over: lights that lie on top of everything, wherever the projector reaches: the phones' laser dots. Never while the wall is being read
  tick(dt) { this.scene(dt = Math.min(dt, .05)); if (this.over && this.mode !== 'pattern') this.over.draw(this, dt); }
  scene(dt) {
    if (this.mode === 'pattern') { if (this.pat.kind === 'aim') this.t += dt; this.drawPattern(); return; }
    if (this.mode === 'sky' && this.sky) { if (this.ear?.score?.arc) { this.music = this.ear.step(dt); this.sky.follow(this.s.follow ? this.music.arc : null, dt); } else this.sky.follow(null, dt); return this.sky.tick(dt); }
    const G = this.gl, s = this.s, S = this.surface, st = dt * s.speed; this.t += st;
    this.fade(dt);
    if (s.drift && !this.guest && (this.hold += dt) > s.driftEvery) { this.hold = 0; this.wander(); }
    const pal = new Float32Array(PALETTES[s.palette].flatMap(hex)), rel = s.relief * (s.flip ? -1 : 1), tx = [1 / this.sw, 1 / this.sh], sm = { uTx: tx, uT: this.t, uAsp: this.asp, uRelief: rel, uEdges: s.edges, uSurf: this.surf, uPal: pal }, H = this.hand?.step(dt, sm) ? this.hand : null; sm.uStir = H ? H.v0 : this.none; sm.uStirK = H ? (H.wells.length ? .15 : .7) * s.stir : 0; const { uStir, uStirK } = sm;
    if (this.uses(0)) {
      const n = this.dyeWarm < 1 ? 60 : 1; this.dyeWarm = 1;
      for (let i = 0; i < n; i++) { if (n > 1) sm.uT = this.t - (n - i) * .12; G.draw(this.P.flow, this.d1, this.sw, this.sh, { ...sm, uPrev: this.d0, uDt: n > 1 ? .12 : st }); [this.d0, this.d1] = [this.d1, this.d0]; }
    }
    if (this.uses(4)) {
      if (this.rdSeed > 1) this.rdAge = 0; const n = (this.rdAge += 1) < 90 ? 36 : Math.round(7 * Math.min(2, Math.max(.3, s.speed)));
      for (let i = 0; i < n; i++) { let seed = 0; if (this.rdSeed > 1) seed = this.rdSeed; else if (i === 0 && Math.random() < .004) seed = Math.random() * .9 + .05; G.draw(this.P.rd, this.r1, this.sw, this.sh, { ...sm, uPrev: this.r0, uSeed: seed }); this.rdSeed = 0; [this.r0, this.r1] = [this.r1, this.r0]; }
    }
    if (this.uses(5)) { this.bubbles.step(st); G.image(this.bub, this.bubbles.c); this.bub.w = 2; }
    if (this.uses(7)) {
      this.vespers(st); const W = this.wisps;
      G.draw(this.P.tr, this.t1, this.sw, this.sh, { uStir, uStirK, uPrev: this.t0, uTx: tx, uT: this.t, uDt: st, uAsp: this.asp, uSeg: new Float32Array(W.flatMap(w => [w.px, w.py, w.x, w.y])), uAmt: W.map(w => w.a) }); [this.t0, this.t1] = [this.t1, this.t0];
    }
    this.music = this.ear?.step(dt) || this.music; const M = this.music; let W6 = [], swell = -1, grow = [];
    if (FRACTALS.some(i => this.uses(i))) this.hear(dt);
    if (this.uses(15)) {
      if (!this.e0) for (const k of ['e0', 'e1']) this[k] = G.target({ w: this.ew, h: this.eh, ifmt: 'RGBA16F' });
      G.draw(this.P.echo, this.e1, this.ew, this.eh, { ...sm, uTx: [1 / this.ew, 1 / this.eh], uSd: [1 / S.mw, 1 / S.mh], uPrev: this.e0, uWaveT: this.waveT, uHub: this.hub, uAud: this.aud, uDt: st, uScale: s.scale }); [this.e0, this.e1] = [this.e1, this.e0];
    }
    if (this.uses(ASCENT)) { if (this.dawn?.s !== S || this.dawn.hub !== this.hub) this.dawn = new Dawn(S, this.hub, this.asp); this.dawn.step(st, M); } else this.dawn = null; if (this.figs) this.figs.dawn = this.dawn;
    const on = {}; let fsum = 0; for (const i of [...FIGURES, ...BUILDS]) { const w = this.lay[i] * this.inn[i]; if (w > .001) { on[i] = w; fsum += w; } }
    const lines = H && (this.figs ? this.figs.sparks.length : H.k > .2);   // sparks from the hand are drawn with the figures, whether or not there are any
    this.figOn = Math.max(0, Math.min(1, this.figOn + (fsum ? dt * 2 : lines ? dt * 5 : -dt / 2.5))); if (fsum) this.crMix = (on[14] || 0) / fsum;   // what is left behind lingers a moment
    if (this.figOn > 0) {
      const F = this.figs ||= new Figures(this.bubW + 128, S); F.dawn = this.dawn;
      F.step(st, M, s, on); if (this.fig.w === 1) G.free(this.fig), this.fig = G.tex({ w: F.c.width, h: F.c.height }); G.image(this.fig, F.c);
      const gh = on[9] || on[14], keep = (gh ? 1.1 : .5) * Math.max(.1, s.trail);
      G.draw(this.P.smoke, this.s1, this.sw, this.sh, { uStir, uStirK, uPrev: this.s0, uFig: this.fig, uSurf: this.surf, uTx: tx, uT: this.t, uDt: st, uAsp: this.asp, uKeep: keep, uFigK: .34 * Math.min(1, s.trail), uBlob: F.blobs, uBlobV: F.blobv }); [this.s0, this.s1] = [this.s1, this.s0];
      G.draw(this.P.aura, this.a1, this.aw, this.ah, { uPrev: this.a0, uSrc: this.s0, uFig: this.fig, uTx: [1 / this.aw, 1 / this.ah], uDt: st }); [this.a0, this.a1] = [this.a1, this.a0];
      if (on[18] || on[20]) { const Z = F.Z; if (F.geoNew) { F.geoNew = false; G.free(this.geo); this.geo = G.tex({ w: Z.gw, h: Z.gh, ifmt: 'RGBA16F', data: Z.geo }); } }
      grow = (F.grow || []).flatMap(q => q && q.max ? [q.f, q.b, q.w, q.seed] : [0, 0, 0, 0]);
      W6 = F.waves; if (F.swell >= 0) { F.swell += st / 9; if (F.swell > 1) F.swell = -1; swell = F.swell; }
      const C = M.code; let live = 0; if (this.uses(14) && C) { C.camsOn([960, Math.round(960 / this.asp)]); if (C.cams) { live = C.cams.frame(dt); if (live) G.image(this.cams, C.canvas); } } else if (C?.cams) C.camsOff(); this.camK += ((live ? 1 : 0) - this.camK) * Math.min(1, dt * .5);
    } else if (M.code?.cams) M.code.camsOff();
    const v = this.video; if (this.uses(6) && v && v.readyState >= 2) { G.image(this.vid, v); this.vidAsp = v.videoWidth / v.videoHeight; }
    let cloudy = this.uses(CLOUDS) && this.clouds && this.overcast(dt, st, sm); if (this.dawn) cloudy = this.daybreak(sm, cloudy); if (this.guest || SHOWS.some(i => this.uses(i))) cloudy = this.show(dt, st, sm, M, cloudy); else if (this.stage) this.stage = this.stage.close();
    const { width: w, height: h } = this.canvas, U = {
      uRes: [w, h], uGrid: [S.gw, S.gh], uCen: this.cen, uNudge: [-s.nudgeX, -s.nudgeY], uTx: [1 / S.mw, 1 / S.mh], uWarp: this.warp, uSharp: S.sharp || 0, uSurf: this.surf, uTint: this.skin, ...(H ? H.uniforms() : { uHand: this.none, uHandOn: 0 }), uBend: fsum ? [...BUILDS].reduce((a, i) => a + (on[i] || 0), 0) / fsum * .62 + .38 : .38,
      uDye: this.d0, uRd: this.r0, uBub: this.bub, uVid: this.guest ? this.stage.c : cloudy ? this.cl : this.vid, uPic: cloudy ? 1 : 0, uLay: this.lay, uIn: this.inn, uCr: this.crMix || 0, uFigOn: this.figOn, uT: this.t, uAsp: this.asp, uScale: s.scale, uRelief: rel, uPal: pal,
      uBright: s.brightness * (M.arc && s.follow ? breath(M.arc) : 1), uGamma: s.gamma, uComp: s.comp, uZoom: s.zoom, uFeather: s.feather, uOut: s.outside, uVidAsp: this.vidAsp, uIdent: this.ident ? 1 : 0, uAcc: this.acc, uTrail: this.t0, uWisp: new Float32Array(this.wisps.flatMap(w => [w.x, w.y, w.a, 0])), uPh: this.phase || [0, 0, 0, 0], uHush: s.hush, uStars: s.stars, uGlow: s.glow, uEcho: this.e0 || this.d0, uEx: [1 / this.ew, 1 / this.eh], uHub: this.hub, uAud: this.aud,
      uGeo: this.geo, uGs: [this.geo.w, this.geo.h], uGrow: new Float32Array(grow.length ? grow : 8), uKick: M.kick, uFig: this.fig, uSmoke: this.s0, uAura: this.a0, uCams: this.cams, uCamOn: this.camK, uReveal: s.reveal, uSwell: swell, uWave: new Float32Array(Array.from({ length: 6 }, (_, i) => W6[i] ? [(W6[i].x / S.mw - .5) * this.asp, W6[i].y / S.mh - .5, W6[i].a, W6[i].hue] : [0, 0, 0, 0]).flat()), uWamp: Array.from({ length: 6 }, (_, i) => W6[i] ? W6[i].amp : 0),
    };
    // the washes and the fractals first, each on top of the others
    const L = Object.keys(RAW).map(Number).filter(i => this.lay[i] * this.inn[i] >= .001 && !(i === 6 && cloudy) && this.has(i)); U.uSumOn = L.length ? 1 : 0; U.uSum = this.none;
    if (L.length) { if (this.sum?.w !== w || this.sum.h !== h) { G.free(this.sum); this.sum = G.target({ w, h, ifmt: 'RGBA16F', filter: 'NEAREST' }); } const g = G.g; U.uSum = this.none; L.forEach((i, k) => { if (k === 1) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); } G.draw(this.P['light' + i] ||= G.prog(LIGHT[i]), this.sum, w, h, U); }); g.disable(g.BLEND); U.uSum = this.sum; } else if (this.sum) { G.free(this.sum); this.sum = null; }
    G.draw(this.P.fin, null, w, h, U);
  }
  // The light of Ascent, laid over the clouds if there are any
  daybreak(sm, over) {
    const G = this.gl, g = G.g, s = this.s, S = this.surface, D = this.dawn; this.pane(); if (this.inkT?.w !== D.w || this.inkT?.h !== D.h) { G.free(this.inkT); this.inkT = G.tex({ w: D.w, h: D.h, data: D.bytes }); } else { g.bindTexture(g.TEXTURE_2D, this.inkT.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, D.w, D.h, g.RGBA, g.UNSIGNED_BYTE, D.bytes); }
    if (over) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); }
    G.draw(this.P.dawn ||= G.prog(DAY), this.cl, this.cl.w, this.cl.h, { ...D.uniforms(), uSurf: this.surf, uField: this.inkT, uVid: this.vid, uTx: [1 / this.cl.w, 1 / this.cl.h], uSt: [1 / S.mw, 1 / S.mh], uHub: this.hub, uT: this.t, uAsp: this.asp, uRelief: sm.uRelief, uPal: sm.uPal, uHush: s.hush, uReveal: s.reveal, uK: this.lay[ASCENT], uIn: this.inn[ASCENT], uKv: !over && this.uses(6) ? this.lay[6] * this.inn[6] : 0, uVidAsp: this.vidAsp });
    if (over) g.disable(g.BLEND); return true;
  }
  // the big scenes, laid over whatever is already there
  show(dt, st, sm, M, over) { if (this.guest) { (this.stage ||= new Stage(this)).frame(dt, st, sm, M, [[this.guest, 1, 1]], null); return true; } this.pane(); if (!FRACTALS.some(i => this.uses(i))) this.hear(dt); (this.stage ||= new Stage(this)).frame(dt, st, sm, M, SHOWS.filter(i => this.uses(i)).map(i => [SHOW[i - 26].kind, this.lay[i], this.inn[i]]), this.cl, over ? undefined : this.uses(6) ? this.lay[6] * this.inn[6] : 0); return true; }
  // hand the whole wall to somebody else: a class like those in js/show, which is told of every frame and draws it. Nothing takes it back
  host(guest) { if (this.stage) this.stage = this.stage.close(); this.guest = guest; if (guest) this.mode = 'play'; }
  // let everything loose, wherever it has got to
  go(x, y, size) { this.stage?.go(x, y, size); }
  pane() { if (this.cl) return; const G = this.gl, S = this.surface, w = Math.min(1280, Math.max(960, S.fine?.mw || S.mw)), h = Math.round(w / this.asp); this.cl = G.target({ w, h, ifmt: 'RGBA16F' }); }
  // one frame of Matt's clouds: ask for it, take in the last one, and fit it to the wall
  overcast(dt, st, sm) {
    const G = this.gl, g = G.g, s = this.s, K = this.clouds, S = this.surface, q = s.cloud || {}, base = K.find(q.id)?.p, M = this.music;
    if (q.id && q.id !== K.want) { this.skyK = Math.max(0, this.skyK - dt * 2.4); if (this.skyK <= 0 || !K.pic) K.show(q.id); } else if (K.id === K.want && K.pic) this.skyK = Math.min(1, this.skyK + dt * 1.3);
    if (!FRACTALS.some(i => this.uses(i))) this.hear(dt);
    if (base) { const p = { ...base, ...q.p }; p.coverage = Math.min(1, p.coverage + .10 * this.aud[3]); if (this.ledgeOf !== S) { this.ledges = ledgesOf(S); this.ledgeOf = S; } const h = this.hand, at = (x, y) => [Math.max(0, Math.min(1, x / this.asp + .5)), Math.max(0, Math.min(1, y + .5))]; K.guest = h && h.k > .15 ? { x: at(h.x, h.y)[0], y: at(h.x, h.y)[1], down: !!h.held } : null; if (h?.opened) { K.taps.push(at(...h.opened)); h.opened = null; } K.step(dt, st, this.asp, p, M, this.ledges); }
    if (!K.pic) return false; if (this.skyPic !== K.pic) { this.skyPic = K.pic; this.skyT ||= G.tex({ w: 1, h: 1, data: new Uint8Array([0, 0, 0, 255]) }); G.image(this.skyT, K.pic); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, K.soft ? g.LINEAR : g.NEAREST); this.skyAsp = K.pic.width / K.pic.height; }
    this.pane(); if (!this.m0) { for (const k of ['m0', 'm1']) this[k] = G.target({ w: this.sw, h: this.sh, ifmt: 'RGBA16F' }); }
    const U = { uSky: this.skyT, uSurf: this.surf, uT: this.t, uAsp: this.asp, uSkyAsp: this.skyAsp, uRelief: sm.uRelief, uHush: s.hush, uWrap: q.wrap ?? .8 };
    G.draw(this.P.mist ||= G.prog(MIST), this.m1, this.sw, this.sh, { ...U, uStir: sm.uStir, uStirK: sm.uStirK, uPrev: this.m0, uTx: [1 / this.sw, 1 / this.sh], uDt: st }); [this.m0, this.m1] = [this.m1, this.m0];
    G.draw(this.P.cloud ||= G.prog(CLOUD), this.cl, this.cl.w, this.cl.h, { ...U, uMist: this.m0, uVid: this.vid, uVidAsp: this.vidAsp, uKv: this.uses(6) ? this.lay[6] * this.inn[6] : 0, uTx: [1 / this.cl.w, 1 / this.cl.h], uSt: [1 / S.mw, 1 / S.mh], uK: this.lay[CLOUDS] * this.skyK * this.skyK * (3 - 2 * this.skyK), uIn: this.inn[CLOUDS], uAud: this.aud });
    return true;
  }
  start(maxFps = 60) {
    const w = this.canvas.ownerDocument.defaultView; let last = performance.now(); this.running = true;
    const f = () => { if (!this.running) return; w.requestAnimationFrame(f); const n = performance.now(), d = n - last; if (d < 1000 / maxFps - 4) return; last = n; this.tick(d / 1000); this.after?.(); };
    w.requestAnimationFrame(f);
  }
  stop() { this.running = false; }
}

// places on the wall where something might strike: points along its strongest edges, left to right and top to bottom in 0..1
function ledgesOf(s) { const o = [], { mw, mh, surf, mask } = s; for (let y = 4; y < mh - 4; y += 3) for (let x = 4; x < mw - 4; x += 3) { const j = y * mw + x; if (mask[j] > 127 && surf[j * 4 + 1] > .62) o.push([(x + .5) / mw, (y + .5) / mh]); } return o.length ? o : [[.5, .4]]; }

// A blank wall with a few gentle swells, for the opening screen
function plainSurface(mw = 240, mh = 135) {
  const n = mw * mh, surf = new Float32Array(n * 4), photo = new Uint8Array(n * 4).fill(255), mask = new Uint8Array(n).fill(255);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const u = (x / mw - .5) * 1.78, v = y / mh - .5, j = (y * mw + x) * 4; let h = 0;
    for (const [a, b, r, k] of [[-.55, -.1, .3, .8], [.35, .22, .36, 1], [.62, -.3, .2, .6], [-.1, .38, .18, .5]]) h += k * Math.exp(-((u - a) ** 2 + (v - b) ** 2) / (r * r) * 2);
    surf[j] = h; surf[j + 2] = 1; surf[j + 3] = 1;
  }
  return { mw, mh, surf, photo, mask, warp: new Float32Array(4).fill(1), gw: 1, gh: 1, aspect: 16 / 9, ident: true };
}

// Little pencil circles, each a different size, packing outwards from a corner
class Bubbles {
  constructor(w, h, s) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d'); this.s = s; this.reset(); }
  reset() { const { x, c } = this; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); this.list = []; this.live = []; this.debt = 0; this.R = 40; this.miss = 0; this.done = 0; this.corner = [Math.random() < .5 ? 0 : 1, Math.random() < .5 ? 0 : 1]; this.origin(); }
  origin() { // the corner of whatever is being lit, not of the camera frame
    const { mask, mw, mh } = this.s; let b = 1e9, at = [0, 0]; const [cx, cy] = this.corner;
    for (let j = 0; j < mask.length; j += 5) if (mask[j] > 127) { const X = j % mw, Y = (j / mw) | 0, d = Math.abs(X - cx * mw) + Math.abs(Y - cy * mh); if (d < b) { b = d; at = [X / mw * this.c.width, Y / mh * this.c.height]; } }
    this.at = at;
  }
  lit(X, Y) { const { mask, mw, mh } = this.s, x = (X / this.c.width * mw) | 0, y = (Y / this.c.height * mh) | 0; return x >= 0 && y >= 0 && x < mw && y < mh && mask[y * mw + x] > 127; }
  step(dt) {
    const { x, c } = this;
    if (this.done) { this.done += dt; if (this.done > 12) { x.fillStyle = 'rgba(0,0,0,.02)'; x.fillRect(0, 0, c.width, c.height); if (this.done > 20) this.reset(); } return; }
    this.debt += dt * (16 + this.list.length * .05);
    while (this.debt > 1) {
      this.debt--;
      for (let k = 0; k < 40; k++) {
        const a = Math.random() * 6.283, d = this.R * Math.sqrt(Math.random()), X = this.at[0] + Math.cos(a) * d, Y = this.at[1] + Math.sin(a) * d; if (!this.lit(X, Y)) continue;
        let r = 5 + Math.random() ** 2 * 17; for (const q of this.list) { const g = Math.hypot(q.X - X, q.Y - Y) - q.r - 1.5; if (g < r) { r = g; if (r < 4) break; } }
        if (r >= 4) { const q = { X, Y, r, p: 0, a: Math.random() * 6.283, v: 2.5 + Math.random() * 2, g: Math.random() * 255 | 0 }; this.list.push(q); this.live.push(q); this.miss = 0; break; }
        if (k === 39) this.miss++;
      }
      if (this.miss > 3) { this.R += 12; this.miss = 0; if (this.R > c.width * 1.3 || this.list.length > 2600) { this.done = .01; break; } }
    }
    x.lineCap = 'round';
    for (const q of this.live) {
      const p1 = Math.min(6.6, q.p + dt * q.v); x.strokeStyle = `rgb(${205 + Math.random() * 50 | 0},${q.g},0)`; x.lineWidth = 1.3 + Math.random() * .7;
      x.beginPath(); for (let i = 0; i <= 3; i++) { const t = q.p + (p1 - q.p) * i / 3, w = q.r * (1 + .035 * Math.sin(t * 2 + q.a) + .012 * t / 6.6); x.lineTo(q.X + Math.cos(q.a + t) * w, q.Y + Math.sin(q.a + t) * w); } x.stroke(); q.p = p1;
    }
    this.live = this.live.filter(q => q.p < 6.6);
  }
}
