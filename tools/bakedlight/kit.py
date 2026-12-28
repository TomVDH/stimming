"""Baked light, the Blender half of shared/bakedlight-tsl.ts. A toy's own script imports it; see README.md.

Places are the toy's: metres, y up. Light is linear. Each lamp group bakes alone, in white,
so the toy sets its colour and its level live.
"""
import gzip
import json
import math
from pathlib import Path
import struct

import bpy
from mathutils import Vector
import numpy as np


def world(p):
    """The toy's axes to Blender's."""
    return (p[0], -p[2], p[1])


def start(samples=512):
    """An empty file with Cycles on the GPU."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('METAL', 'OPTIX', 'CUDA', 'HIP'):
        try:
            prefs.compute_device_type = kind
            break
        except TypeError:
            continue
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    scene.cycles.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'
    scene.cycles.samples = samples
    scene.world = bpy.data.worlds.new('sky')
    scene.world.use_nodes = True
    return scene


def paint(name, rgb, rough=.7, glow=0.0):
    """A surface. With glow it is a sheet that gives light on its front only."""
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
    """A mesh from points in Blender's axes."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    o.data.materials.append(mat)
    bpy.context.collection.objects.link(o)
    return o


# --- Lamps that match three.js -----------------------------------------------
def lamp(at, candela, size, aim=None, half=0.0, penumbra=0.0):
    """A PointLight, or with aim a SpotLight: half is its angle, penumbra its soft share. size is the bulb's radius."""
    d = bpy.data.lights.new('lamp', 'POINT')
    # A Blender watt over 4 pi is a three.js candela: both then give the same radiance.
    d.energy, d.shadow_soft_size = candela * 4 * math.pi, size
    o = bpy.data.objects.new('lamp', d)
    o.location = world(at)
    if aim:
        o.rotation_euler = (Vector(world(aim)) - o.location).to_track_quat('-Z', 'Y').to_euler()
        _cone(d, half, penumbra)
    bpy.context.collection.objects.link(o)
    return o


def _cone(d, half, penumbra):
    """The spot of three.js: a smoothstep on the cosine, not Blender's own blend."""
    d.use_nodes = True
    t = d.node_tree
    e = next(n for n in t.nodes if n.type == 'EMISSION')
    c, dot, m = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeVectorMath'), t.nodes.new('ShaderNodeMapRange')
    dot.operation = 'DOT_PRODUCT'
    # Normal gives the ray's way in the lamp's own axes. The lamp shines down -z.
    dot.inputs[1].default_value = (0, 0, -1)
    m.interpolation_type = 'SMOOTHSTEP'
    m.inputs['From Min'].default_value, m.inputs['From Max'].default_value = math.cos(half), math.cos(half * (1 - penumbra))
    t.links.new(c.outputs['Normal'], dot.inputs[0])
    t.links.new(dot.outputs['Value'], m.inputs['Value'])
    t.links.new(m.outputs['Result'], e.inputs['Strength'])


def panel(corners, nits):
    """A RectAreaLight: four corners that turn left as its front sees them. Lamps shine through it."""
    o = mesh('panel', [world(p) for p in corners], [(0, 1, 2, 3)], paint('panel', (1, 1, 1), 1, nits))
    o.visible_camera = o.visible_shadow = False
    return o


def only(groups, name, ambient=.02):
    """Lights one group. An empty group is the sky. With name None every group burns."""
    for k, lamps in groups.items():
        for o in lamps:
            o.hide_render = name is not None and k != name
    sky = bpy.context.scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (1, 1, 1, 1)
    sky.inputs[1].default_value = ambient if name is None else 0 if groups[name] else 1


