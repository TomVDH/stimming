// @ts-check
// Megacity near kit: the hero street.
// Sidewalks and kerbs, road lines, wooden power poles with their wires,
// and sodium street lamps on some of the poles, each with a pool on the road.
import {
  Group, Mesh, InstancedMesh, BoxGeometry, CylinderGeometry, PlaneGeometry, CanvasTexture,
  MeshStandardMaterial, MeshBasicMaterial, Matrix4, Quaternion, Vector3, Color, AdditiveBlending,
} from 'three';

// Along z: the buildings' line is 0; the near sidewalk, the road, the far sidewalk.
const X0 = -70, X1 = 90, WALK = 3.2, ROAD = 11, FAR = WALK + ROAD, POLE_Z = FAR + 0.9;
// Poles stand every 32 m; a lamp hangs on every second one.
const POLES = [-55, -23, 9, 41, 73];
/** Where the main lamp's head is: the tarp and the rain take their street light from here. */
export const STREET_LAMP = [-23, 9.1, FAR - 1.3];

/**
 * @param {(o: any) => any} keep Marks a geometry, material or texture for disposal.
 * @param {Color} sodium The lamps' colour, linear.
 * @returns {{ group: Group, setLevel: (lv: number) => void }}
 */
export function makeStreet(keep, sodium) {
  const group = new Group();
  const walk = keep(new MeshStandardMaterial({ color: 0x2f2f2d, roughness: 0.85 }));
  const kerb = keep(new MeshStandardMaterial({ color: 0x45453f, roughness: 0.8 }));
  const paint = keep(new MeshStandardMaterial({ color: 0x77735f, roughness: 0.7 }));
  const wood = keep(new MeshStandardMaterial({ color: 0x241b13, roughness: 0.95 }));
  const steel = keep(new MeshStandardMaterial({ color: 0x4a4c50, roughness: 0.5, metalness: 0.8 }));
  const box = (mat, w, h, d, x, y, z) => { const m = new Mesh(keep(new BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); group.add(m); return m; };
  const len = X1 - X0, mid = (X0 + X1) / 2;

  // Two sidewalks, each with a kerb on its road side.
  box(walk, len, 0.16, WALK - 0.2, mid, 0.08, WALK / 2 + 0.1);
  box(kerb, len, 0.2, 0.22, mid, 0.1, WALK + 0.05);
  box(walk, len, 0.16, 3.4, mid, 0.08, FAR + 1.9);
  box(kerb, len, 0.2, 0.22, mid, 0.1, FAR + 0.05);
  // A joint crosses the sidewalk every 3 m.
  const dark = keep(new MeshStandardMaterial({ color: 0x151514, roughness: 1 }));
  const joints = new InstancedMesh(keep(new BoxGeometry(0.04, 0.005, 1)), dark, Math.floor(len / 3) * 2);
  const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3();
  let n = 0;
  for (let x = X0 + 1.5; x < X1; x += 3) for (const [z, d] of [[WALK / 2 + 0.1, WALK - 0.2], [FAR + 1.9, 3.4]]) joints.setMatrixAt(n++, M.compose(P.set(x, 0.163, z), Q, S.set(1, 1, d)));
  joints.count = n;
  group.add(joints);

  // Road paint, worn: a broken centre line, and a line for the parking lane.
  const dashes = new InstancedMesh(keep(new BoxGeometry(1, 0.006, 0.13)), paint, Math.ceil(len / 9) + Math.ceil(len / 1) + 2);
  n = 0;
  for (let x = X0 + 2; x < X1; x += 9) dashes.setMatrixAt(n++, M.compose(P.set(x, 0.004, WALK + ROAD / 2), Q, S.set(3, 1, 1)));
  dashes.setMatrixAt(n++, M.compose(P.set(mid, 0.004, WALK + 2.4), Q, S.set(len, 1, 0.8)));
  dashes.count = n;
  group.add(dashes);

  // Wooden poles on the far sidewalk, each with a crossarm.
  const poleGeo = keep(new CylinderGeometry(0.13, 0.17, 11.5, 10));
  for (const x of POLES) {
    const p = new Mesh(poleGeo, wood);
    p.position.set(x, 5.75, POLE_Z);
    p.rotation.z = (x % 7) * 0.004;
    group.add(p);
    box(wood, 0.12, 0.14, 2.6, x, 10.6, POLE_Z);
    box(steel, 0.5, 0.7, 0.45, x + 0.32, 8.4, POLE_Z).rotation.y = 0.2;
  }
  // The wires hang between the poles: three on the crossarm, one thick cable lower.
  const wire = keep(new MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.6 }));
  const SEG = 14, RUNS = [[10.72, -1.15, 0.012, 0.55], [10.72, 0, 0.012, 0.6], [10.72, 1.15, 0.012, 0.5], [7.6, 0.25, 0.03, 0.85]];
  const wires = new InstancedMesh(keep(new CylinderGeometry(1, 1, 1, 5, 1, true)), wire, (POLES.length - 1) * RUNS.length * SEG);
  const A = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0), D = new Vector3();
  n = 0;
  for (let i = 0; i < POLES.length - 1; i++) for (const [y, dz, r, sag] of RUNS) {
    const xa = POLES[i], xb = POLES[i + 1];
    // A hanging wire is a parabola, near enough.
    const at = t => [xa + (xb - xa) * t, y - sag * 4 * t * (1 - t), POLE_Z + dz];
    for (let k = 0; k < SEG; k++) {
      A.fromArray(at(k / SEG)); B.fromArray(at((k + 1) / SEG));
      D.subVectors(B, A);
      const l = D.length();
      Q.setFromUnitVectors(UP, D.normalize());
      wires.setMatrixAt(n++, M.compose(A.add(B).multiplyScalar(0.5), Q, S.set(r, l, r)));
    }
  }
  wires.frustumCulled = false;
  group.add(wires);

  // Street lamps: an arm over the road, a head, and a pool of light under it.
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.32)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const spot = keep(new CanvasTexture(cv));
  const headMat = keep(new MeshBasicMaterial({ color: sodium.clone() }));
  const poolMat = keep(new MeshBasicMaterial({ map: spot, color: sodium.clone(), transparent: true, blending: AdditiveBlending, depthWrite: false }));
  const poolGeo = keep(new PlaneGeometry(1, 1));
  const heads = [];
  for (const x of [POLES[1], POLES[3]]) {
    const arm = new Mesh(keep(new CylinderGeometry(0.035, 0.045, 2.4, 6)), steel);
    arm.position.set(x, 9.35, POLE_Z - 1.15);
    arm.rotation.x = Math.PI / 2 - 0.16;
    group.add(arm);
    box(steel, 0.34, 0.14, 0.8, x, 9.2, FAR - 1.3);
    heads.push(box(headMat, 0.24, 0.04, 0.5, x, 9.12, FAR - 1.3));
    // The pool lies a little over the road, clear of the wet surface.
    const pool = new Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(22, 15, 1);
    pool.position.set(x, 0.02, FAR - 3.4);
    pool.renderOrder = 2;
    group.add(pool);
  }
  /** k: how much the lamps show, 0 by day to 1 at night, times the Dev level. */
  function setLevel(k) {
    headMat.color.copy(sodium).multiplyScalar(9 * k);
    poolMat.color.copy(sodium).multiplyScalar(0.3 * k);
  }
  setLevel(1);
  return { group, setLevel };
}
