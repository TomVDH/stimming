// The Dev sheet's tree: a toy's flat Dev rows, sorted into system, module and section.
// Plain data, no DOM. It loads only with ?dev.
// Plan: docs/plans/dev-sheet-tree.md.
//
// Use:
//   const tree = devTree(spec.dev);
//   tree.loose;                       // rows with no group
//   tree.nodes;                       // Scene, then systems and modules, then More effects
//   devFind(spec.dev, 'cloud');       // the rows that a search shows
import type { FxSystem } from './fx-spec.js';
import { DEV_ROWS } from './devrows.js';
import { SKYWEATHER } from './system-skyweather.js';
import { SMOKEFIRE } from './system-smokefire.js';
import { PICTURE } from './system-picture.js';
import { WETPANE } from './system-wetpane.js';
import { SEASTATE } from './system-seastate.js';

/** The part of a Dev row the tree reads. */
export type TreeRow = { readonly id?: string; readonly group?: string; readonly label?: string };
export type DevNodeKind = 'scene' | 'group' | 'system' | 'module' | 'section' | 'more';
export type DevNode<R extends TreeRow = TreeRow> = {
  kind: DevNodeKind;
  /** Unique in the tree: the sheet stores the open line by it. */
  id: string;
  name: string;
  /** The node's own rows. A system holds its root rows here. */
  rows: R[];
  children: DevNode<R>[];
  /** Every row in the node, its children's rows too. */
  count: number;
};
export type DevTree<R extends TreeRow = TreeRow> = { loose: R[]; nodes: DevNode<R>[] };
export type DevTreeOptions = {
  /** The systems, in the bench's order. */
  systems?: readonly FxSystem[];
  /** The ids that are shared modules. A row id with another prefix is the toy's own. */
  modules?: Iterable<string>;
};

/** Every system, in the order the bench lists them. */
export const DEV_SYSTEMS: readonly FxSystem[] = [SKYWEATHER, SMOKEFIRE, PICTURE, WETPANE, SEASTATE];
export const SCENE = 'Scene', MORE = 'More effects';

// A pass of a chain is a member too: Glow and Bokeh join no system call.
const members = (s: FxSystem) => [...s.modules, ...(s.order ?? [])];
// The module in a row's id, or '' for a toy's own row.
const known = (id: string | undefined, mods: Set<string>) => { const dot = id?.indexOf('.') ?? 0, mod = dot > 0 ? id!.slice(0, dot) : ''; return mods.has(mod) ? mod : ''; };
const allModules = (systems: readonly FxSystem[], modules?: Iterable<string>) => new Set([...(modules ?? Object.keys(DEV_ROWS)), ...systems.flatMap(members)]);
/**
 * Each row's group. A toy names a group once, on its first row.
 * Its own rows with no group join the toy's group above them.
 */
function groupsOf<R extends TreeRow>(rows: readonly R[], mods: Set<string>): Map<R, string | undefined> {
  let at: string | undefined;
  return new Map(rows.map(r => [r, known(r.id, mods) ? r.group : (at = r.group || at)]));
}
const node = <R extends TreeRow>(kind: DevNodeKind, id: string, name: string): DevNode<R> => ({ kind, id, name, rows: [], children: [], count: 0 });
const total = <R extends TreeRow>(n: DevNode<R>): number => (n.count = n.rows.length + n.children.reduce((sum, c) => sum + total(c), 0));

/**
 * Sorts a toy's flat Dev rows into the tree. The rows keep their order inside each line.
 * @param rows The toy's `dev` list. A module row has the id `<module>.<key>`.
 */
export function devTree<R extends TreeRow>(rows: readonly R[], { systems = DEV_SYSTEMS, modules }: DevTreeOptions = {}): DevTree<R> {
  const all = allModules(systems, modules), groups = groupsOf(rows, all);
  const drivers = new Set(systems.flatMap(s => s.drivers));
  const loose: R[] = [], scene = node<R>('scene', 'scene', SCENE), mods = new Map<string, DevNode<R>>();

  for (const row of rows) {
    const mod = known(row.id, all), group = groups.get(row);
    if (!mod) {
      if (!group) { loose.push(row); continue; }
      let g = scene.children.find(c => c.name === group);
      if (!g) scene.children.push(g = node('group', `scene/${group}`, group));
      g.rows.push(row);
      continue;
    }
    // fxRows() names the group "<module>: <section>".
    const [name, part] = (row.group ?? mod).split(': ');
    let m = mods.get(mod);
    if (!m) mods.set(mod, m = node('module', mod, name));
    if (!part) { m.rows.push(row); continue; }
    let s = m.children.find(c => c.name === part);
    if (!s) m.children.push(s = node('section', `${mod}/${part}`, part));
    s.rows.push(row);
  }

  const nodes: DevNode<R>[] = scene.children.length ? [scene] : [];
  const left = new Set(mods.keys()), take = (id: string) => { left.delete(id); return mods.get(id)!; };
  for (const s of systems) {
    // A module's home is the first system that lists it. A driver goes to the first system that shows.
    const own = [...new Set(members(s))].filter(id => left.has(id) && !drivers.has(id) && systems.find(x => members(x).includes(id)) === s);
    const roots = s.drivers.filter(id => left.has(id));
    if (own.length + roots.length < 2) { nodes.push(...own.map(take)); continue; }
    const sys = node<R>('system', s.id, s.name);
    // A driver's rows are the system's root rows: sections do not fold them.
    for (const d of roots.map(take)) sys.rows.push(...d.rows, ...d.children.flatMap(c => c.rows));
    sys.children = own.map(take);
    nodes.push(sys);
  }
  // A driver with no system that shows keeps its own line.
  nodes.push(...[...left].filter(id => drivers.has(id)).map(take));
  // One module alone needs no line above it.
  if (left.size === 1) nodes.push(...[...left].map(take));
  if (left.size) { const more = node<R>('more', 'more', MORE); more.children = [...left].map(take); nodes.push(more); }
  nodes.forEach(total);
  // A toy with own groups only needs no Scene line above them.
  return { loose, nodes: nodes.length === 1 && nodes[0] === scene ? scene.children : nodes };
}

// Lower case, with no accents: "depot" finds "Dépôt".
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * The rows that a search shows. Every word must stand in the row's label, module or section.
 * @returns null for an empty search: every row shows.
 */
export function devFind<R extends TreeRow>(rows: readonly R[], text: string): R[] | null {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  // A row's group is "<module>: <section>", or the toy's own group.
  const groups = groupsOf(rows, allModules(DEV_SYSTEMS));
  return rows.filter(r => { const hay = plain(`${r.label ?? ''} ${groups.get(r) ?? ''}`); return words.every(w => hay.includes(w)); });
}
