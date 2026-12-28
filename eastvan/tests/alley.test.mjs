// Tests for the packed alley: the file's head, its budget and its paints.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { joinLines, pickSpot, unpack } from '../alley.js';
import { paintTable } from '../alley-paints.js';

const url = new URL('../data/alley.bin.gz', import.meta.url), raw = gunzipSync(readFileSync(url));
const text = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + text)), body = raw.subarray(4 + text);
const bytes = ([at, n]) => body.subarray(at, at + n);

test('the file stays under 2.5 MB and its streams stand on 4 byte lines', () => {
  assert.ok(statSync(url).size < 2.5e6);
  assert.equal((4 + text) % 4, 0);
  for (const s of head.smooth) for (const [at] of [s.pos, s.index]) assert.equal(at % 4, 0);
});

test('each face has its corners, and each paint exists', () => {
  for (const p of [...head.still, ...head.plants]) {
    const len = bytes(p.len), mat = bytes(p.mat);
    assert.equal(len.length, mat.length);
    assert.equal(len.reduce((a, k) => a + k, 0), p.pos.n);
    assert.ok(len.every(k => k === 3 || k === 4));
    assert.ok(mat.every(m => m < head.materials.length));
    if (p.uv) assert.equal(p.uv.n, p.pos.n);
  }
});

test('the still scene and the plants stay in the triangle budget', () => {
  const tris = p => bytes(p.len).reduce((a, k) => a + k - 2, 0);
  const all = head.still.reduce((s, p) => s + tris(p), 0) + head.plants.reduce((s, p) => s + tris(p) * p.spots.n, 0) + head.smooth.reduce((s, p) => s + p.index[1] / 3, 0);
  assert.ok(all > 300e3 && all < 640e3, String(all));
});

test('the yard trees take four shapes at three levels, and keep two heights of canopy', () => {
  const trees = head.plants.filter(p => p.name.startsWith('Leaf cards sprig ')), data = { buf: body.buffer, base: body.byteOffset };
  assert.equal(trees.length, 12);
  assert.equal(trees.reduce((s, p) => s + p.spots.n, 0), 136);
  let tall = 0;
  for (const p of trees) {
    const spots = unpack(data, p.spots), [, shape, level] = p.name.match(/^Leaf cards sprig tree ([0-3]) (near|middle|far)$/);
    assert.ok(bytes(p.mat).some(i => head.materials[i].kind === 'plain'), shape);
    const top = Math.max(...unpack(data, p.pos).filter((_, i) => i % 3 === 1));
    for (let i = 0; i < spots.length; i += 5) {
      if (top * spots[i + 4] > 8) tall++;
      const far = Math.hypot(spots[i] - head.eye[0], spots[i + 2] - head.eye[2]);
      // The eye walks 18 m down the lane, so a level may end that much farther out.
      assert.ok(level === 'near' ? far < 109 : level === 'middle' ? far >= 89 && far < 279 : far >= 259, `${p.name}: ${far}`);
    }
  }
  assert.ok(tall >= 20 && tall < 68, String(tall));
});

test('a yard tree shows one sprig on each card, turns its normals out of the crown and holds its budget', () => {
  const data = { buf: body.buffer, base: body.byteOffset }, most = { near: [260, 1000], middle: [112, 400], far: [48, 230] };
  for (const tree of head.plants.filter(p => p.name.startsWith('Leaf cards sprig '))) {
    const len = bytes(tree.len), uv = unpack(data, tree.uv), [count, tris] = most[tree.name.split(' ').at(-1)];
    assert.equal(tree.sheet, 'sprigs');
    assert.ok(len.reduce((s, k) => s + k - 2, 0) <= tris, tree.name);
    assert.equal(bytes(tree.round).length, tree.pos.n * 3);
    let cards = 0;
    for (let f = 0, v = 0; f < len.length; v += len[f++]) {
      if (len[f] !== 4) continue;
      const us = [0, 1, 2, 3].map(k => uv[(v + k) * 2]), vs = [0, 1, 2, 3].map(k => uv[(v + k) * 2 + 1]);
      // A card takes one quarter of the sheet.
      for (const at of [us, vs]) assert.ok(Math.abs(Math.max(...at) - Math.min(...at) - 0.5) < 1e-3 && Math.abs((Math.min(...at) * 2) % 1) < 1e-3);
      cards++;
    }
    assert.equal(cards, count, tree.name);
  }
});

