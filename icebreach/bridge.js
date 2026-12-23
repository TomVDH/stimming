import {
  BoxGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PointLight, SphereGeometry, SpotLight,
  TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUB } from './sub.js';
import { ease, extension, watchPose } from './watch.js';

const rubber = 0x121823, steel = 0x526076, stripe = 0xe6ecdd;
const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.38 });
const cloth = new MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });

function child(parent, obj, x, y, z) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}

// One draw per joint, including its seams and fittings.
function part(parent, material, x, y, z, build) {
  const shapes = [];
  function add(g, colour, a, b, c) {
    const tint = new Color(colour);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    shapes.push(g.translate(a, b, c));
  }
  build({
    box: (col, a, b, c, w, h, d) => add(new BoxGeometry(w, h, d), col, a, b, c),
    oval: (col, a, b, c, w, h, d) => add(new SphereGeometry(1, 12, 9).scale(w, h, d), col, a, b, c),
    drum: (col, a, b, c, r, h) => add(new CylinderGeometry(r, r, h, 24), col, a, b, c),
    ring: (col, a, b, c, r, w) => add(new TorusGeometry(r, w, 6, 24).rotateX(Math.PI / 2), col, a, b, c),
  });
  const mesh = child(parent, new Mesh(mergeGeometries(shapes), material), x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function lookout(deck, coat, hasLamp) {
  const feet = child(deck, new Group(), 0, 0, 0);
  const body = part(feet, cloth, 0, 0.85, 0, ({ oval, box, drum }) => {
    oval(coat, 0, 0.35, 0, 0.29, 0.46, 0.215);
    drum(coat, 0, 0.19, 0, 0.247, 0.33);
    drum(rubber, 0, 0.18, 0, 0.254, 0.065);
    oval(coat, 0, 0.55, 0, 0.32, 0.2, 0.2);
    box(rubber, 0, 0.4, 0.211, 0.026, 0.42, 0.026);
    for (const s of [-1, 1]) {
      box(stripe, s * 0.15, 0.49, 0.17, 0.062, 0.25, 0.054);
      box(coat, s * 0.16, 0.3, 0.18, 0.13, 0.12, 0.07);
    }
    oval(rubber, 0, 0.71, 0, 0.213, 0.13, 0.2);
  });
  const hood = part(body, cloth, 0, 0.8, 0, ({ oval, box }) => {
    oval(coat, 0, 0.042, -0.026, 0.189, 0.217, 0.204);
    oval(0xc3ae96, 0, 0.033, 0.072, 0.175, 0.192, 0.142);
    oval(rubber, 0, 0.017, 0.103, 0.137, 0.15, 0.136);
    box(0x556777, 0, 0.063, 0.221, 0.2, 0.06, 0.038);
  });
  const limbs = [-1, 1].map(s => {
    const leg = part(feet, cloth, 0.137 * s, 0.91, 0, ({ oval, box }) => {
      oval(0x253043, 0, -0.24, 0, 0.136, 0.32, 0.15);
      oval(0x222c3b, 0, -0.6, 0, 0.112, 0.29, 0.12);
      box(rubber, 0, -0.824, 0.052, 0.21, 0.17, 0.35);
    });
    const arm = part(body, cloth, s * 0.29, 0.58, 0, ({ oval, drum }) => {
      oval(coat, 0, -0.152, 0, 0.115, 0.265, 0.116);
      drum(stripe, 0, -0.21, 0, 0.116, 0.042);
    });
    const fore = part(arm, cloth, 0, -0.34, 0, ({ oval }) => {
      oval(coat, 0, -0.135, 0, 0.103, 0.219, 0.106);
      oval(rubber, 0, -0.336, 0, 0.093, 0.125, 0.1);
    });
    return { leg, arm, fore, s };
  });
  const binoculars = !hasLamp && part(hood, metal, 0, 0.055, 0.28, ({ box, oval }) => {
    box(rubber, 0, 0, 0, 0.234, 0.069, 0.14);
    for (const s of [-1, 1]) oval(rubber, 0.09 * s, 0, 0.06, 0.08, 0.079, 0.158);
  });
  function pose(climb, walk, turn, raise) {
    feet.visible = climb > 0;
    const sign = hasLamp ? 1 : -1;
    const step = Math.sin(walk * Math.PI * 3) * Math.sin(walk * Math.PI);
    const pull = Math.sin(climb * Math.PI);
    feet.position.set(sign * walk * (hasLamp ? 2.45 : 1.8),
      -2.02 * (1 - climb) + 0.09 * Math.abs(step) + 0.14 * Math.sin(walk * Math.PI),
      walk * (hasLamp ? 0.56 : 0.28));
    feet.rotation.y = sign * 1.36 + (turn - sign * 1.36) * ease(0.55, 1, walk);
    body.rotation.x = 0.36 * pull + 0.105 * (1 - raise);
    hood.rotation.x = 0.32 * (1 - raise);
    hood.rotation.y = 0.2 * sign * (1 - walk);
    if (binoculars) binoculars.visible = raise > 0.8;
    for (const { arm, fore, leg, s } of limbs) {
      const reach = hasLamp && s === -1 ? 0 : raise;
      leg.rotation.x = s * 0.52 * step - 0.6 * pull * (1 + s * Math.cos(4 * Math.PI * climb));
      arm.rotation.x = -0.16 + s * 0.37 * step - 1.12 * pull - (hasLamp ? 0.52 : 1.05) * reach;
      arm.rotation.z = s * (0.11 - 0.33 * reach);
      fore.rotation.x = -0.39 - 0.42 * pull - (hasLamp ? 0.68 : 1.48) * reach;
    }
  }
  return { pose, hand: limbs[1].fore };
}

export function bridge(sub, poles, hull) {
  const masts = poles.map(({ geometry }) => {
    const mesh = new Mesh(geometry, hull);
    mesh.castShadow = true;
    sub.add(mesh);
    return mesh;
  });
  const deck = child(sub, new Group(), 8.12, SUB.roof, 0.88);
  part(deck, metal, 0, 0, 0, ({ drum, ring, box }) => {
    drum(rubber, 0, 0.04, 0, 0.55, 0.14);
    ring(steel, 0, 0.115, 0, 0.495, 0.03);
    // The ladder follows the curved shoulder of the sail.
    for (let i = 0; i < 13; i++) {
      const y = -0.13 - 0.31 * i;
      const z = Math.min(1.96, 1.48 - 0.85 * y);
      box(steel, -1.16, y, z, 0.54, 0.038, 0.055);
      for (const s of [-1, 1]) box(steel, -1.16 + s * 0.245, y, z - 0.087, 0.04, 0.04, 0.21);
    }
    for (let i = 0; i < 12; i++) {
      box(0xb4c6cb, 0.34, -1.04 - i * 0.25, 1.88, i % 4 === 0 ? 0.28 : 0.13, 0.039, 0.027);
    }
    for (let i = 0; i < 5; i++) {
      const x = 2.38 + i * 0.58;
      const z = 1.745 - i * 0.086;
      box(steel, x, -0.925, z, 0.515, 0.32, 0.1);
    }
    for (const s of [-1, 1]) {
      box(steel, -1.16 + s * 0.24, 0.085, 1.22, 0.043, 0.25, 0.048);
      box(steel, -1.16 + s * 0.24, 0.2, 1.375, 0.043, 0.043, 0.35);
      box(steel, -1.16 + s * 0.24, 0.01, 1.54, 0.043, 0.41, 0.048);
    }
  });
  const glass = new MeshStandardMaterial({ color: 0x203144, roughness: 0.17, emissive: 0xff8038 });
  for (let i = 0; i < 5; i++) {
    const pane = child(deck, new Mesh(new BoxGeometry(0.45, 0.24, 0.064), glass),
      2.38 + i * 0.58, -0.925, 1.8 - i * 0.086);
    pane.rotation.y = 0.145;
  }
  const lid = part(deck, metal, 0, 0.145, -0.52, ({ drum, ring, box }) => {
    drum(steel, 0, 0, 0.52, 0.526, 0.084);
    drum(rubber, 0, -0.04, 0.52, 0.455, 0.022);
    ring(steel, 0, -0.088, 0.52, 0.33, 0.022);
    box(steel, 0, -0.094, 0.52, 0.69, 0.048, 0.038);
    box(steel, 0, -0.094, 0.52, 0.038, 0.048, 0.69);
  });
  const well = child(deck, new Mesh(new CylinderGeometry(0.455, 0.455, 0.025, 32),
    new MeshBasicMaterial()), 0, 0.116, 0);
  const first = lookout(deck, 0xff5722, true);
  const second = lookout(deck, 0xffb929, false);
  const lantern = child(deck, new PointLight(0xff9a4b, 0, 5), -0.22, 0.52, 0.85);
  const ladder = child(deck, new PointLight(0xafddff, 0, 8), -1.68, 0.23, 3.1);
  const bounce = child(deck, new PointLight(0xffbc72, 0, 4), 0, 0, 0);
  const beam = child(deck, new SpotLight(0xffdba4, 0, 46, 0.16, 0.75), 0, 0, 0);
  deck.add(beam.target);
  const bulb = child(deck, new Mesh(new SphereGeometry(0.092, 12, 8),
    new MeshBasicMaterial()), 0, 0, 0);
  const hand = new Vector3();
  function set(t, direction) {
    for (let i = 0; i < masts.length; i++) {
      const k = extension(i, t);
      masts[i].visible = k > 0;
      masts[i].position.y = poles[i].stroke * k - poles[i].depth;
    }
    const p = watchPose(t);
    lid.rotation.x = -1.93 * p.lid;
    glass.emissiveIntensity = 0.16 * ease(0, 0.55, t);
    ladder.intensity = 6.2 * ease(0.35, 1.1, t);
    lantern.intensity = 3.1 * p.lid;
    well.material.color.setRGB(3.4 * p.lid, 0.7 * p.lid, 0.12 * p.lid);
    first.pose(p.first, p.forward, 0.42 + direction * 0.83, p.lamp);
    second.pose(p.second, p.aft, -0.63 + direction * 0.48, p.glasses);
    beam.intensity = 1450 * p.lamp;
    bounce.intensity = 0.62 * p.lamp;
    bulb.visible = p.lamp > 0;
    if (!bulb.visible) return;
    // Keep the lamp on the mitten, even halfway through a recall.
    first.hand.localToWorld(hand.set(0, -0.46, 0));
    bulb.position.copy(deck.worldToLocal(hand));
    bulb.material.color.setRGB(6 * p.lamp, 3.4 * p.lamp, 1.2 * p.lamp);
    bounce.position.copy(bulb.position);
    bounce.position.z += 0.12;
    beam.position.copy(bulb.position);
    beam.target.position.set(9.8 + direction * 12, -4.55, 15.6 - direction * 6.5);
  }
  set(0, 0);
  return set;
}
