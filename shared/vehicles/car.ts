// The cars of the shared vehicles: close-up models for three.js 0.170 to 0.187.
// Units are metres.
// The car points along +x; the origin is on the ground under its centre.
import {
  AdditiveBlending, BufferGeometry, RingGeometry,
  Group, Mesh, Shape, ExtrudeGeometry, LatheGeometry, SphereGeometry, TorusGeometry, BoxGeometry, CylinderGeometry, PlaneGeometry,
  CanvasTexture, DataTexture, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, Matrix4, Quaternion, Euler,
  Vector2, Vector3, Color, Float32BufferAttribute, MeshDepthMaterial, REVISION, RGBADepthPacking, RepeatWrapping, SRGBColorSpace, TextureLoader,
} from 'three';
import type { Camera, Material, Scene, Texture, WebGLRenderer } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeSkin } from './carbody.js';
import { compactBody } from './compact.js';
import { compactWheel } from './compactwheel.js';
import { prismShade, tailShade } from './compacttail.js';
import { compactNear, loadCompact, compactBody as nearBody, compactWheel as nearWheel } from './compactnear.js';
import { plateSheet } from './compactplate.js';
import type { PlateKind } from './compactplate.js';
import { LENS, METAL as METALS, WHEEL, WORN } from './meshwork.js';
import type { Coat as CloseCoat } from './meshwork.js';
import { makeClown, makeWedge } from './clowntruck.js';
import { CAR, rareCar } from './sizes.js';
import { ROLL_Y } from './springs.js';

// Newer three.js keeps the light and the mirror colours of a material apart, under other names.
const LATE = Number(REVISION) >= 186;

// The rare car's near model is one large file. Only a page with the rare car loads it.
// Without the file the rare car has its first body.
if (globalThis.location && rareCar()) await loadCompact().catch(() => {});

/** Marks a geometry, material or texture for disposal, and gives it back. */
export type Keep = <T extends BufferGeometry | Material | Texture>(o: T) => T;

type Point = number[];
type Line = Point[];
/** The surface of a small part: a colour, or one of the car's own materials. */
type Coat = number | 'dark' | 'paint' | 'red' | 'lamp';
/** A strip on the side: front, rear, low, high. */
type Wrap = [Coat, ...number[]];
/** A strip round an end, 1 for the front, -1 for the rear: low, high, from, to, how far off. See band() in carbody.ts. */
type Band = [Coat, ...number[]];
const SILVER = 0xb9bdc1, AMBER = 0xd4620c, CLEAR = 0xc9c9c4;
/** One kind of car: its size, and its side profile in x and y. */
interface Kind {
  label: string;
  /** Length, width, height. */
  L: number; W: number; H: number;
  /** Wheelbase and wheel radius. */
  wb: number; r: number;
  /** The front, from the bumper's foot up to the bonnet's edge. */
  nose: Point[];
  /** The body's top, from the bonnet's edge back, then down the tail. */
  top: Point[];
  /** The glasshouse outline. */
  glass: Point[];
  /** The old body's roof panel. A kind without it has one body only. */
  roof?: Point[];
  /** The proportions of the curved body, a key of STYLES. flat: the steel wedge. */
  style: keyof typeof STYLES | 'flat';
  /** Where the driver's head stands, and its turn about y. */
  driver?: number[];
  /** What the curved body changes. The old body keeps the rest. */
  curve?: Partial<Kind>;
  /** The height of the lower edge between the wheels. */
  sill?: number;
  /** Dark strips round the wheel arches and along the sill, this wide. */
  clad?: number;
  /** An open bed: its front and rear in x, and its floor's height. */
  bed?: { from: number; to: number; floor: number };
  /** A hard cover over the bed: its top line, its front and rear from the foot up, and its side windows from front to rear. */
  cover?: { deck: Point[]; nose: Point[]; tail: Point[]; panes: Line; sill: number; head: number };
  /** Wide spokes in a bright rim, this wide. */
  spoke?: number;
  /** Its near body comes from compact.ts. The far body is the one described here. */
  close?: boolean;
  /** Dark wheel wells, painted door handles and round mirrors. */
  neat?: boolean;
  /** The distance between the wheels' middles. Without it the wheels stand a little inside the body. */
  track?: number;
  /** How much narrower the glass is than the body at the belt, both sides together. */
  inset?: number;
  /** How far the lower corners of the windscreen and of the rear window stand back from their middles. */
  bow?: [front: number, rear: number];
  /** Lines on the top, on both sides: x and z of each end. */
  creases?: number[][];
  /** The fuel flap on the left side: front, rear, low, high. */
  flap?: number[];
  /** The rear flap: its lower and upper edge, and half its width. */
  gate?: number[];
  /** The curved roof's top line, from front to rear. */
  lid: Point[];
  /** Body-colour pillars, each from a to b. A third entry makes it a wide panel with level ends: its length at a, then at b. */
  pillars: Line[];
  /** Black pillars, each from a to b. */
  posts: Line[];
  /** Door seams and rails, each from a to b. */
  seams: Line[];
  /** Door handles, at x and y. flush: they lie flat in the doors. */
  handles: Point[];
  flush?: boolean;
  /** The door mirror at x and y, then its size. */
  mirror: number[];
  /** The front and back parts: x, y, then the size across x, y and z. An electric car has no grille. */
  f: { head: number[]; tail: number[]; grille?: number[]; bumpF: number[]; bumpR: number[]; plateF: number[]; plateR: number[]; plate?: number[]; bands?: Band[]; wraps?: Wrap[] };
}

// The proportions of a curved body.
// lean: how far the side leans in at a height. lift: how far the glass draws in from the belt to the roof.
const STYLES = {
  car: { belt: 0.95, draw: 0.07, shoulder: 0.09, lift: 0.13, corner: [[0.3, 0.07], [0.22, 0.05]] as [Point, Point], lean: (y: number) => (y < 0.55 ? 0.035 * ((0.55 - y) / 0.35) ** 2 : 0.05 * ((y - 0.55) / 0.4) ** 1.6) },
  small: { belt: 0.98, draw: 0.06, shoulder: 0.1, lift: 0.12, corner: [[0.22, 0.06], [0.2, 0.05]] as [Point, Point], lean: (y: number) => (y < 0.55 ? 0.035 * ((0.55 - y) / 0.35) ** 2 : 0.05 * ((y - 0.55) / 0.4) ** 1.6) },
  van: { belt: 1.12, draw: 0.04, shoulder: 0.08, lift: 0.07, corner: [[0.26, 0.06], [0.1, 0.01]] as [Point, Point], lean: (y: number) => (y < 0.55 ? 0.035 * ((0.55 - y) / 0.35) ** 2 : 0.07 * ((y - 0.55) / 1.4) ** 1.5) },
  // The belt lies under the feet of the wide panels, so they lean with the glass.
  compact: { belt: 0.92, draw: 0.05, shoulder: 0.07, lift: 0.3, corner: [[0.355, 0.14], [0.28, 0.1]] as [Point, Point], lean: (y: number) => (y < 0.55 ? 0.03 * ((0.55 - y) / 0.35) ** 2 : 0.05 * ((y - 0.55) / 0.4) ** 1.6) },
  suv: { belt: 1.05, draw: 0.06, shoulder: 0.08, lift: 0.13, corner: [[0.28, 0.07], [0.2, 0.05]] as [Point, Point], lean: (y: number) => (y < 0.65 ? 0.03 * ((0.65 - y) / 0.35) ** 2 : 0.045 * ((y - 0.65) / 0.5) ** 1.6) },
  truck: { belt: 1.22, draw: 0.05, shoulder: 0.06, lift: 0.13, corner: [[0.24, 0.06], [0.09, 0.01]] as [Point, Point], lean: (y: number) => (y < 0.7 ? 0.03 * ((0.7 - y) / 0.35) ** 2 : 0.04 * ((y - 0.7) / 0.5) ** 1.6) },
};
const KINDS: Record<string, Kind> = {
  sedan: {
    label: 'Sedan', style: 'car', ...CAR.sedan,
    nose: [[2.26, 0.23], [2.35, 0.36], [2.36, 0.58], [2.3, 0.72]],
    top: [[1.85, 0.8], [1.05, 0.9], [0.95, 0.93], [-1.1, 0.98], [-1.3, 1.0], [-2.05, 1.02], [-2.3, 0.98], [-2.37, 0.82], [-2.37, 0.5], [-2.3, 0.24]],
    glass: [[1.02, 0.9], [0.05, 1.38], [-0.85, 1.41], [-1.45, 1.0], [-1.4, 0.92], [1.0, 0.86]],
    roof: [[0.12, 1.35], [0.0, 1.415], [-0.84, 1.445], [-1.0, 1.38], [-0.9, 1.36], [0.05, 1.34]],
    lid: [[0.14, 1.375], [-0.1, 1.415], [-0.5, 1.432], [-0.85, 1.42], [-1.02, 1.385]],
    pillars: [[[1.0, 0.9], [0.06, 1.38]], [[-0.86, 1.42], [-1.42, 1.0]]],
    posts: [[[-0.25, 0.95], [-0.3, 1.42]]],
    seams: [[[0.95, 0.22], [0.95, 0.92]], [[-0.27, 0.22], [-0.27, 0.95]], [[-1.05, 0.52], [-1.05, 0.97]]],
    handles: [[0.45, 0.85], [-0.55, 0.86]],
    mirror: [0.86, 0.98, 0.12, 0.1, 0.18],
    f: {
      head: [2.3, 0.64, 0.1, 0.11, 0.42], tail: [-2.35, 0.86, 0.08, 0.12, 0.44], grille: [2.35, 0.47, 0.06, 0.13, 0.72],
      bumpF: [2.32, 0.32, 0.14, 0.18], bumpR: [-2.33, 0.34, 0.12, 0.18], plateF: [2.4, 0.36], plateR: [-2.385, 0.62],
    },
    curve: {
      nose: [[2.26, 0.23], [2.35, 0.36], [2.36, 0.58], [2.31, 0.73]],
      top: [[1.8, 0.84], [1.02, 0.93], [0.92, 0.95], [-1.2, 1.0], [-1.5, 1.02], [-2.1, 1.03], [-2.3, 1.0], [-2.37, 0.84], [-2.37, 0.5], [-2.3, 0.24]],
      glass: [[1.0, 0.92], [0.0, 1.375], [-0.82, 1.4], [-1.62, 1.0], [-1.58, 0.92], [0.97, 0.87]],
      lid: [[0.12, 1.378], [-0.12, 1.413], [-0.5, 1.432], [-0.85, 1.418], [-1.05, 1.385]],
      pillars: [[[0.98, 0.92], [0.01, 1.375]], [[-1.48, 0.95], [-0.75, 1.4], [0.4, 0.16]], [[-0.84, 1.4], [-1.68, 0.95]]],
      posts: [[[-0.22, 0.96], [-0.27, 1.42]]],
      seams: [[[0.9, 0.22], [0.9, 0.94]], [[-0.24, 0.22], [-0.24, 0.97]], [[-1.08, 0.64], [-1.08, 0.99]]],
      handles: [[-0.06, 0.86], [-0.9, 0.88]],
      mirror: [0.82, 1.01, 0.12, 0.1, 0.18],
      f: {
        head: [2.32, 0.68, 0.1, 0.1, 0.46], tail: [-2.36, 0.87, 0.08, 0.12, 0.5], grille: [2.355, 0.5, 0.06, 0.13, 0.86],
        bumpF: [2.32, 0.32, 0.14, 0.18], bumpR: [-2.33, 0.34, 0.12, 0.18], plateF: [2.4, 0.34], plateR: [-2.385, 0.64],
      },
    },
  },
  hatch: {
    label: 'Hatchback', style: 'car', ...CAR.hatch,
    nose: [[1.97, 0.22], [2.05, 0.36], [2.06, 0.58], [2.0, 0.72]],
    top: [[1.55, 0.8], [0.85, 0.9], [0.75, 0.93], [-1.75, 0.99], [-2.02, 1.0], [-2.07, 0.8], [-2.07, 0.48], [-2.0, 0.23]],
    glass: [[0.82, 0.9], [-0.1, 1.4], [-1.45, 1.43], [-1.98, 1.02], [-1.95, 0.95], [0.8, 0.86]],
    roof: [[-0.08, 1.37], [-0.2, 1.44], [-1.45, 1.465], [-1.62, 1.4], [-1.5, 1.39], [-0.13, 1.36]],
    lid: [[0.0, 1.385], [-0.3, 1.435], [-0.85, 1.462], [-1.4, 1.45], [-1.64, 1.42]],
    pillars: [[[0.8, 0.9], [-0.09, 1.4]], [[-1.3, 0.98], [-1.48, 1.44]], [[-1.5, 1.44], [-2.0, 1.0]]],
    posts: [[[-0.55, 0.96], [-0.62, 1.44]]],
    seams: [[[0.74, 0.22], [0.74, 0.92]], [[-0.57, 0.22], [-0.57, 0.96]], [[-1.25, 0.7], [-1.25, 0.97]]],
    handles: [[0.25, 0.85], [-0.85, 0.87]],
    mirror: [0.68, 0.99, 0.12, 0.1, 0.17],
    f: {
      head: [2.0, 0.64, 0.1, 0.11, 0.4], tail: [-2.06, 0.88, 0.08, 0.16, 0.3], grille: [2.05, 0.46, 0.06, 0.12, 0.64],
      bumpF: [2.03, 0.32, 0.12, 0.18], bumpR: [-2.04, 0.34, 0.1, 0.18], plateF: [2.09, 0.35], plateR: [-2.075, 0.64],
    },
    curve: {
      nose: [[1.97, 0.22], [2.05, 0.36], [2.06, 0.58], [2.01, 0.74]],
      top: [[1.55, 0.83], [0.92, 0.92], [0.82, 0.95], [-1.7, 1.01], [-2.0, 1.01], [-2.06, 0.82], [-2.06, 0.48], [-1.99, 0.23]],
      glass: [[0.88, 0.92], [-0.06, 1.41], [-1.42, 1.43], [-1.92, 1.0], [-1.9, 0.92], [0.85, 0.87]],
      lid: [[0.06, 1.408], [-0.25, 1.443], [-0.8, 1.463], [-1.35, 1.452], [-1.66, 1.42]],
      pillars: [[[0.86, 0.92], [-0.05, 1.41]], [[-1.74, 0.92], [-1.26, 1.44], [0.46]], [[-1.46, 1.44], [-1.99, 0.92]]],
      posts: [[[-0.5, 0.96], [-0.56, 1.44]]],
      seams: [[[0.74, 0.22], [0.74, 0.92]], [[-0.52, 0.22], [-0.52, 0.96]], [[-1.22, 0.76], [-1.22, 0.98]]],
      handles: [[-0.34, 0.87], [-1.04, 0.89]],
      mirror: [0.72, 1.01, 0.12, 0.1, 0.17],
      f: {
        head: [2.02, 0.69, 0.1, 0.11, 0.44], tail: [-2.05, 0.87, 0.08, 0.15, 0.36], grille: [2.055, 0.49, 0.06, 0.1, 0.92],
        bumpF: [2.03, 0.32, 0.12, 0.18], bumpR: [-2.04, 0.34, 0.1, 0.18], plateF: [2.095, 0.33], plateR: [-2.075, 0.63],
      },
    },
  },
  van: {
    label: 'Small van', style: 'van', ...CAR.van,
    nose: [[2.36, 0.24], [2.45, 0.38], [2.47, 0.66], [2.42, 0.86]],
    top: [[2.05, 0.98], [1.7, 1.05], [1.62, 1.08], [0.62, 1.12], [0.52, 1.12], [0.52, 1.955], [-2.38, 1.955], [-2.46, 1.9], [-2.47, 0.45], [-2.4, 0.25]],
    glass: [[1.66, 1.06], [0.98, 1.86], [0.5, 1.9], [0.5, 1.05], [1.6, 1.02]],
    roof: [[1.0, 1.84], [0.93, 1.93], [0.5, 1.955], [0.5, 1.88], [0.95, 1.85]],
    lid: [[1.02, 1.85], [0.85, 1.91], [0.5, 1.94], [0.4, 1.94]],
    pillars: [[[1.64, 1.07], [0.97, 1.86]]],
    posts: [],
    seams: [[[1.62, 0.74], [1.62, 1.06]], [[0.52, 0.22], [0.52, 1.88]], [[0.4, 0.25], [0.4, 1.8]], [[-0.8, 0.25], [-0.8, 1.8]], [[-0.8, 1.4], [-2.2, 1.4]]],
    handles: [[1.1, 1.0], [0.3, 1.05]],
    mirror: [1.55, 1.18, 0.14, 0.22, 0.22],
    f: {
      head: [2.43, 0.8, 0.1, 0.14, 0.42], tail: [-2.47, 1.05, 0.06, 0.45, 0.12], grille: [2.46, 0.6, 0.06, 0.2, 0.9],
      bumpF: [2.42, 0.34, 0.14, 0.22], bumpR: [-2.44, 0.36, 0.1, 0.2], plateF: [2.5, 0.36], plateR: [-2.495, 0.62],
    },
  },
  pickup: {
    label: 'Pickup', style: 'truck', ...CAR.pickup, sill: 0.36, bed: { from: -0.98, to: -2.55, floor: 0.86 }, gate: [0.66, 1.19, 0.72],
    nose: [[2.6, 0.42], [2.68, 0.55], [2.7, 0.85], [2.66, 1.03]],
    top: [[2.35, 1.11], [1.5, 1.19], [1.2, 1.22], [-0.98, 1.24], [-0.98, 1.24], [-2.55, 1.25], [-2.55, 1.25], [-2.68, 1.2], [-2.7, 0.85], [-2.66, 0.48]],
    glass: [[1.24, 1.2], [0.42, 1.765], [-0.72, 1.775], [-0.86, 1.22], [-0.84, 1.14], [1.22, 1.14]],
    lid: [[0.5, 1.765], [0.25, 1.8], [-0.15, 1.822], [-0.55, 1.812], [-0.8, 1.775]],
    pillars: [[[1.22, 1.2], [0.42, 1.765]], [[-0.72, 1.775], [-0.86, 1.22]]],
    posts: [[[0.12, 1.2], [0.08, 1.8]]],
    seams: [[[1.12, 0.38], [1.12, 1.21]], [[0.12, 0.38], [0.12, 1.22]], [[-0.84, 0.38], [-0.84, 1.23]], [[-0.96, 0.38], [-0.96, 1.24]]],
    handles: [[0.3, 1.08], [-0.68, 1.09]],
    mirror: [1.02, 1.32, 0.14, 0.2, 0.2],
    f: {
      head: [2.67, 0.95, 0.1, 0.17, 0.36], tail: [-2.69, 1.0, 0.06, 0.32, 0.13], grille: [2.69, 0.86, 0.06, 0.3, 1.02],
      bumpF: [2.67, 0.53, 0.16, 0.22], bumpR: [-2.69, 0.54, 0.16, 0.18], plateF: [2.76, 0.54], plateR: [-2.78, 0.54],
    },
  },
  clown: {
    label: 'Clown truck', style: 'flat', ...CAR.clown, sill: 0.4, driver: [0.52, 1.31, -0.9, 2.72],
    nose: [[2.68, 0.46], [2.8, 0.7], [2.84, 0.95], [2.79, 1.04]],
    top: [[0.25, 1.8], [-2.77, 1.31], [-2.84, 1.2], [-2.78, 0.8], [-2.64, 0.5]],
    glass: [[1.95, 1.05], [1.75, 1.25], [0.25, 1.7], [-0.95, 1.5], [-1.15, 1.19]],
    lid: [], pillars: [], posts: [], handles: [],
    seams: [[[1.38, 0.42], [1.38, 1.1]], [[0, 0.42], [0, 1.1]], [[-1.02, 0.42], [-1.02, 1.2]]],
    mirror: [1.5, 1.14, 0.16, 0.12, 0.2],
    f: {
      head: [2.805, 0.995, 0.06, 0.04, 0.9], tail: [-2.8, 1.255, 0.06, 0.045, 0.92], grille: [2.8, 0.76, 0.04, 0.03, 1.5],
      bumpF: [2.7, 0.5, 0.16, 0.14], bumpR: [-2.68, 0.56, 0.16, 0.16], plateF: [2.79, 0.52], plateR: [-2.825, 0.95],
    },
  },
};

