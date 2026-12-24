# Piece format

A piece is one JSON file, at `pieces/<name>/input/<name>.json`. This is **format 2**. The exact rules are in [app/format.js](app/format.js), which the app and the tests both use.

| Field | What it holds |
|---|---|
| `v` | Format number |
| `title`, `by` | Title and composer |
| `seed` | Fixes how clouds and cells scatter in playback |
| `lanes` | Parts, top to bottom: `id`, `name`, `who` (instruments), `players`, `kind`, `clef`, and range `lo` to `hi` in MIDI notes. Sub-parts share a `grp` |
| `sections` | In order: `id`, `name`, `d` (seconds), `pulse` (below), `pcs` (pitch classes, C = 0), `col` (colour), `note` (to players) |
| `ev` | Events: `id`, `type`, `lane`, `t` (start, seconds from the beginning), `d` (seconds), and fields that depend on `type` |

**The pulse** is a section's list of changes, such as `[{"at":0,"bpm":72},{"at":40,"bpm":null}]`. `at` is seconds from the start of the section, and the first is always 0. `bpm` is quarter notes a minute, or `null` for no pulse. No event has a speed of its own.

In a `cell` or `loop`, each item in `notes` is one pitch, or a list of pitches to play together. In a `chord`, `notes` is one stack.

Pitches are concert pitch. In lines, held tones and clouds, height runs from 0 at the top of the part's range to 1 at the bottom. Audio isn't stored: a sample keeps only its name.

`gen: 1` marks an event that was generated and not touched since.

## Changing the format

The app reads this format, and converts the one before it with [app/upgrade.js](app/upgrade.js), so that work saved only in a browser isn't lost. That file holds one step and is replaced each time. A breaking change is one pull request that:

1. raises `VERSION` in `app/format.js` and updates the rules, the app and this page
2. replaces the step in `app/upgrade.js`, adds a script that applies it, `tools/to-<number>.js`, and runs it on every piece in `pieces/` and `examples/`
3. runs `node tools/pieces.js`, then the tests
4. opens every converted piece in the app and compares its exported score with the one before

The tests fail while any piece in the repo is still in the old format. A piece in someone's browser is converted when they open it. If they skip a format, it won't open.
