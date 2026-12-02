# Toy inventory (schema 3)

Tom's verdict on each toy, in one fixed format. The master improvement plan reads it.
Capture: `inventorylab/`. Its entry 0 is an overview of the libraries, renderers and shared modules across every toy. Records: `docs/inventory/<id>.json`. Collate: `node tools/inventory.mjs` writes `docs/inventory.json`.
`docs/toys/<id>.md` says how a toy works. This record says what Tom thinks of it.

## Record

```json
{
  "schema": 3,
  "id": "pop",
  "date": "2026-11-17",
  "build": "fresh",
  "snapshot": { "name": "Pop field", "nl": "Bubbelplastiek", "ipa": "…", "tag": "One is none.", "tagNl": "…",
                "shelf": "main", "number": 2, "series": "poke", "stage": null, "version": "1.5",
                "sound": true, "legacy": true, "done": true },
  "stack": { "renderer": ["three WebGL"], "libraries": ["culori", "three"], "three": "0.170.0",
             "shared": ["intro", "stim"], "bar": "Signal bar", "sound": "Web Audio", "typescript": false, "files": ["index.html"] },
  "verdict": "polish",
  "summary": "One line.",
  "meta": { "name": "Pop field", "nl": "Bubbelplastiek", "ipa": "…", "tag": "…", "tagNl": "…", "series": "poke", "notes": "" },
  "areas": {
    "icon": { "ok": true, "notes": "" }, "intro": { "ok": true, "notes": "" }, "bar": { "ok": true, "notes": "" },
    "controls": { "ok": true, "notes": "" }, "graphics": { "ok": true, "notes": "" },
    "sound": { "ok": true, "notes": "" }, "perf": { "ok": true, "notes": "" }
  },
  "triage": { "priority": "next", "effort": "M", "risk": "low", "heavy": false, "tags": "phone, perf" },
  "modular": { "toTypeScript": false, "bar": "none", "dropLegacy": false, "adopt": ["gl"], "extract": "", "notes": "" },
  "controls": {
    "observed": { "source": "signal", "captured": "2026-12-01", "index": [],
                  "panel": { "helpQuip": null, "entries": [] } },
    "edits": { "index": null, "panel": { "helpQuip": null, "entries": null } }
  },
  "findings":   [ { "area": "bar", "kind": "bug", "severity": "minor", "text": "" } ],
  "expansions": [ { "area": "graphics", "size": "M", "text": "" } ],
  "shelfMove": "none"
}
```

## Fields

| Field | Holds |
|---|---|
| `build` | The build Tom judged: `fresh` (`index.html`). Records from before 2026-11-30 may hold `classic` (`legacy.html`, now gone). |
| `snapshot` | The `toys.json` entry and the sign-off at capture time. The record stands alone. |
| `stack` | Read from the page and its local modules at save time. Tom does not edit it. `bar` is `Signal bar`, `Signal bar, no controls` or `own bar`. |
| `verdict` | `keep`, `polish`, `rework` or `cut`. Empty until Tom picks. |
| `meta` | Tom's wanted name, Dutch name, IPA, mottos, accent and series. `accentBase` stores the editable solid base used by gradient generation; it is review tooling, not a `toys.json` field. Other values that differ from `snapshot` are edits to make in `toys.json`. |
| `areas` | Seven areas. `ok: false` marks an area that needs work. |
| `triage` | `priority` (`now`, `next`, `later`, `never`), `effort` (`S`, `M`, `L`, `XL`), `risk` (`low`, `mid`, `high`), `heavy` (true when the toy needs a big GPU: intensive or poorly optimized), free `tags`. |
| `modular` | Moves: `toTypeScript`, `bar` (`none` or `to-signal`: move to the shared Signal bar), `dropLegacy` (old records only: the Classic builds are gone). `adopt`: shared modules to adopt. `extract`: code to lift into `shared/`. |
| `controls` | `observed` records the current interface and How to play panel. `edits` holds requested replacements, never live configuration. |
| `findings` | Bugs and gaffes. One row each. `area` can also be `meta`. |
| `expansions` | Ideas that add to the toy. One row each. |
| `shelfMove` | `none`, `to-main`, `to-lab` or `to-slate`. A wish only; Tom moves toys. |

## Control observations and edits

Schema 3 separates facts from requests. `controls.observed` describes the interface Tom reviewed. `controls.edits` describes work to do. Verdicts, findings, priorities, and notes remain review-only.

A control index row has `kind` (`action`, `choice`, `slider`, `setting`, `gesture`, or `system`), a stable `id`, `location` (`bar`, `settings`, `canvas`, or `system`), and its stable `label`. Optional `value` records the current dynamic display separately. Optional `group`, `key`, `control`, and `options` describe the implementation. Options hold string `value` and `label`, with optional `group` and `key`.

`observed.panel.helpQuip` comes from `toys.json`. `observed.panel.entries` holds ordered `{ input, label }` rows from `bar.help`, or the effective fallback from `bar.keys`, action keys, and option keys. Signal capture includes computed labels and player-facing settings. Dev controls stay out. Canvas gestures and own-bar controls can be entered manually.

`edits.index` and `edits.panel.entries` are complete ordered replacements when non-null. A row with `delete: true` is marked for removal and stays visible in the desk until restored. `edits.panel.helpQuip: ""` removes pane 1; null means no edit. Metadata and helper edits target `toys.json`. Control labels and help entries target the toy's bar spec or toy code. Exported YAML is a brief for the fixing agent; Stimming never reads it as runtime configuration.

Schema-2 records upgrade in memory with empty observations and no edits. The collator accepts schemas 2 and 3 and writes a schema-3 aggregate without rewriting source records.

### Star Chart example

Current values come from `toys.json` and `starchart/main.js`. The edits below illustrate the format; they are not approved copy.

```yaml
feedback:
  meta:
    edits:
      tagNl: Kies een ster. Het is al oud nieuws.
  controls:
    observed:
      source: signal
      index:
        - kind: action
          id: turn
          location: bar
          label: Turn
          value: ×10
          key: T
      panel:
        helpQuip: Drag to turn the star, then click it somewhere sore.
        entries:
          - input: drag
            label: Turn the star
          - input: T
            label: Turn speed
    edits:
      panel:
        helpQuip: Turn the star, find an active region, and set it alight.
        entries:
          - input: drag
            label: Turn the star
          - input: T
            label: Change turn speed
```

## Areas

| Area | Covers |
|---|---|
| `icon` | The menu icon and how it reacts to the pointer |
| `intro` | The intro card and the emblem |
| `bar` | The control bar: slots, labels, Settings, how-to |
| `controls` | Gestures and keys on the canvas |
| `graphics` | The look: materials, light, motion, framing |
| `sound` | The voices and the mix |
| `perf` | Frame rate, start-up, idle cost, phone fit |

## Grades

| Word | Means |
|---|---|
| `bug` | The toy does a wrong thing. |
| `gaffe` | The toy works, but a thing looks or reads wrong. |
| `blocker` | The toy cannot stay on the shelf as it is. |
| `major` | A player sees it in the first minute. |
| `minor` | A player sees it after some time. |
| `polish` | Only Tom sees it. |
| `S`, `M`, `L` | Expansion size: an hour, a session, a project. `XL` (effort only): more than one project. |
