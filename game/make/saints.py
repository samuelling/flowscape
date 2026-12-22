"""The marble saints: a votary and a shield-bearer, each with one lantern eye. Closed forms, because the game slices them. Run: python3 saints.py OUTDIR"""
import bpy, numpy as np, sys, math, time
from PIL import Image, ImageDraw
from scipy import ndimage
from sdf import *
OUT = sys.argv[1]; T0 = time.time(); SZ = 2048; rng = np.random.default_rng(3); G3 = rng.random((32, 32, 32)).astype(F)
def noise(x, y, z): return ndimage.map_coordinates(G3, [np.mod(x, 32), np.mod(y, 32), np.mod(z, 32)], order=1, mode='grid-wrap')
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Mir:
    def __init__(s, g): s.x, s.y, s.z = np.abs(g.x), g.y, g.z
def robe(g, wide=1., lean=0.):                                              # a column of cloth: folds deepen toward the hem
    y = np.clip(g.y / 1.18, 0, 1); x, z = g.x / wide, g.z - lean * y * y; th = np.arctan2(x, z); r = np.sqrt(x * x + z * z * 1.25)
    R = .205 - .075 * ss(0, .62, y) - .012 * np.sin(y * 3.1) + .030 * ss(.70, .92, y) - .085 * ss(.90, 1.02, y) + .05 * ss(.10, 0, y); f = np.abs(np.sin(th * 5.5 + 1.1 * np.sin(y * 2.2) + .5 * np.sin(th * 2))) ** .7 + .5 * np.abs(np.sin(th * 9 + 2.4 * y + 1)) ** .8
    d = r - (R + (.030 * (1 - .72 * y)) * (f - .9)); return np.maximum(np.maximum(d * .62, -g.y), g.y - 1.185)
def hood(g, c=(0, 1.235, .012)):                                             # the veil, with the face in shadow behind it
    d = ell(g, (c[0], c[1], c[2] - .020), (.098, .128, .108)); d = smin(d, ell(g, (0, 1.115, -.020), (.128, .085, .095)), .06); th = np.arctan2(g.x, g.z); d = d - .0045 * np.sin(th * 14 + g.y * 22) * ss(1.24, 1.08, g.y); hole = ell(g, (0, c[1] - .004, .118), (.056, .086, .070)); return cut(d, hole, .012)
def face(g): d = ell(g, (0, 1.236, .018), (.060, .084, .062)); d = smin(d, tube(g, [(0, 1.262, .070), (0, 1.232, .083), (0, 1.221, .087)], [.005, .0055, .0065], 3), .014); m = Mir(g); d = cut(d, ell(m, (.023, 1.246, .086), (.016, .0075, .012)), .010); d = smin(d, tube(m, [(0, 1.196, .075), (.014, 1.196, .070)], [.0052, .0022], 3), .008); return smin(d, ball(g, (0, 1.165, .058), .015), .025)
def votary(g):
    m = Mir(g); d = smin(robe(g), hood(g), .035); d = np.minimum(d, face(g)); d = smin(d, tube(m, [(.120, 1.075, .000), (.150, .930, .035), (.085, .880, .120), (.022, .985, .150)], [.052, .050, .046, .022], 5), .030)                       # sleeves, folded in prayer
    d = np.minimum(d, tube(m, [(.012, .955, .146), (.0105, 1.010, .158), (.0085, 1.062, .160), (.0060, 1.105, .153)], [.0150, .0145, .0105, .0050], 4)); s = tube(m, [(.075, .900, .120), (.082, .780, .125), (.070, .640, .120)], [.040, .030, .006], 4, .5); return smin(d, s, .025)
def bearer(g):
    m = Mir(g); d = smin(robe(g, 1.12), hood(g), .035); d = np.minimum(d, face(g)); d = smin(d, ell(m, (.125, 1.075, -.004), (.072, .050, .066)), .030); d = smin(d, tube(g, [(.135, 1.060, .000), (.185, .930, .030), (.150, .840, .130)], [.050, .046, .030], 5), .025); d = smin(d, tube(g, [(-.135, 1.060, .000), (-.180, .910, .035), (-.130, .800, .130)], [.050, .046, .030], 5), .025); return d
