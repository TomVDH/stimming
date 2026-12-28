// The houses as plain blocks with their real heights, the church tower, and the trees. All of them sink with their ground.
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { ground, sinks, SPIRE } from '../dims.ts';
import { HOUSES, TREES } from '../map.ts';
import { body, PARTS } from './grey.ts';
import type { Tone } from './grey.ts';

const TONES: Record<string, Tone> = { university: 'wall', library: 'zinc', terminal: 'bed' };
/** Builds the houses. */
export function houses() {
  for (const { name, roof, line } of HOUSES) {
    const front = line.reduce((s, p) => s + p[1], 0) > 0, foot = Math.min(...line.map(p => ground(...p))) - 0.3;
    PARTS.into(front ? 'front' : 'back', () => body(TONES[name] ?? 'pale', line, foot, roof));
  }
}
/** Builds the tower of the old church in the university building. */
export function tower() {
  const { x, z, half, shoulder, top } = SPIRE;
  PARTS.into('front', () => {
    PARTS.box('pale', x - half, x + half, ground(x, z) - 0.3, shoulder, z - half, z + half);
    PARTS.add(new ConeGeometry(half * 1.2, top - shoulder, 8).rotateY(Math.PI / 8).translate(x, (top + shoulder) / 2, z), 'zinc');
  });
}
/** Plants the trees of the map as plain shapes. */
export function trees() {
  for (const [x, z] of TREES) {
    const y = ground(x, z), tall = 7 + Math.abs(x * 7.3 + z * 3.1) % 2.5;
    PARTS.into(sinks(x, z), () => {
      PARTS.add(new CylinderGeometry(0.13, 0.2, tall * 0.5, 6).translate(x, y + tall * 0.25, z), 'bark');
      PARTS.add(new IcosahedronGeometry(tall * 0.3, 2).scale(1, 1.15, 1).translate(x, y + tall * 0.68, z), 'leaf');
    });
  }
}
