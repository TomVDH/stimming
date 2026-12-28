# Makes one seamless tile of old three-tab asphalt shingles, and bakes it to two pictures for the page.
#   Blender -b --factory-startup -P roof.py -- make <out.blend>
#   Blender -b <roof.blend> -P roof.py -- bake <folder> [pixels]
# Open the file in Blender's window to tune it, save it, then bake again.
# The tile is 2.44 m wide and 2.28 m up the slope: eight tabs and sixteen rows. x runs level, y up the slope.
# shingle-tone.webp: red the grey tone, green a number for each tab, blue the height.
# shingle-form.webp: red and green the normal, blue the open sky (ambient occlusion).
import bpy, math, os, random, sys
import numpy as np
from mathutils import Vector

MODE, OUT, *REST = sys.argv[sys.argv.index('--') + 1:]
TAB, ROW, ACROSS, ROWS = 0.305, 0.1425, 8, 16
W, H = TAB * ACROSS, ROW * ROWS
TOP = 0.022
SANCTUS = os.path.expanduser('~/Library/Application Support/Blender/%d.%d/scripts/addons/Sanctus-Library/lib/' % bpy.app.version[:2])


def tab_mesh(r):
    """One tab: worn edges, a corner that curls now and then, and a butt edge with thickness."""
    nx, ny, wide, long = 14, 9, TAB - 0.0075, ROW * 1.42
    curl = [r.uniform(0.004, 0.013) if r.random() < 0.10 else r.uniform(0, 0.0015) for _ in (0, 1)]
    wob, chip = [r.uniform(-0.0016, 0.0016) for _ in range(nx + 1)], r.random() < 0.10 and r.choice((0, nx))
    v, f = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, t = (i / nx - 0.5) * wide, j / ny
            y = t * long + (wob[i] * (1 - t) if j < 3 else 0)
            if chip is not False and j == 0 and abs(i - chip) < 2:
                y += 0.011 * (1 - abs(i - chip) / 2)
            z = 0.0085 * (1 - t) ** 1.0 + 0.0004 * math.sin(i * 1.7)
            for k, side in enumerate((i / nx, 1 - i / nx)):
                z += curl[k] * max(0, 1 - side * 3.2) ** 2 * max(0, 1 - t * 2.6) ** 2
            v.append((x, y, z))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            f.append((a, a + 1, a + nx + 2, a + nx + 1))
    # The edges go down to the row under them.
    rim = [i for i in range(nx + 1)] + [(j + 1) * (nx + 1) - 1 for j in range(1, ny + 1)]
    left = [j * (nx + 1) for j in range(ny, -1, -1)]
    for run in (rim, left):
        base = len(v)
        v += [(v[k][0], v[k][1], v[k][2] - 0.0042) for k in run]
        f += [(run[k], base + k, base + k + 1, run[k + 1]) for k in range(len(run) - 1)]
    me = bpy.data.meshes.new('Tab')
    me.from_pydata(v, [], f)
    me.polygons.foreach_set('use_smooth', [True] * len(f))
    return me


