// @ts-check
// Shops and the lobby: what stands in a street room, and how it is painted.
// A street room deals one set to each place; its own number picks them.
// Used by: `sets.js` (the boxes), `rooms.js` (the paint), `hobby.js` (shelves, keys, canvas).

import { ART_N } from './art.js';
import { eggBox, turnedBox as T } from './turned.js';

const U = 90, WOOD = 92, FRONT = 93, STEEL = 20, BLACK = 3, WHITE = 4, POT = 7, SCREEN = 97.1, CLOTHES = 98.6, TALL_MIRROR = 38, PILE = 48, PALM = 42, FIG = 43, BIRD = 44, SNAKE = 41;
/** A shop material: 99, then the kind in steps of 0.05 and the style in steps of 0.002. @param {number} kind @param {number} [style] */
export const kit = (kind, style = 0) => Math.round((99 + kind * 0.05 + style * 0.002) * 1000) / 1000;
// What lies on a shelf, in a case or on a table: the style of the first group.
const TINS = 0, WINE = 1, DONUTS = 2, CAKES = 3, DRINKS = 4, BREAD = 5, FOLDED = 6, BOOKS = 7, SHOES = 8, COFFEE = 9, RECORDS = 10, TONICS = 11, POTS = 12, CHIPS = 13, FRUIT = 0;
/** @param {number} s */ const shelf = s => kit(0, s);
/** @param {number} s */ const glassCase = s => kit(1, s);
/** @param {number} s */ const flat = s => kit(7, s);
/** @param {number} s */ const sign = s => kit(8, s);
const FRIDGE = kit(2, DRINKS), CRATES = kit(3, FRUIT), MENU = kit(4), DONUT_MENU = kit(4, 1), BREAD_MENU = kit(4, 2), WASH_MENU = kit(4, 3), COUNTER = kit(5), ESPRESSO = kit(6), LIFT = kit(9), POST = kit(10), WALL_ART = kit(14), CURTAIN = kit(12), POLE = kit(15), WASHER = kit(16), LIT_MIRROR = kit(17), CASES = kit(18), WATER = kit(11, 5), STONE_WALL = kit(11);

// A box from the back wall: a share of the width at each end, then metres.
/** @param {number} f0 @param {number} f1 @param {number[]} b */
const wall = (f0, f1, ...b) => [...b, 1, f0, f1];
/** The same, measured from the glass. @param {number} f0 @param {number} f1 @param {number[]} b */
const pane = (f0, f1, ...b) => [...b, 2, f0, f1];
/** A turned shape at a share f of the width. @param {number} f @param {string} name @param {number} x @param {number} y @param {number} z @param {number} [k] @param {number} [tall] */
const turn = (f, name, x, y, z, k = 1, tall = k) => [...T(name, x, y, z, k, tall), z < 0 ? 2 : 1, f, f];
/** The same, with its kind named. @param {number} f @param {string} name @param {number} kind @param {number} x @param {number} y @param {number} z @param {number} [k] */
const named = (f, name, kind, x, y, z, k = 1) => [...eggBox(name, kind, x, y, z, k), z < 0 ? 2 : 1, f, f];
/** Three hanging lamps over a counter. @param {number} kind @param {number} [mid] @param {number} [z] */
const lamps = (kind, mid = 0.12, z = 1.7) => [-0.11, 0, 0.11].map(f => named(mid + f, 'shop lamp', kind, 0, 2.05, z));
/** A counter with a till. @param {number} f0 @param {number} f1 @param {number[][]} more */
const counter = (f0, f1, ...more) => [wall(f0, f1, 0, 0, 0, 1, 1.4, 2, COUNTER), wall(f1, f1, -0.7, -0.35, 1.06, 1.3, 1.62, 1.65, SCREEN), ...more];
/** A round table and two chairs. @param {number} f @param {number} z */
const table = (f, z) => [turn(f, 'round table', 0, 0, z, 0.62, 1), chair(f, -0.55, z, 0.2), chair(f, 0.55, z, 0.4)];
/** A chair that faces a way: 0.2 is +x, 0.4 is -x, 0.3 is the glass side's back. @param {number} f @param {number} x @param {number} z @param {number} way */
const chair = (f, x, z, way) => { const b = turn(f, 'chair', x, 0, z); b[6] += way; return b; };
/** A bar along the glass with its stools. @param {number} f0 @param {number} f1 */
const bar = (f0, f1) => [pane(f0, f1, 0, 0, 1.0, 1.05, -0.55, -0.12, WOOD), ...[0.2, 0.5, 0.8].map(k => turn(f0 + (f1 - f0) * k, 'bar stool', 0, 0, -0.85, 1, 1.1))];
/** Shelves along a side wall. @param {number} s @param {number} [z0] @param {number} [z1] @param {number} [high] */
const side = (s, z0 = 1.2, z1 = 5.2, high = 2.1) => wall(-0.5, -0.5, 0, 0.4, 0, high, z0, z1, shelf(s));
/** Buckets of cut flowers in a row. @param {number} f0 @param {number} y @param {number} z @param {number} n @param {number} [from] */
const buckets = (f0, y, z, n, from = 0) => Array.from({ length: n }, (_, i) => named(f0 + i * 0.055, 'cut flowers', (i + from) % 4, 0, y, z));

/** A laundry basket on the floor. @param {number} f @param {number} z */
const basket = (f, z) => named(f, 'bedroom', 2, 0, 0, z);

