import { audioKit, sound } from '../../shared/stim.js';
import { diveSound, MIX, MIX_KEY, readMix } from './sound.js';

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
    out.value = values[key].toFixed(step >= 1 ? 0 : 2);
    input.style.setProperty('--v', `${100 * (values[key] - min) / (max - min)}%`);
  };
  input.oninput = () => {
    values[key] = input.valueAsNumber;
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
slider('hull', 'hullLevel', 'Hull rattle');
slider('hull', 'panels', 'Panels');
slider('hull', 'fittings', 'Fittings');
slider('hull', 'vibration', 'Vibration');
slider('conditions', 'speed', 'Speed', 0, 1, 0.01);
slider('conditions', 'load', 'Load', 0, 1, 0.01);
slider('conditions', 'depth', 'Depth', 0, 1, 0.01);
slider('storm', 'crack', 'Crack');
slider('storm', 'roll', 'Roll');

const canvas = document.querySelector('canvas')!, ctx = canvas.getContext('2d')!;
const samples = new Float32Array(2048);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let meter: AnalyserNode | undefined, timer = 0, jolt = -10;
let mode: 'wind' | 'cabin' | null = null;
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
  jolt = -10;
  snd.hide();
  sound.set(false);
  samples.fill(0);
  trace();
  el('status').textContent = 'Stopped';
  for (const id of ['wind', 'cabin']) el(id).setAttribute('aria-pressed', 'false');
}
function tick() {
  if (!mode && !snd.busy) return stop();
  const t = kit.ac!.currentTime;
  if (mode) {
    const stress = mode === 'wind' ? 0 : test.load;
    const shake = stress * (0.5 + 0.42 * Math.sin(t * 2.1)) + Math.exp(-6 * (t - jolt));
    snd.update(7 * test.speed, test.depth, stress, mode === 'wind' ? 0 : shake, mode === 'wind');
  }
  if (!still.matches) { meter?.getFloatTimeDomainData(samples); trace(); }
}
function play(next: typeof mode, distance?: number) {
  if (!sound.on) sound.set(true);
  if (!kit.ac || !kit.out) { el('status').textContent = 'Audio unavailable'; return; }
  if (!meter) {
    meter = kit.ac.createAnalyser();
    kit.out.connect(meter);
  }
  mode = next;
  if (distance) snd.thunder(distance, 1, 0, true);
  else if (next === 'wind') snd.cancel();
  el('status').textContent = mode === 'wind' ? 'Wind' : mode ? 'Cabin' : 'Thunder';
  for (const id of ['wind', 'cabin']) el(id).setAttribute('aria-pressed', String(id === mode));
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
button('storm', 'Near strike', () => play(mode, 3));
button('storm', 'Far strike', () => play(mode, 32));
el('wind').onclick = () => play('wind');
el('cabin').onclick = () => play('cabin');
el('stop').onclick = stop;
el('reset').onclick = () => {
  Object.assign(mix, MIX);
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
