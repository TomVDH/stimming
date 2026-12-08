// The heater: glowing burner tiles and their warm light.
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SRGBColorSpace } from 'three';
import { MEAT_H, MEAT_Y0, scene } from './world.ts';

// The heat: the world angle it faces from, and its half width.
// The Dev sheet (?dev) edits these.
export const HEAT = { hot: Math.PI, half: Math.PI / 3, rate: 0.18, glow: 1, light: 3.5 };
export type HeatKey = keyof typeof HEAT;

// The burner face sits on the front of the back panel.
const FACE_Z = -0.555;
const FACE_W = 0.78, FACE_H = 1.18;

// Draws the burner tiles: ceramic plates full of small glowing holes.
function tiles() {
  const cols = 3, rows = 6, px = 96;
  const c = document.createElement('canvas');
  c.width = cols * px;
  c.height = Math.round(rows * px * (FACE_H / rows) / (FACE_W / cols));
  const g = c.getContext('2d')!;
  const th = c.height / rows;
  g.fillStyle = '#140b07';
  g.fillRect(0, 0, c.width, c.height);
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const x = k * px + 4, y = r * th + 4, w = px - 8, h = th - 8;
      // Each plate is hotter in the middle than at its rim.
      const grad = g.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
      grad.addColorStop(0, '#ffb35a');
      grad.addColorStop(0.6, '#f0702a');
      grad.addColorStop(1, '#8a2a10');
      g.fillStyle = grad;
      g.fillRect(x, y, w, h);
      // The holes: dark pits in staggered rows over the glow.
      g.fillStyle = 'rgba(60,14,4,0.55)';
      for (let yy = y + 5, n = 0; yy < y + h - 3; yy += 6, n++) {
        for (let xx = x + 4 + (n % 2) * 3; xx < x + w - 3; xx += 6) g.fillRect(xx, yy, 2, 2);
      }
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const faceMat = new MeshBasicMaterial({ map: tiles(), toneMapped: false });
const face = new Mesh(new PlaneGeometry(FACE_W, FACE_H), faceMat);
face.position.set(0, MEAT_Y0 + MEAT_H / 2, FACE_Z);
scene.add(face);

// Two warm lamps before the burners light the meat from behind.
const lamps = [-0.22, 0.22].map(x => {
  const l = new PointLight(0xff8a3c, HEAT.light, 2.4, 2);
  l.position.set(x, MEAT_Y0 + MEAT_H / 2, FACE_Z + 0.08);
  scene.add(l);
  return l;
});

// Sets the burner glow and the warm light from HEAT.
export function setHeat() {
  faceMat.color.setScalar(HEAT.glow);
  for (const l of lamps) l.intensity = HEAT.light;
}
setHeat();
