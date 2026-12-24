"""The figures of the sky as clouds of stardust that hang on bones. Usage: python3 figures.py hunter|bull|lion|swan|eagle SRC OUT
Every grain knows where it lies at rest, which way the skin faces there, and which bones carry it; the bones are moved in the browser (stars/wake.js).
SRC holds: mh/ (MakeHuman's core assets, CC0: github.com/makehumancommunity/makehuman) and oosawak_cc0-monsters/ (CC0 animals from OpenGameArt: github.com/oosawak/cc0-monsters)."""
import sys, json, os, numpy as np
R = np.random.default_rng(11)
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def rot(axis, a): x, y, z = axis / np.linalg.norm(axis); c, s, k = np.cos(a), np.sin(a), 1 - np.cos(a); return np.array([[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]])

class Dust:
    """what a figure is made of: P where, N which way it faces, B and W four bones and how much each counts, K what kind of thing, L how bright"""
    def __init__(self, bones): self.bones = bones; self.id = {b[0]: i for i, b in enumerate(bones)}; self.parts = []
    def add(self, P, N, B, W, kind, light):
        n = len(P); P, N = np.asarray(P, float), unit(np.asarray(N, float)); B = np.broadcast_to(np.asarray(B, int), (n, 4)) if np.ndim(B) < 2 else np.asarray(B, int); W = np.broadcast_to(np.asarray(W, float), (n, 4)) if np.ndim(W) < 2 else np.asarray(W, float); self.parts.append((P, N, B, W / np.maximum(W.sum(1, keepdims=True), 1e-9), np.full(n, kind), np.broadcast_to(np.asarray(light, float), (n,))))
    def on(self, bone, P, N, kind, light): self.add(P, N, [self.id[bone], 0, 0, 0], [1, 0, 0, 0], kind, light)
    def save(self, name, out, extra=None):
        P, N, B, W, K, L = [np.concatenate([p[i] for p in self.parts]) for i in range(6)]; o = R.permutation(len(P)); P, N, B, W, K, L = P[o], N[o], B[o], W[o], K[o], L[o]; lo, hi = P.min(0), P.max(0); q = np.round((P - lo) / (hi - lo) * 65535).astype(np.uint16); w = np.round(W * 255).astype(int); w[:, 0] += 255 - w.sum(1)
        n = len(P); data = np.zeros((n, 20), np.uint8); data[:, 0:6] = q.astype('<u2').view(np.uint8).reshape(n, 6); data[:, 6:9] = np.round(N * 127).astype(np.int8).view(np.uint8); data[:, 9] = K; data[:, 10:14] = B; data[:, 14:18] = np.clip(w, 0, 255); data[:, 18] = np.clip(np.round(L * 128), 0, 255); data[:, 19] = R.integers(0, 256, n)
        os.makedirs(out, exist_ok=True); data.T.tofile(f'{out}/{name}.bin'); json.dump({'n': n, 'area': spread(P), 'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist(), 'bones': [[b[0], self.id.get(b[1], -1), *[round(float(v), 4) for v in b[2]], *[round(float(v), 4) for v in b[3]]] for b in self.bones], **(extra or {})}, open(f'{out}/{name}.json', 'w'), separators=(',', ':')); print(name, n, 'grains', len(self.bones), 'bones', os.path.getsize(f'{out}/{name}.bin') // 1024, 'KB', 'size', (hi - lo).round(2))

def spread(P, g=.006):
    """the area of its outline, seen from the front"""
    from scipy.ndimage import binary_closing
    H = np.histogram2d(P[:, 0], P[:, 1], bins=[np.arange(P[:, i].min() - .05, P[:, i].max() + .05, g) for i in (0, 1)])[0]; return round(float(binary_closing(H > 0, iterations=3).sum() * g * g), 4)
def normals(V, T): n = np.zeros_like(V); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(n, T[:, i], f) for i in range(3)]; return unit(n)
def scatter(V, T, N, extra=None, sharp=1.0):
    """n grains on a skin, closer together where it bends. Gives the triangle of each and its place in it"""
    n = normals(V, T); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; A = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; bend = 1 - np.minimum(np.minimum((n[T[:, 0]] * n[T[:, 1]]).sum(1), (n[T[:, 1]] * n[T[:, 2]]).sum(1)), (n[T[:, 0]] * n[T[:, 2]]).sum(1)); w = A * (1 + sharp * 9 * np.clip(bend, 0, .5)); w = w if extra is None else w * extra; i = R.choice(len(T), N, p=w / w.sum()); u, v = R.random(N), R.random(N); s = np.sqrt(u); return i, np.stack([1 - s, s * (1 - v), s * v], 1), n
def ridge(V, T, size):
    """how much each corner stands out from its neighbours: above one on a ridge, below it in a hollow"""
    n = normals(V, T); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); d = V[E[:, 1]] - V[E[:, 0]]; l = np.maximum(np.linalg.norm(d, axis=1), 1e-9); c = np.zeros(len(V)); k = np.zeros(len(V)); np.add.at(c, E[:, 0], -(n[E[:, 0]] * d).sum(1) / l ** 2); np.add.at(k, E[:, 0], 1); c /= np.maximum(k, 1)
    for _ in range(3): a = np.zeros(len(V)); np.add.at(a, E[:, 0], c[E[:, 1]]); c = .4 * c + .6 * a / np.maximum(k, 1)
    return np.clip(1 + c * size, .40, 2.1)
def pick(X, T, i, w): return (X[T[i]] * w[..., None]).sum(1)
def four(W): i = np.argsort(-W, 1)[:, :4]; return i, np.take_along_axis(W, i, 1)

