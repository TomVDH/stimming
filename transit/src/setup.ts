// The page: the shared diorama stage.
import { makeStage } from '../../shared/diorama/stage.js';
import { moveSaved } from './saved.ts';

export const TOY = 'transit';
// Before the first module reads its values.
try { moveSaved(localStorage, TOY); } catch { /* storage is off */ }
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
