// Felt and tape. A piano at night, seen from the inside. First there are only the strings, stretched between your real things, and one warm lamp, and the dust in it. Fine sand lies on your shelves, and hops a little when a note is struck.
// Then somebody starts a loop of tape. The eight notes are written on it and come round again, and the sand begins to stir: it climbs up the wall and lies down where the wall stands still, in lines that bend round everything you have. Every time the highest note goes up a step the figure gets finer, until the wall is covered with lace.
// All of it stops for one breath. Then the floor moves, all the sand jumps at once, and with every chord it finds another figure, large and golden, with light coming from behind your things. At the end the reel runs down, the sand falls back on your shelves, and there are the strings again.
import { ROOM } from './stage.js';
import { Reader } from './reader.js';
import { Sand, FINE } from './sand.js';
import { Wires } from './strung.js';
import { Tape } from './tape.js';
const { sin, cos, min, max, floor, exp } = Math, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;

// light from behind whatever stands in front, so that your things are dark with a golden rim, and the lamp itself on the bare wall
const REAR = ROOM + `uniform sampler2D uOpen,uSdf; uniform vec3 uG,uB; uniform vec4 uLp; uniform vec3 uHow; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } vec4 q=texture(uOpen,u); float d=texture(uSdf,u).r,lum=.4+.6*S.a,near=1.-q.b; vec3 c=uG*(1.-q.r)*(pow(near,3.2)*1.1+pow(near,1.4)*.10)*uHow.x*uHow.y+uG*(exp(-d*150.)*.55+exp(-d*34.)*.10)*uHow.x*(1.-.6*uHow.y);
  vec2 e=uLp.xy-p; float l=dot(e,e); c+=uG*exp(-l*5.5)*uLp.w*.16*(.6+.4*S.a); { int w=wallOf(u); vec3 f=facing(u,w,1.5),L=normalize(uA[w]*e.x+uC[w]*e.y+uN[w]*uLp.z); float a=max(0.,dot(f,L)-.30-uLp.z*.4),ed=smoothstep(.15,.9,S.g); c+=(uG*(a*a*.8*(.3+ed)+ed*.10)/(.5+l*2.2)+uB*ed*max(0.,dot(f,normalize(-uA[w]*e.x-uC[w]*e.y+uN[w]*.5))-.3)*.30)*uLp.w*uHow.z; } o=vec4(c*lum*uK,1); }`;
// from which figure to which. The great ones are large
const GREAT = [11.5, 14.5, 12.5, 17, 13.5, 16, 11, 18.5];

