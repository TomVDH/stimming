// Breath: long work in the load that lets the page draw in between.
//
//   import { breath } from '../shared/breath.js';
//   for (const part of parts) { build(part); await breath(); }
//   const tree = await inBreaths(growTree(at));   // a generator: each yield is a place to pause
//
// It costs nothing until the page has stood still for 40 ms. Then the page draws one frame.

let last = 0;
/** Resolves after the next frame is on the screen. A hidden tab has no frames, so a timer goes along. */
export const nextDraw = () => new Promise<void>(done => {
  const on = () => { last = performance.now(); done(); };
  // The frame shows after its callbacks, so the work goes on in a task of its own.
  requestAnimationFrame(() => setTimeout(on));
  setTimeout(on, 80);
});
/** Pauses when the work since the last pause took ms or more. In Node it never pauses. */
export async function breath(ms = 40): Promise<void> {
  if (typeof requestAnimationFrame === 'undefined' || performance.now() - last < ms) return;
  await nextDraw();
}
/** Runs a generator to its end with a breath at each yield. */
export async function inBreaths<T>(work: Generator<unknown, T>): Promise<T> {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    await breath();
  }
}
/** Runs a generator to its end in one go. */
export function atOnce<T>(work: Generator<unknown, T>): T {
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
/** Like list.map(make), with a breath after each one. */
export async function each<A, B>(list: readonly A[], make: (one: A) => B): Promise<B[]> {
  const all: B[] = [];
  for (const one of list) { all.push(make(one)); await breath(); }
  return all;
}
