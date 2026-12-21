---
# stimming-rbwl
title: 'Photon2D: viewing options on the stepped high-quality solver'
status: completed
type: task
priority: normal
created_at: 2026-12-20T11:35:55Z
updated_at: 2026-12-20T19:30:09Z
---

Tom: extend Photon2D viewing options, return Prism to stepped tracing with high final image quality. Keep choices in Dev and FX lab.

## Summary of Changes
Photon2D Picture: Colour, Brightness, Heat, Faint light. Verified one redraw per view in Dev and FX Lab. Prism defaults to rays on drag and four batches of four wavelengths at rest. Raised default resolution and tuned beam spread and exposure. Confirmed 862 by 737 grid holds to idle with no draws. Six FX card checks and Prism and shared TS checks pass. Site-wide checks still fail outside this scope in Megacity, seascape and three-post-tsl. NEXT: Tom reviews local Prism.

Follow-up: Tom recalls the earlier sequential wavelength build. Restore that stepped Photon2D display option, with only completed wavelength averages visible.

Restored a stepped spectrum option. Average only after warm-up and publish each completed wavelength against the final white balance. Verified the blue stage, full still and zero idle draws. Shared and Prism type checks pass.
