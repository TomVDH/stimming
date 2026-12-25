// The shared Colour grade as the last step of every material.
import { fxValues } from '../../../shared/fxrows.js';
import { GRADE_FX } from '../../../shared/grade-fx.js';
import { makeGrade } from '../../../shared/diorama/grade.js';
import { renderer, TOY } from '../setup.ts';

/** The grade. The Dev sheet (?dev) edits GRADE.values. */
export const GRADE = makeGrade(renderer, fxValues(GRADE_FX, TOY));
