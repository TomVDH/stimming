// Film: the shared look of a diorama.
import { makeLook } from '../../shared/diorama/film.js';
import { camera } from './scene/world.ts';
import { renderer, STAGE, TOY } from './setup.ts';
import { look } from './view.ts';

export const FILM = makeLook({ toy: TOY, renderer, camera, look, held: STAGE.held });