# ---- the Hunter
def hunter(src, out):
    root = f'{src}/mh/makehuman/data'; V, F, g = [], [], ''
    for l in open(f'{root}/3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g = l[2:].strip()
        elif l.startswith('f ') and g == 'body': q = [int(x.split('/')[0]) - 1 for x in l.split()[1:]]; F += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
    V = np.array(V); T = np.array(F); mac = f'{root}/targets/macrodetails'
    for f, k in [('caucasian-male-young', 1), ('universal-male-young-maxmuscle-averageweight', .92), ('height/male-young-maxmuscle-averageweight-maxheight', .35), ('proportions/male-young-maxmuscle-averageweight-idealproportions', .8)]:
        for l in open(f'{mac}/{f}.target'):
            q = l.split()
            if len(q) == 4 and q[0] != '#': V[int(q[0])] += k * np.array([float(x) for x in q[1:]])
    S = json.load(open(f'{root}/rigs/default.mhskel')); J = {k: V[v].mean(0) for k, v in S['joints'].items()}; BN = list(S['bones']); at = {b: J[S['bones'][b]['head']] for b in BN}; end = {b: J[S['bones'][b]['tail']] for b in BN}; par = {b: S['bones'][b]['parent'] for b in BN}; W = np.zeros((len(V), len(BN)))
    for b, L in json.load(open(f'{root}/rigs/default_weights.mhw'))['weights'].items():
        for i, w in L: W[i, BN.index(b)] = w
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    # his fingers: the left hand holds the bow, three of the right ones hold the string
    M = {}
    def world(b):
        if b in M: return M[b]
        A = np.eye(4) if par[b] is None else world(par[b]); m = np.eye(4); s = b[-1]
        if b.startswith('finger'):
            f, k = int(b[6]), int(b[8]); across = unit(at['finger5-1.' + s] - at['finger2-1.' + s]); along = unit(end[b] - at[b]); palm = unit(np.cross(across, along)) * (1 if s == 'L' else -1); a = ({1: [25, 30, 30], 2: [58, 72, 45], 3: [62, 76, 48], 4: [66, 80, 50], 5: [70, 84, 50]} if s == 'L' else {1: [10, 25, 30], 2: [22, 86, 52], 3: [20, 88, 54], 4: [22, 88, 54], 5: [60, 90, 60]})[f][k - 1]; ax = across if f > 1 else unit(across * .3 + along * .1 + palm * .9); m[:3, :3] = rot(ax, np.radians(a) * (-1 if s == 'L' else 1) * (1 if f > 1 else -.6)); m[:3, 3] = at[b] - m[:3, :3] @ at[b]
        M[b] = A @ m; return M[b]
    H = np.concatenate([V, np.ones((len(V), 1))], 1); V = sum(W[:, i:i + 1] * (H @ world(b).T)[:, :3] for i, b in enumerate(BN) if W[:, i].any()) + V * (W.sum(1, keepdims=True) < .5)
    # fewer bones, and him one unit tall with his feet at zero
    used = np.unique(T); lo = V[used].min(0); k = 1 / (V[used, 1].max() - lo[1]); mv = lambda p: (np.asarray(p) - [0, lo[1], 0]) * k; V = mv(V); side = lambda b: b[-1]
    def to(b):
        s = b[-1]
        for a, c in [('spine05', 'spine'), ('spine04', 'spine'), ('spine', 'chest'), ('breast', 'chest'), ('neck', 'neck'), ('clavicle', 'clav' + s), ('shoulder', 'clav' + s), ('upperarm', 'arm' + s), ('lowerarm', 'fore' + s), ('wrist', 'hand' + s), ('metacarpal', 'hand' + s), ('finger', 'hand' + s), ('upperleg', 'leg' + s), ('lowerleg', 'shin' + s), ('foot', 'foot' + s), ('toe', 'foot' + s), ('pelvis', 'root'), ('root', 'root')]:
            if b.startswith(a): return c
        return 'head'
    h, e = {b: mv(at[b]) for b in BN}, {b: mv(end[b]) for b in BN}; bones = [['root', None, h['spine05'], e['spine05']], ['spine', 'root', h['spine05'], h['spine03']], ['chest', 'spine', h['spine03'], h['neck01']], ['neck', 'chest', h['neck01'], h['head']], ['head', 'neck', h['head'], e['head']]]
    for s in 'LR': bones += [['clav' + s, 'chest', h['clavicle.' + s], h['upperarm01.' + s]], ['arm' + s, 'clav' + s, h['upperarm01.' + s], h['lowerarm01.' + s]], ['fore' + s, 'arm' + s, h['lowerarm01.' + s], h['wrist.' + s]], ['hand' + s, 'fore' + s, h['wrist.' + s], h['finger3-1.' + s]], ['leg' + s, 'root', h['upperleg01.' + s], h['lowerleg01.' + s]], ['shin' + s, 'leg' + s, h['lowerleg01.' + s], h['foot.' + s]], ['foot' + s, 'shin' + s, h['foot.' + s], e['foot.' + s]]]
    D = Dust(bones); w = np.zeros((len(V), len(bones)))
    for i, b in enumerate(BN): w[:, D.id[to(b)]] += W[:, i]
    # skin. More of it on his face and hands
    c = V[T].mean(1); hy = h['head'][1]; hand = np.minimum(np.linalg.norm(c - h['finger3-1.L'], axis=1), np.linalg.norm(c - h['finger3-1.R'], axis=1)); kilt = (c[:, 1] > h['upperleg01.L'][1] - .13) & (c[:, 1] < h['spine05'][1] + .03) & (np.abs(c[:, 0]) < .14); inside = (c[:, 1] > hy - .02) & (c[:, 2] < c[c[:, 1] > hy][:, 2].max() - .03) & (np.abs(c[:, 0]) < .022) & (c[:, 1] < hy + .05); f = 1 + 1.6 * ((c[:, 1] > hy) & (c[:, 2] > 0)) + .8 * (hand < .05); f = f * np.where(kilt, .05, 1) * np.where(inside, 0, 1); i, u, n = scatter(V, T, 13500, f, 1.3); P = pick(V, T, i, u); N = unit(pick(n, T, i, u)); B4, W4 = four(pick(w, T, i, u)); D.add(P, N, B4, W4, 0, (.75 + .4 * R.random(len(P))) * (ridge(V, T, .022)[T[i]] * u).sum(1))
    for b in ('eye.L', 'eye.R'): q = unit(R.normal(size=(34, 3))); D.on('head', h[b] + np.array([0, 0, .0105]) + q * np.array([.0052, .0026, .0012]), np.tile([0, 0, 1.], (34, 1)), 3, 1.5)
    # hair and a short beard: curls that stand off the skin
    top = h['head'][1]; ey = (h['eye.L'] + h['eye.R']) / 2; q = V[used]; q = q[q[:, 1] > ey[1]]; cz, front = (q[:, 2].min() + q[:, 2].max()) / 2, q[:, 2].max(); line = lambda p: ey[1] + .034 - .050 * smooth(.0, 1, (front - .012 - p[:, 2]) / (front - cz)) - .055 * smooth(cz + .006, cz - .03, p[:, 2]); hairy = lambda p: p[:, 1] > line(p); jaw = lambda p: (p[:, 1] < ey[1] - .040) & (p[:, 1] > ey[1] - .092) & (p[:, 2] > cz + .004) & (np.abs(p[:, 0]) < .042) & ((np.abs(p[:, 0]) > .016) | (p[:, 1] < ey[1] - .056))
    for test, m, far in [(hairy, 2300, .018), (jaw, 620, .009)]: ok = (c[:, 1] > ey[1] - .10) & test(c); i, u, _ = scatter(V, T, m, ok.astype(float) + 1e-12, 0); P = pick(V, T, i, u); N = unit(pick(n, T, i, u)); q = P * 105; curl = np.stack([np.sin(q[:, 1] * 1.7 + q[:, 2]), np.sin(q[:, 0] * 1.5 + q[:, 2] * 1.3), np.sin(q[:, 0] + q[:, 1] * 1.4)], 1); D.on('head', P + N * (far * (.30 + .70 * R.random((m, 1)) ** .7)) + curl * .0040, unit(N + curl * .45), 1, .55 + .5 * R.random(m))
    # a short kilt with folds, held by a belt; its hem goes with his legs
    hip = h['upperleg01.L'][1]; wy = h['spine05'][1] + .012; ring = V[used][np.abs(V[used, 1] - wy) < .012]; ring = ring[np.abs(ring[:, 0]) < .14]; rx, rz, z0 = np.abs(ring[:, 0]).max() + .004, (ring[:, 2].max() - ring[:, 2].min()) / 2 + .004, (ring[:, 2].max() + ring[:, 2].min()) / 2; m = 3400; t = R.random(m) ** .85; a = R.random(m) * 2 * np.pi; fold = .010 * t * np.sin(a * 13) + .005 * t * np.sin(a * 29 + 1); gx, gz = rx + .040 * t ** .8 + fold, rz + .050 * t ** .8 + fold; P = np.stack([np.cos(a) * gx, wy - t * (.170 + .012 * np.sin(a * 13)), z0 + np.sin(a) * gz], 1); N = np.stack([np.cos(a) + .5 * np.cos(a * 13) * np.sin(a) * -1, np.full(m, .15), np.sin(a) + .5 * np.cos(a * 13) * np.cos(a)], 1); sideL = smooth(-.05, .06, P[:, 0]); go = .62 * smooth(.15, 1, t); D.add(P, N, np.tile([D.id['root'], D.id['legL'], D.id['legR'], 0], (m, 1)), np.stack([1 - go, go * sideL, go * (1 - sideL), 0 * go], 1), 2, (.55 + .5 * R.random(m)) * (1 + .5 * (t > .95) + .35 * np.maximum(0, np.sin(a * 13))))
    a = R.random(420) * 2 * np.pi; D.on('root', np.stack([np.cos(a) * (rx + .006), wy + (R.random(420) - .5) * .016, z0 + np.sin(a) * (rz + .006)], 1), np.stack([np.cos(a), 0 * a, np.sin(a)], 1), 3, 1.0 + .5 * R.random(420))
    # the sword at his belt, and a strap over his shoulder with a quiver on his back
    t = R.random(260); q = np.stack([.030 + .020 * t + (R.random(260) - .5) * .008 * (1 - t), wy - .012 - .165 * t, z0 + rz + .030 + .02 * t], 1); D.add(q, np.tile([0, 0, 1.], (260, 1)), [D.id['root'], D.id['legL'], 0, 0], [.75, .25, 0, 0], 3, 1.1 + .4 * R.random(260))
    sh, hp = h['clavicle.R'] * [2.2, 1, 1] + [0, .012, 0], np.array([rx * .8, wy + .05, 0]); t = np.sort(R.random(330)); mid = sh * (1 - t)[:, None] + hp * t[:, None]; from_front = V[used]; z = np.array([from_front[(np.abs(from_front[:, 0] - x) < .02) & (np.abs(from_front[:, 1] - y) < .02)][:, 2].max(initial=.05) for x, y in mid[:, :2]]); q = np.stack([mid[:, 0] + (R.random(330) - .5) * .010, mid[:, 1] + (R.random(330) - .5) * .010, z + .004], 1); D.add(q, np.tile([0, 0, 1.], (330, 1)), [D.id['chest'], D.id['spine'], 0, 0], np.stack([1 - t, t, 0 * t, 0 * t], 1), 3, .8 + .5 * R.random(330))
    up = unit(np.array([-.52, .85, -.05])); o = np.array([-.035, h['spine03'][1] + .02, -.105]); m = 420; t, a = R.random(m), R.random(m) * 6.283; e1, e2 = unit(np.cross(up, [0, 0, 1.])), None; e2 = np.cross(up, e1); q = o + up * (t * .26)[:, None] + (np.cos(a)[:, None] * e1 + np.sin(a)[:, None] * e2) * .026; D.on('chest', q, q - o - up * (t * .26)[:, None], 2, .7 + .4 * R.random(m))
    for j in range(6): a = j * 1.05; m = 60; t = R.random(m); s_ = (R.random(m) - .5); q = o + up * (.26 + .085 * t)[:, None] + (np.cos(a) * e1 + np.sin(a) * e2) * .014 + (e1 * np.cos(a + 1) + e2 * np.sin(a + 1))[None] * (s_ * .020 * smooth(.35, .6, t))[:, None]; D.on('chest', q, np.tile([0, .2, 1.], (m, 1)), 3, 1.0)
    # a cloak that hangs from his shoulders behind him. It blows about by itself
    m = 3000; u, t = R.random(m) * 2 - 1, R.random(m) ** .9; ay = h['clavicle.L'][1] + .012; wd = .115 + .125 * t; P = np.stack([u * wd, ay - t * .50 - .01 * np.cos(u * 9), -.060 - .055 * t - .020 * np.cos(u * 11) * (.3 + t)], 1); D.add(P, np.stack([.5 * np.sin(u * 11), 0 * u, np.cos(u * 3)], 1), [D.id['chest'], D.id['spine'], D.id['root'], 0], np.stack([1 - t * .8, t * .4, t * .4, 0 * t], 1), 4, (.34 + .3 * R.random(m)) * (1 + .9 * (np.abs(u) > .95) + .9 * (t > .96)))
    D.save('hunter', out, {'grip': e['metacarpal2.L'].round(4).tolist() if 'metacarpal2.L' in e else None, 'nock': e['finger3-1.R'].round(4).tolist()})
# ---- birds, feather by feather. The head is up (y), the wings are spread along x and we look at the back (z)
def blade(n, L, w, notch=0.):
    """grains of one feather of length L along y from 0, half as wide as w: the shaft, both edges, the vane. notch: how much narrower the outer part of the front edge is"""
    m1, m2 = int(n * .22), int(n * .34); t = np.concatenate([R.random(m1), R.random(m2) ** .9, R.random(n - m1 - m2)]); e = np.concatenate([np.zeros(m1), np.sign(R.random(m2) - .42) * (.93 + .07 * R.random(m2)), (R.random(n - m1 - m2) * 2 - 1) * .92]); shape = smooth(0, .10, t) * np.sqrt(np.maximum(0, 1 - np.clip((t - .72) / .28, 0, 1) ** 2.2)); front = shape * .62 * (1 - notch * smooth(.42, .60, t)); back = shape * 1.0 * (1 - .35 * notch * smooth(.5, .7, t)); x = np.where(e < 0, e * front, e * back) * w; y = t * L + np.abs(x) * .9 * (e != 0); light = np.concatenate([np.full(m1, 1.15), np.full(m2, 1.55), .30 + .45 * R.random(n - m1 - m2)]); return np.stack([x, np.minimum(y, L * 1.01), 0 * x], 1), light
def wing(D, s, o, k, parent, turn=np.eye(3), prim=(.30, .33, .355, .375, .39, .40, .405, .40, .385, .35), sec=.27, wide=.060, slot=.35, grains=1.0, arm=(.20, .24, .16)):
    """one wing on the shoulder o. s: 1 right, -1 left; k: how large. Bones: hum, ulna, hand, and one for every feather"""
    S = '+' if s > 0 else '-'; f = lambda x, y, z=0.: o + turn @ (np.array([s * x, y, z]) * k); a1, a2, a3 = arm; p0, p1, p2, p3 = (0, 0), (a1, -.07), (a1 + a2, .035), (a1 + a2 + a3, .010); J = [np.array(p) for p in (p0, p1, p2, p3)]; b0 = len(D.bones); D.bones += [['hum' + S, parent, f(*p0), f(*p1)], ['ulna' + S, 'hum' + S, f(*p1), f(*p2)], ['hand' + S, 'ulna' + S, f(*p2), f(*p3)]]; Fe = []; np_ = len(prim)
    for i in range(np_): u = (i + .3) / np_; a = np.radians(np.interp(i, [0, np_ * .45, np_ - 1], [84, 52, 9])); Fe.append((f'p{i}' + S, 'hand' + S, J[2] * (1 - u) + J[3] * u, np.array([np.cos(a), -np.sin(a)]), prim[i], wide * (.88 if i > np_ * .5 else 1), slot * smooth(np_ * .35, np_ * .6, i)))
    ns = 13
    for i in range(ns): u = (i + .5) / ns; a = np.radians(np.interp(u, [0, 1], [86, 97])); Fe.append((f's{i}' + S, 'ulna' + S, J[2] * (1 - u) + J[1] * u, np.array([np.cos(a), -np.sin(a)]), sec * (1.05 - .06 * u), wide * 1.02, 0.))
    for i in range(6): u = (i + .5) / 6; a = np.radians(np.interp(u, [0, 1], [99, 112])); Fe.append((f't{i}' + S, 'hum' + S, J[1] * (1 - u) + J[0] * u, np.array([np.cos(a), -np.sin(a)]), sec * (.97 - .30 * u), wide * 1.05, 0.))
    D.bones += [[n, p, f(*h), f(*(h + d * L))] for n, p, h, d, L, *_ in Fe]; D.id = {b[0]: i for i, b in enumerate(D.bones)}
    for q, (n, p, h, d, L, w, c) in enumerate(Fe): m = int((128 if n[0] == 'p' else 92 if n[0] == 's' else 60) * grains); P, l = blade(m, L, w, c); e = np.array([d[1], -d[0]]); P2 = h[None] + P[:, 1:2] * d[None] + P[:, 0:1] * e[None] * (-1); z = -.004 - .0016 * (q % 3); D.on(n, np.array([f(x, y, z) for x, y in P2]), np.tile(turn @ np.array([.10 * s * d[1], .06, 1.]), (m, 1)), 5, l * (.95 if n[0] == 'p' else .85))
    # the arm in front, thick and rounded, and rows of small feathers over the roots of the large ones
    for a, b, bone, m, back in [(0, 1, 'hum', 430, .135), (1, 2, 'ulna', 620, .125), (2, 3, 'hand', 360, .085)]: m = int(m * grains); u, v = R.random(m), R.random(m) ** .8; A, B = J[a], J[b]; c = A[None] * (1 - u[:, None]) + B[None] * u[:, None]; rows = np.floor(v * 4) / 4; scal = np.abs(np.sin((u * (B - A)[0] * 62 + (rows * 4 % 2) * .5 * np.pi))); y = c[:, 1] + .020 - v * back - .010 * scal * (v > .15); z = .030 * np.sqrt(np.maximum(0, 1 - ((v - .22) / .80) ** 2)) * (1 - .45 * (a + u) / 3); near = smooth(.80, 1, u) if a < 2 else 0 * u; far = smooth(.20, 0, u) if a > 0 else 0 * u; ids = [D.id[x + S] for x in ('hum', 'ulna', 'hand')]; me = ids[a]; nx = ids[min(a + 1, 2)]; pv = ids[max(a - 1, 0)]; D.add(np.array([f(x, q, w) for x, q, w in zip(c[:, 0], y, z)]), np.stack([0 * u, .9 - 1.5 * v, .6 + 0 * v], 1) @ turn.T, np.tile([me, nx, pv, 0], (m, 1)), np.stack([1 - .5 * near - .5 * far, .5 * near, .5 * far, 0 * u], 1), 6, (.55 + .5 * R.random(m)) * (1 + .5 * (np.abs(v * 4 - np.floor(v * 4)) > .82) + .9 * (v < .05)))
def bird(name, out, neck, head, bill, body, tail, **kw):
    n0, n1, nb, rn = neck; bones = [['body', None, np.array([0, .02, 0.]), np.array([0, n0, 0.])]]; prev = 'body'
    for i in range(nb): a, b = n0 + (n1 - n0) * i / nb, n0 + (n1 - n0) * (i + 1) / nb; bones.append([f'neck{i}', prev, np.array([0, a, 0.]), np.array([0, b, 0.])]); prev = f'neck{i}'
    bones.append(['head', prev, np.array([0, n1, 0.]), np.array([0, n1 + head[1] * 1.6 + bill[0], 0.])]); tl, tn, tw, ta, y0 = tail; T = []
    for i in range(tn): u = (i + .5) / tn * 2 - 1; a = np.radians(ta * u); T.append((f'tail{i}', np.array([.026 * u, y0 + .075]), np.array([np.sin(a), -np.cos(a)]), tl * (1 - kw.get('wedge', .0) * abs(u) ** 1.5 + kw.get('fork', 0.) * abs(u) ** 1.5)))
    bones += [[n, 'body', np.array([*h, -.004]), np.array([*(h + d * L), -.004])] for n, h, d, L in T]; D = Dust(bones)
    for s in (1, -1): wing(D, s, np.array([s * .060, .055, .018]), 1.0, 'body', **{k: v for k, v in kw.items() if k in ('prim', 'sec', 'wide', 'slot', 'arm')})
    # the body, a drop: fullest at the breast, running out into the tail
    m = 1700; v, a = R.random(m), R.random(m) * 6.283; y = y0 + .02 + (n0 + .035 - y0) * v; prof = lambda v: body[0] * np.sin(np.pi * np.clip(v, 0, 1) ** 1.25) ** .72 * (1 - .10 * v) + rn * .9 * smooth(.75, 1, v) + .016 * smooth(.22, 0, v); r = np.maximum(prof(v), .004); P = np.stack([np.cos(a) * r, y, np.sin(a) * r * body[1]], 1); dr = (prof(v + .01) - prof(v - .01)) / (.02 * (n0 + .035 - y0)); D.on('body', P, np.stack([np.cos(a), -dr, np.sin(a)], 1), 6, .55 + .55 * R.random(m))
    m = 1050 if nb > 4 else 420; v, a = R.random(m), R.random(m) * 6.283; y = n0 + (n1 - n0) * v; r = rn * (1.25 - .50 * smooth(0, .55, v) + .12 * smooth(.85, 1, v)); i = np.minimum(nb - 1, (v * nb).astype(int)); fr = v * nb - i; nx = np.minimum(nb - 1, i + 1); w2 = .5 * smooth(.5, 1, fr); pv = np.maximum(0, i - 1); w0 = .5 * smooth(.5, 0, fr); D.add(np.stack([np.cos(a) * r, y, np.sin(a) * r], 1), np.stack([np.cos(a), 0 * a, np.sin(a)], 1), np.stack([i + 1, nx + 1, pv + 1, 0 * i], 1), np.stack([1 - w2 - w0, w2, w0, 0 * w2], 1), 6, .6 + .6 * R.random(m))
    m = 460; q = unit(R.normal(size=(m, 3))); c = np.array([0, n1 + head[1] * .75, head[0] * .15]); D.on('head', c + q * np.array([head[0], head[1], head[0] * .95]), q, 6, .7 + .6 * R.random(m)); m = 240; t, a = R.random(m), R.random(m) * 6.283; bw = bill[1] * (1 - .72 * t) * np.where(np.abs(np.cos(a)) > .7, 1.1, .8); hook = -bill[2] * smooth(.55, 1, t) ** 1.5; D.on('head', np.stack([np.cos(a) * bw, n1 + head[1] * 1.55 + t * bill[0], np.sin(a) * bw * .7 + hook + head[0] * .08], 1), np.stack([np.cos(a), .3 + 0 * a, np.sin(a)], 1), 3, 1.0 + .5 * R.random(m))
    for x in (1, -1): m = 26; q = unit(R.normal(size=(m, 3))); D.on('head', np.array([x * head[0] * .82, n1 + head[1] * 1.10, head[0] * .42]) + q * .0035, q, 3, 1.9)
    for q, (n, h, d, L) in enumerate(T): m = 80; P, l = blade(m, L, tw, 0); e = np.array([d[1], -d[0]]); P2 = h[None] + P[:, 1:2] * d[None] + P[:, 0:1] * e[None]; D.on(n, np.stack([P2[:, 0], P2[:, 1], np.full(m, -.004 - .0015 * (q % 3))], 1), np.tile([0, .1, 1.], (m, 1)), 5, l * .85)
    D.save(name, out)
def swan(src, out): bird('swan', out, (.150, .640, 7, .030), (.026, .036), (.062, .015, .010), (.092, .80), (.13, 9, .040, 38, -.300), wedge=.25)
def eagle(src, out): bird('eagle', out, (.140, .215, 2, .046), (.036, .042), (.034, .017, .020), (.082, .85), (.27, 11, .046, 26, -.235), wedge=-.0, prim=(.33, .355, .38, .40, .42, .435, .44, .435, .415, .37), sec=.335, wide=.066, slot=.62)
# ---- animals from their models: smoothed, turned so that they look to the right, one unit long
def animal(path, meshes=None, level=2, half=False):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=path); S = bpy.context.scene; arm = [o for o in S.objects if o.type == 'ARMATURE'][0]; arm.data.pose_position = 'REST'; out = {}
    for o in [o for o in S.objects if o.type == 'MESH' and 'cosphere' not in o.name]:
        bpy.context.view_layer.objects.active = o; [x.select_set(x == o) for x in S.objects]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.mesh.tris_convert_to_quads(face_threshold=.9, shape_threshold=.9); bpy.ops.object.mode_set(mode='OBJECT'); lv = level if meshes is None else meshes.get(o.name, 0)
        if half: m = o.modifiers.new('m', 'MIRROR'); m.use_axis = (True, False, False); m.use_mirror_merge = True; m.merge_threshold = .02; o.modifiers.move(len(o.modifiers) - 1, 0); bpy.ops.object.modifier_apply(modifier='m')   # the file holds one side of the animal
        if lv: m = o.modifiers.new('s', 'SUBSURF'); m.levels = lv; m.render_levels = lv; o.modifiers.move(len(o.modifiers) - 1, 0); bpy.ops.object.modifier_apply(modifier='s')
        me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world); V = np.array([v.co[:] for v in me.vertices]) @ M[:3, :3].T + M[:3, 3]; T = np.array([t.vertices[:] for t in me.loop_triangles]); names = [g.name for g in o.vertex_groups]; W = np.zeros((len(V), len(names)))
        for i, v in enumerate(me.vertices):
            for g in v.groups: W[i, g.group] = g.weight
        out[o.name] = (V, T, names, W)
    B = [(b.name, b.parent.name if b.parent else None, np.array(arm.matrix_world @ b.head_local), np.array(arm.matrix_world @ b.tail_local)) for b in arm.data.bones]; return out, B
