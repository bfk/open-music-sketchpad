/* What you see: the three zoom levels, scrolling, pinching and redrawing. */
const LABEL_WIDTH = 96,
  scroller = $('scroll'),
  visibleWidth = () => Math.max(200, scroller.clientWidth - LABEL_WIDTH - 4),
  isPhone = () => innerWidth < 600;
const updateMaps = () => {
  const tall = clamp((scroller.clientHeight - 70) / (visibleParts().length * PART_HEIGHT), 1, isPhone() ? 1.7 : 2.6);
  zoom =
    viewLevel === 'notes'
      ? focusGroup
        ? Math.max(1.4, tall)
        : isPhone()
          ? 1.15
          : 1.4
      : focusGroup
        ? Math.min(tall, 2)
        : 1;
  const s = sectionAt(viewTime);
  drawMap =
    viewLevel === 'notes'
      ? makeTimeMap(22, visibleParts())
      : TimeMap.line(totalTime(), visibleWidth() / (viewLevel === 'section' ? s.s.d : totalTime()) / zoom);
  screenMap = drawMap.scaled(zoom);
  mapsMadeFor = viewLevel + focusGroup;
};
let viewTime = 0,
  drawnWindow = [0, 0]; /* the time at the anchor point, and the stretch of time that's been drawn */
const windowToDraw = () =>
  viewLevel === 'whole'
    ? [0, 1e9]
    : [
        screenMap.t(scroller.scrollLeft - visibleWidth() * 0.8),
        screenMap.t(scroller.scrollLeft + visibleWidth() * 1.8),
      ];
