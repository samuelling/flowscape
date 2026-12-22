// Where every satellite is, worked out off the page's own thread with Orbitakt's orbit maths (SGP4).
// Answers come back as short straight pieces of path, in kilometres east, north and up of you, so the page can slide each satellite along between them.
import { gmstFromUnix } from '../js/scores/vendor/orbitakt/sgp4.js';
import { parseTLE, simulatedCatalog } from '../js/scores/vendor/orbitakt/catalog.js';
const D = Math.PI / 180, RE = 6378.137, MU = 398600.4418, FAR = -1e6; let sats = [], site = null, last = null, lo, hi;

const place = (lat, lon) => { const f = 1 / 298.257223563, e = f * (2 - f), sp = Math.sin(lat * D), cp = Math.cos(lat * D), sl = Math.sin(lon * D), cl = Math.cos(lon * D), n = RE / Math.sqrt(1 - e * sp * sp); site = { sp, cp, sl, cl, x: n * cp * cl, y: n * cp * sl, z: n * (1 - e) * sp }; last = null; };
// the Sun's direction, good to a hundredth of a degree, to know which satellites it is shining on
const sun = t => { const n = t / 86400 - 10957.5, g = (357.528 + .9856003 * n) * D, l = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D, o = (23.439 - 4e-7 * n) * D; return [Math.cos(l), Math.cos(o) * Math.sin(l), Math.sin(o) * Math.sin(l)]; };
function at(t, high) {
  const n = sats.length, P = new Float32Array(n * 4), r = [0, 0, 0], g = gmstFromUnix(t), cg = Math.cos(g), sg = Math.sin(g), { sp, cp, sl, cl, x, y, z } = site, S = sun(t);
  for (let i = 0, k = 0; i < n; i++, k += 4) {
    const o = sats[i].orbit; if ((high && o.periodMinutes < 225) || !o.position(t, r)) { P[k + 2] = FAR; continue; }
    const R = Math.sqrt(r[0] * r[0] + r[1] * r[1] + r[2] * r[2]); if (!(R > lo[i] && R < hi[i])) { P[k + 2] = FAR; continue; }   // elements too old for this orbit
    const X = cg * r[0] + sg * r[1] - x, Y = cg * r[1] - sg * r[0] - y, Z = r[2] - z; P[k] = cl * Y - sl * X; P[k + 1] = cp * Z - sp * (cl * X + sl * Y); P[k + 2] = sp * Z + cp * (cl * X + sl * Y);
    if (P[k + 2] < -900) continue; const d = r[0] * S[0] + r[1] * S[1] + r[2] * S[2], q = Math.sqrt(Math.max(0, r[0] * r[0] + r[1] * r[1] + r[2] * r[2] - d * d)); P[k + 3] = d > 0 ? 1 : Math.max(0, Math.min(1, (q - RE + 30) / 90));   // in the Earth's shadow, or not yet
  }
  return { t, high, P };
}
onmessage = ({ data: m }) => {
  if (m.type === 'place') place(m.lat, m.lon);
  if (m.type === 'tle' || m.type === 'simulated') {
    let got = []; try { got = m.type === 'tle' ? parseTLE(m.text) : simulatedCatalog(); } catch (e) { console.warn(e); } if (m.type === 'tle' && got.length < 100) return postMessage({ type: 'catalog', bad: true });
    sats = got; last = null; lo = new Float32Array(sats.length); hi = new Float32Array(sats.length); sats.forEach((s, i) => { const a = Math.cbrt(MU * (s.orbit.periodMinutes * 30 / Math.PI) ** 2), e = s.orbit.eccentricity || 0; lo[i] = Math.max(RE + 90, a * (1 - e) - 160); hi[i] = a * (1 + e) + 160; }); const per = new Float32Array(sats.map(s => s.orbit.periodMinutes)), fam = new Uint8Array(sats.map(s => s.fam)), ids = new Int32Array(sats.map(s => s.id)); postMessage({ type: 'catalog', live: m.type === 'tle', names: sats.map(s => s.name).join('\n'), per, fam, ids }, [per.buffer, fam.buffer, ids.buffer]);
  }
  if (m.type === 'path') {
    if (!site || !sats.length) return postMessage({ type: 'path', seq: m.seq, none: true }); const A = last && last.t === m.t0 && last.high === m.high ? last : at(m.t0, m.high), B = at(m.t1, m.high); last = B; const a = A.P, b = B.P, out = [];
    for (let i = 0, k = 0; i < sats.length; i++, k += 4) { if (a[k + 2] === FAR || b[k + 2] === FAR) continue; const u = Math.max(a[k + 2], b[k + 2]); if (u < 0 && u < -.04 * Math.hypot(b[k], b[k + 1])) continue; out.push(i, a[k], a[k + 1], a[k + 2], b[k], b[k + 1], b[k + 2], (a[k + 3] + b[k + 3]) / 2); }
    const R = new Float32Array(out); postMessage({ type: 'path', seq: m.seq, t0: m.t0, t1: m.t1, high: m.high, R }, [R.buffer]);
  }
};
