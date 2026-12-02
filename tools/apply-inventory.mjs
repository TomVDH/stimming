// @ts-check
// Applies exported Feedback Lab JSON/YAML records to toys.json and <id>/annex.json.
// Usage: node tools/apply-inventory.mjs [--dry] [--root <dir>] [path ...]
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { annexToMarkdown, buildAnnexJson } from '../accesslab/annex-md.js';
import { validateControls } from '../accesslab/control-schema.js';
import {
  ACCESS_KEYS, ALL_META_KEYS, MOVES,
  diffMeta, normalizeMetaValue, normalizeNumber, normalizePairings,
  validateAnnex, validateMeta,
} from '../accesslab/inventory-model.js';
import { parseYAML } from '../accesslab/yaml.js';

/**
 * Parses a single JSON or YAML inventory file into normalized entries.
 * @param {string} filePath
 * @returns {Array<{ source: string, format: 'json' | 'yaml', id: string, payload: any }>}
 */
export function parseInputFile(filePath) {
  const ext = extname(filePath).toLowerCase();
  const rawText = readFileSync(filePath, 'utf8');
  if (ext === '.yaml' || ext === '.yml') {
    const doc = parseYAML(rawText);
    if (doc && Array.isArray(doc.items)) {
      return doc.items
        .filter((/** @type {any} */ item) => item?.id && item?.feedback)
        .map((/** @type {any} */ item) => ({ source: filePath, format: 'yaml', id: String(item.id), payload: item.feedback }));
    }
    if (doc && doc.id && doc.feedback) {
      return [{ source: filePath, format: 'yaml', id: String(doc.id), payload: doc.feedback }];
    }
    if (doc && doc.id && (doc.meta || doc.controls || doc.annex || doc.access)) {
      return [{ source: filePath, format: 'yaml', id: String(doc.id), payload: doc }];
    }
    throw new Error(`${filePath}: unrecognized YAML inventory shape`);
  }
  if (ext === '.json') {
    const doc = JSON.parse(rawText);
    if (Array.isArray(doc)) {
      return doc.map(item => ({ source: filePath, format: 'json', id: String(item?.id || ''), payload: item }));
    }
    if (doc && Array.isArray(doc.toys)) {
      return doc.toys.map((/** @type {any} */ item) => ({ source: filePath, format: 'json', id: String(item?.id || ''), payload: item }));
    }
    if (doc && typeof doc === 'object' && doc.id) {
      return [{ source: filePath, format: 'json', id: String(doc.id), payload: doc }];
    }
    throw new Error(`${filePath}: unrecognized JSON inventory shape`);
  }
  throw new Error(`${filePath}: unsupported file extension "${ext}"`);
}

/**
 * Collects input files from file or directory paths.
 * @param {string[]} inputs
 * @param {string} root
 */
function collectInputEntries(inputs, root) {
  const targets = inputs.length ? inputs.map(p => resolve(root, p)) : [join(root, 'docs', 'inventory')];
  /** @type {Array<{ source: string, format: 'json' | 'yaml', id: string, payload: any }>} */
  const entries = [];
  for (const target of targets) {
    if (!existsSync(target)) throw new Error(`Input path not found: ${target}`);
    const st = statSync(target);
    if (st.isDirectory()) {
      const files = readdirSync(target)
        .filter(name => /\.(json|ya?ml)$/i.test(name))
        .sort();
      for (const name of files) entries.push(...parseInputFile(join(target, name)));
    } else {
      entries.push(...parseInputFile(target));
    }
  }
  return entries;
}

/**
 * Builds a clean toys.json access object with review-only fields removed.
 * @param {any} src
 * @param {any} toy
 */
function cleanAccess(src, toy) {
  const base = toy?.access || {};
  const motor = Array.isArray(src?.motor) ? [...src.motor] : (Array.isArray(base.motor) ? [...base.motor] : []);
  return {
    flash: String(src?.flash || base.flash || 'none'),
    flashOn: String(src?.flashOn || base.flashOn || 'input'),
    motor,
    colour: String(src?.colour || base.colour || 'none'),
    sound: String(src?.sound || base.sound || (toy?.sound ? 'extra' : 'none')),
    motion: String(src?.motion || base.motion || 'calm'),
    calm: src?.calm !== undefined ? Boolean(src.calm) : Boolean(base.calm),
    checked: true,
  };
}

