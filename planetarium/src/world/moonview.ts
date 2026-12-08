// A world's moon system in the scene: places, sizes, the lock, the world's turn.
// On a moon, the eye rides the orbit.
// Earth and the Moon keep their own system in main.ts.
import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three/webgpu';
import { WORLDS, axisOf, type WorldId } from './bodies.ts';
import type { Globe } from './globe.ts';
import { noonStep, placeMoons, rideFrame } from './moons.ts';

type V3 = [number, number, number];
const v = new Vector3();

// Places the world and its moons, the focus at the origin at unit size.
// t: the world's true clock, in seconds.
export function placeMoonGlobes(globes: Record<WorldId, Globe>, world: WorldId, focus: WorldId, t: number) {
  const q = globes[world].group.quaternion;
  const p = placeMoons(world, focus, t, a => v.set(...a).applyQuaternion(q).toArray() as V3);
  for (const id of Object.keys(p) as WorldId[]) {
    const b = p[id], g = globes[id];
    if (!b || !g) continue;
    g.group.position.set(...b.at);
    g.group.scale.setScalar(b.scale);
    if (b.spin !== undefined) g.spin.rotation.y = b.spin;
  }
}

// On a moon, its world turns on in the sky; sec is the true time passed.
export function turnWorldOf(globes: Record<WorldId, Globe>, focus: WorldId, sec: number) {
  const w = WORLDS[focus].parent;
  if (!w) return;
  const day = WORLDS[w].dayH * 3600;
  globes[w].spin.rotation.y += Math.sign(day) * 2 * Math.PI * sec / Math.abs(day);
}

const B = new Quaternion(), M = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3();

// Moons that open with their world lit behind them: the spot taken to noon.
// Phobos, Io, Europa, Ganymede, Callisto, Rhea, Dione, Enceladus, Triton, Mimas and Charon: the far face, so the Sun stands behind the eye and lights the world.
export const OPEN_LIT: Partial<Record<WorldId, [number, number]>> = { phobos: [0, 155], io: [0, 155], europa: [0, 155], ganymede: [0, 155], callisto: [0, 155], rhea: [0, 155], dione: [0, 155], enceladus: [0, 155], triton: [0, 155], mimas: [0, 155], charon: [10, -60] };
const L = new Vector3(), U = new Quaternion();

// The clock's step that brings a locked moon's spot to noon, for a cut.
// spot: [latitude, east longitude], in degrees.
// t: the world's clock now, in seconds.
export function noonStepOf(globes: Record<WorldId, Globe>, focus: WorldId, spot: [number, number], sun: Vector3, t: number): number {
  L.copy(sun).applyQuaternion(U.copy(globes[focus].group.quaternion).invert());
  return noonStep(focus, spot, [L.x, L.y, L.z], t);
}
const DEG = Math.PI / 180;

// On a moon the eye starts with its world in the frame, then holds still against the stars.
// The rig's base eye looks down -z from +z, so the rig's frame turns as a whole.
// lens: the full view's lens, in degrees; it fixes the world's place.
let frozen: WorldId | null = null;

export function rideOrbit(camera: PerspectiveCamera, globes: Record<WorldId, Globe>, focus: WorldId, lens: number) {
  const w = WORLDS[focus].parent;
  // Earth's Moon keeps its side-lit view.
  // Any other view ends the visit, so a return sets the frame again.
  if (!w || focus === 'moon') { frozen = null; return; }
  const p = globes[w].group.position, tv = Math.tan(lens * DEG / 2), th = tv * camera.aspect;
  // The world stands toward the long side of the frame, clear of the moon's disc.
  const [sx, sy] = camera.aspect >= 1 ? [0.8 * th, 0.4 * tv] : [0.35 * th, 0.72 * tv];
  // The frame is set once per visit, against the stars: the locked moon turns under the eye
  // and its world drifts across the sky as the moon goes round.
  // Tom, 2026-12-07: 'it doesnt seem like the moons are rotating'; picked 'camera fixed against the stars'.
  if (frozen !== focus) {
    const [x, y, z] = rideFrame([p.x, p.y, p.z], axisOf(WORLDS[w]), sx, sy);
    B.setFromRotationMatrix(M.makeBasis(X.set(...x), Y.set(...y), Z.set(...z)));
    frozen = focus;
  }
  camera.position.applyQuaternion(B);
  camera.quaternion.premultiply(B);
  camera.updateMatrixWorld();
}
