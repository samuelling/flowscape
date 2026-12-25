// Writing a tune, for any number of beats to a bar. Of all the ways from here to there it looks for the one that mostly steps, leaps and comes back, leans on a beat and lets go,
// says a thing twice a little higher, and rises to one highest place. Then a few dozen of them are written, and the one that is best to sing is kept.
import { mod, clamp } from './page.js';
// a chord of a key, with the notes one may walk through while it stands, which of them wants up (lead) and which wants down (seven)
export function chord(w, key, [r, kind, low], major = true) {
  const c = w.spell(key, [r, kind, low]), rel = c.pcs.map(p => mod(p - key)), S = new Set(major ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10]);
  // every note of the chord that isn't in the key pushes out the neighbor it stands for
  for (const p of rel) if (!S.has(p)) { const n = major ? { 1: 2, 3: 4, 6: rel.includes(5) ? 7 : 5, 8: 9, 10: 11 }[p] : { 1: 2, 4: 3, 6: 5, 9: 8, 11: 10 }[p]; if (n !== undefined && !rel.includes(n)) S.delete(n); S.add(p); }
  const seven = { dom: 10, dom9: 10, dom13: 10, m7: 10, m9: 10, maj7: 11, half: 10, dim7: 9 }[kind]; return { ...c, r, scale: [...S].sort((a, b) => a - b).map(x => mod(x + key)), lead: rel.includes(11) && r !== 0 ? mod(key + 11) : -1, seven: seven !== undefined ? mod(c.root + seven) : kind === 'sus4' ? mod(c.root + 5) : -1 };
}
// S: when the notes are [{ at, d, like: the index of the note it echoes, must: a pitch, near: where it would like to be }]. at(beat): the chord there. bar: beats to a bar. shape(beat): where the line would like to be
export function tune(w, S, { at, bar = 4, key = 0, lo, hi, shape, leap = 1, free = .7, wide = 40, half = false }) {
  let B = [{ c: 0, N: [] }]; const heavy = b => mod(b + .01, bar) < .03 || (half && mod(b + .01, bar / 2) < .03);
  S.forEach((s, i) => {
    const h = at(s.at), down = heavy(s.at), strong = down || s.d >= 1.49, C = [], z = s.near ?? shape(s.at), P = []; for (let m = lo; m <= hi; m++) if (h.scale.includes(mod(m)) && (s.must === undefined || s.must === m)) P.push(m); if (!P.length && s.must !== undefined) P.push(s.must); const lad = w.ladder(h.scale, lo - 14, hi + 14), deg = m => { let j = 0; while (j < lad.length - 1 && lad[j] < m) j++; return j; };
    for (const b of B) for (const m of P) {
      const N = b.N, p = N[i - 1], pp = N[i - 2], inn = h.pcs.includes(mod(m)); let c = b.c + Math.abs(m - z) * (s.near !== undefined ? .5 : down ? .16 : .07) + w.u() * free;
      if (p !== undefined) {
        const d = m - p, D = Math.abs(d), out = b.out; if (D > 12) continue; c += D === 0 ? 1.4 : D <= 2 ? 0 : D <= 4 ? .7 * leap : D === 5 ? 1.4 * leap : D === 6 ? 9 : D === 7 ? 2 * leap : D <= 9 ? 2.6 * leap : D === 12 ? 3.4 * leap : 9; if (pp !== undefined) { const e = p - pp; if (Math.abs(e) >= 5) c += Math.sign(d) === -Math.sign(e) ? (D <= 2 ? 0 : 1.2) : D ? 4 : 2; if (e === 0 && d === 0) c += 3; if (Math.abs(e) === 2 && d === -e && !s.like) c += .5; }
        if (out) c += D === 1 || D === 2 ? (b.lean && d > 0 ? 6 : 0) : 14; if (!inn && !(D === 1 || D === 2) && !(D === 0 && strong)) c += 9; if (mod(p - key) === 11 && b.lead && !h.pcs.includes(mod(p)) && d !== 1) c += 8;
        if (s.like > 0 && i > s.like) { const g = b.D[s.like], f = deg(m) - deg(p); if (g !== undefined) c += Math.sign(g) === Math.sign(f) ? Math.min(3, Math.abs(g - f)) * .45 : 2.2; }
      } if (!inn) c += strong ? (p === m ? 1.6 : s.d >= 2 ? 9 : 4.2) : .35; if (mod(m) === h.lead && down && s.d >= 2) c += 1.5; C.push([c, b, m, inn, strong, h]);
    } C.sort((a, b) => a[0] - b[0]); const seen = new Map(); B = []; for (const [c, b, m, inn, st, hh] of C) { const k = m * 200 + (b.N[i - 1] ?? 0), was = seen.get(k) || 0; if (was > 2) continue; seen.set(k, was + 1); const D = b.D ? b.D.slice() : []; D[i] = i ? deg(m) - deg(b.N[i - 1]) : 0; B.push({ c, N: b.N.concat(m), D, out: !inn, lean: !inn && st, lead: mod(m) === hh.lead }); if (B.length >= wide) break; }
  }); const N = B[0]?.N || []; return S.slice(0, N.length).map((s, i) => ({ ...s, m: N[i] }));
}
// how good a tune is to sing: few leaps but some, one highest note and not at the very start, not too many notes said twice, and a range of about an octave
export function sings(T) { let c = 0, leaps = 0, same = 0; const M = T.map(n => n.m), top = Math.max(...M), low = Math.min(...M), at = M.lastIndexOf(top) / M.length; for (let i = 1; i < M.length; i++) { const d = Math.abs(M[i] - M[i - 1]); if (d > 2) leaps++; if (!d) same++; if (d > 7) c += .6; } const l = leaps / M.length; c += Math.abs(l - .28) * 9 + Math.max(0, same / M.length - .16) * 14 + Math.abs(top - low - 12.5) * .28 + (M.filter(m => m === top).length - 1) * .45 + Math.abs(at - .66) * 2.2; return -c; }
export function best(n, make, rate = sings) { let b = null, s = -1e9; for (let i = 0; i < n; i++) { const t = make(), q = rate(t); if (q > s) { s = q; b = t; } } return b; }
// a rhythm for a phrase: patterns by letter, and every letter that comes back is told which notes it echoes
export function rhythm(form, P, bar) { const S = [], first = new Map(); form.forEach((q, i) => { const L = Array.isArray(q) ? q : P[q], from = first.get(q); let at = i * bar; L.forEach((d, j) => { const rest = d < 0; if (!rest) S.push({ at, d, like: from !== undefined ? from + j : 0 }); at += Math.abs(d); }); if (from === undefined) first.set(q, S.length - L.filter(d => d > 0).length); }); return S; }
