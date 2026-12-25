/* The pages in a player's part that write out every loop, line by line. */
/* The short label beside a loop in the score */
const loopTitle = (e, stages) =>
  ({ build: 'Fill in', thin: 'Empty', arch: 'Fill in, then empty' })[e.unfold] +
  ({ free: ', in your own time', cue: ', on signals' }[e.next] || ` ×${stages.times}`);
/* What to count under each step: 1 2 3 for eighths, 1 e & a for sixteenths. It starts again in each measure. */
const countAt = (e, s) => {
  const n = e.measure ? s % e.measure : s;
  return e.unit === 16 ? (n % 4 ? ' e&a'[n % 4] : n / 4 + 1) : n + 1;
};
/* One loop as rows of notation. A long loop takes several staves to a row. Returns the height of a row, and how to draw each one. */
const loopRows = (e, L, width, g = 9, C = PRINT) => {
  const z = steadyLoop(e).z,
    stages = Phase.lines(z),
    all = [...e.on].sort((a, b) => a - b),
    rows = stages ? stages.on : [all],
    base = L.clef && clefFor(L, e.notes),
    perStaff = e.steps <= 20 ? e.steps : e.measure ? e.measure * Math.max(1, Math.floor(20 / e.measure)) : 16,
    staves = Math.ceil(e.steps / perStaff),
    left = 34,
    x0 = left + (L.clef ? 6.8 : 3.8) * g,
    cw = Math.min(46, (width - x0 - 128) / perStaff),
    steps = L.clef ? e.notes.flat().map(m => stepOf(m) - BOTTOM_LINE[base]) : [4],
    above = Math.max(4 * g, (Math.max(...steps) * g) / 2) + 3.4 * g,
    below = Math.max(0, (-Math.min(...steps) * g) / 2) + 1.6 * g,
    counted = staves > 1 ? 30 : 0,
    one = above + below + counted,
    words = i =>
      !stages || e.next
        ? ''
        : i < rows.length - 1
          ? Phase.often(stages.times)
          : stages.middle
            ? Phase.often(stages.middle)
            : 'to the end',
    counts = (y, from = 0) =>
      Array.from({ length: Math.min(perStaff, e.steps - from) }, (_, i) =>
        textAt(x0 + i * cw, y, countAt(e, from + i), 'font-size="15" text-anchor="middle" fill="#645e66"'),
      ).join('');
  const staff = (y, shown, was, q, label) => {
    const from = q * perStaff,
      to = Math.min(e.steps, from + perStaff),
      right = x0 + (to - from) * cw - cw / 2 + 1.4 * g,
      bot = y + counted + above,
      lines = L.clef
        ? [0, 1, 2, 3, 4].map(q => bot - q * g)
        : LINE_PITCHES[linesOf(L)].map(m => bot - 2 * g + ((linesOf(L) - 1) / 2 - lineOfPitch(m, linesOf(L))) * 2 * g),
      a = Math.min(...lines, bot - 3 * g),
      b = Math.max(...lines, bot - g),
      dots = x =>
        [-1, 1]
          .map(q => `<circle cx="${round1(x)}" cy="${round1((a + b) / 2 + (q * g) / 2)}" r="2.2" fill="${C.ink}"/>`)
          .join(''),
      first = !q,
      last = to === e.steps,
      bars = [];
    if (e.measure) for (let s = from + e.measure; s < to; s += e.measure) bars.push(x0 + (s - from - 0.5) * cw);
    return (
      (counted ? counts(y + 24, from) : '') +
      (first && rows.length > 1 ? textAt(0, bot - 1.2 * g, label.n, 'font-size="24" font-weight="700"') : '') +
      lines.map(q => `<path d="M${left} ${round1(q)}H${round1(right)}" stroke="${C.staff}"/>`).join('') +
      (first || last
        ? `<path d="${first ? `M${left} ${round1(a)}V${round1(b)}` : ''}${last ? `M${round1(right)} ${round1(a)}V${round1(b)}` : ''}" stroke="${C.ink}" stroke-width="3"/>`
        : '') +
      [...bars, ...(last ? [] : [right])]
        .map(x => `<path d="M${round1(x)} ${round1(a)}V${round1(b)}" stroke="${C.ink}"/>`)
        .join('') +
      (first ? dots(left + 7) : '') +
      (last ? dots(right - 7) : '') +
      (L.clef ? symbolAt(base, left + 14, bot, g / 250, C.ink) : '') +
      rhythmNotes(e, L, {
        x0,
        bot,
        g,
        cw,
        base,
        top: y + counted + 2,
        high: bot - 5.5 * g,
        C,
        k: C.ink,
        rest: C.ink,
        shown,
        ringed: shown.filter(s => !was.includes(s)),
        from,
        to,
      }) +
      (last && label.words ? textAt(right + 14, (a + b) / 2 + 6, label.words, 'font-size="19" font-weight="700"') : '')
    );
  };
  return {
    counts: y => (counted ? '' : counts(y)),
    height: one * staves,
    rows: rows.map((shown, i) => y => {
      const was = stages && i ? rows[i - 1] : shown;
      return Array.from({ length: staves }, (_, q) =>
        staff(y + q * one, shown, was, q, { n: i + 1, words: words(i) }),
      ).join('');
    }),
  };
};
/* view gives the clef and transposition a lane is read in, or null */
const loopPages = view => {
  const TOP = 130,
    END = PAGE_HEIGHT - 70,
    WIDE = 810,
    pages = [];
  let page = '',
    column = 0,
    y = TOP;
  const x = () => PAGE_MARGIN + column * (WIDE + 60),
    put = s => (page += `<g transform="translate(${x()} 0)">${s}</g>`),
    next = () => {
      if (column) {
        pages.push(page);
        page = '';
      }
      column = 1 - column;
      y = TOP;
    };
  const loops = piece.ev.filter(e => e.type === 'loop').sort((a, b) => a.t - b.t);
  for (const e of loops) {
    const L = partById(e.lane),
      before = reading;
    reading = view(L);
    try {
      const q = loopRows(e, L, WIDE),
        text = Phase.words(steadyLoop(e).z).flatMap(w => wrapWords(w, 78)),
        pulse = pulseAt(e.t),
        title = `${clockTime(e.t)}${piece.lanes.length > 1 ? ' ' + L.name : ''}: ${Phase.count(e, e.steps)}${pulse ? `, ${pulse} quarter notes a minute` : ''}`,
        head = 30 + text.length * 25 + 26;
      if (y > TOP && y + head + (TOP + head + q.height * q.rows.length > END ? 2 : q.rows.length) * q.height > END)
        next();
      put(textAt(0, y, title, 'font-size="24" font-weight="700"'));
      text.forEach((w, i) => put(textAt(0, y + 30 + i * 25, w, 'font-size="19"')));
      y += head;
      put(q.counts(y));
      y += 4;
      q.rows.forEach((draw, i) => {
        if (y + q.height > END) {
          next();
          put(textAt(0, y, `${clockTime(e.t)}, continued`, 'font-size="24" font-weight="700"') + q.counts(y + 30));
          y += 34;
        }
        put(draw(y));
        y += q.height;
      });
      y += 48;
    } finally {
      reading = before;
    }
  }
  if (page) pages.push(page);
  return pages.map(
    (q, i) =>
      `<rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#fff"/>` +
      textAt(PAGE_MARGIN, 76, 'Your loops' + (i ? ', continued' : ''), 'font-size="36" font-weight="700"') +
      q,
  );
};
/* The same rows, for the side panel */
const loopPreview = e => {
  const q = loopRows(e, partById(e.lane), 560),
    H = 24 + q.rows.length * q.height;
  return `<svg class="loop-rows" viewBox="0 0 560 ${round1(H)}" role="img" aria-label="The loop as players see it">${q.counts(18)}${q.rows.map((f, i) => f(20 + i * q.height)).join('')}</svg>`;
};