/**
 * Checks whether access markers changed relative to a toys.json entry.
 * @param {any} a
 * @param {any} toy
 */
function accessMarkersDiffer(a, toy) {
  if (!a || typeof a !== 'object') return false;
  const current = toy?.access || {};
  const next = cleanAccess(a, toy);
  for (const key of ACCESS_KEYS) {
    if (key === 'motor') {
      const m1 = [...(current.motor || [])].sort();
      const m2 = [...next.motor].sort();
      if (JSON.stringify(m1) !== JSON.stringify(m2)) return true;
      continue;
    }
    const def = key === 'flash' || key === 'colour' ? 'none'
      : key === 'flashOn' ? 'input'
        : key === 'sound' ? (toy?.sound ? 'extra' : 'none')
          : key === 'motion' ? 'calm'
            : false;
    if ((current[key] ?? def) !== next[key]) return true;
  }
  return false;
}

/**
 * Extracts and validates clean toys.json, annex.json, and brief deltas for one entry.
 * @param {{ source: string, format: 'json' | 'yaml', id: string, payload: any }} entry
 * @param {any} toy
 */
export function normalizeRecordPatch(entry, toy) {
  const { id, format, payload, source } = entry;
  /** @type {string[]} */
  const errors = [];
  const bad = (/** @type {string} */ recId, /** @type {string} */ msg) => errors.push(`${source} (${recId}): ${msg}`);

  /** @type {Record<string, any>} */
  const metaPatch = {};
  /** @type {string | null | undefined} */
  let helpQuipPatch;
  /** @type {any} */
  let accessPatch = null;
  /** @type {{ markdown?: string, columns?: number, pairings?: any[], notes?: any[] } | null} */
  let annexPatch = null;
  const briefs = { controls: false, findings: 0, expansions: 0, shelfMove: '', modular: /** @type {string[]} */ ([]) };

  if (format === 'json') {
    if (payload.shelfMove !== undefined && !MOVES.includes(payload.shelfMove)) {
      bad(id, `shelfMove "${payload.shelfMove}" is invalid`);
    }
    validateMeta(id, payload.meta, bad);
    validateAnnex(id, payload.annex, bad);
    if (payload.controls) validateControls(id, payload.controls, bad);

    const diff = diffMeta(payload.meta, payload.snapshot || toy);
    for (const [k, delta] of Object.entries(diff)) {
      if (k === 'number' && Number.isNaN(normalizeNumber(delta.to))) continue;
      metaPatch[k] = delta.to;
    }

    const quipEdit = payload.controls?.edits?.panel?.helpQuip;
    if (quipEdit !== undefined && quipEdit !== null) {
      helpQuipPatch = String(quipEdit) === '' ? null : String(quipEdit);
    }

    if (payload.access && (accessMarkersDiffer(payload.access, toy) || (!toy?.access && payload.access.checked === true))) {
      accessPatch = cleanAccess(payload.access, toy);
    }

    if (payload.annex && typeof payload.annex === 'object') {
      const md = typeof payload.annex.markdown === 'string'
        ? payload.annex.markdown
        : Array.isArray(payload.annex.body)
          ? annexToMarkdown({ body: payload.annex.body })
          : '';
      annexPatch = {
        markdown: md,
        ...(payload.annex.columns !== undefined ? { columns: Number(payload.annex.columns) } : {}),
        ...(payload.annex.pairings !== undefined ? { pairings: normalizePairings(payload.annex.pairings) } : {}),
        ...(payload.annex.notes !== undefined ? { notes: payload.annex.notes } : {}),
      };
    }

    if (payload.controls?.edits?.index !== null && payload.controls?.edits?.index !== undefined) briefs.controls = true;
    if (payload.controls?.edits?.panel?.entries !== null && payload.controls?.edits?.panel?.entries !== undefined) briefs.controls = true;
    briefs.findings = (payload.findings || []).filter((/** @type {any} */ f) => f?.text?.trim()).length;
    briefs.expansions = (payload.expansions || []).filter((/** @type {any} */ x) => x?.text?.trim()).length;
    if (payload.shelfMove && payload.shelfMove !== 'none') briefs.shelfMove = payload.shelfMove;
    const mod = payload.modular || {};
    if (mod.toTypeScript) briefs.modular.push('toTypeScript');
    if (mod.bar && mod.bar !== 'none') briefs.modular.push(mod.bar);
    if (Array.isArray(mod.adopt) && mod.adopt.length) briefs.modular.push(`adopt:${mod.adopt.join(',')}`);
    if (mod.extract?.trim()) briefs.modular.push('extract');
  } else {
    const edits = payload.meta?.edits || {};
    validateMeta(id, edits, bad);
    for (const [k, rawVal] of Object.entries(edits)) {
      if (!ALL_META_KEYS.includes(k)) {
        bad(id, `unknown meta edit key "${k}"`);
        continue;
      }
      metaPatch[k] = normalizeMetaValue(k, rawVal);
    }
    const move = payload.meta?.shelfMove;
    if (move !== undefined && move !== null && !MOVES.includes(move)) {
      bad(id, `shelfMove "${move}" is invalid`);
    }
    if (payload.controls) validateControls(id, payload.controls, bad);
    const quipEdit = payload.controls?.edits?.panel?.helpQuip;
    if (quipEdit !== undefined && quipEdit !== null) {
      helpQuipPatch = String(quipEdit) === '' ? null : String(quipEdit);
    }
    if (payload.access && typeof payload.access === 'object') {
      accessPatch = cleanAccess(payload.access, toy);
    }
    if (payload.annex !== undefined && payload.annex !== null) {
      if (Array.isArray(payload.annex)) {
        annexPatch = { markdown: annexToMarkdown({ body: payload.annex }) };
      } else {
        validateAnnex(id, payload.annex, bad);
        const md = typeof payload.annex.markdown === 'string'
          ? payload.annex.markdown
          : Array.isArray(payload.annex.body)
            ? annexToMarkdown({ body: payload.annex.body })
            : '';
        annexPatch = {
          markdown: md,
          ...(payload.annex.columns !== undefined ? { columns: Number(payload.annex.columns) } : {}),
          ...(payload.annex.pairings !== undefined ? { pairings: normalizePairings(payload.annex.pairings) } : {}),
          ...(payload.annex.notes !== undefined ? { notes: payload.annex.notes } : {}),
        };
      }
    }

    if (payload.controls?.edits?.index != null || payload.controls?.edits?.panel?.entries != null) briefs.controls = true;
    briefs.findings = (payload.findings || []).length;
    briefs.expansions = (payload.ideas || []).length;
    if (move && move !== 'none') briefs.shelfMove = move;
    const mod = payload.modular || {};
    if (mod.toTypeScript) briefs.modular.push('toTypeScript');
    if (mod.bar && mod.bar !== 'none') briefs.modular.push(mod.bar);
    if (Array.isArray(mod.adopt) && mod.adopt.length) briefs.modular.push(`adopt:${mod.adopt.join(',')}`);
    if (mod.extract?.trim()) briefs.modular.push('extract');
  }

  if (errors.length) throw new Error(errors.join('\n'));
  return { id, metaPatch, helpQuipPatch, accessPatch, annexPatch, briefs };
}

