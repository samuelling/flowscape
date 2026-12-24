// Who plays whom in Fathom, and what a mouse, a laser pointer, a thumb on a phone, a controller or a few keys mean for a diver.
// Everybody comes down to the same few wishes: walk this way, go there, use what is here, aim at that, let go of it.
import { clamp } from './deep.js';
const { hypot: hyp, max, min, abs, sign, round } = Math;

export class Hands {
  constructor(game, pad) { Object.assign(this, { game, pad, seats: new Map(), phones: new Map(), keys: new Set(), idle: new Map(), max: 4, W_: new Map() }); this.t = 0; }
  get W() { return this.game.W; } get H() { return this.game.H; }
  // a place in the crew: the first that nobody has. Its diver has been getting on by itself until now
  free() { for (let i = 0; i < this.max; i++) if (![...this.seats.values()].some(s => s.slot === i)) return i; return -1; }
  sit(id, kind, what) { let s = this.seats.get(id); if (s) return s; const i = this.free(); if (i < 0) return null; s = { id, slot: i, kind, what, since: performance.now(), P: { at: null, hold: false, seen: -9 }, press: false, leave: false, go: null }; this.seats.set(id, s); this.idle.set(id, 0); this.W.join(i); this.game.arc.onchange?.(); return s; }
  rise(id) { const s = this.seats.get(id); if (!s) return; this.seats.delete(id); this.W.leave(s.slot); this.game.arc.onchange?.(); }
  again() { for (const s of this.seats.values()) this.W.join(s.slot); }
  me(s) { return this.W.C[s.slot]; } post(s) { const c = this.me(s); return c.post >= 0 ? this.W.Q[c.post] : null; }
  // be somebody else. Whoever is left behind goes on alone
  swap(s, i) { if (i === s.slot || i < 0 || i >= this.max || [...this.seats.values()].some(o => o !== s && o.slot === i)) return false; this.W.leave(s.slot); s.slot = i; this.W.join(i); s.go = null; this.W.say('swap', { c: this.W.C[i] }); this.game.arc.onchange?.(); return true; }
  next(s, d) { for (let k = 1; k < this.max; k++) if (this.swap(s, (s.slot + d * k + this.max * 4) % this.max)) return; }
  // the first press makes somebody one of the crew, the next one begins, and from then on it is for the ship. True if it was
  begin(id, kind, what) { const had = this.seats.get(id), s = this.sit(id, kind, what); return !!s && !!had && this.game.pressed(s, performance.now() - s.since > 350); }

  // ---- pointing: a mouse, a finger on the wall, or the light of a phone
  // what lies at a place of the ship: somebody's post, a leak, or just a room
  hit(p, s) {
    const { W, H } = this, room = W.inside(p) ? W.under(p) : -1; if (room < 0) return null; const R = W.R[room]; let best = null, b = 9; for (const e of R.cracks) { const d = hyp(e.x - p[0], e.y - p[1]); if (d < .035 && d < b) { b = d; best = { x: e.sx, y: e.sy, post: -1, F: e.F ||= H.walk(e.sx, e.sy) }; } } if (best) return best; const L = W.Q.filter(q => q.r === room); for (const q of L) { const d = hyp(q.x - p[0], q.y - p[1]); if (d < b) { b = d; best = { x: q.x, y: q.y, post: q.i, F: q.F }; } } void s; return best || { x: p[0], y: p[1], post: -1, F: null };
  }
  down(s, p) {
    const W = this.W, P = s.P; P.at = p; P.seen = this.t; if (W.state === 'gift') { s.press = true; return; } if (!W.playing) return; const h = this.hit(p, s), q = this.post(s); if (!h) { P.hold = true; if (q && q.kind !== 'gun') s.press = true; return; } if (h.post >= 0 && q?.i === h.post) { P.hold = q.kind === 'gun'; if (q.kind !== 'gun') s.press = true; return; }
    // a post where a mate already sits is taken by being that mate
    if (h.post >= 0) { const o = W.Q[h.post].who; if (o >= 0 && !W.C[o].hum && this.swap(s, o)) return; } s.go = h;
  }
  move(s, p) { s.P.at = p; if (p) s.P.seen = this.t; } up(s) { s.P.hold = false; }
  over(room) { for (const s of this.seats.values()) if (s.P.at && this.t - s.P.seen < 4 && this.W.inside(s.P.at) && this.W.under(s.P.at) === room) return true; return false; }
  // rings of light where people point
  marks() { const L = [], W = this.W; for (const s of this.seats.values()) { const q = this.post(s), P = s.P; if (P.at && this.t - P.seen < 5) { if (W.playing && !W.inside(P.at)) L.push({ x: P.at[0], y: P.at[1], i: s.slot, k: q ? 1 : .4, n: q?.kind === 'gun' ? 4 : q?.kind === 'torp' ? 6 : 0, z: q ? .017 : .010 }); } else if (q?.kind === 'torp') L.push({ x: q.aim[0], y: q.aim[1], i: s.slot, n: 6, z: .017 }); } return L; }

