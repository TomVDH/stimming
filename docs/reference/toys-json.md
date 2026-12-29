# `toys.json`

The one source for each toy's names, texts, shelf, series, access record and tags. Add a new toy here.

## Fields

One entry per toy, every field present, in this order: `name`, `nl`, `ipa`, `tag`, `tagNl`, `helpQuip`, `number`, `series`, `stage`, `version`, `emblem`, `accent`, `sound`, `access`, `a11y`, `tech`, `tier`, `sub`. Use null, not a missing key.
Main shelf first by number, then the Lab by name.

| Field | Holds | Who sets it |
|---|---|---|
| `name`, `nl`, `ipa` | Name, Dutch name, its sound | An agent drafts, Tom sets |
| `tag`, `tagNl` | The motto in both languages | Tom |
| `helpQuip` | The line the `?` key shows first. It is not the motto. Null opens straight on the controls | An agent drafts, Tom sets |
| `number` | Its place on the main shelf. Null in the Lab | Tom |
| `version` | A string. Set, with no `archive`: the toy is on the main shelf and on the public site. `"1.5"` at first; `"2.0"` is the approved label. Null in the Lab | Tom |
| `stage` | `"concept"`, `"alpha"`, `"beta"` or null | Tom |
| `tier` | `"S"`, `"A"`, `"B"`, `"C"` or null (`docs/tiers.md`). `tech.tier` is a different thing: the renderer | Tom |
| `archive` | `true` takes a toy off both shelves; All Toys still lists it | Tom |
| `slate`, `sub` | Slate toy; Lab tag | Tom |
| `sound` | Whether the toy makes sound | The toy's chat |
| `access` | The access record, below | The toy's chat |
| `a11y` | Support for the Access and Calm settings: `"full"` honours both, `"partial"` some, `"none"` or absent neither. `full` shows the group in Settings, `partial` in the Dev sheet | The toy's chat |
| `tech` | Renderer tags. `node tools/techtags.mjs --write` writes them; never edit by hand | The tool |
| `slowtv` | Slow TV settings: `calmMs`, `sleepMs`, `notice` (`shared/slowtv.ts`). Only toys that have it | The toy's chat |
| `nudge` | Hint lines (`docs/standards/nudges.md`) | The toy's chat |

## The access record

One `access` object per toy in `toys.json`, after `sound`. `null` means "not checked yet". The shell shows nothing for `null`.

```json
"access": {
  "flash": "strobe",
  "flashOn": "input",
  "motor": ["hold"],
  "colour": "none",
  "sound": "extra",
  "motion": "strong",
  "calm": true,
  "checked": "2026-11-24 code"
}
```

| Field | Values | Meaning |
|---|---|---|
| `flash` | `none`, `soft`, `strobe` | `strobe`: more than 3 large flashes in some 1 s window is possible. `soft`: large flashes, never more than 3 in 1 s. `none`: no large flash, no red flash. |
| `flashOn` | `auto`, `input` | `auto`: flashes come without input (lightning, a show). `input`: only a press makes them. |
| `motor` | list of `hold`, `drag`, `keys` | What play needs. An optional hold or drag is not listed. Empty list: one relaxed tap or a loose drag is enough. |
| `colour` | `none`, `hint`, `needed` | `needed`: play or meaning depends on telling hues apart. |
| `sound` | `none`, `extra`, `needed` | `needed`: some information is in the sound only. |
| `motion` | `none`, `calm`, `strong` | `strong`: large camera moves, fast spin, zoom or shake. |
| `calm` | `true`, `false` | The toy honours the Calm setting. |
| `checked` | `"<date> code"` or `"<date> measured"` | How the record was made. |

- "Large" follows WCAG 2.3.1: about a quarter of a 1024 × 768 view (341 × 256 px), or the whole stage.
- A flash is a pair of opposite changes of 10 % or more in relative luminance, where the darker state is below 0.80. A saturated red change counts on its own.
- The `sound` field in `toys.json` stays. `access.sound` adds the "needed" level.

Who fills it:

1. The toy's own chat drafts the record from the code, `checked: "<date> code"`.
2. The flash meter (`docs/plans/access.md`, section 4) measures `flash`. The record then says `measured`.
3. Tom confirms the record at sign-off, with the other `data-done` checks.
