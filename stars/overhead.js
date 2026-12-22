// The satellites above you, live. Orbits come from CelesTrak through Orbitakt's catalogue, which asks once in twelve hours at most and shares its copy with linglab.org/orbitakt.
// Until they arrive, or with no connection, Orbitakt's simulated sky stands in: real shells and densities, invented positions.
import { CatalogStore, FAM } from '../js/scores/vendor/orbitakt/catalog.js';
export { FAM };
const D = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), WEEKS = 45 * 864e5;
export const STATIONS = { 25544: 'ISS', 48274: 'Tiangong' };

export class Overhead {
  constructor() { this.S = this.N = null; this.seq = 0; this.wait = 0; this.live = false; this.total = 0; this.far = false; this.names = []; this.row = new Map(); this.on = null; }
  // start, or move to another place on Earth
  open(lat, lon) {
    if (!this.w) {
      this.w = new Worker(new URL('./overhead-worker.js', import.meta.url), { type: 'module' }); this.w.onerror = e => { console.warn('satellites', e.message); this.wait = 0; }; this.w.onmessage = e => this.got(e.data); this.place(lat, lon); const text = CatalogStore.cached(); this.w.postMessage(text ? { type: 'tle', text } : { type: 'simulated' }); this.renew(); setInterval(() => this.renew(), 18e5);
    } else this.place(lat, lon); return this;
  }
  place(lat, lon) { const k = lat.toFixed(3) + lon.toFixed(3); if (k === this.site) return; this.site = k; this.w.postMessage({ type: 'place', lat, lon }); this.drop(); }
  async renew() { if (this.asking || !CatalogStore.shouldFetch()) return; this.asking = true; const text = await CatalogStore.download(); this.asking = false; if (text) this.w.postMessage({ type: 'tle', text }); else this.on?.(); }
  drop() { this.S = this.N = null; this.row.clear(); this.seq++; this.wait = 0; }
  got(m) {
    if (m.type === 'catalog') { if (m.bad) { if (!this.total) this.w.postMessage({ type: 'simulated' }); return; } this.names = m.names.split('\n'); this.per = m.per; this.fam = m.fam; this.ids = m.ids; this.total = this.names.length; this.live = m.live; this.drop(); this.on?.(); }
    if (m.type === 'path') { if (m.seq !== this.seq) return; this.wait = 0; if (m.none) return; if (this.S) this.N = m; else this.turn(m); }
  }
  turn(m) { this.S = m; this.N = null; this.row.clear(); for (let k = 0; k < m.R.length; k += 8) this.row.set(m.R[k], k); }
  // keep a piece of path ready for the moment the sky shows. rate: seconds of sky for each second here
  step(ms, rate = 1) {
    if (!this.total) return; this.far = Math.abs(ms - Date.now()) > WEEKS; if (this.far) { this.k = null; return; }
    const t = ms / 1000, way = rate < 0 ? -1 : 1, quick = Math.abs(rate), high = quick > 900, L = way * clamp(quick * .5, .5, high ? 900 : 45), in_ = m => m && (t - m.t0) * way >= -.002 && (t - m.t1) * way <= .002 && m.high === high && Math.sign(m.t1 - m.t0) === way; this.now = performance.now(); this.rate = rate;
    if (!in_(this.S) && in_(this.N)) this.turn(this.N); const S = this.S, near = S && S.high === high && Math.abs(t - S.t1) < Math.abs(L) * 6; if (!in_(S) && this.S && !near) { this.drop(); }
    if (!this.wait || this.now - this.wait > 4000) { let a = null, b; if (in_(this.S)) { if (!this.N) { a = this.S.t1; b = a + L; } } else if (!in_(this.N)) { a = t; b = t + L; if (this.S) { this.N = null; } } if (a !== null) { this.wait = this.now; this.w.postMessage({ type: 'path', seq: this.seq, t0: a, t1: b, high }); } }
    const M = this.S; this.k = M ? (t - M.t0) / (M.t1 - M.t0) : null; if (M && (this.k < -.5 || this.k > 7)) this.k = null;
  }
  // direction, east north up, of one satellite, `back` seconds of sky ago
  dir(i, back = 0) { const k = this.row.get(i), M = this.S; if (k === undefined || this.k === null) return null; const R = M.R, q = this.k - back / (M.t1 - M.t0), x = R[k + 1] + (R[k + 4] - R[k + 1]) * q, y = R[k + 2] + (R[k + 5] - R[k + 2]) * q, z = R[k + 3] + (R[k + 6] - R[k + 3]) * q, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
  each(f) { const M = this.S; if (!M || this.k == null) return; const R = M.R, q = this.k; for (let k = 0; k < R.length; k += 8) { const x = R[k + 1] + (R[k + 4] - R[k + 1]) * q, y = R[k + 2] + (R[k + 5] - R[k + 2]) * q, z = R[k + 3] + (R[k + 6] - R[k + 3]) * q, l = Math.hypot(x, y, z); if (z > 0) f(R[k], x / l, y / l, z / l, R[k + 7]); } }
  // the same thing as Orbitakt's own snapshot, for its rhythm model
  blips() { const B = []; this.each((i, x, y, z) => { const el = Math.asin(z) / D; B.push({ i, id: this.ids[i], fam: this.fam[i], az: (Math.atan2(x, y) / D + 360) % 360, el, zenith: 90 - el, period: this.per[i] }); }); return B; }
  crew() { const C = []; if (this.live) this.each((i, x, y, z) => { if (STATIONS[this.ids[i]]) C.push({ i, name: STATIONS[this.ids[i]], az: (Math.atan2(x, y) / D + 360) % 360, el: Math.asin(z) / D }); }); return C; }
}
export const over = new Overhead();