const paintScore = () => {
  const V = visibleParts(),
    W = Math.ceil(screenMap.W),
    H = V.length * PART_HEIGHT;
  drawnWindow = windowToDraw();
  const [a, b] = drawnWindow;
  $('art').innerHTML = drawParts(drawMap, SCREEN, a, b);
  if (dragging && dragging.k !== 'tap') return;
  const wide = 30 / zoom;
  $('ruler').innerHTML =
    `<rect id="seek" y="38" width="${W}" height="24" fill="transparent"/>` +
    drawBands(screenMap, SCREEN, a, b) +
    sectionSpans()
      .filter(o => selected?.k === 'sec' && selected.id === o.s.id)
      .map(
        o =>
          `<rect class="rs" data-rs="${esc(o.s.id)}" x="${round1((o.e >= totalTime() ? screenMap.W : screenMap.edge(o.e)) - 34)}" width="40" height="38" fill="transparent"/>`,
      )
      .join('');
  $('hits').innerHTML = piece.ev
    .filter(e => e.t < b && e.t + (e.d || 1) > a && (e.type === 'cue' || visibleIndex(e.lane) >= 0))
    .sort((a, b) => (b.type === 'cue') - (a.type === 'cue') || b.d - a.d)
    .map(e => {
      const q = eventBox(e, drawMap),
        on = selected?.k === 'ev' && selected.id === e.id;
      if (e.type === 'cue') q.h = 26;
      const w = Math.max(q.w, wide),
        h = Math.max(q.h, wide);
      return (
        `<rect data-id="${esc(e.id)}" class="${on ? 'held' : ''}" x="${round1(q.x - (w - q.w) / 2)}" y="${round1(q.y - (h - q.h) / 2)}" width="${round1(w)}" height="${round1(h)}" fill="transparent"/>` +
        (on && e.type !== 'cue'
          ? `<g class="rs held" data-id="${esc(e.id)}"><rect x="${round1(q.x + q.w - 10 / zoom)}" y="${round1(q.y - 4)}" width="${round1(48 / zoom)}" height="${round1(q.h + 8)}" fill="transparent"/><circle cx="${round1(q.x + q.w + 10 / zoom)}" cy="${round1(q.y + q.h / 2)}" r="${round1(10 / zoom)}" fill="var(--hot)"/></g>`
          : '')
      );
    })
    .join('');
};
const redraw = () => {
  $('ttl').textContent = piece.title || 'Untitled';
  if (atHome) return;
  showVideo();
  for (const e of piece.ev) settleEvent(e);
  if (focusGroup && !piece.lanes.some(l => groupOf(l) === focusGroup)) focusGroup = '';
  const V = visibleParts(),
    same = screenMap && mapsMadeFor === viewLevel + focusGroup,
    keepX = viewLevel === 'notes' && same ? screenMap.x(viewTime) - scroller.scrollLeft : null;
  if (!dragging || !drawMap || dragging.k === 'sec' || dragging.k === 'tap')
    updateMaps(); /* the layout holds still while something is being dragged */
  const W = Math.ceil(screenMap.W),
    H = V.length * PART_HEIGHT * zoom;
  $('inner').style.width = W + LABEL_WIDTH + 'px';
  $('ruler').setAttribute('width', W);
  const v = $('score');
  v.setAttribute('width', W);
  v.setAttribute('height', H);
  v.setAttribute('viewBox', `0 0 ${W / zoom} ${H / zoom}`);
  if (keepX !== null && !dragging) scroller.scrollLeft = screenMap.x(viewTime) - keepX;
  paintScore();
  if (!dragging)
    $('labels').innerHTML =
      V.map(
        l =>
          `<button data-lane="${esc(l.id)}" class="${l.mute ? 'off' : ''}" style="height:${PART_HEIGHT * zoom}px">${esc(l.name)}<small>${l.mute ? 'Muted' : l.who ? esc(l.who) : l.kind === 'pitch' || l.kind === 'keys' ? noteName(l.lo) + ' to ' + noteName(l.hi) : ''}</small>${l.clef && !l.mute ? `<svg width="${26 * Math.min(zoom, 1.4)}" height="${42 * Math.min(zoom, 1.4)}" viewBox="0 0 26 42" aria-label="${esc(l.clef)} clef">${symbolAt(l.clef, 2, 32, 0.022, 'currentColor')}</svg>` : ''}</button>`,
      ).join('') + (focusGroup ? '' : '<button id="addlane">+ Staff</button>');
  $('corner').innerHTML = focusGroup
    ? '<button id="allparts">All parts</button>'
    : esc(totalLabel() + ' long') + '<span>Pulse</span>';
  for (const b of $('views').querySelectorAll('[data-lv]')) b.setAttribute('aria-pressed', b.dataset.lv === viewLevel);
  $('out').disabled = viewLevel === 'whole';
  $('in').disabled = viewLevel === 'notes';
  $('undo').disabled = !undoSteps.length;
  $('redo').disabled = !redoSteps.length;
  movePlayhead();
};
/* The ball on the playhead bounces on each beat, as in a sing-along. With no pulse it stays down. */
const stillness = matchMedia('(prefers-reduced-motion:reduce)');
const ballHeight = () => {
  const s = playing && !stillness.matches && spans().findLast(q => q.t <= playhead + 0.001);
  if (!s?.bpm) return 0;
  const beat = (((playhead - s.t) * s.bpm) / 60) % 1;
  return 4 * beat * (1 - beat) * 19;
};
const setText = (x, t) => {
  if (x.textContent !== t) x.textContent = t;
};
const movePlayhead = () => {
  if (screenMap) {
    const x = LABEL_WIDTH + screenMap.x(playhead);
    $('head').style.left = x + 'px';
    $('ball').style.transform = `translate(${x}px, ${-ballHeight()}px)`;
  }
  const o = sectionAt(playhead);
  setText($('clock').firstChild, o.s.name);
  setText($('clock').lastChild, clockTime(playhead));
  $('prev').disabled = playhead <= 0;
  $('next').disabled = o.i === piece.sections.length - 1;
};
/* Go to a level, keeping time t at x pixels from the left of the score */
const LEVELS = ['whole', 'section', 'notes'];
const setLevel = (n, t, x) => {
  const mid = visibleWidth() / 2;
  if (t === undefined) {
    const e = selected?.k === 'ev' && eventById(selected.id),
      o = selected?.k === 'sec' && sectionSpans().find(q => q.s.id === selected.id);
    if (e) ((t = e.t), (x = visibleWidth() * 0.25));
    else if (o && viewLevel === 'whole') ((t = o.t), (x = 0));
    else if (viewLevel === 'whole' && screenMap) ((t = playhead), (x = visibleWidth() * 0.1));
    else ((t = screenMap ? screenMap.t(scroller.scrollLeft + mid) : 0), (x = mid));
  }
  viewLevel = n;
  t = clamp(t, 0, totalTime() - 0.01);
  viewTime = t;
  redraw();
  if (n === 'section') {
    const o = sectionAt(t);
    scroller.scrollLeft = screenMap.x(o.t);
  } else scroller.scrollLeft = n === 'whole' ? 0 : screenMap.edge(t) - (x ?? mid);
  viewTime = clamp(screenMap.t(scroller.scrollLeft + visibleWidth() * 0.3), 0, totalTime() - 0.01);
  paintScore();
};
/* Bring time t into view. Section view turns to t's own section, fitted to the width */
const showTime = t => {
  if (viewLevel === 'section') return setLevel('section', t, 0);
  const x = screenMap.x(t) - scroller.scrollLeft;
  if (x < 0 || x > visibleWidth() * 0.9) scroller.scrollLeft = screenMap.x(t) - visibleWidth() * 0.1;
};
const setFocus = g => {
  const t = screenMap ? screenMap.t(scroller.scrollLeft + visibleWidth() * 0.3) : 0;
  focusGroup = g;
  setLevel(viewLevel, t, visibleWidth() * 0.3);
  scroller.scrollTop = 0;
  if (g) showMessage('Working on one part. All parts brings the rest back');
};
/* the score refills the space when the side panel opens or closes, or the screen turns */
let lastWidth = 0;
new ResizeObserver(() => {
  const w = scroller.clientWidth;
  if (w === lastWidth) return;
  lastWidth = w;
  if (!atHome && !dragging && !pinch && screenMap)
    setTimeout(() => {
      if (!atHome && !dragging && !pinch) {
        redraw();
        if (viewLevel === 'section') scroller.scrollLeft = screenMap.x(sectionAt(viewTime).t);
      }
    });
}).observe(scroller);
$('views').onclick = e => {
  const b = e.target.closest('button');
  if (b) b.dataset.lv ? setLevel(b.dataset.lv) : stepLevel(b.id === 'in' ? 1 : -1);
};
$('corner').onclick = e => {
  if (e.target.closest('#allparts')) setFocus('');
};
let scrollFrame = 0;
scroller.addEventListener(
  'scroll',
  () => {
    if (atHome || !screenMap || scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (!pinch) viewTime = clamp(screenMap.t(scroller.scrollLeft + visibleWidth() * 0.3), 0, totalTime() - 0.01);
      const a = screenMap.t(scroller.scrollLeft),
        b = screenMap.t(scroller.scrollLeft + visibleWidth());
      if (a < drawnWindow[0] || b > drawnWindow[1]) paintScore();
    });
  },
  { passive: true },
);
/* Two fingers anywhere on the score: spread to go in a level, pinch to come out, or move together to pan. The page itself never zooms. */
let pinch = null,
  pencilSeen = false,
  fingerPan = null;
