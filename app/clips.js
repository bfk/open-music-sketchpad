/* Which video clip shows when, and where clips are kept. No screen code, so the tests can run it in Node.
   A clip runs, then holds: from `from` to `to` it loops, for as long as the next cue takes to come. */
(function (root) {
  const BRANCH = 'video',
    OVERLAP = 1; // seconds of crossfade where a hold comes round. Every file runs at least this long past `to`
  const num = x => typeof x === 'number' && Number.isFinite(x);
  const isName = x => typeof x === 'string' && /^[a-z0-9-]{1,50}$/.test(x);

  /* owner/repo/folder, where the clips are on that repo's video branch */
  const place = t => {
    const m = /^([a-z0-9][a-z0-9-]*)\/([\w.-]+)\/([a-z0-9-]+)$/i.exec(typeof t === 'string' ? t.trim() : '');
    return m && !/^\.+$/.test(m[2]) ? { repo: `${m[1]}/${m[2]}`, folder: m[3] } : null;
  };
  /* A web page can read files on a public repo's branch from here. GitHub Pages only serves the one branch. */
  const address = (at, file) => `https://raw.githubusercontent.com/${at.repo}/${BRANCH}/${at.folder}/${file}`;

  /* Everything wrong with a clips.json, in words */
  const problems = q => {
    const o = [];
    if (!q || q.v !== 1 || !q.clips || typeof q.clips !== 'object') return ['This is not a list of clips.'];
    for (const [n, c] of Object.entries(q.clips)) {
      if (!isName(n)) o.push(`${n}: use small letters, numbers and hyphens in names.`);
      if (!/^[\w-]+\.mp4$/.test(c?.file)) o.push(`${n}: file.`);
      if (!num(c?.from) || !num(c?.to) || c.from < 0 || c.to < c.from + 2 * OVERLAP) o.push(`${n}: from and to.`);
      if (!num(c?.fade) || c.fade < 0) o.push(`${n}: fade.`);
    }
    return o;
  };

  /* The cue whose clip is showing at time t. A cue without a clip leaves the picture as it was. */
  const cues = ev => ev.filter(e => e.type === 'cue' && e.clip).sort((a, b) => a.t - b.t);
  const cueAt = (ev, t) => cues(ev).findLast(e => e.t <= t + 0.001) || null;

  /* How many times the hold has come round, this long after the cue */
  const laps = (c, since) => Math.max(0, Math.floor((since - c.from) / (c.to - c.from)));
  /* Where in the file that is */
  const placeIn = (c, since) => since - laps(c, since) * (c.to - c.from);

  const api = { OVERLAP, isName, place, address, problems, cues, cueAt, laps, placeIn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Clips = api;
})(typeof self !== 'undefined' ? self : this);
