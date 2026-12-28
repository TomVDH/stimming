# Builds the East Van alley in Blender from real data, lights it and renders it.
# Run headless with factory settings:
#   Blender -b --factory-startup -P build.py -- scene.json pole.json out.blend out.png [width samples true|composed]
#   Blender -b --factory-startup -P build.py -- scene.json pole.json new.blend houses|garages source.blend
# The far view can be true to the map, or composed: a nearer downtown, mountains further left.
# World: x east, y north, z up, metres. The alley's own frame: X right, Y down the alley.
import bpy, inspect, json, math, os, random, sys
from pathlib import Path
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import houses, junk, kit

SCENE, POLE, BLEND, PNG, *REST = sys.argv[sys.argv.index('--') + 1:]
SOURCE = Path(REST.pop(0)).resolve() if PNG in ('houses', 'garages') else None
WIDTH, SAMPLES = (int(REST[0]) if REST else 1600), (int(REST[1]) if len(REST) > 1 else 96)
COMPOSED = (REST[2] if len(REST) > 2 else 'composed') == 'composed'
D, TOY = json.load(open(SCENE)), json.load(open(POLE))
# Salsbury Drive crosses at 94 m. The picture leaves it out, so the alley runs on to Commercial Diversion.
D['crossings'] = [c for c in D['crossings'] if c != 94]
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


# Each garage front: side, then where it starts and ends. The garage loop below checks this file and writes it.
FRONTS = Path(__file__).with_name('fronts.json')
fronts = json.loads(FRONTS.read_text()) if FRONTS.exists() else []


def terraces(flats, keep):
    """A map of y that makes the ground nearly flat on each stretch in flats. keep is the share of the slope that stays there."""
    knots = []
    for a, b in sorted(flats):
        mid, half = (a + b) / 2, (b - a) / 2 * keep
        # Open ground between two stretches keeps its own slope.
        if not knots or a - knots[-1][0] > 6:
            knots += [(knots[-1][0] + 3,) * 2] if knots else []
            knots += [(a - 3,) * 2]
        knots += [(a, mid - half), (b, mid + half)]
    knots += [(knots[-1][0] + 3,) * 2] if knots else []

    def at(y):
        for (a, p), (b, q) in zip(knots, knots[1:]):
            if a <= y <= b:
                return p + (q - p) * (y - a) / (b - a)
        return y
    return at, [k[0] for k in knots]


# A garage floor is level, so the asphalt climbs or falls to meet it. Past 130 m the fall is too small to show.
FLAT = {s: terraces([(a, b) for k, a, b in fronts if k == s and b < 130], 0.35) for s in (-1, 1)}
# Each lot of the houses is a terrace too.
LOTS = {s: terraces([(y - 3.9, y + 3.9) for y in (y0 + 10.06 * k for k in range(14)) if not any(abs(y - c) < 11 for c in D['crossings'])], 0.3) for s, y0 in ((-1, -8.0), (1, 12.0))}


def lane_at(x, y):
    """The lane's height at a point: its own slope in the middle, level with the garage floors at the edges."""
    return mix(lane_z(y), lane_z(FLAT[1 if x > 0 else -1][0](y)), smooth(0.9, 3.35, abs(x)))


def ground_z(x, y):
    """The real ground at a point of the alley's frame."""
    e, n = x * math.cos(AXIS) + y * math.sin(AXIS), -x * math.sin(AXIS) + y * math.cos(AXIS)
    r, b = math.hypot(e, n), (math.degrees(math.atan2(e, n)) - D['bearing'] + 540) % 360 - 180
    u = min(D['cols'] - 1.001, max(0.0, (b + D['half']) / (2 * D['half']) * (D['cols'] - 1)))
    j = max(0, min(D['rings'] - 2, next((k for k, q in enumerate(D['radii']) if q > r), 1) - 1))
    v, i = min(1.0, max(0.0, (r - D['radii'][j]) / (D['radii'][j + 1] - D['radii'][j]))), int(u)
    at = lambda q: D['land'][q * D['cols'] + i] * (1 - u + i) + D['land'][q * D['cols'] + i + 1] * (u - i)
    return at(j) * (1 - v) + at(j + 1) * v


def smooth(a, b, v):
    k = min(1.0, max(0.0, (v - a) / (b - a)))
    return k * k * (3 - 2 * k)


def mix(a, b, k):
    return a + (b - a) * k


def warp(e, n):
    """The composed far view, one map for land and buildings alike.
    Downtown keeps its true place and size. Past it, the far shore swings left and its peaks stand taller."""
    if not COMPOSED:
        return e, n
    r, b = math.hypot(e, n), math.atan2(e, n) - math.radians(13 * smooth(5200, 7600, math.hypot(e, n)))
    return math.sin(b) * r, math.cos(b) * r


def across(d):
    """Half the width of the cross street at d, or 0. Commercial Diversion is wider."""
    c = min(D['crossings'], key=lambda q: abs(q - d))
    return c, 6.5 if c == 184 else 4.3


def yard(x, y):
    """The arranged ground near the alley: level at the garages, a bank behind them, and a terrace for each house."""
    k = smooth(12.0, 16.5, abs(x)) * (1 - smooth(31, 34, abs(x)))
    return mix(bank(x, y), bank(x, LOTS[1 if x > 0 else -1][0](y)), k) if k else bank(x, y)


def bank(x, y):
    """The ground behind the garages falls to the houses in one easy slope."""
    d, lane, edge, real = abs(x), lane_z(y), lane_at(x, y), ground_z(x, y)
    drop = max(0.0, 3.1 - 0.035 * y) if x > 0 else 0.0
    side = min(real, lane - (0.6 if x > 0 else 0.1)) - drop
    z = mix(mix(edge - 0.05, side, smooth(9.5, 17.0, d)), real, smooth(29, 52, d))
    c, half = across(y)
    return mix(mix(lane - 0.02, real, smooth(4, 26, d)), z, smooth(half + 2.0, half + 6.0, abs(y - c)))


def lines(ys, maps):
    """Adds the ends of the terraces to a set of grid lines, and drops lines that stand too close."""
    ends = sorted(k for m in maps for q in m.values() for k in q[1])
    ends = [k for i, k in enumerate(ends) if i == 0 or k - ends[i - 1] > 0.3]
    return {y for y in ys if all(abs(y - k) > 0.6 for k in ends)} | set(ends)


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


def told(make):
    """Writes a material's own numbers on it, so the engine reads the same ones."""
    def with_numbers(*a, **k):
        said = inspect.signature(make).bind(*a, **k)
        said.apply_defaults()
        mat = make(*a, **k)
        mat['spec'] = json.dumps({'kind': make.__name__, **{q: v for q, v in said.arguments.items() if q != 'name'}})
        return mat
    return with_numbers


@told
def plain(name, color, rough=0.8, metal=0.0, vary=0.12, scale=3.0, bump=0.0, emit=None, shine=0.5, lamp=False):
    # A lamp comes on at dusk. Other emission shows all day.
    n = Nodes(name)
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    k = n.noise(scale, vec=pos)
    dark = tuple(c * (1 - vary * 2.2) for c in color)
    i = {'Base Color': n.mix(n.ramp(k, 0.3, 0.7), dark, color), 'Roughness': rough, 'Metallic': metal, 'Specular IOR Level': shine}
    if bump:
        i['Normal'] = n.bump(n.noise(scale * 9, vec=pos), bump)
    if emit:
        i['Emission Color'], i['Emission Strength'] = (*emit[0], 1), emit[1]
    return n.done(n.new('ShaderNodeBsdfPrincipled', i=i).outputs[0])


@told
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


@told
def shakes(name, color):
    """Cedar shingles on a wall: courses, with a joint and a tone for each shingle."""
    n = Nodes(name)
    uv = n.new('ShaderNodeUVMap').outputs[0]
    b = n.new('ShaderNodeTexBrick', offset=0.5, squash=1.0, i={'Vector': uv, 'Color1': (*[c * 0.62 for c in color], 1), 'Color2': (*[min(1, c * 1.25) for c in color], 1), 'Mortar': (*[c * 0.12 for c in color], 1), 'Scale': 1.0, 'Mortar Size': 0.006, 'Brick Width': 0.14, 'Row Height': 0.17})
    f = n.math('FRACT', n.math('DIVIDE', n.new('ShaderNodeSeparateXYZ', i={0: uv}).outputs[1], 0.17))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': b.outputs[0], 'Roughness': 0.9, 'Specular IOR Level': 0.2, 'Normal': n.bump(f, 0.5, 0.02)}).outputs[0])


@told
def bricks():
    n = Nodes('Brick')
    b = n.new('ShaderNodeTexBrick', i={'Vector': n.new('ShaderNodeUVMap').outputs[0], 'Color1': (0.24, 0.07, 0.04, 1), 'Color2': (0.14, 0.045, 0.03, 1), 'Mortar': (0.28, 0.25, 0.22, 1), 'Scale': 1.0, 'Mortar Size': 0.008, 'Brick Width': 0.21, 'Row Height': 0.075})
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': b.outputs[0], 'Roughness': 0.9}).outputs[0])


@told
def planks(name, color):
    """Upright wood: long grain, and a tone for each plank."""
    n = Nodes(name)
    geo = n.new('ShaderNodeNewGeometry')
    grain = n.noise(2.2, 6, n.new('ShaderNodeVectorMath', operation='MULTIPLY', i={0: geo.outputs['Position'], 1: (14.0, 14.0, 0.7)}).outputs[0])
    tone = n.ramp(n.noise(1.7, 1, n.new('ShaderNodeVectorMath', operation='MULTIPLY', i={0: geo.outputs['Position'], 1: (3.0, 3.0, 0.0)}).outputs[0]), 0.3, 0.7)
    base = n.mix(tone, tuple(c * 0.62 for c in color), tuple(c * 1.15 for c in color))
    base = n.mix(n.math('MULTIPLY', n.ramp(grain, 0.45, 0.7), 0.55), base, tuple(c * 0.35 for c in color))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 0.85, 'Specular IOR Level': 0.25, 'Normal': n.bump(grain, 0.35, 0.01)}).outputs[0])


@told
def polewood(name='Pole wood', sawn=0):
    """A treated pole: brown, silvered in long streaks, split by dry checks. sawn 1 is a newer crossarm."""
    n = Nodes(name)
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    along = lambda s: n.new('ShaderNodeVectorMath', operation='MULTIPLY', i={0: pos, 1: s}).outputs[0]
    fibre, streak = n.noise(6.0, 5, along((9, 9, 0.35))), n.noise(1.0, 4, along((9, 9, 0.22)))
    check = n.math('MULTIPLY', n.ramp(n.math('ABSOLUTE', n.math('SUBTRACT', n.noise(1.0, 2, along((13, 13, 0.3))), 0.5)), 0.022, 0.004), n.ramp(n.noise(1.0, 1, along((5, 5, 0.9))), 0.45, 0.6))
    base = n.mix(n.ramp(streak, 0.4, 0.68), (0.085, 0.052, 0.032), (0.19, 0.165, 0.14))
    base = n.mix(n.math('MULTIPLY', n.ramp(fibre, 0.4, 0.7), 0.5), base, (0.05, 0.033, 0.022))
    base = n.mix(check, base, (0.008, 0.006, 0.005))
    h = n.math('SUBTRACT', n.math('MULTIPLY', fibre, 0.3), check)
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 0.88, 'Specular IOR Level': 0.25, 'Normal': n.bump(h, 0.6, 0.012)}).outputs[0])


@told
def shingle(name, color, moss=1.0):
    """Asphalt shingles. The page draws the tabs from the tile that roof.py bakes. moss is how much grows here."""
    n = Nodes(name)
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (*color, 1), 'Roughness': 0.95, 'Specular IOR Level': 0.25}).outputs[0])


@told
def zinc(name, color):
    """Galvanised steel. The page draws its spangle."""
    n = Nodes(name)
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (*color, 1), 'Roughness': 0.5, 'Metallic': 0.75}).outputs[0])


@told
def cans():
    """Transformer paint: grey enamel with rain streaks and a little rust."""
    n = Nodes('Transformer enamel')
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    streak = n.noise(1.0, 5, n.new('ShaderNodeVectorMath', operation='MULTIPLY', i={0: pos, 1: (22, 22, 0.8)}).outputs[0])
    base = n.mix(n.math('MULTIPLY', n.ramp(streak, 0.48, 0.75), 0.6), (0.33, 0.35, 0.36), (0.17, 0.17, 0.165))
    base = n.mix(n.math('MULTIPLY', n.ramp(n.noise(5, 6, pos), 0.64, 0.72), 0.7), base, (0.16, 0.06, 0.025))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 0.42, 'Coat Weight': 0.15}).outputs[0])


@told
def asphalt():
    """Old alley asphalt: stones in tar, cracks, damp round old rain, dirt at the edges."""
    n = Nodes('Asphalt')
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    big, fine = n.noise(0.35, 5, pos), n.noise(70, 3, pos)
    wander = n.new('ShaderNodeVectorMath', operation='ADD', i={0: pos, 1: n.new('ShaderNodeTexNoise', i={'Scale': 1.1, 'Detail': 5}).outputs[1]}).outputs[0]
    off = n.math('ABSOLUTE', n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]}).outputs[0])
    # Stones: each has its own grey, and the tar between them is black.
    chip = n.new('ShaderNodeTexVoronoi', i={'Vector': pos, 'Scale': 75.0})
    shade = n.new('ShaderNodeSeparateColor', i={0: chip.outputs[1]}).outputs[0]
    base = n.mix(n.ramp(big, 0.35, 0.65), (0.020, 0.0215, 0.0245), (0.036, 0.0375, 0.0415))
    base = n.mix(n.math('MULTIPLY', n.ramp(shade, 0.62, 0.95), 0.75), base, (0.105, 0.105, 0.108))
    base = n.mix(n.math('MULTIPLY', n.ramp(chip.outputs[0], 0.35, 0.62), 0.6), base, (0.008, 0.008, 0.009))
    # Long cracks come and go. A fine net breaks the surface in a few worn places.
    crack = n.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', i={'Vector': wander, 'Scale': 0.42}).outputs[0]
    line = n.math('MULTIPLY', n.ramp(crack, 0.010, 0.002), n.ramp(n.noise(0.5, 2, pos), 0.5, 0.62))
    net = n.new('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', i={'Vector': n.new('ShaderNodeVectorMath', operation='ADD', i={0: pos, 1: n.new('ShaderNodeTexNoise', i={'Scale': 5.0, 'Detail': 3}).outputs[1]}).outputs[0], 'Scale': 4.6}).outputs[0]
    worn = n.math('MULTIPLY', n.ramp(n.noise(0.28, 3, pos), 0.56, 0.64), n.ramp(off, 0.9, 2.0))
    line = n.math('MAXIMUM', line, n.math('MULTIPLY', n.ramp(net, 0.07, 0.015), worn))
    base = n.mix(n.math('MULTIPLY', line, 0.85), base, (0.006, 0.006, 0.006))
    # Tyres polish two tracks. Cars leak where they stand.
    track = n.math('MULTIPLY', n.ramp(n.math('ABSOLUTE', n.math('SUBTRACT', off, 0.95)), 0.42, 0.05), 0.45)
    base = n.mix(track, base, (0.013, 0.0135, 0.015))
    oil = n.math('MULTIPLY', n.ramp(n.noise(1.9, 2, pos), 0.70, 0.76), n.ramp(off, 0.8, 1.8))
    base = n.mix(n.math('MULTIPLY', oil, 0.8), base, (0.005, 0.005, 0.006))
    # Grit gathers at the edges.
    edge = n.ramp(n.math('ADD', off, n.math('MULTIPLY', n.noise(1.6, 5, pos), 1.5)), 3.4, 4.0)
    stones = n.new('ShaderNodeTexVoronoi', i={'Vector': pos, 'Scale': 30.0})
    base = n.mix(edge, base, n.mix(n.new('ShaderNodeSeparateColor', i={0: stones.outputs[1]}).outputs[0], (0.030, 0.028, 0.026), (0.10, 0.096, 0.09)))
    # Old rain stands in the low middle. The asphalt round it is damp, dark and dull.
    pool, mid = n.noise(0.55, 3, pos), n.ramp(off, 1.6, 0.2)
    wet, damp = (n.math('MULTIPLY', n.ramp(pool, lo, hi), mid) for lo, hi in ((0.535, 0.560), (0.44, 0.545)))
    base = n.mix(n.math('MULTIPLY', damp, 0.72), base, (0.0065, 0.007, 0.008))
    base = n.mix(n.math('MULTIPLY', wet, 0.8), base, (0.010, 0.010, 0.011))
    rough = n.math('SUBTRACT', n.math('SUBTRACT', 0.95, n.math('MULTIPLY', damp, 0.38)), n.math('MULTIPLY', wet, 0.54))
    h = n.math('SUBTRACT', n.math('MULTIPLY', chip.outputs[0], -0.55), n.math('ADD', line, n.math('MULTIPLY', n.math('MULTIPLY', stones.outputs[0], edge), 2.0)))
    b = n.new('ShaderNodeBump', i={'Height': h, 'Distance': 0.012, 'Strength': n.math('MULTIPLY', n.math('SUBTRACT', 1.0, wet), 0.55)}).outputs[0]
    shine = n.math('ADD', 0.02, n.math('ADD', n.math('MULTIPLY', damp, 0.12), n.math('MULTIPLY', wet, 0.4)))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': rough, 'Normal': b, 'Specular IOR Level': shine}).outputs[0])


@told
def gravel():
    """Loose crushed stone for the car pads."""
    n = Nodes('Gravel')
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    a = n.new('ShaderNodeTexVoronoi', i={'Vector': pos, 'Scale': 34.0})
    base = n.mix(n.new('ShaderNodeSeparateColor', i={0: a.outputs[1]}).outputs[0], (0.045, 0.042, 0.039), (0.15, 0.145, 0.138))
    base = n.mix(n.ramp(a.outputs[0], 0.3, 0.62), base, (0.012, 0.010, 0.008))
    base = n.mix(n.math('MULTIPLY', n.ramp(n.noise(1.4, 5, pos), 0.45, 0.65), 0.65), base, (0.050, 0.036, 0.023))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 1.0, 'Specular IOR Level': 0.04, 'Normal': n.bump(n.math('MULTIPLY', a.outputs[0], -1.0), 0.9, 0.02)}).outputs[0])


@told
def ground():
    """Grass near, roofs and streets far, forest on the hills, and the sea."""
    n = Nodes('Ground')
    pos = n.new('ShaderNodeNewGeometry').outputs['Position']
    z = n.new('ShaderNodeSeparateXYZ', i={0: pos}).outputs[2]
    sea = n.new('ShaderNodeAttribute', attribute_name='sea').outputs['Fac']
    cam = n.new('ShaderNodeCameraData').outputs['View Distance']
    grass = n.mix(n.ramp(n.noise(0.9, 6, pos), 0.35, 0.65), (0.030, 0.050, 0.012), (0.070, 0.082, 0.022))
    grass = n.mix(n.ramp(n.noise(0.25, 4, pos), 0.55, 0.7), grass, (0.040, 0.029, 0.019))
    grass = n.mix(n.math('MULTIPLY', n.ramp(n.noise(38, 3, pos), 0.42, 0.62), 0.6), grass, (0.012, 0.017, 0.006))
    town = n.mix(n.ramp(n.noise(0.02, 6, pos), 0.4, 0.6), (0.022, 0.030, 0.017), (0.052, 0.050, 0.044))
    wood = n.mix(n.ramp(n.noise(0.004, 8, pos), 0.4, 0.62), (0.014, 0.026, 0.02), (0.05, 0.062, 0.042))
    snow = n.math('MULTIPLY', n.ramp(n.math('ADD', z, n.math('MULTIPLY', n.noise(0.004, 9, pos), 420.0)), 1130.0, 1290.0), 0.85)
    wood = n.mix(snow, wood, (0.75, 0.78, 0.84))
    base = n.mix(n.ramp(cam, 90, 260), grass, town)
    base = n.mix(n.ramp(cam, 7000, 7600), base, wood)
    soil = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 1.0, 'Specular IOR Level': 0.06, 'Normal': n.bump(n.noise(14, 6, pos), 0.5, 0.05)}).outputs[0]
    water = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (0.03, 0.055, 0.075, 1), 'Roughness': 0.18, 'Normal': n.bump(n.noise(0.09, 4, pos), 0.25, 1.0)}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: n.math('GREATER_THAN', sea, 0.5), 1: soil, 2: water}).outputs[0])


@told
def facade():
    """City walls: floors and windows on a UV map in metres. The tone is per building."""
    n = Nodes('City wall')
    uv = n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]})
    tone = n.new('ShaderNodeAttribute', attribute_name='tone')
    u, v = uv.outputs[0], uv.outputs[1]
    fu, fv = n.math('FRACT', n.math('DIVIDE', u, 2.7)), n.math('FRACT', n.math('DIVIDE', v, 3.1))
    hole = n.math('MULTIPLY', n.math('MULTIPLY', n.math('GREATER_THAN', fu, 0.2), n.math('LESS_THAN', fu, 0.82)), n.math('MULTIPLY', n.math('GREATER_THAN', fv, 0.3), n.math('LESS_THAN', fv, 0.8)))
    room = n.new('ShaderNodeCombineXYZ', i={0: n.math('FLOOR', n.math('DIVIDE', u, 2.7)), 1: n.math('FLOOR', n.math('DIVIDE', v, 3.1)), 2: n.new('ShaderNodeSeparateColor', i={0: tone.outputs[0]}).outputs[0]}).outputs[0]
    lit = n.math('MULTIPLY', n.math('GREATER_THAN', n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': room}).outputs[0], 0.965), hole)
    wall = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': tone.outputs[0], 'Roughness': 0.8}).outputs[0]
    glass = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': (0.03, 0.04, 0.05, 1), 'Roughness': 0.12, 'Emission Color': (1.0, 0.62, 0.3, 1), 'Emission Strength': n.math('MULTIPLY', lit, 1.0)}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: hole, 1: wall, 2: glass}).outputs[0])


@told
def tower(name, bay, floor, hole, wall, glass, shine, lit, slab=0.0, by_floor=False, warm=(1.0, 0.62, 0.3), balcony=0.0):
    """A tower's wall. hole is (left, right, low, high) inside one bay of one floor.
    slab paints each floor's edge white. by_floor lights whole office floors. balcony 1 sets the glass back in shade."""
    n = Nodes(name)
    uv = n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]})
    tone = n.new('ShaderNodeAttribute', attribute_name='tone').outputs[0]
    key = n.new('ShaderNodeSeparateColor', i={0: tone}).outputs[0]
    u, v = n.math('DIVIDE', uv.outputs[0], bay), n.math('DIVIDE', uv.outputs[1], floor)
    fu, fv = n.math('FRACT', u), n.math('FRACT', v)
    side = n.math('MULTIPLY', n.math('GREATER_THAN', fu, hole[0]), n.math('LESS_THAN', fu, hole[1]))
    high = n.math('MULTIPLY', n.math('GREATER_THAN', fv, hole[2]), n.math('LESS_THAN', fv, hole[3]))
    pane = n.math('MULTIPLY', side, high)
    cell = lambda *k: n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': n.new('ShaderNodeCombineXYZ', i={0: k[0], 1: k[1], 2: k[2]}).outputs[0]}).outputs[0]
    fl_u, fl_v = n.math('FLOOR', u), n.math('FLOOR', v)
    on = n.math('GREATER_THAN', cell(fl_u, fl_v, key), 1 - lit)
    if by_floor:
        on = n.math('MULTIPLY', n.math('GREATER_THAN', cell(3.7, fl_v, key), 0.93), n.math('GREATER_THAN', cell(fl_u, fl_v, key), 0.45))
    base = tone if wall is None else n.mix(0.35, wall, tone)
    if slab:
        base = n.mix(n.math('LESS_THAN', fv, slab), base, (0.60, 0.59, 0.56))
        # A balcony sits in shade.
        glass_c = n.mix(0.7 * balcony, glass, (0.012, 0.016, 0.018))
    else:
        glass_c = n.mix(n.math('MULTIPLY', cell(fl_u, fl_v, 9.1), 0.5), glass, tuple(c * 0.45 for c in glass))
    solid = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': 0.75}).outputs[0]
    clear = n.new('ShaderNodeBsdfPrincipled', i={'Base Color': glass_c, 'Roughness': shine, 'Specular IOR Level': 0.8, 'Emission Color': (*warm, 1), 'Emission Strength': n.math('MULTIPLY', on, 0.5)}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: pane, 1: solid, 2: clear}).outputs[0])


