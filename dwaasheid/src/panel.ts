import {
  DoubleSide,
  Frustum,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Raycaster,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  type PerspectiveCamera,
  type Scene,
  type Texture,
} from 'three';

export interface Saying {
  id: string;
  box: [number, number, number, number];
  at: [number, number, number, number];
  z: number;
  th: number;
  stay?: number;
  p: { en: string; nl: string | null; mean: string }[];
  look: string;
  lore: string;
  src: string[];
}

export interface Collection {
  scenes: Saying[];
  sources: Record<string, [string, string | null]>;
  chapters: { id: string; t: string; p: string[]; scenes: string[]; s: string[] }[];
  trails: { t: string; d: string; s: string[] }[];
}

export const W = 16,
  H = (W * 9791) / 13790,
  EYE = 22;
const loader = new TextureLoader().setPath('./paint/');
const clamp = (x: number) => Math.max(0, Math.min(1, x));

async function pigment(name: string) {
  const t = await loader.loadAsync(name);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function sample(texture: Texture, scale = 1) {
  const c = document.createElement('canvas');
  const w = (c.width = texture.image.width * scale);
  const h = (c.height = texture.image.height * scale);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(texture.image, 0, 0, w, h);
  const bytes = ctx.getImageData(0, 0, w, h).data;
  return (u: number, v: number, channel: number) =>
    bytes[4 * (Math.round(clamp(1 - v) * (h - 1)) * w + Math.round(clamp(u) * (w - 1))) + channel] / 255;
}

export async function pigments() {
  const [base, atlas, ground, relief, depth, contact] = await Promise.all([
    pigment('ground.jpg'),
    pigment('atlas.webp'),
    loader.loadAsync('ground_n.webp'),
    loader.loadAsync('relief.webp'),
    loader.loadAsync('depth.png'),
    loader.loadAsync('surfaces/contact.png'),
  ]);
  return { base, atlas, ground, relief, depth, contact };
}

type Paint = Awaited<ReturnType<typeof pigments>>;
type Surface = Mesh<PlaneGeometry, MeshStandardMaterial>;

// A vertex moves along its original sightline, including the relief.
function displace(g: PlaneGeometry, i: number, x: number, y: number, z: number) {
  g.attributes.position.setXYZ(i, x * (1 - z / EYE), y * (1 - z / EYE), z);
}

function varnish(map: Texture) {
  return new MeshStandardMaterial({ map, roughness: 0.83, metalness: 0, bumpMap: map, bumpScale: 0.003 });
}

export function landscape(scene: Scene, paint: Paint, redraw: () => void, maxSize: number) {
  const depth = sample(paint.depth),
    relief = sample(paint.ground);
  // Interpolate the decoded depth, never the packed high and low bytes separately.
  const dw = paint.depth.image.width - 1,
    dh = paint.depth.image.height - 1;
  function terrain(u: number, v: number) {
    const x = Math.floor(u * dw) / dw,
      y = Math.floor(v * dh) / dh;
    const tx = (u - x) * dw,
      ty = (v - y) * dh;
    const read = (a: number, b: number) => (depth(a, b, 0) * 256 + depth(a, b, 1)) / 257;
    const row = (b: number) => read(x, b) * (1 - tx) + read(x + 1 / dw, b) * tx;
    return -9 * (row(y) * (1 - ty) + row(y + 1 / dh) * ty);
  }
  const coarse = varnish(paint.base);
  coarse.aoMap = paint.contact;
  const patches: { mesh: Surface; name: string; fine?: Texture; distance: number }[] = [];
  const cols = 10,
    rows = 7;
  const stride = cols * 64 + 1;
  const heights = new Float32Array(stride * (rows * 64 + 1));
  // Sample the same two triangles as PlaneGeometry, including border vertices.
  function heightAt(x: number, y: number) {
    const a = clamp(x / W + 0.5) * cols * 64,
      b = clamp(0.5 - y / H) * rows * 64;
    const i = Math.min(Math.floor(a), cols * 64 - 1),
      j = Math.min(Math.floor(b), rows * 64 - 1);
    const k = j * stride + i,
      u = a - i,
      v = b - j;
    return u + v <= 1
      ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + stride] * v
      : heights[k + stride + 1] * (u + v - 1) + heights[k + 1] * (1 - v) + heights[k + stride] * (1 - u);
  }
  const normal = new Vector3();
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const g = new PlaneGeometry(1, 1, 64, 64);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const u = (x + uv.getX(i)) / cols,
          v = (rows - y - 1 + uv.getY(i)) / rows;
        const z = terrain(u, v);
        displace(g, i, (u - 0.5) * W, (v - 0.5) * H, z * 0.54 + (relief(u, v, 2) - 0.5) * 0.12);
        heights[(y * 64 + Math.floor(i / 65)) * stride + x * 64 + (i % 65)] = g.attributes.position.getZ(i);
        normal.set(relief(u, v, 0) - 0.5, relief(u, v, 1) - 0.5, 1).normalize();
        g.attributes.normal.setXYZ(i, normal.x, normal.y, normal.z);
        uv.setXY(i, u, v);
      }
      g.computeBoundingBox();
      const mesh = new Mesh(g, coarse.clone());
      mesh.receiveShadow = true;
      scene.add(mesh);
      patches.push({ mesh, name: `tiles/${x}-${y}.webp`, distance: 0 });
    }
  coarse.dispose();
  const view = new Frustum(),
    projection = new Matrix4(),
    centre = new Vector3();
  const pending = new Set<string>(),
    failed = new Set<string>();
  let closed = false;
  function drop(p: (typeof patches)[number]) {
    p.mesh.material.map = p.mesh.material.bumpMap = paint.base;
    p.fine?.dispose();
    p.fine = undefined;
  }
  function update(camera: PerspectiveCamera, width: number) {
    if (closed || maxSize < 1056) return;
    view.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const visible = patches
      .filter((p) => {
        const box = p.mesh.geometry.boundingBox;
        if (!box || !view.intersectsBox(box)) return false;
        box.getCenter(centre).applyMatrix4(camera.matrixWorldInverse);
        if (width * W * camera.projectionMatrix.elements[0] < -centre.z * 2 * 4300) return false;
        centre.applyMatrix4(camera.projectionMatrix);
        p.distance = centre.x ** 2 + centre.y ** 2;
        return true;
      })
      .sort((a, b) => a.distance - b.distance)
      .slice(0, width < 1200 ? 8 : 16);
    for (const p of patches) if (p.fine && !visible.includes(p)) drop(p);
    for (const p of visible) {
      if (pending.size >= 3) break;
      if (p.fine || pending.has(p.name) || failed.has(p.name)) continue;
      pending.add(p.name);
      pigment(p.name)
        .then((t) => {
          if (closed) return t.dispose();
          const i = patches.indexOf(p);
          // Keep global UVs. Each image has eight extra pixels per edge.
          t.repeat.set((cols * 1024) / 1040, (rows * 1040) / 1056);
          t.offset.set((8 - (i % cols) * 1024) / 1040, (8 - (rows - 1 - Math.floor(i / cols)) * 1040) / 1056);
          p.fine = p.mesh.material.map = p.mesh.material.bumpMap = t;
        })
        .catch(() => failed.add(p.name))
        .finally(() => {
          pending.delete(p.name);
          redraw();
        });
    }
  }
  return {
    update,
    heightAt,
    dispose() {
      closed = true;
      patches.forEach(drop);
    },
  };
}

