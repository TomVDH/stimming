// The sheltered step, the returns by the side wall and the newspaper box.
import { CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, MeshStandardMaterial, NoColorSpace, Path, PlaneGeometry, Shape, Vector2 } from 'three/webgpu';
import { EMPTIES, HOUSE, NEWS } from '../measures.ts';
import { M, PACKS, box, live, matte, put } from './kit.ts';
import { snowCap } from './loft.ts';
import type { Shell } from './shop.ts';
import { notices, paint, paneGlass, sticker, streetBlade } from './print.ts';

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

/** The mould leaves rounded vents and a wide handhold. */
function cratePanel(exposed: boolean) {
  const face = new Shape();
  face.moveTo(-.2, .01); face.lineTo(.2, .01); face.lineTo(.2, .31); face.lineTo(-.2, .31);
  face.closePath();
  function slot(x: number, y: number, w: number, r: number) {
    const hole = new Path();
    hole.absarc(x - w, y, r, Math.PI / 2, 3 * Math.PI / 2, false);
    hole.absarc(x + w, y, r, -Math.PI / 2, Math.PI / 2, false);
    hole.closePath();
    face.holes.push(hole);
  }
  slot(0, .255, .055, .023);
  for (const y of [.074, .133, .192]) {
    for (const x of [-.132, -.044, .044, .132]) slot(x, y, .018, .014);
  }
  const panel = new ExtrudeGeometry(face, { depth: .009, curveSegments: 2, bevelEnabled: exposed, bevelSegments: 1, bevelThickness: .002, bevelSize: .002 });
  const { uv, position } = panel.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + position.getX(i) / .42, position.getY(i) / .32);
  return panel;
}

function crates(side: Group) {
  const red = matte(.42, .15, 29, .59), blue = matte(.4, .11, 251, .59);
  const wear = paint(256, 192, g => {
    g.fillStyle = '#aaa'; g.fillRect(0, 0, 256, 192);
    g.fillStyle = '#ededed99';
    for (let i = 0; i < 460; i++) {
      g.fillRect(128 + 128 * Math.sin(i * 41), 96 + 96 * Math.cos(i * 17), 2 + i % 9, .7);
    }
  });
  wear.colorSpace = NoColorSpace;
  red.roughnessMap = blue.roughnessMap = wear;
  const panel = cratePanel(true), back = cratePanel(false), amber = matte(.28, .064, 54, .14);
  const bottle = new LatheGeometry([
    [.04, .15], [.04, .311], [.036, .33], [.021, .352], [.016, .373],
    [.014, .434], [.018, .436], [.018, .446], [.01, .446], [.01, .426], [0, .426],
  ].map(([r, y]) => new Vector2(r, y)), 12);
  for (const [a, b] of [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1]]) {
    const crate = new Group(), m = b === 1 ? blue : red;
    crate.position.set(-EMPTIES.z + (a - .5) * .44, b * .32, EMPTIES.x);
    crate.rotation.y = .045 * Math.sin(13 * a + 5 * b);
    side.add(crate);
    for (let j = 0; j < 4; j++) {
      const face = new Group();
      face.rotation.y = j * Math.PI / 2;
      crate.add(face);
      // The wall and the next stack hide these ribs.
      const hidden = j === 2 || (b < 2 && j === (a ? 3 : 1));
      put(face, hidden ? back : panel, m, 0, 0, .19);
      for (const y of [0, .295]) box(face, m, [-.21, .21], [y, y + .025], [.181, .21]);
      if (hidden) continue;
      for (const y of [.035, .215, .279]) box(face, m, [-.205, .205], [y, y + .007], [.2, .207]);
      for (const x of [-.18, -.088, .088, .18]) box(face, m, [x - .004, x + .004], [.02, .3], [.2, .209]);
    }
    if (a + b === 2) {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        if (i === j || (a && j < 0)) continue;
        const x = i * .115, z = j * .115;
        put(crate, bottle, amber, x, .016 * Math.sin(i + 4 * j), z).rotation.z = .045 * (i - j);
      }
      snowCap(crate, (u, v, h) => [.214 * u, .32 + h, .214 * v], a ? .038 : .055, b);
    }
  }
}

