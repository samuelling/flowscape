// The song the wall sings. Every thing that can sing has one voice, the largest the lowest, and holds its own line through four chords. A tune is what happens when the note goes from one of them to the next, as with hand bells.
// Times are in beats. A round is two bars of tune, and the answer falls on the two chords after it, so whoever repeats it finishes the phrase.
const { min, max, abs, log2, hypot: hyp, floor, round } = Math;
export const dice = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const BAR = 4, TUNE = 8;   // beats in a bar; beats in a tune
// chords: nine voices each, from the bottom up, led so that everybody moves as little as they can. three: the beat is parted in three and swings. clap: what hands do, s snap, c clap, k a foot
export const MOODS = [
  { name: 'Circle song', bpm: 88, three: false, words: 0, chords: [[38, 45, 50, 57, 60, 62, 65, 69, 74], [41, 48, 53, 57, 60, 65, 67, 69, 72], [40, 48, 52, 55, 60, 64, 67, 72, 76], [43, 47, 50, 55, 59, 62, 67, 71, 74]], clap: [[0, 'k'], [1, 's'], [2.5, 'k'], [3, 'c']] },
  { name: 'Lullaby', bpm: 72, three: true, words: 1, chords: [[41, 48, 53, 57, 60, 65, 67, 69, 72], [40, 48, 55, 60, 62, 64, 67, 72, 74], [38, 45, 53, 57, 60, 62, 65, 69, 72], [46, 50, 53, 58, 62, 65, 69, 72, 74]], clap: [[2, 's']] },
  { name: 'Corner song', bpm: 96, three: true, words: 2, chords: [[43, 50, 55, 59, 62, 64, 67, 71, 74], [40, 47, 55, 59, 62, 64, 67, 71, 74], [45, 52, 55, 60, 64, 67, 69, 72, 76], [38, 50, 54, 60, 64, 66, 69, 72, 76]], clap: [[1, 's'], [3, 's']] },
  { name: 'Night song', bpm: 78, three: false, words: 3, chords: [[45, 52, 57, 60, 64, 67, 71, 72, 76], [41, 48, 57, 60, 64, 65, 69, 72, 76], [43, 48, 55, 60, 62, 64, 67, 72, 76], [40, 47, 55, 59, 62, 64, 67, 71, 74]], clap: [[0, 'k'], [2, 's'], [3.5, 'k']] },
  { name: 'Sunday song', bpm: 92, three: false, words: 2, chords: [[40, 47, 52, 56, 59, 64, 68, 71, 76], [38, 45, 54, 57, 62, 64, 66, 69, 74], [45, 52, 57, 61, 64, 69, 71, 73, 76], [47, 54, 57, 59, 64, 66, 69, 71, 76]], clap: [[0, 'k'], [1, 'c'], [2, 'k'], [3, 'c']] },
];
// which of the nine voices there are when there are fewer
export const ROWS = { 4: [0, 3, 5, 7], 5: [0, 2, 4, 5, 7], 6: [0, 2, 4, 5, 6, 8], 7: [0, 2, 3, 4, 5, 6, 8], 8: [0, 1, 2, 4, 5, 6, 7, 8], 9: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
// how the notes of a tune can fall, for so many of them; and who sings which, a letter for everybody: what comes back is what one remembers
const FALL = { 3: [[0, 2, 4], [0, 1.5, 3], [0, 2, 3], [0, 3, 4]], 4: [[0, 1, 2, 4], [0, 1.5, 3, 4], [0, 2, 3, 4], [0, 2, 4, 6]], 5: [[0, 1, 2, 3, 4], [0, 1.5, 3, 4, 6], [0, 1, 2, 4, 5], [0, 2, 3, 4, 6]], 6: [[0, 1, 2, 4, 5, 6], [0, 1.5, 3, 4, 5.5, 7], [0, 1, 2, 3, 4, 6], [0, 1.5, 3, 4, 5, 6]], 7: [[0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 4, 5, 6, 7], [0, 1.5, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5.5, 7]], 8: [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 1.5, 3, 4, 5, 5.5, 7]] };
const PLAN = { 3: ['abc', 'aba', 'abb', 'aab', 'acb'], 4: ['abac', 'abca', 'aabc', 'abcb', 'abab'], 5: ['abcab', 'aabac', 'abcba', 'abacb', 'abbac'], 6: ['abcabd', 'aabaac', 'abacad', 'abcabc', 'abbacc'], 7: ['abcabdc', 'aabaacd', 'abacabd', 'abcdabd'], 8: ['abcdabce', 'abacabad', 'aabbaacd'] };
// what they sing: how a note begins (d as in doo, m as in ma, b, l, or nothing) and its vowel, for a short one, a long one and the last
const WORDS = [{ on: 'd', short: 'u', long: 'a', last: 'a' }, { on: 'l', short: 'u', long: 'o', last: 'a' }, { on: 'b', short: 'a', long: 'o', last: 'a' }, { on: 'm', short: 'o', long: 'a', last: 'o' }, { on: 'd', short: 'i', long: 'a', last: 'o' }];
// How long a hand needs from one of them to the next, in seconds: longer the farther and the smaller it is (Fitts)
export const reach = (a, b) => a === b ? .20 : .30 + .15 * log2(1 + hyp(a.x - b.x, a.y - b.y) / (2.2 * min(b.a, b.b)));

