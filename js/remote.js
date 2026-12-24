// A phone in the hand is a laser pointer. There is one room at the relay for the whole of FlowScape: whoever scans its code has a point of light that goes where they aim, whatever is on the wall just then. In a game they may hold something else instead: a ship, or a flipper.
// The phone only says which way it points. What that means on the wall is worked out here, once for each phone, from two presses at two lights.
import { Host, newCode } from '../kessler/wire.js';
export const TINTS = ['#59ffb7', '#ff8033', '#8c9eff', '#ff66d9', '#ffe14d', '#4fd8ff', '#ff5a5a', '#c7ff5a'];
// what is on the wall, as the phone knows it, and the words it can say. Both lists are in join/index.html too
export const CTX = { none: 0, games: 1, sanguine: 2, exhibit: 3, stars: 4, kessler: 5, carom: 6, moths: 7, wanderers: 8, swing: 9, edit: 10, vines: 11, prism: 12, downhill: 13, lowtide: 14, echo: 15, fathom: 16 };
const OWN = new Set([5, 7, 8, 9, 11, 12, 13, 14, 15, 16]);   // games that hear from every phone by itself, instead of from whoever leads
export const WORDS = [null, 'centre', 'back', 'way', 'next', 'burst', 'leave', 'exhibit', 'play', 'stars', 'again', 'pause', 'last'];
const MARKS = [[.15, .22], [.85, .78], [.5, .5]], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.6);

// ---- from two presses at two lights to a laser. h1, h2: how the phone was held (join/aim.js); q1, q2: where the lights were, in heights of the picture, from its middle
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, arrow = (h, k) => h.slice(k, k + 3), rise = v => Math.asin(clamp(v[2], -1, 1)), round = v => Math.atan2(-v[0], v[1]);
// A wall: up is up, and it may be wider than it is tall for somebody who stands to one side. However it lies in the hand, it counts as aimed a little above level at the first light
const wall = (k, h1, h2, q1, q2) => { const a = arrow(h1, k), b = arrow(h2, k), r1 = round(a), r2 = round(b), mid = r2 + turn(r1 - r2) / 2, tip = rise(a) - .105, X = r => Math.tan(turn(mid - r)), Y = (e, r) => Math.tan(e - tip) / Math.cos(turn(mid - r)), dx = X(r2) - X(r1), dy = Y(rise(b), r2) - Y(rise(a), r1); if (!(dx > .045) || !(dy < -.025)) return null; const gx = (q2[0] - q1[0]) / dx, gy = (q2[1] - q1[1]) / dy, r = gx / -gy; return r < .33 || r > 3 ? null : { k, mid, tip, gx, gy, x: q1[0] - gx * X(r1), y: q1[1] - gy * Y(rise(a), r1) }; };
// A ceiling has no up. The picture may lie any way round, and two lights say which
const frame = c => { const r = norm(Math.abs(c[2]) > .9 ? [c[2], 0, -c[0]] : [c[1], -c[0], 0]); return [r, [r[1] * c[2] - r[2] * c[1], r[2] * c[0] - r[0] * c[2], r[0] * c[1] - r[1] * c[0]]]; }, flat = (c, v) => { const [r, u] = frame(c), w = dot(v, c); return w < .15 ? null : [dot(v, r) / w, -dot(v, u) / w]; };
const roof = (k, h1, h2, q1, q2) => { const a = arrow(h1, k), b = arrow(h2, k), c = norm(a.map((v, i) => v + b[i])), z1 = flat(c, a), z2 = flat(c, b); if (!z1 || !z2) return null; const dx = z2[0] - z1[0], dy = z2[1] - z1[1], l = dx * dx + dy * dy, X = q2[0] - q1[0], Y = q2[1] - q1[1]; if (l < .007) return null; const m = (X * dx + Y * dy) / l, n = (Y * dx - X * dy) / l; return { k, c, m, n, x: q1[0] - m * z1[0] + n * z1[1], y: q1[1] - n * z1[0] - m * z1[1] }; };
// overhead: the light is known to lie on a ceiling
export const fit = (h1, h2, q1, q2, overhead = false) => { const e = k => (rise(arrow(h1, k)) + rise(arrow(h2, k))) / 2, K = [0, 3], side = () => { for (const k of K.slice().sort((a, b) => Math.abs(e(a)) - Math.abs(e(b)))) if (Math.abs(e(k)) < 1) { const c = wall(k, h1, h2, q1, q2); if (c) return c; } return null; }, above = () => { for (const k of K.slice().sort((a, b) => e(b) - e(a))) if (e(k) > .6) { const c = roof(k, h1, h2, q1, q2); if (c) return c; } return null; }; const c = above(), big = c ? Math.hypot(c.m, c.n) : 9, w = side(), r = w ? w.gx / -w.gy : 1, odd = w && (r > 1.8 || r < .55 || Math.min(w.gx, -w.gy) < .6 || Math.max(w.gx, -w.gy) > 6.5); return overhead ? big < 4.5 ? c : w || c : odd && big < 3 ? c : w || c; };   // a wall that would have to be oddly shaped is a ceiling
export const place = (c, h) => { const v = arrow(h, c.k); if (c.c) { const z = flat(c.c, v); return z ? [c.x + c.m * z[0] - c.n * z[1], c.y + c.n * z[0] + c.m * z[1]] : [9, 9]; } const f = turn(c.mid - round(v)); return Math.abs(f) > 1.3 ? [Math.sign(f) * 9, 9] : [c.x + c.gx * Math.tan(f), c.y + c.gy * Math.tan(clamp(rise(v) - c.tip, -1.3, 1.3)) / Math.cos(f)]; };

