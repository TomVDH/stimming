// The bench's home: the whole collection on one page, systems first.
// It is text only, made from the cards, the fronts and the toy audit.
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

/** A module of a system: a button when a card shows it. @param {{ name: string, card: string | null }} m */
const part = m => (m.card ? `<button type="button" data-id="${esc(m.card)}">${esc(m.name)}</button>` : `<span>${esc(m.name)}</span>`);

/**
 * The home page's markup.
 * @param {Record<string, any>} bench @param {readonly (readonly [string, string])[]} families @param {Record<string, any>} toys
 */
export function homeHtml(bench, families, toys) {
  const systems = systemsMap(bench).map(s => `<section class="sys">
<h2>${s.card ? `<button type="button" data-id="${esc(s.card)}">${esc(s.name)}</button>` : esc(s.name)}</h2>
<dl><dt>Drivers</dt><dd>${s.drivers.map(part).join('')}</dd><dt>Modules</dt><dd>${s.modules.map(part).join('')}</dd>${s.gives.length ? `<dt>Adds</dt><dd class="sig">${s.gives.map(g => `<span>${esc(g)}</span>`).join('')}</dd>` : ''}</dl>
</section>`).join('');
  // The system cards stand in the Systems part above.
  const groups = families.filter(([f]) => f !== 'system').map(([f, name]) => {
    const ids = Object.keys(bench).filter(id => bench[id].family === f);
    return ids.length ? `<p class="hd">${esc(name)} <small>${ids.length}</small></p><div class="tiles">${ids.map(id => `<button type="button" data-id="${esc(id)}"><b>${esc(bench[id].name)}</b><small>${tileFacts(id, bench, toys).map(esc).join(' · ')}</small></button>`).join('')}</div>` : '';
  }).join('');
  return `<p class="hd">Systems <small>${systemsMap(bench).length}</small></p><div class="systems">${systems}</div>${groups}`;
}
