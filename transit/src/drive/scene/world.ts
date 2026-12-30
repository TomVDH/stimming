// The scene, the camera and the lights: the shared diorama world. The sharp shadows follow the view along the street.
import { fxValues } from '../../../../shared/fxrows.js';
import { DAYLIGHT_FX } from '../../../../shared/diorama/day-fx.js';
import { makeWorld } from '../../../../shared/diorama/world.js';
import { BASE, BLOCK, LAND } from '../dims.ts';
import { TOY } from '../setup.ts';

/** The way to the afternoon sun on this map: south-west. */
export const SUN = [-52, 58, -56] as const;
// Vehicles, people and curbs cast through the shadow map. None of them stands higher.
const HIGH = Math.max(...LAND.high.flat()) + 5;
/** The scene. The Dev sheet (?dev) edits WORLD.values. */
export const WORLD = makeWorld({ low: [-50, 0, BLOCK.back], high: [190, HIGH, BLOCK.front], mid: [70, 0, 0], sun: SUN, rear: [600, 60, 260], values: fxValues(DAYLIGHT_FX, TOY) });
export const { scene, camera, fill, key } = WORLD;
// The far end of the street stays in the picture.
camera.far = 1700;
