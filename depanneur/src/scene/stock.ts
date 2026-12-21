// The aisles leave a sight line from the till to both windows.
import { CylinderGeometry, Group, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Material } from 'three/webgpu';
import { FRONT } from '../measures.ts';
import { M, PACKS, box, put } from './kit.ts';
import { paint } from './print.ts';

function wrapper(name: string, i: number) {
  const map = paint(96, 128, d => {
    d.fillStyle = `#${PACKS[i].color.getHexString()}`; d.fillRect(0, 0, 96, 128);
    d.fillStyle = '#eee4ba'; d.fillRect(0, 9, 96, 4); d.fillRect(0, 118, 96, 2);
    d.translate(48, 51); d.rotate(-.1);
    d.beginPath(); d.ellipse(0, 0, 46, 25, 0, 0, Math.PI * 2); d.fill();
    d.fillStyle = i % 2 ? '#241930' : '#9f2214'; d.textAlign = 'center';
    d.font = 'bold italic 31px Georgia'; d.fillText(name, 0, 10, 75);
    for (let j = 0; j < 4; j++) d.fillRect(-28, 34 + j * 4, 56 - j * 7, 2);
  });
  return new MeshStandardMaterial({ map, roughness: .42, emissiveMap: map, emissive: 0xffffff });
}

function tin(g: Group, x: number, y: number, z: number, paint: Material) {
  put(g, new CylinderGeometry(.046, .046, .17, 8), paint, x, y + .085, z);
  put(g, new CylinderGeometry(.045, .046, .018, 8), M.white, x, y + .104, z);
  put(g, new CylinderGeometry(.041, .044, .014, 8), M.frame, x, y + .175, z);
}

function aisle(g: Group, z: number, start: number, count: number, seed: number, labels: Material[]) {
  const end = start + count * .53;
  box(g, M.wood, [start, end], [.3, 1.56], [z - .15, z + .05]);
  for (let i = 0; i < 5; i++) {
    const y = .38 + .302 * i;
    box(g, M.trim, [start, end], [y - .046, y], [z - .26, z + .28]);
    box(g, M.white, [start, end], [y - .034, y - .013], [z + .28, z + .285]);
    for (let j = 0; j < count; j++) {
      const x = start + .53 * j, k = seed + i * 13 + j * 5;
      const pack = PACKS[k % 6];
      box(g, PACKS[1], [x + .06, x + .16], [y - .052, y - .012], [z + .285, z + .29]);
      if (k % 4 === 0) {
        for (let n = 0; n < 5; n++) tin(g, x + .06 + n * .1, y, z + .18, pack);
      } else {
        const h = .18 + (k % 5) * .023;
        for (let n = 0; n < 3; n++) {
          const a = x + n * .17, face = z + .235 - ((n + k) % 4) * .014;
          box(g, pack, [a, a + .16], [y, y + h], [z + .06, face]);
          put(g, new PlaneGeometry(.158, h), labels[k % 6], a + .08, y + h / 2, face + .002);
        }
      }
    }
  }
}

/** The crimped seam is wider and thinner than the filled bag. */
function strip(g: Group, x: number, z: number, seed: number, labels: Material[]) {
  box(g, M.iron, [x - .008, x + .008], [1.28, 2.75], [z - .05, z - .04]);
  for (let i = 0; i < 5; i++) {
    const y = 1.42 + i * .241, bag = new Group();
    g.add(bag);
    bag.position.set(x, y, z);
    bag.rotation.set(-.26, .12 * Math.sin(i + seed), .085 * Math.cos(i * 5));
    const colour = (seed + Math.floor(i / 2)) % 6;
    const geo = new PlaneGeometry(.2, .26, 6, 6), pos = geo.attributes.position;
    for (let p = 0; p < pos.count; p++) {
      const u = pos.getX(p) / .1, v = pos.getY(p) / .13;
      pos.setZ(p, .06 * (1 - u * u) * (1 - v * v) + .006 * Math.sin(p * 5));
    }
    geo.computeVertexNormals();
    put(bag, geo, labels[colour]);
    box(bag, PACKS[colour], [-.1, .1], [.115, .13], [-.013, .005]);
  }
}

export function stock(g: Group, wake: () => void) {
  // Blender baked the stock. The frame and door pulls stand in front.
  const map = new TextureLoader().load('./cooler.webp', wake);
  map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
  const fridge = new MeshBasicMaterial({ map });
  const z = -FRONT + .62;
  box(g, M.black, [-6, -.75], [.28, 2.68], [-FRONT + .11, z]);
  put(g, new PlaneGeometry(5.1, 1.94), fridge, -3.375, 1.45, z + .01);
  for (let i = 0; i <= 6; i++) {
    const x = -5.925 + i * .85;
    box(g, M.iron, [x - .034, x + .034], [.42, 2.45], [z, z + .056]);
    box(g, M.fridge, [x - .01, x + .01], [.48, 2.41], [z + .056, z + .06]);
    if (i) box(g, M.black, [x - .12, x - .088], [.89, 1.63], [z + .05, z + .14]);
  }
  for (let i = 0; i < 5; i++) box(g, M.steel, [-5.88, -.84], [2.46 + i * .04, 2.48 + i * .04], [z, z + .025]);
  const labels = ['BBQ', 'Maïs', 'Aneth', 'Sel', 'Crème', 'Fort'].map(wrapper);
  aisle(g, -2.05, -5.76, 6, 5, labels);
  aisle(g, -4.04, -5.76, 6, 8, labels);
  const wall = new Group();
  wall.rotation.y = Math.PI / 2; wall.position.x = -FRONT + .41; g.add(wall);
  aisle(wall, 0, .45, 10, 13, labels);
  for (const x of [-4.05, -3.82, -2.5]) strip(g, x, -.31, Math.round(-x * 6), labels);
  // A laminate checkout with the monitor facing the clerk.
  box(g, M.wood, [-1.53, -.73], [.28, 1.24], [-5.26, -3.15]);
  box(g, M.frame, [-1.59, -.67], [1.24, 1.31], [-5.32, -3.1]);
  box(g, M.black, [-1.39, -.94], [1.31, 1.42], [-4.42, -3.94]);
  box(g, M.iron, [-1.23, -1.15], [1.42, 1.69], [-4.22, -4.14]);
  box(g, M.black, [-1.23, -1.14], [1.56, 1.89], [-4.45, -3.91]).rotation.z = .23;
  box(g, M.trim, [-1.11, -.97], [1.31, 1.45], [-3.76, -3.52]).rotation.z = -.25;
  for (let i = 0; i < 3; i++) {
    const x = -.92 - i * .19;
    box(g, M.green, [x, x + .17], [1.31, 1.42], [-3.51, -3.23]);
    for (let j = 0; j < 5; j++) {
      const a = x + .032 * j;
      box(g, PACKS[(i * 3 + j) % 6], [a, a + .028], [1.42, 1.56], [-3.44, -3.37]).rotation.x = -.15;
    }
    strip(wall, 3.45 + .25 * i, FRONT - .81, i * 2, labels);
  }
  return { fridge, labels };
}
