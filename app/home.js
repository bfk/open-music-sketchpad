/* The first screen, and opening pieces. */
const SCALE_NAMES = {
  any: 'Surprise me',
  dorian: 'Dorian',
  aeolian: 'Aeolian (minor)',
  mixolydian: 'Mixolydian',
  lydian: 'Lydian',
  pentatonic: 'Pentatonic',
  in: 'In scale (Japanese)',
  whole: 'Whole tone',
  octatonic: 'Octatonic',
  chromatic: 'Chromatic',
};
/* scale is for the shapes. choice holds which pitches were picked for each story. */
const draftOptions = {
  title: '',
  min: 10,
  shape: 'river',
  choice: {},
  scale: 'any',
  root: 'any',
  den: 0.5,
  parts: defaultParts(),
};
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
/* Shapes offer scales. Some stories offer a few choices, and the rest have pitches of their own. */
const showPitchChoices = () => {
  const { story, choices, fields, about } = SHAPES[draftOptions.shape],
    picked = draftOptions.choice[draftOptions.shape] || 0,
    list = choices ? choices.map((q, i) => [i, q.n]) : Object.entries(SCALE_NAMES),
    on = choices ? picked : draftOptions.scale,
    fixed = story && !choices;
  $('h-scale').hidden = fixed;
  $('h-fixed').hidden = !fixed;
  $('h-fixed').textContent = fixed ? fields + '. Set by the story.' : '';
  if ($('h-scale').dataset.shape !== draftOptions.shape) {
    $('h-scale').dataset.shape = draftOptions.shape;
    $('h-scale').innerHTML = list.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
    $('h-scale').value = on;
  }
  $('h-about').textContent = [about, choices?.[picked].about].filter(Boolean).join(' ');
  $('h-about').hidden = !$('h-about').textContent;
};
const newDraft = () => {
  showPitchChoices();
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
  showConnection();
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
  videoFor = null;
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

/* ---------- the repo ---------- */
let repoPieces = [];
const justLeft = !!stored(sessionStorage, 'left');
stored(sessionStorage, 'left', null);
/* Which repo, who can see it, and whether this person can save there */
const showConnection = () => {
  const chosen = REPO !== HOME_REPO || !!githubToken(),
    state = !githubToken()
      ? 'You can open these pieces and play with them. To save your own, connect to GitHub.'
      : repoInfo.canSave
        ? 'You can save here.'
        : "You can open pieces here, but this token can't save.";
  $('h-whose').textContent = chosen ? 'Pieces saved at' : 'Pieces from';
  $('h-conn').innerHTML =
    `<p class="repo"><a href="https://github.com/${esc(REPO)}" target="_blank" rel="noopener">${esc(REPO)}</a> <span>${repoInfo.private ? 'Private' : 'Public'}</span></p><p>${state}</p>` +
    (justLeft
      ? '<p>Disconnected. The token still works until you <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">delete it on GitHub</a>.</p>'
      : '') +
    `<div class="acts">${connectLink('h-connect', chosen ? 'Change' : 'Connect to GitHub', chosen ? 'btn plain' : 'btn')}${chosen ? '<button id="h-leave">Disconnect</button>' : ''}</div>`;
  if ($('h-leave'))
    $('h-leave').onclick = () => {
      const had = !!githubToken();
      disconnect();
      if (had) stored(sessionStorage, 'left', '1');
      location.reload();
    };
};
const loadRepoPieces = async () => {
  const say = h => ($('h-repo').innerHTML = `<li><p>${h}</p></li>`);
  if (!repoPieces.length) say('Asking GitHub');
  let loops;
  try {
    await refreshRepoInfo();
    [repoPieces, loops] = await Promise.all([github.list(), github.loops()]);
  } catch (e) {
    console.warn(e);
    if (!repoPieces.length) {
      say(`${esc(e.status ? e.message : 'GitHub could not be reached.')} <button id="h-retry">Try again</button>`);
      $('h-retry').onclick = loadRepoPieces;
    }
    return;
  }
  repoPieces.sort((a, b) => !!a.example - !!b.example || (a.name < b.name ? -1 : 1));
  if (atHome) showConnection();
  const label = n => (n[0].toUpperCase() + n.slice(1)).replace(/-/g, ' ');
  if (!repoPieces.length) say('No pieces here yet. Open a draft, then save it.');
  else
    $('h-repo').innerHTML = repoPieces
      .map(
        q =>
          `<li><button data-repo="${esc(q.name)}"><b>${esc(label(q.name))}</b><small>${q.example ? 'Example' : 'pieces/' + esc(q.name)}</small></button></li>`,
      )
      .join('');
  $('h-loops').hidden = !loops.length;
  $('h-loops').querySelector('ul').innerHTML = loops
    .sort()
    .map(n => `<li><a href="tap.html#${esc(n)}">${esc(label(n))}</a></li>`)
    .join('');
};
/* the address names the repo piece that's open, if any */
const setAddress = n => {
  try {
    history.replaceState(null, '', location.pathname + location.search + (n ? '#' + addressOf(n) : ''));
  } catch {}
};
const addressText = () => {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return '';
  }
};
/* A piece from another repo opens as a copy. Saving it puts it in yours. */
const openFromRepo = async (name, repo = REPO) => {
  const ours = repo === REPO,
    q = (ours && repoPieces.find(q => q.name === name)) || { name, file: Repo.file(name) };
  try {
    let from = github;
    if (!ours) {
      const { branch } = await Repo.make(repo, askGitHub, () => '').about();
      from = Repo.make(
        repo,
        askGitHub,
        () => '',
        () => branch,
      );
    }
    const got = await from.read(q.file);
    if (!got) throw Error(ours ? "It isn't in this collection." : `It isn't in ${repo}.`);
    openPiece(readPiece(got.text), q.example || !ours ? null : { name, seen: [Repo.hash(got.text)], repo });
    if (!ours) showMessage(`A copy from ${repo}. The original won't change`);
    return true;
  } catch (e) {
    console.warn(e);
    showMessage("That piece won't open. " + (e.message || ''));
    return false;
  }
};
