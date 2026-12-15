// @ts-check
// Sonder: the night sky over the towers.
// The sky is shared/sky.js: skyAt() for the palette, SKY for the shader.
// Sonder adds the city's warm glow, on the horizon and on the undersides of the clouds.
import { Mesh, SphereGeometry, ShaderMaterial, BackSide, Vector3 } from 'three';
import { SKY, skyAt } from '../shared/sky.js';
import { pruneGLSL } from '../shared/glsl-prune.js';

/**
 * The clock hour at a point in the night, 0 (dusk) to 1 (3 a.m.).
 * @param {number} n
 */
export const hourOf = n => (19.6 + Math.min(1, Math.max(0, n)) * 7.4) % 24;

const VS = /* glsl */`
varying vec3 vD;
void main() {
  vD = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position.z = gl_Position.w;
}`;
const FS = /* glsl */`
uniform vec3 uSun, uMoon, uZen, uMid, uBand, uAnti, uGlow, uFogC, uLit, uShade;
uniform float uStars, uNight, uT, uSolid, uCover, uCloudGlow, uClouds;
varying vec3 vD;
${SKY}
void main() {
  vec3 d = normalize(vD);
  vec3 c = skSky(d, uSun, uZen, uMid, uBand, uAnti, uStars, uT);
  c = mix(c, skNight(d, uMoon) + skStarField(d, uT) * uStars * 0.12, uNight);
  // The city's sodium glow sits low over the towers.
  float up = max(d.y, 0.0);
  c += uGlow * (exp(-up * 9.0) * 0.8 + exp(-up * 2.5) * 0.2);
  // The cloud sheet: the city lights it from below, most over the near streets.
  vec4 cl = skClouds(d, uSun, uT, uCover * uClouds, uLit, uShade);
  c = mix(c, cl.rgb + uGlow * uCloudGlow * (0.45 + 0.55 * cl.a) * (0.5 + 0.5 * exp(-up * 3.0)), cl.a);
  // Below the horizon the haze takes over.
  c = mix(uFogC, c, smoothstep(-0.03, 0.04, d.y));
  // In the mirrored city, alpha 0 marks open sky.
  gl_FragColor = vec4(c, d.y > 0.0 ? uSolid : 1.0);
}`;

/**
 * The sky dome.
 * @param {(o: any) => any} keep
 * @param {{ uFogC: { value: Vector3 } }} U
 */
export function makeSky(keep, U) {
  const v = () => ({ value: new Vector3() });
  const u = {
    uSun: v(), uMoon: { value: new Vector3(0.55, 0.32, -0.77).normalize() }, uZen: v(), uMid: v(), uBand: v(), uAnti: v(), uGlow: v(),
    uFogC: U.uFogC, uStars: { value: 1 }, uNight: { value: 0 }, uT: { value: 0 }, uSolid: { value: 1 },
    uLit: v(), uShade: v(), uCover: { value: 0 }, uCloudGlow: { value: 1 },
    // 0 drops the clouds, on the low tier.
    uClouds: { value: 1 },
  };
  const mesh = new Mesh(keep(new SphereGeometry(1, 32, 16)), keep(new ShaderMaterial({ vertexShader: VS, fragmentShader: pruneGLSL(FS), uniforms: u, side: BackSide, depthWrite: false, fog: false })));
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return {
    mesh, u,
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
  };
}
