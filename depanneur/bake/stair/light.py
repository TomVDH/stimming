# Runs inside build.py. Bakes five light groups, then writes stair.bin.gz, shop.bin.gz and wall.png.
import gzip
import struct

for o in list(bpy.data.objects):
    o.select_set(False)
scene.cycles.samples = samples
scene.cycles.use_denoising = False
scene.cycles.max_bounces = scene.cycles.diffuse_bounces = 4
scene.render.bake.use_pass_direct = scene.render.bake.use_pass_indirect = True
scene.render.bake.use_pass_color = False
scene.render.bake.margin = 2
ORDER = ['street', 'tubes', 'sign', 'neon', 'sky']

# The wall's front, 2 mm out. Its map runs from x -9.5 to 0 and from the ground to the roof.
W, Ht, PX = 9.5, 7.2, (1024, 776)
wall = mesh('wall', [(-W, -.002, 0), (0, -.002, 0), (0, -.002, Ht), (-W, -.002, Ht)], [(0, 1, 2, 3)], paint('brick', (.15, .055, .04), .9))
uv = wall.data.uv_layers.new(name='map')
for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
    uv.data[k].uv = c
# The plane lights nothing: the brick behind it does that.
wall.visible_diffuse = wall.visible_shadow = wall.visible_glossy = False
image = bpy.data.images.new('wall', *PX, float_buffer=True, alpha=False)
image.colorspace_settings.name = 'Non-Color'
nodes = wall.data.materials[0].node_tree.nodes
tex = nodes.new('ShaderNodeTexImage')
tex.image = image
nodes.active = tex


def cone(o, half, penumbra):
    """The spot of three.js: a smoothstep on the cosine, not Blender's own blend."""
    d = o.data
    d.type = 'POINT'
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


for o in groups['street']:
    cone(o, 1.05, .7)
for o in groups['tubes'][:3]:
    cone(o, 1.25, .25)
targets = [(hard, 'CORNER'), (snow, 'POINT'), (fine, 'POINT'), (front, 'CORNER'), (drift, 'POINT')]
for o, domain in targets:
    a = o.data.color_attributes.new('bake', 'FLOAT_COLOR', domain)
    o.data.color_attributes.active_color = a

light = {o.name: [] for o, _ in targets}
maps = []
for name in ORDER:
    only(name)
    for o, _ in targets:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS')
        c = o.data.color_attributes['bake'].data
        buf = np.empty(len(c) * 4, np.float32)
        c.foreach_get('color', buf)
        light[o.name].append(buf.reshape(-1, 4)[:, :3].mean(1))
    bpy.ops.object.select_all(action='DESELECT')
    wall.select_set(True)
    bpy.context.view_layer.objects.active = wall
    bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES')
    buf = np.empty(PX[0] * PX[1] * 4, np.float32)
    image.pixels.foreach_get(buf)
    maps.append(buf.reshape(PX[1], PX[0], 4)[..., :3].mean(-1))
    print(name, 'wall max', maps[-1].max(), 'mean', maps[-1].mean())

# Check the units against three.js at a clear place on the wall.
x, y = -9.2, .8
v = np.array([x + 11.6, y - 7.02, -5.5])
r = np.linalg.norm(v)
aim = np.array([0, -7.02, .4]) / np.hypot(7.02, .4)
q = np.clip((v @ aim / r - math.cos(1.05)) / (math.cos(1.05 * .3) - math.cos(1.05)), 0, 1)
print('street, three.js direct', 130 * 5.5 / r / (math.pi * r * r) * q * q * (3 - 2 * q), 'bake', maps[0][int(y / Ht * PX[1]), int((x + W) / W * PX[0])])


def merge(o, domain, kind):
    me = o.data
    me.calc_loop_triangles()
    n, nl = len(me.vertices), len(me.loops)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co)
    lv = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', lv)
    no = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', no)
    tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri)
    mat = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mat)
    l = np.stack(light[o.name], 1)
    p, no = co.reshape(-1, 3)[lv], no.reshape(-1, 3)
    if domain == 'POINT':
        l = l[lv]
    back = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    kinds = np.repeat(mat if kind is None else np.full(len(mat), kind), 3)
    return back(p[tri]), back(no[tri]), l[tri], kinds