class Turned:
    """model space (forward is -y, up is z) to ours (forward is x, up is y), scaled so that the body is one long and stands on zero"""
    def __init__(self, V): self.lo = V.min(0); self.hi = V.max(0); self.k = 1 / (self.hi[1] - self.lo[1]); self.c = [(self.hi[1] + self.lo[1]) / 2, self.lo[2]]
    def __call__(self, p): p = np.asarray(p); return np.stack([-(p[..., 1] - self.c[0]), p[..., 2] - self.c[1], -p[..., 0]], -1) * self.k
def hide(D, X, T, w, N, focus=None, kind=0, sharp=1.2, light=(.75, .45)):
    i, u, n = scatter(X, T, N, focus, sharp); P = pick(X, T, i, u); Nn = unit(pick(n, T, i, u)); b, q = four(pick(w, T, i, u)); K = kind(P, Nn) if callable(kind) else np.full(N, kind); L = (light[0] + light[1] * R.random(N)) * (ridge(X, T, .030)[T[i]] * u).sum(1)
    for k in np.unique(K): m = K == k; D.add(P[m], Nn[m], b[m], q[m], k, L[m] * (1.5 if k == 3 else 1))
    return P, Nn, b, q
def strands(D, P, N, b, q, away, L, n, kind=1, wave=.012, light=(.6, .6)):
    """hair: from each root a lock that leaves along away and falls"""
    t = np.linspace(0, 1, n)[None, :, None]; ph = R.random((len(P), 1, 1)) * 6.283; g = away[:, None] * t * L[:, None, None] + np.array([0, -1, 0]) * (t ** 2 * L[:, None, None] * .55) + wave * np.sin(ph + t * 7 + P[:, None, :1] * 30) * np.stack([0 * t[..., 0] + .6, 0 * t[..., 0] + .3, 0 * t[..., 0] + 1], -1) * t; Q = (P[:, None] + g + R.normal(size=(len(P), n, 3)) * .0022).reshape(-1, 3); m = len(Q); D.add(Q, np.repeat(N, n, 0), np.repeat(b, n, 0), np.repeat(q, n, 0), kind, (light[0] + light[1] * R.random(m)) * np.tile(1 - .35 * t[0, :, 0], len(P)))
