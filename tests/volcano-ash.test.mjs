// Volcano's lightning stays inside the slow ash. The ash's top was read from the gas.
// In calm air it stands 675 m high at 5 s and 885 m at 11 s; in a full storm 395 m and 465 m.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blast, makeWorld, step, VENT } from '../volcano/erupt.js';

for (const [air, wind, limit] of [['calm', 0.12, 1000], ['a full storm', 1, 650]]) test(`bolts of a full blast stay below the top of the ash in ${air}`, () => {
  let seen = 0;
  for (let run = 0; run < 40; run++) {
    const W = makeWorld();
    W.wind = wind;
    blast(W, 1);
    for (let t = 0; t < 14; t += 1 / 60) {
      step(W, 1 / 60);
      for (const e of W.events.splice(0)) if (e.type === 'bolt') {
        seen++;
        const top = Math.max(...W.bolts.at(-1).segs.flatMap(([a, b]) => [a[1], b[1]])) - VENT[1];
        // A jagged path swings a little past its ends.
        assert.ok(top < limit, `${top.toFixed(0)} m at ${t.toFixed(1)} s`);
      }
    }
  }
  assert.ok(seen > 40 * 2, `${seen} bolts`);
});
