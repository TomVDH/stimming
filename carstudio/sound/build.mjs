// Builds ../engine-sound.js from the files beside this one: node carstudio/sound/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const at = f => new URL(f, import.meta.url), text = f => readFileSync(at(f), 'utf8');
// The first 16000 bytes hold the pipe's whole response.
const b64 = f => readFileSync(at(f)).subarray(0, 16000).toString('base64');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const work = `${strip(text('engine.mjs'))}\n${strip(text('voice.mjs'))}\nregisterProcessor('car-engine', class extends AudioWorkletProcessor { constructor(o) { super(); this.v = new Voice(sampleRate); Object.assign(this.v.t, o.processorOptions); this.port.onmessage = (e) => Object.assign(this.v.t, e.data); } process(_, out) { this.v.block(out[0]); return true; } });`;
const page = text('attach.js')
  .replace('/*RIDE*/', () => text('ride.js'))
  .replace('/*CORE*/', () => text('core.js'))
  .replace('"WORKLET"', () => JSON.stringify(work))
  .replace('"REF"', () => text('refs.json'))
  .replace('"STOCK"', () => JSON.stringify(b64('stock2.s16')))
  .replace('"OPEN"', () => JSON.stringify(b64('open2.s16')));
// A syntax error stops the build here.
new Function(page);
writeFileSync(at('../engine-sound.js'), page);
console.log(`engine-sound.js ${(page.length / 1000).toFixed(0)} kB`);
