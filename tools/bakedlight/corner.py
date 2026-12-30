"""The Shader bench's Stair corner: a small example of a whole bake, with no other file.

Blender --factory-startup -b -P tools/bakedlight/corner.py -- shaderbench/corner.bin.gz [samples]
"""
import math
from pathlib import Path
import random
import sys

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit import bake, lamp, mesh, paint, panel, start, world, write_pack  # noqa: E402

out, *rest = sys.argv[sys.argv.index('--') + 1:]
start(int(rest[0]) if rest else 512)
rng = random.Random(5)

# The surface numbers. The card gives each one its colour.
BRICK, MORTAR, STONE, IRON, FRAME, WOOD, GROUND = range(7)
verts, faces, kinds = [], [], []


def sheet(a, u, v, step, kind):
    """A flat sheet from a corner and two edges. A point each step holds the light."""
    a, u, v = Vector(a), Vector(u), Vector(v)
    n, m = max(1, math.ceil(u.length / step)), max(1, math.ceil(v.length / step))
    at = len(verts)
    verts.extend(world(a + u * (i / n) + v * (j / m)) for j in range(m + 1) for i in range(n + 1))
    for j in range(m):
        for i in range(n):
            k = at + j * (n + 1) + i
            faces.append((k, k + 1, k + n + 2, k + n + 1))
            kinds.append(kind)


def box(lo, hi, step, kind, back=False):
    (x, y, z), (X, Y, Z) = lo, hi
    w, h, d = (X - x, 0, 0), (0, Y - y, 0), (0, 0, Z - z)
    sheet((x, y, Z), w, h, step, kind)
    sheet((X, y, Z), (0, 0, z - Z), h, step, kind)
    sheet((x, y, z), d, h, step, kind)
    sheet((x, Y, Z), w, (0, 0, z - Z), step, kind)
    if back:
        sheet((x, y, z), w, d, step, kind)


def tube(a, b, r, step, kind, sides=8):
    a, b = Vector(a), Vector(b)
    way = (b - a).normalized()
    p = way.orthogonal().normalized()
    q = way.cross(p)
    n, at = max(1, math.ceil((b - a).length / step)), len(verts)
    verts.extend(world(a + (b - a) * (i / n) + (p * math.cos(k * math.tau / sides) + q * math.sin(k * math.tau / sides)) * r) for i in range(n + 1) for k in range(sides))
    for i in range(n):
        for k in range(sides):
            j = (k + 1) % sides
            faces.append((at + i * sides + k, at + i * sides + j, at + (i + 1) * sides + j, at + (i + 1) * sides + k))
            kinds.append(kind)


# The wall: real bricks, 12 mm proud of their mortar, round a window and a door.
# The mortar lies in the joints only: a point under a brick would be black and darken the joint.
LONG, COURSE, GAP = .215, .075, .01
LEFT, RIGHT, HIGH = -2.2, 2.0, COURSE * 37
HOLES = [(-1.62, -.42, COURSE * 13, COURSE * 29), (.32, 1.28, 0, COURSE * 35)]
for row in range(37):
    y, Y = row * COURSE, (row + 1) * COURSE
    open_ = sorted((l, r) for l, r, lo, hi in HOLES if lo < Y - .01 and hi > y + .01)
    ends = [LEFT, *(v for h in open_ for v in h), RIGHT]
    for a, b in zip(ends[::2], ends[1::2]):
        for foot in (y, Y - GAP / 2):
            sheet((a, foot, 0), (b - a, 0, 0), (0, GAP / 2, 0), .055, MORTAR)
        x = LEFT - (LONG + GAP) * (.5 if row % 2 else 0)
        while x < b:
            # A brick at an opening is cut to fit.
            l, r = max(x, a), min(x + LONG, b)
            if r > l:
                box((l, y + GAP / 2, 0), (r, Y - GAP / 2, .012 + rng.uniform(-.002, .002)), .11, BRICK, back=True)
            l, r = max(x + LONG, a), min(x + LONG + GAP, b)
            if r > l:
                sheet((l, y + GAP / 2, 0), (r - l, 0, 0), (0, COURSE - GAP, 0), .035, MORTAR)
            x += LONG + GAP

