// @ts-check
// Splits the room shader into one program for each use of a room.
// The whole shader takes minutes to compile; each part compiles on its own thread.

/** @typedef {'living' | 'bedroom' | 'street' | 'office' | 'home'} RoomUse `home` holds living rooms and bedrooms, for the contact sheet. */

// The values `rmUse` takes: 0 a shop, 1 living, 2 bed, 3 kitchen, 4 dining, 5 study, 6 the lobby, 7 an office.
const VALUES = /** @type {Record<RoomUse, number[]>} */ ({ living: [1, 3, 4], bedroom: [2, 5], home: [1, 2, 3, 4, 5], street: [0, 6], office: [7] });

const SHOPS = (/** @type {number[]} */ ...keep) => Array.from({ length: 19 }, (_, i) => i).filter(i => !keep.includes(i)).map(i => `rmShop${i}`);
// The fixtures of `lamps.js` hang in homes only.
const LAMPS = ['rmLampSet', 'rmLampRead', 'rmLampLit'];
const HOME = ['rmOfficeCeil', 'rmOffice', 'rmShopFloor', 'rmShopSet', 'rmShopOf'];
/** The painters each use never calls. `tests/sonder-uses.test.mjs` checks them against the sets. */
export const UNSEEN = /** @type {Record<RoomUse, string[]>} */ ({
  // A home takes three shop pieces: shelves, plinths and frames.
  living: [...HOME, 'rmOfficeKit', ...SHOPS(0, 13), 'rmBedKit'],
  bedroom: [...HOME, 'rmOfficeKit', ...SHOPS(0, 13, 14), 'rmKitchen'],
  // The sheet shows one office desk at a time in a home.
  home: [...HOME, ...SHOPS(0, 13, 14)],
  street: [...LAMPS, 'rmKitchen', 'rmDrawers', 'rmOfficeKit', 'rmOfficeCeil', 'rmOffice', 'rmBehind', 'rmHallWall', 'rmDoor', 'rmHang', 'rmPendant', 'rmStrip', 'rmFairy', 'rmNeon', 'rmRug'],
  office: [...LAMPS, 'rmKitchen', 'rmDrawers', 'rmMirror', 'rmPlants', 'rmGadget', 'rmBedKit', 'rmShopKit', 'rmShelved', 'rmShopFloor', 'rmShopSet', 'rmShopOf', 'rmCeiling', 'rmFeature',
    'rmBehind', 'rmHallWall', 'rmDoor', 'rmHang', 'rmPendant', 'rmStrip', 'rmFairy', 'rmNeon', 'rmTrack', 'rmDish', 'rmRug', ...SHOPS()],
});

/** The goods on a home's shelves: the styles `rmWare` keeps there. */
export const HOME_WARES = [1, 8, 10, 12];

/** The program for a window, from the depth, use and sill in its plan. @param {number} z @returns {RoomUse} */
export function useAt(z) {
  const use = z > 0 ? Math.floor(z % 256 / 32) : 0;
  return use === 7 ? 'office' : use === 2 || use === 5 ? 'bedroom' : use > 0 && use < 6 ? 'living' : 'street';
}

/**
 * Empties functions that never run. One that paints a wall gives the wall back.
 * @param {string} src @param {string[]} names
 */
export function cutFunctions(src, names) {
  for (const name of names) {
    const head = new RegExp(`^(\\w+) ${name}\\(([^)]*)\\) \\{`, 'm').exec(src);
    if (!head) throw new Error(`The room shader has no ${name}`);
    let i = head.index + head[0].length;
    for (let deep = 1; deep > 0; i++) deep += src[i] === '{' ? 1 : src[i] === '}' ? -1 : 0;
    const outs = [...head[2].matchAll(/(?:^|, )out (\w+) (\w+)/g)].map(m => `${m[2]} = ${m[1]}(0.0);`).join(' ');
    const back = head[1] === 'void' ? '' : `return ${/\bvec3 wall$/.test(head[2]) ? 'wall' : `${head[1]}(0.0)`};`;
    src = `${src.slice(0, head.index)}${head[0]} ${outs} ${back} }${src.slice(i)}`;
  }
  return src;
}

/**
 * The room shader for one use: each test of `rmUse` becomes its answer, so the compiler drops the rest.
 * @param {string} src @param {RoomUse} use
 */
export function shaderFor(src, use) {
  const is = (/** @type {number} */ v, /** @type {string} */ op, /** @type {string} */ n) => op === '<' ? v < +n : v > +n;
  const fold = (/** @type {string} */ was, /** @type {(v: number) => boolean} */ test) => {
    const a = VALUES[use].map(test);
    return a.every(Boolean) ? 'true' : a.some(Boolean) ? was : 'false';
  };
  // Pairs go first: a street room is below 0.5 or above 5.5.
  for (const [join, pair] of /** @type {[string, RegExp][]} */ ([['&&', /rmUse ([<>]) (\d\.5) && rmUse ([<>]) (\d\.5)/g], ['||', /rmUse ([<>]) (\d\.5) \|\| rmUse ([<>]) (\d\.5)/g]])) {
    src = src.replace(pair, (was, a, n, b, m) => fold(was, v => join === '&&' ? is(v, a, n) && is(v, b, m) : is(v, a, n) || is(v, b, m)));
  }
  src = src.replace(/rmUse ([<>]) (\d\.5)/g, (was, op, n) => fold(was, v => is(v, op, n)));
  src = cutFunctions(src, UNSEEN[use]);
  if (use === 'street' || use === 'office') return src;
  const from = src.indexOf('vec4 rmWare('), to = src.indexOf('vec3 rmShelved(');
  if (from < 0 || to < from) throw new Error('The room shader has no rmWare');
  // Each branch holds one style: the first limit above it.
  const ware = src.slice(from, to).replace(/if \(st < (\d+)\.5\)/g, (was, n) => HOME_WARES.includes(+n) ? was : 'if (false)').replace('if (st > 12.5)', () => HOME_WARES.some(w => w > 12) ? 'if (st > 12.5)' : 'if (false)');
  return src.slice(0, from) + ware + src.slice(to);
}
