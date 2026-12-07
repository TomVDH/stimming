// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The ring layer past the blocks: a lit floor out to the horizon.
// A slab seen at a slant: it fills in as the view grazes it.
import { CircleGeometry, CustomBlending, DoubleSide, Mesh, MeshBasicNodeMaterial, OneMinusSrcAlphaFactor, SrcAlphaFactor, type Vector3 } from 'three/webgpu';
import { abs, cameraPosition, exp, float, length, max, modelWorldMatrixInverse, mx_fractal_noise_float, normalize, positionLocal, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';

// The floor's radius, in metres.
const FAR = 60000;
// The floor fades in over this band, where the blocks thin out, in metres.
const IN0 = 420, IN1 = 590;

// tau: the layer's optical depth; albedo: the ring's colour.
export function makeRingFloor(tau: number, albedo: [number, number, number]) {
  // The Sun's direction and its light, in the floor's frame.
  const sunL = uniform(vec3(0, -1, 0)), gain = uniform(1);
  // The way out from Saturn, in the floor's plane.
  const out = uniform(vec2(1, 0));
  const p = positionLocal;
  const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz;
  const mu = max(abs(normalize(eye.sub(p)).y), 0.002), mu0 = max(abs(sunL.y), 0.01);
  // Across and along the orbit, in metres.
  const u = p.x.mul(out.x).add(p.z.mul(out.y)), v = p.z.mul(out.x).sub(p.x.mul(out.y));
  // Wakes near the eye, ringlets far out: both long along the orbit.
  const wake = mx_fractal_noise_float(vec3(u.div(40), v.div(160), 0), 3, 2, 0.5);
  const band = mx_fractal_noise_float(vec3(u.div(2500), v.div(60000), 7), 4, 2, 0.6);
  const clump = wake.mul(0.5).add(band.mul(0.9)).add(1).max(0.15);
  const t = float(tau).mul(clump);
  // A slab's lit face, single scatter: mu0 / (mu + mu0) of the light it stops.
  const slab = mu0.div(mu.add(mu0)).mul(float(1).sub(exp(t.mul(mu.add(mu0).div(mu.mul(mu0))).negate())));
  const cover = float(1).sub(exp(t.div(mu).negate()));
  // The blend scales by the cover, so the colour is the light over the cover.
  // Ringlets differ in brightness too: at a graze only that shows.
  const shine = band.mul(0.45).add(wake.mul(0.15)).add(1);
  const colour = vec3(...albedo).mul(shine).mul(slab).mul(gain).div(cover.max(1e-3));
  const alpha = cover.mul(smoothstep(IN0, IN1, length(p.xz)));
  const material = new MeshBasicNodeMaterial({ transparent: false, depthTest: false, depthWrite: false, side: DoubleSide });
  // Custom blending holds in the opaque pass, where normal blending turns off.
  Object.assign(material, { blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor });
  material.colorNode = colour;
  material.opacityNode = alpha;
  const geometry = new CircleGeometry(FAR, 96);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  // After the planet, before the blocks: it hides the planet under the horizon.
  mesh.renderOrder = 1;
  return {
    mesh,
    // sun: the Sun's direction in the floor's frame.
    // out: the way out from Saturn, in the floor's frame.
    light(sun: Vector3, k: number, outX: number, outZ: number) { sunL.value.copy(sun); gain.value = k; out.value.set(outX, outZ); },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
