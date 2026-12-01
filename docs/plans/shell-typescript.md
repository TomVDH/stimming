# Shell TypeScript inventory

Status: done · bean `stimming-wwte`. Automated checks pass; Tom approved the shell on 2026-12-01.

| Source | Lines (approx.) | Complexity and boundary |
|---|---:|---|
| `shared/stim.js` | 514 | High. Public toy API, persisted settings, quality, lifecycle, intro readiness. Keep existing import URL. |
| `shared/signal-core.js` | 323 | High. Shared handles, action/control types, stored values. Establish types before the view. |
| `shared/signal.js` | 807 | High. DOM controls and heterogeneous specs; lazy dependencies and state identity need care. |
| `shared/signal-tray.js` | 335 | Medium. Pointer capture, spring, ribbon state and dismissal. |
| `shared/intro.js` | 811 | High. Timelines, loading, sound and readiness; preserve ordering and failure behavior. |

Total: about 2,790 lines across five files. Existing type declarations and JavaScript helpers stay at explicit boundaries. The menu stage connected bar, intro and tray FPS. This stage ports all five modules to sibling TypeScript sources and preserves their JavaScript URLs.

Suggested order: public/control types and signal-core, tray, signal, intro, stim. Build separate sibling JavaScript modules, with no duplicated state or bundled dependencies. Validate one small toy and one heavy-loading toy at desktop, portrait and landscape widths. Check sound defaults, reduced motion, settings persistence, controls, navigation and failed loading. Tom authorized this port and waived code review.

## Implementation

Five runtime modules and one type-only boundary. No toy source, CSS, library version or public import URL changes. Build and 13 focused tests pass. Shell API fixtures check numeric sliders, boolean toggles, literal choice values and buildSteps overloads. Strict shell/menu and all 16 TypeScript toy projects pass. The follow-up shell polish fixes the `shared/wayback.js:40` Event/MouseEvent boundary; the site check passes.

DOM assertions identify markup created by the shell or intro. The wayBack beat method and dynamic Tone import retain explicit JavaScript/library boundaries. Rendered verification: Pop field and Beer pour, including controls, intro, mute, reduced motion and responsive layouts. No browser was launched.
