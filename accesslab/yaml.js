// @ts-check
// A small YAML writer for plain data: objects, arrays, strings, numbers, booleans, null.
// No library: js-yaml is cleared for ShadyOS only (docs/standards/code.md).

// A string needs quotes when YAML would read it as something else.
const PLAIN = /^[A-Za-z_][\w .,/@()'+&-]*$/;
const RESERVED = /^(true|false|yes|no|on|off|null|~)$/i;
const KEY_RE = /^(?:"((?:\\.|[^"\\])*)"|'((?:''|[^'])*)'|([^:\n]+?)):(?:\s(.*)|$)/;
const SCALAR_KEY_RE = /^(?:"((?:\\.|[^"\\])*)"|'((?:''|[^'])*)'|([^:\s][^:\n]*?)):(?:\s(.*)|$)/;

/** @param {string} s */
const str = s => (PLAIN.test(s) && !RESERVED.test(s) && !/[:#]\s|\s$|: |^\s/.test(s) ? s : JSON.stringify(s));
/** @param {any} v */
const scalar = v => (v === null || v === undefined ? 'null' : typeof v === 'string' ? str(v) : String(v));
/** @param {any} v */
// An object whose every value is empty counts as empty too; edits/annex keep clears, meta.edits keeps null clears.
const isEmpty = (/** @type {any} */ v, edits = false, key = '', keepNull = false, parentKey = '') => {
  if (v === null) return !keepNull;
  if (v === undefined) return true;
  if (v === '' && !edits) return true;
  if (Array.isArray(v)) return !v.length && !edits;
  if (typeof v === 'object') {
    const childEdits = edits || key === 'edits' || key === 'annex';
    const childKeepNull = keepNull || (parentKey === 'meta' && key === 'edits');
    return Object.entries(v).every(([k, x]) => isEmpty(x, childEdits, k, childKeepNull, key));
  }
  return false;
};
/**
 * Writes data as YAML. Empty values drop outside edits when `prune` is on;
 * `keepNull` writes cleared values as `null` instead (a full record, for a round trip).
 * @param {any} data @param {{ prune?: boolean, _edits?: boolean, keepNull?: boolean }} [opts]
 */
export function toYAML(data, { prune = true, _edits = false, keepNull = false } = {}) {
  const out = /** @type {string[]} */ ([]);
  const walk = (/** @type {any} */ v, /** @type {number} */ depth, /** @type {string} */ lead, edits = false, keepNull = false, parentKey = '') => {
    const pad = '  '.repeat(depth);
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item && typeof item === 'object') {
          const text = toYAML(item, { prune, _edits: edits, keepNull }).trimEnd();
          if (!text) {
            out.push(`${pad}- ${Array.isArray(item) ? '[]' : '{}'}`);
          } else {
            const lines = text.split('\n');
            out.push(`${pad}- ${lines[0]}`, ...lines.slice(1).map(l => `${pad}  ${l}`));
          }
        } else out.push(`${pad}- ${scalar(item)}`);
      }
      return;
    }
    for (const [k, val] of Object.entries(v)) {
      if (prune && isEmpty(val, edits, k, keepNull, parentKey)) continue;
      const editMode = edits || k === 'edits' || k === 'annex';
      const nextKeepNull = keepNull || (parentKey === 'meta' && k === 'edits');
      const key = str(k);
      if (val && typeof val === 'object' && !isEmpty(val, edits, k, keepNull, parentKey) && (!Array.isArray(val) || val.length)) {
        out.push(`${pad}${key}:`);
        walk(val, depth + 1, '', editMode, nextKeepNull, k);
      } else if (typeof val === 'string' && val.includes('\n')) {
        out.push(`${pad}${key}: |`, ...val.split('\n').map(l => `${pad}  ${l}`));
      } else out.push(`${pad}${key}: ${Array.isArray(val) ? '[]' : val && typeof val === 'object' ? '{}' : scalar(val)}`);
    }
    void lead;
  };
  walk(data, 0, '', _edits, keepNull, '');
  return out.join('\n') + '\n';
}

/**
 * Parses a YAML scalar token emitted by toYAML.
 * @param {string} raw
 * @returns {any}
 */
function parseScalar(raw) {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === '[]') return [];
  if (s === '{}') return {};
  if (s.startsWith('"') && s.endsWith('"')) return JSON.parse(s);
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('{') && s.endsWith('}'))) {
    try { return JSON.parse(s); } catch {}
  }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) return Number(s);
  return s;
}

/**
 * Strips inline YAML comments outside quoted strings.
 * @param {string} line
 */
