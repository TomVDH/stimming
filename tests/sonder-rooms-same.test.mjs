import test from 'node:test';
import assert from 'node:assert/strict';
import { baysAt, vanLayout, vanPlans, VAN_TOWERS } from '../shared/megacity/vancouver.js';
import { makeRoomBook, KIND, ROOM_FS } from '../shared/megacity/near/rooms.js';
import { makeLife } from '../sonder/life.js';

const r2 = v => Math.round(v * 100) / 100;
// Reads one window's record the way the room shader does.
const read = (L, P, face, f, i) => {
  const k = (f * L.cols + face.col0 + i) * 4, own = [P[k], P[k + 1], 0, P[k + 2] % 32], s = P.shell.subarray(k * 2, k * 2 + 8);
  const world = ([u0, u1, v0, v1]) => {
    const at = (u, v) => [face.origin.x + face.tangent.x * u - face.normal.x * v, face.origin.z + face.tangent.z * u - face.normal.z * v];
    const a = at(u0, v0), b = at(u1, v1);
    return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])].map(v => r2(v + 1e-4) + 0);
  };
  const oth = [...s.subarray(0, 4)], [pitch, pa, pb, fl] = s.subarray(4), tail = Math.floor(fl / 4) % 2 === 1, two = oth[1] > oth[0];
  const turn = ((Math.round(face.rotY / (Math.PI / 2)) % 4) + 4) % 4;
  return {
    owner: P[k + 3] % 1024, use: Math.floor(P[k + 2] % 256 / 32), door: Math.floor(P[k + 3] / 4194304), two, turn, tail,
    main: world(tail ? oth : own), wing: two ? world(tail ? own : oth) : null, F: (turn + fl % 4) % 4, pitch: r2(pitch),
    left: [pa % 128 / 8, Math.floor(pa / 128) % 128 / 8], right: [Math.floor(pa / 16384) / 8, pb % 128 / 8], front: [Math.floor(pb / 128) % 128 / 8, Math.floor(pb / 16384) / 8],
    rest: Math.floor(fl / 8),
  };
};
const each = (fn, seeds = 6) => {
  for (const kind of Object.keys(VAN_TOWERS)) for (const extra of [0, 14]) for (let seed = 1; seed <= seeds; seed++) {
    const L = vanLayout(kind, seed, extra), P = vanPlans(L, seed);
    for (let f = 0; f < L.floors; f++) {
      const homes = new Map();
      for (const face of L.faces) if (!face.podium && f < face.floors) baysAt(face, f).forEach((col, i) => {
        const w = read(L, P, face, f, i);
        if (!homes.has(w.owner)) homes.set(w.owner, []);
        homes.get(w.owner).push({ w, face, col });
      });
      fn(homes, `${kind}+${extra} seed ${seed} floor ${f}`);
    }
  }
};

test('a room reads the same from every one of its windows', () => {
  let corners = 0, wings = 0;
  each((homes, at) => {
    for (const ws of homes.values()) {
      const sig = ({ w }) => JSON.stringify([w.main, w.wing, w.F, w.pitch, w.left, w.right, w.front, w.rest, w.use, w.door]);
      const first = sig(ws[0]);
      for (const q of ws) assert.equal(sig(q), first, `${at} column ${ws[0].w.owner}`);
      if (new Set(ws.map(q => q.face)).size > 1) corners++;
      if (ws[0].w.two) wings++;
    }
  });
  assert.ok(corners > 100 && wings > 100, `${corners} corner rooms, ${wings} with a wing`);
});

test('a wing touches its main part', () => {
  each((homes, at) => {
    for (const [{ w }] of homes.values()) if (w.wing) {
      const [a, b] = [w.main, w.wing], gx = Math.max(a[0], b[0]) - Math.min(a[2], b[2]), gz = Math.max(a[1], b[1]) - Math.min(a[3], b[3]);
      assert.ok(Math.max(gx, gz) < 0.03 && Math.min(gx, gz) < -0.35, `${at}: gap ${gx} ${gz}`);
    }
  });
});

test('a wall that is solid outside is solid inside', () => {
  const ZC = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  let glass = 0, missed = 0;
  each((homes, at) => {
    for (const ws of homes.values()) for (const { w, face, col } of ws) {
      // The lift strip has no room behind it.
      if (w.tail || !w.use) continue;
      const rel = (w.turn - w.F + 4) % 4;
      if (rel === 2) continue;
      const zc = ZC[w.F], xc = [zc[1], -zc[0]], b = w.main, x = face.origin.x + face.tangent.x * col.at, z = face.origin.z + face.tangent.z * col.at;
      const u = x * xc[0] + z * xc[1] - Math.min(b[0] * xc[0] + b[1] * xc[1], b[2] * xc[0] + b[3] * xc[1]);
      const v = Math.max(b[0] * zc[0] + b[1] * zc[1], b[2] * zc[0] + b[3] * zc[1]) - x * zc[0] - z * zc[1];
      const s = rel === 0 ? w.front : rel === 1 ? w.right : w.left, q = rel === 0 ? u : v, seen = q > s[0] && q < s[1];
      if (col.kind === 'wall') { assert.ok(!seen, `${at}: a solid bay shows glass`); } else { glass++; missed += seen ? 0 : 1; }
    }
  });
  assert.ok(glass > 100);
  assert.ok(missed < glass * 0.02, `${missed} of ${glass} windows look solid inside`);
});

test('a room keeps its light kind, so its furniture stays', () => {
  const book = makeRoomBook(512), slot = book.alloc(8, 4);
  let a = 7; const rng = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const life = makeLife(book, rng);
  life.add(slot, () => true, (_, c) => c - c % 2);
  const kinds = () => Array.from({ length: 32 }, (_, i) => book.get(slot, i >> 3, i & 7).kind);
  const was = kinds();
  assert.ok(was.every(k => k !== KIND.dark), 'a dark room still names its kind');
  for (let n = 0; n < 40; n++) { for (let f = 0; f < 4; f++) for (let c = 0; c < 8; c += 2) life.tap(slot, f, c); life.tick(2); }
  assert.deepEqual(kinds(), was);
});

test('paint and art take the tower as their key, never the face', () => {
  const key = ROOM_FS.match(/rmTowerK = ([^;]*slot[^;]*);/)?.[1] ?? '';
  assert.ok(key.includes('uRoomShell.z'), key);
  assert.ok(!/slot\.x/.test(key), 'slot.x is the face\'s own first column');
});
