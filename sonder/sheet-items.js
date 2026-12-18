// @ts-check
// The contact sheet's list: every item Sonder can put in or on a home.
// The room items give the values that `sheet-patch.js` sets in the room shader.

/**
 * @typedef {object} Item
 * @property {string} id The item's code on the sheet and in the marks.
 * @property {string} name
 * @property {string} how How Sonder draws it.
 * @property {string} [note] Where it shows, or a fault found.
 * @property {number} [row] Its row in SETS.
 * @property {'wall' | 'back' | 'left' | 'right'} [at] The wall it needs; without one it stands free.
 * @property {number} [fix] The light fixture.
 * @property {number} [odd] The flat piece by the back wall.
 * @property {number} [who] The figure's cell.
 * @property {number[]} [art] Hang, picture, feature wall, ceiling, frame.
 * @property {number} [paint] The paint tone.
 * @property {number} [pattern] The feature wall's pattern and colour.
 * @property {number[]} [sill] Shelf: 0 small thing, 1 lit thing, 2 star; then its number.
 * @property {number[]} [door] Doorway: 1 shut or 2 open, the room behind, the clock.
 * @property {number} [use] The room's use.
 * @property {number} [shop]
 * @property {boolean} [disco]
 * @property {string} [show] The balcony piece.
 * @property {number} [lamp] The balcony wall lamp.
 * @property {'terrace' | 'service'} [roof]
 * @property {number} [seed]
 * @property {number} [kind] Which shape of a turned piece the seed picks.
 * @property {number} [draw] A balcony piece's first or second random number must be below (positive) or above (negative) this.
 * @property {boolean} [up] The view looks at the ceiling.
 * @property {any} [home] A whole furnished room: its plan, as the layout module takes it.
 * @property {number} [nth] Which random number `draw` tests, from 0.
 */

import { PICTURES, FRAMES } from '../shared/megacity/near/art.js';
import { KINDS, turned } from '../shared/megacity/near/turned.js';
import { BEDROOM, EGGS, MAIN, OFFICE_ROW } from '../shared/megacity/near/sets.js';
import { OFFICE_CEILINGS, TV_FRAMES } from '../shared/megacity/near/tech.js';
import { CEILINGS, DOORS, FEATURES, PAINTS, PAPERS } from '../shared/megacity/near/surfaces.js';

const BOX = 'Boxes and balls', CARD = 'Flat card', TURN = 'Card that turns to the eye', PAINT = 'Painted on the surface', RELIEF = 'Stands off the wall', TRACED = 'True 3D shape', MESH = 'Real 3D';
/** @param {string} how @param {[number, string, any?][]} list */
const sets = (how, list) => list.map(([row, name, o = {}]) => ({ id: `set ${row}${o.kind === undefined ? '' : ` ${o.seed}`}`, name, how, row, ...o }));

/** The room number that picks one kind of a turned shape, as `rmPick` does. @param {string} name @param {number} kind */
const seedFor = (name, kind) => {
  const salt = 30 + turned(name === 'cup' ? 'teapot' : name);
  for (let s = 3 + kind * 2; ; s++) { const v = (s * 1.3717 + salt * 0.618034) % 1 * KINDS; if (Math.floor(v) === kind && v % 1 > 0.05 && v % 1 < 0.95) return s; }
};
/** The room number whose `rmPick` for a salt falls in part i of n. @param {number} salt @param {number} i @param {number} n */
const seedAt = (salt, i, n) => { for (let s = 13; ; s++) { const v = (s * 1.3717 + salt * 0.618034) % 1 * n; if (Math.floor(v) === i && v % 1 > 0.08 && v % 1 < 0.92) return s; } };
/** Every turned shape in all its kinds: the set's row, the shape, its kinds. @type {[number, string, string[]][]} */
const SHAPES = [
  [17, 'table lamp', ['Gourd lamp', 'Ribbed urn lamp', 'Brass stick lamp', 'Stacked stone lamp']],
  [18, 'bottle', ['Red wine', 'Burgundy', 'Champagne', 'Decanter and tumblers']],
  [19, 'candle', ['Brass candlesticks', 'Iron candlesticks', 'Pillar candles', 'Candles in jars']],
  [22, 'fruit bowl', ['Mixed fruit', 'Lemons in wood', 'Apples on a foot', 'Bananas and oranges']],
  [97, 'teapot', ['Round teapot', 'Tall enamel pot', 'Cast iron pot', 'Clay pot']],
  [98, 'flowers', ['Peonies', 'Tulips', 'Yellow buttons', 'Dried grass']],
  [5, 'stool', ['Three-legged stool', 'Steel stool', 'Ceramic stool', 'Turned block']],
  [10, 'floor lamp', ['Brass floor lamp', 'Tripod lamp', 'Turned post lamp', 'Paper column']],
  [90, 'side table', ['Pedestal table', 'Steel tray table', 'Clay table', 'Four-legged table']],
  [99, 'floor vase', ['Pampas grass', 'Long stems', 'Tall peonies', 'Two-tone jar']],
];

