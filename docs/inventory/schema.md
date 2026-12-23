# Toy inventory (schema 3)

Tom's verdict on each toy, in one fixed format. The master improvement plan reads it.
Capture: Feedback Lab (`accesslab/`). Records: `docs/inventory/<id>.json`. Collate: `node tools/inventory.mjs` writes `docs/inventory.json`. Apply data edits: `node tools/apply-inventory.mjs [--dry] [paths...]` populates `toys.json` and `<id>/annex.json` from saved records, or from YAML: one toy's `<id>.yaml` (diff style), or the desk's one Export all bundle (`<project>-inventory.yaml`, full records under `toys:`).
`docs/toys/<id>.md` says how a toy works. This record says what Tom thinks of it.

Annex copy has a one-step path: **Save annex.json** in the desk's Annex editor sends `PUT /__annex/<id>` to `npm run dev`, and `tools/annex-save.mjs` writes `<id>/annex.json`.
It writes the body, the columns and changed songs. All other fields stay. It applies no other edit from the record, and it does not commit.
It refuses an unknown id, a toy with no page, and a file that changed after the desk read it.

## Blog bundle

The desk's **Blog bundle** button writes `<id>.blog.json`: the full record above, made self-contained so a model can write the toy's blog entry from this one file (stimming-cs3k). Two additions over the review record:

- `links`: the asset paths that exist — `page` (`<id>/`), `card` (`shared/cards/<id>.jpg`), `still` (`shared/stills/<id>.webp`), `loop` (`shared/loops/<id>.mp4`). A path is present only when the file exists (`tools/hubdata.mjs` reports the missing ones), so a model never links a 404. Slate and planned toys get `{}`.
- `annex`: always resolved. When the review left the annex untouched, the bundle fills it from `<id>/annex.json` (`markdown`, `body`, `columns`, `pairings`), not `null`.

Everything else is the schema-3 record: identity and copy (`snapshot`, `meta`), verdict and review (`verdict`, `summary`, `areas`, `findings`, `expansions`), triage, tech stack, controls and help, access markers, dates and build. Usage: hand the file to a model with "write this toy's blog entry" — no other lookups are needed.

## Record

