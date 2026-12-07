import type { KindSpec, SetBuild } from './parts.ts';

/* ---------- the shape of one TV kind ---------- */
export interface TvKind {
  spec: KindSpec;
  // The case, and any stand under it.
  body(b: SetBuild): void;
  // What the cord ties on to.
  top(b: SetBuild): void;
  // Knobs, slots and buttons on the face.
  details?(b: SetBuild): void;
  // Legs replace the fork runners when the set is not wedged.
  legs?: boolean;
  // A round set collides as a ball, not a capsule.
  round?: boolean;
  // Its own stand replaces the fork runners.
  stand?: boolean;
}
