#!/usr/bin/env python3
"""Reconstruct LoD2 building meshes from City of Vancouver LiDAR 2022.

Reads LAS/LAZ tiles plus building footprints (GeoJSON, WGS 84), uses the
building-classified points to set real heights and roof shapes, and writes one
binary glTF (.glb) in the same local-tangent-plane convention as lift.mjs.

Dependencies (installed into ./.venv): numpy, laspy, lazrs, pyproj,
mapbox-earcut.

Run:  .venv/bin/python build.py --tiles tiles/ --footprints footprints.geojson
"""

import argparse
import glob
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np

import laspy
import mapbox_earcut as earcut
from pyproj import Transformer

UTM_EPSG = 32610  # UTM Zone 10N, the CRS of the LAS tiles
WGS84_EPSG = 4326
CLASS_GROUND = 2
CLASS_BUILDING = 6

# ---------------------------------------------------------------------------
# Colour helpers (sRGB tags -> linear glTF vertex colour)

def _hex_to_rgb(value):
    value = str(value).strip().lstrip('#')
    if len(value) == 3:
        value = ''.join(ch * 2 for ch in value)
    if len(value) != 6:
        return None
    try:
        return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))
    except ValueError:
        return None

def _srgb_to_linear(channel):
    c = channel / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def _linear_bytes(hex_colour):
    rgb = _hex_to_rgb(hex_colour)
    if rgb is None:
        rgb = (189, 182, 172)
    return [int(round(_srgb_to_linear(c) * 255)) for c in rgb]

# ---------------------------------------------------------------------------
# LiDAR loading

def load_lidar(tile_dir, sample=1):
    """Load LAS/LAZ tiles, keep ground+building points, return numpy arrays."""
    patterns = ['*.las', '*.laz', '*.LAS', '*.LAZ']
    files = []
    for pattern in patterns:
        files.extend(glob.glob(str(Path(tile_dir) / pattern)))
        files.extend(glob.glob(str(Path(tile_dir) / '**' / pattern), recursive=True))
    files = sorted(set(files))
    if not files:
        raise SystemExit(f'No .las/.laz tiles found under {tile_dir}')

    xs, ys, zs, classes = [], [], [], []
    for path in files:
        las = laspy.read(path)
        mask = np.isin(las.classification, [CLASS_GROUND, CLASS_BUILDING])
        xs.append(np.asarray(las.x[mask], dtype=np.float64))
        ys.append(np.asarray(las.y[mask], dtype=np.float64))
        zs.append(np.asarray(las.z[mask], dtype=np.float64))
        classes.append(np.asarray(las.classification[mask], dtype=np.uint8))

    x = np.concatenate(xs)
    y = np.concatenate(ys)
    z = np.concatenate(zs)
    classification = np.concatenate(classes)
    if sample and sample > 1:
        x, y, z, classification = x[::sample], y[::sample], z[::sample], classification[::sample]

    print(f'  loaded {len(files)} tile(s), {len(x):,} points '
          f'({(classification == CLASS_BUILDING).sum():,} building, '
          f'{(classification == CLASS_GROUND).sum():,} ground)')
    return {'x': x, 'y': y, 'z': z, 'classification': classification}


# ---------------------------------------------------------------------------
# Footprints

def load_footprints(geojson_path, transformer):
    """Read footprint polygons from GeoJSON (WGS 84) and project to UTM."""
    with open(geojson_path) as handle:
        data = json.load(handle)
    footprints = []
    for feature in data.get('features', []):
        geom = feature.get('geometry') or {}
        props = feature.get('properties') or {}
        if geom.get('type') == 'Polygon':
            rings = geom['coordinates']
        elif geom.get('type') == 'MultiPolygon':
            rings = [poly[0] for poly in geom['coordinates']]
        else:
            continue
        for ring_index, ring in enumerate(rings):
            lons = [p[0] for p in ring]
            lats = [p[1] for p in ring]
            east, north = transformer.transform(lons, lats)
            outer = np.column_stack([np.asarray(east, dtype=np.float64),
                                     np.asarray(north, dtype=np.float64)])
            holes = []
            if geom.get('type') == 'Polygon' and len(geom['coordinates']) > 1:
                for hole in geom['coordinates'][1:]:
                    hlons = [p[0] for p in hole]
                    hlats = [p[1] for p in hole]
                    heast, hnorth = transformer.transform(hlons, hlats)
                    holes.append(np.column_stack([np.asarray(heast, dtype=np.float64),
                                                  np.asarray(hnorth, dtype=np.float64)]))
            footprints.append({
                'outer': outer,
                'holes': holes,
                'props': props,
                'id': props.get('osm', f'{len(footprints)}'),
            })
    print(f'  {len(footprints)} footprint(s)')
    return footprints