```json
{
  "schema": 3,
  "id": "pop",
  "date": "2026-11-17",
  "build": "fresh",
  "snapshot": { "name": "Pop field", "nl": "Bubbelplastiek", "ipa": "…", "tag": "One is none.", "tagNl": "…",
                "helpQuip": "…", "accent": "oklch(0.8 0.14 250)", "emblem": "shared/emblems/pop.svg",
                "shelf": "main", "number": 2, "series": "poke", "tier": "S", "stage": null, "version": "1.5",
                "sub": null, "sound": true, "slate": false, "archive": false,
                "tech": { "tier": "three", "webgpu": false }, "access": {}, "done": true },
  "stack": { "renderer": ["three WebGL"], "libraries": ["culori", "three"], "three": "0.170.0",
             "shared": ["intro", "stim"], "bar": "Signal bar", "sound": "Web Audio", "typescript": false, "files": ["index.html"] },
  "verdict": "polish",
  "summary": "One line.",
  "meta": {
    "name": "Pop field", "nl": "Bubbelplastiek", "ipa": "…", "tag": "…", "tagNl": "…", "accent": "…", "accentBase": "",
    "series": "poke", "tier": "S", "stage": null, "number": 2, "version": "1.5", "sub": null,
    "emblem": "shared/emblems/pop.svg", "sound": true, "slate": false, "archive": false,
    "tech": { "tier": "three", "webgpu": false }, "notes": ""
  },
  "areas": {
    "icon": { "ok": true, "notes": "" }, "intro": { "ok": true, "notes": "" }, "bar": { "ok": true, "notes": "" },
    "controls": { "ok": true, "notes": "" }, "graphics": { "ok": true, "notes": "" },
    "sound": { "ok": true, "notes": "" }, "perf": { "ok": true, "notes": "" }
  },
  "access": { "gate": "auto", "flash": "none", "flashOn": "input", "motion": "calm", "colour": "none", "sound": "extra", "motor": ["hold"], "calm": true, "notes": "" },
  "triage": { "priority": "next", "effort": "M", "risk": "low", "heavy": false, "tags": "phone, perf" },
  "modular": { "toTypeScript": false, "bar": "none", "dropLegacy": false, "adopt": ["gl"], "extract": "", "notes": "" },
  "controls": {
    "observed": { "source": "signal", "captured": "2026-12-01", "index": [],
                  "panel": { "helpQuip": null, "entries": [] } },
    "edits": { "index": null, "panel": { "helpQuip": null, "entries": null } }
  },
  "annex": { "markdown": "## Notes\n\nBody copy.", "body": [{ "h": "Notes" }, { "p": "Body copy." }], "columns": 1, "pairings": [] },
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
| `meta` | Editable `toys.json` copy (`name`, `nl`, `ipa`, `tag`, `tagNl`, `accent`) and catalog fields (`series`, `tier`, `stage`, `number`, `version`, `sub`, `emblem`, `sound`, `slate`, `archive`, `tech`). `accentBase` and `notes` are review tooling, stripped when applying to `toys.json`. Values differing from `snapshot` are edits in `metaEdits` and `feedback.meta.edits`. |
| `access` | Accessibility markers (`gate`: `auto`/`on`/`off`; `flash`; `flashOn`; `motion`; `colour`; `sound`; `motor`: `hold`/`drag`/`keys`; `calm`) and review `notes`. Changes populate `toys.json` with `checked: true` and `notes` stripped. |
| `areas` | Seven areas. `ok: false` marks an area that needs work. |
| `triage` | `priority` (`now`, `next`, `later`, `never`), `effort` (`S`, `M`, `L`, `XL`), `risk` (`low`, `mid`, `high`), `heavy` (true when the toy needs a big GPU: intensive or poorly optimized), free `tags`. |
| `modular` | Moves: `toTypeScript`, `bar` (`none` or `to-signal`: move to the shared Signal bar), `dropLegacy` (old records only: the Classic builds are gone). `adopt`: shared modules to adopt. `extract`: code to lift into `shared/`. |
| `controls` | `observed` records the current interface and How to play panel. `edits` holds requested replacements (`panel.helpQuip` and `panel.nudge` also populate `toys.json`). |
| `annex` | `null` when unchanged, or `{ markdown, body, columns, pairings }`. Populates `<id>/annex.json` via `buildAnnexJson` while preserving every field the editor does not own (`tech`, `credits`, `notes`, `dummy`). Back to `null` after Save annex.json. |
| `findings` | Bugs and gaffes. One row each. `area` can also be `meta`. |
| `expansions` | Ideas that add to the toy. One row each. |
| `shelfMove` | `none`, `to-main`, `to-lab` or `to-slate`. A wish only; Tom moves toys. |

## Control observations and edits

Schema 3 separates facts from requests. `controls.observed` describes the interface Tom reviewed. `controls.edits` describes work to do. Verdicts, findings, priorities, and notes remain review-only.

A control index row has `kind` (`action`, `choice`, `slider`, `setting`, `gesture`, or `system`), a stable `id`, `location` (`bar`, `settings`, `canvas`, or `system`), and its stable `label`. Optional `value` records the current dynamic display separately. Optional `group`, `key`, `control`, and `options` describe the implementation. Options hold string `value` and `label`, with optional `group` and `key`.

`observed.panel.helpQuip` comes from `toys.json`. `observed.panel.entries` holds ordered `{ input, label }` rows from `bar.help`, or the effective fallback from `bar.keys`, action keys, and option keys. Signal capture includes computed labels and player-facing settings. Dev controls stay out. Canvas gestures and own-bar controls can be entered manually.

`edits.index` and `edits.panel.entries` are complete ordered replacements when non-null. A row with `delete: true` is marked for removal and stays visible in the desk until restored. `edits.panel.helpQuip: ""` removes pane 1; null means no edit. `edits.panel.nudge` is null (no edit) or the toy's whole nudge list: up to four `{ input, text, box? }` lines (`input` may be an icon name; `box: 'hold'` keeps the flash box behind the line), written to `toys.json` `nudge`; an empty list removes the field. Metadata and helper edits target `toys.json`. Control labels and help entries target the toy's bar spec or toy code. Exported YAML is a brief for the fixing agent; Stimming never reads it as runtime configuration.

Schema-2 records upgrade in memory with empty observations and no edits. The collator accepts schemas 2 and 3 and writes a schema-3 aggregate without rewriting source records.

### Star Chart example

Current values come from `toys.json` and `starchart/src/main.ts`. The edits below illustrate the format; they are not approved copy.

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
