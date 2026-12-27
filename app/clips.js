/* Which video clip shows when, and where clips are kept. No screen code, so the tests can run it in Node.
   A cue's `clip` is {file, fade, from, to}. The clip plays once and stays on its last picture. With `from` and `to`,
   it goes round between them instead, for as long as the next cue takes to come. */
(function (root) {
  const BRANCH = 'video',
    OVERLAP = 1, // seconds of crossfade where a loop comes round
    SHORTEST_LOOP = 1;
  const num = x => typeof x === 'number' && Number.isFinite(x);
  const isFile = x => typeof x === 'string' && /^[\w(][\w .()-]{0,90}\.mp4$/i.test(x);

  /* owner/repo/folder, where the clips are on that repo's video branch */
  const place = t => {
    const m = /^([a-z0-9][a-z0-9-]*)\/([\w.-]+)\/([a-z0-9-]+)$/i.exec(typeof t === 'string' ? t.trim() : '');
    return m && !/^\.+$/.test(m[2]) ? { repo: `${m[1]}/${m[2]}`, folder: m[3] } : null;
  };
  /* A web page can read files on a public repo's branch from here. GitHub Pages only serves the one branch. */
  const address = (at, file) =>
    `https://raw.githubusercontent.com/${at.repo}/${BRANCH}/${at.folder}/${encodeURIComponent(file)}`;

  /* Everything wrong with a cue's clip, in words */
  const problems = c => {
    if (!c || typeof c !== 'object') return ['clip'];
    const o = [];
    if (!isFile(c.file)) o.push('clip file');
    if (c.fade !== undefined && !(num(c.fade) && c.fade >= 0 && c.fade <= 60)) o.push('clip fade');
    if (
      (c.from !== undefined || c.to !== undefined) &&
      !(num(c.from) && num(c.to) && c.from >= 0 && c.to >= c.from + SHORTEST_LOOP)
    )
      o.push('clip loop');
    return o;
  };

  /* The cue whose clip is showing at time t. A cue without a clip leaves the picture as it was. */
  const cues = ev => ev.filter(e => e.type === 'cue' && !problems(e.clip).length).sort((a, b) => a.t - b.t);
  const cueAt = (ev, t) => cues(ev).findLast(e => e.t <= t + 0.001) || null;

  const loops = c => c.to !== undefined;
  /* Once the file's real length is known: a loop can't run past the end of it */
  const fit = (c, length) => {
    if (!loops(c) || !(length > 0) || c.to <= length) return c;
    const { from, to, ...rest } = c;
    return length - from >= SHORTEST_LOOP ? { ...c, to: length } : rest;
  };
  /* How many times the loop has come round, this long after the cue */
  const laps = (c, since) => (loops(c) ? Math.max(0, Math.floor((since - c.from) / (c.to - c.from))) : 0);
  /* Where in the file that is */
  const placeIn = (c, since) => (loops(c) ? since - laps(c, since) * (c.to - c.from) : since);

  /* The poem lines being spoken at time t: [{who, text}]. Voices saying the same thing share one, and who is empty if the piece has a single voice.
     A very short line stays up long enough to read. */
  const SHORTEST = 1.2;
  const wordsAt = (p, t) => {
    const lines = p.ev.filter(e => e.type === 'poem' && e.text.trim()),
      voices = new Set(lines.map(e => e.lane)),
      o = [];
    for (const l of p.lanes) {
      if (l.mute || !voices.has(l.id)) continue;
      const e = lines
        .filter(e => e.lane === l.id && e.t <= t + 0.001 && t < e.t + Math.max(e.d, SHORTEST))
        .reduce((a, b) => (a && a.t > b.t ? a : b), null);
      if (!e) continue;
      const same = o.find(q => q.text === e.text.trim());
      if (same) same.who.push(l.name);
      else o.push({ who: [l.name], text: e.text.trim() });
    }
    return o.map(q => ({ who: voices.size > 1 ? q.who.join(' and ') : '', text: q.text }));
  };

  const api = {
    BRANCH,
    OVERLAP,
    SHORTEST_LOOP,
    isFile,
    place,
    address,
    problems,
    cues,
    cueAt,
    loops,
    fit,
    laps,
    placeIn,
    wordsAt,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Clips = api;
})(typeof self !== 'undefined' ? self : this);
