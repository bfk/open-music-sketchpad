/* When things happen: the shared pulse, written notes and loops, and the room each needs on the page. */
let spansKey = '',
  spansValue = [];
const spans = () => {
  const k = piece.sections.map(q => q.id + q.d + q.pulse.map(p => p.at + '/' + p.bpm)).join('|');
  if (k !== spansKey) {
    spansKey = k;
    spansValue = Tempo.spans(piece.sections);
  }
  return spansValue;
};
const pulseAt = t => Tempo.at(spans(), t);
const meterOf = e => Notation.meter(e.meter) || Notation.meter('4/4'); /* the time signature its text is written in */
/* Notes that start where there's no pulse are in free time: spread over the length they're given, with no measures. e.fix is the note editor's own steady spacing. */
const isFree = e => (e.fix ? !!e.free : !pulseAt(e.t));
const layoutMeter = e => {
  const M = meterOf(e);
  if (!isFree(e)) return M;
  const n = e.fill || e.bars || 1;
  return { ...M, free: true, bar: M.bar * n, beats: Array.from({ length: n }, () => M.beats).flat() };
};
const measureCount = e => (isFree(e) ? 1 : e.fill || e.bars);
/* seconds from the start of a staff to a given tick */
const tickTimes = e => {
  if (e.fix) return q => q * e.fix;
  if (isFree(e)) {
    const k = e.d / (meterOf(e).bar * (e.fill || e.bars));
    return q => q * k;
  }
  const sp = spans();
  return q => Tempo.after(sp, e.t, q / 24) - e.t;
};
/* a loop at a steady speed for Phase to work on, and the way from there to seconds in the score and back */
const steadyLoop = e => {
  const sp = spans(),
    b = Tempo.lead(sp, e.t),
    k = 60 / b;
  return {
    z: { ...e, bpm: b, d: Tempo.quarters(sp, e.t, e.t + e.d) * k },
    real: t => Tempo.after(sp, e.t, t / k) - e.t,
    nom: t => Tempo.quarters(sp, e.t, e.t + t) * k,
  };
};
/* Change a loop between eighths and sixteenths without changing how it sounds. Going to eighths, notes in between move to the nearest one. */
const setLoopUnit = (e, unit) => {
  if ((e.unit || 8) === unit) return;
  const finer = unit === 16,
    scale = n => (finer ? n * 2 : Math.round(n / 2));
  const steps = Math.max(2, scale(e.steps));
  e.on = [...new Set(e.on.map(s => (finer ? s * 2 : Math.floor(s / 2))))].filter(s => s < steps).sort((a, b) => a - b);
  e.lens = e.lens.map(n => Math.max(1, scale(n)));
  e.steps = steps;
  if (e.measure) e.measure = Math.max(2, scale(e.measure));
  if (finer) e.unit = 16;
  else delete e.unit;
};
const loopMeetings = (e, limit = e.d) => {
  const q = steadyLoop(e);
  return Phase.meetings(q.z, q.nom(limit)).map(q.real);
};
const staffCache = new Map(),
  parsedStaff = e => {
    const k = e.meter + '|' + e.abc;
    if (!staffCache.has(k)) {
      if (staffCache.size > 300) staffCache.clear();
      const n = Notation.parse(e.abc, meterOf(e).bar);
      staffCache.set(k, { n, l: Notation.layout(n, meterOf(e)) });
    }
    return staffCache.get(k);
  };