/** The street rooms, in the shader's order. */
export const SHOPS = ['Grocer', 'Cafe', 'Clothes shop', 'Flower shop', 'Donut shop', 'Bakery', 'Wine shop', 'Bookshop', 'Record shop', 'Barber', 'Laundrette', 'Lobby', 'Dépanneur'];
/** The places in a street room: back wall, counter, one side, the other side, the floor, the window, the lamps. */
export const PLACES = 7;
/** The sets each place of each street room picks from. @type {number[][][][][]} */
export const SHOP_SETS = [
  // Grocer.
  [
    [[wall(-0.5, 0.06, 0, 0, 0, 2.15, 0, 0.42, shelf(TINS)), wall(0.06, 0.5, 0, 0, 0, 2.2, 0, 0.72, FRIDGE)], [wall(-0.5, -0.12, 0, 0, 0, 2.2, 0, 0.72, FRIDGE), wall(-0.12, 0.5, 0, 0, 0, 2.15, 0, 0.42, shelf(TINS))]],
    [counter(0.16, 0.4, turn(0.2, 'fruit bowl', 0, 1, 1.7, 1.3), wall(0.28, 0.28, -0.25, 0.25, 1, 1.35, 1.5, 1.8, shelf(TINS)))],
    [[side(TINS)], [side(BREAD)], [side(WINE)]],
    [[side(DRINKS)], [side(TINS)]],
    [[wall(-0.2, -0.2, -0.35, 0.35, 0, 1.4, 2.6, 4.8, shelf(TINS)), wall(0.02, 0.02, -0.35, 0.35, 0, 1.4, 2.6, 4.8, shelf(DRINKS))], [wall(-0.22, -0.02, 0, 0, 0, 0.82, 2.9, 4.3, CRATES), wall(-0.16, -0.08, 0, 0, 0.82, 1.1, 3.3, 3.9, CRATES)]],
    [[pane(-0.47, -0.08, 0, 0, 0, 0.5, -0.9, -0.35, CRATES), pane(-0.47, -0.08, 0, 0, 0, 0.85, -1.45, -0.9, CRATES), pane(0.1, 0.47, 0, 0, 0, 0.62, -1.1, -0.4, CRATES)],
      [pane(-0.47, 0.02, 0, 0, 0, 0.7, -1.2, -0.4, CRATES), pane(0.16, 0.47, 0, 0, 0, 0.5, -0.9, -0.35, CRATES), pane(0.16, 0.47, 0, 0, 0, 0.85, -1.45, -0.9, CRATES)]],
    [lamps(0, 0.28), lamps(1, 0.28)],
  ],
  // Cafe.
  [
    [[wall(-0.24, 0.46, 0, 0, 0, 0.9, 0, 0.6, FRONT), wall(-0.24, 0.46, 0, 0, 0.9, 0.94, 0, 0.62, WOOD), wall(0.02, 0.02, -0.5, 0.5, 0.94, 1.5, 0.08, 0.55, ESPRESSO), wall(-0.22, 0.14, 0, 0, 1.75, 2.6, 0.02, 0.06, MENU), wall(0.2, 0.46, 0, 0, 1.4, 2.35, 0, 0.26, shelf(COFFEE))],
      [wall(-0.3, 0.4, 0, 0, 0, 0.9, 0, 0.6, FRONT), wall(-0.3, 0.4, 0, 0, 0.9, 0.94, 0, 0.62, WOOD), wall(0.2, 0.2, -0.5, 0.5, 0.94, 1.5, 0.08, 0.55, ESPRESSO), wall(-0.3, -0.02, 0, 0, 1.4, 2.35, 0, 0.26, shelf(COFFEE)), wall(0.13, 0.13, -0.45, 0.45, 1.75, 2.65, 0.02, 0.06, sign(1))]],
    [counter(0.02, 0.4, wall(-0.16, 0.02, 0, 0, 0, 1.3, 1.4, 2, glassCase(CAKES)), turn(0.22, 'worktop jar', 0, 1, 1.7)), counter(-0.1, 0.22, wall(0.22, 0.4, 0, 0, 0, 1.3, 1.4, 2, glassCase(CAKES)), turn(0.04, 'flowers', 0, 1, 1.7))],
    // A long padded bench with tables before it, or a wall of pictures.
    [[wall(-0.5, -0.5, 0, 0.5, 0, 0.44, 2.4, 5.6, U), wall(-0.5, -0.5, 0, 0.12, 0.44, 0.95, 2.4, 5.6, U), turn(-0.5, 'round table', 0.95, 0, 3.2, 0.55, 1), turn(-0.5, 'round table', 0.95, 0, 5, 0.55, 1), wall(-0.5, -0.5, 0, 0.03, 1.3, 2.1, 2.9, 3.7, WALL_ART), wall(-0.5, -0.5, 0, 0.03, 1.3, 2.1, 4.5, 5.3, WALL_ART)]],
    [[wall(-0.5, -0.5, 0.1, 0.9, 0, 1.9, 2.6, 3.4, FIG), wall(-0.5, -0.5, 0, 0.03, 1.2, 2, 4.2, 5, WALL_ART)], [side(COFFEE, 2.6, 4.4, 1.8)]],
    [[...table(-0.2, 3.6), ...table(0.02, 4.6), ...table(0.22, 3.7)], [...table(-0.14, 4.3), ...table(0.2, 4.2)]],
    [bar(-0.46, -0.1), bar(0.1, 0.46)],
    [lamps(2, 0.16), lamps(1, 0.12), lamps(3, 0.12)],
  ],
  // Clothes.
  [
    [[wall(-0.46, -0.14, 0, 0, 0.75, 1.75, 0.05, 0.5, CLOTHES), wall(-0.46, -0.14, 0, 0, 1.75, 1.78, 0.24, 0.27, BLACK), wall(-0.46, -0.14, 0, 0, 0, 0.35, 0, 0.5, shelf(SHOES)), wall(-0.1, 0.16, 0, 0, 0, 2.1, 0, 0.4, shelf(FOLDED)), wall(0.24, 0.42, 0, 0, 0.05, 2.3, 0.1, 0.16, CURTAIN), wall(0.22, 0.44, 0, 0, 2.3, 2.34, 0.1, 0.14, STEEL)],
      [wall(-0.46, -0.2, 0, 0, 0, 2.1, 0, 0.4, shelf(FOLDED)), wall(-0.16, 0.16, 0, 0, 0.75, 1.75, 0.05, 0.5, CLOTHES), wall(-0.16, 0.16, 0, 0, 1.75, 1.78, 0.24, 0.27, BLACK), wall(0.2, 0.46, 0, 0, 0, 2.1, 0, 0.4, shelf(SHOES)), wall(0, 0, -0.45, 0.45, 2, 2.8, 0.02, 0.06, sign(2))]],
    [counter(0.28, 0.42, turn(0.31, 'flowers', 0, 1, 1.7))],
    [[wall(-0.5, -0.5, 0.05, 0.5, 0.7, 1.7, 1.4, 3.2, CLOTHES), wall(-0.5, -0.5, 0.05, 0.5, 0.7, 1.7, 3.6, 5.4, CLOTHES), wall(-0.5, -0.5, 0, 0.5, 1.72, 1.76, 1.3, 5.5, WOOD), wall(-0.5, -0.5, 0, 0.4, 0, 0.35, 1.4, 5.4, shelf(SHOES))]],
    [[wall(-0.5, -0.5, 0.02, 0.07, 0.1, 2.1, 2.6, 3.5, TALL_MIRROR), wall(-0.5, -0.5, 0.05, 0.5, 0.7, 1.7, 3.9, 5.5, CLOTHES), wall(-0.5, -0.5, 0.26, 0.29, 1.7, 1.73, 3.8, 5.6, BLACK)], [side(SHOES, 1.4, 5.2, 1.9)]],
    [[wall(-0.12, -0.12, -0.9, 0.9, 0.82, 0.9, 3.2, 4.2, flat(FOLDED)), wall(-0.12, -0.12, -0.8, 0.8, 0.2, 0.26, 3.3, 4.1, flat(FOLDED)), wall(-0.12, -0.12, -0.84, -0.76, 0, 0.82, 3.26, 4.14, WOOD), wall(-0.12, -0.12, 0.76, 0.84, 0, 0.82, 3.26, 4.14, WOOD), wall(0.14, 0.14, -0.8, 0.8, 0.7, 1.6, 3.4, 3.85, CLOTHES), wall(0.14, 0.14, -0.9, 0.9, 1.6, 1.64, 3.6, 3.64, BLACK), wall(0.14, 0.14, -0.9, -0.86, 0, 1.6, 3.6, 3.64, BLACK), wall(0.14, 0.14, 0.86, 0.9, 0, 1.6, 3.6, 3.64, BLACK)]],
    // Dressed figures on a low step.
    [[pane(-0.44, -0.12, 0, 0, 0, 0.15, -1.2, -0.4, WHITE), named(-0.37, 'mannequin', 0, 0, 0.15, -0.8), named(-0.28, 'mannequin', 1, 0, 0.15, -0.8), named(-0.19, 'mannequin', 2, 0, 0.15, -0.8), pane(0.14, 0.44, 0, 0, 0, 0.15, -1.2, -0.4, WHITE), named(0.22, 'mannequin', 3, 0, 0.15, -0.8), named(0.34, 'mannequin', 0, 0, 0.15, -0.8)]],
    [lamps(3, 0.33), lamps(0, -0.12, 3.7)],
  ],
  // Flowers.
  [
    [[wall(-0.46, -0.04, 0, 0, 0, 2.1, 0, 0.35, shelf(POTS)), wall(0.04, 0.46, 0, 0, 0, 0.9, 0, 0.6, FRONT), wall(0.04, 0.46, 0, 0, 0.9, 0.94, 0, 0.62, WOOD), wall(0.25, 0.25, -0.5, 0.5, 1.6, 2.6, 0.02, 0.06, sign(3)), turn(0.1, 'floor vase', 0, 0.94, 0.3, 0.8)],
      [wall(0, 0.46, 0, 0, 0, 2.1, 0, 0.35, shelf(POTS)), wall(-0.46, -0.06, 0, 0, 0, 2.2, 0, 0.7, kit(2, POTS))]],
    [counter(0.14, 0.4, turn(0.18, 'flowers', 0, 1, 1.7, 1.2), turn(0.27, 'flowers', 0, 1, 1.65))],
    [[wall(-0.5, -0.5, 0, 0.35, 0, 0.6, 1.4, 5.4, WOOD), wall(-0.5, -0.5, 0, 0.3, 0.6, 2.1, 1.4, 5.4, shelf(POTS))]],
    [[wall(-0.5, -0.5, 0.1, 1, 0, 2.2, 2.2, 3.1, PALM), wall(-0.5, -0.5, 0.1, 0.8, 0, 1.2, 3.8, 4.5, SNAKE)]],
    [[wall(-0.24, 0.02, 0, 0, 0, 0.42, 3, 3.6, WOOD), ...buckets(-0.22, 0.42, 3.3, 5)], [wall(-0.1, -0.1, -0.5, 0.5, 0, 2.1, 3.4, 4.4, FIG), ...buckets(0.06, 0, 3.6, 3, 1)]],
    [[pane(-0.46, -0.1, 0, 0, 0, 0.35, -1.2, -0.75, WOOD), ...buckets(-0.43, 0, -0.5, 6), ...buckets(-0.4, 0.35, -0.97, 5, 2), ...buckets(0.16, 0, -0.5, 5, 1)]],
    [lamps(0, 0.24), lamps(2, 0.24)],
  ],
  // Donuts.
  [
    [[wall(-0.2, 0.46, 0, 0, 0, 0.9, 0, 0.6, FRONT), wall(-0.2, 0.46, 0, 0, 0.9, 0.94, 0, 0.62, STEEL), wall(-0.2, 0.16, 0, 0, 1.8, 2.6, 0.02, 0.06, DONUT_MENU), wall(0.3, 0.3, -0.45, 0.45, 1.75, 2.65, 0.02, 0.06, sign(4)), wall(0.04, 0.2, 0, 0, 0.94, 1.65, 0.05, 0.4, shelf(DONUTS))],
      [wall(-0.42, 0.42, 0, 0, 0, 1.7, 0, 0.4, shelf(DONUTS)), wall(-0.42, 0.1, 0, 0, 1.95, 2.7, 0.02, 0.06, DONUT_MENU), wall(0.28, 0.28, -0.45, 0.45, 1.8, 2.7, 0.02, 0.06, sign(4))]],
    [counter(0.2, 0.4, wall(-0.22, 0.2, 0, 0, 0, 1.35, 1.4, 2.05, glassCase(DONUTS)))],
    [[wall(-0.5, -0.5, 0, 0.5, 0, 0.44, 2.6, 5.6, U), wall(-0.5, -0.5, 0, 0.12, 0.44, 0.95, 2.6, 5.6, U), turn(-0.5, 'round table', 0.95, 0, 3.5, 0.55, 1), turn(-0.5, 'round table', 0.95, 0, 5.1, 0.55, 1)]],
    [[wall(-0.5, -0.5, 0, 0.72, 0, 2.1, 2.2, 3.7, FRIDGE)], [wall(-0.5, -0.5, 0, 0.03, 1.1, 2.1, 2.8, 4.2, WALL_ART)]],
    [[...table(-0.12, 4.2), ...table(0.14, 4.4)]],
    [bar(-0.46, -0.1), bar(0.1, 0.46)],
    [lamps(0, 0), lamps(2, 0)],
  ],
  // Bakery.
  [
    [[wall(-0.4, 0.42, 0, 0, 0, 2.2, 0, 0.42, shelf(BREAD))], [wall(-0.44, 0.06, 0, 0, 0, 2.2, 0, 0.42, shelf(BREAD)), wall(0.08, 0.08, 0.1, 1, 0.3, 1.9, 0, 0.6, STEEL), wall(0.24, 0.46, 0, 0, 1.6, 2.5, 0.02, 0.06, BREAD_MENU), wall(0.24, 0.46, 0, 0, 0, 0.94, 0, 0.6, FRONT)]],
    [counter(0.24, 0.4, wall(-0.2, 0.24, 0, 0, 0, 1.3, 1.4, 2, glassCase(CAKES))), counter(-0.22, 0.02, wall(0.02, 0.38, 0, 0, 0, 1.3, 1.4, 2, glassCase(BREAD)))],
    [[side(BREAD, 1.6, 4.4, 1.9)]],
    [[wall(-0.5, -0.5, 0, 0.03, 1.2, 2, 2.4, 3.2, WALL_ART), wall(-0.5, -0.5, 0.1, 0.8, 0, 1.7, 3.8, 4.5, FIG)]],
    [[wall(-0.1, -0.1, -0.8, 0.8, 0, 0.78, 3.4, 4.2, flat(BREAD)), turn(0.16, 'round table', 0, 0, 4.2, 0.62, 1), chair(0.16, -0.55, 4.2, 0.2), chair(0.16, 0.55, 4.2, 0.4)]],
    [[pane(-0.46, -0.1, 0, 0, 0, 0.62, -1, -0.3, WOOD), pane(-0.45, -0.11, 0, 0, 0.62, 1.15, -0.95, -0.4, shelf(BREAD)), ...bar(0.12, 0.46)]],
    [lamps(1, 0), lamps(3, 0)],
  ],
  // Wine.
  [
    [[wall(-0.48, 0.48, 0, 0, 0, 2.5, 0, 0.38, shelf(WINE))], [wall(-0.48, -0.12, 0, 0, 0, 2.5, 0, 0.38, shelf(WINE)), wall(0.12, 0.48, 0, 0, 0, 2.5, 0, 0.38, shelf(WINE)), wall(0, 0, -0.5, 0.5, 1.5, 2.5, 0.02, 0.06, sign(6)), wall(-0.12, 0.12, 0, 0, 0, 0.9, 0, 0.5, FRONT)]],
    [counter(0.1, 0.36, turn(0.14, 'bottle', 0, 1, 1.7, 1.1), turn(0.14, 'drinking glass', 0.16, 1, 1.75), turn(0.14, 'drinking glass', 0.3, 1, 1.65))],
    [[side(WINE, 0.8, 5.6, 2.3)]],
    [[side(WINE, 0.8, 4, 2.3), wall(-0.5, -0.5, 0.15, 0.75, 0, 1, 4.4, 5, WOOD), turn(-0.5, 'floor lamp', 0.45, 0, 5.4)]],
    [[wall(-0.18, -0.18, -0.6, 0.6, 0, 0.5, 3, 4.2, WOOD), wall(-0.18, -0.18, -0.5, 0.5, 0.5, 0.88, 3.2, 4, shelf(WINE)), turn(0.1, 'round table', 0, 0, 4, 0.62, 1.35), turn(0.1, 'bar stool', -0.55, 0, 4), turn(0.1, 'bar stool', 0.55, 0, 4), turn(0.1, 'bottle', 0, 1.03, 4)]],
    [[pane(-0.46, -0.14, 0, 0, 0, 0.5, -1.1, -0.4, WOOD), pane(-0.44, -0.16, 0, 0, 0.5, 1.25, -1, -0.6, shelf(WINE)), pane(0.14, 0.4, 0, 0, 0, 0.45, -1, -0.45, WOOD), turn(0.2, 'bottle', 0, 0.45, -0.7, 1.4), turn(0.28, 'bottle', 0, 0.45, -0.7, 1.4), turn(0.34, 'candle', 0, 0.45, -0.7, 1.3)]],
    [lamps(1, 0.22), lamps(2, 0.22)],
  ],
  // Books.
  [
    [[wall(-0.5, 0.5, 0, 0, 0, 2.5, 0, 0.32, shelf(BOOKS))], [wall(-0.5, -0.08, 0, 0, 0, 2.5, 0, 0.32, shelf(BOOKS)), wall(0.12, 0.5, 0, 0, 0, 2.5, 0, 0.32, shelf(BOOKS)), wall(0.02, 0.02, -0.5, 0.5, 1.4, 2.4, 0.02, 0.06, sign(7))]],
    [counter(0.22, 0.4, wall(0.26, 0.26, -0.15, 0.15, 1, 1.2, 1.55, 1.8, PILE), turn(0.33, 'table lamp', 0, 1, 1.7, 1.2))],
    [[side(BOOKS, 0.6, 5.6, 2.4)]],
    [[side(BOOKS, 0.6, 3, 2.4), wall(-0.5, -0.5, 0.15, 0.95, 0.12, 0.42, 3.8, 4.6, U), wall(-0.5, -0.5, 0.1, 0.3, 0.42, 1, 3.8, 4.6, U), turn(-0.5, 'floor lamp', 0.4, 0, 5.1)]],
    [[wall(-0.16, -0.16, -0.8, 0.8, 0.1, 0.8, 3, 4, flat(BOOKS)), wall(-0.16, -0.16, -0.3, 0, 0.8, 1.05, 3.3, 3.6, PILE), wall(0.1, 0.1, -0.8, 0.8, 0.1, 0.8, 3.4, 4.4, flat(BOOKS))], [wall(-0.2, -0.2, -0.3, 0.3, 0, 1.5, 2.4, 4.6, shelf(BOOKS)), wall(0.04, 0.04, -0.3, 0.3, 0, 1.5, 2.4, 4.6, shelf(BOOKS))]],
    [[pane(-0.46, -0.1, 0, 0, 0, 0.5, -1.1, -0.3, flat(BOOKS)), pane(-0.44, -0.12, 0, 0, 0.5, 0.95, -1.1, -0.85, shelf(BOOKS)), pane(0.14, 0.46, 0, 0, 0, 0.5, -1.1, -0.3, flat(BOOKS)), pane(0.2, 0.2, -0.14, 0.14, 0.5, 0.75, -0.8, -0.55, PILE)]],
    [lamps(0, 0.3), lamps(1, -0.03, 3.6)],
  ],
  // Records.
  [
    [[wall(-0.46, 0.46, 0, 0, 1.25, 2.5, 0, 0.12, shelf(RECORDS)), wall(-0.46, 0.46, 0, 0, 0, 0.9, 0, 0.5, shelf(RECORDS))], [wall(-0.46, 0.04, 0, 0, 0, 2.5, 0, 0.36, shelf(RECORDS)), wall(0.26, 0.26, -0.55, 0.55, 1.4, 2.5, 0.02, 0.06, sign(8)), wall(0.14, 0.4, 0, 0, 0, 0.9, 0, 0.5, FRONT)]],
    // Two record players stand on the counter.
    [counter(0.16, 0.4, wall(0.2, 0.2, -0.25, 0.25, 1, 1.1, 1.5, 1.85, kit(13, 1)), wall(0.27, 0.27, -0.25, 0.25, 1, 1.1, 1.5, 1.85, kit(13, 1)), turn(0.34, 'tech', 0, 1, 1.7, 0.3))],
    [[side(RECORDS, 1, 5.4, 2.3)]],
    [[wall(-0.5, -0.5, 0, 0.03, 1.2, 2.2, 1.8, 2.8, WALL_ART), wall(-0.5, -0.5, 0, 0.03, 1.2, 2.2, 3.2, 4.2, WALL_ART), wall(-0.5, -0.5, 0, 0.6, 0, 0.85, 1.6, 5, flat(RECORDS))]],
    [[wall(-0.18, -0.18, -0.4, 0.4, 0, 0.85, 2.6, 5, flat(RECORDS)), wall(0.06, 0.06, -0.4, 0.4, 0, 0.85, 2.6, 5, flat(RECORDS))]],
    [[pane(-0.46, -0.12, 0, 0, 0, 0.6, -1, -0.4, WOOD), pane(-0.44, -0.14, 0, 0, 0.6, 1.35, -0.75, -0.62, shelf(RECORDS)), pane(0.14, 0.44, 0, 0, 0, 0.8, -1, -0.4, flat(RECORDS))]],
    [lamps(0, 0.28), lamps(2, 0.28)],
  ],
  // Barber.
  [
    [[-0.3, -0.1, 0.1, 0.3].flatMap(f => [wall(f, f, -0.42, 0.42, 1, 2.2, 0.02, 0.06, LIT_MIRROR)]).concat([wall(-0.42, 0.42, 0, 0, 0.82, 0.88, 0, 0.42, WOOD), wall(-0.42, 0.42, 0, 0, 0.45, 0.82, 0, 0.38, FRONT), ...[-0.2, 0, 0.2].map(f => wall(f, f, -0.3, 0.3, 0.88, 1.16, 0.04, 0.16, shelf(TONICS)))])],
    [[-0.3, -0.1, 0.1, 0.3].map(f => named(f, 'stand', 0, 0, 0, 1.35))],
    [[wall(-0.5, -0.5, 0, 0.5, 0.2, 0.44, 2.6, 5.4, U), wall(-0.5, -0.5, 0, 0.12, 0.44, 0.9, 2.6, 5.4, U), wall(-0.5, -0.5, 0, 0.03, 1.3, 2.1, 3, 3.8, WALL_ART), wall(-0.5, -0.5, 0, 0.03, 1.3, 2.1, 4.2, 5, WALL_ART)]],
    [[side(TONICS, 2.2, 3.6, 2), turn(-0.5, 'floor lamp', 0.4, 0, 4.4)], [wall(-0.5, -0.5, 0.1, 0.9, 0, 1.9, 2.6, 3.4, FIG), wall(-0.5, -0.5, 0, 0.06, 1.2, 2.2, 4, 5, sign(9))]],
    [[wall(0.2, 0.36, 0, 0, 0, 1, 3.6, 4.2, COUNTER), wall(0.3, 0.3, -0.2, 0.2, 1.06, 1.3, 3.8, 3.83, SCREEN)]],
    [[pane(-0.42, -0.42, -0.14, 0.14, 0.9, 2.1, -0.6, -0.32, POLE), pane(-0.3, -0.12, 0, 0, 0, 0.44, -1.1, -0.6, U), pane(0.3, 0.3, -0.35, 0.35, 0, 1.5, -1, -0.3, SNAKE)]],
    [[-0.2, 0, 0.2].map(f => named(f, 'shop lamp', 1, 0, 2.2, 1.35)), [-0.2, 0, 0.2].map(f => named(f, 'shop lamp', 2, 0, 2.2, 1.35))],
  ],
  // Laundrette.
  [
    [[wall(-0.46, 0.46, 0, 0, 0, 1.96, 0, 0.75, WASHER)], [wall(-0.46, 0.08, 0, 0, 0, 1.96, 0, 0.75, WASHER), wall(0.08, 0.46, 0, 0, 0, 0.98, 0, 0.75, WASHER), wall(0.27, 0.27, -0.5, 0.5, 1.4, 2.4, 0.02, 0.06, sign(10))]],
    [[wall(-0.05, -0.05, -1.4, 1.4, 0.82, 0.88, 2.6, 3.5, flat(FOLDED)), wall(-0.05, -0.05, -1.3, -1.2, 0, 0.82, 2.7, 3.4, STEEL), wall(-0.05, -0.05, 1.2, 1.3, 0, 0.82, 2.7, 3.4, STEEL)]],
    [[wall(-0.5, -0.5, 0, 0.75, 0, 0.98, 1.2, 5, WASHER), wall(-0.5, -0.5, 0, 0.3, 1.5, 1.54, 1.2, 5, WOOD)], [wall(-0.5, -0.5, 0, 0.75, 0, 1.96, 1.2, 4.6, WASHER)]],
    [[wall(-0.5, -0.5, 0, 0.72, 0, 2, 2, 3, FRIDGE), wall(-0.5, -0.5, 0, 0.45, 0.3, 0.44, 3.4, 5.4, WOOD), wall(-0.5, -0.5, 0, 0.03, 1.3, 2.2, 3.6, 5, WASH_MENU)]],
    [[...[0.2, 0.26, 0.32].map(f => chair(f, 0, 4.2, 0.1)), basket(-0.24, 4.4), basket(0.12, 4.8)]],
    [[pane(-0.46, -0.16, 0, 0, 0.4, 0.46, -0.7, -0.25, WOOD), pane(-0.45, -0.44, 0, 0, 0, 0.4, -0.65, -0.3, STEEL), pane(-0.18, -0.17, 0, 0, 0, 0.4, -0.65, -0.3, STEEL), pane(0.36, 0.36, -0.35, 0.35, 0, 1.6, -1, -0.3, FIG)]],
    [],
  ],
  // The lobby of a tower. It is twice as deep as a shop.
  [
    [[wall(-0.5, 0.5, 0, 0, 0, 2.95, 0, 0.04, STONE_WALL), ...[0, 0.15, 0.3].map(f => wall(f, f, -0.8, 0.8, 0, 2.6, 0.04, 0.1, LIFT)), ...[0.43].map(f => wall(f, f, -0.45, 0.45, 0, 2.2, 0.3, 1.2, BIRD))],
      [wall(-0.5, 0.02, 0, 0, 0, 2.95, 0, 0.04, STONE_WALL), ...[0.16, 0.32].map(f => wall(f, f, -0.8, 0.8, 0, 2.6, 0, 0.06, LIFT)), wall(-0.24, -0.24, -1.1, 1.1, 0.3, 0.44, 0.4, 0.95, U), wall(-0.24, -0.24, -1, -0.9, 0, 0.3, 0.45, 0.9, STEEL), wall(-0.24, -0.24, 0.9, 1, 0, 0.3, 0.45, 0.9, STEEL)]],
    // Reception: a stone desk before a lit wall, with flowers and a lamp.
    [[wall(-0.27, -0.27, -1.7, 1.7, 0, 1.1, 5, 5.7, COUNTER), wall(-0.27, -0.27, -0.2, 0.2, 1.14, 1.42, 5.2, 5.23, SCREEN), turn(-0.27, 'flowers', -1.2, 1.1, 5.35, 1.5), turn(-0.27, 'table lamp', 1.2, 1.1, 5.35, 1.3)],
      [wall(-0.27, -0.27, -1.7, 1.7, 0, 1.1, 5, 5.7, COUNTER), wall(-0.27, -0.27, -1.9, 1.9, 0, 2.7, 3.2, 3.3, STONE_WALL), wall(-0.27, -0.27, 0.5, 0.9, 1.14, 1.42, 5.2, 5.23, SCREEN), turn(-0.27, 'flowers', -1.1, 1.1, 5.35, 1.5)]],
    // Post boxes and a bench.
    [[wall(-0.5, -0.5, 0, 0.12, 0.25, 2.05, 2, 5.6, POST), wall(-0.5, -0.5, 0, 0.5, 0.36, 0.46, 6.4, 8, WOOD), wall(-0.5, -0.5, 0, 0.03, 1.2, 2.4, 6.6, 7.8, WALL_ART)]],
    // A lounge on a side wall, or a wall of water.
    [[wall(-0.5, -0.5, 0.3, 1.15, 0.12, 0.42, 6.6, 9, U), wall(-0.5, -0.5, 0.2, 0.42, 0.12, 0.8, 6.6, 9, U), turn(-0.5, 'low table', 1.8, 0, 7.8, 1.3, 1), wall(-0.5, -0.5, 2.5, 3.2, 0.12, 0.42, 7.3, 8.1, U), wall(-0.5, -0.5, 3.05, 3.25, 0.42, 0.8, 7.3, 8.1, U), turn(-0.5, 'floor lamp', 0.5, 0, 9.4), wall(-0.5, -0.5, 0, 0.03, 1.2, 2.4, 7, 8.6, WALL_ART)],
      [wall(-0.5, -0.5, 0, 0.1, 0, 2.95, 4, 9, WATER), wall(-0.5, -0.5, 0.1, 0.5, 0, 0.2, 4, 9, COUNTER), wall(-0.5, -0.5, 1.1, 1.6, 0.3, 0.44, 5, 8, U)]],
    [[turn(0.06, 'round table', 0, 0, 7.4, 1.1, 1), turn(0.06, 'floor vase', 0, 0.76, 7.4, 1, 1)], [wall(0.06, 0.06, -1.2, 1.2, 0, 0.45, 7, 7.7, COUNTER), wall(0.06, 0.06, -1.1, -0.3, 0.3, 2.2, 6.9, 7.8, PALM), wall(0.06, 0.06, 0.2, 1, 0.3, 1.9, 6.9, 7.8, BIRD)]],
    [[pane(-0.32, -0.32, -0.45, 0.45, 0, 2.3, -1.7, -0.8, FIG), pane(0.32, 0.32, -0.45, 0.45, 0, 2.3, -1.7, -0.8, FIG)], [...[-0.34, 0.34].flatMap(f => [pane(f, f, -1, 1, 0.12, 0.42, -2, -1.2, U), pane(f, f, -1, 1, 0.42, 0.8, -1.4, -1.2, U)])]],
    [[[-0.04, 1.9, 6.9], [0.02, 2.2, 7.6], [0.08, 2, 7.2], [0.13, 2.35, 7.8]].map(([f, y, z]) => named(f, 'shop lamp', 2, 0, y, z)), [-0.36, -0.27, -0.18].map(f => named(f, 'shop lamp', 3, 0, 2, 5.4))],
  ],
  // A corner store: beer fridges, wine, chips, coffee, a lottery screen by the till.
  [
    [[wall(-0.46, 0.46, 0, 0, 0, 2.2, 0, 0.72, FRIDGE), wall(-0.08, -0.08, -0.9, 0.9, 2.28, 2.9, 0.1, 0.14, sign(11))],
      [wall(-0.46, 0.14, 0, 0, 0, 2.2, 0, 0.72, FRIDGE), wall(0.16, 0.46, 0, 0, 0, 0.9, 0, 0.6, FRONT), wall(0.16, 0.46, 0, 0, 0.9, 0.94, 0, 0.62, STEEL), wall(0.26, 0.26, -0.4, 0.4, 0.94, 1.45, 0.08, 0.5, ESPRESSO), turn(0.35, 'worktop jar', 0, 0.94, 0.3, 1.2), wall(0.17, 0.45, 0, 0, 1.7, 2.45, 0.02, 0.06, MENU), wall(-0.16, -0.16, -0.9, 0.9, 2.28, 2.9, 0.1, 0.14, sign(11))]],
    [counter(0.2, 0.4, wall(0.21, 0.35, 0, 0, 0.12, 0.92, 1.96, 2.12, shelf(TINS)), wall(0.24, 0.24, -0.3, 0.3, 1.05, 1.5, 1.6, 1.64, SCREEN), turn(0.3, 'worktop jar', 0, 1, 1.7))],
    [[side(CHIPS, 1.2, 5.2, 2)]],
    [[side(WINE, 1, 3.4, 2.2), wall(-0.5, -0.5, 0, 0.7, 0, 1.5, 3.7, 5.3, CASES)], [side(WINE, 1, 5.2, 2.2)]],
    [[wall(-0.22, -0.22, -0.4, 0.4, 0, 1.35, 2.6, 4.8, shelf(CHIPS)), wall(0, 0, -0.4, 0.4, 0, 1.35, 2.6, 4.8, shelf(TINS))], [wall(-0.24, -0.24, -0.4, 0.4, 0, 1.35, 2.6, 4.8, shelf(CHIPS)), wall(0.02, 0.02, -0.8, 0.8, 0, 1.1, 3, 4, CASES)]],
    [[pane(-0.46, -0.2, 0, 0, 0, 1.2, -1.1, -0.4, CASES), pane(0.12, 0.44, 0, 0, 0, 0.85, -1.1, -0.4, glassCase(CAKES))], [pane(0.16, 0.46, 0, 0, 0, 0.9, -1.1, -0.4, CASES), pane(-0.46, -0.14, 0, 0, 0, 0.5, -0.9, -0.35, CRATES)]],
    [[-0.28, 0, 0.28].map(f => named(f, 'shop lamp', 3, 0, 2.5, 3))],
  ],
];
/** GLSL: goes after `BEDROOM_GLSL`. */
export const SHOP_GLSL = /* glsl */`
// How wide one thing is, and how high its shelf.
vec2 rmWareSize(float st) {
  return st < 0.5 ? vec2(0.1, 0.34) : st < 1.5 ? vec2(0.1, 0.4) : st < 2.5 ? vec2(0.13, 0.22) : st < 3.5 ? vec2(0.17, 0.24) : st < 4.5 ? vec2(0.08, 0.32) : st < 5.5 ? vec2(0.24, 0.34) : st < 6.5 ? vec2(0.34, 0.4)
    : st < 7.5 ? vec2(0.045, 0.34) : st < 8.5 ? vec2(0.34, 0.32) : st < 9.5 ? vec2(0.13, 0.32) : st < 10.5 ? vec2(0.36, 0.42) : st < 11.5 ? vec2(0.08, 0.28) : st < 12.5 ? vec2(0.26, 0.42) : vec2(0.21, 0.36);
}
// 1 inside the box lo to hi, with a soft edge.
float rmIb(vec2 p, vec2 lo, vec2 hi, float s) { return rmKi(p - (lo + hi) * 0.5, (hi - lo) * 0.5, s); }
float rmIe(vec2 p, vec2 c, vec2 r, float s) { return smoothstep(s, -s, (length((p - c) / r) - 1.0) * min(r.x, r.y)); }
// Colours that print and cloth come in: reds, ochres, blues, greens, creams, black.
vec3 rmPack(float h) {
  return h < 0.17 ? vec3(0.46, 0.045, 0.035) : h < 0.31 ? vec3(0.62, 0.39, 0.06) : h < 0.45 ? vec3(0.05, 0.13, 0.3) : h < 0.57 ? vec3(0.1, 0.23, 0.09) : h < 0.75 ? vec3(0.62, 0.55, 0.42)
    : h < 0.84 ? vec3(0.5, 0.17, 0.05) : h < 0.91 ? vec3(0.045) : h < 0.96 ? vec3(0.1, 0.32, 0.32) : vec3(0.48, 0.2, 0.24);
}
// One thing on a shelf. p: from the middle of its foot; h: its own number; g: its group's.
// Gives the colour, and 1 inside its outline in a.
vec4 rmWare(vec2 p, float st, float h, float g, float s) {
  vec3 col = rmPack(g), pale = vec3(0.72, 0.69, 0.61);
  float a = 0.0, x = p.x, y = p.y, ax = abs(p.x);
  if (st < 0.5) {
    // Tins in twos, boxes, and bottles.
    float k = fract(g * 7.3), w = k < 0.4 ? 0.038 : k < 0.72 ? 0.043 : 0.031, t = k < 0.4 ? 0.22 : k < 0.72 ? 0.2 + 0.06 * fract(g * 5.0) : 0.16;
    a = rmIb(p, vec2(-w, 0.0), vec2(w, t), s);
    if (k >= 0.72) a = max(a, rmIb(p, vec2(-0.012, 0.0), vec2(0.012, 0.25), s));
    float fy = k < 0.4 ? mod(y, 0.112) / 0.112 : y / t;
    col = mix(col, pale, smoothstep(0.02, 0.0, abs(fy - 0.5) - 0.17));
    col = mix(col, vec3(0.25, 0.08, 0.05), rmIe(vec2(x, fy * 0.11), vec2(0.0, 0.055), vec2(0.014), s));
    if (k < 0.4 || k >= 0.72) col *= 0.5 + 0.6 * sqrt(max(1.0 - x * x / (w * w), 0.0));
    if (k < 0.4) col = mix(col, vec3(0.5), step(fy, 0.05));
  } else if (st < 1.5) {
    // Wine: a dark bottle, a label, a foil cap.
    float w = y < 0.19 ? 0.037 : mix(0.037, 0.014, smoothstep(0.19, 0.235, y));
    a = smoothstep(-s, s, w - ax) * step(y, 0.31);
    col = fract(g * 3.0) < 0.6 ? vec3(0.012, 0.03, 0.015) : fract(g * 3.0) < 0.8 ? vec3(0.3, 0.28, 0.1) : vec3(0.36, 0.1, 0.1);
    col += 0.2 * smoothstep(0.006, 0.0, abs(x + 0.02));
    col = mix(col, fract(g * 11.0) < 0.75 ? pale : vec3(0.04), rmIb(p, vec2(-0.034, 0.06), vec2(0.034, 0.145), s));
    col = mix(col, rmPack(g) * 0.7, step(0.255, y));
  } else if (st < 2.5) {
    // A donut leans to the eye: a ring, icing, sprinkles.
    vec2 q = (p - vec2(0.0, 0.052)) / vec2(0.058, 0.05);
    float r = length(q), an = atan(q.y, q.x);
    a = smoothstep(s * 18.0, -s * 18.0, r - 1.0) * smoothstep(-s * 18.0, s * 18.0, r - 0.27);
    vec3 ice = fract(g * 9.0) < 0.25 ? vec3(0.75, 0.22, 0.38) : fract(g * 9.0) < 0.5 ? vec3(0.13, 0.05, 0.025) : fract(g * 9.0) < 0.7 ? vec3(0.8, 0.76, 0.66) : fract(g * 9.0) < 0.85 ? vec3(0.6, 0.34, 0.08) : vec3(0.35, 0.62, 0.6);
    col = mix(vec3(0.58, 0.32, 0.1), ice, smoothstep(0.06, -0.06, abs(r - 0.62) - 0.3 - 0.04 * sin(an * 6.0 + h * 9.0)));
    vec2 sg = floor(p / 0.0075);
    if (fract(g * 23.0) < 0.6) col = mix(col, (rmHue(rmHash(sg)) * 0.6 + 0.2), step(0.8, rmHash(sg + 7.0)) * step(abs(r - 0.62), 0.25) * step(s, 0.005));
    col *= 0.72 + 0.45 * smoothstep(-0.8, 0.8, q.y + 0.2);
  } else if (st < 3.5) {
    // Cakes: a cupcake, a croissant, a slice, a round cake on a foot.
    float k = fract(g * 7.0);
    if (k < 0.3) {
      a = max(rmIb(p, vec2(-0.03 - 0.2 * y, 0.0), vec2(0.03 + 0.2 * y, 0.05), s), max(rmIe(p, vec2(0.0, 0.07), vec2(0.044, 0.03), s), rmIe(p, vec2(0.0, 0.1), vec2(0.025, 0.02), s)));
      col = y < 0.05 ? vec3(0.4, 0.24, 0.12) * (0.7 + 0.4 * step(0.5, fract(x * 130.0))) : mix(vec3(0.76, 0.7, 0.6), vec3(0.75, 0.3, 0.42), step(0.5, fract(g * 17.0)));
      col = mix(col, vec3(0.6, 0.03, 0.03), rmIe(p, vec2(0.0, 0.122), vec2(0.01), s)); a = max(a, rmIe(p, vec2(0.0, 0.122), vec2(0.01), s));
    } else if (k < 0.6) {
      float b = y - 0.035 + 5.0 * x * x;
      a = smoothstep(s, -s, abs(b) - 0.034 * sqrt(max(1.0 - x * x / 0.0056, 0.0)));
      col = vec3(0.62, 0.33, 0.09) * (0.7 + 0.45 * abs(sin(x * 75.0 + y * 20.0)));
    } else if (k < 0.8) {
      a = rmIb(p, vec2(-0.055, 0.0), vec2(0.055, 0.09 - 0.25 * max(x, 0.0)), s);
      float ly = fract(y / 0.03);
      col = ly < 0.3 ? vec3(0.78, 0.72, 0.62) : fract(g * 13.0) < 0.5 ? vec3(0.12, 0.05, 0.03) : vec3(0.55, 0.12, 0.1);
    } else {
      a = max(rmIb(p, vec2(-0.07, 0.04), vec2(0.07, 0.12), s), max(rmIb(p, vec2(-0.008, 0.0), vec2(0.008, 0.04), s), rmIb(p, vec2(-0.078, 0.033), vec2(0.078, 0.04), s)));
      col = y < 0.04 ? vec3(0.65) : mix(vec3(0.74, 0.7, 0.62), vec3(0.72, 0.35, 0.42), step(0.095 + 0.01 * sin(x * 160.0), y));
    }
  } else if (st < 4.5) {
    // Drinks: cans and bottles, in rows of one kind.
    float can = step(0.45, fract(g * 5.0)), w = can > 0.5 ? 0.03 : y < 0.15 ? 0.031 : mix(0.031, 0.012, smoothstep(0.15, 0.2, y));
    a = smoothstep(-s, s, w - ax) * step(y, can > 0.5 ? 0.15 : 0.24);
    col = mix(rmPack(g) * 1.2, vec3(0.75), step(0.8, fract(g * 13.0)));
    col = mix(col, vec3(0.8), rmIb(p, vec2(-0.03, 0.06), vec2(0.03, 0.09), s)) * (0.5 + 0.6 * sqrt(max(1.0 - x * x / (w * w), 0.0)));
  } else if (st < 5.5) {
    // Bread: round loaves, long loaves in a basket, rolls.
    float k = fract(g * 7.0);
    if (k < 0.45) {
      a = rmIe(p, vec2(0.0, 0.055), vec2(0.1, 0.07), s) * step(0.0, y);
      col = vec3(0.56, 0.31, 0.12) * (0.7 + 0.6 * smoothstep(0.0, 0.12, y));
      col = mix(col, vec3(0.78, 0.62, 0.4), smoothstep(0.012, 0.0, abs(fract((x + y * 0.4) / 0.05) - 0.5) * 0.05 - 0.004) * step(0.05, y));
    } else if (k < 0.7) {
      float b = floor((x + 0.12) / 0.055), bx = (fract((x + 0.12) / 0.055) - 0.5) * 0.055, t = 0.27 - 0.03 * rmHash(vec2(b, h));
      a = max(rmIe(vec2(bx, y), vec2(0.0, t * 0.5), vec2(0.026, t * 0.5), s), rmIb(p, vec2(-0.11, 0.0), vec2(0.11, 0.11), s));
      col = y < 0.11 ? vec3(0.36, 0.22, 0.1) * (0.65 + 0.5 * step(0.5, fract(x * 45.0 + 0.5 * floor(y * 70.0)))) : vec3(0.6, 0.34, 0.12) * (0.75 + 0.4 * step(0.5, fract(y * 22.0 + bx * 12.0)));
    } else {
      vec2 q = vec2(mod(x + 0.1, 0.067) - 0.0335, y < 0.05 ? y : y - 0.045);
      a = rmIe(q, vec2(0.0, 0.022), vec2(0.032, 0.028), s) * step(ax, 0.1) * step(y, 0.1);
      col = vec3(0.62, 0.36, 0.12) * (0.7 + 10.0 * q.y);
    }
  } else if (st < 6.5) {
    // Folded cloth in a pile: each fold has its own colour.
    float n = floor(y / 0.045), t = (2.0 + floor(h * 5.0)) * 0.045, hc = rmHash(vec2(n + h * 31.0, g));
    a = rmIb(p, vec2(-0.135 - 0.008 * hc, 0.0), vec2(0.135 + 0.008 * hc, t), s);
    col = rmCloth(fract(g * 5.0 + 0.11 * hc + step(0.7, hc) * 0.3), false) * 1.2 * (0.55 + 0.55 * smoothstep(0.0, 0.5, 0.5 - abs(fract(y / 0.045) - 0.5)));
  } else if (st < 7.5) {
    // Books: spines with a title and two lines.
    float t = 0.19 + 0.1 * h;
    a = rmIb(p, vec2(-0.0215, 0.0), vec2(0.0215, t), s);
    col = rmMat(5.0 + h * 0.95, 0.0) * 1.15;
    if (h > 0.6) col = rmPack(fract(h * 9.0)) * 0.9;
    col = mix(col, vec3(0.75, 0.65, 0.4), 0.8 * rmIb(p, vec2(-0.008, t * 0.45), vec2(0.008, t * 0.8), s) * step(0.35, fract(p.y * 90.0)));
    col *= 0.6 + 0.45 * sqrt(max(1.0 - x * x / 0.00048, 0.0));
  } else if (st < 8.5) {
    // A pair of shoes, or boots.
    float k = step(0.75, fract(g * 7.0)), xx = x < 0.0 ? x + 0.07 : x - 0.075;
    a = max(rmIe(vec2(xx, y), vec2(0.0, 0.03), vec2(0.062, 0.042), s) * step(0.0, y), rmIb(vec2(xx, y), vec2(-0.055, 0.01), vec2(0.01, 0.085 + 0.14 * k), s));
    col = mix(rmCloth(fract(g * 13.0), g < 0.5), vec3(0.72), step(y, 0.014) * 0.9);
  } else if (st < 9.5) {
    // A cafe's shelf: bags of beans, cups in a stack, jars.
    float k = fract(g * 7.0);
    if (k < 0.4) { a = rmIb(p, vec2(-0.048, 0.0), vec2(0.048, 0.21), s); col = mix(fract(g * 17.0) < 0.5 ? vec3(0.07) : vec3(0.36, 0.25, 0.15), rmPack(g) + 0.15, rmIb(p, vec2(-0.036, 0.05), vec2(0.036, 0.13), s)); }
    else if (k < 0.75) { float fy = mod(y, 0.06); a = rmIb(vec2(x, fy), vec2(-0.036 - 0.1 * fy, 0.004), vec2(0.036 + 0.1 * fy, 0.058), s) * step(y, 0.06 * (2.0 + floor(h * 2.9))); col = mix(vec3(0.75, 0.72, 0.66), rmCloth(fract(g * 5.0), false) * 1.3, step(0.6, fract(g * 19.0))) * (0.75 + 5.0 * x); }
    else { a = rmIb(p, vec2(-0.045, 0.0), vec2(0.045, 0.2), s); col = y > 0.175 ? vec3(0.4, 0.28, 0.16) : y < 0.13 ? vec3(0.1, 0.05, 0.03) : vec3(0.3, 0.33, 0.33); }
  } else if (st < 10.5) {
    // Record sleeves face out: each has its own simple cover.
    a = rmIb(p, vec2(-0.155, 0.0), vec2(0.155, 0.31), s);
    vec2 q = p - vec2(0.0, 0.155);
    float k = fract(h * 7.0), r = length(q);
    vec3 c2 = rmPack(fract(h * 3.0 + 0.45)) * 1.15, c1 = rmPack(fract(h * 11.0));
    col = mix(c1, c2, k < 0.25 ? step(r, 0.09) : k < 0.5 ? step(0.5, fract(r / 0.05)) : k < 0.75 ? step(0.5, fract((q.x + q.y) / 0.11)) : step(q.y, 0.04 * sin(q.x * 30.0 + h * 20.0)));
    col = mix(col, vec3(0.75), rmIb(q, vec2(-0.12, 0.115), vec2(-0.12 + 0.2 * fract(h * 19.0) + 0.04, 0.135), s));
  } else if (st < 11.5) {
    // Tonics: small bottles and tubs.
    float k = fract(g * 7.0), t = k < 0.6 ? 0.13 : 0.06, w = k < 0.6 ? 0.023 : 0.034;
    a = max(rmIb(p, vec2(-w, 0.0), vec2(w, t), s), k < 0.6 ? rmIb(p, vec2(-0.009, 0.0), vec2(0.009, 0.17), s) : 0.0);
    col = mix(fract(g * 3.0) < 0.5 ? vec3(0.32, 0.13, 0.03) : rmPack(g) * 0.8, vec3(0.7), rmIb(p, vec2(-w, t * 0.3), vec2(w, t * 0.65), s));
    if (y > t) col = vec3(0.04);
  } else if (st > 12.5) {
    // A bag of chips: crimped ends, a bright band, a round mark.
    a = rmIb(p, vec2(-0.088 + 0.012 * sin(y * 22.0), 0.0), vec2(0.088 - 0.012 * sin(y * 22.0), 0.27), s);
    col = mix(rmPack(g) * 1.25, vec3(0.7), step(0.82, fract(g * 13.0)));
    col = mix(col, rmPack(fract(g * 5.0 + 0.4)) * 1.2, rmIe(p, vec2(0.0, 0.14), vec2(0.06, 0.045), s));
    col = mix(col, vec3(0.75), rmIb(p, vec2(-0.045, 0.128), vec2(0.045, 0.152), s));
    col *= (y < 0.018 || y > 0.252 ? 0.6 : 1.0) * (0.65 + 0.5 * rmNoise(p * 24.0 + h * 30.0)) * (1.0 - 25.0 * x * x);
  } else {
    // A plant in a pot: a ball of leaves, or a spray of flowers.
    float top = 0.2 + 0.13 * h, leaf = rmNoise(p * 60.0 + h * 40.0), r = length((p - vec2(0.0, top - 0.02)) / vec2(0.115, 0.1)) + 0.5 * (leaf - 0.5);
    float pot = rmIb(p, vec2(-0.045 - 0.12 * y, 0.0), vec2(0.045 + 0.12 * y, 0.12), s);
    a = max(pot, smoothstep(1.0 + s * 8.0, 1.0 - s * 8.0, r) * step(0.1, y));
    col = r < 1.0 && y > 0.1 ? mix(vec3(0.04, 0.12, 0.03), vec3(0.14, 0.3, 0.07), leaf) : fract(h * 5.0) < 0.5 ? vec3(0.46, 0.2, 0.11) : vec3(0.68, 0.66, 0.61);
    if (r < 1.0 && y > 0.1 && fract(h * 11.0) < 0.5) col = mix(col, rmHue(fract(h * 3.0)) * 0.6 + 0.2, step(0.66, rmNoise(p * 90.0 + h * 9.0)));
  }
  return vec4(col, a);
}
// Looks into a shelf unit. p, h: the place and half the size of its open face.
// v: the ray across, up and in; dep: its depth; st: the goods.
// The boards and goods stand at their true depth, so they shift with the eye.
vec3 rmShelved(vec2 p, vec2 h, vec3 v, float dep, float st, float s, vec3 body) {
  vec2 sz = rmWareSize(st);
  float rows = max(floor(2.0 * h.y / sz.y + 0.3), 1.0), rh = 2.0 * h.y / rows, r = floor((p.y + h.y) / rh), fy = p.y + h.y - r * rh, w = max(v.z, 0.08), soft = max(rmPx, 0.0008);
  // What is behind the goods: the board's top, the board above, or the back.
  float tb = v.y < 0.0 ? (0.022 - fy) / v.y : (rh - fy) / max(v.y, 1e-3), zb = min(tb * w, dep);
  vec3 col = body * (zb < dep ? (v.y < 0.0 ? 0.8 : 0.35) : 0.4) * mix(1.0, 0.45, zb / dep);
  float far = smoothstep(0.4, 1.1, rmPx / sz.x);
  // A uniform bound keeps the compiler from writing the loop out twice.
  for (int j = 1; j <= uRmLW; j++) {
    int i = uRmLW - j;
    // A second row of goods stands behind the first.
    float z = i == 0 ? 0.03 : min(0.16, dep * 0.55);
    vec2 g = vec2(p.x + h.x, fy) + v.xy * z / w;
    if (g.y < 0.022 || g.y > rh) continue;
    float ci = floor(g.x / sz.x), hc = rmHash(vec2(ci + 17.0 * float(i), r + s)), hg = rmHash(vec2(floor(ci / (st > 6.5 && st < 7.5 ? 1.0 : 3.0)), r * 7.0 + s + 3.0));
    if (hc < 0.035) continue;
    vec4 one = rmWare(vec2((fract(g.x / sz.x) - 0.5) * sz.x, g.y - 0.022), st, hc, hg, soft);
    one.rgb = mix(one.rgb, vec3(0.3, 0.24, 0.17), 0.55 * far) * (i == 0 ? 1.0 : 0.5) * (0.75 + 0.35 * smoothstep(rh, 0.0, g.y));
    col = mix(col, one.rgb, one.a * mix(1.0, 0.8, far));
  }
  // The board's front edge, with small price cards.
  float edge = smoothstep(0.022 + soft, 0.022 - soft, fy);
  vec3 lip = mix(body, vec3(0.74, 0.72, 0.64), step(0.62, fract((p.x + h.x) / 0.3)) * step(fract((p.x + h.x) / 0.3), 0.82) * step(soft, 0.006) * step(st, 4.5));
  return mix(col, lip, edge);
}
// A line from a to b: the distance.
float rmSeg(vec2 p, vec2 a, vec2 b) { vec2 u = b - a, w = p - a; return length(w - u * clamp(dot(w, u) / dot(u, u), 0.0, 1.0)); }
float rmRing(vec2 p, vec2 c, float r) { return abs(length(p - c) - r); }
// A neon picture: the distance to its nearest tube. x is the first colour's tube, y the second's.
vec2 rmNeonPic(vec2 p, float k) {
  vec2 a = vec2(abs(p.x), p.y), b = vec2(p.x, abs(p.y));
  // Three letters: D, E with its accent, P.
  if (k > 10.5) return vec2(min(min(min(rmSeg(p, vec2(-1.75, -0.5), vec2(-1.75, 0.5)), rmSeg(b, vec2(-1.75, 0.5), vec2(-1.5, 0.5))), max(rmRing(p, vec2(-1.5, 0.0), 0.5), step(p.x, -1.5) * 9.0)), min(min(rmSeg(p, vec2(0.95, -0.5), vec2(0.95, 0.5)), rmSeg(vec2(p.x, abs(p.y - 0.22)), vec2(0.95, 0.28), vec2(1.25, 0.28))), max(rmRing(p, vec2(1.25, 0.22), 0.28), step(p.x, 1.25) * 9.0))),
    min(min(rmSeg(p, vec2(-0.5, -0.5), vec2(-0.5, 0.5)), rmSeg(b, vec2(-0.5, 0.5), vec2(0.2, 0.5))), min(rmSeg(p, vec2(-0.5, 0.0), vec2(0.08, 0.0)), rmSeg(p, vec2(-0.2, 0.7), vec2(0.02, 0.88)))));
  if (k < 1.5) return vec2(min(min(rmSeg(a, vec2(0.5, 0.3), vec2(0.36, -0.45)), rmSeg(a, vec2(0.0, -0.45), vec2(0.36, -0.45))), min(rmSeg(a, vec2(0.0, 0.3), vec2(0.5, 0.3)), max(rmRing(p, vec2(0.52, 0.0), 0.2), step(p.x, 0.46) * 9.0))), min(rmSeg(vec2(a.x - 0.16 + 0.05 * sin(p.y * 14.0), p.y), vec2(0.0, 0.42), vec2(0.0, 0.78)), 9.0));
  if (k < 2.5) return vec2(min(rmSeg(a, vec2(0.0, 0.2), vec2(0.7, -0.3)), rmSeg(a, vec2(0.0, -0.3), vec2(0.7, -0.3))), min(max(rmRing(p, vec2(0.0, 0.46), 0.16), step(p.x, -0.05) * step(p.y, 0.46) * 9.0), rmSeg(p, vec2(0.0, 0.2), vec2(0.0, 0.31))));
  if (k < 3.5) { float an = atan(p.y - 0.2, p.x), r = length(p - vec2(0.0, 0.2)); return vec2(min(abs(r - 0.3 - 0.14 * cos(an * 6.0)), rmRing(p, vec2(0.0, 0.2), 0.1)), min(rmSeg(p, vec2(0.0, -0.22), vec2(0.0, -0.8)), rmSeg(p, vec2(0.0, -0.6), vec2(0.28, -0.4)))); }
  if (k < 4.5) { float an = atan(p.y, p.x), b = fract(an / 0.6283) - 0.5; return vec2(min(rmRing(p, vec2(0.0), 0.68), rmRing(p, vec2(0.0), 0.22)), length(vec2(b * 0.28, length(p) - 0.46 - 0.07 * sin(an * 5.0)))); }
  if (k < 6.5) return vec2(min(min(max(abs(length(vec2(p.x, max(0.1 - p.y, 0.0) * 0.9)) - 0.42 + 0.1 * max(p.y - 0.1, 0.0)), step(0.72, p.y) * 9.0), rmSeg(p, vec2(0.0, -0.36), vec2(0.0, -0.8))), rmSeg(a, vec2(0.0, -0.8), vec2(0.3, -0.8))), rmSeg(a, vec2(0.0, 0.2), vec2(0.38, 0.2)));
  if (k < 7.5) return vec2(min(min(rmSeg(a, vec2(0.0, 0.3), vec2(0.7, 0.42)), rmSeg(a, vec2(0.0, -0.45), vec2(0.7, -0.33))), min(rmSeg(a, vec2(0.7, 0.42), vec2(0.7, -0.33)), rmSeg(a, vec2(0.0, 0.3), vec2(0.0, -0.45)))), min(rmSeg(a, vec2(0.15, 0.12), vec2(0.55, 0.19)), rmSeg(a, vec2(0.15, -0.1), vec2(0.55, -0.03))));
  if (k < 8.5) return vec2(min(rmRing(p, vec2(0.0), 0.72), rmRing(p, vec2(0.0), 0.5)), min(rmRing(p, vec2(0.0), 0.22), rmRing(p, vec2(0.0), 0.05)));
  if (k < 9.5) return vec2(min(rmSeg(a, vec2(0.1, 0.0), vec2(0.5, 0.75)), rmSeg(a, vec2(0.1, 0.0), vec2(0.0, -0.16))), min(rmRing(a, vec2(0.28, -0.48), 0.2), rmSeg(a, vec2(0.0, -0.16), vec2(0.16, -0.33))));
  return vec2(min(rmRing(p, vec2(-0.2, -0.2), 0.4), rmRing(p, vec2(0.35, 0.3), 0.28)), min(rmRing(p, vec2(-0.3, 0.55), 0.14), rmRing(p, vec2(0.5, -0.45), 0.12)));
}
// Words on a board: short strokes in lines lh high.
float rmWords(vec2 p, float lh, float s) {
  float ln = floor(p.y / lh), w = floor(p.x / (lh * 0.55));
  return step(0.28, rmHash(vec2(w, ln + s))) * step(0.3, fract(p.y / lh)) * step(fract(p.y / lh), 0.72) * step(0.14, fract(p.x / (lh * 0.55)));
}
// Marble: a pale or deep stone with veins. Its halves mirror each other, as cut slabs do.
vec3 rmMarble(vec2 p, float h) {
  vec3 base = h < 0.35 ? vec3(0.66, 0.65, 0.62) : h < 0.55 ? vec3(0.06, 0.15, 0.11) : h < 0.75 ? vec3(0.05, 0.05, 0.055) : h < 0.9 ? vec3(0.5, 0.41, 0.32) : vec3(0.4, 0.2, 0.17);
  p.x = abs(mod(p.x, 2.4) - 1.2);
  float n = rmNoise(p * 1.3 + h * 30.0), f = rmNoise(p * 4.5 + 9.0), w = 2.6 * n + 0.9 * f;
  float v = pow(1.0 - abs(sin(p.x * 1.5 + p.y * 2.2 + w)), 14.0) * smoothstep(0.25, 0.7, n) + 0.45 * pow(1.0 - abs(sin(p.x * 4.2 - p.y * 2.1 + w * 1.7)), 18.0) * f;
  return mix(base * (0.82 + 0.3 * n), h > 0.35 && h < 0.75 ? vec3(0.6, 0.56, 0.46) : base * 0.5, clamp(v, 0.0, 1.0) * 0.75);
}
// Open shelves in a frame.
vec4 rmShop0(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(wood * 0.85, 0.2);
  float in0 = smoothstep(0.03 - soft, 0.03 + soft, min(h.x - abs(p.x), h.y - p.y));
  return vec4(mix(wood, goods, in0), 0.05);
}
// A glass case on a base: lit shelves behind a clear front.
vec4 rmShop1(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top) { rmKitG = vec3(1.0, 0.85, 0.6) * 0.14; return vec4(mix(trim, vec3(0.3, 0.31, 0.31), smoothstep(0.025 - soft, 0.025 + soft, edge)), 1.1); }
  float base = h.y * 0.62;
  if (y < base) {
    vec3 front = hp < 0.4 ? wood * mix(0.55, 1.0, smoothstep(0.003, 0.007, abs(fract(p.x / 0.09) - 0.5) * 0.09 - 0.0)) : hp < 0.7 ? rmDeep(ht) * 1.2 : vec3(0.68, 0.66, 0.61);
    return vec4(front * (y < 0.07 ? 0.2 : 1.0), 0.3);
  }
  vec3 col = goods;
  float bar = max(step(min(edge, y - base), 0.02), step(abs(abs(fract((p.x + h.x) / 1.2) - 0.5) - 0.5) * 1.2, 0.008));
  rmKitG = (col * vec3(1.0, 0.86, 0.66) * 0.95 + vec3(1.0, 0.85, 0.6) * 0.9 * smoothstep(0.035, 0.022, h.y - p.y) * step(0.02, h.y - p.y)) * (1.0 - bar);
  return vec4(mix(col * 0.5, trim, bar), 0.9);
}
// Fridges: black frames, long handles, cold light on the goods.
vec4 rmShop2(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(vec3(0.05), 0.4);
  float cell = 2.0 * h.x / max(floor(2.0 * h.x / 0.72 + 0.5), 1.0), x = mod(p.x + h.x, cell) - cell * 0.5, hi = h.y - p.y, g = min(cell * 0.5 - abs(x) - 0.03, min(hi - 0.26, y - 0.14));
  vec3 col = goods;
  float glass = smoothstep(-soft, soft, g), tube = smoothstep(0.014, 0.004, abs(g - 0.016)) * step(abs(p.y), h.y - 0.3);
  rmKitG = (col * vec3(0.85, 0.97, 1.05) * 1.15 + vec3(0.8, 0.95, 1.0) * 0.55 * tube) * glass;
  vec3 sh = rmDeep(fract(hp * 3.0)) * 1.4, frame = hi < 0.22 ? sh : vec3(0.035);
  if (hi < 0.22) { float wave = smoothstep(soft, -soft, abs(hi - 0.11 - 0.03 * sin(p.x * 5.0)) - 0.02); frame = mix(sh, vec3(0.75), wave); rmKitG += frame * 0.5; }
  frame = mix(frame, vec3(0.5), rmKi(vec2(x - cell * 0.5 + 0.055, p.y), vec2(0.008, 0.28), soft));
  return vec4(mix(frame, col * 0.3, glass * (1.0 - rmKi(vec2(x - cell * 0.5 + 0.055, p.y), vec2(0.008, 0.28), soft))), 0.8);
}
// Crates of fruit and greens. The top shows round heads; the front shows slats and price cards.
vec4 rmShop3(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  vec2 cs = vec2(0.52, top ? 2.0 * h.y / max(floor(2.0 * h.y / 0.4 + 0.5), 1.0) : 1.0);
  float ci = floor((p.x + h.x) / cs.x), x = (fract((p.x + h.x) / cs.x) - 0.5) * cs.x;
  if (!top) {
    vec3 slat = vec3(0.5, 0.35, 0.18) * (0.8 + 0.3 * rmHash(vec2(ci, floor(y / 0.11)))) * mix(0.25, 1.0, smoothstep(0.01, 0.016, (0.5 - abs(fract(y / 0.11) - 0.5)) * 0.11)) * mix(0.4, 1.0, smoothstep(0.004, 0.01, cs.x * 0.5 - abs(x)));
    vec2 pc = vec2(x, h.y - p.y - 0.1);
    float card = rmKi(pc, vec2(0.085, 0.055), soft);
    slat = mix(slat, vec3(0.03, 0.035, 0.03) + 0.6 * fine * rmWords(pc + 1.0, 0.04, ci + s) * rmKi(pc, vec2(0.065, 0.035), soft), card * step(abs(n.y), 0.5) * (end ? 0.0 : 1.0));
    return vec4(slat, 0.05);
  }
  float row = floor(y / cs.y), hc = rmHash(vec2(ci + 3.0 * row, s + id * 7.0)), fs = hc < 0.14 ? 0.045 : hc < 0.8 ? 0.075 : 0.13, hk = floor(hc * 10.0);
  vec2 cp = vec2(x, (fract(y / cs.y) - 0.5) * cs.y), g = cp / fs;
  g.x += 0.5 * mod(floor(g.y), 2.0);
  vec2 cell = floor(g), b = fract(g) - 0.5 + 0.12 * (vec2(rmHash(cell), rmHash(cell + 9.0)) - 0.5);
  float r = length(b) * 1.9, dome = sqrt(max(1.0 - r * r, 0.0)), hb = rmHash(cell + ci * 5.0);
  vec3 col = hk < 1.0 ? vec3(0.4, 0.02, 0.05) : hk < 2.0 ? vec3(0.75, 0.3, 0.02) : hk < 3.0 ? vec3(0.5, 0.04, 0.03) : hk < 4.0 ? vec3(0.32, 0.46, 0.06) : hk < 5.0 ? vec3(0.78, 0.58, 0.05) : hk < 6.0 ? vec3(0.62, 0.07, 0.03) : hk < 7.0 ? vec3(0.4, 0.28, 0.14) : hk < 8.0 ? vec3(0.12, 0.03, 0.1) : vec3(0.12, 0.3, 0.05) * (0.6 + 0.9 * rmNoise(cp * 60.0));
  vec3 nn = normalize(vec3(b.x * 1.9, dome + 0.1, b.y * 1.9));
  col = mix(col, mix(col * (0.75 + 0.4 * hb) * (0.35 + 0.75 * dome) + 0.12 * pow(dome, 14.0), vec3(0.02), smoothstep(0.95, 1.1, r)), 1.0 - 0.8 * smoothstep(0.3, 0.9, rmPx / fs));
  float rim = min(cs.x * 0.5 - abs(cp.x), cs.y * 0.5 - abs(cp.y));
  return vec4(mix(vec3(0.5, 0.35, 0.18), col, smoothstep(0.014 - soft, 0.014 + soft, rim)), 0.35);
}
// A menu: lit panels with a picture on each, a chalk board, or white letters on black.
vec4 rmShop4(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(vec3(0.03), 0.1);
  float cell = 2.0 * h.x / max(floor(h.x / 0.45 + 0.5), 1.0), i = floor((p.x + h.x) / cell);
  vec2 o = vec2(mod(p.x + h.x, cell) - cell * 0.5, p.y);
  float in0 = rmKi(o, vec2(cell * 0.5 - 0.03, h.y - 0.03), soft), head = h.y - 0.16, words = rmWords(o + 4.0, 0.075, s + i * 3.0) * step(o.y, head - 0.08) * step(abs(o.x), cell * 0.5 - 0.1) * step(-h.y + 0.08, o.y), big = rmWords(o + 2.0, 0.13, s + i) * rmKi(o - vec2(0.0, head), vec2(cell * 0.3, 0.055), soft);
  // A gap runs between the names and the prices.
  words *= 1.0 - step(abs(o.x - cell * 0.22), 0.05);
  vec3 hue = rmDeep(fract(hp * 5.0 + 0.125 * i)) * 1.3;
  if (hp < 0.5) {
    vec3 bg = mod(i, 2.0) < 0.5 ? vec3(0.8, 0.74, 0.62) : hue;
    vec2 d0 = o - vec2(0.0, -h.y * 0.3);
    // A cup from above, a ring with icing, a loaf, or a round door.
    float dr = length(st > 1.5 && st < 2.5 ? d0 * vec2(0.8, 1.5) : d0), dh = fract(hp * 7.0 + i * 0.37), ring = abs(dr - 0.095) - 0.04;
    vec3 dc = st < 0.5 ? mix(vec3(0.75), dh < 0.5 ? vec3(0.2, 0.09, 0.03) : vec3(0.55, 0.36, 0.2), step(dr, 0.12)) : st < 1.5 ? mix(vec3(0.5, 0.27, 0.09), rmHue(dh) * 0.5 + 0.1, smoothstep(0.02, -0.02, ring))
      : st < 2.5 ? mix(vec3(0.55, 0.29, 0.1), vec3(0.76, 0.6, 0.38), step(0.72, fract((d0.x + d0.y * 0.4) / 0.07))) : mix(vec3(0.55), vec3(0.12, 0.35, 0.5) * (0.7 + 0.6 * dh), step(dr, 0.11));
    vec4 dish = vec4(dc, smoothstep(soft, -soft, dr - 0.16) * (st > 0.5 && st < 1.5 ? smoothstep(-soft, soft, dr - 0.04) : 1.0));
    vec3 col = mix(bg, bg.x > 0.7 ? hue : vec3(0.85), max(big, words * step(h.y * 0.1, o.y)));
    col = mix(col, dish.rgb * 1.3, dish.a);
    rmKitG = col * in0 * 0.85;
    return vec4(col * 0.2, 0.3);
  }
  vec3 col = hp < 0.8 ? vec3(0.035, 0.045, 0.04) + 0.03 * rmNoise(p * 5.0) : vec3(0.015);
  vec3 ink = hp < 0.8 ? mix(vec3(0.6), rmHue(rmHash(vec2(floor(p.y / 0.075), i))) * 0.6 + 0.15, 0.4) : vec3(0.72);
  col = mix(col, ink, max(words, big) * mix(0.55, 1.0, fine));
  return vec4(mix(hp < 0.8 ? wood : vec3(0.1), col, in0), 0.05);
}
// A counter or a desk: its front takes one of six finishes; its top is stone or wood.
vec4 rmShop5(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  vec3 col = stone;
  if (top) return vec4(hp < 0.4 ? wood * 1.1 : col, 0.8);
  if (h.y - p.y < 0.04) return vec4(hp < 0.4 ? wood : col, 0.5);
  float g = 0.15;
  if (hf < 0.2) col = wood * mix(0.25, 1.0, smoothstep(0.1, 0.22, fract(p.x / 0.05)));
  else if (hf < 0.42) {
    // Small glazed tiles, each a little different.
    vec2 t = vec2(p.x / 0.065, y / 0.2), tf = (0.5 - abs(fract(t) - 0.5)) * vec2(0.065, 0.2);
    col = mix(vec3(0.5), rmDeep(fract(ht * 3.0)) * (1.0 + 0.7 * rmHash(floor(t) + s)), smoothstep(0.001, 0.003 + soft, min(tf.x, tf.y))); g = 0.9;
  } else if (hf < 0.62) { float u = fract(p.x / 0.07) * 2.0 - 1.0; col = rmCloth(ht, false) * 1.2 * (0.35 + 0.75 * sqrt(max(1.0 - u * u, 0.0))); }
  else if (hf < 0.78) {
    // Terrazzo: chips of stone in a pale ground.
    vec2 t = p / 0.03, i = floor(t), o = fract(t) - 0.5 + 0.5 * (vec2(rmHash(i), rmHash(i + 5.0)) - 0.5);
    float hc = rmHash(i + 11.0);
    col = mix(vec3(0.66, 0.63, 0.57), hc < 0.3 ? vec3(0.2, 0.2, 0.2) : hc < 0.6 ? vec3(0.5, 0.25, 0.17) : vec3(0.3, 0.38, 0.33), step(length(o * vec2(1.0, 1.4)), 0.15 + 0.2 * fract(hc * 7.0)) * fine); g = 0.5;
  } else g = 0.7;
  // Some have a strip of light under the top.
  if (ht < 0.45) rmKitG = vec3(1.0, 0.7, 0.4) * 0.8 * exp(-(h.y - p.y - 0.04) * 9.0) * (0.3 + col);
  return vec4(col * (y < 0.08 ? 0.15 : 1.0), g);
}
// An espresso machine: a steel body, two handles, dials, cups on top.
vec4 rmShop6(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  vec3 body = hp < 0.4 ? rmKitSteel(p) * 1.4 : hp < 0.7 ? rmDeep(ht) * 1.3 : vec3(0.7, 0.67, 0.6);
  if (top || end) return vec4(body * 0.8, 0.8);
  float u = p.y / h.y;
  vec3 col = u > 0.45 ? vec3(0.09) : body;
  if (u > 0.45) {
    // Cups stand upside down in a rail.
    vec2 cc = vec2(mod(p.x + h.x, 0.09) - 0.045, p.y - h.y * 0.47);
    col = mix(col, vec3(0.74, 0.72, 0.67) * (0.7 + 6.0 * cc.x), rmIb(cc, vec2(-0.036 + 0.15 * cc.y, 0.0), vec2(0.036 - 0.15 * cc.y, 0.075), soft));
  } else if (u < -0.15) {
    col = vec3(0.05) + 0.08 * step(0.8, fract(p.x / 0.03)) * step(u, -0.8);
    vec2 g = vec2(abs(p.x) - h.x * 0.45, p.y + h.y * 0.2);
    col = mix(col, vec3(0.55), max(rmIb(g, vec2(-0.05, -0.05), vec2(0.05, 0.04), soft), rmIb(g, vec2(-0.012, -0.09), vec2(0.012, -0.05), soft)));
    col = mix(col, vec3(0.02), rmIb(g, vec2(-0.016, -0.045), vec2(0.016, -0.005), soft));
    col = mix(col, vec3(0.74), rmIb(g, vec2(-0.03, -0.2), vec2(0.03, -0.15), soft));
  } else {
    float dial = min(length(p - vec2(0.0, h.y * 0.15)), length(vec2(abs(p.x) - h.x * 0.75, p.y - h.y * 0.15)));
    col = mix(col, vec3(0.7), smoothstep(soft, -soft, dial - 0.03)); col = mix(col, vec3(0.04), smoothstep(soft, -soft, abs(dial - 0.03) - 0.005));
    rmKitG = vec3(1.0, 0.4, 0.1) * smoothstep(soft, -soft, length(vec2(abs(p.x) - h.x * 0.3, p.y - h.y * 0.15)) - 0.008) * 2.0;
  }
  return vec4(col, 0.7);
}
// A table or a bin: goods lie flat on top.
vec4 rmShop7(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (!top) {
    if (st > 9.5) return vec4(wood * (y > h.y * 2.0 - 0.28 ? 1.0 : 0.35) * mix(0.4, 1.0, smoothstep(0.004, 0.009, abs(fract((p.x + h.x) / 0.8 + 0.5) - 0.5) * 0.8)), 0.15);
    return vec4(wood * 0.8, 0.2);
  }
  if (st > 9.5) {
    // Sleeves stand on edge in bins; tall cards part them.
    float bx = abs(fract((p.x + h.x) / 0.4 + 0.5) - 0.5) * 0.4, i = floor((p.x + h.x) / 0.4), z = p.y + 0.02 * rmNoise(vec2(p.x * 9.0, i)), j = floor(z / 0.011), hj = rmHash(vec2(j, i + s));
    if (e.z > e.x) { bx = abs(fract((p.x + h.x) / 0.8 + 0.5) - 0.5) * 0.8; j = floor(p.x / 0.011); i = step(0.0, p.y); hj = rmHash(vec2(j, i + s)); bx = min(bx, abs(p.y)); }
    vec3 col = mix(rmPack(hj) * 0.8, vec3(0.75), step(0.955, hj));
    col = mix(mix(col, vec3(0.28, 0.25, 0.22), 0.7 * smoothstep(0.006, 0.02, rmPx)), wood, smoothstep(0.016 + soft, 0.016 - soft, min(bx, edge)));
    return vec4(col, 0.1);
  }
  vec2 cs = st > 6.5 ? vec2(0.2, 0.27) : st > 5.5 ? vec2(0.32, 0.4) : vec2(0.26, 0.2), g = (p + h) / cs, i = floor(g), o = (fract(g) - 0.5) * cs;
  float hc = rmHash(i + s + id * 3.0);
  vec3 col = wood;
  if (st > 6.5) {
    // Covers: a title over a plain shape.
    vec3 a = rmPack(fract(hc * 7.0));
    a = mix(a, rmPack(fract(hc * 5.0 + 0.4)), step(length(o - vec2(0.0, 0.02)), 0.045)); a = mix(a, vec3(0.78), rmKi(o - vec2(0.0, -0.075), vec2(0.05, 0.01), soft));
    col = mix(col, a, rmKi(o, vec2(0.078, 0.112), soft) * step(0.06, hc));
  } else if (st > 5.5) {
    vec3 a = rmCloth(fract(hc * 7.0), false) * 1.25;
    a *= mix(1.0, 0.65, smoothstep(0.006, 0.0, abs(abs(o.x) - 0.06 - 0.1 * max(o.y, 0.0)) - 0.001)); a = mix(a, a * 0.5, smoothstep(soft, -soft, length(o - vec2(0.0, -0.13)) - 0.035));
    col = mix(col, a, rmKi(o, vec2(0.13, 0.16), soft) * step(0.12, hc));
  } else col = mix(col, vec3(0.6, 0.34, 0.12) * (0.7 + 0.5 * smoothstep(1.0, 0.0, length(o / vec2(0.1, 0.07)))), rmIe(o, vec2(0.0), vec2(0.1, 0.07), soft) * step(0.1, hc));
  return vec4(col, 0.15);
}
// A neon sign on a dark board.
vec4 rmShop8(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  vec2 u = rmNeonPic(p / h.y * 1.12, st) * h.y / 1.12;
  float buzz = step(0.02, rmHash(vec2(floor(uRoomT * 8.0), s))), w = max(0.008, rmPx * 0.8);
  vec3 a = rmAccent(rmPick(s, 154.0)), b = mix(vec3(1.0, 0.75, 0.45), rmAccent(rmPick(s, 155.0)), 0.5);
  rmKitG = (top || end) ? vec3(0.0) : a * (3.0 * smoothstep(w, w * 0.3, u.x) + 0.4 * exp(-u.x * 22.0)) * buzz + b * (3.0 * smoothstep(w, w * 0.3, u.y) + 0.4 * exp(-u.y * 22.0));
  return vec4(vec3(0.02), 0.3);
}
// A lift: a stone frame, two leaves, a lit arrow over them. The leaves open now and then.
vec4 rmShop9(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(stone, 0.5);
  float w = 0.5, high = 2.15, t = uRoomT * 0.13 + id * 6.2832, open = w * smoothstep(0.72, 0.86, sin(t)), x = abs(p.x);
  vec3 col = stone, metal = hp < 0.55 ? vec3(0.42, 0.43, 0.45) : hp < 0.85 ? vec3(0.5, 0.34, 0.12) : vec3(0.08, 0.07, 0.065);
  float brush = 0.8 + 0.25 * smoothstep(0.0, 1.0, abs(fract(p.x * 1.1 + 0.2) * 2.0 - 1.0)) + 0.08 * fine * rmNoise(vec2(p.x * 420.0, y * 3.0)), g = 0.5;
  if (x < w + 0.06 && y < high + 0.06) { col = metal * 0.55; g = 0.9; }
  if (x < w && y < high) {
    if (x < open) {
      // The car: three walls, a rail, a lit ceiling.
      float tz = 1.35 / max(v.z, 0.1), tx = ((v.x > 0.0 ? 0.75 : -0.75) - p.x) / (abs(v.x) < 1e-3 ? 1e-3 : v.x), ty = ((v.y > 0.0 ? 2.25 : 0.0) - y) / (abs(v.y) < 1e-3 ? 1e-3 : v.y), tc = min(tz, min(tx, ty));
      vec3 hq = vec3(p.x, y, 0.0) + v * tc;
      vec3 in1 = tc == ty ? (v.y > 0.0 ? vec3(2.2, 1.9, 1.5) : vec3(0.16, 0.14, 0.12)) : mix(vec3(0.5, 0.36, 0.2), vec3(0.62, 0.6, 0.56), step(1.0, hq.y)) * (tc == tz ? 1.0 : 0.7);
      in1 = mix(in1, vec3(0.8), step(abs(hq.y - 0.95), 0.02) * step(tc, min(tz, tx) + 1e-4) * step(tc, ty - 1e-4));
      rmKitG = in1 * vec3(1.0, 0.88, 0.7) * 0.8; col = vec3(0.0);
    } else { col = metal * brush * mix(0.2, 1.0, smoothstep(0.0, 0.006 + soft, x - open)); g = 1.0; }
  }
  // The lit arrow: it points the way the car goes.
  vec2 ar = vec2(p.x, (y - high - 0.2) * (fract(id * 7.0) < 0.5 ? 1.0 : -1.0));
  col = mix(col, vec3(0.02), rmKi(vec2(p.x, y - high - 0.2), vec2(0.13, 0.055), soft));
  rmKitG += vec3(1.0, 0.45, 0.12) * 2.2 * smoothstep(soft, -soft, max(abs(ar.x) - 0.03 + ar.y * 0.8, abs(ar.y) - 0.03));
  vec2 bt = vec2(p.x - w - 0.16, y - 1.1);
  col = mix(col, metal, rmKi(bt, vec2(0.04, 0.09), soft));
  rmKitG += vec3(1.0, 0.8, 0.5) * 1.6 * smoothstep(soft, -soft, abs(length(bt) - 0.018) - 0.004);
  return vec4(col, g);
}
// Post boxes: rows of small doors over larger ones for parcels.
vec4 rmShop10(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  vec3 metal = hp < 0.4 ? vec3(0.45, 0.31, 0.12) : hp < 0.75 ? vec3(0.42, 0.43, 0.45) : vec3(0.05);
  if (top || end) return vec4(metal * 0.6, 0.5);
  bool big = y < h.y * 0.75;
  vec2 cs = big ? vec2(0.45, h.y * 0.375) : vec2(0.3, 0.135), o = vec2(p.x + h.x, big ? y : y - h.y * 0.75), g = o / cs, r = (fract(g) - 0.5) * cs;
  vec3 col = metal * (0.85 + 0.2 * rmHash(floor(g) + s)) * (0.85 + 0.2 * smoothstep(-0.5, 0.5, r.y / cs.y));
  col *= mix(0.2, 1.0, smoothstep(0.003, 0.006 + soft, min(cs.x * 0.5 - abs(r.x), cs.y * 0.5 - abs(r.y))));
  col = mix(col, vec3(0.7), smoothstep(soft, -soft, length(r - vec2(cs.x * 0.36, 0.0)) - 0.009));
  col = mix(col, hp < 0.75 ? vec3(0.05) : vec3(0.6), 0.8 * fine * rmWords(r + 1.0, 0.03, floor(g.x)) * rmKi(r + vec2(cs.x * 0.2, 0.0), vec2(0.03, 0.015), soft));
  return vec4(col, 0.7);
}
// A lobby's great wall: marble, slats with light behind, moss, ribbed stone, or water.
vec4 rmShop11(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  float kind = st > 4.5 ? 4.0 : floor(rmPick(s, 156.0) * 4.0);
  if (kind < 0.5) return vec4(stone * mix(0.7, 1.0, smoothstep(0.0, 0.004 + soft, abs(fract(p.x / 1.2) - 0.5) * 1.2)), 0.8);
  if (kind < 1.5) {
    float u = p.x / 0.09, gap = rmBars(u, 0.3, rmPx / 0.09);
    rmKitG = vec3(1.0, 0.62, 0.3) * 0.5 * gap * (0.4 + 0.6 * smoothstep(-h.y, h.y, p.y));
    return vec4(mix(wood, vec3(0.04), gap), 0.1);
  }
  if (kind < 2.5) {
    float a = rmNoise(p * 2.3 + s), b = rmNoise(p * 9.0 + s), c1 = rmNoise(p * 44.0);
    vec3 moss = mix(vec3(0.03, 0.1, 0.03), vec3(0.2, 0.32, 0.06), a * 0.6 + b * 0.4) * (0.45 + 0.9 * c1) * (0.7 + 0.5 * b);
    return vec4(mix(moss, vec3(0.3, 0.36, 0.2), 0.5 * step(0.8, b) * c1), 0.0);
  }
  if (kind < 3.5) { float u = fract(p.x / 0.16) * 2.0 - 1.0; return vec4(mix(vec3(0.58, 0.52, 0.43), vec3(0.3, 0.29, 0.28), step(0.6, ht)) * (0.45 + 0.6 * sqrt(max(1.0 - u * u, 0.0))) * (0.93 + 0.1 * rmNoise(p * 30.0)), 0.1); }
  // Water runs down dark stone; light from the foot catches it.
  float run = rmNoise(vec2(p.x * 26.0, p.y * 2.2 + uRoomT * 1.7)) * 0.6 + rmNoise(vec2(p.x * 70.0, p.y * 6.0 + uRoomT * 2.6)) * 0.4;
  rmKitG = vec3(0.35, 0.6, 0.7) * (0.06 + 0.8 * pow(run, 3.0)) * (0.35 + 0.65 * smoothstep(h.y, -h.y, p.y));
  return vec4(vec3(0.04, 0.05, 0.055), 1.2);
}
// A curtain on a rail: deep folds.
vec4 rmShop12(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  float u = p.x * 26.0 + 1.2 * rmNoise(vec2(p.x * 4.0, p.y)) * 3.0;
  return vec4(rmCloth(ht, false) * (0.45 + 0.7 * (0.5 + 0.5 * sin(u))), 0.0);
}
vec4 rmShop13(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (st > 0.5) {
    // A record player: a record that turns, its label, its arm.
    if (!top) return vec4(wood, 0.3);
    vec2 d0 = p + vec2(0.05, 0.0);
    float r = length(d0), an = atan(d0.y, d0.x) - uRoomT * 3.5, disc = smoothstep(soft, -soft, r - 0.15);
    vec3 col = mix(wood, vec3(0.02) + 0.05 * pow(abs(cos(an + uRoomT * 3.5)), 12.0), disc);
    col = mix(col, mix(rmHue(hp) * 0.6, vec3(0.7), step(0.0, sin(an))), smoothstep(soft, -soft, r - 0.05));
    return vec4(mix(col, vec3(0.55), smoothstep(soft, -soft, rmSeg(p, vec2(h.x - 0.05, -h.y + 0.05), vec2(0.06, 0.03)) - 0.006)), 0.6);
  }
  // Piano keys: twelve to an octave, five of them black.
  if (!top && !(abs(n.z) > 0.5 ? e.x > e.z : e.z > e.x)) return vec4(vec3(0.02), 0.6);
  float kw = 0.0236, i = floor((p.x + h.x) / kw), oc = mod(i, 7.0), x = (fract((p.x + h.x) / kw) - 0.5) * kw;
  vec3 col = vec3(0.74, 0.72, 0.67) * mix(1.0, 0.35, fine * smoothstep(0.0012, 0.0, kw * 0.5 - abs(x)));
  float kb = floor((p.x + h.x) / kw + 0.5), bo = mod(kb, 7.0), bx = abs((p.x + h.x) / kw - kb) * kw;
  // The player sits at the glass side or at +x.
  float back0 = (n.y > 0.5 ? p.y : 0.0) + h.y;
  if (top && bo != 0.0 && bo != 3.0 && back0 < h.y * 1.25) col = mix(vec3(0.015), col, smoothstep(0.0065 - soft, 0.0065 + soft, bx));
  return vec4(col, 0.7);
}
// A framed picture, or a canvas on an easel.
vec4 rmShop14(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(st > 0.5 ? vec3(0.6, 0.56, 0.48) : trim, 0.2);
  float rim = st > 0.5 ? 0.0 : 0.03;
  return vec4(mix(trim, rmArt(floor(rmHash(vec2(id, s + 4.0)) * ${ART_N}.0), p, h - rim), smoothstep(rim - soft, rim + soft, edge + 0.001)), 0.2);
}
// A barber's pole: three stripes climb a lit tube between two steel caps.
vec4 rmShop15(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || abs(p.y) > h.y - 0.14) return vec4(vec3(0.55) * (0.5 + 0.6 * (1.0 - abs(p.x) / h.x)), 1.2);
  float u = clamp(p.x / h.x, -1.0, 1.0), b = fract((p.y + 0.18 * asin(u) + uRoomT * 0.06) / 0.36);
  vec3 col = b < 0.2 ? vec3(0.75, 0.03, 0.04) : b > 0.5 && b < 0.7 ? vec3(0.05, 0.12, 0.6) : vec3(0.85);
  col *= 0.35 + 0.65 * sqrt(max(1.0 - u * u, 0.0));
  rmKitG = col * 0.8;
  return vec4(col * 0.4, 0.9);
}
// Washing machines: a round door, clothes that tumble behind it, a panel of lights.
vec4 rmShop16(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(vec3(0.5), 0.5);
  float rows = max(floor(h.y * 2.0 / 0.98 + 0.5), 1.0), rh = 2.0 * h.y / rows, cw = 2.0 * h.x / max(floor(2.0 * h.x / 0.72 + 0.5), 1.0);
  vec2 i = floor(vec2((p.x + h.x) / cw, y / rh)), o = vec2(mod(p.x + h.x, cw) - cw * 0.5, mod(y, rh) - rh * 0.45);
  float hm = rmHash(i + s), r = length(o), run = step(0.4, hm), an = atan(o.y, o.x);
  vec3 body = hp < 0.5 ? vec3(0.68, 0.68, 0.66) : hp < 0.75 ? rmKitSteel(o) * 1.3 : rmDeep(ht) * 1.6;
  body *= mix(0.3, 1.0, smoothstep(0.004, 0.01 + soft, min(cw * 0.5 - abs(o.x), min(mod(y, rh), rh - mod(y, rh)))));
  vec2 pn = o - vec2(0.0, rh * 0.43);
  body = mix(body, vec3(0.05), rmKi(pn, vec2(cw * 0.42, 0.055), soft));
  rmKitG = run * vec3(0.3, 0.9, 1.0) * rmKi(pn - vec2(cw * 0.2, 0.0), vec2(0.07, 0.025), soft) * step(0.4, fract(pn.x * 42.0)) + vec3(1.0, 0.5, 0.1) * 1.5 * smoothstep(soft, -soft, length(pn + vec2(cw * 0.3, 0.0)) - 0.012) * run;
  body = mix(body, vec3(0.5, 0.51, 0.53) * (0.65 + 0.5 * abs(sin(an * 1.0 + 0.6))), smoothstep(soft, -soft, r - 0.25));
  if (r < 0.195) {
    // The wash turns one way, then the other, and falls from the top.
    vec2 dq = o + v.xy / max(v.z, 0.2) * 0.1;
    float a = run * 2.4 * uRoomT * (hm < 0.7 ? 1.0 : -1.0), lift = 0.03 * run * sin(uRoomT * 2.1 + hm * 20.0);
    vec2 tq = vec2(cos(a) * dq.x - sin(a) * dq.y, sin(a) * dq.x + cos(a) * dq.y);
    float cl = rmNoise(tq * 13.0 + hm * 50.0), pile = run > 0.5 ? step(0.34, rmNoise(tq * 9.0 + 7.0 + hm * 9.0) + 0.15 * (0.1 - dq.y - lift) * 10.0) : step(dq.y, -0.06 + 0.04 * cl) * step(0.6, fract(hm * 9.0));
    vec3 in0 = mix(vec3(0.16, 0.18, 0.2) * (0.6 + 0.6 * step(0.4, rmNoise(tq * 50.0))), rmCloth(fract(floor(cl * 6.0) * 0.37 + hm), false) * (0.6 + 0.8 * cl), pile);
    rmKitG = in0 * vec3(0.8, 0.95, 1.0) * mix(0.35, 0.9, run) + 0.12 * smoothstep(0.03, 0.0, abs(o.x + o.y * 0.4 + 0.09)) * step(0.0, o.y);
    return vec4(in0 * 0.3, 1.2);
  }
  return vec4(body, 0.5);
}
// A mirror in a frame of light.
vec4 rmShop17(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own, vec3 wood, vec3 trim, vec3 stone, vec3 goods) {
  bool top = abs(n.y) > 0.5, end = !top && (abs(n.z) > 0.5 ? e.x < e.z * 0.5 : e.z < e.x * 0.5);
  float st = own.x, id = own.y, s = own.z, hf = own.w, y = p.y + h.y, hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), soft = max(rmPx, 0.0008), fine = 1.0 - smoothstep(0.003, 0.012, rmPx), edge = min(h.x - abs(p.x), h.y - abs(p.y));
  if (top || end) return vec4(trim, 0.4);
  float rr = h.x * 0.35, sd = length(max(abs(p) - h + rr, 0.0)) - rr, glow = smoothstep(0.02 + soft, 0.02 - soft, abs(sd + 0.045));
  vec3 glass = mix(vec3(0.16, 0.17, 0.19), vec3(0.5, 0.48, 0.44), smoothstep(-1.0, 1.0, (p.y + 0.5 * p.x) / h.y)) * (1.0 + 0.2 * step(abs(p.x + p.y * 0.45 - 0.1), 0.05));
  rmKitG = vec3(1.0, 0.85, 0.62) * (1.9 * glow + 0.25 * exp(-abs(sd + 0.045) * 12.0));
  return vec4(sd > 0.0 ? vec3(0.2) : glass, 0.8);
}
// Cases of beer in a stack: printed card, a hand hole, a band of colour.
vec4 rmShop18(vec3 n, vec3 e, vec2 p, vec2 h, vec3 v, vec4 own) {
  vec2 cs = abs(n.y) > 0.5 ? vec2(0.42, 0.28) : vec2(0.42, 0.25), g = (p + h) / cs, i = floor(g), o = (fract(g) - 0.5) * cs;
  float soft = max(rmPx, 0.0008), hc = fract(rmHash(vec2(floor(i.x / 2.0), own.y)) + 0.0), gap = min(cs.x * 0.5 - abs(o.x), cs.y * 0.5 - abs(o.y));
  vec3 base = hc < 0.35 ? vec3(0.42, 0.28, 0.16) : rmPack(fract(hc * 5.0)), ink = rmPack(fract(hc * 9.0 + 0.3)) * 1.1;
  vec3 col = mix(base, ink, rmKi(o + vec2(0.0, 0.055), vec2(0.21, 0.028), soft));
  col = mix(col, vec3(0.75), max(rmKi(o + vec2(0.0, 0.055), vec2(0.09, 0.011), soft), rmIe(o, vec2(-0.12, 0.035), vec2(0.036), soft)));
  if (abs(n.y) < 0.5) col = mix(col, vec3(0.02), rmKi(o - vec2(0.03, 0.075), vec2(0.045, 0.012), soft));
  return vec4(col * (0.85 + 0.2 * rmHash(i + own.z)) * mix(0.2, 1.0, smoothstep(0.002, 0.005 + soft, gap)), 0.1);
}
// Paints shop and lobby pieces. Its own light goes to rmKitG; the gloss is in a.
// The costly parts have one call each: every call is compiled in full.
vec4 rmShopKit(vec3 q, vec3 n, vec3 c, vec3 e, float m, float s) {
  rmKitG = vec3(0.0);
  float fm = fract(m) * 20.0, k = floor(fm + 0.01), st = floor((fm - k) * 25.0 + 0.5);
  vec3 f = q - c, ax = vec3(n.z, 0.0, -n.x), v = vec3(dot(rmV, ax), rmV.y, -dot(rmV, n));
  bool top = abs(n.y) > 0.5;
  vec2 p = top ? (e.x > e.z ? f.xz : vec2(f.z, f.x)) : vec2(dot(f, ax), f.y), h = top ? (e.x > e.z ? e.xz : e.zx) : vec2(abs(n.z) > 0.5 ? e.x : e.z, e.y);
  float dep = abs(n.z) > 0.5 ? e.z * 2.0 : e.x * 2.0, id = rmHash(floor(c.xz * 5.3 + 0.5) + s), hp = rmPick(s, 151.0), ht = rmPick(s, 152.0), hf = rmPick(s, 153.0);
  // Slats on a counter or a wall each have their own grain.
  float slat = k > 4.5 && k < 5.5 && !top && hf < 0.2 ? 0.05 : k > 10.5 && k < 11.5 ? 0.09 : 0.0;
  vec3 wood = rmTimber(ht * (slat > 0.0 ? 0.69 : 0.95), slat > 0.0 ? vec2(p.y, floor(p.x / slat) * 0.4) : p.yx, s), trim = hp < 0.5 ? vec3(0.03) : hp < 0.75 ? vec3(0.5, 0.34, 0.12) : vec3(0.42, 0.43, 0.45);
  vec3 stone = vec3(0.0), goods = vec3(0.0);
  if (k > 4.5 && k < 11.5) stone = rmMarble(k < 5.5 ? p * 1.6 + id * 5.0 : k < 9.5 ? p + id * 7.0 : p, k > 5.5 && k < 9.5 ? fract(hp + 0.4) : ht);
  if (k < 2.5 && !top) {
    // A case has a base; a fridge has a head and a foot.
    float low = k > 0.5 && k < 1.5 ? h.y * 0.31 : 0.0;
    goods = rmShelved(p + vec2(0.0, k > 1.5 ? 0.06 : -low), vec2(h.x, h.y - low - (k > 1.5 ? 0.2 : 0.0)), v, k < 0.5 ? dep : min(dep, 0.52), st, s + id * 9.0, k < 0.5 ? wood : vec3(0.6, 0.63, 0.63));
  }
  vec4 own = vec4(st, id, s, hf), o;
  if (k < 0.5) o = rmShop0(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 1.5) o = rmShop1(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 2.5) o = rmShop2(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 3.5) o = rmShop3(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 4.5) o = rmShop4(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 5.5) o = rmShop5(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 6.5) o = rmShop6(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 7.5) o = rmShop7(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 8.5) o = rmShop8(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 9.5) o = rmShop9(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 10.5) o = rmShop10(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 11.5) o = rmShop11(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 12.5) o = rmShop12(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 13.5) o = rmShop13(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 14.5) o = rmShop14(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 15.5) o = rmShop15(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 16.5) o = rmShop16(n, e, p, h, v, own, wood, trim, stone, goods);
  else if (k < 17.5) o = rmShop17(n, e, p, h, v, own, wood, trim, stone, goods);
  else o = rmShop18(n, e, p, h, v, own);
  return o;
}
// A shop's floor: stone tiles, boards, a chequer, terrazzo or marble slabs.
vec3 rmShopFloor(vec2 q, float s) {
  bool hall = rmUse > 5.5;
  float k = hall ? 4.0 : floor(rmPick(s, 157.0) * 4.0), h = rmPick(s, 158.0), fine = 1.0 - smoothstep(0.004, 0.02, rmPx), w = max(rmPx, 0.003);
  if (k < 1.0) { vec2 t = q / vec2(1.6, 0.14); t.x += 0.37 * floor(t.y); return rmTimber(h * 0.69, q * 0.5 + floor(t.y) * 0.31, s) * (0.8 + 0.3 * rmHash(floor(t))) * mix(0.5, 1.0, smoothstep(0.0, 0.05, abs(fract(t.y + 0.5) - 0.5))); }
  if (k < 2.0) { vec2 t = floor(q / 0.4); vec3 a = h < 0.5 ? vec3(0.07) : rmDeep(fract(h * 3.0)); return mix(a, vec3(0.62, 0.6, 0.55), mod(t.x + t.y, 2.0)) * (0.92 + 0.12 * rmHash(t)); }
  if (k < 3.0) { vec2 t = q / 0.05, i = floor(t); float hc = rmHash(i + 11.0); return mix(vec3(0.56, 0.53, 0.48), hc < 0.35 ? vec3(0.18) : hc < 0.6 ? vec3(0.48, 0.25, 0.17) : vec3(0.3, 0.37, 0.33), fine * step(length(fract(t) - 0.5 + 0.4 * (rmHash(i) - 0.5)), 0.15 + 0.25 * fract(hc * 7.0))); }
  if (k < 4.0) { vec2 tl = abs(fract(q / 0.8) - 0.5); return vec3(0.5, 0.48, 0.45) * (0.85 + 0.15 * rmHash(floor(q / 0.8))) * (max(tl.x, tl.y) > 0.49 ? 0.6 : 1.0); }
  // Lobby slabs: pale marble with a dark line along the walls.
  vec2 t = q / 1.2, i = floor(t), tl = abs(fract(t) - 0.5);
  float e = min(min(q.x - rmX0, rmX1 - q.x), min(q.y - rmZ0, -q.y));
  vec3 a = rmMarble(q + i * 3.7, h < 0.7 ? 0.1 : 0.8), b = vec3(0.05) + 0.1 * a;
  return mix(a, b, smoothstep(w, -w, abs(e - 0.75) - 0.12)) * (max(tl.x, tl.y) > 0.5 - w * 0.8 ? 0.7 : 1.0);
}`;

