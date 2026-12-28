// The hour that the viewer chose for this place. The light opens at it.
import { hourOf, savedHour } from '../hours.ts';
import type { Choice } from '../hours.ts';
import { TOY } from './setup.ts';

/** The place opens in the running day, as the others do. The hour says how the commuter train runs. */
export const FIRST_HOUR: Choice = savedHour(TOY);
export const OPENS = hourOf(FIRST_HOUR);
