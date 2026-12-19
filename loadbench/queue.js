// The bench queue: order, one retry of a dropped load, noisy rows.
// Pure: no DOM. The caller passes probe() and reference().

const RATIO = 1.5;
const MAX_REPEATS = 2;

// A dropped load never ran the toy's modules.
const dropped = row => row.ff == null && row.libs == null && !row.programs;

/**
 * @param {{ ids: string[], probe: (id: string) => Promise<object>, reference: () => Promise<number|null>, onStart?: (id: string) => void }} o
 */
export function createQueue({ ids, probe, reference, onStart = () => {} }) {
  const queue = [...ids];
  const log = [];
  const standing = new Map();
  const repeats = new Map();
  let lowest = null;
  let done = false;

  const note = ref => { if (ref != null && (lowest == null || ref < lowest)) lowest = ref; };
  const busy = row => row.ref != null && lowest != null && row.ref > RATIO * lowest;
  const add = row => { log.push(row); standing.set(row.id, row); };

  // Checks every standing row against the lowest ref of the whole run.
  // Returns true when it queued a toy or logged a noisy row.
  function recheck() {
    let acted = false;
    for (const [id, row] of standing) {
      if (row.noisy || !busy(row)) continue;
      acted = true;
      const n = repeats.get(id) ?? 0;
      if (n < MAX_REPEATS) { repeats.set(id, n + 1); queue.push(id); }
      else add({ ...row, noisy: 1 });
    }
    return acted;
  }

  async function step() {
    while (!queue.length) {
      if (!recheck()) { done = true; return false; }
    }
    const id = queue.shift();
    onStart(id);
    let ref = await reference();
    note(ref);
    let row = await probe(id);
    if (dropped(row)) {
      ref = await reference();
      note(ref);
      row = await probe(id);
    }
    add({ ...row, ref, noisy: 0 });
    return true;
  }

  return { step, log, get done() { return done; } };
}
