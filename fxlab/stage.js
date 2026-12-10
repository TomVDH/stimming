// The standard stage, one builder (stimming-cr34, build-out stimming-qteo): a street corner at dusk.
// Street, pavement, buildings and materials; the distance, props and lighting come in later beans.
// Standard materials and lights only, in linear light. Everything is procedural: no asset files.
// It takes three's namespace as an argument, so one builder serves three 0.170 and 0.186.1, WebGL and WebGPU alike.
//
//   const st = buildStage(THREE);
//   scene.add(st.group); scene.background = st.background;
//   camera.position.copy(st.eye); camera.lookAt(st.target);

import { dayAt } from '../shared/daytime.js';

// A seeded draw, so every path and every fxHash run builds the same street.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tangent-space normal map from any of the stage's canvases (Sobel over luminance).
// Linear, not sRGB: the relief is in the brick courses, the grain, the window frames.
function normalFrom(canvas, strength = 1) {
  const w = canvas.width, h = canvas.height;
  const src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (src[i * 4] + src[i * 4 + 1] + src[i * 4 + 2]) / 765;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d'), img = ctx.createImageData(w, h);
  const at = (x, y) => lum[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const inv = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    img.data[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
    img.data[i + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
    img.data[i + 2] = Math.round(inv * 255);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/**
 * A facade, drawn once onto two canvases: the wall colour, and only the lit windows for emissive.
 * Brick or plaster, a window grid with frames, some windows lit warm; a shopfront row on request.
 * @param {typeof import('three')} THREE
 */
function facade(THREE, { w, h, brick, base, seed, shop = false }) {
  const rand = rng(seed);
  const px = 96; // pixels per metre horizontally; the facade stays crisp up close.
  const W = Math.min(1024, Math.round(w * px)), H = Math.min(1024, Math.round(h * px));
  const wall = document.createElement('canvas'); wall.width = W; wall.height = H;
  const glow = document.createElement('canvas'); glow.width = W; glow.height = H;
  const c = wall.getContext('2d'), e = glow.getContext('2d');
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const mx = W / w, my = H / h; // metres to pixels, per axis
  if (brick) {
    // Running bond, two tones per course, with a little per-brick drift.
    const bh = 0.075 * my, bw = 0.225 * mx;
    for (let row = 0; row * bh < H; row++) {
      for (let col = -1; col * bw < W; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh;
        c.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.12})`;
        c.fillRect(x + 1, y + 1, bw - 2, bh - 2);
        c.fillStyle = `rgba(255,255,255,${rand() * 0.05})`;
        c.fillRect(x + 1, y + 1, bw - 2, 2);
      }
    }
  } else {
    // Plaster: broad tonal patches, and a base course at the foot.
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rand() * 0.04})`;
      c.fillRect(rand() * W, rand() * H, (0.3 + rand()) * mx, (0.3 + rand()) * my);
    }
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, H - 0.6 * my, W, 0.6 * my);
  }
  // The window grid. The ground floor is taller; a shopfront gets wide panes and a sign band.
  const floors = Math.max(2, Math.round((h - 1.2) / 3)), cols = Math.max(2, Math.round(w / 2.4));
  const cw = w / cols, fh = (h - (shop ? 3.4 : 1.2)) / (floors - (shop ? 1 : 0));
  for (let f = 0; f < floors; f++) {
    for (let k = 0; k < cols; k++) {
      const ground = shop && f === 0;
      const ww = (ground ? cw * 0.74 : 1.1) * mx, wh = (ground ? 2.5 : 1.5) * my;
      const x = k * cw * mx + (cw * mx - ww) / 2;
      const y = H - (shop && f === 0 ? 3.1 : 1.2 + f * fh) * my - wh;
      const lit = rand() < (ground ? 0.85 : 0.32);
      // Frame and sill.
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x - 0.06 * mx, y - 0.06 * my, ww + 0.12 * mx, wh + 0.12 * my);
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x - 0.08 * mx, y + wh + 0.06 * my, ww + 0.16 * mx, 0.09 * my);
      // Glass: dark blue-grey, or a warm room. A mullion splits the pane.
      const warm = 0.75 + rand() * 0.25;
      const room = `rgb(${Math.round(255 * warm)},${Math.round(176 * warm)},${Math.round(106 * warm)})`;
      c.fillStyle = lit ? room : '#141a26';
      c.fillRect(x, y, ww, wh);
      c.fillStyle = lit ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.5)';
      c.fillRect(x + ww / 2 - 0.025 * mx, y, 0.05 * mx, wh);
      c.fillRect(x, y + wh * 0.45, ww, 0.05 * my);
      if (!lit) { c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x, y, ww, wh * 0.3); }
      if (lit) {
        e.fillStyle = room; e.fillRect(x, y, ww, wh);
        e.fillStyle = 'rgba(0,0,0,0.35)';
        e.fillRect(x + ww / 2 - 0.025 * mx, y, 0.05 * mx, wh);
        e.fillRect(x, y + wh * 0.45, ww, 0.05 * my);
        // A curtain or a room's back wall, so the panes differ.
        if (rand() < 0.5) { e.fillStyle = 'rgba(0,0,0,0.45)'; e.fillRect(x, y, ww * (0.2 + rand() * 0.3), wh); }
      }
    }
  }
  if (shop) {
    c.fillStyle = '#1c1d22'; c.fillRect(0, H - 3.6 * my, W, 0.5 * my);
    e.fillStyle = '#2a2118'; e.fillRect(0, H - 3.6 * my, W, 0.5 * my);
  }
  const map = new THREE.CanvasTexture(wall), emissiveMap = new THREE.CanvasTexture(glow);
  for (const t of [map, emissiveMap]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
  const normalMap = new THREE.CanvasTexture(normalFrom(wall, 2));
  return { map, emissiveMap, normalMap };
}

