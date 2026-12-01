# Shell TypeScript inventory

Status: inventoried; migration has not started. Review after the menu port.

| Source | Lines (approx.) | Complexity and boundary |
|---|---:|---|
| `shared/stim.js` | 514 | High. Public toy API, persisted settings, quality, lifecycle, intro readiness. Keep existing import URL. |
| `shared/signal-core.js` | 323 | High. Shared handles, action/control types, stored values. Establish types before the view. |
| `shared/signal.js` | 807 | High. DOM controls and heterogeneous specs; lazy dependencies and state identity need care. |
| `shared/signal-tray.js` | 335 | Medium. Pointer capture, spring, ribbon state and dismissal. |
| `shared/intro.js` | 811 | High. Timelines, loading, sound and readiness; preserve ordering and failure behavior. |

Total: about 2,790 lines across five files. Existing type declarations and JavaScript helpers stay at explicit boundaries. The menu stage only connects bar, intro and tray FPS to the shared value; it does not port these files.

Suggested order: public/control types and signal-core, tray, signal, intro, stim. Build separate sibling JavaScript modules, with no duplicated state or bundled dependencies. Validate one small toy and one heavy-loading toy at desktop, portrait and landscape widths. Check sound defaults, reduced motion, settings persistence, controls, navigation and failed loading. A separate shell bean and review precede implementation.
