# Grows the flowers and the leaves that Vines draws with: petals as bent surfaces, from the bud to the open flower, seen by raster.c. Nothing is photographed or taken from anywhere.
#   python3 plants.py OUT    writes flower-c.png (color) and flower-n.png (which way it faces, and how much is covered) and sheet.png to look at
import sys, os, ctypes, subprocess, tempfile, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
HERE = os.path.dirname(os.path.abspath(__file__)); so = os.path.join(tempfile.gettempdir(), 'vines_raster.so'); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so, os.path.join(HERE, 'raster.c'), '-lm']); C = ctypes.CDLL(so)
TILE, SS, N = 128, 4, 12; S = TILE * SS; pi = np.pi
mix = lambda a, b, t: a + (b - a) * t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
col = lambda *c: np.array(c, float)
def srgb(c): return np.clip(np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1)

class Pot:
    """everything that belongs to one picture"""
    def __init__(s): s.V, s.T, s.n = [], [], 0
    def grid(s, P, col, glow=0., shut=False, bump=None):
        """a surface as a grid of points; col: a color for each; bump: how far each is pushed out along the surface"""
        P = np.asarray(P, float); a, b = P.shape[:2]
        def nrm(P):
            du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1)
            if shut: dv[:, 0] = dv[:, -1] = (P[:, 1] - P[:, -2]) / 2
            n = np.cross(du, dv); return n / (np.linalg.norm(n, axis=2, keepdims=True) + 1e-12)
        n = nrm(P)
        if bump is not None: P = P + n * np.asarray(bump)[..., None]; n = nrm(P)
        c = np.broadcast_to(np.asarray(col, float), P.shape); g = np.broadcast_to(np.asarray(glow, float), (a, b))[..., None]
        s.V.append(np.concatenate([P, n, c, g], 2).reshape(-1, 10)); i = np.arange(a * b).reshape(a, b); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); s.T.append(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) + s.n); s.n += a * b
    def tube(s, P, r, col, glow=0., m=8):
        """a thread through some points"""
        P = np.asarray(P, float); r = np.broadcast_to(r, (len(P),)); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; u = np.cross(t, [.31, .17, .93]); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; v = np.cross(t, u); a = np.linspace(0, 2 * pi, m + 1); s.grid(P[:, None] + (u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]) * r[:, None, None], np.broadcast_to(np.asarray(col, float).reshape(-1, 1, 3) if np.ndim(col) > 1 else np.asarray(col, float), (len(P), m + 1, 3)), np.asarray(glow, float).reshape(-1, 1) if np.ndim(glow) else glow, shut=True)
    def ball(s, p, r, col, glow=0., sq=(1, 1, 1)):
        a, b = np.meshgrid(np.linspace(0, pi, 10), np.linspace(0, 2 * pi, 15), indexing='ij'); s.grid(np.stack([np.sin(a) * np.cos(b) * sq[0], np.sin(a) * np.sin(b) * sq[1], np.cos(a) * sq[2]], -1) * r + np.asarray(p, float), col, glow, shut=True)
    def turned(s, M, at=(0, 0, 0), k=1.):
        """what is in here, turned and put somewhere"""
        o = Pot(); o.n = s.n; o.T = list(s.T); M = np.asarray(M)
        for v in s.V: w = v.copy(); w[:, :3] = v[:, :3] @ M.T * k + np.asarray(at); w[:, 3:6] = v[:, 3:6] @ M.T; o.V.append(w)
        return o
    def add(s, o):
        for v, t in zip(o.V, o.T): s.V.append(v); s.T.append(t + s.n)
        s.n += o.n
    def shot(s, scale=.44, reach=.10):
        """seen from in front: x to the right, y down, z towards the eye"""
        V = np.concatenate(s.V).astype(np.float32); T = np.concatenate(s.T).astype(np.int32); V = V.copy(); V[:, 0] = (V[:, 0] * scale + .5) * S; V[:, 1] = (V[:, 1] * scale + .5) * S; V[:, 2] *= scale * S; O = np.zeros((S, S, 9), np.float32)
        C.draw(V.ctypes.data_as(ctypes.c_void_p), np.ascontiguousarray(T).ctypes.data_as(ctypes.c_void_p), len(T), S, O.ctypes.data_as(ctypes.c_void_p), ctypes.c_float(reach * S)); return O
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