/**
 * @param {typeof import('three')} THREE
 * @param {{ hour?: number }} [opts] The stage's hour; 18.2 is last light. The sun, lamps,
 *   windows, neon and the environment all follow shared/daytime.js's dayAt() (stimming-7vlf).
 */
export function buildStage(THREE, { hour = 18.2 } = {}) {
  const D = dayAt(hour);
  const winGlow = 0.25 + 1.35 * D.lamps;
  const winMats = [];
  const group = new THREE.Group();
  const std = (color, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const box = (w, h, d, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; group.add(m); return m;
  };

  // Asphalt: dark, a little glossy, with a fine grain repeated over the ground.
  const grain = document.createElement('canvas'); grain.width = grain.height = 128;
  const g = grain.getContext('2d'), randG = rng(31);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4200; i++) {
    const v = Math.round(96 + randG() * 64);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(Math.floor(randG() * 128), Math.floor(randG() * 128), 1, 1);
  }
  const asphaltMap = new THREE.CanvasTexture(grain);
  asphaltMap.wrapS = asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.repeat.set(48, 48); asphaltMap.colorSpace = THREE.SRGBColorSpace;
  // Wet asphalt (stimming-7rqe): the grain is a normal map; puddles sit in the roughness map,
  // so the sky, the neon and the lamp reflect in the road.
  const asphaltNormal = new THREE.CanvasTexture(normalFrom(grain, 3));
  asphaltNormal.wrapS = asphaltNormal.wrapT = THREE.RepeatWrapping;
  asphaltNormal.repeat.set(48, 48);
  const pud = document.createElement('canvas'); pud.width = pud.height = 256;
  const p2d = pud.getContext('2d'), randP = rng(97);
  p2d.fillStyle = '#999999'; p2d.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) {
    const x = randP() * 256, y = randP() * 256, r = 12 + randP() * 30;
    const grad = p2d.createRadialGradient(x, y, r * 0.25, x, y, r);
    grad.addColorStop(0, '#101010');
    grad.addColorStop(1, '#999999');
    p2d.fillStyle = grad;
    p2d.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const asphaltRough = new THREE.CanvasTexture(pud);
  asphaltRough.wrapS = asphaltRough.wrapT = THREE.RepeatWrapping;
  asphaltRough.repeat.set(4, 4);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std(0x2b2b30, 1, {
    map: asphaltMap, normalMap: asphaltNormal, normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: asphaltRough, envMapIntensity: 1.3,
  }));
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);

  // The street runs east-west (8 m wide); the pavement and kerb rise 0.14 m on the building side.
  const pavement = std(0x777770, 0.9);
  box(38, 0.14, 2, pavement, -1, 0.07, -3);
  box(0.12, 0.16, 2, std(0x8a8a80, 0.85), -20, 0.08, -3); // the kerb's end stone
  box(2, 0.14, 16, pavement, 13, 0.07, 4); // the side street's pavement, round the corner
  // Centre-line dashes, and a stop line at the corner.
  const paint = std(0xb9b9a6, 0.8);
  for (let x = -18; x < 10; x += 3) box(1.5, 0.006, 0.09, paint, x, 0.004, 2);
  box(0.35, 0.006, 3.4, paint, 10.6, 0.004, 0.2);
  // A crossing at the corner.
  for (let i = 0; i < 6; i++) box(0.5, 0.006, 3.2, paint, 12 + 0.0, 0.004, -1.4 + i * 0.9);

  // Buildings: a back row and a side row round the corner. Each facade is one canvas texture;
  // the side and back walls are plain, and a parapet caps the silhouette.
  const parapet = std(0x3a3a40, 0.85);
  const buildings = [
    // [x, width, height, brick?, base colour, shopfront?]
    [-16, 7, 9, true, '#6e4a3a', false],
    [-8.5, 7, 12, false, '#a89a84', false],
    [-1, 7, 7.5, true, '#5c4038', false],
    [6.5, 7, 10, false, '#8f8578', true],
  ];
  buildings.forEach(([x, w, h, brick, base, shop], i) => {
    const tex = facade(THREE, { w, h, brick, base, seed: 100 + i * 17, shop });
    const front = new THREE.MeshStandardMaterial({ ...tex, roughness: 0.85, normalScale: new THREE.Vector2(0.7, 0.7), emissive: new THREE.Color(0xffb36a), emissiveIntensity: winGlow });
    winMats.push(front);
    const side = std(new THREE.Color(base).multiplyScalar(0.85).getHex(), 0.9);
    // BoxGeometry's material order: +x, -x, +y, -y, +z (the street), -z.
    box(w, h, 8, [side, side, parapet, side, front, side], x, h / 2, -8);
    box(w + 0.25, 0.3, 8.25, parapet, x, h + 0.15, -8);
  });
  // The side street: two facades facing west, at x = 14.
  const side1 = facade(THREE, { w: 9, h: 8, brick: true, base: '#66504a', seed: 201, shop: true });
  const side1Mat = new THREE.MeshStandardMaterial({ ...side1, roughness: 0.85, normalScale: new THREE.Vector2(0.7, 0.7), emissive: new THREE.Color(0xffb36a), emissiveIntensity: winGlow });
  winMats.push(side1Mat);
  const sidePlain = std(0x4f3e3a, 0.9);
  box(8, 8, 9, [sidePlain, side1Mat, parapet, sidePlain, sidePlain, sidePlain], 18, 4, -0.5);
  box(8.25, 0.3, 9.25, parapet, 18, 8.15, -0.5);
  const side2 = facade(THREE, { w: 7, h: 11, brick: false, base: '#7d7a70', seed: 233 });
  const side2Mat = new THREE.MeshStandardMaterial({ ...side2, roughness: 0.85, normalScale: new THREE.Vector2(0.7, 0.7), emissive: new THREE.Color(0xffb36a), emissiveIntensity: winGlow });
  winMats.push(side2Mat);
  box(8, 11, 7, [sidePlain, side2Mat, parapet, sidePlain, sidePlain, sidePlain], 18, 5.5, 10.5);
  box(8.25, 0.3, 7.25, parapet, 18, 11.15, 10.5);

  // The distance (stimming-w1xu): a sky dome, far ground, hills and a skyline, with haze from depth.
  // The dome is unlit and vertex-coloured: a gradient from dayAt()'s palette, warmer toward the sun's azimuth.
  const sunAz = new THREE.Vector3(-8, 0, 6).normalize();
  const domeGeo = new THREE.SphereGeometry(160, 48, 32);
  domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(domeGeo.getAttribute('position').count * 3), 3));
  const dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  group.add(dome);
  const pos = domeGeo.getAttribute('position');
  const dir = new THREE.Vector3(), c = new THREE.Color(), h = new THREE.Color();
  const zenith = new THREE.Color(), coolH = new THREE.Color(), warmH = new THREE.Color();
  const paintDome = (zen, mid, band) => {
    zenith.setRGB(...zen); coolH.setRGB(...mid); warmH.setRGB(...band);
    const attr = domeGeo.getAttribute('color');
    for (let i = 0; i < pos.count; i++) {
      dir.fromBufferAttribute(pos, i).normalize();
      const warm = Math.pow(Math.max(0, dir.x * sunAz.x + dir.z * sunAz.z), 3);
      h.copy(coolH).lerp(warmH, warm);
      c.copy(h).lerp(zenith, Math.pow(Math.max(0, dir.y), 0.55));
      if (dir.y < 0) c.copy(h).multiplyScalar(0.55); // below the horizon: the ground haze
      attr.setXYZ(i, c.r, c.g, c.b);
    }
    attr.needsUpdate = true;
  };
  // Far ground, out to the hills.
  const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x1a2333 }));
  far.rotation.x = -Math.PI / 2; far.position.y = -0.03;
  group.add(far);
  // Hills: low domes on the horizon, unlit silhouettes the haze sits on.
  const randH = rng(77);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + randH() * 0.3;
    const dist = 110 + randH() * 35, w = 26 + randH() * 34, ht = 7 + randH() * 13;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x223049).multiplyScalar(0.85 + randH() * 0.3) }));
    hill.scale.set(w, ht, w * 0.7);
    hill.position.set(Math.cos(a) * dist, -1.5, Math.sin(a) * dist);
    group.add(hill);
  }
  // The skyline: dark blocks behind the street, only silhouettes at this distance.
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x1c2940 });
  const randS = rng(59);
  for (let i = 0; i < 12; i++) {
    const w = 6 + randS() * 6, ht = 8 + randS() * 14;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, ht, 8), skyMat);
    b.position.set(-46 + i * 8.5, ht / 2, -52 - randS() * 18);
    group.add(b);
  }
  for (let i = 0; i < 5; i++) {
    const w = 6 + randS() * 5, ht = 9 + randS() * 10;
    const b = new THREE.Mesh(new THREE.BoxGeometry(8, ht, w), skyMat);
    b.position.set(46 + randS() * 12, ht / 2, -30 + i * 9);
    group.add(b);
  }

  // Props (stimming-e6vi): parked cars, cones, a wall and tree, a steam vent, an oil-drum fire,
  // and a calibration board. All standard materials, all procedural.
  // Two parked cars at the kerb. Paint is glossier than the street; the glass is dark.
  const car = (x, z, paintColour, flip) => {
    // Clearcoat over metallic paint: the sky and the street lamps streak on the body.
    const paint = new THREE.MeshPhysicalMaterial({ color: paintColour, roughness: 0.28, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.2 });
    const glass = std(0x10141c, 0.08, { metalness: 0.4, envMapIntensity: 1.4 });
    box(4.2, 0.75, 1.75, paint, x, 0.62, z);
    box(2.2, 0.6, 1.6, glass, x - 0.25 * flip, 1.28, z);
    const tyre = std(0x0c0c0e, 0.9), hub = std(0x8a8a90, 0.3, { metalness: 0.95, envMapIntensity: 1.2 });
    for (const dx of [-1.35, 1.35]) for (const dz of [-0.85, 0.85]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), tyre);
      w.rotation.x = Math.PI / 2; w.position.set(x + dx, 0.32, z + dz); group.add(w);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12), hub);
      cap.rotation.x = Math.PI / 2; cap.position.set(x + dx, 0.32, z + dz); group.add(cap);
    }
  };
  car(-6, -1.15, 0x4a5a6e, 1);
  car(3.5, -1.15, 0x6e3a32, -1);
  // Cones by the corner, orange with a white band.
  for (let i = 0; i < 3; i++) {
    const x = 8.4 + i * 0.9, z = 0.6 + i * 0.35;
    box(0.36, 0.04, 0.36, std(0x1a1a1c, 0.9), x, 0.02, z);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 12), std(0xd4581e, 0.7));
    cone.position.set(x, 0.3, z); group.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.1, 12), std(0xd8d8d0, 0.6));
    band.position.set(x, 0.36, z); group.add(band);
  }
  // The garden wall and the tree on the pavement: shadow casters for the light tests.
  box(4, 1.1, 0.4, std(0x6e4a3a, 0.9), -14, 0.69, -3.4);
  box(4.2, 0.12, 0.55, std(0x8a8a80, 0.85), -14, 1.3, -3.4);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.6, 10), std(0x3a2c20, 0.95));
  trunk.position.set(-11, 1.44, -3); group.add(trunk);
  const leaf = std(0x24301c, 0.95);
  for (const [dx, dy, dz, r] of [[0, 3.4, 0, 1.5], [0.8, 2.8, 0.3, 1.1], [-0.7, 2.9, -0.4, 1.0]]) {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), leaf);
    crown.position.set(-11 + dx, dy, -3 + dz); group.add(crown);
  }
  // The steam vent: a slatted road grate. The steam itself is a module's job, not a prop's.
  box(1.1, 0.05, 0.7, std(0x151517, 0.6, { metalness: 0.6 }), 0, 0.03, 1);
  for (let i = 0; i < 6; i++) box(1.0, 0.02, 0.045, std(0x3a3a40, 0.5, { metalness: 0.7 }), 0, 0.06, 0.75 + i * 0.1);
  // The oil-drum fire on the side pavement: a drum, a flame shape, and its own warm light.
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.95, 16, 1, true), std(0x2a2d33, 0.45, { metalness: 0.9, envMapIntensity: 1.1, side: THREE.DoubleSide }));
  drum.position.set(12.6, 0.62, -2.6); group.add(drum);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff8a3a, emissiveIntensity: 4, roughness: 1 }));
  flame.position.set(12.6, 1.3, -2.6); group.add(flame);
  const fire = new THREE.PointLight(0xff8a3a, 22, 0, 2);
  fire.position.set(12.6, 1.5, -2.6); group.add(fire);
  // The calibration board by the corner shop: checker, 18 % grey, and colour chips for the camera cards.
  const cal = document.createElement('canvas'); cal.width = 256; cal.height = 384;
  const cc = cal.getContext('2d');
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    cc.fillStyle = (r + k) % 2 ? '#0d0d0f' : '#e8e8e4';
    cc.fillRect(k * 32, r * 24, 32, 24);
  }
  cc.fillStyle = '#747474'; cc.fillRect(0, 192, 256, 64); // the middle grey, a flat reference
  const chips = ['#a33', '#3a3', '#33a', '#cc3', '#3cc', '#c3c', '#eee', '#111'];
  chips.forEach((col, i) => { cc.fillStyle = col; cc.fillRect((i % 4) * 64, 256 + Math.floor(i / 4) * 64, 64, 64); });
  const calMap = new THREE.CanvasTexture(cal); calMap.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshStandardMaterial({ map: calMap, roughness: 0.9 }));
  board.position.set(6.5, 1.05, -2.7); board.rotation.x = -0.12; group.add(board);
  box(1.3, 0.06, 0.5, std(0x2a2a2e, 0.8), 6.5, 0.17, -2.75);

  // Neon over the corner shop: a cyan blade of light for the flare and glow cards.
  const neonCanvas = document.createElement('canvas'); neonCanvas.width = 256; neonCanvas.height = 96;
  const nc = neonCanvas.getContext('2d');
  nc.fillStyle = '#0a0d12'; nc.fillRect(0, 0, 256, 96);
  nc.font = 'bold 56px monospace'; nc.textAlign = 'center'; nc.textBaseline = 'middle';
  nc.shadowColor = '#46d8c8'; nc.shadowBlur = 14;
  nc.fillStyle = '#9df5ec'; nc.fillText('HOTEL', 128, 50);
  const neonMap = new THREE.CanvasTexture(neonCanvas); neonMap.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.7), new THREE.MeshStandardMaterial({ map: neonMap, emissiveMap: neonMap, emissive: new THREE.Color(0x46d8c8), emissiveIntensity: 0.4 + 1.6 * D.lamps, roughness: 0.9 }));
  sign.position.set(6.5, 4.3, -3.92); group.add(sign);
  const neon = new THREE.PointLight(0x46d8c8, 10 * D.lamps, 0, 2);
  neon.position.set(6.5, 4.2, -3.3); group.add(neon);

  // A lamp post and its head on the pavement; the bulb is the light's visible source.
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.6, 12), std(0x151517, 0.4, { metalness: 0.85 }));
  post.position.set(2.6, 2.3, -3.2);
  group.add(post);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb36a, emissiveIntensity: 6, roughness: 1 }));
  head.position.set(2.6, 4.7, -3.2);
  group.add(head);
  // The lamp: warm, and it falls off with the square of the distance. It brightens with the dark.
  const lamp = new THREE.PointLight(0xffb36a, 30 + 70 * D.lamps, 0, 2);
  lamp.position.copy(head.position);
  group.add(lamp);
  // The sky's ambient is dayAt()'s zenith palette; the sun is its key light, colour and direction.
  const sky = new THREE.HemisphereLight(new THREE.Color(...D.ambient), 0x1a1816, 1.2);
  group.add(sky);
  const dusk = new THREE.DirectionalLight(new THREE.Color(...D.light), 0.7 * D.level);
  dusk.position.set(...D.key.map(c => c * 40));
  group.add(dusk);
  // The environment: the same sky painted as an equirectangular texture, for the cars' paint
  // and the window glass. No renderer needed; the caller sets scene.environment.
  const env = document.createElement('canvas'); env.width = 256; env.height = 128;
  const ec = env.getContext('2d'), img = ec.createImageData(256, 128);
  const sunA = Math.atan2(sunAz.x, sunAz.z);
  const paintEnv = (zen, mid, band) => {
    zenith.setRGB(...zen); coolH.setRGB(...mid); warmH.setRGB(...band);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
      const el = Math.cos((y / 127) * Math.PI), az = (x / 255) * Math.PI * 2 - Math.PI;
      const warm = Math.pow(Math.max(0, Math.cos(az - sunA)), 3);
      c.copy(coolH).lerp(warmH, warm).lerp(zenith, Math.pow(Math.max(0, el), 0.55));
      if (el < 0) c.multiplyScalar(0.3);
      const i = (y * 256 + x) * 4;
      img.data[i] = Math.min(255, Math.round(255 * Math.pow(c.r, 1 / 2.2)));
      img.data[i + 1] = Math.min(255, Math.round(255 * Math.pow(c.g, 1 / 2.2)));
      img.data[i + 2] = Math.min(255, Math.round(255 * Math.pow(c.b, 1 / 2.2)));
      img.data[i + 3] = 255;
    }
    ec.putImageData(img, 0, 0);
    environment.needsUpdate = true;
  };
  const environment = new THREE.CanvasTexture(env);
  environment.mapping = THREE.EquirectangularReflectionMapping;
  environment.colorSpace = THREE.SRGBColorSpace;
  const fog = new THREE.FogExp2(0x33415c, 0.006);
  // setHour moves every light and the sky to a new hour, without rebuilding the street.
  const setHour = (next) => {
    const d = dayAt(next);
    lamp.intensity = 30 + 70 * d.lamps;
    head.material.emissiveIntensity = 0.2 + 5.8 * d.lamps;
    sky.color.setRGB(...d.ambient);
    dusk.color.setRGB(...d.light);
    dusk.intensity = 0.7 * d.level;
    dusk.position.set(...d.key.map(k => k * 40));
    neon.intensity = 10 * d.lamps;
    sign.material.emissiveIntensity = 0.4 + 1.6 * d.lamps;
    for (const m of winMats) m.emissiveIntensity = 0.25 + 1.35 * d.lamps;
    paintDome(d.sky.zen, d.sky.mid, d.sky.band);
    paintEnv(d.sky.zen, d.sky.mid, d.sky.band);
    fog.color.setRGB(...d.sky.mid);
  };
  setHour(hour);
  return {
    group, lamp, background: new THREE.Color(0x1d2a45),
    // Depth haze: the caller sets scene.fog = st.fog; the dome and the far silhouettes sit in it.
    fog,
    environment,
    setHour,
    dome,
    eye: new THREE.Vector3(-2.5, 1.7, 7.5), target: new THREE.Vector3(1, 2.2, -3.5), fov: 48,
  };
}
