/* Brings a piece from the format before this one up to date. It holds only the latest step, 1 to 2, and is replaced at the next change.
   Format 1 gave every loop and staff its own speed. Format 2 has one pulse for the whole score, kept in the sections. */
(function (root) {
  const T = typeof module !== 'undefined' && module.exports ? require('./tempo.js') : root.Tempo;
  const run = p => {
    if (p?.v !== 1 || !Array.isArray(p.sections) || !Array.isArray(p.ev)) return p;
    let t = 0;
    const sections = p.sections.map(s => {
      const a = t,
        z = (t += s.d),
        pulse = [{ at: 0, bpm: null }];
      let end = -1,
        first = true;
      for (const e of p.ev.filter(e => e.bpm && e.t >= a - 0.01 && e.t < z - 0.01).sort((x, y) => x.t - y.t)) {
        const now = pulse.at(-1);
        // the first speed holds from the start of the section; a clash with something still sounding follows what was there
        if (first) {
          now.bpm = e.bpm;
          first = false;
        } else if (e.bpm !== now.bpm && e.t >= end - 0.3)
          pulse.push({ at: Math.round((e.t - a) * 10) / 10, bpm: e.bpm });
        end = Math.max(end, e.t + e.d);
      }
      return { ...s, pulse };
    });
    const sp = T.spans(sections);
    const ev = p.ev.map(({ bpm, pct, ...e }) => {
      if (e.type === 'pulse')
        return { ...e, type: 'loop', mode: e.mode === 'tempo' ? 'length' : e.mode, t: T.snap(sp, e.t) };
      return e.type === 'staff' ? { ...e, t: T.snap(sp, e.t) } : e;
    });
    return { ...p, v: 2, sections, ev };
  };
  const api = { run };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Upgrade = api;
})(typeof self !== 'undefined' ? self : this);
