/* The connection to a GitHub repo, shared by the sketchpad and Tap a loop.
   One repo at a time. Without a choice, it's the one the app itself lives in, which anyone can open pieces from.
   The token is kept in this browser and goes nowhere but GitHub. */
const HOME_REPO = Repo.which(location, 'bfk/open-music-sketchpad');
const stored = (area, key, value) => {
  try {
    if (value === undefined) return area.getItem('oms:' + key);
    value === null ? area.removeItem('oms:' + key) : area.setItem('oms:' + key, value);
  } catch {
    return null; // storage can be full, or switched off
  }
};
const chosenRepo = () => Repo.parse(stored(localStorage, 'repo') || '') || HOME_REPO;
const REPO = chosenRepo();
/* if another tab has moved to another repo, its token isn't for this one */
const githubToken = () => (chosenRepo() === REPO && stored(localStorage, 'token')) || '';
/* what GitHub last said about the repo: {repo, private, canSave, branch} */
let repoInfo = { repo: REPO, private: false, canSave: true, branch: 'main' };
try {
  const q = JSON.parse(stored(localStorage, 'repo-info'));
  if (q?.repo === REPO) repoInfo = q;
} catch {}
const askGitHub = (u, o) => fetch(u, o),
  github = Repo.make(REPO, askGitHub, githubToken, () => repoInfo.branch);
const refreshRepoInfo = async () => {
  const q = { ...(await github.about()), repo: REPO };
  if (githubToken() || REPO !== HOME_REPO) stored(localStorage, 'repo-info', JSON.stringify(q));
  return (repoInfo = q);
};
const connect = (info, token) => {
  stored(localStorage, 'repo', info.repo === HOME_REPO ? null : info.repo);
  stored(localStorage, 'repo-info', JSON.stringify(info));
  stored(localStorage, 'token', token || null);
  return chosenRepo() === info.repo && (stored(localStorage, 'token') || '') === token;
};
const disconnect = () => {
  for (const k of ['repo', 'repo-info', 'token']) stored(localStorage, k, null);
};
const whoCanSee = () => (repoInfo.private ? "only people you've invited on GitHub can see it" : 'anyone can see it');

/* A piece's address: its name if it's in the app's own repo, and owner/repo/name if it's in another. */
const addressOf = (name, repo = REPO) => (!name ? '' : repo === HOME_REPO ? name : `${repo}/${name}`);
const readAddress = t => {
  const m = /^(?:([\w-]+\/[\w.-]+)\/)?([a-z0-9-]+)$/i.exec(t || '');
  return m && { repo: m[1] ? Repo.parse(m[1]) || HOME_REPO : HOME_REPO, name: m[2] };
};

/* Connecting has a page to itself, so that password managers can't mistake a box in the score for a sign-in.
   Leaving for it keeps the work open in this tab. */
const connectLink = (id, label, style = 'btn') => {
  const from = /tap\.html$/.test(location.pathname) ? 'tap' : /[?&]score\b/.test(location.search) ? 'score' : 'index';
  return `<a id="${id}" class="${style}" href="token.html?from=${from}${esc(location.hash)}">${label}</a>`;
};
/* Coming back to a page the browser kept, after connecting to another repo */
addEventListener('pageshow', e => e.persisted && chosenRepo() !== REPO && location.reload());
