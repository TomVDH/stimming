// Test hooks for QA in the pane; ?qa turns them on.
import { qs, renderer } from './setup.ts';
import { iso, scene, top } from './world.ts';
import { draw } from './loop.ts';

if (qs.has('qa')) Object.assign(window, { __qa: { scene, top, iso, renderer, draw } });
