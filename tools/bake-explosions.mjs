// Run with ffmpeg on PATH. The bench renders; ffmpeg only wraps the frames.
import { createServer } from 'node:http';
import { mkdirSync, existsSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { SHOTS } from '../shaderbench/burstshots.js';
import { clipSeconds } from '../shaderbench/explosionclips.js';

const origin = 'http://localhost:8000', token = randomUUID();
const folder = new URL('../shaderbench/baked/', import.meta.url);
mkdirSync(folder, { recursive: true });
const ids = Object.keys(SHOTS);
// With no arguments, resume missing shots. Named shots replace existing clips only after verification.
const redo = new Set(process.argv.slice(2));
const targeted = redo.size > 0;
for (const id of redo) if (!ids.includes(id)) throw Error(`Unknown shot: ${id}`);
const available = id => existsSync(new URL(`${id}.mp4`, folder));
const todo = () => targeted ? [...redo] : ids.filter(id => !available(id));
const manifest = () => {
  writeFileSync(new URL('index.json', folder), JSON.stringify(ids.filter(available)));
};
function verify(file, id) {
  const info = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=avg_frame_rate,nb_frames,width,height,has_b_frames', '-of', 'json', fileURLToPath(file)]);
  const [s] = JSON.parse(info).streams;
  if (s.width !== 960 || s.height !== 960 || s.has_b_frames || s.avg_frame_rate !== '30/1' || +s.nb_frames !== clipSeconds(id) * 30) {
    throw Error(`Unexpected video format for ${id}: ${info}`);
  }
}
manifest();
let busy = false;
const server = createServer((req, res) => {
  if (req.headers.origin !== origin) return res.writeHead(403).end();
  res.setHeader('Access-Control-Allow-Origin', origin);
  const [auth, id] = req.url.slice(1).split('/');
  if (auth !== token) return res.writeHead(403).end();
  if (req.method === 'GET') return res.end(JSON.stringify(todo()));
  if (req.method !== 'POST' || busy || !todo().includes(id)) return res.writeHead(400).end();
  busy = true;
  const temp = new URL(`${id}.part.mp4`, folder);
  // Annex B loses WebCodecs timestamps. Restore the fixed clock before muxing.
  const mux = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'h264', '-framerate', '30', '-i', 'pipe:0',
    '-an', '-c:v', 'copy', '-bsf:v', 'setts=pts=N/(30*TB):dts=N/(30*TB):duration=1/(30*TB)',
    '-movflags', '+faststart', fileURLToPath(temp)], { stdio: ['pipe', 'ignore', 'inherit'] });
  req.pipe(mux.stdin);
  req.on('aborted', () => mux.kill());
  mux.stdin.on('error', () => mux.kill());
  mux.on('error', err => console.error(err.message));
  mux.on('close', code => {
    busy = false;
    try {
      if (code !== 0 || !req.complete) throw Error(`Could not write ${id}`);
      verify(temp, id);
    } catch (err) {
      console.error(err.message);
      rmSync(temp, { force: true });
      return res.writeHead(500).end();
    }
    renameSync(temp, new URL(`${id}.mp4`, folder));
    redo.delete(id);
    manifest();
    console.log(`${id}: ${todo().length} left`);
    res.end('ok');
    if (!todo().length) server.close();
  });
});
if (todo().length) server.listen(0, '127.0.0.1', () => {
  console.log(`On ${origin}/shaderbench/ run:`);
  console.log(`(await import('../tools/capture-explosions.js')).bake('http://127.0.0.1:${server.address().port}/${token}')`);
});
