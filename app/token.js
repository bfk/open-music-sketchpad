/* The page where a repo and its token are typed in. It has no other boxes, so a password manager knows what to fill. */
{
  /* The link here says which page it came from, never an address. The piece that was open comes along after the #. */
  const PAGES = { tap: 'tap.html', score: 'index.html?score', index: 'index.html' },
    from = new URLSearchParams(location.search).get('from'),
    open = readAddress(decodeURIComponent(location.hash.slice(1))),
    back =
      (from === 'tap' ? PAGES.tap : from === 'score' ? PAGES.score : PAGES.index) +
      (open ? '#' + encodeURIComponent(addressOf(open.name, open.repo)) : ''),
    say = t => ($('t-say').textContent = t),
    named = () => ($('t-repo').textContent = Repo.parse($('username').value) || 'the one you typed above');
  $('t-back').href = back;
  $('t-host').textContent = location.hostname || 'this site';
  $('t-help').href = `https://github.com/${HOME_REPO}/blob/main/docs/manual.md#collaborating`;
  $('username').value = REPO;
  $('username').oninput = named;
  named();
  $('t-form').onsubmit = async e => {
    e.preventDefault();
    const repo = Repo.parse($('username').value),
      token = $('token').value.trim(),
      go = e.submitter || $('t-form').querySelector('button');
    if (!repo) return say("That doesn't look right. It needs an owner, a slash and a name, such as " + HOME_REPO);
    if (token && !/^github_pat_/.test(token)) return say('Use a fine-grained token. It starts with github_pat_');
    say('');
    go.disabled = true;
    try {
      const info = await Repo.make(repo, askGitHub, () => token).about();
      if (!connect(info, token)) return say("This browser won't keep anything, so it can't stay connected.");
      location.replace(back);
    } catch (e) {
      say(
        {
          401: 'GitHub refused this token. It may have expired.',
          404: token
            ? "GitHub can't find that, or this token doesn't cover it."
            : "GitHub can't find that. If it's private, it needs a token.",
        }[e.status] || (e.status ? e.message : "GitHub can't be reached. Try again."),
      );
    } finally {
      go.disabled = false;
    }
  };
}
