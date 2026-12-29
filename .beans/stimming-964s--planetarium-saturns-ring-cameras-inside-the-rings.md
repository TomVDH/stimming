---
# stimming-964s
title: 'Planetarium: Saturn''s ring cameras (inside the rings; a moon in a gap)'
status: todo
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T03:02:02Z
updated_at: 2026-12-14T20:09:19Z
parent: stimming-f492
---


Tom, 2026-12-06: one of Saturn's special cameras sits inside the rings, with instanced ring particles; and the shot of a moon inside the rings making ripples (Daphnis in the Keeler gap, Pan in the Encke gap). After the rings (stimming-aenj step 7) land.

## Approach (to agree with Tom)

- Inside the rings: one InstancedMesh of icy chunks round the eye, in a slab about 10 m thick. A seed per instance gives its radius, angle, size (power law, cm to metres) and tumble. The vertex stage moves each on its Kepler orbit, so the field shears with no compute and no CPU work per frame. Both backends. The planet hangs in the sky past them, lit by the Sun.
- A moon in a gap: Daphnis (8 km) in the Keeler gap (42 km wide). Its pull raises waves on both gap edges, up to about 1.5 km tall, trailing ahead and behind; near equinox they cast long shadows on the ring. The ring mesh takes the edge waves as height and shade; the moon is a small lit body in the gap.

## Checklist

- [ ] Agree the camera stops with Tom (a crest view per world)
- [ ] Ring particle field: instanced chunks, Kepler shear, lit and shadowed
- [ ] Daphnis in the Keeler gap: edge waves and their shadows
- [ ] Both backends; reduced motion; phone sizes
- [ ] Tom's yes, then commit and push