def shield(g):                                                              # a tall door of a shield, pointed like a lancet window
    x, y = np.abs(g.x), g.y; arch = np.sqrt((x + .20) ** 2 + np.maximum(y - .98, 0) ** 2) - .400; d2 = np.maximum(np.maximum(arch, x - .200), .100 - y); bow = g.z - .225 + .9 * g.x * g.x; d = np.maximum(d2, np.abs(bow) - .013); rim = np.maximum(np.abs(d2 + .012) - .012, np.abs(bow) - .022); return np.minimum(smax(d, -9 + 0 * d, .001), rim)
def shield_fine(g):
    x, y = np.abs(g.x), g.y; r = np.hypot(g.x, y - 1.02); a = np.arctan2(g.x, y - 1.02); rose = np.minimum(np.abs(r - .088), np.abs(r - .030)); sp = np.where((r > .03) & (r < .088), np.abs(np.sin(a * 4)) * r * .25, 9.); bars = np.where(y < .90, np.minimum(np.abs(g.x), np.abs(x - .098)), 9.); q = np.minimum(np.minimum(rose, sp), np.minimum(bars, np.where((np.abs(y - .905) < .03), np.abs(y - .905), 9.))); return shield(g) - .008 * ss(.010, .004, q)
def fine(f):
    def F_(g): crack = np.abs(noise(g.x * 9 + 3, g.y * 7, g.z * 9 + 5) - .5); return f(g) + .0022 * ss(.012, .0, crack) + .0009 * (noise(g.x * 70, g.y * 70, g.z * 70) - .5)
    return F_
