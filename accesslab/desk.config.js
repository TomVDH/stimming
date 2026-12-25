// @ts-check
// The project config: the one file another project replaces. TEMPLATE.md says how.
// Stimmings: the items are toys from toys.json, plus toy folders toys.json lacks yet.
import { inkOf, flagsHTML, techHTML, glyph, hasAccess } from './access-data.js';

/**
 * @typedef {object} Item
 * @property {string} id
 * @property {string} name
 * @property {string} group  One of the config's groups.
 * @property {string} [sub]  A second line under the name.
 * @property {string|null} [emblem]  An image path for the strip, from the site root.
 * @property {string|null} [accent]  A CSS colour or gradient; its first stop inks the item.
 * @property {boolean} [noPage]  toys.json lists the item but <id>/index.html is missing (hub.json).
 * @property {boolean} [noStill]  The item has no shared/stills/<id>.webp (hub.json).
 * @property {boolean} [noCard]  The item has no shared/cards/<id>.jpg (hub.json).
 * @property {boolean} [noLoop]  The item has no shared/loops/<id>.mp4 (hub.json).
 * @property {any} raw  The source record, for panels.
 */

export default {
  project: 'Stimmings',
  title: 'Toy desk',
  // Keys for the desk's own state: the tab and the filter.
  storage: 'stimming.desk.',
  // Paths here are from the site root; the desk lives one folder down.
  root: '../',
  // The pages beside the desk.
  links: [
    ['Access kit', 'access.html'], ['Type trials', 'type.html'],
    ['Shader bench', '../shaderbench/'], ['Glass lab', '../glasslab/'],
    ['Series lab', '../serieslab/'], ['City lab', '../citylab/'],
    ['Icon lab', '../icons/'],
  ],
  // Groups in strip order, with their filter word.
  groups: [['main', 'Main'], ['slate', 'Slate'], ['lab', 'Lab'], ['archive', 'Archive'], ['unlisted', 'Unlisted']],
  // Panel modules from ./panels/, in tab order.
  panels: ['feedback', 'icons', 'intro', 'share', 'signal'],
  // Tabs that open from More, not the tab row; a review never needs them.
  menu: ['signal', 'yaml'],
  // The item a bare address opens.
  first: 'railgun',

  /** The item's ink: the first stop of its accent. @param {Item} it */
  ink: it => inkOf(it.accent || ''),
  /** The line under the name: access flags, sound, tech tags. @param {Item} it */
  facts: it => (it.group === 'unlisted' ? '' : (hasAccess(it.id, it.raw) ? flagsHTML(it.id, it.raw) || '<span>No access flags</span>' : '<span>Access not checked</span>')
    + `<span>Access support: ${it.raw.a11y ?? 'none'}</span>`
    + (it.raw.sound ? `<span class="acc-i" style="color: var(--muted)">${glyph('sound')}<b>Sound</b></span>` : '') + techHTML(it.id, false, it.raw)),

  /** @returns {Promise<Item[]>} */
  async items() {
    const toys = await fetch('../toys.json', { cache: 'no-cache' }).then(r => r.json());
    // Folders toys.json lacks yet, keys with no page, still, card or loop; tools/hubdata.mjs writes all four.
    const hub = await fetch('hub.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ unlisted: [], noPage: [], noStill: [], noCard: [], noLoop: [] }));
    const noPage = new Set(hub.noPage || []);
    const noStill = new Set(hub.noStill || []);
    const noCard = new Set(hub.noCard || []);
    const noLoop = new Set(hub.noLoop || []);
    const listed = Object.entries(toys).map(([id, t]) => ({
      id, name: t.name, group: t.archive ? 'archive' : t.number != null ? 'main' : t.slate ? 'slate' : 'lab', emblem: t.emblem, accent: t.accent,
      sub: t.nl ? `${t.nl} <span class="ipa">/${t.ipa}/</span>` : '', noPage: noPage.has(id) || undefined, noStill: noStill.has(id) || undefined, noCard: noCard.has(id) || undefined, noLoop: noLoop.has(id) || undefined, raw: t,
    }));
    // Groups in strip order; the main shelf by number, the rest in file order.
    const rank = Object.fromEntries(this.groups.map(([g], i) => [g, i]));
    listed.sort((a, b) => rank[a.group] - rank[b.group] || (a.raw.number ?? 0) - (b.raw.number ?? 0));
    const unlisted = (hub.unlisted || []).map(([id, name]) => ({ id, name, group: 'unlisted', emblem: null, accent: null, sub: 'Not in toys.json yet', raw: { name, unlisted: true } }));
    return [...listed, ...unlisted];
  },
};
