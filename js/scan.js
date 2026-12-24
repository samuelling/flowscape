// Runs the scan: show a pattern, wait for it to reach the camera, look, repeat. A real camera is late, refocuses and gets jogged, so every picture is checked before it counts.
import { StripeDecoder, levelsFor, buildSurface, percentile } from './decode.js';
import { WaveDecoder, wideWave, deepSurface, tintOf } from './deep.js';
import { surfaceOf } from './planes.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// a camera's numbers turned back into light
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => 255 * (i / 255) ** 2.2);

// The view cut into blocks. BLOCKS across and down; the mean of f(pixel) over a scatter of pixels in each
const BX = 16, BY = 9;
const blocks = (w, h, f) => { const s = new Float32Array(BX * BY), c = new Float32Array(BX * BY); for (let y = 2; y < h; y += 5) for (let x = y * 7 % 5, r = (y * BY / h | 0) * BX; x < w; x += 5) { const k = r + (x * BX / w | 0); s[k] += f(y * w + x); c[k]++; } for (let k = 0; k < s.length; k++) s[k] /= c[k] || 1; return s; };
const differ = (a, b, w, h) => blocks(w, h, i => Math.abs(a[i] - b[i]));

// How far picture b has slid from picture a, in camera pixels: the most over any of twelve parts of the view
export function slid(a, b, w, h) {
  const X = 4, Y = 3, S = Array.from({ length: X * Y }, () => new Float64Array(5)); for (let y = 2; y < h - 2; y += 2) for (let x = 2; x < w - 2; x += 2) { const i = y * w + x, gx = (a[i + 1] - a[i - 1]) / 2, gy = (a[i + w] - a[i - w]) / 2, d = b[i] - a[i], s = S[(y * Y / h | 0) * X + (x * X / w | 0)]; s[0] += gx * gx; s[1] += gx * gy; s[2] += gy * gy; s[3] += gx * d; s[4] += gy * d; }
  const top = Math.max(...S.map(s => s[0] + s[2])); let far = 0; for (const s of S) { const D = s[0] * s[2] - s[1] * s[1]; if (s[0] + s[2] < .08 * top || D < 1e-3 * s[0] * s[2]) continue; far = Math.max(far, Math.hypot(s[2] * s[3] - s[1] * s[4], s[0] * s[4] - s[1] * s[3]) / D); } return far;
}

