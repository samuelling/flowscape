"""Turns day.c's spectra into the picture the sky is drawn from: 48 heights of the Sun, each a little map of the sky. python3 day.py day.bin OUT"""
import sys, numpy as np, json, cv2
NL, NA, NV, NS = 17, 48, 32, 48; b = open(sys.argv[1], 'rb').read(); SA = np.frombuffer(b[:NS * 8], np.float64); F = np.frombuffer(b[NS * 8:], np.float32).reshape(NS, NV * NA + 1, NL); I = F[:, :-1].reshape(NS, NV, NA, NL); S = F[:, -1]
w = 390 + 20. * np.arange(NL); g = lambda m, a, c: np.exp(-.5 * ((w - m) / np.where(w < m, a, c)) ** 2)
xyz = np.stack([1.056 * g(599.8, 37.9, 31.0) + .362 * g(442.0, 16.0, 26.7) - .065 * g(501.1, 20.4, 26.2), .821 * g(568.8, 46.9, 40.5) + .286 * g(530.9, 16.3, 31.1), 1.217 * g(437.0, 11.8, 36.0) + .681 * g(459.0, 26.0, 13.8)], 1); xyz /= xyz[:, 1].sum()
M = np.array([[3.2406, -1.5372, -.4986], [-.9689, 1.8758, .0415], [.0557, -.2040, 1.0570]]); rgb = lambda s: (s @ xyz) @ M.T; C = rgb(I.astype(np.float64)); D = rgb(S.astype(np.float64)); lum = np.array([.2126, .7152, .0722])
def full(c, k):                                                     # a little richer, and never outside what a projector can show
    y = (c @ lum)[..., None]; c = y + (c - y) * k; lo = c.min(-1, keepdims=True); return np.where(lo < 0, y + (c - y) * (y / np.maximum(y - lo, 1e-9)), c)
# how bright each of them is to be: an eye gets used to the dark, a projector can't
al = np.radians(90 * (np.arange(NV) / (NV - 1)) ** 2); want = lambda a: np.interp(a, [-18, -15, -12, -9, -6, -4, -2, 0, 3, 8, 16, 40, 62], [0.0004, .002, .007, .019, .043, .062, .078, .088, .088, .082, .078, .072, .070])
out = np.zeros((NS, NV, NA, 3)); sun = []
for i in range(NS):
    C[i] *= np.array([1.06, np.interp(SA[i], [-14, -11, 0, 5], [1, .88, .90, 1]), 1.0]); c = full(C[i], np.interp(SA[i], [-18, -9, -5, -1, 3, 9, 30], [1.35, 1.45, 1.80, 2.05, 1.70, 1.35, 1.2])); y = c @ lum; W = np.cos(al)[:, None] * np.gradient(al)[:, None] * np.gradient(np.linspace(0, 1, NA) ** 2)[None]; m = float(np.exp((W * np.log(y + 1e-12)).sum() / W.sum())); k = want(SA[i]) / m; q = np.interp(SA[i], [-12, -5, 0, 6, 20], [1.0, 1.22, 1.38, 1.30, 1.1]); c = c * (k * np.maximum(y / m, 1e-9) ** (q - 1))[..., None]; y = c @ lum; cap = np.interp(SA[i], [-6, 0, 4], [.62, .85, .95]); t = y / (1 + y / cap); out[i] = c * (t / np.maximum(y, 1e-12))[..., None]; d = np.maximum(full(D[i], 1.1), 0); sun.append((d / max(d.max(), 1e-9)).round(3).tolist())
mx = 1.3; enc = np.clip(np.where(out / mx <= .0031308, out / mx * 12.92, 1.055 * np.maximum(out / mx, 1e-9) ** (1 / 2.4) - .055), 0, 1); A = np.zeros((6 * NV, 8 * NA, 3), np.uint8)
for i in range(NS): A[i // 8 * NV:(i // 8 + 1) * NV, i % 8 * NA:(i % 8 + 1) * NA] = np.round(enc[i] * 255)
cv2.imwrite(sys.argv[2] + '/day.png', A[..., ::-1]); json.dump({'alt': SA.tolist(), 'sun': sun}, open(sys.argv[2] + '/day.json', 'w'), separators=(',', ':')); print(A.shape, len(open(sys.argv[2] + '/day.png', 'rb').read()) // 1024, 'KB')
if len(sys.argv) > 3:                                                # a look at it: the whole horizon with the Sun in the middle
    pick = [-16, -12, -9, -7, -5, -3, -1, 0, 1, 3, 6, 24]; R = []
    for a in pick:
        i = int(np.argmin(abs(SA - a))); H, W_ = 150, 640; yy = np.linspace(70, 0, H)[:, None] * np.ones((1, W_)); xx = np.abs(np.linspace(-180, 180, W_))[None] * np.ones((H, 1)); e = np.sqrt(yy / 90) * (NV - 1); z = np.sqrt(xx / 180) * (NA - 1); im = cv2.remap(out[i].astype(np.float32), z.astype(np.float32), e.astype(np.float32), cv2.INTER_LINEAR); im = np.clip(im, 0, 1) ** (1 / 2.2) * 255; im = im.astype(np.uint8).copy(); cv2.putText(im, f'{SA[i]:.0f}', (8, 22), 0, .6, (255, 255, 255), 1); R.append(im)
    g_ = [np.concatenate(R[j:j + 3], 1) for j in range(0, 12, 3)]; cv2.imwrite(sys.argv[3], np.concatenate(g_, 0)[..., ::-1])
