"""Blender -b master.blend -P leafcards.py -- grow leaf-card.png trees.blend
Blender -b garages.blend -P leafcards.py -- shore shore.blend
Blender -b cut.blend -P leafcards.py -- join trees.blend trees-cut.blend
Use join only with an older cut. New cuts already keep the cards.
"""
from itertools import groupby
from pathlib import Path
import math
import random
import struct
import sys
import zlib

import bpy
import numpy as np
from mathutils import Vector


def bake(mesh, path):
    """Bake one terminal spray. Red is tone, green the rim, blue wood."""
    leaves = next(list(g) for leafy, g in groupby(mesh.polygons, lambda f: f.material_index != 0) if leafy)
    assert len(leaves) == 80
    n = 512
    y, x = (np.arange(n, dtype=float)[:, None] + 0.5) / n, (np.arange(n) + 0.5) / n
    y = 1 - y
    pixels = np.zeros((n, n, 4), dtype=np.float32)

    def stem(a, b, radius):
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1)
        on = (x - a[0] - t * dx)**2 + (y - a[1] - t * dy)**2 < (radius * (1 - 0.6 * t))**2
        pixels[on] = (0.5, 0, 1, 1)

    stem((0.5, 0), (0.52, 0.88), 0.012)
    # Alternate shoots. The source faces give size, tilt and young leaves.
    for j in range(10):
        sign = 1 if j % 2 else -1
        base = (0.5 + j * 0.0018, 0.06 + j * 0.072)
        end = (base[0] + sign * (0.36 - 0.023 * j), base[1] + 0.27 - j * 0.012)
        stem(base, end, 0.006)
        for k, f in enumerate(leaves[j * 8:j * 8 + 8]):
            u = 0.16 + k * 0.115
            cx, cy = (a + (b - a) * u for a, b in zip(base, end))
            angle = math.atan2(end[1] - base[1], end[0] - base[0]) + (-1 if k % 2 else 1) * (0.86 + 0.34 * f.normal.x)
            c, s = math.cos(angle), math.sin(angle)
            length = min(0.145, 0.074 + math.sqrt(f.area) * 0.83)
            width = length * (0.18 + 0.19 * abs(f.normal.z))
            t = ((x - cx) * c + (y - cy) * s) / length
            v = ((y - cy) * c - (x - cx) * s) / width
            edge = np.maximum(0, 4 * t * (1 - t))**0.78 - abs(v)
            on = edge > 0
            pixels[on, 0] = (0.78 if f.material_index == 1 else 0.59) + 0.16 * f.normal.y + 0.07 * np.sign(v[on])
            pixels[on, 1] = np.clip(1 - edge[on] * 4, 0, 1)
            pixels[on, 2:] = (0, 1)
    # Downsample coverage separately from the colour of each leaf.
    rgba = pixels.reshape(256, 2, 256, 2, 4).mean(axis=(1, 3))
    rgba[:, :, :3] /= np.maximum(0.25, rgba[:, :, 3:])
    def chunk(key, data):
        return struct.pack('>I', len(data)) + key + data + struct.pack('>I', zlib.crc32(key + data))
    rows = b''.join(b'\0' + row.tobytes() for row in np.rint(rgba * 255).astype(np.uint8))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>2I5B', 256, 256, 8, 6, 0, 0, 0))
                     + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b''))
    image = bpy.data.images.load(str(path))
    image.colorspace_settings.name = 'Non-Color'
    image.pack()
    return image


