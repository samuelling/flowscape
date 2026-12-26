// Company: whoever stands in the light. The camera goes on looking while the show runs, and what it sees is held against what it ought to see.
// The show is known exactly, and so is how every camera pixel answers to the light that falls there; so moving light explains itself, and what is left over is somebody, or the shadow they throw.
// For the show a person then counts as one more real thing on the wall: they stand out from it, have an edge that glows, and push along whatever they touch (js/engine.js, js/hand.js).
// Nothing is kept and nothing leaves this computer: a picture is looked at, 160 points wide, and is gone with the next one.

const LIN = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), now = () => performance.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), clamp = (x, a, b) => x < a ? a : x > b ? b : x, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PW = 160, PH = 90, W = 160, BENDS = 18;
// the picture that has just gone to the projector, made small as light and not as numbers: a thin bright line weighs what it weighs
const SMALL = `uniform sampler2D uSrc; uniform vec2 uTo; out vec4 o; void main(){ vec2 a=floor(gl_FragCoord.xy)/uTo; vec3 c=vec3(0); for(int y=0;y<6;y++) for(int x=0;x<6;x++){ vec2 u=a+(vec2(x,y)+.5)/6./uTo; c+=pow(texture(uSrc,vec2(u.x,1.-u.y)).rgb,vec3(2.2)); } o=vec4(pow(c/36.,vec3(1./2.2)),1); }`;
// the wall with somebody in front of it: they stand out, and all round them there is an edge
export const WITH = `uniform sampler2D uSurf,uMen; uniform vec2 uTx; uniform float uK; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*uTx; vec4 s=texture(uSurf,u),m=texture(uMen,u); float k=m.x*uK; o=vec4(s.r+.15*k,max(s.g*(1.-.8*k),m.a*uK*.95),s.b,mix(s.a,max(s.a,.55),m.a*uK)); }`;