class Skin:
    """a skin that a hair can be laid along"""
    def __init__(self, X, T, w):
        from scipy.spatial import cKDTree
        i, u, nn = scatter(X, T, 160000, None, 0); self.A, self.N = pick(X, T, i, u), unit(pick(nn, T, i, u)); self.b, self.q = four(pick(w, T, i, u)); self.r = (ridge(X, T, .030)[T[i]] * u).sum(1); self.tree = cKDTree(self.A)
    def comb(self, p, L, n, flow, swirl):
        """from each p a path of n places along the skin, L long: where, which way the skin faces, its bones, which way the hair runs"""
        out = []
        for k in range(n): j = self.tree.query(p)[1]; m = self.N[j]; p = p - m * ((p - self.A[j]) * m).sum(1, keepdims=True); f = flow(p); f = unit(f - m * (f * m).sum(1, keepdims=True)); a = swirl * (np.sin(p[:, 0] * 23 + 5 * np.sin(p[:, 1] * 13 + p[:, 2] * 9)) + .6 * np.sin(p[:, 1] * 31 - p[:, 0] * 17 + 2)); f = f * np.cos(a)[:, None] + np.cross(m, f) * np.sin(a)[:, None]; out.append((p, m, self.b[j], self.q[j], f, self.r[j])); p = p + f * (L / n)[:, None]
        return out
