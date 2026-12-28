// The aisles leave a sight line from the till to both windows.
import { CylinderGeometry, Group, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, type Material } from 'three/webgpu';
import { FRONT } from '../measures.ts';
import { M, PACKS, box, flipped, matte, put } from './kit.ts';
import { DRINKS, SNACKS, merchandise, price, wrap, type Good } from './goods.ts';

function face(g: Group, m: Material, name: Good, x: number, y: number, z: number, w: number, h: number) {
  return put(g, wrap(new PlaneGeometry(w, h), name), m, x, y, z);
}

function drink(g: Group, m: Material, x: number, y: number, z: number, k: number, bottle: boolean) {
  const name = DRINKS[k % 5], cap = PACKS[[0, 3, 2, 4, 5][k % 5]];
  const glass = name === 'crush' ? cap : name === 'seven' || name === 'ginger' ? M.green : M.black;
  const part = (mat: Material, a: number, b: number, r: number, top = r) =>
    put(g, new CylinderGeometry(top, r, b - a, 10), mat, x, y + (a + b) / 2, z);
  part(bottle ? glass : cap, 0, .145, .039);
  const band = new CylinderGeometry(.04, .04, bottle ? .084 : .118, 10, 1, true, -Math.PI / 2, Math.PI);
  put(g, wrap(band, name), m, x, y + .076, z);
  if (bottle) {
    part(glass, .145, .185, .039, .017);
    part(glass, .185, .238, .017, .013);
    part(cap, .238, .256, .016);
  } else {
    part(M.frame, .145, .155, .039, .034);
    part(M.white, .155, .161, .035);
  }
}

function aisle(g: Group, z: number, start: number, count: number, seed: number, labels: Material) {
  const end = start + count * .53;
  box(g, M.wood, [start, end], [.3, 1.56], [z - .15, z + .05]);
  for (let i = 0; i < 5; i++) {
    const y = .38 + .302 * i;
    box(g, M.trim, [start, end], [y - .046, y], [z - .26, z + .28]);
    box(g, M.white, [start, end], [y - .034, y - .013], [z + .28, z + .285]);
    for (let j = 0; j < count; j++) {
      const x = start + .53 * j, k = seed + i * 13 + j * 5;
      // The side window looks down the reverse of both aisles.
      if (end < -2) {
        const kind = (['molson', 'labatt', 'pom'] as const)[(k + i) % 3];
        for (const a of [x + .01, x + .27]) {
          box(g, kind === 'molson' ? M.paint : M.white, [a, a + .25], [y, y + .176], [z - .25, z - .15]);
          face(g, labels, kind, a + .125, y + .088, z - .251, .25, .176).rotation.y = Math.PI;
        }
      }
      if (i === 1 || (i === 4 && j % 3 !== 0)) {
        face(g, labels, price(i === 1 ? 0 : 1), x + .13, y - .027, z + .288, .091, .054);
        for (let n = 0; n < 5; n++) {
          if ((n + k) % 17 === 0) continue;
          drink(g, labels, x + .06 + n * .1, y, z + .197 - .012 * ((n + k) % 3), k + j, i === 4);
        }
      } else {
        const name = (['coffee', 'pom', 'milk', 'butter', 'labatt', 'molson'] as const)[k % 6];
        face(g, labels, price([3, 1, 2, 1, 4, 4][k % 6]), x + .13, y - .027, z + .288, .091, .054);
        const h = name === 'milk' ? .23 : .16 + (k % 5) * .022;
        for (let n = 0; n < 3; n++) {
          if ((n + k) % 23 === 0) continue;
          const a = x + n * .174, front = z + .246 - ((n + k) % 4) * .014;
          box(g, PACKS[[1, 5, 4, 1, 4, 0][k % 6]], [a, a + .16], [y, y + h], [z + .06, front]);
          face(g, labels, name, a + .08, y + h / 2, front + .002, .16, h);
          if (name === 'milk') box(g, M.white, [a, a + .16], [y + h, y + h + .038], [front - .1, front - .08]);
        }
      }
    }
  }
  if (end < -2) {
    const rack = new Group();
    rack.position.set(end, 0, z); rack.rotation.y = Math.PI / 2; g.add(rack);
    box(rack, M.trim, [-.255, .255], [.28, 1.92], [0, .025]);
    face(rack, labels, seed === 5 ? 'pepsi' : 'crush', 0, 1.8, .029, .5, .23);
    for (let i = 0; i < 4; i++) {
      const y = .4 + i * .33;
      box(rack, M.white, [-.265, .265], [y - .036, y], [.025, .26]);
      face(rack, labels, price(1), 0, y - .025, .262, .11, .06);
      for (let n = -2; n <= 2; n++) drink(rack, labels, .1 * n, y, .188, seed + i, true);
    }
  }
}

