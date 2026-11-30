// @ts-check
// Tarp wrap: the far city. The city itself is the shared Megacity module;
// this file holds only what is Tarp wrap's own choice.
import { makeMegacity } from '../shared/megacity/city.js';

/**
 * Builds Tarp wrap's far city: a distant skyline only.
 * @param {Record<string, { value: any }>} U The scene's shared uniforms.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 */
export function makeCity(U, keep) {
  return makeMegacity(U, keep, {
    // Towers from 2 km, the downtown, the giants. The low-rises and mid-rises
    // between them and the block are out (Tom, 2026-11-30: "take out the
    // intermediaries in the city -- and just have a distant skyline").
    districts: ['tower', 'down', 'giant'],
    // The props for the air stay out until they are redone (Tom, 2026-11-30).
    props: false,
    // The wrapped tower in main.js stands at u 322, v -72.
    clear: [[322, -72, 95]],
  });
}
