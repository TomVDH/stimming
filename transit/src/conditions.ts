// The hub's weather state, on the shared conditions (pure). The rain and any cloud take the same wind.
import { makeConditions } from '../../shared/conditions.js';

/** The wind blows across the block. */
export const hubConditions = (storm = 0, fog = 0) => makeConditions({ storm, fog, direction: { x: 0.82, z: -0.57 } });
