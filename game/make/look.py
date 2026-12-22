"""Quick look at sculpted parts with Cycles. look.py out.png view parts..."""
import bpy, numpy as np, sys, math
def clear(): bpy.ops.wm.read_factory_settings(use_empty=True)
def add(name, v, t, col, rough=.35, metal=0., smooth=True, vcol=None):
    me = bpy.data.meshes.new(name); me.from_pydata([(float(a), float(-c), float(b)) for a, b, c in v], [], t.tolist()); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if vcol is not None: at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([vcol, np.ones((len(vcol), 1))], 1).astype(np.float32).ravel()); n = m.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'c'; m.node_tree.links.new(n.outputs['Color'], b.inputs['Base Color'])
    me.materials.append(m); return ob
def light(kind, loc, e, size, col=(1, 1, 1), at=(0, 0, 1)):
    l = bpy.data.lights.new(kind, 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new(kind, l); o.location = loc; d = np.array(at) - np.array(loc); o.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2); bpy.context.scene.collection.objects.link(o)
def shot(out, eye, at, fov, w, h, samples=24, bg=(.012, .009, .035)):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.angle = math.radians(fov); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; e, a = np.array((eye[0], -eye[2], eye[1]), float), np.array((at[0], -at[2], at[1]), float); d = a - e; o.location = e; o.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2)
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (*[v * 6 for v in bg], 1)
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'AgX'; s.render.filepath = out; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
