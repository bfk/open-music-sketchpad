/* Draws every kind of event, and the bands above the parts. */
const envelope = (sh, u) =>
  sh === 'cresc'
    ? 0.12 + 0.88 * u
    : sh === 'dim'
      ? 1 - 0.9 * u
      : sh === 'swell'
        ? 0.12 + 0.88 * Math.sin(Math.PI * u)
        : 1;
const fitLines = (t, w) => {
  const o = [];
  for (const p of String(t || '').split('\n')) {
    let c = '';
    for (const k of p.split(' ')) {
      if (c && (c + ' ' + k).length * 7.3 > w) {
        o.push(c);
        c = k;
      } else c = c ? c + ' ' + k : k;
    }
    o.push(c);
  }
  return o;
};
const textAt = (x, y, s, o = '') => `<text x="${round1(x)}" y="${round1(y)}" ${o}>${esc(s)}</text>`;
/* How wide words are when printed */
const textWidth = (() => {
  const can = document.createElement('canvas').getContext('2d'),
    seen = new Map();
  return (t, size, bold) => {
    const k = (bold ? 'b' : '') + t;
    if (!seen.has(k)) {
      if (seen.size > 5000) seen.clear();
      can.font = `${bold ? 700 : 400} 100px "Helvetica Neue",Arial,sans-serif`;
      seen.set(k, can.measureText(t).width);
    }
    return (seen.get(k) * size) / 98;
  };
})();
const eventBox = (e, p) => {
  const y = visibleIndex(e.lane) * PART_HEIGHT;
  if (e.type === 'cue') return { x: p.edge(e.t) - 14, y: 0, w: 28, h: visibleParts().length * PART_HEIGHT };
  const st = e.type === 'staff' && !p.linear,
    x = st ? p.edge(e.t) : p.x(e.t),
    w = Math.max((st ? p.edge(e.t + e.d) : p.x(e.t + e.d)) - x, 14);
  if (e.type === 'line') {
    const ys = e.pts.map(q => q[1]);
    return {
      x,
      y: y + Math.min(...ys) * PART_HEIGHT - 14,
      w,
      h: (Math.max(...ys) - Math.min(...ys)) * PART_HEIGHT + 28,
    };
  }
  if (e.type === 'hold') return { x, y: y + e.y * PART_HEIGHT - 16, w, h: 32 };
  if (e.type === 'cloud')
    return { x, y: y + e.y0 * PART_HEIGHT - 3, w, h: Math.max(24, (e.y1 - e.y0) * PART_HEIGHT + 6) };
  return { x, y: y + 7, w, h: PART_HEIGHT - 14 };
};
const cloudDots = e => {
  const r = seededRandom(piece.seed + e.id),
    n = clamp(Math.round(e.dens * e.d), 1, 900),
    o = [];
  for (let i = 0; i < n; i++) o.push([(i + r()) / n, e.y0 + r() * (e.y1 - e.y0), r()]);
  return o;
};
/* height of a drawn line at u, 0 to 1 along it. Playback uses the same curve. */
const lineHeightAt = (pts, u) => {
  let i = pts.findIndex(q => q[0] >= u);
  if (i < 1) i = 1;
  const a = pts[i - 1],
    b = pts[i] || a,
    k = clamp((u - a[0]) / (b[0] - a[0] || 1), 0, 1);
  return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k);
};
const drawEvent = (e, p, C, cueNo) => {
  const b = eventBox(e, p),
    y0 = visibleIndex(e.lane) * PART_HEIGHT,
    L = partById(e.lane),
    px = u => p.x(e.t + u * e.d),
    on = selected?.k === 'ev' && selected.id === e.id && C === SCREEN,
    k = on ? C.hot : C.ink;
  let o = '';
  const clipT = (x, y, w, h, ls, at) =>
    w < 26
      ? ''
      : ls
          .slice(0, Math.floor(h / 17))
          .map((s, i) =>
            textAt(
              x,
              y + i * 17,
              s.length * 7.3 > w ? s.slice(0, Math.max(1, Math.floor(w / 7.3) - 1)) + '…' : s,
              `font-size="14" fill="${k}" ${at || ''}`,
            ),
          )
          .join('');
  if (e.type === 'line') {
    const N = clamp(Math.ceil(b.w / 5), 12, 1500);
    let d = '';
    for (let i = 0; i <= N; i++)
      d += (i ? 'L' : 'M') + round1(px(i / N)) + ' ' + round1(y0 + lineHeightAt(e.pts, i / N) * PART_HEIGHT);
    o = `<path d="${d}" fill="none" stroke="${k}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (e.type === 'hold') {
    const y = y0 + e.y * PART_HEIGHT,
      N = clamp(Math.ceil(b.w / 30), 24, 300);
    let a = '',
      c = '';
    for (let i = 0; i <= N; i++) {
      const h = 1.5 + 5.5 * envelope(e.shape, i / N),
        x = round1(px(i / N));
      a += `${i ? 'L' : 'M'}${x} ${round1(y - h)}`;
      c = `L${x} ${round1(y + h)}` + c;
    }
    o = `<path d="${a}${c}Z" fill="${k}"/>`;
  }
  if (e.type === 'cloud') {
    const s = Math.min(1, 0.55 + p.base * 0.16);
    let d = '';
    for (const [u, v, z] of cloudDots(e)) {
      const x = round1(px(u)),
        y = round1(y0 + v * PART_HEIGHT),
        q = round1((1.8 + z * 2) * s);
      d +=
        e.mark === 'x'
          ? `M${round1(x - q)} ${round1(y - q)}l${2 * q} ${2 * q}m0 ${-2 * q}l${-2 * q} ${2 * q}`
          : e.mark === 'dash'
            ? `M${x} ${y}h${round1(q * 2.5)}`
            : `M${round1(x - q)} ${y}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0`;
    }
    o = `<path d="${d}" ${e.mark === 'dot' ? `fill="${k}"` : `fill="none" stroke="${k}" stroke-width="1.800"`}/>`;
  }
  if (e.type === 'cell') {
    const n = e.notes,
      need = Math.max(n.length * 17 + 48, L.clef ? (e.text || '').length * 6.8 + 16 : 0),
      w = Math.min(b.w, need),
      mid = b.y + b.h / 2;
    o = `<path d="M${round1(b.x + w)} ${mid}H${round1(b.x + b.w - 3)}" stroke="${k}" stroke-width="2.500"/><path d="M${round1(b.x + b.w)} ${mid}l-9 -5v10z" fill="${k}"/><rect x="${round1(b.x)}" y="${b.y}" width="${round1(w)}" height="${b.h}" fill="${C.bg}" stroke="${k}" stroke-width="2"/>`;
    if (L.clef && w >= need - 1) {
      const g = 6.5,
        bot = b.y + (e.text ? 45 : 52) - (Math.min(...n.flat().map(stepOf)) - BOTTOM_LINE[clefFor(L, n)] < -2 ? 9 : 0),
        x2 = b.x + w - 5;
      for (let i = 0; i < 5; i++)
        o += `<path d="M${round1(b.x + 5)} ${bot - i * g}H${round1(x2)}" stroke="${C.staff}"/>`;
      const base = clefFor(L, n);
      o += symbolAt(base, b.x + 6, bot, g / 250, k);
      n.forEach((m, i) => (o += noteStack(m, b.x + 44 + i * 17, bot, g, base, C, k)));
      if (e.text)
        o += textAt(
          b.x + 7,
          b.y + b.h - 6,
          e.text.length * 6.8 > w - 10 ? e.text.slice(0, Math.floor((w - 10) / 6.8) - 1) + '…' : e.text,
          `font-size="13" fill="${k}"`,
        );
    } else if (w > 20)
      n.slice(0, Math.floor((w - 8) / 9)).forEach((q, i) => {
        for (const m of asList(q))
          o += `<circle cx="${round1(b.x + 9 + i * 9)}" cy="${round1(b.y + b.h - 10 - ((m - L.lo) / (L.hi - L.lo || 1)) * (b.h - 20))}" r="3" fill="${k}"/>`;
      });
  }
  if (e.type === 'loop') o = drawLoop(e, p, C, b, L, k);
  if (e.type === 'chord') {
    const n = e.notes,
      mid = b.y + b.h / 2,
      wide = 80,
      big = L.clef && b.w >= wide + 18,
      x0 = big ? b.x + wide : b.x;
    if (big) {
      const base = clefFor(L, n),
        lo = Math.min(...n.map(stepOf)) - BOTTOM_LINE[base],
        bot = b.y + (lo < -2 ? 46 : Math.max(...n.map(stepOf)) - BOTTOM_LINE[base] > 9 ? 62 : 54);
      for (let i = 0; i < 5; i++)
        o += `<path d="M${round1(b.x)} ${bot - i * STAFF_SPACE}h${wide - 6}" stroke="${C.staff}"/>`;
      o +=
        symbolAt(base, b.x + 2, bot, STAFF_SPACE / 250, k) + noteStack(n, b.x + 54, bot, STAFF_SPACE, base, C, k, 96);
    } else {
      let d = '';
      for (const m of n) {
        const y = round1(b.y + b.h - 12 - clamp((m - L.lo) / (L.hi - L.lo || 1), 0, 1) * (b.h - 24));
        d += `M${round1(b.x)} ${y}H${round1(b.x + b.w)}`;
      }
      o += `<path d="${d}" stroke="${k}" stroke-width="2.500"/>`;
    }
    if (big) {
      const u0 = clamp((p.t(x0) - e.t) / e.d, 0, 0.95),
        N = 60;
      let a = '',
        c = '';
      for (let i = 0; i <= N; i++) {
        const u = u0 + ((1 - u0) * i) / N,
          h = 1 + 4.5 * envelope(e.shape, u),
          x = round1(px(u));
        a += `${i ? 'L' : 'M'}${x} ${round1(mid - h)}`;
        c = `L${x} ${round1(mid + h)}` + c;
      }
      o += `<path d="${a}${c}Z" fill="${k}"/>`;
    }
    if (e.text && (big || !L.clef))
      o += clipT(x0 + 4, b.y + 20, b.w - (x0 - b.x) - 6, 17, [e.text], 'font-weight="700"');
  }
  if (e.type === 'staff') o = drawStaff(e, p, C, 0, y0 + 66, L, k);
  if (e.type === 'poem')
    o =
      `<path d="M${round1(b.x)} ${b.y}v${b.h}" stroke="${k}" stroke-width="3"/><path d="M${round1(b.x)} ${b.y + b.h}h${round1(b.w)}" stroke="${k}"/>` +
      clipT(
        b.x + 8,
        b.y + 16,
        Math.max(b.w - 10, p.base > 3 ? 90 : 0),
        b.h - 8,
        fitLines(e.text, Math.max(b.w - 10, 90)),
      );
  if (e.type === 'note')
    o = clipT(
      b.x + 4,
      b.y + 16,
      Math.max(b.w, p.base > 3 ? 90 : 0),
      b.h,
      fitLines(e.text || 'Note', Math.max(b.w, 90)),
      'font-style="italic"',
    );
  if (e.type === 'sample') {
    const r = seededRandom(e.id),
      m = b.y + b.h / 2 + 8;
    let d = '';
    for (let x = 2; x < b.w - 1; x += 3) {
      const h = (0.2 + 0.8 * r()) * (b.h / 2 - 12) * Math.sin(Math.PI * clamp(x / b.w, 0.04, 0.96));
      d += `M${round1(b.x + x)} ${round1(m - h)}V${round1(m + h)}`;
    }
    o =
      `<rect x="${round1(b.x)}" y="${b.y}" width="${round1(b.w)}" height="${b.h}" fill="none" stroke="${k}" stroke-width="1.500" ${e.file ? '' : 'stroke-dasharray="5 4"'}/><path d="${d}" stroke="${k}" stroke-width="1.500" opacity=".55"/>` +
      clipT(b.x + 6, b.y + 16, b.w - 10, 18, [e.text || 'Sample']);
  }
  if (e.go && e.type !== 'cell' && e.type !== 'sample') {
    const x = Math.min(b.x + b.w, p.edge(e.t + e.d)) - 2,
      y =
        e.type === 'hold'
          ? y0 + e.y * PART_HEIGHT
          : e.type === 'line'
            ? y0 + lineHeightAt(e.pts, 1) * PART_HEIGHT
            : b.y + b.h / 2;
    const big = e.type === 'chord' || e.type === 'hold';
    o += `${e.type === 'cloud' ? `<path d="M${round1(x - 34)} ${round1(y)}H${round1(x - 8)}" stroke="${k}" stroke-width="2.500"/>` : ''}<path d="M${round1(x)} ${round1(y)}l${big ? '-18 -13v26z' : '-14 -8v16z'}" fill="${k}"/>`;
  }
  if (e.type === 'cue') {
    const x = p.edge(e.t);
    /* On paper the triangle and its number have a row of their own: see drawCueRow */
    if (C === PRINT)
      return `<path d="M${round1(x)} 0V${b.h}" stroke="${k}" stroke-width="1.500" stroke-dasharray="2 5"/>`;
    o =
      `<path d="M${round1(x)} 16V${b.h}" stroke="${k}" stroke-width="1.500" stroke-dasharray="2 5"/><path d="M${round1(x - 9)} 2h18l-9 15z" fill="${k}"/>` +
      (p.base > 2.2
        ? textAt(
            x + 13,
            14,
            cueNo + (e.text ? '  ' + e.text : ''),
            `font-size="14" font-weight="700" fill="${k}" stroke="${C.bg}" stroke-width="4" paint-order="stroke"`,
          )
        : '');
  }
  return o;
};
/* Metred notation. bot is the y of the bottom line, x0 is added to every position. Without room for notes it draws only their contour. */
const drawStaff = (e, p, C, x0, bot, L, k, opt = {}) => {
  const g = opt.g || STAFF_SPACE,
    n0 = opt.fill || e.fill || e.bars,
    M = layoutMeter({ ...e, fill: n0 }),
    f = tickTimes(e),
    one = roughLines(e, L),
    clef = one ? 'treble' : opt.clef || clefFor(L),
    n = M.free ? 1 : n0,
    X = q => x0 + p.x(e.t + f(q)),
    E = q => x0 + p.edge(e.t + f(q)),
    xs = E(0),
    xe = E(n * M.bar),
    top = bot - 4 * g,
    mid = bot - 2 * g;
  let o = '';
  if (one) {
    Notation.LINES[one].forEach((st, i) => {
      const y = round1(bot - ((st - 30) * g) / 2);
      o += `<path d="M${round1(xs)} ${y}H${round1(xe)}" stroke="${C.staff}" stroke-width="${one > 1 ? 1.2 : 1}"/>`;
      if (one > 1 && (opt.bare || (!p.linear && Engrave.on)))
        o += textAt(
          opt.bare ? xs - 5 : xs + 4,
          y + 4,
          LINE_NAMES[one][i],
          `font-size="11" text-anchor="${opt.bare ? 'end' : 'start'}" fill="${C.mute}" stroke="${C.bg}" stroke-width="3" paint-order="stroke"`,
        );
    });
  } else {
    let d = '';
    for (let i = 0; i < 5; i++) d += `M${round1(xs)} ${round1(bot - i * g)}H${round1(xe)}`;
    o += `<path d="${d}" stroke="${C.staff}" stroke-width="${round1(Math.max(0.7, MEASURE.staffLineThickness * g))}"/>`;
  }
  const cap = y =>
    !opt.bare && xe - xs > 70
      ? textAt(
          xs +
            3 +
            (C !== PRINT &&
            y - bot < -46 &&
            !visibleIndex(e.lane) &&
            piece.ev.some(q => q.type === 'cue' && Math.abs(q.t - e.t) < 1.5)
              ? 26
              : 0),
          y,
          M.free ? 'Free time' : e.meter,
          `font-size="13" font-weight="700" fill="${k}" stroke="${C.bg}" stroke-width="3" paint-order="stroke"`,
        )
      : '';
  let bl = '';
  for (let i = 0; i <= n; i++)
    if (!i || i === n || (xe - xs) / n > 7)
      bl += `<path d="M${round1(E(i * M.bar))} ${top}V${bot}" stroke="${k}" stroke-width="${i === n ? 2 : 1}"/>`;
  o += bl;
  if (p.linear || !Engrave.on) {
    let d = '';
    for (const b of measuresOf(e, n0))
      for (const q of b)
        for (const z of q.p)
          d += `M${round1(X(q.t))} ${round1(bot - ((z.st - BOTTOM_LINE[clef]) * g) / 2)}H${round1(Math.max(X(q.t) + 1.5, X(q.t + q.len) - 0.5))}`;
    return o + `<path d="${d}" stroke="${k}" stroke-width="2.500"/>` + cap(top - g * 1.3);
  }
  const all = [];
  let head = top;
  measuresOf(e, n0).forEach((b, i) => {
    const t0 = i * M.bar,
      bx = E(t0);
    if (isResting(b)) {
      o += symbolCentred(
        'rest1',
        (bx + E(t0 + M.bar)) / 2,
        one ? mid - g : bot - 3 * g,
        g,
        b[0]?.auto && n > 1 && parsedStaff(e).n.length ? C.mute : k,
      );
      return;
    }
    const q = Engrave.bar(
      localMeasure(b, t0),
      b.map(z => (X(z.t) - bx) / g),
      clef,
      one,
      opt.sel ?? -1,
      C.hot,
    );
    o += `<g transform="translate(${round1(bx)} ${round1(bot)}) scale(${g / Engrave.SPACE})" fill="${k}">${q.svg.replaceAll('§', k)}</g>`;
    b.forEach((z, j) => all.push({ ...z, ...q.info[j], x: X(z.t) }));
    if (!i && b.length)
      head = Math.min(
        head,
        ...q.info.map((z, j) => bot + z.top * g - (b.some(w => w.trip) ? g * 2.3 : 0) - (b[j].text ? 15 : 0)),
      );
  });
  const slur = [],
    hp = Notation.hairpins(all),
    base = all.map(z => Math.min(Math.max(bot, bot + z.low * g) + g * 2.2, bot + g * (opt.bare ? 6 : 3.4)));
  for (const [a, b] of hp) {
    const to = all[b + 1]?.dyn ? b + 1 : b,
      y = Math.max(...base.slice(a, to + 1));
    for (let i = a; i <= to; i++) base[i] = y;
  }
  for (const [a, b, w] of hp) {
    const A = all[a],
      B = all[b],
      y = base[a] - g * 0.55,
      x1 = A.x + (A.dyn ? (GLYPHS[A.dyn].box[2] - 0.2) * g : -g * 0.4),
      x2 = b > a && B.dyn ? B.x - g * 1.1 : Math.max(X(B.t + B.len) - g * 1.5, x1 + g * 1.5),
      h = g * 0.62,
      [l, q] = w === '<' ? [0, h] : [h, 0];
    if (x2 > x1 + 4)
      o += `<path d="M${round1(x1)} ${round1(y - l)}L${round1(x2)} ${round1(y - q)}M${round1(x1)} ${round1(y + l)}L${round1(x2)} ${round1(y + q)}" stroke="${k}" stroke-width="${round1(g * 0.17)}" fill="none"/>`;
  }
  all.forEach((z, i) => {
    if (!z.p.length && !z.text) return;
    const nx = all[i + 1],
      dy = z.up ? 1 : -1;
    if (z.tieTo && nx)
      z.ys.forEach(y => {
        const Y = bot + y * g + dy * g * 0.55;
        o += slurPath(z.x + g * 0.75, Y, nx.x - g * 0.75, Y, dy * g * 0.9, g, k);
      });
    if (z.text)
      o += textAt(
        z.x - g * 0.7,
        Math.min(top, bot + z.top * g) - g * 0.8 - (z.trip ? g * 2.3 : 0),
        z.text,
        `font-size="13" font-style="italic" fill="${k}" stroke="${C.bg}" stroke-width="3" paint-order="stroke"`,
      );
    if (z.dyn) o += symbolAt(z.dyn, z.x - g * 0.6, base[i], g / 250, k);
    for (let q = 0; q < (z.s0 || 0); q++) slur.push(i);
    for (let q = 0; q < (z.s1 || 0); q++) {
      const a = slur.pop();
      if (a !== undefined && a < i) {
        const y = bot + Math.min(...all.slice(a, i + 1).map(w => w.top)) * g - g * 0.5;
        o += slurPath(all[a].x, y, z.x, y, -g * 1.5, g, k);
      }
    }
  });
  return o + cap(Math.min(top, head) - g * (head < top ? 1 : 1.3));
};
/* The notes and rests of a loop on its staff, from one step to another. shown leaves out notes that are resting, and ringed picks out new ones. */
const rhythmNotes = (
  e,
  L,
  { x0, bot, g, cw, base, top, high, C, k, shown = e.on, ringed = [], rest = C.mute, from = 0, to = e.steps },
) => {
  const on = [...e.on].sort((a, q) => a - q),
    count = L.clef ? 0 : linesOf(L),
    here = s => s >= from && s < to,
    X = s => x0 + (s - from) * cw,
    pitches = s => asList(e.notes[on.indexOf(s) % e.notes.length]),
    lineY = m => bot - 2 * g + ((count - 1) / 2 - lineOfPitch(m, count)) * 2 * g,
    noteY = (s, f = Math.max) =>
      L.clef ? bot - ((f(...pitches(s).map(stepOf)) - BOTTOM_LINE[base]) * g) / 2 : lineY(f(...pitches(s))),
    stemTop = Math.max(top, Math.min(high, ...on.map(s => noteY(s) - 2.5 * g))),
    stem = s => stemX(X(s), 1, g),
    beam = (x, w, y) => `<path d="M${round1(x)} ${round1(y)}h${round1(w)}" stroke="${k}" stroke-width="${g / 2}"/>`,
    { notes, rests, beams } = Phase.written(e, shown),
    short = new Set(e.unit === 16 ? notes.filter(n => n.len === 1).map(n => n.s) : []);
  let o = '';
  for (const { s } of notes) {
    if (!here(s)) continue;
    const x = X(s);
    o +=
      (L.clef
        ? noteStack(e.notes[on.indexOf(s) % e.notes.length], x, bot, g, base, C, k)
        : [...new Set(pitches(s).map(lineY))].map(y => noteheadAt(24, x, y, g, k)).join('')) +
      `<path d="M${round1(stem(s))} ${round1(noteY(s, Math.min) - 1)}V${round1(stemTop)}" stroke="${k}"/>`;
    if (ringed.includes(s)) {
      const a = noteY(s) - 1.3 * g,
        z = noteY(s, Math.min) + 1.3 * g,
        left = L.clef && pitches(s).some(accOf) ? 1.1 * g : 0;
      o += `<rect x="${round1(x - 1.3 * g - left)}" y="${round1(a)}" width="${round1(2.6 * g + left)}" height="${round1(z - a)}" rx="${round1(1.3 * g)}" fill="none" stroke="${k}" stroke-width="1.8"/>`;
    }
  }
  for (const run of beams.map(q => q.filter(here)).filter(q => q.length)) {
    if (run.length < 2) {
      o += symbolAt(short.has(run[0]) ? 'flag16up' : 'flag8up', stem(run[0]) - 0.4, stemTop, (g * 0.85) / 250, k);
      continue;
    }
    const y2 = stemTop + g;
    run.forEach((s, i) => {
      const n = run[i + 1];
      if (n !== undefined) o += beam(stem(s) - 0.4, (n - s) * cw + 0.8, stemTop + g / 4);
      if (!short.has(s)) return;
      if (n !== undefined && short.has(n)) o += beam(stem(s) - 0.4, (n - s) * cw + 0.8, y2);
      else if (!short.has(run[i - 1])) o += i ? beam(stem(s) - g, g + 0.4, y2) : beam(stem(s) - 0.4, g + 0.4, y2);
    });
  }
  for (const { s, len } of rests)
    if (here(s))
      o += symbolCentred(
        e.unit === 16 ? { 1: 'rest16', 2: 'rest8', 4: 'rest4' }[len] : 'rest8',
        X(s),
        bot - 2 * g,
        g * 0.9,
        rest,
      );
  return o;
};
/* A longer loop doesn't fit in a box. Players read it on their loops page. */
const LONGEST_BOXED = 20;
/* A loop: the written pattern in a box, then one line per group. Lines join when the groups are in sync and part as they drift. */
const drawLoop = (e, p, C, b, L, k) => {
  const { z, real, nom } = steadyLoop(e),
    st = Phase.stepSec(z),
    mid = b.y + b.h / 2,
    cw = 14,
    need = (L.clef ? 44 : 14) + e.steps * cw + 8,
    box = e.steps <= LONGEST_BOXED && b.w >= need + 90;
  let o = '',
    bx = 0;
  const Y = (g, t) =>
    mid +
    (g - (e.groups - 1) / 2) * (4 + Phase.offset(z, g, t) * (e.groups > 2 ? 26 : 58)) +
    (g ? 0 : (e.groups - 1) * Phase.offset(z, 1, t) * -6);
  if (box) {
    bx = need;
    const g = 6,
      bot = b.y + 52,
      base = L.clef && clefFor(L, e.notes),
      x0 = b.x + (L.clef ? 44 : 16);
    o += `<rect x="${round1(b.x)}" y="${b.y}" width="${need}" height="${b.h}" fill="${C.bg}" stroke="${k}" stroke-width="2"/>`;
    if (L.clef) {
      for (let i = 0; i < 5; i++)
        o += `<path d="M${round1(b.x + 5)} ${bot - i * g}H${round1(b.x + need - 5)}" stroke="${C.staff}"/>`;
      o += symbolAt(base, b.x + 6, bot, g / 250, k);
    } else
      for (const m of LINE_PITCHES[linesOf(L)])
        o += `<path d="M${round1(b.x + 5)} ${bot - 12 + ((linesOf(L) - 1) / 2 - lineOfPitch(m, linesOf(L))) * 12}H${round1(b.x + need - 5)}" stroke="${C.staff}"/>`;
    o += rhythmNotes(e, L, { x0, bot, g, cw, base, top: b.y + 4, high: b.y + 16, C, k });
  }
  const from = nom(Math.max(0, p.t(b.x + bx) - e.t)),
    D = z.d,
    X = t => p.x(e.t + real(t));
  for (let g = 0; g < e.groups; g++) {
    let d = '';
    const N = clamp(Math.round((b.w - bx) / 3), 8, 700);
    for (let i = 0; i <= N; i++) {
      const t = from + ((D - from) * i) / N;
      d += (i ? 'L' : 'M') + round1(X(t)) + ' ' + round1(Y(g, t));
    }
    o += `<path d="${d}" fill="none" stroke="${k}" stroke-width="${g ? 1.3 : 2.2}"/>`;
  }
  if (st * p.s(e.t) >= 2.5) {
    let d = '';
    for (const n of Phase.notes(z))
      if (n.t >= from) {
        const x = round1(X(n.t)),
          y = Y(n.g, n.t),
          q = n.first ? 3.2 : 2.1;
        d += `M${round1(x - q)} ${round1(y)}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0`;
      }
    o += `<path d="${d}" fill="${k}"/>`;
  }
  const stages = Phase.lines(z),
    long = e.steps > LONGEST_BOXED,
    title = [stages && (box || long) ? loopTitle(e, stages) : '', long ? 'See your loops page' : '']
      .filter(Boolean)
      .join('. ');
  if (title && b.w - bx > title.length * 7.5 + 16)
    o += textAt(b.x + bx + 8, b.y + 12, title, 'font-size="13" font-weight="700" fill="' + k + '"');
  for (const t of Phase.meetings(z))
    if (t >= from && X(t) - b.x >= bx + 5)
      o += `<circle cx="${round1(X(t))}" cy="${mid}" r="6.500" fill="${C.bg}" stroke="${k}" stroke-width="2.500"/>`;
  return o;
};
const cueNumbers = () =>
  Object.fromEntries(
    piece.ev
      .filter(e => e.type === 'cue')
      .sort((a, b) => a.t - b.t)
      .map((e, i) => [e.id, i + 1]),
  );
const drawParts = (p, C, from = 0, to = 1e9) => {
  const V = visibleParts(),
    H = V.length * PART_HEIGHT,
    cn = cueNumbers(),
    T = totalTime();
  let o = '';
  if (!anyStaggered())
    for (const { s, t, e } of sectionSpans()) {
      if (t > to || e < from) continue;
      const x = p.edge(t);
      o += `<rect x="${round1(x)}" width="${round1((e >= T ? p.W : p.edge(e)) - x)}" height="${H}" fill="${SECTION_COLOURS[s.col]}" opacity="${C.tint}"/><path d="M${round1(x)} 0V${H}" stroke="${C.staff}"/>`;
    }
  else {
    /* the line between sections steps from part to part */ const L = V.map(l => sectionSpansFor(l.id)),
      X = t => (t >= T ? p.W : p.edge(t));
    sectionSpans().forEach(({ s, t, i }) => {
      const a = L.map(q => q[i]);
      if (a.every(q => q.t > to || q.e < from)) return;
      let d = '';
      const apart = a.some(q => Math.abs(q.t - t) > 0.05);
      a.forEach((q, v) => {
        const x = round1(X(q.t));
        o += `<rect x="${x}" y="${v * PART_HEIGHT}" width="${round1(X(q.e) - x)}" height="${PART_HEIGHT}" fill="${SECTION_COLOURS[s.col]}" opacity="${C.tint}"/>`;
        d += `${v ? 'H' : 'M'}${x}${v ? '' : ' 0'}V${(v + 1) * PART_HEIGHT}`;
      });
      o += `<path d="${d}" fill="none" stroke="${apart ? C.ink : C.staff}" stroke-width="${apart ? 2 : 1}"/>`;
    });
  }
  if (!p.linear) {
    let d = '';
    for (const q of sectionSpans()) {
      if (q.s.open) continue;
      const og = clockStart(q.t);
      for (let t = og + Math.ceil((Math.max(q.t, from) - og) / 5) * 5; t < Math.min(q.e, to); t += 5)
        d += `M${round1(p.x(t))} 0V${H}`;
    }
    o += `<path d="${d}" stroke="${C.line}" stroke-dasharray="1 5"/>`;
  } /* every five seconds, since the spacing isn't even */
  V.forEach((l, i) => (o += `<path d="M0 ${(i + 1) * PART_HEIGHT - 0.5}H${round1(p.W)}" stroke="${C.line}"/>`));
  const rank = { cue: 3, cloud: 1 };
  for (const e of piece.ev
    .filter(e => e.t < to && e.t + Math.max(e.d || 0, e.type === 'cue' ? 0.1 : 0.5) > from)
    .sort((a, b) => (rank[a.type] ?? 2) - (rank[b.type] ?? 2)))
    if (e.type === 'cue' || visibleIndex(e.lane) >= 0) o += `<g>${drawEvent(e, p, C, cn[e.id])}</g>`;
  /* say so where a part starts a section away from the others */
  if (anyStaggered() && (p.base > 2.2 || C === PRINT))
    V.forEach((l, v) =>
      sectionSpansFor(l.id).forEach((q, i) => {
        const at = sectionSpans()[i].t;
        if (!i || Math.abs(q.t - at) < 0.05 || q.t > to || q.t < from - 0.01) return;
        const x = p.edge(q.t),
          w = q.s.name.length * 7.2 + 14;
        o +=
          `<path d="M${round1(x)} ${v * PART_HEIGHT + PART_HEIGHT - 20}h${round1(w)}l7 9.500-7 9.500h${round1(-w)}z" fill="${SECTION_COLOURS[q.s.col]}"/>` +
          textAt(
            x + 6,
            v * PART_HEIGHT + PART_HEIGHT - 6,
            q.s.name,
            `font-size="13" font-weight="700" fill="${TAKES_DARK_TEXT[q.s.col] ? '#141216' : '#fff'}"`,
          );
      }),
    );
  return o;
};
/* The pulse everyone shares, under the timings: a tick for every beat where there's room, or nothing where there's no pulse */
const bandsHeight = C => (C === PRINT ? 84 : 98) /* height of the bands above the parts */,
  PRINT_TOP = 84 + 22; /* and on paper, with the row of cues under them */
/* The cues of one printed line. A name goes right of its triangle, or left if there's no room, or else below. */
const drawCueRow = (p, from, to) => {
  const T = totalTime(),
    left = p.edge(from),
    right = to >= T ? p.W : p.edge(to),
    cn = cueNumbers(),
    cues = piece.ev
      .filter(e => e.type === 'cue' && e.t >= from - 0.01 && e.t < to - 0.01)
      .sort((a, b) => a.t - b.t)
      .map(e => ({ e, x: Math.max(p.edge(e.t), left + 9) }));
  let used = left;
  const below = []; /* how far along each row under this one is taken */
  return cues
    .map(({ e, x }, i) => {
      const ink = `font-size="14" font-weight="700" fill="${PRINT.ink}"`,
        words = cn[e.id] + (e.text ? '  ' + e.text : ''),
        w = textWidth(words, 14, true),
        limit = (cues[i + 1]?.x ?? right + 9) - 13;
      let o = `<path d="M${round1(x - 9)} 87h18l-9 15z" fill="${PRINT.ink}"/>`;
      if (x + 13 + w <= limit) {
        o += textAt(x + 13, 100, words, ink);
        used = x + 13 + w;
      } else if (x - 13 - w >= used + 4) {
        o += textAt(x - 13, 100, words, ink + ' text-anchor="end"');
        used = x + 9;
      } else {
        const at = Math.min(x + 6, right - 4 - w);
        let row = 0;
        while (below[row] > at) row++;
        below[row] = at + w + 8;
        o += textAt(
          at,
          PRINT_TOP + 16 + row * 18,
          words,
          `${ink} stroke="${PRINT.bg}" stroke-width="4" paint-order="stroke"`,
        );
        used = x + 9;
      }
      return o;
    })
    .join('');
};
const drawPulse = (p, C, from, to) => {
  const T = totalTime(),
    y = 62,
    h = bandsHeight(C) - y,
    base = y + (h > 30 ? 22 : 15);
  let o = '',
    d = '';
  const lab = (x, room, q) => {
    if (!q.bpm)
      return room > 66 ? textAt(x + 7, base, 'No pulse', `font-size="13" fill="${C.mute}" pointer-events="none"`) : '';
    const n = String(q.bpm);
    if (room > 70)
      return `<g pointer-events="none">${noteheadAt(24, x + 12, base - 3, 5.5, C.ink)}<path d="M${round1(stemX(x + 12, 1, 5.5))} ${base - 4}v-13" stroke="${C.ink}"/>${textAt(x + 20, base, '= ' + n, `font-size="14" font-weight="700" fill="${C.ink}"`)}</g>`;
    return room > n.length * 8 + 6
      ? textAt(x + 4, base, n, `font-size="13" font-weight="700" fill="${C.ink}" pointer-events="none"`)
      : '';
  };
  for (const q of spans()) {
    if (q.t > to || q.e < from) continue;
    const x = p.edge(q.t),
      z = q.e >= T - 0.01 ? p.W : p.edge(q.e),
      w = z - x,
      on = C === SCREEN && selected?.k === 'pulse' && selected.id === q.sec && selected.i === q.i;
    o += `<rect data-pulse="${esc(q.sec)}|${q.i}" x="${round1(x)}" y="${y}" width="${round1(w)}" height="${h}" fill="${q.bpm ? C.ink : C.bg}" fill-opacity="${q.bpm ? 0.1 : 0}"/><path d="M${round1(x)} ${y}v${h}" stroke="${C.staff}" pointer-events="none"/>`;
    if (on)
      o += `<rect x="${round1(x + 1.5)}" y="${y + 1.5}" width="${round1(Math.max(1, w - 3))}" height="${h - 3}" fill="none" stroke="${C.hot}" stroke-width="2.500" pointer-events="none"/>`;
    if (C === PRINT) {
      const a = Math.max(x, p.edge(from));
      o += lab(a, Math.min(z, to >= T ? p.W : p.edge(to)) - a, q);
    } else if (q.o === q.t || w > 300) o += lab(x, w, q);
    if (C === SCREEN) for (let v = x + 700; v < z - 90; v += 700) o += lab(v, z - v, q);
    if (q.bpm) {
      const b = 60 / q.bpm;
      if (w / ((q.e - q.t) / b) >= 5)
        for (
          let k = Math.ceil((Math.max(q.t, from) - q.o) / b - 0.01), t;
          (t = q.o + k * b) < Math.min(q.e, to) - 0.01;
          k++
        )
          d += `M${round1(p.x(t))} ${y + h}v-${h > 30 ? 8 : 5}`;
    }
  }
  return (
    o +
    `<path d="${d}" stroke="${C.ink}" stroke-width="1.200" pointer-events="none"/><path d="M0 ${y + h - 0.5}H${round1(p.W)}M0 ${y + 0.5}H${round1(p.W)}" stroke="${C.line}" pointer-events="none"/>`
  );
};
const drawBands = (p, C, from = 0, to = 1e9) => {
  let o = drawPulse(p, C, from, to) + (C === PRINT ? drawCueRow(p, from, to) : '');
  const T = totalTime(),
    right = to >= T ? p.W : p.edge(to),
    g = [5, 10, 15, 30, 60, 120].find(g => g * p.base >= 52) || 120;
  for (const { s, t, e } of sectionSpans()) {
    if (t > to || e < from) continue;
    const x = p.edge(t),
      w = (e >= T ? p.W : p.edge(e)) - x,
      on = selected?.k === 'sec' && selected.id === s.id && C === SCREEN,
      f = TAKES_DARK_TEXT[s.col] ? '#141216' : '#fff';
    o += `<rect data-sec="${esc(s.id)}" x="${round1(x)}" y="0" width="${round1(w)}" height="38" fill="${SECTION_COLOURS[s.col]}"/>`;
    if (on)
      o += `<rect x="${round1(x + 2)}" y="2" width="${round1(Math.max(1, w - 4))}" height="34" fill="none" stroke="${f}" stroke-width="2.500" pointer-events="none"/><path d="M${round1(x + w - 13)} 12v14M${round1(x + w - 8)} 12v14" stroke="${f}" stroke-width="2" pointer-events="none"/>`;
    /* the stretch of this section on this line, and what fits in it */
    const paper = C === PRINT,
      wide = t => (paper ? textWidth(t, 15, true) : t.length * 8.6),
      a = paper ? Math.max(x, p.edge(from)) : x,
      b = paper ? Math.min(x + w, right) : x + w,
      room = b - a - 12,
      names = paper && from > t + 0.5 ? [s.name + ' (cont.)', s.name] : [s.name];
    let name = names.find(t => wide(t) <= room) || s.name;
    while (wide(name) > room && name.length > 2) name = name.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
    if (wide(name) <= room)
      o += textAt(a + 7, 24, name, `font-size="15" font-weight="700" fill="${f}" pointer-events="none"`);
    if (e <= to + 0.01 && room > wide(name) + (s.open ? 108 : 58))
      o += textAt(
        b - (on ? 20 : 10),
        24,
        (s.open ? 'about ' : '') + formatTime(s.d),
        `font-size="14" text-anchor="end" fill="${f}" pointer-events="none"`,
      );
  }
  let last = -99,
    fine = '';
  for (const q of sectionSpans()) {
    if (q.t > to || q.e < from) continue;
    const x0 = p.edge(q.t),
      z = q.e >= T ? p.W : p.edge(q.e);
    if (q.s.open) {
      const v = C === PRINT && from > q.t ? p.edge(from) : x0,
        w = (C === PRINT ? Math.min(z, right) : z) - v,
        t = ['Open: play until the conductor moves on', 'Until the conductor moves on', 'Open'].find(
          t => t.length * 7 + 22 < w,
        );
      o += `<path d="M${round1(x0)} 38v24" stroke="${C.mute}" pointer-events="none"/>`;
      if (t) o += textAt(v + 6, 55, t, `font-size="13" font-weight="700" fill="${C.ink}" pointer-events="none"`);
      if (w > 44 && z <= right + 1)
        o += `<path d="M${round1(z - 15)} 45l9 5.500-9 5.500z" fill="${C.ink}" pointer-events="none"/>`;
      last = z - 46;
      continue;
    }
    const og = clockStart(q.t),
      st = p.linear ? g : 1;
    for (
      let t = og + Math.ceil((Math.max(q.t, from - st) - og) / st - 1e-6) * st;
      t < Math.min(q.e - 1e-6, to);
      t += st
    ) {
      const x = p.x(t),
        big = p.linear || Math.round(t - og) % 5 === 0;
      if (!big && p.s(t) < 5) continue;
      fine += `M${round1(x)} 38v${big ? 8 : 4}`;
      if (
        (big || (p.s(t) > 70 && p.x(og + (Math.floor(Math.round(t - og) / 5) + 1) * 5) - x >= 46)) &&
        x - last >= 46 &&
        (C !== PRINT || (x >= p.edge(from) - 1 && x + 38 <= right)) &&
        (x + 34 < z || !sectionSpans()[q.i + 1]?.s.open)
      ) {
        o += textAt(x + 4, 56, clockTime(t + 1e-6), `font-size="13" fill="${C.mute}" pointer-events="none"`);
        last = x;
      }
    }
  }
  return o + `<path d="${fine}" stroke="${C.mute}" pointer-events="none"/>`;
};
