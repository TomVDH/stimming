// The parts of a diorama's block: boxes, slabs, plates and bars in world metres, one tone a part, welded to one mesh a kind.
// WebGL2, three.js 0.170 to 0.187. The materials come from the host.
import { BoxGeometry, type BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, type Material, Mesh, Path, type Scene, Shape, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Block } from './field.js';
import type { Flight, Hole } from './flights.js';

/** The tones by name. A surface goes by its tone's name and place in this list, so a toy may change a colour, but not the list. */
export const TONES = { slab: new Color(0x9b9994), floor: new Color(0xaaa8a2), wall: new Color(0x86847f), soil: new Color(0x4b4946), steel: new Color(0x5d6063), pale: new Color(0xbcbab4), road: new Color(0x5f6061), bed: new Color(0x807e79),
  glass: new Color(0x30353a),
  grass: new Color(0x66764a), leaf: new Color(0x53663f), bark: new Color(0x5a5047), cream: new Color(0xeae3cc), ochre: new Color(0xd6a03c), lilac: new Color(0x9c78b0),
  sign: new Color(0x5a5e63), paint: new Color(0xc4c2bb), rail: new Color(0x6a625b), cycle: new Color(0x8a4034), curb: new Color(0xbab9b4), ribs: new Color(0xd2d0c9), yellow: new Color(0xe3a81a), zinc: new Color(0xa3a7aa), black: new Color(0x1e2022), white: new Color(0xe2e0da), red: new Color(0xd23a2e), green: new Color(0x4f9a4a), pink: new Color(0xc95a8c), teal: new Color(0x2f8f94), blue: new Color(0x2f6cc4),
  brick: new Color(0x8c4d3b), wood: new Color(0x8f6238), spray: new Color(0x53663f), glow: new Color(0xffc98c) };
export type Tone = keyof typeof TONES;

// Solid parts never open. A wire is too thin to cast a clean shadow. A wall opens when it faces the camera.
// A tube is open on the side that faces the camera. The earth opens with the back wall.
// Big boxes are in the distance field, so the field casts their shadows and the shadow map leaves them out.
export const KINDS = ['solid', 'big', 'wire', 'earth', 'front', 'back', 'left', 'right', 'tubeA', 'tubeB', 'pane'] as const;
export type Kind = typeof KINDS[number];

/** The points of a round kerb corner at x, z. The ground runs from it to the sides a in x and b in z, each 1 or -1. */
export function bend(x: number, z: number, a: number, b: number, r = 4): [number, number][] {
  return Array.from({ length: 9 }, (_, i) => {
    const t = Math.PI / 2 * i / 8;
    return [x + a * r * (1 - Math.cos(t)), z + b * r * (1 - Math.sin(t))];
  });
}
// The level part of a balustrade at each end of a flight.
const LEVEL = 1.1;

/** What the block needs from the host. front is the z where the distance field ends.
 * paint makes a kind's material, and depth is the material that casts its shadow. */