def material():
    """Granules in tar. Each object's colour holds its tone and its number."""
    m = bpy.data.materials.new('Asphalt shingle')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()

    def new(kind, inputs=None, **kw):
        n = t.nodes.new(kind)
        for k, x in kw.items():
            setattr(n, k, x)
        for k, x in (inputs or {}).items():
            if isinstance(x, bpy.types.NodeSocket):
                t.links.new(x, n.inputs[k])
            else:
                n.inputs[k].default_value = x
        return n
    math_ = lambda op, a, b=0.0: new('ShaderNodeMath', {0: a, 1: b}, operation=op).outputs[0]
    ramp = lambda x, lo, hi, a=0.0, b=1.0: new('ShaderNodeMapRange', {'Value': x, 'From Min': lo, 'From Max': hi, 'To Min': a, 'To Max': b}, interpolation_type='SMOOTHSTEP').outputs[0]
    at, own = new('ShaderNodeTexCoord').outputs['Object'], new('ShaderNodeSeparateColor', {'Color': new('ShaderNodeObjectInfo').outputs['Color']})
    # Each tab reads its own part of the noise.
    place = new('ShaderNodeVectorMath', {0: at, 1: new('ShaderNodeCombineXYZ', {'Z': math_('MULTIPLY', own.outputs[1], 7.0)}).outputs[0]}, operation='ADD').outputs[0]
    grain = new('ShaderNodeTexVoronoi', {'Vector': place, 'Scale': 520.0})
    stone = new('ShaderNodeSeparateColor', {'Color': grain.outputs['Color']}).outputs[0]
    coarse = new('ShaderNodeTexNoise', {'Vector': place, 'Scale': 38.0, 'Detail': 5.0, 'Roughness': 0.65}).outputs[0]
    broad = new('ShaderNodeTexNoise', {'Vector': place, 'Scale': 7.0, 'Detail': 3.0}).outputs[0]
    # Dark, middle and pale stones. A few are nearly white.
    tone = math_('ADD', ramp(stone, 0.0, 0.85, 0.30, 0.62), ramp(stone, 0.93, 1.0, 0.0, 0.30))
    tone = math_('MULTIPLY', tone, ramp(coarse, 0.30, 0.72, 0.72, 1.18))
    tone = math_('MULTIPLY', tone, ramp(broad, 0.3, 0.7, 0.88, 1.10))
    tone = math_('MULTIPLY', tone, own.outputs[0])
    # Rain takes the stones off the lower edge, so bare tar shows there.
    y = new('ShaderNodeSeparateXYZ', {'Vector': at}).outputs[1]
    bare = math_('MULTIPLY', ramp(y, 0.020, 0.001), ramp(coarse, 0.42, 0.60))
    tone = new('ShaderNodeMix', {0: bare, 2: tone, 3: 0.20}, data_type='FLOAT').outputs[0]
    # The row above throws dirt on the top of the row under it.
    tone = math_('MULTIPLY', tone, ramp(y, ROW * 0.80, ROW * 1.02, 1.0, 0.62))
    lump = math_('ADD', math_('MULTIPLY', ramp(grain.outputs['Distance'], 0.0, 0.6, 1.0, 0.0), 0.55), math_('MULTIPLY', coarse, 0.8))
    bump = new('ShaderNodeBump', {'Height': math_('MULTIPLY', lump, math_('SUBTRACT', 1.0, math_('MULTIPLY', bare, 0.8))), 'Strength': 0.55, 'Distance': 0.0011})
    grey = new('ShaderNodeCombineColor', {0: tone, 1: tone, 2: math_('MULTIPLY', tone, 0.98)}).outputs[0]
    paint = new('ShaderNodeBsdfPrincipled', {'Base Color': grey, 'Roughness': 0.93, 'Normal': bump.outputs[0], 'Specular IOR Level': 0.25})
    out = new('ShaderNodeOutputMaterial', {'Surface': paint.outputs[0]})
    # These three give their light to the bake.
    z = new('ShaderNodeSeparateXYZ', {'Vector': new('ShaderNodeNewGeometry').outputs['Position']}).outputs[2]
    first = new('ShaderNodeCombineColor', {0: tone, 1: own.outputs[1], 2: math_('ADD', math_('DIVIDE', z, TOP), math_('MULTIPLY', lump, 0.035))}, name='bake tone')
    half = new('ShaderNodeVectorMath', {0: bump.outputs[0], 1: (0.5, 0.5, 0.5), 2: (0.5, 0.5, 0.5)}, operation='MULTIPLY_ADD')
    split = new('ShaderNodeSeparateXYZ', {'Vector': half.outputs[0]})
    sky = new('ShaderNodeAmbientOcclusion', {'Distance': 0.03, 'Normal': bump.outputs[0]}, samples=16)
    second = new('ShaderNodeCombineColor', {0: split.outputs[0], 1: split.outputs[1], 2: sky.outputs['AO']}, name='bake form')
    for i, n in enumerate((first, second)):
        n.location = (900, -300 - 200 * i)
        n.label = n.name
    glow = new('ShaderNodeEmission', name='bake light')
    glow.location, paint.location, out.location = (1150, -300), (900, 100), (1400, 0)
    return m


def moss():
    """Sanctus's moss, if the add-on is here: a sheet to try it on, beside the tile. The page mixes its own moss by height."""
    path = SANCTUS + 'smodules/smart modules/moss_ao.blend'
    if not os.path.exists(path):
        return
    with bpy.data.libraries.load(path) as (a, b):
        b.materials = a.materials
    me = bpy.data.meshes.new('Moss sample')
    me.from_pydata([(W + 0.4, 0, 0), (W + 1.6, 0, 0), (W + 1.6, 1.2, 0), (W + 0.4, 1.2, 0)], [], [(0, 1, 2, 3)])
    me.materials.append(b.materials[0])
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('Moss sample', me))


