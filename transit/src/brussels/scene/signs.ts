// The signs: the shared boards, screens and road signs, where signs.ts has them.
import { makeBoards } from '../../scene/boards.ts';
import { BOARDS, footOf, ROAD_SIGNS, SCREENS } from '../signs.ts';
import { PARTS } from './grey.ts';

const { board, screen, roadSign } = makeBoards(PARTS);
/** Adds all signs. The platforms of the trams lie higher than the pavement. */
export function signs() {
  BOARDS.forEach(board);
  SCREENS.forEach(screen);
  for (const s of ROAD_SIGNS) { const foot = footOf(s); roadSign(s, foot, foot > 0.2 ? 'tram' : 'bus'); }
}
