# Pieces

One folder per piece:

```
pieces/my-piece/
  input/     my-piece.json, plus text and notes
  output/    score, parts, timing sheet
  private/   ignored by git: drafts, samples, anything you can't share
```

The app lists every piece from `index.json`, which `node tools/pieces.js` builds. Don't edit it by hand.

## Rights

Music written for this repository is open: [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Anyone may copy, perform, record and adapt it if they credit the composer.

That covers the composer's own work only. Poems, samples and anything else by other people keep their own terms, so give each piece a `RIGHTS.md`:

| Item | Author | Terms | Permission to perform | Permission to publish here |
|---|---|---|---|---|
| Score | | CC BY 4.0 | yes | yes |
| Poem: *title* | | | | |
| Sample: *file* | | | | |

If something can't be published here, keep it in `private/`. Check exports too: a score PDF, timing sheet or piece file contains the full words of any poem line.
