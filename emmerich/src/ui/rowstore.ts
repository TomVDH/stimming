// Row store: keeps Havoc's settings under the shell's own row keys.
// The Dev sheet's reset clears `stimming.<toy>.<row>` keys, so the values must live there.
// createSettings sees a plain storage; the shared table is put together from the rows.
import { byKey } from './settings.ts';
import type { FlatSettings, SettingValue, TextStore } from './settings.ts';

// A row id has no dot: the shell reads a dot as "a shared module's row".
export const rowId = (key: string) => key.replace('.', '-');
export const storageKeyOf = (toy: string, key: string) => `stimming.${toy}.${rowId(key)}`;

export type RowStore = TextStore;

export function createRowStore(raw: TextStore, { toy = 'emmerich', table = 'emmerich.settings' } = {}): RowStore {
  const keys = Object.keys(byKey);
  const readRow = (key: string): SettingValue | undefined => {
    const text = raw.getItem(storageKeyOf(toy, key));
    if (text === null) return undefined;
    // A bad value counts as unsaved.
    try { return JSON.parse(text); } catch { return undefined; }
  };
  const readAll = () => {
    const out: FlatSettings = {};
    for (const k of keys) { const v = readRow(k); if (v !== undefined) out[k] = v; }
    return out;
  };
  const writeAll = (flat: FlatSettings) => {
    for (const k of keys) {
      const id = storageKeyOf(toy, k);
      if (k in flat) raw.setItem(id, JSON.stringify(flat[k]));
      else raw.removeItem(id);
    }
  };
  // The old single table moves to rows once; a row already saved wins.
  const old = raw.getItem(table);
  if (old !== null) {
    let flat: FlatSettings = {};
    try { flat = JSON.parse(old) ?? {}; } catch { /* a broken table holds nothing */ }
    writeAll({ ...Object.fromEntries(Object.entries(flat).filter(([k]) => k in byKey)), ...readAll() });
    raw.removeItem(table);
  }
  return {
    getItem: (k) => (k === table ? JSON.stringify(readAll()) : raw.getItem(k)),
    setItem: (k, v) => (k === table ? writeAll(JSON.parse(v)) : raw.setItem(k, v)),
    removeItem: (k) => (k === table ? writeAll({}) : raw.removeItem(k)),
  };
}
