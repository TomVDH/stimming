// The things on screen: one model per body, loaded the first time its kind is needed.
// Each frame a body's pose, size and cooking go onto its model.
import { Group, type Object3D, type Scene } from 'three/webgpu';
import type { Bodies } from '../sim/bodies.ts';
import type { Model, ThingModule } from '../things/types.ts';

// esbuild bundles every file this pattern can match.
// A kind with no model yet throws at once, not later: both give null.
const loadKind = (id: string): Promise<ThingModule | null> => {
  try { return import(`../things/${id}.ts`).then(m => (m.thing as ThingModule) ?? null).catch(() => null); } catch { return Promise.resolve(null); }
};

export function createThingViews(scene: Scene) {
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
    update(bodies: Bodies, rs: number) {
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
            holder.add(vv.model.root);
          });
        }
        const p = bodies.pose(b, rs);
        v.holder.position.set(p.x, p.y, p.z);
        v.holder.quaternion.set(p.q[0], p.q[1], p.q[2], p.q[3]);
        v.holder.scale.setScalar(p.scale);
        v.model?.cook(p.cook);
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
