import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['gasgiant/src/climb.ts'], bundle: true, format: 'esm', write: false });
const { makeClimb } = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);

// Plays seconds at 60 fps and returns when the ladder was reset.
function play(D, secs, climb = makeClimb(D)) {
  const at = [];
  D.reset = () => { D.rung = 0; at.push(now); };
  let now = 0;
  for (; now < secs; now += 1 / 60) { climb.frame(1 / 60); if (D.sticky && !D.rung) D.rung = 3; }
  return at;
}

test('smooth frames bring full detail back once', () => {
  const at = play({ rung: 3, frameTime: 1 / 60 }, 60);
  assert.equal(at.length, 1);
  assert.ok(Math.abs(at[0] - 8) < 0.1);
});
test('slow frames never bring it back', () => {
  assert.equal(play({ rung: 3, frameTime: 1 / 40 }, 60).length, 0);
});
test('a machine that drops again waits longer each time', () => {
  const at = play({ rung: 3, frameTime: 1 / 60, sticky: true }, 110);
  assert.deepEqual(at.map(Math.round), [8, 32, 104]);
});
