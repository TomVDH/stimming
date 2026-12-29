---
# stimming-b55z
title: 'Shared cars: a simple model for far cars'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T12:21:31Z
updated_at: 2026-12-23T20:09:36Z
parent: stimming-i9j0
---

The larger car park (stimming-vhnu) draws about 300 cars, 7.3 million triangles a frame. Tom, 2026-12-23: "Start the larger garage", after he read that far cars need a simpler model.

- [x] `makeCar` takes `far: true`: the same car from fewer triangles, same parts, materials and seed
- [x] The car park draws far cars with it; near cars and cars on the street keep the fine model
- [x] Other toys draw as before: 18 fine cars have the same geometry and materials as before the change
