// Lights and the studio map for three's own materials.
// The same as addLights() and buildEnv() in beer/index.html at c1e9e727.
import { AdditiveBlending, Color, DataTexture, DirectionalLight, DoubleSide, HemisphereLight, LinearFilter, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, PMREMGenerator, RGBAFormat, Scene, type Texture, type WebGPURenderer } from 'three/webgpu';
import { LAMP_POS } from '../shaders/room.ts';
import { smooth } from '../util.ts';

// Three-point studio light, warm and low, as in a bar at night.
export function addLights(scene: Object3D): void {
  // Key: a large warm softbox, front left and above.
  const key = new DirectionalLight(0xffd6a8, 3.2);
  key.position.set(-20, 18, 18);
  // Fill: a dim, softer light from the front right; it keeps the shadows open.
  const fill = new DirectionalLight(0xffe6cc, 0.7);
  fill.position.set(22, 5, 16);
  // Rim: the lamp behind the glass; it lights the edges and glows through the beer.
  const rim = new DirectionalLight(0xffa850, 3.0);
  rim.position.set(LAMP_POS[0], LAMP_POS[1], -70);
  // Top: a subtle warm light from above the bar; the pool round the foot is its soft shade.
  const top = new DirectionalLight(0xffe4c4, 0.9);
  top.position.set(0, 30, 3);
  scene.add(key, fill, rim, top, new HemisphereLight(0x4a3a2c, 0x1a120c, 0.6));
}

// The hand-made studio: it lights the table and the rest of the room.
export function buildEnv(renderer: WebGPURenderer): Texture {
  const sc = new Scene();
  sc.background = new Color(0.012, 0.009, 0.007);
  // A softbox is brightest in the middle and falls off to its edge, as an oval with no corners.
  const N = 64, px = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ux = (i + 0.5) / N * 2 - 1, uy = (j + 0.5) / N * 2 - 1;
    const m = Math.round(255 * smooth(1, 0.25, Math.hypot(ux, uy)));
    px.set([m, m, m, 255], (j * N + i) * 4);
  }
  const soft = new DataTexture(px, N, N, RGBAFormat);
  soft.magFilter = soft.minFilter = LinearFilter;
  soft.needsUpdate = true;
  const panel = (w: number, h: number, col: [number, number, number], pos: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...col), map: soft, side: DoubleSide, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    m.position.set(...pos); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(5.2, 12.5, [5, 4.7, 4.3], [-5, 5, 7.2]);
  panel(9, 6, [2.2, 1.5, 0.75], [-2, 2, -10]);
  panel(1.2, 12, [1.6, 1.1, 0.6], [9.2, 1.2, 2.5]);
  // A dim ceiling and a cool strip, after Snow globe's studio.
  panel(14, 14, [0.5, 0.46, 0.42], [0, 14, 0]);
  panel(0.8, 12, [0.7, 0.9, 1.5], [8, 4, -6.5]);
  // Two tall strips behind the glass, left and right.
  panel(2.4, 18, [6.5, 6.1, 5.6], [-4, 4, -10]);
  panel(2.4, 18, [5.5, 5.3, 5.0], [4.2, 4, -10]);
  const pm = new PMREMGenerator(renderer);
  const tex = pm.fromScene(sc, 0.038).texture;
  pm.dispose();
  soft.dispose();
  return tex;
}
