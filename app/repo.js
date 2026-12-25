/* Reading and saving pieces in the GitHub repo. No DOM, so the tests can run it with a stand-in for GitHub.
   Saving needs a fine-grained token limited to this repo, with Contents: read and write and nothing else. */
(function (root) {
  const hash = t => {
    let h = 5381;
    for (const c of String(t).trim()) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
    return h.toString(36);
  };
  const slug = t =>
    String(t)
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'untitled';
  const file = n => `pieces/${n}.json`,
    loopFile = n => `loops/${n}.json`;
  const enc = t => {
    let s = '';
    for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b);
    return btoa(s);
  };
  const dec = b => new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\s/g, '')), c => c.charCodeAt(0)));
  /* On GitHub Pages the address says which repo this is, so a fork saves to itself */
  const which = (loc, fallback) => {
    const o = /^([a-z0-9-]+)\.github\.io$/i.exec(loc.hostname || ''),
      r = (loc.pathname || '').split('/')[1];
    return o && r ? `${o[1]}/${r}` : fallback;
  };

  const make = (repo, get, token) => {
    const call = async (path, opt = {}) => {
      const headers = { Accept: 'application/vnd.github+json' },
        t = token();
      if (t) headers.Authorization = 'Bearer ' + t;
      const r = await get(`https://api.github.com/repos/${repo}/${path}`, { ...opt, headers, cache: 'no-store' });
      if (r.ok) return r.json();
      const e = Error(
        {
          401: 'GitHub refused the token. It may have expired.',
          403: "GitHub said no. The token may not allow writing to this repo, or you've hit its hourly limit.",
          404: 'Not found on GitHub, or the token does not cover this repo.',
          409: 'It changed on GitHub while saving. Try again.',
          422: 'It changed on GitHub while saving. Try again.',
        }[r.status] || `GitHub answered ${r.status}.`,
      );
      e.status = r.status;
      throw e;
    };
    /* at is a commit, for an earlier version */
    const read = async (path, at = 'main') => {
      try {
        const q = await call(`contents/${path}?ref=${at}`);
        return { sha: q.sha, text: dec(q.content) };
      } catch (e) {
        if (e.status === 404) return null;
        throw e;
      }
    };
    /* seen: hashes of the versions this copy came from or saved. Anything else on GitHub is somebody's newer work, so stop. */
    const write = async (path, text, message, seen = []) => {
      if (holdsToken(text + message)) throw Object.assign(Error(TOKEN_FOUND), { status: 422 });
      const now = await read(path);
      if (now && hash(now.text) === hash(text)) return { same: true };
      if (now && !seen.includes(hash(now.text))) return { conflict: true, text: now.text };
      const q = await call('contents/' + path, {
        method: 'PUT',
        body: JSON.stringify({ message, branch: 'main', content: enc(text), ...(now ? { sha: now.sha } : {}) }),
      });
      return { saved: true, url: q.commit?.html_url };
    };
    return {
      repo,
      read,
      past: async name =>
        (await call(`commits?sha=main&per_page=30&path=${encodeURIComponent(file(name))}`)).map(q => ({
          id: q.sha,
          when: Date.parse(q.commit.committer.date),
          message: q.commit.message.split('\n')[0],
        })),
      list: async () =>
        (await call('git/trees/main?recursive=1')).tree
          .map(q => /^(pieces|examples)\/([^/]+)\.json$/.exec(q.path))
          .filter(Boolean)
          .map(m => ({ name: m[2], file: m[0], example: m[1] === 'examples' })),
      save: (name, ...rest) => write(file(name), ...rest),
      loops: async () =>
        (await call('git/trees/main?recursive=1')).tree
          .map(q => /^loops\/([^/]+)\.json$/.exec(q.path)?.[1])
          .filter(Boolean),
      readLoop: async name => (await read(loopFile(name)))?.text,
      keepLoop: (name, ...rest) => write(loopFile(name), ...rest),
      page: (name, exists) =>
        exists
          ? `https://github.com/${repo}/edit/main/${file(name)}`
          : `https://github.com/${repo}/new/main?filename=${encodeURIComponent(file(name))}`,
    };
  };
  /* The repo is public, so nothing that looks like a GitHub token is ever sent to it */
  const holdsToken = t => /github_pat_\w{20}|\bgh[pousr]_\w{30}/.test(t),
    TOKEN_FOUND = "There's a GitHub token in this. Take it out before saving, because the repo is public.";
  const api = { holdsToken, TOKEN_FOUND, hash, slug, file, loopFile, enc, dec, which, make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Repo = api;
})(typeof self !== 'undefined' ? self : this);