@told
def warehouse():
    """A low metal shed: ribs, dirt at the foot, one row of small windows."""
    n = Nodes('Warehouse wall')
    uv = n.new('ShaderNodeSeparateXYZ', i={0: n.new('ShaderNodeUVMap').outputs[0]})
    tone = n.new('ShaderNodeAttribute', attribute_name='tone').outputs[0]
    u, v = uv.outputs[0], uv.outputs[1]
    rib = n.math('FRACT', n.math('DIVIDE', u, 0.6))
    base = n.mix(n.math('MULTIPLY', n.math('LESS_THAN', rib, 0.16), 0.35), tone, (0.03, 0.03, 0.03))
    base = n.mix(n.math('MULTIPLY', n.ramp(v, 2.2, 0.0), 0.4), base, (0.06, 0.05, 0.045))
    fu = n.math('FRACT', n.math('DIVIDE', u, 5.5))
    hole = n.math('MULTIPLY', n.math('MULTIPLY', n.math('GREATER_THAN', fu, 0.3), n.math('LESS_THAN', fu, 0.66)), n.math('MULTIPLY', n.math('GREATER_THAN', v, 3.3), n.math('LESS_THAN', v, 4.6)))
    base = n.mix(hole, base, (0.02, 0.026, 0.03))
    return n.done(n.new('ShaderNodeBsdfPrincipled', i={'Base Color': base, 'Roughness': n.math('SUBTRACT', 0.7, n.math('MULTIPLY', hole, 0.55))}).outputs[0])


@told
def leaf(name, a, b, shade=0.55, up=0.0):
    """shade darkens some faces. up turns the page's normals to the sky, 0 to 1."""
    n = Nodes(name)
    c = n.mix(n.new('ShaderNodeObjectInfo').outputs['Random'], a, b)
    c = n.mix(n.math('MULTIPLY', n.new('ShaderNodeTexWhiteNoise', noise_dimensions='3D', i={'Vector': n.new('ShaderNodeNewGeometry').outputs['True Normal']}).outputs[0], 0.5), c, tuple(x * shade for x in a))
    front, back = n.new('ShaderNodeBsdfDiffuse', i={'Color': c}).outputs[0], n.new('ShaderNodeBsdfTranslucent', i={'Color': c}).outputs[0]
    return n.done(n.new('ShaderNodeMixShader', i={0: 0.45, 1: front, 2: back}).outputs[0])


BOXES = {'box rust': (0.30, 0.055, 0.03), 'box blue': (0.03, 0.09, 0.22), 'box orange': (0.50, 0.16, 0.03), 'box green': (0.03, 0.15, 0.08), 'box grey': (0.30, 0.31, 0.31), 'box white': (0.55, 0.55, 0.52), 'box teal': (0.03, 0.20, 0.24)}
WALLS = [('Oxblood', (0.20, 0.035, 0.028)), ('Deep teal', (0.035, 0.13, 0.14)), ('Ochre', (0.42, 0.25, 0.07)), ('Moss', (0.13, 0.16, 0.075)), ('Heritage blue', (0.10, 0.17, 0.25)), ('Cream', (0.58, 0.51, 0.38)), ('Slate', (0.13, 0.14, 0.155)), ('Plum', (0.16, 0.07, 0.10))]
# Garage boards: old paint, close in colour.
WORN = [('worn white', (0.50, 0.49, 0.45)), ('worn grey', (0.27, 0.275, 0.27)), ('worn cream', (0.47, 0.43, 0.34)), ('worn blue', (0.12, 0.155, 0.19))]
STUCCO = [('Stucco white', (0.62, 0.60, 0.55)), ('Stucco pink', (0.55, 0.36, 0.30)), ('Stucco mint', (0.36, 0.46, 0.38)), ('Stucco grey', (0.33, 0.33, 0.32)), ('Stucco buff', (0.52, 0.42, 0.28))]
M = {f'wall {k}': boards(f'Siding {k}', c, 0.13, wear=0.35) for k, c in WALLS}
M.update({f'shake {k}': shakes(f'Shakes {k}', c) for k, c in WALLS})
M.update({k: boards(k.capitalize(), c, 0.13, wear=0.7) for k, c in WORN})
M.update({k: plain(k, c, 0.95, vary=0.14, scale=0.8, bump=0.7) for k, c in STUCCO})
M.update({
    'asphalt': asphalt(), 'ground': ground(), 'facade': facade(), 'warehouse': warehouse(), 'crane': plain('Crane orange', (0.56, 0.115, 0.02), 0.55, vary=0.08, scale=0.4), 'crane grey': plain('Trestle', (0.30, 0.30, 0.29), 0.8), 'silo': plain('Silo concrete', (0.33, 0.315, 0.285), 0.92, vary=0.18, scale=0.12), 'dark hull': plain('Black hull', (0.012, 0.013, 0.016), 0.5), 'blue hull': plain('Blue hull', (0.02, 0.06, 0.14), 0.5), 'red hull': plain('Red paint', (0.24, 0.035, 0.025), 0.65),
    **{k: plain(k.capitalize(), c, 0.6, vary=0.12, scale=0.5) for k, c in BOXES.items()}, 'gravel': gravel(), 'tar': plain('Tar seal', (0.052, 0.050, 0.048), 0.75, vary=0.05, shine=0.03), 'dandelion': plain('Dandelion', (0.75, 0.50, 0.02), 0.8, vary=0.08), 'petal': leaf('Fallen petals', (0.60, 0.36, 0.42), (0.80, 0.62, 0.66)), 'grate': plain('Iron grate', (0.03, 0.028, 0.027), 0.6, 0.7),
    'condo': tower('Condo tower', 3.0, 2.9, (0.05, 0.97, 0.14, 1.0), (0.42, 0.42, 0.40), (0.035, 0.075, 0.08), 0.07, 0.05, slab=0.14),
    'office': tower('Office tower', 1.6, 3.9, (0.07, 1.0, 0.16, 1.0), (0.05, 0.055, 0.06), (0.022, 0.034, 0.046), 0.05, 0.0, by_floor=True, warm=(1.0, 0.80, 0.55)),
    'punched': tower('Concrete tower', 3.1, 3.2, (0.24, 0.78, 0.30, 0.80), None, (0.025, 0.03, 0.036), 0.12, 0.045),
    'ribbon': tower('Window rows', 1.5, 3.7, (0.02, 0.98, 0.36, 0.80), None, (0.02, 0.027, 0.034), 0.08, 0.0, by_floor=True, warm=(1.0, 0.80, 0.55)),
    'balcony': tower('Balcony stack', 3.0, 2.9, (0.03, 0.97, 0.14, 1.0), (0.42, 0.42, 0.40), (0.030, 0.050, 0.052), 0.25, 0.05, slab=0.14, balcony=1.0),
    'shaft': tower('Concrete shaft', 3.0, 2.9, (0.0, 0.0, 0.0, 0.0), None, (0.02, 0.02, 0.02), 0.8, 0.0),
    'old brick': tower('Old brick block', 2.5, 3.9, (0.28, 0.72, 0.22, 0.78), None, (0.02, 0.022, 0.026), 0.15, 0.05),
    'stadium roof': plain('Stadium roof', (0.80, 0.80, 0.78), 0.7, vary=0.03, emit=((0.62, 0.80, 1.0), 0.5), lamp=True), 'stadium wall': plain('Stadium wall', (0.10, 0.13, 0.16), 0.2, vary=0.0, emit=((0.015, 0.16, 1.0), 0.75), lamp=True),
    'mast light': plain('Mast light', (0.7, 0.7, 0.7), 0.5, vary=0.0, emit=((0.75, 0.88, 1.0), 6.0), lamp=True),
    'sail': plain('Tent fabric', (0.80, 0.80, 0.78), 0.7, vary=0.03, emit=((1.0, 0.86, 0.72), 0.05)), 'white steel': plain('White steel', (0.62, 0.63, 0.64), 0.45, vary=0.05),
    'dome': plain('Dome panel', (0.42, 0.45, 0.48), 0.22, 0.85, vary=0.05), 'dome dark': plain('Dome panel, darker', (0.26, 0.29, 0.32), 0.26, 0.85, vary=0.05), 'red wall': plain('Red wall', (0.33, 0.035, 0.03), 0.6), 'bulb': plain('Dome light', (1, 0.8, 0.6), 0.4, emit=((1.0, 0.74, 0.45), 6.0)),
    'pod glass': plain('Lookout glass', (0.03, 0.035, 0.04), 0.08, vary=0.0, emit=((1.0, 0.66, 0.34), 0.10)),
    'shingle': shingle('Shingles', (0.050, 0.048, 0.047)), 'shingle brown': shingle('Brown shingles', (0.088, 0.062, 0.046)),
    'cedar': planks('Cedar planks', (0.27, 0.16, 0.09)), 'grey cedar': planks('Old cedar planks', (0.24, 0.215, 0.185)),
    'cedar door': boards('Cedar door slats', (0.33, 0.164, 0.072), 0.18, rough=0.6, wear=0.14),
    'plank green': boards('Green plank door', (0.045, 0.12, 0.085), 0.14, upright=True, wear=0.55), 'cover paint': plain('Cover paint', (0.012, 0.014, 0.018), 0.8, vary=0.2), 'shake grey': shakes('Grey shakes', (0.21, 0.205, 0.195)),
    # The full-detail garages: paint, bare wood, roof tabs, iron.
    **{f'old white {i}': plain(f'Old white paint {i}', c, 0.85, vary=v, scale=2.2, bump=0.18) for i, (c, v) in enumerate((((0.50, 0.49, 0.45), 0.10), ((0.46, 0.45, 0.41), 0.16), ((0.53, 0.52, 0.48), 0.08), ((0.40, 0.39, 0.355), 0.20)))},
    **{f'old green {i}': plain(f'Old green paint {i}', c, 0.8, vary=v, scale=3.0, bump=0.18) for i, (c, v) in enumerate((((0.040, 0.105, 0.075), 0.12), ((0.052, 0.120, 0.088), 0.18), ((0.032, 0.085, 0.062), 0.10)))},
    'lap dirt': plain('Dirt under the laps', (0.125, 0.115, 0.100), 0.95, vary=0.2), 'shingle new': shingle('New roof tabs', (0.046, 0.046, 0.049), 0.0), 'felt': plain('Roof felt', (0.012, 0.012, 0.013), 0.95, vary=0.05), 'moss': plain('Moss', (0.062, 0.074, 0.024), 1.0, vary=0.22, scale=14, bump=1.0, shine=0.05),
    **{f'old {k} {i}': plain(f'Old {k} paint {i}', tuple(round(v * m, 4) for v in c), 0.85, vary=0.1 + 0.04 * i, scale=2.2, bump=0.18) for k, c in (('cream', (0.49, 0.44, 0.33)), ('grey', (0.255, 0.262, 0.262)), ('blue', (0.105, 0.150, 0.195)), ('moss green', (0.155, 0.185, 0.135))) for i, m in enumerate((1, 0.88, 1.1))},
    **{f'old shake grey {i}': plain(f'Weathered shake {i}', c, 0.95, vary=0.2, scale=7, bump=0.3) for i, c in enumerate(((0.200, 0.190, 0.175), (0.150, 0.140, 0.128), (0.245, 0.235, 0.220), (0.115, 0.098, 0.080)))},
    **{f'old red {i}': plain(f'Old red paint {i}', c, 0.85, vary=0.16, scale=3, bump=0.18) for i, c in enumerate(((0.150, 0.036, 0.028), (0.122, 0.031, 0.025)))},
    **{f'door {k} {i}': plain(f'{k.capitalize()} door {i}', tuple(round(v * m, 4) for v in c), 0.55, vary=0.08, scale=1.6) for k, c in (('white', (0.56, 0.56, 0.54)), ('cream', (0.52, 0.48, 0.39)), ('brown', (0.085, 0.060, 0.045))) for i, m in enumerate((1, 0.93))},
    **{f'roll {i}': plain(f'Rolled felt {i}', c, 0.95, vary=0.2, scale=1.3, bump=0.5, shine=0.1) for i, c in enumerate(((0.175, 0.172, 0.165), (0.150, 0.148, 0.143), (0.200, 0.195, 0.186)))},
    # Bins: city plastic goes pale and dull in the sun.
    'cart grey': plain('Grey bin plastic', (0.088, 0.093, 0.098), 0.62, vary=0.14, scale=2.4, shine=0.35), 'cart black': plain('Black bin plastic', (0.026, 0.027, 0.030), 0.6, vary=0.18, scale=2.4, shine=0.35), 'cart old green': plain('Old green bin plastic', (0.028, 0.085, 0.052), 0.65, vary=0.2, scale=2.4, shine=0.3), 'cart blue': plain('Blue bin plastic', (0.034, 0.074, 0.160), 0.6, vary=0.14, scale=2.4, shine=0.35),
    'lid green': plain('Bright green lid', (0.095, 0.240, 0.060), 0.6, vary=0.12, scale=3, shine=0.35), 'lid grey': plain('Grey lid', (0.105, 0.110, 0.116), 0.62, vary=0.12, scale=3, shine=0.35), 'lid black': plain('Black lid', (0.030, 0.031, 0.034), 0.6, vary=0.16, scale=3, shine=0.35),
    'stamp': plain('Worn white stamp', (0.36, 0.37, 0.37), 0.8, vary=0.3, scale=40), 'box plastic': plain('Blue box plastic', (0.034, 0.105, 0.290), 0.6, vary=0.12, scale=4, shine=0.35), 'bag black': plain('Black bag', (0.012, 0.012, 0.014), 0.35, vary=0.05), 'bag white': plain('White bag', (0.55, 0.55, 0.54), 0.45, vary=0.05),
    **{f'newsprint {i}': plain(f'Newsprint {i}', c, 0.95, vary=0.12, scale=30) for i, c in enumerate(((0.44, 0.42, 0.38), (0.36, 0.34, 0.30), (0.52, 0.47, 0.40)))},
    'bag yellow': plain('Yellow paper bag', (0.560, 0.360, 0.030), 0.6, vary=0.16, scale=7, shine=0.3), 'bag strap': plain('Bag strap', (0.400, 0.250, 0.025), 0.8), 'cardboard': plain('Cardboard', (0.300, 0.200, 0.115), 0.95, vary=0.12),
    'bottle green': plain('Green bottle', (0.020, 0.090, 0.035), 0.15), 'bottle brown': plain('Brown bottle', (0.090, 0.040, 0.012), 0.15), 'tin': plain('Tin can', (0.42, 0.42, 0.41), 0.4, 0.8), 'milk jug': plain('Milk jug', (0.60, 0.62, 0.62), 0.5),
    # Junk: sun and rain take the colour out.
    'mattress': plain('Old mattress', (0.500, 0.450, 0.360), 0.95, vary=0.12, scale=2.5), 'mattress side': plain('Mattress side', (0.330, 0.345, 0.360), 0.95, vary=0.14, scale=5), 'mattress stain': plain('Stained mattress', (0.375, 0.325, 0.245), 0.95, vary=0.16, scale=5), 'mattress cord': plain('Mattress cord', (0.200, 0.215, 0.235), 0.9), 'ticking': plain('Blue ticking', (0.130, 0.175, 0.270), 0.95),
    'old tyre': plain('Old tyre', (0.030, 0.029, 0.028), 0.95, vary=0.25, scale=9), 'tarp blue': plain('Blue tarp', (0.052, 0.112, 0.200), 0.55, vary=0.16, scale=2.2, shine=0.4), 'tarp pale': plain('Worn blue tarp', (0.095, 0.160, 0.240), 0.65, vary=0.18, scale=4, shine=0.35),
    'mirror': plain('Mirror', (0.80, 0.82, 0.83), 0.06, 1.0, vary=0.0), 'mirror rim': plain('Orange rim', (0.480, 0.130, 0.020), 0.6, vary=0.12, scale=6),
    'tent white': plain('Torn tent', (0.540, 0.540, 0.520), 0.75, vary=0.12, scale=2.2), 'tent stained': plain('Stained tent', (0.400, 0.395, 0.345), 0.85, vary=0.2, scale=4), 'sign green': plain('Road sign green', (0.020, 0.115, 0.075), 0.5, vary=0.14, scale=5),
    # Houses: calm walls, a strong colour now and then.
    **{f'clad {k}': boards(f'House boards {k}', c, 0.13, wear=0.22) for k, c in (('white', (0.55, 0.545, 0.52)), ('grey', (0.30, 0.31, 0.315)), ('cream', (0.52, 0.47, 0.36)), ('navy', (0.055, 0.085, 0.130)), ('sage', (0.225, 0.260, 0.200)), ('barn red', (0.200, 0.050, 0.038)), ('mustard', (0.420, 0.285, 0.080)), ('blue', (0.150, 0.215, 0.280)))},
    'clad charcoal': boards('Charcoal upright boards', (0.052, 0.054, 0.058), 0.16, upright=True, wear=0.06), 'panel white': plain('White panel', (0.60, 0.60, 0.585), 0.7, vary=0.04, scale=0.6),
    **{f'fish {k}': shakes(f'House shingles {k}', c) for k, c in (('white', (0.50, 0.50, 0.48)), ('grey', (0.27, 0.275, 0.28)), ('brown', (0.170, 0.115, 0.075)), ('sage', (0.200, 0.235, 0.180)), ('navy', (0.065, 0.095, 0.140)), ('cream', (0.47, 0.42, 0.32)))},
    **{f'render {k}': plain(f'House stucco {k}', c, 0.95, vary=0.13, scale=0.8, bump=0.7) for k, c in (('white', (0.57, 0.565, 0.54)), ('sand', (0.43, 0.37, 0.28)), ('grey', (0.32, 0.325, 0.32)), ('pink', (0.47, 0.335, 0.29)), ('mint', (0.33, 0.41, 0.35)), ('brown', (0.200, 0.150, 0.115)))},
    **{f'front {k}': plain(f'House door {k}', c, 0.5, vary=0.08) for k, c in (('red', (0.23, 0.035, 0.03)), ('teal', (0.035, 0.150, 0.155)), ('yellow', (0.50, 0.31, 0.05)), ('white', (0.58, 0.58, 0.56)), ('black', (0.03, 0.031, 0.034)))},
    'river stone': plain('River stone', (0.255, 0.240, 0.220), 0.92, vary=0.34, scale=5.5, bump=1.0), 'white iron': plain('White iron', (0.62, 0.62, 0.60), 0.45), 'black frame': plain('Black frame', (0.022, 0.022, 0.024), 0.45), 'rail glass': plain('Rail glass', (0.16, 0.19, 0.20), 0.08, vary=0.0), 'blind': plain('Window blind', (0.40, 0.385, 0.35), 0.8, vary=0.05),
    **{f'cloth {k}': plain(f'Washing {k}', c, 0.95, vary=0.06) for k, c in (('white', (0.62, 0.62, 0.60)), ('blue', (0.10, 0.17, 0.30)), ('red', (0.34, 0.07, 0.06)), ('grey', (0.27, 0.27, 0.28)))},
    'pot green': plain('Pot plants', (0.050, 0.105, 0.030), 0.9, vary=0.25, scale=9), 'awning green': plain('Awning green', (0.045, 0.150, 0.085), 0.5), 'solar': plain('Solar panel', (0.014, 0.020, 0.042), 0.18, 0.2, vary=0.05),
    # Fences: grey with age, or new and orange.
    **{f'weathered {i}': planks(f'Weathered board {i}', c) for i, c in enumerate(((0.255, 0.238, 0.212), (0.210, 0.195, 0.174), (0.300, 0.282, 0.252), (0.165, 0.148, 0.127)))},
    **{k: planks(f'Fence {k}', c) for k, c in (('new cedar', (0.400, 0.225, 0.110)), ('cedar 1', (0.350, 0.190, 0.092)), ('cedar 2', (0.430, 0.260, 0.140)), ('dark stain 0', (0.034, 0.032, 0.031)), ('dark stain 1', (0.045, 0.041, 0.038)))},
    'pale block': plain('Pierced block', (0.430, 0.415, 0.375), 0.95, vary=0.16, scale=3, bump=0.6), 'pale block 1': plain('Pierced block, stained', (0.350, 0.335, 0.300), 0.95, vary=0.22, scale=3, bump=0.6),
    **{f'reed {i}': plain(f'Reed {i}', c, 0.95, vary=0.2, scale=6) for i, c in enumerate(((0.330, 0.270, 0.170), (0.250, 0.200, 0.125), (0.400, 0.340, 0.230)))},
    'vent metal': plain('Vent metal', (0.085, 0.085, 0.088), 0.6, 0.4, vary=0.15), 'clay': plain('Clay pot', (0.290, 0.120, 0.070), 0.9, vary=0.2, scale=6),
    'panel dirt': plain('Dirt on a door', (0.24, 0.225, 0.20), 0.9), 'splash': plain('Splashed dirt', (0.345, 0.305, 0.235), 0.98, vary=0.2, scale=4), 'crack': plain('Crack', (0.10, 0.092, 0.082), 0.95),
    'house wrap': plain('House wrap', (0.62, 0.64, 0.66), 0.6, vary=0.05), 'red sign': plain('Red sign', (0.52, 0.018, 0.022), 0.5, vary=0.0, emit=((1.0, 0.035, 0.03), 2.2), lamp=True), 'red tape': plain('Red tape', (0.48, 0.045, 0.04), 0.5), 'plywood': plain('Plywood', (0.40, 0.28, 0.16), 0.8, vary=0.15, scale=1.5), 'new wood': plain('New wood', (0.46, 0.34, 0.20), 0.8, vary=0.12),
    'raw wood': planks('Grey bare wood', (0.235, 0.205, 0.170)), 'raw wood dark': planks('Damp bare wood', (0.135, 0.112, 0.090)), 'iron': plain('Rusty iron', (0.050, 0.034, 0.026), 0.8, 0.3, vary=0.25, scale=20), 'brass': plain('Brass', (0.42, 0.28, 0.08), 0.4, 0.9), 'old concrete': plain('Old concrete', (0.255, 0.245, 0.225), 0.95, vary=0.2, scale=2.4, bump=0.8),
    'brick': bricks(), 'deck': planks('Deck wood', (0.22, 0.15, 0.10)), 'curtain': plain('Curtain', (0.17, 0.15, 0.13), 0.9), 'ivy': leaf('Ivy', (0.02, 0.055, 0.012), (0.05, 0.10, 0.02)),
    'trim': plain('White trim', (0.68, 0.66, 0.61), 0.6), 'door': boards('Garage door', (0.55, 0.53, 0.48), 0.53, rough=0.55, wear=0.35), 'concrete': plain('Concrete', (0.33, 0.32, 0.30), 0.9, scale=1.5, bump=0.25),
    'pole': polewood(), 'steel': plain('Grey steel', (0.36, 0.38, 0.39), 0.45, 0.5), 'wire': plain('Wire', (0.006, 0.006, 0.007), 0.9, shine=0.06), 'alu': plain('Bare wire', (0.20, 0.21, 0.22), 0.5, 0.8), 'galv': zinc('Galvanised steel', (0.30, 0.32, 0.33)), 'can': cans(), 'timber': polewood('Crossarm timber', 1),
    'polymer': plain('Polymer', (0.17, 0.18, 0.19), 0.55), 'pvc': plain('Grey plastic', (0.22, 0.23, 0.24), 0.55), 'glaze': plain('Glazed porcelain', (0.27, 0.27, 0.28), 0.16), 'walk': plain('Old concrete walk', (0.205, 0.198, 0.186), 0.94, vary=0.30, scale=0.7, bump=0.3), 'patch': plain('New asphalt', (0.088, 0.087, 0.085), 0.95, scale=60, bump=0.5, shine=0.015), 'soil': plain('Soil', (0.035, 0.022, 0.014), 1.0, scale=9, bump=0.8),
    'porcelain': plain('Insulator', (0.16, 0.07, 0.04), 0.25), 'bin green': plain('Green bin', (0.02, 0.10, 0.04), 0.5, vary=0.15), 'bin grey': plain('Grey bin', (0.06, 0.065, 0.07), 0.5, vary=0.15), 'bin blue': plain('Blue box', (0.02, 0.08, 0.26), 0.5, vary=0.15),
    'tyre': plain('Rubber', (0.015, 0.015, 0.016), 0.85), 'glass': plain('Dark glass', (0.02, 0.026, 0.032), 0.06, vary=0.0), 'lit glass': plain('Lit window', (0.05, 0.035, 0.02), 0.2, emit=((1.0, 0.44, 0.15), 0.85)), 'lamp': plain('Lamp', (0.62, 0.60, 0.55), 0.4, emit=((1.0, 0.66, 0.32), 14.0), lamp=True), 'street light': plain('Street light', (0.60, 0.60, 0.57), 0.4, emit=((1.0, 0.87, 0.70), 14.0), lamp=True), 'evening glass': plain('Evening glass', (0.02, 0.026, 0.032), 0.06, vary=0.0, emit=((1.0, 0.50, 0.20), 0.85), lamp=True),
    'flat roof': plain('Flat roof', (0.062, 0.060, 0.060), 0.95, vary=0.3, scale=1.4, bump=0.3), 'shingle green': shingle('Green shingles', (0.050, 0.064, 0.049)), 'shingle grey': shingle('Grey shingles', (0.092, 0.090, 0.088)), 'bark': plain('Bark', (0.075, 0.055, 0.045), 0.95, vary=0.25, scale=8, bump=0.6),
    'blossom': leaf('Cherry blossom', (0.78, 0.42, 0.50), (0.85, 0.62, 0.66)), 'bud': leaf('Spring buds', (0.24, 0.26, 0.07), (0.30, 0.20, 0.08)), 'needle': leaf('Conifer', (0.018, 0.045, 0.025), (0.035, 0.065, 0.03)), 'grass': leaf('Grass blades', (0.150, 0.165, 0.045), (0.175, 0.178, 0.054), shade=0.9, up=0.6),
})


