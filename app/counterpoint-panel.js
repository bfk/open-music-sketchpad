/* Writing the other parts against a staff, in that staff's settings. counterpoint.js does the work; nothing goes into the score until you choose it. */
const counterOptions = { busy: 1, clash: 1, follow: true, jobs: {}, cads: {} };
let counterIdeas = null; // {id, abc, list}: what was offered last, and for which notes

const blankStaff = e => e.type === 'staff' && !parsedStaff(e).n.some(n => n.p.length);
/* pitched parts with five lines, apart from this one: the ones with nothing written in this stretch, and the ones that have */
const otherParts = e => {
  const over = l => piece.ev.filter(q => q.lane === l.id && q.t < e.t + e.d - 0.01 && q.t + q.d > e.t + 0.01),
    all = piece.lanes.filter(l => l.id !== e.lane && l.kind === 'pitch' && !roughLines({}, l));
  return { free: all.filter(l => over(l).every(blankStaff)), taken: all.filter(l => !over(l).every(blankStaff)), over };
};
/* To start with: the lowest is a bass, the next to your line answers it, one echoes, and any more are left alone */
const jobsFor = (e, free) => {
  const row = id => piece.lanes.findIndex(l => l.id === id),
    low = [...free].sort((a, b) => a.lo - b.lo)[0],
    rest = free
      .filter(l => l !== low || row(l.id) < row(e.lane))
      .sort((a, b) => Math.abs(row(a.id) - row(e.lane)) - Math.abs(row(b.id) - row(e.lane)));
  return Object.fromEntries(
    free.map(l => [
      l.id,
      counterOptions.jobs[l.id] || (rest.includes(l) ? ['counter', 'echo'][rest.indexOf(l)] || 'none' : 'bass'),
    ]),
  );
};
const leadOf = e => Counterpoint.line(Notation.parse(e.abc, meterOf(e).bar));
/* the cadences found, with what you've said about each */
const cadencesOf = (e, s) =>
  Counterpoint.cadences(leadOf(e), meterOf(e), s).map(c => ({
    ...c,
    how: counterOptions.cads[`${e.id} ${c.t} ${c.m}`] || c.how,
  }));

const writeAgainst = e => {
  const { s } = sectionAt(e.t, e.lane),
    { free, taken, over } = otherParts(e),
    jobs = jobsFor(e, free),
    /* whatever is written already is listened to, wherever it starts */
    others = taken
      .map(l => ({
        id: l.id,
        v: over(l)
          .filter(q => q.type === 'staff' && !roughLines(q))
          .flatMap(q => {
            const from = q.t < e.t ? -Tempo.quarters(spans(), q.t, e.t) : Tempo.quarters(spans(), e.t, q.t);
            return Counterpoint.line(Notation.parse(q.abc, meterOf(q).bar), Math.round(from * 24));
          }),
      }))
      .filter(q => q.v.length);
  return Counterpoint.write({
    lead: leadOf(e),
    leadId: e.lane,
    others,
    order: piece.lanes.map(l => l.id),
    parts: free.map(l => ({ id: l.id, lo: l.lo, hi: l.hi, job: jobs[l.id] })),
    mt: meterOf(e),
    pcs: s.pcs,
    home: s.home,
    cads: cadencesOf(e, s),
    busy: counterOptions.busy,
    clash: counterOptions.clash,
    follow: counterOptions.follow,
  }).map(q => ({
    parts: [...q.parts].sort((a, b) => visibleIndex(a.id) - visibleIndex(b.id)),
    ev: q.parts.map(p =>
      fixStaff({
        id: uid(),
        type: 'staff',
        lane: p.id,
        t: e.t,
        d: e.d,
        meter: e.meter,
        bars: e.bars,
        abc: Notation.write(Counterpoint.notes(p.v, s.pcs, leadOf(e)), meterOf(e).bar),
      }),
    ),
  }));
};

/* All the lines at a glance: yours dark, the others in the section's color */
const linesPicture = (lead, parts) => {
  const all = [lead, ...parts.map(p => p.v)],
    ms = all.flatMap(v => Counterpoint.sung(v).map(n => n.m)),
    lo = Math.min(...ms),
    hi = Math.max(...ms),
    end = Math.max(...lead.map(n => n.t + n.len)),
    x = t => round1((t / end) * 296 + 2),
    y = m => round1(82 - ((m - lo) / Math.max(1, hi - lo)) * 76);
  return `<svg class="idea lines" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">${all
    .map(
      (v, i) =>
        `<g ${i ? 'class="other"' : ''}>${Counterpoint.sung(v)
          .map(
            n =>
              `<rect x="${x(n.t)}" y="${y(n.m)}" width="${Math.max(2, round1(x(n.t + n.len) - x(n.t) - 1.5))}" height="4" rx="1"/>`,
          )
          .join('')}</g>`,
    )
    .join('')}</svg>`;
};
/* what a version does, one part at a time */
const tellPart = (p, e, lead) => {
  const c = Counterpoint.compare(p.v, lead),
    M = meterOf(e),
    late =
      p.note &&
      (p.note.late % M.bar
        ? `${p.note.late / (96 / M.d)} beats`
        : p.note.late === M.bar
          ? 'a measure'
          : `${p.note.late / M.bar} measures`);
  const bars = Math.ceil((lead.at(-1).t + lead.at(-1).len) / M.bar),
    what = p.note?.instead
      ? 'couldn’t echo this line, so it’s a counterline'
      : late
        ? `echo, ${late} later, following ${p.note.follows} of your ${bars} measures`
        : Counterpoint.JOBS.find(j => j[0] === p.job)[1].toLowerCase();
  return `<li><b>${esc(partById(p.id).name)}</b> ${what}. ${c.together} of its ${c.notes} notes start with yours.</li>`;
};