def make():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene, r, m = bpy.context.scene, random.Random(77), material()
    tile, near = bpy.data.collections.new('Tile'), bpy.data.collections.new('Neighbours')
    scene.collection.children.link(tile)
    scene.collection.children.link(near)
    shapes = [tab_mesh(r) for _ in range(22)]
    for me in shapes:
        me.materials.append(m)
    for i in range(ROWS):
        shade = r.random()
        for k in range(ACROSS):
            if r.random() < 0.3:
                shade = r.random()
            ob = bpy.data.objects.new(f'Tab {i} {k}', r.choice(shapes))
            # Height rises row by row nowhere: each tab leans on the one under it.
            ob.location = ((k + 0.5 + (0.5 if i % 2 else 0)) * TAB + r.uniform(-0.0012, 0.0012), i * ROW + r.uniform(-0.002, 0.002), 0.0045 + r.uniform(0, 0.0008))
            ob.rotation_euler.z = r.uniform(-0.005, 0.005)
            ob.color = (0.80 + 0.34 * (0.7 * shade + 0.3 * r.random()), r.random(), 0, 1)
            tile.objects.link(ob)
    # Copies round the tile make its edges meet.
    for ob in list(tile.objects):
        for dx in (-W, 0, W):
            for dy in (-H, 0, H):
                x, y = ob.location.x + dx, ob.location.y + dy
                if (dx or dy) and -TAB < x < W + TAB and -2 * ROW < y < H + ROW:
                    c = ob.copy()
                    c.location.x, c.location.y = x, y
                    near.objects.link(c)
    felt = bpy.data.meshes.new('Felt')
    felt.from_pydata([(-1, -1, 0), (W + 1, -1, 0), (W + 1, H + 1, 0), (-1, H + 1, 0)], [], [(0, 1, 2, 3)])
    felt.materials.append(m)
    under = bpy.data.objects.new('Felt', felt)
    under.color = (0.35, 0.5, 0, 1)
    scene.collection.objects.link(under)
    cam = bpy.data.objects.new('Bake camera', bpy.data.cameras.new('Bake camera'))
    cam.data.type, cam.data.ortho_scale, cam.location = 'ORTHO', W, (W / 2, H / 2, 1)
    sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    sun.data.energy, sun.rotation_euler = 4, (math.radians(58), 0, math.radians(35))
    for ob in (cam, sun):
        scene.collection.objects.link(ob)
    scene.camera = cam
    world = scene.world = bpy.data.worlds.new('Sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.45, 0.55, 0.7, 1)
    scene.render.engine, scene.render.resolution_x, scene.render.resolution_y = 'CYCLES', 1024, 1024
    scene.render.pixel_aspect_x, scene.render.pixel_aspect_y = 1, H / W
    moss()
    bpy.ops.wm.save_as_mainfile(filepath=OUT)
    print('ROOF', len(tile.objects), 'tabs,', len(near.objects), 'copies')


def bake(folder, size):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage, scene.cycles.samples, scene.cycles.use_denoising = 100, 48, False
    scene.view_settings.view_transform, scene.view_settings.look = 'Raw', 'None'
    scene.render.pixel_aspect_x, scene.render.pixel_aspect_y = 1, H / W
    # The tile is small, so the CPU bakes it in seconds. A new Metal kernel takes minutes.
    scene.cycles.device = 'CPU'
    t = bpy.data.materials['Asphalt shingle'].node_tree
    out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    for name in ('tone', 'form'):
        t.links.new(t.nodes[f'bake {name}'].outputs[0], t.nodes['bake light'].inputs[0])
        t.links.new(t.nodes['bake light'].outputs[0], out.inputs[0])
        scene.render.image_settings.file_format, scene.render.image_settings.color_mode = 'PNG', 'RGB'
        scene.render.filepath = os.path.join(folder, f'shingle-{name}.png')
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(scene.render.filepath)
        px = np.array(im.pixels[:]).reshape(-1, 4)[:, :3]
        print('BAKED', name, 'mean', px.mean(0).round(3), 'low', np.percentile(px, 1, 0).round(3), 'high', np.percentile(px, 99, 0).round(3))


if MODE == 'make':
    make()
else:
    bake(OUT, int(REST[0]) if REST else 1024)
