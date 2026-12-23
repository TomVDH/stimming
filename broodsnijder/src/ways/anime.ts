// The 8-bit scene's ground: blocky bricks in a few flat colours, drawn at a low size and never smoothed.
import * as THREE from 'three';
import { linFit } from '../../../shared/stim.js';
import { S } from '../util.ts';
import { type Vec3 } from '../types.ts';
import { vars } from '../state.ts';
import { cam } from '../shots.ts';
import { setCam } from '../scene/camera.ts';
import { cuts, frozen, panelCams } from '../main.ts';
import { trait } from '../breads.ts';
export function makeBricks() {
  const n = 32, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8682c'; g.fillRect(0, 0, n, n);
  g.fillStyle = '#5a2a10';
  for (let y = 0; y < n; y += 8) {
    g.fillRect(0, y, n, 1);
    for (let x = (y / 8) % 2 ? 0 : 8; x < n; x += 16) g.fillRect(x, y, 1, 8);
  }
  g.fillStyle = '#f0a868';
  for (let y = 1; y < n; y += 8) g.fillRect(0, y, n, 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 14);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.001, 0.2);
  m.receiveShadow = true;
  m.visible = false;
  return m;
}
// The orbit scene's planet: a big banded world far behind the machine, lit from the lamp's side.
export function makePlanet() {
  const w = 512, h = 256, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const v = y / h, b = Math.sin(v * 31) * 0.5 + Math.sin(v * 83 + 1) * 0.25;
    g.fillStyle = `oklch(${0.42 + 0.14 * b} ${0.08 + 0.03 * b} ${210 + 40 * b})`;
    g.fillRect(0, y, w, 1);
  }
  // Clouds: long pale streaks.
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(240, 245, 255, ${0.04 + Math.random() * 0.1})`;
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 50, 1 + Math.random() * 3, 0, 0, 6.3); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(7, 64, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, fog: false }));
  m.rotation.z = 0.35;
  m.visible = false;
  return m;
}
// The saucer scene's ground: a dark field of grass with a crop circle pressed into it.
export function makeField() {
  const n = 512, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#10200e'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * n, y = Math.random() * n, l = 2 + Math.random() * 5, a = Math.random() * 6.3;
    g.strokeStyle = `rgba(${40 + Math.random() * 50}, ${70 + Math.random() * 70}, ${30 + Math.random() * 30}, ${0.3 + Math.random() * 0.4})`;
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // The circle: two pale rings of flattened grass round the machine.
  g.strokeStyle = 'rgba(150, 170, 90, 0.35)';
  for (const [r, w] of [[150, 14], [205, 8]]) { g.lineWidth = w; g.beginPath(); g.arc(n / 2, n / 2, r, 0, 6.3); g.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.001, 0.2);
  m.receiveShadow = true;
  m.visible = false;
  return m;
}
// One colour per stage of the loop, and the angle of its speed lines.
// The manga panels: the knob, the wires, the loaf's face, side by side.
export const PANELS = ['grip', 'wire', 'blade'];
export function animeGround(): [Vec3, number] {
  if (S.mode === 'loaded') return [[0.6, 0.24, 25], 0.35];
  if (S.mode === 'cut' || S.mode === 'fanned') return [[0.56, 0.17, 195], 1.2];
  if (S.mode === 'bagging') return S.take === 'finalBlow' ? [[0.45, 0.2, 27], 0] : [[0.84, 0.18, 95], 1.57];
  return [[0.56, 0.21, 262], 0.5];
}

export const animeOn = () => trait('scene') === 'anime' && cuts && !frozen;
// Points each panel camera as its own shot would, then puts the main camera back.
export function aimPanels() {
  const keep = cam.shot;
  PANELS.forEach((name, i) => { cam.shot = name; setCam(); panelCams[i].copy(vars.camera, false); });
  cam.shot = keep; setCam();
}
// Draws the frame for the film: three panels for the manga cut, else the one camera.
export function filmAdd() {
  if (cam.shot !== 'manga') { vars.film.add(vars.scene, vars.camera); return; }
  aimPanels();
  const [c] = animeGround(), bg = vars.backdrop.visible;
  vars.backdrop.visible = false;
  vars.scene.background = new THREE.Color().setRGB(...(linFit(...c) as Vec3));
  vars.film.addPanels(vars.scene, panelCams);
  vars.scene.background = null; vars.backdrop.visible = bg;
}
