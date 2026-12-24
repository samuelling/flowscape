// What happens up there: when somebody asks for it, or by itself every few minutes. One thing at a time.
const wait = ms => new Promise(r => setTimeout(r, ms));
export class Happen {
  // o: { score() what is playing, or nothing; free() whether it may do something by itself just now; changed() }
  constructor(sky, o) { this.k = sky; this.o = o; this.next = 24; this.was = ''; this.n = 0; this.last = ''; }
  get now() { const k = this.k; return k.flying ? k.voyage : k.turning?.on ? k.turning : k.falling?.on ? k.falling : k.waking?.on ? k.waking : null; }
  get on() { const k = this.k; return k.flying ? 'fly' : k.turning?.on ? 'night' : k.falling?.on ? 'fall' : k.waking?.on ? 'wake' : ''; }
  // If the music can climb, it is asked to, and what happens arrives when the music does. The answer is how long that will be, or nothing
  async climb() { const k = this.k, s = this.o.score(); if (s?.rise && k.arc && !['climb', 'hold'].includes(k.arc.name)) { s.rise(); await wait(140); } return k.arc && Number.isFinite(k.arc.until) ? k.arc.until : 0; }
  // off, to the star that is asked for or the finest one in front
  async fly(to) { const v = await this.k.voyager(); if (this.on) return; const until = await this.climb(); this.go('fly', v, () => v.start(to, until)); }
  // all of the coming night, and the day after it
  async night() { const v = await this.k.turner(); if (this.on) return; const until = await this.climb(); this.go('night', v, () => v.start(until)); }
  // the stars come down onto the wall, and go up again
  async fall() { const v = await this.k.faller(); if (this.on) return; const until = await this.climb(); this.go('fall', v, () => v.start(until)); }
  // one of the figures gets up. The one that is asked for, or else one that stands on the wall just now and has not been up last
  async wake(name) { const v = await this.k.waker(), U = v.up(), q = U.find(u => u.n === name) || U.filter(u => u.here && u.n !== this.woke)[0] || U.filter(u => u.n !== this.woke)[0] || U[0]; if (!q) return this.night(); v.m = await v.model(q.n); if (this.on) return; const until = await this.climb(); this.woke = q.n; this.go('wake', v, () => v.start(q.n, until)); }
  go(what, v, f) { this.last = what; this.n++; v.onend = () => this.done(); f(); this.o.changed(); }
  done() { this.next = 70 + 60 * Math.random(); this.o.changed(); }
  stop() { this.now?.stop(); this.o.changed(); }
  // by itself: with the music, if it says where it is going, and otherwise now and then
  big() { const L = ['wake', 'fall', 'night', 'wake', 'fly']; this.i = ((this.i ?? -1) + 1) % L.length; return this[L[this.i]]().catch(() => {}); }
  step(dt) {
    const k = this.k, A = k.arc, N = A?.name || '', turn = N !== this.was; this.was = N; if (this.on) return; this.next -= dt; if (!this.o.free()) { this.next = Math.max(this.next, 9); return; }
    if (A) { if (turn && N === 'climb' && A.until > 16) this.big(); return; } if (this.next < 0) { this.next = 60; this.big(); }
  }
}
