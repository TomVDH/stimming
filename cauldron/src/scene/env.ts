// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The room as a reflection: today's env() baked once into an environment map,
// so every PBR thing and the paddle mirror the dark room, the fire low down and the lamp.
import { Fn, vec3, positionLocal, normalize, mix, smoothstep, exp, max, pow, dot } from 'three/tsl';
import { BackSide, Mesh, MeshBasicNodeMaterial, PMREMGenerator, Scene, SphereGeometry, Vector3, type WebGPURenderer } from 'three/webgpu';

// The lamp's direction and colour, and the fire's colour at heat 0.5, as today.
const KEY = new Vector3(-0.12, 0.45, -0.72).normalize();
const KEYCOL = vec3(1.2, 1.02, 0.82).mul(0.8);
const FIRE = vec3(1, 0.42, 0.12).mul(0.9);

export async function bakeEnv(renderer: WebGPURenderer, scene: Scene) {
  const room = new Scene();
  const mat = new MeshBasicNodeMaterial({ side: BackSide });
  mat.colorNode = Fn(() => {
    const r = normalize(positionLocal);
    // A dark sky, warmer low down; firelight on the smoke; below the horizon, the fire.
    const c = mix(vec3(0.04, 0.028, 0.03), vec3(0.008, 0.009, 0.02), smoothstep(-0.1, 0.6, r.y)).toVar();
    c.addAssign(FIRE.mul(0.1).mul(exp(max(r.y, 0).mul(-4))));
    c.assign(mix(c, FIRE.mul(0.15), smoothstep(0, -0.4, r.y)));
    // The lamp: a bright core in a wide glow.
    const k = max(dot(r, vec3(KEY.x, KEY.y, KEY.z)), 0);
    return c.add(KEYCOL.mul(pow(k, 120).mul(7).add(pow(k, 16).mul(0.04))));
  })();
  room.add(new Mesh(new SphereGeometry(10, 64, 32), mat));
  const pmrem = new PMREMGenerator(renderer);
  const rt = await pmrem.fromSceneAsync?.(room, 0, 0.1, 20) ?? pmrem.fromScene(room, 0, 0.1, 20);
  scene.environment = rt.texture;
  pmrem.dispose();
}
