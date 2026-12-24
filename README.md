# Open music sketchpad

A sketchpad for semi-graphic, flexibly scored music, made for mixed-ability ensembles in the spirit of [CoMA's open scores](https://www.coma.org/our-music/about-our-music/). You draw on a timeline in minutes and seconds, hear a rough realisation, and export a score, individual parts and a timing sheet.

This project isn't affiliated with CoMA.

## Run it

There's no build step. Open `app/index.html` in a browser. PDF export loads jsPDF from a CDN, so it needs a connection.

## Start, save and undo

The first screen drafts a piece for you: choose a shape, length, pitches and fullness, and keep trying others until one is worth arguing with. Or start blank.

**River** is a shape with a story: a splash, whole-tone rivulets, channels that break off with loops of their own, a wide Dorian current moving in parallel, and a lake that ripples and settles. Whole tone and Dorian on the same centre share three pitches, and the channels narrow to those while the mode changes.

Inside a piece, any section can generate material for its empty parts. **Try another** replaces only what was generated, never what you drew or changed.

Pieces save as you work, in the browser. **Piece → Save to a file** makes a copy you can move or commit, and **Open a saved file** on the first screen brings it back. You can also save named versions of a piece and go back to them.

Undo keeps up to 200 steps while a piece is open, and the most recent 40 or so after you close it.

## What you can put on the page

| Mark | Meaning |
|---|---|
| Line | Follow the shape. Height is pitch within the part's range. |
| Held | One tone. Thickness is loudness. |
| Cloud | Scattered short notes, brushed notes or noises. |
| Cell | Boxed notes, repeated as instructed until the arrow ends. |
| Pulse | A quaver loop played by one to four groups that drift apart and meet again. |
| Notes | Metred notation on a staff: notes, rests, ties, triplets, slurs, dynamics. Tap it in, or type ABC. |
| Poem, Sample, Note, Cue | Words, sound files, instructions, conductor cues. |

### How a pulse drifts

- **Slip:** every so often a group waits extra quavers. Everyone shares one beat.
- **Unequal loops:** groups repeat loops of different lengths. Everyone shares one beat.
- **Different speeds:** each group is slightly faster than the last. A conductor can't beat this, so each group needs a leader.

A loop can also build up or thin out note by note. The app works out when the groups meet, and can end the passage there.

## Staves and parts

The default is four pitched parts in treble and bass clef, with percussion, keyboard, voice and electronics added separately. Rename any part and list its instruments. Split any part into sub-parts, and add, remove or reorder staves as you go. The score is always at concert pitch.

You edit one continuous strip. The app breaks it into lines and pages when you make a PDF, and can leave out staves that rest for a whole line. There are no page layout controls.

Parts export as written, in treble, bass or alto clef, or transposed for B♭, E♭, F and G instruments. If you list a part's instruments, such as `Clarinet, Alto sax, Viola`, the export makes one copy for each key and clef they need.

Staff notation has limits: no key signatures, no grace notes, one voice per staff, and accidentals are written out. Notes are spaced by time so that every staff lines up. The ABC support is a small subset, with a quaver as the unit.

## Folders

```
app/          the sketchpad: index.html, style.css, app.js, phase.js,
              notation.js, glyphs.js
tests/        tests for phasing, notation and transposition
examples/     a made-up piece, with its input sketch and output PDFs
pieces/       real pieces, one folder each, with input/ and output/
references/   links to scores worth studying
```

To run the tests: `node --test tests/*.js`

## Licence

The code and `examples/` are [MIT](LICENSE). Music in `pieces/` is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) unless its folder says otherwise. Poems and samples may have their own terms: see [pieces/README.md](pieces/README.md). Clef, accidental and rest outlines come from Noto Music, under the [SIL Open Font License](licenses/noto-music-OFL.txt).
