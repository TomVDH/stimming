# Zena Wash, phase 6a (accurate PBR on the facade) Implementation Plan

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md` (phase 6)

Tom, 2026-12-18: "accurately PBR the glass, the building facade etc before we go to interior rooms". Phase 6's material work moves ahead of phase 5 (rooms) and phase 4.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** Every facade surface has measured PBR values and real depth.
- **Glass.** Coated insulating glass is a dielectric, not a half metal.
  - IOR 1.52 gives clear float glass an F0 of 0.043.
  - A solar-control coating raises the outside visible reflectance to about 14%, with a cool grey-blue tint.
  - The panes are not optically flat: each one pillows a little, sits at a small tilt of its own, and has roller wave from tempering. This makes the reflections waver from pane to pane.
- **Frame.** Clear anodised aluminium caps: metal, base colour (0.80, 0.81, 0.83), roughness 0.38. The caps stand out from the glass: mullions 7 cm, transoms 6 cm. They cast real shadows.
- **Spandrel and blank bay.** Precast concrete:
  - a dielectric with F0 0.04 and roughness 0.88
  - albedo about 0.35 linear
  - a fine aggregate in the normal
  - panel joints on the blank bay
- **Reflections.** The glass reflects a street, not only sky. The PMREM scene gains a pavement and a row of buildings across the street, seen from the street's middle.

## Review Focus
1. The frame geometry samples the same dirt and water as the face (planar UV), so stripes and run-off cross it.
2. The glass never goes metallic, and no surface has F0 above 0.2 unless it is metal.
3. The pane normals do not tile: each pane differs.
4. The mullion caps stay out of the blank bay.
5. Shadows from the caps fall on the glass in the raking sun.

### Task 1: Frame layout (`layout.js`)
- `frameBoxes() -> { x0, y0, x1, y1, d }[]`
  - Verticals: one per bay line from 0 to `blank`, full height, 0.1 m wide, `d` 0.07.
  - Horizontals: at each sill (`k·floor + sill`) and each floor line (`k·floor`, k ≥ 1), x from 0 to `blank`, 0.08 m tall, `d` 0.06.
- Tests:
  - `frame has a mullion per bay line and none past the blank bay`: 17 verticals, every x1 ≤ blank + 0.05.
  - `frame transoms sit on the sills`: a horizontal centred on every `ledgeBelow` height.

### Task 2: Materials (`facade.js`)
- One patch builder with a FRAME define. The frame mesh is built from the boxes with planar UV (u = x / w, v = y / h).
- Glass:
  - F0 is set per pixel after `lights_physical_fragment`.
  - Pane normals: pillow, tilt and roller wave.
  - Metalness 0 and roughness 0.02 in the bake.
- Concrete: aggregate normal and blank-bay joints in the bake.

### Task 3: Street in the reflections (`city.js`, `main.js`)
- `envCity() -> Group`: a pavement and the buildings across the street, in MeshBasicMaterial (pre-lit), placed for a capture point at (15, 12, 10).
- `main.js` adds it to the PMREM scene only.

Check: `node --test tests/zena-wash.test.mjs`, the offline glslang check, `npm test`. Then Tom looks.
