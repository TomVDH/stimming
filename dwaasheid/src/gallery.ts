import {
  AmbientLight,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  SpotLight,
  SRGBColorSpace,
  Vector3,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EYE, H, W } from './panel';

// A theatre shutter in the spot's own coordinates. Defocus its edges so the light
// spills onto the floor and follows the relief as the lamp moves.
function shutter(lamp: SpotLight) {
  const size = 112;
  const map = surface(size, size, (ctx) => {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, size, size);
  });
  lamp.map = map;
  const out = map.image.getContext('2d') as CanvasRenderingContext2D;
  const stencil = document.createElement('canvas');
  stencil.width = stencil.height = size;
  const ctx = stencil.getContext('2d')!;
  const projected = new Vector3();
  let points: Vector3[] = [],
    lastAmount = 0;
  function draw(amount: number, moved: boolean) {
    if (amount === lastAmount && (!amount || !moved)) return;
    lastAmount = amount;
    out.fillStyle = 'white';
    out.fillRect(0, 0, size, size);
    if (amount && points.length) {
      lamp.updateMatrixWorld();
      lamp.target.updateMatrixWorld();
      lamp.shadow.updateMatrices(lamp);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = 'white';
      for (const point of points) {
        projected.copy(point).applyMatrix4(lamp.shadow.matrix);
        const x = Math.round(projected.x * size),
          y = Math.round((1 - projected.y) * size);
        ctx.fillRect(x - 3, y - 3, 7, 7);
      }
      out.fillStyle = `rgba(0,0,0,${amount * 0.61})`;
      out.fillRect(0, 0, size, size);
      out.filter = 'blur(4px)';
      out.drawImage(stencil, 0, 0);
      out.filter = 'none';
    }
    map.needsUpdate = true;
  }
  return {
    map,
    draw,
    fit(samples: Vector3[]) {
      points = samples;
      lastAmount = -1;
    },
  };
}

