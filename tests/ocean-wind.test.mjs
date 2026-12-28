import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, LinearMipmapLinearFilter } from 'three';
import { OCEAN_M as N } from '../shared/ocean.js';
import { seaWind, windSpectrum, WIND_BANDS } from '../shared/ocean-wind.js';
import { createWaterscape } from '../shared/waterscape.js';
import { SEA_FX, seaIdle } from '../shared/water-fx.js';

const tile = () => new Float32Array(N * N * 4);

test('wind bands meet at 1.2 m, carry only downwind modes and report their slope variance', () => {
  const tau = 2 * Math.PI;
  assert.equal(WIND_BANDS[0].kMin, tau / 7);
  assert.equal(WIND_BANDS[0].kMax, tau / 1.2);
  assert.equal(WIND_BANDS[1].kMin, WIND_BANDS[0].kMax);
  for (const turn of [0, 90, -150]) for (const band of [0, 1]) {
    const wind = seaWind(0.85, 1, turn), data = tile();
    const { size, kMin, kMax } = WIND_BANDS[band];
    const variance = windSpectrum(data, band, wind);
    const k = i => (i < N / 2 ? i : i - N) * (tau / size);
    let total = 0;
    for (let i = 0; i < N * N; i++) {
      const power = data[4 * i] ** 2 + data[4 * i + 1] ** 2;
      if (!power) continue;
      const x = k(i % N), z = k(Math.floor(i / N));
      assert.ok(x * wind.x + z * wind.z > 0);
      assert.ok(Math.hypot(x, z) >= kMin && Math.hypot(x, z) < kMax);
      total += 2 * (x * x + z * z) * power;
    }
    assert.ok(total > 0 && Math.abs(total - variance) < 1e-8);
  }
});

test('a rising wind adds energy without rerolling phases, and a lull clears both bands', () => {
  const along = seaWind(0.4, 1, 0), across = seaWind(0.4, 1, 90);
  assert.ok(Math.abs(along.x * across.x + along.z * across.z) < 1e-12);
  for (const band of [0, 1]) {
    const a = tile(), b = tile();
    const moderate = windSpectrum(a, band, along);
    assert.ok(windSpectrum(b, band, seaWind(0.85, 1, 0)) > moderate);
    for (let i = 0; i < a.length; i += 4) {
      if (!a[i]) continue;
      const phase = d => Math.atan2(d[i + 1], d[i]);
      assert.ok(Math.abs(phase(a) - phase(b)) < 1e-6);
    }
    assert.equal(windSpectrum(b, band, seaWind(0.85, 0, 0)), 0);
    assert.deepEqual(b, tile());
    windSpectrum(b, band, along);
    assert.deepEqual(a, b);
  }
});

test('v34 round trip keeps the long waves and skips the ripple transform when off', () => {
  const phases = [];
  let target = null, passes = 0, keep;
  const renderer = {
    extensions: { has: () => true }, domElement: { height: 1200 },
    getRenderTarget: () => target, setRenderTarget: t => { target = t; },
    render(scene) {
      ++passes;
      const u = scene.children[0].material.uniforms;
      if (u.uH0) phases.push([u.uSize.value, u.uTime.value, u.uH0.value.image.data.slice()]);
      if (u.uKeep) keep = u.uKeep.value;
    },
  };
  const sea = createWaterscape(renderer, { fine: true, pinch: true });
  const camera = new PerspectiveCamera(60, 1, 1, 2000);
  const sample = action => {
    phases.length = passes = 0;
    action();
    assert.equal(target, null);
    return phases.map(([size, time]) => [size, time]);
  };
  try {
    const original = sample(() => sea.step(2, camera));
    assert.equal(passes, 46);
    assert.deepEqual(original, [[1320, 2], [220, 2], [44, 2]]);
    const baseline = phases.slice(), height = sea.state.hero;
    assert.deepEqual(sample(() => sea.set({ windWaves: 1, windTurn: 45 })),
      [[1320, 2], [220, 2], [44, -2], [8.8, -2]]);
    assert.equal(keep, 0);
    assert.deepEqual(phases.slice(0, 2), baseline.slice(0, 2));
    assert.equal(sea.state.hero, height);
    const u = sea.uniforms();
    assert.equal(u.uRipple.value.minFilter, LinearMipmapLinearFilter);
    assert.equal(u.uRipple.value.generateMipmaps, true);
    sea.step(0.25, camera);
    assert.equal(u.uWind.value.w, 0.6 * u.uWind.value.z * 0.25);
    assert.equal(u.uFocal.value, 600 * camera.projectionMatrix.elements[5]);
    sample(() => sea.set({ windGain: 0 }));
    assert.equal(passes, 46);
    assert.equal(sea.rippleBackend, 'Off');
    assert.equal(u.uGust.value.x, 0);
    assert.equal(u.uGust.value.z, 0);
    sample(() => sea.set({ windWaves: 0 }));
    assert.equal(keep, 0);
    assert.equal(passes, 46);
    assert.deepEqual(phases.map(p => p[2]), baseline.map(p => p[2]));
    assert.equal(sea.uniforms().uRipple, undefined);
  } finally { sea.dispose(); }
});

test('only the v35b sea exposes local wind controls', () => {
  assert.equal(SEA_FX.defaults.windWaves, 0);
  for (const key of ['windGain', 'windTurn', 'gusts']) {
    assert.ok(seaIdle(key, SEA_FX.defaults));
    assert.ok(!seaIdle(key, { ...SEA_FX.defaults, windWaves: 1 }));
    assert.ok(seaIdle(key, { ...SEA_FX.defaults, windWaves: 1, engine: 1 }));
  }
});
