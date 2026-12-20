---
# stimming-xfua
title: 'Cloud and weather base: Astra ranks the heavy three.js and WebGPU toys'
status: todo
type: task
created_at: 2026-12-20T12:56:28Z
updated_at: 2026-12-20T12:56:28Z
---

Status: not started. No verdict exists. Astra was not run.

## Question
Which heavy three.js / WebGPU toy has the best base today for the shared clouds and weather?
Tom, 2026-12-20: "can we spawn a subsession and have astra judge all the heavy three js webgpu toys and determine which has the best shared cloud and weather base at this moment -- visible in app pane terminal pls".
The answer tells the Sky and weather step of `stimming-fyw3` (`docs/plans/fx-front.md` on `feature/stimming-fyw3`) which toy to start from.

## State on 2026-12-20
The session stopped before its first step, then Tom asked the subchats to wrap up.
- No candidate list was made. No toy code or branch was read; only bean titles were searched.
- No brief, log, ranking or `docs/plans/cloud-weather-base.md` exists.

## Toys named so far
These come from the task text, not from a search. Each may have newer cloud or weather code on a branch.
- Sonder (changes `shared/sky-tsl.ts`, `water-tsl.ts` and `precipfield-tsl.ts` on its own branches: read there, edit nothing)
- Albedo
- Planetarium
- Star Chart
- Flare stack

Bean titles about clouds or weather add these. Their renderer and code are not checked.
- Railgun, Window seat, East Van Alley, Tornado alley, Train Ride, Cloud in a bottle, Night-shining clouds

## Work
- [ ] List every three.js or WebGPU toy that draws clouds, sky, fog, rain, snow or storm. Grep for `three/webgpu`, `WebGPURenderer`, `three`, and imports of `shared/clouds.js`, `clouddeck.ts`, `weather.js`, `precip.js`, `precipfield*`, `sky*`, `atmosphere.js`, `daytime.js`, `fog*`. Include branches (`git grep`, `git show`; no checkout).
- [ ] Write the brief for Astra. Put no personal details in it.
- [ ] Run Astra read-only in a Terminal tab that Tom can see. Compare `git status --short` before and after.
- [ ] Check the claims that decide the ranking against the code. Mark the wrong ones.
- [ ] Write the checked ranking to `docs/plans/cloud-weather-base.md` and give Tom the answer.

## What Astra judges, with file and line as proof
1. Picture quality: lighting model, multiple scattering, shape noise, shadows, time of day, temporal stability.
2. Weather range: wind, rain, snow, fog, storm, transitions, one shared state.
3. How much comes from `shared/`, and how cleanly the rest can move there.
4. WebGPU (TSL) and WebGL2 coverage.
5. Cost per frame from the code: passes, march steps, resolution, idle work. No benchmarks.
6. Faults.

Result: one winner for clouds and one for weather (they may differ), the runner-up, what the winner lacks, and what to take from each other toy.

## Run settings (from the task; not tried here)
Run with Git Bash. Take `WindowsApps` off PATH first:
```bash
export PATH=$(echo "$PATH" | tr ':' '\n' | grep -vi WindowsApps | paste -sd:)
codex exec --ignore-user-config --disable apps -m gpt-6.3-astra -c model_reasoning_effort='"high"' -c approval_policy='"never"' -c windows.sandbox='"unelevated"' -s read-only --color always -C "<repo>" -o "<scratch>/astra_clouds.md" - < "<scratch>/brief.md" 2>&1 | tee "<scratch>/astra_log.txt"
```

## Limits
Change no toy and no shared file. No push and no commit to `main`. No dev server, no Playwright, Chrome or Edge, and no GPU runs.
