/* Entering notes in the side panel. */
/* i is the note selected, or -1. len is the length shown, which the next note starts with. pi is which note of a chord. */
const noteEditor = { id: '', i: -1, chord: false, pi: 0, len: 24, dot: false, scroll: null };
const noteIcon = n =>
  `<svg viewBox="0 0 16 24" width="14" height="22" aria-hidden="true"><ellipse cx="6" cy="19" rx="4.500" ry="3" fill="${n >= 48 ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1.800"/>${n < 96 ? '<path d="M10.500 18V3" stroke="currentColor" stroke-width="1.600"/>' : ''}${n < 24 ? '<path d="M10.500 3c0 4 4 4 3.500 9" fill="none" stroke="currentColor" stroke-width="1.600"/>' : ''}${n < 12 ? '<path d="M10.500 8c0 4 4 4 3.500 9" fill="none" stroke="currentColor" stroke-width="1.600"/>' : ''}</svg>`;
/* What the notes panel says about a note, or about what a tap will do */
const LENGTH_NAMES = { 96: 'whole note', 48: 'half note', 24: 'quarter note', 12: 'eighth note', 6: 'sixteenth note' };
const describeLength = (len, trip) => {
  const nom = trip ? len * 1.5 : len,
    dotted = !LENGTH_NAMES[nom] && LENGTH_NAMES[nom / 1.5];
  return (trip ? 'triplet ' : dotted ? 'dotted ' : '') + (LENGTH_NAMES[nom] || dotted || 'note');
};
const describeNote = (e, q, t, R) => {
  const M = meterOf(e),
    count = 96 / M.d,
    beat = ((t % M.bar) / count + 1).toFixed(2).replace(/\.?0+$/, ''),
    what = !q.p.length
      ? 'Rest'
      : q.p
          .map(z => (R === 1 ? 'Note' : R ? LINE_NAMES[R][Notation.level(z.st, R)] : noteName(Notation.midi(z))))
          .join(' + ');
  return `<b>${what}</b> <span>${describeLength(q.len, q.trip).replace(q.p.length ? '' : / note$/, '')}${isFree(e) ? '' : `, measure ${Math.floor(t / M.bar) + 1}, beat ${beat}`}</span>`;
};
const tapHint = () =>
  `<span>Tap a rest to put ${nextLength() === 12 ? 'an' : 'a'} ${describeLength(nextLength())} there. Tap a note to change it.</span>`;
/* The length buttons show the note that's selected, and the next one starts out the same */
const matchLength = q => {
  if (!q) return;
  const nom = q.trip ? q.len * 1.5 : q.len;
  noteEditor.dot = [72, 36, 18].includes(nom);
  noteEditor.len = noteEditor.dot ? nom / 1.5 : LENGTH_NAMES[nom] ? nom : noteEditor.len;
};

const nextLength = () => noteEditor.len * (noteEditor.dot ? 1.5 : 1);
/* Let go of the note, so that the length buttons are about the next one */
const deselectNote = () => {
  noteEditor.i = -1;
  noteEditor.pi = 0;
  noteEditor.chord = false;
  const a = $('side'),
    y = a.scrollTop;
  showPanel();
  a.scrollTop = y;
};
/* Touching anywhere that isn't a control does that. A scroll or a drag doesn't count, and nor does drawing with a tool. */
const CONTROLS =
  'button,input,select,textarea,label,summary,a,dialog,video,#ed,#seek,[data-id],[data-sec],[data-pulse],[data-rs],[data-lane]';
{
  let from = null;
  document.addEventListener(
    'pointerdown',
    x => {
      const blank = $('ed') && noteEditor.i >= 0 && tool === 'select' && !x.button && !x.target.closest(CONTROLS);
      from = blank ? { id: x.pointerId, x: x.clientX, y: x.clientY } : null;
    },
    true,
  );
  document.addEventListener(
    'pointerup',
    x => {
      if (from?.id !== x.pointerId || Math.hypot(x.clientX - from.x, x.clientY - from.y) > 8) return;
      from = null;
      lastMadeAt = performance.now(); // the same tap on the score would close the panel too
      setTimeout(() => $('ed') && deselectNote(), 20); // after its click, which mustn't land on a button that has just moved there
    },
    true,
  );
}

