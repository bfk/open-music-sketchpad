/* ---------- the piece being worked on: its parts, sections and events, and undo ---------- */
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
      home: 0,
      col: 0,
      note: '',
    },
  ],
});

/* ---------- state ---------- */
let piece,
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
/* What's on screen: viewLevel is whole, section or notes, and focusGroup is a part being worked on alone, or '' for all.
   drawMap maps time to the drawing's own units, zoom is how much the drawing is enlarged, screenMap maps time to screen pixels. */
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
    /* touched by hand, so 'Try another' leaves it alone */
    workChanged();
  }
  beforeEdit = null;
  redraw();
};
const makeEdit = f => {
  beginEdit();
  f();
  endEdit();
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
  workChanged();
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
