// Catalog kit: the time clock, ported from Star Chart's.
// One live nudge line: a small dial, one second's worth, the time passed.
// Plain numbers and words, no powers of ten.
// It shows on a Turn press and with each card, and leaves after SHOW ms.
import { elapsed, span } from './format.js';
import { nudgeLive } from '../nudge.js';

export { elapsed, span };

const SHOW = 12000;
const NS = 'http://www.w3.org/2000/svg';


// One body's time: true seconds per screen second, its time now, its turn's phase from 0 to 1.
export interface ClockState {
  rate: number;
  t: number;
  phase: number;
}

export interface ClockOptions {
  frame: HTMLElement;
  cover: () => { top: number; bottom: number };
}

export function makeClock(_o: ClockOptions) {
  // The dial: a ring and a hand at the turn's phase.
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'nudge-icon');
  svg.setAttribute('viewBox', '-8 -8 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const ring = document.createElementNS(NS, 'circle');
  ring.setAttribute('r', '6.5');
  const hand = document.createElementNS(NS, 'line');
  hand.setAttribute('x1', '0'); hand.setAttribute('y1', '0');
  svg.append(ring, hand);
  // The line is a live nudge (Tom, 2026-12-14): the nudge's voice, beats and place.
  const live = nudgeLive(svg);

  let key = '', t0 = 0, until = 0;
  const api = {
    // Starts the count from the body's time now; a body with no clock hides it.
    show(k: string, c: ClockState | null) {
      if (!c) { live.hide(); return; }
      key = k; t0 = c.t;
      until = performance.now() + SHOW;
      api.draw(c);
      live.show();
    },
    draw(c: ClockState) {
      const rate = c.rate < 1.5 && c.rate > 0.95 ? 'real time' : `1 s = ${span(c.rate)}`;
      live.set(`${rate} · +${elapsed(Math.max(0, c.t - t0))}`);
      const a = c.phase * 2 * Math.PI;
      hand.setAttribute('x2', (6.5 * Math.sin(a)).toFixed(2));
      hand.setAttribute('y2', (-6.5 * Math.cos(a)).toFixed(2));
    },
    // Updates the line; true while the clock stands.
    tick(k: string, c: ClockState | null) {
      if (!live.on) return false;
      if (!c || performance.now() > until) { live.hide(); return false; }
      // A new body restarts the count.
      if (k !== key) { key = k; t0 = c.t; }
      api.draw(c);
      return true;
    },
    hide: () => live.hide(),
  };
  return api;
}

export type Clock = ReturnType<typeof makeClock>;