KINDS.covered = {
  ...KINDS.pickup, label: 'Covered pickup', ...CAR.covered,
  // The front of the cover stands for the bed's own seam.
  seams: KINDS.pickup.seams.slice(0, 3),
  // The hole in the body ends short of the cover's round corners.
  top: KINDS.pickup.top.map(([x, y]) => [x === -0.98 ? -1.12 : x === -2.55 ? -2.42 : x, y]), bed: { from: -1.12, to: -2.42, floor: 0.86 },
  cover: {
    deck: [[-0.91, 1.795], [-1.6, 1.815], [-2.39, 1.795]], nose: [[-1.0, 1.22], [-0.91, 1.79]], tail: [[-2.57, 1.22], [-2.39, 1.79]],
    panes: [[-1.1, -1.68], [-1.74, -2.28]], sill: 1.37, head: 1.68,
  },
};

KINDS.small = {
  label: 'Small hatchback', style: 'small', ...CAR.small,
  nose: [[1.71, 0.22], [1.785, 0.36], [1.8, 0.58], [1.75, 0.76]],
  top: [[1.45, 0.86], [0.98, 0.95], [0.88, 0.98], [-1.4, 1.02], [-1.74, 1.02], [-1.79, 0.82], [-1.79, 0.48], [-1.72, 0.23]],
  glass: [[0.98, 0.95], [0.28, 1.48], [-1.36, 1.51], [-1.7, 1.04], [-1.68, 0.97], [0.95, 0.91]],
  lid: [[0.4, 1.485], [0.1, 1.52], [-0.45, 1.542], [-1.1, 1.53], [-1.53, 1.495]],
  pillars: [[[0.96, 0.95], [0.29, 1.48]], [[-1.48, 0.98], [-1.25, 1.52], [0.46]], [[-1.38, 1.52], [-1.74, 0.98]]],
  posts: [[[-0.36, 0.98], [-0.42, 1.52]]],
  seams: [[[0.76, 0.22], [0.76, 0.95]], [[-0.38, 0.22], [-0.38, 0.99]]],
  handles: [[-0.2, 0.88]],
  mirror: [0.8, 1.04, 0.12, 0.11, 0.17],
  f: {
    head: [1.77, 0.715, 0.1, 0.15, 0.3], tail: [-1.78, 0.86, 0.08, 0.24, 0.18], grille: [1.79, 0.5, 0.06, 0.06, 0.84],
    bumpF: [1.77, 0.32, 0.12, 0.18], bumpR: [-1.76, 0.34, 0.1, 0.18], plateF: [1.835, 0.32], plateR: [-1.795, 0.62],
  },
};

// The curved sedan's front and doors, with a long roof and a steep back.
KINDS.estate = {
  ...KINDS.sedan, ...KINDS.sedan.curve, label: 'Estate', ...CAR.estate, roof: undefined, curve: undefined,
  top: [[1.8, 0.84], [1.02, 0.93], [0.92, 0.95], [-1.2, 1.0], [-2.0, 1.02], [-2.29, 1.02], [-2.36, 0.84], [-2.36, 0.5], [-2.3, 0.24]],
  glass: [[1.0, 0.92], [0.0, 1.39], [-1.86, 1.42], [-2.22, 1.02], [-2.18, 0.94], [0.97, 0.87]],
  lid: [[0.12, 1.405], [-0.15, 1.443], [-0.8, 1.462], [-1.6, 1.452], [-2.08, 1.418]],
  pillars: [[[0.98, 0.92], [0.01, 1.39]], [[-1.22, 0.97], [-1.3, 1.43]], [[-2.1, 0.93], [-1.8, 1.42], [0.32, 0.22]], [[-1.9, 1.42], [-2.28, 0.93]]],
  posts: [[[-0.22, 0.96], [-0.27, 1.45]]],
  f: { ...KINDS.sedan.curve!.f!, tail: [-2.35, 0.86, 0.08, 0.26, 0.2], plateR: [-2.375, 0.66] },
};

KINDS.suv = {
  label: 'SUV', style: 'suv', ...CAR.suv, sill: 0.32, clad: 0.065,
  nose: [[2.2, 0.36], [2.28, 0.5], [2.3, 0.78], [2.25, 0.95]],
  top: [[1.85, 1.03], [1.1, 1.1], [1.0, 1.12], [-1.5, 1.17], [-1.95, 1.18], [-2.23, 1.18], [-2.3, 1.0], [-2.3, 0.62], [-2.23, 0.38]],
  glass: [[1.08, 1.1], [0.28, 1.63], [-1.66, 1.66], [-2.14, 1.18], [-2.1, 1.1], [1.05, 1.05]],
  lid: [[0.4, 1.645], [0.1, 1.683], [-0.6, 1.702], [-1.4, 1.692], [-1.9, 1.655]],
  pillars: [[[1.06, 1.1], [0.29, 1.63]], [[-1.9, 1.09], [-1.54, 1.66], [0.52, 0.4]], [[-1.7, 1.66], [-2.18, 1.09]]],
  posts: [[[-0.2, 1.12], [-0.25, 1.68]]],
  seams: [[[0.86, 0.34], [0.86, 1.1]], [[-0.2, 0.34], [-0.2, 1.13]], [[-1.1, 0.8], [-1.1, 1.15]]],
  handles: [[-0.03, 1.0], [-0.92, 1.02]],
  mirror: [0.9, 1.2, 0.13, 0.14, 0.19],
  f: {
    head: [2.27, 0.88, 0.1, 0.11, 0.42], tail: [-2.29, 1.02, 0.07, 0.2, 0.32], grille: [2.295, 0.7, 0.06, 0.19, 0.94],
    bumpF: [2.27, 0.46, 0.14, 0.22], bumpR: [-2.26, 0.48, 0.12, 0.22], plateF: [2.35, 0.47], plateR: [-2.315, 0.78],
  },
};

// The two halves of each light bar meet in the middle.
KINDS.evhatch = {
  label: 'EV hatchback', style: 'small', ...CAR.evhatch,
  nose: [[2.02, 0.24], [2.08, 0.38], [2.1, 0.62], [2.05, 0.82]],
  top: [[1.72, 0.92], [1.3, 0.99], [1.2, 1.01], [-1.6, 1.04], [-2.03, 1.04], [-2.1, 0.86], [-2.1, 0.5], [-2.03, 0.25]],
  glass: [[1.28, 0.99], [0.3, 1.47], [-1.45, 1.5], [-1.89, 1.05], [-1.88, 0.96], [1.25, 0.93]],
  lid: [[0.42, 1.475], [0.1, 1.51], [-0.5, 1.532], [-1.2, 1.52], [-1.72, 1.482]],
  pillars: [[[1.26, 0.98], [0.31, 1.47]], [[-1.75, 0.95], [-1.32, 1.5], [0.5, 0.44]], [[-1.5, 1.5], [-2.02, 0.95]]],
  posts: [[[-0.28, 1.0], [-0.33, 1.5]]],
  seams: [[[0.9, 0.24], [0.9, 1.0]], [[-0.3, 0.24], [-0.3, 1.02]], [[-1.15, 0.77], [-1.15, 1.03]]],
  handles: [[-0.12, 0.9], [-0.97, 0.92]],
  mirror: [1.12, 1.07, 0.12, 0.1, 0.17],
  f: {
    head: [2.06, 0.79, 0.07, 0.05, 0.8], tail: [-2.075, 0.93, 0.07, 0.05, 0.82],
    bumpF: [2.07, 0.34, 0.12, 0.2], bumpR: [-2.07, 0.36, 0.1, 0.2], plateF: [2.135, 0.35], plateR: [-2.115, 0.68],
  },
};

// The roof and the rear window make one long curve.
KINDS.evsedan = {
  label: 'EV sedan', style: 'car', ...CAR.evsedan, flush: true,
  nose: [[2.28, 0.23], [2.36, 0.36], [2.375, 0.56], [2.32, 0.7]],
  top: [[1.9, 0.8], [1.35, 0.89], [1.25, 0.91], [-1.2, 0.98], [-1.9, 1.02], [-2.1, 1.03], [-2.31, 1.02], [-2.375, 0.86], [-2.375, 0.5], [-2.3, 0.24]],
  glass: [[1.33, 0.89], [0.2, 1.34], [-0.55, 1.375], [-1.3, 1.235], [-1.97, 1.0], [-1.95, 0.92], [1.3, 0.84]],
  lid: [[0.32, 1.35], [0.0, 1.395], [-0.4, 1.412], [-0.85, 1.385], [-1.2, 1.32]],
  pillars: [[[1.31, 0.88], [0.21, 1.34]], [[-1.72, 0.95], [-1.18, 1.27], [0.6, 0.24]], [[-0.98, 1.305], [-1.32, 1.23]], [[-1.29, 1.25], [-2.04, 0.98]]],
  posts: [[[-0.16, 0.95], [-0.2, 1.39]]],
  seams: [[[0.98, 0.23], [0.98, 0.91]], [[-0.18, 0.22], [-0.18, 0.95]], [[-1.15, 0.67], [-1.15, 0.98]]],
  handles: [[0.0, 0.84], [-0.97, 0.87]],
  mirror: [1.12, 0.98, 0.12, 0.09, 0.17],
  f: {
    head: [2.33, 0.675, 0.07, 0.04, 0.83], tail: [-2.35, 0.93, 0.07, 0.045, 0.85],
    bumpF: [2.33, 0.32, 0.14, 0.17], bumpR: [-2.34, 0.34, 0.12, 0.18], plateF: [2.41, 0.33], plateR: [-2.39, 0.67],
  },
};

// A family sedan of the year 2000. Every number is read from the maker's side, front and top drawings.
// The front overhang is 0.12 m shorter than the rear one. The glass and the pillars bow in plan.
KINDS.compact = {
  label: 'Compact sedan, 2000', style: 'compact', ...CAR.compact, spoke: 0.075, neat: true, close: true, track: 1.475, inset: 0.2, bow: [0.2, 0.22],
  nose: [[2.1, 0.235], [2.165, 0.33], [2.18, 0.42], [2.175, 0.525], [2.105, 0.57], [2.045, 0.7]],
  top: [[1.98, 0.777], [1.8, 0.81], [1.5, 0.858], [1.18, 0.897], [0.96, 0.917], [-1.2, 0.955], [-1.6, 1.03], [-1.77, 1.05], [-2.05, 1.045], [-2.17, 1.01], [-2.2, 0.92], [-2.225, 0.7], [-2.285, 0.635], [-2.3, 0.58], [-2.3, 0.42], [-2.2, 0.28], [-2.17, 0.24]],
  glass: [[1.0, 0.891], [0.22, 1.33], [-1.14, 1.315], [-1.82, 1.045], [-1.77, 0.93], [0.95, 0.85]],
  lid: [[0.29, 1.336], [0.0, 1.366], [-0.45, 1.378], [-0.85, 1.37], [-1.2, 1.332]],
  pillars: [[[0.99, 0.9], [0.23, 1.342]], [[-1.545, 0.95], [-1.12, 1.31], [0.64, 0.14]], [[-1.15, 1.312], [-1.84, 1.02]]],
  posts: [[[-0.29, 0.92], [-0.38, 1.36]], [[-1.04, 0.95], [-1.09, 1.29], [0.03]]],
  seams: [[[0.775, 0.26], [0.775, 0.9]], [[-0.25, 0.26], [-0.25, 0.93]], [[-1.21, 0.7], [-1.26, 0.955]]],
  handles: [[-0.09, 0.787], [-1.06, 0.806]],
  mirror: [0.46, 0.99, 0.13, 0.12, 0.2],
  creases: [[0.93, 0.55, 1.98, 0.33]], flap: [-1.4, -1.575, 0.727, 0.897],
  f: {
    // The lamps, the grille and the bumper lines lie on the skin, so only the plates stand out.
    head: [], tail: [], bumpF: [], bumpR: [], plateF: [2.19, 0.44], plateR: [-2.225, 0.8], plate: [0.15, 0.31],
    bands: [
      // Each headlamp: a dark gap, the clear lens, the reflector that glows, then amber round the corner.
      ['dark', 1, 0.572, 0.71, 0.352, 1.685, 0.007], [CLEAR, 1, 0.58, 0.702, 0.36, 1.86, 0.012], ['lamp', 1, 0.598, 0.684, 0.44, 0.59, 0.019], [AMBER, 1, 0.58, 0.702, 1.86, 1.7, 0.012],
      // The grille: a bright frame, a dark field, two bright bars.
      [SILVER, 1, 0.572, 0.682, 0, 0.32, 0.012], ['dark', 1, 0.586, 0.668, 0, 0.302, 0.017], [SILVER, 1, 0.636, 0.645, 0, 0.302, 0.022], [SILVER, 1, 0.609, 0.618, 0, 0.302, 0.022],
      // The bumper: the line under the lamps, the slot with the amber lamps, the lower intake.
      ['dark', 1, 0.55, 0.56, 0, 1.69, 0.014], ['dark', 1, 0.366, 0.424, 0, 0.67, 0.005], [AMBER, 1, 0.372, 0.418, 0.39, 0.655, 0.01], ['dark', 1, 0.27, 0.338, 0, 0.5, 0.005],
      // Each tail lamp is red over clear and runs round the corner.
      ['dark', -1, 0.707, 0.932, 0.312, 1.93, 0.003], ['red', -1, 0.8, 0.925, 0.32, 1.945, 0.007], [CLEAR, -1, 0.715, 0.793, 0.32, 1.945, 0.007],
      ['dark', -1, 0.645, 0.654, 0, 1.69, 0.012],
    ],
    // The rub strip has the paint, over a dark line. The sill is dark.
    wraps: [['paint', 0.934, -0.93, 0.488, 0.538], ['dark', 0.934, -0.93, 0.478, 0.488], ['dark', 0.93, -0.93, 0.199, 0.253]],
  },
};

/** The kinds a toy can ask for, each with its label. single: it has one body only. steel: it has no paint, so its colour stays. */
export const CARS: Readonly<Record<string, { label: string; single: boolean; steel: boolean }>> = Object.freeze(Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, { label: v.label, single: !v.roof, steel: v.style === 'flat' }])));

// Muted paint, when a toy names none.
const PALETTE = [0x2f3237, 0x686b6e, 0x5a2b29, 0x2b3946, 0xb9b6ab];

// A small seeded generator keeps a car the same on each load.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Each material keeps one part list, merged into one mesh.
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3();
// rig: each point also carries its wheel's hub and axle; a body point has a hub of 0.
function kit(rig = false) {
  const lists = new Map<Material, BufferGeometry[]>();
  const unit = new BoxGeometry(1, 1, 1);
  /** Adds a copy of geo, moved by m, to mat's list. wheel: the frame of the wheel that it turns with. */
  const put = (mat: Material, geo: BufferGeometry, m: Matrix4, wheel: Matrix4 | null = null) => {
    const g = geo.clone().applyMatrix4(m);
    if (rig) {
      const n = g.attributes.position.count, e = wheel ? wheel.elements : null;
      for (const [name, at] of [['hub', 12], ['axle', 8]] as const) {
        const v = new Float32Array(3 * n);
        if (e) for (let i = 0; i < n; i++) v.set([e[at], e[at + 1], e[at + 2]], 3 * i);
        g.setAttribute(name, new Float32BufferAttribute(v, 3));
      }
    }
    let list = lists.get(mat);
    if (!list) lists.set(mat, list = []);
    if (g.index) { list.push(g.toNonIndexed()); g.dispose(); } else list.push(g);
  };
  const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
  return {
    put, at,
    box(mat: Material, sx: number, sy: number, sz: number, x: number, y: number, z: number, ry = 0) { put(mat, unit, at(x, y, z, 0, ry, 0, sx, sy, sz)); },
    /** A bar in the side plane from a to b, at z: h thick in the plane, w across. */
    beam(mat: Material, a: Point, b: Point, h: number, w: number, z: number) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      put(mat, unit, at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, 0, 0, Math.atan2(dy, dx), Math.hypot(dx, dy), h, w));
    },
    build(group: Group, keep: Keep) {
      for (const [mat, list] of lists) {
        // One part that moves on its own carries a number, tone. The other parts of its coat get a zero.
        if (list.some(g => g.attributes.tone)) for (const g of list) if (!g.attributes.tone) g.setAttribute('tone', new Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
        group.add(new Mesh(keep(mergeGeometries(list)), mat));
        list.forEach(g => g.dispose());
      }
      unit.dispose();
    },
  };
}