/* the likeliest chord, and any other with a fair claim */
const tellReadings = ({ readings }, pcs, lead) =>
  readings
    .filter((q, i) => !i || (q.w > readings[0].w * 0.45 && q.root !== readings[0].root))
    .slice(0, 2)
    .map(q => {
      const [z] = Counterpoint.notes([{ m: 60 + q.root, len: 24 }], pcs, lead)[0].p; // spelled as the line spells it
      return `${'CDEFGAB'[((z.st % 7) + 7) % 7]}${{ 1: '♯', '-1': '♭' }[z.ac] || ''} ${q.kind}`;
    })
    .join(' or ');

const counterFold = e => {
  const { s } = sectionAt(e.t, e.lane),
    { free, taken } = otherParts(e),
    lead = leadOf(e),
    jobs = jobsFor(e, free),
    has = lead.some(n => n.m !== null),
    missing = !has
      ? 'Write a line first.'
      : !free.length
        ? 'No other pitched part is empty here. Delete a staff to have that part written again.'
        : isFree(e)
          ? 'These parts need a pulse to line up. Set one in the section first.'
          : s.home === undefined
            ? 'Choose a home note first.'
            : free.every(l => jobs[l.id] === 'none')
              ? 'Give at least one part a job.'
              : '',
    cads = has && free.length && s.home !== undefined ? cadencesOf(e, s) : [],
    away = has && free.length && s.home !== undefined ? Counterpoint.excursions(lead, s.pcs, meterOf(e)) : [],
    list = counterIdeas?.id === e.id && counterIdeas.abc === e.abc && !missing ? counterIdeas.list : [];
  return fold(
    'i-parts',
    'Write the other parts',
    (s.home === undefined
      ? choiceField(
          'c-home',
          'Home note',
          '',
          [['', 'None'], ...[...s.pcs].sort((a, b) => a - b).map(k => [k, PITCH_NAMES[k]])],
          'The note this section settles on. It’s kept with the section.',
        )
      : '') +
      (free.length
        ? `<div class="two">${free
            .map(
              l =>
                `<div>${choiceField(
                  'c-job-' + l.id,
                  esc(l.name),
                  jobs[l.id],
                  Counterpoint.JOBS.map(j => j.slice(0, 2)),
                )}</div>`,
            )
            .join('')}</div>` +
          `<p class="tip"><b>Counterline</b> moves when yours holds. <b>Bass</b> is slow and goes home at the cadences. <b>Echo</b> follows your line, coming in later. <b>Together</b> shares your rhythm.</p>`
        : '') +
      (taken.length && free.length
        ? `<p class="tip">They’ll listen to ${esc(taken.map(l => l.name).join(' and '))} too, where there are notes on a staff.</p>`
        : '') +
      (cads.length
        ? labelled(
            '',
            'Cadences',
            'Places where your line seems to come to rest. <b>Resolve</b> settles the harmony on home. <b>Open</b> keeps away from it. <b>Pass by</b> takes no notice.',
          ) +
          cads
            .map((c, i) => {
              const M = meterOf(e).bar;
              return `<div class="cad"><span>Measure ${Math.floor(c.t / M) + 1}, ${noteName(c.m)}</span><div class="pcs" data-cad="${i}">${[
                ['resolve', 'Resolve'],
                ['open', 'Open'],
                ['pass', 'Pass by'],
              ]
                .map(
                  ([k, n]) =>
                    `<button data-how="${k}" aria-pressed="${c.how === k}" aria-label="${n}, measure ${Math.floor(c.t / M) + 1}">${n}</button>`,
                )
                .join('')}</div></div>`;
            })
            .join('')
        : '') +
      (free.length
        ? pickField('c-busy', 'Movement', counterOptions.busy, [
            [0, 'Still'],
            [1, 'Some'],
            [2, 'Busy'],
          ]) +
          pickField(
            'c-clash',
            'Clashes',
            counterOptions.clash,
            [
              [0, 'Few'],
              [1, 'Some'],
              [2, 'Many'],
            ],
            'How freely the parts may rub against each other. Clashes are mostly reached and left by step, whichever you choose.',
          ) +
          (away.length
            ? pickField(
                'c-follow',
                'Where your line leaves the mode',
                counterOptions.follow ? 'follow' : 'stay',
                [
                  ['follow', 'Go with it'],
                  ['stay', 'Stay in the mode'],
                ],
                '<b>Go with it</b> lets the parts use your altered notes in those measures, and the bass commits only as far as your line does. If your line could be two chords, it keeps to notes they share, holds, or rests. <b>Stay in the mode</b> keeps them to the section’s pitches.',
              ) +
              `<p class="tip">${away.map(x => `Measure ${x.t / meterOf(e).bar + 1}${x.readings.length ? `: ${tellReadings(x, s.pcs, lead)}` : ''}`).join('. ')}.</p>`
            : '')
        : '') +
      (free.length
        ? `<div class="acts"><button id="c-go" class="go" ${missing ? 'disabled' : ''}>${list.length ? 'Show others' : 'Show versions'}</button></div>`
        : '') +
      (missing ? `<p id="c-missing">${missing}</p>` : '') +
      list
        .map(
          (q, i) =>
            `<div class="offer"><p><b>Version ${i + 1}</b></p>${linesPicture(lead, q.parts)}<ul>${q.parts.map(p => tellPart(p, e, lead)).join('')}${free
              .filter(l => jobs[l.id] !== 'none' && !q.parts.some(p => p.id === l.id))
              .map(l => `<li><b>${esc(l.name)}</b> is missing. Nothing in its range fits.</li>`)
              .join(
                '',
              )}</ul><div class="acts tight"><button class="sound" data-c-hear="${i}" aria-label="Hear version ${i + 1}">Hear it</button><button data-c-use="${i}" aria-label="Use version ${i + 1}">Use this</button></div></div>`,
        )
        .join('') +
      `<div class="acts"><button id="i-match" ${free.length ? '' : 'disabled'}>Just add empty staves</button></div>`,
  );
};

