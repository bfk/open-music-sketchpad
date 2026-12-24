# Pieces

Each piece is one file, such as `river.json`. Every save is a commit, so GitHub keeps the earlier versions and there's no need for copies.

If a piece gathers poems, samples or notes, put them in a folder with the same name:

```
pieces/
  river.json
  river/
    RIGHTS.md    who made what, and on what terms
    private/     ignored by git: anything you can't share
```

## Rights

Music written for this repository is open: [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Anyone may copy, perform, record and adapt it if they credit the composer.

That covers the composer's own work only. Poems, samples and anything else by other people keep their own terms, so a piece that uses any needs a `RIGHTS.md` in its folder:

| Item | Author | Terms | Permission to perform | Permission to publish here |
|---|---|---|---|---|
| Score | | CC BY 4.0 | yes | yes |
| Poem: *title* | | | | |
| Sample: *file* | | | | |

The score, parts and timing sheet are made automatically and kept on the [scores branch](https://github.com/bfk/open-music-sketchpad/tree/scores), about a minute after you save.

If something can't be published here, keep it in the piece's `private/` folder. That goes for the piece file too: it holds the full words of any poem line, and so do the score, parts and timing sheet made from it, which are public.
