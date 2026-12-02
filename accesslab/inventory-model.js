// @ts-check
// Shared inventory metadata schema, normalization, diffing, and validation helpers.

export const MOVES = ['none', 'to-main', 'to-lab', 'to-slate'];
export const TIERS = ['S', 'A', 'B', 'C'];
export const STAGES = ['alpha', 'beta', 'concept'];
export const TECH_TIERS = ['three', 'webgl2', 'canvas2d', 'dom'];

export const COPY_META_KEYS = ['name', 'nl', 'ipa', 'tag', 'tagNl', 'accent'];
export const CATALOG_META_KEYS = ['series', 'tier', 'stage', 'number', 'version', 'sub', 'emblem', 'sound', 'slate', 'archive', 'tech'];
export const ALL_META_KEYS = [...COPY_META_KEYS, ...CATALOG_META_KEYS];
export const NULLABLE_TEXT_META_KEYS = ['nl', 'ipa', 'tag', 'tagNl', 'series', 'tier', 'stage', 'version', 'sub', 'emblem'];
export const BOOLEAN_META_KEYS = ['sound', 'slate', 'archive'];
export const ACCESS_GATES = ['auto', 'on', 'off'];
export const ACCESS_FLASH = ['none', 'soft', 'strobe'];
export const ACCESS_FLASH_ON = ['input', 'auto'];
export const ACCESS_PATTERNS = ['none', 'mild', 'strong'];
export const ACCESS_MOTION = ['none', 'calm', 'strong'];
export const ACCESS_CONTRAST = ['normal', 'low', 'glare'];
export const ACCESS_COLOUR = ['none', 'hint', 'needed'];
export const ACCESS_SOUND = ['none', 'extra', 'needed'];
export const ACCESS_SOUND_RISK = ['sudden', 'sustained', 'high'];
export const ACCESS_MOTOR = ['taps', 'hold', 'drag', 'multi', 'keys', 'tilt'];
export const ACCESS_PACE = ['free', 'timed', 'fast'];
export const ACCESS_KEYS = ['gate', 'flash', 'flashOn', 'pattern', 'motion', 'contrast', 'colour', 'sound', 'soundRisk', 'motor', 'pace', 'calm'];

/**
 * Normalizes a toy tech object to canonical shape.
 * @param {any} value
 * @param {any} [fallback]
 * @returns {{ tier: string, webgpu: boolean, also?: string[] }}
 */
export function normalizeTech(value, fallback = null) {
  const src = value && typeof value === 'object' ? value : {};
  const base = fallback && typeof fallback === 'object' ? fallback : {};
  const tier = typeof src.tier === 'string' && src.tier.trim()
    ? src.tier.trim()
    : (typeof base.tier === 'string' && base.tier.trim() ? base.tier.trim() : 'three');
  const webgpu = src.webgpu !== undefined ? Boolean(src.webgpu) : Boolean(base.webgpu);
  const rawAlso = src.also !== undefined ? src.also : base.also;
  const alsoList = Array.isArray(rawAlso)
    ? rawAlso.map(x => String(x ?? '').trim()).filter(Boolean)
    : typeof rawAlso === 'string'
      ? rawAlso.split(',').map(x => x.trim()).filter(Boolean)
      : [];
  /** @type {{ tier: string, webgpu: boolean, also?: string[] }} */
  const out = { tier, webgpu };
  if (alsoList.length) out.also = alsoList;
  return out;
}

/**
 * Parses a positive shelf number or null; returns NaN for invalid values.
 * @param {unknown} value
 * @returns {number | null}
 */
export function normalizeNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!/^\d+$/.test(trimmed)) return Number.NaN;
    const n = Number(trimmed);
    return Number.isInteger(n) && n > 0 ? n : Number.NaN;
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : Number.NaN;
  }
  return Number.NaN;
}

/**
 * Normalizes one toys.json metadata field value.
 * @param {string} key
 * @param {unknown} value
 * @returns {any}
 */
export function normalizeMetaValue(key, value) {
  if (NULLABLE_TEXT_META_KEYS.includes(key)) {
    return value == null || value === '' ? null : String(value);
  }
  if (key === 'name' || key === 'accent') return String(value ?? '');
  if (key === 'number') return normalizeNumber(value);
  if (BOOLEAN_META_KEYS.includes(key)) return Boolean(value);
  if (key === 'tech') return normalizeTech(value);
  return value ?? null;
}

/**
 * Builds the full editable metadata baseline from a toys.json entry.
 * @param {any} toy
 */
