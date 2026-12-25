---
# stimming-5kr3
title: 'Shader bench: the Systems view, Sky and weather on Albedo (plan step 7)'
status: todo
type: task
created_at: 2026-12-25T19:18:46Z
updated_at: 2026-12-25T19:18:46Z
parent: stimming-sluc
---

Plan step 7 (Tom, 2026-12-25: "Ok"). The Systems view replaces All together: one scene (Albedo), the system's root rows on top, one switch per module, the wire diagram of the system. A module that is off is not loaded.

Found on the first read (2026-12-25), before any build:
- Albedo holds four of the system's eight modules today: Daytime, Weather, Cloud deck and the air fog. The Weather card already shows them with Time of day, Storm and Fog.
- Albedo does not hold the other four: World precipitation, Wet ground, Pane drops, and the shared Water (its bay is the scene's own sea material).
- Albedo is wired by hand through shared/bay-light.ts, not through makeSkyWeather(). bay-light.ts belongs to the Environment system work (stimming-vqjw).
- The cloud deck is built into the scene's sky, city shadow and fill light. It cannot be 'not loaded' without a change to the scene.

So the view needs new pictures on Albedo, one module at a time, each for Tom to judge:
- [ ] Tom picks the order
- [ ] The view's shell: a Systems row in the picker, Albedo, the three root rows, the system's wire diagram
- [ ] Albedo takes its signals from makeSkyWeather() (with the stimming-vqjw chat)
- [ ] Rain and snow over the terrace (World precipitation), with its switch
- [ ] The wet terrace (Wet ground), with its switch
- [ ] The shared Water in place of the scene's own sea, or a decision to leave it
- [ ] Pane drops, or a decision to leave them out of this scene
- [ ] WebGL2 backend
- [ ] All together retires (index.html, shared/environment.js stays for its toys); closes stimming-siye
- [ ] Tom looks
