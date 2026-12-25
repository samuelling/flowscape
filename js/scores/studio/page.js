// What every composer in this folder has in common: chance that can be repeated, parts with a beginning and an end, a clock that may breathe, chords, and how to lay them out for a few voices.
// Pure and seeded: a page is handed out one beat at a time as a list of things for the studio to do, so it can be read and tested without a sound being made.
export const mod = (a, n = 12) => ((a % n) + n) % n, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), curve = (a, b, k) => a * (b / a) ** clamp(k);
// chords, as steps above their root. What gives each its color comes first, because a voicing may leave the last ones out
export const KIND = { maj: [4, 0, 7], add9: [4, 2, 0, 7], maj7: [4, 11, 7, 0], maj9: [4, 11, 2, 7, 0], lyd: [4, 6, 11, 2, 7, 0], six: [4, 9, 0, 7], six9: [4, 9, 2, 7, 0], min: [3, 0, 7], madd9: [3, 2, 0, 7], m7: [3, 10, 7, 0], m9: [3, 10, 2, 7, 0], m11: [3, 10, 5, 2, 7, 0], m6: [3, 9, 0, 7], m69: [3, 9, 2, 7, 0], sus2: [2, 0, 7], sus4: [5, 0, 7], sus9: [5, 10, 2, 7, 0], dom: [4, 10, 0, 7], dom9: [4, 10, 2, 7, 0], dom13: [4, 10, 9, 2, 0], alt: [4, 10, 1, 8, 0], dim: [3, 6, 0], dim7: [3, 6, 9, 0], half: [3, 6, 10, 0], aug: [4, 8, 0] };
export class Page {
  constructor(seed = 1) { let s = (seed * 2654435761 >>> 0) || 1; this.u = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; for (let i = 0; i < 6; i++) this.u(); this.seed = seed; this.b = 0; this.T = [0]; this.secs = []; this.last = {}; this.trip = 0; this.wait = false; }
  pick(a) { return a[Math.floor(this.u() * a.length)]; }
  any(w) { let r = this.u() * w.reduce((a, b) => a + b[1], 0); for (const [v, p] of w) if ((r -= p) <= 0) return v; return w[0][0]; }
  // one of these, but not the one it was last time
  other(k, A) { const was = this.last['?' + k]; let i = Math.floor(this.u() * A.length); if (A.length > 1 && i === was) i = (i + 1 + Math.floor(this.u() * (A.length - 1))) % A.length; this.last['?' + k] = i; return A[i]; }
  r(a, b) { return a + (b - a) * this.u(); }
  mixed(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(this.u() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  sec(b) { return this.secs.findLast(s => s.at <= b) || this.secs[0]; }
  time(b) { const i = Math.floor(b), n = this.T.length - 1; if (i >= n) return this.T[n] + (b - n) * (n ? this.T[n] - this.T[n - 1] : 1); return this.T[i] + (b - i) * (this.T[i + 1] - this.T[i]); }
  spell(key, c) { const [r, kind, bass] = c, root = mod(key + r), K = KIND[kind]; return { root, kind, pcs: K.map(x => mod(root + x)), color: K.slice(0, 2).map(x => mod(root + x)), bass: mod(key + (bass ?? r)) }; }
  // the nearest note of some kind to where one would like to be
  near(pcs, m, lo = 0, hi = 127) { let b = null; for (let k = lo; k <= hi; k++) if (pcs.includes(mod(k)) && (b === null || Math.abs(k - m) < Math.abs(b - m))) b = k; return b ?? m; }
  ladder(pcs, lo, hi) { const L = []; for (let m = lo; m <= hi; m++) if (pcs.includes(mod(m))) L.push(m); return L; }
  // what may stand above a chord: under a major seventh, the root would grind against it
  upper(ch) { return ch.pcs.includes(mod(ch.root + 11)) && ch.pcs.length > 3 ? { ...ch, pcs: ch.pcs.filter(p => p !== ch.root) } : ch; }
  // of all the ways to lay a chord out, the one that moves least from the last, keeps clear water between low notes and puts the top note where the line wants it
  lay(ch, n, lo, hi, top, prev) {
    const pool = this.ladder(ch.pcs, lo, hi); let best = null, low = 1e9; const V = new Array(n), go = (k, i) => {
      if (k === n) { let c = Math.abs(V[n - 1] - top) * .9; const have = new Set(V.map(m => mod(m))); for (const p of ch.color) if (!have.has(p)) c += 14; for (const p of ch.pcs) if (!have.has(p)) c += 3; for (let j = 0; j < n; j++) { if (prev && prev[j] !== undefined) c += Math.min(9, Math.abs(V[j] - prev[j])) * 1.05; if (j) { const d = V[j] - V[j - 1]; if (d === 1) c += V[j - 1] > 62 ? 4 : 14; else if (d === 2 && V[j - 1] < 57) c += 7; if (V[j - 1] < 52 && d < 5) c += 8; if (d > 9) c += (d - 9) * 1.5; if (mod(d) === 0 && ch.color.includes(mod(V[j]))) c += 3; for (let i = 0; i < j - 1; i++) if (V[j] - V[i] === 13 || V[j] - V[i] === 1) c += 9; } } if (c < low) { low = c; best = V.slice(); } return; }
      for (let j = i; j < pool.length - (n - k - 1); j++) { V[k] = pool[j]; go(k + 1, j + 1); } }; if (pool.length >= n) go(0, 0); return best || pool.slice(0, n);
  }
  // a value of the desk, sent only when it has really changed
  dial(E, t, p, v, d = .1, x = false) { const w = this.last['$' + p]; if (w !== undefined && Math.abs(w - v) < Math.abs(v) * .008 + 1e-4) return; this.last['$' + p] = v; E.push({ t, k: 'set', p, v, d, x }); }
  // which beat a moment is in, and how far through it
  count(t) { const T = this.T; let i = T.length - 1; while (i > 0 && T[i] > t) i--; const d = (T[i + 1] ?? T[i] + (i ? T[i] - T[i - 1] : 1)) - T[i]; return i + clamp((t - T[i]) / Math.max(.01, d)); }
  // where the music is at a moment: which part, how far through it, how taut, how open, and how long until it arrives
  arc(t) { let s = this.secs[0]; for (const q of this.secs) if (this.time(q.at) <= t) s = q; const a = this.time(s.at), z = this.time(s.end), k = clamp((t - a) / Math.max(.01, z - a)), age = t - a, next = this.secs.find(q => q.name === 'arrive' && this.time(q.at) > t), f = this.feel(s, k, age); return { name: s.name, part: s.part, word: s.word, k, age, len: z - a, tension: f[0], open: f[1], until: next ? this.time(next.at) - t : Infinity, key: s.key ?? 0, trip: this.trip, soft: this.soft, beat: this.count(t) - (this.zero || 0) }; }
  feel(s, k, age) { return [{ drift: .06 + .05 * Math.sin(age * .2), stir: mix(.1, .28, k), climb: mix(.28, 1, k ** 1.25), hold: 1, arrive: 0, glow: 0 }[s.name] ?? 0, { arrive: .5 + .5 * Math.exp(-age / 24), glow: .5 * (1 - ease(k)) }[s.name] ?? 0]; }
}
