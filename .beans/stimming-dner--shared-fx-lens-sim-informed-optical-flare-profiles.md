---
# stimming-dner
title: 'Shared FX: Lens Sim informed optical flare profiles for Film and Lens'
status: completed
type: task
priority: normal
created_at: 2026-12-22T07:48:47Z
updated_at: 2026-12-22T08:13:57Z
parent: stimming-icuc
---

Tom asks for high quality flare implementations sourced from the Lens Sim material on Proton Drive.

- [x] Review local Lens Sim engineering.
- [x] Implement optical response and complete glass profiles in the shared camera and gallery.
- [x] Compare both backends and verify defaults, controls and motion.

Reference: Lens Sim 3.2.1 on Proton Drive, station-kit Blender 5.2 extension. Inspected ray_trace_lens_flare, lens element diameters, double reflections, aperture crossings and source throughput, plus the dockyard comparison. Use the methods with our own patent traces. No plugin code or assets in the site.

## Summary of Changes

Eight optical profiles load a lens, aperture, coating and complete flare. The gallery keeps the glass camera-wide. Both backends use the patent traces for reflections, including under anamorphic streaks. Each path has rim and aperture shadows, transmission, spectral displacement, defocus and angle-dependent thin-film colour. The trace uses paraxial optics and keeps six paths per lens. The gallery sheet and optical diagram follow the new model.

Build, shared and scene TypeScript checks, syntax and 166 Film, flare and FX tests pass. The eight locked Albedo shots measured 0.31 to 0.47 mean RGB levels difference on 336 by 373 images across WebGPU and WebGL2. Checked a point light in five positions, the chart override, Off/On, independent rays, Film handoff and 1280, 375, 812 and 320 px layouts. As before, Albedo can give a blank first canvas read and one-level rounding differences on subsequent paused reads.

NEXT: Tom reviews Vintage glass and the optical profiles on Albedo under stimming-icuc.
