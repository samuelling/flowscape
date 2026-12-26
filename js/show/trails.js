// What somebody leaves behind. Whoever walks through the light (js/company.js) is the brush here, and everything there is to see grows out of their outline and the way they move.
// While nobody is there the wall remembers the last one who was, and lets them walk through once more, as light. It keeps some twenty seconds of outlines, no pictures, and forgets them with the page. A hand on the wall leaves the same trails.
import { NOISE, ROOM, Dust } from './stage.js';
import { Body, soften } from '../company.js';
import { stroll } from '../stroll.js';
const { sin, cos, min, max, hypot, floor, exp, PI } = Math, R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;

// Who is there: the live one, a hand, the one before, or a stroller made up for the occasion. One for all three scenes
class Cast {
  constructor(s) { this.s = s; this.w = 144; this.h = Math.round(144 / s.e.asp); this.body = new Body(s.G, this.w, this.h); this.to = new Float32Array(this.w * this.h); this.t = -.5; this.side = R() < .5 ? 1 : -1; this.alone = 9; this.k = 0; this.x = 0; this.y = 0; this.vx = 0; this.live = false; this.stamp = -1; }
  static of(s) { let c = s.cast_; if (!c || c.S !== s.S || !c.body.tex) { c?.body.free(); c = s.cast_ = new Cast(s); c.S = s.S; c.users = 0; } c.users++; return c; }
  leave() { if (--this.users <= 0) { this.body.free(); if (this.s.cast_ === this) this.s.cast_ = null; } }
  step(dt) {
    const e = this.s.e; if (this.stamp === e.t) return; this.stamp = e.t; const C = e.company, H = e.hand, { w, h, to } = this, live = !!C?.anybody && C.k > .3 && C.S === e.surface && C.M.length === to.length, asp = e.asp; this.live = live;
    if (live) {
      this.alone = 0; to.set(C.to); const f = C.folk[0]; if (f) { this.vx = f.vx; this.x = f.x; this.y = f.y; }
      this.next = (this.next || 0) - dt; if (this.next < 0) { this.next = .1; const m = e.memory ||= []; m.push(Uint8Array.from(to, v => v * 255)); if (m.length > 220) m.shift(); e.memoryOf = e.surface; } this.t = -1.5; this.k += (1 - this.k) * min(1, dt * 4);
    } else if (H && H.k > .06) {
      this.alone = 0; const r = .055 * H.z; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) to[y * w + x] = clamp((r - hypot(((x + .5) / w - .5) * asp - H.x, (y + .5) / h - .5 - H.y)) / .012 + .5); this.x = H.x; this.y = H.y; this.t = -1; this.k += (1 - this.k) * min(1, dt * 4);
    } else {
      // the one before, once more, or the stroller
      this.alone += dt; this.t += dt * (this.s.wind > .6 ? 1.15 : .85); const m = e.memoryOf === e.surface && e.memory?.length > 25 ? e.memory : null, long = m ? m.length * .1 : 20, want = this.t > 0 && this.t < long ? (m ? .8 : .75) : 0; this.k += (want - this.k) * min(1, dt * 2.2);
      if (this.t > long + 1.6) { this.t = 0; this.side *= -1; } const t = clamp(this.t, 0, long - .01);
      if (m) { const a = min(m.length - 1, floor(t * 10)), b = min(m.length - 1, a + 1), f = t * 10 - a; if (m[a].length === to.length) for (let i = 0; i < to.length; i++) to[i] = (m[a][i] + (m[b][i] - m[a][i]) * f) / 255; }
      else { const [x0, y0, x1, y1] = this.s.box, B = stroll(t, this.side, x1 - x0, { tall: (y1 - y0) * .74, foot: y1 - .01 }), mid = (x0 + x1) / 2; to.fill(0); for (const [ax, ay, bx, by, r] of B) { const X0 = max(0, floor(((min(ax, bx) + mid - r - .02) / asp + .5) * w)), X1 = min(w - 1, floor(((max(ax, bx) + mid + r + .02) / asp + .5) * w)), Y0 = max(0, floor((min(ay, by) - r - .02 + .5) * h)), Y1 = min(h - 1, floor((max(ay, by) + r + .02 + .5) * h)), dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy + 1e-7; for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const px = ((x + .5) / w - .5) * asp - mid - ax, py = (y + .5) / h - .5 - ay, q = clamp((px * dx + py * dy) / l), v = clamp((r - hypot(px - dx * q, py - dy * q)) / .010 + .5); if (v > to[y * w + x]) to[y * w + x] = v; } } this.x = B.x + mid; this.y = 0; }
      const k = this.k; for (let i = 0; i < to.length; i++) to[i] *= min(1, k * 1.4);
    }
    this.sum = this.body.step(to, dt, 1); const M = this.body.M; let x = 0, y = 0, n = 1e-6; for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const m = M[j * w + i]; x += m * i; y += m * j; n += m; } x = (x / n / w - .5) * asp; y = y / n / h - .5; const f = min(1, dt * 9), k = max(dt, .008); if (n > 8 && this.was_) { this.gx += (clamp((x - this.cx) / k, -2, 2) - this.gx) * f; this.gy += (clamp((y - this.cy) / k, -2, 2) - this.gy) * f; } else this.gx = this.gy = 0; this.was_ = n > 8; this.cx = x; this.cy = y;   // how the whole of them goes
  }
  // a place on the outline, and which way it goes there
  edge() { const { M, vel, w, h } = this.body; for (let q = 0; q < 24; q++) { const x = 1 + R() * (w - 2) | 0, y = 1 + R() * (h - 2) | 0, i = y * w + x; if (M[i] > .25 && M[i] < .8) return [((x + R()) / w - .5) * this.s.e.asp, (y + R()) / h - .5, vel[i * 2], vel[i * 2 + 1]]; } return null; }
}

