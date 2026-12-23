// @ts-check
// Writes one toy's annex.json from the desk's Annex editor.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildAnnexJson } from '../accesslab/annex-md.js';
import { validateAnnex } from '../accesslab/inventory-model.js';

/**
 * An error with the HTTP status the dev server sends.
 * @param {number} status
 * @param {string} message
 */
const refuse = (status, message) => Object.assign(new Error(message), { status });

/**
 * Saves the editor's Markdown, columns and songs; every other field stays.
 * `base` is the file as the desk read it, or null when there was none.
 * @param {string} root
 * @param {string} id
 * @param {{ base?: any, markdown: string, columns?: number, pairings?: any[] }} payload
 * @returns {{ file: string, annex: Record<string, any> }}
 */
export function saveAnnex(root, id, payload) {
  const toys = JSON.parse(readFileSync(join(root, 'toys.json'), 'utf8'));
  if (!Object.hasOwn(toys, id)) throw refuse(404, `Unknown toy id "${id}"`);
  if (!existsSync(join(root, id, 'index.html'))) throw refuse(404, `${id} has no page`);

  if (typeof payload?.markdown !== 'string') throw refuse(400, 'markdown is not a string');
  const { base = null, markdown, columns, pairings } = payload;
  /** @type {string[]} */
  const errors = [];
  validateAnnex(id, { markdown, columns, pairings }, (_id, message) => errors.push(message));
  if (errors.length) throw refuse(400, errors.join('\n'));

  const path = join(root, id, 'annex.json');
  const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
  // Other sessions edit this file too.
  if (JSON.stringify(existing) !== JSON.stringify(base)) throw refuse(409, `${id}/annex.json changed on disk`);

  const annex = buildAnnexJson(existing, markdown, { columns, pairings });
  const temp = `${path}.tmp`;
  writeFileSync(temp, JSON.stringify(annex, null, 2) + '\n');
  renameSync(temp, path);
  return { file: `${id}/annex.json`, annex };
}
