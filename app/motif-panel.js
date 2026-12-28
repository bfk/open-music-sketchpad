/* Building from a motif, in a section's settings. motif.js does the work; nothing goes into the score until you choose it. */
const motifOptions = { change: 1, ending: 'arrive', part: '' };
let motifIdeas = null; // {sec, part, list}: what was offered last, and where

const homeField = s =>
  choiceField(
    's-home',
    'Home note',
    s.home ?? '',
    [['', 'None'], ...[...s.pcs].sort((a, b) => a - b).map(k => [k, PITCH_NAMES[k]])],
    'The note this section settles on. Anything built from your motif is measured from it.',
  );
const motifParts = () => piece.lanes.filter(l => l.kind === 'pitch' || l.kind === 'keys');

/* The longest stretch of a section where a part has nothing yet */
const emptyStretch = (o0, id) => {
  const o = sectionSpansFor(id)[o0.i],
    busy = piece.ev
      .filter(e => e.lane === id && e.t < o.e && e.t + e.d > o.t)
      .map(e => [e.t, e.t + e.d])
      .sort((a, b) => a[0] - b[0]);
  let t = o.t,
    best = [o.t, o.t];
  for (const [a, b] of [...busy, [o.e, o.e]]) {
    if (a - t > best[1] - best[0]) best = [t, a];
    t = Math.max(t, b);
  }
  return best;
};
/* The same, from the first beat in it */
const roomFor = (o, id) => {
  const [a, e] = emptyStretch(o, id),
    t = Tempo.snap(spans(), a, true);
  return { t, e, quarters: Math.max(0, Tempo.quarters(spans(), t, e)) };
};

/* Four ideas for one part, as events that aren't in the piece yet */
const makeIdeas = (s, L) => {
  const o = sectionSpans().find(q => q.s.id === s.id),
    room = roomFor(o, L.id),
    ask = { motif: piece.motif, pcs: s.pcs, home: s.home, lane: L, change: motifOptions.change };
  if (s.style === 'pattern')
    return Motif.loops({ ...ask, quarters: room.quarters + 0.01 }).map(q => ({
      ...q,
      ev: q.list.map(({ q: from, long, ...x }) => {
        const t = Math.round(Tempo.after(spans(), room.t, from) * 1000) / 1000,
          e = Math.min(room.e, Tempo.after(spans(), room.t, from + long));
        return { id: uid(), type: 'loop', lane: L.id, t, d: Math.floor((e - t - 0.02) * 100) / 100, ...x };
      }),
    }));
  const meter = piece.motif.meter || '4/4',
    bar = Notation.meter(meter).bar / 24,
    bars = Math.min(8, Math.floor(room.quarters / bar + 0.01));
  if (bars < 2) return [];
  return Motif.phrases({ ...ask, bars, ending: motifOptions.ending }).map(q => {
    const d = Tempo.after(spans(), room.t, bars * bar) - room.t;
    return {
      ...q,
      ev: [fixStaff({ id: uid(), type: 'staff', lane: L.id, t: room.t, d: round1(d), abc: q.abc, meter, bars })],
    };
  });
};

/* An idea at a glance: height is pitch, width is time. For loops, one time through each stretch, with a line between. */
const ideaPicture = q => {
  const notes = [],
    lines = [];
  let t = 0;
  if (q.notes)
    for (const n of q.notes) {
      if (n.m !== null) notes.push([t, n.len, n.m]);
      t += n.len;
    }
  else
    q.list.forEach((e, i) => {
      if (i) lines.push(t);
      e.on.forEach((p, k) => notes.push([t + p, 1, e.notes[k % e.notes.length]]));
      t += e.steps;
    });
  const lo = Math.min(...notes.map(n => n[2])),
    hi = Math.max(...notes.map(n => n[2])),
    x = v => Math.round((v / t) * 2960) / 10 + 2,
    y = m => Math.round((36 - ((m - lo) / Math.max(1, hi - lo)) * 30) * 10) / 10;
  return `<svg class="idea" viewBox="0 0 300 44" preserveAspectRatio="none" aria-hidden="true">${lines.map(v => `<path d="M${x(v)} 0v44" stroke="var(--staff)"/>`).join('')}${notes.map(([a, d, m]) => `<rect x="${x(a)}" y="${y(m)}" width="${Math.max(2, x(a + d) - x(a) - 1.5)}" height="4" rx="1"/>`).join('')}</svg>`;
};