def petal(pot, phi, L, wide, bow, color, r0=.02, z0=0., cup=0., twist=0., ripple=0., rn=3, seed=0., glow=None, m=26, k=17, tip=0., bump=None):
    """one petal. phi: which way it goes; L: how long; wide(u): half its width at u; bow(u): how far it leans out there, from 0 (straight at the eye) to pi/2 (flat); color(u, v)"""
    u = np.linspace(0, 1, m); v = np.linspace(-1, 1, k); al = bow(u); du = L / (m - 1); r = r0 + np.concatenate([[0], np.cumsum((np.sin(al[1:]) + np.sin(al[:-1])) / 2 * du)]); z = z0 + np.concatenate([[0], np.cumsum((np.cos(al[1:]) + np.cos(al[:-1])) / 2 * du)])
    U, W = np.meshgrid(u, v, indexing='ij'); w = wide(u)[:, None] * W; kap = 4 * cup / max(.1, L) + 1e-6; aw = np.clip(kap * w, -2.9, 2.9); lift = (1 - np.cos(aw)) / kap; w = np.sin(aw) / kap   # rolled round the middle while it is a bud
    lift = lift + ripple * np.sin(W * rn * pi + seed) * ss(.45, 1, U) * L * .06 - tip * ss(.8, 1, U) * W * W * L * .1
    nr, nz = -np.cos(al)[:, None], np.sin(al)[:, None]; R = r[:, None] + nr * lift; Z = z[:, None] + nz * lift; tw = twist * U; X = R * np.cos(tw) - w * np.sin(tw); Y = R * np.sin(tw) + w * np.cos(tw); c, s = np.cos(phi), np.sin(phi); P = np.stack([X * c - Y * s, X * s + Y * c, Z], -1); q = color(U, W); pot.grid(P, q, 0. if glow is None else glow(U, W), bump=None if bump is None else bump(U, W))

obov = lambda w, p=.62, a=.9, b=.55: (lambda u: w * np.clip(np.sin(pi * np.clip(u, 0, 1) ** p), 0, None) ** a * (1 - .0 * u) + w * b * .12 * (1 - u))   # broad towards the tip
def egg(w, at=.6, base=.18, sharp=.5): return lambda u: w * np.where(u < at, mix(base, 1, np.sin(np.clip(u / at, 0, 1) * pi / 2)), np.sqrt(np.clip(1 - ((u - at) / (1 - at)) ** 2, 0, 1)) ** (sharp * 2))

# ---- the flowers. t runs from 0, a bud, to 1, wide open
def rose(t):
    p = Pot(); n = 30; deep, pale = col(.34, .003, .022), col(1., .11, .20)
    for i in range(n):
        f = i / (n - 1); o = np.clip(t * 1.5 - (1 - f) * .5, 0, 1); ln = mix(.50, .98, f) ; a0 = mix(.02, .10, f); a1 = mix(.10, mix(.25, 1.62, f ** .8), o); c1 = mix(-.35, mix(-.5, .75, f), o)
        petal(p, i * 2.39996 + .3, ln, egg(mix(.24, .56, f), .68, .22, .42), lambda u, a0=a0, a1=a1, c1=c1: a0 + a1 * u ** .7 + c1 * ss(.62, 1, u), lambda U, W, f=f: mix(deep, pale, np.clip(.18 + .72 * U ** 1.6 + .18 * np.abs(W) ** 3 - .18 * (1 - f), 0, 1)[..., None]), r0=mix(.01, .10, f), cup=mix(1.6, .7, o), ripple=.45 * o * f, rn=1.7, seed=i * 1.7, tip=.5 * o)
    for i in range(5): petal(p, i * 1.2566, .62, lambda u: .10 * (1 - u) ** .7 + .004, lambda u: mix(.15, 1.75, t) + .5 * u, lambda U, W: mix(col(.10, .26, .08), col(.30, .5, .16), U[..., None]), r0=.05, z0=-.06, cup=.4)
    return p, .42
