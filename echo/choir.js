// What happens on the wall. Somebody sings a tune, passed from one of them to the next; whoever holds a baton gives it back by pointing at the same ones in the same order. What was given back goes on by itself, and one more wakes up. When all are awake the wall sings its song.
// Everything runs on the beat of the song. Notes are handed out a moment before they sound, so that mouths and loudspeakers are on time.
import { Song, dice, TUNE, BAR, reach } from './song.js';
const { min, max, abs, hypot: hyp, floor, ceil, round, sin, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const AHEAD = .20, TRIES = 2, LIVES = 3, WHOLE = 20;   // seconds; how often a tune stays as it is before it gets shorter; how many slips one has in turns, and how long a row is when it is whole and nobody has to slip any more

export class Choir {
  // cast: who can sing, the largest first (cast.js)
  constructor(A, cast, { seed = 1, gentle = false, rule = 'song' } = {}) {
    Object.assign(this, { A, asp: A.asp, seed, gentle, rule, n: 0, T: 0, state: 'lobby', st_: 0, E: [], men: new Map(), rnd: dice(seed), song: null, cue: null, seen: 0, T0: 0, got: 0, kept: 0, first: 0, sung: 0, all: 0, bows: [] });
    this.S = cast.map((c, i) => ({ ...c, i, up: 0, line: [], att: 0, peek: 0, look: null, joy: 0, oops: 0, hint: 0, last: -9, breath: this.rnd() * 6 }));
  }
  say(k, o = {}) { if (this.E.length < 600) this.E.push({ k, ...o }); } take() { const e = this.E; this.E = []; return e; }
  // ---- who has a baton
  join(slot, name) { if (this.men.has(slot)) return; this.men.set(slot, { slot, name, x: 0, y: .3, on: 0, near: -1, hold: false, right: 0, wrong: 0, sure: 0, roses: 0, lives: LIVES, out: false, off: 0, hit: -9 }); if (this.rule === 'turns' && this.L && !this.L.includes(slot)) this.L = [...this.L, slot].sort((a, b) => a - b); this.say('join', { slot }); }
  leave(slot) { if (!this.men.delete(slot)) return; this.say('leave', { slot }); if (this.rule === 'turns' && this.who === slot) { if (this.state === 'turn') this.next(); else this.who = max(-1, this.nextOf(slot)); } }
  get spb() { return this.song?.spb || .68; } get beat() { return (this.T - this.T0) / this.spb; } get awake() { return this.S.filter(s => s.up).length; } get roses() { let n = 0; for (const m of this.men.values()) n += m.roses; return n; }
  // which bar of the four chords a beat belongs to. A tune always starts on the first
  bar(b) { const c = this.cue; return floor((b - (c && b >= c.B0 - 1e-6 ? c.B0 : this.c0 || 0)) / BAR + 1e-6); }
  // the one somebody points at: the nearest, a little further round it than it really is
  under(x, y, wide = 1) { let b = -1, bd = 1.35 * wide; for (const s of this.S) { const d = hyp((x - s.x) / (s.a * 1.25 + .028), (y - s.y) / (s.b * 1.2 + .028)); if (d < bd) { bd = d; b = s.i; } } return b; }
  aim(slot, x, y, hold) { const m = this.men.get(slot); if (!m) return; if (x !== undefined && x !== null) { m.x = x; m.y = y; m.on = 1; const was = m.near; m.near = this.under(x, y); if (m.near !== was && m.near >= 0) this.say('over', { slot, s: m.near }); } else m.on = 0; m.hold = !!hold; }

  // ---- one evening
  begin() {
    this.n++; this.song = new Song(this.S, { seed: this.seed * 31 + this.n * 7, slow: this.gentle ? .88 : 1 }); for (const s of this.S) Object.assign(s, { up: 0, line: [], joy: 0, oops: 0, hint: 0 }); for (const m of this.men.values()) Object.assign(m, { right: 0, wrong: 0, sure: 0, roses: 0, lives: LIVES, out: false }); Object.assign(this, { round: 0, cue: null, kept: 0, first: 0, sung: 0, all: 0, loud: 0, c0: 0, base: 0, bows: [], idle: 0, tunes: this.song.rounds, mood: this.song.M.name, wakes: null, lap: null, lines: null, end: false, chain: [], len: 0 }); this.T0 = this.T + .35; this.seen = 0; this.stirs = [];
    if (this.rule === 'turns') return this.turns(); this.go('wake'); const O = this.song.order; for (let i = 0; i < this.song.first; i++) this.stirs.push({ b: i * 2 + .02, s: O[i] }); this.prepare(TUNE); this.say('begin', { name: this.song.M.name });
  }
  go(s) { this.state = s; this.st_ = 0; }
  // the next tune, to start on a beat
  prepare(B0) { const r = this.round, S = this.song, O = S.order, k0 = S.awakeAt(r), awake = O.slice(0, k0), fresh = r && k0 > S.awakeAt(r - 1) ? O[k0 - 1] : null, k = [...this.men.values()].filter(m => !m.out).length, n = min(this.gentle ? 6 : 8, 3 + round(r * (this.gentle ? .55 : .8)) + (k > 2 ? 1 : 0)); this.band = [...this.men.keys()].sort((a, b) => a - b); this.cue = { B0, N: this.song.tune(awake, fresh, n, max(1, this.band.length)), at: B0 + TUNE, tries: 0, bad: false, clean: true }; this.got = 0; }
  // whose note it is. If somebody has gone, theirs are shared out
  slotOf(q) { const B = (this.band || []).filter(s => this.men.has(s)); return B.length ? B[q.p % B.length] : this.men.keys().next().value ?? -1; }

  // ---- a baton comes down
  tap(slot, x, y) {
    const m = this.men.get(slot); if (!m || m.out) return; if (x !== undefined && x !== null) this.aim(slot, x, y, m.hold); if (this.T - m.hit < .11) return; m.hit = this.T; const i = m.near >= 0 ? m.near : this.under(m.x, m.y, 1.8), s = this.S[i], st = this.state; if (!s) { this.say('tick', { slot, x: m.x, y: m.y }); return; }
    if (st === 'answer') return this.answer(m, s); if (st === 'turn') return this.turn(m, s); if (st === 'glad' || st === 'finale') return this.solo(m, s); if (st === 'last') return; if (st === 'call' && this.beat > this.cue.B0 + TUNE - .75) { this.go('answer'); return this.answer(m, s); }
    if ((st === 'call' || st === 'show') && this.T - (this.shh || -9) > 2.5) { this.shh = this.T; this.say('early', { slot, s: i }); s.look = { x: m.x, y: m.y, t: 1.2 }; }
    if (st === 'lobby' || st === 'board') { s.peek = 1; this.sing({ s: i, at: this.T, d: .55, v: 'o', on: 'm', m: 60 + (this.S.length - 1 - 2 * (this.S.length - 1 - i)) * 2, g: .5, how: 'try' }); }
  }
  // was it the one whose turn it is?
  answer(m, s) {
    const c = this.cue, q = c.N[this.got], b = this.beat; if (c.bad || !q) return; const mine = this.slotOf(q), want = q.s; this.idle = 0; this.all++;
    if (s.i === want && (mine === m.slot || mine < 0 || this.gentle || !this.men.has(mine))) {
      const gap = this.got ? q.t - c.N[this.got - 1].t : 0, e = this.got ? b - this.lastTap - gap : (b * 2 - round(b * 2)) / 2, sure = abs(e) < .24 ? 2 : abs(e) < .48 ? 1 : 0; this.lastTap = b; this.got++; m.right++; if (sure) { m.sure++; m.roses++; this.sung++; } s.joy = 1; const nx = c.N[this.got]; this.sing({ s: s.i, at: this.T, d: min(1.1, q.d * this.spb), v: q.v, on: q.on, m: this.song.pitch(s.i, this.bar(b)), g: 1, how: 'mine', slot: m.slot }); this.say('right', { slot: m.slot, s: s.i, n: this.got, of: c.N.length, sure, to: nx ? nx.s : -1 }); if (this.got === c.N.length) this.well(m); return;
    }
    if (s.i === want) { this.say('others', { slot: m.slot, s: s.i, whose: mine }); this.S[s.i].oops = .5; return; }
    m.wrong++; s.oops = 1; c.clean = false; this.say('wrong', { slot: m.slot, s: s.i, want }); this.sing({ s: s.i, at: this.T, d: .32, v: 'o', on: 'b', m: this.song.pitch(s.i, this.bar(b)), g: .55, how: 'no' }); for (const o of this.S) if (o.up && o.i !== s.i) o.look = { of: s.i, t: 1.1 };
    if (!this.gentle) { c.bad = true; c.back = ceil((b + 1.6 - c.at) / BAR) * BAR + c.at; this.say('again', {}); }
  }
  // it was right: from now on they go on singing it, and somebody new wakes up
  well(m) {
    const c = this.cue, b = this.beat, last = this.round >= this.song.rounds - 1; this.song.keep(c.N); this.kept++; if (c.clean && !c.tries) { this.first++; for (const o of this.men.values()) o.roses += 2; } this.cue = null; this.round++; for (const s of this.S) if (s.up) s.joy = 1; this.say('well', { slot: m.slot, n: this.kept, of: this.song.rounds, clean: c.clean && !c.tries }); this.go('glad'); this.c0 = this.c0At(b, c.B0);
    let B = ceil((b + 3.2 - c.B0) / TUNE) * TUNE + c.B0; if (this.round > 2 && this.round % 2) B += TUNE; if (last) { this.until = B; this.end = true; return; } this.end = false; const k = this.song.awakeAt(this.round); for (let i = this.song.awakeAt(this.round - 1); i < k; i++) this.stirs.push({ b: max(b + 1, B - 5), s: this.song.order[i] }); this.prepare(B); }
  c0At(b, B0) { return B0; }
  // while the wall sings by itself, whoever is touched sings something of their own
  solo(m, s) { if (!s.up) { s.peek = 1; return; } if (this.cue && this.beat > this.cue.B0 - 1.3) return; const b = this.beat, t0 = ceil(b * 2 + .15) / 2, C = [0, 1, 0]; const R = this.S.filter(o => o.up).map(o => o.i), k = R.indexOf(s.i); void R; void k; C.forEach((u, i) => { const tb = t0 + i * .5, bar = this.bar(tb), base = this.song.pitch(s.i, bar), up = this.song.M.chords[((bar % 4) + 4) % 4].map(v => v + this.song.up).filter(v => v > base).sort((p, q) => p - q)[0] ?? base + 3; this.sing({ s: s.i, at: this.T0 + tb * this.spb, d: (i === 2 ? 1.1 : .42) * this.spb, v: 'aoa'[i], on: i ? 'h' : 'd', m: u ? min(up, base + 5) : base, g: .95, how: 'solo', slot: m.slot }); }); s.joy = 1; this.say('solo', { slot: m.slot, s: s.i }); }

  // ---- in turns: everybody repeats all of it and adds one of their own
  turns() { const O = this.song.order; this.chain = []; this.len = 0; this.whole = false; this.go('wake'); const k = min(this.S.length, 4 + (this.men.size > 2 ? 1 : 0)); for (let i = 0; i < k; i++) this.stirs.push({ b: i * 1.5 + .02, s: O[i] }); this.L = [...this.men.keys()].sort((a, b) => a - b); this.who = this.L[0]; this.say('begin', { name: 'In turns' }); }
  // one more link: the wall chooses it when somebody plays alone, or to start with
  link(i = null) { const U = this.S.filter(s => s.up), l = this.chain.at(-1), P = U.filter(s => s.i !== l || this.rnd() < .12); if (i === null) i = P[floor(this.rnd() * P.length)].i; this.chain.push(i); if (this.chain.length > 2 && this.chain.length % 3 === 0) { const f = this.song.order.find(o => !this.S[o].up); if (f !== undefined) this.stirs.push({ b: this.beat + 1, s: f }); } }
  show() { this.go('show'); this.pos = 0; this.at0 = ceil(this.beat + 1); const L = this.chain, d = L.length > 9 ? .5 : L.length > 5 ? .75 : 1; let t = this.at0; this.plan = L.map((s, i) => { const o = { s, b: t }; if (i + 1 < L.length) t += max(d, ceil(reach(this.S[s], this.S[L[i + 1]]) * .7 / this.spb * 4) / 4); return o; }); this.till = t + 1.1; }
  open(slot) { this.who = slot; this.go('turn'); this.pos = 0; this.wait = this.T; this.say('turn', { slot, n: this.chain.length }); }
  turn(m, s) {
    if (m.slot !== this.who) { this.say('others', { slot: m.slot, s: s.i, whose: this.who }); return; } if (!s.up) { s.peek = 1; return; } const L = this.chain, add = this.pos === L.length, w = 'uoai'[this.pos % 4], alone = this.L.length < 2; this.wait = this.T; this.idle = 0;
    if (add || s.i === L[this.pos]) { this.pos++; m.right++; m.sure++; m.roses++; s.joy = 1; this.sing({ s: s.i, at: this.T, d: .62, v: w, on: 'd', m: this.song.pitch(s.i, this.bar(this.beat)), g: 1, how: 'mine', slot: m.slot }); this.say('right', { slot: m.slot, s: s.i, n: this.pos, of: L.length + (alone ? 0 : 1), sure: 2, to: this.pos < L.length ? L[this.pos] : -1, add }); if (add) { this.link(s.i); this.len = L.length; this.say('well', { slot: m.slot, n: L.length, of: 0, clean: true }); return L.length >= WHOLE ? this.all_() : this.next(); } if (alone && this.pos === L.length) { this.len = L.length; if (L.length >= WHOLE) { this.say('well', { slot: m.slot, n: this.len, of: 0, clean: true }); return this.all_(); } this.link(); this.say('well', { slot: m.slot, n: this.len, of: 0, clean: true }); for (const o of this.S) if (o.up) o.joy = 1; this.go('pass'); this.after = 'show'; } return; }
    m.wrong++; s.oops = 1; this.slip(m, s.i, L[this.pos]);
  }
  slip(m, s, want) { if (!m) return this.rest(); m.lives--; this.say('wrong', { slot: m.slot, s, want, left: m.lives }); if (s >= 0) this.sing({ s, at: this.T, d: .32, v: 'o', on: 'b', m: this.song.pitch(s, this.bar(this.beat)), g: .55, how: 'no' }); if (m.lives <= 0) { m.out = true; this.say('gone', { slot: m.slot }); } this.go('pass'); this.after = 'show'; const left = this.L.filter(q => this.men.has(q) && !this.men.get(q).out); if (!left.length || (this.L.length > 1 && left.length < 2)) { this.after = 'end'; this.win = left[0] ?? -1; } else if (m.out) this.who = this.nextOf(m.slot); }
  all_() { this.whole = true; for (const o of this.S) if (o.up) o.joy = 1; this.go('pass'); this.after = 'end'; this.win = -1; }
  nextOf(slot) { const L = this.L.filter(q => this.men.has(q) && !this.men.get(q).out); if (!L.length) return -1; const i = L.findIndex(q => q > slot); return L[i < 0 ? 0 : i]; }
  next() { const n = this.nextOf(this.who); if (n < 0) { this.go('pass'); this.after = 'end'; this.win = -1; return; } this.who = n; this.go('pass'); this.after = 'turn'; }

  // ---- notes. at: when, in seconds of this wall's own clock
  sing(q) { q.at = max(q.at, this.T); const s = this.S[q.s]; if (!s) return; s.line = s.line.filter(o => o.at + o.d > this.T - .3 && !(o.at > q.at - .06 && o.at < q.at + .10 && o.how !== q.how)); s.line.push(q); s.last = max(s.last, q.at + q.d); this.say('note', { q }); }
  // everything that falls due before a certain beat
  score() {
    const to = this.beat + AHEAD / this.spb, from = this.seen, S = this.song; if (!S || to <= from) return; this.seen = to; const st = this.state, c = this.cue, at = b => this.T0 + b * this.spb, due = b => b > from - 1e-9 && b <= to - 1e-9;
    for (const q of this.stirs) if (!q.done && q.b <= to) { q.done = true; const s = this.S[q.s]; this.wakes = [...(this.wakes || []), { t: at(q.b), s: q.s }]; void s; } this.stirs = this.stirs.filter(q => !q.done);
    // the tune, sung to whoever is listening
    if (c && !c.told) for (const q of c.N) { const b = c.B0 + q.t; if (due(b)) { this.sing({ s: q.s, at: at(b), d: q.d * this.spb, v: q.v, on: q.on, m: S.pitch(q.s, this.bar(b)), g: 1, how: 'call', slot: this.slotOf(q), n: c.N.indexOf(q) }); } }
    // everything learned so far goes on: aloud when the wall sings by itself, hummed behind a tune
    if (S.loops.length && !['last', 'bow', 'board', 'lobby'].includes(st)) { const L = this.lap ||= {}; if (L.n !== S.loops.length) { L.n = S.loops.length; L.N = S.round_(); } const B = this.base || 0, cut = c ? c.B0 - 1e-6 : 1e9; for (const base of c && c.B0 !== B && to > cut ? [B, c.B0] : [B]) for (let k = floor((from - base) / TUNE); k <= floor((to - base) / TUNE); k++) for (const q of L.N) { const b = base + k * TUNE + q.t; if (!due(b) || (base !== B ? b < cut : c && c.B0 !== B && b >= cut)) continue; const back = c && b >= c.B0 - .01, C = back ? c.N : null; if (C && C.some(e => e.s === q.s && [c.B0, c.at].some(B => abs(B + e.t - b) < .6))) continue; const s = this.S[q.s], old = L.n - 1 - q.k, g = back ? .30 : (.62 + .38 / (1 + old * .5)) * (this.loud_ ? .55 + .75 * s.att : 1); this.sing({ s: q.s, at: at(b), d: q.d * this.spb, v: back ? 'm' : q.v, on: back ? 'm' : q.on, m: S.pitch(q.s, this.bar(b)), g, how: back ? 'hum' : 'loop' }); } }
    if (this.lines) for (const q of this.lines) if (due(q.b)) this.sing({ s: q.s, at: at(q.b), d: q.d * this.spb, v: q.v, on: q.on, m: S.pitch(q.s, this.bar(q.b)), g: 1.05, how: 'solo' });
    // hands and feet, and the choir behind it all
    if (!['lobby', 'last', 'bow', 'board'].includes(st)) { const lv = this.rule === 'turns' ? min(3, 1 + (this.len || 0) / 4) : st === 'finale' ? 3 : min(3, this.round); for (let k = floor(from / BAR); k <= floor(to / BAR); k++) for (const [t, h] of S.M.clap) { const b = k * BAR + t; if (!due(b) || b < 3.5) continue; if (h !== 's' && lv < (h === 'k' ? 2 : 1.5)) continue; const back = c && b >= c.B0 - .01; if (back && h !== 's') continue; this.say('hand', { at: at(b), h, g: (back ? .45 : .75) * (.6 + .4 * min(1, lv / 2)) }); } for (let k = floor(from / BAR) - 1; k <= ceil(to / BAR); k++) { const b = (c && k * BAR >= c.B0 ? 0 : 0) + k * BAR; if (!due(b)) continue; const back = c && b >= c.B0 - .01; this.say('pad', { at: at(b), d: BAR * this.spb, M: S.M.chords[((this.bar(b) % 4) + 4) % 4].map(v => v + S.up), g: (back ? .55 : .85) * min(1, .35 + .22 * this.round + (st === 'finale' ? .3 : 0)), open: st === 'finale' }); } }
  }

  step(dt) {
    this.T += dt; this.st_ += dt; const st = this.state, b = this.beat, c = this.cue; for (const m of this.men.values()) if (m.on) { const s = this.S[m.near]; if (s) { s.near = m; s.nearT = this.T; } }
    for (const s of this.S) { const on = s.nearT > this.T - .05; s.att += ((on ? 1 : 0) - s.att) * min(1, dt * 5); s.joy = max(0, s.joy - dt * .45); s.oops = max(0, s.oops - dt * .8); s.peek = max(on && !s.up ? 1 : 0, s.peek - dt * .7); if (s.look && (s.look.t -= dt) < 0) s.look = null; s.hint = 0; } this.loud_ = [...this.men.values()].some(m => m.on && m.near >= 0);
    if (this.wakes) { for (const w of this.wakes) if (!w.done && this.T >= w.t) { w.done = true; const s = this.S[w.s]; if (s.up) continue; s.up = 1; s.woke = this.T; this.say('woke', { s: w.s, big: w.s === 0 }); const tb = ceil(b + 1.4); this.sing({ s: w.s, at: this.T0 + tb * this.spb, d: 1.5 * this.spb, v: 'a', on: 'm', m: this.song.pitch(w.s, this.bar(tb)), g: .9, how: 'woke' }); } this.wakes = this.wakes.filter(w => !w.done); }
    if (this.song) this.score(); this.lone = this.men.size || st === 'lobby' || st === 'board' ? 0 : (this.lone || 0) + dt; if (this.lone > 12) { this.lone = 0; return this.rest(); }   // everybody has gone home
    switch (st) {
      case 'lobby': break;
      case 'wake': if (this.rule === 'turns') { if (b > 8) { this.link(); this.show(); } } else if (b >= c.B0 - .05) { this.base = c.B0; this.c0 = c.B0; this.go('call'); this.say('call', { n: this.round + 1, of: this.song.rounds }); } break;
      case 'call': if (this.base !== c.B0 && b >= c.B0) this.base = this.c0 = c.B0; if (b >= c.B0 + TUNE - .5) { this.go('answer'); this.got = 0; this.lastTap = c.at; this.say('yours', { n: c.N.length, slot: this.slotOf(c.N[0]) }); } break;
      case 'answer': {
        if (c.bad) { if (b >= c.back - AHEAD / this.spb - .12) this.recall(false, c.back); break; } const q = c.N[this.got], since = b - (this.got ? this.lastTap + (q.t - c.N[this.got - 1].t) : c.at + q.t), g = this.gentle; if (since > (g ? .5 : 1.3)) for (const s of this.S) if (s.up && s.i !== q.s) s.look = { of: q.s, t: .4 }; if (since > (g ? 1.2 : 2.6)) this.S[q.s].hint = 1; if (since > (g ? 1.2 : 2.6) && !this.hinted) { this.hinted = true; this.say('hint', { s: q.s, slot: this.slotOf(q) }); } if (since < 1) this.hinted = false;
        if (since > 14) { this.idle = (this.idle || 0) + 1; if (this.idle > 5) { this.rest(); break; } this.recall(true); } break; }
      case 'glad': if (this.end) { if (b >= this.until - .05) this.last_(); } else if (c && b >= c.B0 - .05) { this.base = c.B0; this.c0 = c.B0; this.go('call'); this.say('call', { n: this.round + 1, of: this.song.rounds }); } break;
      case 'finale': if (b >= this.until - .05) { this.go('last'); this.lines = null; const M = this.song.M.chords[0].map(v => v + this.song.up); this.say('last', { at: this.T, M }); for (const s of this.S) if (s.up) this.sing({ s: s.i, at: this.T, d: 9.5, v: 'a', on: 'h', m: this.song.pitch(s.i, 0), g: .9, how: 'last' }); } break;
      case 'last': { const held = [...this.men.values()].some(m => m.hold); if (held) this.held = true; if ((this.st_ > 2.4 && !held && (this.held || this.st_ > 4.2)) || this.st_ > 9.2) { for (const s of this.S) for (const q of s.line) if (q.how === 'last') q.d = min(q.d, max(.1, this.T - q.at)); this.say('cut', {}); this.held = false; this.go('bow'); } break; }
      case 'bow': if (this.st_ > 6.5) { this.go('board'); this.say('board', {}); } break;
      case 'board': if (this.st_ > 14 && this.S.some(s => s.up)) { for (const s of this.S) s.up = 0; this.song = null; this.say('sleep', {}); } break;
      // in turns
      case 'show': { const P = this.plan; for (const q of P) if (!q.done && q.b <= b + AHEAD / this.spb) { q.done = true; this.sing({ s: q.s, at: this.T0 + q.b * this.spb, d: .62, v: 'uoai'[P.indexOf(q) % 4], on: 'd', m: this.song.pitch(q.s, this.bar(q.b)), g: 1, how: 'call', slot: this.L.length > 1 ? this.who : -1, n: P.indexOf(q) }); } if (b >= this.till) this.open(this.who); break; }
      case 'turn': { const w = this.T - this.wait, L = this.chain, q = L[this.pos], lim = (this.gentle ? 9 : 5.5) + (this.pos ? 0 : 3); if (q !== undefined && this.gentle && w > 2.2) { for (const s of this.S) if (s.up && s.i !== q) s.look = { of: q, t: .4 }; if (w > 3.6) this.S[q].hint = 1; } if (w > lim) { this.idle++; if (this.idle > 4) { this.rest(); break; } this.slip(this.men.get(this.who) || [...this.men.values()][0], -1, q ?? -1); } break; }
      case 'pass': if (this.st_ > 1.1) { if (this.after === 'show') this.show(); else if (this.after === 'turn') this.open(this.who); else { this.go('last'); this.say('last', { at: this.T, M: this.song.M.chords[0].map(v => v + this.song.up) }); for (const s of this.S) if (s.up) this.sing({ s: s.i, at: this.T, d: 9.5, v: 'a', on: 'h', m: this.song.pitch(s.i, 0), g: .9, how: 'last' }); } } break;
    } for (const s of this.S) if (s.line.length > 12) s.line = s.line.filter(q => q.at + q.d > this.T - .5);
  }
  // once more, from the next bar on; and if it was too long, a little shorter
  recall(idle = false, on = null) { const c = this.cue, b = this.beat; if (!idle) c.tries++; c.clean = false; let N = c.N; if (c.tries > TRIES && N.length > 3) { N = N.slice(0, -1); N.at(-1).d = min(1.7, TUNE - N.at(-1).t); c.tries = 1; } const B0 = on ?? ceil((b + AHEAD / this.spb + .12 - c.at) / BAR) * BAR + c.at; this.cue = { ...c, N, B0, at: B0 + TUNE, bad: false }; this.got = 0; this.go('call'); this.say('call', { n: this.round + 1, of: this.song.rounds, again: true }); }
  last_() { this.go('finale'); this.c0 = this.until; this.base = this.until; const B = this.until, aw = this.S.filter(s => s.up).map(s => s.i), D = [this.song.descant(aw), this.song.descant(aw)]; this.until = B + TUNE * 4; this.lines = [...D[0].map(q => ({ ...q, b: B + TUNE + q.t })), ...D[1].map(q => ({ ...q, b: B + TUNE * 2 + q.t })), ...D[0].map(q => ({ ...q, b: B + TUNE * 3 + q.t }))]; for (const s of this.S) s.joy = 1; this.say('finale', {}); }
  // nobody there any more: everybody goes back to sleep
  rest() { this.go('lobby'); this.song = this.cue = null; this.idle = 0; for (const s of this.S) { s.up = 0; s.line = []; } this.say('sleep', {}); }
  // ---- somebody who plays by themselves, for trying things out: right with a chance of k
  ghost(slot, k = 1) { const m = this.men.get(slot); if (!m) return; const st = this.state, G = m.g ||= { b: -9 }; if (st === 'answer' && this.cue && !this.cue.bad) { const c = this.cue, q = c.N[this.got]; if (!q || (this.slotOf(q) !== slot && this.slotOf(q) >= 0)) return; const due = this.got ? this.lastTap + q.t - c.N[this.got - 1].t : c.at + q.t; if (G.for !== c.B0 * 100 + this.got) { G.for = c.B0 * 100 + this.got; G.b = max(due + (this.rnd() - .5) * .3, this.got ? 0 : G.wait || 0); G.s = this.rnd() < k ? q.s : this.S.filter(s => s.up)[floor(this.rnd() * this.awake)].i; } const s = this.S[G.s], u = clamp(1 - (G.b - this.beat) / 1.2); m.on = 1; m.x += (s.x - m.x) * min(1, u * .35 + .04); m.y += (s.y - m.y) * min(1, u * .35 + .04); m.near = this.under(m.x, m.y); if (this.beat >= G.b) { this.tap(slot, s.x, s.y); G.for = null; G.wait = this.beat + .8; } }
    else if (st === 'turn' && this.who === slot) { const q = this.chain[this.pos]; if (G.for !== this.chain.length * 100 + this.pos) { G.for = this.chain.length * 100 + this.pos; G.t = this.T + .5 + this.rnd() * .5; G.s = q !== undefined && this.rnd() < k ? q : this.S.filter(s => s.up)[floor(this.rnd() * this.awake)].i; } const s = this.S[G.s]; m.on = 1; m.x += (s.x - m.x) * .15; m.y += (s.y - m.y) * .15; if (this.T > G.t) { this.tap(slot, s.x, s.y); G.for = null; } }
    else if ((st === 'glad' || st === 'finale') && this.rnd() < .006) { const U = this.S.filter(s => s.up), s = U[floor(this.rnd() * U.length)]; this.tap(slot, s.x, s.y); } else if (st === 'last') m.hold = this.st_ < 5; else { m.hold = false; m.x += sin(this.T * .7 + slot) * .0006; m.y += sin(this.T * .9 + slot * 2) * .0006; } }
}
void PI;
