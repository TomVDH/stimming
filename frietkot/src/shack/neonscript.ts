// The sign's two hands: tube capitals over a plain, readable script.
import { neonLin } from '../world/light.ts';
import { type Vec3 } from '../values.ts';
import { game } from '../state.ts';
import { SIGN, signCanvas, signLamps, signMat, signTex, U } from '../main.ts';
export const CAPS: [string, number] = ['Tilt Neon', 150], SCRIPT: [string, number] = ['Courgette', 150];
export function fitText(g: CanvasRenderingContext2D, text: string, family: string, px: number, maxW: number) {
  g.font = `${px}px "${family}"`;
  const w = g.measureText(text).width;
  if (w > maxW) g.font = `${Math.floor(px * maxW / w)}px "${family}"`;
}

export function setSign(k: string) {
  game.signKey = ['neon', 'board', 'box'].includes(k) ? k : 'neon';
  signMat.uniforms.uStyle.value = ({ neon: 0, board: 1, box: 2 } as Record<string, number>)[game.signKey];
  signLamps.visible = game.signKey === 'board';
  drawSign();
  // The wet square reflects the sign in its own colour.
  if (game.signKey === 'neon') U.uRefSign.value.copy(neonLin).multiplyScalar(1.3);
  else U.uRefSign.value.set(...(game.signKey === 'board' ? [0.5, 0.4, 0.28] : [1.0, 0.9, 0.75]) as Vec3);
}
export function drawSign() {
  const g = signCanvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, signCanvas.width, signCanvas.height);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const [cf, cp] = CAPS, [sf, sp] = SCRIPT;
  // Panels are sign-written: heavy painted capitals instead of thin tube.
  const panel = typeof game.signKey !== 'undefined' && game.signKey !== 'neon';
  fitText(g, SIGN.top, cf, cp, 1500);
  if (panel) { g.font = '800 170px "B612"'; }
  g.fillText(SIGN.top, 1024, 105);
  fitText(g, SIGN.name, sf, sp, 1900);
  g.fillText(SIGN.name, 1024, 262);
  signTex.needsUpdate = true;
}
export function loadSign() {
  return Promise.all([document.fonts.load(`${SCRIPT[1]}px "${SCRIPT[0]}"`), document.fonts.load(`${CAPS[1]}px "${CAPS[0]}"`), document.fonts.load('800 170px "B612"')]).catch(() => {}).then(() => drawSign());
}