// engine shows patterns. eye: { width, height, luma(frames), photo(), instant }
// onLook: is handed one plain photo of the lit room at the start, { data: rgba, w, h }, if somebody wants one
// deep: after the stripes, slide waves of light across to place every point to a fraction of a pixel, then again in red, green and blue to learn how the wall takes color
export async function scan(engine, eye, { cell = 4, frames = 2, settle = 0, threshold = .12, deep = false, onProgress = () => {}, cancelled = () => false, onLook = null } = {}) {
  const stop = () => { if (cancelled()) throw new Error('cancelled'); }, live = !eye.instant, w = eye.width, h = eye.height, care = { late: 0, again: 0, rest: 0 };
  let wait = 250, held = false, full = null, hum = null;
  // a camera that sets its own exposure needs a moment whenever the brightness of the picture changes
  const adapt = async () => { if (live && !held) await sleep(600); };
  // The new pattern arrives late, its top rows first, and a streamed picture sharpens over a few frames. Frames count once they have stopped changing.
  const look = async (p, k, lut) => {
    await engine.pattern(p); if (!live) return eye.luma(k, lut); await sleep(wait); let last = await eye.luma(1, lut), sum = last.slice(), n = 1;
    for (let t = 0; n < k; t++) { const f = await eye.luma(1, lut); if (hum && t < 12 && differ(f, last, w, h).some((d, b) => full[b] > 5 && d > 2.2 * hum[b] + .05 * full[b] + .5)) { care.late++; sum = f.slice(); n = 1; } else { for (let i = 0; i < sum.length; i++) sum[i] += f[i]; n++; } last = f; }
    for (let i = 0; i < sum.length; i++) sum[i] /= n; return sum;
  };
  // Patterns shown with their opposites: every lit part of the view has to flip. Where one did not, the camera was still seeing the pattern before, and the pair is shown again with a longer wait. fine: from which pair on softness, too, may keep it from flipping
  const flips = async (list, k, put, { lut, fine = 1e9, tick = () => {}, first } = {}) => {
    const seen = [], shoot = async j => { const [p, q] = list[j]; if (!j && first && live) { await engine.pattern(p); await first(); } const a = await look(p, k, lut), b = await look(q, k, lut); stop(); seen[j] = live ? differ(a, b, w, h) : null; put(j, a, b); };
    for (let j = 0; j < list.length; j++) { await shoot(j); tick(); if (!live) await sleep(eye.pace || 0); }
    const same = new Map(); for (let t = 0; live && t < 5; t++) {
      const best = seen[0].map((_, b) => { const s = seen.slice(0, fine).map(s => s[b]).sort((a, b) => a - b); return s[s.length > 4 ? s.length >> 1 : s.length - 1]; }), top = percentile(best, .95, 1), use = [...best.keys()].filter(b => best[b] > .35 * top && best[b] > 3 * (hum?.[b] || 1) + 1); if (!use.length) return;   // blocks well lit all over
      const bad = seen.map((_, j) => j).filter(j => { if (same.get(j) > 1) return false; if (j >= fine) return j + 1 < seen.length && use.some(b => seen[j][b] < .6 * seen[j + 1][b] && seen[j + 1][b] > .25 * best[b]); const r = use.map(b => seen[j][b] / best[b]), up = percentile(r, .8, 1); return up < .55 || Math.min(...r) < .6 * up; });
      if (!bad.length) return; wait = Math.min(1000, wait * 1.4 + 60); care.again += bad.length; for (const j of bad) { const was = seen[j]; await shoot(j); same.set(j, use.every(b => Math.abs(seen[j][b] - was[b]) < .12 * best[b]) ? (same.get(j) || 0) + 1 : 0); }   // the same twice over: that is how the wall looks, not a late picture
    }
  };
  // A lens looking for focus, a table still swaying: hold on until a still picture really stands still. What it does meanwhile also shows how much this camera flickers.
  const rest = async most => {
    if (!live) return; await engine.pattern({ kind: 'weave', cell: 48 }); await sleep(wait + 80); const t0 = performance.now(), D = []; let ref = await eye.luma(1), prev = ref, calm = 0, t = t0;
    while (performance.now() - t0 < most && calm < 2) { const f = await eye.luma(1); D.push(differ(f, prev, w, h)); prev = f; const now = performance.now(); if (now - t < 240) continue; calm = slid(ref, f, w, h) < .0009 * (now - t) ? calm + 1 : 0; ref = f; t = now; stop(); }
    if (D.length > 3) hum = D[0].map((_, b) => percentile(D.map(d => d[b]), .7, 1)); care.rest += Math.round(performance.now() - t0);
  };
  onProgress(0, 'Letting the camera adjust');
  await engine.pattern({ kind: 'mid' });
  if (live) {
    await sleep(1400); held = !!await eye.lockExposure?.(); await sleep(200); stop();
    if (onLook) { onProgress(.01, 'Taking one plain picture'); await engine.pattern({ kind: 'soft' }); await sleep(900); onLook({ data: await eye.photo(6), w, h }); await engine.pattern({ kind: 'mid' }); await sleep(300); stop(); }
    onProgress(.02, 'Timing the lag');
    const lags = []; let lit = false;
    for (let k = 0; k < 2; k++) {
      await engine.pattern({ kind: 'black' }); await sleep(700);
      const dark = blocks(w, h, (f => i => f[i])(await eye.luma(2))), t0 = performance.now(), tr = [];
      await engine.pattern({ kind: 'white' });
      while (performance.now() - t0 < 900) { const f = await eye.luma(1); tr.push([performance.now() - t0, blocks(w, h, i => f[i])]); }
      // each part of the view on its own: the bottom rows can be a frame behind the top ones
      const top = dark.map((_, b) => Math.max(...tr.map(t => t[1][b]))), rise = top.map((v, b) => Math.max(0, v - dark[b])), most = percentile(rise, .97, 1); if (most >= 3) { lit = true; full = rise; const at = [...rise.keys()].filter(b => rise[b] > .3 * most).map(b => tr.find(t => t[1][b] > dark[b] + .85 * rise[b])[0]).sort((a, b) => a - b); lags.push(at[Math.max(0, at.length - 3)]); }
      stop();
    }
    if (!lit) throw new Error('dark');
    wait = settle > 0 ? settle : Math.min(700, Math.max(110, Math.min(...lags) + 80));
    await engine.pattern({ kind: 'mid' }); await sleep(500); onProgress(.05, 'Waiting for everything to hold still'); await rest(5000);
  }
  // the waves that follow place every point, so without the deep look the finest stripes can be left out
  if (!deep) cell = Math.max(cell, 16);
  const { width: W, height: H } = engine.size(), dec = new StripeDecoder(w, h);
  const n = [levelsFor(W, cell), levelsFor(H, cell)], part = deep ? .42 : .6, total = n[0] + n[1]; let done = 0;
  for (let axis = 0; axis < 2; axis++) { const bit = l => n[axis] - 1 - l, of = inv => l => ({ kind: 'gray', axis, bit: bit(l), cell, inv }), L = [...Array(n[axis]).keys()], fine = L.findIndex(l => cell << bit(l) < 32);
    await flips(L.map(l => [of(0)(l), of(1)(l)]), frames, (l, a, b) => dec.add(axis, a, b, l), { fine: fine < 0 ? 1e9 : fine, tick: () => onProgress(.08 + part * ++done / total, axis ? 'Reading up and down' : 'Reading side to side') }); }
  let d = null; const seen = () => { d = dec.finish({ projW: W, projH: H, cell, threshold }); if (d.coverage < .01 || d.peak < 5) throw new Error('dark'); };
  seen();
  if (deep) {
    // the wave is as short as the camera can follow
    const STEPS = 8, INKS = [[.72, 0, 0], [0, .72, 0], [0, 0, .72]], period = d.effCell.map(c => Math.max(16, 4 * c)), N = w * h, all = 23; let waves, mids, amp, drift;
    const four = async (p, k, o) => { const v = []; await flips([[{ ...p, slide: 0 }, { ...p, slide: .5 }], [{ ...p, slide: .25 }, { ...p, slide: .75 }]], k, (j, a, b) => { v[j] = a; v[j + 2] = b; }, o); return v; };
    for (let go = 0; ; go++) {
      let k = 0; const tick = what => () => onProgress(.5 + .4 * ++k / all, what); waves = new WaveDecoder(w, h, STEPS); mids = [[], []]; amp = []; drift = 0; onProgress(.5, go ? 'Something moved. Looking again' : 'Placing every point'); await rest(go ? 8000 : 4000);
      for (let axis = 0; axis < 2; axis++) { const v = [], p = i => ({ kind: 'wave', axis, cell: period[axis], slide: i / STEPS }); await flips([0, 1, 2, 3].map(i => [p(i), p(i + STEPS / 2)]), frames + 1, (j, a, b) => { v[j] = a; v[j + STEPS / 2] = b; }, { tick: tick('Placing every point'), first: axis ? null : adapt }); v.forEach((f, i) => waves.add(axis, i, f)); }
      // Wider waves say which of the fine ones a point is on: white ones up and down; side to side the red, green and blue ones, which are needed anyway to learn how the wall takes color
      for (const m of [4, 8]) mids[1].push(wideWave(await four({ kind: 'wave', axis: 1, cell: m * period[1] }, frames, { tick: tick('Placing every point') }), m * period[1], d.valid, w));
      const ink = []; for (let q = 0; q < 3; q++) { const m = q > 1 ? 8 : 4, W4 = wideWave(await four({ kind: 'wave', axis: 0, cell: m * period[0], ink: INKS[q], pow: 1 / 2.2 }, frames, { lut: LINEAR, tick: tick('Learning the colors'), first: adapt }), m * period[0], d.valid, w); ink.push(W4); const A = new Float32Array(N); for (let i = 0; i < N; i++) A[i] = Math.hypot(W4.C[i], W4.S[i]); amp.push(A); }
      for (let i = 0; i < N; i++) { ink[0].C[i] += ink[1].C[i]; ink[0].S[i] += ink[1].S[i]; } ink[0].noise = Math.hypot(ink[0].noise, ink[1].noise); mids[0] = [ink[0], ink[2]];
      // the first waves once more: if the camera or the projector was knocked meanwhile, they land somewhere else
      for (let axis = 0; axis < 2; axis++) { const p = i => ({ kind: 'wave', axis, cell: period[axis], slide: i / STEPS }); await flips([[p(0), p(STEPS / 2)]], frames, (j, a, b) => { drift = Math.max(drift, waves.drift(axis, a, b, d.valid, period[axis])); }, { first: axis ? null : adapt }); }
      if (drift <= (go ? 4 : 1.5)) break; if (go) throw new Error('moved'); care.moved = 1;   // a camera that keeps creeping a little is good enough the second time
    }
    await engine.pattern({ kind: 'soft' }); if (live) await sleep(900); const photo = await eye.photo(8); onProgress(.92, 'Working out the shape'); await engine.pattern({ kind: 'black' }); await sleep(30);
    d = waves.finish(d, period, mids, threshold); if (d.slip > 12 || d.coverage < .01) throw new Error('moved'); if (d.mended > .5) throw new Error('late'); await sleep(0); const tint = tintOf(amp, d.valid, photo, w); onProgress(.95, 'Working out the shape'); await sleep(30); const s = surfaceOf(d, (rel, q) => deepSurface(q.dec, q.photo, q.tint, rel || undefined), photo, tint); Object.assign(s, { lag: live ? Math.round(wait) : 0, peak: d.peak, drift, cell: Math.max(...period) / 4, mended: d.mended, care }); onProgress(1, 'Done'); return { surface: s, decoded: d };
  }
  const period = d.effCell.map(c => Math.max(64, 4 * c)), waves = new WaveDecoder(w, h, 4); let k = 0; await rest(3000);
  for (let axis = 0; axis < 2; axis++) { const v = [], p = i => ({ kind: 'wave', axis, cell: period[axis], slide: i / 4 }); await flips([0, 1].map(i => [p(i), p(i + 2)]), frames + 1, (j, a, b) => { v[j] = a; v[j + 2] = b; }, { tick: () => onProgress(.68 + .22 * ++k / 4, 'Placing every point'), first: axis ? null : adapt }); v.forEach((f, i) => waves.add(axis, i, f)); }
  await engine.pattern({ kind: 'soft' }); if (live) await sleep(900);
  const photo = await eye.photo();
  onProgress(.95, 'Working out the shape');
  await engine.pattern({ kind: 'black' }); await sleep(30); d = waves.finish(d, period, [[], []], threshold); if (d.coverage < .01) throw new Error('dark'); if (d.mended > .5) throw new Error('late');
  const s = surfaceOf(d, (rel, q) => buildSurface(q.dec, q.photo, 480, rel ? { rel } : {}), photo); Object.assign(s, { lag: live ? Math.round(wait) : 0, peak: d.peak, exact: d.exact, mended: d.mended, care });
  onProgress(1, 'Done');
  return { surface: s, decoded: d };
}

