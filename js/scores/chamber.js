// The chamber band: The Mutt composes, recorded players play. Strings, harp, timpani and the rest are the Versilian (VSCO 2 CE, VCSL) recordings, public domain.
import { loadBank } from './bank.js'; import { Conductor, write } from './conductor.js';

const HERE = new URL('.', import.meta.url), NIGHT = { minor: 3, harmonic: 4, dorian: 1 }, DAY = { dorian: 3, minor: 2, major: 2, lydian: 2, mixo: 1 };
// one piece for each movement, and the slow ones that FlowScape plays when nobody is dancing
export const PIECES = [
  { styles: ['waltz'], over: { modes: NIGHT, tempo: 138 }, comp: 'hrp', air: 'piz' },
  { styles: ['tango'], over: { modes: NIGHT, tempo: 114 }, comp: 'spc', air: 'hrp' },
  { styles: ['bulerias'], over: { tempo: 112 }, comp: 'piz', air: 'hrp' },
  { styles: ['filmscore'], over: { modes: { minor: 3, harmonic: 2, phrygian: 1 }, tempo: 118 }, comp: 'spc', air: 'spc' },
];
const SLOW = [{ styles: ['erhuballad'], over: { modes: DAY, tempo: 60 } }, { styles: ['newage', 'waltz'], over: { modes: DAY, tempo: 84 } }, { styles: ['ambient', 'newage'], over: { modes: DAY, tempo: 66 } }, { styles: ['minimalism'], over: { modes: DAY, tempo: 88 } }, { styles: ['waltz', 'ambient'], over: { modes: DAY, tempo: 92 } }];
//        pan, level, room
const SEAT = { vln: [-.28, .60, .55], vlp: [-.28, .62, .75], pad: [0, .50, .60], piz: [.22, .52, .42], spc: [.12, .46, .40], hrp: [-.42, .60, .50], cbs: [.34, .80, .25], cba: [.34, .60, .35], tim: [.05, .72, .55], bdr: [0, .7, .5], frm: [-.1, .6, .35], tek: [.2, .42, .3], sna: [.12, .34, .4], clp: [.3, .34, .3], tmb: [-.2, .24, .35], tri: [.45, .20, .5], gng: [.1, .6, .6], sws: [-.1, .5, .6], btr: [-.4, .4, .7], trl: [.05, .6, .55], cho: [0, .5, .7] };

