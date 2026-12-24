/* The pages in a player's part that write out every loop, line by line. */
/* The short label beside a loop in the score */
const loopTitle = (e, stages) =>
  ({ build: 'Fill in', thin: 'Empty', arch: 'Fill in, then empty' })[e.unfold] +
  ({ free: ', in your own time', cue: ', on signals' }[e.next] || ` ×${stages.times}`);
/* One loop as rows of notation. Returns the height of each row, and how to draw it at a height on the page. */
const loopRows = (e, L, width, g = 9, C = PRINT) => {
  const z = steadyLoop(e).z,
    stages = Phase.lines(z),
    all = [...e.on].sort((a, b) => a - b),
    rows = stages ? stages.on : [all],
    base = L.clef && clefFor(L, e.notes),
    left = 34,
    x0 = left + (L.clef ? 6.8 : 3.8) * g,
    cw = Math.min(46, (width - x0 - 128) / e.steps),
    right = x0 + e.steps * cw - cw / 2 + 1.4 * g,
    steps = L.clef ? e.notes.flat().map(m => stepOf(m) - BOTTOM_LINE[base]) : [4],
    above = Math.max(4 * g, (Math.max(...steps) * g) / 2) + 3.4 * g,
    below = Math.max(0, (-Math.min(...steps) * g) / 2) + 1.6 * g,
    words = i =>
      !stages || e.next
        ? ''
        : i < rows.length - 1
          ? Phase.often(stages.times)
          : stages.middle
            ? Phase.often(stages.middle)
            : 'to the end';
  return {
    counts: y =>
      Array.from({ length: e.steps }, (_, i) =>
        textAt(x0 + i * cw, y, i + 1, 'font-size="15" text-anchor="middle" fill="#645e66"'),
      ).join(''),
    height: above + below,
    rows: rows.map((shown, i) => y => {
      const bot = y + above,
        lines = L.clef
          ? [0, 1, 2, 3, 4].map(q => bot - q * g)
          : LINE_PITCHES[linesOf(L)].map(
              m => bot - 2 * g + ((linesOf(L) - 1) / 2 - lineOfPitch(m, linesOf(L))) * 2 * g,
            ),
        a = Math.min(...lines, bot - 3 * g),
        b = Math.max(...lines, bot - g),
        dots = x =>
          [-1, 1]
            .map(q => `<circle cx="${round1(x)}" cy="${round1((a + b) / 2 + (q * g) / 2)}" r="2.2" fill="${C.ink}"/>`)
            .join(''),
        was = stages && i ? rows[i - 1] : shown;
      return (
        (rows.length > 1 ? textAt(0, bot - 1.2 * g, i + 1, 'font-size="24" font-weight="700"') : '') +
        lines.map(q => `<path d="M${left} ${round1(q)}H${round1(right)}" stroke="${C.staff}"/>`).join('') +
        `<path d="M${left} ${round1(a)}V${round1(b)}M${round1(right)} ${round1(a)}V${round1(b)}" stroke="${C.ink}" stroke-width="3"/>` +
        dots(left + 7) +
        dots(right - 7) +
        (L.clef ? symbolAt(base, left + 14, bot, g / 250, C.ink) : '') +
        rhythmNotes(e, L, {
          x0,
          bot,
          g,
          cw,
          base,
          top: y + 2,
          high: bot - 5.5 * g,
          C,
          k: C.ink,
          rest: C.ink,
          shown,
          ringed: shown.filter(s => !was.includes(s)),
        }) +
        (words(i) ? textAt(right + 14, (a + b) / 2 + 6, words(i), 'font-size="19" font-weight="700"') : '')
      );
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
        title = `${clockTime(e.t)}${piece.lanes.length > 1 ? ' ' + L.name : ''}: ${e.steps} eighth notes${pulse ? `, ${pulse} quarter notes a minute` : ''}`,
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