// ---- Echoes. On every beat the outline stays behind, as it was, and opens outward like a ring on water
const RINGS = NOISE + ROOM + `uniform sampler2D uOld; uniform vec4 uRing[16]; uniform vec2 uTile; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } float ed=S.g*S.g,lum=.45+.55*S.a; vec3 c=vec3(0); vec2 bend=vec2(vn(vec3(p*3.,uT*.13)),vn(vec3(p*3.+7.,uT*.13)))-.5; vec2 g=vec2(texture(uSurf,u+vec2(uSt.x*2.,0)).r-texture(uSurf,u-vec2(uSt.x*2.,0)).r,texture(uSurf,u+vec2(0,uSt.y*2.)).r-texture(uSurf,u-vec2(0,uSt.y*2.)).r);
  for(int i=0;i<16;i++){ vec4 r=uRing[i]; if(r.y<=.003) continue; float a=r.x; vec2 v=u-vec2(r.w*a*(1.-.09*a),-.010*a)/vec2(uAsp,1.)+bend*.020*a/vec2(uAsp,1.)+clamp(g,-.3,.3)*.05; if(v.x<.004||v.y<.004||v.x>.996||v.y>.996) continue; vec2 T=vec2(i%4,i/4),half_=.5/uTile; vec2 q=(T+clamp(v,half_,1.-half_))/4.; float e=1.-exp(-a*.75); float wide=smoothstep(.0,.75,e); vec2 tw=textureLod(uOld,q,0.).rg; float f=mix(tw.r,tw.g,wide); if(f<.008) continue; vec2 qx=(T+clamp(v+vec2(uTx.x,0),half_,1.-half_))/4.,qy=(T+clamp(v+vec2(0,uTx.y),half_,1.-half_))/4.; vec2 tx=textureLod(uOld,qx,0.).rg,ty=textureLod(uOld,qy,0.).rg; float fw=max(abs(mix(tx.r,tx.g,wide)-f)+abs(mix(ty.r,ty.g,wide)-f),1e-4);
    float at=mix(.50,.035,e),d=(f-at)/fw,w=mix(1.5,.9,e); float line=exp(-d*d/(w*w)),halo=exp(-abs(d)*.11)*.10; float d2=(f-min(.93,at*1.9+.05))/fw; line+=.30*e*exp(-d2*d2/(w*w));
    vec3 k=lift(pal(r.z+a*.035)); c+=mix(k,vec3(1.,.97,.93),.45*exp(-a*3.))*r.y*(line*(.62+1.5*ed)+halo+smoothstep(at,at+.35,f)*(.030+.22*ed)*exp(-a*.7)); }
  o=vec4(c*lum*uK*(.85+.35*uAud.w),1); }`;
