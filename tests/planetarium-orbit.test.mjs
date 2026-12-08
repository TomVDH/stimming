// Planetarium: every card's lit orbit, centre and distance label.
// Run: node --test tests/planetarium-orbit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { worldOrbit, moonOrbit, orbitRadius, PLANET_AU, SOLAR_IDS } from '../planetarium/src/ui/orbit.ts';
import { farOrbit } from '../planetarium/src/ui/farorbit.ts';
import { orbitsOf } from '../planetarium/src/world/moons.ts';
import { WORLDS } from '../planetarium/src/world/bodies.ts';
import { STARS } from '../planetarium/src/world/stars.ts';

globalThis.document = {
  createElementNS: (_ns, tag) => ({
    tag,
    attrs: {},
    children: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    append(...nodes) { this.children.push(...nodes); },
  }),
};

const expected = {
  mercury: { lit: 0, centre: 'sun', label: '0.387 AU' },
  venus: { lit: 1, centre: 'sun', label: '0.723 AU' },
  earth: { lit: 2, centre: 'sun', label: '1 AU' },
  mars: { lit: 3, centre: 'sun', label: '1.52 AU' },
  jupiter: { lit: 4, centre: 'sun', label: '5.2 AU' },
  saturn: { lit: 5, centre: 'sun', label: '9.58 AU' },
  uranus: { lit: 6, centre: 'sun', label: '19.2 AU' },
  neptune: { lit: 7, centre: 'sun', label: '30.1 AU' },
  pluto: { lit: 8, centre: 'sun', label: '39.5 AU' },
  moon: { lit: 0, centre: 'world', label: '384,400 km' },
  phobos: { lit: 0, centre: 'world', label: '9,375 km' },
  io: { lit: 0, centre: 'world', label: '421,800 km' },
  europa: { lit: 1, centre: 'world', label: '671,100 km' },
  ganymede: { lit: 2, centre: 'world', label: '1,070,400 km' },
  callisto: { lit: 3, centre: 'world', label: '1,882,700 km' },
  enceladus: { lit: 1, centre: 'world', label: '237,948 km' },
  dione: { lit: 3, centre: 'world', label: '377,396 km' },
  rhea: { lit: 4, centre: 'world', label: '527,108 km' },
  titan: { lit: 5, centre: 'world', label: '1,221,870 km' },
  mimas: { lit: 0, centre: 'world', label: '185,539 km' },
  triton: { lit: 0, centre: 'world', label: '354,800 km' },
  charon: { lit: 0, centre: 'world', label: '19,596 km' },
  kelt9b: { lit: 0, centre: 'star', label: '0.0337 AU' },
  tres2b: { lit: 0, centre: 'star', label: '0.0357 AU' },
  ltt9779b: { lit: 0, centre: 'star', label: '0.0168 AU' },
  wasp12b: { lit: 0, centre: 'star', label: '0.0234 AU' },
};

const farStars = { kelt9b: 'kelt9', tres2b: 'tres2', ltt9779b: 'ltt9779', wasp12b: 'wasp12' };
const solar = new Set(SOLAR_IDS);

function figureOf(id) {
  if (solar.has(id)) return worldOrbit(id, WORLDS[id].au, WORLDS[id].colour);
  if (id === 'moon') return moonOrbit([384400], 0, WORLDS[id].colour);
  if (WORLDS[id].parent) {
    const orb = orbitsOf(id);
    assert.ok(orb, `${id} has no parent orbit list`);
    return moonOrbit(orb.km, orb.lit, WORLDS[id].colour);
  }
  return farOrbit(STARS[farStars[id]], WORLDS[id].au, WORLDS[id].colour);
}

function inspect(mark) {
  const circles = mark.node.children;
  const orbits = circles.filter(n => n.attrs.class?.split(' ').some(c => c === 'pl-orb' || c === 'pl-orb-lit'));
  const lit = orbits.findIndex(n => n.attrs.class.split(' ').includes('pl-orb-lit'));
  const centre = circles.find(n => n.attrs.class === 'pl-orb-centre');
  return {
    lit,
    centre: centre ? (Number(centre.attrs.r) === 3 ? 'sun' : 'world') : 'star',
    label: mark.label,
  };
}

test('the audit covers every body', () => {
  assert.deepEqual(Object.keys(expected).sort(), Object.keys(WORLDS).sort());
});

for (const id of Object.keys(WORLDS)) {
  test(`${id}: lit orbit, centre kind and label`, () => {
    assert.deepEqual(inspect(figureOf(id)), expected[id]);
  });
}

test('Pluto lights the outer dashed dwarf orbit at the scale edge', () => {
  const mark = figureOf('pluto');
  const pluto = mark.node.children.find(n => n.attrs.class?.includes('pl-orb-dwarf'));
  assert.ok(pluto);
  assert.ok(pluto.attrs.class.includes('pl-orb-lit'));
  assert.equal(Number(pluto.attrs.r), 44);
  assert.equal(orbitRadius(PLANET_AU.at(-1)), 44);
});

test('existing AU callers light the same world without exact matches', () => {
  for (const id of SOLAR_IDS) {
    const mark = worldOrbit(WORLDS[id].au, WORLDS[id].colour);
    assert.deepEqual(inspect(mark), expected[id]);
  }
});

test('each moon card contains all major moon orbits in its parent record', () => {
  const counts = { phobos: 2, io: 4, europa: 4, ganymede: 4, callisto: 4, enceladus: 7, dione: 7, rhea: 7, titan: 7 };
  for (const [id, count] of Object.entries(counts)) {
    const orb = orbitsOf(id);
    assert.equal(orb.km.length, count, id);
    assert.equal(orb.km[orb.lit].toLocaleString('en') + ' km', expected[id].label);
  }
});