export interface Place { scene: Scene; front: number; paint: (kind: Kind) => Material; depth?: Material; tones?: Record<Tone, Color> }
/** Makes an empty block. Add its parts, then call weld() once. */
export function makeParts({ scene, front, paint, depth, tones = TONES }: Place) {
  const parts = Object.fromEntries(KINDS.map(k => [k, [] as BufferGeometry[]])) as Record<Kind, BufferGeometry[]>, names = Object.keys(TONES);
  let kind: Kind = 'solid';
  // The big boxes, for the distance field.
  const blocks: Block[] = [];
  // The solid parts as meshes, for the rays: the thin ones, then the big boxes.
  const solid: { solid?: Mesh; big?: Mesh } = {};
  // Every welded mesh but the wires, for the picture from above.
  const meshes: Mesh[] = [];
  /** Sends the parts that build() adds to one kind. */
  function into(k: Kind, build: () => void) {
    kind = k;
    build();
    kind = 'solid';
  }
  /** Adds a part in world metres. shades makes each of its points lighter or darker, and tint colours all of it. */
  function add(g: BufferGeometry, tone: Tone, shades?: number[], tint?: Color) {
    const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, c = tint ? tones[tone].clone().multiply(tint) : tones[tone], rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c.toArray(rgb, i * 3); if (shades) for (let k = 0; k < 3; k++) rgb[i * 3 + k] *= shades[i]; }
    p.deleteAttribute('uv');
    p.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    p.setAttribute('aTone', new Float32BufferAttribute(new Float32Array(n).fill(names.indexOf(tone)), 1));
    parts[kind].push(p);
  }
  /** A box from one corner to the other; the ends come in any order. */
  function box(tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const size = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)], [least, mid] = [...size].sort((a, b) => a - b), big = kind === 'solid' && least >= 0.25 && mid >= 0.6;
    if (big) {
      blocks.push({ lo: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], hi: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], tone: names.indexOf(tone) });
      // The field ends at the front of the diorama. A part beyond it stays in the shadow map.
      if (Math.max(z0, z1) < front + 0.1) kind = 'big';
    }
    add(new BoxGeometry(...size).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone);
    if (big) kind = 'solid';
  }
  /** A part of any shape that the field knows as these boxes. Their tone is the part's. With no box it goes to the shadow map alone. With no shape, only the field gets it. */
  function known(tone: Tone, g: BufferGeometry | null, boxes: readonly Omit<Block, 'tone'>[]) {
    const was = kind;
    for (const b of boxes) blocks.push({ ...b, tone: names.indexOf(tone) });
    if (kind === 'solid' && boxes.length) kind = 'big';
    if (g) add(g, tone);
    kind = was;
  }
  /** A slab with holes: one box for each cell that no hole covers. */
  function slab(tone: Tone, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, holes: Hole[]) {
    const [lo, hi] = z0 < z1 ? [z0, z1] : [z1, z0];
    const own = holes.filter(h => h.c < hi && h.d > lo && h.a < x1 && h.b > x0);
    const cuts = [...new Set([lo, hi, ...own.flatMap(h => [Math.max(lo, h.c), Math.min(hi, h.d)])])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1], mid = (a + b) / 2;
      // Walks along x and leaves out each hole in this row.
      let x = x0;
      for (const h of own.filter(q => q.c < mid && q.d > mid).sort((p, q) => p.a - q.a)) {
        if (h.a > x) box(tone, x, h.a, y0, y1, a, b);
        x = Math.max(x, h.b);
      }
      if (x < x1) box(tone, x, x1, y0, y1, a, b);
    }
  }
  /** A flat slab with a free outline in x and z. Each hole lies inside it. */
  function plate(tone: Tone, line: [number, number][], y0: number, y1: number, holes: Hole[] = []) {
    // The shape lies in x and -z; the turn below stands its depth up along y.
    const s = new Shape(line.map(([x, z]) => new Vector2(x, -z)));
    for (const h of holes) s.holes.push(new Path([new Vector2(h.a, -h.c), new Vector2(h.b, -h.c), new Vector2(h.b, -h.d), new Vector2(h.a, -h.d)]));
    add(new ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), tone);
  }
  /** A bar with an outline in height. The outline's first number is x when the bar runs along z, and z when it runs along x. */
  function prism(tone: Tone, line: [number, number][], along: 'x' | 'z', a: number, b: number) {
    const lo = Math.min(a, b), s = new Shape(line.map(([u, y]) => new Vector2(along === 'z' ? u : -u, y)));
    const g = new ExtrudeGeometry(s, { depth: Math.abs(b - a), bevelEnabled: false });
    add(along === 'z' ? g.translate(0, 0, lo) : g.rotateY(Math.PI / 2).translate(lo, 0, 0), tone);
  }
  // A sloped bar between two points, from low to high over the step line.
  function bar(tone: Tone, f: Flight, low: number, high: number, z: number, w: number) {
    const s = new Shape();
    s.moveTo(f.x1, f.y1 + low);
    s.lineTo(f.x2, f.y2 + low);
    s.lineTo(f.x2, f.y2 + high);
    s.lineTo(f.x1, f.y1 + high);
    s.closePath();
    add(new ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, z - w / 2), tone);
  }
  /** An escalator pair: the truss, then a balustrade at each side and between. */
  function escalator(f: Flight) {
    const d = Math.sign(f.x2 - f.x1);
    bar('steel', f, -0.95, 0, f.z, f.w);
    for (const k of f.w > 2 ? [-1, 0, 1] : [-1, 1]) {
      const z = f.z + k * (f.w / 2 - 0.06);
      bar('pale', f, 0, 0.95, z, 0.12);
      box('pale', f.x1 - d * LEVEL, f.x1, f.y1, f.y1 + 0.95, z - 0.06, z + 0.06);
      box('pale', f.x2, f.x2 + d * LEVEL, f.y2, f.y2 + 0.95, z - 0.06, z + 0.06);
    }
  }
  // The material of the solid parts.
  let firm: Material | null = null;
  /** Makes the parts that build() adds one mesh of its own, so that it can move. The host sets its matrix. */
  function piece(build: () => void): Mesh {
    const rest = parts.solid;
    parts.solid = [];
    build();
    const m = new Mesh(mergeGeometries(parts.solid), firm ??= paint('solid'));
    parts.solid = rest;
    m.receiveShadow = true;
    m.matrixAutoUpdate = m.frustumCulled = false;
    scene.add(m);
    return m;
  }
  let big: Mesh | null = null, mapped = false;
  /** Puts the big boxes in the shadow map, for when the field casts no shadow. */
  function mapBig(on: boolean) {
    mapped = on;
    if (big) big.castShadow = on;
  }
  /** Merges the parts into one mesh a kind. */
  function weld() {
    for (const k of KINDS) {
      if (!parts[k].length) continue;
      const m = new Mesh(mergeGeometries(parts[k]), k === 'solid' && firm || paint(k));
      // A wall may be open, so it casts no shadow into the block.
      m.castShadow = k === 'solid';
      if (k === 'big') { big = m; mapBig(mapped); }
      if (k === 'big' || k === 'solid') solid[k] = m;
      if (k !== 'wire') meshes.push(m);
      if (depth) m.customDepthMaterial = depth;
      m.receiveShadow = true;
      parts[k].length = 0;
      scene.add(m);
    }
  }
  return { tones, blocks, solid, meshes, into, add, known, box, slab, plate, prism, escalator, piece, mapBig, weld };
}
export type Parts = ReturnType<typeof makeParts>;