export async function chamber(ctx, out, { seed = 1, program = PIECES } = {}) {
  const [bank, foley] = await Promise.all([loadBank(ctx, new URL('band', HERE).href), null]); return new Chamber(ctx, out, bank, seed, program);
}
export class Chamber {
  constructor(ctx, out, bank, seed, program) {
    Object.assign(this, { ctx, bank, seed, program }); this.out = ctx.createGain(); this.out.gain.value = program === PIECES ? 1.05 : 1.8; const lim = this.lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 14; lim.ratio.value = 3; lim.attack.value = .008; lim.release.value = .22; this.bus = ctx.createGain(); const eq = (type, f, g, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; b.Q.value = q; return b; }, hp = eq('highpass', 34, 0), lo = eq('lowshelf', 130, -4.5), hi = eq('highshelf', 2600, 3.5), top = ctx.createDynamicsCompressor(); top.threshold.value = -4; top.knee.value = 0; top.ratio.value = 20; top.attack.value = .002; top.release.value = .12;
    this.bus.connect(hp).connect(lo).connect(hi).connect(lim).connect(top).connect(this.out).connect(out);
    this.dry = ctx.createGain(); this.dry.connect(this.bus); this.wet = ctx.createGain(); this.wet.gain.value = 1; const hall = this.hall = ctx.createConvolver(); hall.normalize = true; hall.buffer = plate(ctx, 2.9); this.wet.connect(hall); this.ret = ctx.createGain(); this.ret.gain.value = 1.15; hall.connect(this.ret).connect(this.bus);
    this.seat = {}; for (const k in SEAT) { const [p, g, w] = SEAT[k], i = ctx.createGain(), pan = ctx.createStereoPanner(), s = ctx.createGain(); pan.pan.value = p; i.gain.value = g; s.gain.value = w; i.connect(pan); pan.connect(this.dry); pan.connect(s).connect(this.wet); this.seat[k] = i; }
    this.live = new Set(); this.c = new Conductor(ctx, (e, t, d, lv, soft) => this.event(e, t, d, lv, soft)); this.c.stop = t => this.hushAll(t); this.songs = {};
  }
  song(k) { const P = this.program[Math.min(k, this.program.length - 1)]; this.P = P; return this.songs[k] ||= write(P.styles, this.seed * 31 + k * 7 + 5, P.over); }
  // ---- players
  note(inst, m, v, t, d, { swell = 0 } = {}) {
    const b = this.bank, s = b.near(inst, m); if (!s) return; const rate = 2 ** ((m - s.m) / 12), long = inst === 'vln' || inst === 'vlp' || inst === 'pad' || inst === 'cba', early = Math.min(.09, (s.a || 0) * .45), at = Math.max(this.ctx.currentTime + .004, t - early), low = inst === 'pad' ? 900 + 5200 * v : inst === 'vln' ? 2200 + 9000 * v : 0, g = v ** 1.35;
    const rec = (x, o = {}) => { if (x) { x.when = o.t ?? at; this.live.add(x); x.src.onended = () => this.live.delete(x); } return x; };
    if (!long) return rec(b.play(this.ctx, this.seat[inst], s, { t: at, gain: g, rate, dur: inst === 'hrp' ? Math.max(d, 1.1) : inst === 'cbs' ? Math.max(d, .35) : 0, fade: inst === 'hrp' ? 1.0 : .16 }));
    // a bowed note longer than its recording is carried on by overlapping bows
    const body = s.d / rate, fade = inst === 'pad' ? .55 : .16; let u = at, left = d + early, from = 0, first = true; while (left > 0) { const span = Math.min(left, body - from / rate - (inst === 'pad' ? .9 : .35)), x = rec(b.play(this.ctx, this.seat[inst], s, { t: u, gain: g, rate, low, from, dur: Math.max(.08, span), fade, attack: first ? (inst === 'pad' ? .12 : .012) : .5 }), { t: u }); if (!x) break; left -= span; u += span - .25; left += left > 0 ? .25 : 0; if (left < .3) break; from = Math.min(s.d * .35, .9 * rate + .3); first = false; if (span < .3) break; }
  }
  hit(inst, t, g = 1, o = {}) { const s = this.bank.pick(inst); return this.bank.play(this.ctx, this.seat[inst], s, { t, gain: g, ...o }); }
  hushAll(t) { for (const x of this.live) { try { if (x.when > t) x.src.stop(t); else { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, .07); x.src.stop(t + .5); } } catch { /* already done */ } } this.live.clear(); }
  event(e, t, d, lv, soft) {
    const v = Math.min(1, e.v) * Math.min(1.15, lv), P = this.P || {}; t += (Math.random() - .5) * .008;
    if (e.role === 'lead') { let m = e.n; while (m < 55) m += 12; while (m > 91) m -= 12; if (soft) return this.note(d > 1 ? 'vlp' : 'hrp', m, v * 1.5, t, d); this.note('vln', m, v, t, d * 1.02); if (v > .72 && d > .25) this.note('hrp', m + (m < 72 ? 12 : 0), v * .42, t, d); return; }
    if (e.role === 'bass') { const m = e.n < 28 ? e.n + 12 : e.n; return this.note(d > 1.3 && !soft ? 'cba' : 'cbs', m, v, t, d); }
    if (e.role === 'pad') return this.note('pad', e.n, v * .95, t, d);
    if (e.role === 'comp') { const k = soft ? P.air || 'hrp' : P.comp || 'hrp'; let m = e.n; if (k === 'hrp' && this.song && m < 57) m += 12; return this.note(k === 'spc' && d > .8 ? 'pad' : k, m, v * (k === 'spc' ? .62 : k === 'piz' ? .72 : .8), t, d); }
    // drums, in this band's own words
    const g = e.gm || e.n, a = v ** 1.2; if (g === 36 || g === 35) { if (a > .45 && this.beatOne(e)) this.note('tim', this.fold(this.c.root(e.t), 36, 47), a * .8, t, 1); return this.hit('bdr', t, a * .8); } if (g === 64 || g === 41 || g === 43 || g === 45) return this.hit('frm', t, a * .9, { rate: .86 }); if (g === 63 || g === 47) return this.hit('frm', t, a * .7); if (g === 60 || g === 61 || g === 62 || g === 50 || g === 48) return this.hit('tek', t, a * .8);
    if (g === 39 || g === 75 || g === 76 || g === 67 || g === 68) return this.hit('clp', t, a * .8, { rate: .96 + Math.random() * .1 }); if (g === 38 || g === 40 || g === 37) return this.hit(g === 37 ? 'tek' : 'sna', t, a * .6); if (g === 49 || g === 52 || g === 57) return this.hit('gng', t, a * .35, { rate: 1.3 }); if (g === 51 || g === 53 || g === 80 || g === 81 || g === 56) return this.hit('tri', t, a * .5); if (g === 54 || g === 69 || g === 70 || g === 46) return this.hit('tmb', t, a * .5); if (g === 42 || g === 44) return this.hit('tmb', t, a * .22);
  }
  beatOne(e) { const b = this.c.song.beatsPerBar, x = e.t % b; return x < .1 || x > b - .1; }
  fold(m, a, b) { while (m < a) m += 12; while (m > b) m -= 12; return m; }
  // ---- what the dance asks for
  scene(name, k = 0) {
    const c = this.c, t = this.ctx.currentTime; if (name === 'title') { c.load(this.song(0)); c.mood('hush', { rate: .84 }); c.hold(); c.start(.2); }
    if (name === 'plan') { const s = this.song(k); if (c.song !== s) { this.hushAll(t + .05); c.load(s); c.start(.5); } c.mute = false; c.mood('hush', { rate: .86, glide: .8 }); c.hold(); if (!c.running) c.start(.05); }
    if (name === 'dance') { c.mood('full', { rate: 1.03, glide: .2 }); c.mute = false; for (const r in c.lv) c.lv[r] = c.mix[r] || 0; const at = c.strike(); this.hit('sws', Math.max(t, at - .1), .32, { from: 1.2, dur: .7, fade: .5 }); this.note('tim', this.fold(c.root(c.pos), 36, 47), .8, at, 2); }
    if (name === 'rest') { c.mood('hush', { rate: .86, glide: 1 }); c.hold(); }
    if (name === 'bloom') { c.mute = false; c.mood('last', { rate: .8, glide: .1 }); for (const r in c.lv) c.lv[r] = c.mix[r] || 0; c.close(4); c.done = () => c.pause(); this.gliss(t + .1, 14, 1); }
    if (name === 'end') { const s = this.song(0); this.hushAll(t + .1); c.load(s, s.main[0].bar); c.mute = false; c.mood('free', { rate: .96 }); c.start(.7); }
    if (name === 'free') { c.mood('free', { rate: 1 }); c.mute = false; c.done = () => { this.seed++; this.songs = {}; c.load(this.song(0), 0); }; c.load(this.song(0), 0); c.start(.1); }
    if (name === 'off') { c.pause(); this.out.gain.setTargetAtTime(0, t, .25); }
  }
  gliss(t, n, dir) { const c = this.c; for (let i = 0; i < n; i++) this.note('hrp', c.tone(dir > 0 ? i : n - 1 - i, 50), .34 + .3 * i / n, t + i * .062 * (1 - .3 * i / n), 1.4); }
  // a stroke of the blade is an accent for the whole band, one chord tone higher each time; after the last one, silence
  accent(kind, { i = 0, last = false, x = 0 } = {}) {
    const c = this.c, t = this.ctx.currentTime + .012, r = c.root();
    if (kind === 'cut') { this.note('tim', this.fold(r, 36, 47), .85, t, 2); this.note('cbs', this.fold(r, 28, 40), .85, t, 1.2); for (let q = 0; q < 3; q++) this.note('spc', c.tone(i + q * 2, 55), .74, t + q * .006, .3); this.note('piz', c.tone(i + 4, 60), .8, t, .5); if (last) { c.mute = true; this.hushAll(t + .10); this.hit('gng', t + .05, .75, { rate: .9 }); this.note('cba', this.fold(r, 28, 40), .7, t + .02, 2.6); } }
    if (kind === 'mark') this.note('hrp', c.tone(i + 2, 62), .5, t, 1); if (kind === 'lily') this.note('hrp', c.tone(i + 1, 72), .42, t, 1.4); if (kind === 'land') this.note('piz', c.tone(0, 48), .5, t, .5); if (kind === 'hint') { for (let q = 0; q < 4; q++) this.note('hrp', c.tone(q * 2, 67), .3, t + q * .11, 1.4); } if (kind === 'mercy') this.gliss(t, 9, 1);
    if (kind === 'seen') { c.mute = true; this.hushAll(t + .05); const m = this.fold(r, 48, 59); for (const d of [0, 1, 6, 7]) this.note('spc', m + d, 1, t, .4); this.note('tim', this.fold(r, 36, 47), 1, t, 2); this.hit('trl', t + .05, .8); for (const d of [0, 1, 6]) this.note('pad', m + d, .7, t + .02, 1.6); }
    if (kind === 'shatter') { this.hit('gng', t, 1, { rate: .7 }); this.gliss(t, 12, -1); }
  }
  tone(i, from) { return this.c.tone(i, from); }
  // the violin leans in as she speeds up
  skate(v) { this.seat.vln.gain.setTargetAtTime(SEAT.vln[1] * (.72 + .42 * Math.min(1, v)), this.ctx.currentTime, .12); } level() {}
  close() { this.scene('off'); this.c.dispose(); setTimeout(() => { this.hushAll(this.ctx.currentTime); this.out.disconnect(); }, 1500); }
}
export const slow = seed => { const r = Math.abs(Math.imul(seed | 1, 2654435761)) % SLOW.length; return SLOW.map((_, i) => ({ comp: 'hrp', air: 'hrp', ...SLOW[(i + r) % SLOW.length] })); };
// a hall for the players: early reflections off stone, then a tail that darkens
export function plate(ctx, rt) {
  const sr = ctx.sampleRate, n = Math.floor(sr * rt * 1.05), b = ctx.createBuffer(2, n, sr); let seed = 77; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1) + 0x6D2B79F5 | 0; return ((seed ^ seed >>> 14) >>> 0) / 2147483648 - 1; };
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0, hp = 0; for (let i = 0; i < n; i++) { const t = i / sr, a = 1 - Math.exp(-2 * Math.PI * (9000 * Math.exp(-t * 1.25) + 700) / sr); lp += (rnd() - lp) * a; hp += (lp - hp) * .012; d[i] = (lp - hp) * Math.exp(-6.9 * t / rt) * Math.min(1, Math.max(0, (t - .014) / .03)); } for (const [t, g] of [[.0113, .5], [.0171, .42], [.0239, .36], [.0317, .3], [.0422, .24], [.0573, .2], [.0761, .15]]) { const j = Math.floor((t + c * .0021 + (c ? .0007 : 0)) * sr); d[j] += g * (c ^ (j & 1) ? 1 : -1) * .9; } }
  return b;
}
