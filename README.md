# Open music sketchpad

A sketchpad for semi-graphic, flexibly scored music, made for mixed-ability ensembles in the spirit of [CoMA's open scores](https://www.coma.org/our-music/about-our-music/). You draw on a timeline in minutes and seconds, hear a rough realisation, and export a score, individual parts and a timing sheet.

This project isn't affiliated with CoMA.

**[Open the app](https://bfk.github.io/open-music-sketchpad/)** or **[read the manual](docs/manual.md)**.

![A ten-minute piece on one screen](docs/images/whole.png)

## Run it yourself

There's no build step. Open `app/index.html` in a browser, or serve the folder (`python3 -m http.server`) to see the pieces in the repo too.

The app is plain JavaScript in `app/`. The six drafts with a story are in [app/stories.js](app/stories.js). To add one, write its sections and what each part does in them.

## Pieces in the repo

Pieces live beside the app that reads them. The start screen lists everything in `pieces/` and `examples/`, and a web address ending in `#name` opens that piece directly. The manual covers [saving to the repo](docs/manual.md#saving-and-sharing).

One-tap saving commits to `main` with a GitHub token kept in the browser. Any page on the same `github.io` address could read it, so keep it limited to this repo, with Contents: read and write and nothing else, and a short expiry.

`node tools/pieces.js` checks and tidies pieces edited by hand.

### Score and parts

When a piece changes on `main`, GitHub prints its score, a part for each instrument and the timing sheet, and puts them on the [scores branch](https://github.com/bfk/open-music-sketchpad/tree/scores). It takes a minute or two. That branch holds only the current set and keeps no history, so PDFs don't build up in the repo. To print them yourself, run `node tools/render.js` with Node 22 and Chrome.

Files hold one event per line, so a pull request shows what changed in the music. See [FORMAT.md](FORMAT.md) for the format, and how to change it.

## Folders

```
index.html    forwards to the app, for GitHub Pages
app/          the sketchpad. No build step
pieces/       real pieces, one folder each
examples/     a made-up piece, laid out the same way
docs/         the manual
tools/        pieces.js checks and tidies pieces, render.js prints them
tests/        phasing, notation, transposition, saving, and every piece in the repo
references/   links to scores worth studying
```

To run the tests: `node --test tests/*.js`

## Branches

Work happens on `feature/…` and `fix/…` branches, which can be deleted once merged. Never delete `scores`: it holds the current PDFs.

## Licence

The code and `examples/` are [MIT](LICENSE). Music in `pieces/` is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) unless its folder says otherwise. Poems and samples may have their own terms: see [pieces/README.md](pieces/README.md). Music symbols and their measurements come from [Bravura](https://github.com/steinbergmedia/bravura), under the [SIL Open Font License](licenses/bravura-OFL.txt). Staves are engraved by [VexFlow](https://github.com/vexflow/vexflow), under the [MIT licence](licenses/vexflow-MIT.txt). PDF export uses [jsPDF](https://github.com/parallax/jsPDF), under the [MIT licence](licenses/jspdf-MIT.txt).
