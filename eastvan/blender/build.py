# Builds the East Van alley in Blender from real data, lights it and renders it.
# Run headless with factory settings:
#   Blender -b --factory-startup -P build.py -- scene.json out.blend out.png [width samples true|composed]
# The far view can be true to the map, or composed: a nearer downtown, mountains further left.
# World: x east, y north, z up, metres. The alley's own frame: X right, Y down the alley.
import bpy, json, math, random, sys
from mathutils import Matrix, Vector

SCENE, BLEND, PNG, *REST = sys.argv[sys.argv.index('--') + 1:]
WIDTH, SAMPLES = (int(REST[0]) if REST else 1600), (int(REST[1]) if len(REST) > 1 else 96)
COMPOSED = (REST[2] if len(REST) > 2 else 'composed') == 'composed'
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


def ground_z(x, y):
    """The real ground at a point of the alley's frame."""
    e, n = x * math.cos(AXIS) + y * math.sin(AXIS), -x * math.sin(AXIS) + y * math.cos(AXIS)
    r, b = math.hypot(e, n), (math.degrees(math.atan2(e, n)) - D['bearing'] + 540) % 360 - 180
    u = min(D['cols'] - 1.001, max(0.0, (b + D['half']) / (2 * D['half']) * (D['cols'] - 1)))
    j = max(0, min(D['rings'] - 2, next((k for k, q in enumerate(D['radii']) if q > r), 1) - 1))
    v, i = min(1.0, max(0.0, (r - D['radii'][j]) / (D['radii'][j + 1] - D['radii'][j]))), int(u)
    at = lambda q: D['land'][q * D['cols'] + i] * (1 - u + i) + D['land'][q * D['cols'] + i + 1] * (u - i)
    return at(j) * (1 - v) + at(j + 1) * v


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


def shakes(name, color):
    """Cedar shingles on a wall: courses, with a joint and a tone for each shingle."""
    n = Nodes(name)
    uv = n.new('ShaderNodeUVMap').outputs[0]
    b = n.new('ShaderNodeTexBrick', offset=0.5, squash=1.0, i={'Vector': uv, 'Color1': (*[c * 0.62 for c in color], 1), 'Color2': (*[min(1, c * 1.25) for c in color], 1), 'Mortar': (*[c * 0.12 for c in color], 1), 'Scale': 1.0, 'Mortar Size': 0.006, 'Brick Width': 0.14, 'Row Height': 0.17})
    f = n.math('FRACT', n.math('DIVIDE', n.new('ShaderNodeSeparateXYZ', i={0: uv}).outputs[1], 0.17))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': b.outputs[0], 'Roughness': 0.9, 'Specular IOR Level': 0.2, 'Normal': n.bump(f, 0.5, 0.02)}).outputs[0])


def bricks():
    n = Nodes('Brick')
    b = n.new('ShaderNodeTexBrick', i={'Vector': n.new('ShaderNodeUVMap').outputs[0], 'Color1': (0.24, 0.07, 0.04, 1), 'Color2': (0.14, 0.045, 0.03, 1), 'Mortar': (0.28, 0.25, 0.22, 1), 'Scale': 1.0, 'Mortar Size': 0.008, 'Brick Width': 0.21, 'Row Height': 0.075})
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': b.outputs[0], 'Roughness': 0.9}).outputs[0])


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
    lit = n.math('MULTIPLY', n.math('GREATER_THAN', n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': room}).outputs[0], 0.93), hole)
    wall = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': tone.outputs[0], 'Roughness': 0.8}).outputs[0]
    glass = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (0.03, 0.04, 0.05, 1), 'Roughness': 0.12, 'Emission Color': (1.0, 0.62, 0.3, 1), 'Emission Strength': n.math('MULTIPLY', lit, 1.6)}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: hole, 1: wall, 2: glass}).outputs[0])


def leaf(name, a, b):
    n = Nodes(name)
    c = n.mix(n.new('ShaderNodeObjectInfo').outputs['Random'], a, b)
    c = n.mix(n.math('MULTIPLY', n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': n.new('ShaderNodeNewGeometry').outputs['True Normal']}).outputs[0], 0.5), c, tuple(x * 0.55 for x in a))
    front, back = n.new('ShaderNodeBsdfDiffuse', i={'Color': c}).outputs[0], n.new('ShaderNodeBsdfTranslucent', i={'Color': c}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: 0.45, 1: front, 2: back}).outputs[0])


