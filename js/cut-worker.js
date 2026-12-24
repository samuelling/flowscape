// Cuts whole things out of a picture, off to one side, so that neither the scan nor the light has to wait for it. The model is SlimSAM (cut/, Apache 2.0): it looks at the picture once, and after that a few points on something, or a box round it, are enough.
// It runs on this computer. The picture goes nowhere.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, (navigator.hardwareConcurrency || 4) - 1) : 1; ort.env.logLevel = 'error';
const SIDE = 1024, M = [123.675, 116.28, 103.53], D = [58.395, 57.12, 57.375], N = 256; let look = null, mark = null, I = null, t0 = 0;
// both files, with word of how far they have got
async function fetched(url, from, share) { const r = await fetch(url); if (!r.ok) throw new Error('model ' + r.status); const all = +r.headers.get('content-length') || 0; if (!r.body || !all) return new Uint8Array(await r.arrayBuffer()); const parts = []; let n = 0; for (const q = r.body.getReader(); ;) { const { done, value } = await q.read(); if (done) break; parts.push(value); n += value.length; postMessage({ load: from + share * Math.min(1, n / all) }); } const o = new Uint8Array(n); let a = 0; for (const p of parts) { o.set(p, a); a += p.length; } return o; }
const load = base => look ||= (async () => { const [a, b] = [await fetched(new URL('look.onnx', base), 0, .62), await fetched(new URL('mark.onnx', base), .62, .36)], o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }; const L = await ort.InferenceSession.create(a, o); mark = await ort.InferenceSession.create(b, o); postMessage({ load: 1 }); return L; })().catch(e => { look = null; throw e; });
// the picture: rgba bytes. Once per picture
async function see({ photo, w, h, base }) {
  const L = await load(base); t0 = performance.now(); const k = SIDE / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), a = new OffscreenCanvas(w, h), b = new OffscreenCanvas(W, H), x = b.getContext('2d', { willReadFrequently: true }); a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(photo.buffer, photo.byteOffset, photo.length), w, h), 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, T = new Float32Array(3 * SIDE * SIDE); for (let c = 0; c < 3; c++) for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) T[c * SIDE * SIDE + v * SIDE + u] = (d[(v * W + u) * 4 + c] - M[c]) / D[c]; const o = await L.run({ pixel_values: new ort.Tensor('float32', T, [1, 3, SIDE, SIDE]) }); I = { e: o.image_embeddings, p: o.image_positional_embeddings, k, w, h, W, H }; return { ms: Math.round(performance.now() - t0) };
}
// ask: lists of [x, y, yes]. Each gives three answers, of different sizes
async function ask(A) {
  const n = Math.max(...A.map(a => a.length)), P = new Float32Array(A.length * n * 2), B = new BigInt64Array(A.length * n).fill(-10n); A.forEach((a, i) => a.forEach(([x, y, yes], j) => { P[(i * n + j) * 2] = x * I.k; P[(i * n + j) * 2 + 1] = y * I.k; B[i * n + j] = yes ? 1n : 0n; }));
  const o = await mark.run({ input_points: new ort.Tensor('float32', P, [1, A.length, n, 2]), input_labels: new ort.Tensor('int64', B, [1, A.length, n]), image_embeddings: I.e, image_positional_embeddings: I.p }), s = o.iou_scores.data, m = o.pred_masks.data, U = Math.ceil(I.W / SIDE * N), V = Math.ceil(I.H / SIDE * N), all = [];
  for (let i = 0; i < A.length; i++) for (let q = 0; q < 3; q++) { const at = (i * 3 + q) * N * N; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, c = 0; for (let y = 0; y < V; y++) for (let x = 0; x < U; x++) if (m[at + y * N + x] > 0) { c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (c) { const z = SIDE / N / I.k; all.push({ i, q, at, n: c / (U * V), sure: s[i * 3 + q], box: [x0 * z, y0 * z, (x1 + 1) * z, (y1 + 1) * z] }); } }
  return { all, get: c => ({ mask: m.slice(c.at, c.at + N * N), box: c.box, n: c.n, sure: c.sure }) };
}
const meet = (a, b) => { const i = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i + 1e-6); };
// a thing somebody has pointed out: a box round it, and points on it. The answer that fills the box best is the whole of it, and of two that reach as far, the fuller one
async function whole({ box, pts }) {
  const [a, b, c, d] = box, mx = (a + c) / 2, my = (b + d) / 2, g = Math.max(10, .10 * Math.min(c - a, d - b)), P = (pts?.length ? pts : [[mx, my]]).slice(0, 4).map(p => [...p, 1]), out = [[a - g, my], [c + g, my], [mx, b - g], [mx, d + g]].filter(([x, y]) => x > 2 && y > 2 && x < I.w - 2 && y < I.h - 2).map(p => [...p, 0]), A = [P, [...P, ...out], [[mx, my, 1]], [[mx, my, 1], ...out]]; if (P.length > 1) for (const p of P) A.push([p], [p, ...out]);
  const R = await ask(A); let best = null; for (const q of R.all) { q.fit = meet(q.box, box); const v = q.fit * (.55 + .45 * q.sure) * (.72 + .28 * Math.min(1, q.n * I.w * I.h / ((c - a) * (d - b)) / .75)); if (!best || v > best.v) best = Object.assign(q, { v }); } return best && best.fit > .3 ? { ...R.get(best), fit: best.fit } : null;
}
// a tap, and nothing else to go by: everything it might have meant, from the most likely on
async function tap({ x, y }) { const R = await ask([[[x, y, 1]]]), L = R.all.filter(q => q.n > .0004 && q.n < .45).sort((a, b) => b.sure + Math.min(.12, b.n * .6) - a.sure - Math.min(.12, a.n * .6)); return L.map(R.get); }
const DO = { load: o => load(o.base).then(() => ({})), see, whole, tap }; let last = Promise.resolve();
onmessage = ({ data: o }) => { last = last.then(async () => { try { const r = await DO[o.do](o); postMessage({ id: o.id, r }); } catch (e) { postMessage({ id: o.id, err: String(e?.message || e) }); } }); };
