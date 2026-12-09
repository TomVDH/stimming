---
# stimming-irxv
title: 'Shared FX: settle shader, module, bundle and system names'
status: completed
type: task
priority: normal
created_at: 2026-12-09T21:54:02Z
updated_at: 2026-12-09T21:55:06Z
---

Document a practical shared-FX nomenclature grounded in the existing bundle-first plan and Buoy Business-derived patterns. Distinguish shader, shared module, effect/bundle, coordinated system and runner; map current glass, sky/time/weather and renderer layers; assess if new facade/renames help. Docs only: no code moves, renames, or shared API changes.

## Summary of Changes

Added docs/standards/shared-fx.md with terms for shader, module, part, effect, bundle, driver, system, runner and kit; the bundle/part composition rule; a current FX role map; and narrow display-label guidance for ambiguous pairs. It records that sky shading, daytime lighting, weather mapping and physical atmospheric scattering are related but distinct contracts; compose them in a toy/runner and add a facade only when repeated callers establish the same need. No shared code or file names changed.

Updated GLOSSARY.md, docs/plans/shared-shaders.md and shared/AGENTS.md to use the terms and correct the old one-effect/one-module wording. Checked git diff --check.
