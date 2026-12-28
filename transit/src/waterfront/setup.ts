// The page: the shared diorama stage.
import { makeStage } from '../../../shared/diorama/stage.js';

/** This place keeps its own settings. It has no row in fx-presets.js yet: the shared effects run at their defaults. */
export const TOY = 'waterfront';
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
