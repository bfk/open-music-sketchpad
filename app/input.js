/* Drawing, selecting and dragging on the score. */
const TOOLS = [
  ['select', 'Select', '<path d="M9 2v15l4-4 3 6 2.500-1.200-3-6H21z" fill="currentColor"/>'],
  ['line', 'Line', '<path d="M3 15C8 0 11 22 16 9s5-4 9-5"/>'],
  ['hold', 'Held', '<path d="M2 10 14 5l12 5-12 5z" fill="currentColor"/>'],
  [
    'cloud',
    'Cloud',
    '<g fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="11" cy="5" r="2"/><circle cx="14" cy="14" r="2"/><circle cx="20" cy="8" r="2"/><circle cx="25" cy="15" r="2"/></g>',
  ],
  [
    'cell',
    'Cell',
    '<path d="M2 3h15v14H2zM17 10h9"/><circle cx="7" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="8" r="1.500" fill="currentColor"/>',
  ],
  [
    'chord',
    'Chord',
    '<ellipse cx="8" cy="16" rx="3.500" ry="2.500"/><ellipse cx="8" cy="10" rx="3.500" ry="2.500"/><ellipse cx="8" cy="4" rx="3.500" ry="2.500"/><path d="M15 10h11"/>',
  ],
  ['loop', 'Loop', '<path d="M2 10h4c5 0 5-7 9-7s5 7 11 7M6 10c5 0 5 7 9 7s5-7 9-7"/>'],
  [
    'staff',
    'Notes',
    '<path d="M2 4h24M2 8h24M2 12h24M2 16h24" stroke-width="1"/><ellipse cx="11" cy="14" rx="3" ry="2.200" fill="currentColor"/><path d="M14 14V3"/>',
  ],
  ['poem', 'Poem', '<path d="M4 3v14M9 5h15M9 10h11M9 15h14"/>'],
  ['sample', 'Sample', '<path d="M3 8v4M7 5v10M11 2v16M15 6v8M19 4v12M23 8v4"/>'],
  ['cue', 'Cue', '<path d="M8 3h12l-6 10z" fill="currentColor"/><path d="M14 13v6"/>'],
  ['note', 'Text', '<path d="M7 4h14M14 4v13"/>'],
];
/* Pointing, drawing, writing notes, and everything around the notes */
const TOOL_BREAKS = ['line', 'cell', 'poem'];
$('tools').innerHTML = TOOLS.map(
  t =>
    `${TOOL_BREAKS.includes(t[0]) ? '<i></i>' : ''}<button data-tool="${t[0]}"><svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${t[2]}</svg>${t[1]}</button>`,
).join('');
const setTool = t => {
  tool = t;
  for (const b of $('tools').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.tool === t);
  $('score').classList.toggle('drawing', t !== 'select');
};
$('tools').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  setTool(b.dataset.tool);
  const h = {
    line: 'Draw a line across a part',
    hold: 'Drag along a part',
    cloud: 'Drag out a rectangle',
    cue: 'Tap where the conductor cues',
  }[tool];
  if (h) showMessage(h);
  else if (tool !== 'select') showMessage('Drag along a part, or tap');
};
const makeEvent = (type, L, t, d, y, y1, pts) => {
  const s = sectionAt(t).s,
    e = {
      id: uid(),
      type,
      lane: type === 'cue' ? '' : L.id,
      t: round1(t),
      d: type === 'cue' ? 0 : round1(Math.max(1, d)),
    };
  if (type === 'line') e.pts = pts;
  if (type === 'hold') Object.assign(e, { y, shape: 'swell' });
  if (type === 'cloud')
    Object.assign(e, { y0: Math.min(y, y1), y1: Math.max(y, y1), dens: 1.5, mark: L.kind === 'perc' ? 'x' : 'dot' });
  if (type === 'cell') Object.assign(e, { notes: pickPitches(s, L, 5), speed: 1, text: 'Any order' });
  if (type === 'chord')
    Object.assign(e, {
      notes: chordVoicing(s, L),
      text: L.kind === 'pitch' || L.kind === 'voice' ? 'Pick one' : '',
      shape: 'swell',
    });
  if (type === 'staff') {
    const q = piece.ev.find(x => x.type === 'staff' && x.t <= t + 4 && x.t + x.d > t - 4 && x.lane !== L.id);
    Object.assign(e, { abc: '', meter: q?.meter || '4/4' });
    if (q && Math.abs(q.t - t) < 4) e.t = q.t;
    e.bars =
      q && e.t === q.t
        ? q.fill || q.bars
        : Math.max(1, Math.round((Tempo.quarters(spans(), e.t, e.t + d) * 24) / meterOf(e).bar));
    fixStaff(e);
  }
  if (type === 'loop')
    Object.assign(e, {
      steps: 8,
      on: [0, 3, 6],
      notes: pickPitches(s, L, 3),
      groups: 2,
      mode: 'shift',
      every: 4,
      lens: [8, 9, 10, 11],
      unfold: 'none',
    });
  if (type === 'poem') e.text = 'New line';
  if (type === 'sample') Object.assign(e, { text: 'Sample', gain: 0.7 });
  if (type === 'cue' || type === 'note') e.text = '';
  return e;
};
/* a chord to start from: every other pitch of the section's field, from low in the part */
const chordVoicing = (s, L, n = L.kind === 'keys' ? 4 : 3, at = 0.2) => {
  const a = [];
  for (let m = L.lo; m <= L.hi; m++) if (s.pcs.includes(m % 12)) a.push(m);
  const k = a.length > n * 2 ? 2 : 1,
    i = Math.floor(Math.max(0, a.length - (n - 1) * k) * at),
    o = Array.from({ length: n }, (_, q) => a[i + q * k]).filter(m => m !== undefined);
  return o.length ? o : [Math.round((L.lo + L.hi) / 2)];
};
const pickPitches = (s, L, n, r = Math.random) => {
  const a = [];
  for (let m = L.lo; m <= L.hi; m++) if (s.pcs.includes(m % 12)) a.push(m);
  if (!a.length) a.push(Math.round((L.lo + L.hi) / 2));
  const st = Math.floor(r() * Math.max(1, a.length - n));
  return a.slice(st, st + n).sort(() => r() - 0.5);
};
const snapToPitches = (m, s) => {
  if (!s.pcs.length) return m;
  let b = m,
    bd = 99;
  for (let q = Math.floor(m) - 6; q <= m + 7; q++)
    if (s.pcs.includes(((q % 12) + 12) % 12) && Math.abs(q - m) < bd) ((bd = Math.abs(q - m)), (b = q));
  return b;
};
const simplifyLine = (p, tol) => {
  if (p.length < 3) return p;
  let i = 0,
    m = 0;
  const [a, b] = [p[0], p.at(-1)];
  for (let k = 1; k < p.length - 1; k++) {
    const u = (p[k][0] - a[0]) / (b[0] - a[0] || 1),
      d = Math.abs(p[k][1] - (a[1] + u * (b[1] - a[1])));
    if (d > m) ((m = d), (i = k));
  }
  return m > tol ? [...simplifyLine(p.slice(0, i + 1), tol).slice(0, -1), ...simplifyLine(p.slice(i), tol)] : [a, b];
};

