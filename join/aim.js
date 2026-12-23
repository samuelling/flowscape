// How a phone is held, about sixty times a second, as two arrows in the room: where its top edge points, and where its back looks. Either can be the laser. Which one it is, and what that means on the wall, js/remote.js finds out from two presses at two lights.
// Arrows, not angles, because somebody lying on the floor under a planetarium points straight up, where angles go wild.
const D = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// z is up; the rest only has to stay the same for as long as the page is open. up: the way up, seen from the phone
export function axes(alpha, beta, gamma) {
  const a = alpha * D, b = beta * D, g = gamma * D, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  return { edge: [-cb * sa, ca * cb, sb], back: [-(cg * sa * sb + ca * sg), -(sa * sg - ca * cg * sb), -(cb * cg)], up: [-cb * sg, sb, cb * cg] };
}

// Still when the hand is still, quick when it is quick (Casiez's one euro filter), on both arrows at once
class Steady {
  constructor(low = 1.5, quick = 8.5, slope = 1.2) { Object.assign(this, { low, quick, slope }); this.x = null; }
  // t in ms, p: the six numbers
  put(t, p) {
    if (!this.x || t - this.t > 400) { this.t = t; this.x = p.slice(); this.raw = p; this.v = p.map(() => 0); this.fast = p.map(() => 0); this.speed = 0; return this.x; }
    const dt = Math.max(1e-3, (t - this.t) / 1000), k = f => 1 - Math.exp(-2 * Math.PI * f * dt), ks = k(this.slope), kf = k(6), len = q => Math.max(Math.hypot(q[0], q[1], q[2]), Math.hypot(q[3], q[4], q[5])); this.t = t;
    for (let i = 0; i < 6; i++) { const v = (p[i] - this.raw[i]) / dt; this.v[i] += (v - this.v[i]) * ks; this.fast[i] += (v - this.fast[i]) * kf; } this.speed = len(this.fast); const a = k(this.low + this.quick * Math.max(len(this.v), this.speed - .3)); for (let i = 0; i < 6; i++) this.x[i] += (p[i] - this.x[i]) * a; this.raw = p; return this.x;
  }
}

export class Aim {
  // lead: how many seconds to look ahead, because the wall hears of everything a little late
  constructor({ lead = .028 } = {}) { this.lead = lead; this.f = new Steady(); this.past = []; this.off = null; this.free = 0; this.held = null; this.token = Math.round(Math.random() * 1e6) / 1e6; this.last = 0; this.out = null; this.A = null; }
  feed(alpha, beta, gamma, t) {
    if (alpha === null || beta === null || gamma === null || alpha === undefined) return null; const A = this.A = axes(alpha, beta, gamma), f = this.f, x = f.put(t, [...A.edge, ...A.back]), l = this.lead * clamp((f.speed - .14) / .55, 0, 1); this.last = t; let p = x.map((v, i) => v + f.fast[i] * l);
    this.past.push([t, p]); while (this.past.length > 2 && t - this.past[0][0] > 400) this.past.shift();
    // A thumb coming down, or lifting, knocks the phone. For that moment the light stays where it was, and then it slides back under the hand
    if (this.held) { if (t < this.free) p = this.held; else { this.off = this.held.map((v, i) => v - p[i]); this.held = null; this.gone = t; } } if (this.off) { const k = Math.exp(-(t - this.gone) / 110); if (k < .01) this.off = null; else p = p.map((v, i) => v + this.off[i] * k); }
    return this.out = p;
  }
  // how it was held a moment ago
  ago(ms) { const P = this.past; if (!P.length) return this.out; const t = P.at(-1)[0] - ms; for (let i = P.length - 1; i >= 0; i--) if (P[i][0] <= t) return P[i][1]; return P[0][1]; }
  // the thumb has just come down (or gone up): hold on to where it was before that
  knock(ms = 70) { if (!this.out) return; this.held = this.held || (this.off ? this.out : this.ago(45)); this.off = null; this.free = this.last + ms; this.out = this.held; }
  // it has been away, and nothing from before counts
  forget() { this.f.x = null; this.past = []; this.held = this.off = null; }
  // for the wall: the edge's arrow, then the back's
  get arrows() { const o = this.out; if (!o) return null; const a = Math.hypot(o[0], o[1], o[2]) || 1, b = Math.hypot(o[3], o[4], o[5]) || 1; return [o[0] / a, o[1] / a, o[2] / a, o[3] / b, o[4] / b, o[5] / b]; }
}
