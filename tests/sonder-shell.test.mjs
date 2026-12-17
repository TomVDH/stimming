// A tower that follows its rooms has a shell that fits them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VAN_TOWERS, baysAt, vanLayout, vanPlans } from '../shared/megacity/vancouver.js';

const LIVING = 1, BED = 2;
test('the shell follows the rooms', () => {
  const kinds = Object.keys(VAN_TOWERS).filter(k => VAN_TOWERS[k].follow);
  assert.ok(kinds.includes('corner'));
  for (const kind of kinds) for (const extra of [0, 14]) for (let seed = 1; seed <= 10; seed++) {
    const L = vanLayout(kind, seed, extra), P = vanPlans(L, seed);
    for (const face of L.faces) if (!face.podium && !face.nook) for (let f = 0; f < face.floors; f++) {
      const at = `${kind}+${extra} seed ${seed} floor ${f} column ${face.col0}`;
      const room = i => { const k = (f * L.cols + face.col0 + i) * 4; return { use: Math.floor(P[k + 2] % 256 / 32), owner: P[k + 3] % 4194304 }; };
      baysAt(face, f).forEach((col, i) => {
        const { use } = room(i);
        if (use === LIVING) assert.equal(col.kind, 'glass', `${at}+${i}: a living room has full glass`);
        if (use === BED) assert.equal(col.kind, 'win', `${at}+${i}: a bedroom has a window`);
      });
      const zone = face.zones.find(z => f < z.to);
      for (const [a, b] of zone.runs) for (let i = a; i < b; i++) {
        assert.equal(room(i).use, LIVING, `${at}+${i}: a balcony belongs to a living room`);
        assert.equal(room(i).owner, room(a).owner, `${at}+${i}: a balcony serves one room`);
      }
    }
  }
});
