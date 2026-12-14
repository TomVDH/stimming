// Load order: station/people runs first.
import './people.ts';
import * as THREE from 'three';
import { OUTU } from '../world/land.ts';
import { SIGNS, pstrip } from './platform.ts';

// The name sign: the blue panel with a white rule and the name.
const signC = Object.assign(document.createElement('canvas'), { width: 1024, height: 178 });
const tSign = new THREE.CanvasTexture(signC);
tSign.colorSpace = THREE.SRGBColorSpace;
tSign.anisotropy = 8;
OUTU.tSign.value = tSign;
let signName = '';
export function drawSign(name: string) {
  if (name === signName) return;
  signName = name;
  const c = signC.getContext('2d')!;
  // A slim dark frame, then flat muted navy enamel.
  c.fillStyle = '#1c1f33';
  c.fillRect(0, 0, 1024, 178);
  c.fillStyle = '#2c3360';
  c.fillRect(6, 6, 1012, 166);
  c.strokeStyle = '#d8dade';
  c.lineWidth = 4;
  c.strokeRect(20, 20, 984, 138);
  c.fillStyle = '#e4e5e8';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let fs = 92;
  do c.font = `700 ${fs}px B612, sans-serif`; while (c.measureText(name).width > 900 && (fs -= 4) > 40);
  c.fillText(name, 512, 94);
  tSign.needsUpdate = true;
}
document.fonts?.ready.then(() => { const n = signName; signName = ''; if (n) drawSign(n); });
// Under the canopy the signs hang on rods; on the open ends they stand on posts.
const SIGNX = Array.from({ length: SIGNS }, (_, i) => (i - (SIGNS - 1) / 2) * 45);
export const signs = pstrip(new THREE.PlaneGeometry(1, 3.25).translate(0, -0.275, -6.1), 2.6, SIGNX, 3, false, /* glsl */`
void main() {
  // Eight taps across the smear blur the sign along the track.
  vec3 c = vec3(0.0);
  float a = 0.0;
  float y = vW.y;
  // A short platform carries fewer signs.
  if (abs(vW.x - vL.x - uStn.x) > uPlat.y - 8.0) discard;
  // Under a hall roof or under ground the signs stand on posts.
  bool hang = uHall < 0.5 && uUnder < 0.5 && abs(vW.x - uStn.x) < uPlat.x - 6.0;
  for (int i = 0; i < 8; i++) {
    float x = vL.x + ((float(i) + 0.5) / 8.0 - 0.5) * uSmear;
    // The panel spans 0.46 m round eye height.
    if (abs(x) < 1.3 && y > -0.05 && y < 0.41) { c += texture2D(tSign, vec2(x / 2.6 + 0.5, (y + 0.05) / 0.46)).rgb; a += 1.0; }
    else if (abs(abs(x) - 0.95) < 0.025 && (hang ? (y > 0.41 && y < 1.32) : y < -0.05)) { c += vec3(0.05); a += 1.0; }
  }
  if (a < 0.5) discard;
  c /= a;
  // Matte enamel: lit like the platform, no light of its own.
  gl_FragColor = vec4(litBy(vW, vec3(0.0, 0.0, 1.0), c) * (0.8 + 0.6 * uHall), a / 8.0);
}`);
