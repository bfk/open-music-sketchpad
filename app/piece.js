/* ---------- example piece ---------- */
const defaultParts = () => [
  { id: 'p1', name: 'Part 1', who: '', kind: 'pitch', clef: 'treble', lo: 67, hi: 88 },
  { id: 'p2', name: 'Part 2', who: '', kind: 'pitch', clef: 'treble', lo: 57, hi: 77 },
  { id: 'p3', name: 'Part 3', who: '', kind: 'pitch', clef: 'bass', lo: 45, hi: 65 },
  { id: 'p4', name: 'Part 4', who: '', kind: 'pitch', clef: 'bass', lo: 36, hi: 57 },
  { id: 'pe', name: 'Percussion', who: '', kind: 'perc', clef: '', lo: 40, hi: 90 },
  { id: 'ke', name: 'Keyboard', who: '', kind: 'keys', clef: 'treble', lo: 48, hi: 86 },
  { id: 'vo', name: 'Voice', who: '', kind: 'voice', clef: '', lo: 48, hi: 72 },
  { id: 'el', name: 'Electronics', who: '', kind: 'tape', clef: '', lo: 40, hi: 80 },
];
/* Parts split into sub-parts share a grp, so they print together */
const groupOf = l => l.grp || l.id;
const partGroups = () =>
  [...new Set(piece.lanes.map(groupOf))].map(g => {
    const ls = piece.lanes.filter(l => groupOf(l) === g);
    return { id: g, ls, name: ls.map(l => l.name).join(', ') };
  });
