// Aether (FieldModel.swift in github.com/samuelling/aether). There, every Bluetooth device near the phone is a tape loop: a phrase of one to three notes, always the same for that device, coming round every 14 to 30 seconds,
// louder the stronger its signal. A web page cannot hear Bluetooth, so here the devices are the stars. Brightness, already a logarithmic scale like decibels, is the signal; a star near the horizon twinkles, and its tape wobbles.
import { mtof } from '../vendor/orbitakt/model.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), D = Math.PI / 180;
// the roots its pad drifts through, for each of the nine scales the suite shares
const WALK = [[0, 4, 1, 3], [0, 2, 4, 1], [0, 5, 3, 4], [0, 5, 2, 6], [0, 3, 6, 3], [0, 1, 5, 1], [0, 1, 0, 2], [0, 3, 1, 4], [0, 3, 1, 2]], VOICES = 64, SINGERS = 10;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
function phrase(seed, size) {
  let x = (seed | 1) >>> 0; const next = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 8; }, unit = () => (next() % 10000) / 10000, len = 1 + next() % 3, span = Math.max(1, size * 2); let d = next() % span; const deg = [d]; while (deg.length < len) { d = clamp(d + [-2, -1, 1, 2, 3][next() % 5], 0, span + 1); deg.push(d); }
  const period = 14 + 16 * unit(), gap = period / len, on = [], dur = []; for (let k = 0; k < len; k++) { on.push(k * gap + 1.2 * unit()); dur.push(2.5 + 3.5 * unit()); } return { deg, on, dur, period, phase: unit() };
}
const degree = (steps, base, d) => { const n = steps.length; d = Math.max(0, d); return base + 12 * Math.floor(d / n) + steps[d % n]; };

