// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A slow clock: a flat pocket watch.
// Gold case, raised bezel, knurled crown and flat bow ring.
// 12 o'clock faces the crown at +x; the hands turn with time.
import { CircleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshPhysicalNodeMaterial, TorusGeometry, Vector2 } from 'three/webgpu';
import { Fn, float, vec2, sin, cos, atan, floor, fract, mix, clamp, min, max, step, time, positionGeometry } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';

const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const TAU = 6.2832;
// rot2 as in index.html: turns q anticlockwise by a.
const rot = (q, a) => vec2(q.x.mul(cos(a)).sub(q.y.mul(sin(a))), q.x.mul(sin(a)).add(q.y.mul(cos(a))));
// watchHand: distance to a hand that tapers to its tip.
function watchHand(q0, ang, tail: number, tip: number, w: number) {
  const q = rot(q0, ang);
  const t = clamp(q.x, tail, tip);
  return vec2(q.x.sub(t), q.y).length().sub(float(1).sub(ss(tail, tip, q.x).mul(0.6)).mul(w));
}

export const thing: ThingModule = {
  id: 'clock',
  build() {
    const gold = col3(lch(0.78, 0.13, 85));

    // The case: a rounded disc, radius 0.068, half-height 0.016.
    const prof: Vector2[] = [new Vector2(0, -0.016)];
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; prof.push(new Vector2(0.062 + 0.006 * Math.cos(a), -0.01 + 0.006 * Math.sin(a))); }
    for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; prof.push(new Vector2(0.062 + 0.006 * Math.cos(a), 0.01 + 0.006 * Math.sin(a))); }
    prof.push(new Vector2(0, 0.016));
    const caseG = new LatheGeometry(prof, 96);
    const caseM = new MeshPhysicalNodeMaterial({ roughness: 0.2, metalness: 0 });
    caseM.colorNode = Fn(() => {
      const p = positionGeometry, r = p.xz.length(), a = atan(p.z, p.x);
      // The back: engraved wavy rings.
      const eng = sin(r.mul(900).add(sin(a.mul(8)).mul(3))).mul(0.12).add(0.88);
      return gold.mul(mix(float(1), eng, step(p.y, -0.008)));
    })();

    // The bezel, the crown and the bow are plain gold.
    const trimM = new MeshPhysicalNodeMaterial({ roughness: 0.2, metalness: 0 });
    trimM.colorNode = gold;
    const bezelG = new TorusGeometry(0.0585, 0.0032, 10, 96);
    bezelG.rotateX(Math.PI / 2);
    bezelG.translate(0, 0.0155, 0);
    // The crown: a knurled stub along x.
    const crownG = new CylinderGeometry(0.014, 0.014, 0.03, 48, 1);
    const cp = crownG.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), z = cp.getZ(i), k = 1 - 0.0006 / 0.014 * Math.sin(Math.atan2(z, x) * 24);
      cp.setXYZ(i, x * k, cp.getY(i), z * k);
    }
    crownG.computeVertexNormals();
    crownG.rotateZ(-Math.PI / 2);
    crownG.translate(0.078, 0, 0);
    const bowG = new TorusGeometry(0.016, 0.0042, 12, 48);
    bowG.rotateX(Math.PI / 2);
    bowG.translate(0.1, 0, 0);

    // The face: cream enamel with track, bars, seconds dial and hands.
    const faceG = new CircleGeometry(0.054, 96);
    faceG.rotateX(-Math.PI / 2);
    faceG.translate(0, 0.0162, 0);
    const faceM = new MeshPhysicalNodeMaterial({ roughness: 0.05, metalness: 0 });
    faceM.colorNode = Fn(() => {
      const q = positionGeometry.xz, r = q.length(), a = atan(q.y, q.x);
      const dark = col3(lch(0.25, 0.02, 60));
      let c = col3(lch(0.94, 0.025, 85));
      // The minute track: two thin rings and sixty ticks.
      const tr = min(r.sub(0.0505).abs(), r.sub(0.0525).abs());
      const tk = step(0.0505, r).mul(step(r, 0.0525)).mul(ss(0.08, 0, fract(a.div(TAU).mul(60)).sub(0.5).abs().sub(0.42)));
      c = mix(c, dark, max(ss(0.0005, 0, tr), tk));
      // Hour bars, bolder at 12, 3, 6 and 9.
      const hf = fract(a.div(TAU).mul(12).add(0.5)).sub(0.5);
      const big = step(fract(a.div(TAU).mul(4).add(0.5)).sub(0.5).abs(), 0.03);
      const bar = step(0.04, r).mul(step(r, 0.049)).mul(ss(big.mul(0.03).add(0.03), big.mul(0.03).add(0.015), hf.abs()));
      c = mix(c, col3(lch(0.2, 0.02, 60)), bar);
      // The small seconds dial at 6, ticking once a second.
      const sd2 = q.sub(vec2(-0.027, 0));
      c = mix(c, col3(lch(0.3, 0.02, 60)), ss(0.0005, 0, sd2.length().sub(0.011).abs()));
      const sh = watchHand(sd2, floor(time).mul(-0.10472), -0.002, 0.009, 0.0006);
      // The hands: hour with a round tip, then minute.
      const ha = time.mul(-0.05);
      const hh = min(watchHand(q, ha, -0.006, 0.027, 0.0022), rot(q, ha).sub(vec2(0.021, 0)).length().sub(0.0042));
      const mh = watchHand(q, time.mul(-0.6), -0.008, 0.045, 0.0014);
      c = mix(c, col3(lch(0.22, 0.09, 265)), ss(0.0004, -0.0002, min(min(hh, mh), sh)));
      // A gold cap at the centre.
      return mix(c, gold, ss(0.0028, 0.002, r));
    })();

    const root = new Group();
    root.add(new Mesh(caseG, caseM), new Mesh(bezelG, trimM), new Mesh(crownG, trimM), new Mesh(bowG, trimM), new Mesh(faceG, faceM));
    const geos = [caseG, bezelG, crownG, bowG, faceG], mats = [caseM, trimM, faceM];
    return {
      root,
      // The slow clock does not cook.
      cook() {},
      dispose() { geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); },
    };
  },
};