// A side profile extruded across the car, with round edges.
// The bevel grows inwards, so the outline keeps its size.
function slab(points: Point[], width: number, round: number, size: number, bevels = 6, steps = 1) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const depth = Math.max(0.01, width - 2 * round);
  const g = new ExtrudeGeometry(shape, { depth, steps, bevelEnabled: true, bevelThickness: round, bevelSize: size, bevelOffset: -size, bevelSegments: bevels, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// The body's side profile: sill, two wheel arches, nose, then top.
function bodyShape(k: Kind) {
  const ra = k.r + 0.07, xf = k.wb / 2, xr = -k.wb / 2, sill = 0.2, foot = k.nose[0][1];
  const s = new Shape();
  const [tx, ty] = k.top[k.top.length - 1];
  s.moveTo(tx, ty);
  s.lineTo(xr - ra, foot);
  s.lineTo(xr - ra, k.r);
  s.absarc(xr, k.r, ra, Math.PI, 0, true);
  s.lineTo(xr + ra, sill);
  s.lineTo(xf - ra, sill);
  s.lineTo(xf - ra, k.r);
  s.absarc(xf, k.r, ra, Math.PI, 0, true);
  s.lineTo(xf + ra, foot);
  for (const [x, y] of k.nose) s.lineTo(x, y);
  for (const [x, y] of k.top.slice(0, -1)) s.lineTo(x, y);
  s.closePath();
  return s;
}

// How the curved body is cut, near and far.
const CUTS = {
  near: { end: 3, corner: 5, arch: 10, side: 4, rows: 5, edge: 3, top: 3 }, far: { end: 1, corner: 2, arch: 6, side: 2, rows: 2, edge: 1, top: 1 },
  cover: { end: 1, corner: 2, arch: 0, side: 3, rows: 1, edge: 2, top: 1 }, farCover: { end: 1, corner: 1, arch: 0, side: 1, rows: 1, edge: 1, top: 1 },
  lid: { end: 1, corner: 3, arch: 0, side: 8, rows: 1, edge: 2, top: 3 }, farLid: { end: 1, corner: 1, arch: 0, side: 3, rows: 1, edge: 1, top: 1 },
};
/** The curved body and roof of a kind. */
function roundBody(k: Kind, far: boolean) {
  const half = k.W / 2, end = -k.L / 2 + 0.1, tail = k.top.filter(([x]) => x < end), { belt, lift, lean, draw, corner, shoulder } = STYLES[k.style as keyof typeof STYLES];
  const front = Math.max(...k.nose.map(p => p[0])), rear = Math.min(...tail.map(p => p[0])), arches = [k.wb / 2, -k.wb / 2].map(x => ({ x, y: k.r, r: k.r + 0.07 }));
  const cuts = far ? CUTS.far : k.neat ? { ...CUTS.near, rows: 6 } : CUTS.near;
  const body = makeSkin({
    half, arches, nose: k.nose, tail, lean, draw, corner, shoulder, crown: 0.02, wells: k.neat,
    cuts, bed: k.bed && { from: k.bed.from, floor: k.bed.floor, rail: 0.045, shut: !!k.cover },
    deck: [[front, k.nose[k.nose.length - 1][1] + 0.03], ...k.top.filter(([x]) => x >= end), [rear, tail[0][1]]],
    foot: x => (x > k.wb / 2 || x < -k.wb / 2 ? k.nose[0][1] : k.sill ?? 0.2),
  });
  // The glass and the roof draw in towards the top.
  const narrow = (y: number) => 1 - lift * Math.max(0, y - belt) / (k.H - belt);
  const [a, b] = [k.lid[0], k.lid[k.lid.length - 1]], roof = makeSkin({
    // A roof over leaning glass is as wide as the glass at the roof's lower edge.
    half: k.inset ? (k.W - k.inset) / 2 * narrow(a[1] - 0.07) + 0.014 : (k.W - 0.26) / 2 * narrow(a[1]), nose: [[a[0], 0]], tail: [[b[0], 0]], deck: k.lid, foot: (_x, top) => top - 0.07, lean: () => 0, draw: 0,
    corner: [[0.07, 0.015], [0.07, 0.02]], shoulder: 0.045, crown: 0.015, cuts: far ? CUTS.farLid : CUTS.lid,
  });
  return { body, roof: roof.geometry, narrow };
}
/** The hard cover of a bed: the painted shell, and its dark windows. */
function coverOf({ W, cover }: Kind, far: boolean) {
  const { deck, nose, tail, panes, sill, head } = cover!, [low, high] = tail, glass: BufferGeometry[] = [];
  const shell = makeSkin({
    half: W / 2 - 0.135, nose, tail, deck, foot: () => low[1], lean: y => 0.13 * (y - low[1]), draw: 0,
    corner: [[0.08, 0.01], [0.09, 0.03]], shoulder: 0.06, crown: 0.02, stands: true, reach: [0.4, 0.6], cuts: far ? CUTS.farCover : CUTS.cover,
  });
  // A far cover has one long window on each side.
  for (const z of [-1, 1]) for (const [a, b] of far ? [[panes[0][0], panes[panes.length - 1][1]]] : panes) {
    const g = new PlaneGeometry(a - b, head - sill).translate((a + b) / 2, (sill + head) / 2, 0), p = g.attributes.position;
    if (z < 0) g.rotateX(Math.PI).translate(0, sill + head, 0);
    for (let i = 0; i < p.count; i++) p.setZ(i, z * (shell.side(p.getX(i), p.getY(i)) + 0.004));
    glass.push(g);
  }
  // The rear window leans with the tail.
  const rear = new PlaneGeometry(W - 0.64, head - sill, far ? 2 : 4).rotateY(-Math.PI / 2).translate(0, (sill + head) / 2, 0), p = rear.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, low[0] + (high[0] - low[0]) * (p.getY(i) - low[1]) / (high[1] - low[1]) - 0.006);
  glass.push(shell.wrap(rear, false));
  glass.forEach(g => g.computeVertexNormals());
  return { shell: shell.geometry, glass };
}

/** The height of the highest face over a place. */
function topAt(g: BufferGeometry, x: number, z: number) {
  const { array: p } = g.attributes.position;
  let top = -Infinity;
  for (let t = 0; t < p.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(t, t + 9), d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) top = Math.max(top, u * ay + v * by + (1 - u - v) * cy);
  }
  return top;
}

// The tyre's cross-section, turned about the axle.
function tyreGeo(r: number, far: boolean, cuts = 28) {
  const w = 0.11, rim = r * 0.66;
  const pts = [[rim, -w], [r - 0.03, -w], [r - 0.006, -w + 0.016], [r, -w + 0.05], [r, w - 0.05], [r - 0.006, w - 0.016], [r - 0.03, w], [rim, w]];
  // A far tyre keeps only the walls and the tread.
  const g = new LatheGeometry((far ? [pts[0], pts[3], pts[4], pts[7]] : pts).map(([a, b]) => new Vector2(a, b)), far ? 14 : cuts);
  g.rotateX(Math.PI / 2);
  return g;
}

// A soft dark patch under the car seats it on the road.
function contactTexture(keep: Keep) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d')!;
  const k = g.createRadialGradient(64, 32, 4, 64, 32, 62);
  k.addColorStop(0, 'rgba(0,0,0,0.85)');
  k.addColorStop(0.55, 'rgba(0,0,0,0.5)');
  k.addColorStop(1, 'rgba(0,0,0,0)');
  g.setTransform(1, 0, 0, 0.5, 0, 16);
  g.fillStyle = k;
  g.fillRect(0, 0, 128, 128);
  return keep(new CanvasTexture(c));
}

