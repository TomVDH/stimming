import { aperture } from './remaster.mjs';
import { exposeRecord, register } from './ring.mjs';

export async function connect(frame, message, solo, remaster) {
  if (!navigator.gpu) throw Error('This preview requires WebGPU.');
  if (remaster) return connectOriginal(frame, message);
  const {production} = await import('./production.mjs');
  const screen = document.querySelector('#negative');
  const astra = await production(screen);
  const reference = solo ? null : await connectOriginal(frame,message);
  let own;
  return {
    source: reference?.source,
    sound: reference?.sound,
    music: reel => reference?.music(reel),
    load(take, track) {
      own = !!take.cut.scene;
      screen.hidden = !own;
      if (own) astra.load(take);
      else reference.load(take,track);
    },
    show(t,clock,line) {
      if (!own) return reference.show(t,clock,line);
      reference?.score(clock);
      astra.show(t,line,clock>=0);
    },
    capture: () => own ? astra.capture() : reference.capture()
  };
}

async function connectOriginal(frame, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) message.textContent = `Retrying WebGPU (${attempt + 1}/3)…`;
    frame.src = `./screen.html?qa&planet&try=${attempt}`;
    const start = performance.now();
    while (performance.now() - start < 45000) {
      await new Promise(r => setTimeout(r, 100));
      const w = frame.contentWindow;
      if (!w.location.search.includes(`try=${attempt}`)) continue;
      if (w.startError || w.__gg?.backend === 'webgl2') break;
      const canvas = w.document.querySelector('.stage canvas.on');
      if (w.__gg?.brief && !w.__gg.brief.wait && canvas?.dataset.backend === 'webgpu') {
        w.__gg.sound.set(false);
        return projector(w.__gg, canvas);
      }
    }
  }
  throw Error('WebGPU did not start. Check the local server and retry.');
}

function projector(gg, canvas) {
  const w = canvas.ownerDocument.defaultView;
  const source = structuredClone({ CUTS: gg.CUTS, WORDS: gg.WORDS });
  let index, alternate = 1, current;
  const reduced = w.matchMedia('(prefers-reduced-motion: reduce)');
  // Only the screening iframe projects the earlier planet and first remaster.
  const expose = gg.brief.frame.bind(gg.brief);
  gg.brief.frame = (...args) => {
    const shot = expose(...args);
    if (!shot || !current) return shot;
    if (!current.livePlanet) shot.eye.uArchive = 1;
    if (current.opening) shot.shut = aperture(shot.shut, current.opening);
    if (current.livePlanet && shot.photo) exposeRecord(current,shot.photo,reduced.matches);
    return shot;
  };
  const first = gg.CUTS.length;
  function load(take, track) {
    // Alternating slots reset Film even across edits of the same shot.
    alternate = 1 - alternate;
    index = first + alternate;
    current = take;
    gg.CUTS[index] = take.cut;
    // The title renderer measures one strip even on silent frames.
    if (!track.length) track.push({...source.WORDS[0], cut:'unused'});
    gg.WORDS.splice(0, gg.WORDS.length, ...track);
    gg.HAZE.on = take.haze;
    gg.scope.redo();
    gg.brief.trim = [take.in, take.out];
    gg.brief.line = null;
  }
  function show(t, clock = -1, line = null) {
    w.exposeFrame();
    const { id } = current.cut;
    if (current.correction) gg.CUTS[index] = reduced.matches ? current.cut : register(current,t);
    gg.brief.hold = [index, t];
    gg.brief.clock = clock;
    gg.brief.line = line == null ? null : gg.WORDS.findIndex(word => word.cut === id) + line;
    gg.brief.wait = id.startsWith('splash');
  }
  function score(clock) {
    const active = gg.brief.clock >= 0;
    gg.brief.clock = clock;
    if (gg.sound.on && (active || clock >= 0)) w.exposeFrame();
  }
  function music(reel) {
    gg.MUSIC.cuts = reel.marks;
    gg.MUSIC.at = reel.echo;
  }
  async function capture() {
    const proof = document.createElement('canvas');
    proof.width = 416;
    proof.height = 234;
    const c = proof.getContext('2d', {willReadFrequently:true});
    // Read in the renderer's frame, before WebGPU presents the texture.
    for (let attempt = 0; attempt < 10; attempt++) {
      w.exposeFrame();
      const drawn = await new Promise(resolve => w.requestAnimationFrame(() => {
        c.drawImage(canvas, 0, 0, 416, 234);
        resolve(c.getImageData(0, 0, 416, 234).data.some((v,i) => i % 4 !== 3 && v > 15));
      }));
      if (drawn) break;
    }
    return proof;
  }
  return { source, load, show, music, score, capture, sound: gg.sound };
}
