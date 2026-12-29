// The signs: the shared boards, screens and road signs, where signs.ts has them.
import { makeBoards } from '../../scene/boards.ts';
import { BOARDS, footOf, ROAD_SIGNS, SCREENS } from '../signs.ts';
import { PARTS } from './grey.ts';

const { board, screen, roadSign } = makeBoards(PARTS);
/** Adds all signs. */
export function signs() {
  BOARDS.forEach(board);
  SCREENS.forEach(screen);
  for (const s of ROAD_SIGNS) roadSign(s, footOf(s));
}
