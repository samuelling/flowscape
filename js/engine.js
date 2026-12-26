// The light source: draws scan stripes, then the flowing visuals, bent to fit the surface.
import { WITH } from './company.js';
import { DAWN, Dawn, breath } from './dawn.js';
import { TOUCH, Hand } from './hand.js';
import { GL } from './gl.js';
import { blur, findHero } from './decode.js';
import { crisp } from './deep.js';
import { Lay, LAY, contoursOf } from './lay.js';
import { Packing } from './packing.js';
import { Figures, KIND } from './figures.js';
import './builds.js';
import { Stage } from './show/stage.js';
import { SHOW } from './show/index.js';
import { Beyond, sides } from './show/beyond.js';
import { GOES } from './show/beyonds.js';
import { PALETTES, INK } from './palettes.js';

export const SCENES = [
  { id: 'undertow', name: 'Undertow', note: 'Dye bleeds out of every real edge, sinks, and slides off whatever is underneath' },
  { id: 'slick', name: 'Oil slick', note: 'A film of oil on every shape. It sags down the face of each, under a slowly circling lamp' },
  { id: 'cortex', name: 'Cortex', note: 'What vision makes up by itself: a tunnel in every shape, with its real outline as the mouth' },
  { id: 'tide', name: 'Tide lines', note: 'Lines leave every outline and travel, one inside the other, and the beat runs through them' },
  { id: 'lichen', name: 'Lichen', note: 'It takes hold on your edges, creeps outward, and glows with the sound' },
  { id: 'bubbles', name: 'Bubble book', note: 'Every shape on the wall fills up with little circles' },
  { id: 'video', name: 'Your video', note: 'Any clip, wrapped onto the surface' },
  { id: 'vespers', name: 'Vespers', note: 'Near dark. A halo round one real thing, stars on the edges, then wisps' },
  { id: 'serpent', name: 'Serpents', note: 'Snakes that pour along the ledges and wind round the columns' },
  { id: 'ghosts', name: 'Ghosts', note: 'Soft blobs that hover off the edges, trail, and slip behind what stands out' },
  { id: 'ivy', name: 'Ivy', note: 'Creeps along the lines, flowers on the beat, then lets go' },
  { id: 'striders', name: 'Striders', note: 'Long legs. Every foot has to find a ledge' },
  { id: 'shoal', name: 'Shoal', note: 'Fish that part round the relief and pass behind it' },
  { id: 'struck', name: 'Struck', note: 'Nothing until a note lands, then the edges ring' },
  { id: 'codered', name: 'Code Red', note: 'Ghosts with live cameras inside, and bells that strike the ledges' },
  { id: 'afterglow', name: 'Afterglow', note: 'Every outline is a string. The music shakes it, and each beat leaves it as a ring' },
  { id: 'filigree', name: 'Filigree', note: 'Lace sewn along every edge, in glowing wire' },
  { id: 'infinite', name: 'Infinite stone', note: 'Circles fill every shape and touch its outline, with more circles in each of them, without end' },
  { id: 'opus', name: 'Opus', note: 'The whole piece: drawn, built, grown over, brought down, washed away, dark' },
  { id: 'pillars', name: 'Pillars', note: 'Every upright becomes a tower of light that climbs on the beat, sways, and comes crashing down' },
  { id: 'overgrowth', name: 'Overgrowth', note: 'Patterned skins that spread through each form, filling it before they spill over the edge' },
  { id: 'rosettes', name: 'Rosettes', note: 'Shapes that close on themselves fill with turning tracery, bent to their own outline' },
  { id: 'cascade', name: 'Cascade', note: 'Light poured from the tops, carried by the ledges, spilling at the ends' },
  { id: 'drafting', name: 'Drafting', note: 'The structure drawn again, construction lines and all' },
  { id: 'none', name: '', note: '' },   // a place that is no longer used
  { id: 'ascent', name: 'Ascent', note: 'Every note draws a little more of the wall. It climbs, closes to one point of light, and opens' },
  ...SHOW.map(({ id, name, note }) => ({ id, name, note })),
];
export const ASCENT = 25, BUILDS = [18, 25, 19, 20, 21, 22, 23], FIGURES = [8, 9, 10, 11, 12, 13, 14], FRACTALS = [15, 16, 17], SHOWS = SHOW.map((_, i) => 26 + i);   // index into SCENES, by how they are drawn
// and on shelves, by what they do with the wall
export const SHELVES = [
  ['Openings', 'The wall gives way, along its own lines.', [26, 35, 32, 28, 36, 148]],
  ['Falling', 'Whatever comes down lands on your real ledges.', [38, 39, 31, 137, 138, 131, 118, 29, 34, 22, 75, 104, 112]],
  ['Alive', 'They land, climb and hide on what is really there.', [46, 37, 33, 132, 102, 106, 110, 111, 12, 8, 11, 9, 10, 20, 4, 76, 96, 69]],
  ['People', 'Made of whoever walks through the light. With nobody there, somebody walks by.', [144, 145, 146]],
  ['Weather', 'What the sky does, on your own ledges.', [68, 72, 78, 124, 73, 70, 77, 79, 80, 115, 117, 74, 150]],
  ['Light', 'Light that knows the shape of things.', [27, 62, 63, 64, 65, 66, 67, 71, 101, 103, 121, 122, 129, 130, 125, 126, 127, 91, 99, 116, 107, 108, 113, 30, 7, 13, 15, 14, 134, 135, 136, 143, 149]],
  ['Stage', 'Light with a job to do, hung on your real edges and ledges.', [50, 53, 51, 52, 54, 55, 56, 120, 98, 94, 95, 82, 83, 85]],
  ['Space', 'The wall is a window, and you are on your way.', [57, 58, 59, 60, 61, 92, 88, 89]],
  ['Composed', 'Each was made with one of the pieces under Sound, and knows what comes next in it.', [25, 42, 43, 44, 45, 41, 40, 47, 48, 49, 81, 84, 87, 90, 93, 97, 100, 105, 109, 114, 119, 123, 128, 133, 140, 147]],
  ['Drawn', 'Your own edges, drawn over and built on.', [141, 142, 18, 139, 19, 23, 21, 16, 86]],
  ['Trance', 'Patterns that grow out of every real outline.', [17, 2, 1, 0, 3, 5, 6]],
], ORDER = SHELVES.flatMap(q => q[2]);
export { PALETTES } from './palettes.js';   // Vespers reads them as: wash, wash, pearl, wisp, ember
const NOINK = new Float32Array(9), hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

