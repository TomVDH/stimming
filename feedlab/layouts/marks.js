// Fave and reject marks for the sheet. The artifact keeps them in its database, a local page in localStorage.
const KEY = 'feedlab-marks', marks = new Map(), waiting = new Map();
let db, tell = () => {}, busy = false, fault = false, tries = 0;
const local = () => { try { localStorage.setItem(KEY, JSON.stringify([...marks])); return true; } catch { return false; } };

export const markOf = (key) => marks.get(key) ?? '';
export const unsaved = () => fault;

// One write at a time. A mark that fails stays in the queue for the next try.
async function flush() {
  if (busy || !db) return;
  busy = true;
  while (waiting.size) {
    const [key, row] = waiting.entries().next().value;
    try { await db.doc(`marks/${key}`).set(row); if (waiting.get(key) === row) waiting.delete(key); fault = false; tries = 0; }
    catch (e) { console.warn('mark not saved', e); fault = true; if (tries++ < 4) setTimeout(flush, 5000); break; }
  }
  busy = false; tell();
}

// The same mark again clears it.
export function mark(key, n, name, kind) {
  const next = markOf(key) === kind ? '' : kind;
  marks.set(key, next);
  if (db === null) fault = !local(); else { waiting.set(key, { n, name, mark: next }); flush(); }
  tell();
}

// `change` runs when a mark or the saved state changes.
export async function openMarks(change) {
  tell = change;
  db = window.claude?.use ? await window.claude.use('db') : null;
  if (!db) {
    // A direct choice on this page wins over an older saved one.
    try { for (const [k, v] of JSON.parse(localStorage.getItem(KEY) ?? '[]')) if (!marks.has(k)) marks.set(k, v); fault = waiting.size > 0 && !local(); } catch { fault = true; }
    if (window.claude?.use) fault = true;
    waiting.clear(); tell(); return;
  }
  db.collection('marks').onSnapshot((all) => {
    for (const d of all.docs) if (!waiting.has(d.id)) marks.set(d.id, d.data().mark ?? '');
    tell();
  }, (e) => { console.warn('marks not read', e); fault = true; tell(); });
  flush();
}