const DOT = `
uniform vec2 uRes; uniform vec4 uPt[10],uMark; uniform vec3 uCol; uniform float uK,uT,uPress,uGone; out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ring(float r,float R,float w){ float d=(r-R)/w; return exp(-d*d); }
void main(){ vec2 p=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes-.5)*vec2(uRes.x/uRes.y,1.); vec3 c=vec3(0); float a=0.,sp=.45+1.1*pow(hash(floor(p*uRes.y/2.2)+floor(uT*20.)*.37),2.);   // it glitters, as a laser does on a wall
  if(uK>.002){ float tail=0.; for(int i=1;i<10;i++){ vec4 A=uPt[i-1],B=uPt[i]; vec2 d=B.xy-A.xy; float h=clamp(dot(p-A.xy,d)/max(dot(d,d),1e-9),0.,1.),r=length(p-A.xy-d*h),f=mix(A.z,B.z,h),w=.0013+.0021*f; tail=max(tail,exp(-r*r/(w*w))*f*f); }
    float r=length(p-uPt[0].xy),R=.0054*(1.+.40*uPress),core=exp(-r*r/(R*R)),halo=.00017/(r*r+.00027)*smoothstep(.11,.0,r);
    c+=uK*(uCol*tail*.62+mix(uCol,vec3(1.),.82)*core*1.6+uCol*halo*sp*(1.+.5*uPress)); a+=uK*.66*exp(-r*r/(.0165*.0165));
    c+=uK*mix(uCol,vec3(1.),.35)*ring(r,mix(.034,.0165,uPress),.0016)*uPress*.85; if(uGone<1.) c+=uK*uCol*ring(r,.0165+.060*uGone,.0018+.003*uGone)*(1.-uGone)*(1.-uGone)*.8; }
  if(uMark.z>.002){ vec2 q=p-uMark.xy; float r=length(q),th=atan(q.y,q.x),t=fract(uT*.62),e=1.-(1.-t)*(1.-t),n=abs(fract(th/6.2832*4.+.5)-.5)*1.5708*r; vec3 m=mix(uCol,vec3(1.),.25)*(ring(r,.050,.0021)*1.15+ring(r,.027,.0014)*.6+ring(r,mix(.19,.050,e),.0018+.0040*(1.-t))*t*.75+smoothstep(.0022,.0008,n)*step(.057,r)*step(r,.077)*.9);
    m+=vec3(1.)*exp(-r*r/(.0058*.0058))*1.5+uCol*.00012/(r*r+.0004); c+=m*uMark.z+vec3(1.)*ring(r,.05+.16*uMark.w,.006)*uMark.z*step(.001,uMark.w)*(1.-uMark.w); a+=uMark.z*.72*smoothstep(.098,.060,r); }
  o=vec4(min(c,vec3(1.)),clamp(a,0.,.9)); }`;

