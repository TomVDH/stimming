// Beer pour: bakes the tray's flipbooks from the toy itself (Tom, 2026-11-29).
// A dev tool, not loaded by the page. Run it in the browser pane on `legacy.html?rec`:
//   const B = await import('./bake.js'); await B.pour('duvel'); B.sheet();
// The sheet shows the full glass through one turn, 6 frames by 4, at 130 px.
// A screenshot of the sheet is the source; magick cuts it into `previews/<id>.webp`.

const sleep = ms => new Promise(r => setTimeout(r, ms));
// Frames per turn, the cell's side in CSS pixels, and the cells in a row.
export const OPT = { frames: 24, cell: 130, cols: 6 };
// The way the reflection map turns against the glass.
let SIGN = -1;
/** @param {number} s */
export function sign(s) { SIGN = s; }

/** The toy's handle; the page sets it on `?rec`. */
function api() {
  const A = /** @type {any} */ (globalThis).beerRec?.api;
  if (!A) throw new Error('bake needs ?rec');
  return A;
}

/**
 * Picks a beer, clears the glass and pours the bottle; resolves when the pour ends.
 * @param {string} id
 */
export async function pour(id) {
  const A = api();
  A.setBeer(id);
  A.act.clear();
  await sleep(400);
  A.act.pour();
  // The pour ends when the auto pour stops and the bottle stands down.
  for (let i = 0; i < 1200; i++) {
    await sleep(100);
    if (i > 20 && A.pour.auto === 0 && A.pour.flow < 0.01 && A.bot.lift < 0.002 && A.fill.vol > 1) break;
  }
  // The head settles a moment.
  await sleep(1500);
}

/** Draws the turn into a sheet over the page; returns the sheet. */
export function sheet() {
  const A = api(), { frames, cell, cols } = OPT, rows = Math.ceil(frames / cols), dpr = devicePixelRatio;
  // The bottle, cap and opener leave the frame; the glass and its stand stay.
  for (const m of A.hide) m?.layers.set(1);
  const W = A.canvas.width, H = A.canvas.height;
  // A point on the glass's axis, in canvas pixels.
  const px = (/** @type {number} */ y) => { const v = A.camera.position.clone().set(0, y, 0).project(A.camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; };
  // A square from just under the foot to over the head.
  const [cx, yTop] = px(A.glass.h + 3.2), [, yBot] = px(-0.8), side = yBot - yTop;
  const c = document.createElement('canvas');
  c.width = cols * cell * dpr; c.height = rows * cell * dpr;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  // The reflections belong to the room: their map turns back against the glass.
  const M = /** @type {any} */ (globalThis).beerRec.mesh, mats = [];
  for (const m of [M.glassMesh, M.glassFoot, M.glassBack, M.glassBadge, M.beerMesh, M.foamMesh]) {
    for (const mt of [m?.material].flat()) if (mt?.envMapRotation) mats.push(mt);
  }
  for (let k = 0; k < frames; k++) {
    A.pose.turn = 2 * Math.PI * k / frames;
    for (const mt of mats) mt.envMapRotation.y = SIGN * A.pose.turn;
    A.updatePose();
    A.render();
    g.drawImage(A.canvas, cx - side / 2, yTop, side, side, (k % cols) * cell * dpr, Math.floor(k / cols) * cell * dpr, cell * dpr, cell * dpr);
  }
  A.pose.turn = 0;
  for (const mt of mats) mt.envMapRotation.y = 0;
  A.updatePose();
  for (const m of A.hide) m?.layers.set(0);
  A.render();
  document.getElementById('beer-bake')?.remove();
  c.id = 'beer-bake';
  c.style.cssText = `position:fixed;left:0;top:0;width:${cols * cell}px;height:${rows * cell}px;z-index:99999;background:#000`;
  document.body.append(c);
  return c;
}

/** Takes the sheet away. */
export function close() { document.getElementById('beer-bake')?.remove(); }
