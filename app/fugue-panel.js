/* Starting a fugue from the notes on a staff, in that staff's settings. fugue.js does the work. The plan comes first and is yours to change;
   nothing goes into the score until you choose a version. */
const fugueOptions = { busy: 1, clash: 1, link: 2, key: '', plan: [], at: '' }; // link: measures in each, at: the part whose entry is being changed
let fugueIdeas = null; // {key, list}
const LONGEST_SUBJECT = 8; // measures

const fugueKey = (e, s) => [e.id, e.abc, e.meter, s.pcs, s.home].join('|');
const secondsFor = (e, ticks) => Tempo.after(spans(), e.t, ticks / 24) - e.t;
const fugueParts = e => piece.lanes.filter(l => l.kind === 'pitch' && !roughLines({}, l));
/* whether a part has nothing in it from the start of the staff for so many measures. Yours may have the subject. */
const clearFor = (e, l, bars) => {
  const end = e.t + secondsFor(e, bars * meterOf(e).bar);
  return !piece.ev.some(
    q => q.lane === l.id && q.id !== e.id && q.t < end - 0.01 && q.t + q.d > e.t + 0.01 && !blankStaff(q),
  );
};
const fugueSetting = e => {
  const { s } = sectionAt(e.t, e.lane);
  return { line: leadOf(e), mt: meterOf(e), pcs: s.pcs, home: s.home };
};
/* The plan as it stands, or a new one if the subject has changed */
const fuguePlan = (e, sub) => {
  const o = fugueSetting(e),
    { s } = sectionAt(e.t, e.lane),
    key = fugueKey(e, s),
    parts = fugueParts(e);
  if (fugueOptions.key !== key) {
    const ids = parts.filter(l => l.id === e.lane || clearFor(e, l, sub.every * 2)).map(l => l.id);
    // the longest links there's room for
    const room = Tempo.quarters(spans(), e.t, sectionAt(e.t, e.lane).e) * 24 + 1;
    for (const link of [2, 1, 0]) {
      Object.assign(fugueOptions, { key, at: '', link, plan: Fugue.plan(sub, { ...o, own: e.lane, ids, link }) });
      if (fugueBars(e, sub, fugueOptions.plan) * o.mt.bar <= room) break;
    }
  }
  fugueOptions.plan = fugueOptions.plan.filter(q => parts.some(l => l.id === q.id)).sort((a, b) => a.bar - b.bar);
  return fugueOptions.plan;
};
const fugueBars = (e, sub, plan) => Fugue.shape(sub, plan, fugueOptions.link, meterOf(e)).bars;

