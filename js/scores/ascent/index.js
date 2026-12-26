// Ascent: made for FlowScape. The writing (compose.js) runs a couple of seconds ahead, the instrument (dsp.js) plays it, and the light on the wall reads the same page at the same moment.
import { Composer } from './compose.js';
const FILE = new URL('./dsp.js', import.meta.url), ready = new Map(), AHEAD = 2.4;
// drums, a cymbal and the wave tables take about a second to work out, so a helper does it off to one side
const prepare = (sr, seed) => { if (!ready.has(sr)) { const p = new Promise((ok, no) => { const w = new Worker(FILE, { type: 'module' }); w.onmessage = e => { ok(e.data); w.terminate(); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'helper')); }; w.postMessage({ sr, seed }); }).catch(() => import(FILE).then(m => m.make(sr, seed))); ready.set(sr, p); p.catch(() => ready.delete(sr)); } return ready.get(sr); };
export async function ascent(ctx, out, { seed = 1 } = {}) { ctx.__ascent ||= ctx.audioWorklet.addModule(FILE); const [made] = await Promise.all([prepare(ctx.sampleRate, 7), ctx.__ascent]); return new Score(ctx, out, made, seed); }

class Score {
  constructor(ctx, out, made, seed) {
    Object.assign(this, { ctx, seed, show: [], due: [], t0: 0, running: false }); this.out = ctx.createGain(); this.out.connect(out); this.node = new AudioWorkletNode(ctx, 'fs-ascent', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { seed, made } }); this.node.connect(this.out); this.c = new Composer(seed); this.timer = setInterval(() => this.write(), 60);
  }
  send(E) { this.node.port.postMessage(E); }
  begin(wait = false) { this.t0 = this.ctx.currentTime + .15; this.c.wait = wait; this.running = true; this.write(); }
  write() {
    if (!this.running || this.ctx.state !== 'running') return; const c = this.c, now = this.ctx.currentTime; if (c.T[c.b] + this.t0 < now - 1) this.t0 = now + .1 - c.T[c.b];   // the machine slept: carry on from here
    while (c.T[c.b] + this.t0 < now + AHEAD) { const r = c.beat(), E = r.events.map(e => ({ ...e, t: e.t + this.t0 })); this.send(E); if (c.now && c.now !== this.stood) { this.stood = c.now; this.show.push({ k: 'tone', t: r.t + this.t0, pcs: c.now.pcs, root: c.now.root }); (this.harm ||= []).push(this.show.at(-1)); } for (const e of E) if (e.k === 'arp' || e.k === 'bell' || e.k === 'hit' || ((e.k === 'bass' || e.k === 'lead') && e.m != null)) this.show.push(e); if (r.sec.chords.some(q => q.at === r.b)) this.show.push({ k: 'chord', t: r.t + this.t0, first: r.b === r.sec.at, of: r.sec.name }); this.show.sort((a, b) => a.t - b.t); }
  }
  // Go somewhere now rather than when the page says so: what is already written past that moment is torn up
  jump(name, wait = .06) { const c = this.c, now = this.ctx.currentTime, at = now + wait; this.send({ clear: at }); this.show = this.show.filter(e => e.t < at); this.harm = this.harm?.filter(e => e.t < at); this.stood = null; c.leap(name, at - this.t0); if (!this.running) { this.running = true; } this.write(); }
  // set off on the way up: at the next beat, unless it is already climbing
  rise() { const a = this.c.arc(Math.max(0, this.heard() - this.t0)); if (a.name === 'climb' || a.name === 'stir' || a.name === 'hold') return false; const c = this.c, t = this.ctx.currentTime - this.t0; let b = c.b; while (b > 0 && c.T[b - 1] > t + .12) b--; this.jump('stir', Math.max(.06, c.T[b] - t)); return true; }
  // What is being heard right now, and what is on its way. The light needs a moment to reach the wall, so it is told a little early
  heard() { const c = this.ctx; return c.currentTime - Math.min(.35, c.outputLatency || c.baseLatency || .02) + .045; }
  arc() { const t = this.heard(), a = this.c.arc(Math.max(0, t - this.t0)); a.due = []; while (this.show.length && this.show[0].t <= t) a.due.push(this.show.shift()); a.soon = this.show; a.now = t; return a; }
  // the parts of the game, for when she dances to it
  scene(name) {
    const t = this.ctx.currentTime; if (name === 'off') { this.running = false; this.send({ clear: t }); this.send([{ t, k: 'hush', r: 1.2 }]); this.out.gain.setTargetAtTime(0, t + 1.2, .8); return; }
    if (name === 'free') return this.begin(false); if (name === 'title' || name === 'plan' || name === 'rest') { if (!this.running) return this.begin(true); this.c.wait = true; if (name !== 'title') this.jump('drift', .05); } if (name === 'dance') { this.c.wait = false; if (!this.running) this.begin(); this.jump('climb', .05); } if (name === 'bloom') { this.c.wait = true; this.jump('arrive', .05); } if (name === 'end') { this.c.wait = false; this.jump('glow', .05); }
  }
  // the chord that is being heard. The writing is a couple of seconds ahead of that
  tone(i, from = 60) { const H = this.harm || [], t = this.ctx.currentTime + .03; while (H.length > 1 && H[1].t <= t) H.shift(); const P = H[0]?.pcs || this.c.now?.pcs || [0, 4, 7], L = []; for (let m = from; L.length <= i && m < from + 60; m++) if (P.includes(((m % 12) + 12) % 12)) L.push(m); return L[Math.min(i, L.length - 1)] ?? from; }
  accent(kind, { i = 0, last, x = 0 } = {}) { const t = this.ctx.currentTime + .01, ring = (n, v, d = 0) => ({ t: t + d, k: 'bell', m: this.tone(n, 74), v, pan: x }); if (kind === 'cut') this.send([ring(i + 1, .8), ring(i + 3, .5, .07), { t, k: 'hit', of: last ? 'big' : 'far', v: last ? .8 : .45, wet: .6 }]); if (kind === 'mark') this.send([ring(i + 1, .4)]); if (kind === 'lily') this.send([ring(i + 2, .35)]); if (kind === 'hint' || kind === 'mercy') this.send([0, 1, 2, 3].map(j => ring(j, .4, j * .12))); if (kind === 'seen') this.send([{ t, k: 'hit', of: 'big', v: .7, wet: .7 }, { t, k: 'bass', m: 25, v: .9, a: .02 }, { t: t + 1.6, k: 'bass', m: null, r: .8 }]); }
  skate() {} line() {} level() {}
  close() { this.scene('off'); clearInterval(this.timer); setTimeout(() => { this.send('close'); this.node.disconnect(); this.out.disconnect(); }, 4600); }
}
