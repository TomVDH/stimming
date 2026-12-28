// @ts-check
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { startRenderer } from '../shared/backend.js';
import { FLOOR_H } from '../shared/megacity/vancouver.js';
import { makeRoomBook, glassSync, GLASS, roomUniforms } from '../shared/megacity/near/rooms.js';
import { makeRooms } from '../shared/megacity/near/rooms-tsl.js';
import { surfaceTrial } from './gpu/spike-surface.js';
import { sheetRoom, sofas } from './sheet-room.js';

/** Draw the same room twice. Keep the sheet's older renderer separate. */
export async function compare() {
  const id = new URLSearchParams(location.search).get('item');
  const item = sofas.find(it => it.id === id) ?? sofas[0];
  const back = document.querySelector('a');
  if (back) back.href = `./sheet.html?item=${encodeURIComponent(item.id)}${location.hash || '#type-seats'}`;
  const title = document.querySelector('h1');
  if (title) title.textContent = item.name;
  const { renderer, backend } = await startRenderer(THREE.WebGPURenderer, {
    canvas: document.createElement('canvas'), antialias: true,
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  const book = makeRoomBook(64);
  const { slot, shell, home } = sheetRoom(book, item);
  const { width, depth } = home.room;
  // A clear pane keeps the two outlines in register.
  Object.assign(GLASS, { shine: 0, fog: 0, wave: 0 });
  glassSync();
  const U = { uRoomT: TSL.uniform(20), uSheen: TSL.uniform(new THREE.Color(0, 0, 0)) };
  const rooms = makeRooms(THREE, TSL, U, { book });
  const plane = new THREE.PlaneGeometry(width, FLOOR_H).translate(width / 2, FLOOR_H / 2, 0);
  const pane = new THREE.Mesh(plane, rooms.full('living'));
  pane.userData.rooms = roomUniforms(book, U.uRoomT, new THREE.Vector4(slot.x0, slot.y0, 1, 1),
    new THREE.Vector4(width, width - 0.28, FLOOR_H, 0.1), U.uSheen, 0, new THREE.Vector3(shell.x, shell.y, slot.x0));
  const face = { mesh: pane, width, pitch: width, origin: new THREE.Vector3(), rotY: 0, floors: 1, cols: [0], col0: 0 };
  const tower = { faces: [face], homes: [home] };
  const trial = await surfaceTrial({ THREE, TSL, renderer, rooms, tower, book, slot, U, keep: o => o });
  trial.focus(0);
  const camera = new THREE.PerspectiveCamera(23, 1.5, 0.05, 20);
  const hybrid = new THREE.Mesh(plane, trial.paint);
  hybrid.userData.rooms = pane.userData.rooms;
  const views = [pane, hybrid].map((object, i) => {
    const figure = /** @type {HTMLElement} */ (document.getElementById(i ? 'hybrid' : 'original'));
    const canvas = /** @type {HTMLCanvasElement} */ (figure.querySelector('canvas'));
    const ink = canvas.getContext('2d');
    if (!ink) throw new Error('No canvas for comparison');
    return { figure, canvas, ink, scene: new THREE.Scene().add(object) };
  });
  const initial = 0.29, target = new THREE.Vector3(width / 2, 0.44, -depth + 0.47);
  let yaw = initial, pending = 0;
  function draw() {
    pending = 0;
    camera.position.set(Math.sin(yaw) * 4.35, 1.3, Math.cos(yaw) * 4.35).add(target);
    camera.lookAt(target);
    for (const { figure, canvas, ink, scene } of views) {
      if (figure.hidden || !canvas.clientWidth) continue;
      const unit = Math.ceil(canvas.clientWidth * Math.min(devicePixelRatio, 2) / 3);
      if (canvas.width !== unit * 3 || canvas.height !== unit * 2) {
        canvas.width = unit * 3;
        canvas.height = unit * 2;
      }
      if (renderer.domElement.width !== canvas.width || renderer.domElement.height !== canvas.height) {
        renderer.setSize(canvas.width, canvas.height, false);
      }
      if (figure.id === 'hybrid') trial.record(camera);
      renderer.render(scene, camera);
      ink.drawImage(renderer.domElement, 0, 0);
    }
  }
  function turn(angle) {
    yaw = THREE.MathUtils.clamp(angle, -0.52, 0.52);
    if (!pending) pending = requestAnimationFrame(draw);
  }
  for (const { scene } of views) await renderer.compileAsync(scene, camera);
  draw();
  // A failed pipeline can leave a transparent canvas after compilation.
  if (views.some(({ ink, canvas }) => !ink.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3])) {
    throw new Error('The sofa comparison did not draw both views.');
  }
  const status = document.querySelector('output');
  if (status) status.value = `${item.id} · ${backend === 'webgpu' ? 'WebGPU' : 'WebGL2'}`;
  const buttons = document.querySelectorAll('button');
  for (const button of buttons) {
    button.disabled = false;
    button.onclick = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
      for (const { figure } of views) figure.hidden = !['both', figure.id].includes(button.dataset.view ?? '');
      turn(yaw);
    };
  }
  for (const { canvas } of views) {
    let start = 0;
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      start = yaw + e.clientX / canvas.clientWidth * 1.5;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (canvas.hasPointerCapture(e.pointerId)) turn(start - e.clientX / canvas.clientWidth * 1.5);
    };
  }
  addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft') turn(yaw - 0.06);
    else if (e.key === 'ArrowRight') turn(yaw + 0.06);
    else if (e.key === 'Home') turn(initial);
    else return;
    e.preventDefault();
  });
  addEventListener('resize', () => turn(yaw));
}