export class Echoes {
  static early = [[RINGS]]; static soft = .35;
  constructor(s) { this.s = s; this.cast = Cast.of(s); const { w, h } = this.cast; this.old = s.G.tex({ w: w * 4, h: h * 4, data: null }); this.ring = Array.from({ length: 16 }, () => ({ a: 99, k: 0, hue: 0, v: 0 })); this.n = 0; this.wait = .4; this.hue = R(); this.b = new Uint8Array(w * h * 4); }
  free() { this.s.G.free(this.old); this.cast.leave(); }
  go() { this.loose = 5; }
  leave(size = 1) { const { w, h, body } = this.cast, g = this.s.g, A = this.f ||= new Float32Array(w * h), B = this.f2 ||= new Float32Array(w * h); soften(body.M, w, h, 1, B); for (let i = 0; i < A.length; i++) this.b[i * 4] = clamp(B[i]) * 255; soften(body.M, w, h, 3, A); soften(A, w, h, 4, B); for (let i = 0; i < A.length; i++) this.b[i * 4 + 1] = clamp(B[i]) * 255; const i = this.n++ % 16; g.bindTexture(g.TEXTURE_2D, this.old.t); g.texSubImage2D(g.TEXTURE_2D, 0, i % 4 * w, floor(i / 4) * h, w, h, g.RGBA, g.UNSIGNED_BYTE, this.b); this.hue += .061; this.ring[i] = { a: 0, k: size, hue: this.hue, v: clamp((this.cast.live ? this.cast.vx : this.cast.side * .06) * -.12, -.05, .05) }; }
  step(dt, real, M) { const C = this.cast; C.step(real); for (const r of this.ring) r.a += real; this.wait -= real; this.loose = max(0, (this.loose || 0) - real); const hit = M.kick > .5 && this.wait < .12; if (C.sum > .004 && (hit || this.wait < 0)) { this.leave((hit ? 1 : .72) * min(1, C.k * 1.1)); this.wait = this.loose ? .14 : hit ? .30 : .46; } }
  draw(U, c) { const { s } = this, G = s.G, r = new Float32Array(64); this.ring.forEach((q, i) => r.set([q.a, q.k * exp(-q.a * .55) * clamp((5.6 - q.a) / 1.2) * min(1, q.a * 8 + .3), q.hue, q.v], i * 4)); s.add(); G.draw(s.prog('trailRings', RINGS), c, c.w, c.h, { ...U, uOld: this.old, uRing: r, uTile: [this.cast.w, this.cast.h] }); s.plain(); }
}

