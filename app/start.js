const buildHome = () => {
  $('h-man').href = `https://github.com/${REPO}/blob/main/docs/manual.md`;
  $('h-repo').onclick = e => {
    const b = e.target.closest('button');
    if (b) openFromRepo(b.dataset.repo);
  };
  for (const [id, f] of [
    ['h-stories', q => q.story],
    ['h-shapes', q => !q.story],
  ])
    $(id).innerHTML = Object.entries(SHAPES)
      .filter(q => f(q[1]))
      .map(
        ([k, q]) =>
          `<button data-shape="${k}" aria-pressed="${draftOptions.shape === k}"><b>${q.n}</b><small>${q.p}</small></button>`,
      )
      .join('');
  $('h-title').value = draftOptions.title;
  $('h-min').value = draftOptions.min;
  $('h-den').value = draftOptions.den;
  $('h-scale').innerHTML = [
    ['any', 'Surprise me'],
    ['dorian', 'Dorian'],
    ['aeolian', 'Aeolian (minor)'],
    ['mixolydian', 'Mixolydian'],
    ['lydian', 'Lydian'],
    ['pentatonic', 'Pentatonic'],
    ['in', 'In scale (Japanese)'],
    ['whole', 'Whole tone'],
    ['octatonic', 'Octatonic'],
    ['chromatic', 'Chromatic'],
  ]
    .map(q => `<option value="${q[0]}" ${q[0] === draftOptions.scale ? 'selected' : ''}>${q[1]}</option>`)
    .join('');
  $('h-root').innerHTML = [['any', 'Any'], ...PITCH_NAMES.map((n, i) => [i, n])]
    .map(
      q => `<option value="${q[0]}" ${String(q[0]) === String(draftOptions.root) ? 'selected' : ''}>${q[1]}</option>`,
    )
    .join('');
  $('h-parts').innerHTML = draftOptions.parts
    .map(
      (l, i) =>
        (i < 4
          ? `<span>${i + 1}</span>`
          : `<input type="checkbox" id="h-on${i}" aria-label="Include ${esc(l.name)}" ${l.on === false ? '' : 'checked'}>`) +
        `<input id="h-n${i}" aria-label="Name of part ${i + 1}" value="${esc(l.name)}"><input id="h-w${i}" aria-label="Instruments for part ${i + 1}" placeholder="${['Flute, Violin', 'Clarinet, Alto sax', 'Viola, Horn', 'Cello, Bassoon', 'Any percussion', 'Piano', 'Speaker', 'Samples'][i]}" value="${esc(l.who)}">`,
    )
    .join('');
  for (const id of ['h-stories', 'h-shapes'])
    $(id).onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      draftOptions.shape = b.dataset.shape;
      for (const q of document.querySelectorAll('[data-shape]')) q.setAttribute('aria-pressed', q === b);
      newDraft();
    };
  $('h-again').onclick = newDraft;
  $('h-title').oninput = e => {
    draftOptions.title = e.target.value;
    currentDraft.title = draftOptions.title || 'Untitled';
    rememberDraftOptions();
  };
  $('h-min').onchange = e => {
    draftOptions.min = clamp(parseFloat(e.target.value) || 10, 0.5, 60);
    e.target.value = draftOptions.min;
    newDraft();
  };
  $('h-den').onchange = e => {
    draftOptions.den = +e.target.value;
    newDraft();
  };
  $('h-scale').onchange = e => {
    draftOptions.scale = e.target.value;
    newDraft();
  };
  $('h-root').onchange = e => {
    draftOptions.root = e.target.value;
    newDraft();
  };
  draftOptions.parts.forEach((l, i) => {
    const same = () => currentDraft.lanes.find(q => q.id === l.id);
    $('h-n' + i).oninput = e => {
      l.name = e.target.value;
      if (same()) same().name = l.name;
      rememberDraftOptions();
    };
    $('h-w' + i).oninput = e => {
      l.who = e.target.value;
      if (same()) same().who = l.who;
      rememberDraftOptions();
    };
    if (i > 3)
      $('h-on' + i).onchange = e => {
        l.on = e.target.checked;
        newDraft();
      };
  });
  $('h-go').onclick = () => {
    const n = currentDraft;
    draftOptions.title = '';
    $('h-title').value = '';
    createPiece(n);
  };
  $('h-ex').onclick = () => createPiece(examplePiece());
  $('h-file').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    let n;
    try {
      n = JSON.parse(await f.text());
    } catch {
      showMessage("That isn't a piece saved from here");
      return;
    }
    const o = Format.problems(n);
    if (o.length) {
      console.warn(o);
      showMessage("That piece won't open. " + o[0]);
      return;
    }
    createPiece(n);
  };
  $('h-list').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.open) openPiece(d.open);
    if (d.dup) {
      const q = Lib.get(d.dup),
        n = JSON.parse(q.json);
      n.title += ' (copy)';
      n.updated = Date.now();
      Lib.put({ ...q, id: uid() + uid(), title: n.title, updated: n.updated, json: JSON.stringify(n) });
      listPieces();
    }
    if (d.rm) {
      if (!d.sure) {
        d.sure = 1;
        b.textContent = 'Delete it?';
        return;
      }
      Lib.del(d.rm);
      listPieces();
    }
  };
};
$('back').onclick = goHome;
Engrave.load().then(ok => {
  if (ok && !atHome) {
    redraw();
    if (selected) refreshPanel();
  }
});
buildHome();
{
  const id = Lib.pref('cur'),
    want = () => {
      try {
        return decodeURIComponent(location.hash.slice(1));
      } catch {
        return '';
      }
    },
    first = want();
  id && Lib.get(id) ? openPiece(id) : goHome();
  /* a link ending in #name opens that piece from the repo */
  loadRepoPieces().then(() => {
    const q = repoPieces.find(q => q.name === first);
    if (!q) return;
    if (currentId && repoLink().repo === first)
      fetchRepoPiece(q).then(t => {
        if (t && !repoLink().seen?.includes(Repo.hash(t)))
          showMessage('The repo has a newer version. Open it from Pieces');
      });
    else openFromRepo(first);
  });
  addEventListener('hashchange', () => want() && openFromRepo(want()));
}
let lastWindowWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== lastWindowWidth) {
    lastWindowWidth = innerWidth;
    atHome ? drawPreview() : setLevel(viewLevel, viewTime, visibleWidth() * 0.3);
  }
});
if (location.hostname === 'localhost' || location.protocol === 'file:')
  window.__t = {
    bundle: repoFiles,
    secAt: sectionAt,
    laneSecs: sectionSpansFor,
    origin: clockStart,
    tm: clockTime,
    rough: roughLines,
    spans,
    isFree,
    ticks: tickTimes,
    meets: loopMeetings,
    Tempo,
    Engrave,
    TimeMap,
    makeMap: makeTimeMap,
    setLevel,
    setFocus,
    get lv() {
      return viewLevel;
    },
    get P() {
      return drawMap;
    },
    get PZ() {
      return screenMap;
    },
    get Z() {
      return zoom;
    },
    get focus() {
      return focusGroup;
    },
    ed: noteEditor,
    Format,
    Repo,
    fromRepo: openFromRepo,
    link: repoLink,
    get S() {
      return piece;
    },
    get D() {
      return currentDraft;
    },
    H: draftOptions,
    Lib,
    draft: makeDraft,
    SHAPES,
    SCALES,
    withS: withPiece,
    secs: sectionSpans,
    total: totalTime,
    home: goHome,
    open: openPiece,
    create: createPiece,
    plan: planPlayback,
    pages: printPages,
    makePdf,
    sheet: timingSheet,
    check: checkPiece,
    act: makeEdit,
    gen: generateOptions,
    generate,
    example: examplePiece,
    Notation,
    get sel() {
      return selected;
    },
    get cur() {
      return currentId;
    },
    load(j) {
      piece = j;
      showWhole();
    },
  };
