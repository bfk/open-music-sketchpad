/* The side panel for whatever is selected. */
const textField = (id, l, v, o = '') => `<label for="${id}">${l}</label><input id="${id}" value="${esc(v)}" ${o}>`;
const sliderField = (id, l, v, a, b, s) =>
  `<label for="${id}">${l}</label><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}">`;
const choiceField = (id, l, v, os) =>
  `<label for="${id}">${l}</label><select id="${id}">${os.map(o => `<option value="${o[0]}" ${String(o[0]) === String(v) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
const panelHeading = t => `<div class="hd"><h2>${esc(t)}</h2><button id="x">Close</button></div>`;
const parseTime = s => {
  const m = String(s)
    .trim()
    .match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  return m ? (+m[1] || 0) * 60 + +m[2] : null;
};
const parseNote = w => {
  const m = w.match(/^([A-Ga-g])(##|bb|[#♯b♭]?)(-?\d)$/);
  if (!m) return [];
  const n =
    { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1].toLowerCase()] +
    ({ '#': 1, '♯': 1, '##': 2, b: -1, '♭': -1, bb: -2 }[m[2]] || 0) +
    (+m[3] + 1) * 12;
  return n >= 21 && n <= 108 ? [n] : [];
};
const parseNotes = s =>
  s
    .replace(/\s*\+\s*/g, '+')
    .split(/[\s,]+/)
    .map(w => [...new Set(w.split('+').flatMap(parseNote))].sort((a, b) => a - b))
    .filter(q => q.length)
    .map(q => (q.length > 1 ? q : q[0]));
const bind = (id, f, ev = 'change') => {
  const x = $(id);
  if (x) x.addEventListener(ev, () => makeEdit(() => f(x.value, x)));
};
const bindLive = (id, f) => {
  const x = $(id);
  if (!x) return;
  x.addEventListener('focus', beginEdit);
  x.addEventListener('pointerdown', beginEdit);
  x.addEventListener('input', () => {
    beforeEdit ??= JSON.stringify(piece);
    f(x.value);
    redraw();
  });
  x.addEventListener('change', endEdit);
  x.addEventListener('blur', () => {
    if (beforeEdit) endEdit();
  });
};
const TYPE_NAMES = {
  line: 'Line',
  hold: 'Held tone',
  cloud: 'Cloud',
  chord: 'Chord',
  cell: 'Boxed cell',
  loop: 'Loop',
  staff: 'Notes on a staff',
  poem: 'Poem line',
  sample: 'Sample',
  cue: 'Conductor cue',
  note: 'Note',
};
const CHOICE_BUTTONS =
    '<div class="acts">' +
    [
      ['Pick one', 'Pick one'],
      ['Pick any two', 'Pick any two'],
      ['', 'All the notes'],
    ]
      .map(q => `<button data-say="${q[0]}">${q[1]}</button>`)
      .join('') +
    '</div>',
  PLUS_HINT = '<p>Join notes with + to play them together, such as C4+E4+G4.</p>';
/* The shared pulse, for one stretch of the timeline */
const showPulsePanel = a => {
  const Q = () => piece.sections.find(q => q.id === selected.id),
    q = spans().find(q => q.sec === selected.id && q.i === selected.i);
  if (!q) {
    selected = null;
    a.hidden = true;
    return;
  }
  const s = Q(),
    on = !!q.bpm;
  a.innerHTML =
    panelHeading('Pulse') +
    `<p>${esc(s.name)}, from ${clockTime(q.t)} to ${clockTime(q.e, q.t)}. Everyone shares this pulse.</p>` +
    choiceField('b-on', 'What the conductor does', on ? 1 : 0, [
      [1, 'Beats a pulse'],
      [0, 'No pulse: uses the timings and a stopwatch'],
    ]) +
    (on ? textField('b-bpm', 'Quarter notes a minute', q.bpm, 'inputmode="decimal"') : '') +
    (q.i ? textField('b-at', 'Changes at', clockTime(q.t)) : '') +
    `<div class="acts"><button id="b-new">Change it partway</button>${q.i ? '<button id="b-del">Remove this change</button>' : ''}</div><p>Loops and staves start on a beat. Where there's no pulse, staves are in free time.</p>`;
  /* loops and staves keep their place in beats when the speed changes */
  const set = v => {
    let over = 0;
    makeEdit(() => {
      const p = Q().pulse[q.i],
        was = p.bpm;
      p.bpm = v;
      if (!was || !v) return;
      const sp = spans(),
        now = sp.find(z => z.sec === q.sec && z.i === q.i);
      for (const e of piece.ev)
        if ((e.type === 'loop' || e.type === 'staff') && e.t >= q.t - 0.001 && e.t < q.e - 0.001) {
          const t = now.t + ((e.t - q.t) * was) / v;
          if (t >= q.e) over++;
          e.t = clamp(t, q.t, q.e - 0.01);
        }
    });
    if (over)
      showMessage('Some entries no longer fit before ' + clockTime(q.e, q.t) + '. Undo, or make the section longer');
    showPanel();
  };
  $('b-on').onchange = x => set(+x.target.value ? Tempo.lead(spans(), q.t) : null);
  if (on)
    $('b-bpm').onchange = x => {
      const v = +x.target.value;
      if (v >= 20 && v <= 240) set(v);
      else {
        showMessage('Between 20 and 240');
        showPanel();
      }
    };
  $('b-new').onclick = () => {
    const t = playhead > q.t + 1 && playhead < q.e - 1 ? playhead : (q.t + q.e) / 2,
      at = round1(t - q.from);
    if (q.e - q.t < 2) {
      showMessage('This stretch is too short to split');
      return;
    }
    makeEdit(() => Q().pulse.splice(q.i + 1, 0, { at, bpm: on ? null : Tempo.lead(spans(), q.t) }));
    selected = { k: 'pulse', id: q.sec, i: q.i + 1 };
    redraw();
    showPanel();
  };
  if (q.i) {
    $('b-at').onchange = x => {
      const n = parseTime(x.target.value),
        p = s.pulse,
        o = clockStart(q.t),
        lo = p[q.i - 1].at + 1,
        hi = (p[q.i + 1]?.at ?? s.d) - 1;
      if (n != null && hi > lo) makeEdit(() => (Q().pulse[q.i].at = round1(clamp(n + o - q.from, lo, hi))));
      showPanel();
    };
    $('b-del').onclick = () => {
      makeEdit(() => Q().pulse.splice(q.i, 1));
      selected = { k: 'pulse', id: q.sec, i: q.i - 1 };
      redraw();
      showPanel();
    };
  }
  $('x').onclick = () => {
    selected = null;
    redraw();
    showPanel();
  };
};
const pulseText = s =>
  s.pulse
    .map(q => (q.at ? 'from ' + formatTime(q.at) + ' in, ' : '') + (q.bpm ? q.bpm + ' a minute' : 'no pulse'))
    .join('; ');
const showPanel = () => {
  const a = $('side');
  if (selected?.k !== 'ev' || selected.id !== noteEditor.id) {
    noteEditor.id = selected?.id || '';
    noteEditor.i = -1;
    noteEditor.trip = 0;
    noteEditor.chord = false;
    noteEditor.pi = 0;
  }
  if (!selected) {
    a.hidden = true;
    return;
  }
  a.hidden = false;
  a.scrollTop = 0;
  if (selected.k === 'pulse') {
    showPulsePanel(a);
    return;
  }
  if (selected.k === 'ev') {
    const e = eventById(selected.id);
    if (!e) {
      selected = null;
      a.hidden = true;
      return;
    }
    let h = panelHeading(TYPE_NAMES[e.type]);
    if (e.type === 'poem') h += `<label for="i-text">Words</label><textarea id="i-text">${esc(e.text)}</textarea>`;
    if (e.type === 'cell')
      h +=
        textField(
          'i-notes',
          'Notes',
          e.notes.map(pitchesText).join(' '),
          'autocapitalize="off" autocorrect="off" spellcheck="false"',
        ) +
        PLUS_HINT +
        textField('i-text', 'Instruction', e.text) +
        choiceField('i-speed', 'Pace when heard', e.speed, [
          [0.4, 'Slow'],
          [1, 'Moderate'],
          [2, 'Fast'],
        ]);
    if (e.type === 'chord')
      h +=
        textField(
          'i-notes',
          'Notes, together',
          e.notes.map(noteName).join(' '),
          'autocapitalize="off" autocorrect="off" spellcheck="false"',
        ) +
        textField('i-text', 'Instruction', e.text, 'placeholder="Blank means play every note"') +
        CHOICE_BUTTONS +
        choiceField('i-shape', 'Shape', e.shape, [
          ['swell', 'Swell'],
          ['cresc', 'Grow'],
          ['dim', 'Fade'],
          ['flat', 'Even'],
        ]);
    if (e.type === 'staff') {
      const fr = isFree(e),
        L0 = partById(e.lane),
        R = roughLines(e, L0),
        hp = Notation.hairpins(parsedStaff(e).n).find(q => q[0] === noteEditor.i),
        N = parsedStaff(e).n,
        c = N[noteEditor.i],
        ds = [
          [96, 'Whole note'],
          [48, 'Half note'],
          [24, 'Quarter note'],
          [12, 'Eighth note'],
          [6, 'Sixteenth note'],
        ];
      h +=
        `<p>Tap the staff to add notes. Tap a note to change it.</p><div class="strip"><svg id="ed" class="art"></svg></div><div class="keys">${ds.map(q => `<button data-len="${q[0]}" aria-pressed="${noteEditor.len === q[0]}" aria-label="${q[1]}">${noteIcon(q[0])}</button>`).join('')}<button data-e="dot" aria-pressed="${noteEditor.dot}">Dot</button><button data-e="trip" aria-pressed="${noteEditor.trip > 0}">Triplet</button><button data-e="rest">Rest</button>${R !== 1 ? `<button data-e="chord" ${c ? '' : 'disabled'} aria-pressed="${noteEditor.chord && !!c}">Chord</button>` : ''}<button data-e="tie" ${c ? '' : 'disabled'} aria-pressed="${!!c?.tie}">Tie</button>${R ? '' : ['flat ♭', 'nat ♮', 'sharp ♯'].map(q => `<button data-e="${q.split(' ')[0]}" ${c?.p.length ? '' : 'disabled'}>${q.split(' ')[1]}</button>`).join('')}${R === 1 ? '' : `<button data-e="up" ${c?.p.length ? '' : 'disabled'}>Up</button><button data-e="down" ${c?.p.length ? '' : 'disabled'}>Down</button>`}<button data-e="stac" ${c?.p.length ? '' : 'disabled'} aria-pressed="${!!c?.stac}">Stacc.</button><button data-e="acc" ${c?.p.length ? '' : 'disabled'} aria-pressed="${!!c?.acc}">Accent</button><button data-e="ten" ${c?.p.length ? '' : 'disabled'} aria-pressed="${!!c?.ten}">Tenuto</button><button data-e="fer" ${c ? '' : 'disabled'} aria-pressed="${!!c?.fer}">Fermata</button><button data-e="del" ${N.length ? '' : 'disabled'}>Delete</button></div>` +
        (noteEditor.chord && c
          ? `<p>Tap the staff to add a note to this chord, or tap one of its notes to take it out.</p>`
          : '') +
        (c?.p.length > 1
          ? `<label>${R ? 'Up and Down change' : 'Sharps, flats, Up and Down change'}</label><div class="pcs">${c.p.map((q, i) => `<button data-pi="${i}" aria-pressed="${i === noteEditor.pi}">${R ? LINE_NAMES[R][Notation.level(q.st, R)] : noteName(Notation.midi(q))}</button>`).join('')}</div>`
          : '') +
        (c
          ? textField(
              'i-words',
              'Words above this note',
              c.text || '',
              c.p.length > 1 ? 'placeholder="Such as Pick one"' : '',
            ) + (c.p.length > 1 ? CHOICE_BUTTONS : '')
          : '') +
        (c
          ? `<div class="two"><div>${choiceField('i-dyn', 'Dynamic', c.dyn || '', [['', 'None'], ...['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'].map(q => [q, q])])}</div><div>${choiceField(
              'i-hair',
              'Hairpin from here',
              hp?.[2] || '',
              [
                ['', 'None'],
                ['<', 'Crescendo'],
                ['>', 'Decrescendo'],
              ],
            )}</div></div>` +
            (hp
              ? `<div class="acts"><button id="h-less" ${hp[1] > hp[0] ? '' : 'disabled'}>Shorter</button><button id="h-more" ${hp[1] < N.length - 1 ? '' : 'disabled'}>Longer</button></div>`
              : '')
          : '') +
        choiceField('i-lines', 'Staff', R || 5, L0.clef ? [FIVE_LINES, ...FEWER_LINES] : FEWER_LINES) +
        choiceField('i-heads', 'Noteheads', e.heads || '', [
          ['', 'Ordinary'],
          ['x', R ? 'Crosses: noises or taps' : 'Crosses: follow the shape, on any pitches'],
        ]) +
        (fr
          ? `<p>There's no pulse here, so these notes are in free time, spread across the seconds you give them.</p>`
          : `<div class="two"><div>${textField('i-meter', 'Time signature', e.meter)}</div><div>${textField('i-bars', 'Measures', e.fill || e.bars, 'inputmode="numeric"')}</div></div>`) +
        `<label for="i-abc">As ABC text</label><textarea id="i-abc" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(e.abc)}</textarea><p>A is an eighth note, A2 a quarter, z a rest. ^F sharp, _B flat, [CEG] a chord, (3ABc a triplet, !pp! a dynamic, !>! an accent, !fermata!, !&lt;(! to !&lt;)! a crescendo, "Pick one" words above.</p><div class="acts"><button id="i-match">Add staves to match in empty parts</button></div>`;
    }
    if (e.type === 'loop') {
      const m = loopMeetings(e, 3600).filter(t => t > 0.01),
        now = pulseAt(e.t);
      h +=
        (now ? '' : "<p>There's no pulse here to count against. Set one in the Pulse strip above the parts.</p>") +
        `<label for="i-kept">Use a loop you kept</label><select id="i-kept"><option value="">${keptLoops ? (keptLoops.length ? 'Choose one' : 'None kept yet') : 'Asking GitHub'}</option>${(keptLoops || []).map(n => `<option value="${esc(n)}">${esc(n.replace(/-/g, ' '))}</option>`).join('')}</select>` +
        `<label>Pattern, in ${e.unit === 16 ? 'sixteenth' : 'eighth'} notes</label><div class="pcs steps">${Array.from({ length: e.steps }, (_, i) => `<button data-st="${i}" aria-pressed="${e.on.includes(i)}">${i + 1}</button>`).join('')}</div>` +
        choiceField(
          'i-steps',
          'Loop length',
          e.steps,
          Array.from({ length: Math.max(e.unit === 16 ? 32 : 16, e.steps) - 2 }, (_, i) => [
            i + 3,
            Phase.count(e, i + 3),
          ]),
        ) +
        choiceField('i-unit', 'Smallest note', e.unit || 8, [
          [8, 'Eighth notes'],
          [16, 'Sixteenth notes'],
        ]) +
        (partById(e.lane)?.kind === 'perc'
          ? linesOf(partById(e.lane)) > 1
            ? textField(
                'i-lev',
                'Lines, in turn',
                e.notes
                  .map(q =>
                    asList(q)
                      .map(m => LINE_NAMES[linesOf(partById(e.lane))][lineOfPitch(m, linesOf(partById(e.lane)))])
                      .join('+'),
                  )
                  .join(' '),
              ) + `<p>Write ${LINE_NAMES[linesOf(partById(e.lane))].join(', ')}, or just the first letters.</p>`
            : ''
          : textField(
              'i-notes',
              'Notes, in turn',
              e.notes.map(pitchesText).join(' '),
              'autocapitalize="off" autocorrect="off" spellcheck="false"',
            ) + PLUS_HINT) +
        choiceField('i-groups', 'Groups', e.groups, [
          [1, 'Everyone together'],
          [2, '2 groups'],
          [3, '3 groups'],
          [4, '4 groups'],
        ]) +
        (e.groups < 2
          ? ''
          : choiceField('i-mode', 'How they drift', e.mode, [
              ['shift', `Slip: wait an extra ${e.unit === 16 ? 'sixteenth' : 'eighth'} note now and then`],
              ['length', 'Unequal loops'],
            ]) +
            (e.mode === 'shift'
              ? choiceField(
                  'i-every',
                  'Slip after',
                  e.every,
                  [1, 2, 3, 4, 6, 8, 12, 16].map(n => [n, n + (n > 1 ? ' times through' : ' time through')]),
                )
              : textField(
                  'i-lens',
                  'Loop length of each group',
                  Array.from({ length: e.groups }, (_, g) => Phase.loopLen(e, g)).join(' '),
                  'inputmode="text"',
                ))) +
        choiceField('i-unfold', 'The rhythm', e.unfold, [
          ['none', 'Whole rhythm throughout'],
          ['build', 'Fill in: rests become notes'],
          ['thin', 'Empty: notes become rests'],
          ['arch', 'Fill in, then empty'],
        ]) +
        (e.unfold === 'none'
          ? ''
          : choiceField('i-next', 'Players move to the next line', e.next || 'count', [
              ['count', 'After counting repeats'],
              ['free', 'When they like'],
              ['cue', 'When the conductor signals'],
            ])) +
        (e.groups < 2
          ? ''
          : `<p>${m.length ? `Back in sync after ${formatTime(m[0])}${m[1] ? ', then ' + formatTime(m[1]) : ''}.` : 'These loops take over an hour to meet.'}</p>${m.length && m[0] <= totalTime() - e.t && Math.abs(m[0] - e.d) > 0.2 ? '<div class="acts"><button id="i-meet">End where they meet</button></div>' : ''}`) +
        `<h3>What players are told</h3><p>${Phase.words(steadyLoop(e).z).map(esc).join('<br>')}</p>` +
        loopPreview(e);
    }
    if (['sample', 'cue', 'note'].includes(e.type))
      h += textField('i-text', e.type === 'sample' ? 'What it is' : 'Text', e.text);
    if (e.type === 'sample')
      h +=
        `<label for="i-file">Audio file</label><input type="file" id="i-file" accept="audio/*"><p>${sampleBuffers[e.id] ? 'Loaded: ' + esc(e.file) + '. ' : e.file ? 'Uses ' + esc(e.file) + '. Choose it again to hear it. ' : ''}Audio isn\'t saved with the piece. You hear it until you close this page.</p>` +
        sliderField('i-gain', 'Level', e.gain, 0, 1, 0.05);
    if (e.type === 'hold')
      h += choiceField('i-shape', 'Shape', e.shape, [
        ['swell', 'Swell'],
        ['cresc', 'Grow'],
        ['dim', 'Fade'],
        ['flat', 'Even'],
      ]);
    if (e.type === 'line')
      h += choiceField('i-glide', 'Between pitches', e.steps ? 1 : 0, [
        [0, 'Slide freely'],
        [1, "Step through the section's pitches"],
      ]);
    if (e.type === 'cloud')
      h +=
        sliderField('i-dens', 'Density: ' + e.dens + ' a second', e.dens, 0.1, 12, 0.1) +
        choiceField('i-mark', 'Mark', e.mark, [
          ['dot', 'Dots: short notes'],
          ['dash', 'Dashes: brushed'],
          ['x', 'Crosses: noise, key clicks'],
        ]);
    h += `<div class="two"><div>${textField('i-t', 'Starts', clockTime(e.t), 'inputmode="text"')}</div>${e.type === 'cue' || (e.type === 'staff' && !isFree(e)) ? '' : `<div>${textField('i-d', 'Seconds', e.d, 'inputmode="decimal"')}</div>`}</div>`;
    if (e.type === 'cue' && Clips.place(piece.video))
      h += choiceField('i-clip', 'Video clip that starts here', e.clip || '', [
        ['', 'None: carry on with the one before'],
        ...(e.clip ? [[esc(e.clip), esc(e.clip)]] : []),
      ]);
    if (CAN_KEEP_GOING.includes(e.type) && sectionOf(e).s.open)
      h += `<label class="tick"><input type="checkbox" id="i-go" ${e.go ? 'checked' : ''}> Keep going until the conductor moves on</label>`;
    if (e.type !== 'cue')
      h += choiceField(
        'i-lane',
        'Part',
        e.lane,
        piece.lanes.map(l => [l.id, esc(l.name)]),
      );
    a.innerHTML =
      h +
      `<div class="acts">${e.type === 'cue' ? '' : '<button id="hear">Hear it</button>'}<button id="dup">Duplicate</button><button id="del">Delete</button></div>`;
    bindLive('i-text', v => (e.text = v));
    bindLive('i-gain', v => (e.gain = +v));
    bindLive('i-dens', v => {
      e.dens = +v;
      document.querySelector('label[for=i-dens]').textContent = `Density: ${v} a second`;
    });
    const E = () => eventById(selected?.id) || e;
    bind('i-clip', v => {
      if (v) E().clip = v;
      else delete E().clip;
    });
    if ($('i-clip'))
      loadClipList().then(list => {
        for (const n of Object.keys(list || {})) if (n !== e.clip) $('i-clip')?.add(new Option(n, n));
      });
    bind('i-notes', (v, x) => {
      const n = parseNotes(v);
      if (n.length) E().notes = E().type === 'chord' ? [...new Set(n.flat())].sort((a, b) => a - b) : n;
      else showMessage('Write notes like C4 E♭4 F#5');
      x.value = E().notes.map(pitchesText).join(' ');
    });
    if (e.type === 'chord')
      a.querySelectorAll('[data-say]').forEach(
        b =>
          (b.onclick = () => {
            makeEdit(() => (E().text = b.dataset.say));
            showPanel();
          }),
      );
    if (e.type === 'staff') showNoteEditor(E);
    if (e.type === 'loop') {
      const re = () =>
          setTimeout(() => {
            const y = $('side').scrollTop;
            showPanel();
            $('side').scrollTop = y;
          }),
        num = (id, k) =>
          bind(id, v => {
            E()[k] = +v;
            re();
          });
      a.querySelector('.steps').onclick = x => {
        const q = x.target.closest('button');
        if (!q) return;
        const i = +q.dataset.st,
          O = E();
        if (O.on.includes(i) && O.on.length < 2) {
          showMessage('Keep at least one note');
          return;
        }
        makeEdit(() => {
          const n = E();
          n.on = n.on.includes(i) ? n.on.filter(z => z !== i) : [...n.on, i].sort((c, d) => c - d);
        });
        re();
      };
      bind('i-steps', v => {
        const n = E();
        n.steps = +v;
        n.on = n.on.filter(z => z < n.steps);
        if (!n.on.length) n.on = [0];
        n.lens = [0, 1, 2, 3].map(g => n.steps + g);
        re();
      });
      loadKeptLoops().then(changed => changed && $('i-kept') && re());
      $('i-kept').onchange = () => useKeptLoop(e.id, $('i-kept').value);
      bind('i-unit', v => {
        setLoopUnit(E(), +v);
        re();
      });
      num('i-groups', 'groups');
      num('i-every', 'every');
      bind('i-mode', v => {
        E().mode = v;
        re();
      });
      bind('i-unfold', v => {
        E().unfold = v;
        re();
      });
      bind('i-next', v => {
        if (v === 'count') delete E().next;
        else E().next = v;
        re();
      });
      bind('i-lev', v => {
        const n = linesOf(partById(E().lane)),
          q = v
            .split(/[\s,]+/)
            .map(w =>
              w
                .split('+')
                .map(z => LINE_NAMES[n].findIndex(l => l[0].toLowerCase() === z[0]?.toLowerCase()))
                .filter(z => z >= 0)
                .map(z => LINE_PITCHES[n][z]),
            )
            .filter(w => w.length)
            .map(w => (w.length > 1 ? w : w[0]));
        if (q.length) E().notes = q;
        else showMessage('Write ' + LINE_NAMES[n].join(', '));
        re();
      });
      bind('i-lens', v => {
        const q = v
          .split(/[^\d]+/)
          .filter(Boolean)
          .map(Number)
          .filter(n => n > 1 && n < 33);
        if (q.length) E().lens = [0, 1, 2, 3].map(g => q[g] ?? q.at(-1) + g - q.length + 1);
        re();
      });
      if ($('i-meet'))
        $('i-meet').onclick = () => {
          makeEdit(() => {
            const n = E();
            n.d = Math.round(loopMeetings(n, 3600).filter(t => t > 0.01)[0] * 100) / 100;
          });
          re();
        };
    }
    bind('i-speed', v => (E().speed = +v));
    bind('i-shape', v => (E().shape = v));
    bind('i-glide', v => (E().steps = v === '1'));
    bind('i-mark', v => (E().mark = v));
    bind('i-lane', v => (E().lane = v));
    bind('i-t', (v, x) => {
      const n = parseTime(v);
      if (n != null) E().t = clamp(n + clockStart(E().t), 0, totalTime() - (E().d || 0));
      x.value = clockTime(E().t);
    });
    bind('i-d', (v, x) => {
      const n = parseTime(v);
      if (n) delete E().go;
      if (n) E().d = clamp(n, 1, totalTime() - E().t);
      x.value = E().d;
    });
    if ($('i-go'))
      $('i-go').onchange = x => {
        makeEdit(() => {
          const n = E();
          if (x.target.checked) n.go = true;
          else {
            delete n.go;
            n.d = round1(Math.max(1, n.d * 0.8));
          }
        });
        refreshPanel();
      };
    if ($('i-file'))
      $('i-file').onchange = async x => {
        const f = x.target.files[0];
        if (!f) return;
        const b = await f.arrayBuffer();
        try {
          const c = startAudio(),
            q = await c.decodeAudioData(b.slice(0));
          sampleBuffers[e.id] = q;
          makeEdit(() => {
            const n = E();
            n.file = f.name;
            if (n.text === 'Sample') n.text = f.name.replace(/\.\w+$/, '');
          });
          showPanel();
        } catch {
          showMessage("That file wouldn't decode as audio");
        }
      };
    if ($('hear'))
      $('hear').onclick = () => {
        startPlaying(E().t, E());
      };
    $('dup').onclick = () => {
      const n = JSON.parse(JSON.stringify(E()));
      n.id = uid();
      n.t = clamp(round1(n.t + (n.d || 10) + 1), 0, Math.max(0, totalTime() - n.d));
      if (sampleBuffers[e.id]) sampleBuffers[n.id] = sampleBuffers[e.id];
      makeEdit(() => piece.ev.push(n));
      selected = { k: 'ev', id: n.id };
      redraw();
      showPanel();
    };
    $('del').onclick = deleteSelected;
  }
  if (selected.k === 'sec') {
    const s = piece.sections.find(s => s.id === selected.id);
    if (!s) {
      selected = null;
      a.hidden = true;
      return;
    }
    const i = piece.sections.indexOf(s),
      Q = () => piece.sections.find(q => q.id === s.id);
    a.innerHTML =
      panelHeading('Section') +
      `<div class="two"><div>${textField('s-name', 'Name', s.name)}</div><div>${textField('s-d', s.open ? 'Rough length' : 'Length', formatTime(s.d))}</div></div><label class="tick"><input type="checkbox" id="s-open" ${s.open ? 'checked' : ''}> Open: lasts until the conductor moves on</label>` +
      (s.open
        ? '<p>Whatever reaches the end keeps going until the cue. The times after it start again from 0:00.</p>'
        : '') +
      textField('s-note', 'Instruction to players', s.note) +
      `<label>Pulse</label><div class="acts tight"><button id="s-pulse">${esc(pulseText(s).replace(/^./, q => q.toUpperCase()))}</button></div><label>Pitch field</label><div class="pcs">${PITCH_NAMES.map((n, k) => `<button data-pc="${k}" aria-pressed="${s.pcs.includes(k)}">${n}</button>`).join('')}</div>` +
      choiceField(
        's-col',
        'Colour',
        s.col,
        ['Vermilion', 'Yellow', 'Cobalt', 'Teal', 'Plum', 'Coral', 'Periwinkle', 'Lime'].map((n, k) => [k, n]),
      ) +
      (i
        ? `<details id="s-parts" ${s.starts ? 'open' : ''}><summary>Start parts at different times</summary><p>Seconds after the others, or a minus for early. This moves the section line for that part, not its music.</p><div class="names">${piece.lanes.map(l => `<label for="st-${esc(l.id)}">${esc(l.name)}</label><input id="st-${esc(l.id)}" value="${s.starts?.[l.id] || 0}">`).join('')}</div><div class="acts"><button id="s-stag">One at a time</button><button id="s-tog">All together</button></div></details>`
        : '') +
      `<h3>Generate material</h3><p>Fills empty parts using this section's pitch field. Try another replaces only what was generated, never what you drew or changed.</p>` +
      choiceField('g-tex', 'Texture', generateOptions.tex, [
        ['still', 'Still: held tones'],
        ['drift', 'Drifting: lines'],
        ['cells', 'Cellular: boxed notes'],
        ['swarm', 'Swarming: clouds'],
        ['phase', 'Phasing: rhythms that slip in and out of sync'],
        ['mix', 'Mixed'],
      ]) +
      sliderField('g-den', 'Fullness', generateOptions.den, 0.1, 1, 0.05) +
      `<div class="acts"><button id="g-go" class="go">Generate</button><button id="g-again">Try another</button><button id="s-clear">Clear section</button></div><h3>Order</h3><div class="acts"><button id="s-l" ${i ? '' : 'disabled'}>Earlier</button><button id="s-r" ${i < piece.sections.length - 1 ? '' : 'disabled'}>Later</button><button id="s-add">Add after</button><button id="s-dup">Duplicate</button><button id="s-zoom">Zoom to it</button><button id="s-play">Play from here</button><button id="s-del" ${piece.sections.length > 1 ? '' : 'disabled'}>Delete</button></div>`;
    bindLive('s-name', v => (Q().name = v));
    bindLive('s-note', v => (Q().note = v));
    bind('s-d', (v, x) => {
      const n = parseTime(v);
      if (n) resizeSection(s.id, clamp(Math.round(n), 5, 1200));
      x.value = formatTime(Q().d);
    });
    bind('s-col', v => (Q().col = +v));
    a.querySelector('.pcs').onclick = x => {
      const b = x.target.closest('button');
      if (!b) return;
      const k = +b.dataset.pc,
        on = !Q().pcs.includes(k);
      makeEdit(() => {
        const q = Q();
        q.pcs = on ? [...q.pcs, k] : q.pcs.filter(z => z !== k);
      });
      b.setAttribute('aria-pressed', on);
    };
    $('s-open').onchange = x => {
      const on = x.target.checked;
      makeEdit(() => {
        const q = Q();
        if (!on) {
          delete q.open;
          return;
        }
        q.open = true;
        for (const e of piece.ev) if (isInSection(e, sectionSpans()[i]) && reachesSectionEnd(e, 0.08)) e.go = true;
        const z = sectionSpans()[i];
        if (i < piece.sections.length - 1 && !piece.ev.some(e => e.type === 'cue' && Math.abs(e.t - z.e) < 1))
          piece.ev.push({ id: uid(), type: 'cue', lane: '', t: z.e, d: 0, text: '' });
      });
      refreshPanel();
    };
    const starts = f => {
      makeEdit(() => {
        const q = Q(),
          o = {};
        for (const l of piece.lanes) {
          const v = f(l);
          if (v) o[l.id] = v;
        }
        if (Object.keys(o).length) q.starts = o;
        else delete q.starts;
      });
      refreshPanel();
    };
    for (const l of piece.lanes)
      if ($('st-' + l.id))
        $('st-' + l.id).onchange = x => {
          const v = parseFloat(x.target.value.replace('−', '-'));
          if (!Number.isFinite(v)) {
            showMessage('Write a number of seconds, such as 8 or -5');
            refreshPanel();
            return;
          }
          const o = sectionSpans(),
            c = round1(clamp(v, -(o[i - 1].s.d - 1), s.d - 1));
          starts(z => (z.id === l.id ? c : Q().starts?.[z.id]));
        };
    if (i) {
      $('s-tog').onclick = () => starts(() => 0);
      $('s-stag').onclick = () => {
        const a = piece.lanes.filter(l => l.kind === 'pitch').map(l => l.id),
          gap = (s.d * 0.5) / Math.max(1, a.length - 1);
        starts(l => {
          const k = a.indexOf(l.id);
          return k > 0 ? round1(k * gap) : 0;
        });
      };
    }
    $('s-pulse').onclick = () => {
      selected = { k: 'pulse', id: s.id, i: 0 };
      redraw();
      showPanel();
    };
    $('g-tex').onchange = x => (generateOptions.tex = x.target.value);
    $('g-den').oninput = x => (generateOptions.den = +x.target.value);
    $('g-go').onclick = () => generate(s.id);
    $('g-again').onclick = () => generate(s.id, true);
    $('s-clear').onclick = () =>
      makeEdit(() => {
        const o = sectionSpans()[i];
        piece.ev = piece.ev.filter(e => !isInSection(e, o));
      });
    const move = j =>
      makeEdit(() => {
        const o = sectionSpans(),
          A = o[Math.min(i, j)],
          B = o[Math.max(i, j)];
        const at = piece.ev.map(e => sectionOf(e).i);
        piece.ev.forEach((e, n) => {
          if (at[n] === A.i) e.t = round1(e.t + B.s.d);
          else if (at[n] === B.i) e.t = round1(Math.max(0, e.t - A.s.d));
        });
        [piece.sections[i], piece.sections[j]] = [piece.sections[j], piece.sections[i]];
      });
    $('s-l').onclick = () => {
      move(i - 1);
      showPanel();
    };
    $('s-r').onclick = () => {
      move(i + 1);
      showPanel();
    };
    const ins = (n, copy) => {
      makeEdit(() => {
        const o = sectionSpans()[i],
          inS = piece.ev.filter(e => isInSection(e, o)),
          later = piece.ev.filter(e => sectionOf(e).i > i);
        for (const e of later) e.t = round1(e.t + n.d);
        piece.sections.splice(i + 1, 0, n);
        if (copy)
          for (const e of inS) piece.ev.push({ ...JSON.parse(JSON.stringify(e)), id: uid(), t: round1(e.t + o.s.d) });
      });
      selected = { k: 'sec', id: n.id };
      redraw();
      showPanel();
    };
    $('s-add').onclick = () =>
      ins({
        id: uid(),
        name: 'New section',
        d: 60,
        pulse: [{ at: 0, bpm: Q().pulse.at(-1).bpm }],
        pcs: [...Q().pcs],
        col: (Q().col + 1) % 8,
        note: '',
      });
    $('s-dup').onclick = () => ins({ ...JSON.parse(JSON.stringify(Q())), id: uid(), name: Q().name + ' again' }, true);
    $('s-zoom').onclick = () => setLevel('section', sectionSpans()[i].t);
    $('s-play').onclick = () => startPlaying(sectionSpans()[i].t);
    $('s-del').onclick = () => {
      makeEdit(() => {
        const o = sectionSpans()[i];
        const later = piece.ev.filter(e => sectionOf(e).i > i);
        piece.ev = piece.ev.filter(e => !isInSection(e, o));
        for (const e of later) e.t = round1(Math.max(0, e.t - o.s.d));
        piece.sections.splice(i, 1);
      });
      selected = null;
      redraw();
      showPanel();
    };
  }
  if (selected.k === 'lane') {
    const l = partById(selected.id);
    if (!l) {
      selected = null;
      a.hidden = true;
      return;
    }
    const Q = () => partById(l.id),
      pit = l.kind === 'pitch' || l.kind === 'keys';
    a.innerHTML =
      panelHeading('Part') +
      textField('l-name', 'Name', l.name) +
      textField('l-who', 'Who plays it', l.who) +
      textField('l-n', 'Players', l.players ?? '', 'inputmode="numeric"') +
      choiceField('l-kind', 'Kind', l.kind, [
        ['pitch', 'Pitched'],
        ['keys', 'Keyboard, mallets or plucked'],
        ['perc', 'Unpitched percussion'],
        ['voice', 'Voice'],
        ['tape', 'Electronics'],
      ]) +
      (pit
        ? choiceField('l-clef', 'Clef', l.clef, [
            ['treble', 'Treble'],
            ['alto', 'Alto'],
            ['bass', 'Bass'],
          ]) +
          `<div class="two"><div>${textField('l-lo', 'Lowest note', noteName(l.lo))}</div><div>${textField('l-hi', 'Highest note', noteName(l.hi))}</div></div><p>Players may read at any octave. Keep the range to a tenth or so if beginners will play.</p>`
        : '') +
      (pit || l.kind === 'perc'
        ? choiceField('l-lines', 'Staves', linesOf(l), pit && l.clef ? [FIVE_LINES, ...FEWER_LINES] : FEWER_LINES) +
          (pit ? '<p>You can also change a single passage, in its own settings.</p>' : '')
        : '') +
      `<div class="acts"><button id="l-solo" class="go">${focusGroup ? 'Show all parts' : 'Work on this part alone'}</button><button id="l-mute">${l.mute ? 'Unmute' : 'Mute'}</button><button id="l-split">Split into two</button><button id="l-add">Add staff below</button><button id="l-up" ${partIndex(l.id) ? '' : 'disabled'}>Move up</button><button id="l-dn" ${partIndex(l.id) < piece.lanes.length - 1 ? '' : 'disabled'}>Move down</button><button id="l-del" ${piece.lanes.length > 1 ? '' : 'disabled'}>Delete</button></div>`;
    bindLive('l-name', v => (Q().name = v));
    bindLive('l-who', v => (Q().who = v));
    bind('l-n', (v, x) => {
      const n = parseInt(v, 10);
      Q().players = n >= 0 ? n : undefined;
      x.value = Q().players ?? '';
    });
    bind('l-kind', v => {
      Q().kind = v;
      if ((v === 'pitch' || v === 'keys') && !Q().clef) Q().clef = 'treble';
      setTimeout(showPanel);
    });
    bind('l-clef', v => (Q().clef = v));
    bind('l-lines', v => {
      const q = Q(),
        to = +v;
      for (const e of piece.ev) if (e.type === 'staff' && e.lane === q.id && !e.lines) changeLines(e, q, to);
      if (to === (q.clef ? 5 : 1)) delete q.lines;
      else q.lines = to;
      for (const e of piece.ev) if (e.lane === q.id && e.lines === to) delete e.lines;
    });
    const nb = (id, k) =>
      bind(id, (v, x) => {
        const n = parseNotes(v).flat()[0],
          q = Q();
        if (n && (k === 'lo' ? n < q.hi : n > q.lo)) q[k] = n;
        else showMessage('Write a note like C4, with the lowest below the highest');
        x.value = noteName(q[k]);
      });
    nb('l-lo', 'lo');
    nb('l-hi', 'hi');
    $('l-solo').onclick = () => {
      setFocus(focusGroup ? '' : groupOf(Q()));
      showPanel();
    };
    $('l-mute').onclick = () => {
      makeEdit(() => (Q().mute = !Q().mute));
      showPanel();
    };
    $('l-add').onclick = () => addPart(partIndex(l.id) + 1);
    $('l-split').onclick = () => {
      makeEdit(() => {
        const q = Q(),
          keys = q.kind === 'keys',
          g = groupOf(q),
          n = JSON.parse(JSON.stringify(q)),
          used = piece.lanes.filter(x => groupOf(x) === g).length;
        q.grp = n.grp = g;
        n.id = uid();
        if (keys && used === 1) {
          const b = q.name;
          q.name = b + ' RH';
          n.name = b + ' LH';
          n.clef = 'bass';
          n.lo = 36;
          n.hi = 60;
        } else {
          const m = q.name.match(/^(.*?)([a-y])$/),
            b = used > 1 && m ? m[1] : q.name;
          if (used === 1) q.name = b + 'a';
          n.name = b + String.fromCharCode(97 + used);
        }
        if (q.players > 1) {
          n.players = Math.floor(q.players / 2);
          q.players -= n.players;
        }
        piece.lanes.splice(Math.max(...piece.lanes.map((x, i) => (groupOf(x) === g ? i : -1))) + 1, 0, n);
      });
      showPanel();
    };
    const mv = d => {
      makeEdit(() => {
        const i = partIndex(l.id);
        [piece.lanes[i], piece.lanes[i + d]] = [piece.lanes[i + d], piece.lanes[i]];
      });
      showPanel();
    };
    $('l-up').onclick = () => mv(-1);
    $('l-dn').onclick = () => mv(1);
    $('l-del').onclick = () => {
      makeEdit(() => {
        piece.ev = piece.ev.filter(e => e.lane !== l.id);
        piece.lanes = piece.lanes.filter(q => q.id !== l.id);
      });
      selected = null;
      redraw();
      showPanel();
    };
  }
  if (selected.k === 'piece') {
    const c = checkPiece();
    a.innerHTML =
      panelHeading('Piece') +
      textField('p-title', 'Title', piece.title) +
      textField('p-by', 'Composer', piece.by) +
      `<p>${playerCount() ? playerCount() + ' players across the parts. Tap a part name to change its count.' : ''}</p>` +
      `<div class="acts"><button id="p-roll">New realisation</button></div><p>A new realisation scatters the clouds and cells differently. The score's instructions stay the same.</p>
  <h3>Parts and instruments</h3><p>List instruments with commas, such as Clarinet, Alto sax, Viola. Exported parts then come out in the right key and clef.</p><div class="names">${piece.lanes.map(l => `<input id="n-${esc(l.id)}" aria-label="Name of ${esc(l.name)}" value="${esc(l.name)}"><input id="w-${esc(l.id)}" aria-label="Instruments for ${esc(l.name)}" placeholder="Instruments" value="${esc(l.who)}">`).join('')}</div>
  ${savePanel()}
  <h3>Video</h3>${textField('p-video', 'Where the clips are', piece.video || '', 'placeholder="owner/repo/folder" autocapitalize="off" autocorrect="off" spellcheck="false"')}<p>Leave this empty if the piece has no video. Then tap a cue to choose the clip it starts.</p>
  <h3>Check for players</h3>${c.length ? `<ul class="chk">${c.map((q, i) => `<li><button data-c="${i}">${esc(q.m)}</button></li>`).join('')}</ul>` : '<p>Nothing to flag.</p>'}
  <h3>Take it away</h3>${
    choiceField('p-which', 'PDF of', printOptions.which, [
      ['', 'Full score, in concert pitch'],
      ['*', 'Every part, in one file'],
      ...partGroups().map(q => [q.id, esc(q.name)]),
    ]) +
    `<div id="p-rd" ${printOptions.which ? '' : 'hidden'}>${choiceField('p-read', 'Written for', printOptions.read, [['auto', 'The instruments listed for each part'], ...Notation.READ.map(q => [q.id, q.label])])}${choiceField(
      'p-oct',
      'Octave',
      printOptions.oct,
      [
        ['auto', 'Choose one that fits the clef'],
        [0, 'Exact transposition'],
        [1, 'One octave higher'],
        [-1, 'One octave lower'],
      ],
    )}</div><label class="tick"><input type="checkbox" id="p-hide" ${printOptions.hide ? 'checked' : ''}> Leave out staves that rest for a whole line</label>`
  }<div class="acts"><button id="p-pdf" class="go">Make PDF</button><button id="p-share" hidden>Share or print it</button><button id="p-svg">Drawing as SVG</button><button id="p-json">Save to a file</button><button id="p-md">Copy timing sheet</button></div><textarea id="p-out" readonly hidden aria-label="Timing sheet"></textarea>
`;
    bindLive('p-title', v => (piece.title = v));
    bindLive('p-by', v => (piece.by = v));
    bindSavePanel();
    $('p-video').onchange = x => {
      const v = x.target.value.trim();
      if (v && !Clips.place(v)) {
        showMessage('Write it as owner/repo/folder');
        return;
      }
      makeEdit(() => {
        if (v) piece.video = v;
        else delete piece.video;
      });
    };
    for (const l of piece.lanes) {
      bindLive('n-' + l.id, v => (partById(l.id).name = v));
      bindLive('w-' + l.id, v => (partById(l.id).who = v));
    }
    $('p-roll').onclick = () => {
      makeEdit(() => (piece.seed = 1 + Math.floor(Math.random() * 9999)));
      showMessage('Realisation ' + piece.seed);
    };
    a.querySelectorAll('[data-c]').forEach(
      b =>
        (b.onclick = () => {
          const q = c[b.dataset.c];
          playhead = q.t;
          if (q.id) selected = { k: 'ev', id: q.id };
          setLevel(q.id ? 'notes' : 'section', q.t, 60);
          if (q.id) showPanel();
        }),
    );
    $('p-md').onclick = async () => {
      const m = timingSheet();
      try {
        await navigator.clipboard.writeText(m);
        showMessage('Timing sheet copied as Markdown');
      } catch {
        $('p-out').hidden = false;
        $('p-out').value = m;
        $('p-out').select();
      }
    };
    {
      $('p-which').onchange = x => {
        printOptions.which = x.target.value;
        $('p-rd').hidden = !printOptions.which;
      };
      $('p-read').onchange = x => (printOptions.read = x.target.value);
      $('p-oct').onchange = x => (printOptions.oct = x.target.value);
      $('p-hide').onchange = x => (printOptions.hide = x.target.checked);
      $('p-json').onclick = () => saveFile(typedFile('json', Format.text(piece)));
      $('p-svg').onclick = async () => {
        await Engrave.load();
        saveFile(typedFile('svg', stripSvg()));
      };
      $('p-pdf').onclick = savePdf;
    }
  }
  $('x').onclick = () => {
    if (beforeEdit) endEdit();
    selected = null;
    redraw();
    showPanel();
  };
};
