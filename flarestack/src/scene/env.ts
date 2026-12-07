// The sky as an environment map, so steel and paint reflect the sky they stand in.
// A free module: a gradient dome, prefiltered for PBR, on the day's palette.
import { BackSide, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three';

const FS = /* glsl */`
uniform vec3 uZen, uMid, uBand, uCloud, uSea, uSun, uSunCol;
uniform float uCover;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec3 sky = mix(uBand, uMid, smoothstep(0.0, 0.25, d.y));
  sky = mix(sky, uZen, smoothstep(0.25, 1.0, d.y));
  // Cloud cover greys the dome; it stays brighter towards the zenith.
  sky = mix(sky, uCloud * (0.75 + 0.35 * d.y), uCover * smoothstep(-0.02, 0.15, d.y));
  // The sun's glow through the cloud; the key light draws the sun itself.
  sky += uSunCol * pow(max(dot(d, uSun), 0.0), 6.0) * (0.15 + 0.25 * (1.0 - uCover));
  // Below the horizon the sea mirrors a dimmer band.
  vec3 sea = mix(uBand * 0.45, uSea, smoothstep(0.0, -0.25, d.y));
  gl_FragColor = vec4(d.y >= 0.0 ? sky : sea, 1.0);
}`;

export interface EnvLook {
  zen: Color; mid: Color; band: Color; cloud: Color; sea: Color;
  sun: Vector3; sunCol: Color; cover: number;
}

/** Builds the dome; update() bakes it again and returns the new texture. */
export function makeEnv(renderer: WebGLRenderer) {
  const U = {
    uZen: { value: new Color() }, uMid: { value: new Color() }, uBand: { value: new Color() },
    uCloud: { value: new Color() }, uSea: { value: new Color() },
    uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color() }, uCover: { value: 0 },
  };
  const dome = new Mesh(new SphereGeometry(50, 32, 16), new ShaderMaterial({
    uniforms: U, side: BackSide, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: FS,
  }));
  const scene = new Scene();
  scene.add(dome);
  const pmrem = new PMREMGenerator(renderer);
  let target: WebGLRenderTarget | null = null;
  function update(l: EnvLook): Texture {
    U.uZen.value.copy(l.zen); U.uMid.value.copy(l.mid); U.uBand.value.copy(l.band);
    U.uCloud.value.copy(l.cloud); U.uSea.value.copy(l.sea);
    U.uSun.value.copy(l.sun); U.uSunCol.value.copy(l.sunCol); U.uCover.value = l.cover;
    const next = pmrem.fromScene(scene, 0, 0.1, 100);
    target?.dispose();
    target = next;
    return next.texture;
  }
  return { update };
}
