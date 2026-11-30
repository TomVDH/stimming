// Rig lamps: a soft halo at each lamp, one draw call for each parent.
// Floodlights switch on and off at random; beacons blink together.
import { AdditiveBlending, Color, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial } from 'three';
import { reduced } from '../../../shared/stim.js';

// flood: a work lamp, not always on. beacon: a red top light.
export type LampKind = 'flood' | 'beacon';

const quad = new PlaneGeometry(2, 2);
const U = { uLevel: { value: 1 } };
const halo = new ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: /* glsl */`
    varying vec2 vP;
    varying vec3 vCol;
    void main() {
      vP = position.xy;
      vCol = instanceColor;
      vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float size = length(instanceMatrix[0].xyz);
      // A far lamp keeps a few pixels, so it does not flicker out.
      size = max(size, -c.z * 0.0045);
      c.xy += position.xy * size;
      gl_Position = projectionMatrix * c;
    }`,
  fragmentShader: /* glsl */`
    uniform float uLevel;
    varying vec2 vP;
    varying vec3 vCol;
    void main() {
      float r = length(vP);
      // A hot core, a tight glow, and a wide weak veil.
      float core = exp(-r * r * 90.0), glow = exp(-r * 9.0) * 0.3, veil = pow(max(0.0, 1.0 - r), 3.0) * 0.035;
      gl_FragColor = vec4(vCol * uLevel * (core * 3.0 + glow + veil), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
export function haloLevel(k: number) { U.uLevel.value = k; }
export function disposeLamps() { quad.dispose(); halo.dispose(); }

// The beacons of both rigs share one slow clock.
const BLINK = 2.6;
// A hash of two whole numbers, 0 to 1.
const hash = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export interface LampSet {
  // r is the halo's radius in metres.
  add(x: number, y: number, z: number, r: number, color: number, kind: LampKind): void;
  mesh(): InstancedMesh;
  readonly count: number;
}

export function lampSet(seed: number): LampSet {
  const list: { x: number; y: number; z: number; r: number; color: Color; kind: LampKind }[] = [];
  const add = (x: number, y: number, z: number, r: number, color: number, kind: LampKind) => { list.push({ x, y, z, r, color: new Color(color), kind }); };
  function mesh() {
    const im = new InstancedMesh(quad, halo, list.length), M = new Matrix4(), C = new Color();
    list.forEach((l, i) => { im.setMatrixAt(i, M.makeScale(l.r, l.r, l.r).setPosition(l.x, l.y, l.z)); im.setColorAt(i, l.color); });
    im.frustumCulled = false;
    // The halos draw after the steel and the sea.
    im.renderOrder = 5;
    // Each lamp's strength now, from the time alone.
    const level = (i: number, t: number) => {
      const l = list[i];
      if (l.kind === 'beacon') {
        if (reduced()) return 1;
        // A soft flash for a quarter of each cycle.
        const p = (t / BLINK) % 1;
        return Math.max(0.04, Math.exp(-Math.pow((p - 0.12) / 0.09, 2)));
      }
      // Each flood holds a state for 25 to 70 s; seven in ten are on.
      const span = 25 + 45 * hash(seed + i, 7), at = reduced() ? 0 : t / span + hash(seed + i, 3), slot = Math.floor(at);
      const now = hash(seed + i, slot) < 0.7 ? 1 : 0, was = hash(seed + i, slot - 1) < 0.7 ? 1 : 0;
      // A sodium lamp warms up over some seconds; it cuts out faster.
      const f = Math.min(1, (at - slot) * span / (now > was ? 4 : 0.6));
      return was + (now - was) * f * f;
    };
    im.onBeforeRender = () => {
      const t = performance.now() / 1000;
      for (let i = 0; i < list.length; i++) im.setColorAt(i, C.copy(list[i].color).multiplyScalar(level(i, t)));
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    };
    return im;
  }
  return { add, mesh, get count() { return list.length; } };
}
