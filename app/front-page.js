/* The first page of a score or part: what it is, who plays, the sections and the signs. Long pieces run on to another page. */
const SIGNS = [
  ['Line', 'follow the shape; height is pitch within the part'],
  ['Wedge', 'one held tone; thickness is loudness'],
  ['Dots, dashes, crosses', 'short notes, brushed notes, noises; scatter them freely'],
  ['Lines that part and join', 'groups drifting apart; a ring marks where they meet'],
  ['Stacked notes', 'play them together, or choose as the words say; hold to the end of the wedge'],
  ['Strip above the parts', 'the pulse, in quarter notes a minute. No pulse: watch the time and the conductor'],
  ['Box with arrow', 'repeat the notes as instructed until the arrow ends'],
  ['Black triangle', 'conductor cue'],
  ['Open section', 'no fixed length: arrows mean keep going until the cue. The times then start again from 0:00'],
  ['High, Middle, Low', 'choose your own notes for each line, and keep to them'],
  ['Crosses on a staff', 'follow the shape, on any pitches'],
];
/* Lines of text no wider than w. A single word that's too long is split. */
const wrapToWidth = (t, w, size, bold) => {
  const out = [''];
  for (let word of String(t).split(/\s+/)) {
    const both = (out.at(-1) + ' ' + word).trim();
    if (textWidth(both, size, bold) <= w) {
      out[out.length - 1] = both;
      continue;
    }
    if (out.at(-1)) out.push('');
    while (textWidth(word, size, bold) > w && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && textWidth(word.slice(0, n), size, bold) > w) n--;
      out[out.length - 1] = word.slice(0, n);
      out.push('');
      word = word.slice(n);
    }
    out[out.length - 1] = word;
  }
  return out;
};
/* heading: the lines under the title. parts: [name, words] for each part. more: anything else to tell this player, as [heading, words].
   footer gives the page number for every page after the first. */
const frontPages = ({ heading, parts, more, one, footer }) => {
  const LEFT = PAGE_MARGIN,
    RIGHT = 900,
    END = PAGE_HEIGHT - 60;
  let head = '',
    top = 48;
  for (const q of wrapToWidth(piece.title, PAGE_WIDTH - 2 * PAGE_MARGIN, 64, true)) {
    top += 76;
    head += textAt(LEFT, top, q, 'font-size="64" font-weight="700"');
  }
  top += 12;
  heading.filter(Boolean).forEach((t, i) => {
    const size = i ? 22 : 26;
    for (const q of wrapToWidth(t, PAGE_WIDTH - 2 * PAGE_MARGIN, size)) {
      top += size + 10;
      head += textAt(LEFT, top, q, `font-size="${size}"`);
    }
  });
  top += 60;
  /* Everything below is a list of blocks, each with its height and a way to draw it with its first baseline at y */
  const columns = k => {
    const S = q => round1(q * k),
      title = t => ({ h: S(40), title: t, draw: (x, y) => textAt(x, y, t, `font-size="${S(28)}" font-weight="700"`) }),
      pair =
        (indent, width, size, gap) =>
        ([name, words]) => {
          const a = wrapToWidth(name, S(indent) - 14, S(size), true),
            b = wrapToWidth(words, width - S(indent), S(size)),
            line = S(size + 6);
          return {
            h: Math.max(a.length, b.length) * line + S(gap),
            draw: (x, y) =>
              a.map((q, i) => textAt(x, y + i * line, q, `font-size="${S(size)}" font-weight="700"`)).join('') +
              b.map((q, i) => textAt(x + S(indent), y + i * line, q, `font-size="${S(size)}"`)).join(''),
          };
        },
      words = (t, width, gap = 0) => {
        const a = wrapToWidth(t, width, S(20));
        return {
          h: a.length * S(26) + S(gap),
          draw: (x, y) => a.map((q, i) => textAt(x, y + i * S(26), q, `font-size="${S(20)}"`)).join(''),
        };
      },
      space = { h: S(32), draw: () => '' },
      wide = RIGHT - LEFT - 50,
      across = PAGE_WIDTH - PAGE_MARGIN - RIGHT;
    return [
      [
        title(one ? 'Your part' : 'Parts'),
        ...parts.map(pair(190, wide, 22, 8)),
        ...more.flatMap(([a, b]) => (a ? [space, title(a), words(b, wide)] : [words(b, wide)])),
        space,
        title('Signs'),
        ...SIGNS.map(pair(260, wide, 20, 4)),
      ],
      [
        title('Sections'),
        ...sectionSpans().map(({ s, t }) => {
          const inset = S(34),
            names = wrapToWidth(clockTime(t) + '  ' + s.name, across - inset, S(22), true),
            pulse =
              (s.open ? 'open, about ' + formatTime(s.d) + '; ' : '') +
              s.pulse.map(p => p.bpm || 'no pulse').join(', then '),
            after = textWidth(names.at(-1), S(22), true) + S(24),
            beside = inset + after + textWidth(pulse, S(20)) <= across,
            under = [
              ...(beside ? [] : wrapToWidth(pulse, across - inset, S(20)).map(q => [q, 'fill="#645e66"'])),
              ...(s.note ? wrapToWidth(s.note, across - inset, S(20)).map(q => [q, '']) : []),
            ];
          return {
            h: names.length * S(28) + under.length * S(26) + S(10),
            draw: (x, y) => {
              const last = y + (names.length - 1) * S(28);
              return (
                `<rect x="${x}" y="${round1(y - S(18))}" width="${S(22)}" height="${S(22)}" fill="${SECTION_COLOURS[s.col]}"/>` +
                names
                  .map((q, i) => textAt(x + inset, y + i * S(28), q, `font-size="${S(22)}" font-weight="700"`))
                  .join('') +
                (beside ? textAt(x + inset + after, last, pulse, `font-size="${S(20)}" fill="#645e66"`) : '') +
                under
                  .map(([q, o], i) => textAt(x + inset, last + (i + 1) * S(26), q, `font-size="${S(20)}" ${o}`))
                  .join('')
              );
            },
          };
        }),
      ],
    ];
  };
  const height = q => q.reduce((a, b) => a + b.h, 0);
  /* a little smaller if that keeps it to one page */
  const k = [1, 0.95, 0.9].find(k => columns(k).every(q => top + height(q) <= END)) || 1,
    pages = [head];
  columns(k).forEach((blocks, c) => {
    const x = c ? RIGHT : LEFT;
    let y = top,
      n = 0,
      title = null;
    blocks.forEach((b, i) => {
      const needs = b.title && blocks[i + 1] ? b.h + blocks[i + 1].h : b.h;
      if (y + needs > END) {
        n++;
        pages[n] ??= '';
        y = 110;
        if (!b.title && title) {
          pages[n] += textAt(x, y, title + ', continued', `font-size="${round1(28 * k)}" font-weight="700"`);
          y += 40 * k;
        }
      }
      if (b.title) title = b.title;
      pages[n] += b.draw(x, round1(y));
      y += b.h;
    });
  });
  return pages.map(
    (q, i) => `<rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#fff"/>` + q + (i ? footer(i + 1) : ''),
  );
};