// ride: the car's way forward in metres, then the body's height, pitch and roll.
const RIG = /* glsl */`
attribute vec3 hub, axle;
attribute vec4 ride;
vec3 rigTurn( vec3 v ) {
  // The angles are small, so a shear stands for the turn.
  if ( hub.y == 0.0 ) return v + vec3( -v.y * ride.z, v.x * ride.z + v.z * ride.w, -v.y * ride.w );
  // The hub stands one wheel radius over the road.
  float a = -ride.x / hub.y;
  return v * cos( a ) + cross( axle, v ) * sin( a ) + axle * dot( axle, v ) * ( 1.0 - cos( a ) );
}
vec3 rigPlace( vec3 p ) {
  vec3 mid = hub.y == 0.0 ? vec3( 0.0, ${ROLL_Y}, 0.0 ) : hub;
  return mid + rigTurn( p - mid ) + ( hub.y == 0.0 ? vec3( 0.0, ride.y, 0.0 ) : vec3( 0.0 ) );
}`;
/** Makes a material read ride. */
function rigged<T extends Material>(m: T): T {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', () => `#include <common>\n${RIG}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = rigTurn( objectNormal );')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = rigPlace( transformed );');
  };
  m.customProgramCacheKey = () => 'car-rig';
  // Other passes that draw the car again need only its moves.
  m.userData.move = m.onBeforeCompile;
  return m;
}
// lamps: how each lamp glows. The headlamps share the bright metal with the wheels, whose hub is over 0. A glow under 0 puts all lamps out.
// own: 1 on the lamp, 0 on the wheels.
// stop: 1 with the brakes on.
// A braking glow is over 0.5; a glow on the move is under 0.3.
const LAMPS = {
  head: { on: 'hub.y == 0.0 && glow >= 0.0 ? 1.0 : 0.0', rgb: '1.0, 0.92, 0.79', own: 'hub.y == 0.0 ? 1.0 : 0.0', stop: '0.0' },
  tail: { on: 'max( glow, 0.0 )', rgb: '0.63, 0.008, 0.004', own: '1.0', stop: 'smoothstep( 0.3, 0.5, vGlow )' },
};
// A stop lamp's least light.
// It shows by day: the lamps' strength does not dim it.
// A stronger red turns orange in the tone map.
const STOP = 'vec3( 1.1, 0.012, 0.006 )';
// An indicator's light. It shows by day, and the lamps' strength adds to it.
// A lit indicator replaces the lamp's own light there.
// White light would hide the amber.
const BLINK = 'vec3( 1.0, 0.24, 0.01 ) * ( 0.9 + 0.25 * carLamps )';
/** Lights the lamps of a rigged material. part: the indicator's place in the lamp: over this |z|, or under this height. */
function lit(m: MeshStandardMaterial, lamp: 'head' | 'tail', power: { value: number }, part: Vector2) {
  const rig = m.onBeforeCompile, { on, rgb, own, stop } = LAMPS[lamp];
  m.onBeforeCompile = (s, r) => {
    rig.call(m, s, r);
    s.uniforms.carLamps = power;
    s.uniforms.carBlink = { value: part };
    // vTurn: the left and the right indicator's light, then the height and the side of this place.
    s.vertexShader = 'attribute float glow;\nattribute vec2 turn;\nvarying float vGlow;\nvarying vec4 vTurn;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow = ${on};\nvTurn = vec4( turn * ( ${own} ), position.yz );`);
    s.fragmentShader = 'uniform float carLamps;\nuniform vec2 carBlink;\nvarying float vGlow;\nvarying vec4 vTurn;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float carTurnOn = ( vTurn.w > 0.0 ? vTurn.y : vTurn.x ) * max( step( carBlink.x, abs( vTurn.w ) ), step( vTurn.z, carBlink.y ) );
totalEmissiveRadiance += max( vec3( ${rgb} ) * vGlow * carLamps, ${STOP} * ( ${stop} ) ) * ( 1.0 - carTurnOn ) + ${BLINK} * carTurnOn;`);
  };
  m.customProgramCacheKey = () => `car-rig-${lamp}`;
}
// The close-up car's lamps. Each line adds light to one of its materials. on: the lamps' power. brake: the tail lamps' light.
// xyz is the place on the body. The headlamp's bulb stands at BULB. The parking light shines behind the amber cover.
const BULB = [1.93, 0.64, 0.595] as const, REAR = [-2.12, 0.855, 0.66] as const, FRONT_TURN = [2.07, 0.4, 0.5] as const, REAR_TURN = [-2.12, 0.748, 0.69] as const;
// The inner stop lamp, the reversing lamp and the third brake light.
const REAR_IN = [-2.185, 0.848, 0.455] as const, REAR_BACK = [-2.195, 0.75, 0.44] as const, REAR_TOP = [-1.722, 1.051, 0] as const;
// The red lamps: lit is their strength now, and reach is how far this place is from the bulb.
const STOP_FIELD = 'float side = abs( vSpot.z ), outer = smoothstep( 0.57, 0.62, side ), stop = smoothstep( 0.3, 1.0, vGlow ), lit = max( 0.24 * on, stop );\nvec2 bulbAt = mix( vec2( 0.848, 0.455 ), vec2( 0.855, 0.66 ), outer );\nfloat reach = length( vec2( vSpot.y - bulbAt.x, ( side - bulbAt.y ) * 0.6 ) );\n';
const CLOSE_LAMPS = {
  mirror: 'float near = length( vec3( vSpot.xy, abs( vSpot.z ) ) - vec3( 1.83, 0.64, 0.595 ) );\ntotalEmissiveRadiance += vec3( 1.0, 0.88, 0.7 ) * on * ( 1.5 * exp( - near * near / 0.0022 ) + 0.2 * exp( - near * near / 0.02 ) + 0.05 );',
  // The tail lamps burn a deep red. Each has a bulb in a bowl, and the ribs break its light.
  // The inner lamps are dimmer as tail lights. The stop lamps burn with the headlamps off.
  // Beside a lit lamp the eye sees less light from outside.
  back: STOP_FIELD + 'float red = step( diffuseColor.g * 2.0, diffuseColor.r ), rib = min( 1.3, pow( diffuseColor.r * 2.44, 2.2 ) ), share = mix( mix( 0.5, 1.0, stop ), 1.0, outer );\ntotalEmissiveRadiance += red * lit * share * ( vec3( 1.0, 0.012, 0.004 ) * rib * ( 0.26 + 0.8 * exp( - reach * reach / 0.0034 ) ) + vec3( 1.0, 0.2, 0.04 ) * 1.6 * exp( - reach * reach / 0.00022 ) );\ndiffuseColor.rgb *= 1.0 - 0.9 * min( 1.0, max( on, stop ) );',
  // The pale strip keeps its own brightness beside a lit lamp, and takes a little red from it.
  // Its outer half is the indicator. Its inner half is the reversing lamp.
  white: STOP_FIELD + 'totalEmissiveRadiance += vec3( 0.05, 0.0015, 0.0008 ) * lit * smoothstep( 0.735, 0.79, vSpot.y );\nfloat bulb = length( vec2( vSpot.y - 0.748, ( side - 0.69 ) * 0.6 ) );\ntotalEmissiveRadiance += vec3( 0.95, 0.22, 0.005 ) * turn * smoothstep( 0.585, 0.6, side ) * ( 0.35 + 1.5 * exp( - bulb * bulb / 0.0011 ) );\nfloat backUp = length( vec2( vSpot.y - 0.75, ( side - 0.44 ) * 0.6 ) );\ntotalEmissiveRadiance += vec3( 1.0, 0.93, 0.8 ) * carBack * ( 1.0 - smoothstep( 0.57, 0.585, side ) ) * ( 0.1 + 1.3 * exp( - backUp * backUp / 0.0012 ) );',
  // Old plastic scatters the light, so each cover glows as a whole.
  cover: STOP_FIELD + 'float front = step( 0.0, vSpot.x ), red = step( vColor.g * 2.0, vColor.r );\nfloat away = length( vec3( vSpot.xy, abs( vSpot.z ) ) - vec3( 1.93, 0.64, 0.595 ) );\ntotalEmissiveRadiance += on * front * step( 0.55, vSpot.y ) * step( vSpot.y, 1.0 ) * vec3( 1.0, 0.86, 0.66 ) * ( 0.05 + 0.2 * exp( - away * away / 0.012 ) );\ntotalEmissiveRadiance += ( 1.0 - front ) * red * lit * vec3( 1.0, 0.01, 0.004 ) * ( 0.03 + 0.09 * exp( - reach * reach / 0.005 ) );\nfloat backUp = length( vec2( vSpot.y - 0.75, ( side - 0.44 ) * 0.6 ) );\ntotalEmissiveRadiance += step( vSpot.x, - 1.9 ) * step( 0.7, vSpot.y ) * step( vSpot.y, 0.8 ) * ( 1.0 - red ) * ( 1.0 - outer ) * carBack * vec3( 1.0, 0.93, 0.8 ) * ( 0.02 + 0.16 * exp( - backUp * backUp / 0.002 ) );\ndiffuseColor.rgb *= 1.0 - 0.85 * min( 1.0, max( on, stop ) ) * ( 1.0 - front ) * red;',
  amber: 'if ( vSpot.x > 0.0 && vSpot.y > 0.57 && vSpot.y < 0.72 && vColor.r > 0.8 ) { float park = length( vec3( vSpot.xy, abs( vSpot.z ) ) - vec3( 1.79, 0.645, 0.745 ) ); totalEmissiveRadiance += vec3( 1.0, 0.34, 0.03 ) * on * ( 0.12 + 0.9 * exp( - park * park / 0.0016 ) ); }\nif ( vSpot.x > 0.0 && vSpot.y < 0.5 ) totalEmissiveRadiance += vec3( 0.35, 0.07, 0.002 ) * turn;',
  // The indicators: the amber lamps in the bumper, and the outer half of the pale strip at the rear.
  signal: 'if ( vSpot.x > 1.9 && vSpot.y > 0.36 && vSpot.y < 0.44 && vColor.r > 0.5 && vColor.g < 0.4 ) { float mid = length( vec2( vSpot.y - 0.4, ( abs( vSpot.z ) - 0.5 ) * 0.5 ) ); totalEmissiveRadiance += vec3( 0.95, 0.2, 0.004 ) * turn * ( 0.3 + 0.8 * exp( - mid * mid / 0.0012 ) ); }\n'
    // The third brake light, under the rear window. It burns only while the car brakes.
    + 'if ( vSpot.x < - 1.6 && vSpot.y > 1.0 && abs( vSpot.z ) < 0.12 && vColor.r > 10.0 * vColor.g ) totalEmissiveRadiance += vec3( 1.7, 0.03, 0.012 ) * smoothstep( 0.45, 0.9, vGlow ) * ( 0.55 + 0.45 * exp( - vSpot.z * vSpot.z / 0.004 ) );',
};
/** Lights one material of the close-up car. moves: the copies have a glow of their own. */
function shine(m: MeshStandardMaterial, part: keyof typeof CLOSE_LAMPS, power: { value: number }, turns: { value: Vector2 }, back: { value: number }, moves: boolean) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, { carLamps: power, carTurn: turns, carBack: back });
    s.vertexShader = `${moves ? 'attribute float glow;\n' : ''}varying float vGlow;\nvarying vec3 vSpot;\n${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSpot = position;\nvGlow = ${moves ? 'glow' : '0.3'};`)}`;
    s.fragmentShader = 'uniform float carLamps;\nuniform float carBack;\nuniform vec2 carTurn;\nvarying float vGlow;\nvarying vec3 vSpot;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float on = min( carLamps, 1.3 ), brake = 0.4 + 2.2 * vGlow, turn = vSpot.z > 0.0 ? carTurn.y : carTurn.x;\n${CLOSE_LAMPS[part]} }`);
  };
  m.customProgramCacheKey = () => `${key}|shine ${part} ${moves}`;
}
/** A soft halo at each lamp: old covers and damp air spread the light. Quads that face the eye. */
function halos(power: { value: number }, turns: { value: Vector2 }, back: { value: number }, moves: boolean): { geometry: BufferGeometry; material: MeshBasicMaterial } {
  const at: number[] = [], look: number[] = [], tone: number[] = [], corner: number[] = [], kind: number[] = [], span: number[] = [];
  // kind: 0 headlamp, 1 tail and stop lamp, 2 stop lamp alone, 3 indicator, 4 reversing lamp. The last number is the halo's radius.
  const all = [[BULB, 1, [1, 0.8, 0.55], 0, 0.85], [REAR, -1, [1, 0.05, 0.03], 1, 0.34], [REAR_IN, -1, [1, 0.05, 0.03], 2, 0.3], [REAR_TOP, -1, [1, 0.05, 0.03], 2, 0.16], [FRONT_TURN, 1, [1, 0.42, 0.04], 3, 0.45], [REAR_TURN, -1, [1, 0.42, 0.04], 3, 0.38], [REAR_BACK, -1, [1, 0.93, 0.8], 4, 0.2]] as const;
  for (const z of [1, -1]) for (const [[x, y, w], way, c, k, r] of all) {
    // A lamp on the centre line has one halo.
    if (w === 0 && z < 0) continue;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { at.push(x + 0.03 * way, y, w * z); look.push(way, 0, 0); tone.push(...c); corner.push(a, b); kind.push(k); span.push(r); }
  }
  const geometry = new BufferGeometry();
  for (const [name, list, n] of [['position', at, 3], ['normal', look, 3], ['color', tone, 3], ['uv', corner, 2], ['kind', kind, 1], ['span', span, 1]] as const) geometry.setAttribute(name, new Float32BufferAttribute(list, n));
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, { carLamps: power, carTurn: turns, carBack: back });
    s.vertexShader = `${moves ? 'attribute float glow;\n' : ''}attribute float kind;\nattribute float span;\nuniform float carLamps;\nuniform float carBack;\nuniform vec2 carTurn;\nvarying vec2 vHalo;\nvarying float vPower;\nvarying float vTight;\n${s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      mat3 bodyTurn = mat3( modelViewMatrix );
      #ifdef USE_INSTANCING
      bodyTurn = bodyTurn * mat3( instanceMatrix );
      #endif
      vec3 lampWay = normalize( bodyTurn * normal ), toEye = normalize( - mvPosition.xyz );
      float facing = max( 0.0, dot( lampWay, toEye ) ), see = smoothstep( 0.0, 0.6, facing );
      float on = min( carLamps, 1.3 ), stop = smoothstep( 0.3, 1.0, ${moves ? 'glow' : '0.3'} );
      // The stop lamps burn with the headlamps off. The amber halos follow the indicators alone.
      vPower = kind < 0.5 ? on * ( 0.12 * smoothstep( 0.0, 0.5, facing ) + pow( facing, 6.0 ) )
        : kind < 1.5 ? max( 0.24 * on, stop ) * 1.3 * see
        : kind < 2.5 ? stop * see
        : kind < 3.5 ? ( position.z > 0.0 ? carTurn.y : carTurn.x ) * 0.8 * smoothstep( 0.0, 0.7, facing )
        : carBack * 0.45 * see;
      // The red and white halos at the rear are small and tight.
      vTight = kind > 0.5 && ( kind < 2.5 || kind > 3.5 ) ? 1.0 : 0.0;
      vHalo = uv;
      mvPosition.xyz += toEye * 0.16;
      mvPosition.xy += uv * span;
      gl_Position = projectionMatrix * mvPosition;`)}`;
    s.fragmentShader = 'varying vec2 vHalo;\nvarying float vPower;\nvarying float vTight;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float far = length( vHalo ), edge = 1.0 - smoothstep( 0.55, 1.0, far );
      diffuseColor.a = 1.0;
      diffuseColor.rgb *= vPower * edge * mix( 0.4 * exp( - far * far / 0.012 ) + 0.2 * exp( - far * far / 0.08 ) + 0.09 * exp( - far * 2.2 ), 0.34 * exp( - far * far / 0.05 ) + 0.07 * exp( - far * far / 0.3 ), vTight );`);
  };
  material.customProgramCacheKey = () => `car-halo-${moves}`;
  return { geometry, material };
}
/** The finishes of the painted body. */
export const FINISHES = { gloss: 'Gloss', metal: 'Metallic', pearl: 'Pearlescent' } as const;
export type Finish = keyof typeof FINISHES;
// Pearl: the hue turns as the paint turns away from the eye, and thin layers add a coloured sheen.
// Blue turns to violet, red to wine and yellow to copper.
const PEARL = /* glsl */`
vec3 pearl( vec3 c, float facing ) {
  float f = 1.0 - facing, a = ( c.b > c.r ? 1.15 : -0.6 ) * smoothstep( 0.08, 0.85, f );
  const vec3 k = vec3( 0.57735 );
  vec3 turned = max( vec3( 0.0 ), c * cos( a ) + cross( k, c ) * sin( a ) + k * dot( k, c ) * ( 1.0 - cos( a ) ) );
  vec3 sheen = 0.5 + 0.5 * cos( 6.2832 * ( f * 0.7 + vec3( 0.55, 0.3, 0.02 ) ) );
  return turned + sheen * ( 0.05 + 0.45 * dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ) * smoothstep( 0.1, 0.75, f );
}
`;
// Metal: a base coat of tinted metal flakes and pigment, under a clear coat.
// Each flake leans its own way, so it catches the light alone. Flakes under a pixel become roughness.
const METAL = /* glsl */`
varying vec3 vFlake;
vec3 flakeHash( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
// xyz: the lean of the flake at this place. w: how shiny it is, 0 to 1.
vec4 flake( float cell ) { vec3 h = flakeHash( floor( vFlake / cell ) + 317.0 ); return vec4( h * 2.0 - 1.0, h.x * h.y ); }
`;
const METAL_LEAN = /* glsl */`
float flakePx = max( length( fwidth( vFlake ) ), 1e-6 ), flakeLod = log2( max( flakePx, 0.0002 ) );
float flakeSize = exp2( floor( flakeLod ) ), flakeNear = 1.0 - smoothstep( 0.0002, 0.0011, flakePx );
vec4 flakes = mix( flake( flakeSize ), flake( flakeSize * 2.0 ), smoothstep( 0.0, 1.0, fract( flakeLod ) ) );
normal = normalize( normal + mat3( viewMatrix ) * flakes.xyz * 0.10 * flakeNear );
`;
// The pigment gives a low, even colour. The flakes mirror the light in a purer, brighter one.
const METAL_COAT = /* glsl */`
{
  vec3 tint = diffuseColor.rgb;
  float grey = dot( tint, vec3( 0.2126, 0.7152, 0.0722 ) );
  // The paint is bright from the front, darker half way, and nearly black and a little blue from the side.
  float flop = saturate( dot( normal, normalize( vViewPosition ) ) );
  vec3 turn_ = mix( mix( vec3( 0.40, 0.34, 0.52 ), vec3( 1.70, 1.60, 1.85 ), smoothstep( 0.0, 0.58, flop ) ), vec3( 3.5, 3.2, 3.5 ), smoothstep( 0.58, 1.0, flop ) );
  vec3 pure = max( vec3( 0.0 ), mix( vec3( grey ), tint, 1.06 ) ) * mix( 1.0, 0.42, smoothstep( 0.05, 0.6, grey ) );
  // A few large flakes glint. They catch the light more sharply than the fine ones.
  float glint = step( 0.78, flakes.w ) * flakeNear;
  vec3 flakesTone = min( vec3( 0.95 ), pure * turn_ * ( 1.0 + 1.0 * glint ) + 0.006 );
  ${LATE ? 'material.diffuseContribution = tint * 0.07 * turn_;\n  material.diffuseColor = material.specularColorBlended = material.specularColor = flakesTone;' : 'material.diffuseColor = tint * 0.07 * turn_;\n  material.specularColor = flakesTone;'}
  material.roughness = clamp( mix( 0.37, mix( 0.33, 0.20, glint ), flakeNear ), 0.12, 1.0 );
}
`;
/** Marks a look on a material. looks-tsl.ts reads the marks on WebGPU. */
const marked = (m: Material, look: object) => { m.userData.look = { ...m.userData.look, ...look }; };
/** Gives a body its finish. Call it after rigged(). */
function finished(m: MeshPhysicalMaterial, finish: Finish) {
  if (finish === 'gloss') return;
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.roughness = 0.34;
  marked(m, { [finish]: true });
  // The coat over metal is a little soft, as on a car that has seen some years.
  if (finish === 'metal') Object.assign(m, { clearcoat: 0.8, clearcoatRoughness: 0.09 });
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    if (finish === 'metal') {
      s.vertexShader = 'varying vec3 vFlake;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vFlake = position;\n#include <begin_vertex>');
      s.fragmentShader = METAL + s.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${METAL_LEAN}`)
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${METAL_COAT}`);
    } else s.fragmentShader = PEARL + s.fragmentShader.replace('#include <lights_physical_fragment>', 'diffuseColor.rgb = pearl( diffuseColor.rgb, saturate( dot( normal, normalize( vViewPosition ) ) ) );\n#include <lights_physical_fragment>');
  };
  m.customProgramCacheKey = () => `${key}|${finish}`;
}
// The ribs of a lamp: small round bars, up and across. Ribs under a pixel become roughness. Units are millimetres.
const RIBS = /* glsl */`
{
  vec2 pitch = vec2( 2.8, 4.2 ), place = vRib / pitch, wide = fwidth( place );
  vec2 lean = ( fract( place ) - 0.5 ) * vec2( 0.15, 0.2 ) * ( 1.0 - smoothstep( 0.25, 0.7, wide ) );
  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition );
  vec2 rx = dFdx( vRib ), ry = dFdy( vRib );
  float turn = sign( rx.x * ry.y - rx.y * ry.x );
  vec3 along = normalize( ( px * ry.y - py * rx.y ) * turn + 1e-9 ), up = normalize( ( py * rx.x - px * ry.x ) * turn + 1e-9 );
  normal = normalize( normal + along * lean.x + up * lean.y );
  // Each rib is bright on its back and dark in the valley beside it. The level ribs are the strong ones.
  vec2 crest = 1.0 - pow( abs( fract( place ) - 0.5 ) * 2.0, vec2( 3.0 ) ), seen = 1.0 - smoothstep( vec2( 0.25 ), vec2( 0.7 ), wide );
  diffuseColor.rgb *= mix( 1.0, 0.74 + 0.42 * crest.y, seen.y ) * mix( 1.0, 0.90 + 0.15 * crest.x, seen.x );
  roughnessFactor = mix( roughnessFactor, 0.6, 0.5 * ( smoothstep( 0.25, 0.7, wide.x ) + smoothstep( 0.25, 0.7, wide.y ) ) );
}
`;
/** Gives the back of a lamp its ribs. Its uv holds millimetres. */
function ribbed(m: MeshStandardMaterial) {
  marked(m, { ribs: true });
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = 'varying vec2 vRib;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vRib = uv;\n#include <begin_vertex>');
    s.fragmentShader = 'varying vec2 vRib;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${RIBS}`);
  };
  m.customProgramCacheKey = () => `${key}|ribs`;
}
// Tail lamp plastic passes light. A long path through it leaves a deeper colour.
const DEPTH = (shell: boolean) => /* glsl */`
if ( vLensAt < - 1.5 ) {
  float path = 1.0 / max( dot( normal, normalize( vViewPosition ) ), 0.28 ) - 1.0, red = step( diffuseColor.g * 2.0, diffuseColor.r );
  diffuseColor.rgb *= pow( mix( vec3( 0.93 ), vec3( 0.96, 0.5, 0.52 ), red ), vec3( path * ${shell ? '1.0' : '0.7'} ) );
  ${shell ? 'diffuseColor.a = 1.0 - pow( 1.0 - diffuseColor.a, 1.0 + 1.4 * path ); roughnessFactor = 0.10;' : 'diffuseColor.rgb *= mix( vec3( 1.12 ), vec3( 1.45, 1.0, 1.35 ), red );'}
}
`;
// Light scatters in the cover: a wide soft glow in its own colour lies round each highlight.
// Light from behind comes out through a thin edge.
const THROUGH = /* glsl */`
#if NUM_DIR_LIGHTS > 0
if ( vLensAt < - 1.5 ) {
  vec3 pass = vec3( 0.0 );
  for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
    vec3 to = directionalLights[ i ].direction;
    float nl = dot( geometryNormal, to ), half_ = saturate( dot( geometryNormal, normalize( to + geometryViewDir ) ) );
    pass += directionalLights[ i ].color * ( 0.5 * ( saturate( ( nl + 0.5 ) / 1.5 ) - saturate( nl ) ) + 1.1 * pow( half_, 5.0 ) * saturate( nl * 4.0 + 0.6 ) );
    pass += directionalLights[ i ].color * 2.0 * pow( saturate( dot( geometryViewDir, - normalize( to + geometryNormal * 0.4 ) ) ), 4.0 );
  }
  // The plastic in a shadow gets no light. The share compares the light that came with the light without shadows.
  vec3 plastic = material.${LATE ? 'diffuseContribution' : 'diffuseColor'};
  float want = 0.0;
  for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) want += directionalLights[ i ].color.r * saturate( dot( geometryNormal, directionalLights[ i ].direction ) );
  float share = want > 0.02 ? saturate( reflectedLight.directDiffuse.r * PI / max( plastic.r, 0.01 ) / want ) : 1.0;
  reflectedLight.directDiffuse += share * pass * plastic * plastic * RECIPROCAL_PI;
  diffuseColor.a = min( 1.0, diffuseColor.a + 0.12 * min( 1.0, share * dot( pass, vec3( 0.33 ) ) ) );
}
#endif
`;
// The back lies deep in a box, so less light from the sky gets in. Its prisms send light back best to an eye in front of them.
const BOX = /* glsl */`
if ( vLensAt < - 1.5 ) {
  float facing = saturate( dot( normal, normalize( vViewPosition ) ) );
  reflectedLight.directDiffuse *= mix( 0.45, 1.1, facing * facing );
  reflectedLight.indirectDiffuse *= mix( 0.55, 0.9, facing * facing );
}
`;
/** Lets a tail lamp's plastic pass light. shell: the part is the outer cover. */
function passes(m: MeshStandardMaterial, shell: boolean) {
  marked(m, { through: shell ? 'shell' : 'back' });
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = 'varying float vLensAt;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vLensAt = position.x;\n#include <begin_vertex>');
    s.fragmentShader = 'varying float vLensAt;\n' + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${DEPTH(shell)}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${shell ? THROUGH : BOX}`);
  };
  m.customProgramCacheKey = () => `${key}|passes${shell}`;
}
// The rubber: rings on the wall, cut blocks at the shoulder, and four grooves round the tread. x is the way round, 0 to 1. y is millimetres from the middle of the tread.
const TREAD = /* glsl */`
{
  float y = abs( vTread.y ), across = vTread.y, wideY = max( fwidth( vTread.y ), 1e-4 ), wideX = max( fwidth( vTread.x ) * 1872.0, 1e-4 );
  float fine = 1.0 - smoothstep( 1.2, 3.5, max( wideX, wideY ) );
  #define CUT( d, w ) ( 1.0 - smoothstep( ( w ) - 0.5 * wideX - 0.25, ( w ) + 0.5 * wideX + 0.25, abs( d ) ) )
  #define GROOVE( d, w ) ( 1.0 - smoothstep( ( w ) - 0.5 * wideY - 0.35, ( w ) + 0.5 * wideY + 0.35, abs( d ) ) )
  float x = vTread.x * 1872.0, groove = max( GROOVE( y - 15.0, 4.0 ), GROOVE( y - 46.0, 4.2 ) );
  // The blocks lean one way on the left half and the other way on the right half.
  float lean = x + across * 0.22;
  float block = ( fract( lean / 26.0 ) - 0.5 ) * 26.0, sipe = ( fract( lean / 13.0 + 0.25 ) - 0.5 ) * 13.0, slit = ( fract( ( x - across * 0.45 ) / 18.0 ) - 0.5 ) * 18.0;
  float shoulder = smoothstep( 49.0, 50.0, y ) * ( 1.0 - smoothstep( 83.0, 86.0, y ) );
  float cuts = max( shoulder * CUT( block, 1.5 ), shoulder * ( 1.0 - smoothstep( 72.0, 74.0, y ) ) * 0.7 * CUT( sipe, 0.5 ) );
  cuts = max( cuts, step( 19.5, y ) * step( y, 41.5 ) * 0.85 * CUT( slit, 0.8 ) );
  cuts = max( cuts, step( y, 10.5 ) * 0.7 * CUT( slit, 0.5 ) );
  float deep = max( groove, cuts );
  // The wall: fine teeth under the shoulder, and rings that stand up a little.
  float wall = smoothstep( 85.0, 88.0, y ) * step( y, 400.0 );
  float teeth = smoothstep( 90.0, 91.0, y ) * ( 1.0 - smoothstep( 96.0, 97.0, y ) ) * sin( x * 2.4166 ) * fine;
  #define RING( at, w ) ( ( y - ( at ) ) / ( w ) * exp( - pow( ( y - ( at ) ) / ( w ), 2.0 ) ) )
  float bend = wall * ( RING( 89.0, 0.9 ) + RING( 98.5, 0.8 ) + 0.8 * RING( 113.0, 0.8 ) + 1.2 * RING( 143.0, 1.2 ) + 0.8 * RING( 147.0, 0.8 ) ) * ( 1.0 - smoothstep( 0.8, 2.5, wideY ) );
  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition );
  vec2 rx = dFdx( vTread ), ry = dFdy( vTread );
  float turn = sign( rx.x * ry.y - rx.y * ry.x );
  vec3 around = normalize( ( px * ry.y - py * rx.y ) * turn + 1e-9 ), up = normalize( ( py * rx.x - px * ry.x ) * turn + 1e-9 );
  normal = normalize( normal + 0.9 * bend * sign( across ) * up + 0.3 * wall * teeth * around );
  // The grooves are cut into the rubber, so their edges catch the light. The rubber has a fine grain.
  float near = 1.0 - smoothstep( 0.0005, 0.0018, length( fwidth( vRest ) ) ), grain = grit( vRest * 900.0 ), patch_ = gritSum( vRest * 24.0 );
  float letters = step( 900.0, y );
  normal = gritTilt( normal, fine * ( - 0.0032 * max( groove, cuts ) ) + near * ( 0.00016 * grain + 0.0002 * wall * patch_ ) );
  // Worn tread is paler than the wall. Dust lies in a thin haze over both.
  float tread = 1.0 - smoothstep( 70.0, 86.0, y );
  // The letters of the size have v over 900. Rubbed rubber is paler.
  diffuseColor.rgb *= mix( 1.0, 1.35, tread ) * ( 1.0 - 0.88 * deep ) * ( 1.0 + 0.9 * step( 900.0, y ) );
  float dust = smoothstep( 0.42, 0.72, patch_ + 0.12 * grain );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.150, 0.132, 0.108 ), ( 1.0 - letters ) * dust * mix( 0.16, 0.30, tread ) + 0.30 * deep * tread );
  roughnessFactor = clamp( mix( 0.56, 0.86, tread ) + 0.16 * dust + 0.10 * ( grain - 0.5 ) - 0.10 * letters, 0.4, 1.0 );
}
`;
// Noise that belongs to the part, in metres. It does not move when the car moves.
const GRIT = /* glsl */`
varying vec3 vRest;
float gritHash( vec3 p ) { p = fract( p * 0.3183099 + vec3( 0.71, 0.113, 0.419 ) ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float grit( vec3 x ) {
  vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( gritHash( i ), gritHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( gritHash( i + vec3( 0, 1, 0 ) ), gritHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( gritHash( i + vec3( 0, 0, 1 ) ), gritHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( gritHash( i + vec3( 0, 1, 1 ) ), gritHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
float gritSum( vec3 p ) { return 0.5 * grit( p ) + 0.28 * grit( p * 2.1 + 3.7 ) + 0.22 * grit( p * 4.3 + 9.1 ); }
/** Tilts the surface by a height in metres. */
vec3 gritTilt( vec3 n, float h ) {
  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), a = cross( py, n ), b = cross( n, px );
  float d = dot( px, a );
  return normalize( abs( d ) * n - sign( d ) * ( dFdx( h ) * a + dFdy( h ) * b ) );
}
`;
/** Runs a piece of shader on a material, with the noise at hand. */
function gritty(m: MeshStandardMaterial, name: string, body: string) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vRest = position;\n#include <begin_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${GRIT}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{\n  float near = 1.0 - smoothstep( 0.0006, 0.0022, length( fwidth( vRest ) ) );\n${body}\n}`);
  };
  m.customProgramCacheKey = () => `${key}|grit ${name}`;
  return m;
}
// Road dust, dry mud and oil. Each body changes the colour, the roughness and the surface.
const GRITTY = {
  // Black coat with a rubbery skin. Dust lies in wide patches, and more of it on faces that look up.
  under: `  float wide = gritSum( vRest * 5.0 ) + 0.25 * ( gritSum( vRest * 31.0 ) - 0.5 ), fine = grit( vRest * 420.0 ), mud = smoothstep( 0.22, 0.86, wide );
  diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.85 + 0.3 * fine ), vec3( 0.074, 0.066, 0.056 ), 0.55 * mud );
  roughnessFactor = mix( 0.60, 0.92, mud );
  normal = gritTilt( normal, near * ( 0.00035 * fine + 0.0005 * grit( vRest * 150.0 ) ) );`,
  // An old exhaust: brown scale, orange blooms and a few bare places.
  pipe: `  float wide = gritSum( vRest * 26.0 ), fine = grit( vRest * 600.0 ), bloom = smoothstep( 0.34, 0.82, wide + 0.12 * ( fine - 0.5 ) ), bare = 0.6 * smoothstep( 0.50, 0.80, gritSum( vRest * 9.0 + 5.0 ) );
  diffuseColor.rgb = mix( mix( vec3( 0.058, 0.043, 0.035 ), vec3( 0.135, 0.070, 0.038 ), bloom ), vec3( 0.150, 0.135, 0.122 ), 0.7 * bare ) * ( 0.75 + 0.5 * fine );
  roughnessFactor = mix( mix( 0.72, 0.95, bloom ), 0.5, bare ); metalnessFactor = mix( 0.15, 0.7, bare ) * ( 1.0 - bloom );
  normal = gritTilt( normal, near * ( 0.0004 * fine + 0.0006 * bloom ) );`,
  // Sand-cast aluminium. Oil and dirt darken it in patches.
  cast: `  float wide = gritSum( vRest * 17.0 ), fine = grit( vRest * 700.0 ), oil = smoothstep( 0.24, 0.84, wide );
  diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.85 + 0.3 * fine ), vec3( 0.085, 0.076, 0.064 ), 0.66 * oil );
  roughnessFactor = mix( 0.50, 0.74, oil ) + 0.1 * fine; metalnessFactor = mix( 0.85, 0.45, oil );
  normal = gritTilt( normal, near * 0.00028 * fine );`,
  // Zinc on bolts, straps and thin pipes, a little dull.
  bolt: `  float wide = gritSum( vRest * 40.0 ), spot = smoothstep( 0.40, 0.85, wide );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.095, 0.070 ), 0.5 * spot );
  roughnessFactor = mix( 0.42, 0.75, spot ); metalnessFactor = mix( 0.9, 0.5, spot );`,
  // Soft black rubber of the boots and the bushes.
  gum: `  float fine = grit( vRest * 500.0 ), dust = smoothstep( 0.20, 0.90, gritSum( vRest * 12.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.080, 0.071, 0.060 ), 0.4 * dust );
  roughnessFactor = mix( 0.66, 0.92, dust ); normal = gritTilt( normal, near * 0.0002 * fine );`
} as const;
/** Gives a tyre its tread. Its uv holds the way round and the way across. */
function treaded(m: MeshStandardMaterial) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.color.set(0x302f2e);
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    s.vertexShader = 'varying vec2 vTread;\nvarying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vTread = uv;\nvRest = position;\n#include <begin_vertex>');
    s.fragmentShader = 'varying vec2 vTread;\n' + s.fragmentShader.replace('#include <common>', `#include <common>\n${GRIT}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${TREAD}`);
  };
  m.customProgramCacheKey = () => `${key}|tread`;
}
/** Makes glass that shows the cabin. A reflection hides what is behind it. */
function clear(m: MeshStandardMaterial, opacity = 0.38, colour = 0x0c1412, gain = 1) {
  marked(m, { clear: gain });
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  Object.assign(m, { transparent: true, opacity, depthWrite: false, metalness: 0 });
  m.color.set(colour);
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    // Both faces of a pane mirror the sky.
    if (gain !== 1) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.indirectSpecular = min( reflectedLight.indirectSpecular * ${gain.toFixed(2)}, vec3( 0.5 ) );`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float shine = clamp( dot( totalSpecular, vec3( 0.4 ) ), 0.0, 1.0 );\ndiffuseColor.a = diffuseColor.a + ( 1.0 - diffuseColor.a ) * shine;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `${key}|clear${gain}`;
}
/** Dust and grime on the outside of the car: 0 is clean, 1 is very dirty. All cars on the page share it. */
export const GRIME = {
  amount: 0,
  get value() { return this.amount; },
  set value(v: number) {
    this.amount = v;
    if (muddy || v <= 0.001) return;
    muddy = true;
    for (const m of washed) muddied(m, m);
    washed.clear();
  },
  /** Compiles the dirt while the clean car stays in view. Wait for it before the first value over 0, or the page stands still for the compile. */
  async ready(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
    if (muddy) return;
    // Spare materials take the dirt. three.js keeps their programs, and the real materials find them there.
    const spare = new Map<Material, Material>(), stage = new Group();
    const other = (m: Material) => {
      if (!washed.has(m)) return m;
      if (!spare.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; muddied(c, m); spare.set(m, c); }
      return spare.get(m)!;
    };
    scene.traverse(o => {
      const mesh = o as Mesh;
      if (!mesh.isMesh || ![mesh.material].flat().some(m => washed.has(m))) return;
      const twin = mesh.clone(false);
      twin.material = Array.isArray(mesh.material) ? mesh.material.map(other) : other(mesh.material);
      stage.add(twin);
    });
    muddy = true;
    let done: Promise<unknown>;
    // The shader text is made here, at once. Only the compile takes time.
    try { done = renderer.compileAsync(stage, camera, scene); } finally { muddy = false; }
    await done;
    this.value = Math.max(this.amount, 0.002);
    renderer.compile(scene, camera);
    for (const c of spare.values()) c.dispose();
  },
};
/** Gives a material the key of its dirty shader. A later look keeps the first key as text, so the new part goes round all of them. */
const muddied = (m: Material, from: Material) => {
  const key = from.customProgramCacheKey;
  m.customProgramCacheKey = () => `${key.call(from)}|muddy`;
  m.needsUpdate = true;
};
// A clean car has no dirt in its shaders: Windows needs 8 s for the dirt of one material.
// The first dirt puts it in, and it stays.
let muddy = false;
const washed = new Set<Material>();
// The random numbers of the dirt, a cube of 64 cells in one picture. It repeats after 64 cells.
let dustTexture: DataTexture | null = null;
const dustTable = () => {
  if (dustTexture) return dustTexture;
  const N = 64, one = new Uint8Array(N ** 3), out = new Uint8Array(4 * N ** 3), f = Math.fround, part = (v: number) => f(v - Math.floor(v));
  const near = (i: number) => (i < N / 2 ? i : i - N), at = (x: number, y: number, z: number) => (x & 63) + N * ((y & 63) + N * (z & 63));
  const way = (i: number, shift: number) => f(17 * part(f(near(i) * 0.3183099 + shift)));
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = way(x, 0.31), b = way(y, 0.527), c = way(z, 0.173);
    one[at(x, y, z)] = Math.round(255 * part(f(f(f(a * b) * c) * f(f(a + b) + c))));
  }
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = 4 * ((z & 7) * N + x + 8 * N * ((z >> 3) * N + y));
    for (let k = 0; k < 4; k++) out[o + k] = one[at(x + (k & 1), y + (k >> 1), z)];
  }
  dustTexture = new DataTexture(out, 8 * N, 8 * N);
  dustTexture.needsUpdate = true;
  return dustTexture;
};
// The dirt is worked out in the space of the car, so it runs on from panel to panel and never repeats.
const GRIME_NOISE = /* glsl */`
uniform float carGrime;
varying vec3 vDust, vDustN;
// One texel holds four corners of a cell. The hashes in the shader itself cost Windows about 8 s for each material.
uniform highp sampler2D dustTable;
// Always 1. A loop with a bound that the compiler does not know stays a loop; Windows copies any other loop out in full.
uniform int dustOne;
vec4 dustCorners( ivec3 c ) { c &= 63; return texelFetch( dustTable, ivec2( ( c.z & 7 ) * 64 + c.x, ( c.z >> 3 ) * 64 + c.y ), 0 ); }
float dustNoise( vec3 x ) {
  vec3 i = floor( x ), f = x - i; f = f * f * ( 3.0 - 2.0 * f ); ivec3 c = ivec3( i );
  vec4 flat_ = mix( dustCorners( c ), dustCorners( c + ivec3( 0, 0, 1 ) ), f.z ); vec2 row = mix( flat_.xy, flat_.zw, f.y );
  return mix( row.x, row.y, f.x );
}
float dustCloud( vec3 p ) { float a = 0.5, s = 0.0; for ( int i = 0; i < 6 * dustOne; i ++ ) { s += a * dustNoise( p ); p = p * 2.03 + vec3( 1.7, 9.2, 3.1 ); a *= 0.55; } return s / 1.08; }
vec3 mudHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
/** One layer of mud splats. Each one has a thick head and a thin tail that points back to the wheel. x: how thick. y: the feathered stain round it. */
vec2 mudSplats( vec2 fan, vec2 grid, float seed, float size, float many, float ragged ) {
  vec2 g = fan * grid + vec2( seed, seed * 1.7 ), cell = floor( g ); float best = 9.0, chance = 1.0; vec2 d = vec2( 0.0 );
  for ( int j = -1; j <= dustOne; j ++ ) for ( int i = -1; i <= dustOne; i ++ ) {
    vec2 c = cell + vec2( float( i ), float( j ) ); vec3 h = mudHash( c + 57.0 ); vec2 to = g - c - 0.1 - 0.8 * h.xy; float l = dot( to, to );
    if ( l < best ) { best = l; d = to; chance = h.z; }
  }
  float r_ = size * smoothstep( 0.0, 0.75, many - chance ), wide = mix( 0.2, 1.0, smoothstep( -0.42, 0.22, d.y ) );
  float in_ = r_ - length( vec2( d.x / wide, 0.66 * d.y - 0.05 ) ) + ragged;
  return vec2( 0.38 * smoothstep( -0.10, 0.16, in_ ) + 0.62 * smoothstep( 0.02, 0.38, in_ ), smoothstep( -0.46, 0.08, in_ ) ) * smoothstep( 0.02, 0.06, r_ );
}
/** One layer of wipe marks on the top of the car. Each one has its own angle and a soft end. */
float wipes( vec2 plan, float size, float reach, float wide, float bend, float share, float seed ) {
  vec2 g = plan * size + vec2( seed, seed * 1.7 ), cell = floor( g ), d = vec2( 9.0 ); vec3 own = vec3( 1.0 ); float best = 9.0;
  for ( int j = -1; j <= dustOne; j ++ ) for ( int i = -1; i <= dustOne; i ++ ) {
    vec2 c = cell + vec2( float( i ), float( j ) ); vec3 h = mudHash( c + 57.0 ); vec2 to = g - c - 0.225 - 0.55 * h.xy; float l = dot( to, to );
    if ( l < best ) { best = l; d = to; own = mudHash( c + 191.0 ); }
  }
  if ( own.x > share ) return 0.0;
  float t = 0.62 + 1.9 * own.y; d = mat2( cos( t ), - sin( t ), sin( t ), cos( t ) ) * d; d.y += bend * ( 2.0 * fract( 7.31 * own.z ) - 1.0 ) * d.x * d.x;
  return ( 1.0 - smoothstep( 0.25 * wide, wide, abs( d.y ) ) ) * ( 1.0 - smoothstep( 0.15 * reach, reach, abs( d.x ) ) ) * mix( 0.25, 1.0, smoothstep( 0.25, 0.72, dustCloud( vec3( d.y * 14.0 / wide, d.x, 9.0 * own.z ) ) ) );
}
/** An even film of dust on the faces that look up. Swipes and smudges take a part of it away. */
float topDust( vec3 p, float up, float flat_ ) {
  if ( up < 0.004 ) return 0.0;
  vec2 plan = vec2( p.x, - p.z ) + 0.05 * vec2( dustNoise( p * 7.0 ), dustNoise( p * 7.0 + 31.0 ) );
  float marks = max( max( wipes( plan, 1.35, 0.56, 0.085, 0.55, 0.92, 4.3 ), 0.85 * wipes( plan, 2.1, 0.54, 0.075, 0.8, 0.68, 18.4 ) ), 0.60 * smoothstep( 0.52, 0.72, dustCloud( vec3( plan * 3.6, 5.0 ) ) ) * mix( 0.35, 1.0, smoothstep( 0.28, 0.68, dustCloud( vec3( plan * vec2( 9.0, 46.0 ), 2.0 ) ) ) ) );
  return 0.56 * pow( carGrime, 0.8 ) * up * mix( 0.90, 1.06, dustCloud( p * 2.4 ) ) * ( 1.0 - 0.74 * marks * flat_ );
}
/** The fan of mud behind the nearest wheel. xy: the place in the fan. z: how much mud lands there. */
vec3 mudFan( vec3 p ) {
  float front = step( -0.25, p.x ), amount = smoothstep( 0.05, 0.85, carGrime ); vec2 back = vec2( mix( -1.20, 1.42, front ) - p.x, p.y - 0.17 );
  float angle = atan( back.y, back.x ), reach = length( back ), wheel = length( p.xy - vec2( mix( -1.31, 1.31, front ), 0.30 ) );
  float place = ( 1.0 - smoothstep( 0.12, 0.56, abs( angle - 0.54 ) ) ) * ( 1.0 - smoothstep( 0.52, 1.42, reach ) ) * smoothstep( 0.335, 0.42, wheel ) * smoothstep( 0.60, 0.70, abs( p.z ) ) * amount;
  vec2 fan = vec2( angle, log( reach ) ) + sign( p.z ) * 13.7 + front;
  place *= mix( 0.25, 1.10, smoothstep( 0.30, 0.80, dustNoise( vec3( fan * vec2( 9.0, 0.8 ), 3.0 ) ) ) );
  return vec3( fan + 0.05 * ( vec2( dustNoise( p * 11.0 ), dustNoise( p * 11.0 + 31.0 ) ) - 0.5 ), place );
}
float mudCrust( vec3 p, vec3 fan ) { return dustCloud( vec3( fan.xy * vec2( 46.0, 3.4 ), 7.0 ) ) + fan.z * ( 1.0 - smoothstep( 0.36, 0.55, length( p.xy - vec2( p.x > -0.25 ? 1.31 : -1.31, 0.30 ) ) ) ); }
/** Caked mud from the wheels. It fans out behind each wheel, up and well back. x: how much. y: how thick. */
vec2 mud( vec3 p ) {
  vec3 fan = mudFan( p ); if ( fan.z < 0.004 ) return vec2( 0.0 );
  float grain = dustCloud( p * 130.0 ), ragged = 0.30 * ( grain - 0.5 ), clods = dustCloud( p * 42.0 );
  vec2 all = max( mudSplats( fan.xy, vec2( 30.0, 10.0 ), 3.1, 0.37, fan.z, ragged ), max( mudSplats( fan.xy, vec2( 52.0, 19.0 ), 11.3, 0.42, 1.1 * fan.z, ragged ), mudSplats( fan.xy, vec2( 115.0, 48.0 ), 23.9, 0.40, 1.25 * fan.z, ragged ) ) );
  // The mud at the arch runs together and breaks into rays.
  float crust = mudCrust( p, fan ) + ragged; all = max( all, vec2( smoothstep( 0.90, 1.50, crust ), smoothstep( 0.62, 1.12, crust ) ) );
  // The stain round the mud breaks up into fine grains.
  float stain = all.y * smoothstep( 0.18, 1.05, all.y + 1.5 * dustCloud( p * 260.0 + 9.0 ) - 0.62 );
  return vec2( max( stain, smoothstep( 0.10, 0.60, all.x ) ), all.x * mix( 0.40, 1.25, smoothstep( 0.28, 0.72, clods + ragged ) ) );
}
/** The rough height of the mud, 0 to 1, for the march. */
float mudHeight( vec3 p ) {
  vec3 fan = mudFan( p ); float ragged = 0.22 * ( dustNoise( p * 260.0 ) - 0.5 );
  float all = max( mudSplats( fan.xy, vec2( 30.0, 10.0 ), 3.1, 0.37, fan.z, ragged ).x, mudSplats( fan.xy, vec2( 52.0, 19.0 ), 11.3, 0.42, 1.1 * fan.z, ragged ).x );
  return max( all, smoothstep( 0.90, 1.50, mudCrust( p, fan ) + ragged ) ) * mix( 0.45, 1.15, dustNoise( p * 42.0 ) );
}
const float MUD_HIGH = 0.0036;
/** Walks along the line of sight through the mud. lean: the way over the panel for one unit of height. xyz: the place that the eye meets. w: its height. */
vec4 mudMarch( vec3 p, vec3 lean ) {
  if ( mudFan( p ).z < 0.004 ) return vec4( p, 0.0 );
  float z = 1.0, last = 1.0, over = 0.0, was = 1.0;
  for ( int i = 1; i <= 10 * dustOne; i ++ ) {
    z = 1.0 - float( i ) / 10.0; over = z - mudHeight( p + lean * z * MUD_HIGH );
    if ( over <= 0.0 ) { z = mix( z, last, - over / max( was - over, 1e-4 ) ); break; }
    last = z; was = over;
  }
  z = max( z, 0.0 ); return vec4( p + lean * z * MUD_HIGH, z );
}
/** x: how much dirt covers this place. y: how dark it is. z: how dark mud is here. */
vec3 grime( vec3 p, vec3 n, float inside ) {
  float cloud = dustCloud( p * 1.9 + 4.0 ), streak = dustCloud( p * vec3( 17.0, 1.1, 17.0 ) ), px = length( fwidth( p ) ), speck = mix( dustCloud( p * 75.0 ), 0.5, smoothstep( 0.002, 0.009, px ) );
  // Dirt gathers low on the body, behind the wheels and on the tail. An even film lies on faces that look up.
  float low = 1.0 - smoothstep( 0.46, 1.02, p.y + 0.62 * cloud );
  float along = 1.7 * min( abs( p.x - 0.72 ), abs( p.x + 1.88 ) ), spray = 1.0 - smoothstep( 0.04, 0.62, length( vec2( along, p.y - 0.24 ) ) - 0.9 * cloud + 0.45 );
  float up = smoothstep( 0.22, 0.80, n.y ), tail = 0.55 * ( 1.0 - smoothstep( -2.2, -1.85, p.x ) ) * ( 1.0 - 0.85 * up );
  float heavy = max( low, spray ), all = max( heavy, tail ) * ( 0.62 + 0.75 * streak ) * ( 0.45 + 1.10 * speck );
  float start = 0.95 - 0.95 * carGrime, cover = max( smoothstep( start, start + 0.85, all ), max( 0.10 * carGrime, topDust( p, up, smoothstep( 0.45, 0.85, n.y ) ) * mix( 0.88, 1.10, speck ) ) );
  // The wipers keep two arcs of the windscreen clean.
  vec2 glass_ = vec2( - p.z, 1.10 - 1.17 * p.x );
  float arcs = max( 1.0 - smoothstep( 0.586, 0.600, distance( glass_, vec2( 0.05, -0.02 ) ) ), 1.0 - smoothstep( 0.486, 0.500, distance( glass_, vec2( -0.55, -0.02 ) ) ) );
  cover *= 1.0 - 0.93 * arcs * smoothstep( 0.905, 0.915, p.y ) * smoothstep( 0.10, 0.16, p.x );
  // The cabin stays clean.
  vec3 q = abs( p - vec3( -0.42, 0.80, 0.0 ) ) - vec3( 1.20, 0.44, 0.67 ); cover *= 1.0 - inside * ( 1.0 - smoothstep( -0.02, 0.01, max( q.x, max( q.y, q.z ) ) ) );
  return vec3( 0.93 * cover * smoothstep( 0.0, 0.04, carGrime ), heavy * cloud, cloud );
}
`;
/** Lets a material get dirty. inside: the material is also used in the cabin, which stays clean. */
function dirty(m: MeshStandardMaterial, inside = false) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  const mud = muddy ? '|muddy' : '';
  if (!muddy) { washed.add(m); m.addEventListener('dispose', () => washed.delete(m)); }
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    if (!muddy) return;
    s.uniforms.carGrime = GRIME; s.uniforms.dustTable = { value: dustTable() }; s.uniforms.dustOne = { value: 1 };
    s.vertexShader = 'varying vec3 vDust, vDustN;\n' + s.vertexShader.replace('#include <project_vertex>', 'vDust = transformed; vDustN = objectNormal;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GRIME_NOISE}`).replace('#include <lights_fragment_begin>', `if ( carGrime > 0.001 ) {
  vec3 dirt = grime( vDust, normalize( vDustN ), ${inside ? '1.0' : '0.0'} );  // The slopes of the screen give the way over the panel, seen from the car.
  vec3 mudX = dFdx( - vViewPosition ), mudY = dFdy( - vViewPosition ), carX = dFdx( vDust ), carY = dFdy( vDust ), mudN = normalize( cross( mudX, mudY ) ), eye_ = normalize( vViewPosition );
  float exx = dot( mudX, mudX ), exy = dot( mudX, mudY ), eyy = dot( mudY, mudY ), det_ = max( exx * eyy - exy * exy, 1e-20 ), mudPx = sqrt( max( exx, eyy ) ), mudNear = 1.0 - smoothstep( 0.0015, 0.004, mudPx );
  if ( dot( mudN, eye_ ) < 0.0 ) mudN = - mudN;
  #define ON_PANEL( w ) ( ( carX * ( dot( w, mudX ) * eyy - dot( w, mudY ) * exy ) + carY * ( dot( w, mudY ) * exx - dot( w, mudX ) * exy ) ) / det_ )
  vec4 mudAt = mudNear > 0.0 ? mudMarch( vDust, mudNear * ON_PANEL( eye_ ) / max( dot( mudN, eye_ ), 0.25 ) ) : vec4( vDust, 0.0 );
  vec2 caked = mud( mudAt.xyz ); dirt.xy = max( dirt.xy, caked.x * vec2( 1.0, dirt.z ) );
  // High mud throws a short shadow away from the main light.
  float mudLit = 1.0;
  #if NUM_DIR_LIGHTS > 0
    if ( mudNear > 0.0 && caked.x > 0.02 ) {
      vec3 to_ = directionalLights[ 0 ].direction, step_ = ON_PANEL( to_ ) / max( dot( mudN, to_ ), 0.3 ) * MUD_HIGH; float dark_ = 0.0;
      for ( int i = 1; i <= 5 * dustOne; i ++ ) { float up_ = float( i ) * 0.16; dark_ = max( dark_, mudHeight( mudAt.xyz + step_ * up_ ) - mudAt.w - up_ ); }
      mudLit = 1.0 - 0.6 * mudNear * smoothstep( 0.0, 0.35, dark_ );
    }
  #endif
  // The mud has the colour of the dirt low on the body. Only its relief is different.
  vec3 mudA = cross( mudY, normal ), mudB = cross( normal, mudX ); float mudD = dot( mudX, mudA ), mudHigh = 0.0028 * caked.y * caked.x + 0.0007 * mudNear * dirt.x * dustCloud( mudAt.xyz * 110.0 );
  vec3 mudSlope = sign( mudD ) * ( dFdx( mudHigh ) * mudA + dFdy( mudHigh ) * mudB ) / max( abs( mudD ), 1e-9 ); normal = normalize( normal - dirt.x * mudSlope / max( 1.0, 0.7 * length( mudSlope ) ) );
  vec3 tone_ = mix( vec3( 0.255, 0.215, 0.165 ), vec3( 0.062, 0.050, 0.038 ), dirt.y );
  tone_ *= mudLit;
  ${LATE ? 'material.diffuseContribution = mix( material.diffuseContribution, tone_, dirt.x ); material.diffuseColor = mix( material.diffuseColor, vec3( 0.012 ), dirt.x ); material.specularColorBlended = mix( material.specularColorBlended, vec3( 0.012 ), dirt.x );' : 'material.diffuseColor = mix( material.diffuseColor, tone_, dirt.x );'}
  material.specularColor = mix( material.specularColor, vec3( 0.012 ), dirt.x ); material.roughness = mix( material.roughness, 0.95, dirt.x );
  #ifdef USE_CLEARCOAT
    material.clearcoat *= 1.0 - dirt.x;
  #endif
  totalEmissiveRadiance *= 1.0 - 0.8 * dirt.x; diffuseColor.a = mix( diffuseColor.a, 1.0, dirt.x );
}
#include <lights_fragment_begin>`);
  };
  m.customProgramCacheKey = () => `${key}|dirty${inside}${mud}`;
}
/** The body's place in a car as a matrix, the same as the shader's, for parts that a toy adds. */
export const swayMatrix = (out: Matrix4, { y, pitch: p, roll: r }: { y: number; pitch: number; roll: number }): Matrix4 => out.set(1, -p, 0, ROLL_Y * p, p, 1, r, y, 0, -r, 1, ROLL_Y * r, 0, 0, 0, 1);

