"""Mesh, unwrap, paint, rig and export the dancer. Run: python3 build.py OUTDIR"""
import bpy, numpy as np, sys, time, math, os
from PIL import Image, ImageDraw
from scipy import ndimage
from sdf import *
from dancer import *
OUT = sys.argv[1]; T0 = time.time(); SZ = 4096
say = lambda *a: print('%5.1fs' % (time.time() - T0), *a, flush=True)
rng = np.random.default_rng(7)
# ---- noise and cracks for painting
G3 = rng.random((32, 32, 32)).astype(F)
def noise(x, y, z): return ndimage.map_coordinates(G3, [np.mod(x, 32), np.mod(y, 32), np.mod(z, 32)], order=1, mode='grid-wrap')
CELL = rng.random((24, 24, 24, 3)).astype(F)
def cracks(P, s):                                                           # distance to the borders of a 3-D Voronoi: how porcelain breaks
    q = P / s + 40; q = q + .35 * np.stack([noise(*(q * 2.1).T), noise(*(q * 2.1 + 9).T), noise(*(q * 2.1 + 17).T)], 1); i = np.floor(q).astype(int); a = np.full(len(P), 9., F); b = a.copy(); A1 = np.zeros((len(P), 3), F); B1 = A1.copy()
    for o in np.ndindex(3, 3, 3):
        c = i + np.array(o) - 1; f = c + CELL[c[:, 0] % 24, c[:, 1] % 24, c[:, 2] % 24]; d = ((f - q) ** 2).sum(1); n1 = d < a; n2 = ~n1 & (d < b); b = np.where(n1, a, np.where(n2, d, b)); B1 = np.where(n1[:, None], A1, np.where(n2[:, None], f, B1)); a = np.where(n1, d, a); A1 = np.where(n1[:, None], f, A1)
    e = np.linalg.norm(B1 - A1, axis=1) + 1e-6; return (b - a) / (2 * e) * s
def poly(P, L):                                                             # distance in front view to a drawn line, and how far along it
    o = np.full(len(P), 9., F); t = np.zeros(len(P), F); n = len(L) - 1
    for i in range(n): a, b = V(*L[i]), V(*L[i + 1]); d = b - a; h_ = np.clip(((P[:, 0] - a[0]) * d[0] + (P[:, 1] - a[1]) * d[1]) / (d @ d), 0, 1); r = np.hypot(P[:, 0] - a[0] - h_ * d[0], P[:, 1] - a[1] - h_ * d[1]); m = r < o; o = np.where(m, r, o); t = np.where(m, (i + h_) / n, t)
    return o, t
def curve(L, n=8): return [tuple(p[:2]) for p in spline([(*p, 0) for p in L], np.zeros(len(L)), n)[0]]
mix = lambda c, col, a: c + (np.array(col, F) - c) * a[:, None]
POR, GOLD, RED = (.880, .850, .870), (.92, .60, .22), (.40, .006, .022)

