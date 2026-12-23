// Values that more than one module reads or writes.
import * as THREE from 'three';
import { type BreadSpec, type Crumbs, type Sparks } from './types.ts';
import { makeTray } from './tray.ts';
import { buildMachine } from './machine.ts';
import { type Loaf, type LoafKind } from './loaf.ts';
import { type FinishFn } from './finishes.ts';
import { makeFilm } from './film.ts';
import { makeBag } from './bag.ts';
export const vars = {
  epoch: 0,
  // The review (?review) keeps one bread; a pick on the bar changes it.
  reviewBread: '' as LoafKind | '',
  breadAt: undefined as unknown as number,
  BREAD: undefined as unknown as BreadSpec,
  lastFinish: '',
  // Auto draws three of the later shots for each loaf, so no two cuts look the same.
  leverSet: ['macro', 'push', 'side'] as string[],
  renderer: null as unknown as THREE.WebGLRenderer,
  scene: null as unknown as THREE.Scene,
  camera: null as unknown as THREE.PerspectiveCamera,
  machine: null as unknown as ReturnType<typeof buildMachine>,
  loaf: null as unknown as Loaf,
  loaves: null as unknown as Record<LoafKind, Loaf>,
  sparks: null as unknown as Sparks,
  heatLamp: null as unknown as THREE.PointLight,
  bankA: null as unknown as THREE.Group,
  bankB: null as unknown as THREE.Group,
  pusher: null as unknown as THREE.Group,
  lever: null as unknown as THREE.Group,
  knobHit: null as unknown as THREE.Mesh,
  hat: null as unknown as THREE.Group,
  wandMesh: null as unknown as THREE.Group,
  graveSet: null as unknown as THREE.Group,
  claw: null as unknown as THREE.Group,
  bitSet: null as unknown as THREE.Group,
  ufo: null as unknown as THREE.Group,
  beamMesh: null as unknown as THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>,
  weed: null as unknown as THREE.Group,
  streakMap: null as unknown as THREE.CanvasTexture,
  starMap: null as unknown as THREE.CanvasTexture,
  tray: null as unknown as ReturnType<typeof makeTray>,
  cardEl: null as unknown as HTMLDivElement,
  backdrop: null as unknown as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>,
  counter: null as unknown as THREE.Mesh,
  bag: null as unknown as THREE.Group,
  bagKit: null as unknown as ReturnType<typeof makeBag>,
  clip: null as unknown as THREE.Mesh,
  crumbs: null as unknown as Crumbs,
  fxCanvas: null as unknown as HTMLCanvasElement,
  fxCtx: null as unknown as CanvasRenderingContext2D,
  film: null as unknown as ReturnType<typeof makeFilm>,
  lastArrival: -1 as number,
  puffTint: null as THREE.Color | null,
  puffBig: 1,
  hookSet: null as unknown as THREE.Group,
  scanMesh: null as unknown as THREE.Mesh,
  UFO_TILT: 0,
  brickMesh: null as unknown as THREE.Mesh,
  flatMap: null as unknown as THREE.DataTexture,
  coinMesh: null as unknown as THREE.Mesh,
  planetMesh: null as unknown as THREE.Mesh,
  boardMesh: null as unknown as THREE.Mesh,
  voidOn: false,
  fieldMesh: null as unknown as THREE.Mesh,
  keyLight: null as unknown as THREE.DirectionalLight,
  hemiLight: null as unknown as THREE.HemisphereLight,
  ufoGlow: null as unknown as THREE.PointLight,
  W: 1,
  H: 1,
  // Time since the last film picture; over 1 / FPS, the next one shows.
  filmClock: 0,
  FIN: null as Record<string, FinishFn> | null,
  /* ---------- screen effects ---------- */
  // Speed lines hold for a few frames, as drawn animation does.
  fxDirty: false,
  // The tray: a tap slides the drawer out or in. Each opening throws crumbs over its front.
  trayEpoch: 0,
  // A small line on the stage, in dev and review mode only: the cut on stage.
  devTagEl: null as HTMLDivElement | null,
  // The newest review play. An older play leaves the picks to it.
  reviewToken: 0,
  knocks: [] as number[],
  raf: 0,
  last: 0,
  // ?qa: run(sec) steps the toy by hand, for a pane that throttles frames.
  runClock: 0,
};
