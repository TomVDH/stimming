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
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import model  # noqa: E402
import shop  # noqa: E402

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
# The room behind the glass, and the crates that stay in the toy.
room = paint('room', (.55, .54, .5), .9)
A, B = -6.5, -.3
slab = [(A, A), (B, A), (B, -1.72), (-1.72, B), (A, B)]
for q in ([(x, .3, z) for x, z in slab], [(x, 2.85, z) for x, z in slab],
          [(A, .3, A), (B, .3, A), (B, 2.85, A), (A, 2.85, A)], [(A, .3, A), (A, .3, B), (A, 2.85, B), (A, 2.85, A)]):
    mesh('room', [model.world(v) for v in q], [tuple(range(len(q)))], room)
crate = model.Part()
crate.box((.08, 0, -2.98), (.52, .64, -2.1), 0)
crate.object('crates').data.materials.append(paint('crate', (.2, .05, .05), .6))

# Never clear the empty slots of a kept mesh: that resets the material of each face.
# The snow's skin takes most of the time: keep the meshes until a model file changes.
kept, sources = ctx / 'model.blend', [Path(model.__file__), Path(shop.__file__)]
if kept.exists() and all(kept.stat().st_mtime > f.stat().st_mtime for f in sources):
    with bpy.data.libraries.load(str(kept)) as (_, to):
        to.objects = ['hard', 'snow', 'crumbs', 'shop', 'shopsnow']
    hard, snow, fine, front, drift = to.objects
    for o in to.objects:
        bpy.context.collection.objects.link(o)
else:
    hard, snow, fine = model.build()
    front, drift = shop.hard(), shop.snow()
    bpy.data.libraries.write(str(kept), {hard, snow, fine, front, drift})
for m in (paint('iron', (.03, .031, .034), .42), paint('wood', (.15, .125, .1), .85), paint('tin', (.023, .069, .046), .55)):
    hard.data.materials.append(m)
flake = paint('snow', (.82, .85, .9), .9)
snow.data.materials.append(flake)
fine.data.materials.append(flake)
drift.data.materials.append(flake)
for name, rgb, rough, *_ in shop.KINDS:
    front.data.materials.append(paint(name, rgb, rough))
for o in (hard, snow, fine, front, drift):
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


def panel(frame, x0, x1, y0, y1, z, nits, down=False):
    """A sheet that gives light on one side. Lamps shine through it."""
    q = [(x0, z, y1), (x1, z, y1), (x1, z, y0), (x0, z, y0)] if down else [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    if down:
        q = q[::-1]
    o = mesh('panel', [model.world(frame @ Vector(p)) for p in q], [(0, 1, 2, 3)], paint('panel', (1, 1, 1), 1, nits))
    o.visible_camera = o.visible_shadow = False
    return o


HERE, SIDE, DOOR = Matrix.Identity(4), shop.SIDE, shop.DOOR


def beam(frame, x, y, deep, candela):
    return lamp(frame @ Vector((x, y, -deep)), candela, .25, 'SPOT', frame @ Vector((x, y, 5)), 1.25, .25)


# The first lamps in a group are spots with the cone of three.js. The rest shine all round.
groups = {
    'street': [lamp(a, k, .12, 'SPOT', b, 1.05, .5) for a, b, k in (
        ((-11.6, 7.02, 5.5), (-11.6, 0, 5.9), 130), ((-25, 7.02, 5.5), (-25, 0, 5.9), 90),
        ((5.5, 7.02, -8.2), (5.9, 0, -7.6), 170), ((5.5, 7.02, -23), (5.9, 0, -23), 90))],
    'tubes': [beam(HERE, -4.25, 2.78, 1.5, 150), beam(SIDE, 4.25, 2.78, 1.7, 150), beam(DOOR, 0, 2.7, 2.1, 170),
              lamp((-4.2, 2.4, -1.25), 32, .2), lamp((-1.9, 2.4, -4.2), 49, .2)]
    + [panel(f, x, x + 1.96, .7, 2.7, .002, 2.5) for f, x in ((HERE, -6.255), (HERE, -4.205), (SIDE, 2.245), (SIDE, 4.295))]
    + [panel(DOOR, a, b, .7, 2.55, .002, 2.2) for a, b in ((-1.27, -.62), (-.43, .43), (.62, 1.27))],
    'sign': [panel(HERE, -6.36, -1.19, 2.83, 3.476, .2985, 2.6), panel(SIDE, 1.19, 6.36, 2.83, 3.476, .2985, 2.6),
             panel(DOOR, -1.0, 1.0, 2.83, 3.476, .738, 1.3), panel(DOOR, -.725, .725, .26, .48, 2.733, 12, True)],
    'neon': [panel(HERE, -3.935, -2.585, 2.08, 2.56, .003, 18)],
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
    scene.render.resolution_x, scene.render.resolution_y = 960, 720
    shots = {'door': ((2.2, 1.7, 5.2), (-1.6, 1.75, -.4), 44), 'window': ((-3.6, 1.6, 4.4), (-4, 1.9, 0), 46), 'step': ((1.6, 2.4, 2.6), (-1, 1.5, -1.1), 52), 'over': ((3.4, 5.6, 6.4), (-2, 2.9, -.6), 40), 'news': ((-4.9, 1.35, 1.7), (-6.1, .85, .36), 44)}
    # Day shows the shape. Night shows the light.
    for day in ((True, False) if len(rest) < 2 else (rest[1] == 'day',)):
        for k, set_ in groups.items():
            for o in set_:
                o.hide_render = day
        sky.inputs[1].default_value = 1 if day else .02
        for name, (pos, aim, fov) in shots.items():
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
