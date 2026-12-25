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

const tokenForm =
  () => `<p>On GitHub, make a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>. Choose only ${esc(REPO)}, give it Contents: read and write, nothing else, and a short expiry.</p><p>Your browser keeps it, and may forget it, so let your password manager save it too. Any page on ${esc(location.hostname || 'this site')} could read it, so don't use a token that reaches further.</p>
      <form id="r-form"><input name="username" autocomplete="username" value="${esc(REPO)} token" readonly hidden><label for="r-token">Token</label><input id="r-token" type="password" autocomplete="current-password"><div class="acts"><button>Use this token</button></div></form>`;
const bindTokenForm = (ready, say) => {
  if ($('r-form'))
    $('r-form').onsubmit = e => {
      e.preventDefault();
      const v = $('r-token').value.trim();
      if (!/^github_pat_/.test(v)) return say('Use a fine-grained token. It starts with github_pat_');
      stored(localStorage, 'token', v);
      if (!githubToken()) return say("This browser won't keep anything, so one-tap saving can't work here");
      ready();
    };
};
