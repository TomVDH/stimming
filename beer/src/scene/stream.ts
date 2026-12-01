// The stream: a tube swept along the jet's parabola each frame.
// three's physical transmission bends the scene behind it; absorption colours it like the beer.
// Capillary ripples run down it and grow into beads; each glug sends a bulge down it.
// The same as streamGeometry(), updateStream() and the liquid material at c1e9e727.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, FrontSide, Matrix3, Matrix4, Mesh, MeshPhysicalNodeMaterial, Vector3, type Texture } from 'three/webgpu';
import { smooth } from '../util.ts';

// SN rings of SR vertices; positions and normals are rewritten each frame.
const SN = 64, SR = 16, G = 981;

/** The jet in the room: lip point, launch velocity, flight time to the beer, lip width. */
export type Jet = { lip: Vector3; v0: Vector3; T: number; w0: number; glug: number; choke: number; flow: number };

function streamGeometry(): BufferGeometry {
  const g = new BufferGeometry(), idx: number[] = [], n = (SN + 1) * (SR + 1);
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage));
  for (let i = 0; i < SN; i++) for (let j = 0; j < SR; j++) { const k = i * (SR + 1) + j, k2 = k + SR + 1; idx.push(k, k + 1, k2, k + 1, k2 + 1, k2); }
  g.setIndex(idx);
  return g;
}

export function createStream(barEnv: Texture) {
  // The stream reflects the dark bar: thin bright edges, a clear body.
  const liquid = new MeshPhysicalNodeMaterial({
    // Thin absorption: the jet is clear gold, not an opaque ribbon.
    color: 0xffffff, roughness: 0.02, metalness: 0, transmission: 1, ior: 1.33, thickness: 0.8,
    attenuationColor: new Color(1, 0.7, 0.2), attenuationDistance: 1.2, specularIntensity: 1,
    envMap: barEnv, envMapIntensity: 2.2, side: FrontSide,
  });
  const geo = streamGeometry();
  const mesh = new Mesh(geo, liquid);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  // Drawn again after the glass: it shows wherever no glass is in front of it.
  const liquidTop = liquid.clone();
  const top = new Mesh(geo, liquidTop);
  top.frustumCulled = false;
  top.renderOrder = 6;
  const _p0 = new Vector3(), _v0 = new Vector3();
  return {
    mesh, top,
    // tint: a finger of the beer, as light sees it. lamp: the lamp colour.
    look(tint: number[], lamp: number[]) {
      for (const m of [liquid, liquidTop]) {
        m.attenuationColor.setRGB(tint[0], tint[1], tint[2]);
        // Lamp light scattered inside the jet: a soft glow in the beer's colour.
        m.emissive.setRGB(lamp[0] * tint[0] * 0.14, lamp[1] * tint[1] * 0.14, lamp[2] * tint[2] * 0.14);
      }
    },
    // Sweep the tube along the jet: straight inside the neck, then a parabola to the beer.
    // The jet thins as it speeds up; it leaves the lip flat and wide, then rounds off.
    update(jet: Jet, w2g: Matrix4, rW2G: Matrix3, grav: Vector3, time: number) {
      const P = geo.attributes.position.array as Float32Array, Nn = geo.attributes.normal.array as Float32Array;
      _p0.copy(jet.lip).applyMatrix4(w2g);
      _v0.copy(jet.v0).applyMatrix3(rW2G);
      const gx = grav.x * G, gy = grav.y * G, sp0 = Math.max(_v0.length(), 1), r0 = jet.w0 * 0.5;
      // The tube starts just inside the lip, so no tail shows beside the neck.
      const tBack = -0.3 / sp0, T = Math.max(jet.T, 0.02);
      let k = 0;
      for (let i = 0; i <= SN; i++) {
        const u = i / SN, t = tBack + (T - tBack) * u, tf = Math.max(t, 0);
        const cx = _p0.x + _v0.x * t + 0.5 * gx * tf * tf, cy = _p0.y + _v0.y * t + 0.5 * gy * tf * tf, cz = _p0.z;
        const vx = _v0.x + gx * tf, vy = _v0.y + gy * tf, sp = Math.max(Math.hypot(vx, vy), 1);
        const tx = vx / sp, ty = vy / sp;
        // The frame: B is the lip's width (z); N is across the jet in its plane.
        const nx = -ty, ny = tx;
        let r = Math.max(r0 * Math.sqrt(sp0 / sp), 0.05);
        // Where it lands it spreads a little into the head.
        const f = smooth(0.88, 1, u); r *= 1 + 0.7 * f * f;
        // Flat at the lip; then a slow twist, as a falling stream has.
        const e = 0.22 * Math.exp(-tf * 45) + 0.08 * Math.exp(-tf * 7) * Math.sin(tf * 75 + 0.5 * Math.sin(time * 5));
        // Capillary ripples run down the jet and grow into beads as it falls.
        const bead = 0.1 * smooth(0.03, 0.16, tf) * Math.sin(tf * 260 - time * 38 + 0.6 * Math.sin(time * 3.1));
        r *= 1 + bead + 0.02 * smooth(0.02, 0.08, tf) * Math.sin(tf * 610 - time * 70);
        // Each glug sends a bulge down the stream: it left the neck as air gulped in.
        const gp = Math.sin(Math.PI * 2 * (jet.glug - tf * (4 + 3 * jet.flow)));
        r *= 1 + (0.08 + 0.3 * jet.choke) * Math.max(gp, 0) ** 2;
        const a = r * (1 + e), b = r / (1 + e);
        for (let j = 0; j <= SR; j++) {
          const th = j / SR * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
          P[k] = cx + nx * c * b; P[k + 1] = cy + ny * c * b; P[k + 2] = cz + sn * a;
          const mx = nx * c / b, my = ny * c / b, mz = sn / a;
          const ml = Math.hypot(mx, my, mz) || 1;
          Nn[k] = mx / ml; Nn[k + 1] = my / ml; Nn[k + 2] = mz / ml;
          k += 3;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.normal.needsUpdate = true;
    },
  };
}
