// Film and the Colour grade: the shared looks of a diorama.
import { fxValues } from '../../../shared/fxrows.js';
import { GRADE_FX } from '../../../shared/grade-fx.js';
import { makeLook } from '../../../shared/diorama/film.js';
import { makeGrade } from '../../../shared/diorama/grade.js';
import { camera } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { look } from './view.ts';

/** The grade. It must stand before the first material compiles. The Dev sheet (?dev) edits GRADE.values. */
export const GRADE = makeGrade(renderer, fxValues(GRADE_FX, TOY));
export const FILM = makeLook({ toy: TOY, renderer, camera, look, held: STAGE.held });
