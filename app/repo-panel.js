/* ---------- save to the repo ---------- */
const repoPanel = () => {
  const k = repoLink(),
    has = !!githubToken(),
    name = k.repo || Repo.slug(piece.title);
  return (
    `<h3>Save to the repo</h3><p>${k.repo ? `This copy belongs to <b>pieces/${esc(k.repo)}</b>.` : 'Puts this piece in the repo, where anyone can see it.'}</p>` +
    textField('r-name', 'Folder name', name, 'autocapitalize="off" autocorrect="off" spellcheck="false"') +
    (canReachGitHub && has
      ? textField('r-msg', 'What changed', '', 'placeholder="Optional"') +
        `<div class="acts"><button id="r-save" class="go">Save to repo</button><button id="r-forget">Forget token</button></div>`
      : `<div class="acts"><a id="r-hand" class="btn" target="_blank" rel="noopener" href="#">Copy and open GitHub</a></div><p>${k.repo ? 'On GitHub, select everything, paste, then commit.' : 'On GitHub, paste, then commit.'}</p>` +
        (canReachGitHub
          ? `<details><summary>Set up one-tap saving</summary><p>On GitHub, make a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>. Choose only ${esc(REPO)}, give it Contents: read and write, nothing else, and a short expiry.</p><p>It stays in this browser. Any page on ${esc(location.hostname || 'this site')} could read it, so don't use a token that reaches further.</p><label for="r-token">Token</label><input id="r-token" type="password" autocomplete="off"><div class="acts"><button id="r-keep">Keep it on this device</button></div></details>`
          : '')) +
    `<div id="r-clash" hidden></div>` +
    (k.repo && canReachGitHub
      ? `<div class="acts"><button id="r-link">Copy a link to this piece</button><a class="btn" target="_blank" rel="noopener" href="https://github.com/${esc(REPO)}/tree/scores/${esc(k.repo)}">Score and parts on GitHub</a></div>`
      : '')
  );
};
const bindRepoPanel = () => {
  if ($('r-link'))
    $('r-link').onclick = () => {
      const [o, n] = REPO.split('/'),
        u = /github\.io$/.test(location.hostname)
          ? `https://${location.hostname}/${n}/`
          : `https://${o}.github.io/${n}/`;
      navigator.clipboard.writeText(u + '#' + repoLink().repo).then(
        () => showMessage('Link copied. It opens the last version saved to the repo'),
        () => showMessage(u + '#' + repoLink().repo),
      );
    };
  const nm = () => Repo.slug($('r-name').value),
    hand = $('r-hand');
  if (hand) {
    const aim = () =>
      (hand.href = github.page(nm(), repoLink().repo === nm() || repoPieces.some(q => !q.example && q.name === nm())));
    aim();
    $('r-name').oninput = aim;
    hand.onclick = () => {
      const t = Format.text(piece),
        n = nm();
      navigator.clipboard.writeText(t).then(
        () => {
          setRepoLink(n, Repo.hash(t));
          setAddress(n);
          showMessage('Copied. Paste it on GitHub');
        },
        () => showMessage('Copying was refused. Use Save to a file instead'),
      );
    };
  }
  if ($('r-keep'))
    $('r-keep').onclick = () => {
      const v = $('r-token').value.trim();
      if (!/^github_pat_/.test(v)) {
        showMessage('Use a fine-grained token. It starts with github_pat_');
        return;
      }
      Lib.pref('token', v);
      $('r-token').value = '';
      refreshPanel();
      showMessage('Kept on this device');
    };
  if ($('r-forget'))
    $('r-forget').onclick = () => {
      Lib.pref('token', null);
      refreshPanel();
      showMessage('Forgotten here. Delete it on GitHub too if you no longer need it');
    };
  const go = async (name, seen) => {
    const b = $('r-save'),
      id = currentId,
      t = Format.text(piece),
      o = Format.problems(JSON.parse(t)),
      msg = $('r-msg').value.trim() || `${repoPieces.some(q => q.name === name) ? 'Update' : 'Add'} ${piece.title}`;
    if (o.length) {
      showMessage("This piece can't be saved yet. " + o[0]);
      return;
    }
    b.disabled = true;
    b.textContent = 'Saving';
    try {
      const q = await github.save(name, t, msg, seen);
      if (currentId !== id) return;
      if (q.conflict) {
        clash(name, q.text);
        return;
      }
      setRepoLink(name, Repo.hash(t));
      setAddress(name);
      showMessage(
        q.same ? 'Already up to date in the repo' : 'Saved to pieces/' + name + '. The PDFs follow in a minute or two',
      );
      if (!repoPieces.some(x => x.name === name)) loadRepoPieces();
      refreshPanel();
    } catch (e) {
      showMessage(e.message || 'GitHub could not be reached');
    } finally {
      if ($('r-save')) {
        $('r-save').disabled = false;
        $('r-save').textContent = 'Save to repo';
      }
    }
  };
  const clash = (name, text) => {
    const c = $('r-clash'),
      k = repoLink().repo === name;
    c.hidden = false;
    c.innerHTML = `<p><b>${k ? 'Someone has saved a newer version' : 'There is already a piece in this folder'}.</b> Nothing was overwritten.</p><div class="acts"><button id="c-see">Open the repo version</button><button id="c-new">Save mine beside it</button><button id="c-over">Replace it with mine</button></div>`;
    $('c-see').onclick = () => {
      if (!repoPieces.some(q => q.name === name)) repoPieces.push({ name, file: Repo.file(name) });
      openFromRepo(name);
    };
    $('c-new').onclick = () => {
      let i = 2;
      while (repoPieces.some(q => q.name === `${name}-${i}`)) i++;
      $('r-name').value = `${name}-${i}`;
      go(`${name}-${i}`, []);
    };
    $('c-over').onclick = () => {
      if (!c.dataset.sure) {
        c.dataset.sure = 1;
        $('c-over').textContent = 'Replace it?';
        return;
      }
      go(name, [Repo.hash(text)]);
    };
  };
  if ($('r-save')) $('r-save').onclick = () => go(nm(), repoLink().repo === nm() ? repoLink().seen : []);
};