def paint_body(P):
    g = Pts(P); m = Mir(g); c = np.tile(V(*POR), (len(P), 1)); R = np.full(len(P), .22, F); M = np.zeros(len(P), F)
    for k, r in (('shin', .05), ('fore', .04), ('arm', .05)): q = A[k]; c = mix(c, (.86, .52, .54), .30 * np.exp(-((m.x - q[0]) ** 2 + (g.y - q[1]) ** 2) / r ** 2 / .5) * (g.z > -.03))
    # the red: glaze that ran before it was fired
    for a, b, lo, dr in (('fore', 'hand', .50, .34), ('shin', 'foot', .50, .30)):
        ax = A[b] - A[a]; L2 = ax @ ax; q = np.stack([m.x, g.y, g.z], 1) - A[a]; t = q @ ax / L2; r = q - t[:, None] * ax; e1 = np.cross(ax, V(0, 0, 1)); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); e2 /= np.linalg.norm(e2); th = np.arctan2(r @ e1, r @ e2); sd = np.where(g.x > 0, 0., 11.); near = np.linalg.norm(r, axis=1) < .075
        edge = lo - dr * ss(.42, .85, noise(th * 2.6 + sd, sd * 0 + 3.3, sd * 0 + (a == 'fore'))) * .9 + .05 * (noise(th * 6 + sd, sd * 0 + 8.1, sd * 0) - .5); w = ss(-.014, .014, t - edge) * near * (t < 1.6); c = mix(c, RED, w); c = mix(c, (.13, .001, .008), w * ss(.8, 1.25, t) * .75); R = np.where(w > .5, .10, R)
    cr = cracks(P, .062); where = np.maximum(np.exp(-((g.x - .105) ** 2 + (g.y - .74) ** 2) / .0075) * (g.z > -.03), np.exp(-((g.x + .175) ** 2 + (g.y - 1.31) ** 2) / .0045)); k = (where > .34) & (cr < .00125 * ss(.3, .7, where) + .0002); s = seams(g); k = k | (s < .0016)
    # the bodice: garnet damask, boned, edged and buttoned in gold
    b = bodice(g); cl = ss(.0008, -.0008, b); dm = np.sin(g.x * 150 + 3 * np.sin(g.y * 60)) * np.sin(g.y * 105 + 2.2 * np.cos(g.x * 70)); dm = ss(.05, .35, dm); c = mix(c, (.115, .003, .014), cl); c = mix(c, (.215, .008, .030), cl * dm * .8); R = np.where(cl > .5, np.where(dm > .5, .30, .52), R); k = np.where(b < .0006, False, k)
    front = g.z > .0; bone = np.abs(np.abs(g.x) - .034 - .10 * np.maximum(1.17 - g.y, 0) ** 1.4 - .05 * np.maximum(g.y - 1.17, 0)); c = mix(c, (.045, .001, .006), cl * ss(.0022, .0008, bone) * .8)
    k = k | (np.abs(b + .0022) < .0021) | ((np.abs(g.x) < .0011) & front & (b < 0)) | ((np.hypot(g.x, np.mod(g.y - .93, .034) - .017) < .0046) & front & (b < -.004))
    c[k] = GOLD; R[k] = .24; M[k] = 1; return c, R, M
LASH = [(.0125, 1.5752), (.0205, 1.5700), (.0295, 1.5686), (.0380, 1.5706), (.0465, 1.5772)]
CRACK = [[(-.030, 1.645), (-.036, 1.627), (-.0275, 1.612), (-.0375, 1.599), (-.0395, 1.588), (-.0490, 1.576), (-.0415, 1.561), (-.0490, 1.547), (-.0430, 1.532), (-.0465, 1.520)], [(-.0375, 1.599), (-.0500, 1.602), (-.0600, 1.594)], [(-.0415, 1.561), (-.0310, 1.553), (-.0290, 1.545)], [(-.0275, 1.612), (-.0140, 1.6150), (-.0060, 1.624)], [(-.0490, 1.547), (-.0580, 1.541)]]
def paint_head(P):
    g = Pts(P); Q = np.stack([np.abs(g.x), g.y], 1); f = g.z > .02; c = np.tile(V(*POR), (len(P), 1)); R = np.full(len(P), .24, F); M = np.zeros(len(P), F); G2 = lambda x, y, r: np.exp(-((Q[:, 0] - x) ** 2 + (Q[:, 1] - y) ** 2) / r ** 2)
    c = mix(c, (.84, .33, .37), f * .42 * G2(.0375, 1.5555, .0155)); c = mix(c, (.85, .45, .47), f * .25 * (G2(0, 1.561, .008) + G2(0, 1.499, .010))); c = mix(c, (.84, .40, .42), .35 * np.exp(-((Q[:, 0] - .073) ** 2 + (g.y - 1.565) ** 2 + (g.z + .006) ** 2) / .02 ** 2))
    L = curve(LASH); d, t = poly(Q, L); ly = np.interp(Q[:, 0], [p[0] for p in L], [p[1] for p in L]); above = g.y - ly; inx = ss(.010, .017, Q[:, 0]) * ss(.056, .047, Q[:, 0])
    c = mix(c, (.42, .008, .035), f * inx * ss(-.0004, .0006, above) * ss(.0150, .0010, above - .10 * np.maximum(Q[:, 0] - .03, 0)) * .92)                                                             # red on the lids
    lash = f * ss(.0003, -.0003, d - (.0005 + .0013 * ss(.05, .75, t) * ss(1.01, .86, t)))
    for i, x in enumerate(np.linspace(.0185, .0475, 9)): y = np.interp(x, [p[0] for p in L], [p[1] for p in L]); u = (x - .0185) / .029; e, q = poly(Q, curve([(x, y), (x + .0010 + .0022 * u, y - .0020 - .0004 * u), (x + .0026 + .0052 * u, y - .0032 + .0012 * u)], 5)); lash = np.maximum(lash, f * ss(.00025, -.00025, e - .00062 * (1 - .85 * q)))
    c = mix(c, (.006, .003, .006), lash); d, t = poly(Q, curve([(.0105, 1.5945), (.0230, 1.6010), (.0370, 1.6005), (.0510, 1.5915)])); c = mix(c, (.022, .010, .016), f * .92 * ss(.0003, -.0003, d - (.0011 * ss(0, .3, t) * ss(1.05, .45, t) + .0001)))
    e = cap_hair(g); st = .5 * noise(np.arctan2(g.x, g.y - 1.56) * 34, g.z * 0 + 2.2, g.z * 0) + .5 * noise(np.arctan2(g.x, g.y - 1.56) * 90, g.z * 0 + 4.2, g.z * 0); w = ss(.0030 + .0062 * st, .0006 + .0026 * st, e) * ss(1.555, 1.575, g.y) * f; c = mix(c, (.010, .007, .015), w * .96); R = R + w * .2     # fine hairs at the hairline
    m = Mir(g); up = tube(m, [(0, 1.5372, .0772), (.0055, 1.5388, .0762), (.0110, 1.5362, .0722), (.0150, 1.5338, .0675)], [.0033, .0036, .0026, .0010], 4); lo = tube(m, [(0, 1.5292, .0755), (.0060, 1.5296, .0742), (.0110, 1.5318, .0708), (.0145, 1.5334, .0670)], [.0044, .0042, .0028, .0010], 4); lip = np.minimum(up, lo); w = f * ss(.0014, .0004, lip); c = mix(c, (.47, .004, .020), w); c = mix(c, (.12, .000, .006), f * w * ss(.0011, .0002, np.abs(g.y - 1.5334 - .02 * (np.abs(g.x) - .005) * (np.abs(g.x) < .005)))); R = np.where(w > .5, .10, R)
    c = mix(c, (.45, .004, .02), f * ss(.0012, .0006, np.hypot(g.x - .0335, g.y - 1.5560)))                                                                                              # a single red mark under one eye
    k = np.zeros(len(P), bool)
    for i, L in enumerate(CRACK): d, t = poly(P, L); k |= (d < (.00105 if i == 0 else .00080) * (1 - .55 * t)) & f
    c[k] = GOLD; R[k] = .22; M[k] = 1; return c, R, M
