// @ts-check
// Parses and renders annex Markdown and structured body blocks.

/**
 * @typedef {{ p: string } | { h: string } | { img: string, alt: string, caption?: string } | { quote: string, by?: string } | { columns: AnnexBlock[][] }} AnnexBlock
 */

const HEADING = /^#{1,6}\s+(.+?)\s*#*$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)\s*$/;
const QUOTE = /^>\s?(.*)$/;
const BY_LINE = /^(?:--|—|–)\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
const ORDERED = /^\d+\.\s+(.+)$/;

/** @param {unknown} text */
export function escapeAnnexHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch
  ));
}

/** @param {string} url */
export function safeAnnexUrl(url) {
  const clean = String(url ?? '').trim();
  if (!clean) return '';
  const compact = clean.replace(/[\u0000-\u001f\s]+/g, '').toLowerCase();
  if (/^(?:javascript|vbscript|data):/.test(compact)) return '';
  return clean;
}

/** Parses paragraphs, headings, images, quotes and lists. @param {string} markdown @returns {AnnexBlock[]} */
export function parseAnnexMarkdown(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  /** @type {AnnexBlock[]} */
  const blocks = [];
  /** @type {string[]} */
  let para = [];
  /** @type {string[]} */
  let quote = [];
  const flushPara = () => {
    if (!para.length) return;
    const isList = para.every(l => BULLET.test(l)) || para.every(l => ORDERED.test(l));
    blocks.push({ p: para.join(isList ? '\n' : ' ') });
    para = [];
  };
  const flushQuote = () => {
    if (!quote.length) return;
    let by = '';
    const last = quote[quote.length - 1];
    const byMatch = quote.length > 1 ? last.match(BY_LINE) : null;
    if (byMatch) { by = byMatch[1].trim(); quote.pop(); }
    const text = quote.filter(Boolean).join(' ').trim();
    if (text) blocks.push(by ? { quote: text, by } : { quote: text });
    quote = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushQuote(); continue; }
    const qm = line.match(QUOTE);
    if (qm) { flushPara(); quote.push(qm[1].trim()); continue; }
    flushQuote();
    const hm = line.match(HEADING);
    if (hm) { flushPara(); blocks.push({ h: hm[1].trim() }); continue; }
    const im = line.match(IMAGE);
    if (im) {
      flushPara();
      const src = im[2].trim(), alt = im[1].trim(), caption = (im[3] ?? '').trim();
      blocks.push(caption ? { img: src, alt, caption } : { img: src, alt });
      continue;
    }
    para.push(line);
  }
  flushPara();
  flushQuote();
  return blocks;
}

/** @param {string} text */
export function renderAnnexInline(text) {
  /** @type {string[]} */
  const codes = [];
  let html = escapeAnnexHtml(text).replace(/`([^`]+)`/g, (_, code) => {
    const i = codes.push(`<code>${code}</code>`) - 1;
    return `\u0000${i}\u0000`;
  });
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const safe = safeAnnexUrl(href.replace(/&amp;/g, '&'));
    if (!safe) return label;
    return `<a href="${escapeAnnexHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)] || '');
}

/** @param {AnnexBlock[]} blocks @param {string} [assetBase] @param {string} [still] @returns {string} */
export function renderAnnexHTML(blocks, assetBase = '', still = '') {
  if (!Array.isArray(blocks) || !blocks.length) return '';
  return blocks.map(b => {
    if ('columns' in b) {
      const cols = Array.isArray(b.columns) ? b.columns.slice(0, 4) : [];
      return `<div class="ax-columns">${cols.map(col => `<div>${renderAnnexHTML(col, assetBase, still)}</div>`).join('')}</div>`;
    }
    if ('h' in b) return `<h3>${renderAnnexInline(b.h)}</h3>`;
    if ('img' in b) {
      const requested = String(b.img) === 'still' ? still : safeAnnexUrl(b.img);
      const src = requested && requested !== still && !/^(?:https?:)?\/\/|^\//.test(requested) ? `${assetBase}${requested}` : requested;
      const fig = src ? `<img src="${escapeAnnexHtml(src)}" alt="${escapeAnnexHtml(b.alt)}" loading="lazy" decoding="async">` : '';
      const cap = b.caption ? `<figcaption>${renderAnnexInline(b.caption)}</figcaption>` : '';
      return `<figure class="ax-fig">${fig}${cap}</figure>`;
    }
    if ('quote' in b) {
      const by = b.by ? `<footer>${renderAnnexInline(b.by)}</footer>` : '';
      return `<blockquote><p>${renderAnnexInline(b.quote)}</p>${by}</blockquote>`;
    }
    const lines = String(b.p ?? '').split('\n');
    if (lines.every(l => BULLET.test(l))) return `<ul>${lines.map(l => `<li>${renderAnnexInline(l.replace(BULLET, '$1'))}</li>`).join('')}</ul>`;
    if (lines.every(l => ORDERED.test(l))) return `<ol>${lines.map(l => `<li>${renderAnnexInline(l.replace(ORDERED, '$1'))}</li>`).join('')}</ol>`;
    return `<p>${renderAnnexInline(b.p)}</p>`;
  }).join('\n');
}

/** Adds or drops `?dev` in a toy address and clears any hash. @param {string} href */
export function toggleDevUrl(href) {
  const u = new URL(href);
  u.hash = '';
  if (u.searchParams.has('dev')) {
    u.searchParams.delete('dev');
    return { url: u.href, dev: false };
  }
  u.searchParams.set('dev', '');
  return { url: u.href.replace(/([?&])dev=(?=&|$)/, '$1dev'), dev: true };
}
