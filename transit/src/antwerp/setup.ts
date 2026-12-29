// The page: the shared diorama stage.
import { makeStage } from '../../../shared/diorama/stage.js';

/** This place keeps its own settings. Its own values of the shared effects stand in fx-presets.js. */
export const TOY = 'antwerp';
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
