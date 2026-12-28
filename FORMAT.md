# Piece format

A piece is one JSON file, at `pieces/<name>.json`. This is **format 2**. The exact rules are in [app/format.js](app/format.js), which the app and the tests both use.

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

Optional fields:

- A part's `lines` is 1, 2, 3 or 5. Without it, parts with a clef have five and others have one. A `staff` event can override it, and `heads: "x"` gives it crosses. On fewer than five lines, the notes in `abc` are written as on a treble staff: E, B and f on three lines, G and d on two, B on one.
- A `loop`'s `steps`, `on` and `lens` count eighth notes, or sixteenths with `unit: 16`. `measure` is how many of them make a measure, for barlines and counting.
- A `loop` that fills in or empties (`unfold` is `build`, `thin` or `arch`) can have `next`: `"free"` if players move to the next line when they like, or `"cue"` if the conductor signals. Without it, they count repeats.
- A section's `open: true` means it lasts until the conductor moves on, and `d` is a rough length. An event with `go: true` lasts until then too.
- `video` on the piece says where its clips are, and `clip` on a `cue` names the one it starts. See [Video](#video).
- A section's `home` is the pitch class it settles on, one of its `pcs`. Its `style` is `"narrative"` or `"pattern"`. Both are only for building from the motif.
- `motif` on the piece is the composer's motif: `abc`, the `home` pitch class it was written around, and `meter` if it isn't 4/4. For example, `{"abc":"D4 F2 _E2","home":2}`.
- A section's `starts` gives the seconds by which a part starts it late, or early if negative, by part `id`.

Pitches are concert pitch. In lines, held tones and clouds, height runs from 0 at the top of the part's range to 1 at the bottom. Audio isn't stored: a sample keeps only its name.

`gen: 1` marks an event that was generated and not touched since.

## Video

A video is optional. A piece's `video` is `owner/repo/folder`: the clips are MP4 files in that folder of the repo's `video` branch, which has to be public. A `cue` can have a `clip`, which starts there. A cue without one leaves the picture as it was.

```json
{"id":"e1","type":"cue","lane":"","t":0,"d":0,"text":"","clip":{"file":"night.mp4","fade":4,"from":72,"to":92}}
```

| Field | What it holds |
|---|---|
| `file` | The file's name in the folder. Letters, numbers, spaces, hyphens, underscores, dots and round brackets |
| `fade` | Optional. Seconds to fade in over the clip before |
| `from`, `to` | Optional, and always together. After playing to `to`, the clip goes round from `from` until the next clip starts. Without them it stays on its last picture |

For a loop to come round without a jump, the picture at `to` has to match the picture at `from`, and the file should run on for 2 more seconds. The app crosses from one to the other there.

The rules are in [app/clips.js](app/clips.js).

## Kept loops

**Keep** in Tap a loop saves one file, at `loops/<name>.json`. The rules are in [app/kept-loop.js](app/kept-loop.js).

| Field | What it holds |
|---|---|
| `v` | Format number, 1 |
| `name`, `meter` | Its name and time signature |
| `steps`, `on` | Its length and its notes, in sixteenths |
| `parts` | Each part's loop length, as a difference from `steps` in sixteenths. The first is 0 |
| `unfold` | `"none"`, `"build"` or `"thin"` |

## Changing the format

The app reads this format, and converts the one before it with [app/upgrade.js](app/upgrade.js), so that pieces saved to a file still open. That file holds one step and is replaced each time. A breaking change is one pull request that:

1. raises `VERSION` in `app/format.js` and updates the rules, the app and this page
2. replaces the step in `app/upgrade.js`, adds a script that applies it, `tools/to-<number>.js`, and runs it on every piece in `pieces/` and `examples/`
3. runs `node tools/pieces.js`, then the tests
4. opens every converted piece in the app and compares its exported score with the one before

The tests fail while any piece in the repo is still in the old format. A piece saved to a file is converted when it's opened. If it's more than one format behind, it won't open.
