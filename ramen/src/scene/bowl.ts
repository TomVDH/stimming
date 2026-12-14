// The bowl and the table: blockout shapes.
// The inner wall follows POT.RI, so the broth's see-through matches it.
import {
  AmbientLight, CircleGeometry, DirectionalLight, Group, HemisphereLight, LatheGeometry, Mesh, MeshStandardNodeMaterial, Vector2,
} from 'three/webgpu';
import { ok } from '../color.ts';
import { POT } from './stage.ts';

// The lathe profile: up the outer belly, over the rim, down the inner wall.
function profile(): Vector2[] {
  const pts: Vector2[] = [];
  const out = (y: number) => POT.RO[0] * Math.sqrt(Math.max(0, 1 - ((y - POT.BCY) / POT.RO[1]) ** 2));
  const inn = (y: number) => POT.RI[0] * Math.sqrt(Math.max(0, 1 - ((y - POT.BCY) / POT.RI[1]) ** 2));
  // The foot ring stands under the belly.
  pts.push(new Vector2(0, POT.GROUND), new Vector2(0.37, POT.GROUND), new Vector2(0.4, POT.GROUND + 0.03), new Vector2(0.39, -0.47));
  const yb = POT.BCY - POT.RO[1] + 0.02;
  for (let i = 0; i <= 24; i++) { const y = yb + (POT.RY - yb) * i / 24; pts.push(new Vector2(Math.max(out(y), 0.4), y)); }
  // The lip: a small round over the top.
  for (let i = 0; i <= 8; i++) {
    const a = i / 8 * Math.PI, cx = (out(POT.RY) + inn(POT.RY)) / 2, r = (out(POT.RY) - inn(POT.RY)) / 2;
    pts.push(new Vector2(cx + Math.cos(a) * r, POT.RY + Math.sin(a) * r));
  }
  const yi = POT.BCY - POT.RI[1] + 0.005;
  for (let i = 0; i <= 24; i++) { const y = POT.RY - (POT.RY - yi) * i / 24; pts.push(new Vector2(inn(y), y)); }
  pts.push(new Vector2(0, yi));
  return pts;
}

export function createBowl() {
  const group = new Group();
  // A deep space glaze: dark indigo, glossy.
  const glaze = new MeshStandardNodeMaterial({ color: ok(0.26, 0.1, 280), roughness: 0.28, metalness: 0 });
  const bowl = new Mesh(new LatheGeometry(profile(), 96), glaze);
  bowl.castShadow = false;
  group.add(bowl);
  // An orbit band round the belly.
  const band = new Mesh(new LatheGeometry([new Vector2(0, -0.2), new Vector2(0, -0.12)].map(v => { v.x = POT.RO[0] * Math.sqrt(1 - ((v.y - POT.BCY) / POT.RO[1]) ** 2) + 0.004; return v; }), 96),
    new MeshStandardNodeMaterial({ color: ok(0.66, 0.15, 300), roughness: 0.35 }));
  group.add(band);
  return { group };
}

export function createRoom() {
  const group = new Group();
  // A dark table under the bowl.
  const table = new Mesh(new CircleGeometry(14, 64), new MeshStandardNodeMaterial({ color: ok(0.2, 0.02, 60), roughness: 0.8 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = POT.GROUND;
  group.add(table);
  // The lamp high behind the bowl, as in the cauldron.
  const key = new DirectionalLight(ok(0.95, 0.03, 80), 2.4);
  key.position.set(-0.9, 5, -5.4);
  const fill = new HemisphereLight(ok(0.6, 0.05, 280), ok(0.25, 0.04, 60), 0.9);
  group.add(key, fill, new AmbientLight(ok(0.5, 0.02, 280), 0.2));
  return group;
}
