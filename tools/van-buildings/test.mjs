import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_BBOX,
  buildGlb,
  buildModel,
  extractFeatures,
  makeProjection,
  parseLength,
  resolveHeight,
  signedArea,
  stitchRings,
} from './lift.mjs';

const BBOX = { south: 49, west: -123.01, north: 49.01, east: -123 };
const LAT0 = 49.005;
const LON0 = -123.005;
const OPTS = { levelHeight: 3.2, defaultHeight: 8, limit: Infinity };

// A small rectangle centred on the test bbox, about 7.3 x 11.1 m.
const RECT = [
  { lat: LAT0 - 0.00005, lon: LON0 - 0.00005 },
  { lat: LAT0 - 0.00005, lon: LON0 + 0.00005 },
  { lat: LAT0 + 0.00005, lon: LON0 + 0.00005 },
  { lat: LAT0 + 0.00005, lon: LON0 - 0.00005 },
  { lat: LAT0 - 0.00005, lon: LON0 - 0.00005 },
];

function way(id, geometry, tags) {
  return { type: 'way', id, geometry, tags };
}

function parseGlb(glb) {
  assert.equal(glb.readUInt32LE(0), 0x46546c67, 'glTF magic');
  assert.equal(glb.readUInt32LE(4), 2, 'glTF version');
  assert.equal(glb.readUInt32LE(8), glb.length, 'declared GLB length');
  const jsonLength = glb.readUInt32LE(12);
  assert.equal(glb.readUInt32LE(16), 0x4e4f534a, 'JSON chunk type');
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8').trimEnd());
  const binStart = 20 + jsonLength;
  const binLength = glb.readUInt32LE(binStart);
  assert.equal(glb.readUInt32LE(binStart + 4), 0x004e4942, 'BIN chunk type');
  const bin = glb.subarray(binStart + 8, binStart + 8 + binLength);
  assert.equal(binStart + 8 + binLength, glb.length, 'no trailing bytes');
  return { json, bin };
}

function accessorBytes(gltf, bin, index) {
  const accessor = gltf.accessors[index];
  const view = gltf.bufferViews[accessor.bufferView];
  return bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
}

function checkGlbStructure(gltf, bin) {
  assert.equal(gltf.asset.version, '2.0');
  assert.ok(gltf.asset.copyright.includes('OpenStreetMap'));
  assert.equal(gltf.buffers[0].byteLength, bin.length);
  assert.equal(gltf.bufferViews.length, gltf.meshes.length * (gltf.meshes[0].primitives[0].attributes.NORMAL ? 4 : 0));
  assert.equal(gltf.accessors.length, gltf.bufferViews.length);
  assert.equal(gltf.nodes[gltf.scenes[0].nodes[0]].children.length, gltf.meshes.length);

  for (const mesh of gltf.meshes) {
    const primitive = mesh.primitives[0];
    const position = gltf.accessors[primitive.attributes.POSITION];
    const normal = gltf.accessors[primitive.attributes.NORMAL];
    const colour = gltf.accessors[primitive.attributes.COLOR_0];
    const index = gltf.accessors[primitive.indices];
    assert.equal(position.count, normal.count);
    assert.equal(position.count, colour.count);
    assert.equal(colour.normalized, true);
    assert.equal(colour.type, 'VEC4');
    assert.ok(position.min.length === 3 && position.max.length === 3);
    assert.ok(position.min.every((v, i) => v <= position.max[i]));

    const indexBytes = accessorBytes(gltf, bin, primitive.indices);
    const indices = index.componentType === 5123
      ? new Uint16Array(indexBytes.buffer, indexBytes.byteOffset, index.count)
      : new Uint32Array(indexBytes.buffer, indexBytes.byteOffset, index.count);
    for (const i of indices) assert.ok(i < position.count, `index ${i} in range`);
    assert.equal(indices.length % 3, 0);

    const normalBytes = accessorBytes(gltf, bin, primitive.attributes.NORMAL);
    const normals = new Float32Array(normalBytes.buffer, normalBytes.byteOffset, normal.count * 3);
    for (let i = 0; i < normals.length; i += 3) {
      const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
      assert.ok(Math.abs(len - 1) < 1e-4, `unit normal ${len}`);
    }
  }
}