const entryName = q => {
  const level = PITCH_NAMES[q.level];
  return `${q.bar ? 'on ' : 'subject, on '}${level}`;
};
/* one row for each part, one block for each entry, as wide as it's long */
const planPicture = (e, sub, plan, bars) => {
  const bar = meterOf(e).bar,
    pc = x => round1((100 * x) / bars);
  return `<div class="plan" role="group" aria-label="Plan">${fugueParts(e)
    .map(l => {
      const q = plan.find(q => q.id === l.id);
      return `<div><span>${esc(l.name)}</span><div class="track">${
        q
          ? `<button data-entry="${l.id}" class="${q.bar ? '' : 'own'}" aria-pressed="${fugueOptions.at === l.id}" style="left:${pc(q.bar)}%;width:${pc(sub.end / bar)}%" aria-label="${esc(l.name)} ${entryName(q)}, from measure ${q.bar + 1}">${PITCH_NAMES[q.level]}</button>`
          : clearFor(e, l, bars)
            ? `<button data-enter="${l.id}" class="add" aria-label="Bring in ${esc(l.name)}">Bring in</button>`
            : '<small>Has notes already</small>'
      }</div></div>`;
    })
    .join('')}</div>`;
};
/* the settings for the block that's been tapped */
const entryFields = (e, sub, plan) => {
  const q = plan.find(q => q.id === fugueOptions.at);
  if (!q) return plan.length > 1 ? '<p class="tip">Tap a block to change when it comes in, and on what.</p>' : '';
  const { pcs, home, line, mt } = fugueSetting(e),
    taken = plan.filter(x => x !== q).map(x => x.bar),
    until = Math.max(...plan.map(x => x.bar)) + sub.every,
    name = esc(partById(q.id).name),
    same = way =>
      JSON.stringify(Fugue.moved(sub.v, q.level, way, { pcs, home, mt }).map(n => n.m)) ===
      JSON.stringify(Fugue.moved(sub.v, q.level, 'exact', { pcs, home, mt }).map(n => n.m)),
    ways = [
      ['mode', 'Stay in the mode'],
      ['key', 'Move the mode'],
      ['exact', 'Exact'],
    ].filter(([k]) => k !== 'exact' || !same('key') || q.how === 'exact');
  return (
    `<div class="entry"><p><b>${name}</b></p>` +
    (!q.bar
      ? ''
      : `<div class="two"><div>${choiceField(
          'f-bar',
          'Comes in at measure',
          q.bar,
          Array.from({ length: until }, (_, i) => i + 1)
            .filter(b => !taken.includes(b))
            .map(b => [b, b + 1 + (plan.some(x => x !== q && Math.abs(x.bar - b) < sub.every) ? ', overlapping' : '')]),
        )}</div><div>${choiceField(
          'f-level',
          'Home becomes',
          q.level,
          [...pcs]
            .sort((a, b) => mod12(a - home) - mod12(b - home))
            .map(p => [p, PITCH_NAMES[p] + (p === home ? ' (home)' : '')]),
        )}</div></div>`) +
    (q.level === home
      ? ''
      : pickField(
          'f-how',
          'How it gets there',
          q.how,
          ways,
          '<b>Stay in the mode</b> bends the subject to fit the section’s pitches. <b>Move the mode</b> takes the whole mode along, so the music changes key for that entry. On the fifth, both let a fifth near the start be answered by home, as fugues usually do. <b>Exact</b> makes no exceptions.',
        )) +
    switchField(
      'f-rest',
      'Rest when it has nothing given',
      q.rest,
      'It plays its entry, the countersubject and the links, and is silent in between.',
    ) +
    (q.bar ? `<div class="acts tight"><button id="f-out">Leave ${name} out</button></div>` : '') +
    '</div>'
  );
};
const mod12 = x => ((x % 12) + 12) % 12;

const tellOverlaps = (sub, o) => {
  const all = Fugue.overlaps(sub, o);
  if (!all.length) return '';
  const where = t => `measure ${Math.floor(t / o.mt.bar) + 1}`,
    say = q =>
      `<li>${q.bar} measure${q.bar > 1 ? 's' : ''} later on ${PITCH_NAMES[q.level]}: ${q.at.length ? `${q.at.length} rub${q.at.length > 1 ? 's' : ''} on ${q.all} beats, first in ${where(q.at[0])}` : `no rubs on ${q.all} beats`}</li>`;
  return fold(
    'f-over',
    'Where it overlaps itself',
    `<p class="hint">If another part came in before the subject finished. A rub isn’t a fault: it may be what you want.</p><ul>${all.map(say).join('')}</ul>`,
  );
};
/* what a version does, in a few lines */
const tellFugue = (q, e) => {
  const { counter: c } = q,
    first = [...fugueOptions.plan].sort((a, b) => a.bar - b.bar)[0],
    out = q.voices.filter(v => v.out);
  return (
    (c
      ? `<li><b>${esc(partById(first.id).name)}</b> has the countersubject first. ${c.turned ? `Turned over, it rubs in ${c.turned} place${c.turned > 1 ? 's' : ''}` : 'It works above and below'}${c.of ? (c.moved ? `. ${c.moved} of ${c.of} notes were changed to fit later` : ', and comes back unchanged') : ''}.</li>`
      : '<li>No countersubject: the second entry leaves no room for one.</li>') +
    out
      .map(
        v =>
          `<li><b>${esc(partById(v.id).name)}</b> goes ${v.out} semitone${v.out > 1 ? 's' : ''} outside its range.</li>`,
      )
      .join('')
  );
};
/* blocks behind the notes show whose turn it is */
const fuguePicture = (q, bar) => {
  const ms = q.voices.flatMap(v => Counterpoint.sung(v.v).map(n => n.m)),
    lo = Math.min(...ms),
    hi = Math.max(...ms),
    end = q.bars * bar,
    x = t => round1((t / end) * 296 + 2),
    y = m => round1(112 - ((m - lo) / Math.max(1, hi - lo)) * 106);
  return `<svg class="idea fugue" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">${q.voices
    .map(v =>
      Counterpoint.sung(v.v)
        .map(n => {
          const b = v.blocks.findLast(b => n.t >= b.from);
          return `<rect class="${b?.kind || ''}" x="${x(n.t)}" y="${y(n.m)}" width="${Math.max(2, round1(x(n.t + n.len) - x(n.t) - 1.5))}" height="4" rx="1"/>`;
        })
        .join(''),
    )
    .join('')}</svg>`;
};