function streetSign(wall: Group, side: boolean) {
  const blade = new Group(), dir = side ? 1 : -1;
  // Each wall already faces its street.
  blade.position.set(dir * .14, HOUSE.floor2 + .46, .015);
  wall.add(blade);
  box(blade, M.iron, [-.033, .033], [-.131, .131], [-.015, .019]);
  for (const y of [-.09, .09]) {
    put(blade, new CylinderGeometry(.01, .01, .012, 8), M.frame, 0, y, .022).rotation.x = Math.PI / 2;
  }
  const x = dir * .606;
  box(blade, M.steel, [x - .606, x + .606], [-.124, .124], [-.01, .007]);
  box(blade, M.snow, [x - .56, x + .56], [.124, .14], [-.015, .019]);
  const enamel = streetBlade(side);
  put(blade, new PlaneGeometry(1.152, .24), enamel, x, 0, .009);
  return enamel;
}

/** leaf: the part of the cut that swings. */
export function threshold(front: Group, side: Group, cut: Group, leaf: Group, glass: MeshStandardMaterial, shell: Shell) {
  const stand = shell.of(front), door = shell.of(cut);
  const paper = notices();
  const { x, z, width, depth } = NEWS, face = z + depth / 2;
  box(stand, M.paint, [x - .2, x + .2], [0, .55], [z - .19, z + .19]);
  box(stand, PACKS[0], [x - width / 2, x + width / 2], [.47, 1.19], [z - depth / 2, face]);
  box(stand, M.iron, [x - .26, x + .26], [.53, 1.01], [face, face + .02]);
  sticker(front, paper.daily, x, .76, face + .022, .44, .39, .02);
  box(stand, M.steel, [x - .19, x + .11], [1.04, 1.09], [face, face + .08]);
  for (const at of [x - .248, x + .248]) {
    box(stand, M.trim, [at - .012, at + .012], [.553, .993], [face + .02, face + .027]);
    for (const y of [.58, .96]) put(stand, new CylinderGeometry(.009, .009, .014, 6), M.iron, at, y, face + .029).rotation.x = Math.PI / 2;
  }
  box(stand, M.steel, [x + .136, x + .252], [1.026, 1.162], [face, face + .016]);
  box(stand, M.black, [x + .156, x + .231], [1.11, 1.124], [face + .016, face + .02]);
  put(stand, new CylinderGeometry(.023, .023, .026, 12), M.iron, x + .19, 1.065, face + .019).rotation.x = Math.PI / 2;
  snowCap(stand, (u, v, h) => [x + .329 * u, 1.19 + h, z + .291 * v], .136, 7);
  crates(shell.of(side));
  const sheets = [
    sticker(side, paper.returns, 2.55, 1.29, .009, .52, .34, -.06),
    sticker(front, paper.lease, -3.06, 1.06, .012, .385, .245, .057),
    sticker(null, paper.hours),
  ];
  live(put(leaf, new PlaneGeometry(.45, .3), sheets[2], 0, 1.81, .02));
  const blades = [streetSign(front, false), streetSign(side, true)];

  const step = concrete();
  box(door, step, [-.95, .95], [0, .3], [-.3, .45]);
  box(door, step, [-1.15, 1.15], [0, .15], [-.3, .8]);
  for (const [y, edge] of [[.3, .45], [.15, .8]]) {
    box(door, M.steel, [-.94, .94], [y - .03, y + .002], [edge - .025, edge + .006]);
    for (const side of [-1, 1]) {
      snowCap(door, (u, v, h) => [side * .81 + u * .135, y + h, edge - .17 + .178 * v], .062, 3 * side);
    }
  }
  box(door, M.tyre, [-.53, .53], [.3, .314], [.03, .395]);
  for (let x = -.5; x <= .5; x += .032) box(door, M.black, [x, x + .009], [.314, .32], [.04, .38]);
  for (const x of [-.94, .94]) put(cut, paneGlass(.7, 1.95, 2, x < 0), glass, x, 1.625, -.003);
  live(put(leaf, paneGlass(1, 2.26, 2, false), glass, 0, 1.45, -.003));
  for (const x of [-.485, .485]) {
    box(door, M.iron, [x - .03, x + .03], [.32, 2.59], [-.04, .03]);
    box(door, M.frame, [x - .023, x + .023], [.34, 2.54], [.03, .044]);
  }
  box(door, M.trim, [-.5, .5], [.32, .59], [-.03, .04]);
  box(door, M.trim, [-.5, .5], [2.46, 2.59], [-.03, .04]);
  box(door, M.black, [-.45, -.09], [2.45, 2.54], [.04, .11]);
  box(door, M.iron, [.32, .44], [1.02, 1.52], [.005, .048]);
  for (const y of [1.08, 1.46]) box(door, M.steel, [.36, .4], [y - .02, y + .02], [.04, .15]);
  put(door, new CylinderGeometry(.026, .026, .42, 12), M.frame, .38, 1.27, .14);
  return { sheets, blades };
}
