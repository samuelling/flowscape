// Runs the stripe sequence: show, wait out the lag, look, repeat.
import { StripeDecoder, levelsFor, buildSurface } from './decode.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mean = f => { let s = 0, n = 0; for (let i = 0; i < f.length; i += 13) { s += f[i]; n++; } return s / n; };

// engine shows patterns. eye: { width, height, luma(frames), photo(), instant }
export async function scan(engine, eye, { cell = 4, frames = 2, settle = 0, threshold = .12, onProgress = () => {}, cancelled = () => false } = {}) {
  const stop = () => { if (cancelled()) throw new Error('cancelled'); };
  let wait = 250;
  const show = async p => { await engine.pattern(p); if (!eye.instant) await sleep(wait); };
  onProgress(0, 'Letting the camera adjust');
  await engine.pattern({ kind: 'mid' });
  if (!eye.instant) {
    await sleep(1400); await eye.lockExposure?.(); await sleep(200); stop();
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
  const n = [levelsFor(W, cell), levelsFor(H, cell)], total = n[0] + n[1]; let done = 0;
  for (let axis = 0; axis < 2; axis++) for (let l = 0; l < n[axis]; l++) {
    const bit = n[axis] - 1 - l;
    await show({ kind: 'gray', axis, bit, cell, inv: 0 }); const a = await eye.luma(frames);
    await show({ kind: 'gray', axis, bit, cell, inv: 1 }); const b = await eye.luma(frames);
    dec.add(axis, a, b); done++; stop();
    onProgress(.08 + .84 * done / total, axis ? 'Reading up and down' : 'Reading side to side');
    if (eye.instant) await sleep(eye.pace || 0);
  }
  await engine.pattern({ kind: 'soft' }); if (!eye.instant) await sleep(900);
  const photo = await eye.photo();
  onProgress(.95, 'Working out the shape');
  await engine.pattern({ kind: 'black' }); await sleep(30);
  const d = dec.finish({ projW: W, projH: H, cell, threshold });
  if (d.coverage < .01 || d.peak < 5) throw new Error('dark');
  const s = buildSurface(d, photo); s.lag = eye.instant ? 0 : Math.round(wait); s.peak = d.peak;
  onProgress(1, 'Done');
  return { surface: s, decoded: d };
}

// A webcam as an eye
export class CameraEye {
  constructor(video) {
    this.v = video; this.c = document.createElement('canvas');
    const s = Math.min(1, 1280 / video.videoWidth);
    this.width = this.c.width = Math.round(video.videoWidth * s); this.height = this.c.height = Math.round(video.videoHeight * s);
    this.x = this.c.getContext('2d', { willReadFrequently: true });
  }
  next() {
    return new Promise(r => { this.v.requestVideoFrameCallback ? this.v.requestVideoFrameCallback(r) : requestAnimationFrame(r); setTimeout(r, 150); });
  }
  async read() { await this.next(); this.x.drawImage(this.v, 0, 0, this.width, this.height); return this.x.getImageData(0, 0, this.width, this.height).data; }
  async luma(k) {
    const o = new Float32Array(this.width * this.height);
    for (let f = 0; f < k; f++) { const d = await this.read(); for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] += (d[j] + d[j + 1] + d[j + 2]) / (3 * k); }
    return o;
  }
  async photo() { return new Uint8Array(await this.read()); }
  async lockExposure() {
    try {
      const t = this.v.srcObject.getVideoTracks()[0], cap = t.getCapabilities?.() || {}, a = {};
      if (cap.exposureMode?.includes('manual')) { a.exposureMode = 'manual'; const e = t.getSettings().exposureTime; if (e) a.exposureTime = e; }
      if (cap.whiteBalanceMode?.includes('manual')) a.whiteBalanceMode = 'manual';
      if (Object.keys(a).length) await t.applyConstraints({ advanced: [a] });
    } catch { /* pattern/inverse pairs cope without a lock */ }
  }
}
