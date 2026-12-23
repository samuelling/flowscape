// Lays tables away from the picture, so that nothing stutters while it thinks: always one ahead of the one that is being played.
// The same file is both ends of it. As a worker it deals; on the page it asks, and deals by itself, a little at a time, where a browser has no such workers.
import { Arena } from '../kessler/arena.js';
import { Table, deal } from './table.js';
import { Play, Pilot } from './world.js';
// soon(): somebody is waiting, and the best so far will do
const lay = function* (A, S, o, soon = () => false) { let T = null; for (const x of deal(A, S, { Play, Pilot, ...o })) { T = x || T; yield null; if (T && soon()) break; } if (!T) T = [...deal(A, S, { Play, Pilot, ...o, tries: 1 })].pop(); return T?.dress(A, S); };
const inWorker = typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope;
if (inWorker) { let A, S, now = false; self.onmessage = async ({ data: m }) => { if (m.now) { now = true; return; } if (m.A) { A = Object.assign(Object.create(Arena.prototype), m.A); S = m.S; return; } now = false; try { const g = lay(A, S, m.o, () => now); let r; do { r = g.next(); await new Promise(k => setTimeout(k)); } while (!r.done); self.postMessage({ id: m.id, T: r.value ? { ...r.value } : null }); } catch (e) { self.postMessage({ id: m.id, no: String(e?.stack || e) }); } }; }

export class Dealer {
  constructor(A, S) {
    Object.assign(this, { A, S: { mw: S.mw, mh: S.mh, mask: S.mask, tint: S.tint || S.photo, surf: null }, n: 1 + Math.floor(Math.random() * 1e6), id: 0, wait: new Map(), but: [], dead: false });
    try { const w = this.w = new Worker(new URL('./dealer.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: m }) => { const q = this.wait.get(m.id); this.wait.delete(m.id); if (!q) return; if (m.T) q.ok(Table.from(m.T)); else { if (m.no) console.warn('table', m.no); this.here(q.o).then(q.ok, q.no); } }; w.onerror = e => { e.preventDefault?.(); this.w = null; for (const q of this.wait.values()) this.here(q.o).then(q.ok, q.no); this.wait.clear(); }; w.postMessage({ A: { ...A }, S: this.S }); } catch { this.w = null; }
    this.ask();
  }
  // on the page, between frames
  async here(o) { const g = lay(this.A, this.S, { ...o, tries: 3 }, () => this.now); let r; do { r = g.next(); await new Promise(k => setTimeout(k, 8)); if (this.dead) return null; } while (!r.done); return r.value; }
  ask() { this.now = false; const o = { seed: this.n++, tries: 6, but: this.but.slice(-2) }; this.done = null; this.next = new Promise((ok, no) => { if (!this.w) return this.here(o).then(ok, no); const id = ++this.id; this.wait.set(id, { ok, no, o }); this.w.postMessage({ id, o }); }); this.next.then(T => { this.done = T; }, () => {}); }
  async take() { this.now = true; this.w?.postMessage({ now: true }); const T = await this.next; if (T) this.but.push({ fx: T.fx, fy: T.fy }); this.ask(); return T; }
  close() { this.dead = true; this.w?.terminate(); this.w = null; this.wait.clear(); }
}
