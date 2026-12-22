// Recorded sounds, packed end to end in one mp3 with a map of where each one starts.
// The file opens with a click at 0.1 s: browsers disagree about how much silence they add when they decode an mp3, and the click says how much.
const cache = new Map();
export function loadBank(ctx, url) {
  const key = url + ctx.sampleRate; if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const [map, raw] = await Promise.all([fetch(url + '.json').then(r => { if (!r.ok) throw new Error('sound map ' + r.status); return r.json(); }), fetch(url + '.mp3').then(r => { if (!r.ok) throw new Error('sound ' + r.status); return r.arrayBuffer(); })]);
    const buf = await new Promise((ok, no) => { const q = ctx.decodeAudioData(raw, ok, no); q?.catch?.(no); }), d = buf.getChannelData(0); let k = 0, v = 0; for (let i = 0, n = buf.sampleRate * .28; i < n; i++) if (Math.abs(d[i]) > v) { v = Math.abs(d[i]); k = i; }
    const off = v > .2 ? k / buf.sampleRate - map._mark : 0; delete map._mark; for (const list of Object.values(map)) for (const s of list) s.t += off; return new Bank(buf, map);
  })(); cache.set(key, p); p.catch(() => cache.delete(key)); return p;
}
export class Bank {
  constructor(buf, map) { this.buf = buf; this.map = map; this.turn = {}; }
  // takes come round in a shuffled order, so the same one never plays twice running
  pick(key) { const L = this.map[key]; if (!L) return null; if (L.length < 2) return L[0]; const T = this.turn[key] ||= { bag: [], last: -1 }; if (!T.bag.length) { T.bag = L.map((_, i) => i).sort(() => Math.random() - .5); if (T.bag[0] === T.last) T.bag.push(T.bag.shift()); } T.last = T.bag.shift(); return L[T.last]; }
  near(key, m) { let b = null; for (const s of this.map[key] || []) if (!b || Math.abs(s.m - m) < Math.abs(b.m - m)) b = s; return b; }
  cut(s) { if (s.buf) return s.buf; const a = Math.round(s.t * this.buf.sampleRate), n = Math.round(s.d * this.buf.sampleRate), b = new AudioBuffer({ length: n, numberOfChannels: this.buf.numberOfChannels, sampleRate: this.buf.sampleRate }); for (let c = 0; c < b.numberOfChannels; c++) b.copyToChannel(this.buf.getChannelData(c).subarray(a, a + n), c); return s.buf = b; }
  // one shot into `out`; returns the pieces so a caller can shape it further
  play(ctx, out, s, { t = ctx.currentTime, gain = 1, rate = 1, pan = 0, low = 0, high = 0, from = 0, dur = 0, fade = .08, attack = 0 } = {}) {
    if (!s) return null; t = Math.max(t, ctx.currentTime); const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = this.buf; src.playbackRate.value = rate; let n = src;
    if (low) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.Q.value = .4; n.connect(f); n = f; } if (high) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = high; f.Q.value = .4; n.connect(f); n = f; }
    n.connect(g); n = g; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); n = p; } n.connect(out);
    const whole = (s.d - from) / rate, len = dur ? Math.min(dur + fade, whole) : whole; if (attack) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); } else g.gain.setValueAtTime(gain, t);
    if (dur && dur + fade < whole) { g.gain.setValueAtTime(gain, t + Math.max(attack, dur)); g.gain.setTargetAtTime(0, t + Math.max(attack, dur), fade / 3.2); }
    src.start(t, s.t + from, len * rate + .02); return { src, g, end: t + len };
  }
}
export const shot = (ctx, g) => { const n = ctx.createGain(); n.gain.value = g; return n; };
