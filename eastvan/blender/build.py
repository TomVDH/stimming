# Builds the East Van alley in Blender from real data, lights it and renders it.
# Run headless with factory settings:
#   Blender -b --factory-startup -P build.py -- scene.json out.blend out.png [width samples]
# World: x east, y north, z up, metres. The alley's own frame: X right, Y down the alley.
import bpy, json, math, random, sys
from mathutils import Matrix, Vector

SCENE, BLEND, PNG, *REST = sys.argv[sys.argv.index('--') + 1:]
WIDTH, SAMPLES = (int(REST[0]) if REST else 1600), (int(REST[1]) if len(REST) > 1 else 96)
D = json.load(open(SCENE))
R = random.Random(41)
AXIS, LANE = math.radians(D['axis']), 6.0
SUN = dict(bearing=287.0, up=7.5)
CAM = dict(bearing=293.0, eye=1.7, lens=28.0, pitch=2.0, side=-1.6)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def group(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or scene.collection).children.link(c)
    return c


ALLEY, HOUSES, CITY, LAND, PLANTS, RIG = [group(n) for n in ('Alley', 'Houses', 'City', 'Land', 'Plants', 'Camera and light')]


def lane_z(d):
    p = D['profile']
    t = min(len(p) - 1.001, max(0.0, (d + 25) / 5))
    i = int(t)
    return p[i] + (p[i + 1] - p[i]) * (t - i)


def street(d, pad=9.0):
    return any(abs(d - c) < pad for c in D['crossings'])


# ---------- materials ----------
HAZE = (0.86, 0.56, 0.36)


