// The quay: the terrace's near layer, its fill light, and the sun's shadows.
// The close rail and distant towers need different shadow scales.
import { Camera, DirectionalLight, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, Mesh, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three';
import { AHEAD, RIGHT } from '../../shared/megacity/roads.js';
import { renderer, U } from './setup.ts';
import { deck, LIGHT_GLSL, LIGHT_U, lightTick } from './sky.ts';
import { camera, EYE, onQuay, QUAY_LOOK } from './view.ts';
import { makeTerrace } from './terrace.ts';

// The terrace's fill light: the sky with its clouds above, the bright water and the deck below.
function makeFill() {
  const target = new WebGLRenderTarget(128, 64, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping });
  target.texture.mapping = EquirectangularReflectionMapping;
  const quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { ...U, ...LIGHT_U }, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`
varying vec2 vUv;
uniform vec3 uBounce;
${LIGHT_GLSL}
void main() {
  // three's equirect runs from atan(z, x).
  float a = (vUv.x - 0.5) * 6.2831853, e = (vUv.y - 0.5) * 3.1415927;
  vec3 d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e));
  vec3 up = cloudy(normalize(vec3(d.x, max(d.y, 0.004), d.z)));
  vec3 down = mix(hazeAt(d, vec3(0.0)) * 0.6, uBounce * 0.7, smoothstep(0.0, 0.35, -d.y));
  // Bright haze and cloud round the bay grey the fill: clear shade alone goes cobalt.
  vec3 c = d.y > 0.0 ? up : down;
  gl_FragColor = vec4(mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), 0.45), 1.0);
}`,
  }));
  quad.frustumCulled = false;
  const flat = new Camera(), pmrem = new PMREMGenerator(renderer);
  let out: WebGLRenderTarget | null = null;
  return {
    update() {
      const keep = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(quad, flat);
      renderer.setRenderTarget(keep);
      out = pmrem.fromEquirectangular(target.texture, out);
      return out.texture;
    },
    dispose() { target.dispose(); out?.dispose(); pmrem.dispose(); quad.geometry.dispose(); (quad.material as ShaderMaterial).dispose(); },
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
  let cityDirty = true, terraceDirty = true, tick = -1, settled = false;
  const invalidate = () => { cityDirty = terraceDirty = true; tick = -1; };

  return {
    citySun,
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
      // The fill waits for the clouds' small map to stand still, then takes it once more.
      if (tick !== lightTick.n || !settled) { near.environment = fill.update(); tick = lightTick.n; settled = deck.domeSettled(); }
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
