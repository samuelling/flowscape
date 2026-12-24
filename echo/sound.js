// Echo to the ear: people. Nine real singers, each a voice of their own, cut into single notes; six more behind them as a choir; fingers that snap, hands, a foot, and whatever else people do who have just been woken up.
// The singers and the choir are from VocalSet (Wilkins, Seetharaman, Wahl and Pardo, CC BY 4.0), everything else from FSD50K (CC0). The only thing that is not human is the church.
import { Noise } from '../kessler/sound.js';
import { loadBank } from '../js/scores/bank.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), HERE = n => new URL('./' + n, import.meta.url).href;
export const MUSIC = 1, LOUD = [1.18, 1.06, 1, .96, .92, .90, .88, .84, .80];   // how loud each voice is, from the lowest up
export class Voices extends Noise {
  constructor(o) { super({ ...o, score: 'none' }); this.live = []; this.pads = []; this.snore = 1.5; this.base = null; this.W_ = null; }
  // the song is the music here, so no score is put under it
  async choose() { this.id = 'none'; const s = this.score; this.score = null; s?.close?.(); }
  unlock() { const r = super.unlock(), c = this.ctx; if (c && this.vc !== c) { this.vc = c; this.V = this.K = null; this.live = []; this.pads = []; this.base = null; this.got = Promise.all([loadBank(c, HERE('voices')), loadBank(c, HERE('choir'))]).then(([v, k]) => { if (this.vc === c) { this.V = v; this.K = k; } }).catch(e => console.warn('voices', e)); } return r; }
  get own() { return true; }   // it brings its own music, so there is none to choose
  get now() { return this.fake ?? this.ctx.currentTime; }
  // The wall's clock and the loudspeaker's: the wall follows. What it gets back is how much time has really gone by
  sync(T, dt) { const c = this.ctx; if (!c || c.state !== 'running' || this.fake !== undefined) return dt; if (this.base === null) this.base = c.currentTime - T; const e = c.currentTime - this.base - (T + dt); if (Math.abs(e) > .15) { this.base = c.currentTime - T - dt; return dt; } return Math.max(0, dt + clamp(e * .06, -.003, .003)); }
  at(T) { return Math.max(this.now, T + (this.base ?? this.now - (this.W_?.T || 0))); }
  pan_(x) { return clamp(x / ((this.asp || 1.6) / 2), -1, 1) * .75; }
  // a way out: to the ear, and to the church
  way(pan, far) { const c = this.ctx, p = c.createStereoPanner(), f = c.createGain(); p.pan.value = pan; f.gain.value = far; p.connect(this.fx); p.connect(f).connect(this.send); return { p, end: () => { p.disconnect(); f.disconnect(); } }; }

