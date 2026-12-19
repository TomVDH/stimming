// @ts-check
// Sonder on WebGPU: the night sky dome, the TSL twin of ../sky.js.
// The maths is shared/sky-tsl.js; this file adds the city's warm glow and the clouds' underlight.
// It imports no three.js code: the page passes THREE and TSL.
import { makeSkyTSL } from '../../shared/sky-tsl.js';
import { skyAt } from '../../shared/sky.js';

/**
 * The clock hour at a point in the night, 0 (dusk) to 1 (3 a.m.).
 * @param {number} n
 */
export const hourOf = n => (19.6 + Math.min(1, Math.max(0, n)) * 7.4) % 24;

/**
 * The height haze as a TSL function: haze(cam, P, density, height) gives 0 to 1.
 * Far towers and the ground import this one twin.
 * @param {any} TSL
 */
export const makeHaze = TSL => makeSkyTSL(TSL).haze;

/**
 * The sky dome.
 * @param {any} THREE The three/webgpu namespace.
 * @param {any} TSL The three/tsl namespace.
 * @param {{ uFogC: any }} U The page's uniforms; the sky reads the haze colour.
 * @param {{ octaves?: number }} [opts] octaves: 5 high tier, 3 low tier.
 */
export function makeSky(THREE, TSL, U, opts = {}) {
  const { uniform, Fn, vec3, vec4, float, normalize, max, mix, exp, smoothstep, select, positionLocal, cameraPosition, cameraProjectionMatrix, cameraViewMatrix } = TSL;
  const S = makeSkyTSL(TSL);
  const v3 = (x = 0, y = 0, z = 0) => uniform(new THREE.Vector3(x, y, z));
  const u = {
    uSun: v3(), uMoon: uniform(new THREE.Vector3(0.55, 0.32, -0.77).normalize()), uZen: v3(), uMid: v3(), uBand: v3(), uAnti: v3(), uGlow: v3(),
    uLit: v3(), uShade: v3(), uStars: uniform(1), uNight: uniform(0), uT: uniform(0), uSolid: uniform(1),
    uCover: uniform(0), uCloudGlow: uniform(1),
    // 0 drops the clouds, on the low tier.
    uClouds: uniform(1),
  };
  const octaves = opts.octaves ?? 5;

  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  // The dome follows the eye and sits on the far plane.
  const world = vec4(positionLocal.add(cameraPosition), 1);
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix).mul(world);
  material.vertexNode = vec4(clip.x, clip.y, clip.w, clip.w);
  material.fragmentNode = Fn(() => {
    const d = normalize(positionLocal);
    let c = S.sky(d, u.uSun, u.uZen, u.uMid, u.uBand, u.uAnti, u.uStars, u.uT);
    c = mix(c, S.night(d, u.uMoon).add(S.starField(d, u.uT).mul(u.uStars).mul(0.12)), u.uNight);
    // The city's sodium glow sits low over the towers.
    const up = max(d.y, 0);
    c = c.add(u.uGlow.mul(exp(up.mul(-9)).mul(0.8).add(exp(up.mul(-2.5)).mul(0.2))));
    // The cloud sheet: the city lights it from below, most over the near streets.
    const cl = S.clouds(d, u.uSun, u.uT, u.uCover.mul(u.uClouds), u.uLit, u.uShade, octaves);
    const under = u.uGlow.mul(u.uCloudGlow).mul(cl.a.mul(0.55).add(0.45)).mul(exp(up.mul(-3)).mul(0.5).add(0.5));
    c = mix(c, cl.rgb.add(under), cl.a);
    // Below the horizon the haze takes over.
    c = mix(U.uFogC, c, smoothstep(-0.03, 0.04, d.y));
    // In the mirrored city, alpha 0 marks open sky.
    return vec4(c, select(d.y.greaterThan(0), u.uSolid, 1));
  })();

  const object = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), material);
  object.frustumCulled = false;
  object.renderOrder = -1;
  object.name = 'sky';
  return {
    object, uniforms: u, material,
    /**
     * Sets the sky for a point in the night.
     * @param {number} n 0 dusk to 1 at 3 a.m.
     * @param {{ glow: number, stars: number, cover: number, cloudGlow: number }} look
     * @param {number} [hour] The clock hour, when it is not the night's own.
     * @returns {ReturnType<typeof skyAt>} The palette, for the lights.
     */
    set(n, look, hour = hourOf(n)) {
      const s = skyAt(hour);
      u.uSun.value.fromArray(s.sun);
      u.uZen.value.fromArray(s.zen); u.uMid.value.fromArray(s.mid); u.uBand.value.fromArray(s.band); u.uAnti.value.fromArray(s.anti);
      u.uStars.value = s.stars * look.stars;
      u.uLit.value.fromArray(s.cloudLit); u.uShade.value.fromArray(s.cloudShade);
      u.uCover.value = look.cover; u.uCloudGlow.value = look.cloudGlow;
      // The navy night comes in once the blue hour has gone.
      u.uNight.value = Math.min(1, Math.max(0, (n - 0.1) / 0.4)) * 0.6;
      // Fewer lights late at night: a dimmer glow.
      u.uGlow.value.set(0.05, 0.022, 0.008).multiplyScalar(look.glow * (1 - 0.45 * n) * (1 - s.day));
      return s;
    },
    /**
     * Runs the clock of the stars and clouds.
     * @param {number} dt Seconds since the last frame.
     */
    update(dt) { u.uT.value += dt; },
    dispose() { object.geometry.dispose(); material.dispose(); },
  };
}
