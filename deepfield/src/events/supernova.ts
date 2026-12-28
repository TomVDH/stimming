import {
  AdditiveBlending, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  Raycaster, RingGeometry, Sprite, SpriteMaterial, Vector2, Vector3,
} from 'three/webgpu';
import { calm, reduced } from '../../../shared/stim.js';
import type { LensLights } from '../../../shared/lenslights.js';
import type { Galaxy } from '../objects/galaxy.ts';
import type { Disc, Obj } from '../objects.ts';
import type { View } from '../view/view.ts';
import { clamp, FULL } from '../view/zoom.ts';
import { flashGuard, LIFE, lightAt, site, spinAt, type Site } from './nova.ts';

const TAU = Math.PI * 2;
const additive = { blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true };

function starMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Cannot draw the star.');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, alpha] of [[0, 1], [0.055, 0.9], [0.12, 0.24], [0.26, 0.041], [0.5, 0.008], [1, 0]]) {
    g.addColorStop(r, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

// Sample the same two flowing dust layers as the galaxy's stars.
function dustAt(g: Disc, galaxy: Galaxy, x: number, z: number) {
  const { U, dust, omegaP } = galaxy;
  const { data, width, height, depth } = dust.image;
  const r = Math.hypot(x, z), rf = r / g.R;
  const lo = Math.max(0, g.dust.inner - 0.03), hi = Math.min(1.15, g.dust.edge + 0.15);
  if (!data || rf < lo || rf > hi) return 0;
  const row = ((depth >> 1) * height + Math.floor((rf - lo) / (hi - lo) * (height - 1))) * width;
  const phi = Math.atan2(z, x) / TAU - U.pat.value, om = spinAt(g, r) - omegaP;
  const sample = (a: number) => {
    const i = Math.floor((a - Math.floor(a)) * width);
    return clamp((0.62 - data[(row + i) * 4] / 255) * 6);
  };
  const a = sample(phi - om * U.tA.value - U.offA.value);
  const b = sample(phi - om * U.tB.value - U.offB.value);
  return b + (a - b) * U.wA.value;
}

function echoMesh() {
  const geo = new RingGeometry(0.72, 1.08, 128, 6);
  const pos = geo.getAttribute('position');
  const colour = new Float32BufferAttribute(new Float32Array(pos.count * 3), 3);
  geo.setAttribute('color', colour);
  const mesh = new Mesh(geo, new MeshBasicMaterial({ ...additive, side: DoubleSide, vertexColors: true }));
  mesh.renderOrder = 5;
  // The echo crosses successive sheets of dust at different radii.
  const weights = [0, 0.16, 0.33, 0.68, 1, 0.42, 0];
  const shade = (g: Obj['spec'], galaxy: Galaxy | undefined) => {
    const { x, z } = mesh.position, size = mesh.scale.x;
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i), dz = pos.getY(i);
      const dust = g.kind === 'disc' && galaxy ? dustAt(g, galaxy, x + dx * size, z - dz * size) : 0;
      const k = weights[Math.floor(i / 129)] * (0.32 + 0.68 * dust);
      colour.setXYZ(i, k * (0.46 + 0.38 * dust), k * 0.71, k);
    }
    colour.needsUpdate = true;
  };
  return { mesh, shade };
}

export function supernovae(view: View, flares: LensLights) {
  const { camera, scene } = view;
  const ray = new Raycaster(), ndc = new Vector2(), eye = new Vector3();
  const admit = flashGuard(), map = starMap();
  const star = () => {
    const s = new Sprite(new SpriteMaterial({ ...additive, map }));
    s.renderOrder = 6;
    return s;
  };
  const hint = star();
  hint.visible = false;
  scene.add(hint);
  const make = () => {
    const core = star(), echo = echoMesh();
    scene.add(core, echo.mesh);
    return { core, echo };
  };
  type Burst = ReturnType<typeof make> & { at: Site; age: number; turn: number; reach: number; slot: string };
  const bursts: Burst[] = [], spare: ReturnType<typeof make>[] = [];
  let held = 0;
  const release = (i: number) => {
    const [{ core, echo }] = bursts.splice(i, 1);
    core.visible = echo.mesh.visible = false;
    spare.push({ core, echo });
  };
  const scaleAt = (p: Vector3) => -eye.copy(p).applyMatrix4(camera.matrixWorldInverse).z / camera.projectionMatrix.elements[5];
  return {
    get count() { return bursts.length; },
    pick(g: Obj['spec'], zoom: number, x: number, y: number) {
      ray.setFromCamera(ndc.set(x, y), camera);
      return site(g, zoom, ray.ray.origin, ray.ray.direction);
    },
    preview(at: Site | null, down: boolean, dt: number) {
      held = down && at ? Math.min(1, held + dt / 0.7) : 0;
      hint.visible = !!at;
      if (!at) return;
      hint.position.copy(at);
      hint.scale.setScalar(scaleAt(hint.position) * (0.064 + held * 0.08));
      hint.material.color.setRGB(0.66, 0.8, 1);
      hint.material.opacity = 0.46 + held * 0.42;
    },
    fire(at: Site, tau: number) {
      if (!admit(performance.now(), bursts.length)) return;
      const parts = spare.pop() ?? make();
      const reach = scaleAt(parts.core.position.copy(at)) * 0.42;
      bursts.push({ ...parts, at, turn: tau, age: 0, reach, slot: parts.core.uuid });
      view.poke();
    },
    clear() {
      hint.visible = false;
      while (bursts.length) release(0);
      flares.done();
    },
    step(dt: number, tau: number, zoom: number, g: Obj['spec'], galaxy?: Galaxy) {
      if (!bursts.length) return;
      const soft = reduced() || calm(), fade = clamp(1 - (zoom - FULL) / 1.2);
      const style = flares.values('nova');
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i], { at, core, echo, slot } = b;
        b.age += dt * (soft ? 0.8 : 1);
        if (b.age >= LIFE) { release(i); continue; }
        const a = (tau - b.turn) * at.spin * TAU, c = Math.cos(a), s = Math.sin(a);
        core.position.set(at.x * c - at.z * s, at.y, at.x * s + at.z * c);
        const scale = scaleAt(core.position);
        core.visible = echo.mesh.visible = fade > 0 && scale > 0;
        if (!core.visible) continue;
        const light = lightAt(b.age, soft), k = fade * light.star;
        const cool = clamp(1 - b.age / 8);
        const col = [1 - cool * 0.48, 0.42 + cool * 0.32, 0.18 + cool * 0.82];
        core.scale.setScalar(scale * (0.08 + 0.14 * Math.sqrt(k)));
        core.material.color.setRGB(col[0], col[1], col[2]).multiplyScalar(7 * k);
        echo.mesh.position.copy(core.position);
        if (g.kind === 'disc' || (g.kind === 'ell' && g.ring)) echo.mesh.rotation.x = -Math.PI / 2;
        else echo.mesh.quaternion.copy(camera.quaternion);
        echo.mesh.scale.setScalar(b.reach * light.radius);
        echo.mesh.material.opacity = fade * light.echo * 0.32;
        echo.shade(g, galaxy);
        // All active lights follow the same Dev rows.
        if (b.core.userData.style !== style) {
          flares.tune(slot, style);
          b.core.userData.style = style;
        }
        flares.put(slot, core.position, { camera, col, k: 0.85 * k });
      }
      flares.done();
    },
  };
}
