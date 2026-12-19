// The block round the shop: the flat above, its stair, the houses, the lamps.
// Blockout: plain boxes at true size.
import { Group } from 'three/webgpu';
import { FRONT, HOUSE, PARKED, POSTS } from '../measures.ts';
import { M, bake, box, cornice, win } from './kit.ts';
import { car, curvedStair, house, lamp, person } from './things.ts';

export function createStreet(): Group {
  const g = new Group(), front = new Group(), side = new Group(), { side: S, h: H, floor2: F } = HOUSE;
  // On the side street, local +x runs to -z.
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
  house(front, -18, -a, { brick: M.brickL, lit: [M.dark, M.warm, M.dark, M.dark, M.dim] });
  house(front, -27, -18.05, { brick: M.brickR, h: 7.3, lit: [M.dark, M.dark, M.warm], stair: -1 });
  house(front, -40, -27.05, { brick: M.grey, lit: [M.dark, M.dim] });
  house(side, a, 18, { brick: M.brickR, h: 6.8, lit: [M.dim, M.dark, M.dark, M.dark, M.warm], stair: 1 });
  house(side, 18.05, 27, { brick: M.brickL, h: 7.4, lit: [M.dark, M.warm] });
  house(side, 27.05, 40, { brick: M.brick, lit: [M.dark, M.dark, M.dim] });
  const { front: [f0, f1], side: [s0, s1], line } = POSTS;
  lamp(front, f0, line, { k: 130 });
  lamp(front, f1, line, { k: 90 });
  lamp(side, s0, line, { shadow: true, dx: -0.6 });
  lamp(side, s1, line, { k: 90 });
  car(g, -13.5, 4.5); car(g, -19.2, 4.5);
  for (const z of [PARKED.z, -14, -19.6]) car(g, PARKED.x, z, Math.PI / 2);
  person(g, 2.3, 0.02, 2.2, -Math.PI * 0.75, { coat: M.coat2 });
  person(g, -4.9, 0.02, 1.6, -Math.PI / 2, { box: true });
  return bake(g);
}