export class Field {
  constructor(node) { this.node = node; this.em = new Map(); this.slot = Array(SINGERS).fill(null); this.pos = Array(SINGERS).fill(-1); this.pool = Array.from({ length: VOICES }, () => ({ at: -1e9, s: null })); this.notes = []; this.bpm = 66; this.air = 0; this.chord = 0; this.serial = -1; this.every = 32; this.heard = 0; this.t1 = 0; this.t2 = 0; }
  // who is up, and how loud: about once a second
  gather(k, wind) {
    const S = k.dat.S, m = k.sky; this.heard = 0; const put = (id, mag, d, e) => { const up = e[2]; let s = this.em.get(id); if (up < .03) { if (s) s.want = 0; return; } const alt = Math.asin(up) / D, X = 1 / (up + .15 * (alt + 3.885) ** -1.253), want = clamp((2.7 - mag - .25 * (X - 1)) / 4.2) * clamp((alt - 2) / 6); if (!s) { if (want < .03) return; this.em.set(id, s = { id, seed: hash(id), level: 0 }); } const q = k.see(e); Object.assign(s, { d, e, want, seen: q.z > -.5 && Math.abs(q.x) < k.half[0] && Math.abs(q.y) < k.half[1], shake: clamp(.08 + 1.1 * (1 - up) ** 2.2 * (.5 + wind / 30)) }); if (want > .03) this.heard++; };
    for (let i = 0; i < k.dat.n && k.dat.mag[i] < 2.7; i++) { const x = S[i * 6], y = S[i * 6 + 1], z = S[i * 6 + 2]; put(`${k.dat.ra[i].toFixed(1)},${k.dat.de[i].toFixed(1)}`, k.dat.mag[i], [x, y, z], [0, 1, 2].map(j => m[j] * x + m[3 + j] * y + m[6 + j] * z)); } for (const b of k.bodies) put(b.n, b.mag, null, b.d);
  }
  tick(now, dt, { k, key, wind, gust, day, on }) {
    const steps = key.steps; if (k?.sky && now - this.t1 > 1) { this.t1 = now; this.gather(k, wind); } for (const [id, s] of this.em) { s.level += (s.want - s.level) * (1 - Math.exp(-dt * 30 / 7.8)); if (!s.want && s.level < .004) this.em.delete(id); }
    // tempo: how fast the field flickers, folded by octaves to sit between 44 and 104. Stars flicker with the wind.
    const raw = 60 * (.7 + .09 * wind); let to = this.bpm, near = 9; for (let q = -4; q < 8; q++) { const c = raw / 2 ** q, d = Math.abs(Math.log2(c / this.bpm)); if (c >= 44 && c <= 104 && d < near) { near = d; to = c; } } this.bpm *= 2 ** Math.round(Math.log2(to / this.bpm)); this.bpm += (to - this.bpm) * (1 - Math.exp(-dt / 12)); this.air += (clamp(gust * (.35 + wind / 25)) - this.air) * (1 - Math.exp(-dt / .65));
    // ten may sing at once, brightest first; one that is singing keeps its place a little longer than it deserves
    const rank = s => s.level + (this.slot.includes(s) ? .06 : 0) + (s.seen ? .22 : 0), top = [...this.em.values()].filter(s => s.level > .03).sort((a, b) => rank(b) - rank(a)).slice(0, SINGERS), base = 60 + key.root; this.slot.forEach((s, i) => { if (s && !top.includes(s)) { this.slot[i] = null; this.pos[i] = -1; } }); for (const s of top) if (!this.slot.includes(s)) { const i = this.slot.indexOf(null); if (i >= 0) { this.slot[i] = s; this.pos[i] = -1; } }
    const soft = 1 / Math.sqrt(Math.max(1, top.length / 6)); this.slot.forEach((s, i) => { if (!s) return; if (s.size !== steps.length) { s.size = steps.length; s.ph = phrase(s.seed, steps.length); } const p = s.ph, pos = (now / p.period + p.phase) % 1 * p.period, was = this.pos[i]; this.pos[i] = pos; if (was < 0 || !on) return; const n = Math.min(p.deg.length, Math.max(1, Math.ceil(s.level * p.deg.length))); for (let q = 0; q < n; q++) { const o = p.on[q]; if (was <= pos ? o > was && o <= pos : o > was || o <= pos) this.sing(s, degree(steps, base, p.deg[q]), p.dur[q], soft, now); } });
    if (now - this.t2 > .1) { this.t2 = now; const m = { t: 'live', v: [], live: [], wow: [] }; this.pool.forEach((v, i) => { if (v.s && now - v.at < 32) { m.v.push(i); m.live.push(.45 + .55 * v.s.level); m.wow.push(v.s.shake * 28); } }); if (m.v.length) this.node.port.postMessage(m); }
    const W = WALK[key.scale] || WALK[0], ser = Math.floor(now / this.every), r = W[ser % W.length]; if (ser !== this.serial || key.root !== this.was || now - (this.t3 || 0) > .25) { this.t3 = now; this.was = key.root; if (ser !== this.serial) { this.serial = ser; this.turned = true; } this.chord = r; const b = 48 + key.root, thick = clamp(this.heard / 60), f = [degree(steps, b, r) - 12, degree(steps, b, r + 2), degree(steps, b, r + 4), degree(steps, b, r) + 12].map(mtof); this.node.port.postMessage({ t: 'bed', f, amp: .3 + .5 * thick, cut: Math.max(0, .15 + .25 * thick + .6 * this.air + .15 * (day - .5)) }); }
    this.notes = this.notes.filter(n => now - n.at < n.dur + 9);
  }
  sing(s, midi, dur, soft, now) { let v = 0; for (let i = 1; i < VOICES; i++) if (this.pool[i].at < this.pool[v].at) v = i; this.pool[v] = { at: now, s }; this.node.port.postMessage({ t: 'note', v, f: mtof(midi), vel: (.35 + .65 * s.level) * soft, b: .2 + .8 * s.level, dur, pan: s.seed % 1000 / 1000 * 1.6 - .8, live: .45 + .55 * s.level, wow: s.shake * 28 }); this.notes.push({ s, at: now, dur }); }
  // how bright each singing star should swell just now, following its note: two seconds up, held, then away
  glow(now) { const G = new Map(); for (const n of this.notes) { const t = now - n.at, up = Math.min(1, 1.3 * (1 - Math.exp(-t / 1.6))), e = up * (t > n.dur + 2.3 ? Math.exp(-(t - n.dur - 2.3) / 2.1) : 1) * (.45 + .55 * n.s.level); G.set(n.s, Math.min(1.15, (G.get(n.s) || 0) + e)); } return [...G].map(([s, level]) => ({ d: s.d, e: s.d ? null : s.e, level })); }
}
