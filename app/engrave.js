/* Staff notation, engraved by VexFlow. VexFlow decides spacing, stems, beams, accidentals and tuplets.
   Its drawing is caught as outlines, not font text, so that PDF and SVG exports need no fonts. */
const Engrave = (() => {
  const SPACE = 10; // VexFlow's staff space, in its own units
  let VF = null,
    ready = null;
  const names = new Map(
      Object.entries(GLYPHS)
        .filter(q => q[1].u)
        .map(([n, g]) => [g.u, n]),
    ),
    missing = new Set();
  const load = () =>
    (ready ??= (async () => {
      await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'vendor/vexflow-core.js';
        s.onload = ok;
        s.onerror = no;
        document.head.append(s);
      });
      const f = new FontFace('Bravura', 'url(vendor/bravura.woff2)');
      await f.load();
      document.fonts.add(f);
      const L = window.VexFlow || window.Vex;
      L.setFonts('Bravura');
      VF = L;
      return true;
    })().catch(e => {
      console.warn('Engraving is unavailable', e);
      ready = null;
      return false;
    }));

  const n1 = v => Math.round(v * 10) / 10;
  /* A drawing surface that writes SVG paths */
  const surface = () => {
    let out = '',
      d = '',
      px = 40,
      fam = '',
      st = { fill: '', stroke: '', lw: 1 };
    const stack = [],
      can = document.createElement('canvas').getContext('2d');
    const base = Object.create(VF.RenderContext.prototype),
      self = base;
    const chain = o => {
      for (const k in o)
        Object.defineProperty(base, k, {
          value: (...a) => {
            const r = o[k](...a);
            return r === undefined ? self : r;
          },
          configurable: true,
        });
    };
    const paint = c => (c && !/^(black|#000|#444|#444444|#999999|#000000)$/i.test(c) ? c : '');
    chain({
      clear() {},
      setFillStyle(s) {
        st.fill = s;
      },
      setBackgroundFillStyle() {},
      setStrokeStyle(s) {
        st.stroke = s;
      },
      setShadowColor() {},
      setShadowBlur() {},
      setLineWidth(w) {
        st.lw = w;
      },
      setLineCap() {},
      setLineDash() {},
      scale() {},
      resize() {},
      clearRect() {},
      pointerRect() {},
      rect(x, y, w, h) {
        d += `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
      },
      fillRect(x, y, w, h) {
        out += `<path d="M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z"${paint(st.fill) ? ` fill="${st.fill}"` : ''}/>`;
      },
      beginPath() {
        d = '';
      },
      moveTo(x, y) {
        d += `M${n1(x)} ${n1(y)}`;
      },
      lineTo(x, y) {
        d += `L${n1(x)} ${n1(y)}`;
      },
      bezierCurveTo(...a) {
        d += 'C' + a.map(n1).join(' ');
      },
      quadraticCurveTo(...a) {
        d += 'Q' + a.map(n1).join(' ');
      },
      closePath() {
        d += 'Z';
      },
      arc(x, y, r) {
        d += `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0`;
      },
      fill() {
        if (d) out += `<path d="${d}"${paint(st.fill) ? ` fill="${st.fill}"` : ''}/>`;
      },
      stroke() {
        if (d)
          out += `<path d="${d}" fill="none" stroke="${paint(st.stroke) || '§'}" stroke-width="${n1(st.lw * 0.9)}"/>`;
      },
      fillText(t, x, y) {
        for (const c of t) {
          const u = c.codePointAt(0),
            n = names.get(u);
          if (!n) {
            missing.add(u.toString(16));
            continue;
          }
          const k = px / 1000;
          out += `<path d="${GLYPHS[n].d}" transform="translate(${n1(x)} ${n1(y)}) scale(${Math.round(k * 1e4) / 1e4})"${paint(st.fill) ? ` fill="${st.fill}"` : ''}/>`;
          can.font = `${px}px ${fam || 'Bravura'}`;
          x += can.measureText(c).width;
        }
      },
      save() {
        stack.push({ ...st, px, fam });
      },
      restore() {
        const q = stack.pop();
        if (q) {
          ({ px, fam } = q);
          st = { fill: q.fill, stroke: q.stroke, lw: q.lw };
        }
      },
      openGroup() {
        return document.createElementNS('http://www.w3.org/2000/svg', 'g');
      },
      closeGroup() {},
      openRotation() {},
      closeRotation() {},
      add() {},
      setFont(f, size) {
        let s = typeof f === 'object' && f ? f.size : size;
        if (typeof f === 'object' && f) fam = f.family;
        else if (typeof f === 'string') {
          const q = /([\d.]+)(pt|px)\s+(.*)/.exec(f);
          if (q) {
            s = q[1] + q[2];
            fam = q[3];
          } else fam = f;
        }
        if (s != null) {
          const q = /^([\d.]+)(pt|px)?/.exec(String(s));
          if (q) px = +q[1] * (q[2] === 'px' ? 1 : 4 / 3);
        }
      },
      getFont() {
        return `${px}px ${fam}`;
      },
      measureText(t) {
        can.font = `${px}px ${fam || 'Bravura'}`;
        const m = can.measureText(t);
        return {
          x: 0,
          y: -m.actualBoundingBoxAscent,
          width: m.width,
          height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
        };
      },
    });
    for (const [k, g, s] of [
      [
        'fillStyle',
        () => st.fill,
        v => {
          st.fill = v;
        },
      ],
      [
        'strokeStyle',
        () => st.stroke,
        v => {
          st.stroke = v;
        },
      ],
      ['font', () => `${px}px ${fam}`, v => base.setFont(v)],
    ])
      Object.defineProperty(base, k, { get: g, set: s, configurable: true });
    Object.defineProperty(base, 'text', { value: () => out });
    return base;
  };

  const DUR = { 96: 'w', 72: 'h', 48: 'h', 36: 'q', 24: 'q', 18: '8', 12: '8', 9: '16', 6: '16', 3: '32' },
    DOT = [72, 36, 18, 9],
    ACC = { 1: '#', '-1': 'b', 0: 'n', 2: '##', '-2': 'bb' };
  const keyOf = q => 'cdefgab'[((q.st % 7) + 7) % 7] + '/' + Math.floor(q.st / 7);
  /* One bar of one staff as VexFlow notes. items come from Notation.layout, already in the key being read.
     one is 0 for an ordinary staff, or the number of lines on a rough one. */
  const build = (items, clef, one, marked, hot) => {
    const beams = [],
      tuplets = [];
    const notes = items.map(n => {
      const rest = !n.p.length,
        dot = DOT.includes(n.nom),
        type = DUR[n.nom] || 'q';
      const v = new VF.StaveNote({
        keys: rest
          ? [clef === 'bass' ? 'd/3' : clef === 'alto' ? 'c/4' : 'b/4']
          : n.p.map(q => keyOf(q) + (n.x ? '/' + (n.nom >= 96 ? 'x0' : n.nom >= 48 ? 'x1' : 'x2') : '')),
        duration: type + (rest ? 'r' : ''),
        dots: dot ? 1 : 0,
        clef: one ? 'treble' : clef,
        ...(one === 1 || one === 2 ? { stemDirection: 1 } : { autoStem: true }),
      });
      if (dot) VF.Dot.buildAndAttach([v], { all: true });
      if (!rest && !one)
        n.p.forEach((q, i) => {
          if (n.show[i]) v.addModifier(new VF.Accidental(ACC[q.ac] || 'n'), i);
        });
      if (!rest)
        for (const [k, a] of [
          ['stac', 'a.'],
          ['ten', 'a-'],
          ['acc', 'a>'],
        ])
          if (n[k]) v.addModifier(new VF.Articulation(a).setPosition(v.getStemDirection() > 0 ? 4 : 3), 0);
      if (n.fer) v.addModifier(new VF.Articulation('a@a').setPosition(3), 0);
      if (n.i === marked && !n.auto) v.setStyle({ fillStyle: hot, strokeStyle: hot });
      return v;
    });
    const seen = new Set();
    items.forEach((n, i) => {
      if (n.beam && !seen.has(n.beam)) {
        seen.add(n.beam);
        const g = n.beam.map(q => items.indexOf(q)).filter(q => q >= 0);
        if (g.length > 1)
          beams.push(
            new VF.Beam(
              g.map(q => notes[q]),
              !one || one === 3,
            ),
          );
      }
    });
    for (let i = 0; i < items.length; i++)
      if (items[i].trip === 1) {
        let j = i + 1;
        while (items[j]?.trip === 2) j++;
        if (j - i > 1) tuplets.push(new VF.Tuplet(notes.slice(i, j), { numNotes: 3, notesOccupied: 2 }));
        i = j - 1;
      }
    const voice = new VF.Voice({ numBeats: 4, beatValue: 4 }).setMode(VF.Voice.Mode?.SOFT ?? 2);
    voice.addTickables(notes);
    return { notes, beams, tuplets, voice };
  };
  const stave = () => {
    const s = new VF.Stave(0, 0, 4000);
    s.setNoteStartX(0);
    return s;
  };
  const centre = v => (v.getNoteHeadBeginX() + v.getNoteHeadEndX()) / 2;

  const kept = new Map(),
    keep = (k, f) => {
      if (!kept.has(k)) {
        if (kept.size > 4000) kept.clear();
        kept.set(k, f());
      }
      return kept.get(k);
    };
  const sig = items =>
    items
      .map(n =>
        [
          n.p.map(q => q.st + '.' + q.ac).join('+'),
          n.show?.map(Number).join(''),
          n.nom,
          n.t,
          n.trip || 0,
          (n.stac ? 1 : 0) + (n.acc ? 2 : 0) + (n.ten ? 4 : 0) + (n.fer ? 8 : 0) + (n.x ? 16 : 0),
          n.dyn || '',
          n.beam ? n.beam[0].t : '',
        ].join(':'),
      )
      .join(' ');

  /* How much room a bar needs, across all its staves together. staves: [{items, clef, one}].
     Gives, in staff spaces: at, the ticks where notes start; gap, the room from each to the next; before and after. */
  const room = staves =>
    keep('room|' + staves.map(s => s.clef + (s.one || 0) + sig(s.items)).join('|'), () => {
      const live = staves.filter(s => s.items.length).map(s => ({ ...s, b: build(s.items, s.clef, s.one) }));
      if (!live.length) return { at: [0], gap: [], before: 2, after: 5 };
      const f = new VF.Formatter(),
        st = stave();
      for (const s of live) f.joinVoices([s.b.voice]);
      const vs = live.map(s => s.b.voice),
        min = f.preCalculateMinTotalWidth(vs);
      f.format(vs, min * 1.08 + 4);
      const where = new Map();
      let left = 0,
        right = 0;
      for (const s of live)
        s.b.notes.forEach((v, i) => {
          v.setStave(st);
          const t = s.items[i].t,
            c = centre(v),
            m = v.getMetrics();
          if (!where.has(t)) where.set(t, c);
          if (t === Math.min(...s.items.map(n => n.t)))
            left = Math.max(left, (m.modLeftPx || 0) + (m.leftDisplacedHeadPx || 0));
          if (i === s.items.length - 1)
            right = Math.max(
              right,
              (m.modRightPx || 0) + (m.rightDisplacedHeadPx || 0) + (s.items[i].nom >= 48 ? 14 : 4),
            );
        });
      const at = [...where.keys()].sort((a, b) => a - b),
        x = at.map(t => where.get(t));
      return {
        at,
        gap: x.slice(1).map((v, i) => Math.max(1.5, (v - x[i]) / SPACE)),
        before: left / SPACE + 1.5,
        after: right / SPACE + 1.7,
      };
    });

  /* One bar of one staff, with each note centred on xs (staff spaces from any origin). y runs down from the bottom line.
     Gives the drawing, and for each note its stem direction and extent, for ties, slurs and dynamics. */
  const bar = (items, xs, clef, one, marked = -1, hot = '') =>
    keep(
      'bar|' + clef + (one || 0) + '|' + marked + hot + '|' + xs.map(x => x.toFixed(1)).join(',') + '|' + sig(items),
      () => {
        const { notes, beams, tuplets, voice } = build(items, clef, one, marked, hot),
          c = surface(),
          st = stave(),
          f = new VF.Formatter();
        f.joinVoices([voice]);
        f.format([voice], 500);
        st.setContext(c);
        const y0 = st.getYForLine(4),
          done = new Set();
        notes.forEach((v, i) => {
          v.setStave(st);
          v.setContext(c);
          const tc = v.getTickContext();
          if (!done.has(tc)) {
            done.add(tc);
            tc.setX(tc.getX() + xs[i] * SPACE - centre(v));
          }
        });
        beams.forEach(b => b.postFormat());
        notes.forEach(v => v.draw());
        beams.forEach(b => b.setContext(c).draw());
        tuplets.forEach(t => t.setContext(c).draw());
        const info = notes.map((v, i) => {
          const rest = !items[i].p.length,
            ys = v.getYs(),
            up = !rest && v.getStemDirection() > 0;
          let top = Math.min(...ys) - 5,
            low = Math.max(...ys) + 5;
          if (!rest && items[i].nom < 96)
            try {
              const e = v.getStemExtents();
              top = Math.min(top, e.topY, e.baseY);
              low = Math.max(low, e.topY, e.baseY);
            } catch {}
          top = (top - y0) / SPACE;
          low = (low - y0) / SPACE;
          const m = items[i],
            n = (m.acc ? 1.5 : 0) + (m.ten ? 1 : 0) + (m.stac ? 0.8 : 0);
          if (n && !rest) {
            if (up) low = Math.max(low, 0) + n;
            else top = Math.min(top, -4) - n;
          }
          if (m.fer) top = Math.min(top, -4) - 2.5;
          return { up, top, low, ys: ys.map(y => (y - y0) / SPACE) };
        });
        return { svg: `<g transform="translate(0 ${n1(-y0)})">${c.text()}</g>`, info };
      },
    );
  return {
    load,
    room,
    bar,
    SPACE,
    get on() {
      return !!VF;
    },
    missing,
  };
})();