// ---- Long exposure. Lamps hang all round the outline, and a shutter that stays open draws every one of them out into a thread. What is older drifts, curls and thins out, and runs along the real edges it meets
const LONG = 46, vn2 = (x, y, z) => sin(x * 2.1 + z + sin(y * 1.7 - z * .7) * 1.4) * cos(y * 2.3 - z * .6 + sin(x * 1.3 + z * .4) * 1.1);
export class Exposure {
  static early = []; static soft = .2;
  constructor(s) { this.s = s; this.cast = Cast.of(s); this.dust = new Dust(s, 500); this.many = 84; this.L = Array.from({ length: this.many }, (_, i) => ({ P: [], on: false, wait: R() * 1.2, a: 0, life: 0, hue: 0, thick: R() < .16 ? 1 : R() * .45, i })); this.D = new Float32Array(512 * 8 * Math.ceil(this.many * LONG / 512)); this.t = R() * 40; this.hue = R(); this.cut = 0 }
  free() { this.cast.leave(); }
  go() { for (let i = 0; i < 110; i++) this.fling(2.2); for (const q of this.L) for (const p of q.P) { p[2] += (R() - .5) * .05; } this.wild = 1; }
  tone(k) { const P = this.pal; if (!P) return [1, .8, .6]; k = ((k % 1) + 1) % 1 * 5; const i = floor(k), f = k - i, a = i % 5, b = (i + 1) % 5, c = [0, 1, 2].map(j => mix(P[a * 3 + j], P[b * 3 + j], f)), m = max(...c, .05); return c.map(v => v / m); }
  fling(k = 1) { const q = this.cast.edge(); if (q) this.dust.throw({ x: q[0], y: q[1], vx: q[2] * .5 * k + (R() - .5) * .08 * k, vy: q[3] * .4 * k - .04 - R() * .10 * k, life: 1.4 + R() * 2.4, r: .0013 + .0018 * R() ** 2, c: this.tone(this.hue + R() * .3).map(v => mix(v, 1, .4)), g: .15 + .2 * R(), drag: .9, hop: .45, streak: .05, tw: 6 + R() * 12 }); }
  // a lamp keeps to the outline: with the body, and then back onto its edge
  hold(q, dt) {
    const C = this.cast, { M, N, vel, w, h } = C.body, asp = this.s.e.asp, at = () => { const X = (q.x / asp + .5) * w - .5, Y = (q.y + .5) * h - .5, i = floor(X), j = floor(Y); if (i < 2 || j < 2 || i > w - 4 || j > h - 4) return null; const f = X - i, g = Y - j, k = j * w + i; return [k, A => (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + w] * (1 - f) + A[k + w + 1] * f) * g]; };
    let a = at(); if (!a) return false; let vx = vel[a[0] * 2], vy = vel[a[0] * 2 + 1]; q.x += mix(C.gx, vx, .35) * dt; q.y += mix(C.gy, vy, .5) * dt;
    for (let r = 0; r < 4; r++) { a = at(); if (!a) return false; const m = a[1](M) - .5, k = a[0], dx = N[k + 1] - N[k - 1], dy = N[k + w] - N[k - w], l = hypot(dx, dy); if (l < 1e-3) return Math.abs(m) < .3; q.x -= dx / l * m * .011; q.y -= dy / l * m * .011; } const m = at(); return !!m && m[1](M) > .12 && m[1](M) < .93;
  }
  step(dt, real, M) {
    const C = this.cast, T = this.t += real, S = this.s.S, asp = this.s.e.asp; C.step(real); this.hue += real * .02 + (M.kick > .5 ? .002 : 0); this.wild = (this.wild || 0) * exp(-real * 1.2); const go = hypot(C.gx, C.gy);
    for (const q of this.L) {
      if (!q.on) { if ((q.wait -= real) < 0 && C.sum > .004 && C.k > .3) { const e = C.edge(); if (e && !q.P.length) { q.x = e[0]; q.y = e[1]; q.on = true; q.a = 0; q.life = 1.6 + R() * 4.5; q.hue = this.hue + e[1] * .35 + R() * .06; q.due = 0; } else q.wait = .1; } }
      else { q.a += real; if (q.a > q.life || !this.hold(q, real)) { q.on = false; q.wait = .1 + R() * .9; } else if ((q.due -= real) <= 0) { const p = q.P.at(-1); if (!p || hypot(p[0] - q.x, p[1] - q.y) > .0045) { q.P.push([q.x, q.y, 0, 0, 0]); q.due = .045; } } }
      // the older part drifts
      for (const p of q.P) { p[4] += real; const a = min(1, p[4] * .5), z = T * .35, k = (.020 + .10 * this.wild + .012 * M.level) * a; let vx = (vn2(p[1] * 5.2 + 3, p[0] * 4.1, z) + .4 * vn2(p[1] * 13, p[0] * 11 + 5, z * 1.7)) * k + p[2], vy = (vn2(p[0] * 5.0, p[1] * 4.4 + 9, z + 4) + .4 * vn2(p[0] * 12 + 2, p[1] * 13, z * 1.6)) * k - .010 * a + p[3]; const X = (p[0] / asp + .5) * S.mw | 0, Y = (p[1] + .5) * S.mh | 0; if (X > 2 && Y > 2 && X < S.mw - 3 && Y < S.mh - 3) { const j = Y * S.mw + X, gx = S.surf[(j + 2) * 4] - S.surf[(j - 2) * 4], gy = S.surf[(j + 2 * S.mw) * 4] - S.surf[(j - 2 * S.mw) * 4], l = hypot(gx, gy); if (l > .04) { const d = (-gy * vx + gx * vy) / l; vx = mix(vx, -gy / l * d * 1.5, .8); vy = mix(vy, gx / l * d * 1.5, .8); } } p[0] += vx * real; p[1] += vy * real; }
      for (let i = 1; i < q.P.length - 1; i++) { const a = q.P[i - 1], b = q.P[i], c = q.P[i + 1], f = min(.3, real * 7); b[0] += ((a[0] + c[0]) / 2 - b[0]) * f; b[1] += ((a[1] + c[1]) / 2 - b[1]) * f; }
      while (q.P.length && (q.P[0][4] > 4.2 || q.P.length > LONG)) q.P.shift();
    }
    this.level = .75 + .5 * M.level + .35 * M.kick; this.due = min(8, (this.due || 0) + min(7, go * 14) * real * 4 * (.4 + M.high)); while (this.due > 1) { this.due--; this.fling(); } this.dust.step(real);
  }
  draw(U, c) {
    const { s, D } = this; this.pal = U.uPal; let n = 0; const lim = D.length / 8;
    for (const q of this.L) { const P = q.P, m = P.length; if (m < 2) continue; const base = this.tone(q.hue); for (let i = 0; i < m; i++) { const a = P[i], b = i < m - 1 ? P[i + 1] : q.on ? [q.x, q.y] : null; if (!b || n >= lim) break; const age = a[4], e = clamp(1 - age / 4.2), tail = min(1, i / 5 + .15), hot = exp(-age * 2.4), k = this.level * U.uK * e * e * tail * (.30 + .75 * q.thick) * (1 + 1.6 * hot), z = n++ * 8, fade = q.on ? 1 : clamp((m - i) / 4); D[z] = (a[0] + b[0]) / 2; D[z + 1] = (a[1] + b[1]) / 2; D[z + 2] = (b[0] - a[0]) / 2; D[z + 3] = (b[1] - a[1]) / 2; for (let j = 0; j < 3; j++) D[z + 4 + j] = mix(base[j], 1, .12 + .5 * hot) * k * fade; D[z + 7] = (.0011 + .0016 * q.thick + .0012 * (1 - e)) * 10; } if (q.on && n < lim) { const z = n++ * 8; D.set([q.x, q.y, 0, 0, U.uK * 1.1, U.uK * 1.05, U.uK * .98, (.0030 + .0035 * q.thick) * 10], z); } }
    s.sparks(D, n, c, U); s.plain(); this.dust.draw(U, c, U.uK * .9);
  }
}