export class Felt {
  static soft = .15;
  static get early() { return [[REAR], ...Sand.early, ...Wires.early, ...Tape.early]; }
  constructor(s) {
    this.s = s; this.read = new Reader(s); this.sand = new Sand(s); this.wires = new Wires(s); this.tape = new Tape(s); this.t = 0; this.at = R() * 6.28; this.name = ''; this.seen = 9; this.ws = 1; this.idle = .4; this.wt = 0; this.rear = 0; this.dust = 1; this.lamp = .7; this.win = .3; this.lv = .3; this.step_ = 0; this.great = 0; this.since = 9; this.tint = 0; const F = this.sand.F; this.up = FINE.map((K, i) => F.ask('u' + i, K)); this.big = GREAT.map((K, i) => F.ask('g' + i, K)); this.tape.v = 0; this.tape.want = 0;
  }
  free() { this.sand.free(); this.wires.free(); this.tape.free(); } resize() { this.sand.resize(); }
  go(x, y, size = 1) { this.sand.jump(.5 + .8 * size, x, y); for (const w of this.wires.L) if (Math.abs(w.x - x) < .06 + .20 * size) this.wires.hit(w, .4 + .5 * R(), 1.2, true); }
  next(f, over) { this.sand.to(f, over); this.since = 0; }
  step(dt, real, M) {
    const A = this.read.read(real, M), n = A.name, part = A.part || 0, lv = M.level ?? .4, to = (k, v, r) => { this[k] += (v - this[k]) * min(1, real * r); }, C = this.C || this.tone([1, .5, .2, 1, .6, .3, 1, .9, .7, 1, .7, .4, .3, .4, .7]), { sand, wires, tape } = this, hub = this.s.e.hub; this.t += real; this.seen += real; this.since += real; to('lv', lv, 3); let turn = false, some = 0;
    if (A.due.some(e => e.by === 'pn' || e.k === 'eight' || e.k === 'reel' || e.k === 'pedal')) this.seen = 0; const own = this.seen < 6;
    for (const e of A.due) {
      const v = e.v ?? .5; if (e.k === 'eight') tape.write([C[2], C[1], C[1], C[1], C[1], C[0]][e.g], .30 + .75 * v, .085); else if (e.k === 'reel') tape.want = e.v; else if (e.k === 'pedal') wires.still(); else if (e.k === 'stop') { this.cut = 1; } else if (e.k === 'cue') { if (own && n === 'climb') { this.step_++; this.next(this.up[min(6, this.step_)], 1.6); } }
      else if (e.k === 'tone' || e.k === 'chord') { if (!own || n === 'arrive') turn = true; } else if (e.k === 'hit') { sand.jump(.10 + .55 * v, ...hub); if (v > .8) this.flash = max(this.flash || 0, v); } else if (e.k === 'snap') sand.jump(.05 * v, ...hub);
      else if (e.m && (e.by === 'pn' || !own && some++ < 4)) { const w = wires.of(clamp(e.m, 24, 96)); if (w) { wires.hit(w, clamp((e.k === 'arp' ? .34 : .46) + .62 * v), clamp(e.len || e.d || .6, .2, 6)); sand.hop(w.x, .20 + .55 * v, .10 + .10 * (1 - w.k)); } if (!own) tape.write(C[e.m % 3 | 0], .3 + .6 * v, .09); } else if (e.k === 'tune' || e.k === 'swell') sand.jump(.05, ...hub);
    }
    // ---- from part to part
    if (n !== this.name) { const was = this.name; this.name = n; if (n === 'stir') { this.step_ = 0; this.next(this.up[0], .1); } if (n === 'climb') this.next(this.up[min(6, this.step_ = was ? 0 : floor(A.k * 7))], .3); if (!was) tape.want = tape.v = { drift: 0, glow: .5 }[n] ?? 1; if (n === 'hold') this.next(this.up[7], 3.5); if (n === 'arrive') { this.cut = 0; if (was) { sand.jump(2.6, ...hub); this.flash = 1.4; } this.great = floor(R() * 8); this.next(this.big[this.great], .25); turn = false; } if (n === 'drift' || n === 'glow') this.cut = 0; if (!own) tape.want = { drift: .6, hold: 1.2, glow: .7 }[n] ?? 1; }
    if (turn && this.since > 1.2) { if (n === 'arrive') { this.great = (this.great + 1 + floor(R() * 2)) % 8; this.next(this.big[this.great], .30); sand.jump(.55, ...hub); this.tint = (this.tint + 1) % 3; } else if (!own && this.since > 5) this.next(this.up[clamp(floor(lv * 7 + R() * 2), 0, 7)], .5); }
    if (n === 'climb' && !own) { const c = clamp(floor(A.k * 7), 0, 6); if (c !== this.step_) { this.step_ = c; this.next(this.up[c], 1.6); } }
    const k = A.k, S = { drift: [1, .36, k > .93 ? (k - .93) * 6 : 0, 0, 1, .80, .22, 0], stir: [mix(1, .75, k), mix(.42, .26, k), clamp(k * 14), clamp((k - .30) * .75, 0, .5), 1, .72, .28, 0], climb: [.8, mix(.24, .08, k), mix(1, .72, k), mix(.52, 1, clamp(k * 2.2)), mix(.7, 0, k), mix(.70, 1.05, k), mix(.30, .55, k), 0], hold: [.7, .05, .9, 1, 0, mix(1.05, 1.5, k), mix(.55, .9, k), 0], arrive: [part === 1 ? .75 : .95, .10, part === 2 ? .34 : .20, 1, 0, part === 2 ? 1.2 : 1.6, .80, part === 2 ? .55 : 1], glow: [mix(.7, 1, k * 2), mix(.12, .36, clamp(k * 2)), clamp(1.25 - k * 2.5), own ? clamp(1 - (k - .10) * 4.2) : .5, clamp(k * 2.5), .80, .25, clamp(.5 - k * 2)] }[n]; ['ws', 'idle', 'wt'].forEach((q, i) => to(q, S[i], 1.6)); sand.want = S[3]; to('dust', S[4], .8); to('lamp', S[5], 1.6); to('win', S[6], 1.5); to('rear', S[7], n === 'arrive' ? 5 : 1.4);
    sand.loose = { drift: 0, stir: .30, climb: mix(.30, .16, k), hold: mix(.12, .60, k), arrive: .22, glow: .2 }[n]; sand.rate = n === 'arrive' ? 9 : n === 'hold' ? 6 : 5; { const w = n === 'arrive' ? 1.55 : 1; sand.thick += (w - sand.thick) * min(1, real * 2); } tape.fb = { drift: .4, stir: .42, climb: mix(.45, .74, k), hold: mix(.8, .95, k), arrive: .55, glow: .4 }[n]; tape.fade = { climb: mix(4, 11, k), hold: 16, arrive: 6 }[n] ?? 4; this.flash = (this.flash || 0) * exp(-real * 1.5); this.br = this.cut ? min(1, (this.br || 0) + real / 1.7) : 0; to('dark', this.cut ? 1 : 0, this.cut ? 22 : 40); if (this.dark === undefined || this.dark !== this.dark) this.dark = 0; sand.step(dt, real); wires.step(real); tape.step(real);
  }
  tone(P) { const C = [0, 1, 2, 3, 4].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), y = c => c[0] * .3 + c[1] * .6 + c[2] * .1, S = C.slice().sort((a, b) => y(b) - y(a)), up = (c, k = 0) => { const m = max(...c, .04); return c.map(v => mix(v / m, 1, k)); }, warm = c => c[0] - c[2]; const low = S.slice(3).sort((a, b) => warm(b) - warm(a)); return [up(S[0], .35), up(S[1], .10), up(S[2]), up(low[1]), up(low[0])]; }
  draw(U, c) {
    const { s } = this, { G } = s, C = this.C = this.tone(U.uPal), [W, A, B, D, E] = C, [x0, y0, x1, y1] = s.box, a = this.at + this.t * .035, lx = (x0 + x1) / 2 + cos(a) * (x1 - x0) * .36, ly = (y0 + y1) / 2 + sin(a) * (y1 - y0) * .34, on = 1 - this.dark * .97, V = { ...U, uK: U.uK * on }, T = [[A, B], [W.map((v, i) => mix(v, A[i], .45)), A], [A.map((v, i) => mix(v, B[i], .5)), W]][this.name === 'arrive' ? this.tint : 0], O = s.open, fl = this.flash || 0;
    s.add(); const bl = this.cut ? this.br * this.br * (3 - 2 * this.br) : 0; G.draw(s.prog('feltRear', REAR), c, c.w, c.h, { ...V, uK: U.uK * max(on, bl), uOpen: O.tex, uSdf: s.lines.W.tex, uG: A, uB: D, uLp: [lx, ly, .20, mix(this.lamp * .8, .95, bl)], uHow: [this.rear * (.27 + .16 * this.lv) + fl * .55, O.shut, 1] }); s.plain();
    this.sand.draw(V, c, [T[0], T[1], W, D], [lx, ly, .17, this.lamp * (.92 + .3 * this.lv + .5 * fl)], { amb: this.name === 'arrive' ? .46 : .09 + .05 * this.lv, wall: 0, dust: this.dust * .50, window: this.win });
    if (this.wt > .01) this.tape.draw({ ...V, uK: V.uK * this.wt }, c, [E.map(v => v * .085), W], { body: .8, spill: mix(1, .7, this.rear), wheels: .8 }); if (this.ws > .01) this.wires.draw(V, c, [B, A, W], [lx, ly, .2, .75], { idle: this.idle, k: this.ws, wash: .95, gain: mix(1, 1.7, clamp((this.idle - .15) * 5)) });
  }
}