const firstBatch = ['devil-pillow', 'pillar-biter', 'fire-water', 'brick-wall', 'sow-bung'];

export async function villagers(
  scene: Scene,
  paint: Paint,
  data: Collection,
  redraw: () => void,
  heightAt: (x: number, y: number) => number,
) {
  const height = sample(paint.relief),
    mask = sample(paint.atlas, 0.5);
  const aw = paint.atlas.image.width,
    ah = paint.atlas.image.height;
  const forms = new Map(
    await Promise.all(
      firstBatch.map(async (id) => {
        const t = await loader.loadAsync(`surfaces/${id}-height.png`);
        const form = sample(t);
        t.dispose();
        return [id, form] as const;
      }),
    ),
  );
  const people = data.scenes.map((s) => {
    const [left, top, w, h] = s.box;
    const x = (left + w / 2) / 100 - W / 2,
      y = H / 2 - (top + h / 2) / 100;
    const [ax, ay, sw, sh] = s.at;
    const tex = paint.atlas.clone();
    tex.repeat.set(sw / aw, sh / ah);
    tex.offset.set(ax / aw, 1 - (ay + sh) / ah);
    const form = forms.get(s.id);
    const density = form ? 1.05 : 0.44;
    const g = new PlaneGeometry(
      1,
      1,
      Math.max(14, Math.round(w * density)),
      Math.max(14, Math.round(h * density)),
    );
    const uv = g.attributes.uv;
    const z = s.z * 0.54;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const a = tex.offset.x + u * tex.repeat.x,
        b = tex.offset.y + v * tex.repeat.y;
      const px = x + ((u - 0.5) * w) / 100,
        py = y + ((v - 0.5) * h) / 100;
      const floor = heightAt(px, py);
      const surface = form ? floor + form(u, v, 0) * 0.31 : z + s.th * height(a, b, 2) * 0.85;
      displace(g, i, px, py, surface);
      if (form) {
        // Only the local relief contributes to the figure's normals.
        const du = 3 / w,
          dv = 3 / h;
        const nx = (form(u - du, v, 0) - form(u + du, v, 0)) * 2.8;
        const ny = (form(u, v - dv, 0) - form(u, v + dv, 0)) * 2.8;
        const len = Math.hypot(nx, ny, 1);
        g.attributes.normal.setXYZ(i, nx / len, ny / len, 1 / len);
      } else {
        const nx = (height(a, b, 0) - 0.5) * 1.45,
          ny = (height(a, b, 1) - 0.5) * 1.45;
        g.attributes.normal.setXYZ(i, nx, ny, Math.sqrt(Math.max(0.06, 1 - nx * nx - ny * ny)));
      }
    }
    const mat = form
      ? new MeshPhysicalMaterial({ map: tex, roughness: 0.76, clearcoat: 0.18, clearcoatRoughness: 0.47 })
      : varnish(tex);
    mat.emissiveMap = tex;
    mat.transparent = true;
    mat.alphaTest = 0.09;
    mat.shadowSide = DoubleSide;
    // Neighbouring figures already cut the outline at each occlusion.
    mat.depthTest = mat.depthWrite = false;
    const mesh = new Mesh(g, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = !!form;
    scene.add(mesh);
    return { s, mesh, mat, x, y, z, tex, w: w / 100, h: h / 100, hot: 0, lift: 0 };
  });
  const finishes: Texture[] = [];
  // Sample the opaque part of the displaced surface, including disconnected props.
  // Use area samples rather than vertices: small scenes can have only 14 segments.
  function footprint(p: (typeof people)[number]) {
    const { geometry: g } = p.mesh;
    const { widthSegments: cols, heightSegments: rows } = g.parameters;
    const position = g.attributes.position;
    const point = new Vector3(),
      a = new Vector3(),
      b = new Vector3(),
      c = new Vector3();
    const points: Vector3[] = [];
    const center = new Vector3();
    const scale = 88 / Math.max(p.w, p.h);
    for (let j = 0; j < p.h * scale; j++) {
      for (let i = 0; i < p.w * scale; i++) {
        const u = clamp((i + 0.5) / (p.w * scale)),
          v = clamp((j + 0.5) / (p.h * scale));
        if (mask(p.tex.offset.x + u * p.tex.repeat.x, p.tex.offset.y + (1 - v) * p.tex.repeat.y, 3) < 0.4)
          continue;
        const x = Math.min(cols - 1, Math.floor(u * cols)),
          y = Math.min(rows - 1, Math.floor(v * rows));
        const tx = u * cols - x,
          ty = v * rows - y;
        const index = y * (cols + 1) + x;
        const upper = tx + ty <= 1;
        a.fromBufferAttribute(position, index + (upper ? 0 : cols + 2));
        b.fromBufferAttribute(position, index + 1);
        c.fromBufferAttribute(position, index + cols + 1);
        point
          .copy(a)
          .multiplyScalar(Math.abs(1 - tx - ty))
          .addScaledVector(b, upper ? tx : 1 - ty)
          .addScaledVector(c, upper ? ty : 1 - tx);
        points.push(point.clone());
        center.add(point);
      }
    }
    if (!points.length) center.set(p.x * (1 - p.z / EYE), p.y * (1 - p.z / EYE), p.z);
    else center.divideScalar(points.length);
    let radius = 0.14;
    for (const v of points) radius = Math.max(radius, v.distanceTo(center));
    return { points, center, radius };
  }
  let disposed = false;
  // Fetch the varnish detail only when the batch comes close.
  const loading = new Set<string>();
  function finish(id: string, mat: MeshPhysicalMaterial) {
    if (loading.has(id)) return;
    loading.add(id);
    // A free zoom needs the same pigment detail as a selected proverb.
    pigment(`cut/${id}.webp`)
      .then((t) => {
        if (disposed) return t.dispose();
        finishes.push(t);
        mat.map = mat.emissiveMap = t;
        redraw();
      })
      .catch(() => console.warn(`Using atlas colour for ${id}`));
    const maps = ['normal', 'orm', 'finish', 'nap'].map((kind) =>
      loader.loadAsync(`surfaces/${id}-${kind}.png`),
    );
    Promise.all(maps)
      .then((textures) => {
        if (disposed) return textures.forEach((t) => t.dispose());
        finishes.push(...textures);
        const [normal, orm, coat, nap] = textures;
        mat.normalMap = mat.clearcoatNormalMap = normal;
        mat.clearcoat = mat.clearcoatRoughness = 1;
        mat.clearcoatMap = mat.clearcoatRoughnessMap = coat;
        mat.sheen = 0.68;
        mat.sheenColor.set(0xffe6ca);
        mat.sheenRoughness = 0.68;
        mat.sheenColorMap = nap;
        mat.roughness = mat.metalness = 1;
        mat.aoMap = mat.roughnessMap = mat.metalnessMap = orm;
        mat.needsUpdate = true;
        redraw();
      })
      .catch(() => console.warn(`Could not load materials for ${id}`));
  }
  let selected: (typeof people)[number] | undefined;
  let fine: Texture | undefined,
    request = 0;
  function select(id?: string) {
    const ticket = ++request;
    if (selected) selected.mat.map = selected.mat.bumpMap = selected.mat.emissiveMap = selected.tex;
    fine?.dispose();
    fine = undefined;
    selected = people.find((p) => p.s.id === id);
    const p = selected;
    if (!p) return;
    if (p.mat instanceof MeshPhysicalMaterial) {
      finish(p.s.id, p.mat);
      selected = undefined;
      return;
    }
    pigment(`cut/${p.s.id}.webp`)
      .then((t) => {
        if (ticket !== request) return t.dispose();
        fine = p.mat.map = p.mat.bumpMap = p.mat.emissiveMap = t;
        redraw();
      })
      .catch(() => {
        /* The atlas stays visible if the close-up fails. */
      });
  }
  const frustum = new Frustum(),
    matrix = new Matrix4();
  function update(time: number, camera: PerspectiveCamera, zoom: number, stage: number) {
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const p of people) {
      const { mesh, s, mat, lift, hot } = p;
      if (mat instanceof MeshPhysicalMaterial && (lift || (zoom > 1.6 && frustum.intersectsObject(mesh))))
        finish(s.id, mat);
      const sway = s.id === 'sail' || s.id === 'geese' ? Math.sin(time * 1.3) * 0.014 : 0;
      mesh.position.set(sway * (1 - lift), 0, 0);
      mesh.visible = !s.stay || hot + lift > 0.005;
      mesh.renderOrder = 100 + p.z;
      mat.opacity = s.stay ? Math.min(1, (hot + lift) * 2) : 1;
      mat.color.setScalar(1 - 0.74 * stage * (1 - lift));
      mat.emissive.setRGB(0.72, 0.66, 0.56).multiplyScalar(hot * 0.42);
    }
  }
  const ray = new Raycaster(),
    ndc = new Vector2();
  function pick(camera: PerspectiveCamera, u: number, v: number) {
    ray.setFromCamera(ndc.set(u, v), camera);
    const { origin: o, direction: d } = ray.ray;
    let best: (typeof people)[number] | undefined;
    for (const p of people) {
      const k = p.mesh.scale.x,
        z = p.z * k + p.mesh.position.z;
      const f = k * (1 - p.z / EYE),
        t = (z - o.z) / d.z;
      const a = ((o.x + t * d.x - p.mesh.position.x) / f - p.x) / p.w + 0.5;
      const b = ((o.y + t * d.y) / f - p.y) / p.h + 0.5;
      if (t < 0 || a < 0 || a > 1 || b < 0 || b > 1) continue;
      if (mask(p.tex.offset.x + a * p.tex.repeat.x, p.tex.offset.y + b * p.tex.repeat.y, 3) < 0.32) continue;
      if (!best || p.mesh.renderOrder > best.mesh.renderOrder) best = p;
    }
    return best;
  }
  return {
    people,
    footprint,
    select,
    update,
    pick,
    dispose() {
      disposed = true;
      select();
      finishes.forEach((t) => t.dispose());
      people.forEach((p) => p.tex.dispose());
    },
  };
}
