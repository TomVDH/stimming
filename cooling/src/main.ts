// Cooling towers: a row of towers at dawn, far off across flat land.
// The steam is a 2D fluid in the plane of the towers.
import { bootCooling } from './scene.ts';
import { fluid2dSteam } from './steam-fluid2d.ts';

void bootCooling('cooling', fluid2dSteam({ width: 320, height: 160, jacobi: 20, vorticity: 1.6 }));
