// The Mutt (github.com/samuelling/the-mutt) writes the music; this keeps time and decides who plays.
// A piece never restarts: while nobody dances it circles a few bars, hushed; when someone dances, the whole band comes in and the tune moves on.
import { newPatch, addRow } from './vendor/mutt/blend.js'; import { compose } from './vendor/mutt/compose.js';

const ROLES = ['pad', 'comp', 'bass', 'lead', 'drums', 'perc'], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// how loud each role is in each mood
export const MIX = {
  off: {}, hush: { pad: .84, comp: .56, bass: .62, lead: .34 }, free: { pad: .8, comp: .72, bass: .75, lead: .85, drums: .5, perc: .5 },
  full: { pad: .85, comp: .95, bass: 1, lead: 1.12, drums: 1, perc: .95 }, last: { pad: 1, comp: .8, bass: .9, lead: 1, drums: .5, perc: .5 },
};
export function write(styles, seed, over = {}) {
  const p = newPatch(seed >>> 0); for (const s of styles) { const [id, w] = Array.isArray(s) ? s : [s, 1]; addRow(p, id, w); } Object.assign(p.overrides, over); const s = compose(p);
  const ev = s.events.map((e, i) => ({ t: e.t, d: e.d, n: e.n, v: e.v, gm: e.gm, role: s.tracks[e.tr].role, inst: s.tracks[e.tr].inst, i })).sort((a, b) => a.t - b.t); s.ev = ev;
  // what is sounding, beat by beat, so that anything else can be played in key
  const B = Math.ceil(s.beats) + 1, on = Array.from({ length: B }, () => new Map()); for (const e of ev) if (e.role !== 'drums' && e.role !== 'perc' && e.role !== 'lead') for (let b = Math.floor(e.t + .02), z = Math.min(B, Math.ceil(e.t + Math.max(e.d, .3) - .02)); b < z; b++) { const m = on[b], k = ((e.n % 12) + 12) % 12; m.set(k, (m.get(k) || 0) + e.v * Math.min(1, e.d)); }
  let last = [s.key ?? 0]; s.harm = on.map(m => { const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]); if (L.length >= 2) last = L.sort((a, b) => a - b); return last; }); const low = new Array(B).fill(null); for (const e of ev) if (e.role === 'bass') low[Math.min(B - 1, Math.round(e.t))] ??= e.n; let r = 36 + (s.key ?? 0); s.root = low.map(n => r = n ?? r);
  s.main = s.sections.filter(x => !/intro|outro/.test(x.role)); if (!s.main.length) s.main = s.sections; return s;
}
export class Conductor {
  constructor(ctx, play, { vamp = 8 } = {}) { this.ctx = ctx; this.play = play; this.vamp = vamp; this.song = null; this.pos = 0; this.i = 0; this.mix = MIX.off; this.lv = {}; for (const r of ROLES) this.lv[r] = 0; this.rate = 1; this.goal = 1; this.loop = null; this.running = false; this.timer = setInterval(() => this.tick(), 25); }
  get beat() { return this.song ? this.pos - (this.at - this.ctx.currentTime) * this.song.bpm / 60 * this.rate : 0; }
  get spb() { return 60 / ((this.song?.bpm || 90) * this.rate); }
  load(song, bar = null) { this.song = song; this.seek((bar ?? song.main[0].bar) * song.beatsPerBar); }
  seek(beat) { const E = this.song.ev; let a = 0, b = E.length; while (a < b) { const m = a + b >> 1; if (E[m].t < beat - .02) a = m + 1; else b = m; } this.i = a; this.pos = beat; }
  start(delay = .06) { this.at = this.ctx.currentTime + delay; this.running = true; }
  pause() { this.running = false; }
  mood(name, { rate = 1, glide = .35 } = {}) { this.mix = MIX[name]; this.goal = rate; this.glide = glide; }
  // circle the bars around here
  hold() { const s = this.song, b = s.beatsPerBar, bar = Math.floor(this.pos / b + 1e-6), sec = s.sections.findLast(x => x.bar <= bar) || s.sections[0], a = sec.bar + Math.floor((bar - sec.bar) / 4) * 4, z = Math.min(sec.bar + sec.bars, a + this.vamp); this.loop = [a * b, Math.max(a + 2, z) * b]; }
  // from the next beat on, a phrase begins
  strike() { if (!this.song) return this.ctx.currentTime; const s = this.song, b = s.beatsPerBar, t = this.ctx.currentTime + .03; this.loop = null; let bar = Math.floor(this.pos / b + 1e-6), sec = s.sections.findLast(x => x.bar <= bar) || s.sections[0]; if (/intro|outro/.test(sec.role)) { bar = s.main[0].bar; sec = s.main[0]; } const k = Math.ceil((bar - sec.bar) / 4 - 1e-6) * 4; bar = k >= sec.bars ? sec.bar + sec.bars : sec.bar + k; if (bar >= s.main.at(-1).bar + s.main.at(-1).bars) bar = s.main[0].bar; this.stop?.(t); this.seek(bar * b); this.at = Math.max(t, this.ctx.currentTime + .02); this.running = true; return this.at; }
  // jump to the closing bars
  close(bars = 4) { const s = this.song, o = s.sections.find(x => /outro/.test(x.role)), e = o || s.main.at(-1), b = s.beatsPerBar; this.loop = null; this.stop?.(this.ctx.currentTime + .03); this.seek((o ? o.bar : e.bar + e.bars - bars) * b); this.at = this.ctx.currentTime + .05; this.running = true; }
  chord(b = this.beat) { const s = this.song; if (!s) return [9, 0, 4]; return s.harm[clamp(Math.floor(b + .15), 0, s.harm.length - 1)]; }
  root(b = this.beat) { const s = this.song; return s ? s.root[clamp(Math.floor(b + .15), 0, s.root.length - 1)] : 45; }
  // the i-th chord tone counted up from a midi note
  tone(i, from = 60) { const C = this.chord(), n = C.length, L = []; for (let m = from; L.length <= i && m < from + 60; m++) if (C.includes(((m % 12) + 12) % 12)) L.push(m); return L[Math.min(i, L.length - 1)] ?? from; }
  tick() {
    const s = this.song, now = this.ctx.currentTime; if (!s || !this.running || this.ctx.state !== 'running') return; if (this.at < now - .25) this.at = now + .03; const end = now + (document.hidden ? 1.3 : .16), E = s.ev;
    while (this.at < end) {
      const h = .025; this.rate += (this.goal - this.rate) * Math.min(1, h / (this.glide || .3)); for (const r of ROLES) { const g = this.mix[r] || 0; this.lv[r] += (g - this.lv[r]) * Math.min(1, h / (g > this.lv[r] ? .10 : .30)); }
      const bps = s.bpm / 60 * this.rate, z = this.pos + bps * h, cut = this.loop && z >= this.loop[1] ? this.loop[1] : Math.min(z, s.beats);
      while (this.i < E.length && E[this.i].t < cut) { const e = E[this.i++]; if (this.mute) continue; const lv = this.lv[e.role]; if (lv < .05) continue; const soft = this.mix === MIX.hush; if (soft && this.thin(e)) continue; this.play(e, this.at + Math.max(0, e.t - this.pos) / bps, Math.max(.06, e.d / bps), lv, soft); }
      if (cut < z) { const over = z - cut; if (this.loop) { this.seek(this.loop[0]); this.pos += over; } else if (this.done) { const f = this.done; this.done = null; f(); if (!this.running) return; } else { this.seek(s.main[0].bar * s.beatsPerBar); this.pos += over; } } else this.pos = z; this.at += h;
    }
  }
  // hushed: only what falls on the beat, and long notes of the tune
  thin(e) { const b = e.t % this.song.beatsPerBar, near = Math.abs(b - Math.round(b)) < .12; if (e.role === 'lead') return e.d < .9; if (e.role === 'comp') return !near || (e.n * 7 + Math.floor(e.t) * 5) % 3 === 0 && this.song.bpm > 100; if (e.role === 'bass') return !near || Math.round(b) % this.song.beatsPerBar !== 0; return false; }
  dispose() { clearInterval(this.timer); this.running = false; }
}
