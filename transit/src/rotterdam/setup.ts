// The page: the shared diorama stage.
import { makeStage } from '../../../shared/diorama/stage.js';

/** This place keeps its own settings. Its picture starts from the values of all places (fx-presets.js). */
export const TOY = 'rotterdam';
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
