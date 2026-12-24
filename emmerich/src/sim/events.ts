// Typed events per tick; consumers drain them (news ticker, sound).
import type { TierId } from './meteor.ts';
import type { Point } from './grid.ts';
import type { World } from './world.ts';

// Fields that only some event types carry.
export interface EventExtra {
  id?: number;
  kind?: string;
  tier?: TierId;
  shell?: string;
  count?: number;
  y?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  fx?: number;
  fy?: number;
  fz?: number;
  tx?: number;
  tz?: number;
  az?: number;
  t0?: number;
  t1?: number;
  // Seconds a dust fog takes to settle.
  settle?: number;
  // Seconds a smoke screen lasts.
  life?: number;
}

export interface WorldEvent extends EventExtra, Point {
  tick: number;
  type: string;
  a: number;
}

const MAX = 500;

// extra adds named fields, such as a height or a settle time.
export function push(w: World, type: string, a = 0, x = 0, z = 0, extra: EventExtra | null = null) {
  w.events.push(extra ? { tick: w.tick, type, a, x, z, ...extra } : { tick: w.tick, type, a, x, z });
  // Old events drop off so an idle reader cannot grow memory.
  if (w.events.length > MAX) w.events.splice(0, w.events.length - MAX);
}

export function drain(w: World, fn: (e: WorldEvent) => void) {
  const list = w.events;
  w.events = [];
  for (const e of list) fn(e);
}
