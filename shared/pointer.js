// @ts-check
// Unified pointer, tap, drag, hold, and pinch input for stages.
// Uses Stimming's 8 px drag and 260 ms hold thresholds.

export const DRAG_PX = 8;
export const HOLD_MS = 260;

/**
 * @typedef {object} LocalPoint
 * @property {number} x Element-local CSS pixels from left.
 * @property {number} y Element-local CSS pixels from top.
 * @property {number} u Normalized horizontal 0..1.
 * @property {number} v Normalized vertical 0..1 top-down.
 * @property {number} glV Normalized vertical 0..1 bottom-up for WebGL.
 * @property {number} w Element width in CSS pixels.
 * @property {number} h Element height in CSS pixels.
 * @property {number} id
 * @property {string} type
 * @property {number} button
 * @property {number} buttons
 * @property {number} pressure
 * @property {number} time
 * @property {PointerEvent} raw
 */

/**
 * Maps a PointerEvent into element coordinates and normalized UVs.
 * @param {HTMLElement} el
 * @param {PointerEvent} e
 * @returns {LocalPoint}
 */
export function localPoint(el, e) {
  const r = el.getBoundingClientRect();
  const w = Math.max(1, r.width);
  const h = Math.max(1, r.height);
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  return {
    x,
    y,
    u: x / w,
    v: y / h,
    glV: 1 - y / h,
    w,
    h,
    id: e.pointerId ?? 0,
    type: e.pointerType || 'mouse',
    button: e.button ?? 0,
    buttons: e.buttons ?? 0,
    pressure: e.pressure ?? 0,
    time: e.timeStamp || performance.now(),
    raw: e,
  };
}

/**
 * @typedef {object} PointerHandlers
 * @property {(pt: LocalPoint) => void} [onDown]
 * @property {(pt: LocalPoint) => void} [onMove] Runs on hover when no pointer is pressed.
 * @property {(pt: LocalPoint) => void} [onTap] Runs on release inside drag threshold without hold.
 * @property {(pt: LocalPoint) => void} [onHold] Runs after holdMs without dragging past dragPx.
 * @property {(pt: LocalPoint, start: LocalPoint) => void} [onDragStart]
 * @property {(pt: LocalPoint, delta: { dx: number, dy: number, vx: number, vy: number, start: LocalPoint, held: boolean }) => void} [onDrag]
 * @property {(pt: LocalPoint, delta: { dx: number, dy: number, vx: number, vy: number, start: LocalPoint | null, held: boolean }) => void} [onDragEnd]
 * @property {(pt: LocalPoint, state: { dragged: boolean, held: boolean }) => void} [onUp]
 * @property {(pt: LocalPoint) => void} [onCancel]
 * @property {(pinch: { cx: number, cy: number, u: number, v: number, dist: number, prevDist: number, scale: number, delta: number }) => void} [onPinch]
 */

/**
 * Attaches pointer capture, tap/drag/hold recognition, and two-finger pinch.
 * @param {HTMLElement} el
 * @param {PointerHandlers} [handlers]
 * @param {{ dragPx?: number, holdMs?: number, capture?: boolean, button?: number | null, slop?: number | (() => number) }} [opts]
 */