def crown(source, image):
    """Keep the trunk and all branch junctions. Root cards at tips."""
    rng = random.Random(source.name)
    count = 7 if source.name.endswith('near') else 5 if 'middle' in source.name else 3
    vertices, slots = [], []
    for leafy, faces in groupby(source.polygons, lambda f: f.material_index != 0):
        if not leafy:
            for f in faces:
                vertices.extend(source.vertices[i].co.copy() for i in f.vertices)
                slots.append(0)
            # Each terminal tube ends in three edges.
            tip = sum(vertices[-10::4], Vector()) / 3
            axis = (tip - sum(vertices[-12::4], Vector()) / 3).normalized()
            continue
        phase = rng.uniform(0, math.tau)
        for i in range(count):
            a = phase + i * math.tau / count
            out = Vector((math.cos(a), math.sin(a), rng.uniform(-0.45, 0.72)))
            d = (out + axis * 0.62 + Vector((0, 0, 0.24))).normalized()
            across = d.orthogonal().normalized()
            tilt = rng.uniform(0, math.pi)
            width = (across * math.cos(tilt) + d.cross(across) * math.sin(tilt))
            length = rng.uniform(0.67, 1.03) * math.sqrt(5 / count)
            w, top = width * (length * 0.43), tip + d * length
            vertices.extend((tip - w, tip + w, top + w, top - w))
            slots.append(1 if rng.random() < 0.18 else 2)
    assert len(slots) == 132 + 27 * count
    mesh = bpy.data.meshes.new('Leaf cards ' + source.name)
    mesh.from_pydata(vertices, [], [range(i, i + 4) for i in range(0, len(vertices), 4)])
    mesh.materials.append(source.materials[0])
    for old in list(source.materials)[1:]:
        name = 'Leaf cards ' + old.name
        mat = bpy.data.materials.get(name)
        if not mat:
            mat = old.copy()
            mat.name = name
            nodes = mat.node_tree.nodes
            tex = nodes.new('ShaderNodeTexImage')
            tex.image = image
            surface = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface']
            mix = nodes.new('ShaderNodeMixShader')
            link = mat.node_tree.links.new
            link(tex.outputs['Alpha'], mix.inputs[0])
            link(nodes.new('ShaderNodeBsdfTransparent').outputs[0], mix.inputs[1])
            link(surface.links[0].from_socket, mix.inputs[2])
            link(mix.outputs[0], surface)
        mesh.materials.append(mat)
    uv = mesh.uv_layers.new()
    for face, slot in zip(mesh.polygons, slots):
        face.material_index = slot
        for j, coords in zip(face.loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))):
            uv.data[j].uv = coords
    mesh['leaf_cards'] = True
    mesh.update()
    return mesh


def grow(texture):
    trees = [o for o in bpy.context.scene.objects if o.name.startswith('Yard tree')]
    image = bake(next(o.data for o in trees if o.data.name.endswith('near')), texture)
    shapes = {m: crown(m, image) for m in sorted({o.data for o in trees}, key=lambda m: m.name)}
    for o in trees:
        o.data = shapes[o.data]
        x, y, z = o.location
        # Let a few crowns break the roofline beside the view.
        rng = random.Random(o.name)
        if abs(x) < 10 or rng.random() > 0.48:
            continue
        height = max(v.co.z for v in o.data.vertices)
        target = rng.uniform(8.5, 13.5)
        if x > 0 and y > 0:
            target = min(target, 46.81 - z + (0.092 if x / y > 0.36 else 0.014) * y)
        o.scale = (max(o.scale.x, min(2.15, target / height)),) * 3


def shore():
    """Keep the near crowns below the waterfront from the alley entrance."""
    scene = bpy.context.scene
    eye = scene.camera.matrix_world.translation
    for tree in scene.objects:
        if not tree.name.startswith('Yard tree'):
            continue
        assert tree.data.get('leaf_cards')
        offset = tree.matrix_world.translation - eye
        distance = math.hypot(offset.x, offset.y)
        bearing = math.degrees(math.atan2(offset.x, offset.y)) % 360
        if distance >= 90 or not 279 <= bearing <= 321:
            continue
        # The downtown edge permits taller trees than the open bay.
        angle = 1.25 if bearing < 286 else 2.45
        limit = -offset.z - distance * math.tan(math.radians(angle))
        height = max(v.co.z for v in tree.data.vertices) * tree.matrix_world.to_scale().z
        if 0 < limit < height:
            tree.scale *= limit / height
            print('SHORE', tree.name, round(height, 2), 'to', round(limit, 2), 'm')


def join(variant):
    # Use the original cut for buildings, never for the new crowns.
    scene = bpy.context.scene
    old = [o for o in scene.objects if o.name.startswith('Yard tree')]
    collection, parent = old[0].users_collection[0], old[0].parent
    with bpy.data.libraries.load(str(variant), link=False) as (src, dst):
        dst.objects = [name for name in src.objects if name.startswith('Yard tree')]
    assert all(o.data.get('leaf_cards') for o in dst.objects)
    for o in old:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in dst.objects:
        o.parent = parent
        collection.objects.link(o)


mode, *args, out = sys.argv[sys.argv.index('--') + 1:]
assert not Path(out).exists(), 'Keep each iteration in a new file.'
{'grow': grow, 'join': join, 'shore': shore}[mode](*(Path(arg).resolve() for arg in args))
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(Path(out).resolve()), compress=True, copy=True)
