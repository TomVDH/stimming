// The page: the shared diorama stage.
import { makeStage } from '../../../shared/diorama/stage.js';

/** This place keeps its own settings and its own row in fx-presets.js. */
export const TOY = 'brussels';
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
let there = false;
try { there = localStorage.getItem(`stimming.${TOY}.market`) === '1'; } catch { /* storage is off */ }
/** True when the viewer left the Sunday market on. It starts off. */
export const FIRST_MARKET = there;
