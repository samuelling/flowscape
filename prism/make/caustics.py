# The flecks of colored light that a hanging crystal throws on the wall behind it, for 16 ways it may be turned. Traced by caustics.c.
#   python3 caustics.py OUT     writes caustics.png (4 x 4 pictures)
import sys, os, ctypes, subprocess, tempfile, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; HERE = os.path.dirname(os.path.abspath(__file__)); so = os.path.join(tempfile.gettempdir(), 'prism_caustics.so'); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so, os.path.join(HERE, 'caustics.c'), '-lm']); C = ctypes.CDLL(so); N, R, TURNS, pi = 256, 11., 16, np.pi
# the same shape as in prism/view.js: a six-sided drop, long below, with a small flat top. y goes down
def planes(a):
    L = []
    for k in range(6): t = a + k * pi / 3; L.append([np.cos(t), 0, np.sin(t), .62]); u = t + pi / 6; e = np.array([np.cos(u) * .74, .66, np.sin(u) * .74]); e /= np.linalg.norm(e); L.append([*e, .72]); f = np.array([np.cos(t) * .62, -.78, np.sin(t) * .62]); f /= np.linalg.norm(f); L.append([*f, .66])
    L.append([0, -1, 0, .70]); L = np.array(L); c, q = np.cos(.15), np.sin(.15); T = np.array([[c, -q, 0], [q, c, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, np.cos(.10), -np.sin(.10)], [0, np.sin(.10), np.cos(.10)]]); L[:, :3] = L[:, :3] @ T.T; return L.astype(np.float32)   # it never hangs quite straight
nw = 31; wl = np.linspace(405, 690, nw); g = lambda x, m, s1, s2: np.exp(-.5 * ((x - m) / np.where(x < m, s1, s2)) ** 2)
X = 1.056 * g(wl, 599.8, 37.9, 31.0) + .362 * g(wl, 442, 16, 26.7) - .065 * g(wl, 501.1, 20.4, 26.2); Y = .821 * g(wl, 568.8, 46.9, 40.5) + .286 * g(wl, 530.9, 16.3, 31.1); Z = 1.217 * g(wl, 437, 11.8, 36) + .681 * g(wl, 459, 26, 13.8)
M = np.array([[3.2406, -1.5372, -.4986], [-.9689, 1.8758, .0415], [.0557, -.2040, 1.0570]]); col = np.clip(np.stack([X, Y, Z], 1) @ M.T, 0, None); col = (col / col.mean(0)).astype(np.float32); ior = (1.585 + 14500. / wl ** 2 * 1.5).astype(np.float32)   # heavy glass, a little more so than real, so that the colors come apart
A = np.zeros((N * 4, N * 4, 3))
for i in range(TURNS):
    P = planes(i / TURNS * pi / 3); O = np.zeros((N, N, 3), np.float32); C.caustic(P.ctypes.data_as(ctypes.c_void_p), len(P), ctypes.c_float(1.35), ctypes.c_float(R), N, ctypes.c_long(9_000_000), col.ctypes.data_as(ctypes.c_void_p), ior.ctypes.data_as(ctypes.c_void_p), nw, O.ctypes.data_as(ctypes.c_void_p), i + 1); A[(i // 4) * N:(i // 4 + 1) * N, (i % 4) * N:(i % 4 + 1) * N] = O
y, x = np.mgrid[0:N, 0:N]; d = np.hypot(x - N / 2 + .5, y - N / 2 + .5) / (N / 2); edge = np.tile(np.clip((1 - d) / .16, 0, 1) ** 2, (4, 4))[..., None]; A *= edge * np.tile(.10 + 2.4 * d ** 1.1, (4, 4))[..., None]; print('mean', A.mean(), 'p99', np.percentile(A, 99), 'max', A.max()); A = A / np.percentile(A.max(2), 99.4); A = 1 - np.exp(-A * 1.5); Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'caustics.png'))
