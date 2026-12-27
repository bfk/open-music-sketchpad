/* Warnings for the composer, and the timing sheet. */
const formatWhen = t => {
  const d = new Date(t),
    n = new Date();
  return (
    (d.toDateString() === n.toDateString()
      ? 'Today'
      : d.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric',
        })) +
    ', ' +
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  );
};
const refreshPanel = () => {
  const a = $('side'),
    y = a.scrollTop;
  showPanel();
  a.scrollTop = y;
};
const playerCount = () => piece.lanes.reduce((a, l) => a + (l.players || 0), 0);
const checkPiece = () => {
  const o = [],
    pu = piece.ev.filter(e => (e.type === 'loop' || e.type === 'staff') && partById(e.lane)).sort((a, b) => a.t - b.t),
    cn = piece.ev.filter(e => e.type === 'cue');
  for (const q of sectionSpans()) {
    if (!cn.some(c => Math.abs(c.t - q.t) < 4))
      o.push({ g: 'cue', t: q.t, m: `${q.s.name} starts at ${clockTime(q.t)} with no conductor cue.` });
    if (!q.s.pcs.length) o.push({ g: 'pitches', t: q.t, m: `${q.s.name} has no pitches in its field.` });
  }
  for (const e of pu) {
    const L = partById(e.lane);
    if (e.type === 'loop' && L.players && e.groups > 1 && L.players / e.groups < 2)
      o.push({
        g: 'alone',
        t: e.t,
        id: e.id,
        m: `The ${L.name} loop at ${clockTime(e.t)} splits ${L.players} player${L.players > 1 ? 's' : ''} into ${e.groups} groups, so someone counts alone.`,
      });
    const stages = e.type === 'loop' && !e.next && Phase.lines(steadyLoop(e).z);
    if (stages && Math.max(stages.times, stages.middle) > 8)
      o.push({
        g: 'count',
        t: e.t,
        id: e.id,
        m: `The ${L.name} loop at ${clockTime(e.t)} asks players to count up to ${Math.max(stages.times, stages.middle)} repeats. A conductor's signal, or moving when they like, would be easier.`,
      });
    const what = `The ${L.name} ${e.type === 'loop' ? 'loop' : 'staff'} at ${clockTime(e.t)}`,
      on = pulseAt(e.t),
      cut = spans().find(q => q.t > e.t + 0.01 && q.t < e.t + e.d - 0.3 && q.bpm !== on);
    if (e.type === 'loop' && !on) o.push({ g: 'pulse', t: e.t, id: e.id, m: what + ' has no pulse to count against.' });
    else if (cut && !cut.bpm)
      o.push({
        g: 'pulse',
        t: cut.t,
        id: e.id,
        m: what + ` is still going when the pulse stops at ${clockTime(cut.t)}.`,
      });
    else if (cut && !on)
      o.push({
        g: 'pulse',
        t: cut.t,
        id: e.id,
        m: what + ` is in free time, but a pulse starts under it at ${clockTime(cut.t)}.`,
      });
  }
  for (const e of piece.ev) {
    const q = e.type === 'cue' || !partById(e.lane) ? null : sectionOf(e);
    if (q?.s.open && !e.go && e.t + e.d > q.e + 0.5)
      o.push({
        g: 'open',
        t: e.t,
        id: e.id,
        m: `Something in ${partById(e.lane).name} runs past the end of ${q.s.name}, which has no fixed length.`,
      });
  }
  for (const e of piece.ev.filter(e => e.type === 'staff' && partById(e.lane) && pulseAt(e.t))) {
    const f = tickTimes(e);
    let t = 0;
    for (const n of parsedStaff(e).n) {
      const at = e.t + f(t);
      t += n.len;
      if (!n.fer) continue;
      const ls = piece.ev
        .filter(
          x =>
            x !== e &&
            ['staff', 'loop'].includes(x.type) &&
            partById(x.lane) &&
            x.t < at + 0.05 &&
            x.t + x.d > at + 0.05,
        )
        .filter(x => {
          if (x.type === 'loop') return true;
          const g = tickTimes(x);
          let u = 0;
          return !parsedStaff(x).n.some(m => {
            const a = x.t + g(u);
            u += m.len;
            return m.fer && a < e.t + f(t) && x.t + g(u) > at;
          });
        });
      if (ls.length)
        o.push({
          g: 'fermata',
          t: at,
          id: e.id,
          m: `The fermata in ${partById(e.lane).name} at ${clockTime(at)} stops the pulse, but ${partById(ls[0].lane).name} is still counting.`,
        });
    }
  }
  for (const e of piece.ev) {
    if (e.type === 'poem') {
      const w = e.text.split(/\s+/).filter(Boolean).length / e.d;
      if (w > 2.5)
        o.push({
          g: 'fast',
          t: e.t,
          id: e.id,
          m: `Poem line at ${clockTime(e.t)} needs ${round1(w)} words a second. Relaxed speech is nearer 2.`,
        });
      const b = piece.ev.filter(
          x =>
            x.id !== e.id &&
            !['cue', 'note', 'poem'].includes(x.type) &&
            x.t < e.t + e.d &&
            x.t + x.d > e.t &&
            !partById(x.lane)?.mute,
        ),
        n = new Set(b.map(x => x.lane)).size;
      if (n >= 4)
        o.push({
          g: 'cover',
          t: e.t,
          id: e.id,
          m: `${n} parts are playing under the poem line at ${clockTime(e.t)}. The words may not carry.`,
        });
    }
    const L = partById(e.lane),
      ms =
        e.type === 'cell' || e.type === 'chord'
          ? e.notes.flat()
          : e.type === 'staff' && L?.clef && !roughLines(e, L)
            ? parsedStaff(e).n.flatMap(n => n.p.map(Notation.midi))
            : [];
    if (L && ms.some(m => m < L.lo || m > L.hi))
      o.push({
        g: 'range',
        t: e.t,
        id: e.id,
        m: `The ${L.name} ${e.type === 'staff' ? 'staff' : e.type} at ${clockTime(e.t)} goes outside the part's range.`,
      });
  }
  for (const L of piece.lanes) {
    if (!['pitch', 'perc'].includes(L.kind)) continue;
    let t = 0,
      g = 0,
      at = 0;
    for (const e of [...piece.ev.filter(e => e.lane === L.id).sort((a, b) => a.t - b.t), { t: totalTime(), d: 0 }]) {
      if (e.t - t > g) ((g = e.t - t), (at = t));
      t = Math.max(t, e.t + e.d);
    }
    if (g > 120)
      o.push({
        g: 'rest',
        t: at,
        m: `${L.name} rests for ${formatTime(g)} from ${clockTime(at)}. That's long for a group to sit out.`,
      });
  }
  return o.sort((a, b) => a.t - b.t);
};
/* Three or more of the same kind share a heading, with a time for each. Tapping one goes there and says the rest. */
const CHECK_KINDS = {
  cue: 'Sections with no cue',
  pitches: 'Sections with no pitches',
  alone: 'Someone counts alone',
  count: 'A lot of repeats to count',
  pulse: 'Loops and staves that clash with the pulse',
  open: 'Runs past an open section',
  fermata: 'Fermatas while others are counting',
  fast: 'Words too quick to say',
  cover: 'Words that may not carry over the parts',
  range: "Notes outside a part's range",
  rest: 'Long rests',
};
const checksList = c => {
  const kinds = [...new Set(c.map(q => q.g))].map(g => c.map((q, i) => [q, i]).filter(([q]) => q.g === g));
  return c.length
    ? kinds
        .map(k =>
          k.length < 3
            ? `<ul class="chk">${k.map(([q, i]) => `<li><button data-c="${i}">${esc(q.m)}</button></li>`).join('')}</ul>`
            : `<div class="chips"><p><b>${CHECK_KINDS[k[0][0].g]}</b> ${k.length}</p>${k.map(([q, i]) => `<button data-c="${i}" title="${esc(q.m)}">${clockTime(q.t)}</button>`).join('')}</div>`,
        )
        .join('')
    : '<p>Nothing to flag.</p>';
};
const partStarts = q => {
  const a = piece.lanes.map(l => [l, sectionSpansFor(l.id)[q.i].t - q.t]).filter(z => Math.abs(z[1]) > 0.05);
  return q.i && a.length
    ? 'Starts apart: ' +
        a.map(([l, d]) => `${l.name} ${round1(Math.abs(d))} s ${d < 0 ? 'early' : 'late'}`).join(', ') +
        '\n\n'
    : '';
};
const tableCell = s =>
  String(s || '')
    .replace(/\n/g, ' / ')
    .replace(/[\\|]/g, '\\$&');
