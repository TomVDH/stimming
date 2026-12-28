// The page: the shared diorama stage.
import { makeStage } from '../../../shared/diorama/stage.js';

/** This place keeps its own settings. Its shared effects start from the values of Transit hub in fx-presets.js. */
export const TOY = 'montreal';
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
