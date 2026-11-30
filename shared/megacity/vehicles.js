// @ts-check
// Megacity: vehicles for the far city's streets and sites, at full detail.
// The bench (lab.html) lists three kinds of ten. Units are metres.
// Each vehicle faces +x and stands on y = 0.
import { Group } from 'three';
import { makeKit } from './parts.js';

const L = (label, kind) => ({ label, kind });
/** Street vehicles. */
export const STREET = { sedan: L('Sedan', 'sedan'), hatch: L('Hatchback', 'hatch'), suv: L('Four-by-four', 'suv'), taxi: L('Taxi', 'taxi'), police: L('Police car', 'police'), ambulance: L('Ambulance', 'ambulance'), bus: L('City bus', 'bus'), trolley: L('Trolley bus', 'trolley'), garbage: L('Garbage truck', 'garbage'), tow: L('Tow truck', 'tow') };
/** Site trucks. */
export const TRUCKS = { mixer: L('Concrete mixer', 'mixer'), tipper: L('Tipper', 'tipper'), flatbed: L('Flatbed', 'flatbed'), lowloader: L('Low-loader', 'lowloader'), pumptruck: L('Pump truck', 'pumptruck'), tanker: L('Water tanker', 'tanker'), skiplorry: L('Skip lorry', 'skiplorry'), cranetruck: L('Crane truck', 'cranetruck'), boxvan: L('Box van', 'boxvan'), pickup: L('Pickup and light tower', 'pickup') };
/** Site plant. */
export const PLANT = { excavator: L('Excavator', 'excavator'), mini: L('Mini excavator', 'mini'), dozer: L('Bulldozer', 'dozer'), loader: L('Wheel loader', 'loader'), dumper: L('Dump truck', 'dumper'), roller: L('Roller', 'roller'), telehandler: L('Telehandler', 'telehandler'), skid: L('Skid steer', 'skid'), grader: L('Grader', 'grader'), boomlift: L('Boom lift', 'boomlift') };
const SETS = { street: STREET, trucks: TRUCKS, plant: PLANT }, PITCH = { street: 3.4, trucks: 4, plant: 4.6 };

