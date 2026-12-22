// Runs the stripe sequence: show, wait out the lag, look, repeat.
import { StripeDecoder, levelsFor, buildSurface } from './decode.js';
import { WaveDecoder, deepSurface, tintOf } from './deep.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mean = f => { let s = 0, n = 0; for (let i = 0; i < f.length; i += 13) { s += f[i]; n++; } return s / n; };

// a camera's numbers turned back into light
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => 255 * (i / 255) ** 2.2);

// engine shows patterns. eye: { width, height, luma(frames), photo(), instant }
// deep: after the stripes, slide waves of light across to place every point to a fraction of a pixel, then again in red, green and blue to learn how the wall takes color
export async function scan(engine, eye, { cell = 4, frames = 2, settle = 0, threshold = .12, deep = false, onProgress = () => {}, cancelled = () => false } = {}) {
  const stop = () => { if (cancelled()) throw new Error('cancelled'); };
  let wait = 250, held = false;
  const show = async p => { await engine.pattern(p); if (!eye.instant) await sleep(wait); };
  // a camera that sets its own exposure needs a moment whenever the brightness of the picture changes
  const adapt = async () => { if (!eye.instant && !held) await sleep(600); };
  onProgress(0, 'Letting the camera adjust');
  await engine.pattern({ kind: 'mid' });
  if (!eye.instant) {
    await sleep(1400); held = !!await eye.lockExposure?.(); await sleep(200); stop();
    if (settle > 0) wait = settle;
    else {
      onProgress(.02, 'Timing the lag');
      const lags = [];
      for (let k = 0; k < 2; k++) {
        await engine.pattern({ kind: 'black' }); await sleep(700);
        const dark = mean(await eye.luma(2)), t0 = performance.now(), tr = [];
        await engine.pattern({ kind: 'white' });
        while (performance.now() - t0 < 900) { const m = mean(await eye.luma(1)); tr.push([performance.now() - t0, m]); }
        const top = Math.max(...tr.map(t => t[1]));
        if (top - dark >= 1.5) lags.push(tr.find(t => t[1] > dark + .85 * (top - dark))[0]);
        stop();
      }
      if (!lags.length) throw new Error('dark');
      wait = Math.min(700, Math.max(110, Math.max(...lags) + 70));
      await engine.pattern({ kind: 'mid' }); await sleep(900);
    }
  }
  const { width: W, height: H } = engine.size(), dec = new StripeDecoder(eye.width, eye.height);
  const n = [levelsFor(W, cell), levelsFor(H, cell)], STEPS = 8, INKS = [[.72, 0, 0], [0, .72, 0], [0, 0, .72]], part = deep ? .42 : .84, total = n[0] + n[1]; let done = 0;
  for (let axis = 0; axis < 2; axis++) for (let l = 0; l < n[axis]; l++) {
    const bit = n[axis] - 1 - l;
    await show({ kind: 'gray', axis, bit, cell, inv: 0 }); const a = await eye.luma(frames);
    await show({ kind: 'gray', axis, bit, cell, inv: 1 }); const b = await eye.luma(frames);
    dec.add(axis, a, b); done++; stop();
    onProgress(.08 + part * done / total, axis ? 'Reading up and down' : 'Reading side to side');
    if (eye.instant) await sleep(eye.pace || 0);
  }
  let d = null, tint = null; const seen = () => { d = dec.finish({ projW: W, projH: H, cell, threshold }); if (d.coverage < .01 || d.peak < 5) throw new Error('dark'); };
  if (deep) {
    // the wave is as short as the camera can follow, and four of the finest stripes it could read long, so the stripes can always say which wave is which
    seen(); const period = d.effCell.map(c => Math.max(16, 4 * c)), waves = new WaveDecoder(eye.width, eye.height, STEPS), all = 2 * STEPS + 12; let k = 0;
    for (let axis = 0; axis < 2; axis++) for (let i = 0; i < STEPS; i++) { await show({ kind: 'wave', axis, cell: period[axis], slide: i / STEPS }); if (!axis && !i) await adapt(); waves.add(axis, i, await eye.luma(frames + 1)); stop(); onProgress(.5 + .4 * ++k / all, 'Placing every point'); if (eye.instant) await sleep(eye.pace || 0); }
    const amp = []; for (const ink of INKS) { const N = eye.width * eye.height, C = new Float32Array(N), Q = new Float32Array(N); for (let i = 0; i < 4; i++) { await show({ kind: 'wave', axis: 0, cell: 2 * period[0], slide: i / 4, ink, pow: 1 / 2.2 }); if (!i) await adapt(); const v = await eye.luma(frames, LINEAR); stop(); onProgress(.5 + .4 * ++k / all, 'Learning the colors'); const T = i & 1 ? Q : C, g = i < 2 ? .5 : -.5; for (let j = 0; j < N; j++) T[j] += g * v[j]; if (eye.instant) await sleep(eye.pace || 0); } for (let j = 0; j < N; j++) C[j] = Math.hypot(C[j], Q[j]); amp.push(C); }
    // the first waves once more: if the camera or the projector was knocked meanwhile, they land somewhere else
    let drift = 0; for (let axis = 0; axis < 2; axis++) { const v = []; for (const i of [0, STEPS / 2]) { await show({ kind: 'wave', axis, cell: period[axis], slide: i / STEPS }); if (!axis && !i) await adapt(); v.push(await eye.luma(frames)); stop(); } drift = Math.max(drift, waves.drift(axis, v[0], v[1], d.valid, period[axis])); } if (drift > 1.5) throw new Error('moved');
    await engine.pattern({ kind: 'soft' }); if (!eye.instant) await sleep(900); const photo = await eye.photo(8); onProgress(.92, 'Working out the shape'); await engine.pattern({ kind: 'black' }); await sleep(30);
    d = waves.finish(d, period); if (d.slip > .8) throw new Error('moved'); await sleep(0); tint = tintOf(amp, d.valid, photo, eye.width); onProgress(.95, 'Working out the shape'); await sleep(30); const s = deepSurface(d, photo, tint); s.lag = eye.instant ? 0 : Math.round(wait); s.peak = d.peak; s.drift = drift; s.cell = Math.max(...period) / 4; onProgress(1, 'Done'); return { surface: s, decoded: d };
  }
  await engine.pattern({ kind: 'soft' }); if (!eye.instant) await sleep(900);
  const photo = await eye.photo();
  onProgress(.95, 'Working out the shape');
  await engine.pattern({ kind: 'black' }); await sleep(30); seen();
  const s = buildSurface(d, photo); s.lag = eye.instant ? 0 : Math.round(wait); s.peak = d.peak;
  onProgress(1, 'Done');
  return { surface: s, decoded: d };
}

