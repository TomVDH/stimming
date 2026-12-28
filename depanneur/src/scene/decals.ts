// One cutout for the three panes. Positions are millimetres from the door centre and pavement.
import { PlaneGeometry, type Group } from 'three/webgpu';
import { live, put } from './kit.ts';
import { paint, sticker } from './print.ts';

/** door: the part of the cut that swings. */
export function doorDecals(cut: Group, door: Group, wake: () => void) {
  const map = paint(1536, 864, () => {});
  const art = new Image();
  art.onload = () => {
    const g: CanvasRenderingContext2D = map.image.getContext('2d')!;
    g.scale(.64, .64);
    const cream = '#f6e9c9', blue = '#163f7b';
    const label = (x: number, y: number, w: number, h: number, turn: number, draw: () => void) => {
      g.save();
      g.translate(1200 + x, 2200 - y); g.rotate(turn); g.translate(-w / 2, -h / 2);
      g.beginPath(); g.roundRect(0, 0, w, h, 6);
      g.shadowBlur = 2; g.shadowOffsetY = 2; g.shadowColor = '#26140995';
      g.fillStyle = cream; g.fill(); g.clip();
      g.shadowColor = 'transparent';
      draw();
      // A yellow edge, rubbed through in places.
      g.strokeStyle = '#80562270'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const u = Math.sin(53 * i + x), v = Math.cos(37 * i + y);
        g.fillStyle = i % 4 ? '#f7ebc95a' : '#371d1344';
        g.fillRect(w * (.5 + u * .49), h * (.5 + v * .49), 2 + i % 6, 1 + i % 3);
      }
      g.restore();
    };
    const print = (sx: number, sw: number, sh: number, x: number, y: number, w: number, turn: number) => {
      const h = w * sh / sw;
      label(x, y, w, h, turn, () => g.drawImage(art, sx, 0, sw, sh, 4, 4, w - 8, h - 8));
    };
    // Civic and postal notices on the left. A lottery strip covers an old beer sticker.
    print(0, 186, 193, -961, 1660, 228, -.035);
    print(186, 88, 123, -783, 1592, 112, .048);
    print(274, 78, 122, -732, 1750, 84, -.058);
    print(352, 146, 133, -980, 1402, 174, .07);
    print(498, 193, 130, -806, 1415, 236, -.03);
    // Below the changeable print on the right.
    print(691, 142, 151, 830, 1195, 173, -.065);
    print(833, 140, 150, 977, 1151, 146, .08);

    g.textAlign = 'center'; g.textBaseline = 'middle';
    // In Canada the 1977 Visa mark still carried Chargex.
    label(342, 1907, 188, 123, -.014, () => {
      g.fillStyle = blue; g.fillRect(4, 4, 180, 29);
      g.fillStyle = cream; g.font = 'bold 22px Arial'; g.fillText('CHARGEX', 94, 20);
      g.fillStyle = blue; g.font = 'italic 900 72px Arial'; g.fillText('VISA', 92, 69, 160);
      g.fillStyle = '#eaa521'; g.fillRect(4, 96, 180, 23);
    });
    label(339, 1766, 183, 132, .026, () => {
      for (const [x, ink] of [[61, '#bb211e'], [121, '#e78418']] as const) {
        g.fillStyle = ink; g.beginPath(); g.arc(x, 65, 56, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#481714'; g.font = 'bold 25px Arial';
      g.fillText('master charge', 91, 61, 156);
      g.font = 'bold 12px Arial'; g.fillText('LA CARTE MAÎTRESSE', 91, 81, 136);
    });
    label(349, 1627, 161, 99, -.032, () => {
      g.fillStyle = '#265a42'; g.fillRect(4, 4, 153, 91);
      g.strokeStyle = cream; g.lineWidth = 1; g.strokeRect(9, 9, 143, 81);
      g.fillStyle = cream; g.font = 'bold 26px Georgia';
      g.fillText('AMERICAN', 80, 36, 132); g.fillText('EXPRESS', 80, 66, 126);
    });
    map.needsUpdate = true;
    wake();
  };
  art.src = './decals.webp';
  const vinyl = sticker(null, map);
  vinyl.roughness = .33;
  // The middle part turns with the door.
  for (const [to, a, b] of [[cut, -1.2, -.5], [door, -.5, .5], [cut, .5, 1.2]] as const) {
    const part = new PlaneGeometry(b - a, 1.35), uv = part.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (a + uv.getX(i) * (b - a)) / 2.4 + .5);
    const mesh = put(to, part, vinyl, (a + b) / 2, 1.525, .014);
    if (to === door) live(mesh);
  }
  return vinyl;
}