const fixStaff = e => {
  const M = meterOf(e),
    t = parsedStaff(e).n.reduce((a, n) => a + n.len, 0),
    was = e.fill;
  e.bars = Math.max(1, e.bars || 1);
  e.fill = Math.max(e.bars, Math.ceil(t / M.bar - 1e-6));
  if (isFree(e)) {
    if (was && was !== e.fill) e.d = round1((e.d * e.fill) / was);
    e.d = clamp(e.d || 4, 1, Math.max(1, totalTime() - e.t));
  } else {
    e.t = Tempo.snap(spans(), e.t);
    e.d = Math.round(tickTimes(e)(e.fill * M.bar) * 100) / 100;
  }
  return e;
};
/* loops and staves start on a beat, so that the conductor can bring them in */
const settleEvent = e => {
  if (e.go) {
    const o = sectionOf(e);
    if (o.s.open && CAN_KEEP_GOING.includes(e.type)) {
      if (e.type === 'loop') e.t = Tempo.snap(spans(), e.t);
      e.d = Math.max(1, Math.round((o.e - e.t) * 100) / 100);
      return e;
    }
    delete e.go;
  }
  if (e.type === 'staff') fixStaff(e);
  else if (e.type === 'loop') {
    e.t = Tempo.snap(spans(), e.t);
    e.d = Math.max(1, Math.min(e.d, Math.round((totalTime() - e.t) * 100) / 100));
  }
  return e;
};
/* how many lines a part's staves have, and 0 for five lines or the number of lines where pitch is rough */
const linesOf = L => L.lines || (L.clef ? 5 : 1),
  roughLines = (e, L = partById(e.lane)) => {
    const n = e.lines || linesOf(L);
    return n === 5 ? (L.clef ? 0 : 1) : n;
  };
const LINE_NAMES = { 2: ['Low', 'High'], 3: ['Low', 'Middle', 'High'] },
  LINE_PITCHES = { 1: [62], 2: [50, 74], 3: [50, 62, 74] },
  lineOfPitch = (m, n) => (n === 1 ? 0 : n === 2 ? +(m >= 62) : m < 56 ? 0 : m < 68 ? 1 : 2);
const FIVE_LINES = [5, 'Five lines: exact pitch'],
  FEWER_LINES = [
    [3, 'Three lines: high, middle, low'],
    [2, 'Two lines: high, low'],
    [1, 'One line: rhythm only'],
  ];
/* rewrite a staff's notes when it changes between exact and rough pitch */
const changeLines = (e, L, to) => {
  const was = roughLines(e, L),
    M = meterOf(e).bar,
    n = Notation.parse(e.abc, M),
    now = to === 5 ? 0 : to;
  if (now === was || !n.some(q => q.p.length)) return;
  const sec = sectionOf(e).s;
  let o;
  if (now && !was) o = Notation.roughen(n, now);
  else if (now)
    o = n.map(q => ({
      ...q,
      p: q.p.map(z => ({
        st: Notation.LINES[now][
          was > 1 ? Math.round((Notation.level(z.st, was) / (was - 1)) * (now - 1)) : (now - 1) >> 1
        ],
        ac: 0,
      })),
    }));
  else
    o = n.map(q => ({
      ...q,
      p: q.p.map(z =>
        Notation.plain(
          snapToPitches(
            L.lo + (L.hi - L.lo) * (was > 1 ? 0.17 + (0.66 * Notation.level(z.st, was)) / (was - 1) : 0.5),
            sec,
          ),
        ),
      ),
    }));
  e.abc = Notation.write(o, M);
};
const STAFF_SPACE = 6.5; /* staff space, in drawing units */
/* a staff's bars as laid out for the current reading, unfinished bars filled with rests */
const measureCache = new Map(),
  measuresOf = (e, n = e.fill || e.bars) => {
    const fr = isFree(e),
      R = roughLines(e),
      k = [e.meter, e.abc, n, fr ? 1 : 0, R, e.heads || '', reading ? reading.dm + '/' + reading.ds : ''].join('|');
    if (!measureCache.has(k)) {
      if (measureCache.size > 400) measureCache.clear();
      const M = layoutMeter({ ...e, fill: n }),
        N = fr ? 1 : n,
        src = parsedStaff(e).n,
        q = R ? Notation.rough(src, R) : reading ? Notation.transpose(src, reading.dm, reading.ds) : src,
        l = Notation.layout(fr ? q : Notation.fill(q, M, N), M),
        o = Array.from({ length: N }, () => []);
      for (const q of l) if (e.heads) q.x = true;
      for (const q of l) o[Math.min(N - 1, Math.floor(q.t / M.bar + 1e-6))].push(q);
      measureCache.set(k, o);
    }
    return measureCache.get(k);
  };
