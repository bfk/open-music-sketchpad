/* The piece format, in one place. FORMAT.md describes it for people.
   When VERSION goes up, upgrade.js holds the one step from the version before. */
(function (root) {
  const VERSION = 2;
  const Clips = typeof module !== 'undefined' && module.exports ? require('./clips.js') : root.Clips;
  const num = x => typeof x === 'number' && Number.isFinite(x),
    str = x => typeof x === 'string';
  const midi = x => Number.isInteger(x) && x >= 0 && x <= 127,
    unit = x => num(x) && x >= 0 && x <= 1;
  const list = (x, f) => Array.isArray(x) && x.length > 0 && x.every(f);
  /* A list of notes in turn. Each is a pitch, or a list of pitches to play together. */
  const turn = x => list(x, n => midi(n) || list(n, midi));
  const bpm = x => x === null || (num(x) && x >= 20 && x <= 240);
  const maybe = f => x => x === undefined || f(x),
    LINES = x => [1, 2, 3, 5].includes(x);
  const METER = x => /^\d+\/(2|4|8|16)$/.test(x),
    isMotif = x => !!x && str(x.abc) && Number.isInteger(x.home) && x.home >= 0 && x.home < 12 && maybe(METER)(x.meter);
  const KINDS = ['pitch', 'keys', 'perc', 'voice', 'tape'],
    CLEFS = ['treble', 'alto', 'bass', ''],
    SHAPES = ['swell', 'cresc', 'dim', 'flat'];

  /* What each kind of event must carry, besides id, type, lane, t and d */
  const EVENTS = {
    line: { pts: x => list(x, p => Array.isArray(p) && p.length === 2 && p.every(num)) && x.length > 1 },
    hold: { y: unit, shape: x => SHAPES.includes(x) },
    cloud: { y0: unit, y1: unit, dens: x => num(x) && x > 0, mark: x => ['dot', 'dash', 'x'].includes(x) },
    chord: { notes: x => list(x, midi), text: str, shape: x => SHAPES.includes(x) },
    cell: { notes: turn, speed: x => num(x) && x > 0, text: str },
    loop: {
      steps: x => Number.isInteger(x) && x > 1,
      on: x => list(x, Number.isInteger),
      notes: turn,
      groups: x => [1, 2, 3, 4].includes(x),
      mode: x => ['shift', 'length'].includes(x),
      every: x => num(x) && x > 0,
      lens: x => list(x, n => n > 0),
      unfold: x => ['none', 'build', 'thin', 'arch'].includes(x),
      next: maybe(x => ['free', 'cue'].includes(x)),
      unit: maybe(x => x === 16),
      measure: maybe(x => Number.isInteger(x) && x > 1),
    },
    staff: {
      abc: str,
      meter: METER,
      bars: x => Number.isInteger(x) && x > 0,
      lines: maybe(LINES),
      heads: maybe(x => x === 'x'),
    },
    poem: { text: str },
    sample: { text: str, gain: unit },
    cue: { text: str, clip: maybe(x => !Clips.problems(x).length) },
    note: { text: str },
  };

  /* Everything wrong with a piece, in words. Empty means it will open. */
  const problems = p => {
    const o = [];
    if (!p || typeof p !== 'object') return ['This is not a piece.'];
    if (p.v !== VERSION) return [`Format ${p.v ?? 'unknown'}, but the app reads format ${VERSION}.`];
    if (!str(p.title)) o.push('No title.');
    if (!Array.isArray(p.lanes) || !p.lanes.length) o.push('No parts.');
    if (!Array.isArray(p.sections) || !p.sections.length) o.push('No sections.');
    if (!Array.isArray(p.ev)) o.push('No list of events.');
    if (o.length) return o;
    if (p.video !== undefined && !Clips.place(p.video)) o.push('The video should be owner/repo/folder.');
    if (p.motif !== undefined && !isMotif(p.motif)) o.push('The motif needs its notes and a home note.');
    const ids = new Set(),
      once = (id, what) => {
        if (!str(id) || !id) o.push(`${what} has no id.`);
        else if (ids.has(id)) o.push(`The id ${id} is used twice.`);
        ids.add(id);
      };
    for (const l of p.lanes) {
      once(l.id, `Part ${l.name}`);
      if (!str(l.name)) o.push(`Part ${l.id} has no name.`);
      if (!KINDS.includes(l.kind)) o.push(`Part ${l.name}: kind ${l.kind}.`);
      if (!CLEFS.includes(l.clef)) o.push(`Part ${l.name}: clef ${l.clef}.`);
      if (!maybe(LINES)(l.lines)) o.push(`Part ${l.name}: lines.`);
      if (!midi(l.lo) || !midi(l.hi) || l.lo >= l.hi) o.push(`Part ${l.name}: range.`);
    }
    for (const s of p.sections) {
      once(s.id, `Section ${s.name}`);
      if (!num(s.d) || s.d <= 0) o.push(`Section ${s.name}: length.`);
      if (
        !list(s.pulse, q => num(q?.at) && bpm(q.bpm)) ||
        s.pulse[0].at !== 0 ||
        s.pulse.some((q, i) => q.at >= s.d || (i && q.at <= s.pulse[i - 1].at))
      )
        o.push(`Section ${s.name}: pulse.`);
      if (!maybe(x => typeof x === 'boolean')(s.open)) o.push(`Section ${s.name}: open.`);
      if (!maybe(x => x && typeof x === 'object' && Object.values(x).every(num))(s.starts))
        o.push(`Section ${s.name}: starts.`);
      if (!Array.isArray(s.pcs) || !s.pcs.every(x => Number.isInteger(x) && x >= 0 && x < 12))
        o.push(`Section ${s.name}: pitches.`);
      if (!maybe(x => Number.isInteger(x) && s.pcs?.includes(x))(s.home)) o.push(`Section ${s.name}: home note.`);
      if (!maybe(x => ['pattern', 'narrative'].includes(x))(s.style)) o.push(`Section ${s.name}: style.`);
      if (!Number.isInteger(s.col) || s.col < 0 || s.col > 7) o.push(`Section ${s.name}: colour.`);
    }
    const lanes = new Set(p.lanes.map(l => l.id)),
      T = p.sections.reduce((a, s) => a + s.d, 0);
    for (const e of p.ev) {
      const at = `${e.type} at ${e.t}s`,
        need = EVENTS[e.type];
      once(e.id, at);
      if (!need) {
        o.push(`${at}: unknown kind of event.`);
        continue;
      }
      if (e.type !== 'cue' && !lanes.has(e.lane)) o.push(`${at}: no part called ${e.lane}.`);
      if (!num(e.t) || e.t < 0 || e.t > T + 0.5) o.push(`${at}: outside the piece.`);
      if (!num(e.d) || e.d < 0) o.push(`${at}: length.`);
      for (const k in need) if (!need[k](e[k])) o.push(`${at}: ${k}.`);
    }
    return o;
  };

  /* One part, section or event per line, in time order, so that a change to a piece reads clearly in a pull request */
  const text = p => {
    const { v, title, by, seed, updated, lanes, sections, ev, ...rest } = p;
    const rows = a => (a.length ? '[\n' + a.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n ]' : '[]');
    const sorted = [...ev].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    const head = Object.entries({ v, title, by: by || '', seed, ...rest })
      .filter(q => q[1] !== undefined)
      .map(([k, x]) => ` ${JSON.stringify(k)}: ${JSON.stringify(x)},`)
      .join('\n');
    return `{\n${head}\n "lanes": ${rows(lanes)},\n "sections": ${rows(sections)},\n "ev": ${rows(sorted)}\n}\n`;
  };

  const api = { VERSION, EVENTS, problems, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Format = api;
})(typeof self !== 'undefined' ? self : this);