def paint(kind, f):
    def P_(P):
        g = Pts(P); v = np.abs(noise(g.x * 5 + 7, g.y * 3.2 + noise(g.x * 9, g.y * 9, g.z * 9) * 1.4, g.z * 5) - .5); c = np.tile(V(.74, .715, .70), (len(P), 1)); c = c + (V(.36, .35, .43) - c) * (ss(.05, .0, v) * .55)[:, None]; R = np.full(len(P), .42, F); M = np.zeros(len(P), F); hid = ss(.004, -.004, face(g) - .002) * (g.z > .02) * (np.abs(g.y - 1.235) < .1); c = c + (V(.50, .48, .50) - c) * (hid * .5)[:, None]
        k = (np.abs(noise(g.x * 6 + 1, g.y * 5 + 2, g.z * 6 + 3) - .5) < .006) & (noise(g.x * 2, g.y * 2, g.z * 2 + 8) > .56)
        if kind == 'shield': x, y = np.abs(g.x), g.y; arch = np.sqrt((x + .20) ** 2 + np.maximum(y - .98, 0) ** 2) - .400; d2 = np.maximum(np.maximum(arch, x - .200), .100 - y); k = k | (d2 > -.020) | ((np.abs(np.hypot(g.x, y - 1.02) - .088) < .006) & (g.z > .1)); c = c * V(.62, .60, .66)
        else: hem = np.abs(g.y - .030); k = k | (hem < .009) | ((np.abs(g.y - .058) < .0035))
        c[k] = (.86, .56, .22); R[k] = .30; M[k] = 1; return c, R, M
    return P_
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def obj(n, v, t): me = bpy.data.meshes.new(n); me.from_pydata([(float(a), float(-c), float(b)) for a, b, c in v], [], np.asarray(t).tolist()); me.update(); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
def active(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def arrays(o): me = o.data; v = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); t = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', t); return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1), t.reshape(-1, 3)
base = np.zeros((SZ, SZ, 3), F); orm = np.zeros((SZ, SZ, 3), F); nrm = np.tile(V(.5, .5, 1), (SZ, SZ, 1)); have = np.zeros((SZ, SZ), bool); objs = []
for name, f, fn, lo, hi, vox, tris, (rx, ry, rw, rh) in (('votary', votary, votary, (-.27, -.01, -.27), (.27, 1.37, .27), .0068, 4600, (0, 0, .5, 1)), ('bearer', bearer, bearer, (-.30, -.01, -.27), (.30, 1.37, .27), .0068, 4200, (.5, .32, .5, .68)), ('shield', shield, shield_fine, (-.22, .07, .16), (.22, 1.36, .27), .0055, 1500, (.5, 0, .5, .32))):
    v, t = mesh(f, lo, hi, vox)
    lab = np.arange(len(v));                                                # keep the largest piece only
    for _ in range(60):
        l2 = lab.copy(); m = np.minimum(np.minimum(lab[t[:, 0]], lab[t[:, 1]]), lab[t[:, 2]]); [np.minimum.at(l2, t[:, i], m) for i in range(3)]; l2 = l2[l2]
        if (l2 == lab).all(): break
        lab = l2
    o = obj(name, v, t); active(o); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / len(t); bpy.ops.object.modifier_apply(modifier='d'); v, t = arrays(o); n0 = normals(f, v, .003); FN = fine(fn)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT'); uv = np.empty(len(t) * 6, F); o.data.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2) * V(rw * .99, rh * .99) + V(rx + rw * .005, ry + rh * .005); o.data.uv_layers.active.data.foreach_set('uv', uv.ravel())
    ids = Image.new('I', (SZ, SZ), 0); dr = ImageDraw.Draw(ids); px = np.stack([uv[..., 0] * SZ - .5, (1 - uv[..., 1]) * SZ - .5], -1); [dr.polygon([tuple(p) for p in q], fill=i + 1, outline=i + 1) for i, q in enumerate(px)]
    ids = np.array(ids); yy, xx = np.nonzero(ids); k = ids[yy, xx] - 1; a, b, c = px[k, 0], px[k, 1], px[k, 2]; q = np.stack([xx, yy], 1); den = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); den = np.where(np.abs(den) < 1e-6, 1e-6, den); w1 = np.clip(((q[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (q[:, 1] - a[:, 1])) / den, -.3, 1.3); w2 = np.clip(((b[:, 0] - a[:, 0]) * (q[:, 1] - a[:, 1]) - (q[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / den, -.3, 1.3); w = np.stack([1 - w1 - w2, w1, w2], 1).astype(F); tk = t[k]
    P_ = (v[tk] * w[..., None]).sum(1); N0 = (n0[tk] * w[..., None]).sum(1); N0 /= np.linalg.norm(N0, axis=1, keepdims=True) + 1e-9; e1, e2 = v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; r = np.where(np.abs(r) < 1e-12, 1e-12, r); Tn = ((e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / r[:, None])[k]; Tn = Tn - N0 * (Tn * N0).sum(1, keepdims=True); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True) + 1e-12; Bn = np.cross(N0, Tn) * np.sign(r)[k][:, None]
    n = normals(FN, P_, .0016); c, R_, M_ = paint(name, f)(P_); ao = 1.
    for hh, ww in ((.02, .4), (.05, .35), (.11, .3)): ao = ao - ww * np.clip(1 - f(Pts(P_ + N0 * hh)) / hh, 0, 1)
    base[yy, xx] = c; orm[yy, xx] = np.stack([ao, R_, M_], 1); nrm[yy, xx] = np.stack([(n * Tn).sum(1), (n * Bn).sum(1), np.maximum((n * N0).sum(1), .05)], 1) * .5 + .5; have[yy, xx] = True; objs.append(o); print('%5.1fs' % (time.time() - T0), name, len(v), len(t), flush=True)
i = ndimage.distance_transform_edt(~have, return_distances=False, return_indices=True); base, orm, nrm = base[i[0], i[1]], orm[i[0], i[1]], nrm[i[0], i[1]]; srgb = np.where(base <= .0031308, base * 12.92, 1.055 * np.maximum(base, 1e-9) ** (1 / 2.4) - .055)
for n, a, s in (('base', srgb, 1024), ('orm', orm, 512), ('normal', nrm, 1024)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((s, s), Image.BOX).save(f'{OUT}/saint_{n}.png', compress_level=1)
mat = bpy.data.materials.new('marble'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; mat.use_backface_culling = True
def tex(n, cs): t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{OUT}/saint_{n}.png'); t.image.colorspace_settings.name = cs; return t
nt.links.new(tex('base', 'sRGB').outputs[0], bs.inputs['Base Color']); q = tex('orm', 'Non-Color'); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(q.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], bs.inputs['Roughness']); nt.links.new(sp.outputs[2], bs.inputs['Metallic']); q = tex('normal', 'Non-Color'); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(q.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
for o in objs: o.data.validate(); o.data.materials.clear(); o.data.materials.append(mat); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); [setattr(l, 'name', 'UVMap') for l in o.data.uv_layers]
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/saints.blend'); bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f'{OUT}/saints.glb', export_format='GLB', export_image_format='WEBP', export_image_quality=84, export_yup=True, export_animations=False, export_materials='EXPORT'); print('done %.1fs' % (time.time() - T0))