export const DEFAULTS = {
  layers: { 26: 1 }, palette: 'Night chapel', speed: 1, scale: 1, relief: 1, flip: false, edges: .5,
  brightness: 1, gamma: 1, comp: 0, hush: .6, reveal: .6, trail: 1, build: 1, stars: 1, glow: 1, react: 1, nudgeX: 0, nudgeY: 0, zoom: 1, feather: .35, outside: 0, drift: false, driftEvery: 75, every: 42, follow: true, stir: 1, ring: true, roof: 'auto', ground: 'auto',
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
vec3 ripe(vec3 c){ float g=dot(c,vec3(.3,.55,.15)); return max(vec3(0),mix(vec3(g),c,1.55))*(1.+.35*exp(-g*4.)); }   // the same color, fuller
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

const EASE = `
float ramp(float r){ r=clamp(r,0.,1.); return r*r*r*(r*(r*6.-15.)+10.); }
// Beats: every one leaves all the real edges at once and travels out over the wall
uniform vec4 uBeat[8]; float pulse(float d,float speed){ float s=0.; for(int i=0;i<5;i++){ vec4 b=uBeat[i]; if(b.y<=0.) continue; float w=.010+.022*b.x,x=(d-b.x*speed)/w; s+=b.y*exp(-x*x)*exp(-b.x*1.7); } return s; }
uniform sampler2D uWaveT; float waveOf(float x,int row){ return texture(uWaveT,vec2(abs(fract(x)*2.-1.),(float(row)+.5)/9.)).r*2.-1.; } float wave(float x){ return waveOf(x,0); }   // the music as it is just now, and under it as it was at each of those beats; there and back, so that it has no seam
`;
const FLOW = NOISE + PAL + LAY + EASE + `
uniform sampler2D uPrev,uSurf,uStir; uniform float uStirK; uniform vec4 uAud; uniform vec2 uTx; uniform float uT,uDt,uAsp,uRelief,uEdges; out vec4 o;
// the stream dies away toward an edge, so whatever is carried goes round things and never through them
float psi(vec2 p){ float d=deep(p/vec2(uAsp,1.)+.5).x; return (fbm(vec3(p*1.9,uT*.05))*1.1+.35*vn(vec3(p*5.,uT*.09+9.))-.62)*ramp(d/.045); }
void main(){ vec2 uv=gl_FragCoord.xy*uTx, p=(uv-.5)*vec2(uAsp,1.); float e=.004; vec4 S=deep(uv); Lie l=lie(uv);
  vec2 v=vec2(psi(p+vec2(0,e))-psi(p-vec2(0,e)),-(psi(p+vec2(e,0))-psi(p-vec2(e,0))))/(2.*e)*(.055+.05*uAud.x)+vec2(0,.030);   // it sinks a little
  v-=S.yz*min(dot(v,S.yz),0.)*(1.-ramp(S.x/.035)); v+=texture(uStir,uv).xy*uStirK;   // and what is under it holds it up, so it slides off along the top
  vec3 c=texture(uPrev,uv-v*uDt/vec2(uAsp,1.)).rgb*exp(-uDt*(.26+.14*S.w));
  // dye bleeds out of every real edge, most of all out of the undersides, in places that wander along it
  float run=pow(.5+.5*sin(l.t*31.+uT*.33+l.id*40.),3.),hot=exp(-pow(S.x/.007,2.))*(.10+.9*run)*(.5+.7*uAud.w+1.6*pulse(0.,.0))*l.str*(.55+.45*smoothstep(-.2,.8,S.z));
  vec3 add=pal(l.id*.9+l.t*.30+uT*.016); float k=clamp(hot*uDt*9.*(.4+uEdges),0.,1.); c=mix(c,add*1.15,k); o=vec4(c,1); }`;

const RD = NOISE + `
uniform sampler2D uPrev,uSurf; uniform vec2 uTx; uniform float uT,uSeed,uEdges; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy*uTx; vec2 c=texture(uPrev,uv).rg, s=vec2(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; s+=texture(uPrev,uv+vec2(x,y)*uTx).rg*((x==0||y==0)?.2:.05); }
  vec4 f=texture(uSurf,uv); float n=fbm(vec3(uv*3.,uT*.02));
  float F=mix(.030,.052,n)+.004*f.r, K=mix(.0595,.0635,n); float r=c.x*c.y*c.y;
  vec2 q=c+vec2(.2097*(s.x-c.x)-r+F*(1.-c.x), .105*(s.y-c.y)+r-(F+K)*c.y);
  q.y*=1.+(h21(floor(gl_FragCoord.xy)*.713+fract(uT*3.71)*vec2(57.,31.))-.5)*.035;   // never quite even, so it doesn't grow in crystals
  float at=smoothstep(.12,.40,f.g),sp=step(mix(.99985,.9930,at),h21(floor(uv/uTx/2.)+uSeed*71.3));   // it takes hold on what is real
  if(uSeed>1.) q=vec2(1.,0.); if(uSeed>0.) q=mix(q,vec2(.5,.35),clamp(sp+step(.70,f.g)*smoothstep(.56,.60,vn(vec3(uv/uTx*.13,uSeed*9.)))*uEdges*2.,0.,1.));
  o=vec4(clamp(q,0.,1.),0,1); }`;

// ---- what the projector shows. Every wash and every fractal has a program of its own, and all of them add up in one picture; the last program lays that under whatever is alive, and fits it to the stone.
// They used to be one program. Windows took more than a minute to get that ready, and a Mac had to carry all of it about for the sake of one
const BASE = NOISE + PAL + LAY + EASE + `
uniform sampler2D uWarp,uSurf,uDye,uRd,uBub,uVid; uniform vec2 uRes,uGrid,uCen,uNudge,uTx;   // sixteen pictures at once is all that many computers will read
uniform float uLay[24],uIn[24],uCr,uFigOn,uPic; uniform sampler2D uAcc,uTrail; uniform vec4 uWisp[4]; uniform vec4 uPh; uniform float uHush,uStars,uGlow; uniform vec4 uAud; uniform vec2 uHub;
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
// oil: each shape has a film of its own, which drains down it, hangs thick along its lower edges, and is lit by a lamp that goes round the room
vec3 slick(vec2 u,vec2 p,vec3 n,float h){ Lie l=lie(u); vec2 q=p*uScale; float down=(p.y-l.c.y)/(l.R*2.+.08),a=fbm(vec3(q*vec2(2.6,1.2)+l.cid*23.,uT*.05)),b=fbm(vec3(q*vec2(2.1,1.)+4.+a*1.9,uT*.043)),sag=exp(-l.d*34.)*smoothstep(-.3,.7,-deep(u).z);
  float th=l.cid*2.3+down*.42+a*.85+b*.75+l.x*.30+sag*.55+uT*.014+.10*uAud.x+pulse(l.d,.34)*.20; vec2 g=vec2(dFdx(th),dFdy(th))*uRes.y*.010; vec3 m=normalize(n+vec3(-g.x,g.y,0.)*.35);
  float an=uT*.12; vec3 L=normalize(vec3(cos(an),sin(an)*.7,.55)); float lit=max(dot(m,L),0.),sp=pow(max(dot(m,normalize(L+vec3(0,0,1))),0.),46.),bands=.5+.5*cos(th*37.); vec3 film=pal(th*.9);
  float gap=smoothstep(.0008,.0040,l.d),lip=exp(-pow((l.d-.0050)/.0026,2.))*l.str; return (film*(.12+1.05*lit)*(.40+.60*bands*bands)+sp*.55*pal(th+.4))*(.05+.95*exp(-l.d*(15.-6.*uAud.w)))*gap+mix(film,vec3(1),.35)*lip*(.30+.9*uAud.y); }
// the shapes that vision makes up by itself, one set in every shape on the wall: its outline is the mouth of the tunnel
vec3 cortex(vec2 u,vec2 p,float h){ Lie l=lie(u); float r=-log(1.-.968*l.x),th=atan(l.q.y,l.q.x),k=8.,m=uT*.022+l.cid*2.7; vec2 c=vec2(r*k*.62/uScale-uT*(.45+.25*l.cid)-pulse(l.d,.42)*1.4,th*k+l.cid*6.); 
  // three gratings on the cortical sheet; their mix wanders between tunnels, spirals, fans and honeycomb
  float a1=.5+.5*sin(m*6.2), a2=.5+.5*sin(m*4.7+2.), a3=.5+.5*sin(m*5.3+4.);
  float g1=cos(c.x*1.7320508*1.1547), g2=cos(c.x+c.y), g3=cos(c.x-c.y), g4=cos(c.x*2.+.6*cos(c.y*.5));
  float s=(g1*a1*1.2+g2*a2+g3*a3+.7*g4*(1.-a1))/(a1+a2+a3+.7*(1.-a1)+.2),w=clamp(fwidth(s)*1.2,.02,.6),e=smoothstep(-w,w,s);
  vec3 A=pal(uT*.013+l.cid+r*.16+.08*s),B=pal(uT*.013+l.cid+r*.16+.52); return mix(B*.05,A*1.1,e)*(.75+.35*s+.5*uAud.x*e)*mix(1.,.06,smoothstep(.45,.95,l.x))*(.12+.88*exp(-l.d*7.))*mix(1.,.45,smoothstep(.16,.30,l.R))*smoothstep(.0008,.0030,l.d); }
// the wall's own contour map: lines that leave every outline and travel, one inside the other, and pale as they go
vec3 tide(vec2 u,vec2 p,float h){ Lie l=lie(u); float bend=.030*(fbm(vec3(p*2.6,uT*.05))-.47)*smoothstep(0.,.09,l.d),x=(l.d+bend)*17./uScale-uT*.30,w=max(fwidth((l.d+bend)*17./uScale),.012),q=fract(x),i=floor(x);
  float body=pow(q,4.2)*smoothstep(1.,1.-w*1.6,q),lip=exp(-pow((1.-q)/max(.045,w*1.3),2.))*smoothstep(1.,1.-w,q),far=exp(-l.d*(8.4-3.4*uAud.w)),beat=pulse(l.d,.40);
  vec3 a=ripe(pal(i*.17+uT*.010)),b=ripe(pal(i*.17+.30+uT*.010)); return (a*body*.42+mix(b,vec3(1),.22)*lip*(.65+.7*uAud.y))*far+(a*.35+b*.65)*beat*(.06+.95*body+.8*lip)+mix(b,vec3(1),.5)*exp(-pow(l.d/.0024,2.))*(.35+.8*uAud.x)*l.str; }
vec3 lichen(vec2 u,vec3 n,float h){ vec2 c=texture(uRd,u).rg; float b=smoothstep(.12,.30,c.y); vec2 d=uTx; float gx=texture(uRd,u+vec2(d.x,0)).g-texture(uRd,u-vec2(d.x,0)).g, gy=texture(uRd,u+vec2(0,d.y)).g-texture(uRd,u-vec2(0,d.y)).g;
  float l=.7+.9*dot(normalize(vec3(-gx,-gy,.12)),normalize(vec3(-.5,-.6,.6))); float t=u.x*.35+u.y*.25+h*.3+uT*.01; Lie g=lie(u); float on=g.cid<.33?uAud.x:g.cid<.66?uAud.y:uAud.z; return mix(pal(t+.5)*.008,pal(t+c.y*.9)*l*(.62+.75*on+1.5*pulse(g.d,.36)),b); }
vec3 bubbles(vec2 u,vec2 p){ vec4 b=texture(uBub,u); float k=b.g*3.,on=mix(mix(uAud.x,uAud.y,clamp(k,0.,1.)),uAud.z,clamp(k-1.,0.,1.)); Lie l=lie(u); return pal(l.cid*.6+b.g*.35+uT*.012)*b.r*(.55+1.1*on+1.2*pulse(l.d,.4)); }
vec3 video(vec2 u){ vec2 s=uVidAsp>uAsp?vec2(uAsp/uVidAsp,1.):vec2(1.,uVidAsp/uAsp); return pow(texture(uVid,(u-.5)*s+.5).rgb,vec3(2.2)); }
float stars(vec2 u,vec2 p){ float s=0.; for(int L=0;L<2;L++){ float k=L==0?30.:47.; vec2 g=p*k+float(L)*7.3,i=floor(g); float a=h21(i+3.1),b=h21(i+9.7),c=h21(i+5.5);
    vec2 q=(i+.22+.56*vec2(a,b)-float(L)*7.3)/k; vec2 su=q/vec2(uAsp,1.)+.5; float e=max(texture(uSurf,su).g,step(.93,c)*.8); if(e<.32) continue;
    vec2 d=(p-q)*k; float tw=pow(.5+.5*sin(uT*(.5+1.1*c)+a*40.),6.); float pt=exp(-dot(d,d)*260.)*1.5; vec2 ad=abs(d); float fl=(exp(-ad.x*60.-ad.y*7.)+exp(-ad.y*60.-ad.x*7.))*step(.7,b)*.8; s+=(pt*(.25+tw)+fl*tw)*smoothstep(.32,.75,e)*step(.6,c); } return s; }
vec3 vespers(vec2 u,vec2 p,vec3 n,float h){ float lum=.45+.55*texture(uSurf,u).a; float low=smoothstep(-.35,.62,p.y+.12*fbm(vec3(p*2.,uT*.04)));
  vec3 cool=mix(uPal[0],uPal[3]*vec3(.10,.42,.75)+uPal[0]*.3,uPh.z*.55);
  vec4 Dp=deep(u); vec3 c=(cool*low*low*.16+uPal[1]*(.012+.03*(1.-low)))*lum*(.75+.5*n.z); c+=cool*exp(-pow(Dp.x/.016,2.))*max(0.,-Dp.z*.75+Dp.y*.35)*(.55+.8*uAud.w);   // dusk, and the last of it on every real top
 
  c+=uPal[4]*.05*smoothstep(.55,.8,fbm(vec3(p*3.,uT*.03+5.)));
  // the halo: pearl, with colour turning slowly round it
  vec4 A=texture(uAcc,u); vec2 q=p-(A.ba-.5)*vec2(uAsp,1.); float an=atan(q.y,q.x); float sw=.5+.5*sin(an*2.-uT*.33), s2=.5+.5*sin(an*3.+uT*.21+1.);
  sw=min(1.,sw+.5*uAud.x*(1.-sw)); vec3 pearl=mix(uPal[2],mix(uPal[3],uPal[2],.55),sw*.55); pearl=mix(pearl,mix(uPal[1]*2.2,vec3(1.,.86,.62),s2),.28*s2);
  float glint=pow(max(dot(n,normalize(vec3(cos(uT*.33),sin(uT*.33),.9))),0.),7.); c+=pearl*uPh.x*(A.r*(.42+.45*sw+.5*glint)+max(A.g-A.r,0.)*.11);
  c+=mix(uPal[2],vec3(1),.4)*stars(u,p)*uPh.y*uStars*(.75+1.1*uAud.z);
  // the wisps: pale heart, green tail, and light thrown on whatever is close by
  vec4 tr=texture(uTrail,u); vec3 gl=mix(uPal[3],uPal[2],.18); c+=gl*tr.g*.95+mix(uPal[2],vec3(1.,.95,.82),.6)*tr.r*1.35;
  for(int i=0;i<4;i++){ vec4 w=uWisp[i]; if(w.z<.002) continue; vec2 d=w.xy-p; float r2=dot(d,d); vec3 L=normalize(vec3(d,.13)); c+=mix(gl,uPal[0]*1.4+gl*.4,smoothstep(.0,.35,r2))*w.z*max(dot(normalize(n*vec3(1.5,1.5,1.)),L),0.)*(.020/(r2+.022))*.30*lum; }
  return c; }
// bright light keeps its color instead of running into white
vec3 keep(vec3 c){ float m=max(c.r,max(c.g,c.b)); return m>1e-4?c*(1.-exp(-1.2*m))/m:c; }
// what lies far from anything real goes dark, and the dark moves about
vec3 hush(vec3 c,vec2 p,float h,vec2 u){ vec4 S=deep(u); float f=fbm(vec3(p*1.5,uT*.035+20.)),k=smoothstep(.30,.72,f*.80+.42*exp(-S.x*9.)); return mix(c,c*k*1.15,uHush); }
// ---- fractals. A pulse travels outward along whatever has an edge.
vec3 rim(vec2 u,vec2 p){ float e=smoothstep(.45,.95,texture(uSurf,u).g),r=length(p-uHub); return pal(uT*.02+r*.7+.45)*e*(.06+(.5+.6*uAud.x)*pow(.5+.5*sin(r*9.-uT*.9),6.)); }
// Every outline is a string. The music shakes it, and each beat leaves it as a ring in the shape its sound had just then, which travels out over the wall
vec3 afterglow(vec2 u,vec2 p){ Lie l=lie(u); float per=max(1.,floor(l.L*1.6/uScale+.5))/max(l.L,.05),x=l.t*per+l.id,room=l.str*min(1.,l.R*13.),A=(.0035+.036*uAud.w*uAud.w)*room,k=A*(wave(x+.004)-wave(x-.004))/.008*per,y=l.s*l.d-A*wave(x); vec3 ink=ripe(pal(l.id*.8+l.t*.22+uT*.021));
  vec3 c=mix(ink,vec3(1),.40)*exp(-pow(y/(.0014*sqrt(1.+min(k*k,60.))),2.))*(.40+.9*uAud.w)+ink*.05*uAud.w*exp(-l.d*30.)*uGlow;
  for(int i=0;i<8;i++){ vec4 b=uBeat[i]; if(b.y<=0.) continue; float R=b.x*(.070+.045*b.y),fade=b.y*exp(-b.x*.50)*smoothstep(0.,.12,b.x)*exp(-l.d*1.3); if(fade<.012||abs(l.d-R)>.07) continue; float a=(.006+.026*b.y)*room*exp(-b.x*.30),z=x+.013*b.x,q=a*(waveOf(z+.004,i+1)-waveOf(z-.004,i+1))/.008*per,e=l.d-R-a*waveOf(z,i+1),w=(.0012+.0009*b.x)*sqrt(1.+min(q*q,40.));
    vec3 t=ripe(pal(l.id*.8+l.t*.22+uT*.021+b.x*.07)); c+=(mix(t,vec3(1),.18*exp(-b.x))*exp(-e*e/(w*w))+t*.10*exp(-abs(e)*70.)*uGlow)*fade*1.25; }
  return c; }
mat2 turn(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
// Lace: a Julia set sewn along every edge. The edge is rolled up into a cosine, so that the stitches repeat along it and run out into thin air
vec3 filigree(vec2 u,vec2 p,vec3 n,float h){ Lie l=lie(u); float per=6.2831853*max(1.,floor(l.L*6.5/uScale+.5))/max(l.L,.05),wide=per*(.50-.13*uAud.x); vec2 y=vec2(l.t*per+uT*.05*(l.id>.5?1.:-1.),l.d*wide); if(y.y>3.4) return vec3(0.);
  float ch=cosh(y.y),sh=sinh(y.y); vec2 z=.92*vec2(cos(y.x)*ch,-sin(y.x)*sh),dz=vec2(.92*per*max(.35,length(vec2(sin(y.x)*ch,cos(y.x)*sh))),0.);
  float a=1.35+.62*sin(uT*.037+l.id*6.)+.9*step(.5,l.id); vec2 k=1.018*(.5*vec2(cos(a),sin(a))-.25*vec2(cos(2.*a),sin(2.*a)))+.004*vec2(cos(uT*.31),sin(uT*.27))*(1.+2.*uAud.y); float m=dot(z,z),i=0.,tr=9.,t2=9.;
  for(int j=0;j<56;j++){ dz=2.*vec2(z.x*dz.x-z.y*dz.y,z.x*dz.y+z.y*dz.x); z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+k; m=dot(z,z); tr=min(tr,abs(length(z-.35)-.28)); t2=min(t2,min(abs(z.x),abs(z.y))); if(m>256.) break; i+=1.; }
  float run=.45+.55*pow(.5+.5*sin(l.t*9.-uT*1.1+l.id*20.),2.),thread=exp(-pow(l.d/.0016,2.))*l.str; vec3 seam=mix(pal(l.id+uT*.018),vec3(1),.35)*thread*(.35+.6*uAud.w);
  if(m>256.){ float sm=i-log2(log2(m)*.125), d=.5*sqrt(m)*log(m)/max(length(dz),1e-6), g=.0021/(d+.00125); g*=sqrt(min(g,1.5)); return seam+(ripe(pal(sm*.05+l.id+uT*.018))*g*1.15+vec3(1)*pow(min(g,1.6),4.)*.07)*(.75+.8*uAud.y+1.4*pulse(l.d,.16))*run*exp(-y.y*.38)*uGlow; }
  return seam+ripe(pal(tr*.9+l.id+uT*.02+.3))*(.004/(tr*tr*1.2+.006)*.16+.0016/(t2+.004))*(.5+.8*uAud.x)*run*uGlow; }
// Circles that fill every shape and touch its outline (js/packing.js), and in each of them more circles, without end. A Möbius map slides those about: the rim stays where it is and everything inside flows
uniform sampler2D uPack; uniform float uPackT;
vec3 infinite(vec2 u,vec2 p,vec3 n,float h){ ivec2 m=ivec2(uLayS)-1,b=ivec2(floor(u*uLayS-.5)); vec4 C=vec4(0); float in1=1e3; for(int k=0;k<4;k++){ vec4 A=texelFetch(uPack,clamp(b+ivec2(k&1,k>>1),ivec2(0),m),0); if(A.z<=0.) continue; float e=length(p-A.xy)-A.z; if(e<in1){ in1=e; C=A; } } if(C.z<=0.) return vec3(0);
  float sd=fract(C.w),age=uPackT-floor(C.w)/16.,grow=age<=0.?0.:1.-exp(-age*3.2)*cos(age*9.),big=smoothstep(.012,.10,C.z),on=mix(mix(uAud.z,uAud.y,smoothstep(.0,.5,big)),uAud.x,smoothstep(.5,1.,big)),R=C.z*grow*(.955+.045*on); vec2 q=(p-C.xy)/max(R,1e-4); float r0=length(q),px=1.2/uRes.y/max(R,1e-4); if(r0>1.+px*3.) return vec3(0);
  vec4 K=texelFetch(uLayC,clamp(ivec2((C.xy/vec2(uLayS.x/uLayS.y,1.)+.5)*uLayS),ivec2(0),m),0); vec3 ink=ripe(pal(K.w+sd*.22+uT*.010)); float edge=(1.-r0)*R,rim=exp(-pow((edge-.0012)/.0013,2.)); vec3 c=mix(ink,vec3(1),.25)*rim*(.55+.9*on); if(r0>=.999) return c*uGlow;
  vec2 z=q; float a=uT*(.16+.10*sd)*(sd>.5?1.:-1.)+sd*40.,sc=1.,j=0.; vec2 w=(.46+.18*on)*vec2(cos(a),sin(a*1.27)); { vec2 t=z-w,d=vec2(1.-w.x*z.x-w.y*z.y,w.y*z.x-w.x*z.y); float e=dot(d,d); z=vec2(t.x*d.x+t.y*d.y,t.y*d.x-t.x*d.y)/e; sc=(1.-dot(w,w))/e; } z=turn(a*.7)*z;
  for(int i=0;i<14;i++){ float r=dot(z,z); if(r<.0717968){ float k=.0717968/max(r,1e-9); z*=k; sc*=k; j+=1.; continue; } bool hit=false; for(int g=0;g<3;g++){ float f=.5235988+2.0943951*float(g); vec2 o2=2.*vec2(cos(f),sin(f)),v=z-o2; float e=dot(v,v); if(e<3.){ float k=3./e; z=o2+v*k; sc*=k; j+=1.; hit=true; break; } } if(!hit) break; }
  float dd=9.,g=0.; vec2 best=vec2(9.); for(int i=0;i<3;i++){ float f=1.5707963+2.0943951*float(i); vec2 v=z-.5358984*vec2(cos(f),sin(f)); float d=length(v); if(d<dd){ dd=d; best=v/.4641016; g=float(i); } }
  float rr=length(best),wide=R/max(sc,1e-3)*.4641016,e2=(1.-rr)*wide,sz=smoothstep(.0016,.0085,wide); vec3 tone=ripe(pal(K.w+sd*.22+g*.17+j*.09+uT*.010)); float beat=mix(mix(uAud.x,uAud.y,step(.5,g)),uAud.z,step(1.5,g)),nz=sqrt(max(0.,1.-rr*rr)); vec3 N=normalize(vec3(best,nz+.2)); vec2 L=vec2(cos(uT*.2+sd*6.),-.9);
  c+=(tone*exp(-pow((e2-.0010)/.0012,2.))*(.40+.8*beat)+tone*pow(max(0.,dot(N,normalize(vec3(L,.7)))),3.)*(.04+.55*beat*beat)+vec3(1)*pow(max(0.,dot(N,normalize(vec3(L,1.1)))),40.)*(.10+.6*beat)*smoothstep(.004,.02,wide))*sz; Lie l=lie(u); return c*(1.+1.3*pulse(l.d,.34))*uGlow; }
`;
const RAW = { 0: 'undertow(u,n)', 1: 'slick(u,p,n,h)', 2: 'cortex(u,p,h)', 3: 'tide(u,p,h)', 4: 'lichen(u,n,h)', 5: 'bubbles(u,p)', 6: 'video(u)', 7: 'vespers(u,p,n,h)', 15: 'afterglow(u,p)', 16: 'filigree(u,p,n,h)', 17: 'infinite(u,p,n,h)' };
// one of them. A new one seeps in along the relief
const light = i => LIGHTS + `void main(){ Spot s=spot(); vec2 u=s.u,p=s.p; float h=s.h,k=1.; vec3 n=s.n; if(uIn[${i}]<1.){ float seep=fbm(vec3(p*2.2,uT*.02))*.75+.25*texture(uSurf,u).g; k=smoothstep(seep-.12,seep+.12,uIn[${i}]*1.24-.12); } vec3 c=${RAW[i]}; ${i < 5 ? 'c=hush(c,p,h,u);' : ''} ${i === 6 ? '' : 'c=keep(c);'} o=vec4(c*uLay[${i}]*k,1.); }`;
const LIGHT = Object.fromEntries(Object.keys(RAW).map(i => [i, light(+i)]));
const FINAL = BASE + `uniform vec3 uInk[3]; uniform float uInkHow,uInkK;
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
// some looks have fewer colors than a room, so all of it is printed again in their inks. uInkHow: 1 in shades of one, 2 the warm in one and the cool in the other, 3 black and white and what is red
uniform float uWash;
vec3 inked(vec3 c){ float pk=max(c.r,max(c.g,c.b)); if(pk<=0.) return c; float l=mix(dot(c,vec3(.30,.56,.14)),pk,.45),w=smoothstep(.45,1.25,l); vec3 a; if(uInkHow<1.5) a=mix(mix(uInk[0],uInk[1],smoothstep(.02,.40,l)),uInk[2],w); else if(uInkHow<2.5) a=mix(mix(uInk[0],uInk[1],smoothstep(-.34,.52,(c.r+.25*c.g-c.b*1.1)/pk)),uInk[2],w*.85); else a=mix(uInk[2],uInk[1],smoothstep(.18,.50,(c.r-max(c.g,c.b))/pk)); return a*l*1.06; }
void main(){ Spot s=spot(); vec2 u=s.u,p=s.p,at=s.at,p0=s.p0,D=s.D; vec4 hd=s.hd; float h=s.h; vec3 n=s.n;
  vec3 c=vec3(0); if(uSumOn>.5) c=texelFetch(uSum,ivec2(gl_FragCoord.xy),0).rgb;   // every layer is light, so layers simply add
  if(uPic>.5){ vec4 v=texture(uVid,u); c=c*(1.-clamp(v.a,0.,1.))+v.rgb; }   // made ready beforehand: the big scenes, and a ceiling or a floor that hides what is under it
  if(uFigOn>.001){ vec2 g=uHandOn>.01?p0+D*uBend:p; c+=figs(g/vec2(uAsp,1.)+.5,g,n,h)*uFigOn; }   // what is alive keeps more of its shape than what is only drawn
  if(uHandOn>.01){ vec4 l=hand(at,p0,n,D,hd); c=c*l.a+l.rgb; }
  if(uInkK>.002) c=mix(c,inked(c),uInkK); vec4 skin=texture(uTint,at); float m=skin.a; float lo=.5-uFeather*.5; m=smoothstep(lo,lo+uFeather+.02,m); m=mix(uOut,1.,m)*smoothstep(.2,.8,s.on);
  vec3 alb=pow(skin.rgb,vec3(2.2)); alb/=max(max(alb.r,max(alb.g,alb.b)),.15); c/=mix(vec3(1),max(alb,vec3(.25)),uComp);
  c*=m*uBright; if(uWash>0.) c=max(c,uWash*m*mix(vec3(.8,.9,1.),lift(uPal[1]),.55)); float pk=max(c.r,max(c.g,c.b)); if(pk>.6) c*=(.6+.4*(1.-exp((.6-pk)/.55)))/pk; o=vec4(pow(max(c,0.),vec3(uGamma/2.2)),1); }`;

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

const LAYERS = SCENES.length, DAY = NOISE + PAL + DAWN, FIRST = [PATTERN, FLOW, RD, FINAL, TRAIL, SMOKE, AURA].map(q => [q]);
// Where nothing round stands out, the light gathers round the largest thing that closes on itself: a picture, a clock, a panel
function heroOf(s) {
  const { mw: w, mh: h } = s, out = new Uint8Array(w * h); let best = null; for (const c of contoursOf(s).curves) { const P = c.P, m = P.length; if (m < 24 || (!c.closed && Math.hypot(P[0][0] - P[m - 1][0], P[0][1] - P[m - 1][1]) > c.len * .2)) continue; let a = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let i = 0; i < m; i++) { const p = P[i], q = P[(i + 1) % m]; a += p[0] * q[1] - q[0] * p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } a = Math.abs(a) / 2 / (w * h); const f = (x1 - x0) / (y1 - y0 + 1), v = Math.sqrt(a) * Math.min(f, 1 / f) ** .5; if (a < .004 || a > .22) continue; if (!best || v > best.v) best = { v, P }; }
  if (!best) return out; const P = best.P, m = P.length; for (let y = 0; y < h; y++) { const X = []; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m]; if ((a[1] > y + .5) !== (b[1] > y + .5)) X.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] - .5)); x < Math.min(w, X[i + 1] - .5); x++) out[y * w + x] = 255; } return out;
}
// the programs that each layer needs besides
const NEEDS = i => i >= 26 ? SHOW[i - 26].kind.early || [] : i === ASCENT ? [[DAY]] : LIGHT[i] ? [[LIGHT[i]]] : [];
const PATS = { black: 0, white: 1, mid: 2, soft: 3, gray: 4, aim: 5, wave: 6, weave: 7 };