const showNoteEditor = E => {
  const v = $('ed'),
    e = E(),
    L = partById(e.lane),
    g = 14,
    bot = 124,
    H = 208,
    R = roughLines(e, L),
    clef = R ? 'treble' : L.clef,
    { n: N } = parsedStaff(e),
    mt = meterOf(e),
    M = mt.bar,
    tp = 60 / 72 / 24, // seconds for a tick, here only
    x0 = 58,
    pad = 34, // from a barline to the first note
    left = 13; // a note's own space starts a little before it
  const used = Places.length(N),
    fill = Math.max(e.fill, Math.floor(used / M) + 1),
    free = isFree(e),
    /* steady spacing, so that a place in the measure is always the same distance along. Short notes make everything wider. */
    perTick = clamp(40 / Math.min(nextLength(), ...N.filter(q => q.p.length).map(q => q.len)), 2.6, 10),
    wide = M * perTick + pad,
    along = q => Math.floor(q / M + 1e-6) * wide + pad + (q - Math.floor(q / M + 1e-6) * M) * perTick,
    X = q => x0 + along(q),
    tickAt = x => {
      const m = clamp(Math.floor((x - x0 - pad + left) / wide), 0, fill - 1);
      return clamp(m * M + (x + left - X(m * M)) / perTick, m * M, (m + 1) * M - 1);
    },
    map = { linear: false, x: t => along(Math.round(t / tp)), edge: t => along(Math.round(t / tp)) - pad },
    W = x0 + fill * wide + 24;
  v.setAttribute('width', W);
  v.setAttribute('height', H);
  /* the ruler: beats and measure numbers, and the place to swipe along a long passage */
  {
    const bar = $('ed-bar');
    let marks = '',
      names = '';
    for (let m = 0; m < fill; m++) {
      for (let b = 0, t = 0; b < mt.beats.length; t += mt.beats[b++])
        marks += `M${round1(X(m * M + t))} 0v${b ? 6 : 12}`;
      if (!free) names += `<text x="${round1(X(m * M) + 6)}" y="20">${m + 1}</text>`;
    }
    bar.setAttribute('width', W);
    bar.innerHTML = `<path class="beats" d="${marks}" stroke="var(--mute)" stroke-width="1.500"/>${names}`;
  }
  const box = v.parentElement,
    say = html => ($('ed-now').innerHTML = html);
  /* draw some notes, with one of them lit */
  const draw = (n, sel) => {
    const me = { ...e, abc: Notation.write(n, M), t: 0, fix: tp, free, fill, bars: fill, d: fill * M * tp },
      at = Places.starts(n),
      q = n[sel];
    v.innerHTML =
      `<rect width="${W}" height="${H}" fill="transparent"/>` +
      (q
        ? `<rect class="lit" x="${round1(X(at[sel]) - left)}" y="4" width="${round1(X(at[sel] + q.len - 1) - X(at[sel]) + perTick)}" height="${H - 8}" rx="6"/>`
        : '') +
      (R ? '' : symbolAt(clef, 6, bot, g / 250, 'var(--ink)')) +
      drawStaff(me, map, SCREEN, x0, bot, L, 'var(--ink)', { g, clef, bare: 1, sel, fill });
    say(q ? describeNote(e, q, at[sel], R) : tapHint());
  };
  draw(N, noteEditor.i);
  {
    const at = Places.starts(N),
      i = noteEditor.i,
      x = i >= 0 && N[i] ? X(at[i]) : X(used),
      was = noteEditor.scroll?.id === e.id ? noteEditor.scroll.x : 0;
    box.scrollLeft = x > was + 40 && x < was + box.clientWidth - 60 ? was : Math.max(0, x - box.clientWidth * 0.55);
    box.onscroll = () => (noteEditor.scroll = { id: e.id, x: box.scrollLeft });
    box.onscroll();
  }
  const redo = () => {
    const a = $('side'),
      y = a.scrollTop;
    showPanel();
    a.scrollTop = y;
  };
  const save = n => {
    const q = E();
    Notation.setHairpins(n, Notation.hairpins(n));
    q.abc = Notation.write(n, M);
    fixStaff(q);
  };
  const copy = () => N.map(q => ({ ...q, p: q.p.map(z => ({ ...z })) }));
  const edit = f => {
    makeEdit(() => {
      const n = copy();
      save(f(n) || n);
    });
    redo();
  };
  /* one of Places' edits: keep the result, select what it says, and own up to anything that had to go */
  const change = q => {
    if (!q) return showMessage('A triplet has to fit inside its measure');
    noteEditor.i = q.i;
    noteEditor.pi = 0;
    edit(() => q.notes.map(z => ({ ...z })));
    if (q.covered)
      showMessage(
        `That covered ${q.covered > 1 ? q.covered + ' notes' : 'the next note'}. Undo brings ${q.covered > 1 ? 'them' : 'it'} back`,
      );
  };

  /* ---------- a finger on the staff: press, slide to the pitch, lift ---------- */
  const stepAt = y => clamp(BOTTOM_LINE[clef] + (bot - y) / (g / 2), 14, 56), // not rounded, so that it's clear which line is nearer
    sp = tickTimes(e),
    /* what each line means in the section a place belongs to. Naturals, if it has no pitches of its own. */
    lettersAt = t => {
      const { pcs } = sectionAt(e.t + sp(t), e.lane).s;
      return Notation.lettering(pcs.length ? pcs : [0, 2, 4, 5, 7, 9, 11]);
    };
  /* The accidental for a line: whatever the measure has already said about it, or else the section's */
  const accidental = (t, st) => {
    if (R) return 0;
    let ac = lettersAt(t)[st % 7] ?? 0;
    Places.starts(N).forEach((s, k) => {
      if (s < t && Math.floor(s / M) === Math.floor(t / M)) for (const z of N[k].p) if (z.st === st) ac = z.ac;
    });
    return ac;
  };
  /* The nearest note that belongs in the section. Buttons can go anywhere from there. */
  const snapTo = (t, st) => {
    if (R) return { st: Notation.LINES[R][Notation.level(Math.round(st), R)], ac: 0 };
    const on = lettersAt(t);
    let best = Math.round(st),
      bd = Infinity;
    for (let q = 14; q <= 56; q++)
      if (on[q % 7] !== null && Math.abs(q - st) < bd) ((best = q), (bd = Math.abs(q - st)));
    return { st: best, ac: accidental(t, best) };
  };
  let press = null;
  /* What the notes would be with the finger where it is now. A finger never slides quite straight, so a little drift is ignored:
     up and down has to be meant to change the pitch, and sideways to change the beat. */
  const pressed = (px, py) => {
    const n = copy(),
      { st0, x0: fromX, y0, pi } = press,
      dx = px - fromX,
      dy = py - y0,
      y = Math.abs(dy) > Math.abs(dx) * 0.3 ? py : y0,
      along = Math.abs(dx) > Math.max(10, Math.abs(dy) * 0.75) ? dx : 0;
    let { hit } = press;
    if (hit.i === undefined) {
      // a new note goes to whichever rest the finger is over, and waits at the last one while it's over a note
      const over = along ? Places.find(N, tickAt(fromX + along), nextLength(), mt) : hit;
      if (over.i === undefined) press.last = over;
      hit = press.last || hit;

      return Places.put(n, hit.t, [{ p: [snapTo(hit.t, stepAt(y))], len: hit.len }], mt);
    }
    const q = n[hit.i];
    if (!q.p.length || noteEditor.chord) {
      const { st, ac } = snapTo(Places.starts(n)[hit.i], stepAt(y)),
        k = q.p.findIndex(z => z.st === st);
      if (k < 0 && q.p.length < 8 && (!q.p.length || R !== 1)) {
        q.p.push({ st, ac });
        q.p.sort((a, b) => a.st - b.st);
        if (
          q.p.length === 2 &&
          !q.text &&
          L.kind !== 'keys' &&
          L.kind !== 'perc' &&
          !n.some(w => /pick/i.test(w.text || ''))
        )
          q.text = 'Pick one';
      } else if (k >= 0 && q.p.length > 1) q.p.splice(k, 1);
      return {
        notes: n,
        i: hit.i,
        pi: Math.max(
          0,
          q.p.findIndex(z => z.st === st),
        ),
        changed: true,
      };
    }
    // a note already there moves by as far as the finger does, and a tap leaves it alone
    const by = Math.abs(y0 - y) < 6 ? 0 : (y0 - y) / (g / 2),
      w = q.p[pi],
      { st, ac } = by ? snapTo(Places.starts(n)[hit.i], st0 + by) : w;
    const higher = st !== w.st;
    if (higher) {
      w.st = st;
      w.ac = ac;
      q.p = q.p.sort((a, b) => a.st - b.st).filter((z, k, a) => z === w || !a.some(o => o === w && o.st === z.st));
    }
    // sideways, to a rest with room for all of it. Its own place counts as one.
    const at = Places.starts(n)[hit.i],
      empty = Places.vacate(n, hit.i, mt);
    if (!along) press.last = null;
    else if (!q.trip) {
      const cell = Places.grid(q.len, mt) * perTick,
        f = Places.find(empty, tickAt(X(at) + along - left + cell / 2), q.len, mt);
      if (f.i === undefined && f.len === q.len) press.last = f;
    }
    const to = press.last?.t ?? at,
      moved = to === at ? { notes: n, i: hit.i } : Places.put(empty, to, [q], mt);
    return { ...moved, pi: q.p.indexOf(w), changed: higher || to !== at };
  };
  v.onpointerdown = x => {
    if (x.button || press) return;
    const b = v.getBoundingClientRect(),
      y = x.clientY - b.top,
      px = x.clientX - b.left;
    if (px < x0 + 6) return noteEditor.i >= 0 && deselectNote(); // the clef is empty space too
    const hit = Places.find(N, tickAt(px), nextLength(), mt),
      p = N[hit.i]?.p || [],
      pi = Math.max(
        0,
        p.reduce((a, z, k) => (Math.abs(z.st - stepAt(y)) < Math.abs(p[a].st - stepAt(y)) ? k : a), 0),
      );
    press = { id: x.pointerId, hit, x0: px, y0: y, pi, st0: p[pi]?.st, now: null, last: null };
    try {
      v.setPointerCapture(x.pointerId);
    } catch {}
    press.now = pressed(px, y);
    draw(press.now.notes, press.now.i);
  };
  v.onpointermove = x => {
    if (press?.id !== x.pointerId) return;
    const b = v.getBoundingClientRect();
    press.now = pressed(x.clientX - b.left, x.clientY - b.top);
    draw(press.now.notes, press.now.i);
  };
  /* If the system takes the finger away, what was on the screen is kept. Undo is there if it wasn't meant. */
  v.onpointerup = v.onpointercancel = x => {
    if (press?.id !== x.pointerId) return;
    const q = press.now;
    press = null;
    noteEditor.i = q.i;
    noteEditor.pi = q.pi ?? 0;
    if (q.changed === false) redo();
    else edit(() => q.notes);
  };
  $('ed-back').onclick = () => {
    noteEditor.i = noteEditor.i < 0 ? N.length - 1 : Math.max(0, noteEditor.i - 1);
    noteEditor.pi = 0;
    redo();
  };
  /* past the last note is nothing selected, ready for the next */
  $('ed-on').onclick = () => {
    noteEditor.i = noteEditor.i >= N.length - 1 ? -1 : noteEditor.i + 1;
    noteEditor.pi = 0;
    redo();
  };
  document.querySelector('#side .keys').parentElement.onclick = x => {
    const b = x.target.closest('.keys button');
    if (!b) return;
    const i = noteEditor.i,
      it = N[i];
    if (b.dataset.len) {
      noteEditor.len = +b.dataset.len;
      noteEditor.dot = false;
      if (!it) redo();
      else change((it.trip ? Places.resizeTriplet : Places.resize)(copy(), i, noteEditor.len, mt));
      return;
    }
    const k = b.dataset.e;
    if (!it) {
      if (k === 'dot') noteEditor.dot = !noteEditor.dot;
      return redo();
    }
    if (k === 'dot')
      return change(Places.resize(copy(), i, noteEditor.dot ? noteEditor.len : noteEditor.len * 1.5, mt));
    if (k === 'trip') return change(Places.turnTriplet(copy(), i, noteEditor.len, mt));
    if (k === 'rest') return change(Places.silence(copy(), i));
    if (k === 'close') return change(Places.closeUp(copy(), i));
    if (k === 'room') return change(Places.makeRoom(copy(), i, noteEditor.len));
    if (k === 'chord') {
      noteEditor.chord = !noteEditor.chord;
      redo();
      return;
    }
    edit(n => {
      const q = n[i];
      if (k === 'tie') q.tie = !q.tie;
      if (k === 'stac') q.stac = !q.stac;
      if (k === 'acc') q.acc = !q.acc;
      if (k === 'ten') q.ten = !q.ten;
      if (k === 'fer') q.fer = !q.fer;
      const w = q.p[noteEditor.pi] || q.p[0];
      for (const z of w ? [w] : []) {
        if (k === 'flat') z.ac = -1;
        if (k === 'nat') z.ac = 0;
        if (k === 'sharp') z.ac = 1;
        if (k === 'up' || k === 'down') {
          z.st = R
            ? Notation.LINES[R][clamp(Notation.level(z.st, R) + (k === 'up' ? 1 : -1), 0, R - 1)]
            : clamp(z.st + (k === 'up' ? 1 : -1), 14, 56);
          z.ac = accidental(Places.starts(N)[i], z.st);
        }
      }
      if (q.p.length > 1) {
        q.p = q.p.sort((a, b) => a.st - b.st).filter((z, j) => !j || z.st !== q.p[j - 1].st);
        noteEditor.pi = Math.max(0, q.p.indexOf(w));
      }
    });
  };
  const words = v => {
    edit(n => {
      if (n[noteEditor.i]) n[noteEditor.i].text = v.replace(/"/g, '').trim();
    });
  };
  if ($('i-words')) $('i-words').onchange = x => words(x.target.value);
  document.querySelectorAll('#side [data-say]').forEach(b => (b.onclick = () => words(b.dataset.say)));
  document.querySelectorAll('#side [data-pi]').forEach(
    b =>
      (b.onclick = () => {
        noteEditor.pi = +b.dataset.pi;
        redo();
      }),
  );
  bind('i-dyn', q => {
    const y = E(),
      n = Notation.parse(y.abc, meterOf(y).bar);
    if (n[noteEditor.i]) {
      n[noteEditor.i].dyn = q;
      y.abc = Notation.write(n, meterOf(y).bar);
    }
    setTimeout(redo);
  });
  /* a new hairpin runs to the next dynamic, or to the end of the measure */
  const hair = f =>
    edit(n => {
      const l = Notation.hairpins(n),
        i = noteEditor.i,
        q = f(
          l.find(q => q[0] === i),
          n,
        );
      Notation.setHairpins(
        n,
        [
          ...l
            .filter(w => w[0] !== i)
            .map(w => (q && w[0] < i && w[1] >= i ? [w[0], i - 1, w[2]] : w))
            .filter(w => !q || w[1] < q[0] || w[0] > q[1]),
          ...(q ? [q] : []),
        ].sort((a, b) => a[0] - b[0]),
      );
    });
  if ($('i-hair'))
    $('i-hair').onchange = x => {
      const w = x.target.value;
      hair((q, n) => {
        if (!w) return null;
        if (q) return [q[0], q[1], w];
        let t = 0;
        const at = n.map(z => {
            const a = t;
            t += z.len;
            return a;
          }),
          i = noteEditor.i,
          d = n.findIndex((z, j) => j > i && z.dyn);
        if (d > 0) return [i, d, w];
        let b = i;
        while (b < n.length - 1 && Math.floor(at[b + 1] / M) === Math.floor(at[i] / M)) b++;
        return [i, b === i && i < n.length - 1 ? i + 1 : b, w];
      });
    };
  if ($('h-less')) $('h-less').onclick = () => hair(q => [q[0], Math.max(q[0], q[1] - 1), q[2]]);
  if ($('h-more')) $('h-more').onclick = () => hair((q, n) => [q[0], Math.min(n.length - 1, q[1] + 1), q[2]]);
  bind('i-lines', v => {
    const y = E(),
      to = +v;
    changeLines(y, L, to);
    if (to === linesOf(L)) delete y.lines;
    else y.lines = to;
    setTimeout(redo);
  });
  bind('i-heads', v => {
    if (v) E().heads = v;
    else delete E().heads;
    setTimeout(redo);
  });
  bind('i-abc', q => {
    const y = E(),
      n = Notation.parse(q, meterOf(y).bar);
    y.abc = q.trim();
    noteEditor.i = -1;
    fixStaff(y);
    if (n.bad.length) showMessage("Skipped what I don't read: " + n.bad.join(' '));
    setTimeout(redo);
  });
  bind('i-meter', q => {
    if (Notation.meter(q)) {
      const y = E(),
        n = Notation.parse(y.abc, meterOf(y).bar);
      y.meter = q;
      y.abc = Notation.write(n, meterOf(y).bar);
      fixStaff(y);
    } else showMessage('Write a time signature like 4/4 or 7/8');
    setTimeout(redo);
  });
  bind('i-bars', q => {
    const n = Math.round(+q);
    if (n > 0 && n < 200) {
      const y = E();
      y.bars = n;
      fixStaff(y);
      if (y.fill > n) showMessage('There are notes beyond that measure');
    }
    setTimeout(redo);
  });
  bindCounter(E);
  bindFugue(E);
  $('i-match').onclick = () => {
    const y = E(),
      em = piece.lanes.filter(
        l =>
          l.id !== y.lane &&
          l.kind === 'pitch' &&
          !piece.ev.some(q => q.lane === l.id && q.t < y.t + y.d && q.t + q.d > y.t),
      );
    if (!em.length) {
      showMessage('No pitched part is empty here');
      return;
    }
    makeEdit(() => {
      for (const l of em)
        piece.ev.push(
          fixStaff({ id: uid(), type: 'staff', lane: l.id, t: y.t, d: y.d, abc: '', meter: y.meter, bars: y.fill }),
        );
    });
    showMessage(em.length + (em.length > 1 ? ' staves' : ' staff') + ' added');
  };
};
const deleteSelected = () => {
  if (selected?.k !== 'ev') return;
  makeEdit(() => (piece.ev = piece.ev.filter(e => e.id !== selected.id)));
  selected = null;
  redraw();
  showPanel();
};

const printOptions = { which: '', read: 'auto', oct: 'auto', hide: true };