def glory(t):
    p = Pot(); a = np.linspace(0, 2 * pi, 121); u = np.linspace(0, 1, 60); U, A = np.meshgrid(u, a, indexing='ij'); o = ss(.12, 1, t); fold = np.cos(A * 5); fl = ss(.34, 1, U); R = .055 + .05 * U + fl * mix(.05, .92, o) * (1 + .055 * fold * ss(.75, 1, U) * o) - (1 - o) * .06 * fl * (1 - fold) ; Z = U * mix(1.25, .46, o) - .16 * o * fl ** 3 + .035 * fold * fl * o; tw = (1 - o) * 2.6 * U ** 1.5; P = np.stack([R * np.cos(A + tw), R * np.sin(A + tw), Z - .3], -1)
    blue, vio, wh = col(.03, .10, .86), col(.20, .10, .80), col(.96, .93, .80); ray = np.exp(-((np.abs(((A * 5 / (2 * pi) + .5) % 1) - .5)) * 5.4) ** 2) * ss(.36, .8, U); c = mix(blue, vio, (.5 * ss(.75, 1, U))[..., None]); c = mix(c, col(.50, .42, 1.), (ray * .75)[..., None]); c = mix(c, wh, (1 - ss(.30, .56, U))[..., None]); p.grid(P, c, (1 - ss(.22, .52, U)) * .9, shut=True, bump=.006 * np.sin(A * 40) * fl + .012 * ray)
    for i in range(5): f = i * 1.2566; p.tube([[.025 * np.cos(f), .025 * np.sin(f), -.25], [.03 * np.cos(f), .03 * np.sin(f), .10]], .012, col(1, .96, .82), .5); p.ball([.03 * np.cos(f), .03 * np.sin(f), .12], .022, col(1, .92, .66), .5)
    return p, .46
def lobes(p, t, L, wide, tube, c0, c1, cth, lines=0., tw=.55, back=.10):
    """a trumpet with five round lobes that lie over each other"""
    a = np.linspace(0, 2 * pi, 61); u = np.linspace(0, 1, 40); U, A = np.meshgrid(u, a, indexing='ij'); o = ss(.10, 1, t); R = mix(.05, .10, U) + ss(.2, 1, U) * mix(.02, .20, o); Z = (U - 1) * tube; p.grid(np.stack([R * np.cos(A), R * np.sin(A), Z], -1), mix(c0, cth, (1 - ss(.35, 1., U) * .8)[..., None]), .5 * (1 - U) + .25, shut=True)
    for i in range(5): petal(p, i * 1.2566 + (1 - o) * 1.0, L, egg(mix(wide * .55, wide, o), .60, .45, .46), lambda u: mix(.02, .95, o) + mix(.05, .62 + back, o) * ss(0, .5, u) + .30 * o * ss(.7, 1, u), lambda U, W, i=i: mix(mix(cth, c0, ss(0, .26, U)[..., None]), c1, (.75 * ss(.35, 1, U) + .15 * W * W)[..., None]) * (1 - lines * np.exp(-((np.abs(np.sin(W * 9)) * 3.2) ** 2)) * (1 - ss(.10, .55, U)))[..., None], r0=mix(.05, .27, o), cup=mix(1.5, .25, o), twist=tw * o + (1 - o) * 1.2, ripple=.35 * o, rn=1.4, seed=i, glow=lambda U, W: .5 * (1 - ss(0, .3, U)))
def gold(t):
    p = Pot(); lobes(p, t, .78, .50, .62, col(1., .60, .02), col(1., .86, .14), col(.95, .30, .01), lines=.35); return p, .44