const examplePiece = () => {
  const S = {
    v: Format.VERSION,
    title: 'Example: ten minutes',
    by: '',
    seed: 1,
    updated: 0,
    lanes: defaultParts(),
    sections: [
      {
        id: 'a',
        name: 'Breath',
        d: 100,
        pulse: [{ at: 0, bpm: null }],
        pcs: [2, 4, 9, 11],
        col: 0,
        note: 'Hardly there. Enter one at a time.',
      },
      {
        id: 'b',
        name: 'Gathering',
        d: 110,
        pulse: [{ at: 0, bpm: null }],
        pcs: [2, 4, 5, 9, 11],
        col: 1,
        note: 'Follow nobody.',
      },
      {
        id: 'c',
        name: 'Swarm',
        d: 120,
        pulse: [{ at: 0, bpm: null }],
        pcs: [0, 1, 3, 6, 7, 10],
        col: 2,
        note: 'Dense, quiet, quick.',
      },
      {
        id: 'd',
        name: 'Interlock',
        d: 130,
        pulse: [{ at: 0, bpm: 88 }],
        pcs: [2, 5, 7, 9, 0],
        col: 3,
        note: 'Count your own loop. Drift apart, then meet.',
      },
      {
        id: 'e',
        name: 'Dispersal',
        d: 140,
        pulse: [
          { at: 0, bpm: 88 },
          { at: 70, bpm: 72 },
        ],
        pcs: [2, 4, 9],
        col: 4,
        note: 'Leave when your line is done.',
      },
    ],
    ev: [],
  };
  const e = (type, lane, t, d, o) => S.ev.push({ id: uid(), type, lane, t, d, ...o });
  e('cue', '', 0, 0, { text: '' });
  e('sample', 'el', 0, 70, { text: 'Room tone', gain: 0.5 });
  e('hold', 'p4', 14, 60, { y: 0.75, shape: 'swell' });
  e('hold', 'p2', 34, 56, { y: 0.6, shape: 'cresc' });
  e('poem', 'vo', 48, 20, { text: 'Someone has left\na light on' });
  e('chord', 'p3', 92, 17, { notes: [50, 57, 59, 64], text: 'Pick one', shape: 'swell' });
  e('chord', 'ke', 330, 14, { notes: [50, 57, 62, 65, 69], text: '', shape: 'dim' });
  e('line', 'p1', 62, 46, {
    pts: [
      [0, 0.8],
      [0.2, 0.62],
      [0.4, 0.7],
      [0.62, 0.36],
      [0.8, 0.45],
      [1, 0.2],
    ],
  });
  e('cue', '', 100, 0, { text: '' });
  e('cell', 'p2', 106, 48, { notes: [62, 64, 69, 71, 65], speed: 1, text: 'Any order' });
  e('cell', 'p1', 124, 56, { notes: [74, 76, 81, 77], speed: 1, text: 'Any order, with silences' });
  e('line', 'p4', 112, 78, {
    pts: [
      [0, 0.9],
      [0.25, 0.7],
      [0.5, 0.76],
      [0.75, 0.4],
      [1, 0.5],
    ],
  });
  e('cloud', 'pe', 130, 70, { y0: 0.2, y1: 0.85, dens: 1.2, mark: 'dot' });
  e('poem', 'vo', 176, 24, { text: 'and the river keeps\ncounting its stones' });
  e('hold', 'el', 160, 50, { y: 0.6, shape: 'cresc' });
  e('cue', '', 210, 0, { text: '' });
  e('cloud', 'ke', 212, 100, { y0: 0.1, y1: 0.9, dens: 3, mark: 'dot' });
  e('cloud', 'p1', 222, 84, { y0: 0.1, y1: 0.6, dens: 2.5, mark: 'dash' });
  e('cloud', 'pe', 240, 76, { y0: 0.1, y1: 0.9, dens: 4, mark: 'x' });
  e('line', 'p2', 236, 70, {
    pts: [
      [0, 0.2],
      [0.15, 0.7],
      [0.3, 0.3],
      [0.5, 0.85],
      [0.7, 0.3],
      [0.85, 0.6],
      [1, 0.1],
    ],
  });
  e('cell', 'p4', 250, 60, { notes: [36, 39, 42, 43], speed: 2, text: 'Fast, very quiet' });
  e('sample', 'el', 300, 34, { text: 'River, reversed', gain: 0.7 });
  e('cue', '', 330, 0, { text: 'All together' });
  const P = o => ({
    steps: 8,
    on: [0, 3, 6],
    groups: 2,
    mode: 'shift',
    every: 2,
    lens: [8, 9, 10, 11],
    unfold: 'none',
    ...o,
  });
  e('loop', 'p2', 332, 92.7, P({ notes: [62, 65, 69], unfold: 'build' }));
  e('loop', 'pe', 345, 98.2, P({ on: [0, 2, 5], notes: [60], groups: 3, mode: 'length', lens: [8, 9, 12] }));
  e('loop', 'p1', 372, 82, P({ notes: [74, 79, 81, 77], on: [0, 2, 4, 7], unfold: 'arch', every: 4 }));
  e('hold', 'p4', 332, 68, { y: 0.55, shape: 'swell' });
  e('hold', 'p4', 406, 52, { y: 0.8, shape: 'dim' });
  e('poem', 'vo', 442, 14, { text: 'Say it again,\nbut slower' });
  e('cue', '', 460, 0, { text: '' });
  e('line', 'p1', 466, 50, {
    pts: [
      [0, 0.3],
      [0.3, 0.45],
      [0.6, 0.2],
      [1, 0.05],
    ],
  });
  e('cloud', 'ke', 480, 90, { y0: 0.1, y1: 0.5, dens: 0.5, mark: 'dot' });
  e('hold', 'p4', 470, 54, { y: 0.8, shape: 'dim' });
  e('loop', 'p2', 468, 49.1, P({ notes: [64, 62, 69], groups: 2, mode: 'length', unfold: 'thin' }));
  e('hold', 'p3', 26, 64, { y: 0.4, shape: 'swell' });
  e('line', 'p3', 118, 66, {
    pts: [
      [0, 0.3],
      [0.3, 0.6],
      [0.55, 0.45],
      [0.8, 0.75],
      [1, 0.6],
    ],
  });
  e('cloud', 'p3', 234, 72, { y0: 0.2, y1: 0.8, dens: 1.5, mark: 'dash' });
  e('loop', 'p3', 352, 92.7, P({ notes: [50, 57, 53], on: [0, 4, 6], unfold: 'arch' }));
  e('cue', '', 530, 0, { text: 'In time' });
  for (const [l, abc] of [
    ['p1', '!pp!d6 e2 | f4 e2 d2 | e8 | d4 c4 | (A3 B c2 A2 | A8)'],
    ['p2', '!pp!A8 | A4 G2 F2 | G8 | F4 E4 | E8- | E8'],
    ['p3', '!pp!F,4 E,4 | D,4 C,4 | C,8 | D,4 A,,4 | C,8- | C,8'],
    ['p4', '!pp!D,,8 | D,,4 F,,4 | C,,8 | D,,4 A,,4 | A,,8- | A,,8'],
  ])
    e('staff', l, 530, 20, { abc, meter: '4/4', bars: 6 });
  e('poem', 'vo', 556, 26, { text: 'Leave the light on' });
  e('sample', 'el', 520, 76, { text: 'Room tone returns', gain: 0.4 });
  const W = {
    p1: ['Flute, Oboe, Violin', 6],
    p2: ['Clarinet, Alto sax, Violin', 5],
    p3: ['Viola, Tenor sax, Horn', 4],
    p4: ['Cello, Bassoon, Bass clarinet', 3],
    pe: ['Skin, wood, metal: any', 2],
    ke: ['Piano', 1],
    vo: ['Speaker', 1],
    el: ['Laptop'],
  };
  for (const l of S.lanes) [l.who, l.players] = W[l.id];
  return S;
};
const blankPiece = () => ({
  v: Format.VERSION,
  title: 'Untitled',
  by: '',
  seed: 1,
  updated: 0,
  lanes: defaultParts(),
  ev: [],
  sections: [
    {
      id: uid(),
      name: 'Section A',
      d: 120,
      pulse: [{ at: 0, bpm: null }],
      pcs: [0, 2, 3, 5, 7, 9, 10],
      col: 0,
      note: '',
    },
  ],
});