# ---------- mesh building ----------
class Build:
    """Collects faces with a material and a UV map in metres, then makes one object."""

    def __init__(self, name, where, parent=None):
        self.name, self.where, self.parent = name, where, parent
        self.v, self.f, self.m, self.uv, self.mats = [], [], [], [], []
        # A round part gives its corners their own normals. Zero leaves the face flat.
        self.round = {}

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def face(self, pts, mat, uv=None, round_=None):
        if round_:
            self.round.update({len(self.uv) + i: tuple(k) for i, k in enumerate(round_)})
        a, b, c = (Vector(p) for p in pts[:3])
        if uv is None:
            # Walls run level in u and up in v, so boards line up from face to face.
            n = (b - a).cross(c - a).normalized()
            e = Vector((0, 0, 1)).cross(n) if abs(n.z) < 0.995 else Vector((1, 0, 0))
            e.normalize()
            t = n.cross(e)
            uv = [(Vector(p).dot(e), Vector(p).dot(t)) for p in pts]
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
        if self.round:
            me.attributes.new('round', 'FLOAT_VECTOR', 'CORNER').data.foreach_set('vector', [c for i in range(len(self.uv)) for c in self.round.get(i, (0, 0, 0))])
        ob = bpy.data.objects.new(self.name, me)
        self.where.objects.link(ob)
        ob.parent = self.parent
        return ob


FRAME = bpy.data.objects.new('Alley frame', None)
FRAME.rotation_euler.z = -AXIS
ALLEY.objects.link(FRAME)


# ---------- houses ----------
PAINT, DASH = [k for k, _ in WALLS], [k for k, _ in STUCCO]
TABS = {'dark': ['shingle'], 'grey': ['shingle grey'], 'brown': ['shingle brown'], 'green': ['shingle green']}
ROOFS = ('shingle', 'shingle', 'shingle brown', 'shingle green', 'shingle grey')


class Lot:
    """A house on its lot. u runs along the alley, v toward the alley, z up."""

    def __init__(self, b, side, x, y, base):
        self.b, self.s, self.x, self.y, self.z = b, side, x, y, base
        # How far the ground lies under the floor of a raised house.
        self.low = 0.0

    def p(self, u, v, z):
        return (self.x - self.s * v, self.y + u, self.z + z)

    def box(self, c, size, mat):
        self.b.box(self.p(*c), (size[1], size[0], size[2]), mat)

    def quad(self, pts, mat, uv=None):
        q = [self.p(*k) for k in pts]
        self.b.face(q if self.s > 0 else q[::-1], mat, uv if not uv or self.s > 0 else uv[::-1])

    def slab(self, pts, thick, top, under='trim'):
        """A roof plane with an edge."""
        lo = [(u, v, z - thick) for u, v, z in pts]
        if top in ROOFS and len(pts) == 4:
            self.shingled(pts, top)
        else:
            self.quad(pts, top)
        self.quad(lo[::-1], under)
        for i in range(4):
            j = (i + 1) % 4
            self.quad([lo[i], lo[j], pts[j], pts[i]], under)

    def shingled(self, pts, top):
        """A far roof slope under a pale ridge. pts start at the ridge, and the rows start at the eave."""
        (a, b, c, d), at = (Vector(p) for p in pts), None
        wide, long, off = (c - d).length, (d - a).length, kit.TAB * (round(self.x * 3 + self.y) % 8)
        in_ = (a - d).dot((c - d).normalized()) if wide > 1e-6 else 0
        self.quad(pts, top, [(off + in_, long), (off + in_ + (b - a).length, long), (off + wide, 0), (off, 0)])
        # Each slope brings its half of the ridge cap.
        at = lambda i, k: tuple(a.lerp(b, i).lerp(d.lerp(c, i), k))
        up, k = Vector((0, 0, 0.05)), 0.2 / max(0.5, long)
        self.quad([tuple(Vector(at(i, e)) + up) for i, e in ((0, 0), (1, 0), (1, k), (0, k))], 'shingle grey')

    def window(self, u, v, z, w, h, face='v', kind='sash'):
        """On the rear wall (face v) or a side wall (face u, with its sign in w)."""
        # Face f is the street side. Its wall stands at -v.
        k = -1 if face == 'f' else 1 if face == 'v' else (1 if u > 0 else -1)
        lit, veil = R.random() < 0.2, R.random() < 0.4

        def bar(du, dz, dw, dh, out, deep, mat):
            if face != 'u':
                self.box((u + du, v + k * out, z + dz), (dw, deep, dh), mat)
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

    def hip(self, w, l, eave, pitch, roof, over=0.35, thick=0.14):
        """Four slopes. The ridge runs away from the alley, or ends in a point."""
        a, c = w / 2 + over, l / 2 + over
        top, r = eave + thick + math.tan(math.radians(pitch)) * a, max(0.02, c - a)
        q = [(-a, -c), (a, -c), (a, c), (-a, c)]
        e, lo = [(*k, eave + thick) for k in q], [(*k, eave) for k in q]
        n, m = (0, -r, top), (0, r, top)
        for s in ([e[0], e[1], n], [e[1], e[2], m, n], [e[2], e[3], m], [e[3], e[0], n, m]):
            self.quad(s, roof)
        self.quad(lo[::-1], 'trim')
        for i in range(4):
            self.quad([lo[i], lo[(i + 1) % 4], e[(i + 1) % 4], e[i]], 'trim')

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

    def fronts(self, w, l, zs, gable):
        """The street side: a row of windows on each floor, a door, one in the gable."""
        for z in zs:
            for u in (-0.28, 0.28):
                self.window(u * w, -l / 2 - 0.03, z, 1.5, 1.4, 'f', 'pair')
        self.box((0, -l / 2 - 0.05, zs[0] - 0.35), (1.0, 0.1, 2.1), R.choice(('wall Oxblood', 'wall Deep teal', 'trim')))
        if gable:
            self.window(0, -l / 2 - 0.03, gable, 1.0, 1.1, 'f')

    def vents(self, w, l, eave, rise):
        for _ in range(R.choice((1, 2, 3))):
            u, v = R.uniform(-0.36, 0.36) * w, R.uniform(-0.4, 0.4) * l
            z = eave + rise * (1 - abs(u) / (w / 2)) + 0.1
            self.b.tube(self.p(u, v, z - 0.1), self.p(u, v, z + R.uniform(0.3, 0.5)), 0.05, 0.05, 'galv', 8)
        if R.random() < 0.35:
            # A dish on a short arm, near the eave.
            u, v = R.choice((-1, 1)) * w * 0.44, R.uniform(0.1, 0.4) * l
            a, d = Vector(self.p(u, v, eave + 0.75)), Vector((-0.75, 0.1, 0.45)).normalized()
            self.b.tube(self.p(u, v, eave), a, 0.02, 0.02, 'galv', 6)
            self.b.tube(a, a + d * 0.09, 0.1, 0.33, 'galv', 16)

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
    rise = a.gable(w, l, eave, R.uniform(44, 49), R.choice(ROOFS), f'shake {up}', 0.55)
    if not near:
        return
    a.fronts(w, l, (foot + 1.6, foot + 4.35), eave + rise * 0.36)
    a.vents(w, l, eave, rise)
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
    rise = a.gable(w, l, eave, R.uniform(13, 16), R.choice(ROOFS), c, 0.75, 0.2)
    if not near:
        return
    a.fronts(w, l, (1.45, 4.0), 0)
    a.vents(w, l, eave, rise)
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
    # The stairs run along the deck's edge, inside the lot.
    k = R.choice((-1, 1))
    a.stair(k * w / 2, r + deep + 0.55, 2.7, 0.95, 'deck', -k)
    a.chimney(w * 0.28, -l * 0.1, eave + 0.2, rise + 1.0)


def bungalow(b, side, x, y, base, near):
    """1925: one floor on a high basement, stucco below, a dormer room above."""
    a = Lot(b, side, x, y, base)
    c, low, w, l, foot, eave = R.choice(PAINT), R.choice(DASH), R.uniform(7.4, 8.0), R.uniform(10.5, 12), 1.5, 4.5
    a.box((0, 0, foot / 2 - 0.9), (w, l, foot + 1.8), low)
    a.box((0, 0, (foot + eave) / 2), (w + 0.05, l + 0.05, eave - foot), f'wall {c}')
    a.box((0, 0, foot), (w + 0.2, l + 0.2, 0.2), 'trim')
    rise = a.gable(w, l, eave, R.uniform(34, 39), R.choice(ROOFS), f'shake {c}', 0.6)
    if not near:
        return
    a.fronts(w, l, (foot + 1.65,), eave + rise * 0.34)
    a.vents(w, l, eave, rise)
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


def shed(b, x, y, base, w, d, h, wall, roof, pitch, hip=False):
    """A garage: its ridge runs away from the alley. w is along the alley."""
    a = Lot(b, 1 if x > 0 else -1, x, y, base)
    a.box((0, 0, h / 2 - 0.3), (w, d, h + 0.6), wall)
    if hip:
        a.hip(w, d, h, pitch, roof)
    elif pitch:
        a.gable(w, d, h, pitch, roof, wall, 0.3, 0.12)
    else:
        a.slab([(-w / 2 - 0.2, d / 2 + 0.25, h + 0.38), (w / 2 + 0.2, d / 2 + 0.25, h + 0.38), (w / 2 + 0.2, -d / 2 - 0.2, h + 0.14), (-w / 2 - 0.2, -d / 2 - 0.2, h + 0.14)], 0.2, 'flat roof')
    return a


# Near the eye stand seven kinds from houses.py. Each row: the kind, then its look.
HOMES = {
    'porch': [dict(wall='clad navy', upper='fish sage', door='front red', tones='dark'), dict(wall='clad barn red', upper='fish brown', door='front white', tones='grey')],
    'box': [dict(wall='clad cream', upper='fish brown', door='front teal', tones='brown', stack=-1), dict(wall='clad white', upper='clad white', door='front red', tones='dark'), dict(wall='clad navy', upper='fish grey', door='front yellow', tones='grey')],
    'gabled': [dict(wall='clad grey', upper='fish white', door='front red', tones='dark'), dict(wall='clad mustard', upper='fish cream', door='front teal', tones='brown'), dict(wall='clad blue', upper='fish white', door='front white', tones='grey')],
    'craftsman': [dict(wall='clad sage', upper='fish brown', door='front yellow', tones='green', washing=True), dict(wall='clad barn red', upper='fish cream', door='front white', tones='dark'), dict(wall='clad white', upper='fish grey', door='front teal', tones='brown', washing=True)],
    'special': [dict(wall='render white', upper='render white', door='front white', tones='brown', washing=True), dict(wall='brick', upper='render sand', door='front white', tones='grey'), dict(wall='render brown', upper='render pink', door='front white', tones='dark')],
    'postwar': [dict(wall='render mint', upper='render white', door='front red', tones='grey', washing=True), dict(wall='render grey', upper='render white', door='front teal', tones='green'), dict(wall='render brown', upper='render sand', door='front white', tones='brown')],
    'modern': [dict(wall='clad charcoal', upper='panel white', door='front yellow', tones='dark'), dict(wall='panel white', upper='clad charcoal', door='front black', tones='dark')],
}
# On the downhill side, high basements bring the attic windows above the garages.
# The tall houses stand from the seventh lot down. The low ones before them leave a view of the harbour and the mountains.
FIRST_HOMES = {1: [('special', 1, 2.3), ('craftsman', 1, 0), ('modern', 1, 0), ('craftsman', 0, 1.2), ('postwar', 0, 0), ('special', 0, 0), ('gabled', 1, 2.6), ('box', 0, 1.9), ('porch', 0, 1.9), ('postwar', 1, 1.0)],
               -1: [('box', 1, 0), ('craftsman', 1, 0), ('modern', 1, 0), ('porch', 1, 0.6), ('special', 1, 0), ('box', 2, 0), ('postwar', 2, 1.0), ('craftsman', 2, 1.0)]}
NEAR = 115


def home(b, s, x, y, base, r, pick=None):
    """One house in full detail. Its own chance r picks it when nobody did."""
    kind, look, lift = pick or (r.choice(('box', 'box', 'gabled', 'gabled', 'craftsman', 'craftsman', 'special', 'postwar', 'modern')), None, 0.0)
    look = dict(r.choice(HOMES[kind]) if look is None else HOMES[kind][look])
    look['tones'] = TABS[look['tones']]
    far = math.hypot(x - CAM['side'], y)
    a = Lot(b, s, x, y, base + lift)
    a.low = lift
    houses.KINDS[kind](a, r, look, 1.5 if far < 45 else 2.4 if far < 75 else 3.6)


# The scene is arranged by eye. Lots are 33 ft wide, as they are here.
# An old, plain house is still drawn for each near lot, into a spare: so R gives every tree the place it had.
rows, spare = Build('Houses on the alley', HOUSES, FRAME), Build('Spare', HOUSES)
FIRST = {1: [bungalow, special, bungalow, edwardian, edwardian, bungalow], -1: [edwardian, special, edwardian, bungalow, edwardian]}
SORT = (edwardian, edwardian, edwardian, bungalow, bungalow, special, special)
for s in (-1, 1):
    k = 0
    y = -8.0 if s < 0 else 12.0
    while y < D['length'] - 10:
        if not street(y, 11):
            x = s * (LANE / 2 + 20 + R.uniform(-0.5, 0.5))
            # The right side steps down the hill, so the water and the peaks stay clear.
            base = min(yard(x + e, y + g) for e in (-6, 0, 6) for g in (-3, 3)) - 0.05
            near = math.hypot(x - CAM['side'], y) < NEAR
            (FIRST[s][k] if k < len(FIRST[s]) else R.choice(SORT))(spare if near else rows, s, x, y, base, y < 210)
            if near:
                home(rows, s, x, y, base, random.Random(300 + 40 * s + k), FIRST_HOMES[s][k] if k < len(FIRST_HOMES[s]) else None)
            k += 1
        y += 10.06
rows.done()

blocks = Build('Houses on the next streets', HOUSES, FRAME)
for x0 in (55, 86, 128, 159, 201):
    for s in (-1, 1):
        y = 14.0
        while y < 620:
            if not street(y, 11) and R.random() < 0.93:
                x = s * (x0 + R.uniform(-0.8, 0.8))
                near, base = math.hypot(x - CAM['side'], y) < NEAR, min(yard(x + e, y) for e in (-5, 5)) - 0.05
                # These show their fronts or their backs in turn.
                side = s if x0 in (86, 159) else -s
                R.choice(SORT)(spare if near else blocks, side, x, y, base, x0 < 90 and y < 140)
                if near:
                    home(blocks, side, x, y, base, random.Random(round(x * 17 + y)))
            y += 10.06
blocks.done()

# ---------- the alley ----------
road = Build('Pavement', ALLEY, FRAME)
xs = [-3.35, -1.8, 0, 1.8, 3.35]
rib = [-3.35, -2.7, -2.1, -1.5, -0.9, 0, 0.9, 1.5, 2.1, 2.7, 3.35]
# The lane stops at each street's walks. The streets draw what lies between.
gaps = [(c - across(c)[1] - 2.35, c + across(c)[1] + 2.35) for c in D['crossings']]
steps = lines({-14 + k * 2.5 for k in range(int((D['length'] + 200) / 2.5) + 1)}, [FLAT])
steps = sorted({k for k in steps if not any(p - 0.4 < k < q + 0.4 for p, q in gaps)} | {k for g in gaps for k in g})
for a, c in zip(steps, steps[1:]):
    if (a, c) in gaps:
        continue
    for x0, x1 in zip(rib, rib[1:]):
        q = [(x0, a), (x1, a), (x1, c), (x0, c)]
        # The middle lies 7 cm lower, so water runs to it.
        road.face([(x, y, lane_at(x, y) + 0.10 - 0.07 * (1 - abs(x) / 3.35)) for x, y in q], 'asphalt', q)
road.done(True)

stuff = Build('Garages and fences', ALLEY, FRAME)
# The page can hide these, so each is a part of its own.
bins, clutter, tent = Build('Bins', ALLEY, FRAME), Build('Junk', ALLEY, FRAME), Build('Tent', ALLEY, FRAME)


FENCES = ('old', 'lattice', 'block', 'old', 'slat', 'reed', 'old', 'lattice', 'link')
SET = 0


def fence(x, a, c, tall, mat):
    """A fence along the alley. Near the eye it comes from kit.py, and the plain one goes to a spare, so R stays in step."""
    global SET
    near = -4 < c and a < 75
    b = Build('Spare', ALLEY) if near else stuff
    foot = lambda q: yard(x, q) if abs(x) > 4 else lane_at(x, q)
    y = a
    while y < c:
        w, h = R.uniform(0.13, 0.15), tall + R.uniform(-0.03, 0.03)
        if R.random() > 0.015:
            b.box((x + R.uniform(-0.008, 0.008), y + w / 2, foot(y) + h / 2 + 0.05), (0.022, w - 0.012, h), mat, R.uniform(-0.02, 0.02))
        y += w
    n = max(1, round((c - a) / 2.4))
    for k in range(n + 1):
        y = a + (c - a) * k / n
        b.box((x + 0.06 * (1 if x > 0 else -1), y, foot(y) + tall / 2 - 0.2), (0.09, 0.09, tall + 0.45), mat)
    for z in (0.35, tall - 0.25):
        for k in range(n):
            y0, y1 = a + (c - a) * k / n, a + (c - a) * (k + 1) / n
            b.tube((x + 0.035 * (1 if x > 0 else -1), y0, foot(y0) + z), (x + 0.035 * (1 if x > 0 else -1), y1, foot(y1) + z), 0.045, 0.045, mat, 4, False)
    if near:
        r = random.Random(500 + SET)
        # The long fence on the right is a patchwork of three owners.
        kinds = ('old', 'old', 'lattice', 'old') if abs(x) > 6 else (FENCES[SET % len(FENCES)],)
        kit.fence(stuff, r, 1 if x > 0 else -1, x, a, c, foot, tall, kinds, abs(x) < 6 and c - a > 1.6 and r.random() < 0.7)
        SET += 1
    if R.random() < 0.3 and c - a > 2:
        y0 = R.uniform(a, c - 1.8)
        ivy(x, y0, min(c, y0 + R.uniform(1.8, 4)), foot, tall + 0.15, 0.08)


