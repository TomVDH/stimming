// @ts-check
// Sonder: the glow of the street lamps on the lower floors.
// The lamps stand out of the picture; only their light reaches the building.
import * as THREE from 'three';

/** Live values; each has a Dev row. */
export const STREET = { spill: 1 };

/**
 * @param {{ group: THREE.Group, half: [number, number], mid: [number, number] }} hero Its podium's half size and centre.
 */
export function makeStreet(hero) {
  const group = new THREE.Group(), [hx, hz] = hero.half;
  group.position.copy(hero.group.position);
  group.rotation.copy(hero.group.rotation);
  const lights = [[0, hz + 7], [0, -hz - 7], [hx + 7, 0], [-hx - 7, 0]].map(([x, z]) => {
    const l = new THREE.PointLight(new THREE.Color(1, 0.5, 0.17), 0, 46, 1.6);
    l.position.set(hero.mid[0] + x, 7.2, hero.mid[1] + z);
    group.add(l);
    return l;
  });
  return {
    group,
    /** @param {number} day 1 in full daylight, when the lamps are out. */
    set(day) { for (const l of lights) l.intensity = 70 * STREET.spill * (1 - Math.min(1, day * 1.6)); },
  };
}
