---
# stimming-ry2h
title: 'Shared slow TV: idle-to-calm mode, 10-minute timeout, notice'
status: todo
type: feature
created_at: 2026-12-14T05:00:19Z
updated_at: 2026-12-14T05:00:19Z
---

Tom, 2026-12-13: yes to one shared slow TV feature. Today four toys have their own copy (debt).

## Exists today (copies)
- Fireworks (stimming-amd4): calm sparse show 20 s after last input, 10 min timeout.
- Lava lamp (stimming-uit8): 10-minute warm idle.
- Leaf shadows (stimming-yvw0): 10-minute timeout, sound tapers low.
- Rain on glass (stimming-1cj0): rain stops 10 min after last input, loop sleeps.

## Asked, not built
- Window seat (stimming-ontp): accelerated real time x20 on shared ToD clock.
- Train Ride (stimming-z6v5): slow TV notice, form open.
- Frietkot, Flare stack, East Van Alley (wires), Cloud bottle: slow TV, 10-minute timeout.

## Scope
- [ ] Tom's yes on the spec (rule 3)
- [ ] Spec: shared/slowtv module: idle detection, calm phase hook, 10-minute timeout to sleep, sound taper, reduced-motion and hidden-tab rules
- [ ] Notice through the shared nudge (stimming-fbak) as a variant
- [ ] Per-toy entry in toys.json (slowtv flag, calm delay)
- [ ] Dev rows group via shared/devrows.js and presets
- [ ] FX lab or access lab card
- [ ] Port Fireworks, Lava, Leaf shadows, Rain onto it, one commit each, same behaviour
- [ ] Docs: shared/AGENTS.md Files row, docs/standards line