def door(s, y, wide, z, kind):
    """One garage door in its frame. A panel door rolls up; a plank door swings."""
    face = s * (LANE / 2 + 0.55)
    if kind == 'panel':
        # Four panels with a dark joint between them.
        stuff.box((face, y, z + 1.05), (0.03, wide, 2.1), 'grate')
        for k in range(4):
            stuff.box((face - s * 0.03, y, z + 0.265 + k * 0.525), (0.06, wide, 0.505), 'door')
    else:
        for k in (-1, 1):
            stuff.box((face - s * 0.03, y + k * wide / 4, z + 1.05), (0.07, wide / 2 - 0.03, 2.08), 'plank green')
        if kind == 'painted':
            # Someone covers old paint marks with ragged black patches.
            for y0, y1, lo, hi in ((-0.44, -0.07, 0.75, 1.75), (-0.13, 0.16, 0.55, 1.45), (0.12, 0.45, 0.85, 1.85)):
                n = 9
                for i in range(n):
                    a, c = (y + wide * (y0 + (y1 - y0) * (i + e) / n) for e in (0, 1))
                    p, q = z + lo + R.uniform(-0.13, 0.13), z + hi + R.uniform(-0.16, 0.16)
                    r = [(face - s * 0.07, a, p), (face - s * 0.07, c, p), (face - s * 0.07, c, q), (face - s * 0.07, a, q)]
                    stuff.face(r[::-1] if s > 0 else r, 'cover paint')
    for k in (-1, 1):
        stuff.box((face - s * 0.04, y + k * (wide / 2 + 0.07), z + 1.12), (0.1, 0.14, 2.24), 'trim')
    stuff.box((face - s * 0.04, y, z + 2.2), (0.1, wide + 0.28, 0.16), 'trim')


def garage(s, y, wide, wall, roof='shingle', top='gable', doors=1, kind='panel', deep=5.5, h=2.4, pitch=24, near=True, glass=None):
    """A small garage on the alley. y is its middle; wide is along the alley."""
    face, z = s * (LANE / 2 + 0.55), lane_z(y)
    a = shed(stuff, s * (LANE / 2 + 0.55 + deep / 2), y, z, wide, deep, h, wall, roof, 0 if top == 'flat' else pitch, top == 'hip')
    gap = (wide - 0.7 - 0.45 * (doors - 1)) / doors
    for k in range(doors):
        door(s, y + (k - (doors - 1) / 2) * (gap + 0.45), gap, z, kind)
    if near:
        # A gutter pipe at one corner, a vent in the gable, now and then a side window.
        a.pipe(-wide / 2 - 0.05, deep / 2 - 0.12, -0.1, h)
        if top == 'gable' and wide > 3:
            rise = math.tan(math.radians(pitch)) * wide / 2
            a.box((0, deep / 2 + 0.02, h + rise * 0.42), (0.5, 0.05, 0.34), 'trim')
            a.box((0, deep / 2 + 0.035, h + rise * 0.42), (0.38, 0.05, 0.22), 'grate')
        if R.random() < 0.5 if glass is None else glass:
            a.window(-wide / 2, R.uniform(-1.3, 0.2), 1.45, 0.9, 0.7, 'u', 'pair')
    # The apron follows the alley's slope, so its ends never stick out.
    e0, e1, half = face + s * 0.3, s * 3.0, wide / 2 - 0.2
    q = [(e0, y - half, max(z, lane_at(e0, y - half)) + 0.06), (e1, y - half, lane_at(e1, y - half) + 0.115), (e1, y + half, lane_at(e1, y + half) + 0.115), (e0, y + half, min(z, lane_at(e0, y + half)) + 0.12)]
    stuff.face(q if s < 0 else q[::-1], 'concrete')
    # Near the eye a lit lamp reads as a white block.
    if R.random() < 0.3 and y > 30:
        stuff.box((face - s * 0.16, y, z + 2.42), (0.16, 0.13, 0.1), 'lamp')


PAINTS = {'white': 4, 'cream': 3, 'grey': 3, 'blue': 3, 'moss green': 3, 'shake grey': 4}
COATS = {k: [(f'old {k} {i}', (7, 3, 4, 0.35)[i]) for i in range(n)] for k, n in PAINTS.items()}
COATS['oxblood'] = [('old red 0', 3), ('old red 1', 2)]
ROLLS = [(f'roll {i}', 1) for i in range(3)]
DOORS = {'green': [('old green 0', 4), ('old green 1', 2), ('old green 2', 2)], 'red': [('old red 0', 3), ('old red 1', 2)], 'white': [('door white 0', 3), ('door white 1', 2)], 'cream': [('door cream 0', 3), ('door cream 1', 2)], 'brown': [('door brown 0', 3), ('door brown 1', 2)]}


def fine_garage(s, y, wide, seed, deep=5.5, h=2.56, **look):
    """A garage in full detail, from kit.py. Its floor is level, so the footing shows where the alley falls."""
    z = lane_z(y) + 0.05
    a = Lot(stuff, s, s * (LANE / 2 + 0.55 + deep / 2), y, z)
    low = [z - yard(s * (LANE / 2 + 1.2), y + e * wide / 2) for e in (-1, 1)]
    ground = lambda u: lane_at(s * 4, y + u) + 0.10 - z
    look['wall'] = COATS.get(look.get('wall', 'white'), look.get('wall'))
    look['tones'] = ROLLS if look.get('top') == 'flat' else TABS[look.get('tones', 'grey')]
    look['door'] = DOORS[look.get('door', 'white')]
    kit.garage(a, random.Random(seed), wide, deep, h, look, ground, low)
    # The apron lies on the slope, in three broken slabs.
    v0, v1, half = deep / 2 - 0.05, deep / 2 + 0.62, wide / 2 - 0.25
    for i in range(3):
        u0, u1 = -half + 2 * half * i / 3 + 0.008, -half + 2 * half * (i + 1) / 3 - 0.008
        d = (0.0, 0.018, -0.008)[i]
        top = [(u1, v0, ground(u1) + d), (u0, v0, ground(u0) + d), (u0, v1, ground(u0) - 0.005 + d), (u1, v1, ground(u1) - 0.005 + d)]
        kit.sheet(a, [top[1], top[2], top[3], top[0]], 'old concrete')
        for p, q in ((3, 0), (1, 2), (2, 3)):
            kit.sheet(a, [top[q], top[p], (*top[p][:2], top[p][2] - 0.2), (*top[q][:2], top[q][2] - 0.2)], 'old concrete')


def any_garage(s, y, room, near):
    """One garage from the rules, from y on. Gives its width."""
    twin = room > 5.6 and R.random() < 0.55
    wide = R.uniform(5.3, 6.0) if twin else R.uniform(3.3, 4.0)
    plain_ = ['worn white', 'worn white', 'worn grey', 'worn cream', 'worn blue', 'shake grey', 'Stucco white', 'Stucco grey', 'Stucco buff']
    wall = R.choice(plain_) if R.random() < 0.87 else f'wall {R.choice(PAINT)}'
    garage(s, y + wide / 2, wide, wall, R.choice(('shingle', 'shingle', 'shingle grey', 'shingle green')), R.choice(('gable', 'gable', 'gable', 'hip', 'hip', 'flat')), 2 if twin and R.random() < 0.6 else 1, 'panel' if R.random() < 0.8 else 'plank', R.uniform(5.2, 5.7), R.uniform(2.3, 2.5), R.uniform(18, 28), near)
    return wide


def ivy(x, y0, y1, z, tall, thick):
    """Leaves that climb a fence or a wall."""
    for _ in range(int((y1 - y0) * tall * 210)):
        y, h = R.uniform(y0, y1), tall * R.random() ** 0.8
        k = (y - y0) / (y1 - y0)
        if h > tall * min(1.0, 0.25 + 1.6 * math.sqrt(k * (1 - k)) + 0.18 * math.sin(k * 17 + y0)) + R.uniform(-0.08, 0.08):
            continue
        c = Vector((x + R.gauss(0, thick), y, z(y) + h))
        e = Vector((R.gauss(0, 1), R.gauss(0, 0.6), R.gauss(0.4, 0.6))).normalized()
        u, k = e.orthogonal().normalized(), R.uniform(0.045, 0.085)
        w = e.cross(u) * k
        green.face([c - u * k, c - w, c + u * k, c + w], 'ivy')


green = Build('Ivy', PLANTS, FRAME)


CARTS = 0


def bin_(x, y, turn, pad=False):
    """One city bin. Near the eye it comes from kit.py; far off, a plain shape stands for it."""
    global CARTS
    CARTS += 1
    r = random.Random(900 + CARTS)
    b = bins if stuff is REAL[0] else stuff
    slope = (lane_at(x, y + 0.3) - lane_at(x, y - 0.3)) / 0.6
    z = yard(x, y) + 0.03 if pad else lane_at(x, y) + 0.085
    # Garbage is grey or black. Food scraps have the green lid. A few old green ones are left.
    kinds = [('cart grey', 'lid green')] * 5 + [('cart grey', 'lid grey')] * 3 + [('cart black', 'lid green')] * 2 + [('cart grey', 'lid black')] * 2 + [('cart old green', 'cart old green'), ('cart blue', 'cart blue')]
    # The nearest ones are the common kind.
    body, lid = kinds[0] if y < 18 else r.choice(kinds)
    big = r.choice((0.5, 0.75, 1.0, 1.0, 1.5))
    if y < 75:
        lift = r.choice((0, 0, 0, 0, 0.16, 0.24))
        kit.cart(kit.Spot(b, x, y, z, turn, slope), r, body, lid, big, lift, r.choice(('bag black', 'bag white')) if lift else None)
        return
    a, w, d, h = kit.Spot(b, x, y, z, turn, slope), 0.285 * big ** 0.6, 0.345 * big ** 0.6, 0.98 * big ** 0.45
    kit.loft(a, [kit.soft(w * 0.8, d * 0.78, 0.05, 0.03, 1), kit.soft(w, d, 0.05, h * 0.93, 1)], body, cap=False)
    kit.loft(a, [kit.soft(w + 0.02, d + 0.02, 0.06, h * 0.92, 1), kit.soft(w + 0.02, d + 0.02, 0.06, h * 0.97, 1), kit.soft(w * 0.8, d * 0.8, 0.05, h * 1.02, 1)], lid)


# These garages stand where the eye looks first. Each row: from y, then garage().
PLACED = {
    (1, 3): [(0.35, dict(wide=3.7, fine=3, all=True, wall='oxblood', pitch=33, h=2.71, painted=True, ajar=2.6, door='green', new=(0.7, 1.55, 0.3, 1.5), glass=(-0.42, 1.55, 0.88, 1.54), hood=True, board=True, lamp=True, meter=True, lit=True)),
             (5.2, dict(wide=4.2, fine=8, wall='blue', top='flat', h=2.52, doors=('cedar',), trim='black frame', glass=(0.6, 1.7, 0.44, 1.81)))],
    (1, 4): [(0.4, dict(wide=5.9, fine=11, skin='shake', wall='shake grey', top='hip', pitch=18, h=2.69, doors=('panel', 'panel'), door='cream', lights=True, tones='grey', glass=(0.7, 0.7, 0.6, 1.7), meter=True))],
    (1, 5): [(0.3, dict(wide=3.6, fine=14, skin='stucco', wall='Stucco buff', pitch=30, door='red', tones='green', glass=None, ajar=1.0)),
             (5.0, dict(wide=4.4, fine=15, wall='moss green', top='flat', h=2.82, doors=('panel',), door='white', lights=True))],
    (1, 6): [(0.5, dict(wide=5.6, fine=21, size=1.5, wall='cream', pitch=21, doors=('plank', 'panel'), door='brown', moss=160, glass=None))],
    # A drag to the left shows this one, beside the eye.
    (-1, 1): [(0.4, dict(wide=5.4, fine=17, wall='grey', top='hip', pitch=21, doors=('panel', 'panel'), door='cream', glass=None))],
    (-1, 2): [(0.3, dict(wide=5.6, fine=5, wall='blue', top='flat', h=2.85, doors=('cedar',), trim='black frame', glass=None))],
    (-1, 3): [(0.4, dict(wide=4.0, fine=6, wall='moss green', pitch=30, door='brown', tones='brown', lamp=True, vent=True)),
              (5.5, dict(wide=3.8, fine=9, skin='stucco', wall='Stucco white', top='hip', pitch=19, doors=('panel',), door='cream', lights=True, glass=None))],
    (-1, 4): [(0.6, dict(wide=5.4, fine=10, skin='wrap', wall='white', pitch=27, doors=('sheet', 'sheet'), moss=0, vent=False, trim='new wood', tones='grey'))],
    (-1, 5): [(0.4, dict(wide=3.7, fine=12, skin='shake', wall='shake grey', pitch=28, door='green', tones='green')),
              (5.4, dict(wide=4.0, fine=13, wall='cream', top='hip', pitch=22, doors=('panel',), door='brown'))],
}
# The lots draw from their own chance, so a change here moves nothing else.
KEPT, R = R, random.Random(5)
# The two lots before Commercial Diversion are open ground, so the street shows from the eye.
# Their garages still draw their chance, into a spare.
OPEN, REAL, NONE = (16, 17), (stuff, green), (Build('Spare', ALLEY), Build('Spare', PLANTS))
open_lots, seen = [], []
# The free ends of the gaps on the right. The poles stand there, so none blocks a garage door.
ROOM = []
for s in (-1, 1):
    y, lot = -13.0, 0
    while y < D['length'] - 8:
        mid = y + 5.03
        stuff, green = NONE if lot in OPEN else REAL
        if lot in OPEN:
            open_lots.append((s, y))
        if not street(mid, 12):
            pad, near = s > 0 and mid < 17, mid < 130
            # The right side is open at first: car pads and low fences.
            if pad:
                fence(s * (LANE / 2 + 6.2), y, y + 10.06, 0.95, 'grey cedar')
                gaps = [(y + 7.0, y + 10.0)]
            else:
                ends = [y]
                if (s, lot) in PLACED:
                    for at, look in PLACED[s, lot]:
                        if 'fine' in look:
                            fine_garage(s, y + at + look['wide'] / 2, look['wide'], look['fine'], **{k: v for k, v in look.items() if k not in ('wide', 'fine')})
                        else:
                            garage(s, y + at + look['wide'] / 2, **look)
                        ends += [y + at, y + at + look['wide']]
                elif R.random() < 0.92:
                    at = y + R.uniform(0.2, 0.5)
                    wide = any_garage(s, at, 10, near)
                    ends += [at, at + wide]
                    if wide < 4.2 and R.random() < 0.6:
                        at += wide + R.uniform(0.9, 1.6)
                        ends += [at, at + any_garage(s, at, y + 10 - at, near)]
                    if R.random() < 0.25:
                        ivy(s * (LANE / 2 + 0.5), y + 0.2, y + 2.0, lambda q: lane_at(s * 4, q), 2.3, 0.06)
                seen += [[s, round(a, 3), round(b, 3)] for a, b in zip(ends[1::2], ends[2::2])]
                ends.append(y + 10.06)
                # A fence fills each gap between the garages.
                gaps = [(p, q) for p, q in zip(ends[::2], ends[1::2]) if q - p > 0.5]
                for p, q in gaps:
                    fence(s * (LANE / 2 + 0.6), p, q, R.uniform(1.6, 1.85), R.choice(('cedar', 'grey cedar', 'grey cedar')))
            if s > 0:
                ROOM += [q - 0.35 for _, q in gaps]
            if mid > 6 and gaps:
                p, q = max(gaps, key=lambda k: k[1] - k[0])
                for k in range(min(R.choice((1, 2, 2, 3)), int((q - p) / 0.8))):
                    # Nobody lines them up.
                    bin_(s * (LANE / 2 + (0.12 if not pad else 1.2)) + R.uniform(-0.22, 0.16), p + 0.45 + k * 0.82, (0 if s < 0 else math.pi) + R.gauss(0, 0.3), pad)
        y += 10.06
        lot += 1
stuff, green = REAL
if seen != fronts:
    FRONTS.write_text(json.dumps(seen))
    raise SystemExit('The garages moved: run this once more, so the ground meets them.')
# A low fence at the back closes each open lot.
for s, y in open_lots:
    fence(s * 9.7, y, y + 10.06, 0.95, 'grey cedar')
green.done()
R = KEPT
# The count of draws that puts each plant where it stood before.
for _ in range(829231):
    R.getrandbits(32)
# A hoop over the alley, and blue boxes by the fences.
hy = 47.35
stuff.box((LANE / 2 + 0.42, hy, lane_at(3.8, hy) + 1.7), (0.1, 0.1, 3.6), 'galv')
stuff.box((LANE / 2 + 0.33, hy, lane_at(3.8, hy) + 3.35), (0.05, 1.15, 0.8), 'trim')
for k in range(14):
    q = [2 * math.pi * (k + e) / 14 for e in (0, 1)]
    stuff.tube(*[(LANE / 2 + 0.08 + math.cos(v) * 0.23, hy + math.sin(v) * 0.23, lane_at(3.8, hy) + 3.08) for v in q], 0.012, 0.012, 'bin blue', 5)
# Cans and glass go in a blue box, paper in a yellow bag. They stand together on the day.
SORTED = ((3.02, 16.75, 2.8, 'box'), (3.10, 16.22, 3.5, 'bag'), (-2.98, 21.9, -0.3, 'box'), (-2.95, 22.45, 0.5, 'bag'), (-3.02, 22.85, -0.4, 'bag'), (3.05, 41.5, 3.3, 'box'), (3.0, 42.1, 2.7, 'bag'),
          (-3.05, 44.0, 0.2, 'box'), (-3.0, 44.6, 0.6, 'bag'), (3.05, 31.9, 3.4, 'bag'), (3.0, 63.0, 3.0, 'box'), (3.0, 63.6, 3.4, 'bag'))
for n, (x, y, turn, what) in enumerate(SORTED):
    slope = (lane_at(x, y + 0.3) - lane_at(x, y - 0.3)) / 0.6
    spot, r = kit.Spot(bins, x, y, lane_at(x, y) + 0.10, turn, slope), random.Random(70 + n)
    kit.blue_box(spot, r) if what == 'box' else kit.paper_bag(spot, r, r.uniform(0.6, 1.0))


def left(x, y, turn, lawn=False, up=0.0, b=clutter):
    """A spot for one piece of junk. turn is the way that it faces, in degrees from the eye."""
    slope = (lane_at(x, y + 0.3) - lane_at(x, y - 0.3)) / 0.6
    a = kit.Spot(b, x, y, yard(x, y) + 0.02 if lawn else lane_at(x, y) + 0.09, math.radians(turn - 90), slope)
    a.at += a.up * up
    return a


# The junk stays in four places, so the lane still looks calm.
# It keeps clear of SPOTS, where the sedan parks.
junk.mattress(left(6.75, 17.19, 0, True), random.Random(60))
a, r = left(4.0, 16.62, 0, True), random.Random(61)
junk.tyre(a, r, (0, 0, 0.09), (0.03, 0.05, 1))
junk.tyre(a, r, (-0.10, -0.58, 0.29), (0.12, 1, 0.24))
junk.drain_pipe(left(-2.60, 16.05, 96), random.Random(62))
junk.stone_pot(left(-2.72, 15.22, 0), random.Random(63))
junk.round_mirror(left(3.32, 21.85, -16), random.Random(64), 2.25)
# The pickup carries a load. Its bed starts behind the cab, 0.86 m up.
PICKUP = (6.15, 7.3, -4)
c, s = math.cos(math.radians(PICKUP[2])), math.sin(math.radians(PICKUP[2]))
junk.tarp_load(left(PICKUP[0] - 1.77 * c, PICKUP[1] - 1.77 * s, PICKUP[2], True, 0.86), random.Random(65))
# The tent stands over the free pad, so the sedan can park under it.
a = left(6.35, 12.0, -90, True, b=tent)
a.up, a.slope = Vector((0, 0, 1)), 0.0
junk.carport(a, random.Random(66), lambda u, v: yard(6.35 - v, 12.0 + u) - a.at.z + 0.01)
for b in (stuff, bins, clutter, tent):
    b.done()

# The pole is the one from the East Van Alley toy (wires/), part for part.
MATS = dict(wood='pole', timber='timber', steel='galv', paint='can', porcelain='glaze', rubber='wire', alu='alu', copper='alu', pvc='pvc', poly='polymer', sole='newsprint 0')
poles = Build('Poles', ALLEY, FRAME)
# The poles line the right side of the alley. The first one stands behind the pickup, between downtown and the peaks.
px, stands = LANE / 2 + 0.12, [8.6]
while stands[-1] < D['length'] + 120:
    y = stands[-1] + 30
    y = min((k for k in ROOM if 20 < k - stands[-1] < 42 and not street(k, 7)), key=lambda k: abs(k - y), default=y)
    stands.append(y - 10 if street(y, 7) else y)
foot_z = lambda y: lane_at(px, y) - 0.05
print('POLES', [round(y, 1) for y in stands])


