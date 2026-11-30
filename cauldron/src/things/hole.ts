// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// Tiny black hole: a stand-in until the lensing pass comes.
// A black horizon, and a thin, bright, tilted disk of gas round it.
// Today the light pass draws it; there is no surface in sdHole.
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, MeshBasicNodeMaterial, RingGeometry, SphereGeometry } from 'three/webgpu';
import { atan, clamp, cos, exp, float, length, max, mix, mx_noise_float, positionLocal, pow, sin, smoothstep, time, vec3 } from 'three/tsl';
import { col3, lch } from './lib.ts';
import type { ThingModule } from './types.ts';

const n3 = (v) => mx_noise_float(v).mul(0.5).add(0.5);

export const thing: ThingModule = {
  id: 'hole',
  build() {
    const root = new Group();
    // The horizon, as R in the light pass.
    const R = 0.045, rO = 0.133;
    const ball = new SphereGeometry(R, 32, 20);
    const black = new MeshBasicNodeMaterial({ color: new Color(0, 0, 0) });
    root.add(new Mesh(ball, black));

    // The disk lies in its own xy plane.
    const ring = new RingGeometry(R * 1.3, 0.14, 128, 4);
    const p = positionLocal, r = length(p.xy);
    // The gas turns as one, faster close in; streaks wind round it.
    const spin = time.mul(1.6 * R * 2).div(max(r, R));
    const a = atan(p.y, p.x).sub(spin);
    const st = n3(vec3(cos(a).mul(2.5), sin(a).mul(2.5), r.div(R).mul(4)));
    const x = clamp(r.sub(R * 1.5).div(rO - R * 1.5), 0, 1);
    let dE = mix(col3(lch(0.98, 0.04, 90)).mul(1.9), col3(lch(0.7, 0.17, 55)).mul(0.8), x);
    dE = dE.mul(float(0.45).add(st.mul(0.85))).mul(smoothstep(R * 1.3, R * 1.65, r)).mul(float(1).sub(smoothstep(rO * 0.7, rO * 1.05, r)));
    // One dark lane, and one side of the turning gas burns brighter.
    dE = dE.mul(float(1).sub(exp(pow(x.sub(0.45).div(0.05), 2).negate()).mul(0.75))).mul(float(0.75).add(sin(a.add(spin)).mul(0.35)));
    const glow = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
    glow.colorNode = dE;
    const disk = new Mesh(ring, glow);
    disk.name = 'disk';
    // Near flat, tipped toward the eye, leaning 16 degrees.
    disk.rotation.set(-Math.PI / 2 + 0.22, 0, 0.28);
    disk.renderOrder = 1;
    root.add(disk);

    return {
      root,
      // A black hole does not cook.
      cook() {},
      dispose() { ball.dispose(); ring.dispose(); black.dispose(); glow.dispose(); },
    };
  },
};