def fire(t):
    b = Pot(); lobes(b, t, .50, .34, 1.15, col(1., .13, .010), col(1., .32, .03), col(1., .55, .06), lines=.25, back=.35); o = ss(.1, 1, t)
    for i in range(4): f = i * 1.57 + .5; b.tube([[.04 * np.cos(f), .04 * np.sin(f), -.4], [.05 * np.cos(f), .05 * np.sin(f), .02 + .05 * o]], .014, col(1, .85, .5), .4)
    a = np.linspace(0, 2 * pi, 31); u = np.linspace(0, 1, 12); U, A = np.meshgrid(u, a, indexing='ij'); b.grid(np.stack([(.06 + .05 * U) * np.cos(A), (.06 + .05 * U) * np.sin(A), -1.22 + .32 * U], -1), mix(col(.42, .20, .05), col(.75, .22, .05), U[..., None]), shut=True); p = Pot()
    for k, (th, ph, at) in enumerate([(.95, .5, (.10, .30, 0)), (.80, 2.55, (-.24, .06, -.2)), (.88, 4.75, (.22, -.34, -.35))]): p.add((b if k == 0 else fire_(max(0, t - .12 * k))).turned(Rz(ph) @ Ry(th), at, .78))
    return p, .46
def fire_(t):
    b = Pot(); lobes(b, t, .50, .34, 1.15, col(1., .13, .010), col(1., .32, .03), col(1., .55, .06), lines=.25, back=.35); return b
def jasmine(t):
    p = Pot()
    def one(o, seed):
        b = Pot(); a = np.linspace(0, 2 * pi, 25); u = np.linspace(0, 1, 16); U, A = np.meshgrid(u, a, indexing='ij'); b.grid(np.stack([(.035 + .03 * U) * np.cos(A), (.035 + .03 * U) * np.sin(A), (U - 1) * .8], -1), mix(col(.80, .45, .52), col(1, .97, .92), U[..., None]), shut=True); n = 6
        for i in range(n): petal(b, i * 2 * pi / n + seed + (1 - o) * .9, .78, lambda u: .175 * np.sin(pi * np.clip(u * .93 + .07, 0, 1) ** .62) ** .8 + .004, lambda u: mix(.03, 1.18, o) + mix(.04, .42, o) * ss(0, .6, u), lambda U, W: mix(col(1., .93, .74), col(.94, .96, 1.), ss(0, .30, U)[..., None]), r0=.05, cup=mix(1.4, .5, o), twist=.38 * o + (1 - o) * 1.3, ripple=.2 * o, seed=i, glow=lambda U, W: .55 * (1 - ss(0, .28, U)))
        b.ball([0, 0, .02], .035, col(1, .86, .35), .6); return b
    for k, (at, th, ph, z, d) in enumerate([((.02, .20, .16), .30, 1.5, .78, 0), ((-.40, -.18, 0), .55, 3.4, .66, .14), ((.42, -.20, -.05), .55, 5.8, .66, .22), ((.02, -.56, -.2), .65, 4.7, .54, .34)]): p.add(one(ss(.08 + d, .8 + d * .6, t), k * .7).turned(Rz(ph) @ Ry(th) @ Rz(-ph), at, z))
    return p, .46