const stepLevel = (d, t, x) => {
  const i = clamp(LEVELS.indexOf(viewLevel) + d, 0, 2);
  if (LEVELS[i] !== viewLevel) setLevel(LEVELS[i], t, x);
};
/* a second finger cancels whatever the first had started. Nothing is redrawn until the fingers lift, or the browser would lose track of them. */
const dropDrag = () => {
  const D = dragging;
  if (!D) return false;
  dragging = null;
  $('ghost').setAttribute('d', '');
  if (D.k === 'tap' || D.k === 'new') return false;
  if (D.ev && D.o) Object.assign(D.ev, D.o);
  if (D.k === 'sec') piece = JSON.parse(D.snap);
  beforeEdit = null;
  return true;
};
const twoFingers = e => {
  const [a, b] = e.touches,
    q = scroller.getBoundingClientRect();
  return {
    d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    x: (a.clientX + b.clientX) / 2 - q.left,
    y: (a.clientY + b.clientY) / 2 - q.top,
  };
};
scroller.addEventListener(
  'touchstart',
  e => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const redo = dropDrag();
      fingerPan = null;
      const q = twoFingers(e);
      pinch = {
        ...q,
        redo,
        f: 1,
        l: scroller.scrollLeft,
        u: scroller.scrollTop,
        t: screenMap.t(scroller.scrollLeft + q.x - LABEL_WIDTH),
      };
    } else if (e.touches.length === 1 && pencilSeen && tool !== 'select' && e.touches[0].touchType !== 'stylus')
      fingerPan = { x: e.touches[0].clientX, y: e.touches[0].clientY, l: scroller.scrollLeft, u: scroller.scrollTop };
    else if (
      e.touches.length === 1 &&
      e.cancelable &&
      ((tool !== 'select' && scoreSvg.contains(e.target)) || e.target.closest?.('.held,.rs'))
    )
      e.preventDefault(); /* drawing or moving something: don't let the score scroll as well */
  },
  { passive: false },
);
scroller.addEventListener(
  'touchmove',
  e => {
    if (pinch && e.touches.length >= 2) {
      e.preventDefault();
      const q = twoFingers(e);
      pinch.f = q.d / pinch.d;
      const still = pinch.f > 0.88 && pinch.f < 1.14 && !pinch.on;
      if (still) {
        scroller.scrollLeft = pinch.l + pinch.x - q.x;
        scroller.scrollTop = pinch.u + pinch.y - q.y;
        return;
      }
      pinch.on = true;
      const f = clamp(pinch.f, viewLevel === 'whole' ? 0.92 : 0.45, viewLevel === 'notes' ? 1.08 : 2.5);
      $('inner').style.transformOrigin = `${scroller.scrollLeft + pinch.x}px ${scroller.scrollTop + pinch.y}px`;
      $('inner').style.transform = `scale(${f})`;
    } else if (fingerPan && e.touches.length === 1) {
      e.preventDefault();
      scroller.scrollLeft = fingerPan.l + fingerPan.x - e.touches[0].clientX;
      scroller.scrollTop = fingerPan.u + fingerPan.y - e.touches[0].clientY;
    }
  },
  { passive: false },
);
const endPinch = e => {
  if (e.touches.length < 1) fingerPan = null;
  if (!pinch || e.touches.length > 1) return;
  const q = pinch;
  pinch = null;
  $('inner').style.transform = '';
  if (q.redo) redraw();
  if (q.on) {
    if (q.f > 1.25) stepLevel(q.f > 2.6 ? 2 : 1, q.t, q.x - LABEL_WIDTH);
    else if (q.f < 0.8) stepLevel(q.f < 0.38 ? -2 : -1, q.t, q.x - LABEL_WIDTH);
  }
};
scroller.addEventListener('touchend', endPinch);
scroller.addEventListener('touchcancel', endPinch);
/* Safari's own page zoom, and a trackpad pinch, which arrives as a wheel with ctrl held */
for (const k of ['gesturestart', 'gesturechange'])
  document.addEventListener(k, e => e.preventDefault(), { passive: false });
let wheelTotal = 0,
  wheelTime = 0;
document.addEventListener(
  'wheel',
  e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (atHome || !scroller.contains(e.target) || performance.now() - wheelTime < 500) return;
    wheelTotal += e.deltaY;
    if (Math.abs(wheelTotal) > 40) {
      const x = e.clientX - scroller.getBoundingClientRect().left - LABEL_WIDTH;
      stepLevel(wheelTotal < 0 ? 1 : -1, screenMap.t(scroller.scrollLeft + x), x);
      wheelTotal = 0;
      wheelTime = performance.now();
    }
  },
  { passive: false },
);