def streak(g): v = np.stack([g.x - BUN[0], (g.y - BUN[1]) * .8, (g.z - BUN[2])], 1); th = np.arctan2(v[:, 0], -v[:, 1] + v[:, 2] * .4); z = th * 0; return .5 * noise(th * 26, z + 1.5, z) + .3 * noise(th * 60, z + 5.5, z) + .2 * noise(th * 120, z + 9.5, z)
def paint_hair(P): s = streak(Pts(P)); c = np.tile(V(.0085, .0060, .0135), (len(P), 1)) * (.55 + 1.1 * s)[:, None]; return c, .30 + .22 * (1 - s), np.zeros(len(P), F)
def paint_hand(P): m = Mir(Pts(P)); t = (np.stack([m.x, m.y, m.z], 1) - A['hand']) @ D; c = np.tile(V(*RED), (len(P), 1)); return mix(c, (.10, .001, .006), ss(.0, .11, t) * .85), np.full(len(P), .10, F), np.zeros(len(P), F)
hair_fine = lambda g: hair(g) - .0010 * streak(g) if isinstance(g, Pts) else hair(g)

# ---- parts: form, box, voxel, triangles, where it sits in the picture, paint
PARTS = [('body', body, body_fine, (-.53, -.06, -.13), (.53, 1.45, .13), .0050, 9500, (.5, .02, .5, .98), paint_body), ('head', head, head, (-.09, 1.40, -.12), (.09, 1.71, .11), .0024, 5200, (0, .5, .5, .5), paint_head),
         ('hair', hair, hair_fine, (-.11, 1.38, -.125), (.11, 1.75, .10), .0025, 6800, (0, .16, .36, .34), paint_hair), ('hands', hand, hand, (-.62, .83, -.05), (.62, 1.01, .09), .0022, 3600, (.36, .16, .14, .34), paint_hand)]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def obj(name, v, t): me = bpy.data.meshes.new(name); me.from_pydata([(float(a), float(-c), float(b)) for a, b, c in v], [], np.asarray(t).tolist()); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def active(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def arrays(o): me = o.data; me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); t = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', t); return v, t.reshape(-1, 3)