def turned(a, b, r0, r1, mat, n, shift=0.0, low=True):
    """A round part with a smooth side. Its map is metres: round it, and along it from a."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    u = Vector((1, 0, 0)) if abs(d.z) > 0.9 else d.orthogonal().normalized()
    u = (u - d * u.dot(d)).normalized()
    w, long = d.cross(u), (b - a).length
    out = [u * math.cos(2 * math.pi * k / n) + w * math.sin(2 * math.pi * k / n) for k in range(n + 1)]
    lean = d * ((r0 - r1) / max(long, 1e-6))
    girth = math.pi * (r0 + r1) / n
    for k in range(n):
        e, g = out[k], out[k + 1]
        poles.face([a + e * r0, a + g * r0, b + g * r1, b + e * r1], mat, [(shift + k * girth, 0), (shift + (k + 1) * girth, 0), (shift + (k + 1) * girth, long), (shift + k * girth, long)],
                   [(q + lean).normalized() for q in (e, g, g, e)])
    poles.face([b + e * r1 for e in out[:-1]], mat)
    if low:
        poles.face([a + e * r0 for e in out[-2::-1]], mat)


def toy_part(q, at, n, shift):
    a, b = (Vector((at[0] + e[0], at[1] + e[1], at[2] + e[2])) for e in (q['a'], q['b']))
    mat = MATS[q['mat']]
    if q['kind'] != 2:
        wide = q['mat'] in ('wood', 'paint') and max(q['r0'], q['r1']) > 0.1
        turned(a, b, q['r0'], q['r1'], mat, (28 if n > 11 else 18 if n > 6 else 8) if wide else 5 if q['kind'] == 0 else n, shift, q['kind'] == 1)
        return
    d = (b - a).normalized()
    ref = Vector((0, -1, 0)) if abs(d.z) > 0.9 else Vector((0, 0, 1))
    c = (ref - d * ref.dot(d)).normalized()
    e = c.cross(d)
    e, c = e * q['r0'], c * q['hh']
    long, sides = (b - a).length, (q['r0'], q['hh'], q['r0'], q['hh'])
    k = [[p + u * e + v * c for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (a, b)]
    for g in range(4):
        h, u = (g + 1) % 4, shift + 0.37 * g
        poles.face([k[0][h], k[0][g], k[1][g], k[1][h]], mat, [(u + 2 * sides[g], 0), (u, 0), (u, long), (u + 2 * sides[g], long)])
    poles.face(k[0], mat)
    poles.face(k[1][::-1], mat)


def leads(parts, at):
    """The thin cables on a pole. Their short pieces join end to end into smooth runs."""
    left = {}
    for q in parts:
        left.setdefault(q['r0'], []).append([tuple(q['a']), tuple(q['b'])])
    out = {}
    for r, runs in left.items():
        while runs:
            run = runs.pop()
            hit = True
            while hit:
                hit = next((k for k in runs if k[0] == run[-1] or k[-1] == run[0]), None)
                if hit:
                    runs.remove(hit)
                    run = run + hit[1:] if hit[0] == run[-1] else hit + run[1:]
            p = [Vector(at) + Vector(k) for k in run]
            p = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]
            # A curve through the points: Catmull and Rom.
            fine = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p, p[1:], p[2:], p[3:]) for t in (0, 0.25, 0.5, 0.75)]
            out.setdefault(r, []).append([*fine, p[-2]])
    return out


# These poles hold transformers. A pole with a street lamp holds none, so its arm is free.
CANS = (2, 4, 8)
LEADS = {}
for i, y in enumerate(stands):
    at = (px, y, foot_z(y))
    # Far poles keep only the parts that show from the eye.
    for q in TOY['poles'][0 if i == 0 else 1 if i in CANS else 2]:
        size = max(q['r0'], q['hh'], q['r1'])
        if q['kind'] and (y < 60 or size > (0.03 if y < 140 else 0.045)):
            toy_part(q, at, 12 if y < 40 else 7 if y < 90 else 5, i * 3.1)
    if i == 0:
        LEADS = leads([q for q in TOY['poles'][0] if q['kind'] == 0], at)
# Every other pole holds a street lamp on an arm, over the lane. The pole by the eye has none.
STREET = []
for y in stands[1::2]:
    a = kit.Spot(poles, px, y, foot_z(y) + 0.05, math.pi)
    kit.pipe(a, [(0, 0.12, 5.75), (0, 0.45, 6.12), (0, 0.95, 6.32), (0, 1.55, 6.38)], 0.028, 'galv', 8 if y < 60 else 5)
    kit.beam(a, (0, 0.10, 5.60), (0, 0.10, 5.92), 0.10, 0.05, 'galv', up=(0, 1, 0))
    # A flat head: a thin shell, and the light under it.
    ring = lambda k, z: [Vector((p.x, p.y + 1.83, z)) for p in kit.soft(0.125 * k, 0.30 * k, 0.05 * k, 0, 2)]
    kit.loft(a, [ring(0.94, 6.325), ring(1.0, 6.35), ring(0.9, 6.41), ring(0.55, 6.435)], 'pvc')
    kit.sheet(a, ring(0.94, 6.325)[::-1], 'pvc')
    kit.sheet(a, ring(0.72, 6.318)[::-1], 'street light')
    STREET.append(a.p(0, 1.83, 6.28))
# Tall lamps light the cross streets. Each row: x, y, and the way that its arm reaches.
CORNER = []
for c, far_ in ((184, (-36, -5.6, 5.6, 30)), (249, (5.6,)), (415, (-5.6,))):
    for n, x in enumerate(far_):
        h = across(c)[1]
        y = c + h + 0.6
        a = kit.Spot(poles, x, y, yard(x, y), -math.pi / 2)
        kit.pipe(a, [(0, 0, 0), (0, 0, 4.2)], 0.085, 'galv', 6)
        kit.pipe(a, [(0, 0, 4.2), (0, 0, 7.6), (0, 0.5, 8.15), (0, 1.7, 8.3)], 0.055, 'galv', 6)
        ring = lambda k, z: [Vector((p.x, p.y + 2.0, z)) for p in kit.soft(0.16 * k, 0.38 * k, 0.06 * k, 0, 1)]
        kit.loft(a, [ring(0.94, 8.25), ring(1.0, 8.29), ring(0.6, 8.40)], 'pvc')
        kit.sheet(a, ring(0.9, 8.24)[::-1], 'street light')
        if abs(x) < 6 and c < 200:
            CORNER.append(a.p(0, 2.0, 8.2))
# A splice case closes round the upper telephone cable, past the first pole.
cable = next(q for q in TOY['lines'] if q['r'] > 0.02)
span = [Vector((px + cable['at'][0], y + cable['at'][1], foot_z(y) + cable['at'][2])) for y in stands[:2]]
sag = cable['sag'] * ((stands[1] - stands[0]) / 30) ** 2
case = [span[0].lerp(span[1], t) - Vector((0, 0, sag * 4 * t * (1 - t))) for t in (0.028, 0.032, 0.053, 0.057)]
for (a, r0), (b, r1) in zip(zip(case, (0.024, 0.065, 0.065)), zip(case[1:], (0.065, 0.065, 0.024))):
    turned(a, b, r0, r1, 'wire', 16)
poles.done(False)


def wire(pts, r, name, mat='wire'):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', r, 1
    for run in pts:
        sp = cu.splines.new('POLY')
        sp.points.add(len(run) - 1)
        for q, p in zip(sp.points, run):
            q.co = (*p, 1)
    cu.materials.append(M[mat])
    ob = bpy.data.objects.new(name, cu)
    ALLEY.objects.link(ob)
    ob.parent = FRAME


for r, runs_ in LEADS.items():
    wire(runs_, r, f'Pole leads {r * 2000:.0f} mm')


def hang(a, b, sag):
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, k / 16) - Vector((0, 0, sag * 4 * (k / 16) * (1 - k / 16))) for k in range(17)]


runs = [stands[0] - 30] + stands
spans = {}
for a, b in zip(runs, runs[1:]):
    for q in TOY['lines']:
        ends = [(px + q['at'][0], y + q['at'][1], foot_z(y) + q['at'][2]) for y in (a, b)]
        spans.setdefault((round(q['r'], 4), MATS[q['mat']]), []).append(hang(*ends, q['sag'] * ((b - a) / 30) ** 2 * (0.6 if a < 0 else 1)))
for (r, mat), runs_ in spans.items():
    wire(runs_, r, f'Line {r * 2000:.0f} mm {mat}', mat)
# The trolleybus on Commercial Diversion runs under two pairs of wires.
wire([hang(*((x, 184 + y, yard(x, 184 + y) + 5.55) for x in (a, a + 30)), 0.12) for a in (-60, -30, 0, 30) for y in (-2.3, -1.7, 1.7, 2.3)], 0.009, 'Trolley wires')


def under_eave(s, y):
    """A point on the house wall that faces the alley, just under its eave."""
    for k in range(80):
        z = yard(s * 18, y) + 10 - k * 0.12
        at, n, _, _ = SIDES.ray_cast(Vector((s * 7.5, y, z)), Vector((s, 0, 0)), 22)
        if at is not None and abs(n.z) < 0.2 and abs(n.x) > 0.9:
            return at - Vector((s * 0.03, 0, 0.5))


def clear(run):
    """True while the wire touches no garage, fence or roof on its way."""
    return all(tree.ray_cast(a, b - a, (b - a).length)[0] is None for a, b in zip(run[1:-1], run[2:]) for tree in (SIDES, YARDS))


SIDES, YARDS = (BVHTree.FromPolygons(b.v, b.f) for b in (rows, stuff))
drops = []
for i, y in enumerate(stands[:7]):
    # The first pole keeps one, so the sky by the sun stays calm.
    for s, want in ((1, 4), (-1, 5), (1, -6))[:1 if i == 0 else 3]:
        # The wire goes to the nearest wall that it reaches in the free air.
        for dy in sorted((want + k * 0.75 for k in range(-8, 9)), key=lambda d: abs(d - want)):
            end = None if street(y + dy, 9) else under_eave(s, y + dy)
            run = end and hang((px + 0.06 * s, y - 0.22, foot_z(y) + 0.05 + TOY['hook']), end, 0.35)
            if run and clear(run):
                drops.append(run)
                break
print('DROPS', len(drops), [tuple(round(c, 1) for c in d[-1]) for d in drops])
wire(drops, 0.011, 'House drops')

if SOURCE:
    # Transfer only the revised parts to a new copy of the editable master.
    # The service wires follow the new eaves and avoid the new garage roofs.
    import tempfile
    target = Path(BLEND).resolve()
    if target == SOURCE or target.exists():
        raise FileExistsError(target)
    names = ['Houses on the alley' if PNG == 'houses' else 'Garages and fences', 'House drops']
    with tempfile.TemporaryDirectory() as folder:
        parts = str(Path(folder) / 'parts.blend')
        bpy.data.libraries.write(parts, {scene.objects[name] for name in names})
        bpy.ops.wm.open_mainfile(filepath=str(SOURCE), use_scripts=False)
        scene = bpy.context.scene
        old = {name: scene.objects[name] for name in names}
        paints = {m.name: m for m in bpy.data.materials}
        with bpy.data.libraries.load(parts, link=True) as (_, library):
            library.objects = names.copy()
        linked = library.objects[0].library
        for name, obj in zip(names, library.objects):
            # Keep only local data. The master owns the existing paints.
            data = obj.data.copy()
            for i, m in enumerate(data.materials):
                if m.name not in paints:
                    paints[m.name] = m.copy()
                data.materials[i] = paints[m.name]
            old[name].data.name = 'Previous ' + name
            old[name].data = data
            data.name = name
        bpy.data.libraries.remove(linked)
    if PNG == 'garages':
        for n, p in enumerate(kit.LAMPS):
            scene.objects[f'Place lamp door {n}'].location = p
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True, copy=True)
    raise SystemExit(0)

# ---------- streets ----------
roads = Build('Streets', LAND, FRAME)


def strip(points, half, lift, mat):
    """A flat strip over the ground. points run along it; u is across."""
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = Vector((y0 - y1, x1 - x0)).normalized() * half
        for lo, hi in ((-1, 0), (0, 1)):
            q = [(x0 + n.x * hi, y0 + n.y * hi), (x0 + n.x * lo, y0 + n.y * lo), (x1 + n.x * lo, y1 + n.y * lo), (x1 + n.x * hi, y1 + n.y * hi)]
            roads.face([(x, y, yard(x, y) + lift) for x, y in q], mat, [(half * 0.6 * hi, 0), (half * 0.6 * lo, 0), (half * 0.6 * lo, 5), (half * 0.6 * hi, 5)])


# The ground, the streets and the walks share these lines, so none floats or sinks.
ROW = {39: 4.0, 107: 4.0}
half = {0, 1.8, 3.3, 3.7, 4.5, 6, 7.5, 9.1, 9.28, 9.42, 9.9, 11, 12.6, 15, 18, 22, 26, 29, 48, 52, 60, 70, 82, 96, 116, 130, 155, 185, 230}
for c, h in ROW.items():
    half |= {c, c - h, c + h, c - h - 0.9, c + h + 0.9, c - h - 1.6, c + h + 1.6, c - h - 2.3, c + h + 2.3}
half = sorted(half)
gx = [-x for x in half[:0:-1]] + half
gy = {-35 + 2.5 * k for k in range(68)} | {135 + 5 * k for k in range(34)} | {305 + 10 * k for k in range(32)}
for c in D['crossings']:
    h = across(c)[1]
    gy = {y for y in gy if not h - 1 < abs(y - c) < h + 3.4} | {c + k * v for k in (-1, 1) for v in (0, h, h + 0.85, h + 1.6, h + 2.35, h + 3.4)}
gy = sorted({y for y in gy if y > 130} | lines({y for y in gy if y <= 130}, [FLAT, {s: (m, [k for k in q if k < 130]) for s, (m, q) in LOTS.items()}]))
for c in D['crossings']:
    half = across(c)[1]
    for a in (-1, 1):
        strip([(x, c + a * half / 2) for x in gx if abs(x) >= 3.3 or x == 0], half / 2, 0.05, 'asphalt')
    for s in (-1, 1):
        for side in (-1, 1):
            strip([(side * x, c + s * (half + 1.6)) for x in gx if x >= 3.7], 0.75, 0.05, 'walk')
        # The walk goes on across the lane's mouth, and slopes to the street.
        near, far_ = c + s * half, c + s * (half + 2.35)
        for x0, x1 in ((-3.7, 0), (0, 3.7)):
            q = [(x0, near), (x1, near), (x1, far_), (x0, far_)][::s]
            roads.face([(x, y, lane_z(y) + (0.05 if y == near else 0.10)) for x, y in q], 'walk')
    # The far curb faces the eye.
    for x0, x1 in zip(gx, gx[1:]):
        if min(abs(x0), abs(x1)) >= 3.7:
            y = c + half
            roads.face([(x0, y, yard(x0, y) + 0.02), (x1, y, yard(x1, y) + 0.02), (x1, y, yard(x1, y) + 0.19), (x0, y, yard(x0, y) + 0.19)], 'walk')
for x in (-107, -39, 39, 107):
    strip([(x, y) for y in gy], 4.0, 0.045, 'asphalt')
    for s in (-1, 1):
        strip([(x + s * 5.6, y) for y in gy], 0.7, 0.045, 'walk')
roads.done(True)

# New asphalt fills old trenches. Each patch lies on one cell of the pavement.
patch = Build('Patches', ALLEY, FRAME)
for k, i in ((10, 2), (11, 2), (15, 1), (19, 2), (20, 2), (21, 2), (27, 1), (34, 2), (35, 2), (46, 1)):
    a, c = -14 + k * 2.5, -11.5 + k * 2.5
    x0, x1 = xs[i] + (0.35 if i == 2 else 0.1), xs[i + 1] - (0.1 if i == 2 else 0.35)
    q = [(x0, a), (x1, a), (x1, c), (x0, c)]
    patch.face([(x, y, lane_at(x, y) + 0.106 - 0.07 * (1 - abs(x) / 3.35)) for x, y in q], 'patch')
patch.done()

# Tar seals the old cracks. It runs in thin crooked lines, and round each patch.
tar = Build('Tar seams', ALLEY, FRAME)
lift = lambda x, y: lane_at(x, y) + 0.109 - 0.07 * (1 - abs(x) / 3.35)


def seam(pts, wide):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        # Rain covers the low middle, so no seam lies there. It would float like a stick.
        if min(abs(x0), abs(x1)) < 1.15 and wide < 0.06:
            continue
        d = Vector((y0 - y1, x1 - x0)).normalized() * wide * R.uniform(0.35, 0.65)
        tar.face([(x, y, lift(x, y)) for x, y in ((x0 + d.x, y0 + d.y), (x0 - d.x, y0 - d.y), (x1 - d.x, y1 - d.y), (x1 + d.x, y1 + d.y))][::-1], 'tar')


for x, y, a, n in ((-2.6, 3.0, 1.25, 26), (2.4, 5.5, 1.9, 22), (-0.4, 9.0, 0.5, 14), (1.9, 13.0, 1.6, 30), (-2.2, 16.0, 1.2, 24), (0.6, 22.0, 2.4, 18), (-1.5, 27.0, 1.5, 30), (2.2, 34.0, 1.8, 26), (-2.4, 41.0, 1.3, 30), (1.0, 52.0, 1.7, 30)):
    pts = [(x, y)]
    for _ in range(n):
        a += R.gauss(0, 0.32) + (1.57 - a) * 0.05
        x, y = x + math.cos(a) * 0.22, y + math.sin(a) * 0.22
        if abs(x) > 3.0:
            break
        pts.append((x, y))
    if len(pts) > 2:
        seam(pts, 0.055)
for k, i in ((10, 2), (11, 2), (15, 1), (19, 2)):
    a, c = -14 + k * 2.5, -11.5 + k * 2.5
    x0, x1 = xs[i] + (0.35 if i == 2 else 0.1), xs[i + 1] - (0.1 if i == 2 else 0.35)
    for run in (((x0, a), (x1, a)), ((x1, a), (x1, c)), ((x1, c), (x0, c)), ((x0, c), (x0, a))):
        seam([(run[0][0] + (run[1][0] - run[0][0]) * q / 8, run[0][1] + (run[1][1] - run[0][1]) * q / 8) for q in range(9)], 0.06)
tar.done()

# A street drain sits in the low middle, where the water goes.
drain = Build('Drain', ALLEY, FRAME)
for x, y in ((0.12, 10.4), (0.1, 58.0)):
    z = lane_z(y) + 0.045
    drain.box((x, y, z - 0.02), (0.62, 0.62, 0.06), 'concrete')
    drain.box((x, y, z + 0.012), (0.46, 0.46, 0.012), 'wire')
    for k in range(7):
        drain.box((x - 0.195 + k * 0.065, y, z + 0.024), (0.03, 0.46, 0.018), 'grate')
    for k in (-0.2, 0.2):
        drain.box((x, y + k, z + 0.024), (0.46, 0.04, 0.018), 'grate')
drain.done()

# Three car pads: two worn wheel tracks each, with grass between them.
# The second one lies under the pickup.
PADS = (2.1, 7.3, 12.0)
# Garages stand here on the right. No plant grows inside them.
BUILT = (17.0, 27.4)
pads = Build('Wheel tracks', ALLEY, FRAME)
for c in PADS:
    for off in (-0.8, 0.8):
        edge = [(3.15 + 5.7 * k / 26, c + off + 0.07 * math.sin(k * 0.6 + c), 0.27 + 0.07 * math.sin(k * 1.9 + c * 3) + R.uniform(-0.05, 0.05)) for k in range(27)]
        for (x0, y0, w0), (x1, y1, w1) in zip(edge, edge[1:]) if c < BUILT[0] else ():
            pads.face([(x, y, yard(x, y) + 0.018) for x, y in ((x0, y0 - w0), (x1, y1 - w1), (x1, y1 + w1), (x0, y0 + w0))], 'gravel')
# Cars park on gravel in the open lots.
for s, y in open_lots:
    e = [3.3, 4.6, 6.0, 7.4, 8.7]
    for x0, x1 in zip(e, e[1:]):
        for y0, y1 in ((y + 1.2, y + 3.8), (y + 3.8, y + 6.4)):
            q = [(s * x0, y0), (s * x1, y0), (s * x1, y1), (s * x0, y1)]
            pads.face([(x, k, yard(x, k) + 0.03) for x, k in (q if s > 0 else q[::-1])], 'gravel')
pads.done(True)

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


BRICKS = [(0.30, 0.13, 0.085), (0.24, 0.10, 0.07), (0.36, 0.22, 0.14), (0.42, 0.33, 0.24), (0.28, 0.18, 0.13)]
ROOF_OF = {'shingle': 1, 'flat roof': 2, 'shingle brown': 3, 'shingle green': 4, 'shingle grey': 5}
SKINS = ('warehouse', 'condo', 'office', 'punched', 'old brick', 'ribbon', 'balcony', 'shaft')
BAY = {'condo': 3.0, 'balcony': 3.0, 'office': 1.6, 'punched': 3.1, 'ribbon': 1.5, 'shaft': 3.0}
# Lifts and stairs stand behind plain concrete. On homes it is often painted white.
PALE = [(0.58, 0.56, 0.51), (0.48, 0.45, 0.39), (0.62, 0.60, 0.55), (0.38, 0.37, 0.35), (0.52, 0.47, 0.39)]


def bands(n, wear, own, k, far):
    """Splits a tower wall of n metres into upright bands, as real ones here have. Gives (kind, width) from left to right.
    own is the tower's chance, k the wall's number. A band thinner than about a pixel is left out."""
    plan, end, shaft = own['plan'], own['end'], own['shaft']
    least = max(1.5, far / 1500)
    if n < 9:
        return [('shaft' if wear in ('condo', 'punched') and (k + plan) % 3 == 0 and n > least else wear, n)]
    if wear == 'condo':
        # Balconies hang at the corners or in the middle; a shaft stands between glass.
        row = [[('balcony', 4.2), ('condo', 1), ('shaft', shaft), ('condo', 1), ('balcony', 4.2)], [('shaft', end), ('condo', 1), ('balcony', 5.4), ('condo', 1), ('shaft', end)],
               [('condo', 1), ('shaft', shaft), ('balcony', 4.5), ('condo', 1)], [('balcony', 3.6), ('condo', 1), ('shaft', shaft)], [('condo', 1), ('balcony', 4.2), ('shaft', shaft * 1.6), ('balcony', 4.2), ('condo', 1)]][(plan + k) % 5]
    elif wear == 'punched':
        row = [('shaft', end), ('punched', 1), ('shaft', end)] if (plan + k) % 3 else [('punched', 1), ('shaft', shaft * 1.4), ('punched', 1)]
    elif wear == 'ribbon':
        row = [('shaft', end), ('ribbon', 1), ('shaft', end)] if plan % 2 else [('ribbon', 1), ('shaft', shaft), ('ribbon', 1)] if k % 2 else [('ribbon', 1)]
    else:
        row = [('office', 1), ('shaft', shaft * 1.3), ('office', 1)] if plan == 4 and k % 2 else [('office', 1)]
    row = [(w, q) for w, q in row if q == 1 or q >= least]
    # The open bands share what the fixed ones leave.
    fixed, free = sum(q for _, q in row if q != 1), sum(q == 1 for _, q in row)
    if fixed > n * 0.62 or not free:
        return [(wear, n)]
    return [(w, (n - fixed) / free if q == 1 else q) for w, q in row]


crowd = {}
for s in D['city']:
    if 'tower' in s:
        g = crowd.setdefault(s['tower'], [0.0, 0.0, False])
        g[2] = g[2] or s.get('use') == 'office'
        g[0], g[1] = max(g[0], s['h']), g[1] + abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(s['ring'], s['ring'][1:] + s['ring'][:1]))) / 2


# Some towers come as tiers with no shared number. Tiers on one spot take the walls of the first.
TIERS, first = [], {}
for s in D['city']:
    if 'tower' not in s and 'box' not in s and s['h'] > 38:
        spot = [sum(p[k] for p in s['ring']) / len(s['ring']) for k in (0, 1)]
        k = next((i for i, t in enumerate(TIERS) if math.dist(t, spot) < 5), None)
        if k is None:
            k = len(TIERS)
            TIERS.append(spot)
        s['tier'] = k


def skin(s, east, own):
    """The wall for a building, from its height, its footprint and its quarter."""
    size = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(s['ring'], s['ring'][1:] + s['ring'][:1]))) / 2
    # The parts of one tower share its height, its size and its use, so they share its wall.
    h, size, office = crowd.get(s.get('tower'), (s['h'], size, s.get('use') == 'office'))
    pick = own.random()
    if h > 38:
        if office or size > 2600:
            return 'office' if pick < 0.62 else 'punched'
        return 'condo' if pick < 0.68 else 'punched' if pick < 0.9 else 'office'
    if h > 11:
        if -3050 < east < -1700 and h < 32 and pick < 0.6:
            return 'old brick'
        return 'punched' if pick < 0.55 else 'condo' if pick < 0.8 else 'old brick'
    return 'warehouse' if size > 700 else 'old brick' if -3050 < east < -1900 and pick < 0.5 else 'facade'


# ---------- landmarks ----------
# Each stands on its real site. The heights come from the map and from the city's survey.
def site(e, n):
    x, y = e * math.cos(AXIS) - n * math.sin(AXIS), e * math.sin(AXIS) + n * math.cos(AXIS)
    z = ground_z(x, y) * (1 + 0.35 * smooth(5200, 7600, math.hypot(e, n)) if COMPOSED else 1)
    return (*warp(e, n), z)


def ring_at(c, r, z, n=32):
    return [(c[0] + math.cos(2 * math.pi * k / n) * r, c[1] + math.sin(2 * math.pi * k / n) * r, c[2] + z) for k in range(n)]


def loft(b, rows, mat):
    """Walls between rings that hold the same number of points."""
    for lo, hi in zip(rows, rows[1:]):
        for k in range(len(lo)):
            j = (k + 1) % len(lo)
            b.face([lo[k], lo[j], hi[j], hi[k]], mat)


def harbour_centre():
    """A square tower of beige precast with deep square windows, and the lookout on a stem over its street side.
    Shapes after photos; the plan and the heights are the city's survey."""
    c, stone, rim = site(-3278.5, 846), (0.40, 0.345, 0.27), (0.50, 0.45, 0.38)
    grid, plain_ = (len(ROOF_OF) + 1 + SKINS.index(k) for k in ('punched', 'shaft'))
    at = lambda e, n, z: (c[0] + e, c[1] + n, c[2] + z)
    body = [(8.8, -16.2), (34.0, 8.8), (8.7, 33.5), (-15.9, 8.8)]
    for k, (p, q) in enumerate(zip(body, body[1:] + body[:1])):
        n, side = math.dist(p, q), 1.3
        mix = lambda g: [p[i] + (q[i] - p[i]) * g / n for i in (0, 1)]
        # Ten windows to a side and twenty-eight floors. The last floor is blank and holds the name.
        for g0, g1, mat in ((0, side, plain_), (side, n - side, grid), (n - side, n, plain_)):
            lo, hi, u = mix(g0), mix(g1), k * 31 * BAY['punched']
            put([at(*lo, -6), at(*hi, -6), at(*hi, 111.6), at(*lo, 111.6)], mat, [(u, -3.2), (u + 10 * BAY['punched'], -3.2), (u + 10 * BAY['punched'], 3.2 * 28), (u, 3.2 * 28)], stone)
        put([at(*p, 111.6), at(*q, 111.6), at(*q, 116.4), at(*p, 116.4)], plain_, [(0, 0), (n, 0), (n, 5), (0, 5)], stone)
    put([at(*p, 116.4) for p in body], 2, body, stone)
    # The lifts run up outside the wall, under the lookout.
    out = [(-7.4, 0.2), (-0.1, -7.2), (-2.4, -9.5), (-9.7, -2.1)]
    for p, q in zip(out, out[1:] + out[:1]):
        put([at(*q, -6), at(*p, -6), at(*p, 126), at(*q, 126)], plain_, [(0, 0), (5, 0), (5, 130), (0, 130)], rim)
    # The lookout: a cone, two dark bands of sloped glass between pale rings, a low roof.
    b = Build('Harbour Centre lookout', CITY)
    rows = [(5.2, 116.0, None), (6.4, 119.5, stone), (15.6, 128.6, rim), (16.6, 130.6, rim), (16.2, 130.7, 'glass'), (17.4, 134.2, 'glass'), (18.0, 134.3, rim), (18.4, 137.0, rim), (17.8, 137.1, 'glass'), (18.8, 140.8, 'glass'), (19.5, 140.9, rim),
            (19.6, 143.6, rim), (18.6, 144.6, rim), (9.6, 147.0, rim), (9.2, 147.0, stone), (9.0, 149.4, stone), (6.4, 150.4, rim), (1.0, 151.2, rim)]
    for (r0, z0, _), (r1, z1, look) in zip(rows, rows[1:]):
        lo, hi = ring_at(c, r0, z0, 36), ring_at(c, r1, z1, 36)
        for k in range(36):
            j = (k + 1) % 36
            if look == 'glass' and r1 - r0 > 0.5:
                b.face([lo[k], lo[j], hi[j], hi[k]], 'pod glass')
            else:
                put([lo[k], lo[j], hi[j], hi[k]], plain_, [(0, 0), (3, 0), (3, 2), (0, 2)], rim if look == 'glass' else look)
    # The mast carries four white drums.
    b.tube((c[0], c[1], c[2] + 151), (c[0], c[1], c[2] + 177), 0.62, 0.22, 'white steel', 8)
    for z, r in ((153.4, 1.9), (158.6, 1.7), (163.8, 1.5), (169.0, 1.25)):
        loft(b, [ring_at(c, r * 0.45, z - 0.9, 10), ring_at(c, r, z - 0.35, 10), ring_at(c, r, z + 0.35, 10), ring_at(c, r * 0.45, z + 0.9, 10)], 'white steel')
    b.done()