// One vehicle, in its own group.
function build(keep, kind, paint, seed) {
  const K = makeKit(keep, paint, seed);
  const { one, drk, stl, pane, plant, dirt, wood, brick, lampW, lampC, lampR, tube, dtube, bars, cyl, tubeTo, mast } = K;
  const tyre = K.std(0x101113, 0.9), col = hex => K.std(hex, 0.45, 0.3), lit = K.glow(1, 0.8, 0.55, 0.9), Y = K.plantMat, white = K.steel;
  const wheel = (x, z, rad = 0.5, w = 0.34) => cyl(tyre, rad, rad, w, x, rad, z, 14, 'z');
  const axle = (x, track = 2.3, rad = 0.5, w = 0.34) => { for (const s of [-1, 1]) wheel(x, s * (track / 2 - w / 2), rad, w); };
  // A glazed cab: glass, a roof, four dark pillars.
  const cab = (mat, x, y, l, h, w, z = 0) => { pane.add(x, y + h / 2, z, l, h, w); one(mat, l + 0.06, 0.1, w + 0.06, x, y + h + 0.05, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) drk.add(x + sx * (l / 2 - 0.03), y + h / 2, z + sz * (w / 2 - 0.03), 0.1, h, 0.1); };
  const lights = (xf, xr, y, hw) => { for (const s of [-1, 1]) { lampC.add(xf, y, s * hw, 0.06, 0.16, 0.3); lampR.add(xr, y, s * hw, 0.06, 0.14, 0.26); } };
  const beacon = (x, y, z = 0) => lampW.add(x, y, z, 0.22, 0.16, 0.22);
  // A car: a body, a cab on it, two axles, lamps.
  const car = (mat, len, w, bh, cx, cl, ch, wr = 0.33) => { one(mat, len, bh, w, 0, 0.28 + bh / 2, 0); cab(mat, cx, 0.28 + bh, cl, ch, w - 0.16); axle(len / 2 - 0.85, w, wr, 0.24); axle(-len / 2 + 0.85, w, wr, 0.24); lights(len / 2 + 0.01, -len / 2 - 0.01, 0.28 + bh * 0.65, w / 2 - 0.3); return 0.28 + bh + ch + 0.1; };
  // A bus body: a lit window band between a skirt and a roof.
  const bus = (mat, len, x0 = 0) => { one(mat, len, 1.05, 2.55, x0, 0.88, 0); one(lit, len - 0.3, 0.95, 2.5, x0, 1.88, 0); one(mat, len, 0.4, 2.55, x0, 2.55, 0); for (let x = -len / 2 + 0.2; x <= len / 2; x += 1.4) for (const s of [-1, 1]) drk.add(x0 + x, 1.88, s * 1.26, 0.12, 0.95, 0.06); };
  // A lorry: a chassis, a forward cab, axles; the deck is at 1.25 m.
  const lorry = (mat, len, axles) => {
    drk.add(-1, 0.95, 0, len - 2.2, 0.3, 1.1);
    one(mat, 2.1, 1.1, 2.45, len / 2 - 1.05, 1.45, 0); cab(mat, len / 2 - 1.05, 2, 2, 0.85, 2.4); drk.add(len / 2 + 0.05, 0.75, 0, 0.2, 0.4, 2.45);
    axles.forEach((x, i) => axle(x, 2.5, 0.52, i ? 0.6 : 0.32));
    lights(len / 2 + 0.16, -len / 2, 1.15, 1);
  };
  const tracks = (len, gauge, h = 0.7, w = 0.5) => { for (const s of [-1, 1]) { one(tyre, len - h, h, w, 0, h / 2, s * gauge / 2); for (const e of [-1, 1]) cyl(tyre, h / 2, h / 2, w, e * (len - h) / 2, h / 2, s * gauge / 2, 12, 'z'); } drk.add(0, h * 0.7, 0, len * 0.5, h * 0.5, gauge - w); };
  let h = 2;

  if (kind === 'sedan') h = car(col(0x39424e), 4.6, 1.8, 0.6, -0.2, 2.2, 0.5);
  else if (kind === 'hatch') h = car(col(0x7c2a22), 3.9, 1.7, 0.62, -0.55, 2.4, 0.52);
  else if (kind === 'suv') { h = car(col(0x23302a), 4.8, 1.95, 0.85, -0.5, 3, 0.62, 0.4); for (const s of [-1, 1]) dtube.add([-1.9, h + 0.05, s * 0.7], [0.9, h + 0.05, s * 0.7], 0.025); }
  else if (kind === 'taxi') { h = car(col(0xc79a1e), 4.6, 1.8, 0.6, -0.2, 2.2, 0.5); lampW.add(-0.2, h + 0.1, 0, 0.3, 0.16, 0.7); h += 0.2; }
  else if (kind === 'police') { h = car(white, 4.8, 1.85, 0.62, -0.2, 2.2, 0.5); drk.add(-0.2, 0.6, 0, 2.3, 0.5, 1.87); lampR.add(-0.2, h + 0.08, -0.4, 0.25, 0.12, 0.5); lampC.add(-0.2, h + 0.08, 0.4, 0.25, 0.12, 0.5); h += 0.15; }
  else if (kind === 'ambulance') {
    one(white, 2, 0.9, 2.1, 1.9, 0.95, 0); cab(white, 1.7, 1.4, 1.5, 0.75, 2); one(white, 3.7, 2.2, 2.25, -0.95, 1.65, 0);
    one(col(0xa3321f), 3.72, 0.3, 2.27, -0.95, 1.3, 0); axle(2, 2.1, 0.38, 0.26); axle(-1.6, 2.25, 0.38, 0.3);
    lights(2.91, -2.81, 0.95, 0.75); lampR.add(1.5, 2.36, -0.5, 0.3, 0.14, 0.5); lampC.add(1.5, 2.36, 0.5, 0.3, 0.14, 0.5); lampW.add(-2.82, 2.4, 0, 0.05, 0.2, 1.4); h = 2.8;
  } else if (kind === 'bus') {
    bus(col(0x2d5a7a), 12); axle(3.6, 2.55, 0.5, 0.32); axle(-3.2, 2.55, 0.5, 0.5);
    lampW.add(6.02, 2.5, 0, 0.05, 0.28, 1.7); lights(6.02, -6.02, 0.8, 1); stl.add(0, 2.9, 0, 3, 0.3, 1.6); h = 3.05;
  } else if (kind === 'trolley') {
    // An articulated trolley bus: two bodies, a bellows, two poles to the wire.
    const m = col(0x2d5a7a);
    bus(m, 9.6, 4.4); bus(m, 7.6, -4.9); drk.add(-0.75, 1.7, 0, 0.9, 2.5, 2.4);
    axle(7.2, 2.55, 0.5, 0.32); axle(1.2, 2.55, 0.5, 0.5); axle(-6.4, 2.55, 0.5, 0.5);
    lampW.add(9.22, 2.5, 0, 0.05, 0.28, 1.7); lights(9.22, -8.72, 0.8, 1);
    stl.add(-3, 2.9, 0, 2.2, 0.3, 1.5); for (const s of [-1, 1]) dtube.add([-3, 3, s * 0.35], [-9.6, 5.6, s * 0.35], 0.035);
    h = 5.6;
  } else if (kind === 'garbage') {
    const m = col(0x3f5a3c);
    lorry(white, 8.6, [2.9, -2.2, -3.5]); one(m, 5.2, 2.3, 2.5, -0.9, 2.5, 0); one(m, 1.8, 2, 2.5, -4, 2.1, 0).rotation.z = -0.5; drk.add(-4.5, 1.1, 0, 0.9, 0.5, 2.4);
    beacon(2.4, 3.05, 0.8); beacon(-3.6, 3.5, 0); h = 3.7;
  } else if (kind === 'tow') {
    lorry(col(0xa3321f), 7.6, [2.5, -2.4]); stl.add(-1.2, 1.3, 0, 5, 0.2, 2.4); tubeTo(K.dark, [-0.4, 1.4, 0], [-4.4, 3.2, 0], 0.14); dtube.add([-4.4, 3.2, 0], [-4.5, 1.2, 0], 0.03);
    stl.add(0.6, 2, 0, 0.5, 1.2, 2.2); lampW.add(2.2, 3.02, 0, 0.3, 0.14, 1.4); h = 3.3;
  } else if (kind === 'mixer') {
    lorry(white, 8.8, [3, -1.9, -3.2]); tubeTo(K.steel, [1.6, 2.2, 0], [-3.2, 3.5, 0], 1.25, 1.05, 16); tubeTo(K.steel, [-3.2, 3.5, 0], [-4.2, 3.8, 0], 1.05, 0.45, 16);
    for (const q of [0.25, 0.6]) tubeTo(col(0xa3321f), [1.6 - 4.8 * q, 2.2 + 1.3 * q, 0], [1.6 - 4.8 * (q + 0.05), 2.2 + 1.3 * (q + 0.05), 0], 1.26 - q * 0.2, 1.26 - q * 0.2, 16);
    tube.add([-3.9, 1.4, 0], [-3.9, 3, 0], 0.06); one(K.dark, 1.8, 0.1, 0.5, -4.7, 1.9, 0).rotation.z = 0.5; beacon(2.4, 3.05, 0.8); h = 4.3;
  } else if (kind === 'tipper') {
    lorry(col(0xc79a1e), 8.2, [2.7, -2, -3.3]); const tub = new Group();
    for (const [w, hh, d, x, y, z] of [[5.4, 0.15, 2.5, 0, 0, 0], [5.4, 1.2, 0.12, 0, 0.6, 1.2], [5.4, 1.2, 0.12, 0, 0.6, -1.2], [0.12, 1.6, 2.5, 2.7, 0.8, 0]]) { const p = one(K.steel, w, hh, d, x, y, z); tub.add(p); }
    const load = one(K.earth, 4.8, 0.7, 2.2, -0.2, 0.8, 0); tub.add(load);
    tub.position.set(-1.3, 1.9, 0); tub.rotation.z = -0.32; K.group.add(tub);
    tubeTo(K.dark, [0.6, 1.2, 0], [1, 2.4, 0], 0.1); beacon(2.2, 3.05, 0.8); h = 4.2;
  } else if (kind === 'flatbed') {
    lorry(white, 9.6, [3.4, -2.6, -3.9]); wood.add(-1.2, 1.3, 0, 7, 0.12, 2.5); stl.add(2.35, 2, 0, 0.1, 1.4, 2.4);
    for (let k = 0; k < 14; k++) bars.add([-4.5, 1.5 + (k % 2) * 0.1, -0.9 + (k % 7) * 0.3], [2, 1.5 + (k % 2) * 0.1, -0.9 + (k % 7) * 0.3], 0.03);
    for (const x of [-3.5, -1, 1.2]) for (const s of [-1, 1]) tube.add([x, 1.3, s * 1.2], [x, 2.1, s * 1.2], 0.04); h = 2.95;
  } else if (kind === 'lowloader') {
    lorry(col(0x4d6272), 5.4, [1.4, -1.2, -2.3]); drk.add(-8.5, 0.9, 0, 9.4, 0.3, 2.7); drk.add(-3.2, 1.25, 0, 2, 0.3, 2.5);
    for (const x of [-10, -11.3, -12.6]) axle(x, 2.7, 0.42, 0.5);
    K.digger(-8.6, 1.05, 0, Math.PI, 0.75); lampR.add(-13.2, 1, 0, 0.05, 0.14, 2); beacon(0.8, 3.05, 0.8); h = 4.4;
  } else if (kind === 'pumptruck') {
    lorry(white, 10, [3.6, 2.2, -2.6, -3.9]); stl.add(-1, 1.5, 0, 6.6, 0.5, 2.3); cyl(K.dark, 0.7, 0.7, 0.9, -0.8, 2.2, 0, 14);
    // The boom rides folded, in three layers over the cab.
    for (let k = 0; k < 3; k++) one(k % 2 ? K.dark : K.steel, 8.6 - k * 0.6, 0.34, 0.5, 0.2 + k * 0.2, 3 + k * 0.42, (k - 1) * 0.3);
    for (const x of [-3.4, 1.4]) for (const s of [-1, 1]) drk.add(x, 1.3, s * 1.1, 0.4, 0.7, 0.4);
    one(K.dark, 1.2, 0.9, 1.8, -4.6, 1.3, 0); beacon(4.2, 3.05, 0.8); h = 4.3;
  } else if (kind === 'tanker') {
    lorry(col(0x4d6272), 8.4, [2.8, -2, -3.3]); cyl(K.steel, 1.15, 1.15, 5.4, -1.3, 2.55, 0, 18, 'x'); for (const x of [-3.6, 1]) cyl(K.dark, 1.2, 1.2, 0.12, x, 2.55, 0, 18, 'x');
    dtube.add([-4.2, 0.7, -1.2], [-4.2, 0.7, 1.2], 0.05); cyl(K.dark, 0.3, 0.3, 0.2, -1.3, 3.75, 0, 10); beacon(2.2, 3.05, 0.8); h = 3.9;
  } else if (kind === 'skiplorry') {
    lorry(col(0xc79a1e), 6.8, [2.1, -2]); stl.add(-1.3, 1.9, 0, 3.4, 1.2, 1.9); dirt.add(-1.3, 2.6, 0, 3, 0.3, 1.6);
    for (const s of [-1, 1]) { tubeTo(K.dark, [-2.8, 1.3, s * 1.15], [-0.6, 3.5, s * 1.15], 0.1); dtube.add([-0.6, 3.5, s * 1.15], [-0.4, 2.4, s * 1], 0.02); dtube.add([-0.6, 3.5, s * 1.15], [-2.2, 2.4, s * 1], 0.02); }
    beacon(1.8, 3.05, 0.8); h = 3.7;
  } else if (kind === 'cranetruck') {
    lorry(white, 8.6, [2.9, -2.2, -3.5]); wood.add(-1.6, 1.3, 0, 5.4, 0.12, 2.5);
    cyl(K.dark, 0.3, 0.3, 1.6, 1.5, 2, 0, 10); tubeTo(Y, [1.5, 2.8, 0], [0.9, 5, 0], 0.16); tubeTo(Y, [0.9, 5, 0], [-2.6, 5.6, 0], 0.13); dtube.add([-2.6, 5.6, 0], [-2.6, 3, 0], 0.02);
    for (let k = 0; k < 4; k++) brick.add(-2.6 + (k % 2) * 1.1 - 0.5, 1.9 + Math.floor(k / 2) * 0.9, 0, 1, 0.8, 1); for (const s of [-1, 1]) drk.add(1.5, 0.7, s * 1.6, 0.3, 0.9, 0.3); h = 5.8;
  } else if (kind === 'boxvan') {
    one(white, 2, 0.9, 2.1, 2.2, 0.95, 0); cab(white, 2, 1.4, 1.5, 0.75, 2); one(white, 4.4, 2.5, 2.3, -1, 1.85, 0); drk.add(-1, 0.55, 0, 4.2, 0.2, 1);
    axle(2.3, 2.1, 0.38, 0.26); axle(-2, 2.3, 0.38, 0.44); lights(3.21, -3.21, 0.95, 0.75); lampW.add(-3.22, 1.9, 0, 0.04, 1.6, 1.4); h = 3.2;
  } else if (kind === 'pickup') {
    // A pickup tows a light tower: a mast on a trailer, four floods.
    const m = col(0x2f3a45);
    one(m, 5.4, 0.7, 1.9, 1.5, 0.75, 0); cab(m, 1.9, 1.1, 2, 0.6, 1.75); for (const s of [-1, 1]) one(m, 1.9, 0.5, 0.08, -0.25, 1.3, s * 0.92); one(m, 0.08, 0.5, 1.9, -1.2, 1.3, 0);
    axle(3.2, 1.9, 0.4, 0.28); axle(0, 1.9, 0.4, 0.28); lights(4.21, -1.21, 0.9, 0.7); beacon(1.9, 1.86);
    dtube.add([-1.2, 0.6, 0], [-2.6, 0.6, 0], 0.04); plant.add(-3.6, 1, 0, 2, 0.9, 1.4); axle(-3.6, 1.7, 0.32, 0.22);
    mast(-3.6, 0, 8, 0.12, 1.4); for (const [ax, az] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lampC.add(-3.6 + ax * 0.35, 8.1, az * 0.35, 0.4, 0.25, 0.4);
    for (const s of [-1, 1]) tube.add([-3.6, 1.2, 0], [-3.6, 0.1, s * 1.8], 0.03); h = 8.3;
  } else if (kind === 'excavator') { K.digger(0, 0, 0, 0, 1.35); plant.add(-2.4, 2.3, 0, 1.2, 1.4, 3); h = 6.4; }
  else if (kind === 'mini') { K.digger(0, 0, 0, 0, 0.5); drk.add(1.15, 0.25, 0, 0.12, 0.45, 1.5); h = 2.6; }
  else if (kind === 'dozer') {
    tracks(4.2, 2.1, 0.9, 0.55); one(Y, 3.2, 1, 1.5, -0.1, 1.5, 0); cab(Y, -0.9, 2, 1.4, 0.9, 1.4); one(Y, 1.5, 0.5, 1.4, 1.1, 2.2, 0);
    one(K.steel, 0.25, 1.3, 3.4, 2.75, 0.75, 0).rotation.z = -0.15; for (const s of [-1, 1]) tubeTo(Y, [0.4, 0.8, s * 1.45], [2.6, 0.6, s * 1.45], 0.1);
    drk.add(-2.4, 0.6, 0, 0.3, 0.9, 1.6); tube.add([0.6, 2.4, 0.5], [0.6, 3.2, 0.5], 0.05); lights(1.86, -2.2, 2.2, 0.5); h = 3.2;
  } else if (kind === 'loader') {
    for (const x of [1.5, -1.6]) axle(x, 2.6, 0.8, 0.6); one(Y, 2.4, 1.1, 1.9, -1.5, 1.6, 0); one(Y, 1.6, 0.8, 1.6, 1.1, 1.4, 0); cab(Y, -0.6, 2.15, 1.5, 1, 1.5);
    drk.add(-2.75, 1.4, 0, 0.3, 1, 2); for (const s of [-1, 1]) tubeTo(Y, [0.9, 1.9, s * 0.8], [3.4, 0.9, s * 0.8], 0.13);
    one(K.steel, 1.3, 1, 2.9, 3.9, 0.7, 0).rotation.z = 0.25; lights(1.91, -2.9, 1.5, 0.6); beacon(-0.6, 3.34); h = 3.4;
  } else if (kind === 'dumper') {
    // An articulated dump truck: a cab unit, a hinge, a tub on two axles.
    one(Y, 2.6, 1.1, 2.3, 3, 1.8, 0); cab(Y, 2.6, 2.35, 1.5, 0.9, 1.6); axle(3, 2.9, 0.85, 0.7); drk.add(1.3, 1.3, 0, 1, 0.5, 0.8);
    for (const x of [-1.2, -3.2]) axle(x, 2.9, 0.85, 0.7); drk.add(-2, 1.5, 0, 5, 0.4, 1.4);
    const tub = one(Y, 5.6, 1.5, 2.9, -2, 2.6, 0); tub.rotation.z = 0.06; one(K.earth, 5, 0.6, 2.5, -2.1, 3.5, 0).rotation.z = 0.06; one(Y, 1.4, 0.15, 2.9, 1.1, 3.5, 0);
    lights(4.31, -4.8, 1.8, 0.8); beacon(2.6, 3.42); h = 3.9;
  } else if (kind === 'roller') {
    cyl(K.steel, 0.75, 0.75, 2.1, 1.7, 0.75, 0, 20, 'z'); axle(-1.5, 2.1, 0.7, 0.6); one(Y, 2.6, 0.9, 1.7, -0.9, 1.5, 0); for (const s of [-1, 1]) one(Y, 2.2, 0.25, 0.12, 1.5, 1.1, s * 1.12);
    one(Y, 0.3, 0.6, 2.3, 0.5, 1.1, 0); for (const sx of [-0.2, -1.6]) for (const s of [-1, 1]) tube.add([sx, 1.9, s * 0.75], [sx, 3.1, s * 0.75], 0.05); one(Y, 1.7, 0.08, 1.7, -0.9, 3.14, 0);
    drk.add(-0.9, 2.2, 0, 0.5, 0.6, 0.5); lights(0.66, -2.2, 1.6, 0.6); beacon(-0.9, 3.26); h = 3.3;
  } else if (kind === 'telehandler') {
    for (const x of [1.6, -1.4]) axle(x, 2.3, 0.6, 0.45); one(Y, 4.4, 0.9, 1.3, 0, 1.25, 0.3); cab(Y, -0.2, 1.7, 1.3, 1, 0.9, -0.55); one(Y, 1.3, 0.8, 0.9, -0.2, 1.1, -0.55);
    tubeTo(Y, [-2, 1.9, 0.4], [3.6, 5.4, 0.4], 0.22); tubeTo(K.steel, [3.6, 5.4, 0.4], [5.6, 6.65, 0.4], 0.16); drk.add(5.7, 6.2, 0.4, 0.12, 1.1, 1.3);
    for (const s of [-1, 1]) drk.add(6.3, 5.7, 0.4 + s * 0.4, 1.2, 0.07, 0.12); wood.add(6.3, 5.8, 0.4, 1.2, 0.12, 1.2); brick.add(6.3, 6.3, 0.4, 1, 0.8, 1);
    lights(2.21, -2.21, 1.3, 0.5); beacon(-0.2, 2.86, -0.55); h = 6.9;
  } else if (kind === 'skid') {
    for (const x of [0.6, -0.6]) axle(x, 1.7, 0.4, 0.3); one(Y, 2.2, 0.8, 1.1, -0.1, 0.95, 0); for (const sx of [-0.9, 0.4]) for (const s of [-1, 1]) tube.add([sx, 1.3, s * 0.5], [sx, 2.1, s * 0.5], 0.04); one(K.dark, 1.5, 0.06, 1.1, -0.25, 2.12, 0);
    for (const s of [-1, 1]) tubeTo(Y, [-1, 1.8, s * 0.72], [1.7, 0.6, s * 0.72], 0.08); one(K.steel, 0.7, 0.6, 1.8, 2, 0.4, 0); lights(1.01, -1.21, 1.1, 0.4); h = 2.2;
  } else if (kind === 'grader') {
    // A grader: a long neck to the front axle, a blade slung under it.
    axle(4.2, 2.3, 0.6, 0.32); for (const x of [-2, -3.5]) axle(x, 2.5, 0.65, 0.5); one(Y, 3.6, 1.1, 1.6, -2.7, 1.7, 0); cab(Y, -1.2, 2.25, 1.5, 1.1, 1.5);
    tubeTo(Y, [-0.6, 2, 0], [4.2, 1.5, 0], 0.2); tube.add([4.2, 0.6, 0], [4.2, 1.5, 0], 0.1);
    const blade = one(K.steel, 0.15, 0.7, 3.7, 1.6, 0.5, 0); blade.rotation.y = 0.5; cyl(K.dark, 0.7, 0.7, 0.12, 1.6, 1.05, 0, 16); for (const s of [-1, 1]) dtube.add([1.2, 1.9, s * 0.4], [1.6, 1.05, s * 0.6], 0.05);
    lights(-0.4, -4.5, 2, 0.6); beacon(-1.2, 3.52); h = 3.6;
  } else {
    // A boom lift: a base, a turret, two boom parts, a basket at 11 m.
    for (const x of [1.1, -1.1]) axle(x, 2.2, 0.45, 0.35); one(Y, 3, 0.6, 1.5, 0, 0.9, 0); one(Y, 2.4, 0.9, 1.3, -0.4, 1.65, 0); drk.add(-1.5, 1.6, 0, 0.5, 0.9, 1.4);
    tubeTo(Y, [-1.2, 2.2, 0], [-0.2, 7, 0], 0.18); tubeTo(K.steel, [-0.2, 7, 0], [3.4, 10.6, 0], 0.14); tubeTo(K.dark, [3.4, 10.6, 0], [4.2, 10.2, 0], 0.08);
    drk.add(4.8, 10, 0, 1.2, 0.06, 0.9); for (const q of [4.2, 5.4]) for (const s of [-1, 1]) tube.add([q, 10, s * 0.45], [q, 11.1, s * 0.45], 0.025);
    for (const s of [-1, 1]) tube.add([4.2, 11.1, s * 0.45], [5.4, 11.1, s * 0.45], 0.025); lampW.add(4.8, 11.3, 0, 0.25, 0.15, 0.25); h = 11.4;
  }
  return { group: K.group, parts: K.finish(), steel: K.steel, h };
}

/**
 * A vehicle, or a line-up of one whole kind.
 * @param {(o: any) => any} keep Marks a geometry or material for disposal.
 * @param {{ kind?: string, lineup?: string, paint?: number, seed?: number }} [o] `lineup` is 'street', 'trucks' or 'plant'.
 */
export function makeVehicle(keep, { kind = 'sedan', lineup = '', paint = 0xc9c6bb, seed = 77 } = {}) {
  if (!lineup) { const v = build(keep, kind, paint, seed); return { group: v.group, top: { rotation: { y: 0 } }, steel: v.steel, parts: v.parts, h: v.h, r: 6, note: Object.values({ ...STREET, ...TRUCKS, ...PLANT }).find(o => o.kind === kind)?.label ?? kind }; }
  // The line-up: all ten side by side, each nose toward +z.
  const group = new Group(), ids = Object.keys(SETS[lineup]), all = ids.map((id, i) => { const v = build(keep, id, paint, seed + i); v.group.position.x = (i - (ids.length - 1) / 2) * PITCH[lineup]; v.group.rotation.y = -Math.PI / 2; group.add(v.group); return v; });
  return { group, top: { rotation: { y: 0 } }, steel: { color: { set: c => all.forEach(v => v.steel.color.set(c)) } }, parts: all.reduce((n, v) => n + v.parts, 0), h: Math.max(...all.map(v => v.h)), r: ids.length * PITCH[lineup] / 2 + 2, note: `${ids.length} in a row: ${ids.map(id => SETS[lineup][id].label.toLowerCase()).join(', ')}` };
}