const motifFold = s => {
  const parts = motifParts();
  if (!parts.length) return '';
  const L = parts.find(l => l.id === motifOptions.part) || parts[0],
    pattern = s.style === 'pattern',
    missing = !piece.motif
      ? 'Write a motif first. The app won’t make one up.'
      : s.home === undefined
        ? 'Choose a home note above first.'
        : !s.style
          ? 'Choose a style first.'
          : pattern &&
              !pulseAt(
                roomFor(
                  sectionSpans().find(q => q.s.id === s.id),
                  L.id,
                ).t,
              )
            ? 'A pattern needs a pulse. Set one above first.'
            : '',
    ideas = motifIdeas?.sec === s.id && motifIdeas.part === L.id && !missing ? motifIdeas.list : [];
  return fold(
    's-motif',
    'Build from your motif',
    textField(
      'm-abc',
      'Motif',
      piece.motif?.abc || '',
      'placeholder="D4 F2 _E2" autocapitalize="off" autocorrect="off" spellcheck="false"',
      'A few notes that the whole piece can share, as ABC text: A is an eighth note, A2 a quarter, z a rest, A3 B a dotted rhythm, (3ABc a triplet, ^F sharp, _B flat. Or write it on a staff, then choose <b>Use as the motif</b> in its settings.',
    ) +
      (piece.motif
        ? `<p>Written around ${PITCH_NAMES[piece.motif.home]}. Each section moves it into its own pitches.</p>`
        : '') +
      pickField(
        'm-style',
        'Style of this section',
        s.style || '',
        [
          ['narrative', 'Narrative'],
          ['pattern', 'Pattern'],
        ],
        'Narrative: the motif develops, and the phrase works towards an ending. Pattern: it repeats exactly, and the smallest change is an event. A section has one style, so that they don’t mix by accident.',
      ) +
      choiceField(
        'm-part',
        'Part',
        L.id,
        parts.map(l => [l.id, esc(l.name)]),
      ) +
      pickField(
        'm-change',
        'Change',
        motifOptions.change,
        [
          [0, 'Rare'],
          [1, 'Some'],
          [2, 'Often'],
        ],
        pattern ? 'How often something in the pattern moves.' : 'How freely the motif is altered.',
      ) +
      (s.style === 'narrative'
        ? pickField(
            'm-ending',
            'Ending',
            motifOptions.ending,
            [
              ['arrive', 'Arrive'],
              ['dodge', 'Dodge, then arrive'],
              ['open', 'Leave open'],
            ],
            'Arrive: comes home at the end. Dodge: looks as if it will, turns away, then does. Leave open: stops one step from home, for the next passage to finish.',
          )
        : '') +
      `<div class="acts"><button id="m-go" class="go" ${missing ? 'disabled' : ''}>${ideas.length ? 'Show others' : 'Show ideas'}</button></div>` +
      (missing ? `<p id="m-missing">${missing}</p>` : '') +
      (!missing && pattern && Motif.read(piece.motif).some(n => n.len % 6)
        ? '<p>Loops count in eighths or sixteenths, so your triplets can’t go in one yet. Only Threes is offered.</p>'
        : '') +
      ideas
        .map(
          (q, i) =>
            `<div class="offer"><p><b>${q.name}</b> ${q.about}.</p>${ideaPicture(q)}<div class="acts tight"><button class="sound" data-hear="${i}" aria-label="Hear ${q.name}">Hear it</button><button data-use="${i}" aria-label="Use ${q.name}">Use this</button></div></div>`,
        )
        .join(''),
    { note: piece.motif ? '' : 'None yet' },
  );
};

