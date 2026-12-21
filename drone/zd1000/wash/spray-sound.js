import { WALL, partAt } from './layout.js';

// Impact frequency, resonance and level.
const MATERIAL = {
  glass: [2150, 0.8, 0.17],
  mullion: [460, 3.2, 0.31],
  spandrel: [880, 1.1, 0.22],
  blank: [610, 0.7, 0.21],
  air: [1200, 1, 0]
};
const PRESSURE = { pencil: 1.3, fan: 1, wide: 0.76, turbo: 1.13 };

function impact(shot) {
  if (!shot) return 'air';
  const [x, y] = shot.hit;
  const h = y - Math.floor(y / WALL.floor) * WALL.floor;
  if (h < 0.04 || WALL.floor - h < 0.04 || (h >= WALL.sill - 0.14 && h <= WALL.sill)) return 'mullion';
  return partAt(x, y);
}

export function createSpraySound(kit) {
  let voice = null;
  function start(ac) {
    const noise = ac.createBufferSource(), pan = ac.createStereoPanner();
    noise.buffer = kit.noise;
    noise.loop = true;
    pan.connect(kit.out);
    function band(type) {
      const filter = ac.createBiquadFilter(), gain = ac.createGain();
      filter.type = type;
      gain.gain.value = 0;
      noise.connect(filter).connect(gain).connect(pan);
      return { filter, gain: gain.gain };
    }
    const hiss = band('highpass'), splash = band('bandpass'), pump = band('lowpass');
    pump.filter.frequency.value = 185;
    pump.filter.Q.value = 4;
    noise.start();
    return { noise, pan, hiss, splash, pump };
  }

  function stop() {
    if (!voice) return;
    const { noise, pan, hiss, splash, pump } = voice;
    voice = null;
    const t = noise.context.currentTime;
    for (const layer of [hiss, splash, pump]) layer.gain.setTargetAtTime(0, t, 0.035);
    noise.onended = () => pan.disconnect();
    noise.stop(t + 0.2);
  }

  function update(on, shot, tip, stereo) {
    const ac = kit.live();
    if (!on || !ac) return stop();
    voice ??= start(ac);
    const { pan, hiss, splash, pump } = voice;
    const t = ac.currentTime, pressure = PRESSURE[tip];
    const [hz, q, level] = MATERIAL[impact(shot)];
    const pulse = tip === 'turbo' ? 1 + 0.12 * Math.sin(t * 16) : 1;
    pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, stereo)), t, 0.05);
    pump.gain.setTargetAtTime(0.23 * pressure, t, 0.08);
    hiss.filter.frequency.setTargetAtTime(3300 * pressure, t, 0.04);
    hiss.gain.setTargetAtTime(0.054 * pressure, t, 0.02);
    splash.filter.frequency.setTargetAtTime(hz * pressure * pulse, t, 0.014);
    splash.filter.Q.setTargetAtTime(q, t, 0.014);
    splash.gain.setTargetAtTime(level * pulse, t, 0.025);
  }
  return { update, stop };
}
