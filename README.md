# Open music sketchpad

A sketchpad for semi-graphic, flexibly scored music, made for mixed-ability ensembles in the spirit of [CoMA's open scores](https://www.coma.org/our-music/about-our-music/). You draw on a timeline in minutes and seconds, hear a rough realisation, and export a score, individual parts and a timing sheet.

This project isn't affiliated with CoMA.

## Run it

There's no build step. Open `app/index.html` in a browser, or serve the folder (`python3 -m http.server`) to see the pieces in the repo too. 

## Start, save and undo

The first screen drafts a piece for you: choose a shape, length, pitches and fullness, and keep trying others until one is worth arguing with. Or start blank.

Six drafts have a story, and each comes out differently every time:

- **River:** a splash, whole-tone rivulets, channels that break off with loops of their own, a wide Dorian current moving in parallel, and a lake that ripples and settles. Whole tone and Dorian on the same centre share three pitches, and the channels narrow to those while the mode changes.
- **Zoo:** one tune for walking between the cages, half as long each time it returns. Every animal comes back at feeding time, an open section with the conductor as keeper.
- **Everest:** the pitches climb a ladder of fifths as the music thins, up to a summit the conductor can hold. Base camp returns with the same loops, minus one part.
- **AI Apocalypse:** a simple tune is copied, perfected, then sped up until nobody could conduct it. After a power cut it returns, slower, without its last note.
- **Murmuration:** no pulse anywhere. Each part follows its neighbour's curve a moment later.
- **Clock shop:** one beat a second, a loop of a different length in each part, and all of them come round together at noon.

They're in [app/stories.js](app/stories.js). To add one, write its sections and what each part does in them. Sounds for the electronics are only named, and the voice is left empty.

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
| Chord | Stacked notes, held. Everyone plays them all, or players follow an instruction such as *Pick one*. |
| Loop | A pattern in eighth notes, repeated by one to four groups that drift apart and meet again. |
| Notes | Notation on a staff: notes, chords, rests, ties, triplets, slurs, dynamics, hairpins, accents, staccato, tenuto, fermatas and words above a note. Tap it in, or type ABC. |
| Poem, Sample, Note, Cue | Words, sound files, instructions, conductor cues. |

### The pulse

The whole score shares one pulse, shown in the strip under the timings. Any stretch of the timeline either has a pulse, in quarter notes a minute, or has none. Tap the strip to change it, or to add a change partway through a section.

- **With a pulse:** loops and staves start on a beat, and follow any change of speed. Parts can still use different time signatures at the same time.
- **Without one:** the conductor works from the timings and a stopwatch. Staves are in free time: the notes share the seconds you give them. Loops need a pulse, so the app flags any that have none.

Playback doesn't stop for a fermata. The app flags one that falls while another part is still counting.

### Open sections

Tick **Open** in a section's settings and it lasts until the conductor moves on. You give it a rough length, used for the layout and for playback. Anything that reaches the end gets an arrow, meaning keep going until the cue. After the cue the times start again from 0:00, because a stopwatch started earlier would be wrong.

### Parts that start at different times

A section can start early or late for some parts, so that they enter one at a time or overlap. The section line then steps from part to part. This sets where each part's section begins; it doesn't move the music.

### How loops drift

- **Slip:** every so often a group waits extra eighth notes.
- **Unequal loops:** groups repeat loops of different lengths.

Both keep to the shared pulse. In loops and cells, join notes with `+` to play them together, such as `C4+E4+G4`.

## Staves and parts

A part's staves can have five lines, or three (high, middle, low), two (high, low) or one (rhythm only). With fewer than five, players choose their own notes for each line. Percussion starts with one. A single passage can differ from the rest of its part. Notes on a five-line staff can also use crosses for noteheads, meaning follow the shape on any pitches.

The default is four pitched parts in treble and bass clef, with percussion, keyboard, voice and electronics added separately. Rename any part and list its instruments. Split any part into sub-parts, and add, remove or reorder staves as you go. The score is always at concert pitch.

There are three views. **Whole** shows the piece at a glance and **Section** fits one section to the screen, both with time evenly spaced. **Notes** is for reading and writing: it gives written notes the room they need, and everything else stretches to stay in time with them.

On a touch screen, spread or pinch two fingers anywhere on the score to change view, or slide two fingers to pan. Tap something to select it, then drag to move it. Once you've drawn with a pencil, fingers pan and the pencil draws. **Work on this part alone**, in a part's settings, shows one part larger.

You edit one continuous strip. The app breaks it into lines and pages when you make a PDF, and can leave out staves that rest for a whole line. There are no page layout controls.

Parts export as written, in treble, bass or alto clef, or transposed for B♭, E♭, F and G instruments. If you list a part's instruments, such as `Clarinet, Alto sax, Viola`, the export makes one copy for each key and clef they need.

Staves are engraved by VexFlow and spaced for reading, so the ruler's seconds are uneven where there are notes. Barlines and beats line up across all staves. There are no key signatures or grace notes yet, and one voice per staff. The ABC support is a small subset, with an eighth note as the unit.

## Pieces in the repo

Pieces live beside the app that reads them. The start screen lists everything in `pieces/` and `examples/`, and opening one makes your own copy to work on. A web address ending in `#name` opens that piece directly.

To save a piece, use **Piece → Save to the repo**. There are two ways:

- **Copy and open GitHub** copies the piece and opens the right file on GitHub. Paste, then commit. Nothing to set up.
- **Save to repo** commits to `main` in one tap. It needs a GitHub fine-grained token, limited to this repo, with Contents: read and write and nothing else. The token stays in that browser, where any page on the same `github.io` address could read it, so keep it narrow and short-lived.

If someone else has saved a newer version, the one-tap save stops and asks. A saved piece can take a minute or so to appear on the web page.

`node tools/pieces.js` checks and tidies pieces edited by hand.

### Score and parts

When a piece changes on `main`, GitHub prints its score, a part for each instrument and the timing sheet, and puts them on the [scores branch](https://github.com/bfk/open-music-sketchpad/tree/scores). It takes a minute or two. That branch holds only the current set and keeps no history, so PDFs don't build up in the repo. To print them yourself, run `node tools/render.js` with Node 22 and Chrome.

The app's own **Make PDF** is for quick copies. The ones on the scores branch are sharper in print.

Files hold one event per line, so a pull request shows what changed in the music. See [FORMAT.md](FORMAT.md) for the format, and how to change it.

## Folders

```
index.html    forwards to the app, for GitHub Pages
app/          the sketchpad. No build step
pieces/       real pieces, one folder each
examples/     a made-up piece, laid out the same way
tools/        pieces.js checks and tidies pieces, render.js prints them
tests/        phasing, notation, transposition, saving, and every piece in the repo
references/   links to scores worth studying
```

To run the tests: `node --test tests/*.js`

## Licence

The code and `examples/` are [MIT](LICENSE). Music in `pieces/` is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) unless its folder says otherwise. Poems and samples may have their own terms: see [pieces/README.md](pieces/README.md). Music symbols and their measurements come from [Bravura](https://github.com/steinbergmedia/bravura), under the [SIL Open Font License](licenses/bravura-OFL.txt). Staves are engraved by [VexFlow](https://github.com/vexflow/vexflow), under the [MIT licence](licenses/vexflow-MIT.txt). PDF export uses [jsPDF](https://github.com/parallax/jsPDF), under the [MIT licence](licenses/jspdf-MIT.txt).
