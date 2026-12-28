# Open music sketchpad

A sketchpad for semi-graphic, flexibly scored music, made for mixed-ability ensembles in the spirit of [CoMA's open scores](https://www.coma.org/our-music/about-our-music/). You draw on a timeline in minutes and seconds, hear a rough realisation, and export a score, individual parts and a timing sheet.

This project isn't affiliated with CoMA.

**[Open the app](https://bfk.github.io/open-music-sketchpad/)** or **[read the manual](docs/manual.md)**.

![A ten-minute piece on one screen](docs/images/whole.png)

## Run it yourself

There's no build step. Open `app/index.html` in a browser, or serve the folder (`python3 -m http.server`) to see the pieces in the repo too.

The app is plain JavaScript, loaded in the order listed in `app/index.html`. The files share one set of names, so there are no imports. Each starts with a line saying what it's for. Good places to begin:

| File | For |
|---|---|
| `piece.js` | The piece being worked on, and undo |
| `timing.js`, `timemap.js`, `tempo.js` | When things happen, and where that falls on the page |
| `tap.html`, `tap.js` | Tap a loop, the rhythm scratch pad for phones |
| `token.html`, `token.js` | The page for choosing a repo and its token, kept apart so password managers get it right |
| `kept-loop.js`, `kept-loops.js` | Loops kept from it, and using them in a score |
| `draw.js`, `engrave.js` | Drawing events and notation |
| `loop-pages.js` | The pages that write out a player's loops, line by line |
| `clips.js`, `video.js`, `video-panel.js` | Which video clip shows when, playing it above the score, and choosing clips |
| `motif.js`, `motif-panel.js` | Working the composer's motif into phrases and loops, and choosing between them |
| `places.js`, `note-editor.js` | Changing written notes by where they fall, and doing it with a finger |
| `counterpoint.js`, `counterpoint-panel.js` | Writing other parts against a line, and choosing between them |
| `fugue.js`, `fugue-panel.js` | Planning the opening of a fugue from a subject, and writing it |
| `controls.js` | What settings panels are made of, and the rules they follow |
| `panel.js`, `input.js`, `screen.js` | Editing |
| `saving.js`, `github.js`, `repo.js` | GitHub |
| `stories.js` | The six drafts with a story. To add one, write its sections and what each part does in them |

`clips.js`, `counterpoint.js`, `format.js`, `fugue.js`, `motif.js`, `notation.js`, `phase.js`, `places.js`, `repo.js`, `tempo.js` and `timemap.js` have no screen code and run in Node too.

## Pieces in the repo

The app keeps pieces in a GitHub repo, one file each in `pieces/`. By default that's this one, but it can [connect to any other](docs/manual.md#connecting-to-github), public or private. Any repo will do: the app makes the folders it needs. A web address ending in `#name` opens a piece from this repo, and `#owner/repo/name` opens one from any public repo. The manual covers [saving to the repo](docs/manual.md#saving-and-sharing).

GitHub is the only place a piece is kept. The browser holds the token, and a copy of the work open in the current tab so that a reload doesn't lose it. One-tap saving commits to the repo's main branch with that token. Any page on the same `github.io` address could read it, so keep it limited to one repo, with Contents: read and write and nothing else, and a short expiry.

`node tools/pieces.js` checks and tidies pieces edited by hand.

Suggestions for a piece are welcome as pull requests. The manual explains [how to collaborate](docs/manual.md#collaborating), and you don't need to be a programmer.

### Score and parts

When a piece in this repo changes on `main`, GitHub prints its score, a part for each instrument and the timing sheet, and puts them on the [scores branch](https://github.com/bfk/open-music-sketchpad/tree/scores). It takes a minute or two. That branch holds only the current set and keeps no history, so PDFs don't build up in the repo. To print them yourself, run `node tools/render.js` with Node 22 and Chrome.

### Video

A piece can have a video, though most won't. It's made of clips that start on the conductor's cues, and you [choose them in the app](docs/manual.md#video). The files live on the [video branch](https://github.com/bfk/open-music-sketchpad/tree/video), so they stay out of the way of changes to the app and the pieces. A plain `git clone` fetches that branch too, about 260 MB. To leave it out, use `git clone --single-branch`. There's one folder for each piece, with the same name as the piece.

Files hold one event per line, so a pull request shows what changed in the music. See [FORMAT.md](FORMAT.md) for the format, and how to change it.

## Folders

```
index.html    forwards to the app, for GitHub Pages
app/          the sketchpad. No build step
pieces/       real pieces, one file each
loops/        rhythms kept from Tap a loop, one file each
examples/     a made-up piece
docs/         the manual
tools/        pieces.js checks and tidies pieces, render.js prints them, chrome.js runs Chrome for the printer and the tests
tests/        see below
references/   links to scores worth studying
```

## Tests

`node --test tests/*.test.js 'tests/browser/*.test.js'`

The first set needs only Node 22. The browser set also needs Chrome. It works the real app, with a stand-in for GitHub: editing, touch, saving, drafts, printing and video. There's nothing to install for either.

## Branches

Work happens on `feature/…` and `fix/…` branches, which can be deleted once merged. Never delete `scores` or `video`, and never merge them: they hold the current PDFs and the video clips.

## Licence

The code and `examples/` are [MIT](LICENSE). Music in `pieces/` and `loops/` is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) unless a `RIGHTS.md` beside it says otherwise. Poems and samples may have their own terms: see [pieces/README.md](pieces/README.md). Music symbols and their measurements come from [Bravura](https://github.com/steinbergmedia/bravura), under the [SIL Open Font License](licenses/bravura-OFL.txt). Staves are engraved by [VexFlow](https://github.com/vexflow/vexflow), under the [MIT licence](licenses/vexflow-MIT.txt). PDF export uses [jsPDF](https://github.com/parallax/jsPDF), under the [MIT licence](licenses/jspdf-MIT.txt).