export class Remote {
  // o: { scene() → { ctx, key, asp, name, overhead, lands(x, y) }, point(what, x, y, how), word(what, user), board: what a phone can change (js/board.js), changed(), code: { get, set }, kept: { get, set } }. key: what the light falls on, since a wall and a laptop are aimed at differently
  constructor(o) { this.o = o; this.U = new Map(); this.cals = new Map(o.kept?.get() || []); this.game = null; this.host = null; this.lead = null; this.down = null; this.t = 0; this.c = { ctx: 0, key: '', asp: 16 / 9 }; this.progs = new WeakMap(); this.last = performance.now(); }

  save() { this.o.kept?.set([...this.cals].slice(-8)); }   // so that a reload of this page is not a new beginning for the phones

  // ---- the room
  open() { if (this.host) return; this.code = this.o.code.get() || newCode(); this.o.code.set(this.code); this.join(); const f = () => { if (!this.host) return; requestAnimationFrame(f); if (performance.now() - this.last > 45) this.step(); }; requestAnimationFrame(f); }   // while some wall is being drawn, that drives it. When none is, this does
  join() {
    this.host = new Host(this.code, {
      state: () => this.o.changed(), taken: () => { this.host.close(); this.code = newCode(); this.join(); this.o.changed(); },   // another window of FlowScape was here first
      phone: id => { let n = 0; while ([...this.U.values()].some(u => u.n === n)) n++; if (n >= TINTS.length) return -1; this.U.set(id, { id, n, seat: -1, bits: 0, seen: performance.now(), x: .5, y: .5, tx: .5, ty: .5, k: 0, press: 0, gone: 1, tail: [], step: 0, mark: 0, flash: 0, moved: 0, kind: '', path: [] }); this.o.changed(); return n; },
      met: id => this.tell(this.U.get(id)), gone: id => { const u = this.U.get(id); if (!u) return; this.letGo(u); this.U.delete(id); if (this.lead === u) { this.lead = null; this.o.point('out'); } this.game?.gone?.(id); this.o.changed(); },
      eye: (id, ch) => this.o.saw?.(id, ch), sticks: (id, c) => { const u = this.U.get(id); if (!u) return; u.seen = performance.now(); u.kind = 'thumbs'; this.game?.sticks?.(id, c); }, aim: (id, a) => this.aim(this.U.get(id), a), word: (id, w) => { this.word(this.U.get(id), WORDS[w]); this.news(); }, look: (id, s, v, open) => this.shows(this.U.get(id), s, v, open), set: (id, key, v, w) => { const u = this.U.get(id); if (u) u.seen = performance.now(); if (OWN.has(this.c.ctx) && this.game?.cmd) return this.game.cmd(id, key, v, w); if (this.o.board?.set(key, v, w)) this.news(); },
    });
  }
  close() { this.host?.close(); this.host = null; this.U.clear(); this.lead = this.down = null; }
  // another code, and whoever had the old one is out
  renew() { this.host?.close(); this.U.clear(); this.lead = this.down = null; this.code = newCode(); this.o.code.set(this.code); this.join(); this.o.changed(); }
  get state() { return this.host?.state || 'off'; } get count() { return this.U.size; } get aiming() { return [...this.U.values()].some(u => u.step && u.kind === 'ray'); }
  say(id, m) { this.host?.say(id, m); }
  get url() { return this.code ? new URL('join/', document.baseURI).href.replace(/^http:\/\/localhost[^/]*\//, 'https://linglab.org/flowscape/') + '#' + this.code : ''; }
  // the code as a picture: one byte a square, light round it
  // tail: a word after the code that says what the phone is wanted for
  async qr(tail = '') { const u = this.url + tail; if (this.squares?.of === u) return this.squares; const { default: make } = await import('../kessler/vendor/qrcode.js'), q = make(0, 'M'); q.addData(u); q.make(); const n = q.getModuleCount(), c = document.createElement('canvas'), m = 3, x = c.getContext('2d'); c.width = c.height = n + m * 2; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect(b + m, a + m, 1, 1); return this.squares = { of: u, c }; }

  // what the phone should know: whose light it is, what is on the wall, how far the setting up has got (-1: nothing heard yet), and whatever the game adds
  tell(u, more) { const b = this.o.board; if (u) this.say(u.id, { ...(b ? { bs: b.s, bv: b.v } : {}), n: u.n, ctx: this.c.ctx, cal: u.step || (u.held === undefined ? -1 : 0), miss: u.miss ? 1 : 0, seat: u.seat, eye: this.o.wants?.() ? 1 : 0, name: this.c.name || '', ...this.game?.tell?.(u), ...more }); }
  // What can be changed from the phone, and how it stands. Everybody hears of a new list; how things stand goes to those who have it in front of them. What gets lost they ask for again, saying what they have
  news() { const b = this.o.board, n = b?.look(); if (n) for (const u of this.U.values()) if (n > 1 || u.kind === 'sheet') this.hand(u, n > 1); }
  hand(u, all) { const t = performance.now(), slow = !this.host?.P.get(u.id)?.live; if (slow && t - (u.fed || 0) < 260) return; u.fed = t; this.host?.show(u.id, { ...this.o.board.tell(all), c: this.c.ctx }); }
  shows(u, s, v, open) { if (!u) return; u.seen = performance.now(); if (open) { if (u.kind !== 'sheet') { this.letGo(u); u.kind = 'sheet'; } } else if (u.kind === 'sheet') u.kind = ''; const b = this.o.board; if (!b) return; if (s !== b.s) this.hand(u, true); else if (open && v !== b.v) this.hand(u, false); }
  word(u, w) {
    if (!u || !w) return; u.seen = performance.now(); if (w === 'again') { this.letGo(u); const m = this.cals.get(u.token); if (m) delete m[this.c.key]; u.miss = 0; u.step = 0; this.save(); return; }
    if (w === 'centre') { const c = this.cals.get(u.token)?.[this.c.key]; if (c && u.held) { const q = place(c, u.held); if (Math.abs(q[0]) < 8) { c.x -= q[0]; c.y -= q[1]; u.tx = u.ty = .5; u.gone = 0; this.save(); } } return; } this.o.word(w, u);
  }

  // ---- where it points
  aim(u, a) {
    if (!u) return; const c = this.c, t = performance.now(), was = u.bits; u.seen = t; if (OWN.has(c.ctx) && this.game?.raw?.(u.id, a)) { u.kind = a.held ? 'ray' : 'finger'; u.held = a.held ?? u.held ?? null; u.bits = a.bits; u.step = 0; u.moved = 0; return; } if (u.token !== a.token) { u.token = a.token; u.step = 0; } u.bits = a.bits; u.kind = a.held ? 'ray' : 'finger'; u.held = a.held; if (!c.ctx || c.ctx === CTX.carom) return; const press = a.bits & 1 && !(was & 1), lift = was & 1 && !(a.bits & 1);
    if (a.held) {
      if (a.bits & 4 && u.step !== 3) { this.letGo(u); u.stale = new Set(Object.keys(this.cals.get(u.token) || {})); if (u.step === 2) { u.step = 1; this.tell(u); } }   // it was away, and counts its turns from somewhere new: once more at the middle
      const k = this.cals.get(u.token)?.[c.key]; if (u.step || !k || u.stale?.has(c.key)) { if (!u.step) { u.step = k && !k.c ? 3 : 1; this.tell(u); } if (press && a.bits & 8) this.mark(u); return; }
      const q = place(k, u.held); u.tx = q[0] / c.asp + .5; u.ty = q[1] + .5;
    } else { u.step = 0; [u.tx, u.ty] = a.at; }
    if (Math.abs(u.tx - (u.mx ?? 9)) + Math.abs(u.ty - (u.my ?? 9)) > .006 || press) { u.mx = u.tx; u.my = u.ty; u.moved = t; }
    if (OWN.has(c.ctx)) return; if (press && (!this.down || this.down === u) && this.near(u)) { if (this.lead && this.lead !== u) this.o.point('out'); this.lead = this.down = u; u.path = []; this.at(u); this.o.point('down', u.x, u.y, this.how(u)); } if (this.down === u && !press) u.path.push([u.tx, u.ty]); if (lift && this.down === u) { this.flow(u, .001); this.at(u); this.o.point('move', u.x, u.y, this.how(u)); this.down = null; this.o.point('up', u.x, u.y, this.how(u)); u.gone = 0; }
  }
  // While it draws, every place it has been counts, however seldom the wall is drawn. dt: how long they took
  flow(u, dt) { const P = u.path.splice(0), f = 1 - Math.exp(-dt / Math.max(1, P.length) / .013); for (const [x, y] of P) { u.x += (clamp(x) - u.x) * f; u.y += (clamp(y) - u.y) * f; this.o.point('move', u.x, u.y, this.how(u)); } return P.length; }
  how(u) { return { phone: true, n: u.n, buttons: this.down === u ? 1 : 0, id: 'phone' + u.n }; }
  near(u) { return Math.max(-u.tx, u.tx - 1, -u.ty, u.ty - 1) < (u.bits & 1 ? .5 : .06); }
  at(u) { u.x = clamp(u.tx); u.y = clamp(u.ty); }
  letGo(u) { if (u && this.down === u) { this.down = null; this.o.point('cancel', undefined, undefined, this.how(u)); } }
  // where the two lights hang: near opposite corners, and where the projector's light really lands on something
  marks() { const c = this.c, on = c.lands; if (this.hung?.for === on) return this.hung.L; const ok = (x, y) => [[0, 0], [.04, 0], [-.04, 0], [0, .06], [0, -.06]].every(([a, b]) => on(x + a, y + b)), L = MARKS.map(([x, y], i) => { if (on && i < 2) for (let t = 0; t < .62; t += .06) { const q = [x + (.5 - x) * t, y + (.5 - y) * t]; if (ok(...q)) return q; } return [x, y]; }); this.hung = { for: on, L }; return L; }
  // one light, then the other, and it knows
  mark(u) {
    const c = this.c, P = m => [(m[0] - .5) * c.asp, m[1] - .5]; u.flash = 1; if (u.step === 3) { const k = this.cals.get(u.token)[c.key]; k.mid = round(arrow(u.held, k.k)); k.x = k.y = 0; k.y = -place(k, u.held)[1]; u.stale.delete(c.key); this.save(); u.step = 0; u.tx = u.ty = .5; this.at(u); u.tail = []; u.moved = performance.now(); return this.tell(u); } if (u.step === 1) { u.first = u.held; u.step = 2; u.miss = 0; return this.tell(u); } const L = this.marks(), k = fit(u.first, u.held, P(L[0]), P(L[1]), c.overhead); if (!k) { u.step = 1; u.miss = 1; return this.tell(u); }
    const m = this.cals.get(u.token) || {}; m[c.key] = k; u.stale?.delete(c.key); this.cals.delete(u.token); this.cals.set(u.token, m); this.save(); u.step = 0; [u.tx, u.ty] = L[1]; this.at(u); u.tail = []; u.moved = performance.now(); this.tell(u); this.o.changed();
  }

  // ---- as time goes by. Whoever draws calls this, and nobody needs to be the only one
  step() {
    const t = performance.now(), dt = Math.min(.1, (t - this.last) / 1000); if (dt < .004) return; this.last = t; this.t += dt; this.host?.tick(); const c = this.o.scene(), old = this.c; this.c = c; if (c.ctx !== old.ctx || c.key !== old.key || c.name !== old.name) { if (c.ctx !== old.ctx || c.key !== old.key) for (const u of this.U.values()) { if (this.down === u) this.down = null; u.step = 0; u.seat = -1; } for (const u of this.U.values()) this.tell(u); }
    if ((this.tellT = (this.tellT || 0) + dt) > .3) { this.tellT = 0; this.news(); for (const u of this.U.values()) this.tell(u); }
    const aims = c.ctx && c.ctx !== CTX.carom, slow = u => !this.host?.P.get(u.id)?.live;
    for (const u of this.U.values()) {
      const live = t - u.seen < 1300, here = aims && live && !u.step && (u.kind === 'ray' || u.kind === 'finger') && this.near(u) && t - u.moved < 7000; if (!live && this.down === u) this.letGo(u); u.here = here; u.k += ((here ? 1 : 0) - u.k) * (1 - Math.exp(-dt * (here ? 16 : 6)));
      const f = 1 - Math.exp(-dt / (slow(u) ? .055 : .013)), X = clamp(u.tx), Y = clamp(u.ty); if (u.k < .06) { u.x = X; u.y = Y; u.tail = []; } else if (this.down === u && u.path.length > 1) this.flow(u, dt); else { u.x += (X - u.x) * f; u.y += (Y - u.y) * f; }
      u.press += ((u.bits & 1 && !u.step && here ? 1 : 0) - u.press) * (1 - Math.exp(-dt * 26)); u.gone = Math.min(1, u.gone + dt * 2.4); u.flash = Math.max(0, u.flash - dt * 2.2); u.mark += ((aims && live && u.step && u.kind === 'ray' ? 1 : 0) - u.mark) * (1 - Math.exp(-dt * 9)); u.tail.unshift([(u.x - .5) * c.asp, u.y - .5, t]); while (u.tail.length > 10 || (u.tail.length > 1 && t - u.tail.at(-1)[2] > 170)) u.tail.pop();
    }
    if (!aims) { if (this.lead) this.lead = null; return; } if (OWN.has(c.ctx)) { this.lead = null; for (const u of this.U.values()) if (u.kind !== 'thumbs' && !u.step) this.game?.aim?.(u.id, u.here ? [u.x, u.y] : null, u.bits); return; }
    // one hand at a time: whoever pressed last, or else whoever is there
    if (this.lead && !this.lead.here && this.down !== this.lead) { this.lead = null; this.o.point('out'); } this.lead ||= [...this.U.values()].find(u => u.here) || null; const L = this.lead; if (L && (Math.abs(L.x - (L.sx ?? 9)) + Math.abs(L.y - (L.sy ?? 9)) > .0007 || this.down === L)) { L.sx = L.x; L.sy = L.y; this.o.point('move', L.x, L.y, this.how(L)); }
  }

  // ---- the lights themselves, on top of whatever is there. e: an engine that has just drawn a wall
  draw(e, dt) { this.step(); if (this.c.key !== 'light') return; const G = e.gl, g = G.g, { width: W, height: H } = e.canvas, asp = W / H; let P = this.progs.get(e); for (const u of this.U.values()) {
    const L = this.look(u, asp); if (!L) continue; if (!P) this.progs.set(e, P = G.prog(DOT)); const m = .115, box = L.pts.map(p => [p[0], p[1]]), q = L.mark; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; if (L.k > .002) for (const [x, y] of box) { x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); y0 = Math.min(y0, y - m); y1 = Math.max(y1, y + m); } if (q[2] > .002) { x0 = Math.min(x0, q[0] - .24); x1 = Math.max(x1, q[0] + .24); y0 = Math.min(y0, q[1] - .24); y1 = Math.max(y1, q[1] + .24); }
    const X0 = clamp(Math.floor((x0 / asp + .5) * W), 0, W), X1 = clamp(Math.ceil((x1 / asp + .5) * W), 0, W), Y0 = clamp(Math.floor((.5 - y1) * H), 0, H), Y1 = clamp(Math.ceil((.5 - y0) * H), 0, H); if (X1 <= X0 || Y1 <= Y0) continue;
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enable(g.SCISSOR_TEST); g.scissor(X0, Y0, X1 - X0, Y1 - Y0); G.draw(P, null, W, H, { uRes: [W, H], uPt: new Float32Array(L.pts.flat()), uMark: q, uCol: L.rgb, uK: L.k, uT: this.t % 100, uPress: u.press, uGone: u.gone }); g.disable(g.SCISSOR_TEST); g.disable(g.BLEND);
  } }
  look(u, asp) { const c = this.c, k = c.ctx === CTX.moths || c.ctx === CTX.echo ? 0 : u.k * (c.ctx === CTX.exhibit ? .62 : 1); if (k < .004 && u.mark < .004) return null; const T = performance.now(), pts = u.tail.map(([x, y, t]) => [x, y, clamp(1 - (T - t) / 170), 0]); if (!pts.length) pts.push([0, 0, 0, 0]); while (pts.length < 10) pts.push([...pts.at(-1).slice(0, 2), 0, 0]); const s = u.step || u.lastStep || 1; if (u.step) u.lastStep = u.step; const m = this.marks()[s - 1]; return { k, pts, rgb: rgb(TINTS[(u.seat >= 0 ? u.seat : u.n) % 8]), hex: TINTS[(u.seat >= 0 ? u.seat : u.n) % 8], mark: [(m[0] - .5) * asp, m[1] - .5, u.mark, u.flash > 0 ? 1 - u.flash : 0] }; }
  // the same for a game that has this screen to itself: x is a canvas over it
  paint(x, W, H) {
    x.clearRect(0, 0, W, H); if (this.c.key !== 'screen') return; const asp = W / H, X = p => (p / asp + .5) * W, Y = p => (p + .5) * H; x.lineCap = 'round'; for (const u of this.U.values()) {
      const L = this.look(u, asp); if (!L) continue; const ring = (a, b, r, w, o, c = L.hex) => { if (o < .01) return; x.globalAlpha = Math.min(1, o); x.strokeStyle = c; x.lineWidth = w * H; x.beginPath(); x.arc(X(a), Y(b), r * H, 0, 7); x.stroke(); }, glow = (a, b, r, o, c = L.hex) => { const g = x.createRadialGradient(X(a), Y(b), 0, X(a), Y(b), r * H); g.addColorStop(0, c); g.addColorStop(.25, c + '66'); g.addColorStop(1, c + '00'); x.globalAlpha = o; x.fillStyle = g; x.beginPath(); x.arc(X(a), Y(b), r * H, 0, 7); x.fill(); };
      if (L.k > .004) { x.globalCompositeOperation = 'lighter'; for (let i = 1; i < 10; i++) { const [a, b, f] = L.pts[i - 1], [c, d] = L.pts[i]; if (a === c && b === d) continue; x.globalAlpha = f * f * L.k * .6; x.strokeStyle = L.hex; x.lineWidth = (.0026 + .0042 * f) * H; x.beginPath(); x.moveTo(X(a), Y(b)); x.lineTo(X(c), Y(d)); x.stroke(); } const [a, b] = L.pts[0]; glow(a, b, .045, .8 * L.k); x.globalCompositeOperation = 'source-over'; x.globalAlpha = L.k; x.fillStyle = '#fff'; x.beginPath(); x.arc(X(a), Y(b), (.0052 + .002 * u.press) * H, 0, 7); x.fill(); ring(a, b, .034 - .0175 * u.press, .003, u.press * .9 * L.k); if (u.gone < 1) ring(a, b, .0165 + .06 * u.gone, .003, (1 - u.gone) ** 2 * .8 * L.k); }
      const [a, b, k, f] = L.mark; if (k > .004) { const t = this.t * .62 % 1, e = 1 - (1 - t) ** 2; x.globalAlpha = k * .6; x.fillStyle = '#07060f'; x.beginPath(); x.arc(X(a), Y(b), .085 * H, 0, 7); x.fill(); ring(a, b, .05, .004, k); ring(a, b, .027, .0026, k * .7); ring(a, b, .19 - .14 * e, .004, t * k * .7); x.globalAlpha = k; x.fillStyle = '#fff'; x.beginPath(); x.arc(X(a), Y(b), .0075 * H, 0, 7); x.fill(); if (f > 0) ring(a, b, .05 + .16 * f, .01, k * (1 - f), '#ffffff'); } x.globalAlpha = 1;
    }
  }
}
