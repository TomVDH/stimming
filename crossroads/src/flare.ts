// The flare: a screen shader, not a card.
// Rays across each lens test what blocks it, so a visor or the housing hides it.
import { Color, Raycaster, Vector3 } from 'three';
import type { Mesh, Object3D, PerspectiveCamera } from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Room for the most lamps any region shows.
const N = 8;
export const flarePass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uAspect: { value: 1 },
    // Per lamp: screen x, y and the lens radius, in screen heights.
    uPos: { value: Array.from({ length: N }, () => new Vector3()) },
    uCol: { value: Array.from({ length: N }, () => new Color()) },
    // Per lamp: streak and rays, then glow.
    uK: { value: Array.from({ length: N }, () => new Vector3()) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uAspect;
    uniform vec3 uPos[${N}];
    uniform vec3 uCol[${N}];
    uniform vec3 uK[${N}];
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 add = vec3(0.0);
      for (int i = 0; i < ${N}; i++) {
        if (uK[i].x + uK[i].y <= 0.0) continue;
        vec2 d = (vUv - uPos[i].xy) * vec2(uAspect, 1.0);
        // A far lamp keeps a small flare; it never shrinks to a point.
        float s = max(uPos[i].z, 0.012);
        float r = length(d) / s;
        // A long level streak, thin and soft.
        float streak = exp(-abs(d.y) / s * 5.0) * exp(-abs(d.x) / s * 0.11);
        // Six thin rays from the aperture blades.
        float a = atan(d.y, d.x);
        float rays = pow(abs(cos(a * 3.0)), 160.0) * exp(-r * 0.3);
        // Light scattered in the air round the lamp.
        float glow = exp(-r * r * 0.12) * 0.55 + exp(-r * 0.55) * 0.2;
        add += uCol[i] * (uK[i].x * (streak * 0.8 + rays * 0.5) + uK[i].y * glow);
      }
      gl_FragColor = vec4(c.rgb + add, c.a);
    }`,
});

const ray = new Raycaster(), dir = new Vector3(), aim = new Vector3(), ndc = new Vector3();
// Nineteen points spread evenly over the lens, out to 85 percent of the radius.
// Many points make the share change in small steps, so the flare does not pop.
const SPOTS = Array.from({ length: 19 }, (_, n) => {
  const rr = 0.85 * Math.sqrt((n + 0.5) / 19), a = n * 2.39996;
  return [rr * Math.cos(a), rr * Math.sin(a)];
});

// The share of the lens the eye can see, 0 to 1.
export function seen(at: Vector3, r: number, eye: Vector3, solid: Object3D) {
  let open = 0;
  for (const [sx, sy] of SPOTS) {
    aim.set(at.x + sx * r, at.y + sy * r, at.z);
    dir.subVectors(aim, eye);
    const far = dir.length();
    ray.set(eye, dir.normalize());
    ray.far = far - 0.004;
    const hit = ray.intersectObject(solid, true).find(h => !(h.object as Mesh).userData.see);
    if (!hit) open++;
  }
  return open / SPOTS.length;
}

// Clears every lamp, before a new rig fills its own.
export function clearFlares() {
  for (const k of flarePass.uniforms.uK.value as Vector3[]) k.set(0, 0, 0);
}

// Writes one lamp into the shader; k is 0 when the lamp is dark or hidden.
export function setFlare(i: number, at: Vector3, r: number, cam: PerspectiveCamera, col: Color, streak: number, glow: number) {
  const u = flarePass.uniforms;
  ndc.copy(at).project(cam);
  const behind = ndc.z > 1;
  const d = cam.position.distanceTo(at);
  const size = r / (d * Math.tan(cam.fov * Math.PI / 360)) / 2;
  u.uPos.value[i].set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5, size);
  u.uCol.value[i].copy(col);
  u.uK.value[i].set(behind ? 0 : streak, behind ? 0 : glow, 0);
  u.uAspect.value = cam.aspect;
}