export class Engine {
  constructor(canvas, { simW = 480, bubW = 1024, state = {} } = {}) {
    this.canvas = canvas; this.gl = new GL(canvas); this.s = { ...DEFAULTS, ...state };
    const G = this.gl; G.early(FIRST); this.fit = new Set(); this.patient = true; this.P = { pat: G.prog(PATTERN), flow: G.prog(FLOW), rd: G.prog(RD), fin: G.prog(FINAL), tr: G.prog(TRAIL), smoke: G.prog(SMOKE), aura: G.prog(AURA) }; this.skyK = 0; this.aud = [0, 0, 0, 0]; this.waveB = new Uint8Array(256 * 9).fill(128); this.waveT = G.tex({ w: 256, h: 9, ifmt: 'R8', data: this.waveB }); this.cycle = 0; this.wisps = [0, 1, 2, 3].map(i => ({ i, x: 0, y: 0, px: 0, py: 0, a: 0 }));
    this.simW = simW; this.bubW = bubW; this.t = 40 + Math.random() * 200; this.mode = 'idle'; this.lay = new Float32Array(LAYERS); this.inn = new Float32Array(LAYERS); this.figOn = 0; this.order = []; this.hold = 0; this.snap();
    this.music = { level: .4, bass: .2, mid: .2, high: .2, kick: 0, hits: 0, snaps: 0 }; this.beats = new Float32Array(32); this.clock = 0; this.cams = G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); this.camK = 0; this.geo = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.vid = G.tex({ w: 1, h: 1, data: new Uint8Array([0, 0, 0, 255]) }); this.vidAsp = 1.6;
    this.none = G.tex({ w: 1, h: 1, data: new Uint8Array(4) }); this.setSurface(plainSurface()); this.ident = true;
  }
  size() { return { width: this.canvas.width, height: this.canvas.height }; }
  setSurface(s) {
    this.alone(); this.hand?.free(); this.hand = null; this.flat(); if (this.stage) this.stage = this.stage.close(); const G = this.gl; for (const k of ['low', 'surf', 'photo', 'mask', 'skin', 'warp', 'd0', 'd1', 'r0', 'r1', 't0', 't1', 's0', 's1', 'a0', 'a1', 'fig', 'bub', 'm0', 'm1', 'cl']) { G.free(this[k]); this[k] = null; }
    this.surface = s; this.ident = !!s.ident; this.asp = s.aspect;
    const f = s.fine || s; this.surf = G.tex({ w: f.mw, h: f.mh, ifmt: 'RGBA16F', data: f.surf }); this.photo = G.tex({ w: f.mw, h: f.mh, data: f.photo });
    this.maskTex(s); this.warp = G.tex({ w: s.gw, h: s.gh, ifmt: 'RGBA32F', data: s.warp, filter: 'NEAREST' });
    const w = this.simW, h = Math.round(w / s.aspect); this.sw = w; this.sh = h;
    for (const k of ['d0', 'd1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F', wrap: 'MIRRORED_REPEAT' });
    for (const k of ['t0', 't1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F' });
    for (const k of ['s0', 's1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F' }); this.aw = 120; this.ah = Math.round(120 / s.aspect); for (const k of ['a0', 'a1']) this[k] = G.target({ w: this.aw, h: this.ah, ifmt: 'RGBA16F' });
    this.figs = null; this.fig = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    if (!s.halo) s.halo = findHero(s); if (!s.halo.some(v => v)) s.halo = heroOf(s); this.setHalo(s.halo); const fold = s.creases?.filter(c => c.tall && !c.cut).sort((a, b) => b.P.length - a.P.length)[0]; if (fold && !s.picked) { const p = fold.P[fold.P.length * .42 | 0]; this.hub = [(p[0] / s.mw - .5) * s.aspect, p[1] / s.mh - .5]; }   // in a corner, everything that has a middle has it on the fold
    for (const k of ['r0', 'r1']) this[k] = G.target({ w, h, ifmt: 'RGBA16F', wrap: 'MIRRORED_REPEAT' });
    this.rdSeed = 2; this.dyeWarm = 0; this.bubbles = new Bubbles(this.bubW, Math.round(this.bubW / s.aspect), s); this.bub = G.tex({ w: 1, h: 1, data: new Uint8Array(4) });
    this.centre();
  }
  // Whoever stands in the light (js/company.js) is one more real thing on this wall, for every scene that reads it
  joined() { const C = this.company, G = this.gl; if (!C?.tex || C.S !== this.surface || C.k < .01 || !C.busy) return this.alone(); const o = this.empty ||= this.surf; if (this.full?.w !== o.w || this.full.h !== o.h) { G.free(this.full); this.full = G.target({ w: o.w, h: o.h, ifmt: 'RGBA16F' }); } G.draw(this.P.with ||= G.prog(WITH), this.full, o.w, o.h, { uSurf: o, uMen: C.tex, uTx: [1 / o.w, 1 / o.h], uK: C.k }); this.surf = this.full; }
  alone() { if (this.empty) this.surf = this.empty; this.empty = null; this.gl.free(this.full); this.full = null; }
  // the same surface, with its map to the projector pulled along (js/pin.js)
  rewarp() { const S = this.surface, G = this.gl; G.free(this.warp); this.warp = G.tex({ w: S.gw, h: S.gh, ifmt: 'RGBA32F', data: S.warp, filter: 'NEAREST' }); }
  // the lie of the wall (js/lay.js), worked out when a scene first asks for it
  lie() {
    const s = this.surface, L = this.lying; if (L?.s === s && L.m === s.mask) return L.U; const G = this.gl, T = (A, d) => G.tex({ w: A.w, h: A.h, ifmt: 'RGBA32F', data: d, filter: 'NEAREST' }); this.flat(); const A = new Lay(s);
    const U = { uLayA: T(A, A.near), uLayB: T(A, A.edge), uLayC: T(A, A.cell), uLayD: G.tex({ w: A.w, h: A.h, ifmt: 'RGBA16F', data: A.soft }), uLayS: [A.w, A.h] }; this.lying = { s, m: s.mask, A, U }; return U;
  }
  flat() { if (this.lying) for (const k of ['uLayA', 'uLayB', 'uLayC', 'uLayD']) this.gl.free(this.lying.U[k]); this.lying = null; }
  // the last eight beats: how long ago, how hard, and the shape the sound had. Where the music has none, one comes by itself now and then
  beat(dt, M) {
    const B = this.beats, W = this.waveB; for (let i = 0; i < 8; i++) { B[i * 4] += dt; if (B[i * 4] > 7) B[i * 4 + 1] = 0; } this.clock += dt; const gap = this.clock - (this.lastBeat ?? -9), hit = M.hits !== this.hitN && this.hitN !== undefined; this.hitN = M.hits;
    if ((hit && gap > .16) || gap > 3.4) { this.lastBeat = this.clock; B.copyWithin(4, 0, 28); W.copyWithin(512, 256, 256 * 8); W.copyWithin(256, 0, 256); B[0] = 0; B[1] = (hit ? Math.min(1, .25 + .85 * M.kick) : .35) * Math.min(1.2, this.s.react + .15); B[2] = B[3] = 0; }
  }
  // skin: the wall's own color, with what is to be lit in its fourth channel, so that the picture has one less to read
  maskTex(s) { const G = this.gl, f = s.fine || s, w = f.mw, h = f.mh, m = s.fine ? crisp(s, s.mask) : s.mask, d = Uint8Array.from(f.tint || f.photo); for (let j = 0; j < w * h; j++) d[j * 4 + 3] = m[j]; G.free(this.mask); G.free(this.skin); this.mask = G.tex({ w, h, ifmt: 'R8', data: m }); this.skin = G.tex({ w, h, data: d }); }
  setMask(mask) {
    const s = this.surface; s.mask = mask; this.maskTex(s); this.centre(); this.bubbles.reset(); this.figs?.remap();
  }
  // Whatever has its place in the picture, a moon, a number, a row of beams, is put on the walls, where there are any to speak of: a ceiling and a floor have a light of their own, and would hide it
  onWalls() { const { wall, room, mask } = this.surface; if (!wall || !room?.kind?.some(k => k !== 'wall')) return null; const is = room.kind.map(k => k === 'wall'); let n = 0, all = 0; for (let j = 0; j < mask.length; j += 3) if (mask[j] > 127) { all++; if (is[wall[j]]) n++; } return n > all * .35 ? j => is[wall[j]] : null; }
  centre() {
    const { mask, mw, mh } = this.surface, on = this.on_ = this.onWalls(); let x = 0, y = 0, n = 0;
    for (let j = 0; j < mask.length; j += 3) if (mask[j] > 127 && (!on || on(j))) { x += j % mw; y += (j / mw) | 0; n++; }
    this.cen = n ? [(x / n / mw - .5) * this.asp, y / n / mh - .5] : [0, 0]; this.routes();
  }
  // where wisps can run: the upright pieces that stand out most, and the bounds of the lit area
  routes() {
    const on = this.on_, { mask, mw, mh, surf } = this.surface, col = new Float32Array(mw), top = new Float32Array(mw).fill(mh), bot = new Float32Array(mw); let x0 = mw, x1 = 0, y0 = mh, y1 = 0;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const j = y * mw + x; if (mask[j] < 128 || on && !on(j)) continue; col[x] += .3 + Math.max(0, surf[j * 4]) + surf[j * 4 + 1] * .6; top[x] = Math.min(top[x], y); bot[x] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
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
  snap() { this.pal = null; this.inn.fill(0); this.begin(); for (const i of this.order) { this.inn[i] = 1; this.lay[i] = this.s.layers[i]; } this.figOn = 1; }
  // swift: for so many seconds everything comes and goes at once, because something has just dropped
  fade(dt) {
    const L = this.s.layers, q = this.swift > 0; if (q) this.swift -= dt;
    for (let i = 0; i < LAYERS; i++) { const on = L[i] > 0 && this.has(i); this.inn[i] = Math.max(0, Math.min(1, this.inn[i] + (on ? dt / (q ? .55 : 5) : -dt / (q ? .8 : 3.5)))); if (on) this.lay[i] += (L[i] - this.lay[i]) * Math.min(1, dt * 5); }
  }
  // drift: the layer that has been up longest gives way to another of its kind
  wander() {
    const old = this.order[0]; if (old === undefined) return; const shelf = (SHELVES.find(q => q[2].includes(old)) || SHELVES[0])[2], pick = shelf.filter(i => ![6, 14, 18].includes(i) && !(this.s.layers[i] > 0)); if (!pick.length) return;   // another one from the same shelf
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
    const g = this.gl.g; g.bindTexture(g.TEXTURE_2D, this.waveT.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 256, 9, g.RED, g.UNSIGNED_BYTE, B);
  }
  // The five colors there are now, on their way to the ones that are wanted: a palette, or, while music chooses them, the colors of its key (tint). The washes take their time, the accents go with the chord
  paint(dt) {
    const name = this.style && PALETTES[this.style] ? this.style : PALETTES[this.s.palette] ? this.s.palette : 'Night chapel', C = PALETTES[name], how = this.tint || this.guest || this.mode === 'sky' ? '' : INK[name] || ''; if (how) { const V = C.map(hex).map(c => c.map(v => v / Math.max(...c, .01))), warm = c => c[0] + .25 * c[1] - 1.1 * c[2], [a, b] = [V[1], V[3]]; this.ink = { how: { one: 1, two: 2, spot: 3 }[how], C: new Float32Array(how === 'two' && warm(a) > warm(b) ? [...b, ...a, ...V[2]] : [...a, ...b, ...V[2]]) }; } this.inkK = (this.inkK || 0) + ((how ? 1 : 0) - (this.inkK || 0)) * (1 - Math.exp(-dt * 5));
    const want = this.tint || ((this.pots ||= {})[name + C.join('')] ||= new Float32Array(C.flatMap(hex))), P = this.pal ||= Float32Array.from(want); for (let i = 0; i < 15; i++) P[i] += (want[i] - P[i]) * (1 - Math.exp(-dt * (this.tint ? i < 6 ? .9 : 2.2 : 3.5))); return P; }
  uses(i) { return this.inn[i] > 0 && this.has(i); }
  // A layer comes in once its programs are there. Making them takes Windows a second or two the first time, and meanwhile everything else goes on. (patient: false, and it waits for them on the spot)
  has(i) { if (this.fit.has(i)) return true; if (this.patient && !this.gl.ready(NEEDS(i))) return false; this.fit.add(i); return true; }
  // the others, while there is time
  prepare() { if (this.prepared) return; this.prepared = true; this.gl.warm([...ORDER.filter(i => i !== 6).flatMap(NEEDS), ...Stage.early, ...Hand.early]); }
  // over: lights that lie on top of everything, wherever the projector reaches: the phones' laser dots. Never while the wall is being read
  tick(dt) { this.scene(dt = Math.min(dt, .05)); if (this.over && this.mode !== 'pattern') this.over.draw(this, dt); if (this.mode === 'play' && this.company?.on) this.company.shown(); }
  scene(dt) {
    if (this.mode === 'pattern') { if (this.pat.kind === 'aim') this.t += dt; this.drawPattern(); return; }
    if (this.mode === 'sky' && this.sky) { if (this.ear?.score?.arc) { this.music = this.ear.step(dt); this.sky.follow(this.s.follow ? this.music.arc : null, dt); } else this.sky.follow(null, dt); return this.sky.tick(dt); }
    const G = this.gl, s = this.s, S = this.surface, st = dt * s.speed * (this.pace ?? 1), C_ = this.company; this.t += st; if (C_) { C_.step(dt); if (C_.k > .01 && C_.busy) this.hand ||= new Hand(this); } this.joined();
    this.fade(dt);
    if (s.drift && !this.led && !this.guest && (this.hold += dt) > s.driftEvery) { this.hold = 0; this.wander(); }
    const pal = this.paint(dt), rel = s.relief * (s.flip ? -1 : 1), tx = [1 / this.sw, 1 / this.sh], sm = { uTx: tx, uT: this.t, uAsp: this.asp, uRelief: rel, uEdges: s.edges, uSurf: this.surf, uPal: pal, uWash: C_?.wash || 0 }, H = this.hand?.step(dt, sm) ? this.hand : null; const lay = Object.keys(RAW).some(i => this.uses(+i)) ? this.lie() : null; if (lay) Object.assign(sm, lay); sm.uBeat = this.beats; sm.uAud = this.aud; sm.uWaveT = this.waveT; sm.uStir = H ? H.v0 : this.none; sm.uStirK = H ? (H.wells.length ? .15 : .7) * s.stir : 0; const { uStir, uStirK } = sm;
    if (this.uses(0)) {
      const n = this.dyeWarm < 1 ? 60 : 1; this.dyeWarm = 1;
      for (let i = 0; i < n; i++) { if (n > 1) sm.uT = this.t - (n - i) * .12; G.draw(this.P.flow, this.d1, this.sw, this.sh, { ...sm, uPrev: this.d0, uDt: n > 1 ? .12 : st }); [this.d0, this.d1] = [this.d1, this.d0]; }
    }
    if (this.uses(4)) {
      if (this.rdSeed > 1) this.rdAge = 0; const n = (this.rdAge += 1) < 90 ? 36 : Math.round(7 * Math.min(2, Math.max(.3, s.speed)));
      for (let i = 0; i < n; i++) { let seed = 0; if (this.rdSeed > 1) seed = this.rdSeed; else if (i === 0 && Math.random() < .004) seed = Math.random() * .9 + .05; G.draw(this.P.rd, this.r1, this.sw, this.sh, { ...sm, uPrev: this.r0, uSeed: seed }); this.rdSeed = 0; [this.r0, this.r1] = [this.r1, this.r0]; }
    }
    if (this.uses(5)) { const B = this.bubbles, A = this.lying.A; if (B.lie !== A) { B.lie = A; B.from = A.cells.filter(c => c.R > .02).sort((a, b) => b.a - a.a).slice(0, 9).map(c => [(c.x / this.asp + .5) * B.c.width, (c.y + .5) * B.c.height]); } this.bubbles.step(st); G.image(this.bub, this.bubbles.c); this.bub.w = 2; }
    if (this.uses(17)) { const P = this.pack?.L === this.lying.A ? this.pack : (this.pack = new Packing(this.lying.A, S.mask, 1 + Math.floor(Math.random() * 1e6))); if (this.music.arc?.open > .8 && P.full && P.t - P.born > 12) P.again(); P.step(st); if (P.fresh) { P.fresh = false; const g = G.g, A = this.lying.A; if (this.packT?.w !== A.w || this.packT.h !== A.h) { G.free(this.packT); this.packT = G.tex({ w: A.w, h: A.h, ifmt: 'RGBA32F', data: P.data, filter: 'NEAREST' }); } else { g.bindTexture(g.TEXTURE_2D, this.packT.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, A.w, A.h, g.RGBA, g.FLOAT, P.data); } } }
    if (this.uses(7)) {
      this.vespers(st); const W = this.wisps;
      G.draw(this.P.tr, this.t1, this.sw, this.sh, { uStir, uStirK, uPrev: this.t0, uTx: tx, uT: this.t, uDt: st, uAsp: this.asp, uSeg: new Float32Array(W.flatMap(w => [w.px, w.py, w.x, w.y])), uAmt: W.map(w => w.a) }); [this.t0, this.t1] = [this.t1, this.t0];
    }
    this.music = this.ear?.step(dt) || this.music; const M = this.music; let W6 = [], swell = -1, grow = []; this.beat(dt, M);
    if (lay) this.hear(dt);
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
    let cloudy = false; if (this.dawn) cloudy = this.daybreak(sm, cloudy); this.far = this.guest ? null : this.beyond(); this.after_(dt); if (this.guest || SHOWS.some(i => this.uses(i)) || this.far || this.wakeK > .01) cloudy = this.show(dt, st, sm, M, cloudy); else if (this.stage) this.stage = this.stage.close();
    const { width: w, height: h } = this.canvas, U = {
      uRes: [w, h], uGrid: [S.gw, S.gh], uCen: this.cen, uNudge: [-s.nudgeX, -s.nudgeY], uTx: [1 / S.mw, 1 / S.mh], uWarp: this.warp, uSharp: S.sharp || 0, uSurf: this.surf, uTint: this.skin, ...(H ? H.uniforms() : { uHand: this.none, uHandOn: 0, uMenK: 0 }), uWash: C_?.wash || 0, uSoft: this.softness(), uBend: fsum ? [...BUILDS].reduce((a, i) => a + (on[i] || 0), 0) / fsum * .62 + .38 : .38,
      uDye: this.d0, uRd: this.r0, uBub: this.bub, uVid: this.guest ? this.stage.c : cloudy ? this.cl : this.vid, uPic: cloudy ? 1 : 0, uLay: this.lay, uIn: this.inn, uCr: this.crMix || 0, uFigOn: this.figOn, uT: this.t, uAsp: this.asp, uScale: s.scale, uRelief: rel, uPal: pal,
      uBright: s.brightness * (M.arc && s.follow ? breath(M.arc) : 1), uGamma: s.gamma, uInk: this.ink?.C || NOINK, uInkHow: this.ink?.how || 1, uInkK: this.inkK || 0, uComp: s.comp, uZoom: s.zoom, uFeather: s.feather, uOut: s.outside, uVidAsp: this.vidAsp, uIdent: this.ident ? 1 : 0, uAcc: this.acc, uTrail: this.t0, uWisp: new Float32Array(this.wisps.flatMap(w => [w.x, w.y, w.a, 0])), uPh: this.phase || [0, 0, 0, 0], uHush: s.hush, uStars: s.stars, uGlow: s.glow, uHub: this.hub, uAud: this.aud, uBeat: this.beats, uWaveT: this.waveT, uPack: this.packT || this.none, uPackT: this.pack ? this.pack.t - this.pack.born : 0, ...(lay || {}),
      uGeo: this.geo, uGs: [this.geo.w, this.geo.h], uGrow: new Float32Array(grow.length ? grow : 8), uKick: M.kick, uFig: this.fig, uSmoke: this.s0, uAura: this.a0, uCams: this.cams, uCamOn: this.camK, uReveal: s.reveal, uSwell: swell, uWave: new Float32Array(Array.from({ length: 6 }, (_, i) => W6[i] ? [(W6[i].x / S.mw - .5) * this.asp, W6[i].y / S.mh - .5, W6[i].a, W6[i].hue] : [0, 0, 0, 0]).flat()), uWamp: Array.from({ length: 6 }, (_, i) => W6[i] ? W6[i].amp : 0),
    };
    // the washes and the fractals first, each on top of the others
    const L = Object.keys(RAW).map(Number).filter(i => this.lay[i] * this.inn[i] >= .001 && !(i === 6 && cloudy) && this.has(i)); U.uSumOn = L.length ? 1 : 0; U.uSum = this.none;
    if (L.length) { if (this.sum?.w !== w || this.sum.h !== h) { G.free(this.sum); this.sum = G.target({ w, h, ifmt: 'RGBA16F', filter: 'NEAREST' }); } const g = G.g; U.uSum = this.none; L.forEach((i, k) => { if (k === 1) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); } G.draw(this.P['light' + i] ||= G.prog(LIGHT[i]), this.sum, w, h, U); }); if (this.stage?.B?.mirrors) { const a = 480, b = Math.round(480 / this.asp), V = { ...U, uRes: [a, b], uIdent: 1, uZoom: 1, uNudge: [0, 0], uHandOn: 0 }; if (this.low?.h !== b) { G.free(this.low); this.low = G.target({ w: a, h: b, ifmt: 'RGBA16F' }); } g.disable(g.BLEND); L.forEach((i, k) => { if (k === 1) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); } G.draw(this.P['light' + i], this.low, a, b, V); }); } g.disable(g.BLEND); U.uSum = this.sum; } else { if (this.sum) { G.free(this.sum); this.sum = null; } if (this.low) { G.free(this.low); this.low = null; } }
    G.draw(this.P.fin, null, w, h, U);
  }
  // The light of Ascent, laid over the clouds if there are any
  daybreak(sm, over) {
    const G = this.gl, g = G.g, s = this.s, S = this.surface, D = this.dawn; this.pane(); if (this.inkT?.w !== D.w || this.inkT?.h !== D.h) { G.free(this.inkT); this.inkT = G.tex({ w: D.w, h: D.h, data: D.bytes }); } else { g.bindTexture(g.TEXTURE_2D, this.inkT.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, D.w, D.h, g.RGBA, g.UNSIGNED_BYTE, D.bytes); }
    this.wipe(); g.colorMask(true, true, true, false);
    G.draw(this.P.dawn ||= G.prog(DAY), this.cl, this.cl.w, this.cl.h, { ...D.uniforms(), uSurf: this.surf, uField: this.inkT, uVid: this.vid, uTx: [1 / this.cl.w, 1 / this.cl.h], uSt: [1 / S.mw, 1 / S.mh], uHub: this.hub, uT: this.t, uAsp: this.asp, uRelief: sm.uRelief, uPal: sm.uPal, uHush: s.hush, uReveal: s.reveal, uK: this.lay[ASCENT], uIn: this.inn[ASCENT], uKv: !over && this.uses(6) ? this.lay[6] * this.inn[6] : 0, uVidAsp: this.vidAsp });
    g.colorMask(true, true, true, true); return true;
  }
  // the big scenes, laid over whatever is already there
  show(dt, st, sm, M, over) { if (this.guest) { (this.stage ||= new Stage(this)).frame(dt, st, sm, M, [[this.guest, 1, 1]], null); return true; } this.pane(); if (!over) this.wipe(); if (!sm.uLayA) this.hear(dt); (this.stage ||= new Stage(this)).frame(dt, st, sm, M, [...SHOWS.filter(i => this.uses(i)).map(i => [SHOW[i - 26].kind, this.lay[i], this.inn[i]]), ...(this.wakeK > .01 ? [[SHOW[this.wakeI - 26].kind, .95, this.wakeK]] : [])], this.cl, over ? undefined : this.uses(6) ? this.lay[6] * this.inn[6] : 0); if (this.far) { const S = this.stage; (S.B ||= new Beyond(S)).frame(dt, st, M, S.U, this.far, this.cl); } return true; }
  // what people leave behind, on top of whatever is on: s.leave names one of the trails (js/show/trails.js)
  after_(dt) { const C = this.company, i = this.s.leave ? SCENES.findIndex(q => q.id === this.s.leave) : -1, want = C?.on && C.busy && i >= 26 && !this.uses(i) && (this.wakeI === i || !(this.wakeK > .01)) && this.has(i); if (want) this.wakeI = i; this.wakeK = Math.max(0, Math.min(1, (this.wakeK || 0) + (want ? dt : -dt * .6))); }
  // how far what is showing lets itself be carried off by a hand: a class in js/show that is held fast somewhere says so with `static soft`
  softness() { let a = 0, b = 0; this.lay.forEach((v, i) => { const w = v * this.inn[i]; if (w > .001) { b += w; a += w * (SHOW[i - 26]?.kind.soft ?? 1); } }); return b ? a / b : 1; }
  // hand the whole wall to somebody else: a class like those in js/show, which is told of every frame and draws it. Nothing takes it back
  host(guest) { if (this.stage) this.stage = this.stage.close(); this.guest = guest; if (guest) this.mode = 'play'; }
  // let everything loose, wherever it has got to
  go(x, y, size) { this.stage?.go(x, y, size); }
  wipe() { const g = this.gl.g; g.bindFramebuffer(g.FRAMEBUFFER, this.cl.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
  // What goes with the scene that leads (GOES). Where it could be one thing or another it is drawn by lot, and drawn again when something has broken open, though not all the time
  goes(side) {
    let top = -1, m = 0; for (const i of this.order) { const v = this.s.layers[i] || 0; if (v > 0 && v >= m && this.has(i)) { m = v; top = i; } } const G = GOES[SCENES[top]?.id], L = this.lot ||= { top: -1, at: 0 }; if (!G) return ''; const ago = this.stage?.ago ?? 99;
    if (L.top !== top || (ago < L.ago - 1 && this.t - L.at > 70)) { L.top = top; L.at = this.t; const pick = (q, was) => { const o = q.length > 1 && was !== undefined ? q.filter(v => v !== was) : q; return Math.random() < .62 ? q[0] : o[Math.random() * o.length | 0]; }; const was = L.roof + L.ground; L.roof = pick(G.roof, L.roof); L.ground = pick(G.ground, L.ground); if (L.roof + L.ground !== was) setTimeout(() => this.onfar?.()); } L.ago = ago; return L[side];
  }
  // What the ceiling opens to and what the floor turns into, where the scan has them: what somebody chose, or what goes with whatever is on. Nothing at all where neither is there
  beyond() {
    const S = this.surface, has = this.sided?.S === S ? this.sided : (this.sided = { S, ...sides(S) }), one = side => { if (!has[side].length) return ''; const v = this.s[side] || 'auto'; return v === 'same' ? '' : v !== 'auto' ? v : this.goes(side); }; if (!has.roof.length && !has.ground.length) return null;
    const roof = one('roof'), ground = one('ground'), B = this.stage?.B; return roof || ground || B?.on.roof.length || B?.on.ground.length ? { roof, ground } : null;
  }
  pane() { if (this.cl) return; const G = this.gl, S = this.surface, w = Math.min(1280, Math.max(960, S.fine?.mw || S.mw)), h = Math.round(w / this.asp); this.cl = G.target({ w, h, ifmt: 'RGBA16F' }); }
  start(maxFps = 60) {
    const w = this.canvas.ownerDocument.defaultView; let last = performance.now(); this.running = true;
    const f = () => { if (!this.running) return; w.requestAnimationFrame(f); const n = performance.now(), d = n - last; if (d < 1000 / maxFps - 4) return; last = n; this.tick(d / 1000); this.after?.(); };
    w.requestAnimationFrame(f);
  }
  stop() { this.running = false; }
}

// places on the wall where something might strike: points along its strongest edges, left to right and top to bottom in 0..1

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
  constructor(w, h, s) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d'); this.s = s; this.lie = null; this.reset(); }
  // how much room there is at a point before the next real edge
  room(X, Y) { const A = this.lie; if (!A) return 99; const x = Math.min(A.w - 1, X / this.c.width * A.w | 0), y = Math.min(A.h - 1, Y / this.c.height * A.h | 0); return A.d[y * A.w + x] * this.c.height - 1.5; }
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
    this.debt += dt * (110 + this.list.length * .16);
    while (this.debt > 1) {
      this.debt--;
      for (let k = 0; k < 40; k++) {
        const a = Math.random() * 6.283, d = this.R * Math.sqrt(Math.random()), from = this.from?.length && Math.random() < .8 ? this.from[Math.random() * this.from.length | 0] : this.at, X = from[0] + Math.cos(a) * d, Y = from[1] + Math.sin(a) * d; if (!this.lit(X, Y)) continue;
        let r = Math.min(5 + Math.random() ** 2 * 17, this.room(X, Y)); if (r < 4) continue; for (const q of this.list) { const g = Math.hypot(q.X - X, q.Y - Y) - q.r - 1.5; if (g < r) { r = g; if (r < 4) break; } }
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
