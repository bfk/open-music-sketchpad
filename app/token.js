/* The page where the GitHub token is typed in. It has no other boxes, so a password manager knows what to fill. */
{
  /* The link here says which page it came from, never an address. A piece's name comes along after the #. */
  const PAGES = { tap: 'tap.html', score: 'index.html?score', index: 'index.html' },
    from = new URLSearchParams(location.search).get('from'),
    name = location.hash.slice(1),
    back =
      (from === 'tap' ? PAGES.tap : from === 'score' ? PAGES.score : PAGES.index) +
      (/^[a-z0-9-]+$/.test(name) ? '#' + encodeURIComponent(name) : ''),
    say = t => ($('t-say').textContent = t);
  $('t-back').href = back;
  $('t-repo').textContent = REPO;
  $('t-host').textContent = location.hostname || 'this site';
  $('username').value = REPO;
  $('t-form').onsubmit = async e => {
    e.preventDefault();
    const token = $('token').value.trim();
    if (!/^github_pat_/.test(token)) return say('Use a fine-grained token. It starts with github_pat_');
    say('');
    try {
      const q = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { Authorization: `Bearer ${token}` } });
      if (q.status === 401) return say('GitHub refused this token. It may have expired.');
    } catch {
      return say("GitHub can't be reached, so the token couldn't be checked. Try again.");
    }
    stored(localStorage, 'token', token);
    if (!githubToken()) return say("This browser won't keep anything, so one-tap saving can't work here.");
    location.replace(back);
  };
}
