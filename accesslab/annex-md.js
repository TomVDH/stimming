// @ts-check
// Parses and renders Annex Markdown for annex.json body blocks.
// Schema: docs/plans/annex.md (p, h, img, quote).

/**
 * @typedef {{ p: string } | { h: string } | { img: string, alt: string, caption?: string } | { quote: string, by?: string }} AnnexBlock
 */

const HEADING = /^#{1,6}\s+(.+?)\s*#*$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+["']([^"']*)["'])?\)\s*$/;
const QUOTE = /^>\s?(.*)$/;
const BY_LINE = /^(?:--|—|–)\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
const ORDERED = /^\d+\.\s+(.+)$/;

/** @param {unknown} text */
export function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch
  ));
}

/**
 * Rejects script and data schemes in links and images.
 * @param {string} url
 */
export function safeUrl(url) {
  const clean = String(url ?? '').trim();
  if (!clean) return '';
  const compact = clean.replace(/[\u0000-\u001f\s]+/g, '').toLowerCase();
  if (/^(?:javascript|vbscript|data):/.test(compact)) return '';
  return clean;
}

/**
 * Parses Markdown into annex.json body blocks.
 * @param {string} markdown
 * @returns {AnnexBlock[]}
 */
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
    if (byMatch) {
      by = byMatch[1].trim();
      quote.pop();
    }
    const text = quote.filter(Boolean).join(' ').trim();
    if (text) blocks.push(by ? { quote: text, by } : { quote: text });
    quote = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushQuote();
      continue;
    }
    const qm = line.match(QUOTE);
    if (qm) {
      flushPara();
      quote.push(qm[1].trim());
      continue;
    }
    flushQuote();
    const hm = line.match(HEADING);
    if (hm) {
      flushPara();
      blocks.push({ h: hm[1].trim() });
      continue;
    }
    const im = line.match(IMAGE);
    if (im) {
      flushPara();
      const src = im[2].trim();
      const alt = im[1].trim();
      const caption = (im[3] ?? '').trim();
      blocks.push(caption ? { img: src, alt, caption } : { img: src, alt });
      continue;
    }
    para.push(line);
  }
  flushPara();
  flushQuote();
  return blocks;
}

/**
 * Serializes annex.json body blocks or legacy sections into Markdown.
 * @param {any} annex
 * @returns {string}
 */
export function annexToMarkdown(annex) {
  if (!annex || typeof annex !== 'object') return '';
  /** @type {string[]} */
  const out = [];
  if (Array.isArray(annex.body) && annex.body.length) {
    for (const b of annex.body) {
      if (!b || typeof b !== 'object') continue;
      if (typeof b.h === 'string') out.push(`## ${b.h}`);
      else if (typeof b.img === 'string') {
        const cap = b.caption ? ` "${String(b.caption).replace(/"/g, "'")}"` : '';
        out.push(`![${b.alt ?? ''}](${b.img}${cap})`);
      } else if (typeof b.quote === 'string') {
        const body = String(b.quote).split('\n').map(l => `> ${l}`).join('\n');
        out.push(b.by ? `${body}\n> -- ${b.by}` : body);
      } else if (typeof b.p === 'string') out.push(b.p);
    }
    return out.join('\n\n');
  }
  // Legacy annex files hold idea and how paragraph arrays.
  if (Array.isArray(annex.idea) && annex.idea.length) {
    out.push('## Idea', ...annex.idea.map(String));
  }
  if (Array.isArray(annex.how) && annex.how.length) {
    out.push('## How it works', ...annex.how.map(String));
  }
  return out.join('\n\n');
}

/**
 * Renders safe inline Markdown spans as HTML.
 * @param {string} text
 * @returns {string}
 */
export function renderAnnexInline(text) {
  /** @type {string[]} */
  const codes = [];
  let html = escapeHtml(text).replace(/`([^`]+)`/g, (_, code) => {
    const i = codes.push(`<code>${code}</code>`) - 1;
    return `\u0000${i}\u0000`;
  });
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const safe = safeUrl(href.replace(/&amp;/g, '&'));
    if (!safe) return label;
    return `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)] || '');
}

/**
 * Renders annex body blocks as escaped HTML.
 * @param {AnnexBlock[]} blocks
 * @param {string} [assetBase]
 * @returns {string}
 */
export function renderAnnexHTML(blocks, assetBase = '') {
  if (!Array.isArray(blocks) || !blocks.length) return '';
  return blocks.map(b => {
    if ('h' in b) return `<h3>${renderAnnexInline(b.h)}</h3>`;
    if ('img' in b) {
      const safe = safeUrl(b.img);
      const src = safe && !/^(?:https?:)?\/\/|^\//.test(safe) ? `${assetBase}${safe}` : safe;
      const fig = src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(b.alt)}" loading="lazy">` : `<span class="ax-bad">Blocked image URL</span>`;
      const cap = b.caption ? `<figcaption>${renderAnnexInline(b.caption)}</figcaption>` : '';
      return `<figure class="ax-fig">${fig}${cap}</figure>`;
    }
    if ('quote' in b) {
      const by = b.by ? `<footer>${renderAnnexInline(b.by)}</footer>` : '';
      return `<blockquote><p>${renderAnnexInline(b.quote)}</p>${by}</blockquote>`;
    }
    const lines = String(b.p ?? '').split('\n');
    if (lines.every(l => BULLET.test(l))) {
      return `<ul>${lines.map(l => `<li>${renderAnnexInline(l.replace(BULLET, '$1'))}</li>`).join('')}</ul>`;
    }
    if (lines.every(l => ORDERED.test(l))) {
      return `<ol>${lines.map(l => `<li>${renderAnnexInline(l.replace(ORDERED, '$1'))}</li>`).join('')}</ol>`;
    }
    return `<p>${renderAnnexInline(b.p)}</p>`;
  }).join('\n');
}

/**
 * Counts words across annex blocks for the length guide.
 * @param {AnnexBlock[]} blocks
 * @returns {number}
 */
export function countAnnexWords(blocks) {
  let total = 0;
  for (const b of blocks || []) {
    const parts = 'h' in b ? [b.h] : 'img' in b ? [b.caption || ''] : 'quote' in b ? [b.quote, b.by || ''] : [b.p];
    for (const text of parts) {
      const clean = String(text || '').replace(/^[-*]\s+|^\d+\.\s+/gm, '');
      const words = clean.trim().split(/\s+/).filter(Boolean);
      total += words.length;
    }
  }
  return total;
}

/**
 * Builds a clean annex.json payload from Markdown and existing fields.
 * @param {any} existing
 * @param {string} markdown
 * @returns {Record<string, any>}
 */
export function buildAnnexJson(existing, markdown) {
  /** @type {Record<string, any>} */
  const out = {};
  const body = parseAnnexMarkdown(markdown);
  if (body.length) out.body = body;
  if (Array.isArray(existing?.pairings) && existing.pairings.length) out.pairings = structuredClone(existing.pairings.slice(0, 4));
  else if (existing?.pairing?.title && existing?.pairing?.artist) out.pairing = structuredClone(existing.pairing);
  if (Array.isArray(existing?.notes) && existing.notes.length) out.notes = structuredClone(existing.notes);
  return out;
}
