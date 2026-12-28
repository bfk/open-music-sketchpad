/* Drafts to start from, and what stories are written with. */
const withPiece = (D, f) => {
  const full = piece;
  piece = D;
  try {
    return withAllParts(f);
  } finally {
    piece = full;
  }
};
const SCALES = {
  dorian: [0, 2, 3, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  pentatonic: [0, 2, 4, 7, 9],
  in: [0, 1, 5, 7, 8],
  whole: [0, 2, 4, 6, 8, 10],
  octatonic: [0, 1, 3, 4, 6, 7, 9, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
const SHAPES = {
  ...Object.fromEntries(Object.entries(Stories).map(([k, q]) => [k, { ...q, story: true }])),
  blank: { n: 'Blank', p: 'One empty section' },
  arch: {
    n: 'Arch',
    p: 'Sparse, dense, sparse',
    s: [
      ['still', 0.25, 1],
      ['drift', 0.45, 1.1],
      ['mix', 0.85, 1.2],
      ['drift', 0.45, 1.1],
      ['still', 0.2, 1.3],
    ],
  },
  sync: {
    n: 'In and out of sync',
    p: 'Loops part and meet',
    s: [
      ['still', 0.3, 0.7],
      ['phase', 0.4, 1.2],
      ['phase', 0.85, 1.5],
      ['cells', 0.3, 0.8],
      ['phase', 0.6, 1.3],
    ],
  },
  layers: { n: 'Layers', p: 'One part joins at a time', s: 0 },
  contrast: {
    n: 'Contrasts',
    p: 'Hard cuts between textures',
    s: [
      ['swarm', 0.8, 0.8],
      ['still', 0.2, 1.2],
      ['cells', 0.7, 1],
      ['still', 0.3, 0.7],
      ['phase', 0.8, 1.1],
      ['swarm', 0.9, 0.7],
    ],
  },
  wild: { n: 'Surprise me', p: 'Anything might happen', s: 1 },
};
const randomInt = n => Math.floor(Math.random() * n);
/* What the stories in stories.js are written with. S is the draft while this is in use. */
const storyKit = (D, h, T, root, choice) => {
  const R = Math.random,
    rnd = (a, b) => a + R() * (b - a),
    full = 0.5 + h.den,
    free = {},
    kind = k => piece.lanes.filter(l => l.kind === k);
  /* a part that isn't in this piece gets nothing, so stories needn't check */
  const some = (s, l, ...a) => (l ? pickPitches(s, l, ...a) : [60]);
  /* sections: [name, share of the length, pitches above the centre, colour, note to players, pulse, more]. A pulse is a speed, null, or a list of [how far in, speed]. */
  const plan = rows => {
    let left = T;
    rows.forEach(([name, f, pcs, col, note, bpm = null, more], i) => {
      const d = i === rows.length - 1 ? Math.max(3, left) : Math.max(3, Math.round(T * f));
      left -= d;
      D.sections.push({
        id: uid(),
        name,
        d,
        pulse: Array.isArray(bpm) ? bpm.map(([u, b]) => ({ at: round1(u * d), bpm: b })) : [{ at: 0, bpm }],
        pcs: pcs.map(x => (x + root) % 12),
        ...(pcs.includes(0) ? { home: root } : {}),
        col,
        note,
        ...more,
      });
    });
    return sectionSpans();
  };
  const cue = (o, text = '', t = o.t) => D.ev.push({ id: uid(), type: 'cue', lane: '', t: round1(t), d: 0, text });
  /* add something to a part, unless it's already busy or there's no room before the section ends */
  const put = (type, l, o, t, d, x) => {
    if (l && (type === 'loop' || type === 'staff')) t = Tempo.snap(spans(), t, true);
    if (!l || t < (free[l.id] || 0) - 0.01 || t >= o.e) return 0;
    d = Math.min(d, o.e - t);
    if (d < 1.5) return 0;
    const e = {
      id: uid(),
      type,
      lane: l.id,
      t: type === 'loop' || type === 'staff' ? t : round1(t),
      d: Math.floor(d * 10) / 10,
      gen: 1,
      ...x,
    };
    D.ev.push(e);
    free[l.id] = e.t + e.d;
    return e;
  };
  /* written notes, cut at a barline if they'd run past the section */
  const write = (l, o, t, notes, x = {}) => {
    if (!l || !notes.length) return 0;
    const M = Notation.meter(x.meter || '4/4'),
      t0 = pulseAt(t) ? Tempo.snap(spans(), t, true) : t,
      q = Tempo.quarters(spans(), t0, o.e) * 24;
    let bars = Math.ceil(notes.reduce((a, n) => a + n.len, 0) / M.bar - 1e-6);
    bars = Math.min(bars, Math.floor(q / M.bar + 0.01));
    if (bars < 1 || t0 >= o.e) return 0;
    let u = 0;
    const cut = [];
    for (const n of notes) {
      if (u + n.len > bars * M.bar + 0.5) break;
      cut.push({ ...n, p: n.p.map(z => ({ ...z })) });
      u += n.len;
    }
    Notation.setHairpins(cut, Notation.hairpins(cut));
    const e = put('staff', l, o, t0, o.e - t0, { meter: '4/4', bars, ...x, abc: Notation.write(cut, M.bar) });
    if (e) {
      fixStaff(e);
      free[l.id] = e.t + e.d;
    }
    return e;
  };
  const cloud = (dens, y0, y1, mark = 'dot') => ({ dens: Math.round(clamp(dens, 0.1, 12) * 10) / 10, y0, y1, mark }),
    curve = a => ({ pts: a.map(q => q.map(v => Math.round(clamp(v, 0, 1) * 1000) / 1000)) });
  const loop = (o, l, steps, k, x) => ({
    steps,
    on: Phase.euclid(Math.min(k, steps - 1), steps),
    notes: some(o.s, l, Math.min(k, 4)),
    groups: 2,
    mode: 'length',
    every: 1,
    lens: [0, 1, 2, 3].map(g => steps + g),
    unfold: 'none',
    ...x,
  });
  const yOf = (l, m) => (l ? clamp(1 - (m - l.lo) / (l.hi - l.lo), 0.06, 0.94) : 0.5),
    near = (l, pc, at) => {
      if (!l) return 60;
      let b = 0,
        bd = 99;
      for (let m = l.lo; m <= l.hi; m++)
        if (m % 12 === pc % 12 && Math.abs(m - (l.lo + (l.hi - l.lo) * at)) < bd)
          ((bd = Math.abs(m - (l.lo + (l.hi - l.lo) * at))), (b = m));
      return b || l.lo;
    };
  /* a tune as steps from its centre: [step or null for a rest, ticks]. It arches, and comes home. */
  const tune = (
    bars,
    rh = [
      [4, 4],
      [4, 2, 2],
      [2, 2, 4],
      [6, 2],
      [3, 1, 4],
    ],
  ) => {
    const o = [];
    let at = 0;
    for (let b = 0; b < bars; b++)
      for (const q of b === bars - 1 ? [4, 4] : rh[randomInt(rh.length)]) {
        o.push([at, q * 12]);
        at = clamp(at + [-2, -1, 1, 1, 2, -1][randomInt(6)] + (b < bars / 2 ? randomInt(2) : -randomInt(2)), -3, 5);
      }
    o.at(-1)[0] = 0;
    return o;
  };
  /* the same tune in any part's own range */
  const sing = (tn, l, o, x = {}, at = 0.35) => {
    const sc = [];
    for (let m = l.lo; m <= l.hi; m++) if (o.s.pcs.includes(m % 12)) sc.push(m);
    const n = o.s.pcs.length,
      b = Math.max(0, sc.indexOf(near(l, root, at)));
    return tn.map(([d, len], i) => {
      let k = b + (d ?? 0);
      while (k >= sc.length) k -= n;
      while (k < 0) k += n;
      return {
        p: d === null || !sc.length ? [] : [Notation.plain(sc[Math.min(k, sc.length - 1)])],
        len,
        ...(i ? {} : x),
      };
    });
  };
  return {
    D,
    T,
    h,
    R,
    rnd,
    ri: randomInt,
    clamp,
    r1: round1,
    full,
    free,
    root,
    choice,
    uid,
    P: kind('pitch'),
    pe: kind('perc')[0],
    ke: kind('keys')[0],
    el: kind('tape')[0],
    Notation,
    Tempo,
    Phase,
    spans,
    secs: sectionSpans,
    field: some,
    voicing: (s, l, ...a) => (l ? chordVoicing(s, l, ...a) : [60]),
    meets: loopMeetings,
    fixStaff,
    plan,
    cue,
    put,
    write,
    cloud,
    curve,
    loop,
    yOf,
    near,
    tune,
    sing,
    own: (o, l) => sectionSpansFor(l.id)[o.i],
    late: (o, l, d) => {
      if (d > 0.5) (o.s.starts ??= {})[l.id] = round1(Math.min(d, o.s.d - 2));
    },
    shuffle: a => [...a].sort(() => R() - 0.5),
  };
};
const makeDraft = h => {
  const lanes = h.parts.filter(l => l.on !== false).map(({ on, ...l }) => ({ ...l })),
    T = Math.round(clamp(h.min, 0.5, 60) * 60),
    D = {
      v: Format.VERSION,
      title: h.title || 'Untitled',
      by: h.by || '',
      seed: 1 + randomInt(9999),
      updated: 0,
      lanes,
      sections: [],
      ev: [],
    };
  /* A blank page starts on D Dorian, the white notes, unless you choose. Written notes follow the section, so chance would add sharps nobody asked for. */
  const plain = h.shape === 'blank',
    pool =
      SCALES[h.scale] ||
      SCALES[
        plain ? 'dorian' : ['dorian', 'aeolian', 'lydian', 'mixolydian', 'pentatonic', 'in', 'octatonic'][randomInt(7)]
      ],
    root = h.root !== 'any' ? +h.root : plain ? 2 : randomInt(12),
    sc = pool.map(x => (x + root) % 12);
  const pl = lanes.filter(l => l.kind !== 'voice' && l.kind !== 'tape');
  let sh = SHAPES[h.shape].s;
  if (h.shape === 'layers')
    sh = Array.from({ length: Math.min(6, Math.max(3, pl.length)) }, (_, i) => ['mix', 0.35 + i * 0.09, 1]);
  if (h.shape === 'wild')
    sh = Array.from({ length: 3 + randomInt(4) }, () => [
      ['still', 'drift', 'cells', 'swarm', 'phase', 'mix'][randomInt(6)],
      0.2 + Math.random() * 0.7,
      0.5 + Math.random(),
    ]);
  if (!sh) sh = [['', 0, 1]];
  const W = sh.reduce((a, q) => a + q[2], 0);
  let left = T,
    pcs = sc.length > 6 ? sc.filter(() => Math.random() < 0.75) : [...sc];
  if (pcs.length < 3) pcs = [...sc];
  if (h.shape === 'blank') pcs = [...sc];
  const st = SHAPES[h.shape];
  if (st.story) {
    if (!h.title) D.title = st.n;
    withPiece(D, () => {
      st.make(storyKit(D, h, T, root, st.choices?.[h.choice[h.shape] || 0]));
      for (const e of D.ev) if (e.type !== 'cue' && reachesSectionEnd(e)) e.go = true;
    });
    return D;
  }
  withPiece(D, () => {
    const bpm = [60, 66, 72, 80, 88, 96][randomInt(6)],
      tx = {};
    sh.forEach((q, i) => {
      const last = i === sh.length - 1,
        d = last ? left : Math.min(Math.max(5, Math.round((T * q[2]) / W / 5) * 5), left - 5 * (sh.length - 1 - i));
      left -= d;
      if (i && sc.length > 4) {
        const outs = sc.filter(x => !pcs.includes(x));
        if (outs.length) {
          pcs = [...pcs];
          pcs[randomInt(pcs.length)] = outs[randomInt(outs.length)];
        }
      }
      D.sections.push({
        id: uid(),
        name: String.fromCharCode(65 + i),
        d: Math.max(5, d),
        pulse: [{ at: 0, bpm: null }],
        pcs: [...pcs],
        ...(pcs.includes(root) ? { home: root } : {}),
        col: i % 8,
        note: '',
      });
      const o = sectionSpans().at(-1);
      if (h.shape !== 'blank') {
        D.ev.push({ id: uid(), type: 'cue', lane: '', t: o.t, d: 0, text: '' });
        const den = clamp(q[1] * (0.5 + h.den), 0.1, 1);
        if (h.shape === 'layers')
          pl.slice(0, i + 1).forEach(l => {
            tx[l.id] ??= ['still', 'drift', 'cells', 'phase', 'swarm'][randomInt(5)];
            D.ev.push(...makeMaterial(o, tx[l.id], den, [l.id], bpm));
          });
        else {
          const quiet = q[1] < 0.35 && pl.length > 2 ? pl.filter(() => Math.random() < 0.65).map(l => l.id) : null;
          D.ev.push(...makeMaterial(o, q[0], den, quiet?.length ? [...quiet, 'el'] : null, bpm));
        }
      }
    });
  });
  return D;
};
