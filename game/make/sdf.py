"""Tiny signed-distance modelling kit: describe a form as blended primitives, mesh it, unwrap it, and paint it from formulas."""
import numpy as np
from skimage import measure
F = np.float32
V = lambda *a: np.array(a, F)

class Grid:
    def __init__(s, lo, hi, h):
        s.lo, s.h = V(*lo), h; s.n = [int(np.ceil((b - a) / h)) + 1 for a, b in zip(lo, hi)]
        x, y, z = [(s.lo[i] + np.arange(s.n[i], dtype=F) * h).astype(F) for i in range(3)]
        s.x, s.y, s.z = x[:, None, None], y[None, :, None], z[None, None, :]
class Pts:
    def __init__(s, P): P = np.asarray(P, F); s.x, s.y, s.z = P[:, 0], P[:, 1], P[:, 2]

def cap(g, a, b, ra, rb=None, flat=1.):                                   # round cone; flat < 1 squashes it front to back
    rb = ra if rb is None else rb; a, b = V(*a), V(*b); d = b - a; px, py, pz = g.x - a[0], g.y - a[1], g.z - a[2]
    h = np.clip((px * d[0] + py * d[1] + pz * d[2]) / max(1e-9, float(d @ d)), 0, 1); return np.sqrt((px - h * d[0]) ** 2 + (py - h * d[1]) ** 2 + ((pz - h * d[2]) / flat) ** 2) - (ra + (rb - ra) * h)
def path(g, P, R, k=.0, flat=1.):
    o = None
    for i in range(len(P) - 1): c = cap(g, P[i], P[i + 1], R[i], R[i + 1], flat); o = c if o is None else (smin(o, c, k) if k else np.minimum(o, c))
    return o
def spline(P, R, n=5):                                                       # Catmull-Rom through points and radii
    Q = np.concatenate([np.asarray(P, float), np.asarray(R, float)[:, None]], 1); Q = np.concatenate([[2 * Q[0] - Q[1]], Q, [2 * Q[-1] - Q[-2]]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * (2 * Q[i] + (Q[i + 1] - Q[i - 1]) * t + (2 * Q[i - 1] - 5 * Q[i] + 4 * Q[i + 1] - Q[i + 2]) * t * t + (3 * Q[i] - Q[i - 1] - 3 * Q[i + 1] + Q[i + 2]) * t ** 3))
    o.append(Q[-2]); o = np.array(o); return o[:, :3], np.maximum(o[:, 3], 1e-4)
def tube(g, P, R, n=5, flat=1.):
    P, R = spline(P, R, n); lo, hi = P.min(0) - R.max(), P.max(0) + R.max(); o = None
    for i in range(len(P) - 1): c = cap(g, P[i], P[i + 1], R[i], R[i + 1], flat); o = c if o is None else np.minimum(o, c)
    return o
def ell(g, c, r, rot=0., axis='x'):
    x, y, z = g.x - F(c[0]), g.y - F(c[1]), g.z - F(c[2])
    if rot: co, si = F(np.cos(rot)), F(np.sin(rot)); (y, z) = (y * co + z * si, z * co - y * si) if axis == 'x' else (y, z); (x, y) = (x * co + y * si, y * co - x * si) if axis == 'z' else (x, y)
    k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def ball(g, c, r): return np.sqrt((g.x - F(c[0])) ** 2 + (g.y - F(c[1])) ** 2 + (g.z - F(c[2])) ** 2) - F(r)
def box(g, c, b, r=0.): q = [np.abs(getattr(g, a) - F(c[i])) - F(b[i] - r) for i, a in enumerate('xyz')]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - F(r)
def ring(g, c, R, r, n=(0, 1, 0)): n = V(*n) / np.linalg.norm(n); x, y, z = g.x - F(c[0]), g.y - F(c[1]), g.z - F(c[2]); t = x * n[0] + y * n[1] + z * n[2]; q = np.sqrt(np.maximum(x * x + y * y + z * z - t * t, 0)) - F(R); return np.sqrt(q * q + t * t) - F(r)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * F(.25)
def smax(a, b, k): return -smin(-a, -b, k)
def cut(a, b, k): return smax(a, -b, k)

def mesh(f, lo, hi, h):
    g = Grid(lo, hi, h); d = np.broadcast_to(f(g), g.n).astype(F); v, t, _, _ = measure.marching_cubes(d, 0., spacing=(h,) * 3); v = v + g.lo
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    if (np.cross(a, b) * c).sum() < 0: t = t[:, ::-1]                        # triangles must face outward
    return v.astype(F), t.astype(np.int32)
def normals(f, P, e=1.2e-3):
    o = []
    for i in range(3): a = P.copy(); b = P.copy(); a[:, i] += e; b[:, i] -= e; o.append(f(Pts(a)) - f(Pts(b)))
    n = np.stack(o, 1); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def snap(f, P, steps=3):                                                    # pull vertices back onto the surface after decimation
    P = P.copy()
    for _ in range(steps): P -= normals(f, P) * f(Pts(P))[:, None] * .9
    return P
