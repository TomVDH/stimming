// Spike: the 2D fluid steam at the highest grid: 640 x 320 cells, 2.5 m each.
import { bootCooling } from './scene.ts';
import { fluid2dSteam } from './steam-fluid2d.ts';

void bootCooling('cooling', fluid2dSteam({ width: 640, height: 320, jacobi: 40, vorticity: 2.2 }));