export function normalizeMetaFromToy(toy) {
  return {
    name: String(toy?.name ?? ''),
    nl: normalizeMetaValue('nl', toy?.nl),
    ipa: normalizeMetaValue('ipa', toy?.ipa),
    tag: normalizeMetaValue('tag', toy?.tag),
    tagNl: normalizeMetaValue('tagNl', toy?.tagNl),
    accent: String(toy?.accent ?? ''),
    accentBase: '',
    series: normalizeMetaValue('series', toy?.series),
    tier: normalizeMetaValue('tier', toy?.tier),
    stage: normalizeMetaValue('stage', toy?.stage),
    number: normalizeNumber(toy?.number),
    version: normalizeMetaValue('version', toy?.version),
    sub: normalizeMetaValue('sub', toy?.sub),
    emblem: normalizeMetaValue('emblem', toy?.emblem),
    sound: Boolean(toy?.sound),
    slate: Boolean(toy?.slate),
    archive: Boolean(toy?.archive),
    tech: normalizeTech(toy?.tech),
    notes: '',
  };
}

/**
 * Checks equality of two values for one metadata field after normalization.
 * @param {string} key
 * @param {unknown} a
 * @param {unknown} b
 */
export function metaValueEqual(key, a, b) {
  if (key === 'number') {
    const na = normalizeNumber(a);
    const nb = normalizeNumber(b);
    return na === nb;
  }
  if (key === 'tech') {
    return JSON.stringify(normalizeTech(a)) === JSON.stringify(normalizeTech(b));
  }
  return JSON.stringify(normalizeMetaValue(key, a)) === JSON.stringify(normalizeMetaValue(key, b));
}

/**
 * Returns changed metadata keys relative to a snapshot.
 * @param {any} meta
 * @param {any} snapshot
 * @param {string[]} [keys]
 * @returns {Record<string, { from: any, to: any }>}
 */
export function diffMeta(meta, snapshot, keys = ALL_META_KEYS) {
  /** @type {Record<string, { from: any, to: any }>} */
  const out = {};
  if (!meta || typeof meta !== 'object') return out;
  for (const key of keys) {
    // Missing keys in older records mean unedited catalog fields, not deletions.
    if (meta[key] === undefined) continue;
    if (metaValueEqual(key, meta[key], snapshot?.[key])) continue;
    const from = snapshot?.[key] === undefined ? (BOOLEAN_META_KEYS.includes(key) ? false : null) : snapshot[key];
    const norm = normalizeMetaValue(key, meta[key]);
    out[key] = { from, to: typeof norm === 'number' && Number.isNaN(norm) ? meta[key] : norm };
  }
  return out;
}

/**
 * Cleans song pairing rows, keeping non-empty title/artist and at most 4 items.
 * @param {any} list
 * @returns {Array<{ title: string, artist: string, apple?: string, spotify?: string, youtube?: string }>}
 */
export function normalizePairings(list) {
  if (!Array.isArray(list)) return [];
  /** @type {Array<{ title: string, artist: string, apple?: string, spotify?: string, youtube?: string }>} */
  const out = [];
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const title = String(row.title ?? '').trim();
    const artist = String(row.artist ?? '').trim();
    if (!title || !artist) continue;
    /** @type {{ title: string, artist: string, apple?: string, spotify?: string, youtube?: string }} */
    const clean = { title, artist };
    for (const service of /** @type {const} */ (['apple', 'spotify', 'youtube'])) {
      const url = String(row[service] ?? '').trim();
      if (url) clean[service] = url;
    }
    out.push(clean);
    if (out.length >= 4) break;
  }
  return out;
}

/**
 * Validates editable metadata fields on a review record.
 * @param {string} id
 * @param {any} meta
 * @param {(id: string, msg: string) => void} bad
 */
