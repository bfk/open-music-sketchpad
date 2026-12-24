/* Entering notes in the side panel. */
const noteEditor = { id: '', i: -1, chord: false, pi: 0, len: 24, dot: false, trip: 0 };
const noteIcon = n =>
  `<svg viewBox="0 0 16 24" width="14" height="22" aria-hidden="true"><ellipse cx="6" cy="19" rx="4.500" ry="3" fill="${n >= 48 ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1.800"/>${n < 96 ? '<path d="M10.500 18V3" stroke="currentColor" stroke-width="1.600"/>' : ''}${n < 24 ? '<path d="M10.500 3c0 4 4 4 3.500 9" fill="none" stroke="currentColor" stroke-width="1.600"/>' : ''}${n < 12 ? '<path d="M10.500 8c0 4 4 4 3.500 9" fill="none" stroke="currentColor" stroke-width="1.600"/>' : ''}</svg>`;
const showNoteEditor = E => {
  const v = $('ed'),
    e = E(),
    L = partById(e.lane),
    g = 11,
    H = 176,
    bot = 112,
    R = roughLines(e, L),
    clef = R ? 'treble' : L.clef,
    { n: N } = parsedStaff(e),
    tp = 60 / 72 / 24,
    x0 = 58,
    used = N.reduce((a, n) => a + n.len, 0),
    M = meterOf(e).bar,
    fill = Math.max(e.fill, Math.floor(used / M) + 1),
    me = { ...e, t: 0, fix: tp, free: isFree(e), fill, bars: fill, d: fill * M * tp },
    p = Engrave.on ? makeTimeMap(14, [L], [me], me.d, g) : TimeMap.line(me.d, 34 / (24 * tp)),
    X = q => x0 + p.x(q * tp),
    W = X(fill * M) + 24;
  v.setAttribute('width', W);
  v.setAttribute('height', H);
  v.innerHTML =
    `<rect width="${W}" height="${H}" fill="transparent"/>` +
    (R ? '' : symbolAt(clef, 6, bot, g / 250, 'var(--ink)')) +
    drawStaff(me, p, SCREEN, x0, bot, L, 'var(--ink)', { g, clef, bare: 1, sel: noteEditor.i, fill });
  const box = v.parentElement;
  box.scrollLeft = Math.max(
    0,
    (noteEditor.i >= 0 && N[noteEditor.i] ? X(N.slice(0, noteEditor.i).reduce((a, n) => a + n.len, 0)) : X(used)) -
      box.clientWidth * 0.6,
  );
  const redo = () => {
    const a = $('side'),
      y = a.scrollTop;
    showPanel();
    a.scrollTop = y;
  };
  const edit = f => {
    makeEdit(() => {
      const q = E(),
        n = Notation.parse(q.abc, meterOf(q).bar);
      f(n);
      Notation.setHairpins(n, Notation.hairpins(n));
      q.abc = Notation.write(n, meterOf(q).bar);
      fixStaff(q);
    });
    redo();
  };
  const size = () =>
    noteEditor.trip ? (noteEditor.len * 2) / 3 : noteEditor.dot ? noteEditor.len * 1.5 : noteEditor.len;
  const push = (n, p) => {
    const q = { p, len: size() };
    if (noteEditor.trip) {
      q.trip = noteEditor.trip === 3 ? 1 : 2;
      noteEditor.trip--;
    }
    n.push(q);
    noteEditor.i = n.length - 1;
  };
  v.onclick = x => {
    const b = v.getBoundingClientRect(),
      X = x.clientX - b.left,
      Y = x.clientY - b.top,
      at = q => x0 + p.x(q * tp);
    let t = 0,
      hit = -1;
    N.forEach((n, i) => {
      const nx = at(t),
        w = Math.max(12, Math.min(20, (at(t + n.len) - nx) / 2));
      if (Math.abs(X - nx) < w) hit = i;
      t += n.len;
    });
    const sy = BOTTOM_LINE[clef] + Math.round((bot - Y) / (g / 2)),
      st = R ? Notation.LINES[R][Notation.level(sy, R)] : sy;
    if (hit >= 0 && noteEditor.chord && R !== 1) {
      noteEditor.i = hit;
      edit(n => {
        const q = n[hit],
          z = clamp(st, 14, 56),
          k = q.p.findIndex(w => w.st === z);
        if (k >= 0) {
          if (q.p.length > 1) q.p.splice(k, 1);
          noteEditor.pi = 0;
        } else if (q.p.length < 8) {
          q.p.push({ st: z, ac: 0 });
          q.p.sort((a, b) => a.st - b.st);
          noteEditor.pi = q.p.findIndex(w => w.st === z);
          if (
            q.p.length === 2 &&
            !q.text &&
            L.kind !== 'keys' &&
            L.kind !== 'perc' &&
            !n.some(w => /pick/i.test(w.text || ''))
          )
            q.text = 'Pick one';
        }
      });
      return;
    }
    if (hit >= 0) {
      noteEditor.pi = Math.max(
        0,
        N[hit].p.reduce((a, w, k) => (Math.abs(w.st - st) < Math.abs((N[hit].p[a]?.st ?? 99) - st) ? k : a), 0),
      );
      noteEditor.i = hit;
      const q = N[hit],
        nom = q.trip ? q.len * 1.5 : q.len;
      noteEditor.dot = [72, 36, 18].includes(nom);
      noteEditor.len = noteEditor.dot ? nom / 1.5 : [96, 48, 24, 12, 6].includes(nom) ? nom : noteEditor.len;
      noteEditor.trip = 0;
      redo();
      return;
    }
    const M = meterOf(E()).bar;
    edit(n => {
      let ac = 0,
        t = 0;
      const bar = Math.floor(used / M);
      for (const q of n) {
        if (Math.floor(t / M) === bar) for (const z of q.p) if (z.st === st) ac = z.ac;
        t += q.len;
      }
      noteEditor.pi = 0;
      push(n, [{ st: clamp(st, 14, 56), ac: R ? 0 : ac }]);
    });
  };
  document.querySelector('.keys').onclick = x => {
    const b = x.target.closest('button');
    if (!b) return;
    const i = noteEditor.i;
    if (b.dataset.len) {
      if (noteEditor.trip === 3 && N[i]?.trip) noteEditor.trip = 0;
      noteEditor.len = +b.dataset.len;
      noteEditor.dot = false;
      if (N[i] && !N[i].trip) edit(n => (n[i].len = noteEditor.len));
      else redo();
      return;
    }
    const k = b.dataset.e;
    if (k === 'dot') {
      noteEditor.dot = !noteEditor.dot;
      noteEditor.trip = 0;
      if (N[i] && !N[i].trip && noteEditor.len < 96)
        edit(n => (n[i].len = noteEditor.dot ? noteEditor.len * 1.5 : noteEditor.len));
      else redo();
      return;
    }
    if (k === 'chord') {
      noteEditor.chord = !noteEditor.chord;
      redo();
      return;
    }
    if (k === 'trip') {
      noteEditor.trip = noteEditor.trip ? 0 : 3;
      noteEditor.dot = false;
      redo();
      return;
    }
    if (k === 'rest') {
      edit(n => push(n, []));
      return;
    }
    if (k === 'del') {
      edit(n => {
        const j = n[i] ? i : n.length - 1,
          q = n[j];
        if (q.trip) {
          let a = j;
          while (a > 0 && n[a].trip !== 1) a--;
          let z = a + 1;
          while (n[z]?.trip === 2) z++;
          n.splice(a, z - a);
          noteEditor.i = a - 1;
        } else {
          n.splice(j, 1);
          noteEditor.i = j - 1;
        }
        noteEditor.trip = 0;
      });
      return;
    }
    if (!N[i]) return;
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
          z.ac = 0;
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
