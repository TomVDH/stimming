import { audioKit, sound } from '../../shared/stim.js';
import { diveSound, MIX, MIX_KEY, readMix, STRIKES, type Strike } from './sound.js';
import { LAYERS } from './world.js';

const el = (id: string) => document.getElementById(id)!;
const mix = readMix();
const kit = audioKit({ noiseSeconds: 6 });
const snd = diveSound(kit, mix);
const test = { speed: 0.85, load: 0.75, depth: 0.2 };
const refresh: (() => void)[] = [];
const message = el('message');
function slider(group: string, key: keyof typeof mix | keyof typeof test, title: string, min = 0, max = 2, step = 0.05) {
  const values: Record<string, number> = group === 'conditions' ? test : mix;
  const row = document.createElement('label'), input = document.createElement('input'), out = document.createElement('output');
  row.className = 'sg-slider';
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.setAttribute('aria-label', title);
  const paint = () => {
    input.value = String(values[key]);
    out.value = values[key].toFixed(step >= 1 ? 0 : step < 0.01 ? 3 : 2);
    input.style.setProperty('--v', `${100 * (values[key] - min) / (max - min)}%`);
  };
  input.oninput = () => {
    values[key] = input.valueAsNumber;
    if (key === 'muffle' || key === 'surround') snd.tunePod();
    if (values === mix) message.textContent = 'Unsaved mix';
    paint();
  };
  refresh.push(paint);
  paint();
  row.append(title, input, out);
  el(group).append(row);
}
slider('air', 'windLevel', 'Level', 0, 3);
slider('air', 'windCenter', 'Centre (Hz)', 50, 650, 5);
slider('air', 'windCut', 'Cutoff (Hz)', 100, 1600, 5);
slider('air', 'windQ', 'Resonance', 0.2, 5);
slider('air', 'gust', 'Gusts', 0, 1, 0.01);
slider('crossing', 'howl', 'Howl level');
slider('crossing', 'howlPitch', 'Pitch', 0.55, 1.5, 0.01);
slider('crossing', 'howlOpen', 'Openness', 0, 1, 0.01);
slider('hull', 'hullLevel', 'Hull rattle');
slider('hull', 'panels', 'Panels');
slider('hull', 'fittings', 'Fittings');
slider('hull', 'vibration', 'Vibration');
slider('hull', 'rumble', 'Pressure', 0, 2);
slider('hull', 'orbit', 'Orbit rumble', 0, 2);
slider('hull', 'cavity', 'Cavity rattle', 0, 2);
slider('hull', 'creak', 'Metal creak', 0, 2);
slider('hull', 'alarm', 'Master alarm level', 0, 0.3, 0.001);
slider('hull', 'short', 'Electrical short', 0, 1.5, 0.01);
slider('hull', 'muffle', 'Muffling', 0, 1, 0.01);
slider('hull', 'surround', 'Surround', 0, 1, 0.01);
slider('drone', 'echo', 'Echo level', 0, 1, 0.01);
slider('drone', 'echoRate', 'Speed', 0.5, 1.3, 0.01);
slider('drone', 'echoTone', 'Cutoff (Hz)', 200, 6000, 50);
slider('conditions', 'speed', 'Speed', 0, 1, 0.01);
slider('conditions', 'load', 'Load', 0, 1, 0.01);
slider('conditions', 'depth', 'Depth', 0, 1, 0.01);
slider('storm', 'crack', 'Crack');
slider('storm', 'roll', 'Roll');

