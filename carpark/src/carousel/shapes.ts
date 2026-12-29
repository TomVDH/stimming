// Round parts: arcs, bands and boxes that are drawn at the front, then turned to an angle.
import { type BufferGeometry, Color, Vector2 } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { box, coat, dress, rise, steel } from '../scene/steel.ts';

/** The dull yellow of the machine parts. */
export const yellow = dress(new MeshStandardNodeMaterial({ color: new Color(0x8f6c1e) }), coat);
/** The dark plate between the cars. */
export const plate = dress(new MeshStandardNodeMaterial({ color: new Color(0x565b5d), metalness: 0.5 }), steel);

/** An arc in plan from angle a to angle b. The plan's y is -z. */
export const arc = (r: number, a: number, b: number, n = Math.max(1, Math.ceil(Math.abs(b - a) * (6 + 2 * r)))) =>
  Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return new Vector2(r * Math.sin(t), -r * Math.cos(t)); });
/** A band between two radii and two angles, as a block between two heights. */
export const band = (r0: number, r1: number, a: number, b: number, low: number, high: number) => rise([...arc(r1, a, b), ...arc(r0, a, b).reverse()], low, high);
/** A full round of a band. */
export const hoop = (r0: number, r1: number, low: number, high: number) => [0, Math.PI].map(a => band(r0, r1, a, a + Math.PI, low, high));
/** Adds a box that is drawn at the front, then turned to angle a. Its z is the way out from the middle. */
export function at(list: BufferGeometry[], a: number, w: number, h: number, d: number, x: number, y: number, z: number) {
  box(list, w, h, d, x, y, z);
  list[list.length - 1].rotateY(a);
}