/* one bar's notes with times counted from its barline, keeping beam groups intact */
const localMeasure = (b, t0) => {
  const c = b.map(n => ({ ...n, t: n.t - t0 }));
  b.forEach((n, i) => {
    if (n.beam) c[i].beam = n.beam.map(q => c[b.indexOf(q)]).filter(Boolean);
  });
  return c;
};
const isResting = b => b.every(n => !n.p.length) && (b.length === 1 || b.every(n => n.auto));
const minimumWidth = (e, L) =>
  e.type === 'chord'
    ? L?.clef
      ? 110
      : 40
    : e.type === 'loop'
      ? e.steps > LONGEST_BOXED
        ? 240
        : (L?.clef ? 44 : 14) + e.steps * 14 + 90
      : e.type === 'cell'
        ? Math.max(e.notes.length * 17 + 48, L?.clef ? (e.text || '').length * 6.8 + 16 : 0) + 28
        : e.type === 'poem'
          ? clamp(
              Math.max(
                ...String(e.text)
                  .split('\n')
                  .map(q => q.length),
              ) *
                7.3 +
                18,
              60,
              300,
            )
          : 0;
/* The time map: written notes get the room the engraver asks for, across all staves at once, and everything else follows */
const makeTimeMap = (perSec, lanes, evL = piece.ev, T = totalTime(), g = STAFF_SPACE, read = null) => {
  if (!Engrave.on) return TimeMap.line(T, perSec);
  const rods = [],
    cov = [],
    bars = new Map(),
    pads = new Map(),
    key = t => Math.round(t * 100),
    was = reading;
  try {
    for (const e of evL) {
      const L = lanes.find(l => l.id === e.lane);
      if (!L) continue;
      if (e.type !== 'staff') {
        const w = minimumWidth(e, L);
        if (w && g === STAFF_SPACE) rods.push({ a: e.t, b: Math.min(T, e.t + e.d), w });
        continue;
      }
      if (read) reading = read(L);
      const M = layoutMeter(e),
        f = tickTimes(e);
      cov.push([e.t, e.t + e.d]);
      measuresOf(e).forEach((b, i) => {
        const t0 = i * M.bar,
          t = e.t + f(t0),
          k = key(t) + '|' + e.meter + (M.free ? '|' + e.id : '');
        if (!bars.has(k)) bars.set(k, { t, z: e.t + f(t0 + M.bar), at: q => e.t + f(t0 + q), st: [] });
        if (!i && roughLines(e, L) > 1 && !e.fix) bars.get(k).names = true;
        if (!isResting(b))
          bars.get(k).st.push({
            items: localMeasure(b, i * M.bar),
            clef: roughLines(e, L) ? 'treble' : clefFor(L),
            one: roughLines(e, L),
          });
      });
    }
  } finally {
    reading = was;
  }
  const rooms = [...bars.values()].map(b => ({
    ...b,
    r: (q => (b.names ? { ...q, before: q.before + 6.5 } : q))(Engrave.room(b.st)),
  }));
  for (const b of rooms) pads.set(key(b.t), Math.max(pads.get(key(b.t)) || 0, b.r.before * g));
  for (const b of rooms) {
    const on = b.r.at.map(b.at);
    b.r.gap.forEach((w, i) => rods.push({ a: on[i], b: on[i + 1], w: w * g }));
    if (b.names && b.t > 0.05) rods.push({ a: Math.max(0, b.t - 1), b: b.t, w: (b.r.before + 1) * g });
    rods.push({ a: on.at(-1), b: Math.min(T, b.z), w: b.r.after * g + (pads.get(key(b.z)) || g * 1.2) });
    if (on[0] > b.t + 0.005) rods.push({ a: b.t, b: on[0], w: g * 1.5 });
  }
  return TimeMap.stretch(
    T,
    perSec,
    rods,
    cov,
    [...pads].map(([k, w]) => [k / 100, w]),
  );
};