export interface CarOptions {
  /** A key of CARS. */
  kind?: string;
  paint?: number | Color;
  /** How the painted body takes the light: a key of FINISHES. */
  finish?: Finish;
  seed?: number;
  /**
   * The wheels roll and the body leans. Give each geometry with a hub a per-instance
   * attribute, ride (vec4: way, height, pitch, roll). springs.ts works out the last three.
   */
  rig?: boolean;
  /** The same car with about a third of the triangles, for a car that is small on screen. */
  far?: boolean;
  /** The curved body. It is on trial in City lab. */
  round?: boolean;
  /**
   * The headlamps and tail lamps glow at this strength, live. It needs rig, or a close-up car, and WebGLRenderer.
   * On WebGPU, rigCar() of rig-tsl.ts lights a rigged car's lamps.
   * Give each geometry one more per-instance attribute, glow (float): the tail lamps' light, 0 to 1. Under 0 the headlamps are off too.
   * A rigged car takes one more, turn (vec2): the light of its left and its right indicators, 0 to 1. blink() makes them.
   */
  lamps?: { value: number } | null;
  /** The indicators of a close-up car with lamps: how bright the left ones and the right ones are now, 0 to 1. blink() makes them. */
  signals?: { value: Vector2 } | null;
  /** The reversing lamps of a close-up car with lamps: 0 is off, 1 is on. */
  reverse?: { value: number } | null;
  /** The rear plate of the close-up compact sedan: short (the default) or long. */
  plate?: PlateKind;
}
export type Signal = 'off' | 'left' | 'right' | 'both';
/** Sets the indicators at t seconds: 85 blinks a minute. A bulb warms up and cools down, so the light swells and fades. steady: no blinks, for people who want less motion. */
export function blink(out: Vector2, way: Signal, t: number, steady = false): Vector2 {
  const p = t * 85 / 60 % 1, k = way === 'off' ? 0 : steady ? 1 : p < 0.5 ? 1 - Math.exp(-p * 24) : Math.exp(-(p - 0.5) * 16);
  return out.set(way === 'right' ? 0 : k, way === 'left' ? 0 : k);
}
export interface Car {
  group: Group; length: number; width: number; height: number;
  /** The paint, to repaint the car. */
  body: MeshPhysicalMaterial;
  /** The wheelbase and the track, for the springs. */
  wb: number; track: number;
}
// The colours of the compact sedan's cabin, by their feel.
// Age darkens the tan evenly. Rubbed places are only a little smoother.
const USED = '  float used = smoothstep( 0.30, 0.70, gritSum( vRest * 3.0 ) );\n  diffuseColor.rgb *= mix( vec3( 0.81, 0.79, 0.75 ), vec3( 0.78, 0.76, 0.715 ), used ); roughnessFactor = min( 1.0, roughnessFactor + 0.06 * used );';
const HIDE = new Set([0xb8af92, 0xa0977b]), CLOTH = new Set([0xb3ae99, 0x918b79, 0x9f9170, 0x858071, 0x2b2a2a, 0x4b4338, 0x5a564e, 0xa39d90, 0x857c6c]);
/** The tan of the cabin after years of use. The parts keep the names of their new colours. */
const WORN_TAN = new Map([[0xb8af92, 0x9a8862], [0xa0977b, 0x7f6f4b], [0xb3ae99, 0x93866a], [0x918b79, 0x726649], [0x858071, 0x665d48], [0x857c6c, 0x64593f], [0xa19b84, 0x7d7053], [0x4b4338, 0x3a3125], [0x5a564e, 0x4a4438]]);
// The carpet and the dark mats.
const PILE = new Set([0x4b4338, 0x5a564e, 0x0a0a0b]);
/** Builds one car. */
export function makeCar(keep: Keep, { kind = 'sedan', paint, finish = 'gloss', seed = 1, rig = false, far = false, round = false, lamps = null, signals = null, reverse = null, plate: sign = 'short' }: CarOptions = {}): Car {
  const own = KINDS[kind];
  if (!own) throw new RangeError(`makeCar: no kind "${kind}"; the kinds are ${Object.keys(KINDS).join(', ')}`);
  const k: Kind = round ? { ...own, ...own.curve } : own;
  if (lamps && !rig && !(k.close && !far)) throw new RangeError('makeCar: lamps need rig');
  const r = rng(seed), group = new Group(), K = kit(rig);
  const colour = paint instanceof Color ? paint.clone() : new Color(paint ?? PALETTE[Math.floor(r() * PALETTE.length)]);

  // Wet paint: a clear coat over a part-metal base.
  // The wedge is bare steel.
  const flat = k.style === 'flat', body = keep(new MeshPhysicalMaterial(flat ? { color: 0xb4b7b9, roughness: 0.36, metalness: 0.5 } : { color: colour, roughness: 0.4, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 }));
  const glass = keep(new MeshStandardMaterial({ name: 'glass', color: 0x0b0f12, roughness: 0.04, metalness: 0.85 }));
  const trim = keep(new MeshStandardMaterial({ name: 'trim', color: 0x141619, roughness: 0.55 }));
  const tyre = keep(new MeshStandardMaterial({ color: 0x111213, roughness: 0.88 }));
  const chrome = keep(new MeshStandardMaterial({ color: 0x969a9f, roughness: 0.2, metalness: 0.85 }));
  const tail = keep(new MeshStandardMaterial({ color: 0x5a0d0a, roughness: 0.15, metalness: 0.2 }));
  const plate = keep(new MeshStandardMaterial({ color: 0xb9b8ae, roughness: 0.45 }));

  // Materials that only a close-up body has.
  const more: MeshStandardMaterial[] = [];
  // Small coloured parts share one material, so they add one draw.
  let bits: Material | null = null;
  const coat = (c: Coat, g: BufferGeometry): Material => {
    if (typeof c === 'string') return { dark: trim, paint: body, red: tail, lamp: chrome }[c];
    const { r, g: green, b } = new Color(c), n = g.attributes.position.count, a = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) a.set([r, green, b], 3 * i);
    g.setAttribute('color', new Float32BufferAttribute(a, 3));
    return bits ??= keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1 }));
  };
  // The near model, when the page holds it.
  const pack = k.close && !far ? compactNear() : null;
  if (k.close && !far) {
    const metal = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 1 })), lens = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.03 }));
    Object.assign(chrome, { roughness: 0.07, metalness: 1 }).color.set(0xeef1f3);
    Object.assign(tail, { vertexColors: true, roughness: 0.62, metalness: 0 }).color.set(0xffffff);
    const prism = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
    // The headlamp cover is old plastic: a pale haze, thicker at the top, blurs what it mirrors.
    const haze = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.15 }));
    const beam = keep(new MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.09, metalness: 1 }));
    // The rims wear satin silver paint, not chrome. The brake and the nuts are dull.
    const rim = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55 })), dull = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.15 }));
    // The back of the amber lamp: orange plastic with fine ribs.
    const ember = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
    // The cabin: leather with a low sheen, and matte plastic and cloth.
    const hide = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.56 })), cloth = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }));
    // One sheet holds the faces of the dials, the radio, the heater and the clock. They glow a little, so they read in the shade.
    const sheet = pack?.face ? keep(new TextureLoader().load(pack.face)) : null;
    if (sheet) { sheet.colorSpace = SRGBColorSpace; sheet.anisotropy = 8; }
    const face = keep(new MeshStandardMaterial({ name: 'face', map: sheet, emissiveMap: sheet, emissive: 0xffffff, emissiveIntensity: sheet ? 0.3 : 0, roughness: 0.42 }));
    // The lining of the roof and the pillars faces down, away from the sky. It glows a little, as daylight from the windows would light it.
    const lining = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: 0x93866a, emissiveIntensity: 0.22 }));
    // The seats: leather with its own grain and creases. One picture tilts the surface. The other shades and dulls the valleys.
    const [bump, wear] = pack?.leather ? [pack.leather.bump, pack.leather.wear].map(at => { const t = keep(new TextureLoader().load(at)); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; return t; }) : [null, null];
    const skin = keep(new MeshStandardMaterial({ name: 'seat', vertexColors: true, roughness: bump ? 1 : 0.56, normalMap: bump, normalScale: new Vector2(0.6, 0.6), roughnessMap: wear, aoMap: wear, aoMapIntensity: 0.8 }));
    gritty(skin, 'used', USED); gritty(hide, 'used', USED); gritty(lining, 'used', USED.replace('0.81, 0.79, 0.75', '0.87, 0.855, 0.825').replace('0.78, 0.76, 0.715', '0.85, 0.835, 0.80'));
    // The rear plate shows its own picture.
    const drawn = plateSheet(sign), words = drawn ? keep(new CanvasTexture(drawn)) : null;
    if (words) { words.colorSpace = SRGBColorSpace; words.anisotropy = 8; }
    const tag = keep(new MeshStandardMaterial({ name: 'plate', map: words, color: words ? 0xffffff : 0xb9b8ae, roughness: 0.42 }));
    // The parts below the car: undercoat, exhaust, castings, bolts and rubber.
    const worn = Object.fromEntries(Object.entries(WORN).map(([name, [, roughness, metalness]]) => { const m = keep(new MeshStandardMaterial({ name, vertexColors: true, roughness, metalness })); marked(m, { worn: name }); return [name, gritty(m, name, GRITTY[name as keyof typeof WORN])]; }));
    // The cabin: a fine leather grain on the plastic, soft pile on the carpet, and black leather on the steering wheel.
    const pile = gritty(keep(new MeshStandardMaterial({ name: 'pile', vertexColors: true, roughness: 0.96 })), 'pile', `  float fine = grit( vRest * 520.0 ), tuft = grit( vRest * 190.0 );
  diffuseColor.rgb *= 0.72 + 0.34 * fine + 0.20 * tuft; normal = gritTilt( normal, near * ( 0.0009 * fine + 0.0008 * tuft ) );`);
    // The plastic is satin, with a grain of half a millimetre. The grain fades out before it is finer than the screen's points.
    gritty(cloth, 'plastic', `  float dot_ = length( fwidth( vRest ) ), close = 1.0 - smoothstep( 0.00016, 0.00060, dot_ ), cell = grit( vRest * 2100.0 ), fold = grit( vRest * 900.0 ), skin = smoothstep( 0.25, 0.72, 0.55 * cell + 0.45 * fold ), wide = gritSum( vRest * 6.0 );
  diffuseColor.rgb *= 0.985 + 0.02 * skin * close; roughnessFactor = 0.62 + 0.07 * ( wide - 0.5 ) + 0.06 * ( 0.5 - skin ) * close;
  normal = gritTilt( normal, close * 0.000026 * skin );
${USED}`);
    // The steering wheel wears the leather of the seats at a finer scale. Its picture lies on from three sides, so it has no seam.
    // Hands polish the rim. The valleys between the pebbles stay dark and dull.
    const grip = gritty(keep(new MeshStandardMaterial({ name: 'grip', color: 0x2d2c2c, roughness: 0.5 })), 'grip', wear ? `  vec3 way = abs( normalize( vRestN ) ); way *= way; way *= way; way /= way.x + way.y + way.z;
  vec3 p0 = vRest * 12.5, px = dFdx( p0 ), py = dFdy( p0 );
  float h0 = hideTop( p0, way ), hx = hideTop( p0 + px, way ), hy = hideTop( p0 + py, way );
  float held = smoothstep( 0.146, 0.168, length( vRest - vec3( 0.330, 0.858, - 0.345 ) ) ), rub = gritSum( vRest * 21.0 );
  diffuseColor.rgb *= 0.74 + 0.28 * h0; roughnessFactor = mix( 0.74, mix( 0.47, 0.36, held ), h0 ) + 0.10 * ( rub - 0.5 );
  normal = hideTilt( normal, 0.00010 * ( hx - h0 ), 0.00010 * ( hy - h0 ) );` : '');
    if (wear) {
      const own = grip.onBeforeCompile, key = grip.customProgramCacheKey();
      grip.onBeforeCompile = (s, r) => {
        own.call(grip, s, r); s.uniforms.hideWear = { value: wear };
        s.vertexShader = 'varying vec3 vRestN;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vRestN = normal;\n#include <begin_vertex>');
        s.fragmentShader = s.fragmentShader.replace('varying vec3 vRest;', `varying vec3 vRest, vRestN;
uniform sampler2D hideWear;
/** The height of the leather, from 0 in a valley to 1 on a pebble. */
float hideTop( vec3 p, vec3 way ) { return clamp( ( dot( way, vec3( texture2D( hideWear, p.zy ).r, texture2D( hideWear, p.xz + 0.37 ).r, texture2D( hideWear, p.xy + 0.71 ).r ) ) - 0.66 ) / 0.34, 0.0, 1.0 ); }
/** Tilts the surface by the height's change from one screen point to the next. */
vec3 hideTilt( vec3 n, float hx, float hy ) {
  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), a = cross( py, n ), b = cross( n, px ); float d = dot( px, a );
  return normalize( abs( d ) * n - sign( d ) * ( hx * a + hy * b ) );
}`);
      };
      grip.customProgramCacheKey = () => `${key}|hide`;
    }
    marked(pile, { worn: 'pile' });
    // Hands, shoes and sun leave soft dark patches.
    for (const m of [skin, hide, cloth]) marked(m, { worn: 'used' });
    more.push(metal, lens, haze, prism, beam, rim, dull, ember, hide, cloth, face, lining, skin, tag, ...Object.values(worn), pile, grip);
    /** Gives each corner of a part one colour. */
    const tint = (g: BufferGeometry, c: number, alpha: number | null = null) => {
      const { r, g: green, b } = new Color(pack ? WORN_TAN.get(c) ?? c : c), n = g.attributes.position.count, k = alpha === null ? 3 : 4, a = new Float32Array(k * n);
      for (let i = 0; i < n; i++) a.set(alpha === null ? [r, green, b] : [r, green, b, alpha], k * i);
      g.setAttribute('color', new Float32BufferAttribute(a, k));
    };
    const own = (c: CloseCoat, g: BufferGeometry): Material => {
      if (c === 0xb3ae98) { tint(g, 0xb3ae99); return lining; }
      if (typeof c === 'number' && PILE.has(c)) { tint(g, c); return pile; }
      if (c === 'grip') return grip;
      if (typeof c === 'string' && c in WORN) { tint(g, WORN[c as keyof typeof WORN][0]); return worn[c]; }
      if (typeof c === 'number' && (HIDE.has(c) || CLOTH.has(c))) { tint(g, c); return HIDE.has(c) ? hide : cloth; }
      if (typeof c === 'number') return coat(c, g);
      if (c === 'prism') {
        tint(g, 0xf7f3e8);
        const p = g.attributes.uv, a = g.attributes.color;
        for (let i = 0; i < p.count; i++) { const k = 0.8 * (g.attributes.tone?.getX(i) ?? prismShade(p.getX(i), p.getY(i))); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); }
        return prism;
      }
      if (c === 'glow') {
        tint(g, 0xff6a02);
        const w = g.attributes.tone, a = g.attributes.color;
        if (w) for (let i = 0; i < w.count; i++) a.setXYZ(i, Math.max(0.82, 1.25 * w.getX(i)), a.getY(i) * w.getX(i) * 1.3, a.getZ(i) * w.getX(i));
        return ember;
      }
      // Old plastic: these covers blur what they mirror.
      if (c === 'face') return face;
      if (c === 'plateS' || c === 'plateL') return tag;
      if (c === 'hide') {
        // Each corner brings its shade: dark in a seam and where the back meets the cushion.
        tint(g, 0xb8af92);
        const w = g.attributes.tone, a = g.attributes.color;
        if (w) for (let i = 0; i < w.count; i++) { const k = w.getX(i); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); }
        return skin;
      }
      if (c === 'ruby' || c === 'frost' || c === 'smoke') { tint(g, LENS[c][0], LENS[c][1]); return haze; }
      if (c === 'tail') {
        // The bulbs' bowls show through the ribs as brighter places. The tone stays under 1, so the lamp never gives back more light than it gets.
        tint(g, 0xf01226);
        const p = g.attributes.uv, a = g.attributes.color;
        for (let i = 0; i < p.count; i++) { const k = 0.64 * (g.attributes.tone?.getX(i) ?? tailShade(p.getX(i), p.getY(i))); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); }
        return tail;
      }
      if (c === 'clear') {
        tint(g, LENS.clear[0], 0);
        const p = g.attributes.position, a = g.attributes.color;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), up = Math.min(1, Math.max(0, (y - 0.585) / 0.1)); a.setW(i, LENS.clear[1] - 0.16 - 0.18 * Math.min(1, Math.max(0, (Math.abs(p.getZ(i)) - 0.685) / 0.03)) + 0.17 * up * up + 0.05 * Math.sin(31 * x + 47 * y) * Math.sin(83 * y - 19 * x)); }
        return haze;
      }
      if (c in LENS) { const [hex, alpha] = LENS[c as keyof typeof LENS]; tint(g, hex, alpha); return lens; }
      if (c in WHEEL) {
        const [hex, dusty] = WHEEL[c as keyof typeof WHEEL];
        tint(g, hex);
        const p = g.attributes.position, a = g.attributes.color;
        // Brown brake dust lies in the barrel and in the corners. It is thickest far behind the face.
        if (dusty) for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), deep = Math.min(1, Math.max(0, (0.075 - p.getZ(i)) / 0.05)), spots = 0.5 + 0.5 * Math.sin(211 * x + 97 * y) * Math.sin(173 * y - 131 * x), d = dusty * (0.07 * spots + deep * (0.4 + 0.35 * spots));
          a.setXYZ(i, a.getX(i) * (1 - 0.62 * d), a.getY(i) * (1 - 0.75 * d), a.getZ(i) * (1 - 0.86 * d));
        }
        return c === 'rim' || c === 'cap' ? rim : dull;
      }
      if (c in METALS) { tint(g, METALS[c as keyof typeof METALS]); return metal; }
      return { paint: body, dark: trim, glass, chrome, beam, tail, plate, tyre }[c as 'paint'];
    };
    for (const [c, g] of pack ? nearBody() : compactBody()) {
      // The car carries one of its two rear plates.
      if (c !== (sign === 'long' ? 'plateS' : 'plateL')) K.put(own(c, g), g, K.at(0, 0, 0));
      g.dispose();
    }
    const wheel = pack ? nearWheel() : compactWheel(k.r), steer = (r() - 0.5) * 0.3;
    for (const x of [k.wb / 2, -k.wb / 2]) for (const z of [1, -1]) {
      const W = new Matrix4().compose(new Vector3(x, k.r, z * k.track! / 2), new Quaternion().setFromEuler(new Euler(0, x > 0 ? steer : 0, 0)), new Vector3(1, 1, 1));
      // The left wheels show the same face, turned round.
      const placed = W.clone().multiply(new Matrix4().makeRotationY(z > 0 ? 0 : Math.PI));
      for (const [c, g] of wheel) K.put(own(c, g), g, placed, W);
    }
    wheel.forEach(([, g]) => g.dispose());
    return done(null);
  }

  // The body, a narrower glasshouse, and the roof panel over it.
  const gw = k.W - (k.inset ?? 0.3), wedge = flat ? makeWedge({ ...k, half: k.W / 2, axle: k.wb / 2, sill: k.sill! }) : null;
  const hull = wedge ?? (round || !k.roof ? roundBody(k, far) : null), house = wedge?.glass ?? slab(k.glass, gw, 0.1, 0.03, (far ? 2 : 6) / (k.cover || k.clad || k.f.bands ? 2 : 1), k.bow ? (far ? 2 : 4) : 1);
  /** Draws a part of the glasshouse in towards the roof, and bows its front and rear. */
  const narrow = <G extends BufferGeometry>(g: G): G => {
    const p = g.attributes.position, [, [front], [rear]] = k.glass, foot = k.glass[0][0], back = Math.min(...k.glass.map(q => q[0]));
    if (hull) for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), out = (2 * z / gw) ** 2;
      if (k.bow) p.setX(i, x - k.bow[0] * out * Math.max(0, (x - front) / (foot - front)) + k.bow[1] * out * Math.max(0, (rear - x) / (rear - back)));
      p.setZ(i, z * hull.narrow(p.getY(i)));
    }
    return g;
  };
  if (hull) {
    K.put(body, hull.body.geometry, K.at(0, 0, 0));
    if (hull.roof) K.put(body, hull.roof, K.at(0, 0, 0));
    if (!far || flat) K.box(trim, k.wb - 2 * k.r, 0.03, k.W - 0.3, 0, (k.sill ?? 0.2) + 0.025, 0);
    if (!flat) {
      // A dark sheet closes the body from below, so its shadow has no holes. The tyres hide it.
      const sheet = new PlaneGeometry(k.L - 0.3, k.W - 0.3);
      K.put(trim, sheet, K.at(0, k.nose[0][1] + 0.02, 0, Math.PI / 2));
      sheet.dispose();
    }
    // A dark block over each axle, so no light shows through an arch.
    if (!far && !flat) for (const x of [-1, 1]) K.box(trim, 2 * k.r + 0.16, k.r, k.W - 0.36, x * k.wb / 2, 1.5 * k.r + 0.072, 0);
    const { lining } = hull.body;
    if (lining) { K.put(trim, lining, K.at(0, 0, 0)); lining.dispose(); }
    hull.roof?.dispose();
  } else {
    const shell = new ExtrudeGeometry(bodyShape(k), { depth: k.W - 0.32, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.09, bevelOffset: -0.09, bevelSegments: far ? 2 : 7, curveSegments: far ? 6 : 14 });
    shell.translate(0, 0, -(k.W - 0.32) / 2);
    const lid = slab(k.roof!, gw + 0.04, 0.07, 0.025, far ? 2 : 6);
    K.put(body, shell, K.at(0, 0, 0));
    K.put(body, lid, K.at(0, 0, 0));
    shell.dispose();
    lid.dispose();
  }
  K.put(glass, narrow(house), K.at(0, 0, 0));
  house.dispose();

  if (k.cover) {
    const { shell, glass: panes } = coverOf(k, far);
    K.put(body, shell, K.at(0, 0, 0));
    for (const g of panes) K.put(glass, g, K.at(0, 0, 0));
    [shell, ...panes].forEach(g => g.dispose());
  }

  // Pillars, door seams, handles and mirrors, on both sides.
  const side = gw / 2 - 0.04, skin = (x: number, y: number) => (hull ? hull.body.side(x, y) : k.W / 2) + 0.002, one = K.at(0, 0, 0).clone();
  /** A seam from low to high: a ribbon on the curved side. It ends under the shoulder. */
  const seam = (low: Point, high: Point, z: number) => {
    const rim = hull!.body.rim, step = rim(low[0] - 0.01) - rim(low[0] + 0.01) > 0.2 ? 0.012 : 0;
    // A seam at a step lies just behind it.
    const a = [low[0] - step, low[1]], b = [high[0] - step, Math.min(high[1], rim(high[0] - step) - 0.02)];
    const dx = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dx, dy), g = new PlaneGeometry(long, 0.014, Math.ceil(long / (far ? 0.5 : 0.1)));
    if (z < 0) g.rotateX(Math.PI);
    g.applyMatrix4(K.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 0, 0, Math.atan2(dy, dx)));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, z * (skin(p.getX(i), p.getY(i)) + 0.002));
    K.put(trim, g, one);
    g.dispose();
  };
  /** A strip on the side between two lines of points, this far off the body. */
  const strip = (inner: Line, outer: Line, z: number, off = 0.012, c: Coat = 'dark') => {
    const g = new PlaneGeometry(1, 1, inner.length - 1, 1), p = g.attributes.position;
    [...outer, ...inner].forEach(([x, y], i) => p.setXYZ(i, x, y, z * (skin(x, y) + off)));
    // The plane faces +z when its first line runs left to right on top.
    if ((inner[0][0] > inner[inner.length - 1][0]) === z > 0) { const at = g.index!; for (let i = 0; i < at.count; i += 3) { const a = at.getX(i); at.setX(i, at.getX(i + 1)); at.setX(i + 1, a); } }
    g.computeVertexNormals();
    K.put(coat(c, g), g, one);
    g.dispose();
  };
  /** A pillar from a to b that leans with the glass. It ends under the curved roof. */
  const pillar = (mat: Material, line: Line, h: number, z: number, wide?: Point) => {
    const [low, high] = line.slice(0, 2).sort((p, q) => p[1] - q[1]), cut = Math.min(1, (k.H - 0.085 - low[1]) / (high[1] - low[1]));
    const a = low, b = [low[0] + (high[0] - low[0]) * cut, low[1] + (high[1] - low[1]) * cut];
    const dx = b[0] - a[0], dy = b[1] - a[1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
    const g = wide ? new BoxGeometry(1, dy, 0.09).translate(0, y, z * side) : new BoxGeometry(Math.hypot(dx, dy), h, 0.09).applyMatrix4(K.at(x, y, z * side, 0, 0, Math.atan2(dy, dx)));
    if (wide) for (let i = 0, p = g.attributes.position; i < p.count; i++) p.setX(i, p.getY(i) < y ? a[0] + p.getX(i) * wide[0] : b[0] + p.getX(i) * (wide[1] ?? wide[0]));
    narrow(g);
    K.put(mat, g, one);
    g.dispose();
  };
  for (const z of [-1, 1]) {
    for (const p of k.pillars) if (hull) pillar(body, p, 0.06, z, p[2]); else K.beam(body, p[0], p[1], 0.075, 0.09, z * side);
    for (const p of k.posts) if (hull) pillar(trim, p, p[2]?.[0] ?? 0.08, z); else K.beam(trim, p[0], p[1], 0.08, 0.09, z * side);
    for (const [a, b] of k.seams) if (hull) seam(a, b, z); else K.beam(trim, a, b, 0.014, 0.004, z * skin(a[0], a[1]));
    if (k.clad) {
      const w = k.clad, sill = k.sill ?? 0.2, r = k.r + 0.066, n = far ? 6 : 10;
      const round = (x: number, r: number): Line => Array.from({ length: n + 1 }, (_, i) => [x - r * Math.cos(i / n * Math.PI), k.r + r * Math.sin(i / n * Math.PI)]);
      for (const x of [k.wb / 2, -k.wb / 2]) strip(round(x, r), round(x, r + w), z);
      const a = -k.wb / 2 + r, b = k.wb / 2 - r;
      strip([[a, sill + 0.005], [0, sill + 0.005], [b, sill + 0.005]], [[a, sill + w], [0, sill + w], [b, sill + w]], z);
    }
    for (const [c, a, b, y0, y1] of k.f.wraps ?? []) {
      const n = far ? 1 : Math.min(a - b > 1 ? 4 : 7, Math.ceil((a - b) / 0.05)), line = (y: number): Line => Array.from({ length: n + 1 }, (_, i) => [b + (a - b) * i / n, y]);
      strip(line(y0), line(y1), z, a - b > 1 ? 0.008 : 0.016, c);
    }
    for (const [x, y] of k.handles) if (k.flush) strip([[x - 0.1, y - 0.011], [x + 0.1, y - 0.011]], [[x - 0.1, y + 0.011], [x + 0.1, y + 0.011]], z, 0.003); else K.box(k.neat ? body : trim, 0.18, 0.035, 0.02, x, y, z * (skin(x, y) + 0.01));
    const [mx, my, ml, mh, md] = k.mirror;
    // The body's round edge sits in; the mirror foot starts inside.
    if (k.neat) {
      // A round shell, cut flat where its glass looks back.
      const g = new SphereGeometry(0.5, far ? 5 : 10, far ? 3 : 6), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, Math.max(-0.12, p.getX(i)));
      g.computeVertexNormals();
      K.put(body, g, K.at(mx, my, z * (k.W / 2 - 0.08 + md / 2), 0, 0, 0, ml * 1.4, mh * 1.15, md * 1.15));
      g.dispose();
    } else K.box(body, ml, mh, md, mx, my, z * (k.W / 2 - 0.08 + md / 2));
    K.box(trim, 0.06, 0.05, 0.12, mx + 0.02, my - 0.05, z * (k.W / 2 - 0.1));
  }

  if (k.flap && !far) {
    const [a, b, y0, y1] = k.flap, w = 0.008, at = (x: number, y: number): Point => [x, y];
    for (const [x0, x1, l, h] of [[a, b, y0, y0 + w], [a, b, y1 - w, y1], [a, a - w, y0, y1], [b + w, b, y0, y1]]) strip([at(x1, l), at(x0, l)], [at(x1, h), at(x0, h)], -1, 0.004);
  }
  if (k.creases && hull && !far) for (const [xa, za, xb, zb] of k.creases) for (const s of [-1, 1]) {
    const g = new PlaneGeometry(1, 1, 7, 1), p = g.attributes.position, n = 8;
    for (let i = 0; i < p.count; i++) {
      const t = (i % n) / (n - 1), x = xa + (xb - xa) * t, z = za + (zb - za) * t + (i < n ? -0.004 : 0.004);
      p.setXYZ(i, x, topAt(hull.body.geometry, x, z) + 0.004, s * z);
    }
    // The plane faces up on one side only, so the other side turns its faces.
    if (s > 0 !== xb > xa) { const at = g.index!; for (let i = 0; i < at.count; i += 3) { const a = at.getX(i); at.setX(i, at.getX(i + 1)); at.setX(i + 1, a); } }
    g.computeVertexNormals();
    K.put(trim, g, one);
    g.dispose();
  }

  hull?.body.geometry.dispose();

  // The front and the back: lamps, grille, bumpers, blank plates.
  const { head, tail: tl, grille, bumpF, bumpR, plateF, plateR } = k.f;
  // A far part has few cuts, so it stands further out to clear the body.
  const out = far && hull && !flat ? 0.03 : 0;
  /** A box across an end, in n parts that follow the hull. Returns how far it reaches to the side. */
  const across = (mat: Material, [x, y, sx, sy]: Point, sz: number, z: number, n: number): number => {
    if (!hull) { K.box(mat, sx, sy, sz, x, y, z); return Math.abs(z) + sz / 2; }
    const g = hull.body.wrap(new BoxGeometry(sx, sy, sz, 1, 1, far ? Math.round(n / 3) : n).translate(x + Math.sign(x) * out, y, z), x > 0);
    K.put(mat, g, one);
    const p = g.attributes.position;
    let reach = 0;
    for (let i = 0; i < p.count; i++) reach = Math.max(reach, Math.abs(p.getZ(i)));
    g.dispose();
    return reach;
  };
  // How far the head lamps and the tail lamps reach to the side. 0: the body has none of its own.
  let headEnd = 0, tailEnd = 0;
  /** The indicator's place in a lamp. A wide lamp gives its outer end. A tall lamp gives its foot. */
  const blinks = (f: number[], end: number) => !end ? new Vector2(1e3, -1e3) : f[3] > f[4] ? new Vector2(1e3, f[1] - 0.15 * f[3]) : new Vector2(end - Math.min(0.14, Math.max(0.06, 0.35 * f[4])), -1e3);
  if (k.f.bands) for (const [c, end, low, high, from, to, off] of k.f.bands) {
    // A far car loses the thin lines.
    if (far && high - low < 0.02) continue;
    const g = (hull as ReturnType<typeof roundBody>).body.band(end > 0, low, high, from, to, off);
    K.put(coat(c, g), g, one);
    g.dispose();
  } else {
    for (const z of [-1, 1]) {
      headEnd = across(chrome, head, head[4], z * (k.W / 2 - 0.1 - head[4] / 2), 4);
      tailEnd = across(tail, tl, tl[4], z * (k.W / 2 - 0.08 - tl[4] / 2), 4);
    }
    if (grille) across(trim, grille, grille[4], 0, 4);
    across(trim, bumpF, k.W - 0.08, 0, 12);
    across(trim, bumpR, k.W - 0.08, 0, 12);
  }
  const [ph, pw] = k.f.plate ?? [0.11, 0.52];
  K.box(plate, 0.02, ph, pw, plateF[0] + out, plateF[1], 0);
  K.box(plate, 0.02, ph, pw, plateR[0] - out, plateR[1], 0);

  if (k.gate && !far) {
    const [y0, y1, z] = k.gate, x = k.f.tail[0] - 0.012;
    for (const s of [-1, 1]) across(trim, [x, (y0 + y1) / 2, 0.02, y1 - y0], 0.014, s * z, 1);
    across(trim, [x, y1 - 0.1, 0.03, 0.05], 0.24, 0, 2);
  }

  // The driver's head fills the window and stands out of it.
  let face: Material | null = null;
  if (k.driver) {
    const [x, y, z, turn] = k.driver, head = makeClown(far);
    face = keep(new MeshStandardMaterial({ vertexColors: true, roughness: 0.625 }));
    K.put(face, head, K.at(x, y, z, 0, turn));
    head.dispose();
  }

  // Wheels: a tyre, a dark well, a dished rim with five spokes.
  // A parked car rests with its front wheels a little turned.
  const steer = (r() - 0.5) * 0.3, part = far ? 0.5 : 1, tg = tyreGeo(k.r, far, k.neat ? 22 : 28), well = new CylinderGeometry(k.r + 0.05, k.r + 0.05, k.W - 0.36, 20 * part);
  const disc = new CylinderGeometry(k.r * 0.64, k.r * 0.64, 0.03, (k.neat ? 16 : 24) * part), hub = new CylinderGeometry(0.05, 0.05, 0.05, k.neat ? 6 : 10 * part);
  const spoke = new BoxGeometry(k.r * 0.5, k.spoke ?? 0.05, 0.025);
  const ring = k.spoke && !far ? new RingGeometry(k.r * 0.55, k.r * 0.68, 16) : null;
  for (const x of [-k.wb / 2, k.wb / 2]) {
    K.put(trim, well, K.at(x, k.r, 0, Math.PI / 2));
    for (const z of [-1, 1]) {
      const wz = z * (k.track ? k.track / 2 : k.W / 2 - 0.05 - 0.11), turn = x > 0 ? steer : 0;
      const W = new Matrix4().compose(new Vector3(x, k.r, wz), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(1, 1, k.track ? 0.9 : 1));
      const local = (m: Matrix4) => new Matrix4().multiplyMatrices(W, m);
      K.put(tyre, tg, W, W);
      K.put(trim, disc, local(K.at(0, 0, z * 0.07, Math.PI / 2)), W);
      if (!(far && k.neat)) K.put(k.spoke ? coat(SILVER, hub) : chrome, hub, local(K.at(0, 0, z * 0.1, Math.PI / 2)), W);
      if (ring) K.put(coat(SILVER, ring), ring, local(K.at(0, 0, z * 0.1, 0, z > 0 ? 0 : Math.PI)), W);
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 + seed;
        K.put(k.spoke ? coat(SILVER, spoke) : chrome, spoke, local(K.at(Math.cos(a) * k.r * 0.32, Math.sin(a) * k.r * 0.32, z * 0.09, 0, 0, a)), W);
      }
    }
  }
  [tg, well, disc, hub, spoke].forEach(g => g.dispose());
  ring?.dispose();
  return done(face);

  /** Joins the parts, and gives the materials their shaders. */
  function done(face: Material | null): Car {
    K.build(group, keep);
    if (rig) {
      [body, glass, trim, tyre, chrome, tail, plate].forEach(rigged);
      if (lamps && !(k.close && !far)) { lit(chrome, 'head', lamps, blinks(head, headEnd)); lit(tail, 'tail', lamps, blinks(tl, tailEnd)); }
      // rig-tsl.ts lights the lamps on WebGPU from these marks.
      if (!(k.close && !far)) for (const [m, lamp, part] of [[chrome, 'head', blinks(head, headEnd)], [tail, 'tail', blinks(tl, tailEnd)]] as const) {
        m.userData.lamp = lamp;
        const hub = (group.children as Mesh[]).find(o => o.material === m)?.geometry.attributes.hub;
        // The hub of a body point is 0, so its x and z are free.
        // On a lamp they hold the indicator's place.
        if (hub) for (let i = 0; i < hub.count; i++) if (!hub.getY(i)) hub.setXYZ(i, part.x, 0, part.y);
      }
      if (face) rigged(face);
      if (bits) rigged(bits);
      more.forEach(rigged);
      // The shadow follows the same shape.
      const depth = keep(rigged(new MeshDepthMaterial({ depthPacking: RGBADepthPacking })));
      for (const o of group.children) o.customDepthMaterial = depth;
    }

    // The contact patch: one transparent quad, flat on the road.
    const pad = new Mesh(keep(new PlaneGeometry(k.L + 0.5, k.W + 0.5)), keep(new MeshBasicMaterial({ map: contactTexture(keep), transparent: true, depthWrite: false, color: 0x000000 })));
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.012;
    pad.renderOrder = -1;
    group.add(pad);
    if (!flat) finished(body, finish);
    // The close-up car's lamp materials, each with its part in CLOSE_LAMPS.
    const shone = k.close && !far ? [[more[4], 'mirror'], [bits, 'signal'], [tail, 'back'], [more[3], 'white'], [more[2], 'cover'], [more[1], 'amber'], [more[7], 'amber']] as const : [];
    // rig-tsl.ts lights them on WebGPU from these marks.
    for (const [m, part] of shone) if (m) m.userData.lamp = part;
    if (k.close && !far && lamps) {
      const turns = signals ?? { value: new Vector2() }, back = reverse ?? { value: 0 };
      for (const [m, part] of shone) if (m) shine(m as MeshStandardMaterial, part, lamps, turns, back, rig);
      const { geometry, material } = halos(lamps, turns, back, rig), halo = new Mesh(keep(geometry), keep(material));
      if (rig) {
        for (const name of ['hub', 'axle']) geometry.setAttribute(name, new Float32BufferAttribute(new Float32Array(3 * geometry.attributes.position.count), 3));
        const face2 = material.onBeforeCompile;
        rigged(material);
        const move = material.onBeforeCompile;
        material.onBeforeCompile = (s, r2) => { move.call(material, s, r2); face2.call(material, s, r2); };
        material.customProgramCacheKey = () => 'car-halo-rig';
      }
      halo.renderOrder = 3;
      group.add(halo);
    }
    if (k.close && !far) { ribbed(tail); ribbed(more[3]); ribbed(more[7]); treaded(tyre); glass.roughness = 0.1; clear(glass, 0.3, 0x14201d, 2.2); clear(more[1], 1, 0xffffff); clear(more[2], 1, 0xffffff); passes(tail, false); passes(more[3], false); passes(more[2], true); for (const m of [body, glass, tyre, more[1], more[2], more[5]]) dirty(m); for (const m of [trim, chrome, more[0], more[6], more[13]]) dirty(m, true); if (bits) dirty(bits as MeshStandardMaterial, true); }
    return { group, length: k.L, width: k.W, height: k.H, body, wb: k.wb, track: k.track ?? k.W - 0.32 };
  }
}