test('parseLength handles metres, feet, inches and separators', () => {
  assert.equal(parseLength('30'), 30);
  assert.equal(parseLength('30 m'), 30);
  assert.equal(parseLength('30,5'), 30.5);
  assert.equal(parseLength('12.5m'), 12.5);
  assert.ok(Math.abs(parseLength('100 ft') - 30.48) < 1e-9);
  assert.ok(Math.abs(parseLength("100'") - 30.48) < 1e-9);
  assert.ok(Math.abs(parseLength('12 in') - 0.3048) < 1e-9);
  assert.equal(parseLength('not a height'), null);
  assert.equal(parseLength(null), null);
});

test('resolveHeight prefers height, then levels, then the default', () => {
  const h = resolveHeight({ height: '45 m', 'building:levels': '12' }, OPTS);
  assert.equal(h.height, 45);
  assert.equal(h.source, 'height');
  assert.equal(h.levels, 12);

  const levels = resolveHeight({ 'building:levels': '4' }, OPTS);
  assert.equal(levels.height, 4 * 3.2 + 1);
  assert.equal(levels.source, 'levels');

  const fallback = resolveHeight({}, OPTS);
  assert.equal(fallback.height, 8);
  assert.equal(fallback.source, 'default');

  const raised = resolveHeight({ height: '20', min_height: '5' }, OPTS);
  assert.equal(raised.minHeight, 5);
  assert.equal(resolveHeight({ height: '20', min_height: '30' }, OPTS).minHeight, 0);
  assert.equal(resolveHeight({ height: '20', 'building:min_level': '2' }, OPTS).minHeight, 6.4);
});

test('stitchRings closes a one-way ring and joins open segments', () => {
  const closed = stitchRings([RECT]);
  assert.equal(closed.length, 1);
  assert.equal(closed[0].length, 4);

  const firstHalf = RECT.slice(0, 3);
  const secondHalf = [RECT[2], RECT[3], RECT[0]];
  const joined = stitchRings([firstHalf, secondHalf]);
  assert.equal(joined.length, 1);
  assert.equal(joined[0].length, 4);
  const { project } = makeProjection(BBOX);
  const local = joined[0].map((p) => project(p.lat, p.lon));
  assert.ok(Math.abs(signedArea(local)) > 0);
});

test('rectangle becomes a watertight 12-triangle box', () => {
  const model = buildModel([way(1, RECT, { height: '20', building: 'office' })], BBOX, OPTS);
  assert.equal(model.buildings.length, 1);
  const g = model.buildings[0].geometry;
  assert.equal(g.triangleCount, 12);
  assert.equal(g.vertexCount, 28);
  assert.equal(g.bounds.min[1], 0);
  assert.ok(g.bounds.min[0] < -3.6 && g.bounds.min[0] > -3.7);
  assert.ok(g.bounds.min[2] < -5.5 && g.bounds.min[2] > -5.6);
  assert.equal(g.bounds.max[1], 20);
  assert.ok(g.bounds.max[0] > 3.6 && g.bounds.max[0] < 3.7);
  assert.ok(g.bounds.max[2] > 5.5 && g.bounds.max[2] < 5.6);

  const { glb } = buildGlb(model, BBOX);
  const { json, bin } = parseGlb(glb);
  checkGlbStructure(json, bin);
  assert.equal(json.meshes.length, 1);
  assert.equal(json.meshes[0].extras.osm, 'way/1');
  assert.equal(json.meshes[0].extras.height_source, 'height');
  assert.ok(Math.abs(json.nodes[json.scenes[0].nodes[0]].extras.origin.lat - LAT0) < 1e-12);
});