  // One note. on: how it begins (d as in doo, b, m as in ma, l, h: just breath), v: its vowel, or m for a hum with the lips closed
  sing(q, s, row) {
    const c = this.ctx, V = this.V; if (!c || !V) return; const hum = q.v === 'm', S = V.near(row + (hum ? 'u' : q.v), q.m); if (!S) return; const loose = q.how === 'loop' || q.how === 'hum' ? R(-.010, .014) : 0, t = Math.max(this.now, this.at(q.at) + loose), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), w = this.way(this.pan_(s.x), hum ? .55 : q.how === 'mine' || q.how === 'call' ? .42 : .36), G = q.g * .52 * LOUD[row] * (hum ? 1.25 : 1), whole = S.d / 1, d = Math.min(Math.max(.10, q.d), whole - .10);
    src.buffer = V.buf; src.playbackRate.value = 2 ** ((q.m - S.m + R(-.05, .05)) / 12); f.type = 'lowpass'; f.Q.value = .4; const F = f.frequency, A = g.gain; A.setValueAtTime(0, t);
    if (hum) { F.setValueAtTime(row < 2 ? 420 : 560, t); A.linearRampToValueAtTime(G, t + .05); }
    else if (q.on === 'd') { F.setValueAtTime(650, t); F.exponentialRampToValueAtTime(11000, t + .040); A.linearRampToValueAtTime(G, t + .008); }
    else if (q.on === 'b') { F.setValueAtTime(280, t); F.exponentialRampToValueAtTime(9000, t + .060); A.linearRampToValueAtTime(G, t + .010); }
    else if (q.on === 'm') { F.setValueAtTime(400, t); F.setValueAtTime(400, t + .055); F.exponentialRampToValueAtTime(9000, t + .13); A.linearRampToValueAtTime(G * .55, t + .015); A.setValueAtTime(G * .55, t + .06); A.linearRampToValueAtTime(G, t + .12); }
    else if (q.on === 'l') { F.setValueAtTime(900, t); F.exponentialRampToValueAtTime(10000, t + .10); A.linearRampToValueAtTime(G * .7, t + .02); A.linearRampToValueAtTime(G, t + .08); }
    else { F.setValueAtTime(3500, t); F.exponentialRampToValueAtTime(12000, t + .10); A.linearRampToValueAtTime(G, t + .07); }
    // a low voice shuts its lips at the end: doom
    if (!hum && row < 3 && q.v !== 'a' && d > .2) { F.setValueAtTime(9000, t + d - .09); F.exponentialRampToValueAtTime(420, t + d); } A.setTargetAtTime(0, t + d, .045);
    src.connect(f).connect(g).connect(w.p); src.start(t, S.t, Math.min(whole, (d + .22) * src.playbackRate.value)); src.onended = w.end;
    // nobody sings two notes at once
    const o = this.live[s.i]; if (o && o.end > t) { o.g.cancelScheduledValues(t); o.g.setTargetAtTime(0, t, .018); } this.live[s.i] = { g: A, end: t + d + .2 };
  }
  // the choir: a few notes of the chord, each a loop that comes and goes slowly
  pad(M, t, d, g, open = false, slow = .7) { const c = this.ctx, K = this.K; if (!c || !K) return []; return M.map((m, i) => { const S = K.near(open ? 'ah' : 'oo', m), b = K.cut(S), n = c.createBufferSource(), a = c.createGain(), p = c.createStereoPanner(), f = c.createGain(); n.buffer = b; n.loop = true; n.loopStart = S.a; n.loopEnd = S.b - .002; n.playbackRate.value = 2 ** ((m - S.m) / 12); p.pan.value = (i % 2 ? .35 : -.35) * (i > 1 ? 1 : .5); f.gain.value = .5; const G = g * .20 * (m < 50 ? 1.15 : m > 66 ? .72 : 1); a.gain.setValueAtTime(0, t); a.gain.setTargetAtTime(G, t, slow * .45); if (d) a.gain.setTargetAtTime(0, t + d - .1, slow * .5); n.connect(a).connect(p); p.connect(this.fx); p.connect(f).connect(this.send); n.start(t, R(.2, 1.2)); if (d) n.stop(t + d + slow * 2.6); n.onended = () => { p.disconnect(); f.disconnect(); }; return { n, a }; }); }
  // something that is not sung
  shot(key, { gain = .3, pan = 0, far = .4, rate = 1, vary = .04, t = this.now, low = 0, delay = 0 } = {}) { const c = this.ctx, V = this.V, s = V?.pick(key); if (!s) return; const w = this.way(pan, far), x = V.play(c, w.p, s, { t: t + delay, gain, rate: rate * (1 + R(-vary, vary)), low }); if (x) x.src.onended = w.end; }
  hand(e) { const t = this.at(e.at) + R(-.006, .008), k = { s: ['snap', .26, .45], c: ['clap', .24, .5], k: ['foot', .46, .22] }[e.h]; this.shot(k[0], { gain: k[1] * e.g * R(.85, 1.1), far: k[2], t, pan: e.h === 'k' ? 0 : R(-.35, .35), rate: e.h === 'k' ? .92 : 1 }); }
  hush() { const t = this.ctx?.currentTime; for (const o of this.live) o?.g.setTargetAtTime(0, t, .05); this.let_(.15); } let_(r) { const t = this.now; for (const p of this.pads) { p.a.gain.cancelScheduledValues(t); p.a.gain.setTargetAtTime(0, t, r); p.n.stop(t + r * 7); } this.pads = []; }

  // between the notes: whoever is asleep breathes, and the largest of them snores
  air(W, asp, dt) { this.W_ = W; this.asp = asp; if (!W || !this.V || !this.ctx) return; const b = W.S[0]; if (!b.up && ['lobby', 'wake', 'board'].includes(W.state)) { this.snore -= dt; if (b.peek > .3) this.snore = Math.max(this.snore, 2.4); if (this.snore < 0) { this.snore = R(4.2, 5.4); this.shot('snore', { gain: .13, pan: this.pan_(b.x), far: .5, rate: .82 }); b.puff = W.T; } } }
  hear(ev, W, asp) {
    this.W_ = W; this.asp = asp; if (!this.ctx || !this.V) return; const S = W.S, row = i => W.song ? W.song.row(i) : Math.round(i * 8 / Math.max(1, S.length - 1)), X = i => S[i] ? this.pan_(S[i].x) : 0, small = i => i > S.length * .62;
    for (const e of ev) switch (e.k) {
      case 'note': { const q = e.q, s = S[q.s]; if (!s || q.how === 'last') break; const r = row(q.s); if (q.how === 'try') q.m = [38, 45, 50, 57, 60, 62, 65, 69, 74][r]; this.sing(q, s, r); break; }
      case 'hand': this.hand(e); break; case 'pad': { const M = e.M; this.pad([M[2], M[3], M[5], M[6]], this.at(e.at), e.d, e.g * .55, e.open); break; }
      case 'join': [3, 5].forEach((r, i) => { const s = S[Math.min(S.length - 1, 2 + i)]; if (s) this.sing({ v: 'm', on: 'm', m: [57, 62][i], g: .5, d: .4, at: W.T + .05 + i * .22, how: 'hum' }, s, r); }); break;
      case 'over': if (W.state === 'lobby' && !S[e.s].up && this.ok('over', 1.6)) this.shot('gasp', { gain: .13, pan: X(e.s), far: .4, rate: small(e.s) ? 1.18 : .9 }); break;
      case 'woke': if (e.big) this.shot('yawn', { gain: .42, pan: X(e.s), rate: .76, far: .55 }); else if (this.ok('yawn', 5)) this.shot('yawn', { gain: .24, pan: X(e.s), rate: small(e.s) ? 1.28 : .95, far: .45 }); else this.shot('gasp', { gain: .16, pan: X(e.s), rate: small(e.s) ? 1.2 : .92 }); break;
      case 'early': this.shot('shh', { gain: .30, pan: X(e.s), far: .35, rate: small(e.s) ? 1.12 : .94 }); break;
      case 'wrong': { const L = S.filter(s => s.up && s.i !== e.s).slice(-3), a = L[0], b = L[1] || a, m = W.song.pitch((a || S[0]).i, 0); if (a) { this.sing({ v: 'm', on: 'm', m: m + 3, g: .75, d: .20, at: W.T + .36, how: 'no' }, a, row(a.i)); this.sing({ v: 'm', on: 'm', m, g: .75, d: .34, at: W.T + .62, how: 'no' }, b, row(a.i)); } break; }
      case 'others': this.shot('sigh', { gain: .16, pan: X(e.s) }); break; case 'hint': this.shot('gasp', { gain: .24, pan: X(e.s), far: .25, rate: small(e.s) ? 1.15 : .92 }); break;
      case 'well': if (this.ok('glad', 9)) this.shot(Math.random() < .3 ? 'laugh' : 'giggle', { gain: .15, delay: R(.5, 1.0), pan: R(-.4, .4), far: .5 }); break;
      case 'finale': this.shot('gasp', { gain: .22, far: .5 }); break;
      case 'last': { this.let_(.3); const M = e.M, L = [M[0], M[1], M[2], M[4], M[5], M[6], M[8]].slice(0, 7); this.pads = this.pad(L, this.at(e.at), 0, 1.5, true, .16); for (const s of S) if (s.up) this.sing({ v: 'a', on: 'h', m: W.song.pitch(s.i, 0), g: .9, d: .8, at: e.at, how: 'last' }, s, row(s.i)); break; }
      case 'cut': this.let_(.035); this.shot('crowd', { gain: .34, far: .35, vary: 0, delay: .75 }); break; case 'sleep': this.shot('yawn', { gain: .18, rate: 1.1, far: .6 }); break; case 'gone': this.shot('sigh', { gain: .3 }); break;
    }
  }
}
