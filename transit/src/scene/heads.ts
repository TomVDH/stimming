// The heads of North American traffic lights, for any place: a yellow board, a black case, three hoods, and the lenses that change.
import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import type { BufferGeometry, Scene } from 'three';
import type { Parts, Tone } from '../../../shared/diorama/parts.js';
import type { Lamp } from '../../../shared/trafficsim.js';

const R = 0.15, STEP = 0.37, LAMPS = ['red', 'yellow', 'green'] as const satisfies readonly Lamp[];
const COLOURS: Record<Lamp, Color> = { red: new Color(0xe0432f), yellow: new Color(0xe8a531), green: new Color(0x3fbf7a) }, OFF = new Color(0x15171a);
/** Makes the heads of one place. G names the groups of lights. */
export function makeHeads<G extends string>(PARTS: Parts) {
  const lenses: { at: Matrix4; lit: Lamp; group: G }[] = [], paint = new MeshBasicMaterial();
  let mesh: InstancedMesh | null = null, shown = '';
  /** A head at x, y and z. turn is the way of the drivers who look at it, from x to z. */
  function head(x: number, y: number, z: number, turn: number, group: G) {
    const m = new Matrix4().makeRotationY(-turn - Math.PI / 2).setPosition(x, y, z), put = (g: BufferGeometry, tone: Tone) => PARTS.add(g.applyMatrix4(m), tone);
    put(new BoxGeometry(0.66, 1.4, 0.03), 'yellow');
    put(new BoxGeometry(0.4, 1.14, 0.2).translate(0, 0, 0.1), 'black');
    LAMPS.forEach((lit, i) => {
      const up = (1 - i) * STEP;
      put(new CylinderGeometry(R * 1.12, R * 1.12, 0.2, 14, 1, true, Math.PI / 2 + 0.2, Math.PI - 0.4).rotateX(Math.PI / 2).translate(0, up, 0.3), 'black');
      lenses.push({ at: new Matrix4().makeScale(R * 0.94, R * 0.94, 1).setPosition(0, up, 0.206).premultiply(m), lit, group });
    });
  }
  return {
    head,
    /** Adds the lenses to the scene. Call it once, after the last head. */
    into(scene: Scene) { mesh = new InstancedMesh(new CircleGeometry(1, 20), paint, lenses.length); lenses.forEach((l, i) => mesh!.setMatrixAt(i, l.at)); scene.add(mesh); shown = ''; },
    /** Lights each lens. now gives the light of a group. */
    light(now: (group: G) => Lamp) {
      const key = lenses.map(l => now(l.group)[0]).join('');
      if (!mesh || key === shown) return;
      shown = key;
      lenses.forEach((l, i) => mesh!.setColorAt(i, now(l.group) === l.lit ? COLOURS[l.lit] : OFF));
      mesh.instanceColor!.needsUpdate = true;
    },
    /** Sets how bright the lenses are, so that they keep their colour in a long exposure. */
    dim(k: number) { paint.color.setScalar(k); },
  };
}
