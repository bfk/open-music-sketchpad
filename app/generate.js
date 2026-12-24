/* Fills empty parts of a section. */
const generateOptions = { tex: 'mix', den: 0.5 };
/* Draft material for one section. Skips parts that already have something, and any not in ids. */
const makeMaterial = (o0, tex, den, ids, beat) => {
  const o = o0;
  const r = Math.random,
    add = [];
  /* loops need the shared pulse. Asking for loops, or starting a draft, sets one if the section has none. */
  if ((beat || tex === 'phase') && !o.s.pulse.some(q => q.bpm) && (tex === 'phase' || tex === 'mix'))
    o.s.pulse = [{ at: 0, bpm: beat || [60, 72, 80, 88, 96, 108][Math.floor(r() * 6)] }];
  const gs = [6, 7, 8, 8, 9, 10, 12][Math.floor(r() * 7)];
  for (const L of piece.lanes) {
    if (L.kind === 'voice' || (ids && !ids.includes(L.id))) continue;
    const o = sectionSpansFor(L.id)[o0.i];
    if (piece.ev.some(e => e.lane === L.id && e.t < o.e && e.t + e.d > o.t)) continue;
    let t = o.t + r() * o.s.d * 0.3 * (1.2 - den);
    while (t < o.e - 4) {
      const sp = o.s.d * (0.15 + r() * 0.4) * (0.5 + den * 0.7),
        d = Math.min(sp, o.e - t);
      if (d < Math.max(4, o.s.d * 0.09)) break;
      const tx = tex === 'mix' ? ['still', 'drift', 'cells', 'swarm', 'phase'][Math.floor(r() * 5)] : tex;
      let ty = { still: 'hold', drift: r() < 0.7 ? 'line' : 'hold', cells: 'cell', swarm: 'cloud', phase: 'loop' }[tx];
      if (ty === 'loop' && !pulseAt(t)) ty = 'cell';
      if (ty === 'hold' && L.kind === 'pitch' && r() < 0.25) ty = 'chord';
      if (L.kind === 'perc' && ty !== 'loop') ty = 'cloud';
      if (L.kind === 'tape' && (ty === 'cell' || ty === 'loop')) ty = 'hold';
      if (L.kind === 'keys' && (ty === 'line' || ty === 'hold'))
        ty = ['cloud', 'cell', 'chord', 'chord'][Math.floor(r() * 4)];
      const e = { id: uid(), type: ty, lane: L.id, t: round1(t), d: round1(d) };
      if (ty === 'chord')
        Object.assign(e, {
          notes: chordVoicing(o.s, L, 3 + Math.floor(r() * 2), r() * 0.8),
          text: L.kind === 'keys' ? '' : 'Pick one',
          shape: ['swell', 'dim', 'flat'][Math.floor(r() * 3)],
        });
      if (ty === 'hold')
        Object.assign(e, { y: 0.15 + r() * 0.7, shape: ['swell', 'swell', 'cresc', 'dim'][Math.floor(r() * 4)] });
      if (ty === 'line') {
        const k = 3 + Math.floor(r() * 5);
        let v = 0.2 + r() * 0.6;
        e.pts = Array.from({ length: k + 1 }, (_, i) => {
          v = clamp(v + (r() - 0.5) * 0.55, 0.08, 0.92);
          return [Math.round((i / k) * 1000) / 1000, Math.round(v * 1000) / 1000];
        });
      }
      if (ty === 'cloud') {
        const c = 0.25 + r() * 0.5,
          w = 0.15 + r() * 0.3;
        Object.assign(e, {
          y0: clamp(c - w, 0.05, 0.8),
          y1: clamp(c + w, 0.2, 0.95),
          dens: Math.round((0.3 + den * (tx === 'swarm' ? 5 : 1.5) * r()) * 10) / 10,
          mark: L.kind === 'perc' ? 'x' : r() < 0.7 ? 'dot' : 'dash',
        });
      }
      if (ty === 'cell')
        Object.assign(e, {
          notes: pickPitches(o.s, L, 3 + Math.floor(r() * 4), r),
          speed: [0.4, 1, 1, 2][Math.floor(r() * 4)],
          text: ['Any order', 'In order, own time', 'With long silences'][Math.floor(r() * 3)],
        });
      if (ty === 'loop') {
        e.t = Tempo.snap(spans(), e.t, true);
        if (o.e - e.t < 4) break;
        e.d = Math.min(e.d, round1(o.e - e.t - 0.05));
        const k = 2 + Math.floor(r() * 3 + den),
          ln = [0, 1, 2, 3].map(g => gs + g);
        Object.assign(e, {
          steps: gs,
          on: Phase.euclid(Math.min(k, gs - 1), gs),
          notes: pickPitches(o.s, L, 2 + Math.floor(r() * 4), r),
          groups: clamp(Math.floor((L.players || 6) / 2), 1, 2 + Math.floor(r() * 2)),
          mode: r() < 0.5 ? 'shift' : 'length',
          every: [1, 2, 2, 4][Math.floor(r() * 4)],
          lens: ln,
          unfold: ['none', 'build', 'thin', 'arch'][Math.floor(r() * 4)],
        });
        const M = loopMeetings(e, o.e - e.t - 0.05).filter(x => x > 8);
        if (M.length)
          e.d = (q => Math.round(q * 100) / 100)(M.reduce((a, x) => (Math.abs(x - d) < Math.abs(a - d) ? x : a)));
      }
      add.push(e);
      t = Math.max(t, e.t) + e.d + o.s.d * (1 - den) * (0.1 + r() * 0.35);
    }
  }
  for (const e of add) {
    e.gen = 1;
    if (reachesSectionEnd(e)) e.go = true;
  }
  return add;
};
const isInSection = (e, o) => sectionOf(e).s.id === o.s.id;
const generate = (id, again) => {
  const o = sectionSpans().find(o => o.s.id === id);
  let n = 0;
  makeEdit(() => {
    if (again) piece.ev = piece.ev.filter(e => !(e.gen && isInSection(e, o)));
    const a = makeMaterial(o, generateOptions.tex, generateOptions.den);
    n = a.length;
    piece.ev.push(...a);
  });
  showMessage(n ? n + ' ideas added' : 'Every part already has something of yours here');
};
