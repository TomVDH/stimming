// @ts-check
// The contact sheet's order: each item has one room and one object type.
// The sheet opens by room, with a section a type, or by type, with a section a room.

import { GROUPS } from './sheet-items.js';
import { LAMPS, LAMP_FROM } from '../shared/megacity/near/lamps.js';
import { BEDROOM, HOBBY, MAIN, OFFICE_ROW, RACK } from '../shared/megacity/near/sets.js';

/** @typedef {import('./sheet-items.js').Item} Item */

/** The rooms, in the order of the sheet. @type {Record<string, string>} */
export const ROOMS = {
  living: 'Living room', kitchen: 'Kitchen and dining', bedroom: 'Bedroom', child: 'Child\'s room', study: 'Study', hall: 'Hall and doors', any: 'Any room', window: 'By the window',
  balcony: 'Balcony', roof: 'Roof', lobby: 'Lobby', shop: 'Shops', office: 'Office',
};
/** The object types, in the order of the sheet. @type {Record<string, string>} */
export const TYPES = {
  whole: 'Whole rooms', seats: 'Sofas, chairs and stools', tables: 'Tables', beds: 'Beds', bedding: 'Bedding', storage: 'Shelves, wardrobes and drawers', units: 'Kitchen units', islands: 'Kitchen islands', desks: 'Desks and computers', tv: 'TVs',
  pendants: 'Pendants', chandeliers: 'Chandeliers and light bars', ceilinglights: 'Ceiling lights', walllights: 'Wall lights', lamps: 'Floor and table lamps', neon: 'Neon and string lights',
  plants: 'Plants', small: 'Small things', music: 'Instruments and records', hobby: 'Hobbies, sport and play', household: 'Laundry, boxes and tools', heat: 'Grills, heaters and shade',
  paint: 'Paint', walls: 'Feature walls', paper: 'Wallpaper', ceilings: 'Ceilings and floors', doors: 'Doors', frames: 'Frames and ways to hang', pictures: 'Pictures',
  people: 'People', animals: 'Animals', rare: 'Rare finds',
};

/** A room and a type for each set of furniture. @type {Map<number, [string, string]>} */
const PLACE = new Map();
const put = (/** @type {string} */ room, /** @type {string} */ type, /** @type {number[]} */ ...rows) => { for (const r of rows) PLACE.set(r, [room, type]); };
put('bedroom', 'beds', ...BEDROOM.double, ...BEDROOM.single);
put('child', 'beds', ...BEDROOM.kids, 26);
put('bedroom', 'tables', ...BEDROOM.bedside);
put('bedroom', 'storage', ...BEDROOM.wardrobe, BEDROOM.foot[1], 24, 25, 28);
{
  const [dressing, mirror, chair, chest, tent, beanbag, horse, desk] = BEDROOM.wall;
  put('bedroom', 'tables', dressing); put('bedroom', 'small', mirror); put('bedroom', 'seats', chair, BEDROOM.foot[0]);
  put('child', 'storage', chest); put('child', 'hobby', tent, horse); put('child', 'seats', beanbag); put('child', 'desks', desk);
}
put('living', 'seats', ...MAIN.sofa, ...MAIN.armchair, 4, 5);
put('living', 'tables', ...MAIN.low, 90);
put('kitchen', 'tables', ...MAIN.dining);
put('living', 'storage', 85, 6, 30, 15);
put('living', 'tv', ...MAIN.tv, 78);
put('kitchen', 'islands', 81, 82);
put('kitchen', 'units', 79, 80, 93, 94, 95, 96, 100, 101, 102, 103, 104, 105);
put('study', 'desks', ...MAIN.desk, 29, 16);
put('office', 'desks', 72, 73, ...[0, 1, 2, 3].map(i => OFFICE_ROW + i));
put('office', 'storage', 74);
put('living', 'plants', 0, 1, 2, 8, 9, 99, 31);
put('living', 'lamps', 10, 17);
put('living', 'small', 19, 21, 98, 3);
put('kitchen', 'small', 18, 20, 22, 97);
put('living', 'hobby', 23);
put('living', 'music', 11, 13, 27);
put('hall', 'storage', 14);
put('hall', 'household', 7, 12);
{
  // The pieces by the back wall, in the order of `HOBBIES`.
  const types = ['music', 'hobby', 'hobby', '', 'hobby', 'music', 'music', 'music', 'music', 'music', 'animals', 'storage'];
  HOBBY.forEach((row, i) => types[i] ? put('living', types[i], row) : put('hall', 'storage', row));
  put('living', 'plants', RACK);
}
// The cat tree belongs to the animals.
put('living', 'animals', 3);

