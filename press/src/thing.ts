// The thing on the bed and the press state round it.
import { canLoad, CAN, layout, LIP } from './can.ts';
import { makePress } from './ram.ts';
import type { Thing } from './ram.ts';
import { canMesh, newCan, shape } from './scene/canmesh.ts';

export const press = makePress();
// The can: lid lip to foot, its saw-tooth load, a small spring-back.
export const thing: Thing = { h: CAN.h + LIP, load: d => canLoad(d, layout()), spring: 0.01 };
let drawn = -1;

// A fresh can on the bed; the ram keeps its height.
export function fresh() {
  thing.h = CAN.h + LIP;
  press.dmax = 0;
  press.F = 0;
  newCan();
  drawn = 0;
  canMesh.visible = true;
}
// Bend the mesh only when the crush depth changed.
export function show(d: number) {
  if (Math.abs(d - drawn) < 1e-5) return;
  drawn = d;
  shape(d);
}