/* ---------- state ---------- */
let piece,
  currentId = null,
  atHome = true,
  selected = null,
  tool = 'select',
  playhead = 0,
  playing = false,
  undoSteps = [],
  redoSteps = [],
  dragging = null;
piece = blankPiece();
const totalTime = () => piece.sections.reduce((a, s) => a + s.d, 0);
/* What's on screen: lv is the level (whole, section or notes); focus is a part being worked on alone, or '' for all.
   P maps time to the drawing's own units, Z is how much the drawing is enlarged, PZ maps time to screen pixels. */
let viewLevel = 'whole',
  focusGroup = '',
  drawMap = null,
  screenMap = null,
  zoom = 1,
  mapsMadeFor = '';
const visibleParts = () =>
    focusGroup && piece.lanes.some(l => groupOf(l) === focusGroup)
      ? piece.lanes.filter(l => groupOf(l) === focusGroup)
      : piece.lanes,
  visibleIndex = id => visibleParts().findIndex(l => l.id === id);
const withAllParts = f => {
  const q = focusGroup;
  focusGroup = '';
  try {
    return f();
  } finally {
    focusGroup = q;
  }
};
const sectionSpans = () => {
  let t = 0;
  return piece.sections.map((s, i) => {
    const o = { s, i, t, e: t + s.d };
    t += s.d;
    return o;
  });
};
/* A part can start a section early or late: starts holds seconds either side of the section line, by part */
const anyStaggered = () => piece.sections.some(q => q.starts && Object.values(q.starts).some(Boolean));
const sectionSpansFor = id => {
  const a = sectionSpans(),
    b = a.map(o => o.t + ((o.i && o.s.starts?.[id]) || 0));
  for (let i = 1; i < a.length; i++) b[i] = clamp(b[i], b[i - 1] + 1, a[i].e - 1);
  return a.map((o, i) => ({ ...o, t: b[i], e: i < a.length - 1 ? b[i + 1] : o.e }));
};
const sectionAt = (t, id) => {
  const q = id && anyStaggered() ? sectionSpansFor(id) : sectionSpans();
  return q.find(o => t < o.e - 1e-6) || q.at(-1);
};
const sectionOf = e => sectionAt(e.t, e.lane);
/* An open section lasts until the conductor moves on, so its length is a guess and the stopwatch starts again after it */
const anyOpenSection = () => piece.sections.some(q => q.open),
  clockStart = t => {
    let o = 0;
    for (const q of sectionSpans()) if (q.s.open && q.e <= t + 0.01) o = q.e;
    return o;
  };
const clockTime = (t, ref = t) => formatTime(t - clockStart(ref)),
  totalLabel = () => (anyOpenSection() ? 'about ' : '') + formatTime(totalTime());
/* things that can keep going until the conductor moves on */
const CAN_KEEP_GOING = ['line', 'hold', 'cloud', 'cell', 'chord', 'loop', 'sample'];
const reachesSectionEnd = (e, k = 0.15) => {
  const o = sectionOf(e);
  return !!o.s.open && CAN_KEEP_GOING.includes(e.type) && e.t + e.d >= o.e - (o.e - o.t) * k;
};
const partById = id => piece.lanes.find(l => l.id === id),
  partIndex = id => piece.lanes.findIndex(l => l.id === id);
const eventById = id => piece.ev.find(e => e.id === id);
let beforeEdit = null;
const beginEdit = () => {
  beforeEdit = JSON.stringify(piece);
};
const endEdit = () => {
  const n = JSON.stringify(piece);
  if (beforeEdit && beforeEdit !== n) {
    undoSteps.push(beforeEdit);
    if (undoSteps.length > 200) undoSteps.shift();
    redoSteps = [];
    if (selected?.k === 'ev') {
      const a = eventById(selected.id),
        b = a?.gen && JSON.parse(beforeEdit).ev.find(e => e.id === a.id);
      if (b && JSON.stringify(a) !== JSON.stringify(b)) delete a.gen;
    }
    /* touched by hand, so 'Try another' leaves it alone */ keepWork();
  }
  beforeEdit = null;
  redraw();
};
const makeEdit = f => {
  beginEdit();
  f();
  endEdit();
};
const keepWork = () => {
  piece.updated = Date.now();
  if (currentId) {
    Lib.put({
      id: currentId,
      kind: 'piece',
      title: piece.title,
      updated: piece.updated,
      len: totalTime(),
      json: JSON.stringify(piece),
      ...repoLink(),
    });
    Lib.keepHistory(currentId, undoSteps, redoSteps);
  }
};
const stepHistory = (a, b) => {
  if (!a.length) return;
  b.push(JSON.stringify(piece));
  piece = JSON.parse(a.pop());
  if (
    (selected?.k === 'ev' && !eventById(selected.id)) ||
    (selected?.k === 'sec' && !piece.sections.some(s => s.id === selected.id))
  )
    selected = null;
  keepWork();
  redraw();
  showPanel();
};
let messageTimer;
const showMessage = t => {
  $('msg').textContent = t;
  $('msg').hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => ($('msg').hidden = true), 3500);
};
