import * as THREE from 'three';
import { Color, Matrix4, ShaderMaterial, Vector2, Vector3 } from 'three';
import type { DepthTexture, PerspectiveCamera, WebGLRenderer, WebGLRenderTarget } from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { quality, reduced } from '../../../shared/stim.js';
import { makeCloudDeck, OVER_GLSL } from '../../../shared/clouddeck.js';
import { makeSkyBakeGL, SKYBAKE_GLSL } from '../../../shared/atmosphere-gl.js';
import { FOG_VOLUME } from '../../../shared/fogvolume.js';
import { makeConditions } from '../../../shared/conditions.js';
import { makeSkyWeather } from '../../../shared/system-skyweather.js';
import { banks, cloud, renderer, weather } from '../setup.ts';
import { fog, SKY_GLSL, skyU } from '../sky/haze.ts';

// The cuts can blur the scene before the banks draw.
const depth = { value: null as DepthTexture | null };
export function makeDepthTap(): Pass {
  class Tap extends Pass {
    constructor() { super(); this.needsSwap = false; }
    render(_r: WebGLRenderer, _w: WebGLRenderTarget, read: WebGLRenderTarget): void {
      depth.value = read.depthTexture;
    }
  }
  return new Tap();
}

export function makeMist(camera: PerspectiveCamera): Pass {
  const air = makeSkyBakeGL(THREE, renderer, { width: 96, height: 64 });
  const deck = makeCloudDeck(THREE, renderer, {
    dome: [64, 24],
    sky: {
      glsl: `${SKYBAKE_GLSL}\n${SKY_GLSL}\nvec3 cdSky(vec3 d) { return skyColor(d); }`,
      u: { ...air.u, ...skyU },
    },
  });
  const wx = makeConditions({ direction: { x: -0.96, z: -0.28 } });
  const env = makeSkyWeather({ weather: wx });
  const drift = new Vector2(), dir = new Vector3();
  let time = 0, last = 0, sunlight = -1;
  env.join({
    clouddeck: now => {
      deck.set(cloud);
      deck.move(time, now.cloudTravel);
      const glow = skyU.uWarm.value.r;
      // Keep the deck's temporal samples between small changes of sunlight.
      if (sunlight === glow || (glow > 0 && Math.abs(sunlight - glow) < 0.025)) return;
      if (sunlight < 0) air.render({ dir: skyU.uSun.value.toArray() });
      sunlight = glow;
      dir.copy(skyU.uSun.value);
      dir.y = 0.055 + glow * 0.05;
      deck.light({ dir: dir.normalize().toArray(), gain: 0.138 + glow * 0.85,
        night: [0.011, 0.017, 0.041], haze: 0.016, hazeKm: 1.2 });
    },
    fog: (now, dt) => {
      if (now.wind) drift.set(drift.x + now.wind.x * dt, drift.y + now.wind.z * dt);
    },
  });
  const u = {
    ...deck.overU, tDepth: depth, tScene: { value: null as THREE.Texture | null },
    inv: { value: new Matrix4() }, world: { value: camera.matrixWorld },
    eye: { value: camera.position }, drift: { value: drift }, sun: skyU.uSun,
    warm: skyU.uWarm, mist: { value: new Color() }, density: { value: 0 },
    top: { value: 0 }, steps: { value: 0 }, scatter: { value: 0 }, flash: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tDepth, tScene;
      uniform mat4 inv, world;
      uniform vec3 eye, sun, warm, mist;
      uniform vec2 drift;
      uniform float density, top, steps, scatter, flash;
      ${OVER_GLSL}
      ${FOG_VOLUME}
      // The valley inversion sits below the summit pads.
      float fvSigma(vec3 p) {
        float floorY = 100. + 135. * fvFbm((p.xz - drift) / 340.);
        vec3 q = vec3(p.x * 3., (p.y - floorY) * 1.3, p.z * 3.);
        return fvSea(q, drift * 3.) * density;
      }
      void main() {
        float z = texture2D(tDepth, vUv).r;
        vec3 c = texture2D(tScene, vUv).rgb;
        if (z == 1.) {
          gl_FragColor = vec4(cdOver(c, vUv), 1.);
          return;
        }
        vec4 v = inv * vec4(vUv * 2. - 1., z * 2. - 1., 1.);
        vec3 d = normalize(mat3(world) * v.xyz);
        vec3 light = fvLight(d, sun, mist, warm * scatter, sun, flash);
        float jitter = 0.38 + 0.24 * fvHash(gl_FragCoord.xy);
        vec4 f = fvMarch(eye, d, length(v.xyz) / v.w, jitter, top, steps, light);
        gl_FragColor = vec4(c * f.a + f.rgb, 1.);
      }`,
  });
  const quad = new FullScreenQuad(material);
  class MistPass extends Pass {
    setSize(): void {
      const high = quality() === 'high';
      deck.quality(high ? 0.42 : 0.32, high ? 34 : 24);
    }
    render(r: WebGLRenderer, write: WebGLRenderTarget, read: WebGLRenderTarget): void {
      const now = performance.now();
      if (!reduced() && last) time += Math.min(0.1, (now - last) / 1000);
      last = now;
      wx.set(weather);
      env.to(time);
      deck.view(camera);
      u.tScene.value = read.texture;
      u.inv.value.copy(camera.projectionMatrixInverse);
      u.mist.value.copy(fog.color);
      u.density.value = banks.density * (1 + weather.fog * 4);
      u.top.value = banks.top;
      u.steps.value = banks.marchSteps;
      u.scatter.value = banks.sun;
      u.flash.value = banks.flash;
      r.setRenderTarget(this.renderToScreen ? null : write);
      quad.render(r);
    }
    dispose(): void {
      deck.dispose();
      air.dispose();
      quad.dispose();
      material.dispose();
    }
  }
  return new MistPass();
}