const timingSheet = () => {
  let m =
    `# ${piece.title}\n\n${piece.by ? piece.by + '. ' : ''}Duration ${totalLabel()}\n\n## Parts\n\n` +
    piece.lanes
      .map(
        l =>
          `- **${l.name}**: ${l.who || 'open'}${l.players ? ', ' + l.players + (l.players > 1 ? ' players' : ' player') : ''}${l.kind === 'pitch' || l.kind === 'keys' ? `, ${l.clef} clef, ${noteName(l.lo)} to ${noteName(l.hi)}` : ''}`,
      )
      .join('\n') +
    '\n';
  for (const q of sectionSpans()) {
    m += `\n## ${q.s.name} (${q.s.open ? `from ${clockTime(q.t)}, about ${formatTime(q.s.d)}, until the conductor moves on` : `${clockTime(q.t)} to ${clockTime(q.e, q.t)}`})\n\n${partStarts(q)}${q.s.note ? q.s.note + '\n\n' : ''}Pulse: ${pulseText(q.s)}${q.s.pulse.some(p => p.bpm) ? ' (quarter notes)' : ''}. Pitch field: ${
      q.s.pcs
        .slice()
        .sort((a, b) => a - b)
        .map(k => PITCH_NAMES[k])
        .join(' ') || 'none'
    }\n\n| Time | Length | Part | Event |\n|---|---|---|---|\n`;
    for (const e of piece.ev.filter(e => e.t >= q.t && e.t < q.e).sort((a, b) => a.t - b.t))
      m += `| ${clockTime(e.t)} | ${e.go ? 'until the cue' : e.d ? Math.round(e.d) + ' s' : ''} | ${tableCell(partById(e.lane)?.name || 'Conductor')} | ${TYPE_NAMES[e.type]}${e.type === 'cell' || e.type === 'chord' ? ': ' + e.notes.map(pitchesText).join(' ') + (e.text ? ', ' + tableCell(e.text) : '') : e.type === 'loop' ? `: ${Phase.count(e, e.steps)}, playing on ${e.on.map(i => i + 1).join(' ')}, ${e.notes.map(pitchesText).join(' ')}. ${Phase.words(steadyLoop(e).z).join(' ')}` : e.type === 'staff' ? `: ${roughLines(e) > 1 ? roughLines(e) + ' lines, ' : ''}${isFree(e) ? 'free time' : `${e.meter}, ${e.fill || e.bars} measures`}. ABC (L:1/8): ${tableCell(e.abc) || 'rests'}` : e.text ? ': ' + tableCell(e.text) : ''} |\n`;
  }
  return m;
};
