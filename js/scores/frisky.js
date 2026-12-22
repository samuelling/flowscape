// The music box from Frisky (github.com/samuelling/musicbox): every tine, pin, gear and the mainspring are simulated.
// The Mutt writes the tune, Frisky pins it to a cylinder. Drawing a line winds the key; when she dances the brake comes off; afterwards it runs down.
import { write } from './conductor.js'; import { ambient } from './vendor/frisky/melody/ambient.js';
const V = new URL('./vendor/frisky/', import.meta.url), NIGHT = { minor: 3, harmonic: 4 };
const TUNES = [{ s: ['waltz'], o: { modes: NIGHT, tempo: 126 }, bars: 24 }, { s: ['baroque'], o: { modes: NIGHT, tempo: 84, meter: { '3/4': 1 } }, bars: 16 }, { s: ['waltz', 'klezmer'], o: { modes: { harmonic: 3, hijaz: 2 }, tempo: 138, meter: { '3/4': 1 } }, bars: 24 }, { s: ['minimalism'], o: { modes: NIGHT, tempo: 100 }, bars: 16 }];
const BOX = { comb: 'c50', enclosure: 'swiss', material: 'steel', surface: 'oak', room: 'living', quality: 'high' };
const fold = (m, a, b) => { while (m < a) m += 12; while (m > b) m -= 12; return m; };

