// The people's cards. Only the cyclists use them yet.
import { fxValues } from '../../../../shared/fxrows.js';
import type { Person } from '../../../../shared/diorama/crowd.js';
import { FOLK_FX } from '../../../../shared/diorama/folk-fx.js';
import { makePeople } from '../../../../shared/diorama/people.js';
import { COUNT } from '../cyclists.ts';
import { BASE } from '../dims.ts';
import { TOY } from '../setup.ts';
import { cyclistRiders } from './cyclists.ts';
import { CUT } from './grey.ts';
import { FOLK } from './light.ts';
import { scene } from './world.ts';

// The kit's cards need one figure of a crowd, and it stands under the soil.
const nobody = [{ x: 0, y: BASE - 40, z: 0, dx: 1, dz: 0, size: 1, build: 0, pose: 0, seed: 0, ph: 0, gait: 0, state: 'wait', seen: 0 } as unknown as Person];
/** The cards. The Dev sheet (?dev) edits FIGURES.values. */
export const FIGURES = makePeople({ scene, cut: CUT, folk: FOLK, crowd: { all: nobody, t: 0 }, count: 1 + COUNT, values: fxValues(FOLK_FX, TOY), more: cyclistRiders });
