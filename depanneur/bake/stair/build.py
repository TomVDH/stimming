"""Blender -b -P depanneur/bake/stair/build.py -- <context folder> <out folder> [look | bake | assembly] [samples] [part]
look renders the model by the photographs. bake writes stair.bin.gz, shop.bin.gz and wall.png,
street.bin.gz and cars.bin.gz. part, shop, street or cars, bakes those files alone.
assembly saves the whole corner as Depanneur.blend, with three pictures.
The context folder comes from the toy: context.bin, context.json, snowgrid.bin.
"""
import json
import math
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

FOLDER = Path(__file__).resolve().parent
sys.path[:0] = [str(FOLDER), str(FOLDER.parents[2] / 'tools/bakedlight')]
from kit import Wall, bake, lamp, mesh, only, paint, panel, start, write_pack, write_sheet  # noqa: E402
import model  # noqa: E402
import shop  # noqa: E402
import things  # noqa: E402
import cars  # noqa: E402

ctx, out, mode, *rest = sys.argv[sys.argv.index('--') + 1:]
ctx, out = Path(ctx), Path(out)
samples = int(rest[0]) if rest else 128
scene = start(samples)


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
# The room behind the glass.
room = paint('room', (.55, .54, .5), .9)
A, B = -6.5, -.3
slab = [(A, A), (B, A), (B, -1.72), (-1.72, B), (A, B)]
for q in ([(x, .3, z) for x, z in slab], [(x, 2.85, z) for x, z in slab],
          [(A, .3, A), (B, .3, A), (B, 2.85, A), (A, 2.85, A)], [(A, .3, A), (A, .3, B), (A, 2.85, B), (A, 2.85, A)]):
    mesh('room', [model.world(v) for v in q], [tuple(range(len(q)))], room)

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
kept, sources = ctx / 'things.blend', [Path(m.__file__) for m in (model, shop, things)]
names = ['gear', 'trees', 'limbsnow', 'thingsnow', 'bags', 'bagsnow']
if kept.exists() and all(kept.stat().st_mtime > f.stat().st_mtime for f in sources):
    with bpy.data.libraries.load(str(kept)) as (_, to):
        to.objects = names
    street = to.objects
    for o in street:
        bpy.context.collection.objects.link(o)
else:
    street = things.build()
    bpy.data.libraries.write(str(kept), set(street))
gear, trees, limbs, caps, bags, bagcaps = street
for name, rgb, rough, *_ in things.KINDS:
    gear.data.materials.append(paint(name, rgb, rough))
trees.data.materials.append(paint('bark', things.KINDS[things.BARK][1], .92))
bags.data.materials.append(paint('plastic', things.KINDS[things.PLASTIC][1], .3))
for o in (limbs, caps, bagcaps):
    o.data.materials.append(flake)
kept, sources = ctx / 'cars.blend', [Path(m.__file__) for m in (model, shop, things, cars)]
names = ['cars', 'carssnow', 'farsnow', 'car', 'carsnow']
if kept.exists() and all(kept.stat().st_mtime > f.stat().st_mtime for f in sources):
    with bpy.data.libraries.load(str(kept)) as (_, to):
        to.objects = names
    parked = to.objects
    for o in parked:
        bpy.context.collection.objects.link(o)
else:
    parked = cars.build()
    bpy.data.libraries.write(str(kept), set(parked))
for o in parked:
    if 'snow' in o.name:
        o.data.materials.append(flake)
        continue
    for name, rgb, rough, *_ in cars.KINDS:
        o.data.materials.append(paint(name, rgb, rough))
for o in (hard, snow, fine, front, drift, *street, *parked):
    o.data.calc_loop_triangles()
    print(o.name, len(o.data.vertices), 'verts', len(o.data.loop_triangles), 'tris')


