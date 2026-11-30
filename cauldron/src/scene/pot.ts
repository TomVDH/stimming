// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The pot: a cast-iron belly with a rolled rim, on three stubby legs.
// The soup leaves a wet tide line on the inner wall.
import { float, vec3, uniform, positionWorld, length, exp, max, mix } from 'three/tsl';
import { CapsuleGeometry, Group, LatheGeometry, Mesh, MeshStandardNodeMaterial, TorusGeometry, Vector2, Vector3 } from 'three/webgpu';
import { POT, legEnds } from './stage.ts';
import { ok } from '../color.ts';

// One wall profile: the outside up from the foot, then the inside back down.
function wallProfile(): Vector2[] {
  const pts: Vector2[] = [];
  const outer = (y: number) => POT.RO[0] * Math.sqrt(Math.max(0, 1 - ((y - POT.BCY) / POT.RO[1]) ** 2));
  const inner = (y: number) => POT.RI[0] * Math.sqrt(Math.max(0, 1 - ((y - POT.BCY) / POT.RI[1]) ** 2));
  const y0 = POT.BCY - POT.RO[1], y1 = POT.BCY - POT.RI[1];
  for (let i = 0; i <= 48; i++) { const y = y0 + (POT.RY - y0) * (1 - Math.cos(i / 48 * Math.PI / 2)); pts.push(new Vector2(outer(y), y)); }
  for (let i = 48; i >= 0; i--) { const y = y1 + (POT.RY - y1) * (1 - Math.cos(i / 48 * Math.PI / 2)); pts.push(new Vector2(inner(y), y)); }
  return pts;
}

export function createPot(): { group: Group; setSoup(level: number, col: [number, number, number]): void } {
  // Seasoned cast iron: a dark, dull skin of baked oil and soot.
  const iron = new MeshStandardNodeMaterial({ color: ok(0.17, 0.004, 280), roughness: 0.5, metalness: 0 });
  // The inner wall: the same iron, wet with soup just above the level.
  const U = { level: uniform(0), soup: uniform(new Vector3(0.3, 0.15, 0.05)) };
  const wall = new MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0 });
  const p = positionWorld;
  const ironInner = POT.RI[0] * Math.sqrt(1 - ((0 - POT.BCY) / POT.RI[1]) ** 2);
  const innerMask = length(p.xz).lessThan(ironInner + 0.05).select(1, 0);
  const wet = exp(max(p.y.sub(U.level), 0).div(-0.035)).mul(innerMask);
  const c = ok(0.17, 0.004, 280);
  wall.colorNode = mix(vec3(c.r, c.g, c.b), U.soup.mul(0.35), wet.mul(0.85));
  wall.roughnessNode = mix(float(0.5), float(0.1), wet);
  wall.emissiveNode = U.soup.mul(0.08).mul(exp(max(p.y.sub(U.level), 0).div(-0.15))).mul(innerMask);
  const pot = new Group();
  pot.add(new Mesh(new LatheGeometry(wallProfile(), 128), wall));
  const rim = new Mesh(new TorusGeometry(POT.RR, POT.RT, 24, 128), iron);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = POT.RY;
  pot.add(rim);
  for (const i of [0, 1, 2] as const) {
    const { a, b } = legEnds(i), A = new Vector3(...a), B = new Vector3(...b);
    const leg = new Mesh(new CapsuleGeometry(POT.LEG_R, A.distanceTo(B), 8, 16), iron);
    leg.position.copy(A).add(B).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), B.clone().sub(A).normalize());
    pot.add(leg);
  }
  return { group: pot, setSoup(level, col) { U.level.value = level; U.soup.value.set(...col); } };
}