class Nodes:
    """A short way to write a node tree."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.t.nodes.clear()

    def new(self, kind, **kw):
        n = self.t.nodes.new(kind)
        inputs = kw.pop('i', {})
        for k, v in kw.items():
            setattr(n, k, v)
        for k, v in inputs.items():
            s = n.inputs[k]
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, s)
            else:
                s.default_value = v
        return n

    def math(self, op, a, b=0.0, c=0.0):
        return self.new('ShaderNodeMath', operation=op, i={0: a, 1: b, 2: c}).outputs[0]

    def mix(self, f, a, b):
        n = self.new('ShaderNodeMix', data_type='RGBA', i={'Factor': f})
        for s, v in ((n.inputs[6], a), (n.inputs[7], b)):
            if isinstance(v, bpy.types.NodeSocket):
                self.t.links.new(v, s)
            else:
                s.default_value = (*v, 1)
        return n.outputs[2]

    def noise(self, scale, detail=4.0, vec=None, rough=0.55):
        i = {'Scale': scale, 'Detail': detail, 'Roughness': rough}
        if vec is not None:
            i['Vector'] = vec
        return self.new('ShaderNodeTexNoise', i=i).outputs[0]

    def ramp(self, f, lo, hi):
        return self.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', i={'Value': f, 'From Min': lo, 'From Max': hi}).outputs[0]

    def bump(self, h, strength, dist=0.02):
        return self.new('ShaderNodeBump', i={'Height': h, 'Strength': strength, 'Distance': dist}).outputs[0]

    def done(self, shader, haze=True):
        """Air between the eye and the surface. It is thin near and thick far."""
        if haze:
            cam = self.new('ShaderNodeCameraData').outputs['View Distance']
            f = self.math('SUBTRACT', 1.0, self.math('EXPONENT', self.math('DIVIDE', cam, -13000.0)))
            f = self.math('MULTIPLY', f, self.new('ShaderNodeLightPath').outputs['Is Camera Ray'])
            air = self.new('ShaderNodeEmission', i={'Color': (*HAZE, 1), 'Strength': 0.78}).outputs[0]
            shader = self.new('ShaderNodeMixShader', i={0: f, 1: shader, 2: air}).outputs[0]
        self.new('ShaderNodeOutputMaterial', i={'Surface': shader})
        return self.mat


def plain(name, color, rough=0.8, metal=0.0, vary=0.12, scale=3.0, bump=0.0, emit=None):
    n = Nodes(name)
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    k = n.noise(scale, vec=pos)
    dark = tuple(c * (1 - vary * 2.2) for c in color)
    i = {'Base Color': n.mix(n.ramp(k, 0.3, 0.7), dark, color), 'Roughness': rough, 'Metallic': metal}
    if bump:
        i['Normal'] = n.bump(n.noise(scale * 9, vec=pos), bump)
    if emit:
        i['Emission Color'], i['Emission Strength'] = (*emit[0], 1), emit[1]
    return n.done(n.new('ShaderNodeBsdfPrincipled', i=i).outputs[0])


def boards(name, color, pitch, upright=False, rough=0.75, wear=0.25):
    """Siding, shingles or planks: lines on the UV map, which is in metres."""
    n = Nodes(name)
    uv = n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]})
    v = uv.outputs[0 if upright else 1]
    f = n.math('FRACT', n.math('DIVIDE', v, pitch))
    row = n.math('FLOOR', n.math('DIVIDE', v, pitch))
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    tone = n.new('ShaderNodeTexWhiteNoise', noise_dimensions='1D', i={'W': row}).outputs[0]
    dirt = n.ramp(n.noise(1.3, 6, pos), 0.35, 0.75)
    base = n.mix(n.math('MULTIPLY', tone, 0.35), color, tuple(c * 0.6 for c in color))
    base = n.mix(n.math('MULTIPLY', dirt, wear), base, (0.16, 0.13, 0.1))
    base = n.mix(n.math('MULTIPLY', n.ramp(f, 0.12, 0.0), 0.75), base, (0.03, 0.03, 0.03))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': rough, 'Normal': n.bump(f, 0.5, 0.02)}).outputs[0])


def planks(name, color):
    """Upright wood: long grain, and a tone for each plank."""
    n = Nodes(name)
    geo = n.new('ShaderNodeNewGeometry')
    grain = n.noise(2.2, 6, n.new('ShaderNodeVectorMath', operation='MULTIPLY', i={0: geo.outputs['Position'], 1: (14.0, 14.0, 0.7)}).outputs[0])
    tone = n.ramp(n.noise(1.7, 1, n.new('ShaderNodeVectorMath', operation='MULTIPLY', i={0: geo.outputs['Position'], 1: (3.0, 3.0, 0.0)}).outputs[0]), 0.3, 0.7)
    base = n.mix(tone, tuple(c * 0.62 for c in color), tuple(c * 1.15 for c in color))
    base = n.mix(n.math('MULTIPLY', n.ramp(grain, 0.45, 0.7), 0.55), base, tuple(c * 0.35 for c in color))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 0.85, 'Specular IOR Level': 0.25, 'Normal': n.bump(grain, 0.35, 0.01)}).outputs[0])


def asphalt():
    n = Nodes('Asphalt')
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    big, fine = n.noise(0.35, 5, pos), n.noise(70, 3, pos)
    crack = n.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', i={'Vector': n.new('ShaderNodeVectorMath', operation='ADD', i={0: pos, 1: n.new('ShaderNodeTexNoise', i={'Scale': 1.1, 'Detail': 5}).outputs[1]}).outputs[0], 'Scale': 0.42}).outputs[0]
    # Cracks come and go; a full net would look like paving slabs.
    line = n.math('MULTIPLY', n.ramp(crack, 0.010, 0.002), n.ramp(n.noise(0.5, 2, pos), 0.5, 0.62))
    base = n.mix(n.ramp(big, 0.35, 0.65), (0.024, 0.024, 0.026), (0.052, 0.050, 0.049))
    base = n.mix(n.math('MULTIPLY', n.ramp(fine, 0.4, 0.7), 0.35), base, (0.09, 0.088, 0.085))
    base = n.mix(n.math('MULTIPLY', line, 0.8), base, (0.02, 0.02, 0.02))
    # Old rain stands in the low middle of the alley.
    uv = n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]}).outputs[0]
    mid = n.ramp(n.math('ABSOLUTE', uv), 1.7, 0.2)
    wet = n.math('MULTIPLY', n.ramp(n.noise(0.55, 3, pos), 0.5, 0.58), mid)
    base = n.mix(n.math('MULTIPLY', wet, 0.65), base, (0.02, 0.021, 0.024))
    rough = n.math('SUBTRACT', 0.88, n.math('MULTIPLY', wet, 0.83))
    h = n.math('SUBTRACT', n.math('MULTIPLY', fine, 0.4), line)
    b = n.new('ShaderNodeBump', i={'Height': h, 'Distance': 0.02, 'Strength': n.math('MULTIPLY', n.math('SUBTRACT', 1.0, wet), 0.5)}).outputs[0]
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': rough, 'Normal': b, 'Specular IOR Level': n.math('ADD', 0.08, n.math('MULTIPLY', wet, 0.45))}).outputs[0])


def ground():
    """Grass near, roofs and streets far, forest on the hills, and the sea."""
    n = Nodes('Ground')
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    z = n.new('ShaderNodeSeparateXYZ', i={0: pos}).outputs[2]
    sea = n.new('ShaderNodeAttribute', attribute_name='sea').outputs['Fac']
    cam = n.new('ShaderNodeCameraData').outputs['View Distance']
    grass = n.mix(n.ramp(n.noise(0.9, 6, pos), 0.35, 0.65), (0.030, 0.050, 0.012), (0.070, 0.082, 0.022))
    grass = n.mix(n.ramp(n.noise(0.25, 4, pos), 0.55, 0.7), grass, (0.075, 0.052, 0.032))
    town = n.mix(n.ramp(n.noise(0.02, 6, pos), 0.4, 0.6), (0.030, 0.042, 0.022), (0.085, 0.080, 0.070))
    wood = n.mix(n.ramp(n.noise(0.004, 8, pos), 0.4, 0.62), (0.014, 0.026, 0.02), (0.05, 0.062, 0.042))
    snow = n.math('MULTIPLY', n.ramp(n.math('ADD', z, n.math('MULTIPLY', n.noise(0.004, 9, pos), 420.0)), 1130.0, 1290.0), 0.85)
    wood = n.mix(snow, wood, (0.75, 0.78, 0.84))
    base = n.mix(n.ramp(cam, 90, 260), grass, town)
    base = n.mix(n.ramp(cam, 7000, 7600), base, wood)
    soil = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 1.0, 'Specular IOR Level': 0.06, 'Normal': n.bump(n.noise(14, 6, pos), 0.5, 0.05)}).outputs[0]
    water = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (0.03, 0.055, 0.075, 1), 'Roughness': 0.18, 'Normal': n.bump(n.noise(0.09, 4, pos), 0.25, 1.0)}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: n.math('GREATER_THAN', sea, 0.5), 1: soil, 2: water}).outputs[0])


def facade():
    """City walls: floors and windows on a UV map in metres. The tone is per building."""
    n = Nodes('City wall')
    uv = n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]})
    tone = n.new('ShaderNodeAttribute', attribute_name='tone')
    u, v = uv.outputs[0], uv.outputs[1]
    fu, fv = n.math('FRACT', n.math('DIVIDE', u, 2.7)), n.math('FRACT', n.math('DIVIDE', v, 3.1))
    hole = n.math('MULTIPLY', n.math('MULTIPLY', n.math('GREATER_THAN', fu, 0.2), n.math('LESS_THAN', fu, 0.82)), n.math('MULTIPLY', n.math('GREATER_THAN', fv, 0.3), n.math('LESS_THAN', fv, 0.8)))
    room = n.new('ShaderNodeCombineXYZ', i={0: n.math('FLOOR', n.math('DIVIDE', u, 2.7)), 1: n.math('FLOOR', n.math('DIVIDE', v, 3.1)), 2: n.new('ShaderNodeSeparateColor', i={0: tone.outputs[0]}).outputs[0]}).outputs[0]
    lit = n.math('MULTIPLY', n.math('GREATER_THAN', n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': room}).outputs[0], 0.86), hole)
    wall = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': tone.outputs[0], 'Roughness': 0.8}).outputs[0]
    glass = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (0.03, 0.04, 0.05, 1), 'Roughness': 0.12, 'Emission Color': (1.0, 0.62, 0.3, 1), 'Emission Strength': n.math('MULTIPLY', lit, 1.6)}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: hole, 1: wall, 2: glass}).outputs[0])


def leaf(name, a, b):
    n = Nodes(name)
    c = n.mix(n.new('ShaderNodeObjectInfo').outputs['Random'], a, b)
    c = n.mix(n.math('MULTIPLY', n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': n.new('ShaderNodeNewGeometry').outputs['True Normal']}).outputs[0], 0.5), c, tuple(x * 0.55 for x in a))
    front, back = n.new('ShaderNodeBsdfDiffuse', i={'Color': c}).outputs[0], n.new('ShaderNodeBsdfTranslucent', i={'Color': c}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: 0.45, 1: front, 2: back}).outputs[0])


WALLS = [('Cream', (0.62, 0.55, 0.42)), ('Sage', (0.24, 0.31, 0.24)), ('Rust', (0.33, 0.10, 0.055)), ('Pale blue', (0.30, 0.42, 0.48)), ('Mustard', (0.52, 0.33, 0.08)), ('Grey', (0.30, 0.31, 0.32)), ('Teal', (0.07, 0.24, 0.25)), ('White', (0.7, 0.69, 0.66))]
M = {f'wall {k}': boards(f'Siding {k}', c, 0.16) for k, c in WALLS}
M.update({
    'asphalt': asphalt(), 'ground': ground(), 'facade': facade(),
    'shingle': boards('Shingles', (0.075, 0.07, 0.07), 0.14, rough=0.95), 'shingle brown': boards('Brown shingles', (0.11, 0.07, 0.05), 0.14, rough=0.95),
    'cedar': planks('Cedar planks', (0.27, 0.16, 0.09)), 'grey cedar': planks('Old cedar planks', (0.24, 0.215, 0.185)),
    'trim': plain('White trim', (0.68, 0.66, 0.61), 0.6), 'door': boards('Garage door', (0.55, 0.53, 0.48), 0.53, rough=0.55, wear=0.35), 'concrete': plain('Concrete', (0.33, 0.32, 0.30), 0.9, scale=1.5, bump=0.25),
    'pole': plain('Pole wood', (0.12, 0.082, 0.055), 0.9, vary=0.3, scale=6, bump=0.6), 'steel': plain('Grey steel', (0.36, 0.38, 0.39), 0.45, 0.5), 'wire': plain('Wire', (0.012, 0.012, 0.013), 0.6),
    'porcelain': plain('Insulator', (0.16, 0.07, 0.04), 0.25), 'bin green': plain('Green bin', (0.02, 0.10, 0.04), 0.5, vary=0.15), 'bin grey': plain('Grey bin', (0.06, 0.065, 0.07), 0.5, vary=0.15), 'bin blue': plain('Blue box', (0.02, 0.08, 0.26), 0.5, vary=0.15),
    'tyre': plain('Rubber', (0.015, 0.015, 0.016), 0.85), 'glass': plain('Dark glass', (0.02, 0.026, 0.032), 0.06, vary=0.0), 'lit glass': plain('Lit window', (0.3, 0.2, 0.1), 0.3, emit=((1.0, 0.58, 0.25), 3.2)), 'lamp': plain('Lamp', (1, 0.8, 0.5), 0.4, emit=((1.0, 0.66, 0.32), 14.0)),
    'flat roof': plain('Flat roof', (0.17, 0.165, 0.16), 0.95, scale=0.3), 'bark': plain('Bark', (0.075, 0.055, 0.045), 0.95, vary=0.25, scale=8, bump=0.6),
    'blossom': leaf('Cherry blossom', (0.78, 0.42, 0.50), (0.85, 0.62, 0.66)), 'bud': leaf('Spring buds', (0.24, 0.26, 0.07), (0.30, 0.20, 0.08)), 'needle': leaf('Conifer', (0.018, 0.045, 0.025), (0.035, 0.065, 0.03)), 'grass': leaf('Grass blades', (0.10, 0.15, 0.03), (0.22, 0.20, 0.07)),
})


# ---------- mesh building ----------
class Build:
    """Collects faces with a material and a UV map in metres, then makes one object."""

    def __init__(self, name, where, parent=None):
        self.name, self.where, self.parent = name, where, parent
        self.v, self.f, self.m, self.uv, self.mats = [], [], [], [], []

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def face(self, pts, mat, uv=None):
        a, b, c = (Vector(p) for p in pts[:3])
        if uv is None:
            e = (b - a).normalized()
            n = e.cross(c - a).normalized()
            t = n.cross(e)
            uv = [((Vector(p) - a).dot(e), (Vector(p) - a).dot(t)) for p in pts]
        i = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.m.append(self.slot(mat))
        self.uv += uv

    def box(self, c, s, mat, turn=0.0, lean=(0, 0)):
        x, y, z = (k / 2 for k in s)
        co, si = math.cos(turn), math.sin(turn)

        def p(a, b, h):
            a, b = a + (lean[0] if h > 0 else 0), b + (lean[1] if h > 0 else 0)
            return (c[0] + a * co - b * si, c[1] + a * si + b * co, c[2] + h)
        for q in ([(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z)], [(x, -y, -z), (x, y, -z), (x, y, z), (x, -y, z)], [(x, y, -z), (-x, y, -z), (-x, y, z), (x, y, z)], [(-x, y, -z), (-x, -y, -z), (-x, -y, z), (-x, y, z)], [(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)], [(-x, y, -z), (x, y, -z), (x, -y, -z), (-x, -y, -z)]):
            self.face([p(*k) for k in q], mat)

    def tube(self, a, b, r0, r1, mat, n=12, cap=True):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        ring = [[p + (u * math.cos(t) + w * math.sin(t)) * r for t in (2 * math.pi * k / n for k in range(n))] for p, r in ((a, r0), (b, r1))]
        for k in range(n):
            j = (k + 1) % n
            self.face([ring[0][k], ring[0][j], ring[1][j], ring[1][k]], mat)
        if cap:
            self.face(ring[1], mat)

    def done(self, smooth=False):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for k in self.mats:
            me.materials.append(M[k])
        me.polygons.foreach_set('material_index', self.m)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', [k for q in self.uv for k in q])
        if smooth:
            me.polygons.foreach_set('use_smooth', [True] * len(self.f))
        ob = bpy.data.objects.new(self.name, me)
        self.where.objects.link(ob)
        ob.parent = self.parent
        return ob


FRAME = bpy.data.objects.new('Alley frame', None)
FRAME.rotation_euler.z = -AXIS
ALLEY.objects.link(FRAME)


# ---------- houses ----------
def window(b, c, turn, w, h, lit):
    """A window on a wall. turn is the wall's outward bearing in the frame."""
    out = Vector((math.cos(turn), math.sin(turn), 0))
    side = turn + math.pi / 2
    p = Vector(c)
    b.box(p + out * 0.02, (w + 0.24, 0.10, h + 0.24), 'trim', side)
    b.box(p + out * 0.05, (w, 0.08, h), 'lit glass' if lit else 'glass', side)
    b.box(p + out * 0.08, (0.05, 0.07, h), 'trim', side)
    b.box(p + out * 0.08, (w, 0.07, 0.05), 'trim', side)
    b.box(p + out * 0.10 - Vector((0, 0, h / 2 + 0.14)), (w + 0.4, 0.22, 0.07), 'trim', side)


