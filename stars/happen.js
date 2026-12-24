// What happens up there: when somebody asks for it, or by itself every few minutes. One thing at a time.
const wait = ms => new Promise(r => setTimeout(r, ms));
export class Happen {
  // o: { score() what is playing, or nothing; free() whether it may do something by itself just now; changed() }
  constructor(sky, o) { this.k = sky; this.o = o; this.next = 24; this.was = ''; this.n = 0; }
  get on() { return this.k.flying ? 'fly' : ''; }
  // ---- off, to the star that is asked for or the finest one in front. If the music can climb, it does, and arrives when the ship does
  async fly(to) { const k = this.k, v = await k.voyager(); if (v.on) return; const s = this.o.score(); let until = 0; if (s?.rise && k.arc && !['climb', 'hold'].includes(k.arc.name)) { s.rise(); await wait(140); } if (k.arc && Number.isFinite(k.arc.until)) until = k.arc.until; this.go('fly', () => { v.onend = () => this.done(); v.start(to, until); }); }
  go(what, f) { this.last = what; this.n++; f(); this.o.changed(); }
  done() { this.next = 70 + 60 * Math.random(); this.o.changed(); }
  stop() { if (this.k.flying) this.k.voyage.stop(); this.o.changed(); }
  // by itself: with the music, if it says where it is going, and otherwise now and then
  step(dt) {
    const k = this.k, A = k.arc, N = A?.name || '', turn = N !== this.was; this.was = N; if (this.on) return; this.next -= dt; if (!this.o.free()) { this.next = Math.max(this.next, 9); return; }
    if (A) { if (turn && N === 'climb' && A.until > 16) this.fly().catch(() => {}); return; } if (this.next < 0) { this.next = 60; this.fly().catch(() => {}); }
  }
}
