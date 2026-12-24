// The objects a player can drop: the one table behind the tray, the aim ring and the drop.
// Pure: no DOM, no three. A new object is one row here plus its preview in tools/previews.
import { testBlast } from './testblast.ts';
import { startMeteor, startCluster, TIERS } from './meteor.ts';
import { startTsunami } from './tsunami.ts';
import { startStrike, KINDS, BARRAGES, CANISTER } from './military.ts';
import type { Point } from './grid.ts';
import type { World } from './world.ts';
import type { BarrageId, StrikeId } from './military.ts';

// Where a drop lands; a row may add its own setting.
export type DropAt = Point & { r?: number };

export interface Droppable {
  readonly id: string;
  readonly name: string;
  readonly group: string;
  readonly r: number | null;
  readonly about: string;
  drop(w: World, at: DropAt): unknown;
}

const strike = (id: StrikeId) => (w: World, at: DropAt) => startStrike(w, id, at);
// A barrage reaches its ellipse plus one shell's blast.
const reach = (id: BarrageId) => BARRAGES[id].along + KINDS[BARRAGES[id].shell].r;

// r is the ring's radius in metres; null means the whole coast, so no ring shows.
const object = (id: string, name: string, group: string, r: number | null, about: string, drop: Droppable['drop']): Droppable => Object.freeze({ id, name, group, r, about, drop });

export const OBJECTS = Object.freeze([
  object('meteor', 'Meteorite', 'Sky', TIERS.medium.r, 'Something bright, coming in fast.', (w, at) => startMeteor(w, at)),
  object('meteor-small', 'Meteor shower', 'Sky', TIERS.small.spread[1], 'Several small ones, in a queue.', (w, at) => startCluster(w, at)),
  object('meteor-heavy', 'Big rock', 'Sky', TIERS.heavy.r, 'Slower, larger, regrettable.', (w, at) => startMeteor(w, { ...at, tier: 'heavy' })),
  object('rod', 'Orbital rod', 'Sky', KINDS.rod.r, 'Tungsten, from very high up.', strike('rod')),
  object('test-blast', 'Dynamite', 'Ground', 60, 'No waiting. Bang.', (w, at) => testBlast(w, at)),
  object('tsunami', 'Tsunami', 'Ground', null, 'The sea leaves. Then it comes back.', (w, at) => startTsunami(w, at)),
  object('shell-105', 'Small shell', 'Guns', KINDS['shell-105'].r, 'A short whistle, then a hole.', strike('shell-105')),
  object('shell-300', 'Large shell', 'Guns', KINDS['shell-300'].r, 'The same, but with feeling.', strike('shell-300')),
  object('precision', 'Three in one', 'Guns', reach('precision'), 'Three shells, one address.', strike('precision')),
  object('barrage-light', 'Light barrage', 'Guns', reach('barrage-light'), 'Ten seconds of bad luck.', strike('barrage-light')),
  object('barrage-heavy', 'Heavy barrage', 'Guns', reach('barrage-heavy'), 'The big guns, all of them.', strike('barrage-heavy')),
  object('barrage-smoke', 'Smoke', 'Guns', reach('barrage-smoke'), 'A very large fog, on purpose.', strike('barrage-smoke')),
  object('lgb', 'Guided bomb', 'Air', KINDS.lgb.r, 'A jet, a dot, a hole.', strike('lgb')),
  object('cluster', 'Cluster bomb', 'Air', CANISTER.along, 'One becomes a great many.', strike('cluster')),
]);

const byId = new Map(OBJECTS.map((o) => [o.id, o]));
export const objectOf = (id: string): Droppable | null => byId.get(id) ?? null;

// Drops an object on the world at a ground point.
export function dropObject(w: World, id: string, { x, z }: Point) {
  const o = objectOf(id);
  if (!o) throw new Error(`unknown object "${id}"`);
  return o.drop(w, { x, z });
}