/* ---------- pointer ---------- */
/* select something, and on a staff the note under the finger too */
const selectAt = (ev, e) => {
  selected = { k: 'ev', id: ev.id };
  if (ev.type === 'staff' && viewLevel === 'notes') {
    const x = screenMap.x(pointerAt(e).t),
      f = tickTimes(ev);
    let t = 0,
      b = -1,
      bd = 26;
    parsedStaff(ev).n.forEach((n, i) => {
      const d = Math.abs(screenMap.x(ev.t + f(t)) - x);
      if (d < bd) ((bd = d), (b = i));
      t += n.len;
    });
    noteEditor.id = ev.id;
    noteEditor.i = b;
    noteEditor.trip = 0;
    noteEditor.pi = 0;
  }
  redraw();
  showPanel();
};
const pointerAt = e => {
  const r = $('score').getBoundingClientRect();
  return { t: clamp(screenMap.t(e.clientX - r.left), 0, totalTime()), v: (e.clientY - r.top) / (PART_HEIGHT * zoom) };
};
const scoreSvg = $('score');
scoreSvg.onpointerdown = e => {
  if (e.button || dragging || pinch) return;
  if (e.pointerType === 'pen') pencilSeen = true;
  const V = visibleParts(),
    p = pointerAt(e),
    i = clamp(Math.floor(p.v), 0, V.length - 1),
    L = V[i];
  if (tool !== 'select') {
    if (pencilSeen && e.pointerType === 'touch') return;
    /* once there's a pencil, fingers pan */ dragging = {
      k: 'new',
      L,
      i,
      a: p,
      pts: [[p.t, clamp(p.v - i, 0.03, 0.97)]],
    };
    scoreSvg.setPointerCapture(e.pointerId);
    return;
  }
  const h = e.target.closest('[data-id]');
  if (!h) return;
  const ev = eventById(h.dataset.id);
  if (!ev) return;
  /* a finger has to select something before it can move it, so that scrolling never drags the music */
  if (e.pointerType === 'touch' && !(selected?.k === 'ev' && selected.id === ev.id)) {
    dragging = { k: 'tap', ev, x: e.clientX, y: e.clientY };
    return;
  }
  beginEdit();
  dragging = {
    k: h.classList.contains('rs') ? 'size' : 'move',
    ev,
    a: p,
    o: JSON.parse(JSON.stringify(ev)),
    x: e.clientX,
    y: e.clientY,
    i: visibleIndex(ev.lane),
  };
  scoreSvg.setPointerCapture(e.pointerId);
};
scoreSvg.onpointermove = e => {
  if (!dragging || dragging.k === 'tap' || pinch) return;
  const p = pointerAt(e),
    D = dragging,
    ev = D.ev;
  if (D.k === 'new') {
    const v = clamp(p.v - D.i, 0.03, 0.97),
      l = D.pts.at(-1);
    if (tool === 'line') {
      if (p.t > l[0]) D.pts.push([p.t, v]);
    } else D.pts[1] = [p.t, v];
    const Y = v => (D.i + v) * PART_HEIGHT,
      a = D.pts[0],
      b = D.pts.at(-1);
    $('ghost').setAttribute(
      'd',
      tool === 'line'
        ? D.pts.map((q, i) => (i ? 'L' : 'M') + drawMap.x(q[0]) + ' ' + Y(q[1])).join('')
        : tool === 'cue'
          ? ''
          : tool === 'cloud'
            ? `M${drawMap.x(a[0])} ${Y(a[1])}H${drawMap.x(b[0])}V${Y(b[1])}H${drawMap.x(a[0])}Z`
            : `M${drawMap.x(a[0])} ${Y(a[1])}H${drawMap.x(b[0])}`,
    );
    return;
  }
  if (D.k === 'size') {
    ev.d = round1(clamp(p.t - ev.t, 1, totalTime() - ev.t));
    if (reachesSectionEnd(ev, 0.04)) ev.go = true;
    else delete ev.go;
    if (ev.type === 'staff' && !isFree(ev)) {
      ev.bars = Math.max(1, Math.round((Tempo.quarters(spans(), ev.t, ev.t + ev.d) * 24) / meterOf(ev).bar));
      fixStaff(ev);
    }
    redraw();
    return;
  }
  if (D.k !== 'move') return;
  if (!D.moved && Math.hypot(e.clientX - D.x, e.clientY - D.y) < 6) return;
  D.moved = true;
  ev.t = round1(clamp(D.o.t + p.t - D.a.t, 0, totalTime() - (ev.d || 0)));
  if (ev.type !== 'cue') {
    let dv = p.v - D.a.v;
    const V = visibleParts(),
      ni = clamp(Math.floor(p.v), 0, V.length - 1);
    ev.lane = V[ni].id;
    dv -= ni - D.i;
    if (ev.type === 'hold') ev.y = clamp(D.o.y + dv, 0.08, 0.92);
    if (ev.type === 'cloud') {
      dv = clamp(dv, -D.o.y0, 1 - D.o.y1);
      ev.y0 = D.o.y0 + dv;
      ev.y1 = D.o.y1 + dv;
    }
    if (ev.type === 'line') {
      const ys = D.o.pts.map(q => q[1]);
      dv = clamp(dv, 0.03 - Math.min(...ys), 0.97 - Math.max(...ys));
      ev.pts = D.o.pts.map(q => [q[0], Math.round((q[1] + dv) * 1000) / 1000]);
    }
  }
  redraw();
};
const finishDrag = e => {
  const D = dragging;
  if (!D || pinch) return;
  dragging = null;
  $('ghost').setAttribute('d', '');
  if (D.k === 'tap') {
    if (e.type !== 'pointercancel' && Math.hypot(e.clientX - D.x, e.clientY - D.y) < 12) {
      lastMadeAt = performance.now();
      selectAt(D.ev, e);
    }
    return;
  }
  if (D.k === 'new') {
    if (e.type === 'pointercancel') return;
    const a = D.pts[0],
      b = D.pts.at(-1);
    let t = a[0],
      d = b[0] - a[0];
    const tiny = Math.abs(screenMap.x(b[0]) - screenMap.x(a[0])) < 10;
    if (tool === 'line' && tiny) {
      showMessage('Draw left to right to make a line');
      return;
    }
    if (d < 0) {
      t = b[0];
      d = -d;
    }
    if (tiny) d = Math.max(viewLevel === 'notes' ? 2 : 8, screenMap.t(screenMap.x(t) + 110) - t);
    d = Math.min(d, totalTime() - t);
    let y1 = b[1];
    if (tool === 'cloud' && (tiny || Math.abs(y1 - a[1]) < 0.12)) {
      a[1] = 0.15;
      y1 = 0.85;
    }
    const pts =
      tool === 'line'
        ? simplifyLine(D.pts, 0.03).map(q => [
            Math.round(((q[0] - t) / d) * 1000) / 1000,
            Math.round(q[1] * 1000) / 1000,
          ])
        : 0;
    const ev = makeEvent(tool, D.L, t, d, a[1], y1, pts);
    if (reachesSectionEnd(ev)) ev.go = true;
    makeEdit(() => piece.ev.push(ev));
    if (!pulseAt(ev.t))
      ev.type === 'loop'
        ? showMessage('No pulse here to count against. Tap the Pulse strip above to set one')
        : ev.type === 'staff' && showMessage('No pulse here, so these notes are in free time');
    lastMadeAt = performance.now();
    selected = { k: 'ev', id: ev.id };
    if (tool !== 'line' && tool !== 'cue') setTool('select');
    redraw();
    if (tool === 'select') showPanel();
    return;
  }
  if (D.k === 'move' && !D.moved && e.type !== 'pointercancel') {
    beforeEdit = null;
    lastMadeAt = performance.now();
    selectAt(D.ev, e);
    return;
  }
  if (D.k === 'size' || D.k === 'move') selected = { k: 'ev', id: D.ev.id };
  if (e.type === 'pointercancel') Object.assign(D.ev, D.o);
  endEdit();
  showPanel();
};
scoreSvg.onpointerup = finishDrag;
scoreSvg.onpointercancel = finishDrag;
let lastMadeAt = 0;
scoreSvg.onclick = e => {
  if (performance.now() - lastMadeAt < 400) return;
  /* the click that ends a drawing gesture */ if (tool === 'select' && !e.target.closest('[data-id]') && selected) {
    const r = scoreSvg.getBoundingClientRect();
    if (e.clientX >= r.left) {
      selected = null;
      redraw();
      showPanel();
    }
  }
};
const bandsSvg = $('ruler');
bandsSvg.onpointerdown = e => {
  const rs = e.target.closest('[data-rs]');
  if (!rs) return;
  beginEdit();
  const o = sectionSpans().find(o => o.s.id === rs.dataset.rs);
  dragging = { k: 'sec', o, x: e.clientX, snap: JSON.stringify(piece), m: screenMap };
  bandsSvg.setPointerCapture(e.pointerId);
};
bandsSvg.onpointermove = e => {
  if (dragging?.k !== 'sec') return;
  const d = Math.round(
    clamp(dragging.m.t(dragging.m.x(dragging.o.e) + e.clientX - dragging.x) - dragging.o.t, 5, 1200),
  );
  if (d === dragging.d) return;
  dragging.d = d;
  piece = JSON.parse(dragging.snap);
  resizeSection(dragging.o.s.id, d);
  redraw();
  bandsSvg.innerHTML = drawBands(screenMap, SCREEN, ...drawnWindow);
};
bandsSvg.onpointerup = bandsSvg.onpointercancel = () => {
  if (dragging?.k !== 'sec') return;
  const id = dragging.o.s.id;
  dragging = null;
  endEdit();
  selected = { k: 'sec', id };
  redraw();
  showPanel();
};
bandsSvg.onclick = e => {
  const s = e.target.closest('[data-sec]');
  const u = e.target.closest('[data-pulse]');
  if (s) {
    selected = { k: 'sec', id: s.dataset.sec };
    redraw();
    showPanel();
  } else if (u) {
    const [id, i] = u.dataset.pulse.split('|');
    selected = { k: 'pulse', id, i: +i };
    redraw();
    showPanel();
  } else if (e.target.id === 'seek') seekTo(screenMap.t(e.clientX - bandsSvg.getBoundingClientRect().left));
};
const resizeSection = (id, d) => {
  const o = sectionSpans().find(o => o.s.id === id),
    k = d / o.s.d,
    dl = d - o.s.d,
    at = new Map(piece.ev.map(e => [e, sectionOf(e).i]));
  for (const q of o.s.pulse) q.at = round1(q.at * k);
  for (const e of piece.ev) {
    const i = at.get(e);
    if (i > o.i) e.t = round1(e.t + dl);
    else if (i === o.i) {
      e.t = round1(Math.max(0, o.t + (e.t - o.t) * k));
      if (e.d) e.d = round1(Math.max(1, e.d * k));
    }
  }
  if (o.s.starts) for (const q in o.s.starts) o.s.starts[q] = round1(o.s.starts[q] * k);
  o.s.d = d;
};
$('labels').onclick = e => {
  if (e.target.closest('#addlane')) {
    addPart(piece.lanes.length);
    return;
  }
  const b = e.target.closest('[data-lane]');
  if (b) {
    selected = { k: 'lane', id: b.dataset.lane };
    redraw();
    showPanel();
  }
};
const addPart = i => {
  const n = { id: uid(), name: 'New part', who: '', kind: 'pitch', clef: 'treble', lo: 60, hi: 79 };
  makeEdit(() => piece.lanes.splice(i, 0, n));
  selected = { k: 'lane', id: n.id };
  redraw();
  showPanel();
};
const showWhole = () => setLevel('whole');
$('undo').onclick = () => stepHistory(undoSteps, redoSteps);
$('redo').onclick = () => stepHistory(redoSteps, undoSteps);
$('piece').onclick = () => {
  selected = selected?.k === 'piece' ? null : { k: 'piece' };
  redraw();
  showPanel();
};
