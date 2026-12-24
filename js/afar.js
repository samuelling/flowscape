// The paired phone as the camera (join/eye.js is its other half). It does the looking and the working out by itself, with the same code that runs here (js/scan.js).
// This side only puts up the patterns it asks for, and is handed the finished shape.
import { unpack } from './parcel.js';
export class Afar {
  // o: { changed(), asked() }: something is different now; somebody pressed Scan on the phone
  constructor(o) { this.o = o; this.id = null; this.ch = null; this.state = ''; this.run = null; this.here = null; this.picture = null; }
  get live() { return this.state === 'live' && this.ch?.readyState === 'open'; }
  // a phone has opened its eye
  meet(id, ch) {
    this.ch?.close(); this.id = id; this.ch = ch; this.state = 'met'; this.here = null; ch.binaryType = 'arraybuffer'; ch.onmessage = e => { if (this.ch !== ch) return; this.heard = performance.now(); if (typeof e.data !== 'string') return this.bytes(new Uint8Array(e.data)); let m; try { m = JSON.parse(e.data); } catch { return; } this.hear(m); };
    ch.onclose = () => { if (this.ch === ch) this.gone(); }; this.o.changed();
  }
  gone() { this.ch = null; this.id = null; this.state = ''; this.here = null; this.picture = null; this.run?.no(new Error('lost')); this.o.changed(); }
  // done with it: the phone puts its camera away
  close() { this.send({ off: 1 }); this.state = this.ch ? 'met' : ''; this.here = null; this.picture = null; }
  send(m) { try { this.ch?.send(JSON.stringify(m)); } catch { /* it has gone */ } }
  async hear(m) {
    const r = this.run; if (m.here) { const was = this.live; this.here = m.here; this.state = 'live'; if (!was) this.o.changed(); } if (m.off) { this.state = 'met'; this.here = null; this.picture = null; r?.no(new Error('lost')); this.o.changed(); } if (m.go && !r) this.o.asked?.(); if (!r) return;
    if (m.pat) { await r.E.pattern(m.pat); this.send({ did: m.n }); } if (m.at) r.onProgress?.(m.at[0], m.at[1]); if (m.halt) r.no(new Error('cancelled')); if (m.err) r.no(new Error(m.err)); if (m.surf) { r.all = new Uint8Array(m.surf.bytes); r.got = 0; r.full = m.surf.full; }
  }
  // 1: a small picture to aim by. 2: the next piece of the shape
  async bytes(b) {
    if (b[0] === 1) { try { const p = await createImageBitmap(new Blob([b.subarray(1)], { type: 'image/jpeg' })); this.picture?.close(); this.picture = p; this.o.seen?.(p); } catch { /* the next one will do */ } return; }
    const r = this.run; if (b[0] !== 2 || !r?.all) return; r.all.set(b.subarray(1), r.got); r.got += b.length - 1; r.onProgress?.(.97 + .03 * r.got / r.all.length, 'Fetching the shape'); if (r.got < r.all.length) return;
    try { const surface = await unpack(r.all); this.send({ got: 1 }); r.ok({ surface, full: r.full }); } catch (e) { console.warn(e); r.no(new Error('lost')); }
  }
  // The scan, done over there. E: whatever shows the patterns. Gives { surface, full: how wide the camera saw, in degrees }
  scan(E, opt, { onProgress, cancelled = () => false } = {}) {
    return new Promise((ok, no) => {
      if (!this.live) return no(new Error('lost')); let t = 0; const end = f => v => { if (!this.run) return; clearInterval(t); this.run = null; f(v); }; this.run = { E, onProgress, ok: end(ok), no: end(no) }; this.heard = performance.now(); this.send({ scan: { opt, size: E.size() } });
      // while it works out the shape it can't answer for a while; that is not silence yet
      t = setInterval(() => { if (cancelled()) { this.send({ stop: 1 }); this.run?.no(new Error('cancelled')); } else if (performance.now() - this.heard > 90000 || this.ch?.readyState !== 'open') this.run?.no(new Error('lost')); }, 120);
    });
  }
}
