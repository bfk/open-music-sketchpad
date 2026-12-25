/* The connection to the GitHub repo, shared by the sketchpad and Tap a loop.
   The token is kept in this browser and goes nowhere but GitHub. */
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

/* The token has a page to itself, so that password managers can't mistake a box in the score for a sign-in.
   Leaving for it keeps the work open in this tab. */
const tokenLink = label => {
  const from = /tap\.html$/.test(location.pathname) ? 'tap' : /[?&]score\b/.test(location.search) ? 'score' : 'index';
  return `<a id="r-token" class="btn" href="token.html?from=${from}${esc(location.hash)}">${label}</a>`;
};