// A webcam as an eye
export class CameraEye {
  constructor(video, max = 1280) {
    this.v = video; this.c = document.createElement('canvas');
    const s = Math.min(1, max / video.videoWidth);
    this.width = this.c.width = Math.round(video.videoWidth * s); this.height = this.c.height = Math.round(video.videoHeight * s);
    this.x = this.c.getContext('2d', { willReadFrequently: true });
  }
  next() {
    return new Promise(r => { this.v.requestVideoFrameCallback ? this.v.requestVideoFrameCallback(r) : requestAnimationFrame(r); setTimeout(r, 150); });
  }
  async read() { await this.next(); this.x.drawImage(this.v, 0, 0, this.width, this.height); return this.x.getImageData(0, 0, this.width, this.height).data; }
  async luma(k, lut) {
    const o = new Float32Array(this.width * this.height);
    for (let f = 0; f < k; f++) { const d = await this.read(); if (lut) for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (lut[d[j]] + lut[d[j + 1]] + lut[d[j + 2]]) / (3 * k); else for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (d[j] + d[j + 1] + d[j + 2]) / (3 * k); }
    return o;
  }
  // several frames together, for a cleaner picture
  async photo(k = 1) { if (k < 2) return new Uint8Array(await this.read()); const n = this.width * this.height * 4, o = new Float32Array(n); for (let f = 0; f < k; f++) { const d = await this.read(); for (let i = 0; i < n; i++) o[i] += d[i]; } return Uint8Array.from(o, v => v / k + .5); }
  async lockExposure() {
    try {
      const t = this.v.srcObject.getVideoTracks()[0], cap = t.getCapabilities?.() || {}, a = {};
      if (cap.exposureMode?.includes('manual')) { a.exposureMode = 'manual'; const e = t.getSettings().exposureTime; if (e) a.exposureTime = e; }
      if (cap.whiteBalanceMode?.includes('manual')) a.whiteBalanceMode = 'manual';
      if (Object.keys(a).length) await t.applyConstraints({ advanced: [a] }); return t.getSettings().exposureMode === 'manual';
    } catch { return false; /* pattern and inverse pairs cope without a lock */ }
  }
}