export function soften(a, w, h, r, o = new Float32Array(a.length), t = new Float32Array(a.length)) {
  const n = 2 * r + 1; for (let y = 0; y < h; y++) { let s = 0; const q = y * w; for (let k = -r; k <= r; k++) s += a[q + clamp(k, 0, w - 1)]; for (let x = 0; x < w; x++) { t[q + x] = s / n; s += a[q + Math.min(w - 1, x + r + 1)] - a[q + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[clamp(k, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return o;
}

// A shape that moves: how much of it is at every place (M), the same with a wide soft edge (N), which way its edge is going (vel), and all of that as a texture: shape, way across, way down, edge
export class Body {
  constructor(G, w, h) { this.G = G; this.w = w; this.h = h; const n = w * h; for (const k of ['M', 'N', 'was']) this[k] = new Float32Array(n); this.vel = new Float32Array(n * 2); this.D = new Float32Array(n * 4); this.tex = G.tex({ w, h, ifmt: 'RGBA16F', data: this.D }); this.sum = 0; }
  // to: what is there now. k: how much of it counts
  step(to, dt, k = 1, quick = 22) {
    const { w, h, M, N, was, vel, D } = this, n = w * h, f = 1 - Math.exp(-dt * quick), keep = Math.exp(-dt * 7), s0 = Math.max(dt, .008); was.set(M); for (let i = 0; i < n; i++) M[i] += (to[i] - M[i]) * f; soften(M, w, h, 3, N, this.t ||= new Float32Array(n)); let sum = 0;
    // which way an edge goes: the way it has to, for what was dark there to be light now. In heights of the picture a second
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, gx = (M[i + 1] - M[i - 1]) * .5, gy = (M[i + w] - M[i - w]) * .5, s = gx * gx + gy * gy; let a = 0, b = 0; if (s > .0008) { const r = -(M[i] - was[i]) / s0 / (s + .004) / h; a = clamp(r * gx, -2.2, 2.2); b = clamp(r * gy, -2.2, 2.2); } vel[i * 2] = vel[i * 2] * keep + a * (1 - keep); vel[i * 2 + 1] = vel[i * 2 + 1] * keep + b * (1 - keep); sum += M[i]; }
    for (let i = 0; i < n; i++) { D[i * 4] = M[i]; D[i * 4 + 1] = vel[i * 2] * k; D[i * 4 + 2] = vel[i * 2 + 1] * k; D[i * 4 + 3] = step(.03, .24, N[i]) * (1 - step(.42, .74, M[i])); }
    const g = this.G.g; g.bindTexture(g.TEXTURE_2D, this.tex.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, w, h, g.RGBA, g.FLOAT, D); return this.sum = sum / n;
  }
  free() { this.G.free(this.tex); this.tex = null; }
}

export class Company {
  // eye: { size(): [w, h] of its picture, fresh(): is there a new one, draw(ctx, w, h) or read(w, h), instant: it sees at once what is shown }
  constructor(e, eye, o = {}) { this.e = e; this.eye = eye; this.o = o; this.on = false; this.k = 0; this.ready = false; this.past = []; this.asked = []; this.g = 1; this.lag = 150; this.folk = []; this.wash = 0; this.busy = 0; this.crowded = 0; this.shy = 0; }

  // ---- looking
  frame() { const { W: w, H: h, eye } = this; if (eye.read) return eye.read(w, h); this.x.drawImage(...eye.draw(), 0, 0, w, h); return this.x.getImageData(0, 0, w, h).data; }
  // an empty wall, seen in stripes: which spot of the picture lies under every camera pixel, how brightly it answers, and how late the camera is
  async learn(told = () => {}, cancelled = () => false) {
    const { e, eye } = this, [a, b] = eye.size(); this.W = W; this.H = Math.round(W * b / a); const { H } = this, n = W * H; if (!eye.read) { const c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d', { willReadFrequently: true }); this.x.imageSmoothingQuality = 'high'; }
    const size = e.size(), light = d => { const o = new Float32Array(n * 3); for (let i = 0, j = 0; i < n; i++, j += 4) { o[i * 3] = LIN[d[j]]; o[i * 3 + 1] = LIN[d[j + 1]]; o[i * 3 + 2] = LIN[d[j + 2]]; } return o; }, sum = d => { let s = 0; for (let j = 0; j < d.length; j += 4) s += d[j] + d[j + 1] + d[j + 2]; return s / d.length; };
    const next = async () => { const t = now(); do await sleep(6); while (!eye.fresh() && now() - t < 900); return this.frame(); }, stop = () => { if (cancelled()) throw new Error('cancelled'); };
    // how late it is: the light goes on, and off, and how long until it shows
    if (!eye.instant) {
      told(.02, 'Finding how late the camera is'); const L = []; await e.pattern({ kind: 'black' }); await sleep(700); for (let k = 0; k < 4; k++) { stop(); const before = sum(await next()), t = now(); e.pattern({ kind: k & 1 ? 'black' : 'white' }); const seen = []; let first = 0; while (now() - t < (first ? Math.max(420, first + 260) : 1500)) { const v = sum(await next()); seen.push([now() - t, v]); if (!first && Math.abs(v - before) > 2) first = now() - t; } const end = seen.at(-1)[1], hit = seen.find(q => Math.abs(q[1] - before) > Math.abs(end - before) * .5 && Math.abs(end - before) > 1.2); if (hit) L.push(hit[0]); }
      if (!L.length) throw new Error('blind'); L.sort((p, q) => p - q); this.lag = clamp(L[L.length >> 1], 20, 1100);
    }
    const see = async (p, m = 2) => { stop(); e.pattern(p); if (eye.instant) return light(this.frame()); await sleep(this.lag + 70); const o = light(await next()); for (let k = 1; k < m; k++) { const q = light(await next()); for (let i = 0; i < o.length; i++) o[i] += q[i]; } for (let i = 0; i < o.length; i++) o[i] /= m; return o; };
    const lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), sure = new Float32Array(n).fill(9), at = [0, 1].map(() => new Float32Array(n)); let done = 0; const total = 25, said = () => told(.1 + .88 * ++done / total, 'Learning the empty wall. Please stay out of the light');
    for (const ax of [0, 1]) {
      const span = ax ? size.height : size.width, cell = span / 16, code = new Int32Array(n);
      for (let bit = 3; bit >= 0; bit--) { const p = { kind: 'gray', axis: ax, bit, cell }, A = await see({ ...p, inv: 0 }); said(); const B = await see({ ...p, inv: 1 }); said(); for (let i = 0; i < n; i++) { const d = A[i * 3] + A[i * 3 + 1] + A[i * 3 + 2] - B[i * 3] - B[i * 3 + 1] - B[i * 3 + 2]; if (d > 0) code[i] |= 1 << bit; sure[i] = Math.min(sure[i], Math.abs(d) + 0); for (let c = 0; c < 3; c++) { const u = A[i * 3 + c], v = B[i * 3 + c]; lo[i * 3 + c] += Math.min(u, v) / 8; hi[i * 3 + c] += Math.max(u, v) / 8; } } }
      const S = []; for (let q = 0; q < 4; q++) { S.push(await see({ kind: 'wave', axis: ax, cell: span / 8, slide: q / 4 })); said(); } const Y = (q, i) => S[q][i * 3] + S[q][i * 3 + 1] + S[q][i * 3 + 2];
      for (let i = 0; i < n; i++) { let b = code[i]; for (let s = b >> 1; s; s >>= 1) b ^= s; const rough = (b + .5) / 16, f = Math.atan2(Y(1, i) - Y(3, i), Y(0, i) - Y(2, i)) / 6.2831853 / 8; at[ax][i] = f + Math.round((rough - f) * 8) / 8; }
    }
    // The wall in the dark, caught before the camera opens up. What it is brighter by under half a picture of stripes is light that goes round the room, and that follows the whole picture and not the spot
    const dark = await see({ kind: 'black' }), S3 = this.stray = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const b = Math.min(lo[i], dark[i]); S3[i] = (lo[i] - b) * 2; lo[i] = b; }
    const A = this.A = lo, G = this.G = new Float32Array(n * 3), all = []; for (let i = 0; i < n * 3; i++) G[i] = Math.max(0, hi[i] - lo[i] - S3[i] * .5); const Y = i => G[i * 3] + G[i * 3 + 1] + G[i * 3 + 2]; for (let i = 0; i < n; i++) all.push(Y(i)); all.sort((p, q) => p - q); const top = all[n * .97 | 0]; if (top < .004) throw new Error('blind');
    // a camera pixel counts if the light plainly reaches it. Where a stripe's edge runs through one it can't tell, and asks its neighbors
    const ok = this.ok = new Uint8Array(n); let m = 0; for (let i = 0; i < n; i++) if (Y(i) > Math.max(.003, top * .035) && at[0][i] > -.02 && at[0][i] < 1.02 && at[1][i] > -.02 && at[1][i] < 1.02) { ok[i] = 1; m++; } if (m < n * .015) throw new Error('blind');
    for (const Q of at) for (let r = 0; r < 2; r++) { const o = Q.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!ok[i]) continue; const L = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y2 = y + b, j = Y2 * W + X; if (X >= 0 && Y2 >= 0 && X < W && Y2 < H && ok[j]) L.push(o[j]); } if (L.length > 3) { L.sort((p, q) => p - q); const c = L[L.length >> 1]; if (Math.abs(o[i] - c) > .035) Q[i] = c; } } }
    this.at = at; this.spots = m; this.m = new Float32Array(n); this.clean = new Float32Array(n); this.S = null; this.ready = true; this.g = 1; this.past.length = 0; this.doubt = null; this.tries = 0; this.trial = 2.6; this.first = new Float32Array(n); this.cover = 0; this.born = now(); this.bent = null; told(1, 'Learned'); return this;
  }

  // ---- what the projector is showing, small, and when. The graphics card hands it over a moment later, so nothing waits for it
  shown() {
    const { e } = this, G = e.gl, g = G.g, { width: w, height: h } = e.canvas, t = now(); if (!this.ready || this.last && t - this.last < 22 || this.asked.length > 3) return; this.last = t;
    if (this.whole?.w !== w || this.whole.h !== h) { G.free(this.whole); this.whole = G.target({ w, h }); } this.little ||= G.target({ w: PW, h: PH });
    g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.whole.f); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
    G.draw(this.P ||= G.prog(SMALL), this.little, PW, PH, { uSrc: this.whole, uTo: [PW, PH] }); g.bindFramebuffer(g.FRAMEBUFFER, this.little.f);
    if (this.eye.instant) { const d = new Uint8Array(PW * PH * 4); g.readPixels(0, 0, PW, PH, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, null); this.keep(d, t); if (this.eye.fresh()) this.look(); }   // a practice room is looked at right away, while the picture is still there
    else { const b = g.createBuffer(); g.bindBuffer(g.PIXEL_PACK_BUFFER, b); g.bufferData(g.PIXEL_PACK_BUFFER, PW * PH * 4, g.STREAM_READ); g.readPixels(0, 0, PW, PH, g.RGBA, g.UNSIGNED_BYTE, 0); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); this.asked.push({ b, t, s: g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) }); g.flush(); }
    g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  fetch() { const g = this.e.gl.g; while (this.asked.length) { const q = this.asked[0], r = g.clientWaitSync(q.s, 0, 0); if (r === g.TIMEOUT_EXPIRED) break; this.asked.shift(); g.deleteSync(q.s); if (r !== g.WAIT_FAILED) { const d = new Uint8Array(PW * PH * 4); g.bindBuffer(g.PIXEL_PACK_BUFFER, q.b); g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, d); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); this.keep(d, q.t); } g.deleteBuffer(q.b); } }
  // the least and the most light there is round every spot: a camera that is a little off, or a little soft, still sees something in between
  keep(d, t) {
    const n = PW * PH, a = new Uint8Array(n * 3), b = new Uint8Array(n * 3), u = new Uint8Array(n * 3), v = new Uint8Array(n * 3); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x, l = x ? i - 1 : i, r = x < PW - 1 ? i + 1 : i; for (let c = 0; c < 3; c++) { const p = d[l * 4 + c], q = d[i * 4 + c], s = d[r * 4 + c]; u[i * 3 + c] = Math.min(p, q, s); v[i * 3 + c] = Math.max(p, q, s); } }
    const R = PW * 3; for (let j = 0; j < n * 3; j++) { const l = j >= R ? j - R : j, r = j < n * 3 - R ? j + R : j; a[j] = Math.min(u[l], u[j], u[r]); b[j] = Math.max(v[l], v[j], v[r]); } const w = [0, 0, 0]; for (let i = 0; i < n * 4; i += 4) for (let c = 0; c < 3; c++) w[c] += LIN[d[i + c]] / n; this.past.push({ t, a, b, d, w }); while (this.past.length > 60 || this.past.length > 4 && this.past[1].t < t - this.lag - 500) this.past.shift();
  }

  // ---- one look
  look() {
    const { W: w, H: h, A, G, at, ok, m, past, stray: Y3 } = this, n = w * h, d = this.now = this.frame(), t = now(), T = this.eye.instant ? past.at(-1)?.t : t - this.lag; const gap = this.gap = this.gap ? this.gap + (Math.min(200, t - (this.lookT || t - 33)) - this.gap) * .1 : 33, early = 58 + gap * .6, late = 44 + gap * .5; let P = past.filter((p, i) => p.t < T + late && (p.t > T - early || (past[i + 1]?.t ?? 1e15) > T - early));   // a camera that is short of light takes fewer pictures, and each is less sure about its moment if (!P.length) P = past.length ? [past.reduce((a, b) => Math.abs(b.t - T) < Math.abs(a.t - T) ? b : a)] : []; if (!P.length) return; if (this.eye.instant) P = [past.at(-1)];
    const lo = this.lo ||= new Float32Array(n * 3), hi = this.hi ||= new Float32Array(n * 3), O = this.O ||= new Float32Array(n * 3), E3 = this.E3 ||= new Float32Array(n * 3), B3 = this.B3 ||= new Float32Array(n * 3), whole = P[P.length >> 1].w, dt = Math.min(.25, (t - (this.lookT || t - 33)) / 1000); this.lookT = t;
    for (let i = 0; i < n; i++) { if (!ok[i]) continue; const j = (clamp(at[1][i] * PH | 0, 0, PH - 1) * PW + clamp(at[0][i] * PW | 0, 0, PW - 1)) * 3, z = P[P.length >> 1].d, J = j / 3 * 4; for (let c = 0; c < 3; c++) B3[i * 3 + c] = A[i * 3 + c] + Y3[i * 3 + c] * whole[c], E3[i * 3 + c] = B3[i * 3 + c] + LIN[z[J + c]] * G[i * 3 + c]; for (let c = 0; c < 3; c++) { let a = 255, b = 0; for (const p of P) { if (p.a[j + c] < a) a = p.a[j + c]; if (p.b[j + c] > b) b = p.b[j + c]; } lo[i * 3 + c] = LIN[a] * G[i * 3 + c]; hi[i * 3 + c] = LIN[b] * G[i * 3 + c]; O[i * 3 + c] = LIN[d[i * 4 + c]]; } }
    // Nobody fills half of the light. If it seems so, it is the camera that changed its mind, and then the whole wall is asked, not only the free part
    // How this camera makes numbers out of light: it turns itself up and down (g), and it bends the dark and the bright parts its own way (bent, a curve for each color, by how much light there is). What most of the wall says about both is right
    const bent = this.bent ||= [0, 1, 2].map(() => new Float32Array(BENDS).fill(1)), trying = this.trial > 0, lost = (this.cover || 0) > .42 || this.rest > 0, F = (c, e) => { const x = clamp((Math.log2(e + 1e-6) + 13) * (BENDS - 1) / 13, 0, BENDS - 1.001), k = x | 0, T = bent[c]; return e * (T[k] + (T[k + 1] - T[k]) * (x - k)); }, R = [];
    for (let i = 0; i < n; i += 3) if (ok[i] && (lost || m[i] < .4)) { const j = i * 3; if (hi[j + 1] - lo[j + 1] > .45 * E3[j + 1] + .003) continue; const e = F(0, E3[j]) + F(1, E3[j + 1]) + F(2, E3[j + 2]); if (e > .003) R.push((O[j] + O[j + 1] + O[j + 2]) / e); } if (R.length > 60) { R.sort((a, b) => a - b); this.g += (clamp(R[R.length >> 1], .04, 40) - this.g) * (this.eye.instant ? .5 : t - this.born < 700 ? .8 : .35); }
    for (let c = 0; c < 3; c++) { const bins = Array.from({ length: BENDS }, () => []); for (let i = c; i < n; i += 2) if (ok[i] && (lost || m[i] < .2)) { const j = i * 3 + c, e = E3[j]; if (hi[j] - lo[j] > .30 * e + .0015) continue;   /* only where the light is even and stands still: elsewhere nobody knows what it was a moment ago */ bins[clamp(Math.round((Math.log2(e + 1e-6) + 13) * (BENDS - 1) / 13), 0, BENDS - 1)].push(O[i * 3 + c] / this.g / (e + 1e-6)); } const T = bent[c], f = 1 - Math.exp(-dt * (trying ? 7 : lost ? 3 : .45)); let last = -1; bins.forEach((L, k) => { if (L.length < 60) return; L.sort((a, b) => a - b); { let v = clamp(L[L.length >> 1], .05, 20); if (!trying) v = clamp(v, T[k] * .6, T[k] * 1.6); T[k] += (v - T[k]) * f; } for (let q = last + 1; q < k; q++) T[q] += ((last < 0 ? T[k] : T[last] + (T[k] - T[last]) * (q - last) / (k - last)) - T[q]) * f; last = k; }); if (last >= 0) for (let q = last + 1; q < BENDS; q++) T[q] += (T[last] - T[q]) * f; }
    { let s = 0; for (const T of bent) for (const v of T) s += Math.log(v); s = Math.exp(s / BENDS / 3); for (const T of bent) for (let q = 0; q < BENDS; q++) T[q] /= s; this.g = clamp(this.g * s, .02, 60); }   // how bright is g's business, the curves only say how it bends
    const g = this.g, V = this.V ||= new Float32Array(n), C = this.C ||= new Float32Array(n), floor = .0045 / g + .0012; let much = 0, cover = 0; const sure = this.doubt ||= new Float32Array(n); if (trying && t - this.born > 500 && (this.trial -= dt) <= 0) { const a = sure.map(v => clamp(v / Math.max(1, this.tries) * 2 - .1, 0, .9)); for (let i = 0; i < n; i++) if (ok[i]) { let q = a[i], y = i / w | 0, x = i % w; if (x) q = Math.max(q, a[i - 1] * .8); if (x < w - 1) q = Math.max(q, a[i + 1] * .8); if (y) q = Math.max(q, a[i - w] * .8); if (y < h - 1) q = Math.max(q, a[i + w] * .8); sure[i] = q; } this.first = sure.slice(); this.o.settled?.(); } if (trying && t - this.born < 500) { sure.fill(0); this.tries = 0; } this.tries++;
    for (let i = 0; i < n; i++) {
      if (!ok[i]) { V[i] = C[i] = 0; continue; } let far = 0, tell = 0; for (let c = 0; c < 3; c++) { const j = i * 3 + c, o = O[j] / g, z = F(c, B3[j]), a = F(c, B3[j] + lo[j]), b = F(c, B3[j] + hi[j]), tol = floor + .08 * z + .16 * (b - z), under = floor + .08 * z + .13 * (a - z) + .025 * (b - z), q = o < a ? (a - o) / under : o > b && O[j] < .97 ? (o - b) / tol : 0; if (q > far) far = q; const s = (a - z) / under; if (s > tell) tell = s; }
      // the first moments of the show are still for an empty wall: whatever seems wrong there and then is wrong with the camera's view of that spot, and is held against it later
      if (trying) { sure[i] += Math.min(3, far); far = 0; } else { const s0 = sure[i]; if (m[i] > .5) sure[i] = Math.min(2.5, s0 + Math.max(0, Math.min(3, far) - s0) * dt / (lost ? 1.2 : 16)); else if (s0 > this.first[i]) sure[i] = Math.max(this.first[i], s0 - dt * .10); far = this.rest > 0 ? 0 : Math.max(0, far - s0); }   // what has stood there without a stir for a quarter of a minute is slowly taken for wall
      const v = step(.95, 1.9, far), k = Math.max(v, clamp((tell - .5) / 1.6, 0, 1)); V[i] = v * k; C[i] = k; much += k;
    }
    // where the wall is dark there is nothing to be seen, and the places round it answer for it
    const v = soften(V, w, h, 1, this.v1 ||= new Float32Array(n)), k = soften(C, w, h, 1, this.k1 ||= new Float32Array(n)), v2 = soften(V, w, h, 4, this.v2 ||= new Float32Array(n)), k2 = soften(C, w, h, 4, this.k2 ||= new Float32Array(n)), quick = this.eye.instant ? 1 : 1 - Math.exp(-dt * 26);
    for (let i = 0; i < n; i++) if (ok[i]) { const s = k[i] + k2[i] * .12, x = (v[i] + v2[i] * .12) / (s + .012); m[i] += (x - m[i]) * quick * clamp(s * 2.2, .06, 1); if (m[i] > .5) cover++; else if (m[i] < .15) for (let c = 0; c < 3; c++) { const j = i * 3 + c, o = O[j] / g, a = F(c, B3[j] + lo[j]), b = F(c, B3[j] + hi[j]); if (o < a || o > b) A[j] = Math.max(0, A[j] + (o < a ? o - a : o - b) * .02); } }
    this.cover = cover / Math.max(1, this.spots); this.seeing = much / Math.max(1, this.spots);
    // from what is surely somebody out to what may well be; what is torn between is closed, and what they surround is theirs. Specks are nobody
    const L = this.clean, id = this.id ||= new Int32Array(n), Q = this.Q ||= new Int32Array(n), B = this.B ||= new Float32Array(n), least = this.spots * .004 + 5, near = (j, x) => [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]; id.fill(0); B.fill(0);
    for (let i = 0; i < n; i++) { if (id[i] || m[i] < .52) continue; let q = 0, e = 0; Q[e++] = i; id[i] = 1; while (q < e) { const j = Q[q++]; for (const p of near(j, j % w)) if (p >= 0 && p < n && !id[p] && m[p] >= .24) { id[p] = 1; Q[e++] = p; } } if (e >= least) for (let q = 0; q < e; q++) B[Q[q]] = 1; }
    const wide = soften(B, w, h, 3, this.b1 ||= new Float32Array(n)), T2 = this.b2 ||= new Float32Array(n); for (let i = 0; i < n; i++) T2[i] = wide[i] > .30 || B[i] ? 0 : 1; const back = soften(T2, w, h, 2, this.b3 ||= new Float32Array(n)); for (let i = 0; i < n; i++) L[i] = B[i] || (!T2[i] && back[i] < .26) ? 1 : 0;
    id.fill(0); let q = 0, e = 0; for (let i = 0; i < n; i++) { const x = i % w; if ((!x || x === w - 1 || i < w || i >= n - w || !ok[i]) && !L[i]) { id[i] = 1; Q[e++] = i; } } while (q < e) { const j = Q[q++]; for (const p of near(j, j % w)) if (p >= 0 && p < n && !id[p] && !L[p]) { id[p] = 1; Q[e++] = p; } } const holes = []; for (let i = 0; i < n; i++) if (!id[i] && !L[i]) holes.push(i); if (holes.length < this.spots * .06) for (const i of holes) L[i] = 1; for (let i = 0; i < n; i++) if (!ok[i]) L[i] = 0;
    // most of the wall at once is not a visitor. Mostly the camera has just opened up or closed down: then everything is forgotten and looked at afresh for a moment. If that doesn't help time after time, it was moved, or the lights came on
    this.crowded = cover > this.spots * .55 ? this.crowded + dt : 0; this.rest = Math.max(0, (this.rest || 0) - dt); this.floods = Math.max(0, (this.floods || 0) - dt / 9); if (this.crowded > .6) { this.crowded = 0; m.fill(0); L.fill(0); this.rest = .9; this.first && this.doubt.set(this.first); if (++this.floods > 4) { this.floods = 0; this.o.lost?.(); } }
    this.lay();
  }
  // what the camera sees, for whoever sets it up: the wall in grey, somebody in green, and what lies outside the light left dark
  show(cv) { const { W: w, H: h, now: d, clean: L, ok } = this; if (!d || !w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'), im = x.createImageData(w, h), D = im.data; for (let i = 0; i < w * h; i++) { const v = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3 * (ok[i] ? .9 : .35), g = L[i] > .5; D[i * 4] = g ? v * .35 : v; D[i * 4 + 1] = g ? 110 + v * .55 : v; D[i * 4 + 2] = g ? 70 + v * .35 : v * 1.05; D[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }
  get state() { return now() - (this.lookT || 0) > 2500 ? 'still' : this.anybody ? 'somebody' : (this.seeing ?? 1) < .4 ? 'dark' : 'empty'; }
  // from the camera's picture to that of the wall. sw by sh points, as the show counts them
  place() { const { e, at, ok, W: w, H: h } = this, asp = e.asp, sw = this.sw = 144, sh = this.sh = Math.round(sw / asp), n = sw * sh, from = this.from = new Int32Array(n).fill(-1), Q = []; for (let i = 0; i < w * h; i++) { if (!ok[i]) continue; const q = e.spot(clamp(at[0][i], .002, .998), clamp(at[1][i], .002, .998)); if (!q) continue; const x = q[0] * sw | 0, y = q[1] * sh | 0; if (x < 0 || y < 0 || x >= sw || y >= sh) continue; if (from[y * sw + x] < 0) { from[y * sw + x] = i; Q.push(y * sw + x); } } let end = Q.length, a = 0; for (let r = 0; r < 7; r++) { for (; a < end; a++) { const j = Q[a], x = j % sw; for (const p of [x ? j - 1 : -1, x < sw - 1 ? j + 1 : -1, j - sw, j + sw]) if (p >= 0 && p < n && from[p] < 0) { from[p] = from[j]; Q.push(p); } } end = Q.length; }
    this.S = e.surface; this.how = this.key(); this.to = new Float32Array(n); this.body?.free(); const B = this.body = new Body(this.e.gl, sw, sh); this.M = B.M; this.N = B.N; this.vel = B.vel; this.tex = B.tex; this.folk = []; }
  key() { const s = this.e.s; return [s.zoom, s.nudgeX, s.nudgeY].join(); }
  lay() { if (this.S !== this.e.surface || this.how !== this.key()) this.place(); const { from, clean, to } = this, raw = this.raw?.length === to.length ? this.raw : (this.raw = new Float32Array(to.length)); for (let i = 0; i < raw.length; i++) raw[i] = from[i] < 0 ? 0 : clean[from[i]]; soften(raw, this.sw, this.sh, 1, to); }

  // ---- once for every picture of the show
  step(dt) {
    this.fetch(); const want = this.on && this.ready; this.k += clamp((want ? 1 : 0) - this.k, -dt * 1.6, dt * 1.6); if (!this.ready) return; if (want && !this.eye.instant && this.past.length && this.eye.fresh()) this.look(); if (!this.to || this.S !== this.e.surface) return;
    this.here = this.body.step(this.to, dt, this.k); this.anybody = this.here > .002; if (this.anybody) this.busy = 1; else this.busy = Math.max(0, this.busy - dt * .25); this.meet(dt);
    // a little light everywhere, or there would be no shadow to see in the dark parts of a show: as much as this camera needs
    const need = this.seeing === undefined ? .02 : this.seeing < .5 ? .034 : this.seeing > .8 ? .010 : this.wash / Math.max(.01, this.k); this.wash += (this.k * (this.eye.instant ? .009 : need) - this.wash) * Math.min(1, dt * .9);
  }
  // who is there: one for each shape, where it is and how it goes
  meet(dt) {
    const { sw: w, sh: h, M } = this, n = w * h, asp = this.e.asp, seen = this.seen?.length === n ? this.seen.fill(0) : (this.seen = new Uint8Array(n)), old = this.folk, L = []; if (this.k > .05 && this.anybody) for (let i = 0; i < n; i++) { if (seen[i] || M[i] < .5) continue; const q = [i]; seen[i] = 1; let sx = 0, sy = 0, top = h; for (let a = 0; a < q.length; a++) { const j = q[a], x = j % w, y = j / w | 0; sx += x; sy += y; top = Math.min(top, y); for (const p of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (p >= 0 && p < n && !seen[p] && M[p] >= .5) { seen[p] = 1; q.push(p); } } if (q.length > n * .003) L.push({ x: ((sx / q.length + .5) / w - .5) * asp, y: (sy / q.length + .5) / h - .5, top: top / h - .5, size: q.length / n, vx: 0, vy: 0, sp: 0, still: 0 }); }
    for (const p of L) { let b = null, far = .25; for (const o of old) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < far && !o.taken) { far = d; b = o; } } if (b) { b.taken = true; const f = Math.min(1, dt * 7), k = Math.max(dt, .008); p.vx = b.vx + ((p.x - b.x) / k - b.vx) * f; p.vy = b.vy + ((p.y - b.y) / k - b.vy) * f; p.sp = Math.hypot(p.vx, p.vy); p.still = p.sp < .07 ? b.still + dt : 0; } } this.folk = L.sort((a, b) => b.size - a.size).slice(0, 8);
    // somebody who moves fast startles whatever is alive, now and then
    this.shy -= dt; this.fright = null; const f = L.reduce((a, b) => !a || b.sp > a.sp ? b : a, null); if (f && f.sp > .32 && this.shy < 0) { this.shy = .45; this.fright = f; }
  }
  // for whatever is worked out one by one: how much of somebody is there, which way is out, and how they move
  touch(x, y) { if (!this.M || this.k < .3) return 0; const { sw: w, sh: h, M } = this, X = (x / this.e.asp + .5) * w | 0, Y = (y + .5) * h | 0; return X > 0 && Y > 0 && X < w - 1 && Y < h - 1 ? M[this.i = Y * w + X] : 0; }
  out() { const { sw: w, N, i, vel } = this, a = N[i - 1] - N[i + 1], b = N[i - w] - N[i + w], l = Math.hypot(a, b); return l > 1e-4 ? [a / l, b / l, vel[i * 2], vel[i * 2 + 1]] : [0, -1, vel[i * 2], vel[i * 2 + 1]]; }
  free() { const G = this.e.gl, g = G.g; for (const k of ['whole', 'little']) { G.free(this[k]); this[k] = null; } this.body?.free(); this.body = this.tex = null; for (const q of this.asked) { g.deleteSync(q.s); g.deleteBuffer(q.b); } this.asked = []; this.on = this.ready = false; this.to = null; }
}
