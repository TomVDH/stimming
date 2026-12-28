// The Shader bench's Baked light card: shared/bakedlight-tsl.ts on a small stair, three 0.186.1.
// tools/bakedlight/corner.py makes corner.bin.gz. Its lamps stand here too, for the Live lamps side.
// WebGPU first; the WebGL2 backend takes over where WebGPU fails. It draws on change only.
import { BAKEDLIGHT_FX } from '../shared/bakedlight-fx.js';
import { loadBaked, makeBakedLight } from '../shared/bakedlight-tsl.js';
import { startRenderer } from '../shared/backend.js';
import { dragOn } from './drag.js';

const R = 'https://cdn.jsdelivr.net/npm/three@0.186.1/', RAD = Math.PI / 180;
// The page rewrites its query later, so ?gl and ?gpu are read at load.
const SEARCH = location.search;
/** Each surface of the corner: its linear colour and its roughness. */
const SURFACES = [[0.20, 0.075, 0.05, 0.9], [0.2, 0.19, 0.17, 0.95], [0.3, 0.29, 0.27, 0.8], [0.03, 0.031, 0.034, 0.5], [0.45, 0.44, 0.4, 0.6], [0.05, 0.09, 0.085, 0.5], [0.11, 0.11, 0.115, 0.85]];
/** The lamps' linear colours, and the sky's from above and from below. */
const LAMP = [1, 0.5, 0.17], PANE = [1, 0.72, 0.42], ABOVE = [0.1, 0.15, 0.3], BELOW = [0.06, 0.07, 0.1];
const GROUPS = { lamp: { from: [-2.9, 3.6, 2.7] }, window: { from: [-1.02, 1.575, -0.09] }, sky: { sky: true } };

