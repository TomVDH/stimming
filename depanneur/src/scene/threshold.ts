// The sheltered step, the returns by the side wall and the newspaper box.
import { CylinderGeometry, Group, MeshStandardMaterial, PlaneGeometry } from 'three/webgpu';
import { EMPTIES, NEWS } from '../measures.ts';
import { M, PACKS, box, put } from './kit.ts';
import { mottledGlass, notices, paint, sticker, streetBlade } from './print.ts';

function concrete() {
  const map = paint(768, 192, g => {
    g.fillStyle = '#84796b'; g.fillRect(0, 0, 768, 192);
    // Salt and grit collect against the tread edge.
    for (let i = 1; i < 22000; i++) {
      const x = 384 + 384 * Math.sin(i * 31.3), y = 96 + 96 * Math.cos(i * .439);
      const edge = y > 153 + 17 * Math.sin(x * .035) + 8 * Math.sin(x * .16);
      g.fillStyle = edge ? '#f4efe659' : i % 3 ? '#291c141c' : '#d6cfc539';
      g.fillRect(x, y, 2 + i % 4, 1 + i % 5);
    }
  });
  return new MeshStandardMaterial({ map, roughness: .48 });
}

function crates(side: Group) {
  for (const [a, b] of [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1]]) {
    const crate = new Group(), m = b === 1 ? PACKS[3] : M.paint;
    crate.position.set(-EMPTIES.z + (a - .5) * .44, b * .32, EMPTIES.x);
    crate.rotation.y = .045 * Math.sin(13 * a + 5 * b);
    side.add(crate);
    for (let j = 0; j < 4; j++) {
      const face = new Group();
      face.rotation.y = j * Math.PI / 2;
      crate.add(face);
      for (const y of [0, .1, .19, .27]) box(face, m, [-.21, .21], [y, y + .05], [.19, .21]);
      for (let i = -3; i <= 3; i++) box(face, m, [i * .064 - .013, i * .064 + .013], [.05, .28], [.19, .21]);
    }
    if (a + b === 2) box(crate, M.snow, [-.216, .216], [.31, .37], [-.217, .217]);
  }
}

export function threshold(front: Group, side: Group, cut: Group) {
  const paper = notices();
  const { x, z, width, depth } = NEWS, face = z + depth / 2;
  box(front, M.paint, [x - .2, x + .2], [0, .55], [z - .19, z + .19]);
  box(front, PACKS[0], [x - width / 2, x + width / 2], [.47, 1.19], [z - depth / 2, face]);
  box(front, M.iron, [x - .26, x + .26], [.53, 1.01], [face, face + .02]);
  sticker(front, paper.daily, x, .76, face + .022, .44, .39, .02);
  box(front, M.steel, [x - .19, x + .11], [1.04, 1.09], [face, face + .08]);
  box(front, M.black, [x + .18, x + .22], [1.04, 1.14], [face, face + .01]);
  box(front, M.snow, [x - .32, x + .32], [1.18, 1.29], [z - .28, face + .01]);
  crates(side);
  const sheets = [
    sticker(side, paper.returns, 2.55, 1.29, .009, .52, .34, -.06),
    sticker(front, paper.cat, -2.56, 1.63, .012, .39, .56, -.048),
    sticker(front, paper.lease, -3.06, 1.06, .012, .385, .245, .057),
    sticker(cut, paper.hours, 0, 1.81, .02, .45, .3),
    sticker(cut, paper.tobacco, .92, 1.56, .02, .38, .25, -.025),
  ];
  // The blade sits clear of the masonry and above the snowy drip course.
  const blade = new Group();
  blade.position.set(-.17, 4.07, .14);
  blade.rotation.y = .14;
  front.add(blade);
  box(front, M.iron, [-.19, -.08], [3.86, 4.28], [0, .05]);
  for (const y of [-.135, .135]) {
    box(blade, M.iron, [-.045, .045], [y - .026, y + .026], [-.13, 0]);
    put(blade, new CylinderGeometry(.014, .014, .016, 8), M.frame, 0, y, .031).rotation.x = Math.PI / 2;
  }
  box(blade, M.iron, [-.044, .044], [-.19, .19], [-.023, .027]);
  box(blade, M.steel, [-1.77, 0], [-.18, .18], [-.013, .009]);
  box(blade, M.snow, [-1.75, -.05], [.18, .201], [-.018, .016]);
  const enamel = sticker(blade, streetBlade(), -.906, 0, .011, 1.728, .36);
  enamel.roughness = .39;
  enamel.emissiveIntensity = .36;

  const step = concrete();
  box(cut, step, [-.95, .95], [0, .3], [-.3, .45]);
  box(cut, step, [-1.15, 1.15], [0, .15], [-.3, .8]);
  for (const [y, edge] of [[.3, .45], [.15, .8]]) {
    box(cut, M.steel, [-.94, .94], [y - .03, y + .002], [edge - .025, edge + .006]);
  }
  box(cut, M.tyre, [-.53, .53], [.3, .314], [.03, .395]);
  for (let x = -.5; x <= .5; x += .032) box(cut, M.black, [x, x + .009], [.314, .32], [.04, .38]);
  const glass = mottledGlass(true);
  for (const x of [-.94, .94]) put(cut, new PlaneGeometry(.7, 1.95), glass, x, 1.625, .004);
  put(cut, new PlaneGeometry(1, 2.26), glass, 0, 1.45, .004);
  for (const x of [-.485, .485]) {
    box(cut, M.iron, [x - .03, x + .03], [.32, 2.59], [-.04, .03]);
    box(cut, M.frame, [x - .023, x + .023], [.34, 2.54], [.03, .044]);
  }
  box(cut, M.trim, [-.5, .5], [.32, .59], [-.03, .04]);
  box(cut, M.trim, [-.5, .5], [2.46, 2.59], [-.03, .04]);
  box(cut, M.black, [-.45, -.09], [2.45, 2.54], [.04, .11]);
  box(cut, M.iron, [.32, .44], [1.02, 1.52], [.005, .048]);
  for (const y of [1.08, 1.46]) box(cut, M.steel, [.36, .4], [y - .02, y + .02], [.04, .15]);
  put(cut, new CylinderGeometry(.026, .026, .42, 12), M.frame, .38, 1.27, .14);
  return sheets;
}