/** The snack bags from inside the shop: plain foil. */
const FOIL = matte(.36, .012, 80, .5);

/** The crimped seam is wider and thinner than the filled bag. */
function strip(g: Group, rear: Group, x: number, z: number, seed: number, labels: Material) {
  box(g, M.iron, [x - .008, x + .008], [1.28, 2.75], [z - .05, z - .04]);
  for (let i = 0; i < 5; i++) {
    const y = 1.42 + i * .241, bag = new Group();
    g.add(bag);
    bag.position.set(x, y, z);
    bag.rotation.set(-.26, .12 * Math.sin(i + seed), .085 * Math.cos(i * 5));
    const colour = (seed + Math.floor(i / 2)) % SNACKS.length;
    const geo = new PlaneGeometry(.2, .26, 6, 6), pos = geo.attributes.position;
    for (let p = 0; p < pos.count; p++) {
      const u = pos.getX(p) / .1, v = pos.getY(p) / .13;
      pos.setZ(p, .06 * (1 - u * u) * (1 - v * v) + .006 * Math.sin(p * 5));
    }
    geo.computeVertexNormals();
    const plain = put(rear, flipped(geo), FOIL, x, y, z);
    plain.rotation.copy(bag.rotation);
    plain.castShadow = false;
    put(bag, wrap(geo, SNACKS[colour]), labels);
    box(bag, M.steel, [-.018, .018], [.117, .131], [-.048, .007]);
  }
}

export function stock(g: Group, sheet: HTMLImageElement, wake: () => void) {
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
  const labels = merchandise(sheet);
  aisle(g, -2.05, -5.76, 6, 5, labels);
  aisle(g, -4.04, -5.76, 6, 8, labels);
  const wall = new Group();
  wall.rotation.y = Math.PI / 2; wall.position.x = -FRONT + .41; g.add(wall);
  aisle(wall, 0, .45, 10, 13, labels);
  // rear holds what only an eye inside the shop sees.
  const rear = new Group(), rearWall = new Group();
  rearWall.rotation.copy(wall.rotation); rearWall.position.copy(wall.position); rear.add(rearWall);
  for (const x of [-4.05, -3.82, -2.5]) strip(g, rear, x, -.31, Math.round(-x * 6), labels);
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
    strip(wall, rearWall, 3.45 + .25 * i, FRONT - .81, i * 2, labels);
  }
  // The till faces the side window. Keep the clerk's lane clear.
  const till = new Group();
  till.position.set(-.67, 0, -4.2); till.rotation.y = Math.PI / 2; g.add(till);
  box(till, M.trim, [-1.05, 1.05], [.32, 1.23], [-.064, -.048]);
  for (let i = 0; i < 3; i++) {
    const y = .56 + i * .208;
    box(till, M.iron, [-.99, .99], [y - .032, y], [-.048, .124]);
    for (let j = 0; j < 12; j++) {
      const x = -.9 + .163 * j, k = (i + Math.floor(j / 3)) % 3;
      const front = .085 - .017 * ((j + i) % 3);
      box(till, PACKS[[0, 2, 1][k]], [x - .077, x + .077], [y, y + .114], [-.04, front]);
      face(till, labels, (['gum', 'mint', 'choc'] as const)[k], x, y + .057, front + .002, .154, .114);
      if (!(j % 3)) face(till, labels, price(k), x, y - .02, .128, .084, .046);
    }
  }
  // Clip the tickets to the lip below the handover.
  box(till, M.green, [.69, 1.04], [1.1, 1.42], [0, .08]);
  face(till, labels, 'loto', .865, 1.31, .082, .346, .218);
  for (let i = 0; i < 4; i++) {
    const x = .699 + i * .085;
    box(till, PACKS[i], [x, x + .075], [1.12, 1.187], [.08, .12]);
    box(till, M.white, [x, x + .075], [1.1, 1.121], [.075, .146]);
  }
  return { fridge, labels, rear };
}
