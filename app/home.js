/* ---------- home ---------- */
const draftOptions = { title: '', min: 10, shape: 'river', scale: 'any', root: 'any', den: 0.5, parts: defaultParts() };
try {
  const q = JSON.parse(Lib.pref('new'));
  if (q?.parts?.length === draftOptions.parts.length) Object.assign(draftOptions, q);
} catch {}
if (!SHAPES[draftOptions.shape]) draftOptions.shape = 'river';
let currentDraft = null;
const rememberDraftOptions = () => Lib.pref('new', JSON.stringify(draftOptions));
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
  $('h-scale').disabled = !!fx;
  $('h-scale').options[0].textContent = fx || 'Surprise me';
  $('h-scale').value = fx ? 'any' : draftOptions.scale;
  $('h-about').textContent = SHAPES[draftOptions.shape].about || '';
  $('h-about').hidden = !SHAPES[draftOptions.shape].about;
  $('h-title').placeholder = SHAPES[draftOptions.shape].story ? SHAPES[draftOptions.shape].n : 'Untitled';
  for (let i = 0; i < 8; i++) {
    currentDraft = makeDraft(draftOptions);
    if (draftOptions.shape === 'blank' || currentDraft.ev.filter(e => e.type !== 'cue').length > 2) break;
  }
  rememberDraftOptions();
  drawPreview();
};
const listPieces = () => {
  const q = Lib.all('piece');
  $('h-list').innerHTML = q.length
    ? q
        .map(
          x =>
            `<li><button data-open="${esc(x.id)}"><b>${esc(x.title || 'Untitled')}</b><small>${formatTime(x.len)} long. ${formatWhen(x.updated)}</small></button><button data-dup="${esc(x.id)}" aria-label="Duplicate ${esc(x.title)}">Copy</button><button data-rm="${esc(x.id)}" aria-label="Delete ${esc(x.title)}">Delete</button></li>`,
        )
        .join('')
    : '<li><p>Nothing here yet. Pieces you start will be listed here.</p></li>';
};
const goHome = () => {
  stopPlaying();
  if (beforeEdit) endEdit();
  atHome = true;
  Lib.pref('cur', null);
  currentId = null;
  selected = null;
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {}
  showPanel();
  $('home').hidden = false;
  $('home').scrollTop = 0;
  listPieces();
  newDraft();
};
const openPiece = id => {
  const q = Lib.get(id);
  if (!q) return goHome();
  let n, o;
  try {
    n = Upgrade.run(JSON.parse(q.json));
    o = Format.problems(n);
  } catch {
    o = ['The file is damaged.'];
  }
  if (o.length) {
    console.warn(o);
    showMessage("That piece won't open. " + o[0]);
    if (!atHome || $('home').hidden) goHome();
    return;
  }
  stopPlaying();
  piece = n;
  currentId = id;
  atHome = false;
  Lib.pref('cur', id);
  [undoSteps, redoSteps] = Lib.history(id).map(a =>
    a.map(j => (/"v":1,/.test(j.slice(0, 12)) ? JSON.stringify(Upgrade.run(JSON.parse(j))) : j)),
  );
  selected = null;
  playhead = 0;
  focusGroup = '';
  $('home').hidden = true;
  setTool('select');
  showWhole();
  showPanel();
  setAddress(repoLink().repo);
};
const createPiece = n => {
  const id = uid() + uid();
  n.updated = Date.now();
  Lib.put({
    id,
    kind: 'piece',
    title: n.title,
    updated: n.updated,
    len: n.sections.reduce((a, s) => a + s.d, 0),
    json: JSON.stringify(n),
  });
  openPiece(id);
};
/* Pieces kept in the repo. The list comes from GitHub, or from pieces/index.json where the page can't reach it. Opening one makes your own copy. */
const REPO = Repo.which(location, 'bfk/open-music-sketchpad'),
  canReachGitHub = !window.claude; /* inside Claude the page can't call GitHub */
const githubToken = () => Lib.pref('token') || '',
  github = Repo.make(REPO, (u, o) => fetch(u, o), githubToken);
let repoPieces = [];
const fetchLocal = async f => {
  for (const b of ['../', './'])
    try {
      const q = await fetch(b + f, { cache: 'no-cache' });
      if (q.ok) return await q.text();
    } catch {}
  return null;
};
/* what's on GitHub now; the copy served with the page can lag a minute behind a save */
const fetchRepoPiece = async q => {
  if (canReachGitHub)
    try {
      const g = await github.read(q.file);
      if (g) return g.text;
    } catch (e) {
      console.warn(e);
    }
  return fetchLocal(q.file);
};
const loadRepoPieces = async () => {
  let a = null;
  if (canReachGitHub)
    try {
      a = await github.list();
    } catch (e) {
      console.warn(e);
    }
  if (!a && location.protocol !== 'file:')
    try {
      a = JSON.parse(await fetchLocal('pieces/index.json'));
    } catch {}
  repoPieces = (a || []).sort((a, b) => !!a.example - !!b.example || (a.name < b.name ? -1 : 1));
  $('h-shelf').hidden = !repoPieces.length;
  $('h-ex').hidden = repoPieces.some(q => q.example);
  $('h-repo').innerHTML = repoPieces
    .map(
      q =>
        `<li><button data-repo="${esc(q.name)}"><b>${esc(q.title || q.name)}</b><small>${q.example ? 'Example' : 'pieces/' + esc(q.name)}</small></button></li>`,
    )
    .join('');
};
/* the address names the repo piece that's open, if any */
const setAddress = n => {
  try {
    history.replaceState(null, '', location.pathname + location.search + (n ? '#' + n : ''));
  } catch {}
};
const openFromRepo = async name => {
  const q = repoPieces.find(q => q.name === name);
  if (!q) return false;
  try {
    const t = await fetchRepoPiece(q);
    if (!t) throw Error('It could not be reached.');
    const n = Upgrade.run(JSON.parse(t)),
      o = Format.problems(n);
    if (o.length) throw Error(o[0]);
    const h = Repo.hash(t),
      mine = Lib.all('piece').find(x => x.repo === name && x.seen?.includes(h));
    if (mine) {
      openPiece(mine.id);
      setAddress(name);
      return true;
    }
    const id = 'repo-' + name + '-' + h;
    n.updated = Date.now();
    Lib.put({
      id,
      kind: 'piece',
      title: n.title,
      updated: n.updated,
      len: n.sections.reduce((a, s) => a + s.d, 0),
      json: JSON.stringify(n),
      ...(q.example ? {} : { repo: name, seen: [h] }),
    });
    openPiece(id);
    setAddress(name);
    return true;
  } catch (e) {
    console.warn(e);
    showMessage("That piece wouldn't load. " + (e.message || ''));
    return false;
  }
};
