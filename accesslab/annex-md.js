// @ts-check
// Feedback Lab Annex helpers backed by the toy pages' shared renderer (shared/annex-content.js).
import { escapeAnnexHtml, parseAnnexMarkdown, renderAnnexHTML, renderAnnexInline, safeAnnexUrl } from '../shared/annex-content.js';

/** @typedef {import('../shared/annex-content.js').AnnexBlock} AnnexBlock */

export { escapeAnnexHtml as escapeHtml, parseAnnexMarkdown, renderAnnexHTML, renderAnnexInline, safeAnnexUrl as safeUrl };

/**
 * Serializes annex.json body blocks, markdown, or legacy sections into Markdown.
 * @param {any} annex
 * @returns {string}
 */
export function annexToMarkdown(annex) {
  if (!annex || typeof annex !== 'object') return '';
  if (typeof annex.markdown === 'string' && annex.markdown.trim()) return annex.markdown.trim();
  /** @type {string[]} */
  const out = [];
  /** @param {any[]} blocks */
  const emitBlocks = blocks => {
    for (const b of blocks) {
      if (!b || typeof b !== 'object') continue;
      if (Array.isArray(b.columns)) {
        for (const col of b.columns) if (Array.isArray(col)) emitBlocks(col);
      } else if (typeof b.h === 'string') out.push(`## ${b.h}`);
      else if (typeof b.img === 'string') {
        const cap = b.caption ? ` "${String(b.caption).replace(/"/g, "'")}"` : '';
        out.push(`![${b.alt ?? ''}](${b.img}${cap})`);
      } else if (typeof b.quote === 'string') {
        const body = String(b.quote).split('\n').map(l => `> ${l}`).join('\n');
        out.push(b.by ? `${body}\n> -- ${b.by}` : body);
      } else if (typeof b.p === 'string') out.push(b.p);
    }
  };
  if (Array.isArray(annex.body) && annex.body.length) {
    emitBlocks(annex.body);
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
 * Counts words across annex blocks (including nested columns) for the length guide.
 * @param {AnnexBlock[]} blocks
 * @returns {number}
 */
export function countAnnexWords(blocks) {
  let total = 0;
  for (const b of blocks || []) {
    if ('columns' in b) {
      for (const col of b.columns || []) total += countAnnexWords(col);
      continue;
    }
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
  if (Number(existing?.columns) > 1) out.columns = Math.max(1, Math.min(4, Number(existing.columns)));
  if (Array.isArray(existing?.pairings) && existing.pairings.length) out.pairings = structuredClone(existing.pairings.slice(0, 4));
  else if (existing?.pairing?.title && existing?.pairing?.artist) out.pairing = structuredClone(existing.pairing);
  if (Array.isArray(existing?.notes) && existing.notes.length) out.notes = structuredClone(existing.notes);
  return out;
}
