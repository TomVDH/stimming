---
# stimming-1vi7
title: 'Weather: gusts as a time input to shared/weather.js'
status: completed
type: task
priority: normal
created_at: 2026-12-19T21:45:12Z
updated_at: 2026-12-19T22:01:47Z
parent: stimming-sayr
---

Tom, 2026-12-19: 'yes' to 'Gusts: these belong in weather, so other toys can use them'. Found while building Dépanneur (`stimming-sayr`). It sits beside the wider weather plan, `stimming-4jra`, and settles none of it.

`weather(k, { fog, t })` gives `gust`: a factor around 1 on `wind`. Without `t` it is 1, and no other value changes.

- [x] Test first: the mean is 1, it never drops to 0, no jumps, 1 without `t`, every other value as before
- [x] `shared/weather.js`
- [x] Dépanneur uses it; its own gust waves go
- [x] `shared/AGENTS.md` line
- [x] Commit, with the toy (`stimming-sayr`)

The FX lab Weather card shows haze and fog on a road. Nothing on it moves in the wind, so it gets no gust knob.

## Summary of Changes

`weather(k, { t })` gives `gust`, a factor round 1 on the wind. Without `t` nothing changes. Dépanneur is the first user. Commit e4b7469d1, on `feature/stimming-sayr`.
