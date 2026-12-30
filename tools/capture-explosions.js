// Run on the local Shader bench home. See bake-explosions.mjs.
import { BENCH } from '../shaderbench/cards.js';
import { startValues } from '../shaderbench/values.js';
import { clipSeconds } from '../shaderbench/explosionclips.js';

/** Step the card once per video frame. Frame timing is independent of render speed. */
async function capture(card, canvas, seconds) {
  const chunks = [];
  let error;
  const encoder = new VideoEncoder({
    output(chunk) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      chunks.push(data);
    },
    error(e) { error = e; },
  });
  try {
    encoder.configure({ codec: 'avc1.640028', avc: { format: 'annexb' }, width: canvas.width, height: canvas.height,
      framerate: 30, bitrate: 6000000, latencyMode: 'realtime' });
    for (let i = 0; i < seconds * 30; i++) {
      if (error) throw error;
      if (encoder.encodeQueueSize > 5) await encoder.flush();
      // Advance the water and ground clocks as well as the gas.
      card.step();
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / 30) });
      try { encoder.encode(frame, { keyFrame: i % 30 === 0 }); } finally { frame.close(); }
    }
    await encoder.flush();
    if (error) throw error;
    return new Blob(chunks);
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
}

/** Resume missing previews, using each kind's default renderer. */
export async function bake(url) {
  const bench = BENCH.explosion, start = startValues('explosion');
  const pending = await (await fetch(url)).json();
  const order = ['desert', 'blowout', 'oil', 'rocket', ...pending];
  let card, canvas, key;
  try {
    for (const kind of new Set(order.filter(k => pending.includes(k)))) {
      document.title = `Baking ${kind} · Shader bench`;
      const v = { ...start, ...bench.picks[0].loads[kind], kind, live: true };
      if (key !== bench.key(v)) {
        card?.dispose();
        canvas = document.createElement('canvas');
        key = bench.key(v);
        card = await (await bench.load(v)).make(canvas, { backend: v.backend });
        const size = 960 / Math.min(devicePixelRatio, 1.5);
        card.size(size, size);
      }
      card.set(v);
      card.again();
      const data = await capture(card, canvas, clipSeconds(kind));
      const response = await fetch(`${url}/${kind}`, { method: 'POST', body: data });
      if (!response.ok) throw new Error(`${kind}: ${response.status}`);
    }
    document.title = 'Bakes complete · Shader bench';
  } finally { card?.dispose(); }
}
