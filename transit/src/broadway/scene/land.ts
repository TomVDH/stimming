// The land: the block of soil with the trench through it, the streets, the bridges and the buildings.
import { ExtrudeGeometry, Mesh, MeshBasicMaterial, Shape, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import { BASE, BLOCK, crossings, LEDGE, ledgeAt, MORE, street, trench } from '../dims.ts';
import { DECKS, ROADS, TRENCH } from '../map.ts';
import type { Point } from '../map.ts';
import { PARTS } from './grey.ts';
import type { Tone } from './grey.ts';
import { band, body, faces, fine } from './shapes.ts';
import { scene } from './world.ts';

// The soil stands this far out of the block's edge, or it would flicker against the feet of the houses that the edge cuts.
const OUT = 0.04;
const { x0, x1, back, front } = BLOCK, XS = TRENCH.map((r, i, all) => r[0] + (i ? i === all.length - 1 ? OUT : 0 : -OUT));
type Edge = (x: number) => [z: number, y: number];
const top = (z: (x: number) => number): Edge => x => [z(x), street(x, z(x))];
const EDGE = {
  front: top(() => front + OUT), south: top(x => trench(x).south), north: top(x => trench(x).north), back: top(() => back - OUT),
  floorSouth: (x => [trench(x).floorSouth, trench(x).floor]) as Edge, floorNorth: (x => [trench(x).floorNorth, trench(x).ledge]) as Edge, foot: (x => [ledgeAt(x), trench(x).floor]) as Edge, ledge: (x => [ledgeAt(x), trench(x).ledge]) as Edge,
};
const under = (e: Edge): Edge => x => [e(x)[0], BASE];
/** A face along the block, from one edge to the next one to the north. */
function slope(tone: Tone, a: Edge, b: Edge, boxes: Parameters<typeof PARTS.known>[2] = []) {
  const v = (x: number, e: Edge) => { const [z, y] = e(x); return [x, y, z]; };
  PARTS.known(tone, faces(XS.slice(1).map((x, i) => [v(XS[i], a), v(x, a), v(x, b), v(XS[i], b)])), boxes);
}
/** The cut face at an end of the block, through these edges. */
function end(x: number, edges: Edge[]) {
  const g: BufferGeometry = new ExtrudeGeometry(new Shape(edges.map(e => new Vector2(-e(x)[0], e(x)[1]))), { depth: 0.02, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - (x > 0 ? 0.02 : 0), 0, 0);
  PARTS.add(g, 'soil');
}
/** The soil as boxes for the distance field, from z a to b. Each has the height of the land at its lowest side. */
function boxes(a: (x: number) => number, b: (x: number) => number, height: (x: number, z: number) => number, step: number) {
  const out = [], wide = 8;
  for (let x = x0; x < x1 - 0.1; x += wide) {
    const m = x + wide / 2, z0 = a(m), n = Math.max(1, Math.round((b(m) - z0) / step)), d = (b(m) - z0) / n;
    for (let i = 0; i < n; i++) out.push({ lo: [x, BASE, z0 + i * d] as [number, number, number], hi: [Math.min(x + wide, x1), Math.min(height(m, z0 + i * d), height(m, z0 + (i + 1) * d)) - 0.05, z0 + (i + 1) * d] as [number, number, number] });
  }
  return out;
}

/** Builds the soil. The strip behind the trench is earth: it sinks when it faces the camera. */
export function soil() {
  const bank = (x: number, z: number) => { const t = trench(x), k = (z - t.floorSouth) / (t.south - t.floorSouth); return t.floor + k * (street(x, t.south) - t.floor); };
  slope('soil', under(EDGE.front), EDGE.front);
  slope('floor', EDGE.front, EDGE.south, boxes(x => trench(x).south, () => front, street, 26));
  // garden.ts draws the two sides of the trench. Here they go to the distance field.
  PARTS.known('leaf', null, boxes(x => trench(x).floorSouth, x => trench(x).south, bank, 1.6));
  slope('bed', EDGE.floorSouth, EDGE.foot, boxes(ledgeAt, x => trench(x).floorSouth, x => trench(x).floor, 40));
  // A wall holds the ledge of the lower line. scene/lower.ts dresses it.
  slope('slab', EDGE.foot, EDGE.ledge);
  slope('bed', EDGE.ledge, EDGE.floorNorth, boxes(x => trench(x).floorNorth, ledgeAt, x => trench(x).ledge, 40));
  // The cut face under the ledge shows when the strip behind the trench sinks. No light reaches it there, so it has a dark colour of its own.
  scene.add(new Mesh(faces(XS.slice(1).map((x, i) => { const [a, b] = [XS[i], x].map(q => EDGE.floorNorth(q)); return [[XS[i], a[1], a[0]], [x, b[1], b[0]], [x, BASE, b[0]], [XS[i], BASE, a[0]]]; })), new MeshBasicMaterial({ color: 0x100b07 })));
  const main = [under(EDGE.front), EDGE.front, EDGE.south, EDGE.floorSouth, EDGE.foot, EDGE.ledge, EDGE.floorNorth, under(EDGE.floorNorth)];
  for (const x of [x0 - OUT, x1 + OUT]) end(x, main);
  PARTS.into('earth', () => {
    PARTS.known('leaf', null, boxes(x => trench(x).floorNorth, x => trench(x).north, (x, z) => { const t = trench(x), k = (t.floorNorth - z) / (t.floorNorth - t.north); return t.ledge + k * (street(x, t.north) - t.ledge); }, 1.6));
    slope('floor', EDGE.north, EDGE.back, boxes(() => back, x => trench(x).north, street, 30));
    slope('soil', EDGE.back, under(EDGE.back));
    for (const x of [x0 - OUT, x1 + OUT]) end(x, [under(EDGE.floorNorth), EDGE.floorNorth, EDGE.north, EDGE.back, under(EDGE.back)]);
  });
}

// The road lies a little over the ground, and a bridge's deck a little under it.
export const ROAD = 0.05;
/** Builds the streets. The big ones run on past the block. */
export function streets() {
  for (const { kind, wide, line } of ROADS) {
    const big = kind === 'primary' || kind === 'secondary';
    // The strip behind the trench takes its lanes down with it. The Drive stays, under its traffic.
    const lay = () => band('road', fine(line, 12), -wide / 2, wide / 2, (x, z) => street(x, z) - (big ? 0.9 : 0.1), (x, z) => street(x, z) + ROAD, false);
    // scene/north.ts lays the road behind the trench, which has two halves.
    if (kind === 'residential' && line.every(p => p[1] < -90 && p[1] > -97)) continue;
    if (!big && line.every(p => p[1] < -80)) PARTS.into('back', lay); else lay();
  }
}
const inBlock = (line: Point[]) => line.map(([x, z]): Point => [Math.max(x0 - MORE, Math.min(x1 + MORE, x)), z]);
/** Builds the two bridges: the deck, a wall at each side, and columns between the tracks. */
export function bridges() {
  for (const [name, line] of Object.entries(DECKS)) {
    const deck = inBlock(line), foot = (x: number, z: number) => street(x, z) - 1.6;
    body('pale', deck, foot, (x, z) => street(x, z) + 0.02);
    // The two long sides carry the walls.
    const sides: [Point, Point][] = name === 'drive' ? [[line[0], line[3]], [line[1], line[2]]] : [[line[4], line[5]], [line[0], line[10]]];
    // On the Drive's bridge the iron fence stands on them (scene/fence.ts).
    for (const [a, b] of sides) band('slab', fine([a, b], 12), -0.15, 0.15, foot, (x, z) => street(x, z) + (name === 'drive' ? 0.1 : 1.1), false);
    for (const z of [-45.2, -55.1, -64]) {
      const [a, b] = crossings(deck, z);
      if (b === undefined) continue;
      const n = Math.round((b - a) / 8);
      for (let i = 0; i <= n; i++) {
        const x = a + 1.2 + (b - a - 2.4) * i / n;
        if (x > x0 + 1 && x < x1 - 1) PARTS.box('slab', x - 0.5, x + 0.5, (z < LEDGE ? trench(x).ledge : trench(x).floor) - 0.5, foot(x, z), z - 0.5, z + 0.5);
      }
    }
  }
}
