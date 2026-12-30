// The shared vehicles in the block: one set for the road and the rails, with the block's fade and its cut.
import { fxValues } from '../../../shared/fxrows.js';
import { breath } from '../../../shared/breath.js';
import { SUBWAY } from '../dims.ts';
import { makeVehicles, plainRoom } from '../../../shared/vehicles/index.js';
import { VEHICLES_FX } from '../../../shared/vehicles/vehicles-fx.js';
import { renderer, TOY } from '../setup.ts';
import { CUT } from './grey.ts';
import { scene } from './world.ts';

/** Where the vehicles drive, for their reflections. The floors: the two subway lines, the street and the station. */
export const AREA = { lo: [-100, -140], hi: [100, 68], floors: SUBWAY ? [-19, -10, 6.5] : [6.5] } as const;
await breath();
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress: CUT.dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