// The older fixtures have code of their own, so they sort by number.
const OLD = ['pendants', 'pendants', 'pendants', 'chandeliers', 'pendants', 'pendants', 'pendants', 'ceilinglights', 'ceilinglights', 'ceilinglights', 'ceilinglights', 'walllights', 'lamps', 'lamps', 'lamps', 'lamps', 'neon', 'lamps', 'neon'];
const BARS = /chandelier|wheel|ring|bar$|cluster/i, FLUSH = /ceiling|fluted glass bowl/i;
/** @param {number} fix */
function lightType(fix) {
  const l = LAMPS[fix - LAMP_FROM];
  if (!l) return OLD[fix];
  if (l.hue) return 'neon';
  return l.on === 'floor' ? 'lamps' : l.on === 'wall' ? 'walllights' : FLUSH.test(l.name) ? 'ceilinglights' : BARS.test(l.name) ? 'chandeliers' : 'pendants';
}
const OUTSIDE = /** @type {Record<string, string>} */ ({
  plant: 'plants', tree: 'plants', planters: 'plants', herbs: 'plants', hanging: 'plants', chairs: 'seats', lounge: 'seats', egg: 'seats', parasol: 'heat', grill: 'heat', heat: 'heat',
  bike: 'hobby', board: 'hobby', scope: 'hobby', play: 'hobby', gym: 'hobby', laundry: 'household', bins: 'household', air: 'household', shelf: 'storage', screen: 'small', season: 'small', pets: 'animals', fixture: 'ceilinglights',
});
// The things by the glass, by their place in the sheet's list.
const SILL = (/** @type {number} */ i) => [0, 1, 20, 21].includes(i) ? 'plants' : [16, 17, 22, 23].includes(i) ? 'animals' : i > 23 || i === 8 || i === 9 ? 'lamps' : i === 10 || i === 11 ? 'music' : i === 18 || i === 19 ? 'hobby' : 'small';

/** An item's room and type. @param {Item} it @param {string} group Its list in `sheet-items.js`. @returns {[string, string]} */
export function placeOf(it, group) {
  const word = it.id.split(' ')[0];
  if (it.home) return [it.use === 2 ? 'bedroom' : 'living', 'whole'];
  if (it.shop !== undefined) return [it.use === 6 ? 'lobby' : 'shop', 'whole'];
  if (it.roof) return ['roof', 'whole'];
  if (it.lamp !== undefined) return ['balcony', 'walllights'];
  if (it.show) return ['balcony', OUTSIDE[it.show] ?? 'neon'];
  if (group === 'rare') return ['any', 'rare'];
  if (word === 'office') return ['office', 'ceilings'];
  if (it.name.startsWith('Bedding')) return ['bedroom', 'bedding'];
  if (it.row !== undefined) return PLACE.get(it.row) ?? ['', ''];
  if (it.fix !== undefined) return [it.fix === 11 ? 'kitchen' : it.fix === 15 ? 'study' : 'any', lightType(it.fix)];
  if (it.who !== undefined) return ['any', it.who > 19 && it.who < 24 ? 'animals' : it.who === 40 ? 'plants' : 'people'];
  if (it.sill) return ['window', word === 'star' ? 'neon' : SILL(+it.id.split(' ')[1])];
  if (it.door) return ['hall', 'doors'];
  return ['any', { picture: 'pictures', frame: 'frames', hang: 'frames', paint: 'paint', paper: 'paper', wall: 'walls', ceiling: 'ceilings' }[word] ?? ''];
}

/** Every item with its room and type. @type {{ item: Item, room: string, type: string }[]} */
export const ORDER = GROUPS.flatMap(g => g.items.map(item => { const [room, type] = placeOf(item, g.key); return { item, room, type }; }));

/**
 * A page of the sheet: its sections, each with its items.
 * @param {string} page `room-` or `type-`, then a key; or `all`.
 * @returns {{ name: string, items: Item[] }[]}
 */
export function sectionsOf(page) {
  const [by, key] = page.split('-'), cut = by === 'type' ? ROOMS : TYPES, own = by === 'type' ? 'type' : 'room', other = by === 'type' ? 'room' : 'type';
  if (page === 'all') return Object.keys(ROOMS).flatMap(r => sectionsOf(`room-${r}`).map(s => ({ ...s, name: `${ROOMS[r]}: ${s.name.toLowerCase()}` })));
  return Object.entries(cut).map(([k, name]) => ({ name, items: ORDER.filter(o => o[own] === key && o[other] === k).map(o => o.item) })).filter(s => s.items.length);
}
/** The pages that hold something. @param {'room' | 'type'} by @returns {[string, string][]} */
export const pagesOf = by => Object.entries(by === 'room' ? ROOMS : TYPES).filter(([k]) => ORDER.some(o => o[by] === k)).map(([k, name]) => [`${by}-${k}`, name]);