def coat(D, X, T, w, M, n, long, flow, focus=None, swirl=.55, light=(.45, .95), only=None):
    """a combed coat: M strokes of n grains that run over the skin the way the hair lies"""
    i, u, _ = scatter(X, T, M, focus, .9); L = long * (.55 + .9 * R.random(M)); own = light[0] + light[1] * R.random(M) ** 1.7; S = Skin(X, T, w); out = [(p + m * .0004 * k, m, b, q, own * r * (.45 + .75 * np.sin(np.pi * (k + .5) / n) ** .8)) for k, (p, m, b, q, f, r) in enumerate(S.comb(pick(X, T, i, u), L, n, flow, swirl))]
    P, N, b, q, l = [np.concatenate([o[i] for o in out]) for i in range(5)]; ok = np.ones(len(P), bool) if only is None else only(P); D.add(P[ok], N[ok], b[ok], q[ok], 7, l[ok]); return S
def mane(D, front, back, layers, joints, kind=1):
    """long hair in locks round a neck: rings that widen from the face (centre, half height, half width) to the shoulders. Each lock puffs out, runs back and falls to its side; its strands come together at the tip"""
    F, G = np.array(front, float), np.array(back, float); names, xs = zip(*joints); xs = np.array(xs); ids = np.array([D.id[n] for n in names]); long = np.hypot(*(F[:2] - G[:2]))
    for M, s0, s1, L, puff, light in layers:
        th = (np.arange(M) + R.random(M) * .8) / M * 2 * np.pi - np.pi; s = s0 + (s1 - s0) * R.random(M); ln = L * (.72 + .5 * R.random(M)); own = light[0] + light[1] * R.random(M) ** 1.3; ph = R.random(M) * 6.283; n = 17; under = smooth(.2, -.9, np.cos(th)); lift = puff * (.6 + .8 * R.random(M))
        for e in (-1, 0, 1):
            for k in range(n):
                t = (k + R.random(M) * .8) / n; u = np.clip(s - ln / long * t * (1 - .35 * under), -.5, 1.3)[:, None]; c = G + (F - G) * u; a = th + .55 * np.sin(th) * t ** 1.3 + e * .075 * (1 - t) ** .8 + .09 * np.sin(ph + t * 6.2) * t; r = .84 + .30 * smooth(0, .34, t) + lift * t + .03 * np.sin(ph * 3 + t * 8) * t; P = np.stack([c[:, 0] - .02 * smooth(0, .3, t) + .010 * (1 - t), c[:, 1] + np.cos(a) * c[:, 2] * r - (.030 + .050 * under) * t ** 2, np.sin(a) * c[:, 3] * r], 1); N = np.stack([.25 - .3 * t + .25 * np.cos(ph + t * 6.2), np.cos(a), np.sin(a) + .35 * e], 1)
                x = P[:, 0] * .5 + (G + (F - G) * s[:, None])[:, 0] * .5; w = np.maximum(0, 1 - np.abs(x[:, None] - xs[None]) / .075) + 1e-6; w[:, 0] += 5 * (x < xs[0]); w[:, -1] += 5 * (x > xs[-1]); b, q = four(w); D.add(P, N, ids[b], q, kind, own * (1.10 - .45 * t) * (.75 + .5 * R.random(M)) * (1.15 if e == 0 else .9))
