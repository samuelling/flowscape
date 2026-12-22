// Leitmotif's dusty upright (Piano.swift in github.com/samuelling/aether, Ambit/Motif), built once from nothing: stiff strings in detuned pairs, a soft felt hammer, a thump, a little tape. No recordings.
const ROOTS = [36, 48, 60, 72, 84], SR = 48000, N = SR * 4;
function key(m) {
  const buf = new Float32Array(N + 2), f0 = 440 * 2 ** ((m - 69) / 12), B = .00022 * 2 ** ((m - 60) / 24), T0 = 3 * (261.6 / f0) ** .45;
  for (let n = 1; n <= 24; n++) { const fn = n * f0 * Math.sqrt(1 + B * n * n); if (fn > 7000) break; const amp = n ** -1.15 * Math.exp(-(n - 1) * f0 / 2400), dF = Math.exp(-1 / (.35 * T0 / (1 + .9 * (n - 1)) * SR)), dS = Math.exp(-1 / (1.6 * T0 / (1 + .5 * (n - 1)) * SR)); for (const c of [-.7, .9]) { const w = 2 * Math.PI * fn * 2 ** (c / 1200) / SR, k = 2 * Math.cos(w); let y1 = 0, y2 = -Math.sin(w), eF = .325 * amp, eS = .175 * amp; for (let i = 0; i < N; i++) { const y = k * y1 - y2; y2 = y1; y1 = y; buf[i] += y * (eF + eS); eF *= dF; eS *= dS; if (eF + eS < 1e-6) break; } } }
  let s = Math.imul(m, 2654435761) >>> 0, lp = 0; for (let i = 0; i < .04 * SR; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; lp += (s / 4294967295 * 2 - 1 - lp) * .08; buf[i] += lp * .25 * Math.exp(-i / (.006 * SR)); }
  const at = Math.floor(.003 * SR), a = 1 - Math.exp(-2 * Math.PI * 3200 / SR); let l1 = 0, l2 = 0, pk = 0; for (let i = 0; i < N; i++) { const x = i < at ? buf[i] * i / at : buf[i]; l1 += (x - l1) * a; l2 += (l1 - l2) * a; buf[i] = l2; pk = Math.max(pk, Math.abs(l2)); }
  const dr = .6 / (pk || 1), th = Math.tanh(1.6); let p2 = 0; for (let i = 0; i < N; i++) { const q = Math.tanh(1.6 * buf[i] * dr) / th; buf[i] = q; p2 = Math.max(p2, Math.abs(q)); } const fade = .3 * SR; for (let i = 0; i < N; i++) { buf[i] *= .9 / (p2 || 1); if (i > N - fade) buf[i] *= (N - i) / fade; } return buf;
}
onmessage = () => { const b = ROOTS.map(key); postMessage({ b, f: ROOTS.map(m => 440 * 2 ** ((m - 69) / 12)), sr: SR }, b.map(x => x.buffer)); };
