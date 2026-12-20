// The things on screen: one model per body, loaded the first time its kind is needed.
// Each frame a body's pose, size and cooking go onto its model.
// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
import { Group, Vector3, type Object3D } from 'three/webgpu';
import { uniform, positionWorld, materialColor, materialRoughness, mix, max, exp, smoothstep } from 'three/tsl';
import type { Bodies } from '../sim/bodies.ts';
import type { Model, ThingModule } from '../things/types.ts';

// esbuild bundles every file this pattern can match.
// A kind with no model yet throws at once, not later: both give null.
const loadKind = (id: string): Promise<ThingModule | null> => {
  try { return import(`../things/${id}.ts`).then(m => (m.thing as ThingModule) ?? null).catch(() => null); } catch { return Promise.resolve(null); }
};

// The soup's level and colour, for the wet coat on every thing.
const COAT = { level: uniform(0), soup: uniform(new Vector3(0.3, 0.15, 0.05)) };
// Low parts are wet with soup: darker, soup-tinted and glossy, as shadeThing does today.
// The soup climbs the thing in a thin film at the waterline. A feather sheds most of it.
function coat(root: Object3D, k: number) {
  root.traverse(o => {
    const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of list) {
      if (!m.isNodeMaterial || m.isMeshBasicNodeMaterial || !('roughness' in m) || m.userData.coated) continue;
      m.userData.coated = true;
      const hA = positionWorld.y.sub(COAT.level);
      const wet = exp(max(hA, 0).div(-0.03)).mul(k);
      const film = smoothstep(0.013, 0.004, hA).mul(smoothstep(-0.006, 0, hA)).mul(k);
      m.colorNode = mix(m.colorNode ?? materialColor, COAT.soup.mul(0.8), max(wet.mul(0.35), film.mul(0.6)));
      m.roughnessNode = mix(m.roughnessNode ?? materialRoughness, 0.08, max(wet.mul(0.8), film));
      m.needsUpdate = true;
    }
  });
}

export function createThingViews(scene: Object3D) {
  const mods = new Map<string, Promise<ThingModule | null>>();
  const views = new Map<number, { holder: Group; model: Model | null }>();
  const kindOf = (kind: string) => {
    // A candle without its flame shares the candle's model.
    const id = kind === 'candle_out' ? 'candle' : kind;
    if (!mods.has(id)) mods.set(id, loadKind(id));
    return mods.get(id)!;
  };
  return {
    // Start loading kinds ahead of their first throw.
    warm(ids: string[]) { for (const id of ids) kindOf(id); },
    // level: the soup's height; soup: its colour, linear.
    update(bodies: Bodies, rs: number, level: number, soup: [number, number, number], dt, world, spoon) {
      COAT.level.value = level;
      COAT.soup.value.set(soup[0], soup[1], soup[2]);
      const seen = new Set<number>();
      for (const b of bodies.list) {
        if (b.fly && b.fly.t < 0) continue;
        seen.add(b.id);
        let v = views.get(b.id);
        if (!v) {
          const holder = new Group();
          v = { holder, model: null };
          views.set(b.id, v);
          scene.add(holder);
          const vv = v;
          kindOf(b.kind).then(m => {
            if (!m || !views.has(b.id)) return;
            vv.model = m.build();
            coat(vv.model.root, b.kind === 'feather' ? 0.2 : 1);
            holder.add(vv.model.root);
          });
        }
        const p = bodies.pose(b, rs);
        v.holder.position.set(p.x, p.y, p.z);
        v.holder.quaternion.set(p.q[0], p.q[1], p.q[2], p.q[3]);
        v.holder.scale.setScalar(p.scale);
        v.model?.cook(p.cook);
        if (world.cookFX) v.model?.animate?.(b, dt, world, spoon);
        // A snuffed candle hides its flame.
        if (b.kind === 'candle' && v.model) { const f = v.model.root.getObjectByName('flame'); if (f) f.visible = !b.out; }
      }
      // A body that left the pot takes its model with it.
      for (const [id, v] of views) {
        if (seen.has(id)) continue;
        scene.remove(v.holder);
        v.model?.dispose();
        views.delete(id);
      }
    },
    // QA: the model a body shows, once loaded.
    rootOf: (id: number): Object3D | null => views.get(id)?.model?.root ?? null,
  };
}