base = np.zeros((SZ, SZ, 3), F); orm = np.zeros((SZ, SZ, 3), F); nrm = np.tile(V(.5, .5, 1), (SZ, SZ, 1)); have = np.zeros((SZ, SZ), bool); objs = []
def split_by_side(P, f): return f(P)
for name, f, fine, lo, hi, vox, tris, (rx, ry, rw, rh), paint in PARTS:
    v, t = mesh(f, lo, hi, vox); o = obj(name, v, t); active(o); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(t); bpy.ops.object.modifier_apply(modifier='d'); v, t = arrays(o); v = snap(f, v, 2); o.data.vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).ravel()); n0 = normals(f, v, .0015)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(t) * 6, F); o.data.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2) * V(rw * .992, rh * .992) + V(rx + rw * .004, ry + rh * .004); o.data.uv_layers.active.data.foreach_set('uv', uv.ravel())
    # rasterise the triangles into the picture, find each texel's place on the surface, and paint it there
    ids = Image.new('I', (SZ, SZ), 0); dr = ImageDraw.Draw(ids); px = np.stack([uv[..., 0] * SZ - .5, (1 - uv[..., 1]) * SZ - .5], -1)
    for i, q in enumerate(px): dr.polygon([tuple(p) for p in q], fill=i + 1, outline=i + 1)
    ids = np.array(ids); yy, xx = np.nonzero(ids); k = ids[yy, xx] - 1; a, b, c = px[k, 0], px[k, 1], px[k, 2]; q = np.stack([xx, yy], 1); den = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); den = np.where(np.abs(den) < 1e-6, 1e-6, den)
    w1 = ((q[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (q[:, 1] - a[:, 1])) / den; w2 = ((b[:, 0] - a[:, 0]) * (q[:, 1] - a[:, 1]) - (q[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / den; w1, w2 = np.clip(w1, -.3, 1.3), np.clip(w2, -.3, 1.3); w = np.stack([1 - w1 - w2, w1, w2], 1).astype(F); tk = t[k]
    P_ = (v[tk] * w[..., None]).sum(1); N0 = (n0[tk] * w[..., None]).sum(1); N0 /= np.linalg.norm(N0, axis=1, keepdims=True); e1, e2 = v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; r = np.where(np.abs(r) < 1e-12, 1e-12, r); Tn = ((e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / r[:, None])[k]; Tn = Tn - N0 * (Tn * N0).sum(1, keepdims=True); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True) + 1e-12; Bn = np.cross(N0, Tn) * np.sign(r)[k][:, None]
    for i in range(0, len(P_), 400000):
        s = slice(i, i + 400000); p = P_[s] - n0[tk[s, 0]] * 0; p = p - N0[s] * f(Pts(p))[:, None]; n = normals(fine, p, .0009); c, R_, M_ = paint(p); ao = 1.
        for hh, ww in ((.008, .35), (.022, .35), (.05, .3)): ao = ao - ww * np.clip(1 - f(Pts(p + N0[s] * hh)) / hh, 0, 1)
        y, x = yy[s], xx[s]; base[y, x] = c; orm[y, x] = np.stack([ao, R_, M_], 1); nrm[y, x] = np.stack([(n * Tn[s]).sum(1), (n * Bn[s]).sum(1), np.maximum((n * N0[s]).sum(1), .05)], 1) * .5 + .5; have[y, x] = True
    objs.append((o, name)); say(name, len(v), 'verts', len(t), 'tris', len(P_), 'texels')

# ---- metal: blades, belt, choker, bracelets, hair flower; coloured from swatches along the foot of the picture
SW = dict(gold=(GOLD, .20, 1.), steel=((.80, .84, .92), .13, 1.), edge=((1., 1., 1.), .05, 1.), gem=((.55, .0, .02), .04, 0.), lily=((.62, .010, .030), .32, 0.), deep=((.20, .002, .012), .40, 0.), dark=((.02, .015, .03), .3, .6)); SWUV = {}
for i, (k, (c, r, m)) in enumerate(SW.items()): x = 48 + i * 96; y = SZ - 64; q = (slice(y - 40, y + 40), slice(x - 44, x + 44)); base[q] = c; orm[q] = (1, r, m); have[q] = True; SWUV[k] = (x / SZ, 1 - y / SZ)
geo = {}                                                                    # bone -> [verts, tris, swatch]
def put(bone, v, t, sw):
    v, t = np.asarray(v, float), np.asarray(t, int); a, b, c = v[t[:, 0]] - v.mean(0), v[t[:, 1]] - v.mean(0), v[t[:, 2]] - v.mean(0); vol = (np.cross(a, b) * c).sum()
    if vol < -1e-12: t = t[:, ::-1]
    geo.setdefault(bone, []).append((np.asarray(v, F), np.asarray(t, int), sw))
def sweep(P, R, m=8, flat=1., up=(0, 0, 1)):                                # a tube along a line
    P = np.asarray(P, float); T_ = np.gradient(P, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True) + 1e-9; v, t = [], []; u = np.array(up, float)
    for i, p in enumerate(P): s = np.cross(T_[i], u); s /= np.linalg.norm(s) + 1e-9; n = np.cross(s, T_[i]); u = n; v += [p + R[i] * (s * math.cos(a) + n * math.sin(a) * flat) for a in np.linspace(0, 2 * math.pi, m, endpoint=False)]
    for i in range(len(P) - 1): t += [q for j in range(m) for q in ((i * m + j, i * m + (j + 1) % m, (i + 1) * m + j), (i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))]
    return np.array(v), np.array(t)
def hug(f, c, n, r, out=.0, seg=28, mm=6, flat=1.):                             # a band that fits snugly round a limb
    c, n = V(*c), V(*n); n = n / np.linalg.norm(n); a = np.cross(n, V(0, 0, 1) if abs(n[2]) < .8 else V(0, 1, 0)); a /= np.linalg.norm(a); b = np.cross(n, a); P = []
    for th in np.linspace(0, 2 * math.pi, seg, endpoint=False):
        d = a * math.cos(th) + b * math.sin(th); q = np.arange(.004, .2, .0008, dtype=F)[:, None] * d + c; s = f(Pts(q)); i = int(np.argmax(s > 0)); P.append(q[i] + d * out)
    P = np.array(P); P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4; v, t = [], []
    for i, p in enumerate(P): d = p - c; d -= n * (d @ n); d /= np.linalg.norm(d); v += [p + r * (d * math.cos(x) * flat + n * math.sin(x)) for x in np.linspace(0, 2 * math.pi, mm, endpoint=False)]
    for i in range(seg): k = (i + 1) % seg; t += [q for j in range(mm) for q in ((i * mm + j, k * mm + j, i * mm + (j + 1) % mm), (i * mm + (j + 1) % mm, k * mm + j, k * mm + (j + 1) % mm))]
    return np.array(v), np.array(t)
def orb(c, r, k=1.): v, t = [], []; n = 8; v = [np.array(c) + r * np.array((math.sin(a) * math.cos(b), math.cos(a) * k, math.sin(a) * math.sin(b))) for a in np.linspace(.001, math.pi - .001, 6) for b in np.linspace(0, 2 * math.pi, n, endpoint=False)]; t = [q for i in range(5) for j in range(n) for q in ((i * n + j, (i + 1) * n + j, i * n + (j + 1) % n), (i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n))]; return np.array(v), np.array(t)[:, ::-1]
flip = lambda v, t: (np.asarray(v) * (-1, 1, 1), np.asarray(t)[:, ::-1])
def both(b, v, t, sw): put(b + 'L', v, t, sw); put(b + 'R', *flip(v, t), sw)
one = lambda fn, sgn: (lambda g: np.where(g.x * sgn > 0, fn(g), 1.))
put('spine', *hug(torso, (0, 1.050, -.004), (0, 1, .10), .0062, .003, 36, 8, .7), 'gold'); put('spine', *hug(torso, (0, 1.036, -.004), (0, 1, .10), .0028, .003, 36, 6), 'gold'); put('spine', *orb((0, 1.056, .066), .0115, 1.25), 'gem'); put('spine', *hug(lambda g: ell(g, (0, 1.056, .066), (.0100, .0125, .0100)), (0, 1.056, .0675), (0, 0, 1), .0022, .001, 18, 6), 'gold')
nk = lambda g: np.minimum(head(g), torso(g)); put('neck', *hug(nk, (0, 1.428, -.010), (0, 1, -.12), .0052, .0015, 30, 8, .6), 'gold'); put('neck', *hug(nk, (0, 1.440, -.010), (0, 1, -.12), .0020, .0015, 30, 6), 'gold'); put('neck', *hug(nk, (0, 1.416, -.010), (0, 1, -.12), .0020, .0015, 30, 6), 'gold'); put('neck', *orb((0, 1.411, .0235), .0062, 1.5), 'gem')
ax = A['hand'] - A['fore']; both('hand', *hug(lambda g: np.minimum(arm(g), hand(g)), lerp(A['fore'], A['hand'], .965), ax, .0045, .0012, 22, 7, .7), 'gold'); both('hand', *hug(lambda g: np.minimum(arm(g), hand(g)), lerp(A['fore'], A['hand'], .92), ax, .0018, .001, 22, 6), 'gold')
ax = A['toe'] - A['foot']; both('foot', *hug(leg, lerp(A['foot'], A['toe'], .72), ax, .0050, .001, 20, 7, .8), 'gold'); both('foot', *hug(leg, P('shin', 'foot', .90), A['foot'] - A['shin'], .0030, .001, 20, 6), 'gold')
def blade():                                                                # a crescent skate: from a heel spur, under the point of the foot, to a long tip
    S_ = spline([(.126, .118, -.044), (.129, .040, -.052), (.131, -.050, -.030), (.132, -.128, .006), (.132, -.196, .060), (.132, -.232, .130)], [0] * 6, 6)[0]; n = len(S_); u = np.linspace(0, 1, n); w = .040 * np.sin(np.pi * np.clip(u * 1.02, 0, 1) ** .62) ** .8 * (1 - .15 * u) + .0008; th = .0052 * np.sin(np.pi * np.clip(u, .02, 1) ** .7) + .0004
    Td = np.gradient(S_, axis=0); Td /= np.linalg.norm(Td, axis=1, keepdims=True); Nn = np.stack([np.zeros(n), Td[:, 2], -Td[:, 1]], 1); X = np.array((1., 0, 0)); v = []; sw = []                                    # Nn points back and down: the cutting edge
    for i in range(n): p = S_[i]; back = p - Nn[i] * w[i] * .45; v += [back + X * th[i] * .6, p + X * th[i], p - Nn[i] * -w[i] * .72, p - X * th[i], back - X * th[i] * .6]
    t = [q for i in range(n - 1) for j in range(5) for q in ((i * 5 + j, i * 5 + (j + 1) % 5, (i + 1) * 5 + j), (i * 5 + (j + 1) % 5, (i + 1) * 5 + (j + 1) % 5, (i + 1) * 5 + j))]; return np.array(v), np.array(t)
both('foot', *blade(), 'steel'); both('foot', *sweep([lerp(A['foot'], A['toe'], .72) + V(0, 0, .0), lerp(A['foot'], A['toe'], 1.0), V(.132, -.075, .010), V(.132, -.098, .004)], [.0150, .0140, .0080, .0050], 10), 'gold'); both('foot', *sweep([V(.1255, .122, -.020), V(.126, .108, -.036), V(.1275, .078, -.046)], [.0095, .0075, .0040], 8), 'gold')
# a spider lily pinned behind one ear
C0 = V(-.058, 1.672, -.040); ax = V(-.86, .42, .28); ax /= np.linalg.norm(ax); a1 = np.cross(ax, V(0, 1, 0)); a1 /= np.linalg.norm(a1); a2 = np.cross(ax, a1)
for i in range(7):
    th = 2 * math.pi * i / 7 + .2; d = a1 * math.cos(th) + a2 * math.sin(th); L_ = .066 * (1 + .18 * math.sin(i * 2.4)); c = spline([C0, C0 + ax * L_ * .32 + d * L_ * .30, C0 + ax * L_ * .34 + d * L_ * .72, C0 - ax * L_ * .02 + d * L_ * 1.02, C0 - ax * L_ * .26 + d * L_ * .86], [0] * 5, 4)[0]; n = len(c); s = np.cross(d, ax); v = []
    for j, p in enumerate(c): u = j / (n - 1); w = .0078 * math.sin(math.pi * min(1, .12 + u * .9)) ** .8; wav = .0016 * math.sin(u * 16 + i); v += [p + s * w + ax * (.0025 + wav), p - ax * .0012, p - s * w + ax * (.0025 - wav)]
    t = [q for j in range(n - 1) for m in range(2) for q in ((j * 3 + m, j * 3 + m + 1, j * 3 + 3 + m), (j * 3 + m + 1, j * 3 + 4 + m, j * 3 + 3 + m))]; v = np.array(v); put('head', v, t, 'lily'); geo['head'].append((v.astype(F), np.array(t)[:, ::-1], 'lily')); geo['head'][-2] = (v.astype(F), np.array(t), 'lily')
for i in range(9):
    th = 2 * math.pi * i / 9 + .5; d = a1 * math.cos(th) + a2 * math.sin(th); L_ = .098 * (1 + .2 * math.sin(i * 1.7)); c = spline([C0, C0 + ax * L_ * .42 + d * L_ * .22, C0 + ax * L_ * .70 + d * L_ * .62, C0 + ax * L_ * .55 + d * L_ * 1.02], [.0011, .0010, .0008, .0006], 4); put('head', *sweep(c[0], c[1], 4), 'lily'); put('head', *orb(c[0][-1], .0024, 1.6), 'gold')
put('head', *orb(C0 + ax * .008, .0085), 'gold')
for s, y in ((1, .0), (1, .012)): a = BUN + V(.052, .006 + y, .010); b = BUN + V(-.060, .016 + y * 2.2, .018); put('head', *sweep([a, b], [.0015, .0011], 6), 'gold'); put('head', *orb(b, .0052), 'gold')
vv, tt, uu, bb = [], [], [], []; off = 0
for bone, L in geo.items():
    for v, t, sw in L: vv.append(v); tt.append(t + off); uu += [SWUV[sw]] * (len(t) * 3); bb += [bone] * len(v); off += len(v)
metal = obj('metal', np.concatenate(vv), np.concatenate(tt)); ul = metal.data.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv', np.array(uu, F).ravel()); say('metal', off, 'verts', sum(len(t) for t in tt), 'tris')

# ---- bones
BONES = [('hips', None, 'hips', 'spine'), ('spine', 'hips', 'spine', 'chest'), ('chest', 'spine', 'chest', 'neck'), ('neck', 'chest', 'neck', 'head'), ('head', 'neck', 'head', (0, 1.70, .004))]
for s in 'LR': BONES += [('clav' + s, 'chest', (.022, 1.340, .004), 'arm'), ('arm' + s, 'clav' + s, 'arm', 'fore'), ('fore' + s, 'arm' + s, 'fore', 'hand'), ('hand' + s, 'fore' + s, 'hand', tuple(A['hand'] + D * .1)), ('leg' + s, 'hips', 'leg', 'shin'), ('shin' + s, 'leg' + s, 'shin', 'foot'), ('foot' + s, 'shin' + s, 'foot', 'toe')]
ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('Sanguine', ad); sc.collection.objects.link(rig); active(rig); bpy.ops.object.mode_set(mode='EDIT')
at = lambda p, s: (lambda q: ((-q[0] if s == 'R' else q[0]), -q[2], q[1]))(A[p] if isinstance(p, str) else p)
for n, pa, a, b in BONES: e = ad.edit_bones.new(n); s = n[-1] if n[-1] in 'LR' else ''; e.head = [float(x) for x in at(a, s)]; e.tail = [float(x) for x in at(b, s)]; e.parent = ad.edit_bones[pa] if pa else None
bpy.ops.object.mode_set(mode='OBJECT'); names = [b[0] for b in BONES]; ix = {n: i for i, n in enumerate(names)}
def weigh(v, t):
    g = Pts(v); m = Mir(g); W = np.zeros((len(v), len(names)), F); dt, da, dl = torso(g), arm(g), leg(g); wa = np.maximum(ss(-.016, .020, dt - da) * (m.x > .10), m.x > .22); wl = ss(-.030, .030, dt - dl - .012) * (g.y < .99) * (m.x < .22); core = np.clip(1 - wa - wl, 0, 1); s = wa + wl + core; wa, wl, core = wa / s, wl / s, core / s
    y = g.y; a = ss(1.02, 1.12, y); b = ss(1.13, 1.24, y); c = ss(1.365, 1.415, y) * (m.x < .06); h_ = ss(1.44, 1.50, y) * (m.x < .06); cl = ss(.045, .125, m.x) * ss(1.27, 1.335, y) * .75
    for n, w in (('hips', 1 - a), ('spine', a * (1 - b)), ('chest', a * b * (1 - c) * (1 - cl)), ('neck', a * b * c * (1 - h_)), ('head', a * b * c * h_)): W[:, ix[n]] += core * w
    for sd, sg in (('L', g.x >= 0), ('R', g.x < 0)):
        W[:, ix['clav' + sd]] += core * a * b * (1 - c) * cl * sg; q = np.stack([m.x, m.y, m.z], 1)
        def al(a_, b_, w_): ax_ = A[b_] - A[a_]; ax_ = ax_ / np.linalg.norm(ax_); return ss(-w_, w_, (q - A[b_]) @ ax_)
        f_, k = al('arm', 'fore', .022), al('fore', 'hand', .014); W[:, ix['arm' + sd]] += wa * sg * (1 - f_); W[:, ix['fore' + sd]] += wa * sg * f_ * (1 - k); W[:, ix['hand' + sd]] += wa * sg * f_ * k; f_, k = al('leg', 'shin', .034), al('shin', 'foot', .022); W[:, ix['leg' + sd]] += wl * sg * (1 - f_); W[:, ix['shin' + sd]] += wl * sg * f_ * (1 - k); W[:, ix['foot' + sd]] += wl * sg * f_ * k
    import scipy.sparse as sp; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); M_ = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v),) * 2).tocsr(); M_ = sp.diags(1 / np.maximum(np.asarray(M_.sum(1)).ravel(), 1)) @ M_
    for _ in range(3): W = .5 * W + .5 * (M_ @ W)
    keep = np.argsort(-W, 1)[:, :4]; Z = np.zeros_like(W); np.put_along_axis(Z, keep, np.take_along_axis(W, keep, 1), 1); return Z / Z.sum(1, keepdims=True)
def bind(o, W):
    for i, n in enumerate(names):
        w = W[:, i]; j = np.nonzero(w > .004)[0]
        if len(j): vg = o.vertex_groups.new(name=n); [vg.add([int(q)], float(w[q]), 'REPLACE') for q in j]
for o, name in objs:
    v, t = arrays(o); W = np.zeros((len(v), len(names)), F)
    if name == 'body': W = weigh(v, t)
    elif name == 'hands': W[:, ix['handL']] = v[:, 0] > 0; W[:, ix['handR']] = v[:, 0] <= 0
    elif name == 'head': k = ss(1.43, 1.50, v[:, 1]); W[:, ix['head']] = k; W[:, ix['neck']] = 1 - k
    else: W[:, ix['head']] = 1
    bind(o, W)
W = np.zeros((off, len(names)), F); W[np.arange(off), [ix[b] for b in bb]] = 1; bind(metal, W)

# ---- pictures: bleed the edges outward so no seams show, then one material for everything
i = ndimage.distance_transform_edt(~have, return_distances=False, return_indices=True); base, orm, nrm = base[i[0], i[1]], orm[i[0], i[1]], nrm[i[0], i[1]]; srgb = np.where(base <= .0031308, base * 12.92, 1.055 * np.maximum(base, 1e-9) ** (1 / 2.4) - .055)
for n, a, s in (('base', srgb, 2048), ('orm', orm, 1024), ('normal', nrm, 2048)): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize((s, s), Image.BOX) if s != SZ else im; im.save(f'{OUT}/dancer_{n}.png', compress_level=1)
mat = bpy.data.materials.new('porcelain'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; mat.use_backface_culling = True
def tex(n, cs): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{OUT}/dancer_{n}.png'); t.image.colorspace_settings.name = cs; return t
nt.links.new(tex('base', 'sRGB').outputs[0], bs.inputs['Base Color']); q = tex('orm', 'Non-Color'); sp_ = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(q.outputs[0], sp_.inputs[0]); nt.links.new(sp_.outputs[1], bs.inputs['Roughness']); nt.links.new(sp_.outputs[2], bs.inputs['Metallic']); q = tex('normal', 'Non-Color'); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(q.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
allo = [o for o, _ in objs] + [metal]
for o in allo: o.data.validate(); o.data.materials.clear(); o.data.materials.append(mat); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); [setattr(l, 'name', 'UVMap') for l in o.data.uv_layers]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in allo]; bpy.context.view_layer.objects.active = allo[0]; bpy.ops.object.join(); o = allo[0]; o.name = 'dancer'; o.parent = rig; md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/dancer.blend'); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/dancer.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=86, export_yup=True, export_apply=False, export_animations=False, export_skins=True, export_materials='EXPORT', export_tangents=False)
say('done', os.path.getsize(f'{OUT}/dancer.glb') // 1024, 'KB', len(o.data.vertices), 'verts', len(o.data.polygons), 'tris')