test('the town takes light card trees: 15 cards within 950 m, 8 beyond, and some in blossom', () => {
  const town = head.plants.filter(p => /^Leaf cards (blossom )?(town|city) tree \d$/.test(p.name)), data = { buf: body.buffer, base: body.byteOffset };
  assert.equal(town.length, 12);
  assert.ok(!head.plants.some(p => /^(leaf|bud|blossom) tree .*(far|distant)$/.test(p.name)));
  assert.ok(town.reduce((s, p) => s + p.spots.n, 0) > 2000);
  for (const p of town) {
    const near = p.name.includes('town'), spots = unpack(data, p.spots);
    // Each card is a quad, and one more is the trunk.
    assert.deepEqual([...new Set(bytes(p.len))], [4]);
    assert.equal(p.len[1], near ? 16 : 9);
    assert.equal(p.sheet, 'sprigs');
    for (let i = 0; i < spots.length; i += 5) {
      const far = Math.hypot(spots[i] - head.eye[0], spots[i + 2] - head.eye[2]);
      assert.ok(near ? far < 951 : far > 949, `${p.name}: ${far}`);
    }
  }
});

test('near yard trees stay below the sightline to the waterfront', () => {
  const data = { buf: body.buffer, base: body.byteOffset };
  const [east, up, south] = head.eye;
  let count = 0;
  for (const p of head.plants.filter(p => p.name.startsWith('Leaf cards '))) {
    const top = Math.max(...unpack(data, p.pos).filter((_, i) => i % 3 === 1));
    const spots = unpack(data, p.spots);
    for (let i = 0; i < spots.length; i += 5) {
      const x = spots[i] - east, z = spots[i + 2] - south;
      const bearing = (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360;
      const distance = Math.hypot(x, z);
      if (distance >= 90 || bearing < 279 || bearing > 321) continue;
      const crown = spots[i + 1] + top * spots[i + 4];
      const elevation = Math.atan2(crown - up, distance) * 180 / Math.PI;
      assert.ok(elevation < (bearing < 286 ? -1.2 : -2.4), `${bearing}°: ${elevation}°`);
      count++;
    }
  }
  assert.ok(count >= 4);
});

test('the wires fill their runs, and each strip has a width and a way', () => {
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), data = { buf, base: 4 + text, take: (Kind, [at, n]) => new Kind(buf, 4 + text + at, n) };
  const points = head.lines.reduce((s, l) => s + l.pos.n, 0), runs = head.lines.reduce((s, l) => s + l.len[1], 0), g = joinLines(data, head.lines);
  assert.ok(runs > 100);
  for (const l of head.lines) {
    assert.equal(bytes(l.len).reduce((a, k) => a + k, 0), l.pos.n);
    assert.ok(l.r > 0.003 && l.r < 0.03 && head.materials[l.mat]);
    assert.ok(unpack(data, l.pos).every(Number.isFinite));
  }
  assert.equal(g.attributes.position.count, points * 2);
  assert.equal(g.index.count, (points - runs) * 6);
  const way = g.attributes.way;
  for (let i = 0; i < way.count; i += 97) assert.ok(Math.abs(Math.hypot(way.getX(i), way.getY(i), way.getZ(i)) - 1) < 1e-4);
});

test('the table holds the numbers of build.py', () => {
  const t = paintTable(head.materials), i = head.materials.findIndex(m => m.name === 'White trim');
  assert.ok(i >= 0);
  assert.deepEqual([...t.data.subarray(i * 4, i * 4 + 4)].map(x => +x.toFixed(3)), [0.68, 0.66, 0.61, 0.6]);
  assert.ok(t.data.every(Number.isFinite));
});

test('the pickup has a place: a foot, and two square unit ways', () => {
  const { at, ahead, up } = head.places.pickup, dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  assert.equal(at.length, 3);
  assert.ok(Math.abs(dot(ahead, ahead) - 1) < 1e-3 && Math.abs(dot(up, up) - 1) < 1e-3 && Math.abs(dot(ahead, up)) < 1e-3);
  assert.ok(up[1] > 0.95, 'it stands on its wheels');
});

test('the sedan has nine spots, and each is free of the pickup and of the others', () => {
  const spots = Object.entries(head.places).filter(([k]) => k.startsWith('compact ')).map(([, p]) => p);
  assert.equal(spots.length, 9);
  for (const p of spots) assert.ok(p.up[1] > 0.95, 'it stands on its wheels');
  const all = [...spots, head.places.pickup];
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) > 3.5);
});

test('a visit picks any spot and either way to face; a number pins one', () => {
  const near = Object.fromEntries(Object.entries(head.places)), seen = new Set();
  for (let i = 0; i < 3000; i++) seen.add(JSON.stringify(pickSpot(near)));
  assert.equal(seen.size, 18);
  assert.deepEqual(pickSpot(near, 0), near['compact 0']);
  assert.deepEqual(pickSpot(near, 1).ahead, near['compact 0'].ahead.map(v => -v));
  assert.equal(pickSpot({ pickup: near.pickup }), null);
});
