---
# stimming-hzux
title: 'Wind tunnel: preserve and extract the Lego menu'
status: todo
type: task
priority: normal
tags:
    - toy:windtunnel
created_at: 2026-12-02T16:35:45Z
updated_at: 2026-12-14T20:10:27Z
---


Codify the Lego menu as a maintained UI style and extract it into a reusable module/component, using Wind tunnel as the source reference. Before implementation, inspect the historical/current Wind tunnel UI and capture the exact appearance, layout, typography, selection states, and interaction behavior that define the style; do not infer these details from the newer Signal object tray or invent a replacement. The current windtunnel/index.html contains a standard five-shape Signal choice, while shared/signal-tray.ts is the newer Star Chart-derived tray, so establish which predecessor implementation/visuals Tom means before choosing extraction boundaries. Preserve the identified Lego menu contract in documentation and the reusable component, keep menu presentation separate from toy-specific option data/actions, and use Wind tunnel as the reference integration. Compare the extracted result against the recorded source states. Do not roll it out to other toys without per-toy approval.\n\nAcceptance criteria:\n- [ ] Identify and document the actual Wind tunnel predecessor pattern and its appearance/behavior before editing UI code.\n- [ ] Define the Lego menu's preserved visual and interaction contract in a maintainable project location.\n- [ ] Extract that contract into a reusable UI module/component with toy-specific options/actions supplied as data or callbacks.\n- [ ] Integrate Wind tunnel with the extracted component while preserving its behavior and look.\n- [ ] Review the result against the source reference and record the outcome; do not migrate other toys in this task.