const bindCounter = E => {
  if (!$('i-parts')) return;
  const again = f => {
    f();
    counterIdeas = null;
    refreshPanel();
  };
  if ($('c-home'))
    $('c-home').onchange = x =>
      x.target.value !== '' && again(() => makeEdit(() => (sectionAt(E().t, E().lane).s.home = +x.target.value)));
  for (const l of otherParts(E()).free)
    $('c-job-' + l.id).onchange = x => again(() => (counterOptions.jobs[l.id] = x.target.value));
  for (const b of document.querySelectorAll('#side [data-how]'))
    b.onclick = () => {
      const e = E(),
        c = cadencesOf(e, sectionAt(e.t, e.lane).s)[+b.parentElement.dataset.cad];
      again(() => (counterOptions.cads[`${e.id} ${c.t} ${c.m}`] = b.dataset.how));
    };
  if (!$('c-go')) return;
  $('c-busy').addEventListener('change', x => again(() => (counterOptions.busy = +x.target.value)));
  $('c-follow')?.addEventListener('change', x => again(() => (counterOptions.follow = x.target.value === 'follow')));
  $('c-clash').addEventListener('change', x => again(() => (counterOptions.clash = +x.target.value)));
  $('c-go').onclick = () => {
    const e = E(),
      list = writeAgainst(e);
    counterIdeas = { id: e.id, abc: e.abc, list };
    if (!list.length) showMessage('Nothing fits. The parts may be too narrow for these jobs');
    refreshPanel();
  };
  for (const b of document.querySelectorAll('#side [data-c-hear]'))
    b.onclick = () => {
      const e = E(),
        { taken, over } = otherParts(e);
      startPlaying(e.t, [
        e,
        ...taken.flatMap(l => over(l).filter(q => q.type === 'staff' && q.t >= e.t - 0.01)),
        ...counterIdeas.list[+b.dataset.cHear].ev,
      ]);
    };
  for (const b of document.querySelectorAll('#side [data-c-use]'))
    b.onclick = () => {
      const { ev } = counterIdeas.list[+b.dataset.cUse],
        { free, over } = otherParts(E());
      if (ev.some(q => !free.some(l => l.id === q.lane)))
        return showMessage('Something is there now. Show others first');
      const gone = new Set(ev.flatMap(q => over(partById(q.lane)).map(z => z.id))); // staves with nothing on them
      if (playing) stopPlaying();
      counterIdeas = null;
      makeEdit(() => (piece.ev = [...piece.ev.filter(q => !gone.has(q.id)), ...ev]));
      refreshPanel();
      showMessage(
        `${ev.length > 1 ? ev.length + ' parts' : 'One part'} written. To try one again, delete its staff and come back here`,
      );
    };
};
