// Code Red's music engine, without its page: https://linglab.org/codered/ . Risk signals in four timescales play an ambient score.
// As in that draft, every feed is simulated except the Doomsday Clock. The camera collage is codered-cams.js, copied with one added line.
const F = [['clock', 0, 60, 180, 85, 1], ['gprm', 0, 50, 300, 140], ['thr', 1, 50, 400, 175], ['act', 1, 50, 400, 105], ['acled', 1, 1500, 4500, 2700], ['gvol', 2, -2, 4, .6], ['gtone', 2, -6, 1, -2.4], ['wiki', 3, -2, 5, .3], ['bsky', 3, 5, 80, 28], ['kev', 3, 0, 8, 1.5]].map(([id, layer, min, max, v, inv]) => ({ id, layer, min, max, v, inv }));
const FM = Object.fromEntries(F.map(f => [f.id, f])), MODES = [[0, 2, 4, 6, 7, 9, 11], [0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 5, 7, 9, 10], [0, 2, 3, 5, 7, 9, 10], [0, 2, 3, 5, 7, 8, 10], [0, 1, 3, 5, 7, 8, 10], [0, 1, 3, 5, 6, 8, 10]];
export const MODE_NAMES = ['Lydian', 'Ionian', 'Mixolydian', 'Dorian', 'Aeolian', 'Phrygian', 'Locrian'];
const cl = x => Math.max(0, Math.min(1, x)), hz = m => 440 * 2 ** ((m - 69) / 12);