LEG = {'FrontShoulder': 'FS', 'FrontLeg1': 'F1', 'FrontLeg2': 'F2', 'FrontLeg3': 'F3', 'FrontToe': 'FT', 'BackLeg1': 'B1', 'BackLeg2': 'B2', 'BackLeg3': 'B3', 'BackToe': 'BT'}
def quad(path, name):
    """the two that come from one hand, with the same bones: bull and tiger"""
    G, B = animal(path, half=True); (V, T, names, W), = G.values(); f = Turned(V); X = f(V); new = lambda n: {'Bone': 'hips', 'Bone.005': 'back', 'Bone.001': 'chest', 'Neck1': 'neck0', 'Neck2': 'neck1', 'Neck3': 'neck2', 'Head': 'head', 'Jaw1': 'jaw', 'Jaw2': 'jaw'}.get(n) or (LEG[n[:-2]] + n[-1] if n[:-2] in LEG else 'tail%d' % (int(n[4:]) - 1) if n.startswith('Tail') else 'back' if n == 'Bone.012' else None)
    bones, seen = [], set()
    for n, p, h, t in B:
        m = new(n)
        if m is None or m in seen: continue
        seen.add(m); q = {'tail0': 'hips', 'back': 'hips', 'chest': 'back', 'jaw': 'head'}.get(m) or (None if m == 'hips' else 'chest' if m[:2] == 'FS' else new(p)); bones.append([m, q, f(h), f(t)])
    order, done = [], {None}
    while bones: b = next(b for b in bones if b[1] in done); bones = [c for c in bones if c is not b]; order.append(b); done.add(b[0])
    D = Dust(order); w = np.zeros((len(V), len(order)))
    for i, n in enumerate(names):
        if new(n) in D.id: w[:, D.id[new(n)]] += W[:, i]
        else: w[:, D.id['BT' + n[-1] if n.startswith('Back') else 'FT' + n[-1] if n.startswith('Front') else 'head']] += W[:, i]
    return D, X, T, w / np.maximum(w.sum(1, keepdims=True), 1e-9), f
