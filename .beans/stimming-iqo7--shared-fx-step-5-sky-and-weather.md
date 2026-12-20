---
# stimming-iqo7
title: 'Shared FX step 5: Sky and weather'
status: todo
type: feature
priority: normal
created_at: 2026-12-19T11:46:11Z
updated_at: 2026-12-20T14:27:02Z
parent: stimming-vmj5
blocked_by:
    - stimming-fyw3
---

- [ ] Sky card: Scattering and Classic; WebGPU twin sky-tsl.ts
- [ ] Daytime, Weather: front
- [ ] Clouds: light and deck models
- [ ] Precip: front; WebGPU twin precipfield-tsl.ts
- [ ] Fog: banks and rushing on one card
- [ ] Pilots: Albedo, then Sonder for Sky and Precip

Plan: docs/plans/fx-front.md. Each effect ends with Tom's look at its card, then its pilot toy with ?dev.

Hold, from the Sonder lead chat, 2026-12-19: `shared/sky-tsl.ts`, `water-tsl.ts` and `precipfield-tsl.ts` are on `main`. Do not edit them until that chat says so; its rain work may touch `precipfield-tsl.ts` again.

## 2026-12-20

Main brought a second fog card, Rushing fog WebGPU (`fogvolume-tsl.ts`, stimming-444t). It runs on the card frame now. It merges with Rushing fog into one card with a backend switch; its Bodies rows (`DEV_ROWS.rushbody`) are for WebGPU only.
