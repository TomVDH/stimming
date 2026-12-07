// Street lamps: a pole at the kerb, an arm over the road, and a pool of light below.
import { AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { Glints } from './glints.ts';

// Metres: pole height, arm reach, the pool's half length along the road and half width across it.
// Pools overlap along the road, so the road glows as one band.
const H = 7, REACH = 1.4, ALONG = 15, ACROSS = 7;
// White LED street light, linear RGB; the pool's strength at full night.
const LIGHT = new Color(1, 0.9, 0.74), POOL_GAIN = 0.16;
// The lamp head's mirror streak: size in metres, strength at full night.
const GLINT = 0.9, GLINT_GAIN = 1.2;

// A soft round falloff for the pools.
function poolTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export class Lamps {
  readonly group = new Group();
  private head: MeshBasicMaterial;
  private pool: MeshBasicMaterial;
  private parts: InstancedMesh[] = [];
  private off = new Color(0x55585c);
  private glints: Glints;

  // spots: x, z, then the unit direction to the road, per lamp.
  constructor(spots: Float32Array) {
    const n = spots.length / 4;
    const poleGeo = new CylinderGeometry(0.08, 0.11, H, 6);
    poleGeo.translate(0, H / 2, 0);
    const armGeo = new BoxGeometry(0.08, 0.08, REACH + 0.2);
    armGeo.translate(0, H - 0.1, (REACH + 0.2) / 2);
    const headGeo = new BoxGeometry(0.35, 0.12, 0.7);
    headGeo.translate(0, H - 0.2, REACH);
    const poolGeo = new PlaneGeometry(ALONG * 2, ACROSS * 2);
    poolGeo.rotateX(-Math.PI / 2);
    const metal = new MeshStandardMaterial({ color: 0x5a5d62, roughness: 0.6, metalness: 0.4 });
    this.head = new MeshBasicMaterial({ color: this.off.clone(), toneMapped: false });
    this.pool = new MeshBasicMaterial({ map: poolTexture(), color: 0x000000, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });
    const mk = (geo: BoxGeometry | CylinderGeometry | PlaneGeometry, mat: MeshStandardMaterial | MeshBasicMaterial, cast: boolean) => {
      const m = new InstancedMesh(geo, mat, Math.max(1, n));
      m.count = n;
      m.castShadow = cast;
      m.receiveShadow = false;
      this.parts.push(m);
      this.group.add(m);
      return m;
    };
    const pole = mk(poleGeo, metal, true), arm = mk(armGeo, metal, true), head = mk(headGeo, this.head, false), pool = mk(poolGeo, this.pool, false);
    // The pools draw after the city, so they add onto the lit ground.
    pool.renderOrder = 2;
    this.glints = new Glints(n);
    this.group.add(this.glints.mesh);
    const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), one = new Vector3(1, 1, 1), up = new Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const x = spots[4 * i], z = spots[4 * i + 1], dx = spots[4 * i + 2], dz = spots[4 * i + 3];
      q.setFromAxisAngle(up, Math.atan2(dx, dz));
      m.compose(p.set(x, 0, z), q, one);
      pole.setMatrixAt(i, m); arm.setMatrixAt(i, m); head.setMatrixAt(i, m);
      // The pool lies under the head, just above the paint.
      m.compose(p.set(x + dx * REACH, 0.07, z + dz * REACH), q, one);
      pool.setMatrixAt(i, m);
      this.glints.put(i, x + dx * REACH, H - 0.2, z + dz * REACH, LIGHT.r, LIGHT.g, LIGHT.b, GLINT);
    }
    this.glints.show(n);
  }

  // Lamps fade in with the dark: 0 by day, 1 at night.
  set(lamps: number) {
    const k = Math.min(1, Math.max(0, (lamps - 0.25) / 0.35));
    this.head.color.copy(this.off).lerp(LIGHT, k).multiplyScalar(1 + 2 * k);
    this.pool.color.copy(LIGHT).multiplyScalar(POOL_GAIN * k);
    this.group.children[3].visible = k > 0;
    this.glints.gain = GLINT_GAIN * k;
  }

  dispose() {
    for (const m of this.parts) { m.geometry.dispose(); m.dispose(); }
    this.head.dispose();
    this.glints.dispose();
    this.pool.map?.dispose();
    this.pool.dispose();
    (this.parts[0].material as MeshStandardMaterial).dispose();
  }
}