// ---- In your steps. Every place remembers when somebody was last there. Buds stand all over the wall, unseen; they open where somebody has passed, a breath later, and close again one by one
const SINCE = `uniform sampler2D uPrev,uMan; uniform vec2 uTx; uniform float uDt,uNow; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 c=texture(uPrev,u),k=texture(uMan,u); float a=c.r+uDt,on=smoothstep(.30,.60,k.x); if(on>.0){ if(a>.6) c.g=c.r>14.?0.:min(c.r,14.); if(c.r>14.) c.b=uNow; a=mix(a,0.,on); } o=vec4(min(a,60.),c.gb,1.); }`;
const BLOOM = NOISE + ROOM + `uniform sampler2D uSince; out vec4 o;
// one bud: r how open, and it is a flower of its own
vec4 flower(vec2 q,float open,float id,float R0,float beat){ float r=length(q); if(r>R0*1.25||open<=.01) return vec4(0); float n=floor(5.+3.99*fract(id*7.3)),t=atan(q.y,q.x)+id*6.283+.5*(1.-open)*(id>.5?1.:-1.),R1=R0*open; float px=1.2*uTx.y,v=0.,veil=0.;
  for(int j=0;j<2;j++){ float f=float(j),w=cos((t+f*3.14159/n)*n),rim=R1*(1.-.36*f)*(.46+.54*pow(.5+.5*w,.55)); float d=(r-rim)/(px*.8+R1*.010); v+=exp(-d*d)*(1.-.25*f); float grain=pow(.5+.5*cos((t+f*3.14159/n)*n*7.),4.); veil+=step(r,rim)*smoothstep(R1*.12,rim,r)*grain*.34; } float eye=r/(R1*.09+px); float heart=exp(-eye*eye)*(.8+1.2*beat); return vec4(v,veil,heart,step(r,R1)); }
void main(){ vec2 u=gl_FragCoord.xy*uTx,p=P2(u); vec4 S=texture(uSurf,u); if(S.b<=0.){ o=vec4(0,0,0,1); return; } float ed=S.g*S.g; vec3 c=vec3(0); 
  for(int L=0;L<3;L++){ float N=L==0?6.:L==1?12.:30.; vec2 g=p*N+float(L)*11.3,b=floor(g); vec3 at=vec3(0); float cover=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 C=b+vec2(x,y); vec2 h=h22(C+float(L)*31.); float id=h21(C*1.7+float(L)*5.+.3); if(id>(L==0?.50:L==1?.42:.24)) continue; vec2 m=(C+.5+(h-.5)*.72-float(L)*11.3)/N; vec2 mu=U2(m); if(mu.x<0.||mu.y<0.||mu.x>1.||mu.y>1.) continue; vec4 s=texture(uSince,mu); float a=s.r-.10-h.x*.9; float die=5.+7.*h.y; if(s.r>=die+3.) continue; float was=s.g>.6&&s.g<die?1.:0.;
      float open=max(smoothstep(0.,1.,a/1.1)*(1.+.18*sin(min(a,1.6)*5.)*exp(-a*1.7)),was*.9*(1.-smoothstep(0.,1.,a))*step(a,.0))*(1.-smoothstep(die,die+2.6,s.r)); if(open<=.01) continue; vec2 sway=vec2(sin(uT*.8+id*20.),cos(uT*.63+id*31.))*.03/N; float beat=uAud.x*step(id,.35)+uAud.y*step(.35,id); vec4 f=flower(p-m-sway,open*(1.+.10*uKick*step(.5,h.x)),id,(.40+.16*h.x)/N,beat); vec3 k=lift(pal(s.b*.021+id*.35+float(L)*.13)); float fade=1.-smoothstep(die-1.,die+2.6,s.r); vec3 add=(mix(k,vec3(1.,.97,.93),.35*smoothstep(1.4,.0,a))*f.x*(.62+.5*beat)+k*f.y*(1.1+beat)+mix(lift(uPal[4]),vec3(1.,.95,.8),.5)*f.z)*fade; c+=add*(L==0?1.:L==1?.85:.65); } }
  vec4 s=texture(uSince,u); c+=lift(pal(s.b*.021+.1))*ed*exp(-s.r*.35)*step(s.r,30.)*.55; o=vec4(c*(.55+.45*S.a)*(1.+.7*ed)*uK*1.05,1); }`;
export class Steps {
  static early = [[SINCE], [BLOOM]]; static soft = .15;
  constructor(s) { this.s = s; this.cast = Cast.of(s); const h = 160, w = Math.round(h * s.e.asp), G = s.G; this.A = [0, 1].map(() => { const t = s.target(w, h), g = G.g; g.bindFramebuffer(g.FRAMEBUFFER, t.f); g.clearColor(60, 60, 0, 1); g.clear(g.COLOR_BUFFER_BIT); return t; }); this.now = R() * 40; }
  free() { for (const t of this.A) this.s.G.free(t); this.cast.leave(); }
  step(dt, real) { this.cast.step(real); this.dt = real; this.now += real; }
  draw(U, c) { const { s } = this, { G } = s, [a, b] = this.A; s.plain(); G.draw(s.prog('trailSince', SINCE), b, b.w, b.h, { uPrev: a, uMan: this.cast.body.tex, uTx: [1 / b.w, 1 / b.h], uDt: this.dt || 0, uNow: this.now }); this.A = [b, a]; s.add(); G.draw(s.prog('trailBloom', BLOOM), c, c.w, c.h, { ...U, uSince: b }); s.plain(); }
}
