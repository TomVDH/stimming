// The pointer speed over its last 80 ms. No DOM, so a test can load it.
export const WINDOW = 80;

export interface Sample { t: number; y: number }

// Adds a sample and drops those the window no longer needs.
export function push(list: Sample[], t: number, y: number) {
  list.push({ t, y });
  while (list.length > 2 && list[1].t <= t - WINDOW) list.shift();
}

// Units a second, positive upward; a still pointer reads zero.
export function speed(list: Sample[], now: number): number {
  if (list.length < 2) return 0;
  let from = list[0];
  for (const s of list) if (s.t <= now - WINDOW) from = s;
  return (list[list.length - 1].y - from.y) / (WINDOW / 1000);
}
