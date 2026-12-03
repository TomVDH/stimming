import test from 'node:test';
import assert from 'node:assert/strict';
import { bindPointer, DRAG_PX, HOLD_MS, localPoint } from '../shared/pointer.js';

function makeMockTarget(rect = { left: 10, top: 20, width: 200, height: 100 }) {
  const listeners = new Map();
  const captured = [];
  const released = [];
  return {
    getBoundingClientRect: () => rect,
    setPointerCapture: id => captured.push(id),
    releasePointerCapture: id => released.push(id),
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, new Set());
      listeners.get(t).add(fn);
    },
    removeEventListener: (t, fn) => listeners.get(t)?.delete(fn),
    emit(type, init = {}) {
      const ev = { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, pressure: 0.5, clientX: 10, clientY: 20, timeStamp: 100, ...init };
      for (const fn of [...(listeners.get(type) || [])]) fn(ev);
    },
    captured,
    released,
    listeners,
  };
}

test('localPoint computes local pixels and WebGL vs DOM normalized UVs', () => {
  const el = makeMockTarget();
  const pt = localPoint(el, { pointerId: 7, pointerType: 'touch', clientX: 60, clientY: 45, timeStamp: 50 });
  assert.equal(pt.x, 50);
  assert.equal(pt.y, 25);
  assert.equal(pt.u, 0.25);
  assert.equal(pt.v, 0.25);
  assert.equal(pt.glV, 0.75);
  assert.equal(pt.id, 7);
});

test('bindPointer distinguishes hover, tap, drag, hold, pinch, and cancel cleanly', async () => {
  assert.equal(DRAG_PX, 8);
  assert.equal(HOLD_MS, 260);
  const el = makeMockTarget();
  const log = [];

  const ctl = bindPointer(el, {
    onMove: pt => log.push(['move', pt.x, pt.y]),
    onDown: pt => log.push(['down', pt.x, pt.y]),
    onTap: pt => log.push(['tap', pt.x, pt.y]),
    onHold: pt => log.push(['hold', pt.x, pt.y]),
    onDragStart: pt => log.push(['dragStart', pt.x, pt.y]),
    onDrag: (pt, d) => log.push(['drag', pt.x, d.dx, d.dy]),
    onDragEnd: pt => log.push(['dragEnd', pt.x, pt.y]),
    onUp: (_pt, st) => log.push(['up', st.dragged, st.held]),
    onCancel: pt => log.push(['cancel', pt.x]),
    onPinch: p => log.push(['pinch', Math.round(p.scale * 100)]),
  }, { holdMs: 25, slop: () => 1.5 });

  assert.equal(ctl.slop(), 1.5);

  // Hover while no pointer is down.
  el.emit('pointermove', { pointerId: 1, clientX: 30, clientY: 40 });
  // Non-primary mouse button is ignored.
  el.emit('pointerdown', { pointerId: 2, button: 2, clientX: 20, clientY: 30 });
  // Tap within DRAG_PX before holdMs.
  el.emit('pointerdown', { pointerId: 1, clientX: 20, clientY: 30, timeStamp: 100 });
  el.emit('pointermove', { pointerId: 1, clientX: 22, clientY: 31, timeStamp: 110 });
  el.emit('pointerup', { pointerId: 1, clientX: 22, clientY: 31, timeStamp: 120 });

  assert.deepEqual(log, [
    ['move', 20, 20],
    ['down', 10, 10],
    ['tap', 12, 11],
    ['up', false, false],
  ]);

  // Drag past threshold cancels hold and emits drag events.
  log.length = 0;
  el.emit('pointerdown', { pointerId: 1, clientX: 20, clientY: 30, timeStamp: 200 });
  el.emit('pointermove', { pointerId: 1, clientX: 40, clientY: 30, timeStamp: 210 });
  el.emit('pointerup', { pointerId: 1, clientX: 50, clientY: 30, timeStamp: 220 });
  assert.deepEqual(log, [
    ['down', 10, 10],
    ['dragStart', 30, 10],
    ['drag', 30, 20, 0],
    ['dragEnd', 40, 10],
    ['up', true, false],
  ]);

  // Stationary press past holdMs emits hold and skips tap on release.
  log.length = 0;
  el.emit('pointerdown', { pointerId: 1, clientX: 20, clientY: 30, timeStamp: 300 });
  await new Promise(r => setTimeout(r, 45));
  el.emit('pointerup', { pointerId: 1, clientX: 20, clientY: 30, timeStamp: 350 });
  assert.deepEqual(log, [
    ['down', 10, 10],
    ['hold', 10, 10],
    ['up', false, true],
  ]);

  // Two-finger pinch emits scale and cancels on pointercancel.
  log.length = 0;
  el.emit('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 20, clientY: 20 });
  el.emit('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: 40, clientY: 20 });
  el.emit('pointermove', { pointerId: 2, pointerType: 'touch', clientX: 60, clientY: 20 });
  el.emit('pointercancel', { pointerId: 1, pointerType: 'touch', clientX: 20, clientY: 20 });
  assert.ok(log.some(x => x[0] === 'pinch' && x[1] === 200));
  assert.ok(log.some(x => x[0] === 'cancel'));

  ctl.dispose();
  assert.equal(ctl.activeCount(), 0);
  for (const set of el.listeners.values()) assert.equal(set.size, 0);
});
