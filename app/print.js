/* Pages, PDFs and files. */
const fileName = (x, sfx = '') => (piece.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'sketch') + sfx + '.' + x;
/* a file with its name and type. Safari ignores the extension on data that doesn't say what it is */
const FILE_TYPES = { pdf: 'application/pdf', svg: 'image/svg+xml', json: 'application/json' },
  typedFile = (x, data, sfx) => new File([data], fileName(x, sfx), { type: FILE_TYPES[x] });
const saveFile = file => {
  const a = document.createElement('a'),
    u = URL.createObjectURL(file);
  a.href = u;
  a.download = file.name;
  a.style.display = 'none';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
};
const FONT = 'font-family="Helvetica Neue,Arial,sans-serif"';
const stripSvg = () =>
  withAllParts(() => {
    const p = makeTimeMap(10, piece.lanes),
      W = Math.ceil(p.W),
      H = piece.lanes.length * PART_HEIGHT;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + 120} ${H + 84}" width="${W + 120}" height="${H + 84}" ${FONT}><rect width="100%" height="100%" fill="#fff"/>${piece.lanes.map((l, i) => textAt(4, 84 + i * PART_HEIGHT + 20, l.name, 'font-size="14" font-weight="700"')).join('')}<g transform="translate(110 0)">${drawBands(p, PRINT)}<g transform="translate(0 84)">${drawParts(p, PRINT)}</g></g></svg>`;
  });
/* Draw with only some staves, then put the piece back */
const withParts = (ids, f) => {
  const full = piece;
  piece = {
    ...full,
    lanes: full.lanes.filter(l => ids.includes(l.id)),
    ev: full.ev.filter(e => e.type === 'cue' || ids.includes(e.lane)),
  };
  try {
    return f();
  } finally {
    piece = full;
  }
};
const wrapWords = (t, n) => {
  const a = [''];
  for (const w of String(t).split(' '))
    (a.at(-1) + w).length > n ? a.push(w) : (a[a.length - 1] += (a.at(-1) ? ' ' : '') + w);
  return a;
};
const PAGE_WIDTH = 1800,
  PAGE_HEIGHT = 1273,
  PAGE_MARGIN = 60,
  LABEL_COLUMN = 130;
const printPages = (...a) => withAllParts(() => pagesFor(...a));
const pagesFor = (which = '', read = '', oct = 'auto', hide = true) =>
  which && which !== '*' && read === 'auto'
    ? readingsFor(which).flatMap(q => pagesReading(which, q.id, oct, hide, q.names))
    : pagesReading(which, read, oct, hide);
const readingsFor = g => {
  const q = Notation.instruments(
    partGroups()
      .find(q => q.id === g)
      .ls.map(l => l.who)
      .join(','),
  );
  return q.length ? q : [{ id: '', names: [] }];
};
const pagesReading = (which, read, oct, hide, names) =>
  which === '*'
    ? partGroups()
        .filter(q => q.ls.some(l => piece.ev.some(e => e.lane === l.id)))
        .flatMap(q => pagesFor(q.id, read, oct, hide))
    : which
      ? withParts(
          partGroups()
            .find(q => q.id === which)
            .ls.map(l => l.id),
          () => layOutPages(true, read, oct, hide, names),
        )
      : layOutPages(false, '', 'auto', hide);
