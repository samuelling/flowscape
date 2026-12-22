// Ambit, in the browser: Orbitakt, Bellweathered, Aether and Leitmotif playing one sky together (github.com/samuelling/orbitakt and github.com/samuelling/aether).
// They keep the app's division of labour. Bellweathered's weather sets the key, Aether sets the tempo and the chord, Orbitakt keeps the rhythm and Leitmotif has the tune. The puck leans the mix by the app's own law.
import { RhythmModel, SCALES, PITCH_NAMES, mtof } from '../vendor/orbitakt/model.js';
import { FAM } from '../vendor/orbitakt/catalog.js';
import { Field } from './aether.js';
import { Weather, Sky, mood, said } from './bell.js';
import { Names } from './leitmotif.js';
import { PARTS, lean } from './lean.js';
const V = new URL('../vendor/orbitakt/', import.meta.url), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), secs = () => performance.now() / 1000;
const TRIM = { aether: .85, bell: .8, motif: .9, orbit: .85 };   // the app's own trims
// a phone in the hand is not a room: each is lifted to be about as loud alone as the page's other music
const LIFT = { aether: 1.5, bell: 2.1, motif: 1.9, orbit: 3 };
// Orbitakt's rhythm model, unchanged, reading the satellites of whatever night the sky is showing
class Rhythm extends RhythmModel {
  constructor(engine, look) { super(engine); this.look = look; this.isPlaying = true; } _load() {} _save() {} _applyPlace() {} _reloadCatalog() {} _refreshCatalogIfDue() {} _updateStatus() {}
  _step() { const blips = this.look?.(); if (blips) this._process({ time: secs(), blips, catalogSize: 0, counts: [] }); }
  _tempo(s, dt) { let b = this.lead?.(); if (b) { while (b < 60) b *= 2; while (b >= 132) b /= 2; this.s.manualBPM = b; } this.s.tempoSource = b ? 'lead' : 'orbit'; super._tempo(s, dt); }
  end() { for (const t of [this.tracker, this.ticker, this.catalogTimer]) clearInterval(t); }
}
// its drums, on the page's own audio context
class Drums {
  constructor(ctx, dry, wet) { this.ctx = ctx; this.p = {}; this.last = { s: 0, b: 0, r: false, at: 0 }; const n = this.node = new AudioWorkletNode(ctx, 'orbitakt', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [2, 2] }); n.connect(dry, 0); n.connect(wet, 1); this.wet = wet; n.port.onmessage = ({ data: m }) => { this.last = { s: m.s, b: m.b, r: m.r, t: m.t, at: secs() }; }; for (const [k, v] of Object.entries({ swing: .1, division: 2, quantize: .5, dub: .55, throwAmt: 0, dust: 0, bpm: 84, master: 0, run: 0 })) this.set(k, v); }
  set(k, v) { if (this.p[k] === v) return; this.p[k] = v; this.node.port.postMessage({ type: 'set', k, v }); } setList(t, l) { this.node.port.postMessage({ type: 'list', t, ...l }); } setMute(t, v) { this.node.port.postMessage({ type: 'mute', t, v: v ? 1 : 0 }); } setBright(t, v) { this.node.port.postMessage({ type: 'bright', t, v }); } ping(f, v, p) { this.node.port.postMessage({ type: 'ping', f, v, p }); } gong(f, v, p) { this.rang = secs(); this.node.port.postMessage({ type: 'gong', f, v, p }); } setSpace(x) { this.set('reverbSend', .2 + .8 * x); this.space = Math.max(.05, .5 + .7 * x); }
  get lag() { return (this.ctx.baseLatency || 0) + (this.ctx.outputLatency || 0); } get round() { return 8 * 60 / Math.max(30, this.p.bpm); }
  beam() { const l = this.last, dt = l.r ? clamp(secs() - l.at, 0, .25) : 0, s = l.s + (l.r ? dt - this.lag : 0) / this.round; return { sweep: s - Math.floor(s), beats: l.b + dt * this.p.bpm / 60, running: l.r }; }
}