def bull(src, out):
    D, X, T, w, f = quad(f'{src}/oosawak_cc0-monsters/files/converted/auroch-male-and-female/auroch_bull.glb', 'bull'); c = X[T].mean(1); hd = D.bones[D.id['head']]; horn = lambda P: (np.abs(P[:, 2]) > .062) & (P[:, 0] > hd[2][0] - .01) & (P[:, 1] > hd[2][1] - .02); P, N, b, q = hide(D, X, T, w, 8600, 1 + 1.1 * horn(c) + 1.8 * (c[:, 0] > hd[2][0]) + .9 * (c[:, 1] < .22), lambda P, N: np.where(horn(P), 3, 0), light=(.62, .50)); coat(D, X, T, w, 3300, 5, .034, lambda p: np.stack([-1 + 0 * p[:, 0], -.30 - 2.2 * smooth(.30, .14, p[:, 1]) - .9 * smooth(.1, .3, p[:, 0]), 0 * p[:, 0]], 1), 1 + .5 * (c[:, 0] > .05) - .97 * horn(c), only=lambda p: ~horn(p))
    # a shaggy forehead and chest, the brush of the tail, two eyes
    m = (P[:, 0] > hd[2][0] - .03) & (P[:, 1] > hd[2][1] - .01) & (np.abs(P[:, 2]) < .05); i = R.choice(np.where(m)[0], 90); strands(D, P[i], N[i], b[i], q[i], unit(N[i] * .6 + [.5, .2, 0]), .030 + .02 * R.random(90), 6); m = (P[:, 0] > D.bones[D.id['chest']][2][0]) & (P[:, 0] < hd[2][0] + .02) & (N[:, 1] < -.1) & (P[:, 1] > .30); i = R.choice(np.where(m)[0], 330); strands(D, P[i], N[i], b[i], q[i], unit(N[i] + [0, -.8, 0]), .030 + .030 * R.random(330), 6); t = D.bones[-1]; t = [x for x in D.bones if x[0].startswith('tail')][-1]; n = 60; strands(D, t[3] + R.normal(size=(n, 3)) * .006, np.tile([1., 0, 0], (n, 1)), np.tile([D.id[t[0]], 0, 0, 0], (n, 1)), np.tile([1., 0, 0, 0], (n, 1)), unit(R.normal(size=(n, 3)) * .3 + [0, -1, 0]), .06 + .05 * R.random(n), 7); D.save('bull', out)