/** One plan on many floors; only the floor's number differs. @param {string} name @param {number} use @param {number} width @param {number} depth @param {number} n @param {boolean} [open] @returns {Item[]} */
const homes = (name, use, width, depth, n, open = false) => Array.from({ length: n }, (_, i) => ({
  id: `home ${use} ${width} ${i}`, name: `${name}, floor ${i + 3}`, how: PAINT, seed: 17 + i * 7, use,
  art: [0, (i * 11) % 40, 0.9, ((i * 3) % 10 + 0.5) / 10, (i * 0.37) % 1], paint: (i * 5) % 12, pattern: (i * 0.29) % 1,
  home: { f: i + 3, col: 2, use, width, depth, pitch: 1.5, gL: [0, 0], gR: [0, 0], gF: [0, width], sills: 0, open, behind: [2, 0], wing: null, ahead: true, at0: 0, ownerAt: width / 2 },
}));

/** @type {{ key: string, name: string, items: Item[] }[]} */
export const GROUPS = [
  { key: 'homes', name: 'Whole rooms: one plan, many floors', items: [...homes('Bedroom', 2, 4.2, 4.2, 12), ...homes('Small bedroom', 2, 3.2, 3.4, 6), ...homes('Living room', 1, 5.4, 5.6, 9)] },
  { key: 'bedroom', name: 'Bedroom pieces', items: sets(BOX, /** @type {[number, string, any?][]} */ ([
    ...['Bed with a padded head', 'Platform bed', 'Black metal bed', 'Four-poster bed', 'Bed with drawers and a shelf head', 'Low slatted bed with a throw', 'Padded bed'].map((n, i) => [BEDROOM.double[i], n]),
    ...['Single bed in wood', 'Daybed', 'White metal bed over a drawer'].map((n, i) => [BEDROOM.single[i], n]), ...['Bunk beds', 'High bed over a desk'].map((n, i) => [BEDROOM.kids[i], n]),
    ...['Drawers and a lamp', 'Round table and a night light', 'Wall shelf and a lamp', 'Stool, books and candles', 'Pile of books and a night light', 'Cabinet, photograph and a plant'].map((n, i) => [BEDROOM.bedside[i], n]),
    ...['Padded bench', 'Blanket chest'].map((n, i) => [BEDROOM.foot[i], n]),
    ...['Wardrobe', 'Wardrobe with a mirror', 'Clothes rail', 'Open wardrobe', 'Sliding mirror doors'].map((n, i) => [BEDROOM.wardrobe[i], n]),
    ...['Dressing table', 'Tall mirror and a laundry basket', 'Reading chair', 'Toy chest', 'Play tent', 'Beanbag and books', 'Rocking horse', 'Child\'s desk'].map((n, i) => [BEDROOM.wall[i], n]),
    ...[0, 1, 2, 3, 4, 5].map(i => [BEDROOM.double[0], `Bedding ${i + 1}`, { kind: i, seed: seedAt(106, i, 6) }]),
  ]).map(([row, name, o = {}]) => [row, name, { at: 'wall', ...o }])) },
  { key: 'main', name: 'Main furniture', items: sets(BOX, [
    // The room's number picks cloth, wood, bedding and fronts; a second and third cell show other numbers.
    [75, 'Sofa', { at: 'wall' }], [75, 'Sofa, other cloth', { at: 'wall', kind: 1, seed: 31 }], [106, 'Low sofa', { at: 'wall' }], [106, 'Low sofa, other cloth', { at: 'wall', kind: 1, seed: 47 }],
    [107, 'High-armed sofa', { at: 'wall' }], [107, 'High-armed sofa, other cloth', { at: 'wall', kind: 1, seed: 58 }],
    [84, 'Armchair', { at: 'wall' }], [84, 'Armchair, other cloth', { at: 'wall', kind: 1, seed: 47 }], [108, 'Armchair in a wood frame', { at: 'wall' }], [108, 'Armchair in a wood frame, other cloth', { at: 'wall', kind: 1, seed: 31 }],
    [76, 'Low table'], [110, 'Round low tables'], [110, 'Round low tables, other kind', { kind: 1, seed: 31 }],
    [86, 'Dining table and four chairs'], [86, 'Dining table, other chairs', { kind: 1, seed: 31 }], [111, 'Round dining table'], [111, 'Round dining table, other kind', { kind: 1, seed: 47 }],
    [85, 'Bookcase', { at: 'back' }], [85, 'Bookcase, other shelves', { at: 'back', kind: 1, seed: 31 }],
    [79, 'Kitchen: wall units', { at: 'back' }], [80, 'Kitchen: open shelves and a hood', { at: 'back' }], [100, 'Kitchen: tall pantry', { at: 'back' }], [101, 'Kitchen: units and shelves', { at: 'back' }],
    [81, 'Kitchen island', { at: 'back' }], [82, 'Table island', { at: 'back' }],
    [93, 'Left wall: wall units', { at: 'left' }], [94, 'Left wall: open shelves', { at: 'left' }], [102, 'Left wall: tall pantry', { at: 'left' }], [103, 'Left wall: units and shelves', { at: 'left' }],
    [95, 'Right wall: wall units', { at: 'right' }], [96, 'Right wall: open shelves', { at: 'right' }], [104, 'Right wall: tall pantry', { at: 'right' }], [105, 'Right wall: units and shelves', { at: 'right' }],
  ]) },
  { key: 'screens', name: 'TVs, computers and offices', items: [
    ...sets(PAINT, [
      [MAIN.tv[0], 'TV on the wall, cabinet and sound bar', { at: 'wall' }], [MAIN.tv[1], 'Large TV between speakers', { at: 'wall' }], [MAIN.tv[2], 'Old set with an aerial', { at: 'wall' }], [MAIN.tv[3], 'Projector screen', { at: 'wall' }], [MAIN.tv[4], 'TV on a tripod', { at: 'wall' }],
      ...TV_FRAMES.map((name, i) => [MAIN.tv[i % 2], `TV: ${name.toLowerCase()}`, { at: 'wall', kind: i, seed: seedAt(121, i, 6) }]),
      ...['wood', 'cream', 'orange', 'black'].map((name, i) => [MAIN.tv[2], `Old set, ${name} case`, { at: 'wall', kind: i, seed: seedAt(128, [1, 10, 14, 18][i], 20) }]),
      [78, 'TV and sofa, narrow room', { at: 'back', note: 'No room asks for this set' }],
      [87, 'Study desk', { at: 'wall' }], [87, 'Study desk, other wood', { at: 'wall', kind: 1, seed: 47 }], [88, 'Two screens and a tower', { at: 'wall' }], [88, 'Two screens, other tower', { at: 'wall', kind: 1, seed: 31 }],
      [MAIN.desk[2], 'Laptop on trestles', { at: 'wall' }], [MAIN.desk[3], 'Old computer', { at: 'wall' }], [MAIN.desk[3], 'Old computer, other text', { at: 'wall', kind: 1, seed: 47 }], [MAIN.desk[4], 'One wide screen', { at: 'wall' }],
      [72, 'Office desk, one screen'], [73, 'Office desk, two screens'], [OFFICE_ROW, 'Office desk, laptop'], [OFFICE_ROW + 1, 'High office desk'], [OFFICE_ROW + 2, 'Office desk, wide screen and tower'], [OFFICE_ROW + 3, 'Free office desk'],
      [72, 'Office desk, other top and cloth', { kind: 1, seed: 47 }], [73, 'Two screens, other top and cloth', { kind: 1, seed: 31 }],
      [74, 'Office back wall', { at: 'back' }], [74, 'Office back wall, other board', { at: 'back', kind: 1, seed: 47 }],
    ]),
    ...OFFICE_CEILINGS.map((name, i) => ({ id: `office ceiling ${i}`, name: `Office ceiling: ${name.toLowerCase()}`, how: PAINT, use: 7, up: true, art: [-1, 0, 0.9, (i + 0.5) / 8, 0.05], pattern: (i % 6 + 0.5) / 6, seed: 14 + i * 5 })),
    ...OFFICE_CEILINGS.slice(0, 6).map((_, i) => ({ id: `office floor ${i}`, name: `Office floor ${i + 1}`, how: PAINT, use: 7, art: [-1, 0, 0.9, (i + 0.5) / 8, 0.05], pattern: (i + 0.5) / 6, seed: 14 + i * 5 })),
  ] },
  { key: 'small', name: 'Corners, bedside and table tops', items: sets(BOX, [
    [0, 'Snake plant', { how: TRACED, note: 'Window corner' }], [1, 'Monstera', { how: TRACED, note: 'Window corner' }], [2, 'Fiddle leaf fig', { how: TRACED, note: 'Window corner' }],
    [3, 'Cat tree', { note: 'Window corner' }], [4, 'Pouf', { note: 'Window corner' }], [5, 'Stool with books', { how: TRACED, note: 'Window corner' }],
    [6, 'Bar on a stand', { note: 'Window corner' }], [7, 'Red suitcase', { note: 'Window corner' }],
    [8, 'Areca palm', { how: TRACED, note: 'Back corner' }], [9, 'Bird of paradise', { how: TRACED, note: 'Back corner' }],
    [10, 'Floor lamp', { how: TRACED, note: 'Back corner' }], [11, 'Guitar', { note: 'Back corner' }], [12, 'Cardboard boxes', { note: 'Back corner' }],
    [13, 'Speaker', { note: 'Back corner' }], [14, 'Coat stand', { note: 'Back corner' }], [15, 'Tall book tower', { note: 'Back corner' }],
    [16, 'Laptop', { note: 'Table top' }], [17, 'Table lamp', { how: TRACED, note: 'Table top' }], [18, 'Bottle and two glasses', { how: TRACED, note: 'Table top' }],
    [19, 'Three candles', { how: TRACED, note: 'Table top' }], [20, 'Pizza box', { note: 'Table top' }], [21, 'Books', { note: 'Table top' }],
    [22, 'Fruit bowl', { how: TRACED, note: 'Table top' }], [97, 'Teapot and two cups', { how: TRACED, note: 'Table top' }], [98, 'Flowers in a vase', { how: TRACED, note: 'Table top' }], [23, 'Console and controllers', { note: 'Table top' }],
    [24, 'Low dresser, round mirror', { how: TRACED, at: 'wall', note: 'Bedside' }], [25, 'Tall chest, arched mirror', { how: TRACED, at: 'wall', note: 'Bedside' }],
    [26, 'Cot', { at: 'wall', note: 'Bedside' }], [27, 'Record player', { at: 'wall', note: 'Bedside' }], [28, 'Red trunk', { at: 'wall', note: 'Bedside' }],
    [29, 'Desk with a screen', { at: 'wall', note: 'Bedside' }], [30, 'Low bookcase with flowers', { at: 'wall', note: 'Bedside' }], [31, 'Plant shelf', { at: 'wall', note: 'Bedside' }],
    [90, 'Lava lamp on a side table', { how: TRACED, note: 'Either corner' }], [99, 'Floor vase', { how: TRACED, note: 'Either corner' }],
  ]) },
  { key: 'kitchens', name: 'Kitchens, other rooms', items: Array.from({ length: 16 }, (_, i) => ({ id: `kitchen ${i}`, name: `Room ${21 + i * 7}`, how: PAINT, row: [79, 80, 100, 101, 81, 82, 93, 104][i % 8], at: /** @type {'back' | 'left' | 'right'} */ (i % 8 === 6 ? 'left' : i % 8 === 7 ? 'right' : 'back'), kind: i, seed: 21 + i * 7 })) },
  { key: 'turned', name: 'Turned shapes, every kind', items: SHAPES.flatMap(([row, shape, names]) => names.map((name, kind) => ({ id: `${shape} ${kind}`, name, how: TRACED, row, kind, seed: seedFor(shape, kind) }))) },
  { key: 'rare', name: 'Rare finds', items: [...sets(BOX, [
    [32, 'Grand piano'], [33, 'Telescope'], [34, 'Aquarium'], [35, 'Suit of armour'], [36, 'Giant teddy bear'], [37, 'Arcade cabinet'], [38, 'Pinball machine'],
    [39, 'Drum kit'], [40, 'Concert harp'], [41, 'Bonsai on a plinth'], [42, 'Totem'], [43, 'Gold bars'], [44, 'Cardboard cut-out'], [45, 'Giant rubber duck'],
    [46, 'Neon flamingo', { at: 'back' }], [47, 'Lava lamp, 1.5 m tall', { note: 'The Lava lamp toy' }], [47, 'Lava lamp, other kind', { kind: 1, seed: 31, note: 'The Lava lamp toy' }], [EGGS.plasma, 'Plasma globe, 1 m across', { note: 'The Plasma globe toy' }], [EGGS.cauldron, 'Soup pot over coals', { note: 'The Soupe Nocturne toy' }], [EGGS.snow, 'Snow globe, 1 m tall', { note: 'The Snow globe toy' }], [EGGS.beer, 'Glass of beer, 1.1 m tall', { note: 'The Beer pour toy' }], [EGGS.jellyfish, 'Jellyfish tank', { note: 'The Jellyfish tank toy' }], [EGGS.bowl, 'Singing bowl, 85 cm across', { note: 'The Singing bowl toy' }], [EGGS.doner, 'Döner spit, chicken', { note: 'The Döner toy' }], [EGGS.doner, 'Döner spit, beef', { kind: 1, seed: 14, note: 'The Döner toy' }], [EGGS.doner, 'Döner spit, half carved', { kind: 1, seed: 31, note: 'The Döner toy' }], [48, 'Popcorn machine'], [49, 'Jukebox'], [50, 'Hot tub'], [51, 'Pool table'],
    [52, 'Ping-pong table'], [53, 'Rowing machine'], [54, 'Canoe on ropes', { at: 'back' }], [55, 'Motorbike'], [56, 'Stuffed giraffe'], [57, 'Robot'],
    [58, 'Pyramid of cans'], [59, 'Ball pit'], [60, 'Easel'], [61, 'Giant globe'], [62, 'Crystal cluster'], [63, 'Server racks'], [64, 'Ginger cat on a cushion'],
    [89, 'Unicorn in diamond'], [91, 'Wall of monitors', { at: 'wall' }], [92, 'Dust sheets'],
  ]), { id: 'disco', name: 'Disco ball', how: BOX, disco: true }] },
  { key: 'flat', name: 'Pieces by the back wall', items: /** @type {[number, string, number?][]} */ ([
    [13, 'Upright piano'], [14, 'Exercise bike'], [15, 'Easel with a painting'], [16, 'Aquarium on a stand'], [18, 'Drum kit'], [9, 'Plant rack', 17],
  ]).map(([odd, name, fix]) => ({ id: `card ${odd}`, name, how: CARD, odd, ...(fix ? { fix, note: 'Comes with the grow light' } : {}) })) },
  { key: 'light', name: 'Light fixtures', items: ['Globe pendant', 'Drum pendant', 'Cluster of three', 'Chandelier', 'Cone pendant', 'Paper lantern', 'Bare bulb', 'Downlights', 'Track spots', 'Flush ceiling light', 'Cove strip', 'Under-cabinet strip', 'Arc lamp', 'Tripod lamp', 'Table lamp', 'Desk lamp', 'Fairy lights', 'Grow light', 'Neon ring']
    .map((name, fix) => ({ id: `light ${fix}`, name, how: 'True 3D shape', fix })) },
  { key: 'art', name: 'Frames, walls and doorways', items: [
    ...FRAMES.map((name, i) => ({ id: `frame ${i}`, name: `Frame: ${name.toLowerCase()}`, how: RELIEF, art: [0.895, [5, 19, 18, 24, 26, 23, 4, 27, 25, 0][i], 0.9, 0.95, (i + 0.5) / 10] })),
    ...[[0.1, 'Three in a row'], [0.3, 'Grid of six'], [0.4, 'Large canvas'], [0.5, 'Tall picture'], [0.6, 'Wide picture'], [0.7, 'Single picture'], [0.95, 'Round mirror']].map(([a, name], i) => ({ id: `hang ${i}`, name: String(name), how: RELIEF, art: [Number(a), [16, 20, 6, 14, 13, 18, 0][i], 0.9, 0.95, [0.1, 0.4, 0.75, 0.05, 0.45, 0.25, 0][i]], note: 'Way to hang' })),
    ...FEATURES.map((name, i) => ({ id: `wall ${i}`, name: `Feature wall: ${name.toLowerCase()}`, how: PAINT, art: [-1, 0, (i + 0.5) / 30, 0.95], pattern: i === 4 ? 0.06 : 0.1 })),
    ...[[2, 0.6, 'Brick, painted'], [2, 0.9, 'Brick, dark'], [3, 0.5, 'Tile, laid as bricks'], [3, 0.8, 'Tile, tall and thin'], [5, 0.7, 'Wainscot, in a darker tone'], [7, 0.7, 'Board and batten, deep colour'], [9, 0.7, 'Two tones, high rail'], [1, 0.45, 'Wood slats, walnut'], [11, 0.5, 'Veneer panels, walnut']]
      .map(([k, pattern, name], i) => ({ id: `wall alt ${i}`, name: `Feature wall: ${String(name).toLowerCase()}`, how: PAINT, art: [-1, 0, (Number(k) + 0.5) / 30, 0.95], pattern: Number(pattern) })),
    ...PAPERS.slice(1).map((name, i) => ({ id: `paper ${i + 1}`, name: `Wallpaper: ${name.toLowerCase()}`, how: PAINT, art: [-1, 0, 4.5 / 30, 0.95], pattern: (i + 1.5) / 8 })),
    ...PAINTS.map((name, i) => ({ id: `paint ${i}`, name: `Paint: ${name.toLowerCase()}`, how: PAINT, art: [-1, 0, 0.9, 0.95], paint: i })),
    ...CEILINGS.map((name, i) => ({ id: `ceiling ${i}`, name: `Ceiling: ${name.toLowerCase()}`, how: PAINT, art: [-1, 0, 0.9, (i + 0.5) / 10] })),
    // A shut door in each style; then the same in other colours.
    ...DOORS.map((name, i) => ({ id: `door style ${i}`, name: `Door: ${name.toLowerCase()}`, how: PAINT, door: [1, 0, 0], style: (i + 0.5) / 10, pattern: [0.1, 0.1, 0.1, 0.1, 0.5, 0.9, 0.1, 0.55, 0.62, 0.75][i] })),
    ...[[0.05, 0.5, 'Two panels, oak'], [0.25, 0.75, 'Six panels, black'], [0.37, 0.86, 'One panel, in colour'], [0.87, 0.3, 'Five panels, white'], [0.65, 0.93, 'Glazed top, in colour']]
      .map(([style, pattern, name], i) => ({ id: `door alt ${i}`, name: `Door: ${String(name).toLowerCase()}`, how: PAINT, door: [1, 0, 0], style: Number(style), pattern: Number(pattern) })),
    { id: 'door wide', name: 'Door: two leaves in a wide opening', how: PAINT, door: [1, 0, 0], wide: true, style: 0.15, pattern: 0.1 },
    { id: 'door 0', name: 'Shut door, switch and clock', how: PAINT, door: [1, 0, 1], note: 'The clock tells the real time' },
    { id: 'door 1', name: 'Open doorway: kitchen', how: PAINT, door: [2, 0, 0] },
    { id: 'door 2', name: 'Open doorway: bathroom', how: PAINT, door: [2, 2, 0], use: 2 },
    { id: 'door 3', name: 'Open doorway: front door and coats', how: PAINT, door: [2, 1, 0], use: 2 },
    { id: 'door 4', name: 'Open doorway: closet', how: PAINT, door: [2, 3, 0], use: 2 },
    { id: 'door 5', name: 'Open doorway: hall', how: PAINT, door: [2, 4, 0], use: 2 },
  ] },
  { key: 'picture', name: 'Pictures', items: PICTURES.map((name, i) => ({ id: `picture ${i}`, name, how: RELIEF, art: [0.895, i, 0.9, 0.95, [0.05, 0.15, 0.35, 0.65][i % 4]] })) },
  { key: 'sill', name: 'Things by the glass', items: [
    // Each code has two sets; the room's number picks the set and each piece's kind.
    ...['Succulents', 'Plants and a curio', 'Books and a cup', 'Books and tea', 'Bottle and glasses', 'Fruit and a bottle', 'Three candles', 'Candles and a curio', 'Small lamp', 'Lamp, books and a curio',
      'Radio', 'Curio and a small radio', 'Photographs and flowers', 'Flowers and a photograph', 'Books on end', 'Books and a curio', 'Fish bowl', 'Fish bowl and a succulent', 'Soft toy', 'Soft toy and blocks',
      'Plants under grow light', 'Herb trough under a strip', 'Aquarium', 'Tall aquarium', 'Lava lamp', 'Two lava lamps', 'Night light', 'Night light and a succulent']
      .flatMap((name, i) => [0, 1].map(v => ({ id: `sill ${i} ${v}`, name: v ? `${name}, other kinds` : name, how: TRACED, sill: [i < 20 ? 0 : 1, i < 20 ? i >> 1 : (i - 20) >> 1], kind: v, seed: i > 19 && i < 22 && v ? (i % 2 ? 427 : 424) : (i % 2 ? 17 : 12) + 20 * v + 40 * (i >> 1), ...(i < 20 ? {} : { note: 'Stays lit at night' }) }))),
    { id: 'star 0', name: 'Paper star, amber', how: CARD, sill: [2, 0] }, { id: 'star 1', name: 'Paper star, red', how: CARD, sill: [2, 1] },
  ] },
  { key: 'folk', name: 'People and animals', items: ['Standing', 'On the phone', 'Leaning on a rail', 'With a drink', 'Older person', 'Child', 'Dancing', 'Smoking', 'Embrace', 'Kiss', 'Parent and child', 'Argument', 'Party', 'Grief', 'On their knees', 'Dinner', 'Proposal', 'With a baby', 'Guitar', 'Yoga', 'Cat, sitting', 'Cat, walking', 'Cat, loafing', 'Dog', 'Ring light', 'Eating fries', 'On the sofa', 'Reading', 'Scrolling', 'Exercise bike', 'Moving in', 'Birthday', 'Saxophone', 'Harp', 'Drums', 'Cross', 'Gamer', 'Cello', 'Painter', 'Stargazer', 'Lit fir tree']
    .map((name, who) => ({ id: `figure ${who}`, name, how: TURN, who })) },
  { key: 'balcony', name: 'Balcony pieces', items: [
    ...Object.entries({ plant: 'Potted plants', tree: 'Potted tree', planters: 'Planter box', chairs: 'Two chairs and a table', lounge: 'Outdoor sofa', herbs: 'Herb boxes on the rail', bike: 'Bicycle', laundry: 'Laundry rack', grill: 'Grill', bins: 'Bins', egg: 'Egg chair', hanging: 'Hanging plants' }).map(([show, name]) => ({ id: show, name, how: MESH, show })),
    { id: 'parasol open', name: 'Parasol, open', how: MESH, show: 'parasol', nth: 1, draw: 0.7 }, { id: 'parasol shut', name: 'Parasol, folded', how: MESH, show: 'parasol', nth: 1, draw: -0.7 },
    { id: 'surfboard', name: 'Surfboard', how: MESH, show: 'board', nth: 0, draw: 0.5 }, { id: 'skis', name: 'Skis', how: MESH, show: 'board', nth: 0, draw: -0.5 },
    ...Object.entries({ swags: 'String lights in swags', cross: 'String lights, corner to corner', wound: 'Lights wound on the rail', icicles: 'Icicle lights', strip: 'LED strip', fixture: 'Fitted ceiling bowls' }).map(([show, name]) => ({ id: show, name, how: MESH, show })),
    ...['Wall lamp: bell shade', 'Wall lamp: tube', 'Wall lamp: box'].map((name, lamp) => ({ id: `lamp ${lamp}`, name, how: MESH, lamp })),
    { id: 'terrace', name: 'Roof terrace', how: MESH, roof: 'terrace', note: 'Trees, seats, lights and people' },
    { id: 'service roof', name: 'Service roof', how: MESH, roof: 'service', note: 'Exit, air units, fans and the cleaning crane' },
  ] },
  { key: 'street', name: 'Street level', items: sets(BOX, [
    [65, 'Lobby', { at: 'back', use: 6 }], [66, 'Small office', { at: 'back', use: 0, note: 'No room asks for this set' }], [67, 'Grocer', { at: 'back', use: 0 }], [68, 'Cafe', { at: 'back', use: 0 }],
    [69, 'Clothes shop', { at: 'back', use: 0 }], [70, 'Flower shop', { at: 'back', use: 0 }], [71, 'Donut shop', { at: 'back', use: 0 }],
  ]) },
];
