/* ---------- eyes ---------- */
// Two eyes sit on the faces that part when the quiet loaf opens.
import * as THREE from 'three';
import { col, S } from '../util.ts';
import { vars } from '../state.ts';
import { MID } from '../machine/pose.ts';
import { type Loaf, T } from '../loaf.ts';
import { V } from './crumbs.ts';
export const eyes: { g: THREE.Group; ir: THREE.Mesh; pu: THREE.Mesh; gl: THREE.Mesh }[] = [];
export function addEyes(lf: Loaf) {
  const disc = (r: number) => new THREE.CircleGeometry(r, 40);
  const white = new THREE.MeshStandardMaterial({ color: col(0.96, 0.012, 80), roughness: 0.18 });
  const iris = new THREE.MeshStandardMaterial({ color: col(0.62, 0.13, 165), roughness: 0.3 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x050403 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const [i, dir] of [[MID - 1, 1], [MID, -1]]) {
    const g = new THREE.Group();
    // The disc faces out of the cut face.
    g.rotation.y = dir * Math.PI / 2;
    g.position.set(dir * (T / 2 + 0.002), 0.128, 0);
    const ball = new THREE.Mesh(disc(0.052), white);
    const ir = new THREE.Mesh(disc(0.026), iris), pu = new THREE.Mesh(disc(0.012), dark), gl = new THREE.Mesh(disc(0.005), glint);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.057, 40), new THREE.MeshStandardMaterial({ color: col(0.6, 0.11, 25), roughness: 0.6 }));
    g.add(ball, ring, ir, pu, gl);
    g.visible = false;
    lf.slices[i].add(g);
    eyes.push({ g, ir, pu, gl });
  }
}
export const GAZE = new THREE.Vector3(), CAMX = new THREE.Vector3(), CAMY = new THREE.Vector3();
// ptr: where the pointer is on the stage, -1 to 1.
export const ptr = { x: 0, y: 0 };

export function poseEyes() {
  const open = vars.loaf === vars.loaves.eye ? S.eyes * (1 - S.lid) : 0;
  if (open > 0.02) {
    // The eyes look at the camera, pulled toward the pointer.
    vars.camera.matrixWorld.extractBasis(CAMX, CAMY, V);
    GAZE.copy(vars.camera.position).addScaledVector(CAMX, (ptr.x + S.look) * 1.3).addScaledVector(CAMY, ptr.y * 1.1);
  }
  for (const e of eyes) {
    e.g.visible = open > 0.02;
    if (!e.g.visible) continue;
    e.g.scale.set(1, open, 1);
    e.g.updateWorldMatrix(true, false);
    e.g.worldToLocal(V.copy(GAZE));
    const d = Math.max(0.3, V.z);
    const dx = THREE.MathUtils.clamp((V.x / d) * 0.045, -0.02, 0.02), dy = THREE.MathUtils.clamp((V.y * open / d) * 0.045, -0.017, 0.017);
    e.ir.position.set(dx, dy, 0.0007);
    e.pu.position.set(dx * 1.12, dy * 1.12, 0.0014);
    e.gl.position.set(dx * 1.12 + 0.007, dy * 1.12 + 0.008, 0.0021);
  }
}
