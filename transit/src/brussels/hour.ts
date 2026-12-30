// The hour that the viewer chose for this place. The streets and the light both open at it.
import { hourOf, savedHour } from '../hours.ts';
import { TOY } from './setup.ts';

export const FIRST_HOUR = savedHour(TOY);
export const OPENS = hourOf(FIRST_HOUR);
