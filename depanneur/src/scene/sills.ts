// The strip between the outer sash and Sonder's room plane.
import { CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, MeshBasicMaterial, SphereGeometry, TubeGeometry, Vector3, type Material } from 'three/webgpu';
import { GLASS, SASH, type Opening } from './flat.ts';
import { M, box, put } from './kit.ts';
import { paint } from './print.ts';

const linen = paint(256, 96, d => {
  const bulb = d.createLinearGradient(0, 0, 0, 96);
  bulb.addColorStop(0, '#bf6739'); bulb.addColorStop(.58, '#ffda94'); bulb.addColorStop(1, '#e99449');
  d.fillStyle = bulb; d.fillRect(0, 0, 256, 96);
  d.fillStyle = '#73381344';
  for (let x = 0; x < 256; x += 8) d.fillRect(x, 0, 2, 96);
});
export const shade = new MeshBasicMaterial({ map: linen, color: 0 });

function oval(g: Group, mat: Material, x: number, y: number, w: number, h: number, depth: number, tilt = 0) {
  const o = put(g, new SphereGeometry(1, 12, 9), mat, x, y);
  o.scale.set(w, h, depth);
  o.rotation.z = tilt;
}

function cat(g: Group) {
  const fur = M.black;
  oval(g, fur, -.064, .123, .136, .125, .091);
  oval(g, fur, -.019, .2, .105, .184, .083, -.49);
  oval(g, fur, .068, .384, .094, .081, .076, -.15);
  oval(g, fur, .14, .366, .033, .026, .042);
  for (const x of [.008, .116]) {
    put(g, new ConeGeometry(.043, .097, 6), fur, x, .456).rotation.z = x < .05 ? .24 : -.15;
  }
  for (const z of [-.038, .038]) {
    put(g, new CylinderGeometry(.036, .022, .23, 8), fur, .079, .125, z).rotation.z = .065;
    put(g, new SphereGeometry(.035, 8, 6), fur, .103, .018, z).scale.set(1.3, .6, .7);
  }
  const tail = [[-.14, .084], [-.196, .031], [-.294, .025], [-.355, .054], [-.347, .114], [-.317, .13]];
  put(g, new TubeGeometry(new CatmullRomCurve3(tail.map(([x, y]) => new Vector3(x, y, .02))), 18, .024, 7), fur);
  oval(g, fur, -.317, .13, .024, .024, .024);
}

function reading(g: Group) {
  const x = -.102;
  put(g, new CylinderGeometry(.087, .095, .027, 20), M.wood, x, .014);
  oval(g, M.green, x, .115, .071, .108, .067);
  put(g, new CylinderGeometry(.014, .019, .22, 10), M.trim, x, .247);
  // The shade sits between the sash and the curtain.
  put(g, new CylinderGeometry(.078, .154, .199, 32), shade, x, .405).scale.z = .65;
  for (const [y, r] of [[.304, .158], [.506, .082]]) {
    put(g, new CylinderGeometry(r, r, .011, 32), M.wood, x, y).scale.z = .65;
  }
  oval(g, M.trim, x, .518, .01, .016, .01);
  for (const [i, mat] of [M.paint, M.coat, M.wood, M.green].entries()) {
    const y = i * .036, p = .193 + .016 * Math.sin(5 * i);
    box(g, mat, [p - .126, p + .126], [y, y + .036], [-.074, .074]).rotation.y = .09 * Math.cos(i * 2);
  }
}

function plant(g: Group, x: number, y: number, size: number, trail = false) {
  const pot = new Group();
  g.add(pot);
  pot.position.set(x, y, 0);
  pot.scale.setScalar(size);
  put(pot, new CylinderGeometry(.096, .065, .14, 14), M.paint, 0, .07);
  put(pot, new CylinderGeometry(.102, .102, .027, 14), M.wood, 0, .135);
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * .28, h = .16 + .08 * Math.sin(i * 8.7), dx = Math.sin(a), dy = Math.cos(a);
    put(pot, new CylinderGeometry(.004, .007, h, 5), M.green, dx * h / 2, .135 + dy * h / 2).rotation.z = -a;
    oval(pot, M.green, dx * h, .135 + dy * h, .034, .089, .019, -a);
  }
  if (!trail) return;
  for (const s of [-1, 1]) {
    const vine = Array.from({ length: s < 0 ? 6 : 10 }, (_, i) => {
      const p = new Vector3(s * (.113 + .023 * Math.sin(i * 1.7)), .146 - i * .065, .032);
      oval(pot, M.green, p.x + (i % 2 ? .023 : -.023), p.y, .029, .055, .016, i % 2 ? .75 : -.75);
      return p;
    });
    put(pot, new TubeGeometry(new CatmullRomCurve3(vine), 18, .005, 4), M.green);
  }
}

export function dressSill(wall: Group, open: Opening, foot: number) {
  if (!open.sill) return;
  const g = new Group();
  g.position.set(open.x, foot, -(GLASS + SASH) / 2);
  wall.add(g);
  switch (open.sill) {
    case 'cat': cat(g); break;
    case 'reading': reading(g); break;
    case 'basket': {
      const y = .96, x = .072, h = open.y[1] - .07 - foot - y;
      for (const s of [-1, 1]) {
        put(g, new CylinderGeometry(.005, .005, Math.hypot(h, .084), 5), M.wood, x + s * .042, y + h / 2).rotation.z = s * Math.atan2(.084, h);
      }
      plant(g, x, y, .88, true);
      break;
    }
    case 'herbs':
      plant(g, -.133, 0, .82);
      plant(g, .156, 0, .5);
      break;
    case 'radio':
      box(g, M.wood, [-.23, .14], [0, .18], [-.071, .071]);
      box(g, M.black, [-.21, .054], [.021, .156], [.071, .077]);
      for (const p of [-.175, .07]) box(g, M.black, [p, p + .014], [.18, .244], [-.012, .012]);
      box(g, M.black, [-.175, .084], [.232, .25], [-.014, .014]);
      for (const y of [.052, .128]) put(g, new CylinderGeometry(.026, .026, .024, 10), M.trim, .096, y, .077).rotation.x = Math.PI / 2;
      put(g, new CylinderGeometry(.003, .006, .48, 6), M.steel, -.008, .4).rotation.z = -.44;
      break;
  }
}
