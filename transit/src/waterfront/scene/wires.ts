// The street poles, and the trolley wires between them.
import { CylinderGeometry } from 'three';
import { hangWires } from '../../scene/trolley.ts';
import { WIRE } from '../../trolley.ts';
import type { Line } from '../../trolley.ts';
import { street } from '../dims.ts';
import { HOLDERS, LINES, SPANS } from '../wires.ts';
import { PARTS } from './grey.ts';

/** Builds the poles and the wires. Call it once, after the streets. */
export function wires() {
  for (const [x, z] of HOLDERS) {
    const y = street(x, z);
    PARTS.add(new CylinderGeometry(0.085, 0.14, WIRE.post, 10).translate(x, y + WIRE.post / 2, z), 'black');
    PARTS.add(new CylinderGeometry(0.22, 0.24, 0.5, 10).translate(x, y + 0.25, z), 'black');
  }
  hangWires(PARTS, Object.values(LINES) as Line[], SPANS, street);
}
