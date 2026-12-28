"""Yard trees from detailed models: light trunks, and cards that show four baked sprigs.
Blender -b -P sprigs.py -- bake trees.glb leaf-sprigs.png sprigs.blend
Blender -b shore.blend -P sprigs.py -- plant sprigs.blend trees.blend
Blender -b trees.blend -P sprigs.py -- city sprigs.blend city.blend
The model is Realistic Trees Collection by Jungle Jim, CC BY 4.0. Keep the file itself out of the repo.
"""
from pathlib import Path
import json, math, random, re, sys, tempfile

import bmesh, bpy
import numpy as np
from mathutils import Matrix, Vector

# The model stands this tall, in metres, while it is made. Plants scale it.
TALL = 6.0
# The first model gives the sprigs. A model takes the plain leaves or the warm ones.
MODELS = {'EZTree0.Large': '', 'EZTree0.Medium010': ', warm', 'EZTree1.Large001': '', 'EZTree1.Large009': ', warm'}
# Leaf clusters, limbs and wood triangles, then the metres from the walk where a level ends.
# Each cluster takes a card that faces out and a card that stands across it.
LEVELS = {'near': (130, 22, 460, 90), 'middle': (56, 14, 150, 260), 'far': (24, 4, 60, math.inf)}
# The town's trees: leaf clusters, then the metres from the eye where a level ends.
# Each cluster takes one card that looks at the alley, and the trunk is one flat face.
CITY = {'town': (15, 950), 'city': (8, math.inf)}
# The walk down the lane, in metres.
WALK = 18
# The sheet holds two by two sprigs: two from the front, then two from the side.
TILE, SPREAD = 256, 0.03


def clusters(points, n):
    """Lloyd's method: n middles, and the one that each point is nearest to."""
    rng = np.random.default_rng(3)
    mid = points[rng.choice(len(points), n, replace=False)]
    for _ in range(25):
        own = ((points[:, None] - mid[None]) ** 2).sum(2).argmin(1)
        mid = np.array([points[own == k].mean(0) if (own == k).any() else mid[k] for k in range(n)])
    return mid, own


def flat(image):
    """The leaf's own colour with a cut edge and no light."""
    m = bpy.data.materials.new('Bake')
    m.use_nodes = True
    n, link = m.node_tree.nodes, m.node_tree.links.new
    n.clear()
    tex, cut, glow, clear, mix, out = (n.new(k) for k in ('ShaderNodeTexImage', 'ShaderNodeMath', 'ShaderNodeEmission', 'ShaderNodeBsdfTransparent', 'ShaderNodeMixShader', 'ShaderNodeOutputMaterial'))
    tex.image, cut.operation, cut.inputs[1].default_value = image, 'GREATER_THAN', 0.4
    for a, b in ((tex.outputs['Color'], glow.inputs[0]), (tex.outputs['Alpha'], cut.inputs[0]), (cut.outputs[0], mix.inputs[0]), (clear.outputs[0], mix.inputs[1]), (glow.outputs[0], mix.inputs[2]), (mix.outputs[0], out.inputs[0])):
        link(a, b)
    return m


def shoot(leaf, faces, paint, view, wide):
    """A picture of some leaves along a view. Gives linear colour and cover."""
    scene, me = bpy.context.scene, leaf.data
    at, uv = [], []
    for f in faces:
        for i in me.polygons[f].loop_indices:
            at.append(me.vertices[me.loops[i].vertex_index].co.copy())
            uv.append(me.uv_layers[0].data[i].uv.copy())
    part = bpy.data.meshes.new('Part')
    part.from_pydata(at, [], [(i, i + 1, i + 2) for i in range(0, len(at), 3)])
    layer = part.uv_layers.new()
    for i, k in enumerate(uv):
        layer.data[i].uv = k
    part.materials.append(paint)
    ob = bpy.data.objects.new('Part', part)
    scene.collection.objects.link(ob)
    scene.camera.matrix_world, scene.camera.data.ortho_scale = view, wide * (1 + 2 * SPREAD)
    path = str(Path(tempfile.gettempdir()) / 'sprig.exr')
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(path, check_existing=False)
    n = TILE * 2
    px = np.empty(n * n * 4, np.float32)
    image.pixels.foreach_get(px)
    bpy.data.images.remove(image)
    bpy.data.objects.remove(ob)
    # The picture holds colour times cover.
    return px.reshape(TILE, 2, TILE, 2, 4).mean((1, 3))


