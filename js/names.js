// Saying what the things on the wall are. A tap cuts the whole thing out of the scan's own picture (js/cut.js, on this computer; the picture goes nowhere), the scan's edges put the cut in the right place (js/whole.js), and somebody says what it is.
// What comes of it is kept with the scan, as S.things, and js/alive/ knows what a candle or a clock has to do.
import { Cutter } from './cut.js';
import { KINDS } from './named.js';
import { onScan, snap, tidy, thin, full } from './whole.js';
const count = M => { let n = 0; for (let j = 0; j < M.length; j++) if (M[j]) n++; return n; }, alike = (A, B) => { let i = 0, u = 0; for (let j = 0; j < A.length; j++) { if (A[j] && B[j]) i++; if (A[j] || B[j]) u++; } return i / (u || 1); };
export class Names {
  // region(x, y): what the scan alone would take for one object there. changed(): something is different for good. told(): only what is said about it
  constructor(o) { this.o = o; this.s = null; this.mark = null; this.over = null; this.n = 0; this.state = ''; this.share = 0; this.sheets = new WeakMap(); }
  open(s) { if (this.s === s) return; this.s = s; this.mark = this.over = null; this.sheets = new WeakMap(); this.state = ''; this.cam = null; }
  close() { this.mark = this.over = null; this.n++; clearTimeout(this.late); this.late = setTimeout(() => { this.cutter?.close(); this.cutter = null; this.state = ''; }, 90000); }
  get things() { return this.s?.things || []; }
  // a thing's own pixels, and how many
  sheet(t) { let q = this.sheets.get(t.mask); if (!q) { const M = full(t.mask, this.s.mw * this.s.mh); this.sheets.set(t.mask, q = { M, n: count(M) }); } return q; }
  at(x, y) { const j = y * this.s.mw + x; let b = null, n = 1e9; for (const t of this.things) { const q = this.sheet(t); if (q.M[j] && q.n < n) { n = q.n; b = t; } } return b; }
  // ---- the picture, shown to the model once
  look() {
    clearTimeout(this.late); const s = this.s, f = this.pic = s.fine?.photo ? s.fine : s; if (!this.cam) { const { mw: w, mh: h } = s, c = this.cam = new Float32Array(w * h * 2); for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j += 2) { c[j] = (x + .5) / w; c[j + 1] = (y + .5) / h; } }
    if (this.seen === f && this.cutter) return this.seeing; this.cutter ||= new Cutter({ told: v => { this.share = v; if (v < 1) this.state = 'fetch'; this.o.told(); } }); this.seen = f; this.state = this.cutter.state === 'ready' ? 'look' : 'fetch'; const go = this.seeing = this.cutter.load().then(() => { if (this.seen === f) { this.state = 'look'; this.o.told(); } return this.cutter.see(f.photo, f.mw, f.mh); }).then(() => { if (this.seen === f) { this.state = 'ready'; this.o.told(); } }); go.catch(e => { console.warn('names', e); if (this.seen === f) { this.seen = null; this.state = 'broken'; this.o.told(); } }); return go;
  }
  // ---- a tap. On a name: that one. On something new: cut it out; and again on the same thing: the next best guess
  async tap(x, y) {
    const s = this.s, w = s.mw, h = s.mh, n = w * h, j = y * w + x, m = this.mark; if (m?.tries && !m.thing && m.M[j]) { if (m.tries.length > 1) { m.k = (m.k + 1) % m.tries.length; m.M = m.tries[m.k]; m.path = null; } return this.o.told(); }
    const t = this.at(x, y); if (t && m?.thing !== t) return this.pick(t); return this.cut(x, y);
  }
  pick(t) { this.n++; this.mark = t ? { thing: t, M: this.sheet(t).M } : null; this.o.told(); }
  async cut(x, y) {
    const s = this.s, w = s.mw, h = s.mh, n = w * h, j = y * w + x, id = ++this.n, T = [], add = M => { if (!M || count(M) < 20 || T.some(q => alike(q, M) > .88)) return; T.push(M); }; this.mark = { busy: true, x, y }; this.o.told(); let sure = false;
    try { await this.look(); if (id !== this.n) return; const f = this.pic, R = await this.cutter.tap((x + .5) / w * f.mw, (y + .5) / h * f.mh); if (id !== this.n) return; for (const c of R) { const M = snap(s, onScan(c.mask, this.cam, n, f.mw, f.mh)); if (M && M[j]) { add(M); sure = true; } } } catch { if (id !== this.n) return; }
    const r = this.o.region(x, y); if (r && (!sure || r.ring)) add(r.m.slice()); this.mark = T.length ? { tries: T, k: 0, M: T[0], x, y } : { none: true, x, y }; this.o.told();
  }
  // ---- what it is
  name(kind) {
    const m = this.mark, s = this.s; if (!m?.M || !(kind in KINDS)) return; this.o.keep(); const L = s.things ||= [], same = q => L.filter(t => t !== m.thing && t.name.replace(/ \d+$/, '') === q).length, word = KINDS[kind].split(',')[0], name = same(word) ? `${word} ${same(word) + 1}` : word;
    if (m.thing) { const i = L.indexOf(m.thing), t = { ...m.thing, kind, name: KINDS[m.thing.kind]?.split(',')[0] === m.thing.name.replace(/ \d+$/, '') ? name : m.thing.name }; if (i >= 0) L[i] = t; this.mark = { thing: t, M: this.sheet(t).M }; }
    else { const M = tidy(s, m.M, kind), t = { name, kind, mask: thin(M), on: true }; s.things = L.filter(q => alike(this.sheet(q).M, M) < .7); s.things.push(t); this.mark = { thing: t, M }; } this.moved();
  }
  call(name) { const t = this.mark?.thing, i = this.things.indexOf(t); if (i < 0 || !name.trim() || name === t.name) return; this.o.keep(); this.s.things[i] = { ...t, name: name.trim().slice(0, 40) }; this.mark = { ...this.mark, thing: this.s.things[i] }; this.moved(); }
  rest(on) { const t = this.mark?.thing, i = this.things.indexOf(t); if (i < 0) return; this.o.keep(); this.s.things[i] = { ...t, on }; this.mark = { ...this.mark, thing: this.s.things[i] }; this.moved(); }
  drop() { const t = this.mark?.thing; if (!t) return; this.o.keep(); this.s.things = this.things.filter(q => q !== t); this.mark = null; this.moved(); }
  // not the whole of it, or too much: cut it out afresh, and keep what it was called
  again() { const t = this.mark?.thing; if (!t) return; const { M } = this.sheet(t), w = this.s.mw; let a = 0, b = 0, c = 0; for (let j = 0; j < M.length; j++) if (M[j]) { a += j % w; b += j / w | 0; c++; } let x = a / c | 0, y = b / c | 0, d = 1e9; if (!M[y * w + x]) for (let j = 0; j < M.length; j++) if (M[j]) { const e = (j % w - a / c) ** 2 + ((j / w | 0) - b / c) ** 2; if (e < d) { d = e; x = j % w; y = j / w | 0; } } this.cut(x, y); }
  moved() { this.s.thingsV = (this.s.thingsV || 0) + 1; this.o.changed(); }
}