def house(b, x, y, base, w, d, h, turn, wall, roof, full=True):
    """A gabled house. The ridge runs along the longer side."""
    if d > w:
        w, d, turn = d, w, turn + math.pi / 2
    co, si = math.cos(turn), math.sin(turn)

    def p(a, c, z):
        return (x + a * co - c * si, y + a * si + c * co, base + z)
    b.box((x, y, base + h / 2 - 0.9), (w, d, h + 1.8), wall, turn)
    rise, over = d * 0.36, 0.45
    for s in (-1, 1):
        b.face([p(s * w / 2, -s * d / 2, h), p(s * w / 2, s * d / 2, h), p(s * w / 2, 0, h + rise)], wall)
        lo, t = h - over * rise / (d / 2), 0.16
        q = [p(-s * (w / 2 + over), -s * (d / 2 + over), lo + t), p(s * (w / 2 + over), -s * (d / 2 + over), lo + t), p(s * (w / 2 + over), 0, h + rise + t), p(-s * (w / 2 + over), 0, h + rise + t)]
        b.face(q, roof)
        b.face([(k[0], k[1], k[2] - t) for k in reversed(q)], 'trim')
        b.face([(q[0][0], q[0][1], q[0][2] - t), (q[1][0], q[1][1], q[1][2] - t), q[1], q[0]], 'trim')
        for e in ((q[1], q[2]), (q[3], q[0])):
            b.face([(e[0][0], e[0][1], e[0][2] - t - 0.08), (e[1][0], e[1][1], e[1][2] - t - 0.08), e[1], e[0]], 'trim')
    if full:
        for floor in range(max(1, int(h // 2.7))):
            z = 1.55 + floor * 2.75
            if z + 0.8 > h:
                break
            for s in (-1, 1):
                for k in range(int(w // 3)):
                    if R.random() < 0.8:
                        a = (k + 0.5) / int(w // 3) * w - w / 2 + R.uniform(-0.3, 0.3)
                        window(b, p(a, s * d / 2, z), turn + s * math.pi / 2, R.choice((0.9, 1.2, 1.6)), 1.15, R.random() < 0.22)
                for k in range(int(d // 3)):
                    if R.random() < 0.75:
                        window(b, p(s * w / 2, (k + 0.5) / int(d // 3) * d - d / 2, z), turn + (0 if s > 0 else math.pi), R.choice((0.9, 1.1)), 1.15, R.random() < 0.22)
        cx = R.uniform(-0.25, 0.25) * w
        b.box(p(cx, d * 0.12, h + rise + 0.25), (0.65, 0.65, 1.9), 'concrete', turn)


wall_names = [f'wall {k}' for k, _ in WALLS]
near = Build('Real houses', HOUSES)
for k in D['houses']:
    house(near, k['x'], k['y'], k['base'], k['w'], k['d'], min(k['h'], 6.4) - R.uniform(0.2, 1.2), k['turn'], R.choice(wall_names), R.choice(('shingle', 'shingle', 'shingle brown')), k['near'] < 190)
near.done()

# Two low houses stand where the apartment block was. This is fiction.
new = Build('Two low houses', HOUSES, FRAME)
house(new, 21.5, 17.5, lane_z(17) - 3.6, 11.5, 7.6, 5.7, 0.0, 'wall Pale blue', 'shingle')
house(new, 22.0, 28.5, lane_z(28) - 3.7, 12.0, 7.8, 5.8, 0.0, 'wall Mustard', 'shingle brown')
new.done()

# ---------- the alley ----------
road = Build('Pavement', ALLEY, FRAME)
xs = [-3.35, -1.8, 0, 1.8, 3.35]
for k in range(int((D['length'] + 200) / 2.5)):
    a, c = -14 + k * 2.5, -11.5 + k * 2.5
    for i in range(4):
        q = [(xs[i], a), (xs[i + 1], a), (xs[i + 1], c), (xs[i], c)]
        # The middle lies 7 cm lower, so water runs to it.
        road.face([(x, y, lane_z(y) + 0.10 - 0.07 * (1 - abs(x) / 3.35)) for x, y in q], 'asphalt', q)
road.done(True)

stuff = Build('Garages and fences', ALLEY, FRAME)


def fence(x, a, c, tall, mat):
    y = a
    while y < c:
        w, h = R.uniform(0.13, 0.15), tall + R.uniform(-0.03, 0.03)
        if R.random() > 0.015:
            stuff.box((x + R.uniform(-0.008, 0.008), y + w / 2, lane_z(y) + h / 2 + 0.05), (0.022, w - 0.012, h), mat, R.uniform(-0.02, 0.02))
        y += w
    for y in range(int((c - a) / 2.4) + 1):
        stuff.box((x + 0.06 * (1 if x > 0 else -1), a + y * 2.4, lane_z(a + y * 2.4) + tall / 2), (0.09, 0.09, tall + 0.1), mat)
    for z in (0.35, tall - 0.25):
        n = max(1, int((c - a) / 2.4))
        for k in range(n):
            y0, y1 = a + (c - a) * k / n, a + (c - a) * (k + 1) / n
            stuff.box((x + 0.035 * (1 if x > 0 else -1), (y0 + y1) / 2, lane_z((y0 + y1) / 2) + z), (0.04, y1 - y0, 0.09), mat)


def garage(s, y, wide, deep, h, wall, roof):
    x, z = s * (LANE / 2 + 0.55 + deep / 2), lane_z(y)
    house(stuff, x, y, z, deep + 0.001 if deep > wide else deep, wide, h, 0.0, wall, roof, False)
    face = s * (LANE / 2 + 0.55)
    stuff.box((face - s * 0.02, y, z + 1.1), (0.08, wide - 1.3, 2.2), 'door')
    for k in (-1, 1):
        stuff.box((face - s * 0.04, y + k * (wide - 1.3) / 2 + k * 0.07, z + 1.15), (0.1, 0.14, 2.3), 'trim')
    stuff.box((face - s * 0.04, y, z + 2.28), (0.1, wide - 1.0, 0.16), 'trim')
    stuff.box((face + s * 0.1, y, z + 0.04), (1.4, wide - 0.9, 0.12), 'concrete')
    stuff.box((face - s * 0.1, y, z + 2.55), (0.2, 0.16, 0.14), 'steel')
    if R.random() < 0.4:
        stuff.box((face - s * 0.17, y, z + 2.47), (0.12, 0.1, 0.03), 'lamp')


def bin_(x, y, mat, turn):
    z, co, si = lane_z(y) + 0.08, math.cos(turn), math.sin(turn)

    def p(a, c, h):
        return (x + a * co - c * si, y + a * si + c * co, z + h)
    lo, hi = 0.22, 0.29
    for q in ([(-1, -1), (1, -1)], [(1, -1), (1, 1)], [(1, 1), (-1, 1)], [(-1, 1), (-1, -1)]):
        stuff.face([p(q[0][0] * lo, q[0][1] * lo * 1.15, 0.06), p(q[1][0] * lo, q[1][1] * lo * 1.15, 0.06), p(q[1][0] * hi, q[1][1] * hi * 1.15, 0.98), p(q[0][0] * hi, q[0][1] * hi * 1.15, 0.98)], mat)
    stuff.box(p(0, 0.02, 1.01), (0.64, 0.74, 0.06), mat, turn)
    stuff.box(p(0, 0, 1.055), (0.5, 0.58, 0.04), mat, turn)
    stuff.tube(p(-0.27, 0.36, 0.95), p(0.27, 0.36, 0.95), 0.018, 0.018, mat, 6)
    for k in (-1, 1):
        stuff.tube(p(k * 0.24, 0.3, 0.12), p(k * 0.30, 0.3, 0.12), 0.12, 0.12, 'tyre', 14)


lots = []
for s in (-1, 1):
    y = -13.0
    while y < D['length'] - 8:
        mid = y + 5.03
        if not street(mid, 12):
            pad = s > 0 and 0 <= mid < 40
            # The right side is open at first: car pads and low fences.
            if pad:
                fence(s * (LANE / 2 + 6.2), y, y + 10.06, 1.15, 'grey cedar')
            elif R.random() < 0.62 or (s < 0 and mid < 25):
                wide = R.uniform(5.2, 6.3)
                garage(s, y + 0.3 + wide / 2, wide, R.uniform(5.8, 6.6), R.uniform(2.35, 2.7), R.choice(wall_names), R.choice(('shingle', 'shingle brown')))
                fence(s * (LANE / 2 + 0.6), y + wide + 0.6, y + 10.0, 1.7, R.choice(('cedar', 'grey cedar')))
            else:
                fence(s * (LANE / 2 + 0.6), y, y + 10.0, R.uniform(1.55, 1.85), R.choice(('cedar', 'grey cedar')))
            if mid > 6:
                n = R.choice((0, 1, 2, 2))
                for k in range(n):
                    bin_(s * (LANE / 2 + (0.15 if not pad else 1.2)) + R.uniform(-0.1, 0.1), y + 7.2 + k * 0.85, ('bin green', 'bin grey')[k % 2], (math.pi / 2 if s < 0 else -math.pi / 2) + R.uniform(-0.25, 0.25))
        y += 10.06
stuff.done()

poles = Build('Poles', ALLEY, FRAME)
px, stands = -LANE / 2 - 0.05, []
y = 13.0
while y < D['length'] + 150:
    stands.append(y - 14 if street(y) else y)
    y += 37
for i, y in enumerate(stands):
    z = lane_z(y)
    poles.tube((px, y, z - 0.5), (px + 0.05, y, z + 11.4), 0.17, 0.115, 'pole', 14)
    for h, w in ((10.6, 2.5), (9.5, 1.9)):
        poles.box((px, y - 0.14, z + h), (w, 0.1, 0.13), 'pole')
        for s in (-1, 1):
            poles.tube((px + s * w * 0.28, y - 0.15, z + h - 0.06), (px, y - 0.12, z + h - 0.65), 0.014, 0.014, 'steel', 5)
            for k in (0.92, 0.42):
                poles.tube((px + s * w / 2 * k, y - 0.14, z + h + 0.06), (px + s * w / 2 * k, y - 0.14, z + h + 0.24), 0.05, 0.035, 'porcelain', 8)
    if i % 2 == 0:
        poles.tube((px + 0.42, y - 0.05, z + 7.7), (px + 0.42, y - 0.05, z + 8.75), 0.27, 0.27, 'steel', 20)
        poles.tube((px + 0.42, y - 0.05, z + 8.75), (px + 0.42, y - 0.05, z + 8.83), 0.29, 0.2, 'steel', 20)
        for k in (-0.1, 0.1):
            poles.tube((px + 0.42 + k, y - 0.05, z + 8.8), (px + 0.42 + k, y - 0.05, z + 9.05), 0.035, 0.025, 'porcelain', 8)
    for h in (1.6, 2.3):
        poles.box((px + 0.16, y, z + h), (0.01, 0.13, 0.2), 'trim' if h < 2 else 'steel')
poles.done(False)


def wire(pts, r, name):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', r, 1
    for run in pts:
        sp = cu.splines.new('POLY')
        sp.points.add(len(run) - 1)
        for q, p in zip(sp.points, run):
            q.co = (*p, 1)
    cu.materials.append(M['wire'])
    ob = bpy.data.objects.new(name, cu)
    ALLEY.objects.link(ob)
    ob.parent = FRAME


def hang(a, b, sag):
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, k / 16) - Vector((0, 0, sag * 4 * (k / 16) * (1 - k / 16))) for k in range(17)]


runs = [stands[0] - 37] + stands
thin, thick, drops = [], [], []
for a, b in zip(runs, runs[1:]):
    for dx, h in ((-1.15, 10.86), (-0.52, 10.86), (0.52, 10.86), (1.15, 10.86), (-0.87, 9.76), (0.87, 9.76)):
        thin.append(hang((px + dx, a - 0.14, lane_z(a) + h), (px + dx, b - 0.14, lane_z(b) + h), R.uniform(0.35, 0.6)))
    for dx, h in ((0.17, 7.2), (0.18, 6.8), (0.17, 6.5)):
        thick.append(hang((px + dx, a, lane_z(a) + h), (px + dx, b, lane_z(b) + h), R.uniform(0.5, 0.8)))
for y in stands[:6]:
    for s, x, dy, h in ((1, 17, 4, 4.6), (-1, -18, 5, 5.4), (1, 16, -7, 4.4)):
        drops.append(hang((px, y, lane_z(y) + 8.4), (x, y + dy, lane_z(y) + h - (1.8 if s > 0 else 0)), 0.55))
wire(thin, 0.009, 'Power wires')
wire(thick, 0.022, 'Phone cables')
wire(drops, 0.011, 'House drops')

# ---------- the city ----------
TONES = [(0.42, 0.40, 0.37), (0.30, 0.31, 0.33), (0.50, 0.46, 0.40), (0.22, 0.27, 0.30), (0.33, 0.22, 0.17), (0.55, 0.54, 0.52), (0.16, 0.20, 0.23)]
v, f, mats, uvs, tone = [], [], [], [], []


def put(pts, mat, uv, col):
    i = len(v)
    v.extend(pts)
    f.append(tuple(range(i, i + len(pts))))
    mats.append(mat)
    uvs.extend(uv)
    tone.extend([(*col, 1)] * len(pts))


for s in D['city']:
    ring, lo, top, col = s['ring'], s['base'] - 6, s['base'] + s['h'], tuple(c * R.uniform(0.75, 1.15) for c in R.choice(TONES))
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) < 0:
        ring = ring[::-1]
    run = 0
    for a, b in zip(ring, ring[1:] + ring[:1]):
        n = math.dist(a, b)
        put([(*a, lo), (*b, lo), (*b, top), (*a, top)], 0, [(run, -6), (run + n, -6), (run + n, s['h']), (run, s['h'])], col)
        run += n
    if s['kind'] == 0 and len(ring) < 9:
        c = [sum(p[k] for p in ring) / len(ring) for k in (0, 1)]
        for a, b in zip(ring, ring[1:] + ring[:1]):
            put([(*a, top), (*b, top), (*c, top + 2.4)], 1, [(0, 0), (8, 0), (4, 4)], col)
    else:
        put([(*p, top) for p in ring], 2, [tuple(p) for p in ring], col)
me = bpy.data.meshes.new('City')
me.from_pydata(v, [], f)
for k in ('facade', 'shingle', 'flat roof'):
    me.materials.append(M[k])
me.polygons.foreach_set('material_index', mats)
me.uv_layers.new(name='UVMap').data.foreach_set('uv', [k for q in uvs for k in q])
me.color_attributes.new('tone', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', [k for q in tone for k in q])
CITY.objects.link(bpy.data.objects.new('City', me))

# ---------- the land ----------
cols, rows = D['cols'], D['rings']
v, sea = [], []
for j, r in enumerate(D['radii']):
    for i in range(cols):
        a, z = math.radians(D['bearing'] - D['half'] + 2 * D['half'] * i / (cols - 1)), D['land'][j * cols + i]
        v.append((math.sin(a) * r, math.cos(a) * r, z))
        sea.append(1.0 if z + 0.87 * r * r / 12742000 < 0.35 else 0.0)
f = [(j * cols + i, j * cols + i + 1, (j + 1) * cols + i + 1, (j + 1) * cols + i)[::-1] for j in range(rows - 1) for i in range(cols - 1)]
# The fan starts 4 m out; a last ring of faces closes it under the eye.
v.append((0, 0, lane_z(0) - 0.3))
sea.append(0.0)
f += [(len(v) - 1, i + 1, i) for i in range(cols - 1)]
me = bpy.data.meshes.new('Land')
me.from_pydata(v, [], f)
me.materials.append(M['ground'])
me.polygons.foreach_set('use_smooth', [True] * len(f))
me.attributes.new('sea', 'FLOAT', 'POINT').data.foreach_set('value', sea)
LAND.objects.link(bpy.data.objects.new('Land', me))


# ---------- plants ----------
def tree(name, kind):
    b = Build(name, PLANTS)

    def twig(p, d, r, n, long):
        q = p + d * long
        b.tube(p, q, r, r * 0.68, 'bark', 6 if r > 0.03 else 4, False)
        if n == 0:
            for _ in range({'blossom': 20, 'bud': 5}[kind]):
                c, e = q + Vector([R.gauss(0, 0.26) for _ in range(3)]), Vector([R.gauss(0, 1) for _ in range(3)]).normalized()
                u, k = e.orthogonal().normalized(), R.uniform(0.05, 0.10)
                w = e.cross(u) * k
                b.face([c - u * k - w, c + u * k - w, c + u * k + w, c - u * k + w], kind)
            return
        for _ in range(R.choice((2, 3, 3))):
            e = (d + Vector([R.uniform(-0.75, 0.75), R.uniform(-0.75, 0.75), R.uniform(-0.15, 0.55)])).normalized()
            twig(q, e, r * 0.64, n - 1, long * R.uniform(0.68, 0.88))
    if kind == 'needle':
        h = 13
        b.tube((0, 0, 0), (0, 0, h), 0.22, 0.03, 'bark', 7, False)
        for k in range(3400):
            t = R.random() ** 0.8
            z, reach, a = 1.2 + t * (h - 1.1), (1 - t) ** 0.85 * 3.4 + 0.12, R.uniform(0, 6.283)
            rr = reach * R.uniform(0.25, 1)
            c, o = Vector((math.cos(a) * rr, math.sin(a) * rr, z - rr * 0.28)), Vector((math.cos(a), math.sin(a), -0.35)) * R.uniform(0.4, 0.75)
            s = Vector((-math.sin(a), math.cos(a), R.uniform(-0.3, 0.3))) * R.uniform(0.14, 0.3)
            b.face([c - o * 0.4 - s, c + o, c - o * 0.4 + s], 'needle')
    else:
        twig(Vector((0, 0, -0.3)), Vector((0.04, 0.02, 1)).normalized(), 0.17, 6 if kind == 'blossom' else 5, 1.75)
    ob = b.done()
    PLANTS.objects.unlink(ob)
    return ob.data


SORTS = {k: [tree(f'{k} tree {i}', k) for i in range(2)] for k in ('blossom', 'bud', 'needle')}


def plant(kind, p, scale, parent=None):
    ob = bpy.data.objects.new(f'{kind} tree', R.choice(SORTS[kind]))
    ob.location, ob.rotation_euler.z, ob.scale = p, R.uniform(0, 6.28), (scale,) * 3
    ob.parent = parent
    PLANTS.objects.link(ob)


for x, y, z, a, s in D['trees']:
    plant('needle' if a < 0.16 else 'blossom' if a > 0.84 else 'bud', (x, y, z - 0.2), (0.55 if a < 0.16 else 0.75) + s * 0.6)
for kind, x, y, k in (('blossom', 12.5, 40, 1.0), ('blossom', -12, 33, 0.95), ('bud', 14, 9.5, 0.75), ('needle', 31, 38, 1.15), ('bud', -13.5, 58, 1.0), ('blossom', 13, 70, 1.05), ('needle', -30, 62, 1.2), ('bud', 12, 116, 1.0), ('blossom', -11, 128, 1.0)):
    plant(kind, (x, y, lane_z(y) - 0.5 - (0.08 * x if x > 0 else 0)), k, FRAME)

tufts = []
for t in range(3):
    b = Build(f'Tuft {t}', PLANTS)
    for _ in range(26):
        a, r, h = R.uniform(0, 6.283), abs(R.gauss(0, 0.06)), R.uniform(0.08, 0.26)
        c, o = Vector((math.cos(a) * r, math.sin(a) * r, 0)), Vector((math.cos(a), math.sin(a), 0)) * h * R.uniform(0.1, 0.7)
        s = Vector((-math.sin(a), math.cos(a), 0)) * 0.006
        b.face([c - s, c + s, c + o * 0.5 + s * 0.7 + Vector((0, 0, h * 0.7)), c + o + Vector((0, 0, h))], 'grass')
    ob = b.done()
    PLANTS.objects.unlink(ob)
    tufts.append(ob.data)
for _ in range(5200):
    y, s = -6 + 105 * R.random() ** 1.7, R.choice((-1, 1))
    pad = s > 0 and y < 39
    x = s * (R.uniform(3.15, 9.0) if pad else 3.2 + abs(R.gauss(0, 0.16)))
    if street(y, 6):
        continue
    ob = bpy.data.objects.new('Tuft', R.choice(tufts))
    ob.location, ob.rotation_euler.z, ob.scale = (x, y, lane_z(y) - (0.02 if abs(x) < 3.5 else 0.26 + 0.02 * abs(x))), R.uniform(0, 6.28), (R.uniform(0.6, 1.5),) * 3
    ob.parent = FRAME
    PLANTS.objects.link(ob)

# ---------- camera, sun and sky ----------
cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
cam.data.sensor_fit, cam.data.sensor_height, cam.data.lens, cam.data.clip_start, cam.data.clip_end = 'VERTICAL', 24, CAM['lens'], 0.1, 60000
b, p = math.radians(CAM['bearing']), math.radians(CAM['pitch'])
cam.location = (math.cos(AXIS) * CAM['side'], -math.sin(AXIS) * CAM['side'], lane_z(0) + 0.1 + CAM['eye'])
cam.rotation_euler = Vector((math.sin(b) * math.cos(p), math.cos(b) * math.cos(p), math.sin(p))).to_track_quat('-Z', 'Y').to_euler()
RIG.objects.link(cam)
scene.camera = cam

b, e = math.radians(SUN['bearing']), math.radians(SUN['up'])
to_sun = Vector((math.sin(b) * math.cos(e), math.cos(b) * math.cos(e), math.sin(e)))
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
sun.data.energy, sun.data.color, sun.data.angle = 8.0, (1.0, 0.60, 0.30), math.radians(0.6)
sun.rotation_euler = to_sun.to_track_quat('Z', 'Y').to_euler()
RIG.objects.link(sun)

world = bpy.data.worlds.new('Evening sky')
scene.world = world
world.use_nodes = True
t = world.node_tree
t.nodes.clear()
sky = t.nodes.new('ShaderNodeTexSky')
kinds = [k.identifier for k in sky.bl_rna.properties['sky_type'].enum_items]
sky.sky_type = next(k for k in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if k in kinds)
sky.sun_disc, sky.sun_elevation, sky.sun_rotation = False, e, b
for name, value in (('air_density', 1.2), ('aerosol_density', 1.8), ('dust_density', 1.8), ('ozone_density', 1.4)):
    if hasattr(sky, name):
        setattr(sky, name, value)
back = t.nodes.new('ShaderNodeBackground')
back.inputs[1].default_value = 0.17
out = t.nodes.new('ShaderNodeOutputWorld')
t.links.new(sky.outputs[0], back.inputs[0])
t.links.new(back.outputs[0], out.inputs[0])

# ---------- render ----------
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    scene.cycles.device = 'GPU'
except Exception as err:
    print('No Metal, so the CPU renders:', err)
scene.cycles.samples, scene.cycles.use_adaptive_sampling, scene.cycles.use_denoising = SAMPLES, True, True
scene.cycles.max_bounces, scene.cycles.transparent_max_bounces, scene.cycles.sample_clamp_indirect = 6, 4, 6.0
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = WIDTH, round(WIDTH * 0.625), 100
scene.view_settings.view_transform = 'AgX'
looks = [k.identifier for k in scene.view_settings.bl_rna.properties['look'].enum_items]
scene.view_settings.look = next((k for k in ('AgX - High Contrast', 'High Contrast') if k in looks), 'None')
scene.view_settings.exposure = 0.4
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = PNG
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print('OBJECTS', len(bpy.data.objects), 'SKY', sky.sky_type)
bpy.ops.render.render(write_still=True)