WALLS = [('Oxblood', (0.20, 0.035, 0.028)), ('Deep teal', (0.035, 0.13, 0.14)), ('Ochre', (0.42, 0.25, 0.07)), ('Moss', (0.13, 0.16, 0.075)), ('Heritage blue', (0.10, 0.17, 0.25)), ('Cream', (0.58, 0.51, 0.38)), ('Slate', (0.13, 0.14, 0.155)), ('Plum', (0.16, 0.07, 0.10))]
STUCCO = [('Stucco white', (0.62, 0.60, 0.55)), ('Stucco pink', (0.55, 0.36, 0.30)), ('Stucco mint', (0.36, 0.46, 0.38)), ('Stucco grey', (0.33, 0.33, 0.32)), ('Stucco buff', (0.52, 0.42, 0.28))]
M = {f'wall {k}': boards(f'Siding {k}', c, 0.13, wear=0.35) for k, c in WALLS}
M.update({f'shake {k}': shakes(f'Shakes {k}', c) for k, c in WALLS})
M.update({k: plain(k, c, 0.95, vary=0.14, scale=0.8, bump=0.7) for k, c in STUCCO})
M.update({
    'asphalt': asphalt(), 'ground': ground(), 'facade': facade(),
    'shingle': boards('Shingles', (0.075, 0.07, 0.07), 0.14, rough=0.95), 'shingle brown': boards('Brown shingles', (0.11, 0.07, 0.05), 0.14, rough=0.95),
    'cedar': planks('Cedar planks', (0.27, 0.16, 0.09)), 'grey cedar': planks('Old cedar planks', (0.24, 0.215, 0.185)),
    'brick': bricks(), 'deck': planks('Deck wood', (0.22, 0.15, 0.10)), 'curtain': plain('Curtain', (0.5, 0.46, 0.4), 0.9), 'ivy': leaf('Ivy', (0.02, 0.055, 0.012), (0.05, 0.10, 0.02)),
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
PAINT, DASH = [k for k, _ in WALLS], [k for k, _ in STUCCO]


class Lot:
    """A house on its lot. u runs along the alley, v toward the alley, z up."""

    def __init__(self, b, side, x, y, base):
        self.b, self.s, self.x, self.y, self.z = b, side, x, y, base

    def p(self, u, v, z):
        return (self.x - self.s * v, self.y + u, self.z + z)

    def box(self, c, size, mat):
        self.b.box(self.p(*c), (size[1], size[0], size[2]), mat)

    def quad(self, pts, mat):
        q = [self.p(*k) for k in pts]
        self.b.face(q if self.s > 0 else q[::-1], mat)

    def slab(self, pts, thick, top, under='trim'):
        """A roof plane with an edge."""
        lo = [(u, v, z - thick) for u, v, z in pts]
        self.quad(pts, top)
        self.quad(lo[::-1], under)
        for i in range(4):
            j = (i + 1) % 4
            self.quad([lo[i], lo[j], pts[j], pts[i]], under)

    def window(self, u, v, z, w, h, face='v', kind='sash'):
        """On the rear wall (face v) or a side wall (face u, with its sign in w)."""
        k = 1 if face == 'v' else (1 if u > 0 else -1)
        lit, veil = R.random() < 0.2, R.random() < 0.4

        def bar(du, dz, dw, dh, out, deep, mat):
            if face == 'v':
                self.box((u + du, v + out, z + dz), (dw, deep, dh), mat)
            else:
                self.box((u + k * out, v + du, z + dz), (deep, dw, dh), mat)
        bar(0, 0, w + 0.26, h + 0.26, 0.02, 0.08, 'trim')
        bar(0, 0, w, h, 0.045, 0.06, 'lit glass' if lit else 'curtain' if veil and h > 1 else 'glass')
        bar(0, 0, w, 0.06, 0.075, 0.06, 'trim')
        if kind == 'pair':
            bar(0, 0, 0.10, h, 0.075, 0.07, 'trim')
        bar(0, -h / 2 - 0.15, w + 0.42, 0.07, 0.07, 0.2, 'trim')

    def gable(self, w, l, eave, pitch, roof, wall, over=0.5, thick=0.17):
        """The ridge runs away from the alley, so the gable faces it."""
        rise = math.tan(math.radians(pitch)) * w / 2
        for v in (-l / 2, l / 2):
            q = [(-w / 2, v, eave), (w / 2, v, eave), (0, v, eave + rise)]
            self.quad(q if v > 0 else q[::-1], wall)
        o, k = over * rise / (w / 2), l / 2 + over
        self.slab([(-w / 2 - over, -k, eave - o + thick), (-w / 2 - over, k, eave - o + thick), (0, k, eave + rise + thick), (0, -k, eave + rise + thick)][::-1], thick, roof)
        self.slab([(w / 2 + over, k, eave - o + thick), (w / 2 + over, -k, eave - o + thick), (0, -k, eave + rise + thick), (0, k, eave + rise + thick)][::-1], thick, roof)
        for u in (-1, 1):
            self.box((u * (w / 2 + over + 0.05), 0, eave - o + 0.08), (0.11, 2 * k, 0.12), 'trim')
        return rise

    def pipe(self, u, v, z0, z1):
        self.b.tube(self.p(u, v, z0), self.p(u, v, z1), 0.045, 0.045, 'trim', 8)

    def rail(self, u0, u1, v0, v1, z, mat):
        n = max(2, int((abs(u1 - u0) + abs(v1 - v0)) / 0.14))
        mid = ((u0 + u1) / 2, (v0 + v1) / 2)
        for h in (0.95, 0.1):
            self.box((*mid, z + h), (abs(u1 - u0) + 0.07, abs(v1 - v0) + 0.07, 0.06), mat)
        for i in range(n + 1):
            f = i / n
            post = i % 11 == 0
            self.box((u0 + (u1 - u0) * f, v0 + (v1 - v0) * f, z + 0.5), ((0.09, 0.09, 1.0) if post else (0.035, 0.035, 0.9)), mat)

    def stair(self, u, v, z, wide, mat, along=1):
        """Steps go down from a deck, along the wall."""
        n = max(2, round(z / 0.19))
        for i in range(n):
            self.box((u + along * (i + 0.5) * 0.26, v, z - (i + 1) * z / n + 0.02), (0.28, wide, 0.05), mat)
        for e in (-wide / 2, wide / 2):
            a, c = self.p(u, v + e, z + 0.95), self.p(u + along * n * 0.26, v + e, 0.95)
            self.b.tube(a, c, 0.035, 0.035, mat, 6)
            for i in range(0, n + 1, 3):
                q = (u + along * i * 0.26, v + e, z - i * z / n)
                self.box((q[0], q[1], q[2] + 0.47), (0.06, 0.06, 0.95), mat)

    def chimney(self, u, v, z, h):
        self.box((u, v, z + h / 2), (0.62, 0.62, h), 'brick')
        self.box((u, v, z + h + 0.05), (0.76, 0.76, 0.1), 'concrete')
        self.b.tube(self.p(u, v, z + h), self.p(u, v, z + h + 0.35), 0.11, 0.1, 'brick', 8)


def edwardian(b, side, x, y, base, near):
    """1910: tall, narrow, a steep gable, shingles above and boards below."""
    a = Lot(b, side, x, y, base)
    c, w, l = R.choice(PAINT), R.uniform(6.9, 7.5), R.uniform(11.5, 13)
    up, foot, eave = R.choice(PAINT), 1.15, 6.6
    a.box((0, 0, foot / 2 - 1), (w - 0.1, l - 0.1, foot + 2), 'concrete')
    a.box((0, 0, foot + 1.45), (w, l, 2.9), f'wall {c}')
    a.box((0, 0, (foot + 2.9 + eave) / 2), (w + 0.06, l + 0.06, eave - foot - 2.9), f'shake {up}')
    a.box((0, 0, foot + 2.9), (w + 0.22, l + 0.22, 0.24), 'trim')
    rise = a.gable(w, l, eave, R.uniform(44, 49), R.choice(('shingle', 'shingle brown')), f'shake {up}', 0.55)
    if not near:
        return
    r = l / 2 + 0.03
    a.window(0, r, eave + rise * 0.36, 0.85, 1.25)
    for u in (-w * 0.27, w * 0.27):
        a.window(u, r, foot + 4.35, 1.0, 1.45, kind='sash')
    for u in (-1, 1):
        for e in (-0.45, -0.1, 0.24):
            a.window(u * w / 2, e * l + R.uniform(-0.4, 0.4), foot + R.choice((1.6, 4.35)), R.choice((0.8, 1.0)), 1.4, 'u')
        a.box((u * (w / 2 + 0.02), l / 2 + 0.02, (foot + eave) / 2), (0.16, 0.16, eave - foot), 'trim')
        for k in range(7):
            a.box((u * (w / 2 + 0.28), -l / 2 + (k + 0.5) * l / 7, eave - 0.12), (0.5, 0.09, 0.14), 'trim')
    a.pipe(w / 2 + 0.12, l / 2 - 0.15, 0, eave - 0.3)
    a.chimney(R.choice((-1, 1)) * w * 0.2, R.uniform(-3, 1), eave + rise * 0.45, rise * 0.55 + 1.3)
    porch(a, w, l, foot, c)


def porch(a, w, l, foot, c):
    """The back porch: a lean-to that someone closed in, a deck, and stairs."""
    k, deep, pw = R.choice((-1, 1)), 2.3, w * 0.55
    u, v = k * (w - pw) / 2, l / 2 + deep / 2
    a.box((u, v, foot / 2 - 0.7), (pw, deep, foot + 1.4), 'concrete')
    a.box((u, v, foot + 1.25), (pw, deep, 2.5), f'wall {R.choice((c, "Cream"))}')
    a.slab([(u - pw / 2 - 0.25, v + deep / 2 + 0.3, foot + 2.45), (u + pw / 2 + 0.25, v + deep / 2 + 0.3, foot + 2.45), (u + pw / 2 + 0.25, v - deep / 2, foot + 3.35), (u - pw / 2 - 0.25, v - deep / 2, foot + 3.35)], 0.14, 'shingle')
    for e in (-0.28, 0.05, 0.36):
        a.window(u + e * pw, v + deep / 2, foot + 1.55, pw * 0.27, 1.2)
    d, dw = u - k * (pw / 2 + (w - pw) / 2), w - pw
    a.box((d, v, foot - 0.06), (dw, deep, 0.12), 'deck')
    for e in (-1, 1):
        a.box((d + e * dw * 0.42, v + deep * 0.42, foot / 2 - 0.8), (0.12, 0.12, foot + 1.6), 'deck')
    a.rail(d - dw / 2, d + dw / 2, v + deep / 2 - 0.05, v + deep / 2 - 0.05, foot, 'deck')
    a.box((d, l / 2 + 0.05, foot + 1.05), (0.95, 0.08, 2.1), R.choice(('trim', 'wall Oxblood', 'wall Deep teal')))
    a.stair(d - k * dw / 2, v, foot, 1.0, 'deck', -k)


def special(b, side, x, y, base, near):
    """The Vancouver Special, 1970: a long stucco box, a low gable, a deck on the back."""
    a = Lot(b, side, x, y, base)
    c, w, l, eave = R.choice(DASH), R.uniform(8.0, 8.6), R.uniform(14.5, 16), 5.3
    a.box((0, 0, eave / 2 - 0.6), (w, l, eave + 1.2), c)
    rise = a.gable(w, l, eave, R.uniform(13, 16), R.choice(('shingle', 'flat roof', 'shingle brown')), c, 0.75, 0.2)
    if not near:
        return
    r, deep = l / 2, 2.7
    a.box((0, r + deep / 2, 2.62), (w, deep, 0.16), 'deck')
    a.box((0, r + deep, 2.6), (w + 0.06, 0.06, 0.26), 'trim')
    for u in (-w / 2 + 0.12, 0, w / 2 - 0.12):
        a.box((u, r + deep - 0.12, 1.0), (0.13, 0.13, 3.1), 'trim')
    a.rail(-w / 2, w / 2, r + deep - 0.04, r + deep - 0.04, 2.7, 'steel')
    for u in (-w / 2, w / 2):
        a.rail(u, u, r, r + deep, 2.7, 'steel')
    a.window(-w * 0.22, r, 3.85, 2.1, 2.05, kind='pair')
    a.window(w * 0.27, r, 4.05, 1.5, 1.15, kind='pair')
    a.window(-w * 0.25, r, 1.35, 1.6, 0.95, kind='pair')
    a.box((w * 0.2, r + 0.04, 1.05), (0.95, 0.08, 2.1), 'trim')
    for u in (-1, 1):
        for e in (-0.3, 0.05, 0.3):
            for z in (1.4, 4.05):
                if R.random() < 0.75:
                    a.window(u * w / 2, e * l, z, R.choice((0.9, 1.4)), 1.0, 'u', 'pair')
    a.pipe(-w / 2 - 0.05, r + 0.05, 0, eave - 0.1)
    a.stair(R.choice((-1, 1)) * w / 2, r + deep / 2, 2.7, 1.0, 'deck', R.choice((-1, 1)))
    a.chimney(w * 0.28, -l * 0.1, eave + 0.2, rise + 1.0)


def bungalow(b, side, x, y, base, near):
    """1925: one floor on a high basement, stucco below, a dormer room above."""
    a = Lot(b, side, x, y, base)
    c, low, w, l, foot, eave = R.choice(PAINT), R.choice(DASH), R.uniform(7.4, 8.0), R.uniform(10.5, 12), 1.5, 4.5
    a.box((0, 0, foot / 2 - 0.9), (w, l, foot + 1.8), low)
    a.box((0, 0, (foot + eave) / 2), (w + 0.05, l + 0.05, eave - foot), f'wall {c}')
    a.box((0, 0, foot), (w + 0.2, l + 0.2, 0.2), 'trim')
    rise = a.gable(w, l, eave, R.uniform(34, 39), R.choice(('shingle', 'shingle brown')), f'shake {c}', 0.6)
    if not near:
        return
    r = l / 2 + 0.03
    a.window(0, r, eave + rise * 0.34, 1.5, 1.1, kind='pair')
    a.window(-w * 0.26, r, foot + 1.65, 1.3, 1.3, kind='pair')
    a.window(-w * 0.26, r, foot * 0.5, 1.1, 0.55)
    for u in (-1, 1):
        for e in (-0.32, 0.02, 0.3):
            a.window(u * w / 2, e * l, foot + 1.65, R.choice((0.85, 1.3)), 1.25, 'u', R.choice(('sash', 'pair')))
        a.box((u * (w / 2 + 0.02), l / 2 + 0.02, (foot + eave) / 2), (0.15, 0.15, eave - foot), 'trim')
    a.pipe(-w / 2 - 0.1, l / 2 - 0.2, 0, eave - 0.3)
    a.chimney(w * 0.22, 0.5, eave + rise * 0.35, rise * 0.65 + 1.1)
    porch(a, w * 0.92, l, foot, c)


def shed(b, x, y, base, w, d, h, wall, roof, pitch):
    """A garage: its ridge runs away from the alley. w is along the alley."""
    a = Lot(b, 1 if x > 0 else -1, x, y, base)
    a.box((0, 0, h / 2 - 0.3), (w, d, h + 0.6), wall)
    if pitch:
        a.gable(w, d, h, pitch, roof, wall, 0.3, 0.12)
    else:
        a.slab([(-w / 2 - 0.2, d / 2 + 0.25, h + 0.38), (w / 2 + 0.2, d / 2 + 0.25, h + 0.38), (w / 2 + 0.2, -d / 2 - 0.2, h + 0.14), (-w / 2 - 0.2, -d / 2 - 0.2, h + 0.14)], 0.2, 'flat roof')
    return a


# The scene is arranged by eye. Lots are 33 ft wide, as they are here.
rows = Build('Houses on the alley', HOUSES, FRAME)
FIRST = {1: [bungalow, special, bungalow, edwardian, edwardian, bungalow], -1: [edwardian, special, edwardian, bungalow, edwardian]}
SORT = (edwardian, edwardian, edwardian, bungalow, bungalow, special, special)
for s in (-1, 1):
    k = 0
    y = -8.0 if s < 0 else 12.0
    while y < D['length'] - 10:
        if not street(y, 11):
            x = s * (LANE / 2 + 17 + R.uniform(-0.6, 0.6))
            # The right side steps down the hill, so the water and the peaks stay clear.
            base = min(ground_z(x, y), lane_z(y) - (0.1 if s < 0 else 0.6)) - (0 if s < 0 else max(0.0, 3.1 - 0.035 * y))
            (FIRST[s][k] if k < len(FIRST[s]) else R.choice(SORT))(rows, s, x, y, base, y < 210)
            k += 1
        y += 10.06
rows.done()

blocks = Build('Houses on the next streets', HOUSES, FRAME)
for x0 in (47, 78, 122, 153, 197):
    for s in (-1, 1):
        y = 14.0
        while y < 620:
            if not street(y, 11) and R.random() < 0.93:
                x = s * (x0 + R.uniform(-0.8, 0.8))
                # These show their fronts or their backs in turn.
                R.choice(SORT)(blocks, s if x0 in (78, 153) else -s, x, y, ground_z(x, y) - 0.4, x0 < 80 and y < 130)
            y += 10.06
blocks.done()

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


def garage(s, y, wide, deep, h, wall, roof, pitch):
    x, z = s * (LANE / 2 + 0.55 + deep / 2), lane_z(y)
    shed(stuff, x, y, z, wide, deep, h, wall, roof, pitch)
    face, gap = s * (LANE / 2 + 0.55), wide - 1.1
    kind = R.choice(('panel', 'panel', 'barn'))
    if kind == 'panel':
        stuff.box((face - s * 0.02, y, z + 1.08), (0.08, gap, 2.16), 'door')
    else:
        paint = f'wall {R.choice(PAINT)}'
        for k in (-1, 1):
            stuff.box((face - s * 0.04, y + k * gap / 4, z + 1.08), (0.08, gap / 2 - 0.04, 2.1), paint)
            for h2 in (0.15, 1.08, 2.0):
                stuff.box((face - s * 0.09, y + k * gap / 4, z + h2), (0.05, gap / 2 - 0.08, 0.13), 'trim')
    for k in (-1, 1):
        stuff.box((face - s * 0.04, y + k * (gap / 2 + 0.07), z + 1.12), (0.1, 0.14, 2.24), 'trim')
    stuff.box((face - s * 0.04, y, z + 2.24), (0.1, gap + 0.3, 0.16), 'trim')
    stuff.box((face + s * 0.1, y, z + 0.04), (1.4, gap + 0.2, 0.12), 'concrete')
    if R.random() < 0.45:
        stuff.box((face - s * 0.16, y, z + 2.45), (0.16, 0.13, 0.1), 'lamp')


def ivy(x, y0, y1, z, tall, thick):
    """Leaves that climb a fence or a wall."""
    for _ in range(int((y1 - y0) * tall * 210)):
        y, h = R.uniform(y0, y1), tall * R.random() ** 0.8
        if h > tall * (0.45 + 0.55 * math.sin((y - y0) / (y1 - y0) * math.pi)) + R.uniform(-0.1, 0.1):
            continue
        c = Vector((x + R.gauss(0, thick), y, z(y) + h))
        e = Vector((R.gauss(0, 1), R.gauss(0, 0.6), R.gauss(0.4, 0.6))).normalized()
        u, k = e.orthogonal().normalized(), R.uniform(0.045, 0.085)
        w = e.cross(u) * k
        green.face([c - u * k, c - w, c + u * k, c + w], 'ivy')


green = Build('Ivy', PLANTS, FRAME)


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
            pad = s > 0 and mid < 26
            # The right side is open at first: car pads and low fences.
            if pad:
                fence(s * (LANE / 2 + 6.2), y, y + 10.06, 0.95, 'grey cedar')
            elif R.random() < 0.62 or mid < (25 if s < 0 else 38):
                wide = R.uniform(5.2, 6.3)
                garage(s, y + 0.3 + wide / 2, wide, R.uniform(5.8, 6.6), R.uniform(2.35, 2.7), R.choice([f'wall {k}' for k in PAINT] + DASH), R.choice(('shingle', 'shingle brown')), R.choice((0, 24, 30, 36)))
                if R.random() < 0.3:
                    ivy(s * (LANE / 2 + 0.5), y + 0.2, y + 2.6, lane_z, 2.6, 0.06)
                fence(s * (LANE / 2 + 0.6), y + wide + 0.6, y + 10.0, 1.7, R.choice(('cedar', 'grey cedar')))
            else:
                fence(s * (LANE / 2 + 0.6), y, y + 10.0, R.uniform(1.55, 1.85), R.choice(('cedar', 'grey cedar')))
            if mid > 6:
                n = R.choice((0, 1, 2, 2))
                for k in range(n):
                    bin_(s * (LANE / 2 + (0.15 if not pad else 1.2)) + R.uniform(-0.1, 0.1), y + 7.2 + k * 0.85, ('bin green', 'bin grey')[k % 2], (math.pi / 2 if s < 0 else -math.pi / 2) + R.uniform(-0.25, 0.25))
        y += 10.06
for s, a, c in ((-1, 27.0, 30.2), (1, 52, 58), (-1, 68, 73), (1, 80, 86)):
    ivy(s * (LANE / 2 + (6.12 if s > 0 and c < 40 else 0.55)), a, c, lane_z, 1.5, 0.09)
green.done()
# A hoop over the alley, and blue boxes by the fences.
hy = 46.0
stuff.box((LANE / 2 + 0.75, hy, lane_z(hy) + 1.7), (0.1, 0.1, 3.6), 'steel')
stuff.box((LANE / 2 + 0.35, hy, lane_z(hy) + 3.35), (0.05, 1.15, 0.8), 'trim')
for k in range(14):
    q = [2 * math.pi * (k + e) / 14 for e in (0, 1)]
    stuff.tube(*[(LANE / 2 + 0.08 + math.cos(v) * 0.23, hy + math.sin(v) * 0.23, lane_z(hy) + 3.08) for v in q], 0.012, 0.012, 'bin blue', 5)
for s, y in ((-1, 9.2), (1, 41.5), (-1, 44), (1, 63)):
    stuff.box((s * (LANE / 2 + 0.1), y, lane_z(y) + 0.27), (0.42, 0.62, 0.34), 'bin blue')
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
    for s, x, dy, h in ((1, 14.5, 4, 5.0), (-1, -14.0, 5, 6.2), (1, 14.5, -7, 5.0)):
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
    if s['d'] < 640 and s['h'] < 14 or s['d'] < 330:
        continue
    if COMPOSED and s['d'] > 2500:
        # Downtown comes nearer: the same shapes, half as large again.
        s['ring'] = [(x * 0.66, y * 0.66) for x, y in s['ring']]
        s['base'] = lane_z(0) + (s['base'] - lane_z(0)) * 0.66
    elif COMPOSED and s['d'] > 1650:
        continue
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
        wet = z + 0.87 * r * r / 12742000 < 0.35
        if COMPOSED:
            # The far shore swings left and the peaks stand a little taller.
            k = min(1.0, max(0.0, (r - 3200) / 4300))
            k = k * k * (3 - 2 * k)
            a, z = a - math.radians(13) * k, z * (1 + 0.35 * k) if z > 0 else z
        v.append((math.sin(a) * r, math.cos(a) * r, z))
        sea.append(1.0 if wet else 0.0)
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
    if math.hypot(x, y) < 640:
        continue
    plant('needle' if a < 0.16 else 'blossom' if a > 0.84 else 'bud', (x, y, z - 0.2), (0.55 if a < 0.16 else 0.75) + s * 0.6)
# Cherry trees line the next streets. Yards hold one tree in two.
for x0 in (31, 38.5, 106, 113.5):
    for s in (-1, 1):
        y = 8.0 + R.uniform(0, 5)
        while y < 560:
            if not street(y, 9) and R.random() < 0.8:
                plant('blossom' if x0 < 50 or R.random() < 0.3 else 'bud', (s * x0, y, ground_z(s * x0, y) - 0.4 - (1.5 if s > 0 and y < 60 else 0)), R.uniform(0.75, 1.05), FRAME)
            y += R.uniform(9, 13)
for s in (-1, 1):
    y = 34.0
    while y < 420:
        if not street(y, 10) and R.random() < 0.55:
            x = s * (LANE / 2 + R.uniform(8.2, 9.4))
            kind = R.choice(('blossom', 'bud', 'bud', 'bud', 'needle'))
            plant(kind, (x, y, min(lane_z(y), ground_z(x, y)) - 0.4), R.uniform(0.5, 0.8) if kind == 'needle' else R.uniform(0.6, 0.85), FRAME)
        y += 10.06

# Three trees are placed for the picture.
for kind, x, y, k in (('blossom', 10.6, 23.0, 0.72), ('blossom', -12.2, 52, 1.0), ('blossom', 12.5, 74, 0.9)):
    plant(kind, (x, y, min(lane_z(y), ground_z(x, y)) - 0.5), k, FRAME)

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
    pad = s > 0 and y < 27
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