# --- The bake ----------------------------------------------------------------
class Wall:
    """A flat wall whose light goes to an image. corners start at the foot, left, and turn left."""

    def __init__(self, corners, px, rgb, gap=.002):
        q = [Vector(world(p)) for p in corners]
        out = (q[1] - q[0]).cross(q[3] - q[0]).normalized() * gap
        self.px, self.o = px, mesh('wall', [p + out for p in q], [(0, 1, 2, 3)], paint('wall', rgb, .9))
        uv = self.o.data.uv_layers.new(name='map')
        for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
            uv.data[k].uv = c
        # The sheet lights nothing: the real wall behind it does that.
        self.o.visible_diffuse = self.o.visible_shadow = self.o.visible_glossy = False
        self.image = bpy.data.images.new('wall', *px, float_buffer=True, alpha=False)
        self.image.colorspace_settings.name = 'Non-Color'
        nodes = self.o.data.materials[0].node_tree.nodes
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = self.image
        nodes.active = tex


def bake(groups, parts, wall=None):
    """Bakes each group. parts are pairs of an object and CORNER (hard edges) or POINT (smooth).

    Gives the light of each part, by name, as one column a group, and the wall's maps.
    """
    scene = bpy.context.scene
    c = scene.cycles
    c.use_denoising = False
    c.max_bounces = c.diffuse_bounces = 4
    b = scene.render.bake
    b.use_pass_direct = b.use_pass_indirect = True
    b.use_pass_color = False
    b.margin = 2

    def one(o, target):
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', target=target)

    for o, domain in parts:
        o.data.color_attributes.active_color = o.data.color_attributes.new('bake', 'FLOAT_COLOR', domain)
    light, maps = {o.name: [] for o, _ in parts}, []
    for name in groups:
        only(groups, name)
        for o, _ in parts:
            one(o, 'VERTEX_COLORS')
            col = o.data.color_attributes['bake'].data
            buf = np.empty(len(col) * 4, np.float32)
            col.foreach_get('color', buf)
            light[o.name].append(buf.reshape(-1, 4)[:, :3].mean(1))
        if wall:
            one(wall.o, 'IMAGE_TEXTURES')
            buf = np.empty(wall.px[0] * wall.px[1] * 4, np.float32)
            wall.image.pixels.foreach_get(buf)
            maps.append(buf.reshape(wall.px[1], wall.px[0], 4)[..., :3].mean(-1))
        print('baked', name)
    return {k: np.stack(v, 1) for k, v in light.items()}, maps


# --- The pack ----------------------------------------------------------------
def _code(a, peak):
    # Eight bits hold the square root, so dark places keep their steps.
    return np.round(np.sqrt(np.clip(a / peak, 0, 1)) * 255).astype(np.uint8)


def _corners(o, domain, light, surface):
    """The triangles of one part: place, normal, light and surface for each corner."""
    me = o.data
    me.calc_loop_triangles()
    n, nl, nt = len(me.vertices), len(me.loops), len(me.loop_triangles)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co)
    lv = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', lv)
    no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no)
    tri = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get('loops', tri)
    mat = np.empty(nt, np.int32); me.loop_triangles.foreach_get('material_index', mat)
    if domain == 'POINT':
        light = light[lv]
    back = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    kinds = np.repeat(mat if surface is None else np.full(nt, surface), 3)
    return back(co.reshape(-1, 3)[lv[tri]]), back(no.reshape(-1, 3)[tri]), light[tri], kinds


def _planes(a, wide):
    """Whole numbers as one row of low bytes, then the next row."""
    a = a.astype(np.uint32)
    return b''.join(((a >> 8 * k) & 255).astype(np.uint8).tobytes() for k in range(wide))


def _fold(index, row):
    """The bytes of a pack, form 2: each kind together, as differences. shared/bakedlight-fx.ts reads it."""
    # The vertices stand in the order of their first use, so a new one is always the next.
    seen = np.maximum.accumulate(index.astype(np.int64))
    before = np.concatenate([[-1], seen[:-1]])
    parts = [_planes(np.where(index > before, 0, before + 1 - index), 3)]
    step = np.diff(row, axis=0, prepend=np.zeros((1, row.shape[1]), row.dtype)).astype(np.int64)
    for c in range(3):
        d = (step[:, c] + 32768) % 65536 - 32768
        parts.append(_planes(((d << 1) ^ (d >> 15)) & 65535, 2))
    parts += [(step[:, c] & 255).astype(np.uint8).tobytes() for c in range(3, row.shape[1])]
    return b''.join(parts)


