/* The piece format, in one place. FORMAT.md describes it for people.
   There is no code here for reading old versions: when VERSION goes up, the pieces in the repo are converted in the same change. */
(function (root) {
  const VERSION = 1;
  const num = x => typeof x === 'number' && Number.isFinite(x), str = x => typeof x === 'string';
  const midi = x => Number.isInteger(x) && x >= 0 && x <= 127, unit = x => num(x) && x >= 0 && x <= 1;
  const list = (x, f) => Array.isArray(x) && x.length > 0 && x.every(f);
  const KINDS = ['pitch', 'keys', 'perc', 'voice', 'tape'], CLEFS = ['treble', 'alto', 'bass', ''], SHAPES = ['swell', 'cresc', 'dim', 'flat'];

  /* What each kind of event must carry, besides id, type, lane, t and d */
  const EVENTS = {
    line: { pts: x => list(x, p => Array.isArray(p) && p.length === 2 && p.every(num)) && x.length > 1 },
    hold: { y: unit, shape: x => SHAPES.includes(x) },
    cloud: { y0: unit, y1: unit, dens: x => num(x) && x > 0, mark: x => ['dot', 'dash', 'x'].includes(x) },
    cell: { notes: x => list(x, midi), speed: x => num(x) && x > 0, text: str },
    pulse: {
      steps: x => Number.isInteger(x) && x > 1, on: x => list(x, Number.isInteger), notes: x => list(x, midi), bpm: x => num(x) && x > 0,
      groups: x => [1, 2, 3, 4].includes(x), mode: x => ['shift', 'length', 'tempo'].includes(x), every: x => num(x) && x > 0,
      lens: x => list(x, n => n > 0), pct: num, unfold: x => ['none', 'build', 'thin', 'arch'].includes(x) },
    staff: { abc: str, meter: x => /^\d+\/(2|4|8|16)$/.test(x), bpm: x => num(x) && x > 0, bars: x => Number.isInteger(x) && x > 0 },
    poem: { text: str }, sample: { text: str, gain: unit }, cue: { text: str }, note: { text: str }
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
    const ids = new Set(), once = (id, what) => { if (!str(id) || !id) o.push(`${what} has no id.`); else if (ids.has(id)) o.push(`The id ${id} is used twice.`); ids.add(id); };
    for (const l of p.lanes) {
      once(l.id, `Part ${l.name}`);
      if (!str(l.name)) o.push(`Part ${l.id} has no name.`);
      if (!KINDS.includes(l.kind)) o.push(`Part ${l.name}: kind ${l.kind}.`);
      if (!CLEFS.includes(l.clef)) o.push(`Part ${l.name}: clef ${l.clef}.`);
      if (!midi(l.lo) || !midi(l.hi) || l.lo >= l.hi) o.push(`Part ${l.name}: range.`);
    }
    for (const s of p.sections) {
      once(s.id, `Section ${s.name}`);
      if (!num(s.d) || s.d <= 0) o.push(`Section ${s.name}: length.`);
      if (!Array.isArray(s.pcs) || !s.pcs.every(x => Number.isInteger(x) && x >= 0 && x < 12)) o.push(`Section ${s.name}: pitches.`);
      if (!Number.isInteger(s.col) || s.col < 0 || s.col > 7) o.push(`Section ${s.name}: colour.`);
    }
    const lanes = new Set(p.lanes.map(l => l.id)), T = p.sections.reduce((a, s) => a + s.d, 0);
    for (const e of p.ev) {
      const at = `${e.type} at ${e.t}s`, need = EVENTS[e.type];
      once(e.id, at);
      if (!need) { o.push(`${at}: unknown kind of event.`); continue; }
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
    const rows = a => a.length ? '[\n' + a.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n ]' : '[]';
    const sorted = [...ev].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    const head = Object.entries({ v, title, by: by || '', seed, ...rest }).filter(q => q[1] !== undefined).map(([k, x]) => ` ${JSON.stringify(k)}: ${JSON.stringify(x)},`).join('\n');
    return `{\n${head}\n "lanes": ${rows(lanes)},\n "sections": ${rows(sections)},\n "ev": ${rows(sorted)}\n}\n`;
  };

  const api = { VERSION, EVENTS, problems, text };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Format = api;
})(typeof self !== 'undefined' ? self : this);
