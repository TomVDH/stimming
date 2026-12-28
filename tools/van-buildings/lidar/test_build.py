#!/usr/bin/env python3
"""Synthetic end-to-end test for build.py (no network, no real tiles needed).

Generates a small LAS tile (ground + two buildings, one flat and one gabled) and
matching GeoJSON footprints, runs the pipeline, and checks the GLB structure,
heights and roof classification.
"""

import json
import os
import struct
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build  # noqa: E402
from build import (  # noqa: E402
    classify_roof,
    point_in_poly,
    ring_area,
    triangulate,
)

import laspy  # noqa: E402
from pyproj import Transformer  # noqa: E402

UTM = 32610
WGS84 = 4326
to_geo = Transformer.from_crs(UTM, WGS84, always_xy=True)


def make_las(path, ground_pts, building_pts):
    all_pts = ground_pts + building_pts
    header = laspy.LasHeader(point_format=6, version='1.4')
    header.scales = [0.001, 0.001, 0.001]
    header.offsets = [min(p[0] for p in all_pts), min(p[1] for p in all_pts), min(p[2] for p in all_pts)]
    las = laspy.LasData(header)
    las.x = np.asarray([p[0] for p in all_pts], dtype=np.float64)
    las.y = np.asarray([p[1] for p in all_pts], dtype=np.float64)
    las.z = np.asarray([p[2] for p in all_pts], dtype=np.float64)
    las.classification = np.asarray([2] * len(ground_pts) + [6] * len(building_pts), dtype=np.uint8)
    las.write(path)


def rect(e0, e1, n0, n1):
    return [(e0, n0), (e1, n0), (e1, n1), (e0, n1)]


def geojson_polygon(utm_corners, props):
    lons, lats = to_geo.transform([p[0] for p in utm_corners], [p[1] for p in utm_corners])
    ring = [[round(lo, 8), round(la, 8)] for lo, la in zip(lons, lats)]
    ring.append(ring[0])
    return {'type': 'Feature', 'properties': props,
            'geometry': {'type': 'Polygon', 'coordinates': [ring]}}


class PipelineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix='van-lidar-test-')

        # Footprints in UTM (metres).
        cls.flat = dict(e0=489940, e1=489970, n0=5458010, n1=5458030)  # 30 x 20
        cls.gable = dict(e0=490010, e1=490050, n0=5457990, n1=5458010)  # 40 x 20

        rng = np.random.default_rng(0)
        ground = []
        for _ in range(6000):
            ground.append((rng.uniform(489900, 490100), rng.uniform(5457950, 5458070), 0.0))

        # Flat building: uniform z in [0, 40].
        flat_pts = []
        for _ in range(2500):
            e = rng.uniform(cls.flat['e0'] + 0.5, cls.flat['e1'] - 0.5)
            n = rng.uniform(cls.flat['n0'] + 0.5, cls.flat['n1'] - 0.5)
            flat_pts.append((e, n, rng.uniform(0, 40)))

        # Gabled building: ridge along easting, slopes across northing.
        gable_pts = []
        n_centre = (cls.gable['n0'] + cls.gable['n1']) / 2.0
        half_w = (cls.gable['n1'] - cls.gable['n0']) / 2.0
        eave, ridge = 20.0, 35.0
        for _ in range(3000):
            e = rng.uniform(cls.gable['e0'] + 0.5, cls.gable['e1'] - 0.5)
            n = rng.uniform(cls.gable['n0'] + 0.5, cls.gable['n1'] - 0.5)
            z = ridge - (ridge - eave) * (2.0 * abs(n - n_centre) / half_w)
            gable_pts.append((e, n, z + rng.normal(0, 0.1)))

        cls.las_path = os.path.join(cls.tmp, 'tile.laz')
        make_las(cls.las_path, ground, flat_pts + gable_pts)

        features = [
            geojson_polygon(rect(cls.flat['e0'], cls.flat['e1'], cls.flat['n0'], cls.flat['n1']),
                            {'osm': 'test/flat', 'name': 'flat', 'color': '#aab8c5'}),
            geojson_polygon(rect(cls.gable['e0'], cls.gable['e1'], cls.gable['n0'], cls.gable['n1']),
                            {'osm': 'test/gable', 'name': 'gable', 'color': '#d6c8b4'}),
        ]
        cls.geojson_path = os.path.join(cls.tmp, 'footprints.geojson')
        with open(cls.geojson_path, 'w') as fh:
            json.dump({'type': 'FeatureCollection', 'features': features}, fh)

        cls.out_path = os.path.join(cls.tmp, 'out.glb')
        cls.buildings = build.run(os.path.dirname(cls.las_path), cls.geojson_path, cls.out_path)

    def test_buildings_built(self):
        self.assertEqual(len(self.buildings), 2)

    def test_heights(self):
        by_name = {b['name']: b for b in self.buildings}
        self.assertAlmostEqual(by_name['flat']['extras']['height_m'], 40, delta=1.5)
        self.assertAlmostEqual(by_name['gable']['extras']['height_m'], 35, delta=1.5)

    def test_roof_shapes(self):
        by_name = {b['name']: b for b in self.buildings}
        self.assertEqual(by_name['flat']['extras']['roof_shape'], 'flat')
        self.assertEqual(by_name['gable']['extras']['roof_shape'], 'gabled')

    def test_glb_structure(self):
        data = open(self.out_path, 'rb').read()
        self.assertEqual(data[:4], b'glTF')
        version, total = struct.unpack_from('<II', data, 4)
        self.assertEqual(version, 2)
        self.assertEqual(total, len(data))
        json_len, = struct.unpack_from('<I', data, 12)
        self.assertEqual(struct.unpack_from('<I', data, 16)[0], 0x4E4F534A)
        gltf = json.loads(data[20:20 + json_len])
        self.assertEqual(gltf['asset']['version'], '2.0')
        self.assertEqual(len(gltf['meshes']), 2)
        self.assertTrue(gltf['asset']['copyright'].startswith('City of Vancouver'))
        for mesh in gltf['meshes']:
            prim = mesh['primitives'][0]
            position = gltf['accessors'][prim['attributes']['POSITION']]
            self.assertLessEqual(position['min'][0], position['max'][0])
            self.assertLessEqual(position['min'][1], position['max'][1])


class GeometryTest(unittest.TestCase):
    def test_ring_area(self):
        square = np.array([[0, 0], [10, 0], [10, 10], [0, 10]], dtype=np.float64)
        self.assertGreater(ring_area(square), 0)
        self.assertLess(ring_area(square[::-1]), 0)

    def test_point_in_poly(self):
        square = np.array([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], dtype=np.float64)
        pts = np.array([[5, 5], [20, 20], [-1, -1]], dtype=np.float64)
        self.assertTrue(np.array_equal(point_in_poly(pts, square), [True, False, False]))

    def test_triangulate_hole(self):
        outer = np.array([[0, 0], [10, 0], [10, 10], [0, 10]], dtype=np.float64)
        hole = np.array([[3, 3], [7, 3], [7, 7], [3, 7]], dtype=np.float64)
        tris = triangulate(outer, [hole])
        self.assertEqual(len(tris), 8)  # square with a square hole

    def test_classify_roof_flat(self):
        rng = np.random.default_rng(1)
        pts = np.column_stack([rng.uniform(0, 30, 2000), rng.uniform(0, 20, 2000), rng.uniform(0, 40, 2000)])
        fp = np.array([[0, 0], [30, 0], [30, 20], [0, 20]], dtype=np.float64)
        self.assertEqual(classify_roof(pts, fp)['shape'], 'flat')

    def test_classify_roof_gabled(self):
        rng = np.random.default_rng(2)
        e = rng.uniform(0, 40, 3000)
        n = rng.uniform(0, 20, 3000)
        z = 35 - (35 - 20) * (2.0 * np.abs(n - 10) / 20)
        pts = np.column_stack([e, n, z + rng.normal(0, 0.1, 3000)])
        fp = np.array([[0, 0], [40, 0], [40, 20], [0, 20]], dtype=np.float64)
        self.assertEqual(classify_roof(pts, fp)['shape'], 'gabled')


if __name__ == '__main__':
    unittest.main(verbosity=2)