def write_pack(path, groups, parts, light, cap=4.0, **head):
    """Writes name.bin.gz. parts hold an object, its domain and its surface number; None takes each face's material."""
    names = list(groups)
    if not 1 <= len(names) <= 8:
        raise ValueError('a pack holds 1 to 8 light groups')
    bits = [_corners(o, domain, light[o.name], surface) for o, domain, surface in parts]
    p, no, l, kind = (np.concatenate([b[i] for b in bits]) for i in range(4))
    lo, hi = p.min(0), p.max(0)
    # Corners that share a place and a facing share their light: this takes out the noise.
    same = np.concatenate([np.round((p - lo) * 1e4), np.round(no * 40), kind[:, None]], 1).astype(np.int32)
    _, at = np.unique(same, axis=0, return_inverse=True)
    at = at.reshape(-1)
    count, many = np.bincount(at), range(len(names))
    l = np.stack([np.bincount(at, l[:, k]) / count for k in many], 1)[at]
    # A few corners inside a lamp are far brighter than the rest: cap keeps the steps for the others.
    peak = np.array([min(max(np.percentile(l[:, k], 99.7), 1e-4), cap) for k in many])
    size = np.maximum(hi - lo, 1e-6)
    row = np.concatenate([np.round((p - lo) / size * 65535).astype(np.int32), np.round(no * 127).astype(np.int32),
                          np.stack([_code(l[:, k], peak[k]) for k in many], 1).astype(np.int32), kind[:, None].astype(np.int32)], 1)
    row, index = np.unique(row, axis=0, return_inverse=True)
    index = index.reshape(-1).astype(np.uint32)
    # Order the vertices by first use: the file packs smaller.
    _, first = np.unique(index, return_index=True)
    order = np.argsort(first)
    rank = np.empty_like(order)
    rank[order] = np.arange(len(order))
    row, index = row[order], rank[index].astype(np.uint32)
    text = json.dumps({'form': 2, 'verts': len(row), 'index': len(index), 'lo': lo.tolist(), 'hi': hi.tolist(), 'peak': peak.tolist(), 'groups': names, **head}).encode()
    text += b' ' * (-len(text) % 4)
    with gzip.GzipFile(path, 'wb', 9, mtime=0) as f:
        f.write(struct.pack('<I', len(text)) + text + _fold(index, row))
    print(Path(path).name, len(row), 'verts', len(index) // 3, 'tris', Path(path).stat().st_size, 'bytes, peaks', peak.round(3))


def write_sheet(path, maps, cap=1.2):
    """Writes the wall's light as one grey PNG: the first group at full size, the others at half size.

    Gives the sheet field for the head of a pack.
    """
    peak = [float(min(np.percentile(m, 99.9), cap)) for m in maps]
    half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
    soft = lambda a: (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1) + 2 * a) / 6
    small = [_code(soft(half(m)), p) for m, p in zip(maps[1:], peak[1:])]
    if len(small) % 2:
        small.append(np.zeros_like(small[0]))
    lines = [np.concatenate(small[k:k + 2], 1) for k in range(0, len(small), 2)]
    # Row 0 is the foot of the image.
    sheet = np.concatenate([*lines[::-1], _code(maps[0], peak[0])], 0)
    high, n = sheet.shape[0], len(lines)
    top, step = maps[0].shape[0] / high, (small[0].shape[0] / high if small else 0)
    tiles = [[0, 1 - top, 1, top]] + [[.5 * (k % 2), step * (n - 1 - k // 2), .5, step] for k in range(len(maps) - 1)]
    s = bpy.data.images.new('sheet', sheet.shape[1], high, alpha=False)
    s.colorspace_settings.name = 'Non-Color'
    px = np.ones((*sheet.shape, 4), np.float32)
    px[..., :3] = (sheet / 255)[..., None]
    s.pixels.foreach_set(px.ravel())
    s.filepath_raw, s.file_format = str(path), 'PNG'
    s.save()
    return {'tiles': tiles, 'peak': peak}