/** The inside of a car, as its driver sees it: the dash, the wheel, the roof lining and the doors. eye: the driver's eye.
 * The painted body shows only from outside, so a camera at eye looks out through it. Colours are vertex colours. */
export function makeCabin({ kind = 'sedan', round = false }: { kind?: string; round?: boolean } = {}): { eye: Vector3; geometry: BufferGeometry } {
  const own = KINDS[kind];
  if (!own) throw new RangeError(`makeCabin: no kind "${kind}"`);
  const k: Kind = round ? { ...own, ...own.curve } : own, [[bx, by], [tx, ty]] = k.glass, half = k.W / 2 - 0.2, back = -k.wb / 2 + 0.2;
  // The driver sits on the left, behind the top of the windscreen.
  const eye = new Vector3(tx - 0.16, k.H - 0.3, -0.36), list: BufferGeometry[] = [];
  const add = (g: BufferGeometry, tone: number) => {
    const p = g.index ? g.toNonIndexed() : g, c = new Color(tone), n = p.attributes.position.count, a = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], 3 * i);
    p.deleteAttribute('uv');
    p.setAttribute('color', new Float32BufferAttribute(a, 3));
    list.push(p);
  };
  // The painted deck runs under the cabin, so all of it stands a little higher.
  const DARK = 0x17191b, SOFT = 0x2b2e31, PALE = 0x6d6c67, dash = Math.max(eye.x + 0.62, bx - 0.75), lap = Math.max(...k.top.filter(([x, y]) => x < bx && x > back && y < eye.y - 0.2).map(p => p[1]), by) + 0.06, top = lap + 0.03;
  // The dash slopes from the windscreen down to the driver. A hood stands over the dials.
  const side = new Shape([[bx - 0.06, top], [dash + 0.05, top + 0.015], [dash - 0.03, top - 0.03], [dash - 0.02, top - 0.2], [dash + 0.12, top - 0.45], [bx - 0.06, top - 0.45]].map(([x, y]) => new Vector2(x, y)));
  add(new ExtrudeGeometry(side, { depth: 2 * half, bevelEnabled: false }).translate(0, 0, -half), DARK);
  add(new BoxGeometry(0.2, 0.055, 0.36).translate(dash + 0.06, top + 0.035, eye.z), SOFT);
  add(new BoxGeometry(dash - back, 0.01, 2 * half).translate((dash + back) / 2, lap, 0), DARK);
  // The wheel leans to the driver.
  const place = new Matrix4().makeRotationZ(0.42).setPosition(eye.x + 0.46, Math.max(eye.y - 0.3, lap + 0.04), eye.z);
  const wheel = [new TorusGeometry(0.18, 0.014, 8, 36), new BoxGeometry(0.34, 0.028, 0.016), new BoxGeometry(0.028, 0.18, 0.016).translate(0, -0.09, 0), new CylinderGeometry(0.052, 0.052, 0.034, 18).rotateX(Math.PI / 2)];
  for (const g of wheel) add(g.rotateY(Math.PI / 2).applyMatrix4(place), DARK);
  // The roof lining and the doors face in.
  const lining = (g: PlaneGeometry) => add(g, PALE);
  lining(new PlaneGeometry(tx - back, 2 * half - 0.12).rotateX(Math.PI / 2).translate((tx + back) / 2, Math.min(ty, k.H - 0.1) - 0.02, 0));
  for (const s of [-1, 1]) {
    // The top of each door, under its window.
    add(new BoxGeometry(bx - back, 0.05, 0.1).translate((bx + back) / 2, lap + 0.02, s * half), SOFT);
  }
  const geometry = mergeGeometries(list);
  list.forEach(g => g.dispose());
  return { eye, geometry };
}