def canada_place():
    """Five sails across a pier. Each has two peaks, and valleys between."""
    b, step, wide = Build('Canada Place sails', CITY), (21.5, 12.0), (69.0, -23.2)
    mid = (-3199.0, 1291.0)
    c = site(*mid)
    start = (-3286.5 + 4 * step[0] - mid[0], 1273.6 + 4 * step[1] - mid[1])
    at = lambda i, s, t, z: (c[0] + start[0] + step[0] * (t - i) + wide[0] * s, c[1] + start[1] + step[1] * (t - i) + wide[1] * s, c[2] + z)

    def height(s, t):
        # Fabric pulls into a cusp at each mast and hangs between the two.
        near = min(abs(s - 0.3), abs(s - 0.7))
        ridge = 27.5 + 12.2 * max(0.0, 1 - near / (0.2 if 0.3 < s < 0.7 else 0.3)) ** 1.5 + (4.0 if 0.3 < s < 0.7 else 0.0) * min(1.0, near / 0.1)
        return 25.0 + (ridge - 25.0) * (1 - abs(2 * t - 1)) ** 1.55
    ss, ts = [k / 20 for k in range(21)], [k / 8 for k in range(9)]
    for i in range(5):
        for a, d in zip(ss, ss[1:]):
            for e, g in zip(ts, ts[1:]):
                b.face([at(i, a, e, height(a, e)), at(i, d, e, height(d, e)), at(i, d, g, height(d, g)), at(i, a, g, height(a, g))], 'sail')
        for s in (0.3, 0.7):
            b.tube(at(i, s, 0.5, 20), at(i, s, 0.5, 44), 0.45, 0.2, 'white steel', 6)
    deck = [at(4, -0.04, 0, 0), at(4, 1.04, 0, 0), at(0, 1.04, 1, 0), at(0, -0.04, 1, 0)]
    up = [(x, y, z + 23.5) for x, y, z in deck]
    for k in range(4):
        b.face([deck[k], deck[(k + 1) % 4], up[(k + 1) % 4], up[k]], 'trim')
    b.face(up, 'concrete')
    b.done()


def bc_place(outline):
    """An oval bowl, a white fabric roof, and 36 masts that hold it by cables."""
    b, mid = Build('BC Place', CITY), (-3263.0, -42.0)
    c, n = site(*mid), 144

    def reach(a):
        # The distance to the outline in one direction.
        dx, dy, best = math.cos(a), math.sin(a), 105.0
        for p, q in zip(outline, outline[1:] + outline[:1]):
            ax, ay, ex, ey = p[0] - mid[0], p[1] - mid[1], q[0] - p[0], q[1] - p[1]
            det = dx * ey - dy * ex
            if abs(det) > 1e-9:
                t, u = (ax * ey - ay * ex) / det, (ax * dy - ay * dx) / det
                if t > 0 and -1e-6 <= u <= 1 + 1e-6:
                    best = t
        return best
    turn = [2 * math.pi * k / n for k in range(n)]
    far = [reach(a) for a in turn]
    row = lambda k, z, wave=0.0: [(c[0] + math.cos(a) * r * k, c[1] + math.sin(a) * r * k, c[2] + z + wave * abs(math.sin(18 * a))) for a, r in zip(turn, far)]
    loft(b, [row(0.93, 0), row(0.96, 22)], 'concrete')
    loft(b, [row(0.96, 22), row(0.99, 23.5), row(0.99, 26)], 'trim')
    # At night lamps shine on the wall's clear panels, and the fabric roof glows from inside.
    loft(b, [row(0.95, 26), row(0.95, 38)], 'stadium wall')
    loft(b, [row(0.95, 38), row(1.0, 39.5), row(1.0, 43)], 'white steel')
    # Posts part the panels.
    for i in range(72):
        a = 2 * math.pi * (i + 0.5) / 72
        k = reach(a) * 0.955
        b.box((c[0] + math.cos(a) * k, c[1] + math.sin(a) * k, c[2] + 32), (0.9, 0.9, 12), 'white steel')
    loft(b, [row(1.0, 43), row(0.86, 43.5, 4.0), row(0.66, 45.5, 3.6), row(0.44, 48.5, 1.2)], 'stadium roof')
    loft(b, [row(0.44, 48.5, 1.2), row(0.25, 51.5, 0.8), row(0.03, 56.5)], 'stadium roof')
    b.face(row(0.03, 56.5), 'white steel')
    for i in range(36):
        a = 2 * math.pi * i / 36
        r = reach(a)
        p = lambda k, z: (c[0] + math.cos(a) * r * k, c[1] + math.sin(a) * r * k, c[2] + z)
        b.tube(p(1.0, 38), p(1.02, 69), 1.0, 0.6, 'white steel', 6)
        b.box(p(1.02, 69.6), (1.3, 1.3, 1.3), 'mast light')
        b.tube(p(1.02, 68.5), p(0.45, 49.5), 0.16, 0.16, 'white steel', 4, False)
        b.tube(p(1.02, 68.5), p(0.80, 45), 0.12, 0.12, 'white steel', 4, False)
    b.done()


def scotia_tower(ring):
    """Dark bronze glass between four white corners. The corners rise over the roof and carry the red mark.
    The plan and the height are the map's; the looks come from photos."""
    b, base = Build('Scotia Tower sign', CITY), site(-3685, 527)[2]
    grid, rows, plain_ = (len(ROOF_OF) + 1 + SKINS.index(k) for k in ('old brick', 'ribbon', 'shaft'))
    white, bronze = (0.62, 0.61, 0.58), (0.050, 0.029, 0.021)
    mid = [sum(p[i] for p in ring) / len(ring) for i in (0, 1)]
    if sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(ring, ring[1:] + ring[:1])) < 0:
        ring = ring[::-1]
    for k, (p, q) in enumerate(zip(ring, ring[1:] + ring[:1])):
        n, u = math.dist(p, q), k * 61.5
        wall = lambda z0, z1, mat, wide, tone: put([(*p, base + z0), (*q, base + z0), (*q, base + z1), (*p, base + z1)], mat, [(u, z0), (u + wide, z0), (u + wide, z1), (u, z1)], tone)
        if n > 14:
            # Brown panels frame a dark window in each bay, thirty-seven rows of them. Louvres close the plant rooms on top.
            bays, floors = round(n / 1.75), 37
            put([(*p, base - 6), (*q, base - 6), (*q, base + 137), (*p, base + 137)], grid, [(u, -3.9), (u + bays * 2.5, -3.9), (u + bays * 2.5, 3.9 * floors), (u, 3.9 * floors)], bronze)
            for i in range(6):
                wall(137 + i, 138 + i, plain_, n, (0.034, 0.028, 0.026) if i % 2 else (0.075, 0.066, 0.062))
        elif n > 6:
            # A corner: thirty-five rows of windows in white, then a blank shield.
            wall(-6, 3.7 * 35, rows, round(n / 1.5) * 1.5, white)
            wall(3.7 * 35, 147, plain_, n, white)
            along = Vector(((q[0] - p[0]) / n, (q[1] - p[1]) / n, 0))
            out = Vector((along.y, -along.x, 0))
            c = Vector((*[(p[i] + q[i]) / 2 for i in (0, 1)], base + 138.4)) + out * 0.35
            at = lambda x, z: c + along * x + Vector((0, 0, z))
            # The mark is an S that wraps a globe. It is 8.6 m tall. Each layer stands a little off the one under it.
            R_, half = 1.72, 0.62
            arc = lambda cz, a0, a1: [(math.cos(math.radians(a0 + (a1 - a0) * i / 22)) * R_ * 1.12, cz + math.sin(math.radians(a0 + (a1 - a0) * i / 22)) * R_) for i in range(23)]
            line = arc(R_ + 0.15, 28, 270) + arc(-R_ - 0.15, 90, -152)
            ways = [Vector((line[min(i + 1, len(line) - 1)][0] - line[max(i - 1, 0)][0], line[min(i + 1, len(line) - 1)][1] - line[max(i - 1, 0)][1])).normalized() for i in range(len(line))]
            edge = [[(x - w.y * half * k, z + w.x * half * k) for (x, z), w in zip(line, ways)] for k in (1, -1)]
            for i in range(len(line) - 1):
                b.face([at(*edge[1][i]), at(*edge[1][i + 1]), at(*edge[0][i + 1]), at(*edge[0][i])], 'red sign')
            disc = lambda r, o: [at(math.cos(t) * r, math.sin(t) * r) + out * o for t in (2 * math.pi * i / 24 for i in range(24))]
            b.face(disc(1.78, 0.10), 'trim')
            b.face(disc(1.48, 0.20), 'red sign')
            # Two pale lines cross the globe, bent as its latitudes are.
            for z, sag in ((0.52, 0.20), (-0.52, -0.20)):
                wide = math.sqrt(1.48 ** 2 - z * z) * 0.97
                run = [(-wide + 2 * wide * i / 8, z + sag * (1 - (2 * i / 8 - 1) ** 2)) for i in range(9)]
                for (x0, z0), (x1, z1) in zip(run, run[1:]):
                    b.face([at(x0, z0 - 0.09) + out * 0.3, at(x1, z1 - 0.09) + out * 0.3, at(x1, z1 + 0.09) + out * 0.3, at(x0, z0 + 0.09) + out * 0.3], 'trim')
        else:
            wall(-6, 147, plain_, n, white)
    put([(*[mid[i] + (p[i] - mid[i]) * 0.96 for i in (0, 1)], base + 142.6) for p in ring], 2, ring, white)
    b.done()


def science_world():
    """A ball of steel triangles with a light at the joints."""
    b, c = Build('Science World', CITY), site(-2675, -415)
    g = (1 + math.sqrt(5)) / 2
    v = [Vector(p).normalized() for p in ((-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1))]
    f = [(v[i], v[j], v[k]) for i, j, k in ((0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1))]
    joints = set()
    for level in range(3):
        f = [q for i, j, k in f for m in [((i + j).normalized(), (j + k).normalized(), (k + i).normalized())] for q in ((i, m[0], m[2]), (j, m[1], m[0]), (k, m[2], m[1]), m)]
        if level == 1:
            joints = {tuple(round(x, 4) for x in p) for q in f for p in q}
    ball, r = Vector((c[0], c[1], c[2] + 27.5)), 20.5
    for q in f:
        if min(p.z for p in q) > -0.78:
            b.face([ball + p * r for p in q], R.choice(('dome', 'dome', 'dome dark')))
    for p in joints:
        if p[2] > -0.6:
            b.box(ball + Vector(p) * (r + 0.25), (0.45, 0.45, 0.45), 'bulb')
    loft(b, [ring_at(c, 14.5, 0), ring_at(c, 14.5, 13)], 'red wall')
    b.done()


# ---------- the port ----------


class Place:
    """A local frame at the port: a along the quay, o out over the water, z up."""

    def __init__(self, b, e, n, along, out, z=None):
        self.b, (x, y, g) = b, site(e, n)
        self.c, self.a, self.o = Vector((x, y, g if z is None else z)), Vector((*along, 0)), Vector((*out, 0))

    def p(self, a, o, z):
        return self.c + self.a * a + self.o * o + Vector((0, 0, z))

    def box(self, c, s, mat):
        # Boxes turn with the quay.
        self.b.box(self.p(*c), s, mat, math.atan2(self.a.y, self.a.x))

    def beam(self, p, q, wide, mat, n=4):
        self.b.tube(self.p(*p), self.p(*q), wide * 0.7, wide * 0.7, mat, n, False)


def crane(b, e, n, along, out, up):
    """A quay crane: a portal on rails, an A-frame, and a boom that lies out or stands up."""
    k = Place(b, e, n, along, out)
    for a in (-9, 9):
        for o in (-15, 15):
            k.box((a, o, 1.2), (7, 2.2, 2.4), 'crane')
            k.beam((a, o, 2), (a, o, 43), 1.9, 'crane')
        k.beam((a, -15, 15), (a, 15, 15), 1.6, 'crane')
        k.beam((a, -15, 15), (a, 15, 42), 1.0, 'crane')
        k.beam((a, -15, 43), (a, 15, 43), 1.9, 'crane')
        k.beam((a, 12, 43), (a * 0.4, 10, 71), 1.4, 'crane')
        k.beam((a * 0.4, 10, 71), (a, -15, 43), 0.8, 'crane')
    for o in (-15, 15):
        k.beam((-9, o, 15), (9, o, 15), 1.3, 'crane')
        k.beam((-9, o, 41), (9, o, 41), 1.5, 'crane')
    k.beam((-3.6, 10, 71), (3.6, 10, 71), 1.2, 'crane')
    tip = (15 + 57 * math.cos(math.radians(80)), 45 + 57 * math.sin(math.radians(80))) if up else (72, 45)
    for a in (-3.2, 3.2):
        k.beam((a, -34, 45), (a, 15, 45), 1.7, 'crane')
        k.beam((a, 15, 45), (a, *tip), 1.6, 'crane')
        # Stays run from the peak to the boom.
        for f in (0.5, 0.96):
            k.beam((a, 10, 71), (a, 15 + (tip[0] - 15) * f, 45 + (tip[1] - 45) * f), 0.42, 'crane', 3)
        k.beam((a, 10, 71), (a, -32, 45.5), 0.42, 'crane', 3)
    for f in (0.0, 0.25, 0.5, 0.75, 1.0):
        q = (15 + (tip[0] - 15) * f, 45 + (tip[1] - 45) * f)
        k.beam((-3.2, *q), (3.2, *q), 0.8, 'crane', 3)
    k.box((0, -22, 49), (9, 14, 6), 'box white')
    if not up:
        k.box((0, 38, 42.4), (4, 5, 3), 'box white')
        for a in (-1.4, 1.4):
            k.beam((a, 38, 41), (a, 38, 30), 0.12, 'wire', 3)
        k.box((0, 38, 28.6), (12.2, 2.4, 2.6), R.choice(list(BOXES)))


def stack(k, a0, a1, o, wide, tiers, z0=0.0, gaps=True):
    """Containers in one block, 40 ft long. Each column has its own height."""
    a = a0 + 6.2
    while a < a1 - 6:
        if not gaps or R.random() > 0.07:
            for w in range(wide):
                high = max(0, tiers - (R.choice((0, 0, 0, 1, 1, 2, 3)) if gaps else R.choice((0, 0, 0, 1))))
                for t in range(high):
                    k.box((a, o + (w - wide / 2 + 0.5) * 2.55, z0 + 1.3 + t * 2.6), (12.1, 2.42, 2.56), R.choice(list(BOXES)))
        a += 12.9 if (a - a0) % 78 > 13 else 17


def hull(k, long, wide, high, mat, foot='red hull', bow=0.16):
    """A ship's hull: a pointed bow, a full stern, red below the load line."""
    side = [(-0.5, 0.42), (-0.47, 0.5), (0.5 - bow, 0.5), (0.5 - bow * 0.5, 0.33), (0.5, 0.0)]
    ring = [(x * long, y * wide) for x, y in side] + [(x * long, -y * wide) for x, y in side[-2::-1]]
    row = lambda z, flare=1.0: [k.p(a * (1 + (flare - 1) * max(0, a) / long), o, z) for a, o in ring]
    levels = [(row(-1), row(high * 0.2), foot), (row(high * 0.2), row(high, 1.05), mat)]
    for lo, hi, m in levels:
        for i in range(len(lo)):
            j = (i + 1) % len(lo)
            k.b.face([lo[i], lo[j], hi[j], hi[i]][::-1], m)
    k.b.face(row(high, 1.05)[::-1], 'flat roof')


def container_ship(b, e, n, along, out):
    k = Place(b, e, n, along, out, 0.0)
    hull(k, 294, 32, 18, 'dark hull')
    stack(k, -128, -84, 0, 12, 5, 18.5, False)
    stack(k, -58, 112, 0, 12, 6, 18.5, False)
    k.box((-71, 0, 34), (15, 30, 33), 'white steel')
    for z in (37, 41, 45, 49):
        k.box((-63.2, 0, z), (0.6, 27, 1.3), 'glass')
    k.box((-71, 0, 51.6), (13, 34, 2.4), 'white steel')
    k.box((-88, 0, 44), (7, 7, 18), 'box orange')
    k.beam((-69, 0, 52), (-69, 0, 64), 0.5, 'white steel')


