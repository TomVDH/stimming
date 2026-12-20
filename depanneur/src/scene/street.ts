// The block round the shop: the flat above, its stair, the houses, the cars, the lamps, the trees.
// The flat is a blockout: plain boxes at true size.
import { Group, Mesh } from 'three/webgpu';
import { float, normalGeometry } from 'three/tsl';
import { CASTS, LEVEL } from '../light.ts';
import { FRONT, HOUSE, HYDRANT, PARKED, POSTS, SIGNPOST } from '../measures.ts';
import { M, bake, box, cornice, win } from './kit.ts';
import type { SnowLook } from '../snow/look.ts';
import { roofSites, walkSites, type Site } from '../snow/crystals.ts';
import { PAINT, car } from './cars.ts';
import { BRICK, house } from './houses.ts';
import { curvedStair, hydrant, lamp, noParking, person, tree } from './things.ts';

export interface Street {
  group: Group;
  sites: Site[];
  /** Takes the lamps' level from LEVEL. */
  dim(): void;
}

/** look gives the ground's own snow, for what lies on the cars. */
export function createStreet(look: SnowLook): Street {
  const g = new Group(), near = new Group(), front = new Group(), side = new Group(), { side: S, h: H, floor2: F } = HOUSE;
  // On the side street, local +x runs to -z.
  // A baked mesh keeps world normals: its slope comes from them.
  const up = normalGeometry.normalize(), snow = look({ depth: float(1), around: float(1), loose: float(0), slope: up.xz.div(up.y.max(0.15)).negate() });
  side.rotation.y = Math.PI / 2;
  g.add(front, side);

  // The flat above keeps its square corner over the door.
  box(g, M.brick, [-S, 0], [F, H], [-S, 0]);
  box(g, M.brick, [-S, -FRONT], [0, F], [-S, 0]);
  box(g, M.brick, [-FRONT, 0], [0, F], [-S, -FRONT]);
  cornice(front, -S, 0, H, S);
  cornice(side, -0.24, S, H, 0);
  for (const [x, pane] of [[-1.7, M.dark], [-4.4, M.tv]] as const) win(front, x, 4.5, 1, 1.75, pane);
  for (const [x, pane] of [[1.7, M.dark], [4.4, M.dark], [7.8, M.warm]] as const) win(side, x, 4.5, 1, 1.75, pane);
  // The flat's own door, its landing and its stair down to the walk.
  box(front, M.black, [-9.1, -8.2], [F, 5.9], [0, 0.05]);
  box(front, M.iron, [-9.45, -8], [F - 0.14, F - 0.02], [0, 1.15]);
  box(front, M.snow, [-9.4, -8.05], [F - 0.02, F + 0.07], [0.2, 1.1]);
  for (let x = -9.45; x < -7.95; x += 0.18) box(front, M.iron, [x, x + 0.025], [F, F + 0.95], [1.1, 1.125]);
  box(front, M.iron, [-9.45, -8], [F + 0.92, F + 0.97], [1.09, 1.14]);
  curvedStair(front, -8, 0.6, 1.1, F - 0.06);

  // Row houses down each street, into the snow.
  const a = S + 0.05;
  house(front, -18, -a, { brick: BRICK.tan, lit: [M.dark, M.warm, M.dark, M.dark, M.dim, M.dark], balcony: [1], tin: 'green' });
  house(front, -27, -18.05, { brick: BRICK.red, h: 7.3, lit: [M.dark, M.dark, M.warm], stair: -1, tin: 'cream' });
  house(front, -40, -27.05, { brick: BRICK.brown, lit: [M.dark, M.dim], tin: 'red' });
  house(side, a, 18, { brick: BRICK.red, h: 6.8, lit: [M.dim, M.dark, M.dark, M.dark, M.dark, M.warm], stair: 1, tin: 'cream' });
  house(side, 18.05, 27, { brick: BRICK.tan, h: 7.4, lit: [M.dark, M.warm], balcony: [1], tin: 'green' });
  house(side, 27.05, 40, { brick: BRICK.brown, lit: [M.dark, M.dark, M.dim], tin: 'red' });
  const { line, frontK, sideK } = POSTS;
  const lamps = POSTS.front.map((x, i) => lamp(front, x, line, { k: frontK[i] }));
  // The lamp nearest the shop on the side street casts the shadows.
  lamps.push(...POSTS.side.map((x, i) => lamp(side, x, line, i ? { k: sideK[i] } : { k: sideK[i], shadow: true, dx: -0.6 })));
  for (const [x, seed] of [[-15.4, 3], [-21.6, 8]]) tree(front, x, 2.5, seed);
  for (const [x, seed] of [[13, 5], [19.2, 2]]) tree(side, x, 2.5, seed);
  hydrant(front, HYDRANT.x, HYDRANT.z);
  noParking(front, SIGNPOST.x, SIGNPOST.z, 0.7);
  noParking(side, 15.2, 3.2, -0.7);
  // Parked cars, close together along the kerb.
  car(g, -14.2, 4.5, 0, { shape: 'tall', paint: PAINT.grey, snow, deep: 0.24, seed: 2 });
  car(g, -19.4, 4.5, 0, { shape: 'sedan', paint: PAINT.navy, snow, deep: 0.2, seed: 3 });
  car(g, -24.6, 4.5, 0, { shape: 'hatch', paint: PAINT.sand, snow, seed: 4 });
  car(g, PARKED.x, -12.7, Math.PI / 2, { shape: 'tall', paint: PAINT.navy, snow, deep: 0.26, seed: 5 });
  car(g, PARKED.x, -17.9, Math.PI / 2, { shape: 'sedan', paint: PAINT.sand, snow, seed: 6 });
  car(g, PARKED.x, -23, Math.PI / 2, { shape: 'hatch', paint: PAINT.green, snow, seed: 7 });
  // These stand in the shop's beams: they throw a shadow there.
  car(near, PARKED.x, PARKED.z, Math.PI / 2, { shape: 'hatch', paint: PAINT.red, snow, near: true, wipers: true });
  person(near, 2.3, 0.02, 2.2, -Math.PI * 0.75, { coat: M.coat2 });
  person(near, -4.9, 0.02, 1.6, -Math.PI / 2, { box: true });
  bake(g);
  for (const m of bake(near).children) m.layers.enable(CASTS);
  g.add(near);
  const sites = walkSites();
  g.traverse(m => {
    if (m instanceof Mesh && (m.material === snow || m.material === M.snow)) {
      roofSites(sites, m.geometry.getAttribute('position').array, m.material === snow);
    }
  });
  const full = lamps.map(l => l.intensity), head = M.lamp.color.clone();
  return {
    group: g, sites,
    dim() {
      lamps.forEach((l, i) => { l.intensity = full[i] * LEVEL.street.value; });
      M.lamp.color.copy(head).multiplyScalar(LEVEL.street.value);
    },
  };
}
