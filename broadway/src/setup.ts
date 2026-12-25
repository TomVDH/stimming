// The page: the shared diorama stage.
import { makeStage } from '../../shared/diorama/stage.js';

export const TOY = 'broadway';
export const STAGE = makeStage();
export const { stage, renderer } = STAGE;
