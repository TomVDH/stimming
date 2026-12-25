// Typed events per tick; consumers drain them (news ticker, sound).
const MAX = 500;

// extra adds named fields, such as a height or a settle time.
export function push(w, type, a = 0, x = 0, z = 0, extra = null) {
  w.events.push(extra ? { tick: w.tick, type, a, x, z, ...extra } : { tick: w.tick, type, a, x, z });
  // Old events drop off so an idle reader cannot grow memory.
  if (w.events.length > MAX) w.events.splice(0, w.events.length - MAX);
}

export function drain(w, fn) {
  const list = w.events;
  w.events = [];
  for (const e of list) fn(e);
}
