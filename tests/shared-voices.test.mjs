import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoices, jit, level, toneVoices } from '../shared/voices.js';

function makeMockKit({ hasPanner = true } = {}) {
  let now = 1;
  const stops = [];
  const disconnects = [];
  let lastIdleCheck = null;

  const makeParam = v => ({
    value: v,
    calls: [],
    setValueAtTime(val, t) { this.value = val; this.calls.push(['set', val, t]); },
    linearRampToValueAtTime(val, t) { this.value = val; this.calls.push(['lin', val, t]); },
    exponentialRampToValueAtTime(val, t) { this.value = val; this.calls.push(['exp', val, t]); },
  });

  const makeNode = (kind, extra = {}) => ({
    kind,
    ...extra,
    connectedTo: [],
    connect(dst) { this.connectedTo.push(dst); return dst; },
    stop() { stops.push(kind); },
    disconnect() { disconnects.push(kind); },
  });

  const out = makeNode('master');
  const ac = {
    get currentTime() { return now; },
    set currentTime(t) { now = t; },
    createGain: () => makeNode('gain', { gain: makeParam(1) }),
    createBiquadFilter: () => makeNode('filter', { type: 'lowpass', Q: makeParam(1), frequency: makeParam(1000) }),
    createOscillator: () => makeNode('osc', { type: 'sine', frequency: makeParam(440), startCalls: [], start(t) { this.startCalls.push(t); } }),
    createBufferSource: () => makeNode('buf', { buffer: null, loop: false, playbackRate: makeParam(1), startCalls: [], start(t, o) { this.startCalls.push([t, o]); } }),
    ...(hasPanner ? { createStereoPanner: () => makeNode('panner', { pan: makeParam(0) }) } : {}),
  };

  let isLive = true;
  const kit = {
    ac,
    out,
    noise: { duration: 1 },
    live: () => (isLive ? ac : null),
    setLive: v => { isLive = v; },
    rest(fn) { lastIdleCheck = fn; },
    get idleCheck() { return lastIdleCheck; },
    tone: async () => null,
    stops,
    disconnects,
  };
  return kit;
}

test('jit and level scale cleanly and clamp within bounds', () => {
  for (let i = 0; i < 20; i++) {
    const v = jit(100, 0.1);
    assert.ok(v >= 90 && v <= 110);
  }
  assert.equal(level(0, 0, 10), 0);
  assert.equal(level(5, 0, 10), 0.5);
  assert.equal(level(25, 0, 10), 1);
  assert.equal(level(-4, 0, 10), 0);
});

test('toneVoices retries after null and caches once unlocked', async () => {
  let unlocked = false;
  let builds = 0;
  const load = toneVoices({
    tone: async () => (unlocked ? { Synth: function Synth() {} } : null),
  }, T => {
    builds++;
    return { synth: new T.Synth() };
  });

  assert.equal(await load(), null);
  assert.equal(builds, 0);

  unlocked = true;
  const first = await load();
  const second = await load();
  assert.ok(first?.synth);
  assert.equal(first, second);
  assert.equal(builds, 1);
});

test('createVoices manages buses, bursts, oscs, maxVoices eviction, pruning, and stopAll', () => {
  const kit = makeMockKit({ hasPanner: true });
  const v = createVoices(kit, { maxVoices: 2 });

  const b = v.bus(2.5, 0.4);
  assert.ok(b?.panner);
  assert.equal(b.panner.pan.value, 1);

  const hit = v.burst({ freq: 800, freqEnd: 200, dur: 0.2, pan: -0.5, kind: 'pop' });
  assert.ok(hit);
  assert.equal(v.count('pop'), 1);
  assert.equal(v.pending(), true);
  assert.equal(kit.idleCheck(), false);

  v.osc({ type: 'triangle', freq: 330, freqEnd: 110, dur: 0.3, kind: 'ping' });
  v.osc({ freq: 440, dur: 0.4, kind: 'ping' });
  // maxVoices = 2 evicted the oldest voice ('pop') and dropped its nodes.
  assert.equal(v.count(), 2);
  assert.equal(v.count('pop'), 0);
  assert.ok(kit.stops.includes('buf'));

  kit.ac.currentTime = 2;
  assert.equal(v.pending(), false);
  assert.equal(v.count(), 0);
  assert.equal(kit.idleCheck(), true);

  v.burst({ dur: 0.5 });
  assert.equal(v.count(), 1);
  v.stopAll();
  assert.equal(v.count(), 0);

  kit.setLive(false);
  assert.equal(v.burst(), null);
  assert.equal(v.osc(), null);

  const noPanKit = makeMockKit({ hasPanner: false });
  const noPan = createVoices(noPanKit).bus(0.5, 0.8);
  assert.ok(noPan);
  assert.equal(noPan.panner, null);
  assert.equal(noPan.gain.connectedTo[0], noPanKit.out);
});