const fugueFold = e => {
  const { s } = sectionAt(e.t, e.lane),
    o = fugueSetting(e),
    sub = Fugue.subject(o.line, o.mt),
    long = sub && sub.end > LONGEST_SUBJECT * o.mt.bar;
  let missing = !sub ? 'Write a subject first: a few measures that you’d know again.' : '';
  if (!missing && isFree(e)) missing = 'A fugue needs a pulse to line up. Set one in the section first.';
  if (!missing && s.home === undefined) missing = 'Choose a home note first, in Write the other parts.';
  if (!missing && long) missing = `This is too long for a subject. Use a staff with up to ${LONGEST_SUBJECT} measures.`;
  if (missing) return fold('i-fugue', 'Start a fugue', `<p id="f-missing">${missing}</p>`);
  const plan = fuguePlan(e, sub),
    bars = fugueBars(e, sub, plan),
    o1 = sectionAt(e.t, e.lane),
    room = Tempo.quarters(spans(), e.t, o1.e) * 24,
    full = plan.filter(q => !clearFor(e, partById(q.id), bars));
  if (plan.length < 2) missing = 'Bring in another part.';
  else if (full.length)
    missing = `${esc(full.map(q => partById(q.id).name).join(' and '))} already ${full.length > 1 ? 'have' : 'has'} notes in these ${bars} measures.`;
  else if (bars * o.mt.bar > room + 1)
    missing = `This needs ${bars} measures, and there’s room for ${Math.floor(room / o.mt.bar)} before the section ends.`;
  const list = !missing && fugueIdeas?.key === ideasKey(e, plan) ? fugueIdeas.list : [];
  return fold(
    'i-fugue',
    'Start a fugue',
    `<p class="tip">These notes are the subject. Each part brings it in, in its exact rhythm. ${bars} measures in all.</p>` +
      planPicture(e, sub, plan, bars) +
      entryFields(e, sub, plan) +
      pickField(
        'f-link',
        'Links',
        fugueOptions.link,
        [
          [0, 'None'],
          [1, '1 measure'],
          [2, '2 measures'],
        ],
        'Before the third entry and at the end, the parts pass the end of the subject between them, a beat apart. The last link closes on home. If you leave a gap anywhere else, that’s a link too.',
      ) +
      pickField('f-busy', 'Movement', fugueOptions.busy, [
        [0, 'Still'],
        [1, 'Some'],
        [2, 'Busy'],
      ]) +
      pickField('f-clash', 'Clashes', fugueOptions.clash, [
        [0, 'Few'],
        [1, 'Some'],
        [2, 'Many'],
      ]) +
      tellOverlaps(sub, o) +
      `<div class="acts"><button id="f-go" class="go" ${missing ? 'disabled' : ''}>${list.length ? 'Show others' : 'Show versions'}</button></div>` +
      (missing ? `<p id="f-missing">${missing}</p>` : '') +
      list
        .map(
          (q, i) =>
            `<div class="offer"><p><b>Version ${i + 1}</b></p>${fuguePicture(q, o.mt.bar)}<ul>${tellFugue(q, e)}</ul><div class="acts tight"><button class="sound" data-f-hear="${i}" aria-label="Hear version ${i + 1}">Hear it</button><button data-f-use="${i}" aria-label="Use version ${i + 1}">Use this</button></div></div>`,
        )
        .join('') +
      (list.length
        ? '<p class="tip fuguekey"><i class="subject"></i> subject, answers and links <i class="counter"></i> countersubject <i class="free"></i> free</p>'
        : ''),
  );
};
const ideasKey = (e, plan) =>
  JSON.stringify([fugueOptions.key, plan, fugueOptions.busy, fugueOptions.clash, fugueOptions.link]);