def freighter(b, e, n, turn, long=190, mat='dark hull'):
    """A bulk carrier at anchor: a long low deck with hatches and four cranes."""
    a = math.radians(turn)
    k = Place(b, e, n, (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a)), 0.0)
    hull(k, long, 30, 13, mat)
    k.box((-long * 0.41, 0, 24), (14, 26, 22), 'white steel')
    k.box((-long * 0.41 + 7.2, 0, 32), (0.6, 24, 1.6), 'glass')
    k.box((-long * 0.455, 0, 30), (6, 6, 14), 'box blue')
    for i in range(5):
        a0 = -long * 0.29 + i * long * 0.145
        k.box((a0, 0, 14.2), (long * 0.10, 17, 2.4), 'red hull')
        if i < 4:
            a1 = a0 + long * 0.0725
            k.beam((a1, 0, 13), (a1, 0, 27), 1.5, 'box white')
            k.beam((a1, 0, 26), (a1 + 20, 3, 33), 0.8, 'box white')


def grain(b, silos):
    """Two rows of concrete silos, a gallery on top, a tall head house, belts to the berth."""
    for e, n, r in silos:
        if not (-880 < e < -820):
            continue
        c = site(e, n)
        loft(b, [ring_at(c, r, -2, 12), ring_at(c, r, 34, 12)], 'silo')
    k = Place(b, -851.5, 866, (0, 1), (1, 0))
    k.box((0, 0, 35), (178, 33, 2), 'silo')
    k.box((2, 0, 40), (170, 13, 8), 'crane grey')
    k.box((-96, 0, 31), (26, 30, 66), 'silo')
    k.box((-96, 0, 67), (18, 20, 8), 'crane grey')
    for z in range(8, 60, 9):
        k.box((-96, 15.1, z), (18, 0.4, 1.8), 'glass')
    k.beam((88, 0, 40), (140, -4, 30), 3.4, 'white steel')
    k.box((205, -14, 27), (150, 4.5, 4.5), 'white steel')
    for a in range(140, 281, 28):
        k.box((a, -14, 12), (2, 3.6, 26), 'crane grey')
        k.beam((a, -14, 28), (a, -36, 21), 1.6, 'white steel')


def in_ring(ring, x, y):
    on = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            on = not on
    return on


def the_port():
    port = D.get('port') or {}
    rails = {q['id']: q['ring'] for q in port.get('rails', [])}
    if not rails:
        return
    b = Build('Port cranes', CITY)
    cargo = Build('Port containers', CITY)
    ships = Build('Ships', CITY)
    # Each quay: its two ends, and which cranes hold their boom up.
    for ident, count, up in ((113607396, 7, {0, 2, 3, 6}), (113607394, 6, {1, 2, 4, 5}), (1172622388, 2, {0, 1})):
        ring = rails[ident]
        pairs = sorted(zip(ring, ring[1:] + ring[:1]), key=lambda s: -math.dist(*s))[:2]
        (p, q), mid = max(pairs, key=lambda s: s[0][1] + s[1][1]), [sum(v[i] for v in ring) / 4 for i in (0, 1)]
        long = math.dist(p, q)
        along = ((q[0] - p[0]) / long, (q[1] - p[1]) / long)
        out = (-along[1], along[0])
        if ident == 1172622388:
            out = out if out[0] < 0 else (-out[0], -out[1])
        elif out[1] < 0:
            out = (-out[0], -out[1])
        for i in range(count):
            f = (i + 0.5) / count - 0.5 + R.uniform(-0.03, 0.03)
            crane(b, mid[0] + along[0] * long * f - out[0] * 10, mid[1] + along[1] * long * f - out[1] * 10, along, out, i in up)
        if ident == 113607396:
            container_ship(ships, mid[0] + along[0] * 60 + out[0] * 34, mid[1] + along[1] * 60 + out[1] * 34, along, out)
            # The yard lies behind the cranes, in rows along the quay.
            for row in range(7):
                o = -62 - row * 29
                for block in range(-4, 4):
                    e, n = (mid[i] + along[i] * (block + 0.5) * 84 + out[i] * o for i in (0, 1))
                    # The map's yard is newer than the height data, so part of it is still sea.
                    if in_ring(port['yard'], e, n) and site(e, n)[2] > 0.8:
                        stack(Place(cargo, e, n, along, out), -39, 39, 0, 6, 5)
    for q in port['rails']:
        ring, size = q['ring'], sorted(math.dist(a, c) for a, c in zip(q['ring'], q['ring'][1:] + q['ring'][:1]))
        if q['id'] in (113607396, 113607394, 1172622388) or size[0] < 15:
            continue
        p, r = max(zip(ring, ring[1:] + ring[:1]), key=lambda s: math.dist(*s))
        mid, long = [sum(v[i] for v in ring) / 4 for i in (0, 1)], math.dist(p, r)
        along = ((r[0] - p[0]) / long, (r[1] - p[1]) / long)
        stack(Place(cargo, *mid, along, (-along[1], along[0])), -long / 2, min(long / 2, -long / 2 + 190), 0, 6, 4)
    grain(b, port['silos'])
    # Ships wait on the inlet. Their places are chosen for the picture.
    freighter(ships, -1500, 1905, 96)
    freighter(ships, -2350, 2450, 70, 180, 'blue hull')
    freighter(ships, -905, 1225, 2, 185, 'blue hull')
    b.done()
    cargo.done()
    ships.done()


def taken(e, n, s):
    """True when a landmark stands in place of this map building."""
    if -880 < e < -820 and 760 < n < 960 and s['h'] > 20:
        return True
    if math.hypot(e + 3278.5, n - 846) < 13 and (s['h'] > 110 or 'lift' in s):
        return True
    if math.hypot(e + 3685, n - 528) < 9 and s['h'] > 100:
        return True
    x, y = e + 3199, n - 1291
    along, over = x * 0.873 + y * 0.487, x * -0.487 + y * 0.873
    if -66 < along < 108 and abs(over) < 44 and s['h'] > 21:
        return True
    return math.hypot(e + 3263, n + 42) < 88 or (math.hypot(e + 2675, n + 415) < 9)


stadium = max((s for s in D['city'] if math.hypot(sum(p[0] for p in s['ring']) / len(s['ring']) + 3263, sum(p[1] for p in s['ring']) / len(s['ring']) + 42) < 30), key=lambda s: max(p[0] for p in s['ring']) - min(p[0] for p in s['ring']), default=None)
harbour_centre()
canada_place()
if stadium:
    bc_place(stadium['ring'])
science_world()
scotia = next((s for s in D['city'] if s['h'] == 138 and math.hypot(sum(p[0] for p in s['ring']) / len(s['ring']) + 3685, sum(p[1] for p in s['ring']) / len(s['ring']) - 527) < 9), None)
if scotia:
    scotia_tower([tuple(p) for p in scotia['ring']])
the_port()

for s in D['city']:
    ring, h = s['ring'], s['h']
    if not s['known'] and h < 12:
        # The map has no height here. A spread keeps the roofs from one flat line.
        h *= R.uniform(0.82, 1.35)
    cx, cy = (sum(p[k] for p in ring) / len(ring) for k in (0, 1))
    if taken(cx, cy, s):
        continue
    ex, ey = warp(cx, cy)
    base = s['base'] * (1 + 0.35 * smooth(5200, 7600, math.hypot(cx, cy)) if COMPOSED else 1)
    # The parts of one tower share its colour.
    own = random.Random(s['tower']) if 'tower' in s else R
    # One factor for all three channels. Three would turn concrete lilac and mint.
    dim = own.uniform(0.6, 1.1)
    col = tuple(c * dim * own.uniform(0.96, 1.04) for c in own.choice(TONES))
    wear = skin(s, cx, own)
    if wear == 'old brick':
        col = tuple(c * own.uniform(0.7, 1.1) for c in own.choice(BRICKS))
    if 'tier' in s:
        wear, col = first.setdefault(s['tier'], (wear, col))
    if 'box' in s:
        # A house: four walls, two gables, two slopes with eaves.
        x, y, w, d, turn = s['box']
        x, y = x + ex - cx, y + ey - cy
        if d > w:
            w, d, turn = d, w, turn + math.pi / 2
        dim = R.uniform(0.75, 1.15)
        col = tuple(c * dim for c in R.choice(WALLS + STUCCO)[1])
        co, si, up, roof = math.cos(turn), math.sin(turn), s.get('up') or d * R.uniform(0.22, 0.44), ROOF_OF[R.choice(ROOFS)]
        q = lambda a, b, z: (x + a * co - b * si, y + a * si + b * co, z)
        lo, top, a, b = base - 3, base + h, w / 2, d / 2
        for k in (-1, 1):
            put([q(-k * a, k * -b, lo), q(k * a, k * -b, lo), q(k * a, k * -b, top), q(-k * a, k * -b, top)], 0, [(0, -3), (w, -3), (w, h), (0, h)], col)
            put([q(k * a, -k * b, lo), q(k * a, k * b, lo), q(k * a, k * b, top), q(k * a, 0, top + up), q(k * a, -k * b, top)], 0, [(0, -3), (d, -3), (d, h), (d / 2, h + up), (0, h)], col)
            e, drop = 0.4, 0.4 * up / b
            put([q(-k * (a + e), -k * (b + e), top - drop), q(k * (a + e), -k * (b + e), top - drop), q(k * (a + e), 0, top + up), q(-k * (a + e), 0, top + up)], roof, [(0, 0), (w, 0), (w, b * 1.3), (0, b * 1.3)], col)
        continue
    ring = [(p[0] + ex - cx, p[1] + ey - cy) for p in ring]
    lo, top, face = base + s['lift'] if 'lift' in s else base - 6, base + h, len(ROOF_OF) + 1 + SKINS.index(wear) if wear in SKINS else 0
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) < 0:
        ring = ring[::-1]
    run = 0
    # The tower's own chance picks its bands, so trees and grass keep their places.
    pick = random.Random(s.get('tower') or s.get('tier', round(cx * 7 + cy)))
    trait = {'plan': pick.randrange(5), 'end': pick.uniform(1.8, 3.2), 'shaft': pick.uniform(3.0, 5.4)}
    pale = tuple(c * pick.uniform(0.9, 1.05) for c in pick.choice(PALE))
    if wear in ('punched', 'office') and pick.random() < 0.27:
        wear = 'ribbon'
        col = col if max(col) > 0.3 else pale
    if h > 16 and wear in BAY:
        for k, (a, b) in enumerate(zip(ring, ring[1:] + ring[:1])):
            n, at = math.dist(a, b), 0.0
            for kind, wide in bands(n, wear, trait, k, s['d']) if n > 0.5 else [(wear, n)]:
                p, q = ([a[i] + (b[i] - a[i]) * g / max(n, 1e-6) for i in (0, 1)] for g in (at, at + wide))
                # Whole bays fill the band. Each band starts on its own bays, so no two light up alike.
                fit = max(1, round(wide / BAY[kind])) * BAY[kind]
                put([(*p, lo), (*q, lo), (*q, top), (*p, top)], len(ROOF_OF) + 1 + SKINS.index(kind), [(run, lo - base), (run + fit, lo - base), (run + fit, h), (run, h)], pale if kind == 'shaft' and wear in ('condo', 'office') else col)
                at, run = at + wide, run + fit + BAY[kind] * 3 - (run + fit) % (BAY[kind] * 3)
    else:
        for a, b in zip(ring, ring[1:] + ring[:1]):
            n = math.dist(a, b)
            put([(*a, lo), (*b, lo), (*b, top), (*a, top)], face, [(run, lo - base), (run + n, lo - base), (run + n, h), (run, h)], col)
            run += n
    if 'lift' in s:
        put([(*p, lo) for p in ring[::-1]], 2, [tuple(p) for p in ring], col)
    put([(*p, top) for p in ring], 2, [tuple(p) for p in ring], col)
# ---------- the town between here and downtown ----------
# Trees stand along the real streets, and machines stand on the large flat roofs.
# This part has a chance of its own, so no other plant moves.
T = random.Random(1886)
at_ = os.path.join(os.path.dirname(os.path.abspath(SCENE)), 'streets.json')
STREETS = json.load(open(at_)) if os.path.exists(at_) else []
if not STREETS:
    print('NO STREETS: run streets.mjs first, or the town stays bare')


def crown(name, kind, leaves):
    """A street tree from far away: a few large leaves in one round crown, 12 m tall."""
    b, big = Build(name, PLANTS), math.sqrt(7 / leaves)
    for k in range(leaves):
        a, up = 2.4 * k + T.uniform(-0.4, 0.4), 1 - 2 * (k + 0.5) / leaves
        flat = math.sqrt(1 - up * up)
        e = Vector((math.cos(a) * flat, math.sin(a) * flat, up))
        u = e.orthogonal().normalized()
        w, c = e.cross(u), Vector((e.x * 3.2, e.y * 3.2, 7.4 + e.z * 2.9))
        b.face([c + (u * math.cos(1.5708 * i + a) + w * math.sin(1.5708 * i + a)) * T.uniform(2.3, 3.3) * big for i in range(4)], kind[k % len(kind)])
    ob = b.done()
    PLANTS.objects.unlink(ob)
    return ob.data


def along_streets(gap, spread):
    """Points along both sides of each street: x, y, the side and the street."""
    for q in STREETS:
        left = T.uniform(0, gap)
        for (x0, y0), (x1, y1) in zip(q['line'], q['line'][1:]):
            n = math.dist((x0, y0), (x1, y1))
            while left < n:
                f = left / n
                for s in (-1, 1):
                    yield x0 + (x1 - x0) * f - (y1 - y0) / n * s * (8.5 if q['main'] else 6.4), y0 + (y1 - y0) * f + (x1 - x0) / n * s * (8.5 if q['main'] else 6.4), s, q
                left += gap + T.uniform(-spread, spread)
            left -= n


def off_map(e, n):
    """True near the alley, on the water side and out of the picture."""
    x, y = e * math.cos(AXIS) - n * math.sin(AXIS), e * math.sin(AXIS) + n * math.cos(AXIS)
    b = (math.degrees(math.atan2(e, n)) - CAM['bearing'] + 540) % 360 - 180
    return abs(x) < 230 and y < 640 or math.hypot(e, n) < 560 or abs(b) > 52 or site(e, n)[2] < 1.5


# Within 950 m a crown has three times the leaves, each smaller.
CROWNS = {n: [crown(f'leaf tree {i} crown {n} far', kind, n) for i, kind in enumerate((('ivy', 'bud'), ('ivy', 'ivy', 'bud'), ('bud', 'ivy', 'bud')))] + [crown(f'blossom tree crown {n} far', ('blossom',), n)] for n in (7, 21)}
planted = 0
for e, n, s, q in along_streets(13, 4):
    if q['bridge'] or math.hypot(e, n) > 3300 or T.random() > (0.42 if q['main'] else 0.8) or off_map(e, n):
        continue
    kind = CROWNS[21 if math.hypot(e, n) < 950 else 7]
    ob = bpy.data.objects.new('Far tree', kind[3] if T.random() < 0.09 else T.choice(kind[:3]))
    k = T.uniform(0.75, 1.45)
    ob.location, ob.rotation_euler.z, ob.scale = site(e, n), T.uniform(0, 6.28), (k,) * 3
    PLANTS.objects.link(ob)
    planted += 1


def roof_units():
    """Fans, ducts and stair houses on the large flat roofs. Each lines up with its building."""
    made = 0
    for q in D['city']:
        ring, h = q['ring'], q['h']
        far = min(math.hypot(*p) for p in ring)
        size = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2
        # A height from chance is not known here, so only sure ones take machines.
        if 'box' in q or not q['known'] or h > 30 or size < 420 or not 560 < far < 3200:
            continue
        a, c = max(zip(ring, ring[1:] + ring[:1]), key=lambda t: math.dist(*t))
        turn, mid = math.atan2(c[1] - a[1], c[0] - a[0]), [sum(p[i] for p in ring) / len(ring) for i in (0, 1)]
        co, si = math.cos(turn), math.sin(turn)
        for _ in range(min(9, 2 + int(size / 420))):
            p = T.choice(ring)
            k = T.uniform(0.0, 0.8)
            x, y = mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k
            w, d, tall = T.choice(((1.3, 1.1, 1.3), (2.2, 1.6, 1.5), (3.4, 1.9, 1.7), (1.0, 3.6, 0.9), (2.7, 3.2, 2.7)))
            foot = [(x + u * co - v_ * si, y + u * si + v_ * co) for u, v_ in ((-w, -d), (w, -d), (w, d), (-w, d))]
            if taken(x, y, q) or not all(in_ring(ring, *t) for t in foot):
                continue
            z, g = q['base'] + h, T.uniform(0.75, 1.2)
            col = tuple(m * g for m in T.choice(((0.42, 0.42, 0.41), (0.30, 0.31, 0.32), (0.50, 0.49, 0.46), (0.36, 0.33, 0.29))))
            for i in range(4):
                b0, b1 = foot[i], foot[(i + 1) % 4]
                put([(*b0, z - 0.1), (*b1, z - 0.1), (*b1, z + tall), (*b0, z + tall)], len(ROOF_OF) + 1 + SKINS.index('shaft'), [(0, 0), (2, 0), (2, 2), (0, 2)], col)
            put([(*t, z + tall) for t in foot], len(ROOF_OF) + 1 + SKINS.index('shaft'), foot, col)
            made += 1
    return made


def far_lights():
    """The town's lamps as points: x, y, z, a kind and a power. The page draws them at night.
    Kinds: 0 white street lamp, 1 orange street lamp, 2 dock floodlight, 3 a house over the water, 4 red beacon."""
    out, L = [], random.Random(2204)
    add = lambda e, n, z, kind, power: out.append([round(e, 1), round(n, 1), round(z, 1), kind, round(power, 2)])
    for q in STREETS:
        left, side = L.uniform(0, 36), L.choice((-1, 1))
        # One street has one sort of lamp. The city changes them street by street.
        kind = 1 if L.random() < 0.4 else 0
        for (x0, y0), (x1, y1) in zip(q['line'], q['line'][1:]):
            n = math.dist((x0, y0), (x1, y1))
            while left < n:
                f, side = left / n, -side
                e, m = x0 + (x1 - x0) * f - (y1 - y0) / n * side * 5, y0 + (y1 - y0) * f + (x1 - x0) / n * side * 5
                if not off_map(e, m) and math.hypot(e, m) > 600:
                    add(*site(e, m)[:2], site(e, m)[2] + (13 if q['main'] else 11), kind, (1.7 if q['main'] else 1.0) * L.uniform(0.7, 1.25))
                left += 36 + L.uniform(-5, 5)
            left -= n
    yard_ = (D.get('port') or {}).get('yard')
    if yard_:
        lo, hi = ([f(p[i] for p in yard_) for i in (0, 1)] for f in (min, max))
        for _ in range(400):
            e, n = L.uniform(lo[0], hi[0]), L.uniform(lo[1], hi[1])
            if in_ring(yard_, e, n) and all(math.dist((e, n), o[:2]) > 90 for o in out if o[3] == 2):
                add(e, n, 27, 2, 7)
    # The lamps stand a little higher than real ones, so the street trees do not hide them all.
    # The North Shore: houses climb the slope to about 330 m, thick by the water and thin above.
    made = 0
    for _ in range(9000):
        b, r = math.radians(CAM['bearing'] + 13 + L.uniform(-34, 52)), L.uniform(5600, 11500)
        e, n = math.sin(b) * r, math.cos(b) * r
        z = ground_z(e * math.cos(AXIS) - n * math.sin(AXIS), e * math.sin(AXIS) + n * math.cos(AXIS))
        if 3 < z < 330 and n > 2600 and L.random() < (1 - z / 340) ** 1.6 * 0.75:
            add(*site(e, n)[:2], site(e, n)[2] + 5, 3 if L.random() < 0.6 else 0, L.uniform(0.5, 1.8))
            made += 1
            if made >= 620:
                break
    # Tall roofs carry a red beacon.
    for q in D['city']:
        if q['h'] > 128 and 'lift' not in q:
            e, n = (sum(p[i] for p in q['ring']) / len(q['ring']) for i in (0, 1))
            if all(math.dist((e, n), o[:2]) > 45 for o in out if o[3] == 4):
                add(*warp(e, n), q['base'] + q['h'] + 4, 4, 1.4)
    print('LIGHTS', {k: sum(o[3] == k for o in out) for k in range(5)})
    return out


scene['lights'] = json.dumps(far_lights())
print('TOWN', planted, 'street trees,', roof_units(), 'machines on roofs')
me = bpy.data.meshes.new('City')
me.from_pydata(v, [], f)
for k in ('facade', *ROOF_OF, *SKINS):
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
        e, n = math.sin(a) * r, math.cos(a) * r
        x, y = e * math.cos(AXIS) - n * math.sin(AXIS), e * math.sin(AXIS) + n * math.cos(AXIS)
        # The arranged ground covers this part, so the map's ground sinks under it.
        z -= 6 * smooth(0, 25, min(228 - abs(x), y + 32, 618 - y))
        if COMPOSED and z > 0:
            z *= 1 + 0.35 * smooth(5200, 7600, r)
        e, n = warp(e, n)
        v.append((e, n, z))
        sea.append(1.0 if wet else 0.0)
f = [(j * cols + i, j * cols + i + 1, (j + 1) * cols + i + 1, (j + 1) * cols + i)[::-1] for j in range(rows - 1) for i in range(cols - 1)]
# The fan starts 4 m out; a last ring of faces closes it under the eye.
v.append((0, 0, lane_z(0) - 6))
sea.append(0.0)
f += [(len(v) - 1, i + 1, i) for i in range(cols - 1)]
me = bpy.data.meshes.new('Land')
me.from_pydata(v, [], f)
me.materials.append(M['ground'])
me.polygons.foreach_set('use_smooth', [True] * len(f))
me.attributes.new('sea', 'FLOAT', 'POINT').data.foreach_set('value', sea)
LAND.objects.link(bpy.data.objects.new('Land', me))

near = Build('Arranged ground', LAND, FRAME)
# Shared corners keep the shading smooth.
near.v = [(x, y, yard(x, y) - (0.12 if abs(x) < 3.4 else 0)) for y in gy for x in gx]
w = len(gx)
near.f = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(gy) - 1) for i in range(w - 1)]
near.m, near.uv = [near.slot('ground')] * len(near.f), [(0, 0)] * (4 * len(near.f))
near.done(True)


# ---------- plants ----------
# Each sort has four shapes, from near to far, as the engine will need.
FULL, MID, LOW, DOT = 0, 1, 2, 3


def card(b, c, k, mat, sides=5):
    """A ragged leaf or petal. An even square would read as confetti."""
    e = Vector([R.gauss(0, 1) for _ in range(3)]).normalized()
    u = e.orthogonal().normalized()
    w, a = e.cross(u), R.uniform(0, 6.283)
    b.face([c + (u * math.cos(a + 6.283 * i / sides) + w * math.sin(a + 6.283 * i / sides)) * k * R.uniform(0.75, 1.35) for i in range(sides)], mat)


