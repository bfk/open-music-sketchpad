/* The first screen, and opening pieces. */
const draftOptions = { title: '', min: 10, shape: 'river', scale: 'any', root: 'any', den: 0.5, parts: defaultParts() };
let currentDraft = null;
const drawPreview = () => {
  const v = $('h-pre');
  withPiece(currentDraft, () => {
    const HH = piece.lanes.length * PART_HEIGHT,
      W = HH * (innerWidth < 700 ? 1.5 : 2.4),
      p = TimeMap.line(totalTime(), W / totalTime());
    v.setAttribute('viewBox', `0 0 ${W} ${HH + 38}`);
    v.innerHTML =
      sectionSpans()
        .map(
          ({ s, t }) =>
            `<rect x="${round1(p.x(t))}" width="${round1(p.w(t, s.d))}" height="38" fill="${SECTION_COLOURS[s.col]}"/>`,
        )
        .join('') + `<g transform="translate(0 38)">${drawParts(p, { ...SCREEN, hot: SCREEN.ink })}</g>`;
  });
  $('h-say').textContent =
    draftOptions.shape === 'blank'
      ? 'An empty page. You can generate material in any section later.'
      : withPiece(
          currentDraft,
          () =>
            `${piece.sections.length} sections, ${piece.ev.filter(e => e.type !== 'cue').length} ideas, ${totalLabel()}`,
        );
};
const newDraft = () => {
  const fx = SHAPES[draftOptions.shape].fields;
  /* A story brings its own pitches, so there's nothing to choose */
  $('h-scale').hidden = !!fx;
  $('h-fixed').hidden = !fx;
  $('h-fixed').textContent = fx ? fx + '. Set by the story.' : '';
  $('h-about').textContent = SHAPES[draftOptions.shape].about || '';
  $('h-about').hidden = !SHAPES[draftOptions.shape].about;
  $('h-title').placeholder = SHAPES[draftOptions.shape].story ? SHAPES[draftOptions.shape].n : 'Untitled';
  for (let i = 0; i < 8; i++) {
    currentDraft = makeDraft(draftOptions);
    if (draftOptions.shape === 'blank' || currentDraft.ev.filter(e => e.type !== 'cue').length > 2) break;
  }
  drawPreview();
};
const listLeftovers = () => {
  const q = leftovers();
  $('h-left').hidden = !q.length;
  $('h-list').innerHTML = q
    .map(
      x =>
        `<li><button data-open="${esc(x.id)}"><b>${esc(x.title || 'Untitled')}</b><small>${x.kind === 'version' ? 'A saved version. ' : ''}${formatTime(x.len)} long. ${formatWhen(x.updated)}</small></button><button data-rm="${esc(x.id)}" aria-label="Delete ${esc(x.title)}">Delete</button></li>`,
    )
    .join('');
};
const goHome = () => {
  stopPlaying();
  if (beforeEdit) endEdit();
  atHome = true;
  source = null;
  leftoverId = null;
  undoSteps = [];
  redoSteps = [];
  selected = null;
  setAddress('');
  writeTabCopy();
  showPanel();
  $('home').hidden = false;
  $('home').scrollTop = 0;
  listLeftovers();
  newDraft();
};
/* Put a piece on the screen. from is the repo piece it came from, if any. */
const openPiece = (p, from = null, { undo = [], saved } = {}) => {
  stopPlaying();
  piece = p;
  source = from;
  saveConflict = handedOver = null;
  leftoverId = null;
  atHome = false;
  undoSteps = undo;
  redoSteps = [];
  selected = null;
  playhead = 0;
  focusGroup = '';
  $('home').hidden = true;
  setTool('select');
  showWhole();
  savedAs = saved ?? (from ? pieceHash() : '');
  showPanel();
  setAddress(from?.name || '');
  workChanged();
};

/* ---------- pieces in the repo ---------- */
let repoPieces = [];
const loadRepoPieces = async () => {
  const say = h => ($('h-repo').innerHTML = `<li><p>${h}</p></li>`);
  if (!repoPieces.length) say('Asking GitHub');
  try {
    repoPieces = (await github.list()).sort((a, b) => !!a.example - !!b.example || (a.name < b.name ? -1 : 1));
  } catch (e) {
    console.warn(e);
    if (!repoPieces.length) {
      say(`${esc(e.status ? e.message : 'GitHub could not be reached.')} <button id="h-retry">Try again</button>`);
      $('h-retry').onclick = loadRepoPieces;
    }
    return;
  }
  const label = n => (n[0].toUpperCase() + n.slice(1)).replace(/-/g, ' ');
  $('h-repo').innerHTML = repoPieces
    .map(
      q =>
        `<li><button data-repo="${esc(q.name)}"><b>${esc(label(q.name))}</b><small>${q.example ? 'Example' : 'pieces/' + esc(q.name)}</small></button></li>`,
    )
    .join('');
};
/* the address names the repo piece that's open, if any */
const setAddress = n => {
  try {
    history.replaceState(null, '', location.pathname + location.search + (n ? '#' + n : ''));
  } catch {}
};
const addressName = () => {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return '';
  }
};
const openFromRepo = async name => {
  const q = repoPieces.find(q => q.name === name) || { name, file: Repo.file(name) };
  try {
    const got = await github.read(q.file);
    if (!got) throw Error("It isn't in the repo.");
    openPiece(readPiece(got.text), q.example ? null : { name, seen: [Repo.hash(got.text)] });
    return true;
  } catch (e) {
    console.warn(e);
    showMessage("That piece won't open. " + (e.message || ''));
    return false;
  }
};
