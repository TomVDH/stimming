// The quay: the terrace's near layer, its fill light, and the sun's shadows.
// The close rail and distant towers need different shadow scales.
import { DataTexture, DataUtils, DirectionalLight, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, RGBAFormat, Scene, Vector3 } from 'three';
import type { WebGLRenderTarget } from 'three';
import { skyLight } from '../../shared/atmosphere.js';
import { AHEAD, RIGHT } from '../../shared/megacity/roads.js';
import { renderer, U } from './setup.ts';
import { CLOUD, lightTick, nightFill } from './sky.ts';
import { camera, EYE, onQuay, QUAY_LOOK } from './view.ts';
import { makeTerrace } from './terrace.ts';

// The terrace's fill light: the sky above, the bright water and the deck below.
// The sky is the same on both sides of the sun, so half of it is enough.
function makeFill() {
  const W = 64, H = 32, AZ = 16, EL = 8;
  const data = new Uint16Array(W * H * 4), tex = new DataTexture(data, W, H, RGBAFormat, HalfFloatType);
  tex.mapping = EquirectangularReflectionMapping;
  tex.minFilter = tex.magFilter = LinearFilter;
  const pmrem = new PMREMGenerator(renderer), grid = new Float32Array((AZ + 1) * (EL + 1) * 3), c = [0, 0, 0];
  let out: WebGLRenderTarget | null = null;
  return {
    update() {
      const d = U.uSunD.value, sun = [d.x, d.y, d.z], az0 = Math.atan2(d.z, d.x), e = U.uExpo.value, b = U.uBounce.value;
      for (let j = 0, i = 0; j <= EL; j++) {
        // Rows crowd at the horizon, where the sky changes fastest.
        const el = Math.max(0.01, (j / EL) ** 2 * Math.PI / 2), y = Math.sin(el), r = Math.cos(el);
        for (let k = 0; k <= AZ; k++, i += 3) {
          const a = az0 + k / AZ * Math.PI;
          skyLight([Math.cos(a) * r, y, Math.sin(a) * r], sun, U.uSunE.value, U.uEye.value, c);
          grid[i] = c[0] * e + nightFill.x; grid[i + 1] = c[1] * e + nightFill.y; grid[i + 2] = c[2] * e + nightFill.z;
        }
      }
      // Bright haze and cloud round the bay grey the fill: clear shade alone goes cobalt.
      const grey = Math.min(1, 0.45 + 0.5 * CLOUD.uCover.value);
      for (let j = 0, i = 0; j < H; j++) {
        const el = ((j + 0.5) / H - 0.5) * Math.PI, y = Math.sin(el);
        const row = Math.sqrt(Math.max(0, el) / (Math.PI / 2)) * EL, j0 = Math.min(EL - 1, Math.floor(row)), fj = row - j0;
        const down = Math.min(1, Math.max(0, -y / 0.35)), dk = down * down * (3 - 2 * down);
        for (let k = 0; k < W; k++, i += 4) {
          // three's equirect runs from atan(z, x).
          const a = ((k + 0.5) / W - 0.5) * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(a - az0), Math.cos(a - az0)));
          const col = off / Math.PI * AZ, k0 = Math.min(AZ - 1, Math.floor(col)), fk = col - k0, p = (j0 * (AZ + 1) + k0) * 3, q = p + (AZ + 1) * 3;
          for (let n = 0; n < 3; n++) {
            const v = (grid[p + n] * (1 - fk) + grid[p + 3 + n] * fk) * (1 - fj) + (grid[q + n] * (1 - fk) + grid[q + 3 + n] * fk) * fj;
            c[n] = y > 0 ? v : v * 0.6 * (1 - dk) + b.getComponent(n) * 0.55 * dk;
          }
          const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          for (let n = 0; n < 3; n++) data[i + n] = DataUtils.toHalfFloat(Math.min(60000, c[n] + (l - c[n]) * grey));
          data[i + 3] = DataUtils.toHalfFloat(1);
        }
      }
      tex.needsUpdate = true;
      out = pmrem.fromEquirectangular(tex, out);
      return out.texture;
    },
    dispose() { tex.dispose(); out?.dispose(); pmrem.dispose(); },
  };
}

export function makeQuay(far: Scene) {
  const near = new Scene(), eye = new PerspectiveCamera();
  const terrace = makeTerrace();
  terrace.group.rotation.y = -QUAY_LOOK;
  const fill = makeFill();
  const sun = new DirectionalLight(0xffffff, Math.PI);
  sun.castShadow = true;
  sun.target.position.set(1, 0, -4).applyAxisAngle(new Vector3(0, 1, 0), -QUAY_LOOK);
  // The map's columns run along the rail, so a low sun draws its shadow with straight edges.
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -11, near: 1, far: 60 });
  sun.shadow.camera.up.set(Math.cos(QUAY_LOOK), 0, Math.sin(QUAY_LOOK));
  near.add(terrace.group, sun, sun.target);

  // The city material uses this light only for its shadow.
  const citySun = new DirectionalLight();
  citySun.castShadow = true;
  citySun.target.position.set(AHEAD[0] * 6000 + RIGHT[0] * 2600, 200, AHEAD[1] * 6000 + RIGHT[1] * 2600);
  Object.assign(citySun.shadow.camera, { left: -6200, right: 6200, top: 6200, bottom: -6200, near: 1, far: 16000 });
  citySun.shadow.bias = -0.00012;
  far.add(citySun, citySun.target);

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const last = new Vector3();
  let cityDirty = true, terraceDirty = true, tick = -1;
  const invalidate = () => { cityDirty = terraceDirty = true; tick = -1; };

  return {
    invalidate,
    quality(high: boolean) {
      const size = high ? 2048 : 1024;
      sun.shadow.mapSize.setScalar(size);
      sun.shadow.map?.setSize(size, size);
      citySun.shadow.mapSize.setScalar(size * 2);
      citySun.shadow.map?.setSize(size * 2, size * 2);
      // The offset clears the blur's reach in texels, or a wall shades itself in stripes.
      citySun.shadow.normalBias = 2.5 * 12400 / (size * 2);
      sun.shadow.normalBias = 2.5 * 22 / size;
      invalidate();
    },
    prepare() {
      citySun.visible = onQuay() && U.uSunD.value.y > 0.01;
      if (!onQuay()) return;
      const direction = U.uKeyD.value;
      if (!last.equals(direction)) {
        last.copy(direction);
        citySun.position.copy(citySun.target.position).addScaledVector(direction, 8000);
        sun.position.copy(sun.target.position).addScaledVector(direction, 30);
        invalidate();
      }
      // The mirror draws first and must see the new shadows.
      renderer.shadowMap.needsUpdate = citySun.visible && cityDirty;
      if (citySun.visible) cityDirty = false;
      const key = U.uKeyC.value;
      sun.color.setRGB(key.x, key.y, key.z);
      if (tick !== lightTick.n) { near.environment = fill.update(); tick = lightTick.n; }
      terrace.setLamp(U.uLampK.value);
    },
    draw() {
      if (!onQuay()) return;
      eye.copy(camera);
      eye.position.y = EYE;
      // Match the rain pass so the parapet hides distant drops.
      eye.near = 0.3;
      eye.far = 200;
      eye.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate = terraceDirty;
      terraceDirty = false;
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(near, eye);
      renderer.autoClear = clear;
    },
    dispose() {
      terrace.dispose();
      fill.dispose();
      sun.dispose();
      citySun.dispose();
    },
  };
}
