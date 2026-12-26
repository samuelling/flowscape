// Keeping a wall for next time: in this browser, or as a file. What is kept is the finished surface, what the camera saw (so that the corners can still be put right later), and what was on.
import { pack, unpack } from './parcel.js';
// Rows of 16-bit numbers that hardly change from one to the next, as those differences, the big halves first: that is what squeezes well
const planes = (v, step) => { const n = v.length, o = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { const d = (i < step ? v[i] : v[i] - v[i - step]) << 16 >> 16, z = (d << 1 ^ d >> 15) & 65535; o[i] = z >> 8; o[i + n] = z; } return o; };
const whole = (b, step) => { const n = b.length >> 1, o = new Uint16Array(n); for (let i = 0; i < n; i++) { const z = b[i] << 8 | b[i + n], d = z >> 1 ^ -(z & 1); o[i] = i < step ? d : o[i - step] + d; } return o; };
const bytes = (v, step) => { const n = v.length, o = new Uint8Array(n), m = n / step; for (let c = 0; c < step; c++) for (let i = 0; i < m; i++) { const j = i * step + c; o[c * m + i] = i ? v[j] - v[j - step] : v[j]; } return o; };
const unbytes = (b, step) => { const n = b.length, o = new Uint8Array(n), m = n / step; for (let c = 0; c < step; c++) for (let i = 0; i < m; i++) { const j = i * step + c; o[j] = i ? o[j - step] + b[c * m + i] : b[c * m + i]; } return o; };
// what the camera saw, in about a tenth of the room. Every point stays within a thirtieth of a pixel
export function thin({ dec, photo, tint, deep }) {
  const { px, py, valid, light, ...rest } = dec, n = px.length, K = Math.max(dec.projW, dec.projH) < 2040 ? 32 : 16, q = a => { const o = new Uint16Array(n); let l = 0; for (let i = 0; i < n; i++) { if (valid[i]) l = Math.max(0, Math.min(65535, Math.round(a[i] * K))); o[i] = l; } return planes(o, 1); };
  return { rest, K, x: q(px), y: q(py), on: Uint8Array.from(valid, v => v ? 1 : 0), light: Uint8Array.from(light, v => Math.max(0, Math.min(255, Math.round(v)))), photo: bytes(photo, 4), tint: tint ? bytes(tint, 4) : null, deep: !!deep };
}
export function thick(t) { const n = t.on.length, up = b => Float32Array.from(whole(b, 1), v => v / t.K); if (n !== t.rest.w * t.rest.h || t.x.length !== n * 2 || t.y.length !== n * 2 || t.photo.length !== n * 4) throw new Error('not whole'); return { dec: { ...t.rest, px: up(t.x), py: up(t.y), valid: t.on, light: Float32Array.from(t.light) }, photo: unbytes(t.photo, 4), tint: t.tint ? unbytes(t.tint, 4) : null, deep: !!t.deep }; }
// The surface itself: every long row of numbers in 65536 steps from its least to its most, which is finer than any light that is drawn from it
export function squeeze(o) {
  const did = new Map(), go = v => { if (!v || typeof v !== 'object') return typeof v === 'function' ? undefined : v; if (did.has(v)) return did.get(v); let r;
    if (v instanceof Float32Array && v.length > 4000 && v.length % 4 === 0) { const n = v.length, lo = [9e9, 9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9, -9e9]; let ok = true; for (let i = 0; i < n; i++) { const x = v[i], c = i & 3; if (!Number.isFinite(x)) { ok = false; break; } if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; } if (ok) { const q = new Uint16Array(n); for (let i = 0; i < n; i++) { const c = i & 3; q[i] = hi[c] > lo[c] ? Math.round((v[i] - lo[c]) / (hi[c] - lo[c]) * 65535) : 0; } r = { $f: [lo, hi], b: planes(q, 4) }; } else r = v; }
    else if ((v instanceof Uint8Array || v instanceof Uint8ClampedArray) && v.length > 40000 && v.length % 4 === 0 && v[3] === 255) r = { $b: 1, b: bytes(v, 4) }; else if (ArrayBuffer.isView(v)) r = v; else if (Array.isArray(v)) r = v.map(go); else { r = {}; for (const k in v) if (k !== 'warp0' || v.pin) r[k] = go(v[k]); } did.set(v, r); return r; }; return go(o);
}
export function swell(o) {
  const did = new Map(), go = v => { if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) return v; if (did.has(v)) return did.get(v); let r; if (v.$f && v.b) { const q = whole(v.b, 4), [lo, hi] = v.$f, n = q.length; r = new Float32Array(n); for (let i = 0; i < n; i++) { const c = i & 3; r[i] = lo[c] + (hi[c] - lo[c]) * q[i] / 65535; } } else if (v.$b && v.b) r = unbytes(v.b, 4); else if (Array.isArray(v)) r = v.map(go); else { r = {}; for (const k in v) r[k] = go(v[k]); } did.set(v, r); return r; }; return go(o);
}
// ---- as a file
const MARK = 'FlowScape setup 1\n';
export async function toFile(q) { const { s, raw, ...rest } = q, z = await pack({ ...rest, s: squeeze(s), raw: raw || null }); return new Blob([MARK, z], { type: 'application/octet-stream' }); }
export async function fromFile(f) {
  if (f.size > 4e8) throw new Error('big'); const b = new Uint8Array(await f.arrayBuffer()), m = new TextEncoder().encode(MARK); const old = new TextDecoder().decode(b.subarray(0, 15)); if (old !== MARK.slice(0, 15)) throw new Error('other'); if (!m.every((v, i) => b[i] === v)) throw new Error('newer'); const q = await unpack(b.slice(m.length)); q.s = swell(q.s); if (!sound(q.s)) throw new Error('broken'); return q;
}
// Whatever comes in from outside: is it really a wall? Only then does anything get to see it
const some = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, long = (v, n) => ArrayBuffer.isView(v) && v.length === n;
export function sound(s, inner = false) {
  if (!s || typeof s !== 'object' || !some(s.mw, 16, 4096) || !some(s.mh, 16, 4096) || !some(s.gw, 16, 4096) || !some(s.gh, 16, 4096) || !(s.aspect > .1 && s.aspect < 12)) return false; const n = s.mw * s.mh; if (!long(s.surf, n * 4) || !long(s.photo, n * 4) || !long(s.mask, n) || !long(s.warp, s.gw * s.gh * 4)) return false; const f = s.fine; if (f && !(some(f.mw, 16, 4096) && some(f.mh, 16, 4096) && long(f.surf, f.mw * f.mh * 4) && long(f.photo, f.mw * f.mh * 4) && (!f.tint || long(f.tint, f.mw * f.mh * 4)))) return false; if (s.halo && !long(s.halo, n)) delete s.halo;
  const R = s.room, three = M => Array.isArray(M) && M.length === 3 && M.every(r => Array.isArray(r) && r.length === 3 && r.every(Number.isFinite)); if (s.flatOf) { if (inner || !sound(s.flatOf, true) || !long(s.wall, n) || !R || !some(R.m, 1, 12) || ![R.G, R.back].every(L => Array.isArray(L) && L.length === R.m && L.every(three))) return false; }
  if (s.things) s.things = (Array.isArray(s.things) ? s.things : []).filter(t => t && typeof t.name === 'string' && ArrayBuffer.isView(t.mask)).map(t => ({ ...t, name: t.name.slice(0, 60), kind: String(t.kind).slice(0, 20) })); if (s.plan && !['title', 'sees'].every(k => typeof s.plan[k] === 'string' && s.plan[k].length < 600)) delete s.plan; return true;
}
// ---- in this browser. The list is light, and each wall is fetched only when it is wanted
const db = () => new Promise((r, j) => { const q = indexedDB.open('flowscape', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const ask = async (how, f) => { const d = await db(); try { return await new Promise((r, j) => { const t = d.transaction('s', how), q = f(t.objectStore('s')); if (how === 'readonly') { q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); } else { t.oncomplete = () => r(q?.result); t.onerror = t.onabort = () => j(t.error || new Error('full')); } }); } finally { d.close(); } };
export const read = k => ask('readonly', s => s.get(k)), write = (k, v) => ask('readwrite', s => s.put(v, k)), forget = k => ask('readwrite', s => s.delete(k));
