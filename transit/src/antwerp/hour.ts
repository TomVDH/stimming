// The hour that the viewer chose for this place. The light opens at it.
import { hourOf, savedHour } from '../hours.ts';
import { TOY } from './setup.ts';

export const FIRST_HOUR = savedHour(TOY);
export const OPENS = hourOf(FIRST_HOUR);
