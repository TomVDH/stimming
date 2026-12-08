// Test hooks for QA in the pane; ?qa turns them on.
import { qs, renderer } from './setup.ts';
import { boostAt, iso, qaCrowd, scene, stepWorld, top } from './world.ts';
import { draw } from './loop.ts';

// run(s) steps the sim by s seconds and draws, for a hidden pane.
const run = (s: number) => { for (let t = 0; t < s; t += 0.1) stepWorld(0.1); draw(); };
if (qs.has('qa')) Object.assign(window, { __qa: { scene, top, iso, renderer, draw, run, crowd: qaCrowd, boost: boostAt } });