/**
 * Applies inventory records to toys.json and <id>/annex.json under root.
 * @param {{ root?: string, inputs?: string[], dry?: boolean }} [opts]
 */
export function applyInventory({ root = process.cwd(), inputs = [], dry = false } = {}) {
  const absRoot = resolve(root);
  const toysPath = join(absRoot, 'toys.json');
  const toys = JSON.parse(readFileSync(toysPath, 'utf8'));
  const entries = collectInputEntries(inputs, absRoot);

  /** @type {ReturnType<typeof normalizeRecordPatch>[]} */
  const patches = [];
  /** @type {string[]} */
  const errors = [];
  for (const entry of entries) {
    if (!entry.id || !toys[entry.id]) {
      errors.push(`${entry.source}: unknown toy id "${entry.id}"`);
      continue;
    }
    try {
      patches.push(normalizeRecordPatch(entry, toys[entry.id]));
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));

  const updatedToys = /** @type {string[]} */ ([]);
  const updatedAnnexes = /** @type {string[]} */ ([]);
  const warnings = /** @type {string[]} */ ([]);
  const codeBriefs = /** @type {Array<{ id: string } & ReturnType<typeof normalizeRecordPatch>['briefs']>} */ ([]);

  for (const patch of patches) {
    const toy = toys[patch.id];
    const beforeToy = JSON.stringify(toy);

    for (const [key, val] of Object.entries(patch.metaPatch)) {
      if (key === 'slate' || key === 'archive') {
        if (val === true) toy[key] = true;
        else delete toy[key];
      } else {
        toy[key] = val;
      }
    }
    if (patch.helpQuipPatch !== undefined && toy.helpQuip !== patch.helpQuipPatch) {
      toy.helpQuip = patch.helpQuipPatch;
    }
    if (patch.accessPatch) {
      toy.access = patch.accessPatch;
    }

    if (JSON.stringify(toy) !== beforeToy && !updatedToys.includes(patch.id)) {
      updatedToys.push(patch.id);
    }

    if (patch.annexPatch) {
      const toyDir = join(absRoot, patch.id);
      if (!existsSync(toyDir)) {
        warnings.push(`${patch.id}: folder missing, skipped annex.json write`);
      } else {
        const annexPath = join(toyDir, 'annex.json');
        const existing = existsSync(annexPath) ? JSON.parse(readFileSync(annexPath, 'utf8')) : null;
        const nextAnnex = buildAnnexJson(existing, patch.annexPatch.markdown || '', {
          columns: patch.annexPatch.columns,
          pairings: patch.annexPatch.pairings,
          notes: patch.annexPatch.notes,
        });
        const nextText = JSON.stringify(nextAnnex, null, 2) + '\n';
        const prevText = existsSync(annexPath) ? readFileSync(annexPath, 'utf8') : '';
        if (nextText !== prevText) {
          if (!dry) writeFileSync(annexPath, nextText);
          if (!updatedAnnexes.includes(patch.id)) updatedAnnexes.push(patch.id);
        }
      }
    }

    const b = patch.briefs;
    if (b.controls || b.findings || b.expansions || b.shelfMove || b.modular.length) {
      codeBriefs.push({ id: patch.id, ...b });
    }
  }

  if (updatedToys.length && !dry) {
    writeFileSync(toysPath, JSON.stringify(toys, null, 2) + '\n');
  }

  return {
    dry,
    recordsRead: entries.length,
    updatedToys,
    updatedAnnexes,
    warnings,
    codeBriefs,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  let dry = false;
  let root = process.cwd();
  /** @type {string[]} */
  const inputs = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dry') dry = true;
    else if (arg === '--root' && args[i + 1]) root = args[++i];
    else inputs.push(arg);
  }
  try {
    const res = applyInventory({ root, inputs, dry });
    const mode = res.dry ? ' (dry run)' : '';
    console.log(`Processed ${res.recordsRead} record(s)${mode}.`);
    console.log(`  toys.json updated (${res.updatedToys.length}): ${res.updatedToys.join(', ') || 'none'}`);
    console.log(`  annex.json updated (${res.updatedAnnexes.length}): ${res.updatedAnnexes.join(', ') || 'none'}`);
    for (const w of res.warnings) console.warn(`  warning: ${w}`);
    if (res.codeBriefs.length) {
      console.log(`  remaining code/shelf briefs (${res.codeBriefs.length}):`);
      for (const b of res.codeBriefs) {
        const parts = [
          b.controls && 'controls',
          b.findings && `${b.findings} finding(s)`,
          b.expansions && `${b.expansions} idea(s)`,
          b.shelfMove && b.shelfMove,
          ...b.modular,
        ].filter(Boolean);
        console.log(`    ${b.id}: ${parts.join(', ')}`);
      }
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
