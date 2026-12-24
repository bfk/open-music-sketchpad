# openscore

A sketchpad for semi-graphic, flexibly scored music, made for mixed-ability ensembles in the spirit of [CoMA's open scores](https://www.coma.org/our-music/about-our-music/). You draw on a timeline in minutes and seconds, hear a rough realisation, and export a score, individual parts and a timing sheet.

This project isn't affiliated with CoMA, or with the MuseScore community's separate [OpenScore](https://musescore.org/en/node/252436) transcription project.

## Run it

There's no build step. Open `app/index.html` in a browser. Your sketch saves in that browser; use **Piece → Backup file** to keep a copy.

PDF export loads jsPDF from a CDN, so it needs a connection.

## What you can put on the page

| Mark | Meaning |
|---|---|
| Line | Follow the shape. Height is pitch within the part's range. |
| Held | One tone. Thickness is loudness. |
| Cloud | Scattered short notes, brushed notes or noises. |
| Cell | Boxed notes, repeated as instructed until the arrow ends. |
| Pulse | A quaver loop played by one to four groups that drift apart and meet again. |
| Poem, Sample, Note, Cue | Words, sound files, instructions, conductor cues. |

### How a pulse drifts

- **Slip:** every so often a group waits extra quavers. Everyone shares one beat.
- **Unequal loops:** groups repeat loops of different lengths. Everyone shares one beat.
- **Different speeds:** each group is slightly faster than the last. A conductor can't beat this, so each group needs a leader.

A loop can also build up or thin out note by note. The app works out when the groups meet, and can end the passage there.

## Folders

```
app/          the sketchpad: index.html, style.css, app.js, phase.js, glyphs.js
tests/        tests for the phasing arithmetic
examples/     a made-up piece, with its input sketch and output PDFs
pieces/       real pieces, one folder each, with input/ and output/
references/   links to scores worth studying
```

To check the arithmetic: `node --test tests/*.js`

## Licence

The code and `examples/` are MIT. Music and text in `pieces/` are **not** covered by it: see [pieces/README.md](pieces/README.md). Clef, accidental and rest outlines come from Noto Music, under the [SIL Open Font License](licenses/noto-music-OFL.txt).
