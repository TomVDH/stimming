// Load order: scene/pass runs first.
import './pass.ts';
import { COMMON } from './common.ts';
import { OUTSIDE } from './outside.ts';
import { TUNNEL } from './tunnel.ts';
import { LOT } from './lot.ts';
import { STATIONS } from './stations.ts';
import { PASS } from './pass.ts';

// The world, through the glass, in linear light. Glass effects come in the pane pass.
export const SCENE_FS = COMMON + OUTSIDE + TUNNEL + LOT + STATIONS + PASS;
