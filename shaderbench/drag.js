// @ts-check
// One pointer drag for the cards: a held pointer gives its steps in CSS pixels.
// A card that grabs an object in its picture keeps its own code.

/**
 * Calls move(dx, dy, event) for each step of a held pointer.
 * @param {HTMLElement} canvas
 * @param {(dx: number, dy: number, e: PointerEvent) => void} move
 */
export function dragOn(canvas, move) {
  /** @type {{ id: number, x: number, y: number } | null} */
  let held = null;
  canvas.addEventListener('pointerdown', e => {
    held = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer tracks */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== held?.id) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    held.x = e.clientX; held.y = e.clientY;
    move(dx, dy, e);
  });
  // A release that the page never sees must not leave the drag held.
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, () => { held = null; });
}
