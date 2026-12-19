// The five load rules, as plain functions of text.
// Used by tests/loadpath.test.mjs.

// Drops // and /* */ comments. Quotes and templates stay whole, so https:// stays.
// Limit: regex literals and nested templates are not known.
export function stripJsComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') i++;
    } else if (c === '/' && n === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end < 0 ? src.length : end + 2;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c && (c === '`' || src[j] !== '\n')) j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

const SCRIPT = /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi;

// Returns the page and the script text, both without comments.
export function prepare(htmlRaw, files = []) {
  const html = htmlRaw.replace(/<!--[\s\S]*?-->/g, '');
  const inline = [];
  const clean = html.replace(SCRIPT, (m, open, body, close) => {
    if (/type\s*=\s*["']importmap["']/i.test(open)) return m;
    const js = stripJsComments(body);
    inline.push(js);
    return open + js + close;
  });
  return { html: clean, code: [...inline, ...files.map(stripJsComments)].join('\n') };
}

// Other toys whose modules the page loads from ../<id>/, by script or modulepreload.
export function borrowedToys(html, toyIds, self) {
  const found = new Set();
  const tags = html.match(/<(?:script|link)\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const isScript = /^<script/i.test(tag);
    if (!isScript && !/rel\s*=\s*["']modulepreload["']/i.test(tag)) continue;
    const url = tag.match(new RegExp(`\\b${isScript ? 'src' : 'href'}\\s*=\\s*["']\\.\\./([\\w-]+)/`, 'i'));
    if (url && url[1] !== self && toyIds.has(url[1])) found.add(url[1]);
  }
  return [...found];
}

const MARK = /\b\w+\s*\(\s*(['"`])first-frame\1/;

function importmap(html) {
  const m = html.match(/<script\b[^>]*type\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  try {
    return { at: m.index, imports: JSON.parse(m[1]).imports ?? {} };
  } catch (e) {
    throw new Error(`importmap is not valid JSON: ${e.message}`);
  }
}

const preloads = html => [...html.matchAll(/<link\b[^>]*>/gi)]
  .map(m => m[0]).filter(t => /rel\s*=\s*["']modulepreload["']/i.test(t));

const usesThree = ({ html, code }) =>
  importmap(html)?.imports.three != null || /(?:from\s*|import\s*\(\s*|import\s+)['"]three(?:\/[^'"]*)?['"]/.test(code);
const usesGl2 = ({ code }) => /getContext\(\s*['"]webgl2['"]/.test(code) || /['"][^'"]*shared\/gl\.js['"]/.test(code);

export const RULES = {
  mark: ({ code }) => MARK.test(code) || /\btoyLoad\s*\(/.test(code),
  'importmap-head': ({ html }) => {
    const map = importmap(html);
    if (!map) return true;
    const mod = html.search(/<script\b[^>]*type\s*=\s*["']module["']/i);
    const pre = html.search(/<link\b[^>]*rel\s*=\s*["']modulepreload["']/i);
    return [mod, pre].every(at => at < 0 || map.at < at);
  },
  'preload-three': ({ html }) => {
    const url = importmap(html)?.imports.three;
    if (url == null) return true;
    return preloads(html).some(tag => tag.match(/href\s*=\s*["']([^"']*)["']/i)?.[1] === url);
  },
  'async-compile': page => {
    if (usesThree(page)) return /compileAsync/.test(page.code);
    if (usesGl2(page)) return /COMPLETION_STATUS_KHR|\blinked\s*\(/.test(page.code);
    return true;
  },
  'fail-line': ({ html }) => /\bclass\s*=\s*["'](?:[^"']*\s)?fail(?:\s[^"']*)?["']/i.test(html),
};

export const RULE_NAMES = Object.keys(RULES);
