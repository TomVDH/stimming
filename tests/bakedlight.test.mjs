// Baked light: the reader of a pack, and the packs in the repo (shared/bakedlight-fx.ts, tools/bakedlight).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MOST_GROUPS, readPack } from '../shared/bakedlight-fx.ts';

const ROOT = new URL('../', import.meta.url);
/** Two triangles on four points, in the layout that tools/bakedlight/kit.py writes. */
function pack(groups, change = {}) {
  const k = groups.length, head = { form: 2, verts: 4, index: 6, lo: [0, 0, 0], hi: [2, 4, 8], groups, peak: groups.map((_, i) => i + 1), ...change };
  let text = JSON.stringify(head);
  text = text.padEnd(Math.ceil(text.length / 4) * 4);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length);
  const planes = (list, wide) => Array.from({ length: wide }, (_, b) => list.map(v => v >>> 8 * b & 255)).flat();
  const steps = list => list.map((v, i) => v - (list[i - 1] ?? 0));
  const bytes = [
    // Points 0, 1, 2, then 2, 1 and the new point 3.
    ...planes([0, 0, 0, 1, 2, 0], 3),
    ...[[0, 65535, 0, 0], [0, 0, 65535, 0], [0, 0, 65535, 300]].flatMap(a => planes(steps(a).map(d => { const s = d << 16 >> 16; return (s << 1 ^ s >> 15) & 65535; }), 2)),
    ...[[0, 0, -127, 0], [127, 0, 0, 0], [0, 127, 0, -127]].flatMap(a => steps(a).map(d => d & 255)),
    ...groups.flatMap((_, g) => steps([0, 1, 2, 25].map(v => v * 10 + g)).map(d => d & 255)),
    ...steps([7, 6, 5, 4]).map(d => d & 255),
  ];
  const all = Buffer.concat([size, Buffer.from(text), Buffer.from(bytes)]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}

test('a pack gives places in metres, unit normals, and each group and surface', () => {
  const p = readPack(pack(['lamp', 'sky']));
  assert.deepEqual([...p.index], [0, 1, 2, 2, 1, 3]);
  assert.deepEqual([...p.position], [0, 0, 0, 2, 0, 0, 0, 4, 8, 0, 0, Math.fround(300 / 65535 * 8)]);
  assert.deepEqual([...p.normal], [0, 1, 0, 0, 0, 1, -1, 0, 0, 0, 0, -1]);
  assert.deepEqual([...p.light], [0, 1, 10, 11, 20, 21, 250, 251]);
  assert.deepEqual([...p.surface], [7, 6, 5, 4]);
});

test('a pack holds one to eight groups', () => {
  const names = n => Array.from({ length: n }, (_, i) => `g${i}`);
  assert.equal(readPack(pack(names(MOST_GROUPS))).light.length, 4 * MOST_GROUPS);
  for (const n of [0, MOST_GROUPS + 1]) assert.throws(() => readPack(pack(names(n))), /1 to 8 light groups/);
});

test('a broken pack says so', () => {
  assert.throws(() => readPack(new ArrayBuffer(0)), /empty/);
  assert.throws(() => readPack(new Uint8Array([255, 255, 255, 0, 1]).buffer), /no pack/);
  assert.throws(() => readPack(pack(['lamp']).slice(0, -1)), /wrong length/);
  assert.throws(() => readPack(pack(['lamp'], { peak: [] })), /light groups/);
  assert.throws(() => readPack(pack(['lamp'], { form: 1 })), /form 1, not 2/);
});

const FILES = { 'depanneur/stair.bin.gz': ['street', 'tubes', 'sign', 'neon', 'sky'], 'depanneur/street.bin.gz': ['street', 'tubes', 'sign', 'neon', 'sky'], 'depanneur/cars.bin.gz': ['street', 'tubes', 'sign', 'neon', 'sky'], 'depanneur/shop.bin.gz': ['street', 'tubes', 'sign', 'neon', 'sky'], 'shaderbench/corner.bin.gz': ['lamp', 'window', 'sky'] };
for (const [file, groups] of Object.entries(FILES)) {
  test(`${file} is whole`, () => {
    const b = gunzipSync(readFileSync(new URL(file, ROOT))), { head, index, light, surface } = readPack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    assert.deepEqual(head.groups, groups);
    assert.ok(index.every(i => i < head.verts));
    for (let g = 0; g < groups.length; g++) {
      let top = 0;
      for (let i = g; i < light.length; i += groups.length) top = Math.max(top, light[i]);
      assert.equal(top, 255, `${groups[g]} reaches its peak`);
    }
    const kinds = head.kinds?.length ?? (file.includes('corner') ? 7 : 4);
    assert.ok(surface.every(s => s < kinds));
    if (head.sheet) {
      assert.equal(head.sheet.tiles.length, groups.length);
      for (const [x, y, w, h] of head.sheet.tiles) assert.ok(x >= 0 && y >= 0 && x + w <= 1 && y + h <= 1);
    }
  });
}