let piano = null; const upright = () => piano ||= new Promise((ok, no) => { const w = new Worker(new URL('./piano-worker.js', import.meta.url)); w.onmessage = e => { ok(e.data); w.terminate(); }; w.onerror = no; w.postMessage(1); });
export async function ambit(ctx, out, { dome, over, puck = [0, 0] } = {}) {
  const [a, b, p] = await Promise.all(['dsp.js', 'worklet.js', 'plate.js'].map(f => fetch(new URL(f, V)).then(r => r.text()))); if (!ctx.__orbit) { const u = URL.createObjectURL(new Blob([a + '\n' + b], { type: 'text/javascript' })); ctx.__orbit = ctx.audioWorklet.addModule(u).finally(() => URL.revokeObjectURL(u)); }
  ctx.__ambit ||= ctx.audioWorklet.addModule(new URL('./worklet.js', import.meta.url)); await Promise.all([ctx.__orbit, ctx.__ambit]); return new Ambit(ctx, out, new Function(p + '\nreturn makePlateIR;')(), dome, over, puck);
}
class Ambit {
  constructor(ctx, out, ir, dome, over, puck) {
    Object.assign(this, { ctx, dome, over, on: false, key: { root: 2, scale: 5, steps: SCALES[5].steps }, share: {}, seen: {} }); const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .707) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }, hall = o => { const c = ctx.createConvolver(), I = ir(ctx.sampleRate, o), B = ctx.createBuffer(2, I[0].length, ctx.sampleRate); c.normalize = false; B.copyToChannel(I[0], 0); B.copyToChannel(I[1], 1); c.buffer = B; return c; }, node = (name, outs = 1) => new AudioWorkletNode(ctx, name, { numberOfInputs: 0, numberOfOutputs: outs, outputChannelCount: Array(outs).fill(2) });
    const echo = (sec, fb, lp, wet) => { const i = G(1), o = G(1), d = ctx.createDelay(2.5), f = F('lowpass', lp, .5), k = G(fb), w = G(wet); d.delayTime.value = sec; i.connect(o); i.connect(d); d.connect(f); f.connect(k); k.connect(d); f.connect(w); w.connect(o); return { i, o, d, w }; };
    // everything meets here, then a slow limiter that is only a safety net
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .008; lim.release.value = .15; this.all = G(0); this.mix = G(.8); this.mix.connect(lim); lim.connect(this.all); this.all.connect(out); this.bus = {}; for (const p of PARTS) { this.bus[p] = G(0); this.bus[p].connect(this.mix); this.bus[p + '_'] = G(0); }
    // Apple's cathedral and halls are not in a browser, so these are built the way Orbitakt's plate is. Aether, its halo and Bellweathered share the cathedral.
    const nave = hall({ rt60: 5.6, seconds: 6.4, energy: 1.15, bloom: .055, brightHz: 7200, darkHz: 1300, seed: 0x7A11 }), room = hall({ rt60: 1.9, seconds: 2.2, energy: 1, bloom: .016, brightHz: 9000, darkHz: 2400, seed: 0x2B07 }), plate = hall(); this.bus.aether_.connect(nave); this.bus.bell_.connect(nave); nave.connect(this.mix);
    { const n = this.nA = node('ambit-aether', 2), e = echo(1.35, .45, 1800, .39), hp = F('highpass', 300, .5); n.connect(e.i, 0); const dry = G(.52), wet = G(.95); this.halo = G(.12); e.o.connect(dry).connect(this.bus.aether); e.o.connect(wet).connect(this.bus.aether_); n.connect(hp, 1); hp.connect(this.halo).connect(this.bus.aether_); }
    { const n = this.nB = node('ambit-bell'), e = this.eB = echo(1.25, .5, 3200, .19); n.connect(e.i); e.o.connect(this.bus.bell); this.damp = F('lowpass', 6000, .5); this.vault = G(.55); e.o.connect(this.damp).connect(this.vault).connect(this.bus.bell_); }
    { const n = this.nM = node('ambit-motif'), e = this.eM = echo(.625, .32, 2600, .2); n.connect(e.i); const dry = G(.72); this.stage = G(.42); e.o.connect(dry).connect(this.bus.motif); e.o.connect(this.stage).connect(room); room.connect(this.bus.motif); upright().then(q => n.port.postMessage({ t: 'bank', ...q })).catch(e => console.warn('piano', e)); }
    { const w = G(1), hp = F('highpass', 320), lp = F('lowpass', 6000); this.drums = new Drums(ctx, this.bus.orbit, w); w.connect(plate); plate.connect(hp).connect(lp); this.plate = G(.92); lp.connect(this.plate).connect(this.bus.orbit); }
    this.field = new Field(this.nA); this.sky = new Sky(this.nB); this.weather = new Weather(); this.names = new Names(this.nM); this.rhythm = new Rhythm(this.drums, () => this.blips()); this.rhythm.lead = () => this.share.aether > .02 ? this.field.bpm : 0; this.at = secs(); this.keyAt = -99; this.puck(...puck); this.iv = setInterval(() => this.tick(), 33);
  }
  // ---- the mix pad
  puck(x, y) { const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; } this.xy = [x, y]; const L = this.share = lean(x, y), t = this.ctx.currentTime; for (const p of PARTS) { const g = L[p] * TRIM[p] * LIFT[p]; this.bus[p].gain.setTargetAtTime(g, t, .06); this.bus[p + '_'].gain.setTargetAtTime(g, t, .06); } }
  // ---- what is up there now. When no satellites are known, the brightest stars take the kick, planets the rimshot and the rest the hats, as in the radar score.
  blips() {
    const k = this.dome(); if (!k?.sky) return null; const o = this.over; if (k.clock !== undefined && secs() - (o.now || 0) / 1000 > .3) o.step(k.clock, k.o.rate); let B = o.far ? [] : o.blips(); this.starry = o.far || (!B.length && !!o.total && o.k === null && secs() - this.at0 > 8);
    if (this.starry) { const m = k.sky, S = k.dat.S; B = []; for (let i = 0, q = 0; i < k.dat.n && k.dat.mag[i] < 3.4; i++) { const e = [0, 1, 2].map(j => m[j] * S[i * 6] + m[3 + j] * S[i * 6 + 1] + m[6 + j] * S[i * 6 + 2]); if (e[2] < .1) continue; const el = Math.asin(e[2]) * 57.2958; B.push({ i: -1 - i, id: -1 - i, fam: q < 6 ? FAM.NAV : q % 5 === 4 ? FAM.BELT : FAM.SWARM, az: (Math.atan2(e[0], e[1]) * 57.2958 + 360) % 360, el, zenith: 90 - el, period: 95 }); q++; } for (const b of k.bodies) if (b.alt > 3) B.push({ i: -5000 - B.length, id: -5000 - B.length, fam: FAM.LEO, az: b.az, el: b.alt, zenith: 90 - b.alt, period: 95 }); } this.where = new Map(B.map(q => [q.id, q.i])); return this.B = B;
  }
  tick() {
    const now = secs(), dt = Math.min(1.5, now - this.at); this.at = now; const k = this.dome(); if (!k?.sky || !this.on) return; const { lat, lon } = k.o, wt = this.weather; wt.ask(lat, lon); const w = wt.step(k.clock, dt, lat, lon); if (wt.live && !this.told) { this.told = true; this.keyAt = -99; } const t = this.ctx.currentTime, set = (p, v, id) => { if (Math.abs(v - (this.seen[id] ?? -9)) > Math.abs(v) * .01) { this.seen[id] = v; p.setTargetAtTime(v, t, .3); } };
    // the weather picks the scale and the Moon's age picks the root, a step round the circle of fifths every two and a half days
    const scale = mood(w), root = (2 + 7 * Math.floor((k.moon?.phase ?? 0) / 30)) % 12; if (scale !== this.key.scale || root !== this.key.root) { if (now - this.keyAt > 24) { this.keyAt = now; this.key = { root, scale, steps: SCALES[scale].steps }; this.rhythm.s.rootPC = root; this.rhythm.s.scaleIndex = scale; } }
    this.field.tick(now, dt, { k, key: this.key, wind: w.wind, gust: this.sky.gust, day: this.sky.day, on: this.share.aether > 0 }); const turned = this.field.turned; this.field.turned = false; if (now - (this.t2 || 0) > 2) { this.t2 = now; this.sky.figures(k); }
    this.sky.tick(now, dt, { k, w, key: this.key, on: this.share.bell > 0, clock: k.clock, lon, chord: { turned, degree: this.field.chord, every: this.field.every, heard: this.field.heard } }); const bpm = this.bpm = this.share.aether > .02 ? this.field.bpm : this.rhythm.effectiveBPM;
    if (this.B && this.B !== this.B0) { this.B0 = this.B; this.names.look(this.starry ? [] : this.B, this.over, k, now); } this.names.tick(now, { key: this.key, chord: this.field.chord, bpm, on: this.share.motif > 0 });
    // Leitmotif's eighths fall in step with Orbitakt's beam
    if (now - (this.t3 || 0) > 1 && this.drums.last.r) { this.t3 = now; const l = this.drums.last, f = this.drums.p.bpm / bpm, m = Math.abs(f - 2) < .1 ? .5 : Math.abs(f - .5) < .1 ? 2 : 1; this.nM.port.postMessage({ t: 'sync', b: l.b * m, at: l.t }); }
    set(this.halo.gain, .10 + .42 * this.field.air, 'halo'); set(this.eB.d.delayTime, Math.min(2, 90 / Math.max(20, bpm)), 'eb'); set(this.vault.gain, .5 * (.85 + .004 * w.cloud) * 1.1, 'vault'); set(this.damp.frequency, 9000 - 55 * w.humidity, 'damp'); set(this.eM.d.delayTime, 45 / Math.max(30, bpm), 'em'); set(this.plate.gain, this.drums.space ?? .92, 'plate');
  }
  // ---- what the page asks of any score
  scene(name) {
    const t = this.ctx.currentTime; if (name === 'free') { this.on = true; this.at = this.at0 = secs(); this.all.gain.setTargetAtTime(1, t, .5); this.drums.set('master', .85); this.drums.set('run', 1); this.nA.port.postMessage({ t: 'master', v: 1 }); this.nB.port.postMessage({ t: 'set', v: { master: .63 } }); this.tick(); }
    if (name === 'off') { this.on = false; this.drums.set('run', 0); this.drums.set('master', 0); this.nA.port.postMessage({ t: 'master', v: 0 }); this.nB.port.postMessage({ t: 'set', v: { master: 0 } }); this.nM.port.postMessage({ t: 'set', v: { master: 0 } }); this.all.gain.setTargetAtTime(0, t + 1.2, .8); }
  }
  own() { Object.assign(this.names, { up: null, wait: [], hush: [] }); this.rhythm.runs.forEach(r => { r.cone = -1; r.ids = new Set(); }); this.sky.hour = null; } accent() {} skate() {} line() {} sweep_() { return null; }
  close() { this.scene('off'); clearInterval(this.iv); this.rhythm.end(); setTimeout(() => { for (const n of [this.nA, this.nB, this.nM, this.drums.node]) { n.port.close(); n.disconnect(); } this.all.disconnect(); }, 5200); }
  // ---- what the sky shows of it
  cue() {
    if (!this.on) return null; const L = this.share, d = this.drums, b = d.beam(), R = d.round, lag = d.lag, now = secs(), hits = []; if (L.orbit > .001) for (const t of this.rhythm.tracks) for (const h of t.hits) { const f = this.rhythm.firePhase(h.phase); let x = b.sweep - f; x -= Math.floor(x); hits.push({ i: this.where?.get(h.id), age: b.running ? x * R : 9, vel: h.vel, on: Math.min(1, L.orbit * 1.6), d: h.id < 0 ? this.star(h.id) : null }); }
    return { on: { orbit: Math.min(1, L.orbit * 1.6), bell: Math.min(1, L.bell * 1.6), aether: Math.min(1, L.aether * 1.6), motif: Math.min(1, L.motif * 1.6) }, beam: b.running ? b.sweep * 2 * Math.PI : null, thrown: this.rhythm.throwLevel, hits, pings: this.rhythm.pings.map(p => ({ az: p.az, el: p.el, age: now - p.t })), gong: d.rang ? now - d.rang - lag : 99, stars: L.aether > .001 ? this.field.glow(now - lag).map(s => ({ ...s, level: s.level * Math.min(1, L.aether * 1.6) })) : [], figs: L.bell > .001 ? this.sky.lit(now - lag).map(f => ({ ...f, level: f.level * Math.min(1, L.bell * 1.6) })) : [], sung: L.motif > .001 ? this.names.show(lag).map(s => ({ ...s, level: s.level * Math.min(1, L.motif * 1.8) })) : [], whispers: L.motif > .001 ? this.names.murmur(lag) : [] };
  }
  star(id) { const k = this.dome(); if (id < -4999) { const q = this.B?.find(b => b.id === id); if (!q) return null; const a = q.az / 57.2958, e = q.el / 57.2958; return { e: [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)] }; } const S = k.dat.S, i = -1 - id; return { d: [S[i * 6], S[i * 6 + 1], S[i * 6 + 2]] }; }
  // a line for the card: key, tempo, weather, and what is overhead
  say() { const w = this.weather.w, o = this.over, us = /US|LR|MM/.test(navigator.language || ''), n = this.starry ? 0 : (this.B?.length || 0); return { key: `${PITCH_NAMES[this.key.root]} ${SCALES[this.key.scale].name.toLowerCase()}`, bpm: Math.round(this.bpm || 0), weather: `${said(w)}, ${us ? Math.round(w.temp) + '°F' : Math.round((w.temp - 32) / 1.8) + '°C'}`, live: this.weather.live, up: n, real: o.live, starry: this.starry }; }
}