export function validateMeta(id, meta, bad) {
  if (meta === undefined || meta === null) return;
  if (typeof meta !== 'object' || Array.isArray(meta)) {
    bad(id, 'meta is not an object');
    return;
  }
  for (const key of ['name', 'accent', 'accentBase', 'notes']) {
    if (meta[key] !== undefined && typeof meta[key] !== 'string') {
      bad(id, `meta.${key} is not a string`);
    }
  }
  for (const key of NULLABLE_TEXT_META_KEYS) {
    if (meta[key] !== undefined && meta[key] !== null && typeof meta[key] !== 'string') {
      bad(id, `meta.${key} is not text or null`);
    }
  }
  if (meta.tier !== undefined && meta.tier !== null && meta.tier !== '' && !TIERS.includes(meta.tier)) {
    bad(id, `meta.tier "${meta.tier}" is not one of ${TIERS.join(', ')}`);
  }
  if (meta.stage !== undefined && meta.stage !== null && meta.stage !== '' && !STAGES.includes(meta.stage)) {
    bad(id, `meta.stage "${meta.stage}" is not one of ${STAGES.join(', ')}`);
  }
  if (meta.number !== undefined && Number.isNaN(normalizeNumber(meta.number))) {
    bad(id, `meta.number "${meta.number}" must be a positive integer or null`);
  }
  for (const key of BOOLEAN_META_KEYS) {
    if (meta[key] !== undefined && typeof meta[key] !== 'boolean') {
      bad(id, `meta.${key} is not true or false`);
    }
  }
  if (meta.tech !== undefined) {
    if (!meta.tech || typeof meta.tech !== 'object' || Array.isArray(meta.tech)) {
      bad(id, 'meta.tech is not an object');
      return;
    }
    if (!TECH_TIERS.includes(meta.tech.tier)) {
      bad(id, `meta.tech.tier "${meta.tech.tier}" is not one of ${TECH_TIERS.join(', ')}`);
    }
    if (typeof meta.tech.webgpu !== 'boolean') {
      bad(id, 'meta.tech.webgpu is not true or false');
    }
    if (meta.tech.also !== undefined && (!Array.isArray(meta.tech.also) || meta.tech.also.some((/** @type {any} */ x) => typeof x !== 'string'))) {
      bad(id, 'meta.tech.also is not a list of strings');
    }
  }
}

/**
 * Validates optional Annex edits on a review record.
 * @param {string} id
 * @param {any} annex
 * @param {(id: string, msg: string) => void} bad
 */
export function validateAnnex(id, annex, bad) {
  if (annex === undefined || annex === null) return;
  if (typeof annex !== 'object' || Array.isArray(annex)) {
    bad(id, 'annex is not an object or null');
    return;
  }
  if (annex.markdown !== undefined && typeof annex.markdown !== 'string') {
    bad(id, 'annex.markdown is not a string');
  }
  if (annex.body !== undefined && !Array.isArray(annex.body)) {
    bad(id, 'annex.body is not a list');
  }
  if (annex.columns !== undefined && (!Number.isInteger(annex.columns) || annex.columns < 1 || annex.columns > 4)) {
    bad(id, `annex.columns "${annex.columns}" must be 1..4`);
  }
  if (annex.pairings !== undefined) {
    if (!Array.isArray(annex.pairings) || annex.pairings.length > 4) {
      bad(id, 'annex.pairings must be a list of at most 4 songs');
    } else {
      for (const row of annex.pairings) {
        if (!row || typeof row !== 'object' || typeof row.title !== 'string' || !row.title.trim() || typeof row.artist !== 'string' || !row.artist.trim()) {
          bad(id, 'annex.pairings entry needs title and artist text');
        }
      }
    }
  }
  if (annex.notes !== undefined && !Array.isArray(annex.notes)) {
    bad(id, 'annex.notes is not a list');
  }
}

/**
 * Normalizes accessibility markers for a toy with full defaults.
 * @param {any} src
 * @param {any} [toy]
 */
export function normalizeAccess(src, toy = null) {
  const a = src && typeof src === 'object' ? src : {};
  return {
    gate: String(a.gate || 'auto'),
    flash: String(a.flash || 'none'),
    flashOn: String(a.flashOn || 'input'),
    pattern: String(a.pattern || 'none'),
    motion: String(a.motion || 'calm'),
    contrast: String(a.contrast || 'normal'),
    colour: String(a.colour || 'none'),
    sound: String(a.sound || (toy?.sound ? 'extra' : 'none')),
    soundRisk: Array.isArray(a.soundRisk) ? [...a.soundRisk] : [],
    motor: Array.isArray(a.motor) ? [...a.motor] : [],
    pace: String(a.pace || 'free'),
    calm: Boolean(a.calm),
  };
}

/**
 * Compares two access objects across all normalized markers regardless of array order.
 * @param {any} a
 * @param {any} b
 * @param {any} [toy]
 */
export function accessMarkersEqual(a, b, toy = null) {
  const na = normalizeAccess(a, toy);
  const nb = normalizeAccess(b, toy);
  for (const key of ACCESS_KEYS) {
    if (key === 'motor' || key === 'soundRisk') {
      const la = [...(na[key] || [])].sort();
      const lb = [...(nb[key] || [])].sort();
      if (JSON.stringify(la) !== JSON.stringify(lb)) return false;
    } else if (na[/** @type {keyof typeof na} */ (key)] !== nb[/** @type {keyof typeof nb} */ (key)]) {
      return false;
    }
  }
  return true;
}

