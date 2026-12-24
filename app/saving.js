/* ---------- saving ----------
   A piece is either a sketch, which isn't kept anywhere, or it's saved in the GitHub repo. There's nothing in between.
   The browser keeps two things only: the GitHub token, and a copy of the work open in this tab, so that a reload or
   an iPad putting the tab to sleep doesn't lose it. Closing the tab throws that copy away. */
const REPO = Repo.which(location, 'bfk/open-music-sketchpad');
const stored = (area, key, value) => {
  try {
    if (value === undefined) return area.getItem('oms:' + key);
    value === null ? area.removeItem('oms:' + key) : area.setItem('oms:' + key, value);
  } catch {
    return null; // storage can be full, or switched off
  }
};
const githubToken = () => stored(localStorage, 'token') || '';
const github = Repo.make(REPO, (u, o) => fetch(u, o), githubToken);

let source = null, // the repo piece this came from: {name, seen}, where seen holds hashes of the versions it has met
  savedAs = '', // hash of the piece when it was last opened or saved
  saveConflict = null, // {name, text}: somebody else's version, waiting for a decision
  handedOver = null; // {name, hash}: copied for pasting into GitHub, not yet seen there
const pieceHash = () => Repo.hash(Format.text(piece));
const isSaved = () => !!source && pieceHash() === savedAs;
const wouldLoseWork = () => !atHome && undoSteps.length > 0 && pieceHash() !== savedAs;

/* ---------- the copy for this tab ---------- */
let tabCopyTimer;
const writeTabCopy = () => {
  clearTimeout(tabCopyTimer);
  if (atHome || (source && !wouldLoseWork())) return stored(sessionStorage, 'work', null);
  const work = undo => JSON.stringify({ piece, source, savedAs, undo });
  stored(sessionStorage, 'work', work(undoSteps.slice(-20)));
  if (!stored(sessionStorage, 'work')) stored(sessionStorage, 'work', work([])); // too big with its undo steps
};
const readTabCopy = () => {
  try {
    const w = JSON.parse(stored(sessionStorage, 'work'));
    return w && !Format.problems(w.piece).length ? w : null;
  } catch {
    return null;
  }
};
/* call after every change to the piece */
const workChanged = () => {
  showSaveState();
  clearTimeout(tabCopyTimer);
  tabCopyTimer = setTimeout(writeTabCopy, 300);
};
const showSaveState = () => {
  const saved = isSaved();
  $('save').textContent = saved ? 'Saved' : 'Save';
  $('save').disabled = saved;
};

/* ---------- saving to the repo ---------- */
const nameTaken = name => repoPieces.some(q => !q.example && q.name === name);
const markSaved = (name, hash) => {
  source = { name, seen: [...(source?.name === name ? source.seen : []), hash].slice(-20) };
  savedAs = hash;
  saveConflict = handedOver = null;
  forgetLeftover();
  setAddress(name);
  writeTabCopy();
  showSaveState();
};
/* Gives true once it's safely on GitHub */
const saveToRepo = async (name, message = '', seen = source?.name === name ? source.seen : []) => {
  const saving = piece,
    text = Format.text(piece),
    problems = Format.problems(JSON.parse(text));
  if (problems.length) {
    showMessage("This piece can't be saved yet. " + problems[0]);
    return false;
  }
  $('save').disabled = true;
  $('save').textContent = 'Saving';
  try {
    const q = await github.save(name, text, message || `${nameTaken(name) ? 'Update' : 'Add'} ${piece.title}`, seen);
    if (atHome || (piece !== saving && piece.title !== saving.title)) return false; // they've moved on to something else
    if (q.conflict) {
      saveConflict = { name, text: q.text };
      openSavePanel();
      return false;
    }
    markSaved(name, Repo.hash(text));
    showMessage(q.same ? 'Already up to date' : 'Saved. The PDFs follow in a minute or two');
    if (!nameTaken(name)) loadRepoPieces();
    if (selected?.k === 'piece') refreshPanel();
    return true;
  } catch (e) {
    showMessage(e.message || 'GitHub could not be reached. Nothing was saved');
    return false;
  } finally {
    showSaveState();
  }
};
const openSavePanel = () => {
  selected = { k: 'piece' };
  redraw();
  showPanel();
  $('r-box').scrollIntoView({ block: 'start' });
};
/* One tap when it's clear where the piece goes. Otherwise, ask. */
const saveNow = () => {
  if (source && githubToken()) return saveToRepo(source.name);
  openSavePanel();
  return Promise.resolve(false);
};
/* Back from pasting into GitHub by hand: look whether it arrived */
const checkHandover = async () => {
  if (!handedOver || atHome || document.hidden) return;
  const { name, hash } = handedOver;
  try {
    const q = await github.read(Repo.file(name));
    if (!handedOver || !q || Repo.hash(q.text) !== hash) return;
    markSaved(name, hash);
    showSaveState();
    showMessage('Saved. GitHub has it');
    loadRepoPieces();
    if (selected?.k === 'piece') refreshPanel();
  } catch (e) {
    console.warn(e);
  }
};
document.addEventListener('visibilitychange', checkHandover);

