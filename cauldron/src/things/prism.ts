// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A prism: a glass bar of equal triangles along x.
// White light enters at one end and fans out into a spectrum.
import { ExtrudeGeometry, Group, Mesh, MeshPhysicalNodeMaterial, Shape } from 'three/webgpu';
import { Fn, float, vec3, sin, atan, abs, fract, mix, clamp, max, min, time, positionGeometry } from 'three/tsl';
import { lch, col3 } from './lib.ts';
import type { ThingModule } from './types.ts';

const ss = (a, b, x) => { const t = clamp(float(x).sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
// The spectrum: red to violet as h goes 0 to 1.
const spectrum = (h) => clamp(abs(fract(vec3(h, h, h).mul(0.83).add(vec3(0, 0.333, 0.667))).mul(6).sub(3)).sub(1), 0, 1);

// The SDF triangle has inradius 0.03; the bevel adds the last 0.0025.
const BEVEL = 0.0025, IN = 0.03 - BEVEL, HALF = 0.092;

export const thing: ThingModule = {
  id: 'prism',
  build() {
    // The cross-section in (z, y): apex up, base at y = -0.03.
    const sh = new Shape();
    sh.moveTo(0, 2 * IN);
    sh.lineTo(-IN * Math.sqrt(3), -IN);
    sh.lineTo(IN * Math.sqrt(3), -IN);
    sh.closePath();
    const depth = 2 * (HALF - BEVEL);
    const geo = new ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 1 });
    geo.translate(0, 0, -depth / 2);
    // The extrusion runs along z; the bar runs along x.
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();

    const mat = new MeshPhysicalNodeMaterial({ transmission: 1, thickness: 0.05, ior: 1.5, roughness: 0.02, metalness: 0, dispersion: 0.5 });
    mat.colorNode = col3(lch(0.85, 0.02, 220));
    mat.emissiveNode = Fn(() => {
      const p = positionGeometry;
      // At an edge, the middle face distance also nears zero.
      const fa = p.z.mul(0.8660254).add(p.y.mul(0.5)).sub(0.03), fb = p.z.mul(-0.8660254).add(p.y.mul(0.5)).sub(0.03), fc = p.y.negate().sub(0.03);
      const mid = max(min(fa, fb), min(max(fa, fb), fc));
      const ed = ss(-0.004, 0, mid).add(ss(0.088, 0.092, p.x.abs()).mul(ss(-0.004, 0, max(max(fa, fb), fc))));
      // White light enters at one end and splits across the bar.
      const fx = p.x.add(0.09), fy = p.y.sub(0.01).add(sin(time.mul(0.7)).mul(0.004));
      const an = atan(fy, fx), h = an.add(0.05).div(0.35);
      const fan = ss(0, 0.08, h).mul(ss(1, 0.92, h)).mul(ss(0.02, 0.12, fx));
      let e = spectrum(h).mul(fan).mul(0.9);
      // A fainter reflection of the fan, folded back off the far face.
      const h2 = an.negate().add(0.05).div(0.35);
      e = e.add(spectrum(h2).mul(ss(0, 0.08, h2)).mul(ss(1, 0.92, h2)).mul(ss(0.08, 0.16, fx)).mul(0.3));
      // Bright edges with a thin rainbow fringe.
      return e.add(mix(vec3(1, 1, 1), spectrum(fract(p.x.mul(4))), 0.35).mul(clamp(ed, 0, 1)).mul(0.6));
    })();

    const root = new Group();
    root.add(new Mesh(geo, mat));
    return {
      root,
      // The prism does not cook.
      cook() {},
      animate(b, dt, w) {
        const roll = w.reduced ? 0 : Math.tanh(b.vx * Math.sin(b.yaw) + b.vz * Math.cos(b.yaw));
        root.rotation.x += (roll * 1.1 - root.rotation.x) * -Math.expm1(-dt * 5);
      },
      dispose() { geo.dispose(); mat.dispose(); },
    };
  },
};
