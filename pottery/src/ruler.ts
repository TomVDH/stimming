// The ruler beside the wheel, and the pencil mark at the best height.
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { scene } from './world.ts';
import { TOY } from './setup.ts';
import { LUMP } from './clay.ts';
import { PAN } from './studio.ts';

// One scene unit is 30 cm, so the fresh lump stands about 10 cm.
export const CM = 1 / 30;
// The ruler: place on the pan rim, length in cm, face width.
export const RULER = { x: PAN.inner + 0.05, z: 0, cm: 60, w: 0.12 };

const BEST_KEY = `stimming.${TOY}.best`;
// The best height in scene units; storage is optional.
export let best = (() => { try { return Math.max(0, +(localStorage.getItem(BEST_KEY) ?? '') || 0); } catch { return 0; } })();
let savedAt = 0, unsaved = false;

const W = 128, H = 2048, cv = document.createElement('canvas');
function paintFace() {
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#d8b98c';
  g.fillRect(0, 0, W, H);
  // Faint grain runs along the ruler.
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(120,80,40,${0.03 + 0.04 * Math.random()})`;
    g.fillRect(Math.random() * W, 0, 1 + Math.random() * 2, H);
  }
  g.fillStyle = '#2b2219';
  g.font = '700 26px B612, system-ui, sans-serif';
  g.textBaseline = 'middle';
  const per = H / RULER.cm;
  for (let c = 0; c <= RULER.cm; c++) {
    // Zero sits at the bottom of the texture, level with the wheel head.
    const y = H - c * per;
    const long = c % 10 === 0 ? 56 : c % 5 === 0 ? 38 : 22;
    g.fillRect(0, y - 1.5, long, 3);
    if (c % 10 === 0 && c > 0) g.fillText(String(c), 64, y + 2);
  }
}
paintFace();
const face = new CanvasTexture(cv);
face.colorSpace = SRGBColorSpace;
face.anisotropy = 4;
// The font can arrive after the first paint; boot draws again when this resolves.
export const faceReady = document.fonts.load('700 26px B612').then(() => { paintFace(); face.needsUpdate = true; }, () => {});

const len = RULER.cm * CM;
export const ruler = new Group();
const wood = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
const plain = new MeshStandardMaterial({ color: 0xc9a777, roughness: 0.85, metalness: 0 });
// Box faces: +x, -x, +y, -y, +z (front, marked), -z.
const stick = new Mesh(new BoxGeometry(RULER.w, len, 0.02), [plain, plain, plain, plain, wood, plain]);
wood.map = face;
stick.position.y = len / 2;
ruler.add(stick);
// A steel clamp holds it on the splash pan's rim.
const steel = new MeshStandardMaterial({ color: 0x6a6e74, roughness: 0.4, metalness: 0.75 });
const clamp = new Mesh(new BoxGeometry(RULER.w * 1.5, 0.12, 0.16), steel);
clamp.position.y = PAN.rim - 0.03;
ruler.add(clamp);
const screw = new Mesh(new BoxGeometry(0.03, 0.03, 0.05), steel);
screw.position.set(0, PAN.rim - 0.03, -0.1);
ruler.add(screw);
// The pencil mark: a graphite stroke across the face, a hair proud of it.
const mark = new Mesh(new BoxGeometry(RULER.w * 1.08, 0.009, 0.004), new MeshStandardMaterial({ color: 0x24262b, roughness: 0.35, metalness: 0.4 }));
mark.position.z = 0.012;
ruler.add(mark);
for (const m of [stick, clamp, screw]) { m.castShadow = true; m.receiveShadow = true; }
scene.add(ruler);

export function placeRuler() {
  ruler.position.set(RULER.x, 0, RULER.z);
  // The face turns toward the front of the wheel, where the camera stands.
  ruler.rotation.y = Math.atan2(-RULER.x, 3.6 - RULER.z);
}

function showBest() {
  mark.visible = best > 0;
  mark.position.y = Math.min(len, best);
}

// A standing pot taller than the best moves the mark up.
// A height near the fresh lump's is no mark.
export function noteHeight(h: number, now: number) {
  if (h <= best + 1e-4 || h < LUMP.h * 1.15) return;
  best = h;
  unsaved = true;
  showBest();
  if (now - savedAt > 500) saveBest(now);
}
export function saveBest(now = performance.now()) {
  if (!unsaved) return;
  unsaved = false;
  savedAt = now;
  try { localStorage.setItem(BEST_KEY, best.toFixed(4)); } catch { /* storage is optional */ }
}

placeRuler();
showBest();
addEventListener('pagehide', () => saveBest());
