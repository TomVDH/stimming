import type { NodeBuilder, RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import { createWetGlassSim } from '../../shared/wetglass-sim.js';
import { makeWetGlassTSL } from '../../shared/wetglass-tsl.js';
import { makeToyFilm } from '../../shared/film-tsl.js';
import { makeTitle } from './brief-tsl.js';
import { makeShip } from './ship-tsl.js';
import { makePhoto } from './photo-tsl.js';
import { makeScope, type Scope } from './scope.js';
import { YEARS, type BriefLook, type BriefPhoto } from './brief.js';
import { makeBurnIn } from '../../shared/burnin-tsl.js';
import { FILTERED, FRAME, INSIDE, OUTSIDE, makeWords } from './words.js';
import type { FilmCamera } from '../../shared/film-gl.js';
import { PH, PW, type RainFrame } from './port.js';
import type { Shader, Strip, Values } from './gpu.js';

type Images = Record<string, Texture>;

interface Backend {
  device: GPUDevice;
  isWebGPUBackend: boolean;
}

export async function openThree(canvas: HTMLCanvasElement) {
  const [GPU, T] = await Promise.all([import('three/webgpu'), import('three/tsl')]);
  const renderer = new GPU.WebGPURenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
  await renderer.init();
  const backend = renderer.backend as unknown as Backend;
  if (!backend.isWebGPUBackend) {
    renderer.dispose();
    throw Error('Three.js WebGPU backend unavailable');
  }
  // The existing film pass already encodes sRGB.
  renderer.outputColorSpace = GPU.LinearSRGBColorSpace;
  renderer.setClearColor(new GPU.Color(0), 0);
  const camera = new GPU.PerspectiveCamera();
  const film = makeToyFilm(T, GPU, renderer, { toy: 'gasgiant', camera, look: null, dist: () => 10 });
  function sampler(image: Texture) {
    if ('isCubeTexture' in image) return T.cubeTexture(image as InstanceType<typeof GPU.CubeTexture>);
    if ('isData3DTexture' in image) return T.texture3D(image as InstanceType<typeof GPU.Data3DTexture>);
    return T.texture(image);
  }

  // Each translated fragment is a Three node. Three assigns all bindings,
  // keeps the texture inputs live and builds the quad's vertex stage.
  class Fragment extends GPU.Node {
    readonly params;
    readonly buffer;
    readonly maps;
    readonly uv = T.screenUV;
    readonly pixel = T.screenCoordinate;
    constructor(readonly name: string, readonly shader: Shader, images: Images) {
      super('vec4');
      this.params = new Float32Array(shader.size * 4);
      this.buffer = shader.size ? T.buffer(this.params, 'vec4', shader.size) : null;
      this.maps = Object.fromEntries(Object.keys(shader.textures).map(key => [key, sampler(images[key])]));
    }
    generate(builder: NodeBuilder) {
      const code = (builder as unknown as { getCodeFromNode(node: unknown, type: string): { code: string } }).getCodeFromNode(this, 'code');
      // Keep dynamic funnel indices in uniform memory. A private copy forces
      // each fragment to initialise the entire 76-vector table.
      let src = this.shader.code;
      if (this.buffer) src = src.replaceAll('unnamed.params', this.buffer.build(builder, 'property') as string);
      for (const [key, map] of Object.entries(this.maps)) {
        src = src.replaceAll(key + 'Tex', map.build(builder, 'property') as string)
          .replaceAll(key + 'Sampler', map.build(builder, 'sampler') as string);
      }
      code.code = src;
      const uv = this.uv.build(builder, 'vec2');
      // March buffers have south at row zero. Screen and wet pane have north.
      const flip = this.name === 'fin' || this.name === 'port';
      return `divePass(${flip ? `vec2f((${uv}).x, 1.0 - (${uv}).y)` : uv}, vec4f(${this.pixel.build(builder, 'vec2')},0,1))`;
    }
  }

  const targets = new Set<RenderTarget>();
  // The project declarations are r170. These target names are from r186.
  const { RenderTarget3D, CubeRenderTarget } = GPU as unknown as {
    RenderTarget3D: new(w: number, h: number, d: number) => RenderTarget;
    CubeRenderTarget: new(w: number) => RenderTarget;
  };
  function target(w: number, h: number, kind: 'frame'|'volume'|'belts'|'swirl'|'wall'|'cards'|'march'|'cube' = 'frame', depth = 1) {
    const rt = kind === 'volume' ? new RenderTarget3D(w, h, depth)
      : kind === 'cube' ? new CubeRenderTarget(w)
      : kind === 'wall' || kind === 'cards' ? new GPU.WebGLArrayRenderTarget(w, h, depth)
      : new GPU.RenderTarget(w, h);
    rt.depthBuffer = false;
    const tex = rt.texture;
    tex.type = ['frame','march','cube'].includes(kind) ? GPU.HalfFloatType : GPU.UnsignedByteType;
    tex.generateMipmaps = kind === 'swirl' || kind === 'belts' || kind === 'cards';
    tex.magFilter = GPU.LinearFilter;
    tex.minFilter = tex.generateMipmaps ? GPU.LinearMipmapLinearFilter : GPU.LinearFilter;
    if (kind === 'cards') tex.format = GPU.RGFormat;
    if (['belts','volume','wall'].includes(kind)) tex.wrapS = GPU.RepeatWrapping;
    if (kind === 'volume') tex.wrapT = GPU.RepeatWrapping;
    if (kind === 'volume') (tex as InstanceType<typeof GPU.Data3DTexture>).wrapR = GPU.RepeatWrapping;
    if (kind === 'march' || kind === 'cube') {
      const distance = tex.clone();
      if (kind === 'cube') distance.format = GPU.RedFormat;
      distance.isRenderTargetTexture = true;
      rt.textures.push(distance);
    }
    targets.add(rt);
    return rt;
  }
  const shaders = new Map<string, Shader>();
  const passes = new Map<string, { node: Fragment; quad: ReturnType<typeof quad> }>();
  function quad(node: InstanceType<typeof GPU.Node>) {
    const material = new GPU.NodeMaterial();
    material.depthTest = material.depthWrite = false;
    material.fragmentNode = node;
    return new GPU.QuadMesh(material) as InstanceType<typeof GPU.QuadMesh> & { material: typeof material };
  }
  function materialFor(name: string, dest: RenderTarget | null, images: Images, weight?: number) {
    const key = weight ? name + 'Strip' : name;
    let pass = passes.get(key);
    if (!pass) {
      const node = new Fragment(name, shaders.get(name)!, images);
      // The cloud shader writes both radiance and first-hit distance.
      const mesh = quad(dest?.textures.length === 2 ? T.outputStruct(node, T.expression('oD', 'vec4')) : node);
      if (weight) {
        const mat = mesh.material;
        mat.transparent = true;
        mat.blending = GPU.CustomBlending;
        mat.blendSrc = GPU.ConstantColorFactor;
        mat.blendDst = GPU.OneFactor;
        mat.blendColor.setScalar(weight);
        mat.blendAlpha = weight;
      }
      pass = { node, quad: mesh };
      passes.set(key, pass);
    }
    return pass;
  }
  function bind(node: Fragment, values: Values, images: Images) {
    node.params.fill(0);
    for (const [key, slot] of Object.entries(node.shader.slots)) {
      const value = values[key];
      if (typeof value === 'number') node.params[slot] = value;
      else if (value && key === 'uLook') {
        for (let i = 0; i < 9; i++) node.params[slot + i + Math.floor(i / 3)] = value[i];
      } else if (value) node.params.set(value, slot);
    }
    for (const [key, map] of Object.entries(node.maps)) map.value = images[key];
  }
  function draw(name: string, dest: RenderTarget | null, values: Values, images: Images, layer = 0, strip?: Strip) {
    const pass = materialFor(name, dest, images, strip?.weight);
    bind(pass.node, values, images);
    if (strip && dest) {
      pass.quad.material.blendColor.setScalar(strip.weight);
      pass.quad.material.blendAlpha = strip.weight;
      dest.scissor.set(0, strip.y, dest.width, strip.height);
      renderer.setScissorTest(true);
      renderer.autoClear = strip.clear;
    }
    renderer.setRenderTarget(dest, layer);
    pass.quad.render(renderer);
    if (strip) {
      renderer.setScissorTest(false);
      renderer.autoClear = true;
    }
  }
  const sim = createWetGlassSim({ haze: [0.075, 0.095, 0.1] });
  sim.layout(PW, PH);
  const glass = makeWetGlassTSL(T, GPU, renderer, sim);
  glass.advance(7, { rain: 0, mist: 0, wind: 0, fog: 0, reduce: true });
  const wet = target(PW, PH);
  let scale = 0, composite: ReturnType<typeof quad> | undefined, port: Fragment | undefined;
  function pane(rain: RainFrame, cabin: Values, scene: Texture) {
    if (scale !== rain.scale) {
      scale = rain.scale;
      const ratio = scale * Math.sqrt(PW * PH) / (870 * 1.2);
      glass.size(PW, PH, PW / ratio, PH / ratio, ratio, rain);
    }
    const images = { uScene: scene };
    if (!port || !composite) {
      // Project straight into the wet pane's sharp RTT. Its default auto-size
      // follows the canvas, but the drop field lives in fixed pane pixels.
      port = new Fragment('port', shaders.get('port')!, images);
      const stage = glass.node(port);
      stage.traverse((child: InstanceType<typeof GPU.Node>) => {
        const rt = child as typeof child & { isRTTNode?: boolean; node: unknown;
          width: number; height: number; setSize(w: number, h: number): void };
        if (rt.isRTTNode && rt.node === port) {
          rt.width = PW;
          rt.height = PH;
          rt.setSize(PW, PH);
        }
      });
      composite = quad(stage);
    }
    bind(port, cabin, images);
    if (rain.dt > 0) glass.advance(rain.dt, { ...rain, rain: rain.rain * scale, mist: rain.mist * scale * scale });
    glass.draw(rain.dt);
    renderer.setRenderTarget(wet);
    composite.render(renderer);
  }
  // A picture goes to Film's frame, or straight to the screen.
  function put(motion: FilmCamera | undefined, paint: (out: RenderTarget | null) => void) {
    if (!motion) return paint(null);
    camera.matrixWorld.fromArray(motion.world);
    camera.matrixWorldInverse.fromArray(motion.view);
    camera.projectionMatrix.fromArray(motion.proj);
    camera.projectionMatrixInverse.fromArray(motion.projInv);
    const now = performance.now();
    paint(film.frame(now) as RenderTarget);
    film.render(now);
  }
  // The briefing's light pass builds at its first use.
  let title: ReturnType<typeof makeTitle> | undefined, scope: ReturnType<typeof makeScope> | undefined, photos: ReturnType<typeof makePhoto> | undefined;
  let lines: ReturnType<typeof makeWords> | undefined, ship: ReturnType<typeof makeShip> | undefined;
  const words = () => lines ??= makeWords(GPU, YEARS);
  const album = () => photos ??= makePhoto(T, GPU, renderer);
  const develop = (photo: BriefPhoto) => album().draw(scope!.plate, photo);
  // On a telescope's picture the camera takes the text too: its blur, lines, grain and filter. Elsewhere the text goes into the finished picture.
  let titles: ReturnType<typeof makeBurnIn> | undefined;
  // True: the digital picture's data lies over the picture on show.
  let captioned = false;
  // True: the text lies over the camera's picture.
  let over = false;
  const ink = () => titles ??= makeBurnIn(T, GPU, renderer, { layers: 2 });
  // The last exposure's second. Its grain stays while letters type on.
  let taken = 0, filtered = false;
  function letter(look: BriefLook, still: boolean) {
    const { plate } = scope!;
    // A filter and a soft lens take light from the letters.
    words().set(ink(), look.words, look.year, plate.width / plate.height, filtered ? FILTERED : INSIDE, still);
    ink().render(plate, taken, still);
  }
  function expose(look: BriefLook | undefined, still: boolean, paint: (out: RenderTarget) => void) {
    const { plate } = scope!;
    if (!look || captioned || over) return paint(plate);
    ink().size(plate.width, plate.height);
    paint(ink().input);
    taken = performance.now() / 1000;
    letter(look, still);
  }
  const show = (look: BriefLook | undefined, still: boolean, paint: (out: RenderTarget | null) => void) => (out: RenderTarget | null) => {
    if (!look) return paint(out);
    const t = ink(), w = out?.width ?? renderer.domElement.width, h = out?.height ?? renderer.domElement.height;
    t.size(w, h);
    paint(t.input);
    if (captioned) photos!.caption(t.input);
    words().set(t, look.words, look.year, w / h, OUTSIDE, still);
    t.render(out, performance.now() / 1000, still);
  };
  // The telescope's camera takes a photograph in place of the live picture.
  function print(photo: BriefPhoto, look: BriefLook, still: boolean, motion?: FilmCamera) {
    const tube = scope!;
    captioned = photo.kind === 2 && !photo.page;
    over = false;
    FRAME.on = !!photo.page && photo.page.how > 0 && photo.page.how < 4;
    expose(look, still, out => album().draw(out, photo));
    put(motion, show(captioned ? look : undefined, still, out => tube.shoot(still, out)));
  }
  return {
    device: backend.device, target, draw, pane, wet, shaders, film, print,
    ship: () => ship ??= makeShip(T, GPU, renderer),
    title: () => title ??= makeTitle(T, GPU, renderer),
    /** Builds the photographs' pass before their first cut. */
    develop,
    // True: the telescope holds its last frame.
    held(shot: Scope, w: number, h: number, still: boolean, motion?: FilmCamera, photo?: BriefPhoto, look?: BriefLook) {
      const tube = scope ??= makeScope(T, GPU, renderer);
      filtered = !!shot.band;
      if (tube.due(shot, w, h)) return false;
      if (photo?.page) {
        // A paper slides at Film's rate. The grain waits for the next exposure.
        expose(look, still, out => album().draw(out, photo));
        put(motion, out => tube.shoot(false, out, true));
        return true;
      }
      if (look && !captioned && !over && words().stale(look.words)) {
        letter(look, still);
        put(motion, out => tube.shoot(false, out, true));
        return true;
      }
      put(motion, show(captioned || over ? look : undefined, still, out => tube.hold(out)));
      return true;
    },
    shoot(values: Values, uScene: Texture, still: boolean, motion?: FilmCamera, look?: BriefLook) {
      const tube = scope!;
      FRAME.on = false;
      captioned = false;
      over = !!look?.over;
      expose(look, still, out => draw('fin', out, values, { uScene }));
      put(motion, show(over ? look : undefined, still, out => tube.shoot(still, out)));
    },
    finish(values: Values, uScene: Texture, still: boolean, motion?: FilmCamera, look?: BriefLook) {
      captioned = FRAME.on = false;
      put(motion, show(look, still, out => draw('fin', out, values, { uScene })));
    },
    async warm(zones: string[], rt: RenderTarget, images: Images) {
      renderer.setRenderTarget(rt);
      try {
        await Promise.all(zones.map(name => {
          const { quad } = materialFor(name, rt, images);
          return renderer.compileAsync(quad, quad.camera);
        }));
      } finally { renderer.setRenderTarget(null); }
    },
    resize(w: number, h: number) { renderer.setSize(w, h, false); },
    free(rt: RenderTarget) { targets.delete(rt); rt.dispose(); },
    async slit() {
      const tex = await new GPU.TextureLoader().loadAsync('./gpu/slit.png');
      tex.flipY = tex.generateMipmaps = false;
      tex.minFilter = GPU.LinearFilter;
      return tex;
    },
    data(bytes: Uint8Array<ArrayBuffer>, w: number, h: number) {
      const tex = new GPU.DataTexture(bytes, w, h);
      tex.minFilter = tex.magFilter = GPU.LinearFilter;
      tex.needsUpdate = true;
      return tex;
    },
    lut(values: Float32Array, w: number) {
      const half = Uint16Array.from(values, v => GPU.DataUtils.toHalfFloat(v));
      const tex = new GPU.DataTexture(half, w, 1, GPU.RGBAFormat, GPU.HalfFloatType);
      tex.minFilter = tex.magFilter = GPU.LinearFilter;
      tex.needsUpdate = true;
      return tex;
    },
    cards(bytes: Uint8Array<ArrayBuffer>, w: number, h: number, layers: number) {
      const tex = new GPU.DataArrayTexture(bytes, w, h, layers);
      tex.format = GPU.RGFormat;
      tex.magFilter = GPU.LinearFilter;
      tex.minFilter = GPU.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      (renderer as WebGPURenderer & { initTexture(t: Texture): void }).initTexture(tex);
      return tex;
    },
    dispose() {
      film.dispose();
      ship?.dispose();
      title?.dispose();
      lines?.dispose();
      titles?.dispose();
      for (const { quad } of passes.values()) quad.material.dispose();
      composite?.material.dispose();
      glass.dispose();
      for (const rt of targets) rt.dispose();
      renderer.dispose();
    },
  };
}
