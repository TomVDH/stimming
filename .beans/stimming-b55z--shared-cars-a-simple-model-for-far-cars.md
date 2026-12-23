---
# stimming-b55z
title: 'Shared cars: a simple model for far cars'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T12:21:31Z
updated_at: 2026-12-23T12:23:56Z
parent: stimming-i9j0
---

The larger car park (stimming-vhnu) draws about 300 cars, 7.3 million triangles a frame. Tom, 2026-12-23: "Start the larger garage", after he read that far cars need a simpler model.

- [x] `makeCar` takes `far: true`: the same car from fewer triangles, same parts, materials and seed
- [x] The car park draws far cars with it; near cars and cars on the street keep the fine model
- [ ] Other toys draw as before