const canvas = document.querySelector('canvas')!, ctx = canvas.getContext('2d')!;
const samples = new Float32Array(2048);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let meter: AnalyserNode | undefined, timer = 0, jolt = -10;
let mode: 'wind' | 'echo' | 'cabin' | null = null;
const ammonia = LAYERS.find(layer => layer.id === 'ammonia')!;
let crossing: { at: number; distance: number } | null = null;
function trace() {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#354044';
  for (let x = 0; x < width; x += 24) ctx.fillRect(x, height / 2 - 6, 1, 12);
  ctx.strokeStyle = '#63ded1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < width; x++) ctx.lineTo(x, height / 2 - Math.tanh(samples[x] * 9) * 62);
  ctx.stroke();
}
function stop() {
  clearInterval(timer);
  timer = 0;
  mode = null;
  crossing = null;
  el('phase').textContent = '';
  jolt = -10;
  snd.hide();
  sound.set(false);
  samples.fill(0);
  trace();
  el('status').textContent = 'Stopped';
  for (const id of ['wind', 'echo', 'cabin']) el(id).setAttribute('aria-pressed', 'false');
}
function tick() {
  if (!mode && !snd.busy) return stop();
  const t = kit.ac!.currentTime;
  if (mode) {
    const stress = mode === 'cabin' ? test.load : 0;
    const shake = stress * (0.5 + 0.42 * Math.sin(t * 2.1)) + Math.exp(-6 * (t - jolt));
    const speed = 7 * test.speed;
    let altitude: number | undefined;
    if (crossing !== null) {
      const span = ammonia.top - ammonia.bot + 16;
      crossing.distance = (crossing.distance + (t - crossing.at) * speed) % span;
      crossing.at = t;
      altitude = ammonia.top + 8 - crossing.distance;
      const label = !speed ? 'Paused' : altitude > ammonia.top ? 'Approaching' : altitude < ammonia.bot ? 'Leaving' :
        altitude > ammonia.top - 5 ? 'Entering' : altitude < ammonia.bot + 5 ? 'Breaking through' : 'Inside';
      if (phase.textContent !== label) phase.textContent = label;
    }
    const orbit = mode === 'cabin' ? Math.max(0, 1 - test.depth / 0.24) : 0;
    snd.update(speed, test.depth, stress, mode === 'cabin' ? shake : 0, mode === 'cabin' ? undefined : mode, altitude, orbit);
  }
  if (!still.matches) { meter?.getFloatTimeDomainData(samples); trace(); }
}
function play(next: typeof mode, distance?: number, take?: Strike) {
  if (!sound.on) sound.set(true);
  if (!kit.ac || !kit.out) { el('status').textContent = 'Audio unavailable'; return; }
  if (!meter) {
    meter = kit.ac.createAnalyser();
    kit.out.connect(meter);
  }
  mode = next;
  if (!distance) { crossing = null; el('phase').textContent = ''; }
  if (distance) snd.thunder(distance, 1, 0, { preview: true, take });
  else if (next !== 'cabin') snd.cancel();
  el('status').textContent = mode ?? 'Thunder';
  for (const id of ['wind', 'echo', 'cabin']) el(id).setAttribute('aria-pressed', String(id === mode));
  if (!timer) timer = window.setInterval(tick, 33);
  tick();
}
function button(group: string, text: string, click: () => void) {
  const b = document.createElement('button');
  b.className = 'sg-btn';
  b.append(document.createElement('span'));
  b.firstElementChild!.textContent = text;
  b.onclick = click;
  el(group).append(b);
}
button('hull', 'Jolt', () => { play('cabin'); jolt = kit.ac?.currentTime ?? -10; });
button('hull', 'Master alarm', () => {
  play('cabin');
  snd.masterAlarm();
  snd.shortCircuit(2.5);
});
button('conditions', 'Full planet', () => {
  Object.assign(test, { depth: 0, load: 0, speed: 0 });
  refresh.forEach(paint => paint());
  jolt = -10;
  play('cabin');
});
button('hull', 'Deep hold', () => {
  Object.assign(test, { depth: 0.94, load: 0, speed: 0 });
  refresh.forEach(paint => paint());
  jolt = -10;
  play('cabin');
});
button('conditions', 'Quiet cavity', () => {
  Object.assign(test, { depth: 0.6, load: 0, speed: 0 });
  refresh.forEach(paint => paint());
  jolt = -10;
  play('cabin');
});
button('crossing', 'Cross deck', () => {
  play('wind');
  if (kit.ac) crossing = { at: kit.ac.currentTime, distance: 0 };
});
const phase = document.createElement('span');
phase.id = 'phase';
el('crossing').append(phase);
button('storm', 'Close', () => play(mode, 0.5));
button('storm', 'Mid burst', () => {
  play(mode, 5);
  for (const delay of [0.24, 0.58]) snd.thunder(5, 0.85, 0, { preview: true, returning: true, delay });
});
button('storm', 'Far strike', () => play(mode, 32));
el('storm').append(document.createElement('br'));
for (const take of STRIKES) button('storm', take, () => play(mode, 3, take));
el('wind').onclick = () => play('wind');
el('echo').onclick = () => play('echo');
el('cabin').onclick = () => play('cabin');
el('stop').onclick = stop;
el('reset').onclick = () => {
  Object.assign(mix, MIX);
  snd.tunePod();
  refresh.forEach(paint => paint());
  message.textContent = 'Default mix loaded. Save to apply it to the dive.';
};
el('save').onclick = () => {
  try {
    localStorage.setItem(MIX_KEY, JSON.stringify(mix));
    message.textContent = 'Mix saved for Gas giant dive.';
  } catch { message.textContent = 'Browser storage unavailable. Mix not saved.'; }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
addEventListener('pagehide', stop);
trace();
