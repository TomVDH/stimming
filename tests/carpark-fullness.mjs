// One test for every garage: it starts empty, half full or full, and no car is ever lost.
import test from 'node:test';
import assert from 'node:assert/strict';

const DT = 0.1, still = () => {};
/** Tests one garage. check: the garage's own rules. seconds: how long each Slow TV run is. most: the share of the pallets that have a car in a full garage. */
export async function fullness({ fill, fetch, stepRun, stepAuto, check, seconds = 1500, most = 0.98 }) {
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
}
