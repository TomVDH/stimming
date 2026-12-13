// Cooling towers spike: lit puffs at full count.
import { bootCooling } from './scene.ts';
import { puffSteam } from './steam-puffs.ts';

void bootCooling('cooling', puffSteam({ count: 2400, rate: 2.4, res: [800, 400] }));