test('concave L-shaped footprint triangulates without gaps', () => {
  // Local metres: 3x3 square with a 1x1 notch cut from the north-east corner.
  const { project } = makeProjection(BBOX);
  const mPerDegLat = 111195.08; // close enough for a tiny synthetic square
  const mPerDegLon = mPerDegLat * Math.cos((LAT0 * Math.PI) / 180);
  const at = (x, z) => ({ lat: LAT0 - z / mPerDegLat, lon: LON0 + x / mPerDegLon });
  const outline = [at(-1.5, -1.5), at(1.5, -1.5), at(1.5, 0.5), at(0.5, 0.5), at(0.5, 1.5), at(-1.5, 1.5)];
  outline.push(outline[0]);

  const model = buildModel([way(2, outline, { height: '10' })], BBOX, OPTS);
  const g = model.buildings[0].geometry;
  // 6 wall quads = 12 triangles, 4 cap triangles each top and bottom = 8.
  assert.equal(g.triangleCount, 20);
  const feature = extractFeatures([way(2, outline, { height: '10' })], project).features[0];
  assert.ok(Math.abs(feature.area - 8) < 0.02, `L area ${feature.area}`);
  // Top cap area should equal footprint area.
  let topArea = 0;
  for (let i = 0; i < g.indices.length; i += 3) {
    const a = g.indices[i]; const b = g.indices[i + 1]; const c = g.indices[i + 2];
    if (g.normals[a * 3 + 1] !== 1) continue;
    const ax = g.positions[a * 3]; const az = g.positions[a * 3 + 2];
    const bx = g.positions[b * 3]; const bz = g.positions[b * 3 + 2];
    const cx = g.positions[c * 3]; const cz = g.positions[c * 3 + 2];
    topArea += Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2;
  }
  assert.ok(Math.abs(topArea - 8) < 0.02, `top cap area ${topArea}`);
});

test('relation courtyard is kept as a hole with inward-facing walls', () => {
  const outer = [
    { lat: LAT0 - 0.0001, lon: LON0 - 0.0001 },
    { lat: LAT0 - 0.0001, lon: LON0 + 0.0001 },
    { lat: LAT0 + 0.0001, lon: LON0 + 0.0001 },
    { lat: LAT0 + 0.0001, lon: LON0 - 0.0001 },
    { lat: LAT0 - 0.0001, lon: LON0 - 0.0001 },
  ];
  const inner = [
    { lat: LAT0 - 0.00004, lon: LON0 - 0.00004 },
    { lat: LAT0 - 0.00004, lon: LON0 + 0.00004 },
    { lat: LAT0 + 0.00004, lon: LON0 + 0.00004 },
    { lat: LAT0 + 0.00004, lon: LON0 - 0.00004 },
    { lat: LAT0 - 0.00004, lon: LON0 - 0.00004 },
  ];
  const relation = {
    type: 'relation',
    id: 10,
    tags: { building: 'yes', height: '30', type: 'multipolygon' },
    members: [
      { type: 'way', ref: 100, role: 'outer', geometry: outer },
      { type: 'way', ref: 101, role: 'inner', geometry: inner },
    ],
  };

  const model = buildModel([relation], BBOX, OPTS);
  assert.equal(model.buildings.length, 1);
  const feature = extractFeatures([relation], makeProjection(BBOX).project).features[0];
  assert.equal(feature.polygons[0].outer.length, 4);
  assert.equal(feature.polygons[0].holes.length, 1);

  const g = model.buildings[0].geometry;
  // Outer 4 quads (8 tris) + courtyard 4 quads (8 tris) + top/bottom caps (16 tris).
  assert.equal(g.triangleCount, 32);

  // Courtyard wall normals should point toward the centre of the hole.
  for (let v = 0; v < g.vertexCount; v += 1) {
    const ny = g.normals[v * 3 + 1];
    if (Math.abs(ny) > 0.5) continue;
    const x = g.positions[v * 3];
    const z = g.positions[v * 3 + 2];
    const r = Math.hypot(x, z);
    if (r < 4.5) {
      // inner hole is ~4.4 x 4.4 m; dot(normal, -position) > 0 means facing centre.
      const dot = g.normals[v * 3] * -x + g.normals[v * 3 + 2] * -z;
      assert.ok(dot > 0, 'courtyard wall faces the courtyard');
    }
  }

  const { glb } = buildGlb(model, BBOX);
  const { json, bin } = parseGlb(glb);
  checkGlbStructure(json, bin);
});

test('min_height lifts the base of the volume', () => {
  const model = buildModel([way(3, RECT, { height: '20', min_height: '5' })], BBOX, OPTS);
  const g = model.buildings[0].geometry;
  assert.equal(g.bounds.min[1], 5);
  assert.equal(g.bounds.max[1], 20);
});

test('default bbox covers Downtown Vancouver', () => {
  assert.ok(DEFAULT_BBOX.south < 49.28 && DEFAULT_BBOX.north > 49.29);
  assert.ok(DEFAULT_BBOX.west < -123.13 && DEFAULT_BBOX.east > -123.10);
});