function surface(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function frame(scene: Scene) {
  const oak = surface(1536, 192, (ctx) => {
    const a = ctx.createImageData(1536, 192);
    for (let y = 0; y < 192; y++)
      for (let x = 0; x < 1536; x++) {
        const r = y + 1.7 * Math.sin(x * 0.017 + y * 0.05) + Math.sin(x * 0.005 + y * 0.14) * 4;
        const tone =
          58 + 8 * Math.sin(r * 3) + 8 * Math.cos(r * 0.41) + 18 * Math.random() + 5 * Math.sin(x * 0.042 + r);
        a.data.set([tone, tone * 0.63, tone * 0.4, 255], (y * 1536 + x) * 4);
      }
    ctx.putImageData(a, 0, 0);
  });
  const leaf = surface(2048, 80, (ctx) => {
    ctx.fillStyle = '#c89347';
    ctx.fillRect(0, 0, 2048, 80);
    for (let i = 0; i < 2048; i += 16) {
      const g = ctx.createRadialGradient(i + 5, 32, 1, i + 8, 40, 10);
      g.addColorStop(0, '#fff1b2');
      g.addColorStop(0.55, '#d99f4d');
      g.addColorStop(1, '#553213');
      ctx.fillStyle = g;
      ctx.fillRect(i, 27, 16, 25);
    }
    ctx.fillStyle = 'rgba(49,22,4,.21)';
    for (let i = 0; i < 20000; i++)
      ctx.fillRect(Math.random() * 2048, Math.random() * 80, Math.random() * 5, 1);
  });
  const wood = new MeshStandardMaterial({
    map: oak,
    bumpMap: oak,
    bumpScale: 0.016,
    roughness: 0.43,
    side: DoubleSide,
  });
  const gold = new MeshStandardMaterial({
    map: leaf,
    bumpMap: leaf,
    bumpScale: 0.035,
    roughness: 0.36,
    metalness: 0.32,
    side: DoubleSide,
  });
  function moulding(mat: MeshStandardMaterial, profile: number[][]) {
    const vertices: number[] = [],
      uv: number[] = [];
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let edge = 0; edge < 4; edge++) {
      for (let j = 1; j < profile.length; j++) {
        for (const [i, k] of [
          [0, j - 1],
          [0, j],
          [1, j],
          [0, j - 1],
          [1, j],
          [1, j - 1],
        ]) {
          const [a, b] = corners[(edge + i) % 4],
            [r, z] = profile[k];
          vertices.push(a * (W / 2 + r), b * (H / 2 + r), z);
          uv.push(i, k / (profile.length - 1));
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new Mesh(g, mat);
    m.renderOrder = 400;
    mat.transparent = true;
    mat.depthTest = false;
    scene.add(m);
  }
  moulding(gold, [
    [-0.028, 0],
    [0.008, 0.042],
    [0.03, 0.063],
    [0.087, 0.063],
    [0.104, 0.045],
    [0.124, 0.08],
  ]);
  moulding(wood, [
    [0.123, 0.08],
    [0.15, 0.12],
    [0.18, 0.125],
    [0.212, 0.068],
    [0.29, 0.082],
    [0.388, 0.15],
    [0.423, 0.2],
    [0.45, 0.206],
    [0.47, 0.19],
    [0.49, 0.156],
    [0.52, 0.196],
    [0.55, 0.21],
    [0.58, 0.17],
    [0.58, -0.55],
  ]);
  moulding(gold, [
    [0.446, 0.207],
    [0.455, 0.217],
    [0.467, 0.209],
  ]);
  return [oak, leaf];
}

export function gallery(scene: Scene, renderer: WebGLRenderer) {
  const studio = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(studio, 0.03);
  scene.environment = reflections.texture;
  studio.dispose();
  pmrem.dispose();
  const plaster = surface(2048, 2048, (ctx) => {
    const light = ctx.createRadialGradient(780, 620, 20, 960, 880, 785);
    light.addColorStop(0, '#787054');
    light.addColorStop(0.48, '#403f30');
    light.addColorStop(0.75, '#24271f');
    light.addColorStop(1, '#0d100f');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 2048, 2048);
    const img = ctx.getImageData(0, 0, 2048, 2048);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 11;
      for (let c = 0; c < 3; c++) img.data[i + c] += n;
    }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = '#080604';
    ctx.shadowColor = '#000';
    ctx.shadowOffsetY = 14;
    ctx.shadowBlur = 38;
    ctx.fillRect(587, 716, 874, 638);
  });
  const wall = new Mesh(new PlaneGeometry(40, 40), new MeshBasicMaterial({ map: plaster }));
  scene.background = new Color(0x0d100f);
  wall.position.z = -6;
  wall.scale.setScalar(1 + 6 / EYE);
  scene.add(wall);
  const textures = [plaster, ...frame(scene)];
  const fill = new AmbientLight(0xfff8f0);
  const key = new DirectionalLight(0xffefd6);
  const lamp = new SpotLight(0xffdda3, 0, 0, 0.36, 0.68, 2);
  const gate = shutter(lamp);
  textures.push(gate.map);
  const rim = new DirectionalLight(0x9dc9ff, 0);
  rim.position.set(1, 0.33, 0.035);
  scene.add(key, fill, rim, lamp, lamp.target);
  key.castShadow = lamp.castShadow = true;
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 0.1, far: 50 });
  key.shadow.camera.updateProjectionMatrix();
  for (const l of [key, lamp]) {
    l.shadow.mapSize.setScalar(1024);
    l.shadow.bias = -0.00035;
    l.shadow.normalBias = 0.009;
    l.shadow.radius = l === lamp ? 12 : 5;
    l.shadow.blurSamples = 12;
    l.shadow.autoUpdate = false;
  }
  const mote = surface(32, 32, (ctx) => {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'white');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  });
  textures.push(mote);
  const dustGeo = new BufferGeometry();
  const coords = Array.from({ length: 360 }, (_, i) => (Math.random() - 0.5) * [22, 16, 5][i % 3]);
  dustGeo.setAttribute('position', new Float32BufferAttribute(coords, 3));
  const dust = new Points(
    dustGeo,
    new PointsMaterial({ map: mote, transparent: true, size: 0.072, color: 0xffdf92, depthWrite: false }),
  );
  dust.renderOrder = 300;
  scene.add(dust);
  const focus = { x: 0, y: 0, z: 0, radius: 1, stage: 0, beam: 0, candle: 0 };
  const aim = new Vector3();
  const lastKey = new Vector3(),
    lastLight = new Vector3(),
    lastTarget = new Vector3();
  let lastAngle = 0;
  function light(x: number, y: number, time: number, point: Vector3) {
    const { stage, candle, radius, beam } = focus;
    const flame = candle * (1 - stage),
      strength = stage + flame;
    fill.color.setRGB(1, 0.98, 0.95).lerp(night, strength);
    scene.environmentIntensity = 0.24 - strength * 0.2 - stage * 0.017;
    fill.intensity = 1.36 - strength * 1.16 - stage * 0.095;
    rim.intensity = beam * 0.58;
    wall.material.color.setScalar(1 - stage * 0.86);
    key.position.set(-6 + x * 4, 8 + y * 4, 16);
    key.intensity = 1.8 * (1 - strength);
    if (key.intensity > 0.01 && lastKey.distanceToSquared(key.position) > 0.0001) {
      key.shadow.needsUpdate = true;
      lastKey.copy(key.position);
    }
    lamp.color.setRGB(1, 0.5 + 0.32 * stage, 0.2 + 0.37 * stage);
    const distance = 3.2 + stage * 3;
    aim.set(focus.x, focus.y, focus.z).lerp(point, 1 - stage);
    lamp.target.position.copy(aim);
    lamp.position.set((-3.25 + x * 1.25) * stage, (3.7 + y * 1.05) * stage, distance).add(aim);
    lamp.angle = Math.atan2(3.7 * (1 - stage) + radius * stage, distance);
    lamp.penumbra = 0.68 - stage * 0.26;
    // Keep reflected light in the short shadows at the wall, hem and shoes.
    lamp.shadow.intensity = 1 - 0.24 * stage;
    lamp.shadow.radius = 12 + 7 * stage;
    // Compensate for the length and angle of the throw, not the surface normals.
    const throwLength = lamp.position.distanceTo(aim);
    lamp.intensity =
      flame * (62 + 3 * Math.sin(time * 9) + 1.8 * Math.sin(time * 17)) +
      (beam * 4.5 * throwLength ** 3) / distance;
    // A flicker changes the energy, not the shadow footprint.
    const moved =
      lastLight.distanceToSquared(lamp.position) > 0.0001 ||
      lastTarget.distanceToSquared(aim) > 0.0001 ||
      Math.abs(lastAngle - lamp.angle) > 0.0001;
    gate.draw(stage, moved);
    if (strength > 0.001 && moved) {
      lamp.shadow.needsUpdate = true;
      lastLight.copy(lamp.position);
      lastTarget.copy(aim);
      lastAngle = lamp.angle;
    }
    dust.position.set(Math.sin(time * 0.27) * 0.24, Math.sin(time * 0.16) * 0.6, 1.6);
    dust.rotation.z = Math.sin(time * 0.15) * 0.08;
    dust.material.opacity = 0.33 + strength * 0.3;
  }
  const night = new Color(0.4, 0.6, 1);
  return {
    light,
    fitBeam: gate.fit,
    focus,
    dispose() {
      reflections.dispose();
      textures.forEach((t) => t.dispose());
      key.shadow.dispose();
      lamp.shadow.dispose();
    },
  };
}
