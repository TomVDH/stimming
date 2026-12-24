// A plain room for paint, chrome and steel to mirror.
import { MeshStandardNodeMaterial, PMREMGenerator } from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer } from '../setup.ts';
import { type N, T } from '../gpu.ts';
import { look } from '../site.ts';
import { share } from './light.ts';

const pmrem = new PMREMGenerator(renderer);
// The mirror looks at the room from its floor, so low surfaces see the dark walls.
const walls = new RoomEnvironment();
walls.position.y = 0;
const room = pmrem.fromScene(walls, 0.04).texture;
walls.dispose();
pmrem.dispose();
// A dark box has no bright room to mirror.
const lit = T.Fn(() => {
  const p = T.positionWorld;
  return T.mix(1, look.level(p).mul(0.88).add(0.12), look.inside(p).mul(share));
})();
const mirror = T.pmremTexture(room).mul(lit);
/** Makes a material mirror the room this strongly. */
export function shines(m: MeshStandardNodeMaterial, k: number) {
  // three.js takes the strength from envMapIntensity only when envMap is set.
  m.envMap = room;
  m.envMapIntensity = k;
  (m as N).envNode = mirror;
}
