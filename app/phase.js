/* Phase processes: rhythms that slip in and out of sync.
   Pure functions, no DOM. Works as a browser global (Phase) and in Node. */
(function (root) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* k onsets spread as evenly as possible over n steps, starting on step 0 */
  const euclid = (k, n) => Array.from({ length: k }, (_, i) => Math.floor((i * n) / k));

  const stepSec = e => 30 / e.bpm; // one step is a quaver

  /* Length of group g's loop, in steps */
  const loopLen = (e, g) => (e.mode === 'length' ? Math.max(1, e.lens[g] ?? e.steps + g) : e.steps);

  /* Start of group g's loop number c, in shared steps */
  const loopStart = (e, g, c) =>
    e.mode === 'shift' ? c * e.steps + g * Math.floor(c / e.every)
    : e.mode === 'tempo' ? (c * e.steps) / (1 + (g * e.pct) / 100)
    : c * loopLen(e, g);

  /* How far group g's loop is from group 0's at time t: 0 together, 0.5 opposite */
  const offset = (e, g, t) => {
    const s = t / stepSec(e);
    let f;
    if (e.mode === 'length') f = s / loopLen(e, g) - s / loopLen(e, 0);
    else if (e.mode === 'tempo') f = (g * e.pct * s) / 100 / e.steps;
    else {
      const period = e.every * e.steps + g; // steps per slip, for this group
      f = (g * Math.floor(s / period + 1e-9)) / e.steps;
    }
    f = ((f % 1) + 1) % 1;
    return Math.min(f, 1 - f);
  };

  /* Seconds, from 0 to limit, at which every group starts its loop together */
  const meetings = (e, limit = e.d) => {
    const st = stepSec(e), out = [];
    if (e.groups < 2) return [0];
    if (e.mode === 'tempo') {
      if (!(e.pct > 0)) return [0];
      const T = (e.steps * st * 100) / e.pct; // group 1 has gained one whole loop
      for (let t = 0; t <= limit + 0.01; t += T) out.push(t);
      return out;
    }
    const max = limit / st + 0.01, sets = [];
    let was = false;
    for (let g = 1; g < e.groups; g++) {
      const q = new Set();
      for (let c = 0, s = 0; s <= max; s = loopStart(e, g, ++c)) q.add(s);
      sets.push(q);
    }
    for (let c = 0, s = 0; s <= max; s = loopStart(e, 0, ++c)) {
      const now = sets.every(q => q.has(s));
      if (now && !was) out.push(s * st); // only when they come back together, not every loop spent together
      was = now && e.mode === 'shift';
    }
    return out;
  };

  /* Share of the pattern that is sounding at u, where u runs 0 to 1 */
  const fullness = (kind, u) =>
    kind === 'build' ? clamp(u / 0.75, 0, 1) : kind === 'thin' ? clamp((1 - u) / 0.75, 0, 1)
    : kind === 'arch' ? clamp(Math.min(u, 1 - u) / 0.35, 0, 1) : 1;

  /* Order in which onsets appear: the first stays longest, the rest fill the biggest gaps */
  const order = on => {
    const left = [...on].sort((a, b) => a - b), got = left.splice(0, 1);
    while (left.length) {
      let best = 0, bd = -1;
      left.forEach((x, i) => { const d = Math.min(...got.map(y => Math.abs(x - y))); if (d > bd) { bd = d; best = i; } });
      got.push(...left.splice(best, 1));
    }
    return got;
  };

  /* Every note: {t seconds from the start, g group, n index into e.notes, first} */
  const notes = e => {
    const st = stepSec(e), rank = order(e.on), sorted = [...e.on].sort((a, b) => a - b), out = [];
    for (let g = 0; g < e.groups; g++) {
      const L = loopLen(e, g), rate = e.mode === 'tempo' ? 1 + (g * e.pct) / 100 : 1;
      for (let c = 0; c < 4000; c++) {
        const s0 = loopStart(e, g, c);
        if (s0 * st >= e.d) break;
        sorted.forEach((p, i) => {
          if (p >= L) return;
          const t = (s0 + p / rate) * st;
          if (t >= e.d - 1e-6) return;
          if (rank.indexOf(p) < Math.max(1, Math.ceil(fullness(e.unfold, t / e.d) * rank.length))) out.push({ t, g, n: i % e.notes.length, first: i === 0 });
        });
      }
    }
    return out.sort((a, b) => a.t - b.t);
  };

  /* What to tell each group, in plain words */
  const words = e => {
    const o = [];
    for (let g = 0; g < e.groups; g++) {
      const L = loopLen(e, g);
      o.push(`Group ${g + 1}: ` + (e.mode === 'length' ? `loop of ${L} quavers` + (L > e.steps ? ` (the pattern, then ${L - e.steps} silent)` : L < e.steps ? ` (stop the pattern after ${L})` : '')
        : g === 0 ? 'repeat the pattern without changing' : e.mode === 'shift' ? `after every ${e.every} times through, wait ${g} extra quaver${g > 1 ? 's' : ''}`
        : `play about ${Math.round(g * e.pct * 10) / 10}% faster than group 1`));
    }
    const u = { build: 'Start with one note of the pattern and add the others gradually.', thin: 'Drop notes gradually until one is left.', arch: 'Start with one note, build to the whole pattern, then thin out again.' }[e.unfold];
    if (u) o.push(u);
    return o;
  };

  const api = { euclid, stepSec, loopLen, loopStart, offset, meetings, fullness, order, notes, words };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Phase = api;
})(typeof self !== 'undefined' ? self : this);