/** GLSL: goes before `rmPlace`. @param {number} list The row of `tSets` that holds the places. */
export const shopSetGlsl = list => /* glsl */`
// The kind of street room, in the order of SHOPS.
// Three kinds of shop have no sign outside, so each of them stands for several.
float rmShopOf() {
  float h = rmPick(rmSeed, 150.0);
  if (rmUse > 5.5) return 11.0;
  if (rmShop < 0.5) return h < 0.27 ? 0.0 : h < 0.55 ? 12.0 : h < 0.78 ? 5.0 : 6.0;
  if (rmShop < 1.5 || rmShop > 3.5) return rmShop;
  if (rmShop < 2.5) return h < 0.4 ? 2.0 : h < 0.7 ? 7.0 : 8.0;
  return h < 0.4 ? 3.0 : h < 0.7 ? 9.0 : 10.0;
}
// The set at place q of a street room: its middle, a mirror, its row.
vec4 rmShopSet(int q) {
  if (q >= ${PLACES}) return RM_NONE;
  int at = int(rmShopOf()) * ${PLACES} + q;
  float code = texelFetch(tSets, ivec2(at / 4, ${list}), 0)[at % 4], n = mod(code, 8.0);
  if (n < 0.5) return RM_NONE;
  float pick = floor(rmPick(rmSeed, 160.0 + float(q)) * n), flip = rmPick(rmSeed, 159.0) < 0.5 ? -1.0 : 1.0;
  // Place 3 is the wall across from place 2.
  return vec4((rmX0 + rmX1) * 0.5, q == 3 ? -flip : flip, 0.0, floor(code / 8.0) + pick);
}`;
