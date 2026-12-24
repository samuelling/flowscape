// The way to the cut-out model in js/cut-worker.js. A picture is shown to it once; then whole() finds the thing in a box, tap() whatever is under a point.
export class Cutter {
  constructor(o = {}) { this.o = o; this.n = 0; this.wait = new Map(); this.state = ''; this.share = 0; this.base = new URL('../cut/', import.meta.url).href; }
  get worker() { if (this.w) return this.w; const w = this.w = new Worker(new URL('./cut-worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: m }) => { if ('load' in m) { this.share = m.load; this.o.told?.(m.load); return; } const p = this.wait.get(m.id); this.wait.delete(m.id); m.err ? p?.no(new Error(m.err)) : p?.ok(m.r); }; w.onerror = e => { e.preventDefault?.(); this.fail(new Error(e.message || 'no worker')); }; return w; }
  fail(e) { for (const p of this.wait.values()) p.no(e); this.wait.clear(); this.w?.terminate(); this.w = null; this.seen = null; this.state = 'broken'; }
  run(o, give = []) { return new Promise((ok, no) => { const id = ++this.n; this.wait.set(id, { ok, no }); this.worker.postMessage({ ...o, id, base: this.base }, give); }); }
  load() { return this.ready ||= this.run({ do: 'load' }).then(() => { this.state = 'ready'; return true; }).catch(e => { this.ready = null; throw e; }); }
  // photo: rgba bytes, w by h. Seeing the same one again costs nothing
  see(photo, w, h) { if (this.seen?.photo === photo) return this.seen.p; const p = this.run({ do: 'see', photo: photo.slice(), w, h }).then(r => { this.ms = r.ms; return r; }); this.seen = { photo, w, h, p }; p.catch(() => { if (this.seen?.p === p) this.seen = null; }); return p; }
  whole(box, pts) { return this.run({ do: 'whole', box, pts }); } tap(x, y) { return this.run({ do: 'tap', x, y }); }
  close() { this.w?.terminate(); this.w = null; this.ready = this.seen = null; for (const p of this.wait.values()) p.no(new Error('closed')); this.wait.clear(); }
}