const setMotif = (abc, home, meter) => {
  const q = { abc: abc.trim(), home, ...(meter && meter !== '4/4' ? { meter } : {}) },
    wrong = Motif.problem(q);
  if (wrong) {
    showMessage(wrong);
    return false;
  }
  motifIdeas = null;
  makeEdit(() => (piece.motif = q));
  return true;
};
const firstPitch = abc => {
  const m = Motif.read({ abc }).find(n => n.m !== null)?.m;
  return m === undefined ? 0 : m % 12;
};
/* The motif from a staff: all of it, or as far as the note that's selected */
const takeMotif = e => {
  const all = parsedStaff(e).n,
    upTo = i => (all[i + 1]?.trip === 2 ? upTo(i + 1) : i + 1), // the whole of a triplet
    N = noteEditor.i >= 0 ? all.slice(0, upTo(noteEditor.i)) : all,
    plain = N.map(({ p, len, trip, tie }) => ({ p, len, ...(trip ? { trip } : {}), ...(tie ? { tie } : {}) })),
    abc = Notation.write(plain, meterOf(e).bar);
  if (setMotif(abc, sectionOf(e).s.home ?? firstPitch(abc), e.meter))
    showMessage('That’s the motif. Build from it in any section’s settings');
};

const bindMotif = id => {
  const Q = () => piece.sections.find(q => q.id === id),
    again = f => {
      motifIdeas = null;
      f();
      refreshPanel();
    };
  $('s-home').onchange = x =>
    again(() =>
      makeEdit(() => {
        if (x.target.value === '') delete Q().home;
        else Q().home = +x.target.value;
      }),
    );
  if (!$('m-abc')) return;
  $('m-abc').onchange = x => {
    const v = x.target.value.trim();
    if (!v)
      again(() =>
        makeEdit(() => {
          delete piece.motif;
        }),
      );
    else {
      setMotif(v, piece.motif?.home ?? Q().home ?? firstPitch(v), piece.motif?.meter);
      refreshPanel();
    }
  };
  $('m-style').addEventListener('change', x => again(() => makeEdit(() => (Q().style = x.target.value))));
  $('m-part').onchange = x => again(() => (motifOptions.part = x.target.value));
  $('m-change').addEventListener('change', x => again(() => (motifOptions.change = +x.target.value)));
  $('m-ending')?.addEventListener('change', x => again(() => (motifOptions.ending = x.target.value)));
  $('m-go').onclick = () => {
    const L = motifParts().find(l => l.id === motifOptions.part) || motifParts()[0],
      list = makeIdeas(Q(), L);
    motifIdeas = { sec: id, part: L.id, list };
    if (!list.length) showMessage('Nothing fits. The part may be full here, or its range too small for the motif');
    refreshPanel();
  };
  for (const b of document.querySelectorAll('#side [data-hear]'))
    b.onclick = () => {
      const ev = motifIdeas.list[+b.dataset.hear].ev;
      startPlaying(ev[0].t, ev);
    };
  for (const b of document.querySelectorAll('#side [data-use]'))
    b.onclick = () => {
      const { ev, name } = motifIdeas.list[+b.dataset.use],
        L = partById(ev[0].lane),
        end = Math.max(...ev.map(e => e.t + e.d));
      if (piece.ev.some(e => e.lane === L.id && e.t < end - 0.01 && e.t + e.d > ev[0].t + 0.01))
        return showMessage('Something is there now. Show others to find the next space');
      if (playing) stopPlaying();
      motifIdeas = null;
      makeEdit(() => piece.ev.push(...ev));
      refreshPanel();
      showMessage(`${name} is in ${L.name}. It’s yours to change`);
    };
};