/* ---------- the save part of the Piece panel ---------- */
const savePanel = () => {
  const name = saveConflict?.name || source?.name || Repo.slug(piece.title),
    has = !!githubToken();
  let h = `<h3 id="r-box">Save to the repo</h3><p>${
    isSaved()
      ? `Saved in <b>pieces/${esc(source.name)}</b>.`
      : source
        ? `There are changes that aren't in <b>pieces/${esc(source.name)}</b> yet.`
        : "This is a sketch. It isn't saved anywhere, and closing the tab loses it. Saving puts it in the repo, where anyone can see it."
  }</p>`;
  if (saveConflict) {
    const own = source?.name === saveConflict.name;
    h += `<div id="r-clash"><p><b>${own ? 'Someone has saved a newer version' : 'There is already a piece in this folder'}.</b> Nothing was overwritten.</p><div class="acts"><button id="c-new">Save mine beside it</button><button id="c-see">Open the other one</button><button id="c-over">Replace it with mine</button></div></div>`;
  }
  h += textField('r-name', 'Folder name', name, 'autocapitalize="off" autocorrect="off" spellcheck="false"');
  if (has)
    h +=
      textField('r-msg', 'What changed', '', 'placeholder="Optional"') +
      `<div class="acts"><button id="r-save" class="go">Save to repo</button><button id="r-forget">Forget token</button></div>`;
  else
    h += `<div class="acts"><a id="r-hand" class="btn" target="_blank" rel="noopener" href="#">Copy and open GitHub</a></div><p>${
      source ? 'On GitHub, select everything, paste, then commit.' : 'On GitHub, paste, then commit.'
    } Come back here afterwards, and this will show it's saved.</p>
      <details><summary>Set up one-tap saving</summary><p>On GitHub, make a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>. Choose only ${esc(REPO)}, give it Contents: read and write, nothing else, and a short expiry.</p><p>Your browser keeps it, and may forget it, so let your password manager save it too. Any page on ${esc(location.hostname || 'this site')} could read it, so don't use a token that reaches further.</p>
      <form id="r-form"><input name="username" autocomplete="username" value="${esc(REPO)} token" readonly hidden><label for="r-token">Token</label><input id="r-token" type="password" autocomplete="current-password"><div class="acts"><button>Use this token</button></div></form></details>`;
  if (source)
    h += `<div class="acts"><button id="r-link">Copy a link to this piece</button><a class="btn" target="_blank" rel="noopener" href="https://github.com/${esc(REPO)}/tree/scores/${esc(source.name)}">Score and parts</a></div>
      <h3>Earlier versions</h3><p>Every save is kept on GitHub.</p><div id="r-past"><div class="acts"><button id="r-list">Show earlier versions</button></div></div>`;
  return h;
};
const bindSavePanel = () => {
  const on = (id, f) => $(id) && ($(id).onclick = f),
    name = () => Repo.slug($('r-name').value);
  on('r-save', () => saveToRepo(name(), $('r-msg').value.trim()));
  on('r-forget', () => {
    stored(localStorage, 'token', null);
    refreshPanel();
    showMessage('Forgotten here. Delete it on GitHub too if you no longer need it');
  });
  if ($('r-form'))
    $('r-form').onsubmit = e => {
      e.preventDefault();
      const v = $('r-token').value.trim();
      if (!/^github_pat_/.test(v)) return showMessage('Use a fine-grained token. It starts with github_pat_');
      stored(localStorage, 'token', v);
      if (!githubToken()) return showMessage("This browser won't keep anything, so one-tap saving can't work here");
      refreshPanel();
      showMessage('Ready. Save now takes one tap');
    };
  if ($('r-hand')) {
    const aim = () => ($('r-hand').href = github.page(name(), source?.name === name() || nameTaken(name())));
    aim();
    $('r-name').oninput = aim;
    on('r-hand', () => {
      const text = Format.text(piece);
      handedOver = { name: name(), hash: Repo.hash(text) };
      navigator.clipboard.writeText(text).then(
        () => showMessage('Copied. Paste it on GitHub'),
        () => showMessage('Copying was refused. Use Save to a file instead'),
      );
    });
  }
  on('r-link', () => {
    const [o, n] = REPO.split('/'),
      link = `https://${/github\.io$/.test(location.hostname) ? location.hostname : o + '.github.io'}/${n}/#${source.name}`;
    navigator.clipboard.writeText(link).then(
      () => showMessage('Link copied. It opens the last version you saved'),
      () => showMessage(link),
    );
  });
  on('r-list', showPastVersions);
  on('c-new', () => {
    const base = saveConflict.name;
    let i = 2;
    while (nameTaken(`${base}-${i}`)) i++;
    saveToRepo(`${base}-${i}`, '', []);
  });
  on('c-see', () => beforeLeaving(() => openFromRepo(saveConflict.name)));
  on('c-over', () => {
    if (!$('c-over').dataset.sure) {
      $('c-over').dataset.sure = 1;
      $('c-over').textContent = 'Replace it?';
      return;
    }
    saveToRepo(saveConflict.name, '', [Repo.hash(saveConflict.text)]);
  });
};
const showPastVersions = async () => {
  const box = $('r-past'),
    name = source.name;
  box.innerHTML = '<p>Asking GitHub</p>';
  try {
    const list = await github.past(name);
    box.innerHTML = `<ul class="rows">${list
      .map(
        q =>
          `<li><span>${esc(q.message)}<small>${formatWhen(q.when)}</small></span><button data-past="${esc(q.id)}">Go back to this</button></li>`,
      )
      .join('')}</ul>`;
    box.onclick = async e => {
      const id = e.target.closest('[data-past]')?.dataset.past;
      if (!id) return;
      try {
        const old = readPiece((await github.read(Repo.file(name), id))?.text);
        makeEdit(() => (piece = old));
        refreshPanel();
        showMessage('Back to that version. Undo returns to where you were');
      } catch (e) {
        showMessage("That version won't open. " + e.message);
      }
    };
  } catch (e) {
    box.innerHTML = `<p>${esc(e.message || 'GitHub could not be reached.')}</p>`;
  }
};
/* Text to a piece, brought up to date if it's from the format before. Throws in plain words. */
const readPiece = text => {
  let p;
  try {
    p = Upgrade.run(JSON.parse(text));
  } catch {
    throw Error("It isn't a piece from this app.");
  }
  const problems = Format.problems(p);
  if (problems.length) throw Error(problems[0]);
  return p;
};