export class CodeRed {
  constructor(ac, out) {
    this.ac = ac; this.v = Object.fromEntries(F.map(f => [f.id, f.v])); this.threat = .5; this.chord = []; this.deg = 0; this.q = []; this.prev = this.v.wiki; this.bells = this.grains = this.chords = 0; this.derive(); this.build(out); this.next = 0;
  }
  n(id) { const f = FM[id], r = (this.v[id] - f.min) / (f.max - f.min); return cl((f.inv ? 1 - r : r) + (this.threat - .5) * .9); }
  derive() {
    const n = id => this.n(id), k = (this.threat - .5) * .7; this.ground = cl(.5 + (.6 * n('clock') + .4 * n('gprm') - .5) * 1.6); this.mode = Math.round(this.ground * 6); this.tension = cl(.5 + (this.v.thr / (this.v.thr + this.v.act) - .5) * 3 + k); this.dark = cl(.5 + (.6 * n('act') + .4 * n('acled') - .5) * 1.6);
    const nv = n('gvol'), neg = cl(1 - (this.v.gtone + 6) / 7 + k); this.agit = cl(.5 + (.55 * nv + .45 * neg - .5) * 1.6); this.cut = 300 + 5000 * nv * (1 - .4 * neg); this.wet = .2 + .65 * neg; this.grain = .4 + n('bsky') * 10; this.kev = this.v.kev * (1 + 2 * Math.max(0, this.threat - .4)) + 1.5;
  }
  take() { const q = this.q; this.q = []; return q; }
  build(out) {
    const a = this.ac, G = v => { const g = a.createGain(); g.gain.value = v; return g; }, r = a.sampleRate, len = r * 7 | 0, b = a.createBuffer(2, len, r); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    this.master = G(0); const comp = a.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; this.master.connect(comp).connect(out); this.master.gain.setTargetAtTime(.8, a.currentTime, 1.2);
    this.conv = a.createConvolver(); this.conv.buffer = b; this.wetG = G(this.wet); this.conv.connect(this.wetG).connect(this.master); this.filt = a.createBiquadFilter(); this.filt.Q.value = .8; this.filt.frequency.value = this.cut; this.pads = G(.6); this.pads.connect(this.filt); const dry = G(.65); this.filt.connect(dry).connect(this.master); this.filt.connect(this.conv); this.gb = G(.5); this.gb.connect(this.conv); const gd = G(.25); this.gb.connect(gd).connect(this.master);
    this.drone = G(0); const lp = a.createBiquadFilter(); lp.frequency.value = 380; this.drone.connect(lp); lp.connect(this.master); lp.connect(this.conv); this.osc = [];
    for (const [m, t, d, g] of [[38, 'sine', 0, .5], [38, 'sawtooth', 6, .12], [45, 'triangle', -4, .25], [26, 'sine', 0, .35]]) { const o = a.createOscillator(), og = G(g), l = a.createOscillator(), lg = G(g * .4); o.type = t; o.frequency.value = hz(m); o.detune.value = d; o.connect(og).connect(this.drone); l.frequency.value = .03 + Math.random() * .05; l.connect(lg).connect(og.gain); o.start(); l.start(); this.osc.push(o, l); }
    this.noise = a.createBuffer(1, r * 2, r); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  pad(m, t, dur, g) { const a = this.ac, o = a.createGain(), p = a.createStereoPanner(); o.gain.setValueAtTime(0, t); o.gain.linearRampToValueAtTime(g, t + 3); o.gain.setValueAtTime(g, t + dur); o.gain.linearRampToValueAtTime(0, t + dur + 4.5); p.pan.value = Math.random() * 1.2 - .6; o.connect(p).connect(this.pads); for (const [ty, dt, gg] of [['sawtooth', -8, .6], ['triangle', 7, 1]]) { const s = a.createOscillator(), og = a.createGain(); s.type = ty; s.frequency.value = hz(m); s.detune.value = dt; og.gain.value = gg; s.connect(og).connect(o); s.start(t); s.stop(t + dur + 4.7); } }
  blip(m) { const a = this.ac, t = a.currentTime, o = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner(), l = .06 + Math.random() * .18; o.frequency.value = hz(m); p.pan.value = Math.random() * 1.8 - .9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(g).connect(p).connect(this.gb); o.start(t); o.stop(t + l + .02); }
  bell(low) {
    const a = this.ac, t = a.currentTime, f = hz((low ? 55 : 67) + MODES[this.mode][[0, 4, 2, 6][Math.random() * 4 | 0]]), c = a.createOscillator(), md = a.createOscillator(), mg = a.createGain(), g = a.createGain(); c.frequency.value = f; md.frequency.value = f * (low ? 2.76 : 3.5); mg.gain.setValueAtTime(f * (low ? 4 : 2.5), t); mg.gain.exponentialRampToValueAtTime(1, t + 3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(low ? .22 : .16, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + (low ? 9 : 7));
    md.connect(mg).connect(c.frequency); c.connect(g); g.connect(this.master); g.connect(this.conv); c.start(t); md.start(t); c.stop(t + 9.2); md.stop(t + 9.2); this.bells++; this.push({ t: 'b', low });
  }
  swell() { const a = this.ac, t = a.currentTime, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(180, t); b.frequency.exponentialRampToValueAtTime(2200, t + 4.5); b.frequency.exponentialRampToValueAtTime(400, t + 9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.28, t + 4); g.gain.linearRampToValueAtTime(0, t + 9); s.connect(b).connect(g); g.connect(this.conv); g.connect(this.master); s.start(t); s.stop(t + 9.2); this.push({ t: 's' }); }
  push(e) { this.q.push(e); if (this.q.length > 24) this.q.shift(); }
  newChord() {
    const sc = MODES[this.mode], mv = [3, 4, 5, 1, 6, 2, 5]; this.deg = (this.deg + mv[Math.random() * 7 | 0]) % 7; if (this.tension > .62 && !this.deg) this.deg = 4; else if (this.tension < .4 && Math.random() < .35) this.deg = 0;
    const ix = [0, 2, 4]; if (this.tension > .55) ix[1] = Math.random() < .5 ? 1 : 3; if (this.dark > .45) ix.push(6); if (this.dark > .7) ix.push(8); const base = 52 - Math.round(this.dark * 8), N = ix.map(i => base + sc[(this.deg + i) % 7] + 12 * Math.floor((this.deg + i) / 7)); if (this.dark > .6) N.unshift(base - 12 + sc[this.deg]);
    this.chord = N; const dur = 6 + (1 - this.agit) * 4, t = this.ac.currentTime + .05; N.forEach((m, i) => this.pad(m, t + i * .35 * (1 - this.tension * .7), dur, .12 / Math.sqrt(N.length))); this.next = this.ac.currentTime + dur; this.chords++; this.cams?.chord();
  }
  step(dt) {
    if (this.ac.state !== 'running') return; const a = this.ac, t = a.currentTime;
    for (const f of F) { if (f.id === 'clock') continue; const s = f.max - f.min, r = [.003, .012, .05, .12][f.layer]; this.v[f.id] = Math.max(f.min, Math.min(f.max, this.v[f.id] + (f.v - this.v[f.id]) * r * dt * .3 + (Math.random() - .5) * s * r * Math.sqrt(dt) * .5)); }
    if (Math.random() < dt * .025) this.v.wiki = Math.min(5, this.v.wiki + 2.2 + Math.random() * 1.6); if (this.prev < 2 && this.v.wiki >= 2) this.swell(); this.prev = this.v.wiki; this.derive();
    this.filt.frequency.setTargetAtTime(this.cut, t, 1); this.wetG.gain.setTargetAtTime(this.wet, t, 1); this.drone.gain.setTargetAtTime(.12 + .22 * this.ground, t, 2); if (t >= this.next) this.newChord();
    if (Math.random() < this.grain * dt) { this.blip(74 + MODES[this.mode][Math.random() * 7 | 0] + (Math.random() < .3 ? 12 : 0)); this.grains++; this.push({ t: 'g' }); } if (Math.random() < this.kev / 60 * dt * 2) this.bell(Math.random() < .3 + .3 * this.ground);
  }
  stop() { const t = this.ac.currentTime; this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(0, t, .25); for (const o of this.osc) o.stop(t + 1.5); this.camsOff(); setTimeout(() => this.master.disconnect(), 1600); }
  // the live highway cameras, seen only through the ghosts
  async camsOn(size) {
    if (this.cams || this.camTry) return; this.camTry = true;
    try { if (!window.CodeRedCams) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'js/codered-cams.js'; s.onload = r; s.onerror = j; document.head.append(s); });
      let c = document.getElementById('crcams'); if (!c) { c = document.createElement('canvas'); c.id = 'crcams'; c.style.cssText = `position:fixed;left:0;top:0;width:${size[0]}px;height:${size[1]}px;opacity:0;pointer-events:none;z-index:-1`; document.body.append(c); await window.CodeRedCams.init(c, this); } else { window.CodeRedCams.adopt(this); window.CodeRedCams.setOn(true); }
      this.cams = window.CodeRedCams; this.canvas = c; } catch { this.camErr = true; }
  }
  camsOff() { if (this.cams) { this.cams.setOn(false); this.cams = null; } this.camTry = false; }
}