  // ---- everybody's wishes, once for every step of the rules
  read(dt = 0) {
    this.t += dt; const out = this.W_, W = this.W, pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 5), here = new Set(pads.map(g => 'pad' + g.index)); for (const id of [...this.seats.keys()]) if (id.startsWith('pad') && !here.has(id)) this.rise(id); out.clear(); const put = (s, o) => { out.set(s.slot, { mx: 0, my: 0, fire: false, at: null, press: s.press, leave: s.leave, go: s.go, ...o }); s.press = s.leave = false; s.go = null; };
    // a controller: the left stick walks, aims and steers. A uses what is here, B lets go of it, the shoulders are the other three
    for (const g of pads) {
      const id = 'pad' + g.index, B = i => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : max(b.value, b.pressed ? 1 : 0)) : 0; }, dead = (x, y) => { const l = hyp(x, y); return l < .18 ? [0, 0] : [x / l * min(1, (l - .18) / .74), y / l * min(1, (l - .18) / .74)]; }, use = [0, 7].some(i => B(i) > .5), any = use || [1, 2, 3, 5, 4, 9].some(i => B(i) > .5), was = this.idle.get(id + '-') || 0, now = (use ? 1 : 0) | (B(1) > .5 ? 2 : 0) | (B(4) > .5 ? 4 : 0) | (B(5) > .5 ? 8 : 0) | (any ? 16 : 0), hit = now & ~was; this.idle.set(id + '-', now); let ok = false; if (hit & 16) ok = this.begin(id, 'pad', g.id); const s = this.seats.get(id); if (!s) continue; let [mx, my] = dead((g.axes[0] || 0) + (B(15) > .5) - (B(14) > .5), (g.axes[1] || 0) + (B(13) > .5) - (B(12) > .5)); const [ax, ay] = dead(g.axes[2] || 0, g.axes[3] || 0), q = this.post(s); if (q && hyp(ax, ay) > .2 && q.kind !== 'helm') { mx = ax; my = ay; }
      if (ok) { if (hit & 1) s.press = true; if (hit & 2) s.leave = true; if (hit & 4) this.next(s, -1); if (hit & 8) this.next(s, 1); } put(s, { mx, my, fire: use });
    }
    { const s = this.seats.get('desk'), K = this.keys; if (s) { const mx = K.has('r') - K.has('l'), my = K.has('down') - K.has('up'), P = s.P, q = this.post(s), at = P.at && this.t - P.seen < (q?.kind === 'helm' ? 1e9 : 12) && !(mx || my) ? P.at : null; put(s, { mx, my, fire: P.hold || K.has('use'), at: q || W.state === 'gift' ? at : null }); } }
    for (const [id, p] of this.phones) { const s = this.seats.get(id); if (!s) continue; const q = this.post(s); if (s.P.at && this.t - s.P.seen < 2) put(s, { fire: s.P.hold, at: q || W.state === 'gift' ? s.P.at : null }); else { if (q?.kind !== 'bubble' || hyp(p.mx, p.my) > .5) p.room = undefined; put(s, { mx: p.mx, my: p.my, fire: p.on && hyp(p.mx, p.my) > .2, ...(p.room === undefined ? {} : { room: p.room }) }); } }
    return out;
  }
  // ---- phones. The glass is a stick for whatever one is at. bits: 1 the thumb is down, 2 use it, 4 the button before and after a dive
  phone(id) { let p = this.phones.get(id); if (!p) this.phones.set(id, p = { mx: 0, my: 0, on: false, b: 0, map: 0 }); return p; }
  glass(id, at, bits) { const p = this.phone(id), was = p.b, s = this.seats.get(id); p.b = bits; p.on = !!(bits & 1); p.mx = at ? clamp(at[0] * 2 - 1, -1, 1) : 0; p.my = at ? clamp(at[1] * 2 - 1, -1, 1) : 0; if (bits & 4 && !(was & 4)) this.begin(id, 'phone', 'Phone'); else if (bits & 2 && !(was & 2) && s) s.press = true; }
  // the light of a phone that has been lined up with the wall
  ray(id, p, bits) { const q = this.phone(id), was = q.r || 0; q.r = bits & 1; if (bits & 1 && !was) { if (!this.begin(id, 'phone', 'Phone')) return; const s = this.seats.get(id); if (p) this.down(s, p); } const s = this.seats.get(id); if (!s) return; if (p) this.move(s, p); if (!(bits & 1) && was) this.up(s); }
  // a tap on the plan of the ship: a post, a room, or somebody to be
  tap(id, k, v) { const s = this.seats.get(id), W = this.W; if (!s) return; if (k === 3) { if (this.swap(s, v)) this.game.whisper(true); return; } if (!W.playing) return; if (k === 2 && W.Q[v]) { const q = W.Q[v], c = this.me(s); if (c.post === q.i) return; if (q.who >= 0 && !W.C[q.who].hum && this.swap(s, q.who)) { this.game.whisper(true); return; } s.go = { x: q.x, y: q.y, post: q.i, F: q.F }; } if (k === 1 && W.R[v]) { const R = W.R[v], e = R.cracks[0]; s.go = e ? { x: e.sx, y: e.sy, post: -1, F: e.F ||= this.H.walk(e.sx, e.sy) } : { x: R.r.x, y: R.r.y, post: -1, F: R.r.W }; } if (k === 4 && W.offer?.[v]) { W.pickAt = v; s.press = true; } if (k === 5) s.leave = true; if (k === 6 && W.R[v]) this.phone(id).room = v; }

  // ---- keyboard and mouse
  key(k, down) {
    if (k === null) { this.keys.clear(); return true; } const l = k.toLowerCase(), w = { arrowleft: 'l', arrowright: 'r', arrowup: 'up', arrowdown: 'down', a: 'l', d: 'r', w: 'up', s: 'down', ' ': 'use', enter: 'use', e: 'use', q: 'off', backspace: 'off', tab: 'next' }[l], n = '1234'.indexOf(l); if (!w && n < 0) return false; const had = this.keys.has(w || l); if (down) this.keys.add(w || l); else { this.keys.delete(w || l); return true; } if (had) return true; let s = this.seats.get('desk'); if (!s || w === 'use') { if (!this.begin('desk', 'desk', 'Keyboard')) return true; s = this.seats.get('desk'); if (w === 'use') s.press = true; } if (!s) return true; if (w === 'off') s.leave = true; if (w === 'next') this.next(s, 1); if (n >= 0) this.swap(s, n); if (['l', 'r', 'up', 'down'].includes(w)) s.P.seen = -9; return true;
  }
  point(what, p, how = {}) { if (how.phone) return; const s0 = this.seats.get('desk'); if (what === 'down') { if (!this.begin('desk', 'desk', how.touch ? 'A hand on the wall' : 'Mouse')) { const s = this.seats.get('desk'); if (s && p) this.move(s, p); return; } if (p) this.down(this.seats.get('desk'), p); return; } if (!s0) return; if (what === 'up' || what === 'cancel') { this.up(s0); if (p) this.move(s0, p); return; } if (what === 'out') { this.up(s0); s0.P.at = null; return; } if (p) this.move(s0, p); }
  feel(slot, strong, weak, ms) { for (const [id, s] of this.seats) if (slot === null || s.slot === slot) { if (s.kind === 'pad') this.pad?.rumble?.(strong, weak, ms, id); else if (s.kind === 'phone' && ms > 40) this.game.arc.remote?.say(id, { fm: { z: round(min(200, ms)) } }); } }
}
void abs; void sign;