/* ---------- leaving ---------- */
const beforeLeaving = go => {
  if (!wouldLoseWork()) return go();
  const d = $('leaving');
  $('leave-save').textContent = source ? 'Save' : 'Save to the repo';
  d.onclose = () => {
    if (d.returnValue === 'leave') go();
    if (d.returnValue === 'save') saveNow().then(ok => ok && go());
  };
  d.returnValue = '';
  d.showModal();
};
addEventListener('beforeunload', e => wouldLoseWork() && e.preventDefault());
addEventListener('pagehide', writeTabCopy);

/* ---------- work left by earlier versions of the app, which kept pieces in the browser ----------
   Nothing is added to it. Once it's empty for everybody this whole section can go. */
let leftoverId = null; // the one that's open
const leftovers = () => {
  const out = [];
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith('oms:r:')) {
        const q = JSON.parse(localStorage.getItem(k));
        if (!q?.json) continue;
        const saved = q.repo && q.seen?.includes(Repo.hash(Format.text(JSON.parse(q.json))));
        if (!saved) out.push(q);
      } else if (/^oms:(h:|cur$|new$)/.test(k)) localStorage.removeItem(k);
  } catch {}
  return out.sort((a, b) => b.updated - a.updated);
};
const forgetLeftover = (id = leftoverId) => {
  if (id) stored(localStorage, 'r:' + id, null);
  if (id === leftoverId) leftoverId = null;
};