# The window: a stone sill, a frame and a cross bar.
l, r, lo, hi = HOLES[0]
box((l - .07, lo - .09, -.1), (r + .07, lo, .07), .05, STONE, back=True)
for a, b in (((l, lo, -.09), (l + .05, hi, -.03)), ((r - .05, lo, -.09), (r, hi, -.03)), ((l, lo, -.09), (r, lo + .05, -.03)), ((l, hi - .05, -.09), (r, hi, -.03)),
             (((l + r) / 2 - .02, lo, -.09), ((l + r) / 2 + .02, hi, -.035)), ((l, 1.7, -.09), (r, 1.74, -.035))):
    box(a, b, .05, FRAME, back=True)
for a, u, v in (((l, lo, 0), (0, 0, -.1), (0, hi - lo, 0)), ((r, lo, -.1), (0, 0, .1), (0, hi - lo, 0)), ((l, hi, -.1), (r - l, 0, 0), (0, 0, .1))):
    sheet(a, u, v, .05, MORTAR)

# The door, three panels deep, and the steps to it.
l, r, lo, hi = HOLES[1]
sheet((l, .5, -.12), (r - l, 0, 0), (0, hi - .5, 0), .06, WOOD)
for y0, y1 in ((.6, 1.15), (1.25, 1.8), (1.9, 2.5)):
    box((l + .12, y0, -.12), (r - .12, y1, -.095), .05, WOOD, back=True)
for a, u, v in (((l, .5, 0), (0, 0, -.12), (0, hi - .5, 0)), ((r, .5, -.12), (0, 0, .12), (0, hi - .5, 0)), ((l, hi, -.12), (r - l, 0, 0), (0, 0, .12))):
    sheet(a, u, v, .05, MORTAR)
for k in range(4):
    box((.14, 0, 0 if k == 3 else 1.36 - k * .27 - .27), (1.46, .125 * (k + 1), 1.36 - k * .27), .045, STONE)
box((.14, 0, -.12), (1.46, .5, 0), .045, STONE)

# The rail on each side.
for x in (.2, 1.4):
    top, foot = (x, 1.38, .1), (x, 1.0, 1.24)
    tube(top, foot, .021, .05, IRON)
    tube((x, .5, .1), top, .016, .05, IRON)
    tube((x, .125, 1.24), foot, .016, .05, IRON)
    for k in range(1, 9):
        z = .1 + 1.14 * k / 9
        step = min(3, max(0, math.floor((1.36 - z) / .27)))
        tube((x, .125 * (step + 1), z), (x, 1.38 - .38 * k / 9, z), .008, .06, IRON, 6)

sheet((-2.2, 0, 2.6), (4.2, 0, 0), (0, 0, -2.6), .07, GROUND)

surfaces = [paint(*p) for p in (('brick', (.20, .075, .05), .9), ('mortar', (.2, .19, .17), .95), ('stone', (.3, .29, .27), .8), ('iron', (.03, .031, .034), .5),
                                ('frame', (.45, .44, .4), .6), ('wood', (.05, .09, .085), .5), ('ground', (.11, .11, .115), .85))]
corner = mesh('corner', verts, faces, surfaces[0])
for m in surfaces[1:]:
    corner.data.materials.append(m)
corner.data.polygons.foreach_set('material_index', kinds)

# The same lamps stand in shaderbench/bakedbench.js, for its Live lamps side.
l, r, lo, hi = HOLES[0]
groups = {
    'lamp': [lamp((-2.9, 3.6, 2.7), 60, .07, (-.1, .5, .3), .75, .6)],
    'window': [panel([(l, lo, -.095), (r, lo, -.095), (r, hi, -.095), (l, hi, -.095)], 3)],
    'sky': [],
}
light, _ = bake(groups, [(corner, 'CORNER')])
write_pack(out, groups, [(corner, 'CORNER', None)], light)
