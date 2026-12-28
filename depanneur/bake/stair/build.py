"""Blender -b -P depanneur/bake/stair/build.py -- <context folder> <out folder> [look | bake] [samples]
look renders the model by the photographs. bake writes stair.bin.gz and wall.png.
The context folder comes from the toy: context.bin, context.json, snowgrid.bin.
"""
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import model  # noqa: E402

ctx, out, mode, *rest = sys.argv[sys.argv.index('--') + 1:]
ctx, out = Path(ctx), Path(out)
samples = int(rest[0]) if rest else 128
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'METAL'
scene.cycles.device = 'GPU'


def paint(name, rgb, rough=.7, glow=0.0, one_sided=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    s = t.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*rgb, 1)
    s.inputs['Roughness'].default_value = rough
    if glow:
        t.nodes.remove(s)
        e = t.nodes.new('ShaderNodeEmission')
        e.inputs['Strength'].default_value = glow
        g, x, c = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeBsdfTransparent')
        t.links.new(g.outputs['Backfacing'], x.inputs[0])
        t.links.new(e.outputs[0], x.inputs[1])
        t.links.new(c.outputs[0], x.inputs[2])
        t.links.new(x.outputs[0], t.nodes['Material Output'].inputs['Surface'])
    return m


def mesh(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(mat)
    bpy.context.collection.objects.link(o)
    return o


# --- The set round the stair -------------------------------------------------
info = json.loads((ctx / 'context.json').read_text())
data = np.fromfile(ctx / 'context.bin', np.float32)
for k, part in enumerate(info['parts']):
    if part['clear'] or part['glow']:
        continue
    p = data[part['at']:part['at'] + part['n']].reshape(-1, 3)
    p = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
    mesh(f'set{k}', p.tolist(), np.arange(len(p)).reshape(-1, 3).tolist(), paint(f'set{k}', part['color'], .9))
g = info['grid']
grid = np.fromfile(ctx / 'snowgrid.bin', np.float32).reshape(g['nz'], g['nx'])[::2, ::2]
nz, nx = grid.shape
xs, zs = g['x0'] + np.arange(nx) * .1 + .05, g['z0'] + np.arange(nz) * .1 + .05
gx, gz = np.meshgrid(xs, zs)
v = np.stack([gx, -gz, grid], -1).reshape(-1, 3)
i, j = np.meshgrid(np.arange(nx - 1), np.arange(nz - 1))
a = (j * nx + i).ravel()
white = paint('ground', (.78, .8, .84), .9)
ground = mesh('ground', v.tolist(), np.stack([a, a + nx, a + nx + 1, a + 1], 1).tolist(), white)
ground.data.shade_smooth()
mesh('street', [(-27, -20, .12), (-11, -20, .12), (-11, 0, .12), (-27, 0, .12)], [(0, 1, 2, 3)], white)
# The shop's front: a wall with the hole of its glass, and the canopy over it.
green = paint('shop', (.017, .06, .034), .7)
x0, x1, y0, y1 = -6.3, -2.2, .7, 2.75
for a0, a1, b0, b1 in ((-6.6, x0, 0, 3.6), (x1, 0, 0, 3.6), (x0, x1, 0, y0), (x0, x1, y1, 3.6)):
    mesh('front', [(a0, .02, b0), (a1, .02, b0), (a1, .02, b1), (a0, .02, b1)], [(0, 1, 2, 3)], green)
canopy = model.Part()
canopy.box((-6.62, 2.77, 0), (-.2, 3.4, .32), 0)
canopy.object('canopy').data.materials.append(paint('sign', (.6, .58, .52), .6))

# The snow's skin takes most of the time: keep the meshes until model.py changes.
kept, source = ctx / 'model.blend', Path(model.__file__)
if kept.exists() and kept.stat().st_mtime > source.stat().st_mtime:
    with bpy.data.libraries.load(str(kept)) as (_, to):
        to.objects = ['hard', 'snow', 'crumbs']
    hard, snow, fine = to.objects
    for o in to.objects:
        bpy.context.collection.objects.link(o)
        o.data.materials.clear()
else:
    hard, snow, fine = model.build()
    bpy.data.libraries.write(str(kept), {hard, snow, fine})
for m in (paint('iron', (.03, .031, .034), .42), paint('wood', (.15, .125, .1), .85), paint('tin', (.023, .069, .046), .55)):
    hard.data.materials.append(m)
flake = paint('snow', (.82, .85, .9), .9)
snow.data.materials.append(flake)
fine.data.materials.append(flake)
for o in (hard, snow, fine):
    o.data.calc_loop_triangles()
    print(o.name, len(o.data.vertices), 'verts', len(o.data.loop_triangles), 'tris')


# --- The lights, one set for each level in the toy ---------------------------
def lamp(at, candela, size, kind='POINT', aim=None, half=0.0, blend=0.0):
    # A Blender watt over 4 pi is a three.js candela: both then give the same radiance.
    d = bpy.data.lights.new('lamp', kind)
    d.energy, d.shadow_soft_size = candela * 4 * math.pi, size
    if kind == 'SPOT':
        d.spot_size, d.spot_blend = half * 2, blend
    o = bpy.data.objects.new('lamp', d)
    o.location = model.world(at)
    if aim:
        o.rotation_euler = (Vector(model.world(aim)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    return o


def panel(cx, cy, cz, w, h, tip, nits):
    n, up = Vector((0, -math.sin(tip), math.cos(tip))), Vector((0, math.cos(tip), math.sin(tip)))
    c = Vector((cx, cy, cz))
    q = [c + Vector((sx * w / 2, 0, 0)) + up * (sy * h / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    o = mesh('panel', [model.world(p) for p in q], [(0, 1, 2, 3)], paint('panel', (1, 1, 1), 1, nits))
    o.visible_camera = False
    return o


groups = {
    'street': [lamp((-11.6, 7.02, 5.5), 130, .12, 'SPOT', (-11.6, 0, 5.9), 1.05, .5), lamp((-25, 7.02, 5.5), 90, .12, 'SPOT', (-25, 0, 5.9), 1.05, .5)],
    'tubes': [lamp((-4.25, 2.78, -1.5), 150, .25, 'SPOT', (-4.25, 2.78, 5), 1.25, .25), panel(-4.25, 1.7, .04, 4.1, 2, .3, 2.5)],
    'sign': [panel(-4.25, 3.15, .36, 4.1, .6, .7, 2.6)],
    'neon': [panel(-3.26, 2.32, .09, 1.35, .48, .63, 18)],
    'sky': [],
}
scene.world = bpy.data.worlds.new('sky')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']


def only(name, tint=None):
    for k, set_ in groups.items():
        for o in set_:
            o.hide_render = name is not None and k != name
    sky.inputs[0].default_value = (1, 1, 1, 1)
    sky.inputs[1].default_value = 1 if name == 'sky' else 0 if name else .02


if mode == 'look':
    only(None)
    tint = {'street': (1, .6, .26), 'tubes': (.85, .95, .82), 'sign': (1, .93, .75), 'neon': (1, .06, .03)}
    for k, set_ in groups.items():
        for o in set_:
            if o.type == 'LIGHT':
                o.data.color = tint[k]
            else:
                o.data.materials[0].node_tree.nodes['Emission'].inputs['Color'].default_value = (*tint[k], 1)
    scene.cycles.samples, scene.cycles.use_denoising = samples, True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = 1.2
    scene.render.resolution_x, scene.render.resolution_y = 1200, 900
    shots = {'far': ((-4.6, 2.6, 8.6), (-7.5, 2.35, .8), 36), 'left': ((-9.4, 1.6, 7.4), (-7.2, 1.9, .8), 40), 'near': ((-5.2, 1.5, 4.6), (-6.5, 1.1, 1.4), 40), 'top': ((-7.4, 5.3, 4.4), (-8.4, 3.9, .8), 42)}
    # Day shows the shape. Night shows the light.
    for day in (True, False):
        for k, set_ in groups.items():
            for o in set_:
                o.hide_render = day
        sky.inputs[1].default_value = 1 if day else .02
        for name, (pos, aim, fov) in shots.items():
            if not day and name == 'top':
                continue
            cam = bpy.data.cameras.new(name)
            cam.sensor_fit, cam.angle = 'VERTICAL', math.radians(fov)
            o = bpy.data.objects.new(name, cam)
            o.location = model.world(pos)
            o.rotation_euler = (Vector(model.world(aim)) - o.location).to_track_quat('-Z', 'Y').to_euler()
            bpy.context.collection.objects.link(o)
            scene.camera = o
            scene.view_settings.exposure = -.4 if day else 1.2
            scene.render.filepath = str(out / f"look-{'day' if day else 'night'}-{name}.png")
            bpy.ops.render.render(write_still=True)
    sys.exit()

exec((Path(__file__).resolve().parent / 'light.py').read_text())
