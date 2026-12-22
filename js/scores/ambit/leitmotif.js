// Leitmotif (Score.swift and LeitmotifModel.swift in github.com/samuelling/aether, Ambit/LeitmotifName). On the phone it sings the names your phone looks up, each always to the same few notes; servers of one company share a motif and differ in its last note.
// Here it sings the names of the satellites as they climb overhead, by the same rule: a family shares the motif, its number turns the ending. Starlink, which is everywhere, is only whispered, as trackers are there.
import { mtof } from '../vendor/orbitakt/model.js';
import { FAM } from '../vendor/orbitakt/catalog.js';
const M64 = (1n << 64n) - 1n, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const fnv = s => { let h = 0xcbf29ce484222325n; for (const b of new TextEncoder().encode(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & M64; return h; };
class Mix { constructor(s) { this.s = s; } next() { this.s = (this.s + 0x9E3779B97F4A7C15n) & M64; let z = this.s; z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M64; z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M64; return z ^ (z >> 31n); } int(n) { return Number(this.next() % BigInt(n)); } }
export const kin = n => n.match(/^[^\d\s(-]+/)?.[0] || n.split(/[\s-]/)[0];
export function motif(kind, name) {
  const r = new Mix(fnv(kind)), count = 2 + r.int(3), moves = [1, -1, 2, -2, 3, 0, 1, -1, 4, -3], short = [1, 1, 2, 1, 3, 2], N = []; let d = [0, 2, 4][r.int(3)]; for (let i = 0; i < count; i++) { if (i) d += moves[r.int(10)]; N.push({ d, e: i === count - 1 ? [2, 3, 4][r.int(3)] : short[r.int(6)] }); }
  if (name !== kind) { const v = new Mix(fnv(name)), n = N.length - 1; N[n].d += [1, -1, 2, 0][v.int(4)]; if (v.int(4) === 0) N.push({ d: N[n].d + 1, e: 1 }); } return N;
}

export class Names {
  constructor(node) { this.node = node; this.wait = []; this.hush = []; this.free = 0; this.sang = -4; this.hum = 0; this.softAt = -9; this.up = null; this.said = new Map(); this.sung = []; this.whispers = []; this.bpm = 72; this.clock = { b: 0, at: 0 }; node.port.onmessage = e => { this.clock = { b: e.data.b, at: performance.now() / 1000 }; }; }
  beat(now = performance.now() / 1000) { return this.clock.b + Math.min(.4, now - this.clock.at) * this.bpm / 60; }
  // who has just climbed overhead
  look(blips, over, k, now) {
    const here = new Set(), first = !this.up; this.crowd = clamp(blips.filter(b => b.el > 30).length / 260); for (const b of blips) { const gate = b.fam === FAM.SWARM ? 58 : b.fam === FAM.LEO || b.fam === FAM.CREW ? 42 : 55; if (b.el < gate - (this.up?.has(b.i) ? 4 : 0)) continue; here.add(b.i); if (!first && !this.up.has(b.i)) this.hear(b, over); } this.up = here;
    // a quiet spell: someone already up there, or with no satellites a star, is named instead
    if (this.beat(now) - Math.max(this.sang, this.asked || 0) > (first ? 0 : 13) && !this.wait.length) { this.asked = this.beat(now); for (const [q, t] of this.said) if (now - t > 240) this.said.delete(q); const C = blips.filter(b => b.el > 35 && b.fam !== FAM.SWARM && !this.said.has(b.i)); if (C.length) this.hear(C[Math.floor(Math.random() * C.length)], over); else if (k?.sky) this.star(k); }
  }
  hear(b, over) { const name = (over.names[b.i] || 'UNKNOWN').replace(/\s*(\[.*\])?\s*$/, ''), family = kin(name), it = { i: b.i, text: name, family, soft: b.fam === FAM.SWARM, low: b.fam === FAM.NAV || b.fam === FAM.BELT || b.fam === FAM.OTHER, pan: Math.sin(b.az * Math.PI / 180) * Math.cos(b.el * Math.PI / 180) * .9 }; if (it.soft) { if (this.hush.length < 6) this.hush.push(it); return; } if (this.wait.some(q => q.family === family)) return; this.wait.push(it); if (this.wait.length > 6) this.wait.shift(); }
  star(k) { const m = k.sky, S = k.dat.S, C = k.dat.names.filter(([n, i]) => n !== 'Toliman' && !this.said.has(n) && m[2] * S[i * 6] + m[5] * S[i * 6 + 1] + m[8] * S[i * 6 + 2] > .5); if (!C.length) return; const [n, i] = C[Math.floor(Math.random() * C.length)]; this.wait.push({ id: n, d: [S[i * 6], S[i * 6 + 1], S[i * 6 + 2]], text: n, family: n, pan: 0 }); }
  pitch(d, reg) { const { root, steps } = this.key, n = steps.length, q = d + this.chord, o = Math.floor(q / n); let m = 60 + root + 12 * (reg + o) + steps[((q % n) + n) % n]; while (m > 100) m -= 12; while (m < 36) m += 12; return mtof(m); }
  tick(now, { key, chord, bpm, on }) {
    this.key = key; this.chord = chord; if (Math.abs(bpm - this.bpm) > .02) { this.bpm = bpm; } const lv = .25 + .55 * (this.crowd ?? .3); this.node.port.postMessage({ t: 'set', v: { bpm: this.bpm, bright: lv, breath: .15 + .45 * (this.crowd ?? .3), master: on ? 1 : 0 } }); if (!on) { this.wait.length = Math.min(this.wait.length, 2); this.hush = []; return; }
    const b0 = this.beat(now); if (this.free < b0) this.free = b0; const vel = .42 + .4 * lv, put = (beat, f, v, beats, pan) => this.node.port.postMessage({ t: 'lead', beat, f, vel: v, beats, pan });
    if (this.free - b0 < 1 && this.wait.length) { // one name at a time, from the next eighth note
      const it = this.wait.shift(), M = motif(it.family, it.text), N = this.wait.length >= 3 ? M.slice(0, 2).map(q => ({ d: q.d, e: 1 })) : M; let b = Math.max(this.free, Math.ceil((b0 + .35) * 2) / 2); const at = []; N.forEach((q, i) => { put(b, this.pitch(q.d, it.low ? -1 : 0), vel * (it.low ? .7 : 1) * (i ? .85 : 1), q.e / 2, it.pan); at.push(b); b += q.e / 2; }); this.free = b + .5; this.sang = b; this.said.set(it.i ?? it.id, now); this.sung.push({ ...it, at, end: b });
    } else if (!this.wait.length && lv > .4 && b0 - this.sang > 8 && b0 >= this.hum && this.free - b0 < 1) { const b = Math.max(this.free, Math.ceil(b0)); put(b, this.pitch(0, -1), .25 + .2 * lv, 4, 0); this.free = b + 4; this.hum = b + 8; }
    if (this.hush.length && this.softAt - b0 < 1.5) { const it = this.hush.shift(); let b = Math.max(this.softAt + .5, Math.ceil((b0 + .2) * 4) / 4); if (b % .5 === 0) b += .25; const r = new Mix(fnv(it.text)); this.node.port.postMessage({ t: 'soft', beat: b, f: this.pitch(r.int(7), 2), vel: .5 + .2 * r.int(3), pan: it.pan }); this.softAt = b; this.whispers.push({ i: it.i, b }); }
    this.sung = this.sung.filter(s => b0 - s.end < 6); this.whispers = this.whispers.filter(s => b0 - s.b < 4);
  }
  // for the sky: the name shows as its first note lands and stays a moment after the last
  show(lag = 0) { const b = this.beat() - lag * this.bpm / 60, s = 60 / this.bpm; return this.sung.map(q => { const a = (b - q.at[0]) * s, z = (b - q.end) * s; return { i: q.i, d: q.d, text: q.text, level: clamp((a + .25) / .5) * (z > .8 ? Math.exp(-(z - .8) / .9) : 1), ages: q.at.map(x => (b - x) * s).filter(x => x >= 0) }; }).filter(q => q.level > .01); }
  murmur(lag = 0) { const b = this.beat() - lag * this.bpm / 60; return this.whispers.map(w => ({ i: w.i, age: (b - w.b) * 60 / this.bpm })).filter(w => w.age >= 0); }
}
