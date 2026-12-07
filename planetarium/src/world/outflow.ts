// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// WASP-12b's outflow: gas leaves the side toward its star and leads the planet on its orbit.
// Hubble saw the escaping gas in 2010 (Fossati); the stream's shape follows Lai and others (2010).
// The gas shows in ultraviolet light; here it is a faint glow in its star's light.
import { AdditiveBlending, CatmullRomCurve3, DoubleSide, Mesh, MeshBasicNodeMaterial, Quaternion, TubeGeometry, Vector3 } from 'three/webgpu';
import { abs, dot, float, mx_fractal_noise_float, normalView, positionViewDirection, pow, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import { hue, type Star } from './stars.ts';

// The inner Lagrange point's distance, in the planet's radii.
const L1 = 1.76;
// The gas's speed, in the planet's radii a true second: about 30 km/s.
const FLOW = 2e-4;
// The glow's peak, against a day side near 1.
const PEAK = 0.035;

// sunDir: the star's direction in the scene; axis: the world's axis; dir: the orbit's sense, +1 or -1.
export function makeOutflow(star: Star, sunDir: Vector3, axis: [number, number, number], dir: number) {
  const ax = new Vector3(...axis);
  // The globe's group turns its y onto the axis; the stream is drawn in the group's own space.
  const back = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), ax).invert();
  const s = sunDir.clone().applyQuaternion(back).setY(0).normalize();
  // The orbit's leading direction: the axis crossed with the line from the star.
  const v = new Vector3(0, 1, 0).cross(s.clone().negate()).multiplyScalar(dir);
  const at = (a: number, b: number) => s.clone().multiplyScalar(a).add(v.clone().multiplyScalar(b));
  const curve = new CatmullRomCurve3([at(0.9, 0), at(L1, 0.15), at(2.9, 1.1), at(4.1, 2.8), at(5, 5)]);
  const geometry = new TubeGeometry(curve, 96, 1, 24, false);
  // The tube widens along its length: from 0.15 to 1.1 radii.
  const p = geometry.attributes.position, n = geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 25) / 96, w = 0.15 + 0.95 * t ** 1.3;
    const c = curve.getPointAt(Math.min(t, 1));
    p.setXYZ(i, c.x + n.getX(i) * w, c.y + n.getY(i) * w, c.z + n.getZ(i) * w);
  }
  const u = { t: uniform(0), peak: uniform(PEAK) };
  const h = hue(star.tK);
  const along = uv().x;
  // The gas thins as it spreads, and starts soft at the surface.
  const fade = smoothstep(0, 0.08, along).mul(pow(float(1).sub(along), 1.6));
  // The tube's edge is soft: a volume, not a skin.
  const core = pow(abs(dot(normalView, positionViewDirection)), 3);
  // Clumps ride outward with the gas.
  const clump = mx_fractal_noise_float(vec2(along.mul(9).sub(u.t.mul(FLOW * 1.5)), uv().y.mul(6)), 4, 2, 0.55).mul(1.4).add(0.45).max(0).pow(2);
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  material.colorNode = vec3(h[0], h[1], h[2]).mul(u.peak).mul(fade).mul(core).mul(clump);
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 1;
  return {
    mesh, u,
    // Moves the gas on to true time s, in seconds.
    update(t: number) { u.t.value = t; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

export type Outflow = ReturnType<typeof makeOutflow>;
