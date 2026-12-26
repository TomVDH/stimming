import { engrave } from './archive.mjs';

export async function connect(frame, message) {
  if (!navigator.gpu) throw Error('This preview requires WebGPU.');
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
  const camera = { ...gg.scope.camera };
  const negative = { ...gg.scope.photos[0] };
  const insert = document.querySelector('#insert');
  let lastPlate, exposure, index, alternate = 1, current;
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
    exposure = -1;
    Object.assign(gg.scope.camera, camera, take.camera);
    Object.assign(gg.scope.photos[0], negative);
    gg.scope.redo();
    gg.brief.trim = [take.in, take.out];
    gg.brief.line = null;
  }
  function show(t, clock = -1, line = null) {
    w.exposeFrame();
    const { id, secs } = current.cut;
    if (current.plates) {
      let n = 0, time = t / secs * current.exposures.reduce((s,x) => s+x,0);
      while (n < current.plates.length-1 && time >= current.exposures[n]) time -= current.exposures[n++];
      if (n !== exposure) {
        exposure = n;
        Object.assign(gg.scope.photos[0], negative, current.plates[n]);
        gg.scope.redo();
      }
    }
    gg.brief.hold = [index, t];
    gg.brief.clock = clock;
    gg.brief.line = line == null ? null : gg.WORDS.findIndex(word => word.cut === id) + line;
    gg.brief.wait = id.startsWith('splash');
    const plate = id === 'symbol:astra' ? Math.min(3, Math.floor(t / secs * 4)) : -1;
    if (lastPlate !== plate) {
      insert.hidden = plate < 0;
      if (plate >= 0) engrave(insert, plate);
      lastPlate = plate;
    }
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
    if (!insert.hidden) c.drawImage(insert, 183, 19, 187, 187);
    return proof;
  }
  return { source, load, show, music, capture, sound: gg.sound };
}
