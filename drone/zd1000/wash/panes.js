import { WALL } from './layout.js';

export const BAYS = Math.round(WALL.w / WALL.bay);
export const FLOORS = Math.round(WALL.h / WALL.floor);
export const SAMPLES = 256;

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

// A new floor must not inherit the previous tenant's clean panes.
export function renewPanes(times, oldBase, base) {
  for (let row = 0; row < FLOORS; row++) {
    const floor = base + ((row - base) % FLOORS + FLOORS) % FLOORS;
    if (floor < oldBase || floor >= oldBase + FLOORS)
      times.fill(0, row * BAYS, (row + 1) * BAYS);
  }
}
