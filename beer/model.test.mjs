// Run: node beer/model.test.mjs
import assert from 'node:assert/strict';
import * as plain from './model.js';
import * as typed from './src/sim/model.ts';

// The same cases run on today's model.js and the TypeScript port.
for (const [name, { makeModel, entrainment }] of [['model.js', plain], ['model.ts', typed]]) {

  const beer = { fizz: 1, power: 1.5, half: 40 };
  const dt = 1 / 60;
  // Pour 300 cm³ at 40 cm³/s, then rest.
  function pour(film, rest = 0) {
    const m = makeModel();
    for (let t = 0; t < 7.5; t += dt) {
      m.pourIn(40 * dt, { speed: 120, width: 0.5, drop: 6, film, depth: 1 + m.body / 40, fizz: 0.65, beer });
      m.step(dt, { depth: 1 + m.body / 40, fizz: 0.65, half: beer.half, beer });
    }
    for (let t = 0; t < rest; t += dt) m.step(dt, { depth: 8, fizz: 0.65, half: beer.half, beer });
    return m;
  }
  const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

  // A slow jet entrains nothing; a fast one does.
  assert.equal(entrainment(50, 0.5, 6), 0);
  assert.ok(entrainment(120, 0.5, 6) > 0.1);

  // Liquid is conserved.
  const up = pour(0, 5);
  near(up.liquid + up.foamLiq + up.spilt, up.poured, 1e-6);
  near(up.poured, 300, 1);

  // A pour down the wall makes far less head than a pour into the middle.
  const wall = pour(1, 5);
  assert.ok(up.foam > 80, `upright head ${up.foam}`);
  assert.ok(wall.foam < up.foam * 0.4, `wall head ${wall.foam} against ${up.foam}`);

  // The cloud clears: after 5 s almost no gas is left in the body.
  assert.ok(up.gas < 2, `gas left ${up.gas}`);

  // The head's gas halves in one half-life, with nucleation off.
  const flat = { ...beer, fizz: 0 };
  const m = pour(0, 5);
  m.diss = 0;
  const g0 = m.foamGas;
  for (let t = 0; t < beer.half; t += dt) m.step(dt, { depth: 8, fizz: 0, half: beer.half, beer: flat });
  near(m.foamGas / g0, 0.5, 0.02);
  near(m.liquid + m.foamLiq + m.spilt, m.poured, 1e-6);

  // A sip and a spill keep the books.
  m.sip(30, 0.2);
  m.limit(100, 120);
  near(m.liquid + m.foamLiq + m.spilt, m.poured, 1e-6);
  assert.ok(m.body <= 100 + 1e-6 && m.body + m.foam <= 120 + 1e-6);

  console.log(`${name}: ok`, { uprightHead: up.foam.toFixed(0), wallHead: wall.foam.toFixed(0) });
}