# ---------------------------------------------------------------------------
# Geometry

def ring_area(pts):
    """Signed area of a 2D ring (x, z). Positive = counter-clockwise."""
    x = pts[:, 0]
    z = pts[:, 1]
    return float(np.sum(x * np.roll(z, -1) - np.roll(x, -1) * z)) / 2.0

def close_ring(pts):
    if len(pts) and (pts[0] != pts[-1]).any():
        return np.vstack([pts, pts[0]])
    return pts

def point_in_poly(points, poly):
    """Ray-cast point-in-polygon (vectorised). points (N,2), poly (M,2) closed."""
    x = points[:, 0]
    y = points[:, 1]
    n = len(poly)
    inside = np.zeros(len(points), dtype=bool)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        denom = yj - yi
        denom_safe = np.where(denom == 0, 1.0, denom)
        cond = ((yi > y) != (yj > y)) & \
               (x < (xj - xi) * (y - yi) / denom_safe + xi)
        inside ^= cond
        j = i
    return inside

class PointGrid:
    """Bins 2D points into a square grid for fast neighbourhood queries."""

    def __init__(self, xy, cell=25.0):
        self.xy = np.asarray(xy, dtype=np.float64)
        self.cell = float(cell)
        self.min = self.xy.min(axis=0)
        self.max = self.xy.max(axis=0)
        self.cells = {}
        for idx, (px, py) in enumerate(self.xy):
            key = (int((px - self.min[0]) // cell), int((py - self.min[1]) // cell))
            self.cells.setdefault(key, []).append(idx)

    def query_bbox(self, west, south, east, north):
        found = []
        i0 = int((west - self.min[0]) // self.cell)
        i1 = int((east - self.min[0]) // self.cell)
        j0 = int((south - self.min[1]) // self.cell)
        j1 = int((north - self.min[1]) // self.cell)
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1):
                found.extend(self.cells.get((i, j), []))
        return found


def fit_plane(points):
    """Least-squares plane. Returns (normal_up, centroid, residuals)."""
    points = np.asarray(points, dtype=np.float64)
    centroid = points.mean(axis=0)
    centred = points - centroid
    _, _, vh = np.linalg.svd(centred, full_matrices=False)
    normal = vh[-1]
    if normal[2] < 0:
        normal = -normal
    residuals = centred @ normal
    return normal, centroid, residuals


def footprint_axes(outer):
    """Principal axes (unit vectors u long, v short) and extents of a ring."""
    pts = np.asarray(outer, dtype=np.float64)
    if len(pts) > 1 and np.allclose(pts[0], pts[-1]):
        pts = pts[:-1]
    centred = pts - pts.mean(axis=0)
    _, _, vh = np.linalg.svd(centred, full_matrices=False)
    u = vh[0]
    v = vh[1]
    if np.dot(u, u) < 1e-12 or np.dot(v, v) < 1e-12:
        return None
    proj_u = centred @ u
    proj_v = centred @ v
    length = proj_u.max() - proj_u.min()
    width = proj_v.max() - proj_v.min()
    if length < width:
        u, v, length, width = v, u, width, length
    return {'center': pts.mean(axis=0), 'u': u, 'v': v, 'length': length, 'width': width}


def roof_surface(points, cell=1.5):
    """Reduce a building point cloud to its top surface (max z per grid cell).

    Building-classified points include vertical walls, which corrupt plane
    fitting. Taking the maximum elevation per cell leaves only the roof.
    """
    pts = np.asarray(points, dtype=np.float64)
    if len(pts) < 3:
        return None
    x, y, z = pts[:, 0], pts[:, 1], pts[:, 2]
    min_x, max_x = x.min(), x.max()
    min_y, max_y = y.min(), y.max()
    nx = max(1, int(math.ceil((max_x - min_x) / cell)))
    ny = max(1, int(math.ceil((max_y - min_y) / cell)))
    ix = np.clip(((x - min_x) / cell).astype(int), 0, nx - 1)
    iy = np.clip(((y - min_y) / cell).astype(int), 0, ny - 1)
    key = ix * ny + iy
    keys, inverse = np.unique(key, return_inverse=True)
    max_z = np.zeros(len(keys), dtype=np.float64)
    np.maximum.at(max_z, inverse, z)
    ci = keys // ny
    cj = keys % ny
    cx = min_x + (ci + 0.5) * cell
    cy = min_y + (cj + 0.5) * cell
    return np.column_stack([cx, cy, max_z])


def classify_roof(building_xyz, footprint_xy):
    """Decide roof shape and eave/ridge heights from the point cloud."""
    surface = roof_surface(building_xyz)
    if surface is None:
        return {'shape': 'flat', 'eave': float(np.asarray(building_xyz)[:, 2].max()),
                'ridge': float(np.asarray(building_xyz)[:, 2].max())}

    z = surface[:, 2]
    low = np.percentile(z, 5)
    high = np.percentile(z, 98)
    if high - low < 2.0:
        return {'shape': 'flat', 'eave': high, 'ridge': high}

    axes = footprint_axes(footprint_xy)
    if axes is None or axes['width'] < 1.0:
        return {'shape': 'flat', 'eave': high, 'ridge': high}

    # Only pitch over near-rectangular footprints, otherwise the rectangular
    # roof would not line up with the real walls.
    rect_fill = abs(ring_area(footprint_xy)) / (axes['length'] * axes['width'])
    if rect_fill < 0.85:
        return {'shape': 'flat', 'eave': high, 'ridge': high}

    normal_all, _, res_all = fit_plane(surface)
    slope_all = math.degrees(math.acos(min(1.0, abs(normal_all[2]))))
    if slope_all < 8.0 or float(res_all.std()) < 0.05 * (high - low):
        return {'shape': 'flat', 'eave': high, 'ridge': high}

    centre = axes['center']
    v = axes['v']
    s = (surface[:, :2] - centre) @ v
    half_a = surface[s >= 0]
    half_b = surface[s < 0]
    if len(half_a) < 12 or len(half_b) < 12:
        return {'shape': 'flat', 'eave': high, 'ridge': high}

    normal_a, _, res_a = fit_plane(half_a)
    normal_b, _, res_b = fit_plane(half_b)
    slope_a = math.degrees(math.acos(min(1.0, abs(normal_a[2]))))
    slope_b = math.degrees(math.acos(min(1.0, abs(normal_b[2]))))
    slope_ok = slope_a > 8.0 and slope_b > 8.0
    fit_ok = max(float(res_a.std()), float(res_b.std())) < 0.25 * (high - low)
    opposite = float(np.dot(normal_a[:2], v)) * float(np.dot(normal_b[:2], v)) < 0
    if slope_ok and fit_ok and opposite:
        eave = max(float(np.percentile(z, 15)), low)
        shape = 'gabled' if axes['length'] / axes['width'] >= 1.3 else 'hipped'
        if eave >= high - 0.3:
            return {'shape': 'flat', 'eave': high, 'ridge': high}
        return {'shape': shape, 'eave': eave, 'ridge': high}

    return {'shape': 'flat', 'eave': high, 'ridge': high}


# ---------------------------------------------------------------------------
# Mesh building

def _add_tri(positions, normals, colours, indices, colour, a, b, c):
    n = _face_normal(a, b, c)
    base = len(positions)
    for p in (a, b, c):
        positions.append(list(p))
        normals.append(list(n))
        colours.append(colour)
    indices.extend([base, base + 1, base + 2])
    return base


def _face_normal(a, b, c):
    a = np.asarray(a, dtype=np.float64)
    b = np.asarray(b, dtype=np.float64)
    c = np.asarray(c, dtype=np.float64)
    n = np.cross(b - a, c - a)
    norm = np.linalg.norm(n)
    if norm < 1e-12:
        return (0.0, 1.0, 0.0)
    return tuple(n / norm)


def _orient_up(tri):
    """Return triangle vertices ordered so the normal points +Y."""
    a, b, c = [np.asarray(p, dtype=np.float64) for p in tri]
    n = np.cross(b - a, c - a)
    if n[1] < 0:
        return (tri[0], tri[2], tri[1])
    return tri


def _quad(a, b, c, d):
    """Two triangles for a planar quad, wound so the normal points up."""
    t1 = _orient_up((a, b, c))
    t2 = _orient_up((a, c, d))
    return [t1, t2]


def triangulate(outer, holes):
    """Ear-clip a polygon with holes. Returns triangles as index tuples."""
    pts = [list(p) for p in outer] + [p for hole in holes for p in hole]
    if len(outer) < 3:
        return []
    ring_ends = [len(outer)]
    total = len(outer)
    for hole in holes:
        if len(hole) < 3:
            continue
        total += len(hole)
        ring_ends.append(total)
    arr = np.asarray(pts, dtype=np.float64)
    ends = np.asarray(ring_ends, dtype=np.uint32)
    try:
        indices = earcut.triangulate_float64(arr, ends)
    except Exception:
        return []
    tris = []
    for i in range(0, len(indices), 3):
        tris.append((indices[i], indices[i + 1], indices[i + 2]))
    return tris


def build_building(outer_utm, holes_utm, ground_z, roof, origin, wall_hex, roof_hex):
    """Build one watertight building mesh in local coordinates (+X east, +Y up, +Z south)."""
    e0, n0 = origin
    to_local = lambda p: np.array([p[0] - e0, p[2] - ground_z, n0 - p[1]], dtype=np.float64)

    outer = close_ring(np.asarray([[p[0], p[1]] for p in outer_utm], dtype=np.float64))
    holes = [close_ring(np.asarray([[p[0], p[1]] for p in h], dtype=np.float64)) for h in holes_utm]

    local_outer = np.array([to_local([x, n, ground_z]) for x, n in outer[:, :2]])
    local_holes = [np.array([to_local([x, n, ground_z]) for x, n in h[:, :2]]) for h in holes]

    # Normalise orientation in (x, z): outer CCW, holes CW.
    if ring_area(local_outer[:, [0, 2]]) < 0:
        local_outer = local_outer[::-1]
    local_holes = [h[::-1] if ring_area(h[:, [0, 2]]) > 0 else h for h in local_holes]

    eave = float(roof['eave'] - ground_z)
    ridge = float(roof['ridge'] - ground_z)
    if eave < 0.1:
        eave = 0.1
    if ridge < eave:
        ridge = eave

    positions = []
    normals = []
    colours = []
    indices = []

    wall_colour = _linear_bytes(wall_hex) + [255]
    roof_colour = _linear_bytes(roof_hex) + [255]
    bottom_colour = _linear_bytes(wall_hex) + [255]

    def quad_wall(ring):
        for i in range(len(ring) - 1):
            a = ring[i]
            b = ring[i + 1]
            dx = b[0] - a[0]
            dz = b[2] - a[2]
            length = math.hypot(dx, dz)
            if length < 1e-4:
                continue
            nx = dz / length
            nz = -dx / length
            a0 = (a[0], 0.0, a[2])
            a1 = (a[0], eave, a[2])
            b0 = (b[0], 0.0, b[2])
            b1 = (b[0], eave, b[2])
            base = len(positions)
            for p in (a0, a1, b0, b1):
                positions.append(list(p))
                normals.append([nx, 0.0, nz])
                colours.append(wall_colour)
            indices.extend([base, base + 1, base + 2, base + 2, base + 1, base + 3])

    quad_wall(local_outer)
    for hole in local_holes:
        quad_wall(hole)

    # Flat roof / bottom cap via earcut triangulation.
    cap_points = local_outer[:, [0, 2]]
    cap_holes = [h[:, [0, 2]] for h in local_holes]
    tris = triangulate(cap_points, cap_holes)
    if tris:
        # Precompute 3D positions for cap vertices.
        top_pos = {}
        bottom_pos = {}
        for tri in tris:
            for idx in tri:
                if idx not in top_pos:
                    px, pz = cap_points[idx]
                    top_pos[idx] = (px, eave, pz)
                    bottom_pos[idx] = (px, 0.0, pz)

        # Roof planes (gabled/hipped) instead of a flat cap when classified.
        if roof.get('shape') in ('gabled', 'hipped') and ridge > eave + 0.2:
            _build_pitched_roof(local_outer, eave, ridge, roof['shape'],
                                positions, normals, colours, indices, roof_colour)
        else:
            for tri in tris:
                tri = _orient_up([top_pos[i] for i in tri])
                _add_tri(positions, normals, colours, indices, roof_colour, *tri)

        for tri in tris:
            a, b, c = tri
            btm = [bottom_pos[a], bottom_pos[c], bottom_pos[b]]  # face -Y
            _add_tri(positions, normals, colours, indices, bottom_colour, *btm)

    if not indices:
        return None

    positions = np.asarray(positions, dtype=np.float32)
    normals = np.asarray(normals, dtype=np.float32)
    colours = np.asarray(colours, dtype=np.uint8)
    indices = np.asarray(indices, dtype=np.uint32)
    return {'positions': positions, 'normals': normals, 'colours': colours, 'indices': indices,
            'bounds': {'min': positions.min(axis=0).tolist(), 'max': positions.max(axis=0).tolist()}}


def _build_pitched_roof(outer, eave, ridge, shape, positions, normals, colours, indices, colour):
    """Pitched roof over the dominant rectangle of the footprint."""
    axes = footprint_axes(outer[:, [0, 2]])
    if axes is None or axes['width'] < 1.0:
        return
    c = axes['center']
    u = np.array([axes['u'][0], axes['u'][1]], dtype=np.float64)
    v = np.array([axes['v'][0], axes['v'][1]], dtype=np.float64)
    L = axes['length']
    W = axes['width']
    ridge_half = L / 2.0 if shape == 'gabled' else max(0.0, (L - W) / 2.0)

    def pt(s, t, y):
        return np.array([c[0] + s * u[0] + t * v[0], y, c[1] + s * u[1] + t * v[1]], dtype=np.float64)

    a = pt(-L / 2, -W / 2, eave)
    b = pt(L / 2, -W / 2, eave)
    cc = pt(L / 2, W / 2, eave)
    d = pt(-L / 2, W / 2, eave)
    r1 = pt(-ridge_half, 0.0, ridge)
    r2 = pt(ridge_half, 0.0, ridge)

    # Two sloped side faces (eave edge up to ridge).
    for tri in _quad(a, b, r2, r1):
        _add_tri(positions, normals, colours, indices, colour, *tri)
    for tri in _quad(d, cc, r2, r1):
        _add_tri(positions, normals, colours, indices, colour, *tri)
    # Two end faces (vertical gables for 'gabled', sloped hips otherwise),
    # oriented so their normal points away from the building along +-u.
    for tri, outward in (([a, d, r1], -u), ([b, cc, r2], u)):
        n = _face_normal(*tri)
        horizontal = np.array([n[0], n[2]], dtype=np.float64)
        if float(np.dot(horizontal, outward)) < 0:
            tri = (tri[0], tri[2], tri[1])
        _add_tri(positions, normals, colours, indices, colour, *tri)


# ---------------------------------------------------------------------------
# GLB writer

def write_glb(buildings, origin, bbox, out_path):
    json_chunks = []
    bin_chunks = []
    bin_length = 0
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []
    materials = [{
        'name': 'LiDAR building (vertex colours)',
        'pbrMetallicRoughness': {
            'baseColorFactor': [1, 1, 1, 1],
            'metallicFactor': 0,
            'roughnessFactor': 0.9,
        },
    }]

    def align4():
        nonlocal bin_length
        pad = (4 - bin_length % 4) % 4
        if pad:
            bin_chunks.append(b'\x00' * pad)
            bin_length += pad

    def add_view(data_bytes, target):
        nonlocal bin_length
        align4()
        offset = bin_length
        bin_chunks.append(data_bytes)
        bin_length += len(data_bytes)
        buffer_views.append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(data_bytes), 'target': target})
        return len(buffer_views) - 1

    def add_accessor(data_bytes, comp_type, count, vtype, target=34962, extra=None):
        view = add_view(data_bytes, target)
        accessor = {'bufferView': view, 'componentType': comp_type, 'count': count, 'type': vtype}
        if extra:
            accessor.update(extra)
        accessors.append(accessor)
        return len(accessors) - 1

    for building in buildings:
        g = building['geometry']
        pos_bytes = g['positions'].tobytes()
        nrm_bytes = g['normals'].tobytes()
        col_bytes = g['colours'].tobytes()
        idx = g['indices']
        idx_bytes = idx.tobytes()

        position = add_accessor(pos_bytes, 5126, len(g['positions']), 'VEC3',
                                extra={'min': g['bounds']['min'], 'max': g['bounds']['max']})
        normal = add_accessor(nrm_bytes, 5126, len(g['normals']), 'VEC3')
        colour = add_accessor(col_bytes, 5121, len(g['colours']), 'VEC4', extra={'normalized': True})
        index = add_accessor(idx_bytes, 5125, len(idx), 'SCALAR', target=34963)
        mesh_index = len(meshes)
        meshes.append({
            'name': building['name'],
            'primitives': [{
                'attributes': {'POSITION': position, 'NORMAL': normal, 'COLOR_0': colour},
                'indices': index,
                'material': 0,
            }],
            'extras': building['extras'],
        })
        nodes.append({'name': f"{building['name']} [{building['extras'].get('osm', '')}]",
                      'mesh': mesh_index, 'extras': building['extras']})

    root_index = len(nodes)
    nodes.append({
        'name': 'Downtown Vancouver buildings (LiDAR 2022)',
        'children': list(range(len(buildings))),
        'extras': {
            'source': 'City of Vancouver LiDAR 2022',
            'attribution': 'City of Vancouver, Open Government Licence - Vancouver',
            'license': 'Open Government Licence - Vancouver',
            'origin': {'lat': origin[0], 'lon': origin[1]},
            'bbox': bbox,
            'units': 'metres',
            'coordinateSystem': 'local tangent plane: +X east, +Y up, +Z south',
            'buildingCount': len(buildings),
        },
    })

    align4()
    gltf = {
        'asset': {
            'version': '2.0',
            'generator': 'van-buildings-lidar build.py (City of Vancouver LiDAR 2022 -> GLB)',
            'copyright': 'City of Vancouver, Open Government Licence - Vancouver',
        },
        'scene': 0,
        'scenes': [{'name': 'Downtown Vancouver buildings', 'nodes': [root_index]}],
        'nodes': nodes,
        'meshes': meshes,
        'materials': materials,
        'accessors': accessors,
        'bufferViews': buffer_views,
        'buffers': [{'byteLength': bin_length}],
    }

    json_bytes = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
    json_pad = (4 - len(json_bytes) % 4) % 4
    json_chunk = json_bytes + b' ' * json_pad
    bin_chunk = b''.join(bin_chunks)

    total = 12 + 8 + len(json_chunk) + 8 + len(bin_chunk)
    out = bytearray()
    out += struct.pack('<III', 0x46546C67, 2, total)
    out += struct.pack('<II', len(json_chunk), 0x4E4F534A)
    out += json_chunk
    out += struct.pack('<II', len(bin_chunk), 0x004E4942)
    out += bin_chunk
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, 'wb') as handle:
        handle.write(out)
    return len(out)


# ---------------------------------------------------------------------------
# Pipeline

def run(tile_dir, footprints_path, out_path, sample=1):
    transformer = Transformer.from_crs(WGS84_EPSG, UTM_EPSG, always_xy=True)
    inverse = Transformer.from_crs(UTM_EPSG, WGS84_EPSG, always_xy=True)

    print('Loading footprints...')
    footprints = load_footprints(footprints_path, transformer)

    print('Loading LiDAR...')
    lidar = load_lidar(tile_dir, sample)

    building_mask = lidar['classification'] == CLASS_BUILDING
    ground_mask = lidar['classification'] == CLASS_GROUND
    bx = lidar['x'][building_mask]
    by = lidar['y'][building_mask]
    bz = lidar['z'][building_mask]
    building_xy = np.column_stack([bx, by])
    ground_xy = np.column_stack([lidar['x'][ground_mask], lidar['y'][ground_mask]])

    building_grid = PointGrid(building_xy)
    ground_grid = PointGrid(ground_xy)

    # Local origin: centroid of the footprint bbox.
    all_x = np.concatenate([f['outer'][:, 0] for f in footprints])
    all_y = np.concatenate([f['outer'][:, 1] for f in footprints])
    e0 = float(np.median(all_x))
    n0 = float(np.median(all_y))
    lon0, lat0 = inverse.transform(e0, n0)
    origin = (lat0, lon0)
    sw_lon, sw_lat = inverse.transform(float(all_x.min()), float(all_y.min()))
    ne_lon, ne_lat = inverse.transform(float(all_x.max()), float(all_y.max()))
    bbox = {'south': sw_lat, 'west': sw_lon, 'north': ne_lat, 'east': ne_lon}

    buildings = []
    skipped = 0
    for footprint in footprints:
        outer = footprint['outer']
        min_x, max_x = outer[:, 0].min(), outer[:, 0].max()
        min_y, max_y = outer[:, 1].min(), outer[:, 1].max()
        pad = 2.0

        candidates = building_grid.query_bbox(min_x - pad, min_y - pad, max_x + pad, max_y + pad)
        if not candidates:
            skipped += 1
            continue
        cand = np.asarray(candidates)
        inside = point_in_poly(building_xy[cand], close_ring(outer))
        idxs = cand[inside]
        if len(idxs) < 12:
            skipped += 1
            continue
        pts = np.column_stack([bx[idxs], by[idxs], bz[idxs]])

        # Ground elevation from nearby ground-classified points.
        ground_cand = ground_grid.query_bbox(min_x - pad, min_y - pad, max_x + pad, max_y + pad)
        if ground_cand:
            gcand = np.asarray(ground_cand)
            ginside = point_in_poly(ground_xy[gcand], close_ring(outer))
            gz = lidar['z'][ground_mask][gcand][ginside]
            ground_z = float(np.percentile(gz, 20)) if len(gz) else float(pts[:, 2].min())
        else:
            ground_z = float(pts[:, 2].min())

        roof = classify_roof(pts, footprint_xy=outer)
        props = footprint['props']
        wall_hex = props.get('color') or '#bdb6ac'
        roof_hex = props.get('roof_color') or '#c7c1b6'
        geometry = build_building(outer, footprint['holes'], ground_z, roof, (e0, n0),
                                  wall_hex, roof_hex)
        if geometry is None:
            skipped += 1
            continue

        height = float(roof['ridge'] - ground_z)
        buildings.append({
            'name': str(props.get('name') or footprint['id']),
            'extras': {
                'osm': str(footprint['id']),
                'height_m': round(height, 2),
                'ground_z': round(ground_z, 2),
                'roof_shape': roof['shape'],
            },
            'geometry': geometry,
        })

    print(f'  built {len(buildings)} building(s), skipped {skipped}')
    if not buildings:
        raise SystemExit('No buildings produced; check footprints and tiles overlap')

    size = write_glb(buildings, origin, bbox, out_path)
    print(f'  wrote {out_path} ({size / 1024 / 1024:.2f} MB)')
    return buildings


def main(argv=None):
    parser = argparse.ArgumentParser(description='City of Vancouver LiDAR 2022 -> LoD2 GLB')
    parser.add_argument('--tiles', required=True, help='Directory with unzipped .las/.laz tiles')
    parser.add_argument('--footprints', required=True, help='Building footprints GeoJSON (WGS 84)')
    parser.add_argument('--out', default='out/downtown-lidar.glb', help='Output .glb path')
    parser.add_argument('--sample', type=int, default=1, help='Keep every Nth point (default 1)')
    args = parser.parse_args(argv)
    run(args.tiles, args.footprints, args.out, sample=args.sample)


if __name__ == '__main__':
    main()
