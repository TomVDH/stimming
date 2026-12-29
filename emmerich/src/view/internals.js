// Guards for three r186 private APIs that free GPU buffers.
// A missing internal warns once; the caller then skips the free.
const warned = new Set();

export function warnOnce(msg) {
  if (warned.has(msg)) return;
  warned.add(msg);
  console.warn(`[emmerich] ${msg}`);
}

// Frees one buffer attribute through three r186's private attribute store.
export function freeBuffer(renderer, attr) {
  if (!renderer?._attributes) { warnOnce('three internals moved: renderer._attributes is gone; buffers wait for GC.'); return; }
  renderer._attributes.delete(attr);
}
