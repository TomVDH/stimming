"""Bakes the outlines of the North Shore mountains, as seen from Commercial-Broadway, into src/broadway/ridge.ts.

Run from the repo root: python3 transit/bake/ridge.py
Raw data (local only): eastvan/bake/raw/dem/w124.tif and w123.tif, the Copernicus GLO-30 tiles N49 W124 and N49 W123. Credit: CREDITS.md.
"""
import math
import struct
import zlib

RAW, OUT = 'eastvan/bake/raw/dem/', 'transit/src/broadway/ridge.ts'
LAT, LON, EYE = 49.2624, -123.0688, 40
KN, KE = 111195, 111320 * math.cos(math.radians(49.35))
# The compass headings of the outlines, from the strait to the flat valley in the east, in degrees.
FROM, UPTO, STEP = 285, 453, 0.25
# The outlines stand for these pieces of the way, in km.
EDGES = [6, 9, 12, 15, 18, 22, 27, 34]


class Tile:
    """One tiled, deflated float32 GeoTIFF with the floating-point predictor."""

    def __init__(self, path):
        self.raw = open(path, 'rb').read()
        at, self.tags, self.held = struct.unpack_from('<I', self.raw, 4)[0], {}, {}
        for i in range(struct.unpack_from('<H', self.raw, at)[0]):
            tag, kind, n = struct.unpack_from('<HHI', self.raw, at + 2 + 12 * i)
            form, size = {3: ('H', 2), 4: ('I', 4), 12: ('d', 8)}.get(kind, ('B', 1))
            spot = at + 10 + 12 * i
            self.tags[tag] = struct.unpack_from(f'<{n}{form}', self.raw, struct.unpack_from('<I', self.raw, spot)[0] if n * size > 4 else spot)
        t = self.tags
        assert t[258][0] == 32 and t[259][0] == 8 and t[317][0] == 3 and t[339][0] == 3, 'unexpected layout'
        self.wide, self.high, self.side = t[256][0], t[257][0], t[322][0]
        self.across = -(-self.wide // self.side)

    def part(self, i):
        """The rows of part i. The predictor holds byte differences, plane by plane."""
        if i not in self.held:
            n, row = self.side, 4 * self.side
            data, rows = zlib.decompress(self.raw[self.tags[324][i]:self.tags[324][i] + self.tags[325][i]]), []
            for y in range(n):
                line, run = bytearray(data[y * row:(y + 1) * row]), 0
                for k, v in enumerate(line):
                    run = run + v & 255
                    line[k] = run
                mixed = bytearray(row)
                for k in range(4):
                    mixed[k::4] = line[k * n:(k + 1) * n]
                rows.append(struct.unpack(f'>{n}f', mixed))
            self.held[i] = rows
        return self.held[i]

    def cell(self, x, y):
        x, y = min(max(x, 0), self.wide - 1), min(max(y, 0), self.high - 1)
        return self.part(y // self.side * self.across + x // self.side)[y % self.side][x % self.side]

    def at(self, lat, lon):
        (dx, dy, _), (_, _, _, lon0, lat0, _) = self.tags[33550], self.tags[33922]
        x, y = (lon - lon0) / dx - 0.5, (lat0 - lat) / dy - 0.5
        i, j = math.floor(x), math.floor(y)
        u, v = x - i, y - j
        return (self.cell(i, j) * (1 - u) + self.cell(i + 1, j) * u) * (1 - v) + (self.cell(i, j + 1) * (1 - u) + self.cell(i + 1, j + 1) * u) * v


west, east, bands = Tile(RAW + 'w124.tif'), Tile(RAW + 'w123.tif'), []
count = round((UPTO - FROM) / STEP) + 1
for near, far in zip(EDGES, EDGES[1:]):
    row = []
    for k in range(count):
        a, best = math.radians(FROM + k * STEP), 0
        for d in range(near * 1000, far * 1000, 100):
            lon = LON + math.sin(a) * d / KE
            high = (west if lon < -123 else east).at(LAT + math.cos(a) * d / KN, lon)
            # The earth bends down, and the air bends the sight a little after it.
            best = max(best, math.degrees(math.atan((high - EYE - d * d / 14.6e6) / d)))
        row.append(round(best * 100))
    bands.append((round((near + far) / 2, 1), row))
    print(near, far, 'km: up to', max(row) / 100, 'degrees')

lines = ['// Written by transit/bake/ridge.py. Do not edit. The outlines of the North Shore mountains from this corner, from Copernicus GLO-30 (CREDITS.md).',
         "import type { Outlines } from '../../../shared/diorama/ridge.js';", '',
         '/** The near outline comes first. rise is in hundredths of a degree over the horizon, for each step of the compass. */',
         f'export const NORTH_SHORE: Outlines = {{ from: {FROM}, step: {STEP}, bands: [']
lines += [f'  {{ km: {km}, rise: [{", ".join(map(str, row))}] }},' for km, row in bands]
open(OUT, 'w').write('\n'.join(lines + ['] };', '']))