/** @param {HTMLCanvasElement} host @param {import('./frame.js').CardCtx} ctx */
export async function make(host, ctx) {
  const [THREE, TSL, { RectAreaLightTexturesLib }] = await Promise.all([
    import(R + 'build/three.webgpu.min.js'), import(R + 'build/three.tsl.min.js'), import(R + 'examples/jsm/lights/RectAreaLightTexturesLib.js'),
  ]);
  const [{ renderer, backend }, pack] = await Promise.all([
    startRenderer(THREE.WebGPURenderer, { antialias: true, search: ctx.backend === 'webgl2' ? '?gl' : SEARCH, canvas: host }), loadBaked(THREE, new URL('./corner.bin.gz', import.meta.url).href),
  ]);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.6;
  renderer.shadowMap.enabled = true;
  THREE.RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
  // A failed WebGPU start swaps the canvas.
  const canvas = renderer.domElement;
  const { attribute, cross, dFdx, dFdy, dot, mx_noise_float, normalWorldGeometry, normalize, positionWorld, transformNormalToView } = TSL;

  /* ---------- the surface, the same on both sides ---------- */
  const tint = new Float32Array(pack.head.verts * 4);
  pack.surface.forEach((s, i) => tint.set(SURFACES[s], i * 4));
  pack.geometry.setAttribute('aTint', new THREE.BufferAttribute(tint, 4));
  const paint = attribute('aTint', 'vec4'), base = normalize(normalWorldGeometry).toVar();
  // The slope of a fine noise bends the normal, as a bump map does.
  const high = mx_noise_float(positionWorld.mul(70)).mul(0.0006).add(mx_noise_float(positionWorld.mul(24)).mul(0.0014)).toVar();
  const dx = dFdx(positionWorld), dy = dFdy(positionWorld), r1 = cross(dy, base), r2 = cross(base, dx), det = dot(dx, r1);
  const normal = normalize(det.abs().mul(base).sub(det.sign().mul(dFdx(high).mul(r1).add(dFdy(high).mul(r2))))).toVar();

  const baked = makeBakedLight({ THREE, TSL }, { groups: GROUPS });
  const dark = new THREE.MeshBasicNodeMaterial(), plain = new THREE.MeshStandardNodeMaterial();
  dark.colorNode = paint.rgb.mul(baked.light({ shares: baked.shares(pack), normal, base }));
  plain.colorNode = paint.rgb; plain.roughnessNode = paint.a; plain.normalNode = transformNormalToView(normal);
  const scene = new THREE.Scene(), corner = new THREE.Mesh(pack.geometry, dark);
  corner.castShadow = corner.receiveShadow = true;
  // The room's lit sheet, behind the window.
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2).translate(-1.02, 1.575, -0.095), new THREE.MeshBasicNodeMaterial());
  scene.background = new THREE.Color();
  scene.add(corner, pane);

  /* ---------- the same lamps, live ---------- */
  const live = new THREE.Group(), spot = new THREE.SpotLight(0xffffff, 60, 0, 0.75, 0.6, 2), sheet = new THREE.RectAreaLight(0xffffff, 3, 1.2, 1.2), sky = new THREE.HemisphereLight();
  spot.position.set(...GROUPS.lamp.from); spot.target.position.set(-0.1, 0.5, 0.3);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.normalBias = 0.01; spot.shadow.camera.near = 0.5; spot.shadow.camera.far = 12;
  sheet.position.set(-1.02, 1.575, -0.095); sheet.lookAt(-1.02, 1.575, 5);
  live.add(spot, spot.target, sheet, sky);
  const rgb = (c, k = 1) => [c[0] * k, c[1] * k, c[2] * k];

  /* ---------- the card ---------- */
  const cam = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 60);
  let v = { ...BAKEDLIGHT_FX.defaults, source: 0, lamp: 1, window: 1, sky: 1, yaw: -24, pitch: 8, zoom: 1 }, shown = false, queued = 0;
  const look = () => {
    const a = v.yaw * RAD, e = v.pitch * RAD, d = 6 / v.zoom * Math.max(1, 1.35 / cam.aspect);
    cam.position.set(-0.2 + Math.sin(a) * Math.cos(e) * d, 1.15 + Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d);
    cam.lookAt(-0.2, 1.15, 0.2);
  };
  const draw = () => { queued = 0; if (shown) renderer.render(scene, cam); };
  const ask = () => { if (shown) queued ||= requestAnimationFrame(draw); };
  dragOn(canvas, (x, y) => {
    const yaw = Math.min(75, Math.max(-75, v.yaw - x * 0.3)), pitch = Math.min(60, Math.max(-5, v.pitch + y * 0.2));
    Object.assign(v, { yaw, pitch });
    ctx.view({ yaw, pitch });
    look();
    ask();
  });
  const light = () => {
    const on = !!Math.round(v.source);
    baked.set(v);
    baked.level('lamp', { colour: LAMP, k: v.lamp });
    baked.level('window', { colour: PANE, k: v.window });
    baked.level('sky', { colour: ABOVE, ground: BELOW, k: v.sky });
    // Intensity sets both sides, so Compare shows one level.
    spot.color.setRGB(...LAMP); spot.intensity = 60 * v.lamp * v.gain;
    sheet.color.setRGB(...PANE); sheet.intensity = 3 * v.window * v.gain;
    // A hemisphere light gives its colour times pi to a surface.
    sky.color.setRGB(...ABOVE); sky.groundColor.setRGB(...BELOW); sky.intensity = Math.PI * v.sky * v.gain;
    pane.material.color.setRGB(...rgb(PANE, 1.6 * v.window));
    scene.background.setRGB(...rgb(ABOVE, 0.05 * v.sky));
    corner.material = on ? plain : dark;
    if (on) scene.add(live); else live.removeFromParent();
  };
  return {
    canvas,
    /** 'webgpu' or 'webgl2'. */
    backend,
    /** Sizes the canvas to w x h CSS pixels and draws. */
    size(w, h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      look();
      ask();
    },
    set(next) { v = { ...v, ...next }; light(); look(); ask(); },
    show(on) { shown = on; if (on) { draw(); ask(); } },
    dispose() {
      baked.dispose(); dark.dispose(); plain.dispose(); pane.geometry.dispose(); pane.material.dispose(); spot.shadow.dispose?.(); renderer.dispose();
    },
  };
}