# --- The lights, one set for each level in the toy ---------------------------
def pane(frame, x0, x1, y0, y1, z, nits, down=False):
    """A lit sheet on one wall. down makes it face the ground."""
    q = [(x0, z, y0), (x1, z, y0), (x1, z, y1), (x0, z, y1)] if down else [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    return panel([frame @ Vector(p) for p in q], nits)


HERE, SIDE, DOOR = Matrix.Identity(4), shop.SIDE, shop.DOOR


def beam(frame, x, y, deep, candela):
    return lamp(frame @ Vector((x, y, -deep)), candela, .25, frame @ Vector((x, y, 5)), 1.25, .25)


groups = {
    'street': [lamp(a, k, .12, b, 1.05, .7) for a, b, k in (
        ((-11.6, 7.02, 5.5), (-11.6, 0, 5.9), 130), ((-25, 7.02, 5.5), (-25, 0, 5.9), 90),
        ((5.5, 7.02, -8.2), (5.9, 0, -7.6), 170), ((5.5, 7.02, -23), (5.9, 0, -23), 90))],
    'tubes': [beam(HERE, -4.25, 2.78, 1.5, 150), beam(SIDE, 4.25, 2.78, 1.7, 150), beam(DOOR, 0, 2.7, 2.1, 170),
              lamp((-4.2, 2.4, -1.25), 32, .2), lamp((-1.9, 2.4, -4.2), 49, .2)]
    + [pane(f, x, x + 1.96, .7, 2.7, .002, 2.5) for f, x in ((HERE, -6.255), (HERE, -4.205), (SIDE, 2.245), (SIDE, 4.295))]
    + [pane(DOOR, a, b, .7, 2.55, .002, 2.2) for a, b in ((-1.27, -.62), (-.43, .43), (.62, 1.27))],
    'sign': [pane(HERE, -6.36, -1.19, 2.83, 3.476, .2985, 2.6), pane(SIDE, 1.19, 6.36, 2.83, 3.476, .2985, 2.6),
             pane(DOOR, -1.0, 1.0, 2.83, 3.476, .738, 1.3), pane(DOOR, -.725, .725, .26, .48, 2.733, 12, True)],
    'neon': [pane(HERE, -3.935, -2.585, 2.08, 2.56, .003, 18)],
    'sky': [],
}
sky = scene.world.node_tree.nodes['Background']

if mode == 'assembly':
    import assembly
    names = {f'set{k}': p['name'] for k, p in enumerate(info['parts'])}
    around = [o for o in bpy.data.objects if o.name in names]
    for o in around:
        o.name = names[o.name]
    # The toy's own room stands in for the plain one.
    for o in [o for o in bpy.data.objects if o.name.startswith('room')]:
        bpy.data.objects.remove(o)
    assembly.save(ctx, out, samples, groups, {
        'Shop front': [front, drift], 'Stair': [hard, snow, fine], 'Street objects': street, 'Parked cars': parked,
        'Ground snow': [ground, bpy.data.objects['street']], 'Houses, from the toy': around})
    sys.exit()

if mode == 'look':
    only(groups, None)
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
    shots = {'door': ((2.2, 1.7, 5.2), (-1.6, 1.75, -.4), 44), 'window': ((-3.6, 1.6, 4.4), (-4, 1.9, 0), 46), 'step': ((1.6, 2.4, 2.6), (-1, 1.5, -1.1), 52), 'over': ((3.4, 5.6, 6.4), (-2, 2.9, -.6), 40),
             'hydrant': ((-6.3, 1.25, 4.4), (-7.6, .62, 2.75), 36), 'sign': ((-7.7, 2.0, 5.2), (-9.3, 2.0, 3.2), 34), 'crates': ((2.2, 1.1, -1.2), (.3, .5, -2.5), 34), 'bags': ((4.6, 1.3, -2.6), (2.7, .4, -4.1), 34),
             'tree': ((-9.6, 2.2, 8.6), (-15.4, 3.6, 2.5), 48), 'head': ((-9.9, 6.2, 8.2), (-11.6, 6.9, 4.9), 40), 'foot': ((-10.4, 1.3, 4.6), (-11.6, .9, 2.72), 36)}
    shots |= {'red-rear': ((7.6, 1.6, -3.4), (4.5, .6, -8), 44), 'red-side': ((1.2, 1.7, -4.6), (4.5, .6, -7.7), 48), 'red-nose': ((7.2, 1.3, -11.2), (4.6, .55, -8.6), 44), 'grey': ((-9.6, 1.6, 8.6), (-14.4, .6, 4.5), 44),
              'wheel': ((6.6, .75, -5.2), (5.3, .3, -6.6), 40), 'row': ((8.4, 2.2, -9.5), (4.4, .5, -17), 44)}
    if len(rest) > 2:
        shots = {k: shots[k] for k in rest[2].split(',')}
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

# --- The bake ----------------------------------------------------------------
def table(kinds):
    return [{'rgb': c, 'rough': q, 'wear': w, 'metal': m, 'snow': f} for _, c, q, w, m, f in kinds]


part = rest[1] if len(rest) > 1 else ''
if part in ('', 'cars'):
    pairs = [(o, 'POINT', cars.SNOW) if 'snow' in o.name else (o, 'CORNER', None) for o in parked]
    light, _ = bake(groups, [(o, d) for o, d, _ in pairs])
    sizes = [len(o.data.loop_triangles) * 3 for o, *_ in pairs]
    # The near car throws a shadow in the shop's beams: the toy draws it apart.
    write_pack(out / 'cars.bin.gz', groups, pairs, light, near=[sum(sizes[:3]), sum(sizes[3:])], kinds=table(cars.KINDS))
if part in ('', 'street'):
    pairs = [(gear, 'CORNER', None), (trees, 'POINT', things.BARK), (limbs, 'POINT', things.SNOW), (caps, 'POINT', things.SNOW), (bags, 'POINT', things.PLASTIC), (bagcaps, 'POINT', things.SNOW)]
    light, _ = bake(groups, [(o, d) for o, d, _ in pairs])
    sizes = [len(o.data.loop_triangles) * 3 for o, *_ in pairs]
    # The bags throw a shadow in the shop's beams: the toy draws them apart.
    write_pack(out / 'street.bin.gz', groups, pairs, light, bags=[sum(sizes[:4]), sum(sizes[4:])], kinds=table(things.KINDS))
if part in ('street', 'cars'):
    sys.exit()
W, HIGH = 9.5, 7.2
brick = Wall([(-W, 0, 0), (0, 0, 0), (0, HIGH, 0), (-W, HIGH, 0)], (1024, 776), (.15, .055, .04))
light, maps = bake(groups, [(hard, 'CORNER'), (snow, 'POINT'), (fine, 'POINT'), (front, 'CORNER'), (drift, 'POINT')], brick)

# Check the units against three.js at a clear place on the wall: 1.0 is the same light.
x, y = -9.2, .8
v = np.array([x + 11.6, y - 7.02, -5.5])
r = np.linalg.norm(v)
aim = np.array([0, -7.02, .4]) / np.hypot(7.02, .4)
q = np.clip((v @ aim / r - math.cos(1.05)) / (math.cos(1.05 * .3) - math.cos(1.05)), 0, 1)
print('street, three.js direct', 130 * 5.5 / r / (math.pi * r * r) * q * q * (3 - 2 * q), 'bake', maps[0][int(y / HIGH * 776), int((x + W) / W * 1024)])

sheet = write_sheet(out / 'wall.png', maps)
write_pack(out / 'stair.bin.gz', groups, [(hard, 'CORNER', None), (snow, 'POINT', 3), (fine, 'POINT', 3)], light, sheet=sheet)
write_pack(out / 'shop.bin.gz', groups, [(front, 'CORNER', None), (drift, 'POINT', shop.SNOW)], light,
           kinds=table(shop.KINDS))
