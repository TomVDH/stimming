// The close rail and distant towers need different shadow scales.
import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';
import { AHEAD, RIGHT } from '../../shared/megacity/roads.js';
import { renderer, U } from './setup.ts';
import { camera, EYE, onQuay, QUAY_LOOK } from './view.ts';
import { makeTerrace } from './terrace.ts';

export function makeQuay(far: Scene) {
  const near = new Scene(), eye = new PerspectiveCamera();
  const terrace = makeTerrace();
  terrace.group.rotation.y = -QUAY_LOOK;
  const fill = new HemisphereLight(0xffffff, 0xffffff, Math.PI);
  const sun = new DirectionalLight(0xffffff, Math.PI);
  sun.castShadow = true;
  sun.target.position.set(1, 0, -4).applyAxisAngle(new Vector3(0, 1, 0), -QUAY_LOOK);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 60 });
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2;
  near.add(terrace.group, fill, sun, sun.target);

  // The city material uses this light only for its shadow.
  const citySun = new DirectionalLight();
  citySun.castShadow = true;
  citySun.target.position.set(AHEAD[0] * 6000 + RIGHT[0] * 2600, 200, AHEAD[1] * 6000 + RIGHT[1] * 2600);
  Object.assign(citySun.shadow.camera, { left: -6200, right: 6200, top: 6200, bottom: -6200, near: 1, far: 16000 });
  citySun.shadow.bias = -0.00012;
  far.add(citySun, citySun.target);

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  const last = new Vector3();
  let cityDirty = true, terraceDirty = true;
  const invalidate = () => { cityDirty = terraceDirty = true; };

  return {
    invalidate,
    quality(high: boolean) {
      const size = high ? 2048 : 1024;
      sun.shadow.mapSize.setScalar(size);
      sun.shadow.map?.setSize(size, size);
      citySun.shadow.mapSize.setScalar(size * 2);
      citySun.shadow.map?.setSize(size * 2, size * 2);
      citySun.shadow.normalBias = 1.3 * 12400 / (size * 2);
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
      const key = U.uKeyC.value, sky = U.uSky.value, bounce = U.uBounce.value;
      sun.color.setRGB(key.x, key.y, key.z);
      fill.color.setRGB(sky.x, sky.y, sky.z);
      fill.groundColor.setRGB(bounce.x, bounce.y, bounce.z);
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
      sun.dispose();
      citySun.dispose();
    },
  };
}