export class Song {
  // S: who sings, the lowest first, each with a place and a size
  constructor(S, { seed = 1, mood = null, slow = 1 } = {}) {
    const rnd = this.rnd = dice(seed * 7919 + 17), n = this.n = S.length; this.S = S; this.M = MOODS[mood ?? floor(rnd() * MOODS.length)]; this.up = floor(rnd() * 3) - 1; this.bpm = this.M.bpm * slow; this.spb = 60 / this.bpm; this.rows = ROWS[max(4, min(9, n))].slice(0, n); this.loops = [];
    // They wake one after the other: three from the middle that stand near each other, then in turns a higher and a lower one. The largest sleeps longest, and when it joins in at last, the song has its floor
    let best = null; for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) { const L = [S[i], S[j], S[k]], d = hyp(L[0].x - L[1].x, L[0].y - L[1].y) + hyp(L[1].x - L[2].x, L[1].y - L[2].y) + hyp(L[0].x - L[2].x, L[0].y - L[2].y), m = (i + j + k) / 3 / (n - 1), v = -d * .8 - abs(m - .55) * 2 - (j - i < 1 || k - j < 1 ? 1 : 0) + rnd() * .25; if (!best || v > best.v) best = { v, L: [j, k, i] }; } const A = best ? best.L : S.map((_, i) => i).slice(0, 3); this.first = A.length; this.order = A.slice(); const rest = S.map((_, i) => i).filter(i => i && !A.includes(i)); while (rest.length) { const hi = this.order.length % 2; rest.sort((a, b) => hi ? b - a : a - b); this.order.push(rest.splice(rest.length > 2 ? floor(rnd() * 2) : 0, 1)[0]); } if (!this.order.includes(0)) this.order.push(0);
    this.rounds = max(6, min(7, this.order.length - this.first + 1));
  }
  // how many are awake in a round. Where there are fewer of them than rounds, some rounds bring a longer tune and nobody new
  awakeAt(r) { return this.first + round((this.order.length - this.first) * r / (this.rounds - 1)); }
  // the note somebody has in a bar
  pitch(i, bar) { const C = this.M.chords[((bar % 4) + 4) % 4]; return C[this.rows[i]] + this.up; }
  row(i) { return this.rows[i]; }
  // A tune for those who are awake, the newest among them. Many are tried: it has to lie well for the hand, to fall between what is sung already, and to be something one can keep in mind
  tune(awake, fresh, count, players = 1) {
    const { rnd, S, spb } = this, w = WORDS[this.M.words], busy = new Set(this.loops.flat().map(q => q.s + ':' + round(q.t * 2))), full = new Map(); for (const q of this.loops.flat()) full.set(round(q.t * 2) % (TUNE * 2), (full.get(round(q.t * 2) % (TUNE * 2)) || 0) + 1); const cnt = max(3, min(8, count)); let best = null;
    for (let go = 0; go < 420; go++) {
      const F = FALL[cnt][floor(rnd() * FALL[cnt].length)].map(t => this.M.three && t % 1 ? floor(t) + 2 / 3 : t), P = PLAN[cnt][floor(rnd() * PLAN[cnt].length)], L = [...new Set(P)], who = {}; const pool = awake.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } if (fresh !== null && pool.includes(fresh)) { pool.splice(pool.indexOf(fresh), 1); pool.splice(rnd() < .6 ? max(0, min(L.length, pool.length + 1) - 1) : floor(rnd() * min(L.length, pool.length + 1)), 0, fresh); } L.forEach((c, i) => { who[c] = pool[i % pool.length]; });
      const N = F.map((t, i) => ({ t, s: who[P[i]] })); let v = rnd() * .5; if (new Set(N.map(q => q.s)).size < min(3, awake.length, L.length)) continue; if (fresh !== null && !N.some(q => q.s === fresh)) continue;
      for (let i = 0; i < N.length; i++) { const q = N[i], p = N[i - 1]; if (p) { const have = (q.t - p.t) * spb, need = reach(S[p.s], S[q.s]) * 1.06; if (have < need) v -= 9 * (need - have) + .4; const d = abs(this.pitch(q.s, 0) - this.pitch(p.s, 0)); v += d > 0 && d <= 5 ? .32 : d <= 9 ? .12 : d > 14 ? -.45 : -.1; } if (busy.has(q.s + ':' + round(q.t * 2))) v -= .8; v -= .10 * (full.get(round(q.t * 2)) || 0); if (abs(q.t % 1) > .1) v += .12; }
      // it goes up and comes home, and the newest is heard where it counts
      const top = N.reduce((a, q, i) => this.pitch(q.s, 0) > this.pitch(N[a].s, 0) ? i : a, 0); if (top > 0 && top < N.length - 1) v += .35; if (N.at(-1).s === fresh || top === N.findIndex(q => q.s === fresh)) v += .5; if (this.pitch(N.at(-1).s, 0) < this.pitch(N[top].s, 0)) v += .15; for (const L_ of this.loops) if (L_.length === N.length && L_.every((q, i) => q.s === N[i].s)) v -= 3; if (!best || v > best.v) best = { v, N };
    }
    const N = best.N, cut = players > 1 ? this.share(N.length, players) : null; N.forEach((q, i) => { const gap = (i + 1 < N.length ? N[i + 1].t : TUNE) - q.t; q.d = min(gap * .92, i + 1 < N.length ? 1.25 : 1.7); q.v = i === N.length - 1 ? w.last : gap >= 1.5 ? w.long : w.short; q.on = w.on; q.p = cut ? cut[i] : 0; }); return N;
  }
  // whose notes are whose: in turns, a few at a time
  share(n, k) { const one = max(1, round(n / k / (n > k * 2 ? 2 : 1))), from = floor(this.rnd() * k), o = []; for (let i = 0; i < n; i++) o.push((from + floor(i / one)) % k); if (new Set(o).size < min(k, n)) for (let i = 0; i < n; i++) o[i] = (from + i) % k; return o; }
  keep(N) { this.loops.push(N.map(q => ({ ...q }))); }
  // Everything that has been learned, laid on top of each other, for two bars: nobody sings two things at once. late: how many of the last tunes only
  round_(from = 0) { const L = []; this.loops.forEach((N, k) => { if (k < from) return; for (const q of N) { const o = L.find(e => e.s === q.s && abs(e.t - q.t) < .3); if (o) { o.k = max(o.k, k); o.d = max(o.d, q.d); } else L.push({ ...q, k }); } }); L.sort((a, b) => a.t - b.t); for (const q of L) { const nx = L.find(e => e.s === q.s && e.t > q.t + .01); if (nx) q.d = min(q.d, (nx.t - q.t) * .92); } return L; }
  // a line over everything at the end: long notes of the highest that are there, going down the chord and up again
  descant(awake) { const H = awake.slice().sort((a, b) => b - a).slice(0, 4), R = [[0, 3], [3, 1], [4, 2.5], [6.5, 1.5]], P = [[0, 1, 2, 0], [1, 0, 2, 1], [0, 2, 1, 0], [2, 1, 0, 1]][floor(this.rnd() * 4)]; return R.map(([t, d], i) => ({ t, d: d * .95, s: H[P[i] % H.length], v: 'aoau'[i], on: 'h', k: 99 })); }
}