def tree(name, kind, level):
    b, spare = Build(name, PLANTS), Build('Spare petals', PLANTS)

    def twig(p, d, r, n, long):
        q = p + d * long
        b.tube(p, q, r, r * 0.68, 'bark', (7, 5, 4)[level] if r > 0.03 else 3, False)
        if n == 0:
            # Past the near trees five larger cards stand for eight. The rest are still drawn from R, so no tree moves.
            thin, fine = kind == 'blossom' and level == MID, kind == 'blossom' and level == FULL
            for i in range(({'blossom': 44, 'bud': 14}, {'blossom': 8, 'bud': 3})[level][kind]):
                card(spare if thin and i > 4 else b, q + Vector([R.gauss(0, 0.28) for _ in range(3)]), R.uniform(0.05, 0.10) * (0.46, 1.9 if thin else 1.5)[level], kind, 4 if fine else 5)
                if fine:
                    # The fifth corner is drawn and dropped.
                    R.random()
            return
        for _ in range(R.choice((2, 3, 3))):
            e = (d + Vector([R.uniform(-0.75, 0.75), R.uniform(-0.75, 0.75), R.uniform(-0.15, 0.55)])).normalized()
            twig(q, e, r * 0.64, n - 1, long * R.uniform(0.68, 0.88))
    if kind == 'needle':
        h = 13
        b.tube((0, 0, 0), (0, 0, h), 0.22, 0.03, 'bark', 6, False)
        for k in range((3000, 900, 170, 46)[level]):
            t = R.random() ** 0.8
            z, reach, a, big = 1.2 + t * (h - 1.1), (1 - t) ** 0.85 * 3.4 + 0.12, R.uniform(0, 6.283), (1, 1.6, 2.9, 5.0)[level]
            rr = reach * R.uniform(0.25, 1)
            c, o = Vector((math.cos(a) * rr, math.sin(a) * rr, z - rr * 0.28)), Vector((math.cos(a), math.sin(a), -0.35)) * R.uniform(0.4, 0.75) * min(big, 1.8)
            s = Vector((-math.sin(a), math.cos(a), R.uniform(-0.3, 0.3))) * R.uniform(0.14, 0.3) * big
            b.face([c - o * 0.4 - s, c + o, c - o * 0.4 + s], 'needle')
    elif level >= LOW:
        b.tube((0, 0, -0.3), (0, 0, 2.6), 0.17, 0.1, 'bark', 5 if level == LOW else 3, False)
        for _ in range({'blossom': 120, 'bud': 70}[kind] // (1 if level == LOW else 4)):
            a, r = R.uniform(0, 6.283), 2.9 * math.sqrt(R.random())
            card(b, Vector((math.cos(a) * r, math.sin(a) * r, 4.6 + R.uniform(-1, 1) * 1.9 * math.sqrt(max(0.05, 1 - (r / 3) ** 2)))), R.uniform(0.28, 0.5) * (1 if level == LOW else 1.9), kind)
    else:
        n = {'blossom': 6, 'bud': 5}[kind] - level
        twig(Vector((0, 0, -0.3)), Vector((0.04, 0.02, 1)).normalized(), 0.17, n, 1.75 if level == FULL else 2.0)
    ob = b.done()
    PLANTS.objects.unlink(ob)
    return ob.data


SORTS = {(k, g): [tree(f'{k} tree {i} {"near middle far distant".split()[g]}', k, g) for i in range(2)] for k in ('blossom', 'bud', 'needle') for g in (FULL, MID, LOW, DOT)}


def plant(kind, p, scale, parent=None):
    d = math.hypot(p[0], p[1])
    ob = bpy.data.objects.new(f'{kind} tree', R.choice(SORTS[kind, FULL if d < 32 else MID if d < 190 else LOW if d < 520 else DOT]))
    ob.location, ob.rotation_euler.z, ob.scale = p, R.uniform(0, 6.28), (scale,) * 3
    ob.parent = parent
    PLANTS.objects.link(ob)


for x, y, z, a, s in D['trees']:
    x, y = warp(x, y)
    plant('needle' if a < 0.16 else 'blossom' if a > 0.84 else 'bud', (x, y, z - 0.2), (0.55 if a < 0.16 else 0.75) + s * 0.6)
# Cherry trees line the next streets. Yards hold one tree in two.
for x0 in (34.2, 43.8, 102.2, 111.8):
    for s in (-1, 1):
        y = 8.0 + R.uniform(0, 5)
        while y < 560:
            if not street(y, 9) and R.random() < 0.8:
                plant('blossom' if x0 < 50 or R.random() < 0.3 else 'bud', (s * x0, y, yard(s * x0, y) - 0.05), R.uniform(0.75, 1.05), FRAME)
            y += R.uniform(9, 13)
for s in (-1, 1):
    y = 37.2
    while y < 420:
        if not street(y, 10) and R.random() < 0.55:
            x = s * R.uniform(11.6, 12.4)
            kind = R.choice(('blossom', 'bud', 'bud', 'bud', 'needle'))
            plant(kind, (x, y, yard(x, y) - 0.05), R.uniform(0.5, 0.7) if kind == 'needle' else R.uniform(0.6, 0.8), FRAME)
        y += 10.06

# Three trees are placed for the picture, each between two lots.
for kind, x, y, k in (('blossom', 14.4, 20.6, 0.86), ('blossom', -12.2, 47.0, 0.95), ('blossom', 12.2, 67.2, 0.85)):
    plant(kind, (x, y, yard(x, y) - 0.05), k, FRAME)

# Broad leaves for the yards and the alley. These trees draw from their own chance, so the older ones stay.
KEPT, R = R, random.Random(41)


def broadleaf(name, leaves, big):
    """A small yard tree in fresh leaf. Gives its shape and its height."""
    b = Build(name, PLANTS)

    def limb(p, d, r, n, long):
        q = p + d * long
        b.tube(p, q, r, r * 0.66, 'bark', 6 if r > 0.05 else 3, False)
        if n == 0:
            for i in range(leaves):
                card(b, q + Vector([R.gauss(0, 0.34) for _ in range(3)]), R.uniform(0.6, 1.1) * big, 'bud' if i % 4 == 0 else 'ivy', 4)
            return
        for k in range(3):
            a = 2.1 * k + R.uniform(-0.5, 0.5)
            limb(q, (d + Vector((math.cos(a) * 0.72, math.sin(a) * 0.72, R.uniform(-0.1, 0.3)))).normalized(), r * 0.62, n - 1, long * R.uniform(0.66, 0.86))
    limb(Vector((0, 0, -0.3)), Vector((R.uniform(-0.08, 0.08), 0.03, 1)).normalized(), 0.13, 3, 1.75)
    tall, ob = max(v[2] for v in b.v), b.done()
    PLANTS.objects.unlink(ob)
    return ob.data, tall


BROAD = [[broadleaf(f'yard tree {i} {word}', n, big) for i in range(2)] for word, n, big in (('near', 80, 0.055), ('middle far', 34, 0.085), ('far', 9, 0.17))]
grown = [tuple((FRAME.matrix_world.inverted() @ o.matrix_world).translation[:2]) if o.parent is None else tuple(o.location[:2]) for o in PLANTS.objects if ' tree' in o.name]
EYE = lane_z(0) + 0.1 + CAM['eye']


def grow(x, y, want, least=0.42):
    """Plants a yard tree. On the right its top stays under the skyline."""
    if street(y, 9) or any(math.dist((x, y), g) < 3.2 for g in grown):
        return
    d, z = math.hypot(x, y), yard(x, y) - 0.05
    shape, tall = R.choice(BROAD[0 if d < 26 else 1 if d < 75 else 2])
    size = min(want, (EYE - 0.012 * d - z) / tall) if x > 0 else want
    if size < least:
        return
    ob = bpy.data.objects.new('Yard tree', shape)
    ob.location, ob.rotation_euler.z, ob.scale, ob.parent = (x, y, z), R.uniform(0, 6.28), (size,) * 3, FRAME
    PLANTS.objects.link(ob)
    grown.append((x, y))


for s in (-1, 1):
    mine = [q for q in fronts if q[0] == s]
    for (_, _, a), (_, b, _) in zip(mine, mine[1:]):
        # In a wide gap the crown stands over the garage roofs. In a narrow one it stands behind the garages.
        if 2.6 < b - a < 9 and R.random() < 0.85:
            grow(s * R.uniform(5.4, 6.4), (a + b) / 2, R.uniform(0.95, 1.15), 0.85)
        elif R.random() < 0.6:
            grow(s * R.uniform(11.8, 12.9), (a + b) / 2, R.uniform(0.75, 1.0))
    # One between two houses, one at the street side.
    y = (-8.0 if s < 0 else 12.0) + 5.03
    while y < 300:
        if R.random() < 0.55:
            grow(s * R.uniform(13.2, 15.6), y + R.uniform(-1, 1), R.uniform(0.85, 1.2))
        if R.random() < 0.5:
            grow(s * R.uniform(31.4, 32.8), y + R.uniform(-2, 2), R.uniform(0.9, 1.3))
        y += 10.06
print('YARD TREES', sum(o.name.startswith('Yard tree') for o in PLANTS.objects))
R = KEPT

# Shrubs by the houses, and vegetable beds in the yards.
bush = []
for i in range(3):
    b = Build(f'Shrub {i}', PLANTS)
    for _ in range(240):
        e = Vector([R.gauss(0, 1) for _ in range(3)]).normalized()
        e.z = abs(e.z)
        card(b, Vector((e.x * 0.6, e.y * 0.6, e.z * 0.75)) * R.uniform(0.7, 1.02), R.uniform(0.05, 0.095), 'ivy')
    ob = b.done()
    PLANTS.objects.unlink(ob)
    bush.append(ob.data)
beds = Build('Garden beds', PLANTS, FRAME)
for s in (-1, 1):
    y = 7.0 if s < 0 else 12.0
    while y < 180:
        if not street(y, 11):
            for _ in range(R.choice((1, 2, 3))):
                x, g = s * R.uniform(11.3, 13.2), y + R.uniform(-4.4, 4.4)
                ob = bpy.data.objects.new('Shrub', R.choice(bush))
                ob.location, ob.rotation_euler.z, ob.scale = (x, g, yard(x, g) - 0.05), R.uniform(0, 6.28), (R.uniform(0.7, 1.5), R.uniform(0.7, 1.5), R.uniform(0.7, 1.4))
                ob.parent = FRAME
                PLANTS.objects.link(ob)
            if R.random() < 0.4:
                x = s * 13.3
                z = min(yard(x, y - 2), yard(x, y + 2))
                beds.box((x, y, z + 0.15), (1.2, 2.6, 0.5), 'deck')
                beds.box((x, y, z + 0.4), (1.08, 2.48, 0.04), 'soil')
        y += 10.06
beds.done()

# Lighter copies of each tuft, for grass further off: name to shapes.
THIN = {}


def tuft(name, blades, low, high, spread, lean):
    b = Build(name, PLANTS)
    for _ in range(blades):
        a, r, h = R.uniform(0, 6.283), abs(R.gauss(0, spread)), R.uniform(low, high)
        c, o = Vector((math.cos(a) * r, math.sin(a) * r, 0)), Vector((math.cos(a + R.gauss(0, 0.6)), math.sin(a + R.gauss(0, 0.6)), 0)) * h * R.uniform(0.1, lean)
        s = Vector((-math.sin(a), math.cos(a), 0)) * (0.0035 + h * 0.016)
        b.face([c - s, c + s, c + o * 0.5 + s * 0.7 + Vector((0, 0, h * 0.7)), c + o + Vector((0, 0, h))], 'grass')
    ob = b.done()
    PLANTS.objects.unlink(ob)
    THIN[name] = []
    # One wide blade stands for two and keeps the bend, so the lawn stays full.
    # Far off, one triangle holds it.
    for word, wide, bent in (('plain', 0.9, True), ('sparse', 1.7, False)):
        c = Build(f'{name} {word}', PLANTS)
        for i in range(0, len(b.v), 8):
            p, q, bend, tip = (Vector(v) for v in b.v[i:i + 4])
            o = (q - p) * wide / 2
            c.face([p - o, q + o, *([bend + o * 0.7] if bent else []), tip], 'grass')
        c = c.done()
        PLANTS.objects.unlink(c)
        THIN[name].append(c.data)
    return ob.data


SHORT = [tuft(f'Short grass {i}', 11, 0.03, 0.095, 0.085, 0.9) for i in range(4)]
TALL = [tuft(f'Tall grass {i}', 16, 0.10, 0.34, 0.055, 0.75) for i in range(4)]


def sow(shapes, x, y, scale, z=None):
    shape, d = R.choice(shapes), math.hypot(x - CAM['side'], y)
    if shape.name in THIN and d > 8:
        shape = THIN[shape.name][0 if d < 11.5 or 'Tall' in shape.name else 1]
    if x > LANE / 2 + 0.45 and x < 9.6 and BUILT[0] < y < BUILT[1]:
        return
    ob = bpy.data.objects.new('Tuft', shape)
    ob.location, ob.rotation_euler.z, ob.scale = (x, y, yard(x, y) if z is None else z), R.uniform(0, 6.28), (scale,) * 3
    ob.parent = FRAME
    PLANTS.objects.link(ob)


def on_track(x, y):
    return any(abs(abs(y - c) - 0.8) < 0.33 for c in PADS)


# The pads: short grass, thick near the eye. Wheel tracks and worn earth stay thin.
bald = lambda x, y: math.sin(x * 1.7 + y * 0.6) + math.sin(y * 1.1 - x * 0.5) + math.sin(x * 0.7 + y * 2.3) * 0.6
for _ in range(15000):
    y, x = 3.0 + 23.5 * R.random() ** 1.35, R.uniform(3.25, 9.1)
    if on_track(x, y) and R.random() < 0.93 or bald(x, y) > 1.25 and R.random() < 0.8:
        continue
    sow(SHORT, x, y, R.uniform(0.7, 1.35))
# Tall clumps stand where no mower and no wheel goes.
for _ in range(620):
    y = 1.0 + 26 * R.random()
    sow(TALL, 9.1 - abs(R.gauss(0, 0.16)), y, R.uniform(0.6, 1.25))
for c in PADS:
    for _ in range(26):
        sow(TALL, R.uniform(4.2, 8.8), c + R.gauss(0, 0.2), R.uniform(0.35, 0.7))
for _ in range(2300):
    y, s = -4 + 100 * R.random() ** 1.8, R.choice((-1, 1))
    if not street(y, 6) and not (s > 0 and y < 26 and on_track(3.3, y)):
        x = s * (3.24 + abs(R.gauss(0, 0.13)))
        sow(R.choice((SHORT, TALL)), x, y, R.uniform(0.45, 0.95), yard(x, y) + 0.03)
# Weeds find the cracks near the edges of the asphalt.
for _ in range(90):
    y, x = 3 + 45 * R.random() ** 1.5, R.choice((-1, 1)) * R.uniform(2.3, 3.2)
    if not street(y, 6):
        sow(SHORT, x, y, R.uniform(0.35, 0.7), lift(x, y) - 0.004)

flower = Build('Dandelion head', PLANTS)
flower.tube((0, 0, 0), (0.006, 0, 0.115), 0.0025, 0.002, 'grass', 3, False)
flower.tube((0.006, 0, 0.11), (0.006, 0, 0.122), 0.008, 0.021, 'dandelion', 9)
flower = flower.done()
PLANTS.objects.unlink(flower)
for _ in range(210):
    a, y0, x0 = R.uniform(0, 6.283), R.choice((4.6, 7.4, 9.8, 14.6, 17.0, 19.2, 24.0)), R.uniform(4.0, 8.6)
    x, y = x0 + math.cos(a) * abs(R.gauss(0, 0.8)), y0 + math.sin(a) * abs(R.gauss(0, 0.9))
    if 3.4 < x < 9.0 and not on_track(x, y):
        sow([flower.data], x, y, R.uniform(0.6, 1.1))

# Fallen petals: thick under the tree and along the fence, thin on the asphalt.
fallen = []
for i in range(4):
    b = Build(f'Petals {i}', PLANTS)
    for _ in range(26):
        x, y, a, k = R.gauss(0, 0.33), R.gauss(0, 0.33), R.uniform(0, 6.283), R.uniform(0.009, 0.016)
        b.face([(x + math.cos(a + 1.5708 * q) * k * (1.25 if q % 2 else 0.8), y + math.sin(a + 1.5708 * q) * k * (1.25 if q % 2 else 0.8), R.uniform(0.001, 0.008)) for q in range(4)], 'petal')
    ob = b.done()
    PLANTS.objects.unlink(ob)
    fallen.append(ob.data)
# The ones on the asphalt go by another name, so the page can hide them.
strewn = []
for me in fallen:
    me = me.copy()
    me.name = me.name.replace('Petals', 'Lane petals')
    strewn.append(me)
for _ in range(330):
    x, y = 8.7 - abs(R.gauss(0, 2.6)), 17.0 + R.gauss(0, 5.0)
    if x > 3.4 and 2 < y < 27:
        sow(fallen, x, y, R.uniform(0.7, 1.3), yard(x, y) + 0.03)
for _ in range(120):
    x, y = R.uniform(0.5, 3.2) if R.random() < 0.7 else R.uniform(-3, 0.5), 15 + R.gauss(0, 6)
    if y > 3:
        sow(strewn, x, y, R.uniform(0.7, 1.4), lift(x, y))

# ---------- places ----------
# The page puts a shared model on each empty.
# On an empty, x runs ahead and z runs up.
def tarmac(x, y):
    """The top of the alley's asphalt. Its middle is low."""
    return lane_at(x, y) + 0.101 - 0.07 * (1 - abs(x) / 3.35)


def place(name, x, y, way, half, axle, ground=yard):
    """Stands a car at x, y, its four wheels on the ground.

    way is its turn from straight across the alley.
    """
    ahead, side = Vector((math.cos(way), math.sin(way), 0)), Vector((-math.sin(way), math.cos(way), 0))
    foot = {(i, j): Vector((x, y, 0)) + ahead * i * axle + side * j * half for i in (-1, 1) for j in (-1, 1)}
    for p in foot.values():
        p.z = ground(p.x, p.y) + (0.02 if ground is yard else 0)
    f = (foot[1, 1] + foot[1, -1] - foot[-1, 1] - foot[-1, -1]).normalized()
    s = (foot[1, 1] + foot[-1, 1] - foot[1, -1] - foot[-1, -1]).normalized()
    up = f.cross(s).normalized()
    ob = bpy.data.objects.new(f'Place {name}', None)
    m = Matrix((f, up.cross(f), up)).transposed().to_4x4()
    m.translation = sum(foot.values(), Vector()) / 4
    ob.parent, ob.matrix_local = FRAME, m
    ALLEY.objects.link(ob)


def lamp(name, p):
    """Marks a lamp that gives light on the page."""
    ob = bpy.data.objects.new(f'Place lamp {name}', None)
    ob.parent, ob.location = FRAME, p
    ALLEY.objects.link(ob)


# Each lamp costs a little in every frame, so only the near ones give light.
for n, p in enumerate(STREET[:2]):
    lamp(f'street {n}', p)
for n, p in enumerate(CORNER):
    lamp(f'corner {n}', p)
for n, p in enumerate(kit.LAMPS):
    lamp(f'door {n}', p)

# Nose to the fence, a little crooked, as people leave it.
place('pickup', *PICKUP[:2], math.radians(PICKUP[2]), 0.81, 1.65)
# The free spots for the compact sedan. The page picks one for each visit.
# Each row: x, y, then its turn from the line of the alley, in degrees.
SPOTS = ((2.2, 11.5, 1.5), (-2.35, 10.5, -1), (2.3, 26.5, -1), (-2.35, 28.2, 2), (1.85, 37.6, 1), (-2.2, 38.4, -1.5), (2.3, 49.5, 2), (-2.35, 50.0, 1))
for n, (x, y, turn) in enumerate(SPOTS):
    assert all(abs(k - y) > 2.45 or px - x > 1.1 for k in stands), f'Spot {n} hits a pole.'
    place(f'compact {n}', x, y, math.radians(90 + turn), 0.7375, 1.31, tarmac)
# The last spot is the free pad on the lawn.
place(f'compact {len(SPOTS)}', 5.9, 12.0, math.radians(3), 0.7375, 1.31)

# Cars at the curb of the cross streets, and two on the open lots.
# Each row: x, y, and the turn from the line of the street, in degrees.
tar_ = lambda x, y: yard(x, y) + 0.05
CURB = [(12.4, 189.45, 179), (18.2, 189.4, 180.5), (-18.8, 189.4, 181), (-9.6, 178.6, -1),
        (6.4, 189.4, 180), (-7.2, 189.5, 180.5), (-12.9, 189.4, 180), (9.4, 178.6, 0), (6.2, 252.2, 180), (-6.6, 252.2, 180)]
for n, (x, y, turn) in enumerate(CURB):
    place(f'parked {n}', x, y, math.radians(turn), 0.8, 1.4, tar_)
place(f'parked {len(CURB)}', 6.3, 59.9, math.radians(178), 0.8, 1.4)
place(f'parked {len(CURB) + 1}', -6.2, 70.1, math.radians(3), 0.8, 1.4)

# Traffic keeps right. The lane nearer to the eye goes to +x, the other one to -x.
# Each lane holds the road's height at even steps.
STEP, REACH = 2, 48
streets, base = [], Matrix.Rotation(-AXIS, 4, 'Z')
for c in D['crossings']:
    off = 2.0 if c == 184 else 1.35
    lanes = []
    for y in (c - off, c + off):
        pts = [base @ Vector((x, y, yard(x, y) + 0.05)) for x in range(-REACH, REACH + 1, STEP)]
        lanes.append([[round(p.x, 3), round(p.z, 3), round(-p.y, 3)] for p in (pts if y < c else pts[::-1])])
    streets.append({'far': c, 'drive': c == 184, 'step': STEP, 'lanes': lanes})
scene['streets'] = json.dumps(streets)
scene['lane'] = json.dumps({'ahead': [round(math.sin(AXIS), 6), round(math.cos(AXIS), 6)], 'z': [round(lane_z(y), 3) for y in range(41)]})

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
# What the engine will draw: triangles, and one call for each shape and material.
drawn, calls = {}, set()
for c in scene.collection.children:
    for ob in c.objects:
        if ob.type == 'MESH':
            drawn[c.name] = drawn.get(c.name, 0) + sum(len(q.vertices) - 2 for q in ob.data.polygons)
            calls.update((ob.data.name, m.name) for m in ob.data.materials)
print('BUDGET', {k: f'{v // 1000}k' for k, v in drawn.items()}, 'total', f'{sum(drawn.values()) // 1000}k triangles,', len(calls), 'draw calls')
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print('OBJECTS', len(bpy.data.objects), 'SKY', sky.sky_type)
bpy.ops.render.render(write_still=True)