def lion(src, out):
    D, X, T, w, f = quad(f'{src}/oosawak_cc0-monsters/files/converted/tiger/tiger.glb', 'lion'); c = X[T].mean(1); hd = D.bones[D.id['head']]; P, N, b, q = hide(D, X, T, w, 7600, 1 + 2.6 * (c[:, 0] > hd[2][0] - .02) + .9 * (c[:, 1] < .18), 0, light=(.62, .50)); S = coat(D, X, T, w, 1900, 5, .030, lambda p: np.stack([-1 + 0 * p[:, 0], -.22 - 2.2 * smooth(.26, .12, p[:, 1]), 0 * p[:, 0]], 1), swirl=.38)
    # a mane that frames the face, runs back over the neck and shoulders, and hangs down his chest
    mane(D, (.402, .362, .088, .074), (.165, .338, .140, .112), [(74, .35, .55, .150, .10, (.42, .50)), (84, .62, .80, .150, .14, (.50, .60)), (84, .92, 1.04, .135, .20, (.65, .85))], [('chest', .160), ('neck0', .235), ('neck1', .293), ('neck2', .355), ('head', .405)]); t = [x for x in D.bones if x[0].startswith('tail')][-1]; n = 70; strands(D, t[3] + R.normal(size=(n, 3)) * .005, np.tile([1., 0, 0], (n, 1)), np.tile([D.id[t[0]], 0, 0, 0], (n, 1)), np.tile([1., 0, 0, 0], (n, 1)), unit(R.normal(size=(n, 3)) * .45 + unit(t[3] - t[2])), .05 + .035 * R.random(n), 7); D.save('lion', out)
if __name__ == '__main__': dict(hunter=hunter, swan=swan, eagle=eagle, bull=bull, lion=lion)[sys.argv[1]](sys.argv[2], sys.argv[3])
