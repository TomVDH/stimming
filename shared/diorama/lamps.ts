// The lamps of a diorama: slim heads on arms and posts, their glowing faces, and the places that the lamps' light comes from.
// soft.ts works out the light itself. WebGL2, three.js 0.170.
import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape, Vector2, Vector3 } from 'three';
import type { Scene } from 'three';
import type { Parts, Tone } from './parts.js';

type Place = [x: number, y: number, z: number];
/** A lamp's middle in metres, and its light against a street lamp's. */
export type Spot = [x: number, y: number, z: number, power: number];
/** What the lamps need from the host. A lamp over the height paleOver has the pale light. */
export interface LampPlace { scene: Scene; parts: Pick<Parts, 'add'>; paleOver?: number; warm?: Color; pale?: Color }
const OUTLINE = [[-0.06, -0.42], [0.06, -0.42], [0.15, -0.2], [0.16, 0.24], [0.1, 0.37], [-0.1, 0.37], [-0.16, 0.24], [-0.15, -0.2]];
/** Makes the lamps. Add them before weld(), then call build() once. */
export function makeLamps({ scene, parts, paleOver = 1000, warm = new Color(0xffc58a), pale = new Color(0xffe3c4) }: LampPlace) {
  // The light of each lamp goes down.
  const spots: Spot[] = [], turns: number[] = [], glow = new MeshBasicMaterial();
  /** A round bar from a to b. It narrows from r0 to r1. */
  function tube(tone: Tone, a: Place, b: Place, r0: number, r1: number) {
    const p = new Vector3(...a), way = new Vector3(...b).sub(p), long = way.length();
    parts.add(new CylinderGeometry(r1, r0, long, 8).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize())).translate(...a), tone);
  }
  /** A light with no head of its own. turn is the way that its face points. */
  function light(x: number, y: number, z: number, turn = 0, power = 1) { spots.push([x, y, z, power]); turns.push(turn); }
  /** A slim head with its light's middle at x, z. It points along dx, dz, away from its arm. */
  function head(x: number, y: number, z: number, dx = 0, dz = 1, tone: Tone = 'steel', power = 1) {
    const turn = Math.atan2(dx, dz), s = new Shape(OUTLINE.map(p => new Vector2(p[0], -p[1])));
    parts.add(new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 1 }).rotateX(-Math.PI / 2).rotateY(turn).translate(x, y + 0.02, z), tone);
    light(x, y - 0.02, z, turn, power);
  }
  /** Adds the glowing faces, once all lamps stand. */
  function build() {
    const faces = new InstancedMesh(new BoxGeometry(0.24, 0.03, 0.58), glow, spots.length), m = new Matrix4();
    spots.forEach(([x, y, z], i) => { faces.setMatrixAt(i, m.makeRotationY(turns[i]).setPosition(x, y, z)); faces.setColorAt(i, y > paleOver ? pale : warm); });
    scene.add(faces);
  }
  let lit = 0;
  /** Makes the faces times as bright for the wet street's mirror. A real lamp is far brighter than a screen shows. */
  const flare = (times: number) => glow.color.setScalar(0.06 + 5 * lit * times);
  /** Lights the faces: 0 is off. */
  const shine = (k: number) => { lit = k; flare(1); };
  return { tube, light, head, build, shine, flare, source: { at: () => spots, warm, pale, paleOver } };
}
export type LampSet = ReturnType<typeof makeLamps>;