def channels(px, mean):
    """Red is tone, green the thin edge, blue wood, alpha cover. One set of numbers with leaf-card.png."""
    a = px[..., 3]
    light = (px[..., :3] @ (0.2126, 0.7152, 0.0722)) / np.maximum(a, 0.02) / mean
    inner, soft = a.copy(), a.copy()
    for _ in range(3):
        for axis in (0, 1):
            soft = (np.roll(soft, 1, axis) + soft + np.roll(soft, -1, axis)) / 3
    out = np.zeros_like(px)
    # leafCard() shows red as red times 1.5 plus 0.36.
    out[..., 0] = np.where(a > 0.05, np.clip((light - 0.36) / 1.5, 0, 1), 0.43)
    out[..., 1] = np.clip((0.92 - soft) * 1.6, 0, 1) * (inner > 0.05)
    out[..., 3] = a
    return out


def fitted(name):
    """The leaves and the wood of one model, TALL high, with its foot at the origin."""
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name.startswith(f'Tree {name}_')]
    all_ = np.array([o.matrix_world @ v.co for o in obs for v in o.data.vertices])
    lo, hi = all_.min(0), all_.max(0)
    fit = Matrix.Scale(TALL / (hi[2] - lo[2]), 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o in obs:
        world = fit @ o.matrix_world
        o.parent = None
        o.data.transform(world)
        o.matrix_world = Matrix()
    return [o for o in obs if 'leaves' in o.name], next(o for o in obs if 'branches' in o.name)


def corners(leaves):
    """The corners of the good leaf triangles, and the number of each in its mesh."""
    co = np.array([o.data.vertices[i].co for o in leaves for f in o.data.polygons for i in f.vertices]).reshape(-1, 3, 3)
    a, b, c = co.transpose(1, 0, 2)
    longest = np.max([np.linalg.norm(p - q, axis=1) for p, q in ((a, b), (b, c), (c, a))], 0)
    # Slivers join two twigs across the air, so they stay out.
    good = np.where(np.linalg.norm(np.cross(b - a, c - a), axis=1) / longest ** 2 > 0.12)[0]
    return co[good], good


def crown_of(tri, n):
    """The leaf clusters of a crown: middles, owners, sizes, the crown's middle, and depth."""
    mid, own = clusters(tri.mean(1), n)
    size = np.array([np.percentile(np.linalg.norm(tri[own == k].reshape(-1, 3) - mid[k], axis=1), 92) for k in range(n)])
    # 0 in the middle of the crown, 1 at its rim.
    deep = np.linalg.norm((mid - (mid.min(0) + mid.max(0)) / 2) / (np.ptp(mid, 0) / 2), axis=1)
    return mid, own, size, Vector((mid.min(0) + mid.max(0)) / 2), deep / np.percentile(deep, 95)


def bake_sheet(leaf, tri, good, sheet):
    """Shoots four sprigs onto one sheet. Gives the mean colour of the leaves."""
    scene, n = bpy.context.scene, LEVELS['near'][0]
    mid, own, size, crown, _ = crown_of(tri, n)
    count = np.bincount(own, minlength=n)
    scene.render.engine, scene.cycles.device, scene.cycles.samples = 'CYCLES', 'CPU', 12
    scene.cycles.transparent_max_bounces, scene.render.film_transparent = 48, True
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = 'OPEN_EXR', 'RGBA'
    scene.render.resolution_x = scene.render.resolution_y = TILE * 2
    cam = scene.camera = bpy.data.objects.new('Eye', bpy.data.cameras.new('Eye'))
    cam.data.type = 'ORTHO'
    scene.collection.objects.link(cam)
    image = next(n for n in leaf.data.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE').image
    paint, shots = flat(image), []
    # The fullest clusters give the pictures, one from each side of the crown.
    best = []
    for k in np.argsort(-count / size ** 2 * (size > np.median(size) * 0.9)):
        way = (Vector(mid[k]) - crown).normalized()
        if all(way.dot(w) < 0.55 for _, w in best):
            best.append((k, way))
        if len(best) == 4:
            break
    for i, (k, way) in enumerate(best):
        # Side sprigs grow up the picture. Front sprigs look at the eye.
        back = way if i < 2 else way.cross(Vector((0, 0, 1))).normalized().cross(way).normalized()
        up = (Vector((0, 0, 1)) - back * back.z).normalized() if i < 2 else way
        right = up.cross(back)
        view = Matrix((right, up, back)).transposed().to_4x4()
        on = np.array([(p @ np.array(right), p @ np.array(up)) for p in tri[own == k].reshape(-1, 3)])
        low, high = on.min(0), on.max(0)
        x, y = (low + high) / 2
        view.translation = right * float(x) + up * float(y) + back * (Vector(mid[k]).dot(back) + 20)
        wide = float((high - low).max())
        # Look once, then move in on the leaves: a stray twig may leave the picture.
        a = shoot(leaf, good[own == k], paint, view, wide)[..., 3]
        ends = [np.searchsorted(np.cumsum(a.sum(axis)) / a.sum(), (0.012, 0.988)) / TILE - 0.5 for axis in (0, 1)]
        step = wide * (1 + 2 * SPREAD)
        view.translation += right * float(ends[0].mean() * step) + up * float(ends[1].mean() * step)
        shot = shoot(leaf, good[own == k], paint, view, max(float(np.ptp(e)) for e in ends) * step)
        # Each sprig keeps a clear border, so its neighbours never show.
        edge = max(2, round(TILE * SPREAD * 0.6))
        for cut in (np.s_[:edge], np.s_[-edge:], np.s_[:, :edge], np.s_[:, -edge:]):
            shot[cut] = 0
        shots.append(shot)
    tint = np.array([(s[..., :3].sum((0, 1)) / s[..., 3].sum()) for s in shots]).mean(0)
    mean = float(tint @ (0.2126, 0.7152, 0.0722))
    print('TINT', tint.round(4), 'cover', [round(float(s[..., 3].mean()), 2) for s in shots])
    tiles = [channels(s, mean) for s in shots]
    # Rows run up from the bottom, as uv does.
    whole = np.concatenate([np.concatenate(tiles[:2], 1), np.concatenate(tiles[2:], 1)], 0)
    save = bpy.data.images.new('Leaf sprigs', TILE * 2, TILE * 2, alpha=True, float_buffer=False)
    save.colorspace_settings.name, save.alpha_mode = 'Non-Color', 'CHANNEL_PACKED'
    save.pixels.foreach_set(whole.astype(np.float32).ravel())
    save.filepath_raw, save.file_format = str(sheet), 'PNG'
    save.save()
    return tint


def limbs_of(wood, keep, most):
    """The thick limbs of the wood, cut down to a number of triangles. The cards hide the rest."""
    ob = wood.copy()
    ob.data = wood.data.copy()
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    left, limbs = set(bm.verts), []
    while left:
        todo, limb = [left.pop()], []
        while todo:
            v = todo.pop()
            limb.append(v)
            for e in v.link_edges:
                o = e.other_vert(v)
                if o in left:
                    left.remove(o)
                    todo.append(o)
        limbs.append(limb)

    def thick(limb):
        at = np.array([v.co for v in limb])
        return sum(f.calc_area() for f in {f for v in limb for f in v.link_faces}) / max(float(np.linalg.norm(np.ptp(at, 0))), 1e-6)
    limbs.sort(key=thick, reverse=True)
    spots, held = [np.array([v.co for v in limb]) for limb in limbs], [0]
    for i in range(1, len(limbs)):
        # A limb stays only where it meets a kept one.
        if len(held) < keep and any(np.linalg.norm(spots[i][:, None] - spots[k][None], axis=2).min() < 0.03 for k in held):
            held.append(i)
    bmesh.ops.delete(bm, geom=[v for i, limb in enumerate(limbs) if i not in held for v in limb], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    slim = ob.modifiers.new('Slim', 'DECIMATE')
    slim.ratio = min(1, most / sum(len(f.vertices) - 2 for f in ob.data.polygons))
    bark = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    # Some limbs stop short of the cut, so the thinnest one goes.
    return bark if len(bark.polygons) <= most * 1.1 or keep < 3 else limbs_of(wood, keep - 1, most)


def made_of(name, at, polys, maps, normals, slots, paints):
    """An object from cards and wood, with its round normals."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(at, [], polys)
    layer, own = mesh.uv_layers.new(), mesh.attributes.new('round', 'FLOAT_VECTOR', 'CORNER')
    layer.data.foreach_set('uv', [c for m in maps for c in m])
    own.data.foreach_set('vector', [c for v in normals for c in v])
    for m in paints:
        mesh.materials.append(m)
    for f, k in zip(mesh.polygons, slots):
        f.material_index = k
    mesh['leaf_cards'], mesh['leaf_sheet'] = True, 'sprigs'
    mesh.update()
    print('SPRIG', name, sum(len(f.vertices) - 2 for f in mesh.polygons), 'triangles')
    return bpy.data.objects.new(name, mesh)


def tree(name, level, tri, wood, paints):
    """One model at one level: its limbs, and two cards for each leaf cluster."""
    n, keep, most, _ = LEVELS[level]
    mid, _, size, crown, deep = crown_of(tri, n)
    bark = limbs_of(wood, keep, most)
    at = [v.co.copy() for v in bark.vertices]
    polys = [tuple(f.vertices) for f in bark.polygons]
    normals = [bark.vertices[i].normal.copy() for f in polys for i in f]
    maps, slots = [(0, 0)] * len(normals), [0] * len(polys)
    rng = random.Random(4)
    for k in range(n):
        here = Vector(mid[k])
        way = ((here - crown).normalized() + Vector((0, 0, 0.12))).normalized()
        for side in (False, True):
            tilt = Vector([rng.gauss(0, 0.24) for _ in range(3)])
            if side:
                up = (way + tilt).normalized()
                across = up.orthogonal().normalized()
                turn = rng.uniform(0, math.pi)
                across = (across * math.cos(turn) + up.cross(across) * math.sin(turn)).normalized()
            else:
                face = (way + tilt).normalized()
                turn = rng.uniform(0, math.tau)
                across = face.orthogonal().normalized()
                across = (across * math.cos(turn) + face.cross(across) * math.sin(turn)).normalized()
                up = face.cross(across)
            half = float(size[k]) * rng.uniform(1.0, 1.16)
            tile, flip = (2 if side else 0) + rng.randrange(2), rng.random() < 0.5
            u0, v0 = (tile % 2) * 0.5, (tile // 2) * 0.5
            first = len(at)
            for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = here + across * x * half + up * y * half
                at.append(p)
                normals.append((p - crown).normalized())
                maps.append((u0 + 0.25 * (1 - x if flip else 1 + x), v0 + 0.25 * (1 + y)))
            polys.append(tuple(range(first, first + 4)))
            # Deep cards lie in shade. A few at the rim are new growth.
            slots.append(1 if deep[k] < 0.62 else 3 if deep[k] > 0.8 and rng.random() < 0.3 else 2)
    return made_of(f'Leaf cards sprig tree {list(MODELS).index(name)} {level}', at, polys, maps, normals, slots, paints)


def city_tree(i, level, tri, paints, word=''):
    """One model for the town. Its -y side looks at the alley."""
    mid, _, size, crown, _ = crown_of(tri, CITY[level][0])
    at, polys = [Vector(p) for p in ((-0.14, 0, 0), (0.14, 0, 0), (0.08, 0, 2.6), (-0.08, 0, 2.6))], [(0, 1, 2, 3)]
    normals, maps, slots = [Vector((0, -1, 0))] * 4, [(0, 0)] * 4, [0]
    rng, low, high = random.Random(i), mid[:, 2].min(), mid[:, 2].max()
    # The far clusters come first, so the near ones lie on top.
    for k in np.argsort(-mid[:, 1]):
        here = Vector(mid[k])
        face = (Vector((0, -1, 0.1)) + (here - crown).normalized() * 0.35).normalized()
        turn = rng.uniform(0, math.tau)
        across = face.orthogonal().normalized()
        across = (across * math.cos(turn) + face.cross(across) * math.sin(turn)).normalized()
        up, half = face.cross(across), float(size[k]) * rng.uniform(1.1, 1.3)
        tile, first = rng.choice((0, 1, 3, 3)), len(at)
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = here + across * x * half + up * y * half
            at.append(p)
            normals.append((p - crown).normalized())
            maps.append(((tile % 2) * 0.5 + 0.25 * (1 + x), (tile // 2) * 0.5 + 0.25 * (1 + y)))
        polys.append(tuple(range(first, first + 4)))
        # The foot of the crown lies in shade. Some of its top is new growth.
        rise = (mid[k][2] - low) / (high - low)
        slots.append(1 if rise < 0.3 else 3 if rise > 0.7 and rng.random() < 0.4 else 2)
    return made_of(f'Leaf cards {word}{level} tree {i}', at, polys, maps, normals, slots, paints)


def paints_of(leaf, kind):
    """The bark's place, then deep, plain and new leaves."""
    made = [bpy.data.materials.get('Sprig bark') or bpy.data.materials.new('Sprig bark')]
    for word, a, b in ((', deep', leaf * 0.42, leaf * 0.5), ('', leaf * 0.9, leaf * 1.1), (', new', leaf * (1.45, 1.35, 1.0), leaf * (1.7, 1.5, 1.05))):
        m = bpy.data.materials.new('Sprig leaves' + kind + word)
        m['tint'] = json.dumps([[round(float(c), 4) for c in k] for k in (a, b)])
        made.append(m)
    return made


def bake(glb, sheet, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        o.hide_render = True
    made, paints = set(), {}
    for name, kind in MODELS.items():
        leaves, wood = fitted(name)
        tri, good = corners(leaves)
        if not paints:
            # The picture's light stands in the scan, so the paint is darker than the scan.
            leaf = bake_sheet(leaves[0], tri, good, sheet) * np.array((0.56, 0.66, 0.62))
            paints = {'': paints_of(leaf, ''), ', warm': paints_of(leaf * (1.32, 1.1, 0.9), ', warm')}
        made |= {tree(name, level, tri, wood, paints[kind]) for level in LEVELS}
        i = list(MODELS).index(name)
        made |= {city_tree(i, level, tri, paints[kind]) for level in CITY}
        if kind:
            pink = bpy.data.materials.get('Sprig blossom') or bpy.data.materials.new('Sprig blossom')
            made |= {city_tree(i, level, tri, [paints[kind][0], pink, pink, pink], 'blossom ') for level in CITY}
    bpy.data.libraries.write(str(out), made, compress=True)


def shapes_of(library, bark, green, pink=None):
    """Loads the made trees. They take the scene's own bark and its kind of leaf paint."""
    with bpy.data.libraries.load(str(library), link=False) as (src, dst):
        dst.objects = list(src.objects)
    shapes = {o.data.name: o.data for o in dst.objects}
    for o in dst.objects:
        bpy.data.objects.remove(o)
    for mesh in shapes.values():
        for i, m in enumerate(mesh.materials):
            # A scene that has the paint keeps one copy.
            own = bpy.data.materials.get(m.name.split('.')[0])
            if 'tint' not in m:
                mesh.materials[i] = pink if 'blossom' in m.name else bark
            elif own and own != m and 'spec' in own:
                mesh.materials[i] = own
            else:
                a, b = json.loads(m['tint'])
                m['spec'] = json.dumps({**green, 'a': a, 'b': b, 'up': 0})
    return shapes


def top(mesh):
    return max(v.co.z for v in mesh.vertices)


def keep(out):
    assert not Path(out).exists(), 'Keep each iteration in a new file.'
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(out).resolve()), compress=True, copy=True)


def paint_specs():
    return bpy.data.materials['Bark'], json.loads(bpy.data.materials['Spring buds']['spec']), bpy.data.materials['Cherry blossom']


def plant(library, out):
    """Puts a sprig tree in the place of each yard tree, at the same height."""
    scene = bpy.context.scene
    olds = sorted((o for o in scene.objects if o.name.startswith('Yard tree')), key=lambda o: o.name)
    shapes = shapes_of(library, *paint_specs())
    tall = {m: top(m) for m in {*shapes.values(), *(o.data for o in olds)}}
    eye, ahead = scene.camera.matrix_world.translation, Vector(json.loads(scene['lane'])['ahead'][:2])
    last, count = None, {}
    for o in olds:
        # The first model stands where Tom judged the trial.
        i = 0 if o.name == 'Yard tree.070' else random.Random(o.name).choice([k for k in range(len(MODELS)) if k != last])
        off = (o.matrix_world.translation - eye).to_2d()
        far = (off - ahead * min(max(off.dot(ahead), 0), WALK)).length
        level = next(k for k, v in LEVELS.items() if far < v[3])
        mesh = shapes[f'Leaf cards sprig tree {i} {level}']
        o.scale = (o.scale.z * tall[o.data] / tall[mesh],) * 3
        o.data, last = mesh, i
        count[mesh.name] = count.get(mesh.name, 0) + 1
    print('PLANTED', len(olds), dict(sorted(count.items())))
    keep(out)


def city(library, out):
    """Puts a light sprig tree in the place of each leaf, bud and blossom tree of the town, at the same height."""
    scene = bpy.context.scene
    olds = sorted((o for o in scene.objects if o.type == 'MESH' and re.match(r'(leaf|bud|blossom) tree .*(far|distant)$', o.data.name)), key=lambda o: o.name)
    shapes = shapes_of(library, *paint_specs())
    tall = {m: top(m) for m in {*shapes.values(), *(o.data for o in olds)}}
    eye, count = scene.camera.matrix_world.translation, {}
    for o in olds:
        rng, off = random.Random(o.name), o.matrix_world.translation - eye
        level = next(k for k, v in CITY.items() if off.to_2d().length < v[1])
        pink = o.data.name.startswith('blossom')
        i = rng.choice([k for k, kind in enumerate(MODELS.values()) if kind or not pink])
        mesh = shapes[f"Leaf cards {'blossom ' if pink else ''}{level} tree {i}"]
        o.scale = (o.scale.z * tall[o.data] / tall[mesh],) * 3
        # The cards look at the alley.
        o.rotation_euler = (0, 0, math.atan2(off.y, off.x) - math.pi / 2 + rng.uniform(-0.45, 0.45))
        o.data = mesh
        count[mesh.name] = count.get(mesh.name, 0) + 1
    print('CITY', len(olds), dict(sorted(count.items())))
    keep(out)


mode, *args = sys.argv[sys.argv.index('--') + 1:]
{'bake': bake, 'plant': plant, 'city': city}[mode](*args)
