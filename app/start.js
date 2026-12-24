/* Sets up the first screen and opens whatever the address names. */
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
    };
    $('h-w' + i).oninput = e => {
      l.who = e.target.value;
      if (same()) same().who = l.who;
    };
    if (i > 3)
      $('h-on' + i).onchange = e => {
        l.on = e.target.checked;
        newDraft();
      };
  });
  $('h-go').onclick = () => {
    const p = currentDraft;
    draftOptions.title = '';
    $('h-title').value = '';
    openPiece(p);
  };
  $('h-file').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      openPiece(readPiece(await f.text()));
    } catch (e) {
      showMessage("That file won't open. " + e.message);
    }
  };
  $('h-list').onclick = e => {
    const b = e.target.closest('button'),
      id = b?.dataset.open || b?.dataset.rm;
    if (!id) return;
    if (b.dataset.open) {
      const q = leftovers().find(q => q.id === id);
      try {
        openPiece(readPiece(q.json), q.repo ? { name: q.repo, seen: q.seen || [] } : null, { saved: '' });
        leftoverId = id;
      } catch (e) {
        showMessage("That piece won't open. " + e.message);
      }
    } else if (!b.dataset.sure) {
      b.dataset.sure = 1;
      b.textContent = 'Delete it?';
    } else {
      forgetLeftover(id);
      listLeftovers();
    }
  };
};
$('back').onclick = () => beforeLeaving(goHome);
$('save').onclick = saveNow;
Engrave.load().then(ok => {
  if (ok && !atHome) {
    redraw();
    if (selected) refreshPanel();
  }
});
buildHome();
{
  /* A link ending in #name opens that piece. Work from before a reload of this tab comes first, if it's the same piece. */
  const name = addressName(),
    work = readTabCopy();
  if (work && (work.source?.name || '') === name)
    openPiece(work.piece, work.source, { undo: work.undo, saved: work.savedAs });
  else {
    goHome();
    if (name) openFromRepo(name);
  }
  loadRepoPieces();
  addEventListener('hashchange', () => {
    const to = addressName(),
      was = source?.name || '';
    if (!to || to === was) return;
    setAddress(was);
    beforeLeaving(() => openFromRepo(to));
  });
}
let lastWindowWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== lastWindowWidth) {
    lastWindowWidth = innerWidth;
    atHome ? drawPreview() : setLevel(viewLevel, viewTime, visibleWidth() * 0.3);
  }
});
