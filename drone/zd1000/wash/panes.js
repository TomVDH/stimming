import { WALL } from './layout.js';

export const BAYS = Math.round(WALL.w / WALL.bay);
export const FLOORS = Math.round(WALL.h / WALL.floor);
export const SAMPLES = 256;
export const ALL = (1 << BAYS) - 1;

export function floorForRow(row, base) {
  return base + ((row - base) % FLOORS + FLOORS) % FLOORS;
}

// Each row holds one pane. Black samples have no visible film.
export function scorePanes(bytes, times, now, finish) {
  for (let i = 0; i < times.length; i++) {
    if (times[i]) continue;
    let clean = 0;
    for (let j = 0; j < SAMPLES; j++) {
      if (bytes[(i * SAMPLES + j) * 4] < 31) clean++;
    }
    if (clean / SAMPLES < 0.97) continue;
    times[i] = now + 1;
    finish(i);
  }
}

// Restore finished panes without replaying their glints.
export function renewPanes(times, oldBase, base, history) {
  for (let row = 0; row < FLOORS; row++) {
    const floor = floorForRow(row, base);
    if (floor >= oldBase && floor < oldBase + FLOORS) continue;
    const mask = history?.get(floor) ?? 0;
    for (let bay = 0; bay < BAYS; bay++)
      times[row * BAYS + bay] = mask & (1 << bay) ? 1 : 0;
  }
}