function stripComment(line) {
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote === '"') {
      if (ch === '\\') { i++; continue; }
      if (ch === '"') quote = '';
    } else if (quote === "'") {
      if (ch === "'" && line[i + 1] === "'") { i++; continue; }
      if (ch === "'") quote = '';
    } else {
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
    }
  }
  return line;
}

/**
 * Extracts a key and optional rest from `key: val` syntax.
 * @param {string} content
 * @param {RegExp} pattern
 * @returns {{ key: string, rest: string | undefined } | null}
 */
function splitKeyValue(content, pattern = KEY_RE) {
  const m = content.match(pattern);
  if (!m) return null;
  const key = m[1] !== undefined
    ? JSON.parse(`"${m[1]}"`)
    : m[2] !== undefined
      ? m[2].replace(/''/g, "'")
      : m[3].trim();
  return { key, rest: m[4] };
}

/**
 * Parses YAML produced by toYAML (objects, arrays, multiline blocks, primitives).
 * @param {string} text
 * @returns {any}
 */
export function parseYAML(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  let i = 0;

  const indentOf = (/** @type {string} */ line) => line.length - line.trimStart().length;

  const nextMeaningful = (start = i) => {
    for (let k = start; k < lines.length; k++) {
      const cleaned = stripComment(lines[k]);
      if (cleaned.trim() !== '') return { index: k, indent: indentOf(lines[k]), content: cleaned.trim() };
    }
    return null;
  };

  /** @param {number} parentIndent */
  const readLiteralBlock = parentIndent => {
    /** @type {string[]} */
    const block = [];
    let blockIndent = -1;
    while (i < lines.length) {
      const raw = lines[i];
      if (raw.trim() === '') {
        block.push('');
        i++;
        continue;
      }
      const ind = indentOf(raw);
      if (ind <= parentIndent) break;
      if (blockIndent < 0) blockIndent = ind;
      block.push(raw.slice(Math.min(blockIndent, ind)));
      i++;
    }
    while (block.length && block[block.length - 1] === '') block.pop();
    return block.join('\n');
  };

  /** @param {number} baseIndent @returns {any} */
  const parseNode = baseIndent => {
    const first = nextMeaningful();
    if (!first || first.indent < baseIndent) return null;
    if (first.content === '-' || first.content.startsWith('- ')) return parseSeq(first.indent);
    return parseMap(first.indent);
  };

  /** @param {string} rest @param {number} keyIndent */
  const readValue = (rest, keyIndent) => {
    const trimmed = rest === undefined ? '' : rest.trim();
    if (trimmed === '|') return readLiteralBlock(keyIndent);
    if (trimmed !== '') return parseScalar(trimmed);
    const nxt = nextMeaningful();
    if (!nxt || nxt.indent <= keyIndent) return null;
    return parseNode(nxt.indent);
  };

  /** @param {number} seqIndent */
  const parseSeq = seqIndent => {
    /** @type {any[]} */
    const list = [];
    while (true) {
      const cur = nextMeaningful();
      if (!cur || cur.indent < seqIndent) break;
      if (cur.indent > seqIndent || (cur.content !== '-' && !cur.content.startsWith('- '))) break;
      i = cur.index + 1;
      const body = cur.content === '-' ? '' : cur.content.slice(2);
      if (!body.trim()) {
        const nxt = nextMeaningful();
        list.push(nxt && nxt.indent > seqIndent ? parseNode(nxt.indent) : null);
        continue;
      }
      const kv = splitKeyValue(body, SCALAR_KEY_RE);
      if (kv && !body.trim().startsWith('[')) {
        /** @type {Record<string, any>} */
        const obj = {};
        const itemIndent = cur.indent + 2;
        obj[kv.key] = readValue(kv.rest ?? '', cur.indent + 1);
        parseMapInto(itemIndent, obj);
        list.push(obj);
      } else {
        list.push(parseScalar(body));
      }
    }
    return list;
  };

  /** @param {number} mapIndent @param {Record<string, any>} out */
  const parseMapInto = (mapIndent, out) => {
    while (true) {
      const cur = nextMeaningful();
      if (!cur || cur.indent < mapIndent) break;
      if (cur.indent > mapIndent) break;
      if (cur.content === '-' || cur.content.startsWith('- ')) break;
      const kv = splitKeyValue(cur.content);
      if (!kv) {
        throw new Error(`Invalid YAML mapping line ${cur.index + 1}: ${cur.content}`);
      }
      i = cur.index + 1;
      out[kv.key] = readValue(kv.rest ?? '', mapIndent);
    }
    return out;
  };

  /** @param {number} mapIndent */
  const parseMap = mapIndent => parseMapInto(mapIndent, {});

  const first = nextMeaningful(0);
  if (!first) return {};
  return parseNode(first.indent);
}
