import { AdditiveBlending, CanvasTexture, Group, Mesh, MeshBasicMaterial, SphereGeometry, Sprite, SpriteMaterial } from 'three';
import { col3, linear } from '../colour.ts';

/* ---------- the spark: it carries a picture from screen to screen ---------- */
export const SPARK_N = 16;
// A trail of dots with a soft halo on the head.
export function buildSpark() {
  const m = new MeshBasicMaterial({ color: col3(linear(0.96, 0.07, 85)).multiplyScalar(4), toneMapped: false, depthTest: false, transparent: true });
  const geo = new SphereGeometry(0.026, 12, 8), g = new Group(), dots: Mesh[] = [];
  for (let i = 0; i < SPARK_N; i++) {
    const o = new Mesh(geo, m);
    o.renderOrder = 6;
    g.add(o);
    dots.push(o);
  }
  // A soft halo rides the head: a radial falloff, no hard edge.
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const cx = cv.getContext('2d');
  if (cx) {
    const gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.2, 'rgba(255,255,255,0.4)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 64, 64);
  }
  const hm = new SpriteMaterial({ map: new CanvasTexture(cv), color: col3(linear(0.9, 0.1, 80)), toneMapped: false, depthTest: false, depthWrite: false, blending: AdditiveBlending, opacity: 0.6 });
  const halo = new Sprite(hm);
  halo.renderOrder = 6;
  g.add(halo);
  return { group: g, dots, halo };
}