def passion(t):
    p = Pot(); o = ss(.05, .85, t)
    for i in range(10): out = i % 2; petal(p, i * .62832, .92 - .05 * out, egg(.225 - .02 * out, .52, .5, .5), lambda u: mix(.02, 1.36, o) + mix(.02, .22, o) * u - .35 * o * ss(.6, 1, u), lambda U, W: mix(mix(col(.52, .86, .20), col(.86, 1., .62), ss(.05, .5, U)[..., None]), col(.62, .92, .30), (.5 * W ** 4 + .4 * ss(.75, 1, U))[..., None]), r0=.07, z0=-.02 * out, cup=mix(1.5, .5, o), ripple=.2 * o, seed=i, glow=lambda U, W: .10 * np.ones_like(U))
    c = ss(.35, 1, t)
    if c > .01:
        for ring, (n, L, z, r) in enumerate([(84, .66, .035, .010), (62, .42, .06, .010)]):
            for i in range(n):
                a = i * 2 * pi / n + ring * .05; q = np.linspace(0, 1, 12); wob = .05 * np.sin(i * 7.3 + q * 5) * q; rr = .13 + L * c * q; P = np.stack([rr * np.cos(a + wob), rr * np.sin(a + wob), z + .10 * np.sin(q * pi * .8) * (1 + .3 * ring) + (1 - c) * q * .5], -1); band = q[:, None]; cc = np.where(band < .30, col(.24, .02, .42), np.where(band < .48, col(.98, .97, 1.), np.where(band < .60, col(.55, .18, .85), col(.30, .22, 1.)))); p.tube(P, mix(r, r * .55, q), cc, .15 + .25 * (q > .6), m=5)
    p.tube([[0, 0, -.05], [0, 0, .30 * o + .02]], .045, col(.72, .92, .42), .1); p.ball([0, 0, .30 * o + .04], .075, col(.74, .95, .40), .1)
    for i in range(5): a = i * 1.2566 + .3; q = np.linspace(0, 1, 8)[:, None]; e = np.array([np.cos(a), np.sin(a), 0]); p.tube(np.array([0, 0, .24 * o]) + e * q * .24 * o + np.array([0, 0, 1]) * (.03 * np.sin(q * pi)), .018, col(.70, .92, .40), .1); b = np.array([0, 0, .25 * o]) + e * .25 * o; d = np.array([-np.sin(a), np.cos(a), 0]); p.tube([b - d * .085 * o, b + d * .085 * o], .032, col(1, .82, .20), .35)
    for i in range(3): a = i * 2.0944 + .8; e = np.array([np.cos(a), np.sin(a), 0]); q = np.linspace(0, 1, 8)[:, None]; p.tube(np.array([0, 0, .32 * o]) + e * q * .17 * o + np.array([0, 0, .10 * o]) * np.sin(q * pi * .6), .015, col(.60, .10, .55), .1); p.ball(np.array([0, 0, .41 * o]) + e * .18 * o, .036, col(.50, .05, .48), .1)
    return p, .46
def bramble(t):
    p = Pot(); o = ss(.05, 1, t)
    for i in range(5): petal(p, i * 1.2566, .74, egg(.36, .62, .20, .5), lambda u: mix(.05, 1.30, o) + mix(.05, .25, o) * u, lambda U, W: mix(col(.92, .80, .84), col(1, .98, .96), ss(.1, .7, U)[..., None]), r0=.05, cup=mix(1.4, .45, o), ripple=.5 * o, rn=1.6, seed=i * 2.1)
    for i in range(34): a = i * 2.39996; r = .10 + .16 * np.sqrt(i / 34) * o; e = np.array([np.cos(a) * r, np.sin(a) * r, .10 + .12 * o - .10 * r]); p.tube([[e[0] * .4, e[1] * .4, 0], e], .007, col(.86, .95, .70), .1, m=5); p.ball(e, .018, col(.98, .80, .35), .2)
    p.ball([0, 0, .06], .085, col(.60, .78, .30)); return p, .44
def raceme(p, t, one, n, long, wide, sway=.05):
    """many small ones hanging from one thread, open at the top first"""
    q = np.linspace(0, 1, 20); g = ss(0, .5, t); p.tube(np.stack([sway * np.sin(q * 3), -1.04 + q * (long + .2) * mix(.35, 1, g), 0 * q], -1), mix(.022, .008, q), col(.40, .55, .30))
    for i in range(n): f = (i + .5) / n; y = -.80 + f * long * mix(.35, 1, g) * .98; a = i * 2.39996; r = wide(f) * mix(.45, 1, g); o = np.clip((t * 1.9 - .25) - f * .85, 0, 1); one(p, np.array([sway * np.sin(f * 3) + np.cos(a) * r, y + .06, np.sin(a) * r * .9]), a, o, mix(1.0, .42, f ** 1.3) * mix(.55, 1, g), f)
