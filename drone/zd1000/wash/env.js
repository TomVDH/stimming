// The street in a cube: sky and towers drawn once, then every pane mirrors it.
// The towers run the same at every height, so one capture serves the whole climb:
// a lookup treats the cube's centre as level with the pane.
// A reflected ray meets the street's front plane; the cube is read toward that point, so the parallax holds.
// The cube keeps its mips: dirt and water read it blurred, as Sonder's panes do.
import * as THREE from 'three/webgpu';
import { Fn, cubeTexture, vec3, float, min, max } from 'three/tsl';

const { Scene, DirectionalLight, CubeRenderTarget, CubeCamera, HalfFloatType, LinearMipmapLinearFilter } = THREE;

// The capture point in world metres (x, z) and the street's front plane (z).
export const STREET = { x: 15, z: 12, front: 31 };

/**
 * @param {import('three/webgpu').WebGPURenderer} renderer
 * @param {{ size?: number, objects: any[], environment?: any, envK?: number, fogNode?: any, sun?: { dir: any, color: any, intensity: number } }} o
 *   objects: the sky and the street, built for this cube alone; disposed after the capture.
 */
export function createCityEnv(renderer, { size = 1024, objects, environment = null, envK = 1, fogNode = null, sun = undefined }) {
  const scene = new Scene();
  scene.environment = environment;
  scene.environmentIntensity = envK;
  scene.fogNode = fogNode;
  scene.add(...objects);
  if (sun) {
    const light = new DirectionalLight(sun.color, sun.intensity);
    light.position.copy(sun.dir).multiplyScalar(100);
    scene.add(light);
  }
  const rt = new CubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const cam = new CubeCamera(0.5, 4000, rt);
  cam.position.set(STREET.x, 0, STREET.z);
  cam.update(renderer, scene);
  scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });

  const mips = Math.log2(size) - 1;
  /** The light along a reflected ray from a point p; rough 0 is sharp, 1 is the blur of a wall of dirt. */
  const lookup = Fn(([p, r, rough]) => {
    const t = min(float(STREET.front).sub(p.z).div(max(r.z, 0.03)), 800.0);
    const hit = p.add(r.mul(t));
    const d = vec3(hit.x.sub(STREET.x), hit.y.sub(p.y), hit.z.sub(STREET.z));
    return cubeTexture(rt.texture, d, rough.clamp(0, 1).sqrt().mul(mips)).rgb;
  });

  return {
    texture: rt.texture,
    size,
    lookup: (p, r, rough) => lookup(p, r, rough),
    dispose() { rt.dispose(); }
  };
}
