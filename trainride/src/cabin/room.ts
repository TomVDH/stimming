// Load order: cabin/plate runs first.
import './plate.ts';
import * as THREE from 'three';
import { state } from '../state.ts';
import { OUTU } from '../world/land.ts';
import { W } from './window.ts';

/* ---------- the carriage, seen only in its reflection ---------- */
// The cabin bakes once into a cube map; the glass samples it.
// The window wall is at z = -1; the far wall at z = 1.8.
export const room = new THREE.Scene();
// The baked cabin follows the time of day and the sun.
export const ROOMU = { uD: { value: 0 }, uS: { value: OUTU.uSun.value } };
state.bakedDay = -1;
export let roomLamps: (d: number) => void = () => {};
export const bakedSun = new THREE.Vector3();
const roomRT = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
export const roomCam = new THREE.CubeCamera(0.05, 60, roomRT);
W.tRoom.value = roomRT.texture;
{
  const flat = (c: [number, number, number]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });
  // The shell is pale and lit from the ceiling strip.
  room.add(new THREE.Mesh(new THREE.BoxGeometry(60, 2.3, 2.8).translate(0, 0.05, 0.4), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: ROOMU,
    vertexShader: /* glsl */`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
    varying vec3 vP;
    uniform float uD;
    uniform vec3 uS;
    void main() {
      float lit = 0.04 + 0.16 * smoothstep(-1.1, 1.2, vP.y) * exp(-abs(vP.z - 0.4) * 0.5);
      // The rack light washes the far wall below it.
      lit += 0.25 * smoothstep(1.2, 1.79, vP.z) * exp(-abs(vP.y - 0.5) * 3.0);
      vec3 c = vec3(1.0, 0.84, 0.66) * lit * 0.7;
      // Day: trace to the sun through our window wall (z = -1); window panes let it through.
      vec3 sd = normalize(uS);
      float tt = (-1.0 - vP.z) / min(sd.z, -0.05);
      vec3 H = vP + sd * tt;
      float pane = smoothstep(0.78, 0.7, abs(fract(H.x / 2.4) - 0.5) * 2.4) * smoothstep(0.48, 0.42, abs(H.y - 0.05));
      float sunP = pane * step(0.0, tt) * step(vP.z, 1.75 + 0.1);
      // The patches glow; their bounce fills the whole cabin with a warm wash.
      vec3 dayC = vec3(0.5, 0.52, 0.55) * 0.3 + vec3(1.0, 0.84, 0.6) * (sunP * 2.5 + 0.3);
      gl_FragColor = vec4(mix(c, dayC, uD), 1.0);
    }`,
  })));
  // One long light strip runs down the ceiling.
  // At night both lamps are dimmed low and warm, as the wall's light is; by day they keep their full white.
  const lampM: [THREE.MeshBasicMaterial, number[], number[]][] = [[flat([3.2, 3.0, 2.6]), [0.9, 0.72, 0.51], [3.2, 3.0, 2.6]], [flat([1.8, 1.65, 1.4]), [0.54, 0.43, 0.3], [1.8, 1.65, 1.4]]];
  roomLamps = d => { for (const [m, n, dd] of lampM) m.color.setRGB(n[0] + (dd[0] - n[0]) * d, n[1] + (dd[1] - n[1]) * d, n[2] + (dd[2] - n[2]) * d); };
  room.add(new THREE.Mesh(new THREE.BoxGeometry(60, 0.04, 0.24).translate(0, 1.18, 0.4), lampM[0][0]));
  // A lamp strip under the far luggage rack: the glass sees this one.
  room.add(new THREE.Mesh(new THREE.BoxGeometry(60, 0.03, 0.1).translate(0, 0.62, 1.72), lampM[1][0]));
  // The far wall holds dark panes; the seat backs stand in rows.
  const pane = new THREE.PlaneGeometry(1.5, 0.62).rotateY(Math.PI);
  const seat = new THREE.BoxGeometry(0.12, 0.78, 0.95);
  for (let x = -24; x <= 24; x += 2.4) {
    const m = new THREE.Mesh(pane, flat([0.004, 0.005, 0.009]));
    m.position.set(x, 0.05, 1.79);
    room.add(m);
  }
  // Seats in dark blue cloth, each with a pale headrest cover.
  const head = new THREE.BoxGeometry(0.13, 0.2, 0.5);
  for (let x = -24.3; x <= 24; x += 0.95) for (const z of [-0.45, 1.25]) {
    const m = new THREE.Mesh(seat, flat([0.028, 0.038, 0.07]));
    m.position.set(x, -0.2, z);
    room.add(m);
    const hd = new THREE.Mesh(head, flat([0.17, 0.16, 0.145]));
    hd.position.set(x, 0.12, z);
    room.add(hd);
  }
  // Pale frames round the far panes, and an aluminium rail on each luggage rack.
  const fr = new THREE.PlaneGeometry(1.66, 0.78).rotateY(Math.PI);
  for (let x = -24; x <= 24; x += 2.4) {
    const m = new THREE.Mesh(fr, flat([0.2, 0.185, 0.16]));
    m.position.set(x, 0.05, 1.795);
    room.add(m);
  }
  for (const z of [1.38, -0.62]) room.add(new THREE.Mesh(new THREE.BoxGeometry(60, 0.025, 0.03).translate(0, 0.68, z), flat([0.42, 0.4, 0.37])));
}
state.baked = false;
// Dev: a camera over the line, for a plan view of the built scene.
state.topCam = null;
state.topH = 500;
