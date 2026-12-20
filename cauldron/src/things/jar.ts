// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Lightning jar, as sdJar at 1.5 times its size: its axis along y.
// Clear glass, a cork in the neck, and a blue-white bolt inside.
// The bolt is the child named 'bolt'; it jumps to a new shape nine times a second.
import { AdditiveBlending, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicNodeMaterial, MeshPhysicalNodeMaterial, TorusGeometry, Vector2 } from 'three/webgpu';
import { attribute, cos, cross, float, floor, fract, length, normalize, positionLocal, select, sin, step, time, vec3 } from 'three/tsl';
import { col3, cookMat, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

// The glass's radius at height y: a capsule body under a rounded neck.
function glassR(y: number) {
  const sph = (cy: number, r: number) => { const d = r * r - (y - cy) ** 2; return d > 0 ? Math.sqrt(d) : 0; };
  let r = y < -0.04 ? sph(-0.04, 0.04) : y < 0.03 ? 0.04 : sph(0.03, 0.04);
  // The tangent cone between the shoulder and the neck sphere.
  if (y > 0.058 && y < 0.0682) r = Math.max(r, 0.0286 + (y - 0.058) / 0.0102 * (0.0186 - 0.0286));
  return Math.max(r, sph(0.05, 0.026));
}

// The flicker: a step that changes thirteen times a second.
const flick = () => float(0.7).add(step(0.5, fract(sin(floor(time.mul(13))).mul(43758.5))).mul(0.3));

export const thing: ThingModule = {
  id: 'jar',
  build() {
    const root = new Group();
    // The model is drawn at the SDF's own size, then scaled up by 1.5.
    const body = new Group();
    body.scale.setScalar(1.5);
    root.add(body);

    // The glass, open at the top where the cork fills the neck.
    const pts: Vector2[] = [];
    const y0 = -0.08, y1 = 0.061, n = 56;
    for (let i = 0; i <= n; i++) {
      // Points bunch at the round bottom.
      const t = i / n, y = y0 + (y1 - y0) * (1 - Math.cos(t * Math.PI / 2) ** 1.5);
      pts.push(new Vector2(Math.max(glassR(y), i === 0 ? 0 : 1e-4), y));
    }
    const glass = new LatheGeometry(pts, 40);
    const rim = new TorusGeometry(0.027, 0.004, 8, 40);
    rim.rotateX(Math.PI / 2);
    rim.translate(0, 0.052, 0);
    const fl = flick();
    const gm = new MeshPhysicalNodeMaterial({ color: lch(0.84, 0.035, 232), metalness: 0, roughness: 0.03, transmission: 1, ior: 1.45, thickness: 0.01 });
    // A faint blue glow fills the glass.
    gm.emissiveNode = col3(lch(0.7, 0.12, 245)).mul(0.08).mul(fl);
    // The glass leaves no depth, so the bolt's glow shows through it.
    gm.depthWrite = false;
    body.add(new Mesh(glass, gm), new Mesh(rim, gm));

    // The cork: a short round plug, its edges softened.
    const ck: Vector2[] = [];
    const cr = 0.026, cy0 = 0.048, cy1 = 0.076, rr = 0.004;
    ck.push(new Vector2(0, cy0));
    for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; ck.push(new Vector2(cr - rr + Math.cos(a) * rr, cy0 + rr + Math.sin(a) * rr)); }
    for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; ck.push(new Vector2(cr - rr + Math.cos(a) * rr, cy1 - rr + Math.sin(a) * rr)); }
    ck.push(new Vector2(0, cy1));
    const cork = new LatheGeometry(ck, 32);
    const raw = lch(0.62, 0.07, 65);
    const corkM = cookMat({ raw, cooked: raw.clone().multiply({ r: 0.964, g: 0.928, b: 0.892 }), rough: 0.85, noise: 0.12, noiseScale: 200 });
    body.add(new Mesh(cork, corkM.mat));

    // The bolt: six straight links from the cork to the floor.
    // Each link is a unit cylinder; the shader places it between two joints.
    const unit = new CylinderGeometry(1, 1, 1, 6, 1, false);
    unit.translate(0, 0.5, 0);
    const bolt = new BufferGeometry();
    {
      const up = unit.attributes.position.array, ui = unit.index.array, pos: number[] = [], seg: number[] = [], idx: number[] = [];
      const nv = up.length / 3;
      for (let s = 1; s <= 6; s++) {
        for (let i = 0; i < up.length; i++) pos.push(up[i]);
        for (let i = 0; i < nv; i++) seg.push(s);
        for (let i = 0; i < ui.length; i++) idx.push(ui[i] + (s - 1) * nv);
      }
      bolt.setAttribute('position', new Float32BufferAttribute(pos, 3));
      bolt.setAttribute('seg', new Float32BufferAttribute(seg, 1));
      bolt.setIndex(idx);
    }
    // A joint of the bolt, as jarBoltD: the shape changes nine times a second.
    const T = floor(time.mul(9));
    const joint = (i) => {
      const k = select(i.lessThan(0.5), float(0), select(i.greaterThan(5.5), float(0.3), float(1)));
      return vec3(sin(i.mul(2.1).add(T.mul(1.7))).mul(0.019).mul(k), float(0.045).sub(i.mul(0.0145)), cos(i.mul(1.3).add(T.mul(2.3))).mul(0.019).mul(k));
    };
    const s = attribute('seg', 'float');
    const A = joint(s.sub(1)), d = joint(s).sub(A);
    const dn = normalize(d), nx = normalize(cross(dn, vec3(1, 0, 0))), nz = cross(dn, nx);
    const place = (r: number) => A.add(d.mul(positionLocal.y)).add(nx.mul(positionLocal.x).add(nz.mul(positionLocal.z)).mul(r));
    const bc = col3(lch(0.96, 0.08, 240));
    const core = new MeshBasicNodeMaterial();
    core.positionNode = place(0.0012);
    core.colorNode = bc.mul(3).mul(fl);
    const halo = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending });
    halo.positionNode = place(0.005);
    halo.colorNode = bc.mul(0.35).mul(fl);
    const boltG = new Group();
    boltG.name = 'bolt';
    const coreM = new Mesh(bolt, core), haloM = new Mesh(bolt, halo);
    // The shader moves the links, so the bounds on the CPU are wrong.
    coreM.frustumCulled = false;
    haloM.frustumCulled = false;
    haloM.renderOrder = 1;
    boltG.add(coreM, haloM);
    body.add(boltG);

    return {
      root,
      // Only the cork warms a little as it cooks; the glass stays clear.
      cook(t) { corkM.set(t); },
      animate(b, dt, w) {
        const pressure = w.reduced ? 0 : b.cook ** 4;
        boltG.rotation.y = pressure * b.age * 1.5;
        body.rotation.z = pressure * Math.sin(b.age * 27) * 0.085;
      },
      dispose() {
        glass.dispose(); rim.dispose(); cork.dispose(); unit.dispose(); bolt.dispose();
        gm.dispose(); corkM.mat.dispose(); core.dispose(); halo.dispose();
      },
    };
  },
};
