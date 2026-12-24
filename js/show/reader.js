// For the scenes that were made together with a piece of music. While that piece plays they go by its own page: which part it is in, every note as it sounds, and the ones that are about to.
// With any other sound, or none, there is a page all the same: made up from what is heard, with a journey that ends whenever the big scenes break loose.
const R = Math.random, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
export class Reader {
  constructor(stage) { this.s = stage; this.trip = 0; this.beat = 0; this.none = []; }
  read(dt, M) {
    if (M.arc) { this.mine = false; return M.arc; } const s = this.s, every = s.e.s.every || 42, x = clamp(s.since / every), a = s.ago; this.mine = true; const open = Math.min(20, every * .42);
    const [name, k, len, age] = a < open ? ['arrive', a / open, open, a] : a < open + 6 && s.since < every * .9 ? ['glow', (a - open) / 6, 6, a - open] : x < .58 ? ['drift', clamp((x - .5) / .08), every * .08, 1] : x < .68 ? ['stir', (x - .58) / .1, every * .1, 1] : x < .95 ? ['climb', (x - .68) / .27, every * .27, (x - .68) * every] : ['hold', clamp((x - .95) / .05), every * .05, 1]; if (name === 'drift' && this.was !== 'drift') this.trip++; this.was = name;
    const due = [], pan = R() * 2 - 1; if (this.sn !== undefined) { if (M.snaps !== this.sn) due.push({ k: 'arp', m: 52 + 40 * R(), v: .5 + .4 * R(), pan, by: 'one', t: 0 }); if (M.hits !== this.hn) due.push({ k: R() < .5 ? 'hit' : 'bass', of: 'far', m: 36 + 10 * R(), v: clamp(.4 + .6 * M.kick), pan, by: 'two', t: 0 }); } this.sn = M.snaps; this.hn = M.hits; if (R() < dt * (.5 + 2.5 * M.level) * (name === 'hold' ? 0 : 1)) due.push({ k: 'arp', m: 50 + 44 * R(), v: .3 + .5 * R(), pan: R() * 2 - 1, by: 'three', t: 0 });
    this.beat += dt * 1.9; return { name, k, age, len, due, soon: this.none, now: 0, beat: this.beat, trip: this.trip, key: 0, word: '', tension: { drift: .06, stir: mix(.1, .28, k), climb: mix(.28, 1, k ** 1.25), hold: 1 }[name] || 0, open: { arrive: .5 + .5 * Math.exp(-age / 9), glow: .5 * (1 - k) }[name] || 0 };
  }
}
