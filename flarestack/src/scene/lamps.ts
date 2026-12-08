// Rig lamps: a hard point with a lens streak, one draw call for each parent.
// A far lamp is a dim point of about one pixel, not a globe.
// Floodlights switch on and off at random; beacons blink together.
import { AdditiveBlending, Color, InstancedMesh, Matrix4, PerspectiveCamera, PlaneGeometry, ShaderMaterial } from 'three';
import { reduced } from '../../../shared/stim.js';
import { FOGT, skyU } from './sky.ts';

// flood: a work lamp, not always on. beacon: a red top light.
export type LampKind = 'flood' | 'beacon';

const quad = new PlaneGeometry(2, 2);
// uPix: the angle of one screen pixel, in radians.
const U = { uLevel: { value: 1 }, uPix: { value: 0.001 }, uSFogD: skyU.uSFogD, uSFogH: skyU.uSFogH };
const halo = new ShaderMaterial({
  uniforms: U,
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: /* glsl */`
    ${FOGT}
    uniform float uPix;
    varying vec2 vP;
    varying vec3 vCol;
    varying float vNear;
    varying float vPx;
    void main() {
      vP = position.xy;
      vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float size = length(instanceMatrix[0].xyz), dist = -c.z;
      // The quad never falls under 5 pixels, so a far lamp can still draw.
      float least = dist * uPix * 5.0;
      // vNear: 1 for a near lamp, towards 0 for a far one.
      vNear = min(1.0, size / least);
      // One pixel, in the quad's own units.
      vPx = 0.2 / max(size / least, 1.0);
      // Sea haze dims a far lamp; it does not make it larger.
      vCol = instanceColor * exp(-dist / 5200.0) * fogT((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
      c.xy += position.xy * max(size, least);
      gl_Position = projectionMatrix * c;
    }`,
  fragmentShader: /* glsl */`
    uniform float uLevel;
    varying vec2 vP;
    varying vec3 vCol;
    varying float vNear;
    varying float vPx;
    void main() {
      float r = length(vP);
      // The core: a hard small point. Far off it holds about one pixel.
      float w = max(0.055, 1.1 * vPx);
      float core = exp(-r * r / (2.0 * w * w)) * min(1.0, 0.25 + vNear * 3.0) * 2.6;
      // A lens streak across, a short one up, and a thin glow: near lamps only.
      float streak = exp(-abs(vP.y) * 55.0) * exp(-abs(vP.x) * 3.4) * 0.3 + exp(-abs(vP.x) * 70.0) * exp(-abs(vP.y) * 7.0) * 0.09;
      float glow = exp(-r * 8.0) * 0.1;
      float k = core + (streak + glow) * vNear * vNear;
      gl_FragColor = vec4(vCol * uLevel * k * (1.0 - smoothstep(0.85, 1.0, r)), 1.0);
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
    im.onBeforeRender = (renderer, _scene, camera) => {
      const t = performance.now() / 1000;
      if (camera instanceof PerspectiveCamera) U.uPix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / renderer.domElement.height;
      for (let i = 0; i < list.length; i++) im.setColorAt(i, C.copy(list[i].color).multiplyScalar(level(i, t)));
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    };
    return im;
  }
  return { add, mesh, get count() { return list.length; } };
}
