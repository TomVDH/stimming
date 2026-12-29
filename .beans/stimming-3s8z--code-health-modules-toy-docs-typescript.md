---
# stimming-3s8z
title: 'Shared modules: clean, standard, testable in FX lab'
status: todo
type: epic
priority: normal
tags:
    - toy:nvg
created_at: 2026-11-15T06:21:36Z
updated_at: 2026-12-14T20:13:32Z
parent: stimming-ft0e
---


Audit every toy and plan three strands for Tom: shared modules, a per-toy doc standard, TypeScript feasibility. Plan only; no toy code changes here. Each toy adopts a module in its own chat.

## Decisions for Tom

- Modules: order (audio and colour first, or the WebGL2 kit first); which new modules may exist (gl.js, voices.js, noise.js, pointer.js, bloomPass); nvg/tube.js to shared/.
- Toy docs: the section list; build tools/toydoc.py now or later.
- TypeScript: path (a) JSDoc + tsc checkJs; dev dependencies in the repo; Fog horn as pilot.

## Band 2 (2026-12-05)

Tom, 2026-12-05: "shared modules between toys need to be further fleshed out, standardized, cleaned up and made available for testing in the fx lab". This epic is band 2 of the six bands. The TypeScript ports under it are closed; their frame checks have one bean. Bean audit, 2026-12-05: https://claude.ai/artifact/UtHARbMShUAbT5fPk9fLKd
