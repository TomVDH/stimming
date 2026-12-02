// @ts-check
// Collates docs/inventory/<id>.json into docs/inventory.json.
// Format: docs/inventory/schema.md. Usage: node tools/inventory.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { INVENTORY_SCHEMA, upgradeControls, validateControls } from '../accesslab/control-schema.js';
import { MOVES, diffMeta, validateAccess, validateAnnex, validateMeta } from '../accesslab/inventory-model.js';

const DIR = 'docs/inventory';
const OUT = 'docs/inventory.json';
const AREAS = ['icon', 'intro', 'bar', 'controls', 'graphics', 'sound', 'perf'];
const VERDICTS = ['cut', 'rework', 'polish', 'keep', ''];
const KINDS = ['bug', 'gaffe'];
const SEVERITIES = ['blocker', 'major', 'minor', 'polish'];
const SIZES = ['S', 'M', 'L'];
const PRIORITIES = ['now', 'next', 'later', 'never', ''];
const EFFORTS = ['S', 'M', 'L', 'XL', ''];
const RISKS = ['low', 'mid', 'high', ''];

/**
 * Validates one review record and normalizes upgraded controls.
 * @param {any} r
 * @param {string} file
 * @param {(id: string, msg: string) => void} bad
 */
export function validateRecord(r, file, bad) {
  const id = r?.id ?? file;
  const word = (/** @type {string} */ field, /** @type {unknown} */ v, /** @type {unknown[]} */ set) => {
    if (!set.includes(v)) bad(id, `${field} "${v}" is not one of ${set.join(', ')}`);
  };
  if (![2, INVENTORY_SCHEMA].includes(r.schema)) bad(id, `schema ${r.schema} is not 2 or ${INVENTORY_SCHEMA}`);
  r.controls = upgradeControls(r.controls);
  validateControls(id, r.controls, bad);
  validateAccess(id, r.access, bad);
  validateMeta(id, r.meta, bad);
  validateAnnex(id, r.annex, bad);
  if (file && `${r.id}.json` !== file) bad(id, `file name ${file} does not match id`);
  word('verdict', r.verdict, VERDICTS);
  word('shelfMove', r.shelfMove, MOVES);
  word('priority', r.triage?.priority, PRIORITIES);
  word('effort', r.triage?.effort, EFFORTS);
  word('risk', r.triage?.risk, RISKS);
  if (r.triage && typeof (r.triage.heavy ?? false) !== 'boolean') bad(id, 'triage.heavy is not true or false');
  for (const a of AREAS) if (typeof r.areas?.[a]?.ok !== 'boolean') bad(id, `area ${a} has no ok flag`);
  for (const x of r.findings ?? []) {
    word('finding area', x.area, ['meta', ...AREAS]);
    word('finding kind', x.kind, KINDS);
    word('finding severity', x.severity, SEVERITIES);
  }
  for (const x of r.expansions ?? []) {
    word('expansion area', x.area, ['meta', ...AREAS]);
    word('expansion size', x.size, SIZES);
  }
  r.metaEdits = diffMeta(r.meta, r.snapshot);
}

/**
 * Validates, sorts, tallies, and optionally writes the collated inventory JSON.
 * @param {{ dir?: string, out?: string, write?: boolean }} [opts]
 */
export function collateInventory({ dir = DIR, out = OUT, write = true } = {}) {
  /** @type {string[]} */
  const errors = [];
  const bad = (/** @type {string} */ id, /** @type {string} */ msg) => errors.push(`${id}: ${msg}`);

  const records = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => {
    const r = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    validateRecord(r, f, bad);
    return r;
  });

  if (errors.length) throw new Error(errors.join('\n'));

  // Priority first, then worst verdict, then the most blockers.
  const blockers = (/** @type {any} */ r) => r.findings.filter((/** @type {any} */ f) => f.severity === 'blocker').length;
  records.sort((a, b) => PRIORITIES.indexOf(a.triage.priority) - PRIORITIES.indexOf(b.triage.priority)
    || VERDICTS.indexOf(a.verdict) - VERDICTS.indexOf(b.verdict)
    || blockers(b) - blockers(a) || a.id.localeCompare(b.id));

  /** @type {Record<string, number>} */
  const count = {};
  const tally = (/** @type {string} */ k) => { count[k] = (count[k] || 0) + 1; };
  for (const r of records) {
    tally(`verdict ${r.verdict || 'none'}`);
    tally(`priority ${r.triage.priority || 'none'}`);
    if (Object.keys(r.metaEdits).length) tally('meta edits');
    const edits = r.controls.edits;
    if (edits.index !== null || edits.panel.helpQuip !== null || edits.panel.entries !== null) tally('control edits');
    if (r.annex) tally('annex edits');
    if (r.triage.heavy) tally('needs big GPU');
    for (const f of r.findings) tally(f.severity);
    for (const x of r.expansions) tally(`expansion ${x.size}`);
  }

  const payload = { schema: INVENTORY_SCHEMA, generated: new Date().toISOString().slice(0, 10), count, toys: records };
  if (write) writeFileSync(out, JSON.stringify(payload, null, 2) + '\n');
  return payload;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = collateInventory();
    console.log(`${result.toys.length} records to ${OUT}`);
    for (const [k, n] of Object.entries(result.count).sort()) console.log(`  ${k.padEnd(18)} ${n}`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