code = lambda a, k, peak: np.round(np.sqrt(np.clip(a / peak[k], 0, 1)) * 255).astype(np.uint8)
# The glass and the room's side of the frames are far brighter than what the street sees.
wall_peak = np.array([min(np.percentile(m, 99.9), 1.2) for m in maps])


def pack(name, bits, extra):
    p, no, l, kind = (np.concatenate([b[i] for b in bits]) for i in range(4))
    lo, hi = p.min(0), p.max(0)
    # Corners that share a place and a facing share their light: this takes out the noise.
    same = np.concatenate([np.round((p - lo) * 1e4), np.round(no * 40), kind[:, None]], 1).astype(np.int32)
    _, at = np.unique(same, axis=0, return_inverse=True)
    at = at.reshape(-1)
    count = np.bincount(at)
    l = np.stack([np.bincount(at, l[:, k]) / count for k in range(5)], 1)[at]
    peak = np.array([min(max(np.percentile(l[:, k], 99.7), 1e-4), 4) for k in range(5)])
    row = np.concatenate([np.round((p - lo) / (hi - lo) * 65535).astype(np.int32), np.round(no * 127).astype(np.int32),
                          np.stack([code(l[:, k], k, peak) for k in range(5)], 1).astype(np.int32), kind[:, None].astype(np.int32)], 1)
    row, index = np.unique(row, axis=0, return_inverse=True)
    index = index.reshape(-1).astype(np.uint32)
    # Order the vertices by first use: the file packs smaller.
    _, first = np.unique(index, return_index=True)
    order = np.argsort(first)
    rank = np.empty_like(order)
    rank[order] = np.arange(len(order))
    row, index = row[order], rank[index].astype(np.uint32)
    head = json.dumps({'verts': len(row), 'index': len(index), 'lo': lo.tolist(), 'hi': hi.tolist(), 'peak': peak.tolist(), 'groups': ORDER, **extra}).encode()
    head += b' ' * (-len(head) % 4)
    with gzip.GzipFile(out / f'{name}.bin.gz', 'wb', 9, mtime=0) as f:
        f.write(struct.pack('<I', len(head)) + head + index.tobytes() + row[:, :3].astype(np.uint16).tobytes())
        f.write(row[:, 3:6].astype(np.int8).tobytes() + row[:, 6:].astype(np.uint8).tobytes())
    print(name, len(row), 'verts', len(index) // 3, 'tris', (out / f'{name}.bin.gz').stat().st_size, 'bytes, peaks', peak.round(3))


pack('stair', [merge(hard, 'CORNER', None), merge(snow, 'POINT', 3), merge(fine, 'POINT', 3)], {'wall': wall_peak.tolist()})
pack('shop', [merge(front, 'CORNER', None), merge(drift, 'POINT', shop.SNOW)],
     {'kinds': [{'rgb': c, 'rough': q, 'wear': w, 'metal': m, 'snow': f} for _, c, q, w, m, f in shop.KINDS]})

# One grey sheet: the street at full size, then the four soft groups at half size.
half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
soft = lambda a: (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1) + 2 * a) / 6
h = [code(soft(half(m)), k + 1, wall_peak) for k, m in enumerate(maps[1:])]
sheet = np.concatenate([np.concatenate(h[2:4], 1), np.concatenate(h[0:2], 1), code(maps[0], 0, wall_peak)], 0)
s = bpy.data.images.new('sheet', sheet.shape[1], sheet.shape[0], alpha=False)
s.colorspace_settings.name = 'Non-Color'
px = np.ones((*sheet.shape, 4), np.float32)
px[..., :3] = (sheet / 255)[..., None]
s.pixels.foreach_set(px.ravel())
s.filepath_raw, s.file_format = str(out / 'wall.png'), 'PNG'
s.save()
