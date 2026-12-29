// The Shader bench scenes keep their contract (shaderbench/scenes/types.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH } from '../shaderbench/cards.js';

// three's WebGPU build reads `self` as it loads.
globalThis.self ??= globalThis;
const { PerspectiveCamera, Vector3 } = await import('three/webgpu');
const { makeCamera, MOVES, SCENES } = await import('../shaderbench/scenes/index.js');
const { makePlain } = await import('../shaderbench/scenes/plain.js');

const FIELDS = ['id', 'group', 'background', 'environment', 'near', 'far', 'knobs', 'views', 'lights', 'set', 'update', 'prepare', 'ready', 'dispose'];

test('each scene lists every card that opens on it', () => {
  for (const scene of Object.values(SCENES)) {
    const missing = Object.keys(BENCH).filter(id => BENCH[id].scene === scene.name && !scene.cards.includes(id));
    assert.deepEqual(missing, [], `${scene.name}: missing cards`);
  }
});

test('a scene has every field, three views and named lights', () => {
  const s = makePlain(null);
  for (const f of FIELDS) assert.ok(f in s, f);
  for (const v of ['wide', 'medium', 'close']) assert.equal(s.views[v].eye.length, 3);
  for (const l of Object.values(s.lights())) assert.ok(l.at.length === 3 && l.colour.length === 3);
  s.dispose();
});

test('every move and drag stays inside the view limits', () => {
  const s = makePlain(null), c = new PerspectiveCamera(40, 16 / 9, 0.1, 100), cam = makeCamera(c, s);
  const v = s.views.wide, ahead = new Vector3(...v.target).sub(new Vector3(...v.eye)).normalize();
  for (const m of MOVES) {
    cam.move(m);
    for (let i = 0; i < 400; i++) {
      cam.advance(0.1, 1);
      cam.drag(40, 25, 600);
      cam.pose();
      const d = c.getWorldDirection(new Vector3());
      // An orbit turns the eye round the target, so its turn adds to the look.
      const most = (m === 'orbit' ? 1.8 : 1) * v.yaw + v.pitch + 1;
      assert.ok(d.angleTo(ahead) * 180 / Math.PI <= most, `${m} at ${i}`);
      assert.ok(Number.isFinite(c.position.x + c.fov));
    }
  }
});
