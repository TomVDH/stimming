// The ground: the soil in its layers, the round concrete walls, the pavement and the street.
// Each merged mesh has its points in world metres.
import { type BufferGeometry, Vector2 } from 'three';
import { cast } from '../scene/cast.ts';
import { behind, soil } from '../scene/soil.ts';
import { box, rise, weld } from '../scene/steel.ts';
import { blocks } from '../scene/world.ts';
import { CUT, DEEP, INNER, LEVELS, levelY, MID, OUTER, SOIL, STREET } from './dims.ts';

// The pavement's lower face, and the bottom plate's thickness.
const CAP = -0.3, PLATE = 0.5, GAP = 0.025;

// The part of a shaft's circle behind the cut, from left to right.
const arc = (mid: number, r: number) => behind(r, CUT, mid);
const f = CUT, b = -SOIL.back, h = SOIL.half;
blocks.push(weld([
  rise([new Vector2(-h, -f), ...MID.flatMap(m => arc(m, OUTER)), new Vector2(h, -f), new Vector2(h, b), new Vector2(-h, b)], DEEP - PLATE, CAP),
  rise([new Vector2(-h, -f), new Vector2(h, -f), new Vector2(h, b), new Vector2(-h, b)], SOIL.low, DEEP - PLATE),
], soil));

// The walls, the bottom plates, and a ledge at each level.
const ring = (m: number, r: number, low: number, high: number) => rise([...arc(m, OUTER), ...arc(m, r).reverse()], low, high);
weld(MID.flatMap(m => [
  ring(m, INNER, DEEP, CAP),
  rise(arc(m, OUTER), DEEP - PLATE, DEEP),
  ...Array.from({ length: LEVELS }, (_, l) => ring(m, INNER - 0.09, levelY(l) - 0.24, levelY(l) - 0.06)),
]), cast);

// The pavement has a hole over each lift. Behind it, the street runs into the distance.
const slab: BufferGeometry[] = [], HOLE = 1.5, BACK = -3.0, SLAB = 6, ROAD = 66;
const pave = (x0: number, x1: number, z0: number, z1: number) => box(slab, x1 - x0 - GAP, STREET - CAP, z1 - z0 - GAP, (x0 + x1) / 2, (STREET + CAP) / 2, (z0 + z1) / 2);
const edges = [-h, ...MID.flatMap(m => [m - HOLE, m + HOLE]), h];
for (let i = 0; i < edges.length; i += 2) pave(edges[i], edges[i + 1], BACK, CUT);
pave(-h, 0, SOIL.back, BACK);
pave(0, h, SOIL.back, BACK);
for (let i = 0; i < ROAD / SLAB; i++) box(slab, 2 * h, 0.4, SLAB - GAP, 0, STREET - 0.2, SOIL.back - (i + 0.5) * SLAB);
weld(slab, cast);