def wisteria(t):
    p = Pot(); lil, dark, wh = col(.60, .34, 1.), col(.30, .09, .78), col(.94, .88, .98)
    def one(p, at, a, o, k, f):
        b = Pot()
        # a pea flower: a standard that folds up, two wings, and a keel between them
        petal(b, pi / 2 * 0, .34, egg(.21, .55, .35, .5), lambda u: mix(.1, 1.45, o) + .3 * o * u, lambda U, W: mix(mix(wh, col(.95, .85, .45), (1 - ss(.10, .35, U))[..., None]), lil, ss(.22, .62, U)[..., None]), r0=.01, cup=mix(1.6, .3, o), m=10, k=9, glow=lambda U, W: .35 * (1 - ss(.1, .5, U)))
        for s in (-1, 1): petal(b, pi + s * mix(.10, .42, o), .30, egg(.10, .55, .3, .5), lambda u: mix(.1, .75, o) + .2 * u, lambda U, W: mix(lil, dark, (.35 + .65 * U)[..., None]), r0=.01, z0=.02, cup=1.2, m=9, k=7)
        petal(b, pi, .27, egg(.055, .5, .4, .5), lambda u: mix(.1, .52, o) + .1 * u, lambda U, W: dark * np.ones(U.shape + (3,)), r0=.0, z0=.03, cup=1.5, m=8, k=5); out = np.arctan2(at[2], at[0]); p.add(b.turned(Ry(pi / 2 - out) @ Rx(.15) @ Rz(-pi / 2 - pi), at, k * .92))
    raceme(p, t, one, 58, 1.72, lambda f: .37 * (1 - f) ** .62 * (.55 + .45 * min(1, f * 6)) + .01); return p, .46
def jade(t):
    p = Pot(); te, li, dk = col(.02, .72, .60), col(.30, 1., .82), col(.01, .36, .42)
    def one(p, at, a, o, k, f):
        # a claw: thick at the stalk, bent up to a point
        q = np.linspace(0, 1, 16); an = mix(-1.35, -.55, o) + q * mix(1.1, 2.5, o); L = .46; x = np.concatenate([[0], np.cumsum(np.cos(an[1:]) * L / 15)]); y = np.concatenate([[0], np.cumsum(-np.sin(an[1:]) * L / 15)]); w = .072 * np.sin(pi * np.clip(q * .90 + .10, 0, 1)) ** .75 + .004; out = np.array([np.cos(a), 0, np.sin(a)]); P = np.asarray(at) + (out[None] * x[:, None] + np.array([0, 1., 0])[None] * y[:, None]) * k; p.tube(P, w * k, mix(mix(dk, te, ss(0, .3, q)[:, None]), li, ss(.45, 1, q)[:, None]), .10 + .30 * ss(.5, 1, q), m=10)
        petal_at = np.asarray(at) + out * .03 * k; p.ball(petal_at, .055 * k, col(.28, .22, .40), sq=(1, .8, 1))
    raceme(p, t, one, 36, 1.62, lambda f: .10 * (1 - f) ** .5 + .03, .03); return p, .46

# ---- the leaves. Their color is mixed later, so here red says how light, green where the veins are, blue how thin
def blade(p, L, wide, at=(0, 0, 0), turn=0., veins=7, lean=.62, teeth=0., nt=14, fold=.28, bow=.35, heart=0., tilt=0., droop=0., deep=None):
    m, k = 64, 41; u = np.linspace(0, 1, m); v = np.linspace(-1, 1, k); U, W = np.meshgrid(u, v, indexing='ij'); w = wide(u)
    if teeth: w = w * (1 + teeth * (((u * nt) % 1) - .5))
    X = W * w[:, None]; Y = U * L - heart * (np.abs(W) ** 1.4) * (1 - U) ** 3 * L; Z = -fold * np.abs(X) * -1 + bow * L * (U - U * U) * .9 - droop * U * U * L; s = (U * 1.0 - lean * np.abs(W) * w[:, None] / max(w.max(), 1e-6) * .42) * veins; near = np.abs((s + .5) % 1 - .5) / veins * L; vein = np.exp(-(near / .0125) ** 2) * (1 - .55 * np.abs(W)) * (U > .02); mid = np.exp(-(X / (.020 * mix(1.2, .4, U))) ** 2); fine = .5 + .5 * np.sin(s * 2 * pi * 5) * np.sin(np.abs(W) * 34); q = np.clip(vein * .8 + mid, 0, 1); lum = .62 + .14 * U - .10 * q + .05 * fine + .12 * np.abs(W) ** 6; puff = .012 * np.cos((s % 1 - .5) * 2 * pi) * -1 * (1 - np.abs(W) ** 4) + .010 * q
    P = np.stack([X, -Y, Z], -1); M = Rz(turn) @ Rx(tilt); p.grid(P @ M.T + np.asarray(at, float), np.stack([lum, q, .4 + .6 * (1 - q)], -1), bump=puff)