/* Where each line of the score ends: as much as fits, at a barline, and never through a box */
const lineBreaks = (W, m) => {
  const T = totalTime(),
    out = [],
    st = piece.ev
      .filter(e => e.type === 'staff')
      .map(e => {
        const f = tickTimes(e),
          B = layoutMeter(e).bar;
        return { e, ts: Array.from({ length: measureCount(e) + 1 }, (_, i) => e.t + f(i * B)) };
      });
  let a = 0;
  while (a < T - 0.01 && out.length < 600) {
    const xa = m.edge(a);
    let z = T;
    if (m.W - xa > W)
      for (let i = 0; i < 12; i++) {
        if (!i) z = m.t(xa + W);
        const was = z,
          q = st.find(q => q.e.t < z - 0.01 && q.e.t + q.e.d > z + 0.01);
        if (q) {
          let n = q.ts.findLastIndex(t => t <= z + 0.01);
          while (n > 0 && m.edge(q.ts[n]) > xa + W + 0.5) n--;
          const t = q.ts[Math.max(0, n)];
          z = t > a + 0.05 ? t : Math.min(T, q.ts.find(t => t > a + 0.05) ?? T);
        }
        const c = piece.ev
          .filter(e => {
            const w = minimumWidth(e, partById(e.lane));
            return (
              w &&
              e.t > a + (z - a) * 0.35 &&
              e.t < z - 0.01 &&
              m.x(e.t) + Math.min(w - 20, m.w(e.t, e.d)) > m.edge(z) + 1
            );
          })
          .map(e => e.t);
        if (c.length) z = Math.min(...c);
        if (z === was) break;
      }
    if (z <= a + 0.01) z = Math.min(T, m.t(xa + W));
    out.push([a, z]);
    a = z;
  }
  return out;
};
const layOutPages = (one, read, oct, hide, ins = []) => {
  const pg = [],
    n = piece.lanes.length,
    k = one
      ? n > 3
        ? 1.15
        : 1.5
      : ((two, full) => (two >= 0.62 ? Math.min(1.1, two) : Math.min(1, full)))(
          (PAGE_HEIGHT - 110) / (2 * (n * PART_HEIGHT + 84) + 44),
          (PAGE_HEIGHT - 110) / (n * PART_HEIGHT + 84),
        ),
    W = (PAGE_WIDTH - 2 * PAGE_MARGIN) / k - LABEL_COLUMN,
    SY = one ? 45 : Math.round(clamp(75 / (k / 0.8), 45, 90)),
    name = piece.lanes.map(l => l.name).join(', '),
    rd = Notation.READ.find(q => q.id === read);
  const V = l => (one && read && l.clef ? Notation.reading(read, l, oct) : null);
  // a lane at a time, since each may be read differently
  let f =
    `<rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#fff"/>` +
    textAt(PAGE_MARGIN, 150, piece.title, 'font-size="64" font-weight="700"') +
    textAt(
      PAGE_MARGIN,
      200,
      (piece.by ? piece.by + '   ' : '') + (one ? name + ', ' : 'for open ensemble, ') + totalLabel(),
      'font-size="26"',
    ) +
    textAt(
      PAGE_MARGIN,
      234,
      one && ins.length
        ? 'For ' + ins.join(', ') + (read && rd.dm ? `, written in ${rd.label.split(':')[0]}` : '')
        : one && read
          ? 'Written for ' + rd.label.replace(': ', ' (') + (rd.label.includes(': ') ? ')' : '')
          : 'In concert pitch',
      'font-size="22"',
    );
  let y = 300;
  f += textAt(PAGE_MARGIN, y, one ? 'Your part' : 'Parts', 'font-size="28" font-weight="700"');
  piece.lanes.forEach(l => {
    y += 38;
    const v = V(l),
      t = v?.clef || l.clef;
    f +=
      textAt(PAGE_MARGIN, y, l.name, 'font-size="22" font-weight="700"') +
      textAt(
        PAGE_MARGIN + 190,
        y,
        (l.who || 'Open') +
          (l.players ? ` (${l.players})` : '') +
          (l.kind === 'pitch' || l.kind === 'keys'
            ? `. ${t[0].toUpperCase() + t.slice(1)} clef, ${noteName(l.lo + (v?.dm || 0))} to ${noteName(l.hi + (v?.dm || 0))}`
            : ''),
        'font-size="22"',
      );
  });
  if (one && read)
    for (const q of wrapWords('Play in any octave that suits your instrument.', 74)) {
      y += 32;
      f += textAt(PAGE_MARGIN, y, q, 'font-size="20"');
    }
  if (one) {
    let v = y + 70;
    const L = piece.ev.filter(e => e.type === 'loop').sort((a, b) => a.t - b.t);
    if (L.length) f += textAt(PAGE_MARGIN, v, 'Counting', 'font-size="28" font-weight="700"');
    for (const e of L) {
      if (v > PAGE_HEIGHT - 500) break;
      v += 40;
      f += textAt(
        PAGE_MARGIN,
        v,
        `${clockTime(e.t)}: loop of ${e.steps} eighth notes${pulseAt(e.t) ? ', ' + pulseAt(e.t) + ' quarter notes a minute' : ''}`,
        'font-size="22" font-weight="700"',
      );
      for (const w of Phase.words(e))
        for (const q of wrapWords(w, 74)) {
          v += 27;
          f += textAt(PAGE_MARGIN, v, q, 'font-size="20"');
        }
    }
  }
  y = 300;
  const X = 960;
  f += textAt(X, y, 'Sections', 'font-size="28" font-weight="700"');
  for (const q of sectionSpans()) {
    y += 38;
    if (y > PAGE_HEIGHT - 440) break;
    f +=
      `<rect x="${X}" y="${y - 18}" width="22" height="22" fill="${SECTION_COLOURS[q.s.col]}"/>` +
      textAt(X + 34, y, clockTime(q.t) + '  ' + q.s.name, 'font-size="22" font-weight="700"') +
      textAt(
        X + 34 + (clockTime(q.t).length + q.s.name.length) * 13 + 34,
        y,
        (q.s.open ? 'open, about ' + formatTime(q.s.d) + '; ' : '') +
          q.s.pulse.map(p => p.bpm || 'no pulse').join(', then '),
        'font-size="20" fill="#645e66"',
      );
    if (q.s.note) {
      y += 28;
      f += textAt(X + 34, y, q.s.note.slice(0, 70), 'font-size="20"');
    }
  }
  f += textAt(PAGE_MARGIN, PAGE_HEIGHT - 388, 'Signs', 'font-size="28" font-weight="700"');
  [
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
  ].forEach(
    (q, i) =>
      (f +=
        textAt(PAGE_MARGIN, PAGE_HEIGHT - 354 + i * 30, q[0], 'font-size="20" font-weight="700"') +
        textAt(PAGE_MARGIN + 250, PAGE_HEIGHT - 354 + i * 30, q[1], 'font-size="20"')),
  );
  pg.push(f);
  let o = '',
    oy = 0;
  const room = (PAGE_HEIGHT - 110) / k,
    flush = () => {
      if (o)
        pg.push(
          `<rect width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" fill="#fff"/>` +
            textAt(
              PAGE_WIDTH - PAGE_MARGIN,
              PAGE_HEIGHT - 30,
              piece.title +
                (one ? ', ' + name + (ins.length ? ' (' + ins.join(', ') + ')' : '') : '') +
                '   ' +
                (pg.length + 1),
              'font-size="16" text-anchor="end"',
            ) +
            `<g transform="translate(${PAGE_MARGIN} 50) scale(${k})">${o}</g>`,
        );
      o = '';
      oy = 0;
    };
  const clefAt = (l, q) => {
    const v = V(l),
      c = v?.clef || l.clef;
    return c ? symbolAt(c, LABEL_COLUMN - 34, 84 + q * PART_HEIGHT + 66, 0.026, PRINT.ink) : '';
  };
  const m = makeTimeMap(W / SY, piece.lanes, piece.ev, totalTime(), STAFF_SPACE, one && read ? V : null);
  for (const [a, z] of lineBreaks(W, m)) {
    const busy = piece.lanes.filter(l => piece.ev.some(e => e.lane === l.id && e.t < z - 0.05 && e.t + e.d > a + 0.05)),
      keep = hide ? (busy.length ? busy : piece.lanes.slice(0, 1)) : piece.lanes,
      sH = keep.length * PART_HEIGHT + 84;
    if (oy && oy + sH > room) flush();
    const end = z >= totalTime() - 0.01,
      w0 = (end ? m.W : m.edge(z)) - m.edge(a),
      p = m.scaled(Math.min(W / w0, end ? 1.15 : 1.45)),
      x0 = p.edge(a),
      w = (end ? p.W : p.edge(z)) - x0,
      ids = keep.map(l => l.id);
    const body =
      one && read
        ? keep
            .map((l, q) => {
              reading = V(l);
              try {
                return `<g transform="translate(0 ${84 + q * PART_HEIGHT})">${withParts([l.id], () => drawParts(p, PRINT, a, z))}</g>`;
              } finally {
                reading = null;
              }
            })
            .join('')
        : `<g transform="translate(0 84)">${withParts(ids, () => drawParts(p, PRINT, a, z))}</g>`;
    o += `<g transform="translate(0 ${oy})">${keep
      .map(
        (l, q) =>
          wrapWords(l.name, 13)
            .map((t, i) => textAt(0, 84 + q * PART_HEIGHT + 22 + i * 18, t, 'font-size="16" font-weight="700"'))
            .join('') +
          (l.who && !one
            ? wrapWords(l.who, 15)
                .slice(0, 2)
                .map((t, i) =>
                  textAt(
                    0,
                    84 + q * PART_HEIGHT + 40 + wrapWords(l.name, 13).length * 14 - 14 + i * 15,
                    t,
                    'font-size="12" fill="#645e66"',
                  ),
                )
                .join('')
            : '') +
          clefAt(l, q),
      )
      .join(
        '',
      )}<svg x="${LABEL_COLUMN}" y="0" width="${round1(w)}" height="${sH}" viewBox="${round1(x0)} 0 ${round1(w)} ${sH}">${drawBands(p, PRINT, a, z)}${body}</svg></g>`;
    oy += sH + 44;
  }
  flush();
  return pg.map(
    q =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}" ${FONT} fill="#141216">${q}</svg>`,
  );
};
/* everything the repo keeps for a piece: the score, a file for each instrument, and the timing sheet. tools/render.js prints these. */
const repoFiles = j =>
  withPiece(Upgrade.run(j), () => {
    for (const e of piece.ev) settleEvent(e);
    const slug = t =>
        t
          .replace(/♭/g, ' flat')
          .replace(/♯/g, ' sharp')
          .normalize('NFD')
          .replace(/[^A-Za-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .toLowerCase() || 'part',
      used = new Set(),
      name = t => {
        let n = slug(t),
          i = 2;
        while (used.has(n)) n = slug(t) + '-' + i++;
        used.add(n);
        return n;
      };
    return {
      sheet: timingSheet(),
      files: [
        { file: 'score', a3: true, pages: pagesFor() },
        ...partGroups()
          .filter(g => g.ls.some(l => piece.ev.some(e => e.lane === l.id)))
          .flatMap(g =>
            readingsFor(g.id).map(q => ({
              file:
                'parts/' +
                name(
                  [g.name, ...q.names].join(' ') + ({ bb: ' in B♭', eb: ' in E♭', f: ' in F', g: ' in G' }[q.id] || ''),
                ),
              a3: false,
              pages: pagesReading(g.id, q.id, 'auto', true, q.names),
            })),
          ),
      ],
    };
  });
const loadPdfLibrary = () =>
  window.jspdf
    ? Promise.resolve()
    : new Promise((a, b) => {
        const s = document.createElement('script');
        s.src = 'vendor/jspdf.umd.min.js';
        s.onload = a;
        s.onerror = b;
        document.head.append(s);
      });
const makePdf = async (note, ...a) => {
  await loadPdfLibrary();
  await Engrave.load();
  const A4 = !!a[0],
    [w, h] = A4 ? [297, 210] : [420, 297],
    d = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: A4 ? 'a4' : 'a3', compress: true }),
    P = printPages(...a);
  for (let i = 0; i < P.length; i++) {
    note?.(i + 1, P.length);
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(P[i]);
    await im.decode();
    const c = document.createElement('canvas');
    c.width = 2700;
    c.height = 1910;
    c.getContext('2d').drawImage(im, 0, 0, 2700, 1910);
    if (i) d.addPage();
    d.addImage(c.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, w, h);
  }
  return d.output('blob');
};
const savePdf = async () => {
  const b = $('p-pdf'),
    w = printOptions.which,
    g = partGroups().find(q => q.id === w),
    rd =
      w && printOptions.read && printOptions.read !== 'auto'
        ? ' ' +
          { ct: 'C treble', cb: 'C bass', ca: 'C alto clef', bb: 'Bb', eb: 'Eb', f: 'F', g: 'G' }[printOptions.read]
        : '';
  b.disabled = true;
  try {
    const d = await makePdf(
      (i, n) => (b.textContent = `Page ${i} of ${n}`),
      w,
      printOptions.read,
      printOptions.oct,
      printOptions.hide,
    );
    const sfx = (w === '*' ? ' all parts' : g ? ' ' + g.name.replace(/[^\p{L}\p{N} _-]/gu, '') : '') + rd,
      f = typedFile('pdf', d, sfx);
    saveFile(f);
    if ($('p-share') && navigator.canShare?.({ files: [f] })) {
      $('p-share').hidden = false;
      $('p-share').onclick = () =>
        navigator.share({ files: [f] }).catch(e => {
          if (e.name !== 'AbortError') showMessage('Sharing was refused');
        });
    }
  } catch (e) {
    console.error(e);
    showMessage("The PDF wouldn't build here. Try the SVG");
  }
  b.disabled = false;
  b.textContent = 'Make PDF';
};
