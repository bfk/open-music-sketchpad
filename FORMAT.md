# Piece format

A piece is one JSON file, at `pieces/<name>/input/<name>.json`. This is **format 1**. The exact rules are in [app/format.js](app/format.js), which the app and the tests both use.

| Field | What it holds |
|---|---|
| `v` | Format number |
| `title`, `by` | Title and composer |
| `seed` | Fixes how clouds and cells scatter in playback |
| `lanes` | Parts, top to bottom: `id`, `name`, `who` (instruments), `players`, `kind`, `clef`, and range `lo` to `hi` in MIDI notes. Sub-parts share a `grp` |
| `sections` | In order: `id`, `name`, `d` (seconds), `pcs` (pitch classes, C = 0), `col` (colour), `note` (to players) |
| `ev` | Events: `id`, `type`, `lane`, `t` (start, seconds from the beginning), `d` (seconds), and fields that depend on `type` |

Pitches are concert pitch. In lines, held tones and clouds, height runs from 0 at the top of the part's range to 1 at the bottom. Audio isn't stored: a sample keeps only its name.

`gen: 1` marks an event that was generated and not touched since.

## Changing the format

The app reads one format only, with no code for old ones. A breaking change is one pull request that:

1. raises `VERSION` in `app/format.js` and updates the rules, the app and this page
2. adds a one-off script, `tools/to-<number>.js`, and runs it on every piece in `pieces/` and `examples/`
3. runs `node tools/pieces.js`, then the tests
4. opens every converted piece in the app and compares its exported score with the one before

The tests fail while any piece in the repo is still in the old format. Pieces that exist only in someone's browser aren't converted, so save anything you want to keep to the repo before the change is merged.
