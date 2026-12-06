// Catalog kit: the time clock, ported from Star Chart's.
// One faint line over the zoom rail: a small dial, one second's worth, the time passed.
// Plain numbers and words, no powers of ten.
// It shows on a Turn press and with each card, and leaves after SHOW ms.
import { elapsed, span } from './format.js';

export { elapsed, span };

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const SHOW = 12000;
const NS = 'http://www.w3.org/2000/svg';

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  return el;
}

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

export function makeClock(o: ClockOptions) {
  const link = h('link');
  link.rel = 'stylesheet';
  link.href = new URL('clock.css', import.meta.url).href;
  document.head.append(link);

  const el = h('div', 'cat-clock');
  el.hidden = true;
  el.setAttribute('aria-hidden', 'true');
  // The dial: a ring and a hand at the turn's phase.
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-8 -8 16 16');
  const ring = document.createElementNS(NS, 'circle');
  ring.setAttribute('r', '6.5');
  const hand = document.createElementNS(NS, 'line');
  hand.setAttribute('x1', '0'); hand.setAttribute('y1', '0');
  svg.append(ring, hand);
  // Two equal halves round the dot, so the dot stands over the rail's middle.
  const left = h('span', 'cat-clock-l'), rate = h('span', 'cat-clock-r'), dot = h('span', 'cat-clock-s'), past = h('span', 'cat-clock-p');
  dot.textContent = '·';
  left.append(svg, rate);
  el.append(left, dot, past);
  o.frame.append(el);

  let key = '', t0 = 0, until = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const text = (node: HTMLElement, s: string) => { if (node.textContent !== s) node.textContent = s; };
  function hide() {
    if (el.hidden) return;
    el.classList.add('is-leaving');
    clearTimeout(timer);
    timer = setTimeout(() => { el.hidden = true; el.classList.remove('is-leaving'); }, RM.matches ? 0 : 100);
  }
  const api = {
    // Starts the count from the body's time now; a body with no clock hides it.
    show(k: string, c: ClockState | null) {
      if (!c) { hide(); return; }
      key = k; t0 = c.t;
      until = performance.now() + SHOW;
      clearTimeout(timer);
      el.style.setProperty('--foot', `${o.cover().bottom}px`);
      el.classList.remove('is-leaving');
      el.hidden = false;
      api.tick(k, c);
    },
    // Updates the line; true while the clock stands.
    tick(k: string, c: ClockState | null) {
      if (el.hidden || el.classList.contains('is-leaving')) return false;
      if (!c) { hide(); return false; }
      // A new body restarts the count.
      if (k !== key) { key = k; t0 = c.t; }
      if (performance.now() > until) { hide(); return false; }
      text(rate, c.rate < 1.5 && c.rate > 0.95 ? 'real time' : `1 s = ${span(c.rate)}`);
      text(past, `+${elapsed(Math.max(0, c.t - t0))}`);
      const a = c.phase * 2 * Math.PI;
      hand.setAttribute('x2', (6.5 * Math.sin(a)).toFixed(2));
      hand.setAttribute('y2', (-6.5 * Math.cos(a)).toFixed(2));
      return true;
    },
    hide,
  };
  return api;
}

export type Clock = ReturnType<typeof makeClock>;
