// Spike: an analytic plume with a noise volume, after Flare stack's smoke plume.
import { bootCooling } from './scene.ts';
import { analyticSteam } from './steam-analytic.ts';

void bootCooling('cooling', analyticSteam());