/**
 * Builds a clean toys.json access record, omitting review notes and optional defaults.
 * @param {any} src
 * @param {any} [toy]
 * @param {boolean} [stampChecked]
 */
export function cleanAccessForToys(src, toy = null, stampChecked = true) {
  const norm = normalizeAccess(src, toy);
  /** @type {Record<string, any>} */
  const out = {
    flash: norm.flash,
    flashOn: norm.flashOn,
    motor: norm.motor,
    colour: norm.colour,
    sound: norm.sound,
    motion: norm.motion,
    calm: norm.calm,
  };
  if (norm.gate !== 'auto') out.gate = norm.gate;
  if (norm.pattern !== 'none') out.pattern = norm.pattern;
  if (norm.contrast !== 'normal') out.contrast = norm.contrast;
  if (norm.soundRisk.length) out.soundRisk = norm.soundRisk;
  if (norm.pace !== 'free') out.pace = norm.pace;
  if (stampChecked) out.checked = true;
  else if (toy?.access?.checked !== undefined) out.checked = toy.access.checked;
  return out;
}

/**
 * Validates accessibility markers on a review or toys.json record.
 * @param {string} id
 * @param {any} access
 * @param {(id: string, msg: string) => void} bad
 */
export function validateAccess(id, access, bad) {
  if (access === undefined || access === null) return;
  if (typeof access !== 'object' || Array.isArray(access)) {
    bad(id, 'access is not an object or null');
    return;
  }
  const enumChecks = /** @type {[string, string[]][]} */ ([
    ['gate', ACCESS_GATES],
    ['flash', ACCESS_FLASH],
    ['flashOn', ACCESS_FLASH_ON],
    ['pattern', ACCESS_PATTERNS],
    ['motion', ACCESS_MOTION],
    ['contrast', ACCESS_CONTRAST],
    ['colour', ACCESS_COLOUR],
    ['sound', ACCESS_SOUND],
    ['pace', ACCESS_PACE],
  ]);
  for (const [key, allowed] of enumChecks) {
    if (access[key] !== undefined && !allowed.includes(access[key])) {
      bad(id, `access.${key} "${access[key]}" is not one of ${allowed.join(', ')}`);
    }
  }
  const listChecks = /** @type {[string, string[]][]} */ ([
    ['soundRisk', ACCESS_SOUND_RISK],
    ['motor', ACCESS_MOTOR],
  ]);
  for (const [key, allowed] of listChecks) {
    if (access[key] === undefined) continue;
    if (!Array.isArray(access[key])) {
      bad(id, `access.${key} is not a list`);
      continue;
    }
    for (const item of access[key]) {
      if (!allowed.includes(item)) bad(id, `access.${key} entry "${item}" is not one of ${allowed.join(', ')}`);
    }
  }
  if (access.calm !== undefined && typeof access.calm !== 'boolean') {
    bad(id, 'access.calm is not true or false');
  }
  if (access.notes !== undefined && typeof access.notes !== 'string') {
    bad(id, 'access.notes is not a string');
  }
}

/**
 * Projects unsaved Feedback edits onto a cloned toys.json record for live previews.
 * @param {any} toy
 * @param {any} draft
 * @returns {{ toy: any, hasEdits: boolean }}
 */
export function projectDraftToy(toy, draft) {
  const merged = structuredClone(toy && typeof toy === 'object' ? toy : {});
  if (!draft || typeof draft !== 'object') return { toy: merged, hasEdits: false };
  let hasEdits = false;

  const metaDiff = diffMeta(draft.meta, draft.snapshot || toy);
  for (const [key, delta] of Object.entries(metaDiff)) {
    if (key === 'number' && Number.isNaN(normalizeNumber(delta.to))) continue;
    if (key === 'slate' || key === 'archive') {
      if (delta.to === true) merged[key] = true;
      else delete merged[key];
    } else {
      merged[key] = delta.to;
    }
    hasEdits = true;
  }

  const quipEdit = draft.controls?.edits?.panel?.helpQuip;
  if (quipEdit !== null && quipEdit !== undefined) {
    const nextQuip = String(quipEdit) === '' ? null : String(quipEdit);
    if (merged.helpQuip !== nextQuip) hasEdits = true;
    merged.helpQuip = nextQuip;
  }

  if (draft.access && typeof draft.access === 'object') {
    const changed = !accessMarkersEqual(draft.access, merged.access, merged);
    if (changed) {
      merged.access = cleanAccessForToys(draft.access, merged, false);
      hasEdits = true;
    }
  }

  return { toy: merged, hasEdits };
}
