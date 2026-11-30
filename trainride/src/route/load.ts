// Load order: setup runs first.
import '../setup.ts';
import * as THREE from 'three';
import { qs } from '../setup.ts';
import type { Aerial, LineData, RidePack, RouteMeta, Tunnel } from './types.ts';

/* ---------- route ---------- */
// The line from Zurich HB to Murg, traced on OpenStreetMap rails.
// tools/fetch.sh, track.py and build.py bake it; the last 3 km loop back to the start.
// Heights come from the Terrarium tiles (Mapzen, AWS Open Data); beside the line, from swissALTI3D (swisstopo).
// route.png: R and G hold the height in decimetres plus 500 m.
// B is 255 on a lake, else town density up to 250.
async function loadRoute() {
  const opt = (src: string) => new Promise<HTMLImageElement | null>(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const [meta, img, bld, simg, rimg, nimg, fimg, pbin, wimg, tun, line, anImg, afImg, ride] = await Promise.all([
    fetch('route.json').then(r => r.json() as Promise<RouteMeta>),
    new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'route.png'; }),
    // OSM buildings, 8 bytes each; the ride runs without them.
    fetch('buildings.bin').then(r => r.ok ? r.arrayBuffer() : new ArrayBuffer(0)).catch(() => new ArrayBuffer(0)),
    // The near shore's distance map (tools/shore.py); without it the coarse lake flag serves.
    opt('shore.png'),
    // Mapped roads beside the line (tools/roads.py); without it the land has none.
    opt('roads.png'),
    // Fine heights beside the line (tools/near.py); without it the coarse map serves.
    // Dev: ?nonear leaves them out, to compare.
    qs.has('nonear') ? null : opt('near.png'),
    // Farm parcels beside the line (tools/fields.py); without them the invented farms serve.
    // Dev: ?nofields leaves them out, to compare.
    qs.has('nofields') ? null : opt('fields.png'),
    // Car paths on the bigger mapped roads (tools/carpaths.py); without them no cars drive.
    fetch('paths.bin').then(r => r.ok ? r.arrayBuffer() : new ArrayBuffer(0)).catch(() => new ArrayBuffer(0)),
    // Real woods (tools/woods.py); without them the invented woods serve.
    // Dev: ?nowoods leaves them out, to compare.
    qs.has('nowoods') ? null : opt('woods.png'),
    // Tunnels in route metres (tools/tunnels.py); without them the line runs in the open.
    fetch('tunnels.json').then(r => r.ok ? r.json() as Promise<Tunnel[]> : []).catch(() => []),
    // Bridges, roads over the line and its curvature (tools/line.py); without them the line runs straight on its bank.
    fetch('line.json').then(r => r.ok ? r.json() as Promise<LineData> : null).catch(() => null),
    // The aerial photo, near and far (tools/sat.py); without it the land keeps its own colours.
    // Dev: ?noaerial leaves it out, to compare.
    qs.has('noaerial') ? null : opt('sat-near.webp'),
    qs.has('noaerial') ? null : opt('sat-far.webp'),
    // What the engine knows about this line: stations, stretches, set pieces.
    fetch('ride.json').then(r => r.json() as Promise<RidePack>),
  ]);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const n = c.width * c.height, h = new Uint16Array(n), f = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    h[i] = THREE.DataUtils.toHalfFloat((px[i * 4] * 256 + px[i * 4 + 1]) / 10 - 500);
    const b = px[i * 4 + 2];
    f[i * 2] = b === 255 ? 255 : 0;
    f[i * 2 + 1] = b === 255 ? 0 : b;
  }
  // Each column's lake level: the median of its lake texels within 1500 m of the line.
  // A texel on the shore blends in the bank, so one texel alone can stand too high or too low.
  // Columns with no lake near take the nearest column's level.
  const W = c.width, lk = new Float32Array(W).fill(NaN), tb = meta.b;
  for (let i = 0; i < W; i++) {
    const vs: number[] = [];
    for (let j = 0; j < c.height && -400 + 8 * j + tb * j * j < 1500; j++) {
      const k = j * W + i;
      if (px[k * 4 + 2] === 255) vs.push((px[k * 4] * 256 + px[k * 4 + 1]) / 10 - 500);
    }
    if (vs.length) lk[i] = vs.sort((a, b) => a - b)[vs.length >> 1];
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 0, last = NaN; i < W; i++) {
    const k = pass ? W - 1 - i : i;
    if (lk[k] === lk[k]) last = lk[k]; else if (last === last) lk[k] = last;
  }
  for (let i = 0; i < W; i++) if (lk[i] !== lk[i]) lk[i] = -40;
  // Half floats filter on every GPU.
  const lkH = Uint16Array.from(lk, v => THREE.DataUtils.toHalfFloat(v));
  // One byte per texel from an image's red channel.
  const gray = (im: HTMLImageElement) => {
    const c2 = document.createElement('canvas');
    c2.width = im.width; c2.height = im.height;
    const g2 = c2.getContext('2d', { willReadFrequently: true })!;
    g2.drawImage(im, 0, 0);
    const sp = g2.getImageData(0, 0, im.width, im.height).data, o = new Uint8Array(im.width * im.height);
    for (let i = 0; i < o.length; i++) o[i] = sp[i * 4];
    return o;
  };
  // A GPU with small textures gets a narrower map: each texel keeps the lowest of those it covers.
  const gl = document.createElement('canvas').getContext('webgl2'), maxW = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096;
  const fit = (a: Uint8Array<ArrayBuffer>, w: number, hh: number): [Uint8Array<ArrayBuffer>, number] => {
    let k = 1;
    while (w / k > maxW) k *= 2;
    if (k === 1) return [a, w];
    const o = new Uint8Array(w / k * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w / k; x++) { let m = 255; for (let q = 0; q < k; q++) m = Math.min(m, a[y * w + x * k + q]); o[y * w / k + x] = m; }
    return [o, w / k];
  };
  // The shore map.
  let sh: Uint8Array<ArrayBuffer> | null = null, sw = 0, rd: Uint8Array<ArrayBuffer> | null = null, rw = 0;
  if (simg) [sh, sw] = fit(gray(simg), simg.width, simg.height);
  // The road map comes as two halves, one over the other; they join end to end.
  if (rimg) {
    const a = gray(rimg), w = rimg.width, hh = rimg.height / 2, j = new Uint8Array(w * 2 * hh);
    for (let y = 0; y < hh; y++) { j.set(a.subarray(y * w, y * w + w), y * w * 2); j.set(a.subarray((y + hh) * w, (y + hh) * w + w), y * w * 2 + w); }
    [rd, rw] = fit(j, w * 2, hh);
  }
  // The fine heights pack as the route map does; a GPU with small textures goes without them.
  let nr: Uint16Array<ArrayBuffer> | null = null, nw = 0;
  if (nimg && nimg.width <= maxW) {
    const c3 = document.createElement('canvas');
    c3.width = nimg.width; c3.height = nimg.height;
    const g3 = c3.getContext('2d', { willReadFrequently: true })!;
    g3.drawImage(nimg, 0, 0);
    const np = g3.getImageData(0, 0, nimg.width, nimg.height).data;
    nw = nimg.width;
    nr = new Uint16Array(nw * nimg.height);
    for (let i = 0; i < nr.length; i++) nr[i] = THREE.DataUtils.toHalfFloat((np[i * 4] * 256 + np[i * 4 + 1]) / 10 - 500);
  }
  // The parcel map keeps its RGBA bytes; a GPU with small textures goes without it.
  let fd: Uint8Array<ArrayBuffer> | null = null, fw = 0;
  if (fimg && fimg.width <= maxW) {
    const c4 = document.createElement('canvas');
    c4.width = fimg.width; c4.height = fimg.height;
    const g4 = c4.getContext('2d', { willReadFrequently: true })!;
    g4.drawImage(fimg, 0, 0);
    fd = new Uint8Array(g4.getImageData(0, 0, fimg.width, fimg.height).data.buffer);
    fw = fimg.width;
  }
  // The woods map keeps its RGBA bytes too.
  let wd: Uint8Array<ArrayBuffer> | null = null, ww = 0;
  if (wimg && wimg.width <= maxW) {
    const c5 = document.createElement('canvas');
    c5.width = wimg.width; c5.height = wimg.height;
    const g5 = c5.getContext('2d', { willReadFrequently: true })!;
    g5.drawImage(wimg, 0, 0);
    wd = new Uint8Array(g5.getImageData(0, 0, wimg.width, wimg.height).data.buffer);
    ww = wimg.width;
  }
  // An aerial map comes as one image, or as two halves one over the other when wider than 8192.
  // A GPU with small textures gets it at half width or less: each texel averages those it covers.
  const aerial = (im: HTMLImageElement | null, cols: number): Aerial | null => {
    if (!im) return null;
    const c6 = document.createElement('canvas');
    c6.width = im.width; c6.height = im.height;
    const g6 = c6.getContext('2d', { willReadFrequently: true })!;
    g6.drawImage(im, 0, 0);
    const src = g6.getImageData(0, 0, im.width, im.height).data;
    const halves = cols > im.width, rows = halves ? im.height / 2 : im.height;
    let k = 1;
    while (cols / k > maxW) k *= 2;
    const w = Math.floor(cols / k), px = new Uint8Array(w * rows * 4);
    // Full width: whole rows copy across.
    if (k === 1) {
      const w1 = Math.min(cols, im.width);
      for (let y = 0; y < rows; y++) {
        px.set(src.subarray(y * im.width * 4, (y * im.width + w1) * 4), y * w * 4);
        if (halves) px.set(src.subarray((y + rows) * im.width * 4, ((y + rows) * im.width + cols - w1) * 4), (y * w + w1) * 4);
      }
      return { px, w, h: rows };
    }
    for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) for (let ch = 0; ch < 4; ch++) {
      let sum = 0;
      for (let q = 0; q < k; q++) {
        const c = x * k + q, sx = halves && c >= im.width ? c - im.width : c, sy = halves && c >= im.width ? y + rows : y;
        sum += src[(sy * im.width + sx) * 4 + ch];
      }
      px[(y * w + x) * 4 + ch] = sum / k;
    }
    return { px, w, h: rows };
  };
  // The near map has 5 m columns, the far map 10 m: their counts follow the route's length.
  // Without counts in route.json, the near map has 5 m columns and the far map 10 m.
  // Extras a line opts into in ride.json; a line without them asks for no file.
  const walls: number[] = ride.walls ? await fetch('walls.json').then(r => r.ok ? r.json() as Promise<number[]> : []).catch(() => []) : [];
  const gantries: number[] = ride.gantries ? await fetch('gantries.json').then(r => r.ok ? r.json() as Promise<number[]> : []).catch(() => []) : [];
  const trench: number[] = ride.trench ? await fetch('trench.json').then(r => r.ok ? r.json() as Promise<number[]> : []).catch(() => []) : [];
  const aerN = aerial(anImg, meta.aer ? meta.aer[0] : Math.round(meta.L / 5)), aerF = aerial(afImg, meta.aer ? meta.aer[1] : Math.round(meta.L / 10));
  return { meta, ride, walls, gantries, trench, w: c.width, ht: c.height, h, f, lk: lkH, sh, sw, rd, rw, nr, nw, fd, fw, wd, ww, aerN, aerF, tun, line: line || { rail: [], over: [], curve: { ds: 20, k: [] } }, paths: new Uint16Array(pbin.slice(0, pbin.byteLength & ~1)), bld: new Uint8Array(bld.byteLength >= 8 ? bld : new ArrayBuffer(8)) };
}
export const ROUTE = await loadRoute();
export type Route = typeof ROUTE;