def stalk(p, pts, r=.016): p.tube(pts, r, col(.55, 1., .3))
lance = lambda w, a=.72: (lambda u: w * np.sin(pi * np.clip(u, 0, 1) ** a) ** .9 + .001)
def pinnate(n, L, w, long, veins=6, teeth=0., curve=0.):
    p = Pot(); y0 = .95; q = np.linspace(0, 1, 12); stalk(p, np.stack([curve * np.sin(q * 2.2), y0 - q * long, .02 + 0 * q], -1), .014)
    for i in range(n): f = (i + 1.2) / (n + .9); y = y0 - f * long; x = curve * np.sin(f * 2.2); k = 1 - .45 * abs(f - .45); [blade(p, L * k, lance(w * k), (x + s * .012, y, 0), s * mix(1.25, .62, f), veins, teeth=teeth, tilt=-.10, fold=.35) for s in (-1, 1)]
    blade(p, L, lance(w), (curve * np.sin(2.2), y0 - long + .02, .01), curve * .4, veins, teeth=teeth); return p, .47
def l_rose(v): return pinnate(2, .72, .23, .98 + .1 * v, 7, .22, .10 * (1 - 2 * v))
def l_glory(v): p = Pot(); stalk(p, [[0, 1, 0], [.02, .55, .02]], .018); blade(p, 1.42, lambda u: .70 * np.sin(pi * np.clip(u * .86 + .14, 0, 1) ** .60) ** .80, (0, .42, 0), .06 - .12 * v, 6, lean=1.0, heart=.26, fold=.16, bow=.25); return p, .45
def l_gold(v): p = Pot(); stalk(p, [[0, 1, 0], [0, .75, .02]], .02); blade(p, 1.62, lance(.30 + .04 * v, .66), (0, .78, 0), .10 - .2 * v, 11, lean=.8, fold=.30, bow=.45); return p, .47
def l_jade(v):
    p = Pot(); stalk(p, [[0, 1, 0], [0, .35, .02]], .018)
    for s, t, L in ((-1, 1.02, .92), (1, 1.02, .92), (0, 0, 1.18)): blade(p, L, lance(.27, .74), (s * .02, .42 if s else .30, 0 if s else .02), s * t + .05 * v, 8, lean=.7, fold=.22, bow=.35)
    return p, .47
def l_wist(v): return pinnate(5, .50, .115, 1.42, 6, 0, .14 * (1 - 2 * v))
def l_fire(v): return pinnate(3, .60, .165, 1.16, 6, .30, .10 * (1 - 2 * v))
def l_jasm(v): return pinnate(3, .50, .125, 1.12, 5, 0, -.12 * (1 - 2 * v))
def l_pass(v):
    p = Pot(); stalk(p, [[0, 1, 0], [0, .42, .02]], .018)
    for i, (t, L) in enumerate(((-1.75, .62), (1.75, .62), (-.92, 1.02), (.92, 1.02), (0, 1.26))): blade(p, L, lance(.20, .80), (0, .44, .004 * i), t + .06 * v, 8, lean=.6, fold=.16, bow=.25)
    return p, .47