export async function frisky(ctx, out, { seed = 1, slow = false, sky = null } = {}) {
  if (!ctx.__frisky) ctx.__frisky = ctx.audioWorklet.addModule(new URL('audio/musicbox-worklet.js', V)); await ctx.__frisky; const f = new Frisky(ctx, out, seed, slow); f.sky = sky; await f.pin(0); return f;
}
class Frisky {
  constructor(ctx, out, seed, slow) {
    Object.assign(this, { ctx, seed, slow, k: -1, sets: {}, chord: [9, 0, 4], jobs: new Map(), id: 0 }); this.out = ctx.createGain(); this.out.gain.value = 1; this.out.connect(out); const g = this.g = ctx.createGain(); g.gain.value = 4.4; g.connect(this.out);
    this.node = new AudioWorkletNode(ctx, 'musicbox', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] }); this.node.connect(g); this.node.port.onmessage = e => { if (e.data.type === 'state') { this.th = e.data.thetaMod; this.om = e.data.omega; this.thAt = performance.now(); } }; this.send({ type: 'binaural', bin: { mode: 'overear' } }); this.send({ type: 'hamster', silent: true, vol: 0, inWheel: false }); this.send({ type: 'mode', mode: 'spring' }); this.send({ type: 'noise', value: .8 });
    this.w = new Worker(new URL('physics/build-worker.js', V), { type: 'module' }); this.w.onmessage = e => { const j = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); e.data.ok ? j?.[0](e.data) : j?.[1](new Error(e.data.error)); }; this.w.onerror = e => { for (const j of this.jobs.values()) j[1](new Error(e.message || 'music box')); this.jobs.clear(); };
  }
  send(m) { this.node.port.postMessage(m); }
  // a pin for every bright star above the horizon: right ascension is the way round the cylinder, height at its highest is the pitch
  heaven() { const S = this.sky(), sc = [0, 2, 4, 7, 9], P = []; for (let m = 55; m <= 96; m++) if (sc.includes((m + 7) % 12)) P.push(m); this.harm = [[5, 7, 9, 0, 2]]; const notes = []; for (const s of S.stars) { const h = Math.max(0, Math.min(1, s.top / 90)), step = Math.round(s.ra / 360 * 720) % 720; notes.push({ step, midi: P[Math.round(h * (P.length - 1))], voice: 0 }); if (s.mag < .6) notes.push({ step, midi: 55 + [0, 2, 5, 7][Math.round(s.ra) % 4], voice: 8 }); } return { bpm: 96, steps: 720, notes, title: 'Tonight' }; }
  tune(k) {
    if (this.sky) return this.heaven();
    if (this.slow) { const s = write([['newage', 1]], this.seed * 13 + k, { modes: { dorian: 2, major: 2, lydian: 1, minor: 2 } }), sc = [...new Set(s.harm.flat())].sort((a, b) => a - b), P = []; for (let m = 62; m < 94; m++) if (sc.includes(m % 12)) P.push(m); const a = ambient({ pitches: P, bars: 16, loops: 9, phrase: [1, 3], minGap: 6, bass: [fold(s.key, 55, 66), fold(s.key + 7, 55, 66), fold(s.key + 5, 55, 66)] }, this.seed + k * 977); this.harm = [sc]; return { bpm: 66, steps: a.length, notes: a.notes, title: s.title }; }
    const T = TUNES[Math.min(k, 3)], s = write(T.s, this.seed * 31 + k * 7 + 5, T.o), b = s.beatsPerBar, a = s.main[0].bar * b, z = a + T.bars * b, notes = [], put = (t, m, v) => notes.push({ step: Math.round((t - a) * 4) % ((z - a) * 4), midi: m, voice: v }); this.harm = s.harm.slice(a, z);
    let lc = -9; for (const e of s.ev) { if (e.t < a - .05 || e.t >= z - .05 || e.v < .3) continue; if (e.role === 'lead') put(e.t, fold(e.n, 72, 95), 0); else if (e.role === 'bass') put(e.t, fold(e.n, 55, 64), 8); else if (e.role === 'comp' && e.t - lc > .24) { put(e.t, fold(e.n, 62, 75), 4); lc = e.t; } }
    return { bpm: s.bpm, steps: Math.round((z - a) * 4), notes, title: s.title };
  }
  build(k) { return this.sets[k] ||= new Promise((ok, no) => { const id = ++this.id, song = this.tune(k), harm = this.harm; this.jobs.set(id, [r => ok({ ...r, harm, song }), no]); this.w.postMessage({ id, cfg: { ...BOX, sr: this.ctx.sampleRate }, song }); }); }
  async pin(k) { if (k === this.k) return; this.k = k; const r = await this.build(k); if (this.dead || this.k !== k) return; this.now = r; delete this.sets[k]; this.trev = r.patch.drive ? 2 * Math.PI / r.patch.drive.omegaNom : 40; this.turnsMax = r.patch.drive.turnsMax; this.send({ type: 'patch', patch: r.patch }); this.send({ type: 'seek', theta: 0 }); this.t0 = this.ctx.currentTime; if (!this.slow && k < 3) setTimeout(() => { if (!this.dead) this.build(k + 1).catch(() => {}); }, 4000); }
  run(turns, air = 1) { this.send({ type: 'setTurns', turns: turns * (this.turnsMax || 10) }); this.send({ type: 'airBrake', value: air }); this.send({ type: 'brake', on: false }); }
  scene(name, k = 0) {
    if (name === 'title') this.run(.9, 1.5); if (name === 'plan') { this.pin(k).then(() => { if (!this.dead && !this.dancing) this.run(.02, 1.3); }); this.dancing = false; }
    if (name === 'dance') { this.dancing = true; this.run(1, .92); } if (name === 'rest') { this.dancing = false; this.run(.03, 1.25); } if (name === 'bloom') { this.dancing = false; this.run(.25, 1.3); } if (name === 'end' || name === 'free') { this.run(1, name === 'free' ? 1.15 : 1); clearInterval(this.wind); this.wind = setInterval(() => this.run(1, name === 'free' ? 1.15 : 1), 20000); if (name === 'free') this.turnover = setInterval(() => this.pin(this.k + 1), this.sky ? 400000 : 210000); }
    if (name === 'off') { this.send({ type: 'brake', on: true }); this.out.gain.setTargetAtTime(0, this.ctx.currentTime, .25); }
  }
  tone(i, from = 60) { const H = this.now?.harm || [[9, 0, 4]], C = H[Math.floor(((this.ctx.currentTime - (this.t0 || 0)) / (this.trev || 40) % 1) * H.length)] || H[0], L = []; for (let m = from; L.length <= i && m < from + 48; m++) if (C.includes(((m % 12) + 12) % 12)) L.push(m); return L.at(-1) ?? from; }
  // where the line across the sky is now, for the picture
  sweep_() { return this.sky && this.th !== undefined ? [1, this.th + this.om * (performance.now() - this.thAt) / 1000, .16, Math.min(1, (this.om || 0) * 40)] : null; }
  line(d) { this.send({ type: 'wind', delta: d * .55 }); }                      // the key turns as the line is drawn: real ratchet clicks
  accent(kind, { last } = {}) { if (kind === 'cut' && last) this.run(.004, 2); if (kind === 'seen') this.send({ type: 'brake', on: true }); }
  skate(v) { if (this.dancing && v > 0 && this.ctx.currentTime - (this.ts || 0) > .1) { this.ts = this.ctx.currentTime; this.send({ type: 'airBrake', value: 1.25 - .5 * Math.min(1.1, v) }); } }
  level() {}
  close() { this.dead = true; clearInterval(this.wind); clearInterval(this.turnover); this.scene('off'); this.w.terminate(); setTimeout(() => { this.node.disconnect(); this.out.disconnect(); }, 1500); }
}
