// The bench's home and its picker: the whole collection, systems first.
// Both are text only, made from the cards, the fronts and the toy audit.
import { systemsMap, wiringOf } from './wiring.js';

const esc = (/** @type {unknown} */ t) => String(t).replace(/[&<>"]/g, c => (/** @type {Record<string, string>} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }))[c]);
const plural = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/**
 * What a tile says under a card's name: role, backends, toys.
 * @param {string} id @param {Record<string, any>} bench @param {Record<string, any>} toys
 */
export function tileFacts(id, bench, toys) {
  const card = bench[id], fx = card.fx, b = fx?.backends, any = fx?.role === 'driver';
  const roles = wiringOf(id, bench)?.roles ?? [], users = toys[card.file]?.users.length ?? 0;
  return [
    roles.join(', '),
    // A driver draws nothing: it runs with both backends.
    [(any || b?.webgpu) && 'WebGPU', (any || b?.webgl2) && 'WebGL2'].filter(Boolean).join(', '),
    users ? plural(users, 'toy') : '',
  ].filter(Boolean);
}

/** A card's tile picture. It has its size, so the page does not jump. @param {string} id */
const tileImg = id => `<img src="tiles/${esc(id)}.webp" width="448" height="252" alt="" loading="lazy" decoding="async">`;

/** A module of a system: a button when a card shows it. @param {{ name: string, card: string | null }} m */
const part = m => (m.card ? `<button type="button" data-id="${esc(m.card)}">${esc(m.name)}</button>` : `<span>${esc(m.name)}</span>`);

/**
 * The home page's markup.
 * @param {Record<string, any>} bench @param {readonly (readonly [string, string])[]} families @param {Record<string, any>} toys
 * @param {readonly string[]} [tiles] The cards that have a picture.
 */
export function homeHtml(bench, families, toys, tiles = []) {
  // A system with no card shows the picture of its first module that has one.
  const picOf = (/** @type {any} */ s) => [s.card ?? s.modules.map((/** @type {any} */ m) => m.card).find((/** @type {string | null} */ c) => c && tiles.includes(c))].find(c => c && tiles.includes(c));
  const systems = systemsMap(bench).map(s => `<section class="sys" id="home-system-${esc(s.id)}">
${picOf(s) ? `<button type="button" class="pic" data-id="${esc(picOf(s))}" tabindex="-1" aria-hidden="true">${tileImg(picOf(s))}</button>` : ''}<h2>${s.card ? `<button type="button" data-id="${esc(s.card)}">${esc(s.name)}</button>` : esc(s.name)}</h2>
<dl><dt>Drivers</dt><dd>${s.drivers.map(part).join('')}</dd><dt>Modules</dt><dd>${s.modules.map(part).join('')}</dd>${s.gives.length ? `<dt>Adds</dt><dd class="sig">${s.gives.map(g => `<span>${esc(g)}</span>`).join('')}</dd>` : ''}</dl>
</section>`).join('');
  // The system cards stand in the Systems part above.
  const groups = families.filter(([f]) => f !== 'system').map(([f, name]) => {
    const ids = Object.keys(bench).filter(id => bench[id].family === f);
    return ids.length ? `<p class="hd" id="home-family-${esc(f)}">${esc(name)} <small>${ids.length}</small></p><div class="tiles">${ids.map(id => `<button type="button" data-id="${esc(id)}">${tiles.includes(id) ? tileImg(id) : ''}<b>${esc(bench[id].name)}</b><small>${tileFacts(id, bench, toys).map(esc).join(' · ')}</small></button>`).join('')}</div>` : '';
  }).join('');
  return `<p class="hd" id="home-family-system">Systems <small>${systemsMap(bench).length}</small></p><div class="systems">${systems}</div>${groups}`;
}

/**
 * The picker's groups, and the order the bar steps in: Systems first, then the families, then Plain.
 * @param {Record<string, any>} bench @param {readonly (readonly [string, string])[]} families
 * @returns {[string, string[]][]}
 */
export function pickerGroups(bench, families) {
  const of = (/** @type {readonly [string, string]} */ [f, name]) => /** @type {[string, string[]]} */ ([name, Object.keys(bench).filter(id => bench[id].family === f)]);
  return [...families.filter(f => f[0] === 'system').map(of), ...families.filter(f => f[0] !== 'system').map(of), ['Plain', ['plain']]];
}

/** A card's marks in the picker: its role and its backends. @param {string} id @param {Record<string, any>} bench */
export const pickerMarks = (id, bench) => (bench[id] ? tileFacts(id, bench, {}) : []);

/**
 * True when every word of the query stands in the card's name, family, role or backends.
 * @param {string} query @param {string} id @param {string} family @param {Record<string, any>} bench
 */
export function pickerMatch(query, id, family, bench) {
  const text = [bench[id]?.name ?? 'Plain', family, ...pickerMarks(id, bench)].join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every(w => text.includes(w));
}

/**
 * The picker's list. Each button holds its family, for the search.
 * @param {[string, string[]][]} groups @param {Record<string, any>} bench @param {string | null} current
 * @param {readonly string[]} [tiles] The cards that have a picture.
 */
export function pickerHtml(groups, bench, current, tiles = []) {
  return groups.map(([g, ids]) => `<p class="hd">${esc(g)}</p>` + ids.map(id => {
    const marks = pickerMarks(id, bench);
    // In a group with pictures, a card with none keeps an empty place.
    const pic = tiles.includes(id) ? tileImg(id) : ids.some(x => tiles.includes(x)) ? '<i class="nopic"></i>' : '';
    return `<button type="button" data-id="${esc(id)}" data-family="${esc(g)}" aria-current="${id === current}">${pic}<span><b>${esc(bench[id]?.name ?? 'Plain')}</b>${marks.length ? `<small>${marks.map(esc).join(' · ')}</small>` : ''}</span></button>`;
  }).join('')).join('');
}

/**
 * The item an arrow key goes to, in a grid of items read by their boxes.
 * @param {{ left: number, top: number }[]} boxes @param {number} at @param {string} key
 * @returns {number} The new index; -1 leaves the list upward.
 */
export function pickerStep(boxes, at, key) {
  if (key === 'ArrowRight') return Math.min(boxes.length - 1, at + 1);
  if (key === 'ArrowLeft') return Math.max(0, at - 1);
  const here = boxes[at], down = key === 'ArrowDown';
  // The nearest row that way, then the nearest column in it.
  const rows = boxes.map((b, i) => ({ ...b, i })).filter(b => (down ? b.top > here.top + 1 : b.top < here.top - 1));
  if (!rows.length) return down ? at : -1;
  const row = rows.reduce((a, b) => (Math.abs(b.top - here.top) < Math.abs(a.top - here.top) ? b : a)).top;
  return rows.filter(b => Math.abs(b.top - row) < 1).reduce((a, b) => (Math.abs(b.left - here.left) < Math.abs(a.left - here.left) ? b : a)).i;
}

/** The systems a module is in: each by name, or their count when there are many. @param {{ id: string, name: string }[]} systems */
const systemFacts = systems => (systems.length > 2
  ? [{ text: 'systems', strong: String(systems.length), to: 'family:system' }]
  : systems.map(s => ({ text: `${s.name} system`, to: `system:${s.id}` })));

/**
 * A card's facts line. A fact with `to` is a link: a family or a system on the home, or the Toys tab.
 * @param {string} id @param {Record<string, any>} bench @param {readonly (readonly [string, string])[]} families @param {Record<string, any>} toys
 * @returns {{ text: string, strong?: string, to?: string }[]}
 */
export function cardFacts(id, bench, families, toys) {
  const card = bench[id], w = wiringOf(id, bench), b = card.fx?.backends, any = card.fx?.role === 'driver', f = toys[card.file];
  /** @type {{ text: string, strong?: string, to?: string }[]} */
  const backends = [(any || b?.webgpu) && 'WebGPU', (any || b?.webgl2) && 'WebGL2'].filter(Boolean).join(', ');
  // A card with no front shows its files.
  const facts = w
    ? [
      { text: '', strong: w.roles.join(', ') },
      { text: families.find(x => x[0] === card.family)?.[1] ?? '', to: `family:${card.family}` },
      // A system card is its own system.
      ...(card.family === 'system' ? [] : systemFacts(w.systems ?? [])),
      // A driver draws nothing: it runs with both backends.
      ...(backends ? [{ text: backends }] : []),
    ]
    : [card.file, ...card.also ?? []].map(x => ({ text: `shared/${x}` }));
  // The cards that hold the knobs this card leaves out.
  for (const m of card.more ?? []) if (bench[m]) facts.push({ text: `${bench[m].name} knobs`, to: `card:${m}` });
  if (f) facts.push({ text: plural(f.users.length, 'toy').replace(/^\d+ /, ''), strong: String(f.users.length), to: 'tab:toys' }, { text: 'main shelf', strong: String(f.users.filter((/** @type {any} */ u) => u.shelf === 'main').length), to: 'tab:toys' });
  return facts;
}

/** A facts line as markup. @param {{ text: string, strong?: string, to?: string }[]} facts */
export const factsHtml = facts => facts.map(f => {
  const inner = `${f.strong ? `<b>${esc(f.strong)}</b>${f.text ? ' ' : ''}` : ''}${esc(f.text)}`;
  return f.to ? `<button type="button" data-to="${esc(f.to)}">${inner}</button>` : `<span>${inner}</span>`;
}).join('');

/**
 * The page's flags after a switch. The backend is WebGPU with no flag, WebGL2 with `gl`.
 * ownGL: the browser takes WebGL2 with no flag, so WebGPU needs `gpu`.
 * @param {readonly string[]} flags @param {{ backend?: 'webgpu' | 'webgl2', dev?: boolean }} change @param {boolean} [ownGL]
 */
export function flagsAfter(flags, change, ownGL = false) {
  let out = flags.filter(f => /^(dev|gl|gpu)$/.test(f));
  if (change.backend) out = [...out.filter(f => f !== 'gl' && (change.backend === 'webgpu' || f !== 'gpu')), ...(change.backend === 'webgl2' ? ['gl'] : [])];
  if (change.backend === 'webgpu' && ownGL && !out.includes('gpu')) out.push('gpu');
  if (change.dev !== undefined) out = [...out.filter(f => f !== 'dev'), ...(change.dev ? ['dev'] : [])];
  return out;
}
