// The Dev rows that have a new name: their saved values move to it (pure).

/** Each old row and the row that takes its value. */
const MOVED = { 'look-shine': 'vehicles.mirror', 'look-inside': 'vehicles.inside', 'look-lamps': 'vehicles.lamps', 'look-glass': 'vehicles.glass', 'spring-rate': 'vehicles.rate', 'spring-damp': 'vehicles.damp', 'spring-high': 'vehicles.high', 'cut-time': 'cutaway.time', 'cut-angle': 'cutaway.angle', 'skin-detail': 'blockskin.detail', 'skin-relief': 'blockskin.relief', 'skin-shine': 'blockskin.shine', 'glow-room': 'blocklight.room', 'glow-sun': 'blocklight.sun',
  'light-key': 'daylight.sun', 'light-fill': 'daylight.sky', 'light-rear': 'daylight.rear', 'night-lamps': 'daylight.lamps', 'night-expose': 'daylight.expose', 'night-moon': 'daylight.moon', 'day-speed': 'daylight.speed',
  'ink-body': 'folk.body', 'ink-rim': 'folk.rim' };
/** Moves the values once. A value under the new name wins. */
export function moveSaved(store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, toy: string) {
  for (const [from, to] of Object.entries(MOVED)) {
    const old = `stimming.${toy}.${from}`, now = `stimming.${toy}.${to}`, value = store.getItem(old);
    if (value === null) continue;
    if (store.getItem(now) === null) store.setItem(now, value);
    // An old value that stays would come back after a reset.
    store.removeItem(old);
  }
}