/* A version as staves. The first keeps your own notes, marks and all, and goes on from there. */
const fugueStaves = (e, q) => {
  const o = fugueSetting(e),
    M = o.mt,
    sub = Fugue.subject(o.line, M);
  return q.voices.map(v => {
    const own = v.id === e.lane;
    let written = Counterpoint.notes(v.v, o.pcs, [...o.line, ...q.voices.flatMap(z => z.v)]);
    if (own) {
      const mine = [];
      let t = 0;
      for (const n of Notation.parse(e.abc, M.bar)) {
        if (t >= sub.end - 0.01) break;
        mine.push(n);
        t += n.len;
      }
      written = [
        ...mine,
        ...Counterpoint.notes(
          v.v.filter(n => n.t >= sub.end),
          o.pcs,
          [...o.line, ...q.voices.flatMap(z => z.v)],
        ),
      ];
    }
    return fixStaff({
      ...(own ? e : { type: 'staff', t: e.t, d: e.d, meter: e.meter }),
      id: own ? e.id : uid(),
      lane: v.id,
      bars: q.bars,
      abc: Notation.write(written, M.bar),
    });
  });
};

const bindFugue = E => {
  if (!$('f-go')) return;
  const again = f => {
      f();
      fugueIdeas = null;
      refreshPanel();
    },
    entry = () => fugueOptions.plan.find(q => q.id === fugueOptions.at),
    change = (id, f) => $(id)?.addEventListener('change', x => again(() => f(x.target.value)));
  for (const b of document.querySelectorAll('#side [data-entry]'))
    b.onclick = () => {
      fugueOptions.at = fugueOptions.at === b.dataset.entry ? '' : b.dataset.entry;
      refreshPanel();
    };
  for (const b of document.querySelectorAll('#side [data-enter]'))
    b.onclick = () =>
      again(() => {
        const o = fugueSetting(E()),
          sub = Fugue.subject(o.line, o.mt),
          { plan } = fugueOptions,
          last = plan.at(-1),
          away = Fugue.awayFrom(o.pcs, o.home);
        plan.push({
          id: b.dataset.enter,
          bar: last.bar + sub.every,
          level: last.level === o.home ? away : o.home,
          how: 'mode',
        });
        fugueOptions.at = b.dataset.enter;
      });
  change('f-bar', v => (entry().bar = +v));
  change('f-level', v => (entry().level = +v));
  change('f-how', v => (entry().how = v));
  change('f-link', v => {
    // the entries from the third on move with it, but never onto the one before
    const d = +v - fugueOptions.link,
      q = fugueOptions.plan;
    fugueOptions.link = +v;
    const by = q.length > 2 ? Math.max(d, q[1].bar + 1 - q[2].bar) : 0;
    for (const x of q.slice(2)) x.bar += by;
  });
  $('f-rest')?.addEventListener('change', x => again(() => (entry().rest = x.target.checked)));
  change('f-busy', v => (fugueOptions.busy = +v));
  change('f-clash', v => (fugueOptions.clash = +v));
  if ($('f-out'))
    $('f-out').onclick = () => again(() => (fugueOptions.plan = fugueOptions.plan.filter(q => q !== entry())));
  $('f-go').onclick = () => {
    const e = E(),
      list = Fugue.write({
        ...fugueSetting(e),
        parts: fugueParts(e).map(({ id, lo, hi }) => ({ id, lo, hi })),
        plan: fugueOptions.plan,
        busy: fugueOptions.busy,
        clash: fugueOptions.clash,
        tail: fugueOptions.link,
      });
    fugueIdeas = { key: ideasKey(e, fugueOptions.plan), list };
    if (!list.length) showMessage('Nothing fits. Try other entries');
    refreshPanel();
  };
  for (const b of document.querySelectorAll('#side [data-f-hear]'))
    b.onclick = () => startPlaying(E().t, fugueStaves(E(), fugueIdeas.list[+b.dataset.fHear]));
  for (const b of document.querySelectorAll('#side [data-f-use]'))
    b.onclick = () => {
      const e = E(),
        q = fugueIdeas.list[+b.dataset.fUse],
        ev = fugueStaves(e, q),
        end = e.t + secondsFor(e, q.bars * meterOf(e).bar),
        gone = new Set([
          e.id,
          ...piece.ev
            .filter(z => ev.some(n => n.lane === z.lane) && z.t < end - 0.01 && z.t + z.d > e.t + 0.01 && blankStaff(z))
            .map(z => z.id),
        ]);
      if (playing) stopPlaying();
      fugueIdeas = null;
      makeEdit(() => (piece.ev = [...piece.ev.filter(z => !gone.has(z.id)), ...ev]));
      refreshPanel();
      showMessage(`${ev.length} parts written, ${q.bars} measures. Undo brings your subject back`);
    };
};
