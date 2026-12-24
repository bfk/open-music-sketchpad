/* The one pulse everybody shares. Pure functions, no DOM.
   Each section holds its own changes: pulse: [{at, bpm}], where at is seconds from the start of the section and
   bpm is quarter notes a minute, or null where there's no pulse and the conductor works from a stopwatch. */
(function (root) {
  const EPS = 1e-3;
  /* Every stretch of the timeline: {t, e, bpm, o, sec, i, from, to}. o is where its beats are counted from:
     a pulse that carries on at the same speed into the next section keeps its beats. from and to bound the section. */
  const spans = sections => {
    const out = [];
    let t = 0;
    for (const s of sections) {
      const ps = s.pulse?.length ? s.pulse : [{ at: 0, bpm: null }];
      ps.forEach((p, i) => {
        const a = t + p.at,
          was = out.at(-1),
          on = was && was.bpm === p.bpm;
        out.push({
          t: a,
          e: t + (ps[i + 1]?.at ?? s.d),
          bpm: p.bpm,
          o: on ? was.o : a,
          sec: s.id,
          i,
          from: t,
          to: t + s.d,
        });
      });
      t += s.d;
    }
    return out;
  };
  const idx = (sp, t) => {
    let i = sp.length - 1;
    while (i > 0 && sp[i].t > t + EPS) i--;
    return i;
  };
  const at = (sp, t) => sp[idx(sp, t)]?.bpm ?? null;
  /* The speed used where nothing is being beaten: the last pulse before, or the first one after */
  const rate = (sp, i) => {
    for (let k = i; k >= 0; k--) if (sp[k].bpm) return sp[k].bpm;
    for (let k = i + 1; k < sp.length; k++) if (sp[k].bpm) return sp[k].bpm;
    return 72;
  };
  const lead = (sp, t) => rate(sp, idx(sp, t));

  /* The time when q quarter notes have passed since t0, following every change of pulse */
  const after = (sp, t0, q) => {
    let t = t0;
    for (let i = idx(sp, t0); i < sp.length; i++) {
      const b = rate(sp, i),
        room = i === sp.length - 1 ? Infinity : ((sp[i].e - t) * b) / 60;
      if (q <= room + 1e-9) return t + (q * 60) / b;
      q -= room;
      t = sp[i].e;
    }
    return t;
  };
  /* How many quarter notes pass between two times */
  const quarters = (sp, t0, t1) => {
    let q = 0,
      t = t0;
    for (let i = idx(sp, t0); i < sp.length && t < t1 - 1e-9; i++) {
      const e = i === sp.length - 1 ? t1 : Math.min(t1, sp[i].e);
      q += ((e - t) * rate(sp, i)) / 60;
      t = e;
    }
    return q;
  };
  /* The beat nearest to t (or the next one, with up), staying in the same stretch. Unchanged where there's no pulse. */
  const snap = (sp, t, up) => {
    const s = sp[idx(sp, t)];
    if (!s?.bpm) return t;
    const b = 60 / s.bpm;
    let k = up ? Math.ceil((t - s.o) / b - 0.01) : Math.round((t - s.o) / b);
    while (s.o + k * b < s.t - EPS) k++;
    while (s.o + k * b > s.e - EPS && s.o + (k - 1) * b >= s.t - EPS) k--;
    return Math.round((s.o + k * b) * 1000) / 1000;
  };
  const api = { spans, idx, at, lead, after, quarters, snap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tempo = api;
})(typeof self !== 'undefined' ? self : this);
