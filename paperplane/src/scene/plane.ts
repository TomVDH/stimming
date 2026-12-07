// The paper plane: one folded sheet shape for each fold, and its pose.
import {
  BufferGeometry, DoubleSide, EdgesGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh,
  MeshStandardMaterial,
} from 'three';
import { HAND } from '../glide.ts';
import type { FoldId } from '../glide.ts';
import { state } from '../state.ts';
import { paper as sheet } from './textures.ts';
import { scene } from './world.ts';

const map = sheet();
// A little own light keeps the white paper clear against the dark.
const paper = new MeshStandardMaterial({ map, roughness: 0.88, side: DoubleSide, flatShading: true, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.2 });
// Pencil-thin lines mark the creases and the cut edges.
const crease = new LineBasicMaterial({ color: 0x77716a, transparent: true, opacity: 0.55 });

// Nose and tail along x, half span, wing tip chord, keel depth, in metres.
const SHAPE: Record<FoldId, { nose: number, tail: number, span: number, chord: number, keel: number }> = {
  dart: { nose: 0.65, tail: -0.5, span: 0.32, chord: 0.04, keel: 0.17 },
  glider: { nose: 0.42, tail: -0.4, span: 0.62, chord: 0.28, keel: 0.15 },
  looper: { nose: 0.38, tail: -0.34, span: 0.46, chord: 0.14, keel: 0.13 },
};

function fold(id: FoldId) {
  const { nose, tail, span, chord, keel } = SHAPE[id];
  const N = [nose, 0, 0], T = [tail, 0, 0], K = [tail + 0.03, -keel, 0];
  const faces: number[][] = [];
  for (const s of [-1, 1]) {
    // The tips sit a little high, for the dihedral.
    const rear = [tail, 0.09, s * span], front = [tail + chord, 0.09, s * span];
    const root = [tail, 0, s * 0.035];
    faces.push(N, front, rear, N, rear, root, N, root, K);
  }
  faces.push(N, T, K);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(faces.flat(), 3));
  // The ruled lines run across the sheet.
  g.setAttribute('uv', new Float32BufferAttribute(faces.flatMap(([x, y, z]) => [z * 0.8 + 0.5, x * 0.8 + y + 0.5]), 2));
  g.computeVertexNormals();
  const m = new Mesh(g, paper);
  m.castShadow = true;
  m.add(new LineSegments(new EdgesGeometry(g, 1), crease));
  return m;
}

const plane = new Group();
// Heading first, then climb, then bank.
plane.rotation.order = 'YZX';
const meshes = { dart: fold('dart'), glider: fold('glider'), looper: fold('looper') };
plane.add(...Object.values(meshes));
// Larger than life, so it reads across the atrium.
plane.scale.setScalar(1.35);
scene.add(plane);

const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));
// How far a full drag pulls the hand, in metres.
const PULL = 0.9;

export function posePlane() {
  const p = state.flight;
  const id = p?.fold.id ?? state.fold;
  for (const [k, m] of Object.entries(meshes)) m.visible = k === id;
  if (p) {
    const down = p.phase === 'slide' || p.phase === 'rest';
    // On the floor the keel folds over, so the plane leans.
    plane.position.set(p.x, p.y + (down ? 0.13 : 0), p.z);
    plane.rotation.set(down ? 0.55 : clamp(-p.turn * 1.6, 0.6), p.psi, p.gamma);
    return;
  }
  // In the hand, the plane follows the drag and points back along it.
  let dx = 0, up = 0;
  const d = state.drag;
  if (d) {
    const a = d[0], b = d[d.length - 1];
    dx = clamp((b.x - a.x) / 220, 1);
    up = clamp((a.y - b.y) / 220, 1);
  }
  plane.position.set(HAND.x + dx * PULL, HAND.y + up * PULL, HAND.z);
  // A pull down and back raises the nose.
  const pull = Math.hypot(dx, up);
  const climb = dx < 0 ? clamp(Math.atan2(-up, -dx), 1.2) * Math.min(1, pull * 2) : 0;
  plane.rotation.set(0, 0, climb);
}
