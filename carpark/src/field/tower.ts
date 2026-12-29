// The airport behind the field: a taxiway with blue lamps along its edges, and the control tower with its lit cab.
import { type BufferGeometry, Color, CylinderGeometry, DoubleSide, MeshBasicMaterial } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { cast } from '../scene/cast.ts';
import { shines } from '../scene/env.ts';
import { clear } from '../scene/haze.ts';
import { soil } from '../scene/soil.ts';
import { box, concrete, matt, painted, skin, weld } from '../scene/steel.ts';
import { EDGE, STREET } from './dims.ts';

// The strip of ground, and the taxiway on it.
const WIDE = 15, BACK = EDGE.back - WIDE, MID = EDGE.back - WIDE / 2, LOW = -3.6, HALF = EDGE.x + 54;
const earth: BufferGeometry[] = [], way: BufferGeometry[] = [], paint: BufferGeometry[] = [], blue: BufferGeometry[] = [], cups: BufferGeometry[] = [];
box(earth, 2 * EDGE.x, STREET - 0.35 - LOW, WIDE, 0, (STREET - 0.35 + LOW) / 2, MID);
weld(earth, soil);
for (let x = -HALF + 4.5; x < HALF; x += 9) box(way, 8.97, 0.35, WIDE - 0.03, x, STREET - 0.175, MID);
weld(way, cast);
const LINE = MID - 2.5;
box(paint, 2 * HALF, 0.008, 0.16, 0, STREET + 0.004, LINE);
weld(paint, skin(new MeshStandardNodeMaterial({ color: 0xa8842c }), matt(concrete(0.5, 0.4, 0.6))));
for (let x = -40; x <= 40; x += 8) for (const z of [LINE - 4.2, LINE + 4.2]) {
  cups.push(new CylinderGeometry(0.09, 0.12, 0.16, 10).translate(x, STREET + 0.08, z));
  blue.push(new CylinderGeometry(0.07, 0.08, 0.1, 10).translate(x, STREET + 0.21, z));
}
weld(cups, painted);
weld(blue, new MeshBasicMaterial({ color: new Color(0.15, 0.5, 2.6) }));

// The tower: a slim stem, a flared cab with eight panes, a flat roof and a mast.
const X = 15, Z = EDGE.back - 2.6, STEM = 12.5, CAB = 2.5, N = 8;
const stem: BufferGeometry[] = [], posts: BufferGeometry[] = [], warm: BufferGeometry[] = [], red: BufferGeometry[] = [];
const ring = (r1: number, r0: number, h: number, y: number, n = N, open = false) => new CylinderGeometry(r1, r0, h, n, 1, open).translate(X, y + h / 2, Z);
stem.push(ring(1.15, 1.5, STEM, STREET, 24), ring(2.5, 1.2, 0.8, STREET + STEM), ring(3.5, 3.5, 0.28, STREET + STEM + 0.8 + CAB));
weld(stem, cast);
const FLOOR = STREET + STEM + 0.8;
// The desk goes round inside the cab.
posts.push(ring(2.25, 2.05, 0.75, FLOOR));
for (let i = 0; i < N; i++) {
  const a = i / N * 2 * Math.PI;
  posts.push(new CylinderGeometry(0.05, 0.05, CAB, 6).translate(X + 2.75 * Math.sin(a), FLOOR + CAB / 2, Z + 2.75 * Math.cos(a)));
}
posts.push(ring(0.04, 0.06, 2.4, FLOOR + CAB + 0.28, 8));
weld(posts, painted);
warm.push(ring(2.4, 2.4, 0.04, FLOOR + CAB - 0.06));
weld(warm, new MeshBasicMaterial({ color: new Color(2.4, 1.65, 0.95) }));
red.push(ring(0.11, 0.11, 0.2, FLOOR + CAB + 2.7, 10));
weld(red, new MeshBasicMaterial({ color: new Color(2.6, 0.12, 0.06) }));
const glass = new MeshStandardNodeMaterial({ color: 0x8fb0a8, roughness: 0.08, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false });
shines(glass, 0.4);
clear.push(weld([ring(3.05, 2.5, CAB, FLOOR, N, true)], glass));