export function bindPointer(el, handlers = {}, {
  dragPx = DRAG_PX,
  holdMs = HOLD_MS,
  capture = true,
  button = 0,
  slop = 1,
} = {}) {
  /** @type {Map<number, LocalPoint>} */
  const active = new Map();
  /** @type {number | null} */
  let primaryId = null;
  /** @type {LocalPoint | null} */
  let start = null;
  /** @type {LocalPoint | null} */
  let last = null;
  let dragged = false;
  let held = false;
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let holdTimer = 0;
  let pinchDist = 0;

  const slopFactor = () => {
    const raw = typeof slop === 'function' ? slop() : slop;
    return Number(raw) > 0 ? Number(raw) : 1;
  };

  const clearHold = () => {
    if (!holdTimer) return;
    clearTimeout(holdTimer);
    holdTimer = 0;
  };

  const onDown = (/** @type {PointerEvent} */ e) => {
    if (button != null && (e.pointerType || 'mouse') === 'mouse' && e.button !== button) return;
    const pt = localPoint(el, e);
    active.set(pt.id, pt);
    if (capture) {
      try { el.setPointerCapture?.(pt.id); } catch { /* synthetic or detached target */ }
    }
    if (active.size === 2) {
      clearHold();
      const [a, b] = [...active.values()];
      pinchDist = Math.hypot(b.x - a.x, b.y - a.y);
    }
    if (primaryId == null) {
      primaryId = pt.id;
      start = pt;
      last = pt;
      dragged = false;
      held = false;
      handlers.onDown?.(pt);
      if (handlers.onHold && holdMs > 0) {
        holdTimer = setTimeout(() => {
          holdTimer = 0;
          if (primaryId === pt.id && !dragged) {
            held = true;
            handlers.onHold?.(last || pt);
          }
        }, holdMs);
      }
    }
  };

  const onMove = (/** @type {PointerEvent} */ e) => {
    const pt = localPoint(el, e);
    if (!active.has(pt.id)) {
      handlers.onMove?.(pt);
      return;
    }
    active.set(pt.id, pt);
    if (active.size >= 2) {
      const [a, b] = [...active.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const prevDist = pinchDist || dist;
      const cx = (a.x + b.x) * 0.5;
      const cy = (a.y + b.y) * 0.5;
      handlers.onPinch?.({
        cx,
        cy,
        u: cx / pt.w,
        v: cy / pt.h,
        dist,
        prevDist,
        scale: prevDist > 1e-4 ? dist / prevDist : 1,
        delta: dist - prevDist,
      });
      pinchDist = dist;
      return;
    }
    if (pt.id !== primaryId || !start) return;
    const prev = last || pt;
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    const dt = Math.max(0.001, (pt.time - prev.time) / 1000);
    const vx = dx / dt;
    const vy = dy / dt;
    if (!dragged && Math.hypot(pt.x - start.x, pt.y - start.y) >= dragPx) {
      clearHold();
      dragged = true;
      handlers.onDragStart?.(pt, start);
    }
    if (dragged) handlers.onDrag?.(pt, { dx, dy, vx, vy, start, held });
    last = pt;
  };

  const finish = (/** @type {PointerEvent} */ e, /** @type {boolean} */ cancelled) => {
    const pt = localPoint(el, e);
    if (!active.has(pt.id)) return;
    active.delete(pt.id);
    if (active.size < 2) pinchDist = 0;
    if (capture) {
      try { el.releasePointerCapture?.(pt.id); } catch { /* capture already ended */ }
    }
    if (pt.id !== primaryId) return;
    clearHold();
    const wasDragged = dragged;
    const wasHeld = held;
    const prevStart = start;
    const prevLast = last;
    primaryId = null;
    start = null;
    last = null;
    dragged = false;
    held = false;
    if (cancelled) {
      handlers.onCancel?.(pt);
      return;
    }
    if (wasDragged) {
      const ref = prevLast || pt;
      const dx = pt.x - ref.x;
      const dy = pt.y - ref.y;
      const dt = Math.max(0.001, (pt.time - ref.time) / 1000);
      handlers.onDragEnd?.(pt, { dx, dy, vx: dx / dt, vy: dy / dt, start: prevStart, held: wasHeld });
    } else if (!wasHeld) {
      handlers.onTap?.(pt);
    }
    handlers.onUp?.(pt, { dragged: wasDragged, held: wasHeld });
  };

  const onUp = (/** @type {PointerEvent} */ e) => finish(e, false);
  const onCancel = (/** @type {PointerEvent} */ e) => finish(e, true);

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('lostpointercapture', onCancel);

  return {
    activeCount: () => active.size,
    slop: slopFactor,
    /** Detaches listeners and cancels any pending hold timer. */
    dispose() {
      clearHold();
      active.clear();
      primaryId = null;
      start = null;
      last = null;
      dragged = false;
      held = false;
      pinchDist = 0;
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('lostpointercapture', onCancel);
    },
  };
}
