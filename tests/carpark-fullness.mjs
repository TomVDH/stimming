// One test for every garage: it starts empty, half full or full, it has a rush hour, and no car is ever lost.
import test from 'node:test';
import assert from 'node:assert/strict';

const DT = 0.1, still = () => {};
/** Tests one garage. check: the garage's own rules. seconds: how long each Slow TV run is. most: the share of the pallets that have a car in a full garage. rush: false for the Tower, which has its own. */
export async function fullness({ fill, fetch, stepRun, stepAuto, check, seconds = 1500, most = 0.98, rush = true }) {
  const { alone, carOn } = await import('../carpark/src/lot.ts');
  const { site } = await import('../carpark/src/site.ts');
  const { street } = await import('../carpark/src/street.ts');
  const full = () => carOn.filter(c => c >= 0).length;
  const lost = () => {
    const cars = [...carOn, ...street.away, ...street.doors.flatMap(d => [d.drive, d.gone, ...d.wait.map(w => w.c)])].filter(c => c >= 0);
    assert.equal(cars.length, site.cars);
    assert.equal(new Set(cars).size, site.cars);
  };
  const done = () => { let t = 0; while (stepRun(DT, still)) { lost(); assert.ok((t += DT) < 900, 'the garage comes to rest'); } return t; };
  // A cold start calls a next car to a door that has none.
  const start = (seed, share) => { fill(seed, share); done(); };

  test('a garage starts empty, half full or full, at places from its seed', () => {
    fill(3, 0);
    assert.equal(full(), 0);
    lost();
    fill(3, 1);
    const top = full();
    assert.ok(top >= site.pallets * most);
    for (const share of [0.2, 0.5, 0.8]) { fill(3, share); assert.equal(full(), Math.round(share * top)); lost(); }
    const one = [...carOn].map(c => c >= 0);
    fill(4, 0.8);
    assert.notDeepEqual([...carOn].map(c => c >= 0), one);
  });
  test('a car can come in when none leaves, and leave when none comes in', () => {
    start(5, 0);
    for (let n = 1; n < 6; n++) { fetch(carOn.indexOf(-1)); done(); assert.equal(full(), n); }
    for (let n = 4; n >= 0; n--) {
      const p = carOn.findIndex(c => c >= 0);
      alone.add(p);
      fetch(p);
      done();
      assert.equal(full(), n);
      assert.equal(carOn[p], -1);
    }
    start(5, 0.5);
    const was = full(), p = carOn.findIndex(c => c >= 0), c = carOn[p];
    fetch(p);
    done();
    assert.ok(full() === was && !carOn.includes(c));
  });
  test('Slow TV works an empty, a half full and a full garage', () => {
    for (const [seed, share] of [[1, 0], [2, 0.2], [3, 0.5], [4, 0.8], [5, 1]]) {
      start(seed, share);
      const was = full();
      let n = 0, gone = 0, top = 0;
      for (let t = 0; t < seconds; t += DT) {
        stepAuto(DT, true);
        stepRun(DT, () => { n++; });
        top = Math.max(top, full());
        if (Math.round(t / DT) % 20 === 0) { check?.(t); lost(); }
      }
      stepAuto(DT, false);
      gone = done();
      if (process.env.RATE) console.log(`# ${share}: ${was} cars to ${full()}, ${n} came`);
      assert.ok(n > 5, `${n} cars at ${share}`);
      assert.ok(share || top > 2);
      assert.ok(gone < 600);
    }
  });
  if (rush) test('rush hour: a line comes to each way in, and the garage empties it', async () => {
    const { rushed } = await import('../carpark/src/rush.ts');
    const g = rushed({ fill, auto: stepAuto }), ins = [...site.doors.keys()].filter(d => site.doors[d].through !== 'out');
    for (const [seed, share] of [[1, 0], [2, 0.5], [3, 1]]) {
      g.fill(seed, share);
      done();
      g.rush.start();
      const lines = ins.map(() => 0);
      let t = 0, n = 0;
      for (; t < 1500; t += DT) {
        const on = g.auto(DT, false), moves = stepRun(DT, () => { n++; });
        ins.forEach((d, i) => { lines[i] = Math.max(lines[i], street.doors[d].wait.length); });
        if (Math.round(t / DT) % 5 === 0) { check?.(t); lost(); }
        if (!on && !moves) break;
      }
      if (process.env.RATE) console.log(`# rush at ${share}: ${n} cars came in ${t.toFixed(0)} s, lines ${lines}`);
      assert.ok(!g.rush.on() && t < 1500, `the rush at ${share} ends`);
      // A quick garage takes the first car in before the last one of the line shows.
      assert.ok(lines.every(n => n >= site.line && n <= site.line + 1), lines.join());
      assert.ok(ins.every(d => street.doors[d].wait.length === 1), 'one car waits at each way in');
    }
  });
}