def l_bram(v):
    p = Pot(); stalk(p, [[0, 1, 0], [0, .30, .02]], .018)
    for s, t, L in ((-1, 1.12, .88), (1, 1.12, .88), (0, 0, 1.12)): blade(p, L, lance(.36, .66), (s * .02, .42 if s else .30, 0 if s else .02), s * t + .08 * v, 8, lean=.8, teeth=.26, nt=12, fold=.26, bow=.3)
    return p, .47
ROWS = [('rose', rose, l_rose, .32), ('glory', glory, l_glory, .55), ('gold', gold, l_gold, .50), ('jade', jade, l_jade, 0), ('wisteria', wisteria, l_wist, 0), ('fire', fire, l_fire, 0), ('jasmine', jasmine, l_jasm, .10), ('passion', passion, l_pass, .42), ('bramble', bramble, l_bram, .40)]

def tile(pot, scale):
    O = pot.shot(scale); a = O[..., 6]; sky = O[..., 7]; c = O[..., :3] * (.38 + .62 * sky ** 1.25)[..., None]; g = O[..., 8]; F = np.dstack([c * a[..., None], O[..., 3:6] * a[..., None], a, g * a]); F = F.reshape(TILE, SS, TILE, SS, 8).mean((1, 3)); A = F[..., 6]; w = np.maximum(A, 1e-4)[..., None]; C_ = F[..., :3] / w; n = F[..., 3:6] / w
    # past the edge of a thing its color goes on, so that nothing dark creeps in
    m = A > .02
    for _ in range(8):
        k = np.zeros_like(A); s1 = np.zeros_like(C_); s2 = np.zeros_like(n)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): mm = np.roll(m, (dy, dx), (0, 1)); k += mm; s1 += np.roll(C_, (dy, dx), (0, 1)) * mm[..., None]; s2 += np.roll(n, (dy, dx), (0, 1)) * mm[..., None]
        f = (~m) & (k > 0); C_[f] = s1[f] / k[f][..., None]; n[f] = s2[f] / k[f][..., None]; m = m | f
    C_[~m] = 0; n[~m] = (0, 0, 1); return C_, n, A, F[..., 7] / w[..., 0]
if __name__ == '__main__':
    COLS = N + 2; Hh = len(ROWS); A = np.zeros((Hh * TILE, COLS * TILE, 3)); B = np.zeros((Hh * TILE, COLS * TILE, 3)); B[..., :2] = .5
    for r, (name, fl, lf, lean) in enumerate(ROWS):
        if ONLY and name not in ONLY: continue
        for i in range(COLS):
            if i < N: pot, k = fl(i / (N - 1)); pot = pot.turned(Rx(-lean) if lean else np.eye(3)); C_, n, a, g = tile(pot, k); lum = srgb(C_)
            else: pot, k = lf(i - N); C_, n, a, g = tile(pot, k); lum = np.clip(C_, 0, 1)
            y, x = r * TILE, i * TILE; A[y:y + TILE, x:x + TILE] = lum; B[y:y + TILE, x:x + TILE, 0] = np.clip(n[..., 0] * .5 + .5, 0, 1); B[y:y + TILE, x:x + TILE, 1] = np.clip(n[..., 1] * .5 + .5, 0, 1); B[y:y + TILE, x:x + TILE, 2] = a
        print(name, flush=True)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im(A).save(os.path.join(OUT, 'flower-c.png')); im(B).save(os.path.join(OUT, 'flower-n.png'))
    # to look at: lit from the upper left, on near black
    nx, ny, a = B[..., 0] * 2 - 1, B[..., 1] * 2 - 1, B[..., 2:3]; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, .05, 1)); d = np.clip(nx * -.45 + ny * -.62 + nz * .64, 0, 1)[..., None]; cc = np.where(A <= .04045, A / 12.92, ((A + .055) / 1.055) ** 2.4); leaf = np.zeros(A.shape[:2], bool); leaf[:, N * TILE:] = True; cc[leaf] = (A[leaf][:, :1] * np.array([.10, .34, .14]) + A[leaf][:, 1:2] * np.array([.10, .22, .06])); im(srgb((cc * (.30 + .95 * d)) * a + .012 * (1 - a))).save(os.path.join(OUT, 'sheet.png'))
