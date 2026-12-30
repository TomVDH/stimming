// What each house on the square looks like, read by eye from Street View (April 2026). Pure: no three.js here.
// The outlines and the heights come from the map. No names and no signs.

/** A colour as shares of the tone's own red, green and blue. */
export type Tint = readonly [r: number, g: number, b: number];
/** The windows of a front. tall: one for each bay. wide: a row of panes. frame: glass from side to side in a frame. panels: glass and coloured fields in a dark frame. pairs: two narrow ones. */
export type Panes = 'tall' | 'wide' | 'frame' | 'panels' | 'pairs';
/** One house. storeys counts those over the street floor, and bays the windows side by side on its front. arches: the street floor has round windows.
 * foot is the colour of its shop front, or null for a wall with windows. dark: the window frames are dark. rise is how high the roof's slopes climb. */
export interface Look { wall: 'cream' | 'brick'; tint: Tint; storeys: number; bays: number; panes: Panes; roof: 'flat' | 'gable' | 'hip'; tiles?: 0 | 1 | 2; foot: Tint | null; dark?: boolean; arches?: boolean; rise?: number }

const WHITE: Tint = [1.28, 1.32, 1.45], CREAM: Tint = [1.15, 1.02, 0.78], GREY: Tint = [0.72, 0.77, 0.8], SAGE: Tint = [0.62, 0.68, 0.6], PINK: Tint = [1.05, 0.68, 0.68], STONE: Tint = [1.1, 1.06, 1];
const RED: Tint = [1, 1, 1], DARKRED: Tint = [0.62, 0.55, 0.6], BROWN: Tint = [1.15, 2.6, 2.5], OCHRE: Tint = [2.1, 5.4, 4.4];
const BLACK: Tint = [0.12, 0.12, 0.13], SLATE: Tint = [0.3, 0.33, 0.37], LIGHT: Tint = [0.9, 0.92, 0.98], WINE: Tint = [0.5, 0.12, 0.12], GREEN: Tint = [0.16, 0.24, 0.19];
const look = (wall: Look['wall'], tint: Tint, storeys: number, bays: number, panes: Panes, roof: Look['roof'], foot: Tint | null, more: Partial<Look> = {}): Look => ({ wall, tint, storeys, bays, panes, roof, foot, ...more });
/** The looks by the houses' places in map.ts. */
export const LOOKS: Record<number, Look> = {
  // West of the square: a large dark brick office, a white row, a new pale house, brown brick, and the white corner.
  3: look('brick', DARKRED, 4, 5, 'pairs', 'flat', SLATE, { dark: true }), 4: look('cream', WHITE, 2, 4, 'tall', 'gable', null, { tiles: 0 }), 5: look('cream', WHITE, 2, 5, 'tall', 'gable', null, { tiles: 0 }),
  6: look('cream', [0.9, 0.93, 0.95], 3, 4, 'wide', 'flat', LIGHT), 7: look('brick', BROWN, 3, 3, 'wide', 'hip', BLACK, { tiles: 1 }), 11: look('cream', WHITE, 3, 3, 'tall', 'gable', null, { tiles: 2 }), 12: look('cream', WHITE, 3, 4, 'tall', 'hip', SLATE, { tiles: 2 }),
  // Between the two streets: the yellow corner house, a narrow white one with balconies, beige, white with dark bands, and the tall pale flats.
  14: look('cream', CREAM, 2, 3, 'tall', 'hip', CREAM, { tiles: 1, dark: true, rise: 4.8 }), 15: look('cream', CREAM, 2, 3, 'tall', 'gable', null, { tiles: 1 }), 13: look('cream', GREY, 3, 2, 'wide', 'flat', null),
  16: look('cream', WHITE, 3, 3, 'tall', 'gable', WINE, { tiles: 2, dark: true }), 17: look('cream', [0.95, 0.84, 0.66], 2, 3, 'tall', 'gable', SLATE, { tiles: 2, dark: true }), 18: look('cream', WHITE, 2, 3, 'tall', 'gable', BLACK, { tiles: 2, dark: true }),
  20: look('cream', STONE, 4, 6, 'wide', 'flat', LIGHT, { dark: true }),
  // The street to the centre, from the corner on.
  26: look('cream', WHITE, 2, 3, 'tall', 'hip', SLATE, { tiles: 2 }), 24: look('brick', BROWN, 2, 3, 'tall', 'gable', GREY, { tiles: 1 }), 25: look('cream', WHITE, 2, 3, 'tall', 'gable', BLACK, { tiles: 2 }), 27: look('brick', DARKRED, 2, 3, 'tall', 'gable', null, { tiles: 2, dark: true }),
  28: look('cream', WHITE, 2, 3, 'tall', 'gable', GREEN, { tiles: 2, dark: true }), 32: look('cream', SAGE, 2, 2, 'frame', 'flat', GREEN, { dark: true }), 33: look('cream', SAGE, 2, 3, 'tall', 'flat', GREEN), 35: look('brick', RED, 2, 3, 'tall', 'gable', null, { tiles: 2 }),
  38: look('cream', STONE, 3, 2, 'tall', 'flat', GREY), 37: look('cream', CREAM, 2, 3, 'tall', 'gable', LIGHT, { tiles: 1 }), 36: look('brick', RED, 3, 4, 'tall', 'flat', null),
  // The station street, from the white corner to the right.
  22: look('cream', WHITE, 2, 6, 'tall', 'hip', GREY, { tiles: 1, arches: true }), 21: look('cream', WHITE, 0, 2, 'tall', 'flat', WHITE, { arches: true }), 29: look('cream', WHITE, 0, 3, 'tall', 'flat', WHITE, { arches: true }),
  30: look('cream', SLATE, 3, 5, 'panels', 'flat', BLACK, { dark: true }), 31: look('cream', WHITE, 2, 3, 'tall', 'gable', LIGHT, { tiles: 1 }), 34: look('cream', WHITE, 2, 3, 'tall', 'gable', GREY, { tiles: 2, dark: true }), 39: look('cream', PINK, 2, 3, 'tall', 'flat', BLACK),
  42: look('brick', OCHRE, 4, 1, 'frame', 'flat', SLATE), 43: look('cream', WHITE, 2, 4, 'tall', 'gable', SLATE, { tiles: 2, dark: true }), 44: look('cream', STONE, 2, 3, 'tall', 'gable', null, { tiles: 2, dark: true }), 45: look('brick', OCHRE, 3, 2, 'wide', 'flat', SLATE, { dark: true }),
  46: look('brick', [1.15, 1.15, 1], 2, 3, 'tall', 'hip', null, { tiles: 2 }), 49: look('cream', WHITE, 2, 3, 'tall', 'gable', LIGHT, { tiles: 2 }), 52: look('brick', BROWN, 4, 4, 'tall', 'flat', BROWN), 51: look('cream', WHITE, 2, 3, 'tall', 'gable', null, { tiles: 2 }), 55: look('cream', WHITE, 3, 2, 'frame', 'flat', SLATE),
  // The side street at the right end: brick houses with wide white windows.
  56: look('brick', BROWN, 2, 2, 'wide', 'flat', null), 57: look('cream', GREY, 2, 2, 'wide', 'flat', null), 58: look('brick', RED, 2, 2, 'wide', 'flat', null), 59: look('brick', [0.8, 0.95, 1], 1, 2, 'wide', 'gable', null, { tiles: 1 }),
  60: look('brick', RED, 2, 2, 'wide', 'gable', null, { tiles: 1 }), 61: look('brick', OCHRE, 2, 1, 'frame', 'flat', null), 62: look('brick', DARKRED, 2, 1, 'wide', 'flat', null), 63: look('brick', RED, 2, 2, 'wide', 'flat', null),
};
/** The houses behind have no front to see: plain brick and plaster in turn. */
const BACKS: Look[] = [look('brick', RED, 2, 3, 'tall', 'gable', null, { tiles: 0 }), look('cream', STONE, 2, 3, 'tall', 'gable', null, { tiles: 2 }), look('brick', BROWN, 2, 3, 'tall', 'gable', null, { tiles: 1 })];
export const lookOf = (i: number): Look => LOOKS[i] ?? BACKS[i % BACKS.length];
/** The walls of the town behind, in turn: brick and plaster as in the streets that Street View shows. */
const WALLS: [Look['wall'], Tint][] = [['brick', RED], ['cream', WHITE], ['brick', DARKRED], ['cream', STONE], ['brick', OCHRE], ['cream', CREAM], ['brick', RED], ['brick', BROWN], ['cream', GREY], ['brick', [0.8, 0.95, 1]]];
/** The look of house i of the town behind: a guess from its height and the length of its front. No picture of these houses was read. */
export function townLook(i: number, high: number, long: number): Look {
  const [wall, tint] = WALLS[i * 7 % WALLS.length], roof = high < 7.5 || i % 5 === 0 ? 'flat' : 'gable';
  return look(wall, tint, Math.max(0, Math.round((high - (roof === 'flat' ? 0 : 3) - 3.6) / 3.3)), Math.max(1, Math.round(long / 2.6)), i % 4 === 1 ? 'wide' : 'tall', roof, null, { tiles: ([1, 2, 1, 0] as const)[i * 3 % 4] });
}