// A webcam as an eye
export class CameraEye {
  // turn: how many quarter turns to the right put the picture upright, for a phone that lies on its side
  constructor(video, max = 1280, turn = 0) {
    this.v = video; this.c = document.createElement('canvas');
    const s = Math.min(1, max / Math.max(video.videoWidth, video.videoHeight)), w = this.vw = Math.round(video.videoWidth * s), h = this.vh = Math.round(video.videoHeight * s), t = turn & 3;
    this.width = this.c.width = t & 1 ? h : w; this.height = this.c.height = t & 1 ? w : h;
    this.x = this.c.getContext('2d', { willReadFrequently: true }); this.x.setTransform(...[[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, h, 0], [-1, 0, 0, -1, w, h], [0, -1, 1, 0, 0, w]][t]);
  }
  next() {
    return new Promise(r => { this.v.requestVideoFrameCallback ? this.v.requestVideoFrameCallback(r) : requestAnimationFrame(r); setTimeout(r, 150); });
  }
  async read() { await this.next(); this.x.drawImage(this.v, 0, 0, this.vw, this.vh); return this.x.getImageData(0, 0, this.width, this.height).data; }
  async luma(k, lut) {
    const o = new Float32Array(this.width * this.height);
    for (let f = 0; f < k; f++) { const d = await this.read(); if (lut) for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (lut[d[j]] + lut[d[j + 1]] + lut[d[j + 2]]) / (3 * k); else for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (d[j] + d[j + 1] + d[j + 2]) / (3 * k); }
    return o;
  }
  // several frames together, for a cleaner picture
  async photo(k = 1) { if (k < 2) return new Uint8Array(await this.read()); const n = this.width * this.height * 4, o = new Float32Array(n); for (let f = 0; f < k; f++) { const d = await this.read(); for (let i = 0; i < n; i++) o[i] += d[i]; } return Uint8Array.from(o, v => v / k + .5); }
  // Held still, the camera has to see the wall as brightly as it did by itself. On Windows many cameras name an exposure that is not the one they were using, so this looks again, turns it up or down to match, and hands it back if that fails
  async lockExposure() {
    const see = async () => { await sleep(320); const d = await this.read(), s = [1, 1, 1]; for (let j = 0; j < d.length; j += 28) for (let k = 0; k < 3; k++) s[k] += d[j + k]; return s; }, light = c => c[0] + c[1] + c[2], off = (a, b) => Math.abs(Math.log(a / b));
    try {
      const t = this.v.srcObject.getVideoTracks()[0], cap = t.getCapabilities?.() || {}, now = t.getSettings(), put = a => t.applyConstraints({ advanced: [a] }); let was = null;
      if (cap.whiteBalanceMode?.includes('manual')) {
        was = await see(); this.held = ['whiteBalanceMode']; await put({ whiteBalanceMode: 'manual', ...(now.colorTemperature ? { colorTemperature: now.colorTemperature } : {}) }); const c = await see();
        if (off(c[0] / c[1], was[0] / was[1]) > .12 || off(c[2] / c[1], was[2] / was[1]) > .12) await this.letGo();   // it went blue or orange: rather a camera that corrects itself
      }
      if (!cap.exposureMode?.includes('manual')) return false;
      was ||= await see(); const { min = 1, max = 1e4 } = cap.exposureTime || {}, tried = []; let e = now.exposureTime;
      this.held = [...(this.held || []), 'exposureMode']; for (let n = 0; n < 7; n++) {
        await put({ exposureMode: 'manual', ...(e ? { exposureTime: e } : {}) }); const q = light(await see()) / light(was); tried.push([off(q, 1), e]); if (off(q, 1) < .1 || !e || !cap.exposureTime) break;
        const to = Math.min(max, Math.max(min, e * Math.min(6, Math.max(1 / 6, q ** -2)))); if (tried.some(x => off(x[1], to) < .06)) break; e = to;
      }
      tried.sort((a, b) => a[0] - b[0]); const [far, best] = tried[0]; if (far > .45) { await this.letGo('exposureMode'); return false; }   // more than half as bright again, or a third darker
      if (best !== e) { await put({ exposureMode: 'manual', exposureTime: best }); await sleep(320); } return t.getSettings().exposureMode === 'manual';
    } catch { await this.letGo(); return false; /* pattern and inverse pairs cope without a lock */ }
  }
  // A webcam keeps what it was told, even for the next program that opens it, so afterwards it goes back to looking after itself
  async letGo(...only) { const k = (this.held || []).filter(x => !only.length || only.includes(x)); this.held = (this.held || []).filter(x => !k.includes(x)); try { if (k.length) await this.v.srcObject.getVideoTracks()[0].applyConstraints({ advanced: [Object.fromEntries(k.map(x => [x, 'continuous']))] }); } catch { /* it has gone */ } }
}
